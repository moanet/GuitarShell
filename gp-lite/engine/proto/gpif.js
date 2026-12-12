// GP7/8 (.gp ZIP) 与 GP6 (.gpx BCFZ/BCFS) 的只读导入。
// 这一层只做“容器 → score.gpif XML → 首轨 6 弦 → 内部 Score”，不碰 UI 和存储。

import {
  PPQ,
  kind,
  makeMeasure,
  makeMetadata,
  makeScore,
  modifier,
  sortItems
} from './model.js';
import { normalizeTuning, stringLabelsForTuning, tuningDisplayName } from './tuning.js';

const GPIF_ENTRY = 'Content/score.gpif';
const MAX_XML_BYTES = 8 * 1024 * 1024;
const MAX_BCFZ_BYTES = 64 * 1024 * 1024;
const BCFS_SECTOR = 0x1000;

export class GpImportError extends Error {
  constructor(message, code = 'gp_import') {
    super(message);
    this.name = 'GpImportError';
    this.code = code;
  }
}

function u16(data, offset) {
  return data[offset] | (data[offset + 1] << 8);
}

function u32(data, offset) {
  return (data[offset] | (data[offset + 1] << 8) | (data[offset + 2] << 16) | (data[offset + 3] << 24)) >>> 0;
}

function ascii(data, start, end) {
  let out = '';
  for (let i = start; i < end; i += 1) out += String.fromCharCode(data[i]);
  return out;
}

function startsWith(data, text) {
  if (data.length < text.length) return false;
  for (let i = 0; i < text.length; i += 1) {
    if (data[i] !== text.charCodeAt(i)) return false;
  }
  return true;
}

// GP3–GP5 文件头前有 1 字节长度前缀，不能只从第 0 字节判断。
function containsAscii(data, text, limit = 64) {
  const end = Math.min(data.length, limit);
  for (let start = 0; start + text.length <= end; start += 1) {
    if (startsWith(data.subarray(start), text)) return true;
  }
  return false;
}

function decodeUtf8(bytes) {
  return new TextDecoder('utf-8').decode(bytes);
}

// ---------- ZIP (.gp) ----------

function findZipEocd(data) {
  const start = Math.max(0, data.length - 0xffff - 22);
  for (let i = data.length - 22; i >= start; i -= 1) {
    if (u32(data, i) === 0x06054b50) return i;
  }
  return -1;
}

function readZipEntries(data) {
  const eocd = findZipEocd(data);
  if (eocd < 0) throw new GpImportError('ZIP 文件缺少中央目录（文件可能被截断）', 'gp_zip');
  const count = u16(data, eocd + 10);
  let offset = u32(data, eocd + 16);
  const entries = [];
  for (let i = 0; i < count; i += 1) {
    if (u32(data, offset) !== 0x02014b50) throw new GpImportError('ZIP 中央目录损坏', 'gp_zip');
    const flags = u16(data, offset + 8);
    const method = u16(data, offset + 10);
    const compressedSize = u32(data, offset + 20);
    const uncompressedSize = u32(data, offset + 24);
    const nameLength = u16(data, offset + 28);
    const extraLength = u16(data, offset + 30);
    const commentLength = u16(data, offset + 32);
    const localOffset = u32(data, offset + 42);
    const name = decodeUtf8(data.subarray(offset + 46, offset + 46 + nameLength));
    entries.push({ name, flags, method, compressedSize, uncompressedSize, localOffset });
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

async function extractZipEntry(data, entry) {
  if (entry.flags & 1) throw new GpImportError(`ZIP 条目 ${entry.name} 已加密，拒绝导入`, 'gp_zip');
  if (entry.uncompressedSize > MAX_XML_BYTES) {
    throw new GpImportError(`ZIP 条目 ${entry.name} 声明 ${entry.uncompressedSize} 字节，超过 ${MAX_XML_BYTES} 上限`, 'gp_zip');
  }
  if (u32(data, entry.localOffset) !== 0x04034b50) throw new GpImportError('ZIP 本地文件头损坏', 'gp_zip');
  const nameLength = u16(data, entry.localOffset + 26);
  const extraLength = u16(data, entry.localOffset + 28);
  const start = entry.localOffset + 30 + nameLength + extraLength;
  const compressed = data.subarray(start, start + entry.compressedSize);
  if (entry.method === 0) return compressed;
  if (entry.method !== 8) throw new GpImportError(`不支持的 ZIP 压缩方法 ${entry.method}`, 'gp_zip');
  if (typeof DecompressionStream !== 'function') {
    throw new GpImportError('当前环境不支持 DecompressionStream，无法解压 .gp，请升级 WebView 或改用 .gpx', 'gp_zip_support');
  }
  const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const output = new Uint8Array(await new Response(stream).arrayBuffer());
  if (output.length !== entry.uncompressedSize) {
    throw new GpImportError(`ZIP 解压长度不符：${output.length} != ${entry.uncompressedSize}`, 'gp_zip');
  }
  return output;
}

async function readGpZip(data) {
  const entries = readZipEntries(data);
  const scoreEntry = entries.find((entry) => entry.name === GPIF_ENTRY);
  if (!scoreEntry) throw new GpImportError('ZIP 中找不到 Content/score.gpif', 'gp_zip');
  return decodeUtf8(await extractZipEntry(data, scoreEntry));
}

// ---------- BCFZ/BCFS (.gpx) ----------

class BitReader {
  constructor(data) {
    this.data = data;
    this.index = 0;
    this.current = 0;
    this.position = 8;
  }

  readBit() {
    if (this.position >= 8) {
      if (this.index >= this.data.length) throw new GpImportError('BCFZ 位流意外结束', 'gpx_bcfz');
      this.current = this.data[this.index];
      this.index += 1;
      this.position = 0;
    }
    return (this.current >> (7 - this.position++)) & 1;
  }

  readBits(count) {
    let value = 0;
    for (let i = 0; i < count; i += 1) value = (value << 1) | this.readBit();
    return value;
  }

  readBitsReversed(count) {
    let value = 0;
    for (let i = 0; i < count; i += 1) value |= this.readBit() << i;
    return value;
  }

  readByte() {
    return this.readBits(8);
  }
}

function decompressBcfz(data) {
  if (!startsWith(data, 'BCFZ')) throw new GpImportError('不是 BCFZ 容器', 'gpx_bcfz');
  const expected = u32(data, 4);
  if (expected > MAX_BCFZ_BYTES) {
    throw new GpImportError(`BCFZ 声明 ${expected} 字节，超过 ${MAX_BCFZ_BYTES} 上限`, 'gpx_bcfz');
  }
  const reader = new BitReader(data.subarray(8));
  const out = new Uint8Array(expected + 4096);
  let length = 0;
  try {
    while (length < expected) {
      if (reader.readBit() === 1) {
        const wordSize = reader.readBits(4);
        const offset = reader.readBitsReversed(wordSize);
        const size = reader.readBitsReversed(wordSize);
        const source = length - offset;
        if (source < 0) throw new GpImportError('BCFZ 回溯越过输出起点', 'gpx_bcfz');
        const toRead = Math.min(offset, size);
        out.copyWithin(length, source, source + toRead);
        length += toRead;
      } else {
        const size = reader.readBitsReversed(2);
        for (let i = 0; i < size; i += 1) out[length++] = reader.readByte();
      }
    }
  } catch (error) {
    if (!(error instanceof GpImportError && error.message.includes('位流意外结束'))) throw error;
  }
  if (length < expected - 1) {
    throw new GpImportError(`BCFZ 解压被截断：${length} / ${expected} 字节`, 'gpx_bcfz');
  }
  if (!startsWith(out, 'BCFS')) throw new GpImportError('BCFZ 解压结果不是 BCFS', 'gpx_bcfz');
  return out.subarray(4, length);
}

function readBcfsFiles(payload) {
  const files = new Map();
  let offset = BCFS_SECTOR;
  while (offset + 3 < payload.length) {
    if (u32(payload, offset) !== 2) {
      offset += BCFS_SECTOR;
      continue;
    }
    const nameEnd = payload.indexOf(0, offset + 4);
    const name = ascii(payload, offset + 4, nameEnd < 0 ? offset + 0x83 : nameEnd);
    const fileSize = u32(payload, offset + 0x8c);
    const pointerOffset = offset + 0x94;
    const chunks = [];
    let count = 0;
    while (true) {
      const p = pointerOffset + count * 4;
      count += 1;
      if (p + 4 > payload.length) throw new GpImportError(`BCFS 文件 ${name} 的扇区列表未结束`, 'gpx_bcfs');
      const sector = u32(payload, p);
      if (sector === 0) break;
      const sectorOffset = sector * BCFS_SECTOR;
      if (sectorOffset >= payload.length) throw new GpImportError(`BCFS 扇区 ${sector} 越界`, 'gpx_bcfs');
      offset = Math.max(offset, sectorOffset);
      if (chunks.length * BCFS_SECTOR < fileSize) {
        chunks.push(payload.subarray(sectorOffset, sectorOffset + BCFS_SECTOR));
      }
    }
    const joined = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
    let at = 0;
    for (const chunk of chunks) {
      joined.set(chunk, at);
      at += chunk.length;
    }
    files.set(name, joined.subarray(0, fileSize));
    offset += BCFS_SECTOR;
  }
  return files;
}

function readGpxBcfz(data) {
  const files = readBcfsFiles(decompressBcfz(data));
  const xml = files.get('score.gpif');
  if (!xml) throw new GpImportError('BCFS 中找不到 score.gpif', 'gpx_bcfs');
  return decodeUtf8(xml);
}

export async function decodeGpContainer(input) {
  const data = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (startsWith(data, 'PK')) return { xml: await readGpZip(data), format: 'gp' };
  if (startsWith(data, 'BCFZ')) return { xml: readGpxBcfz(data), format: 'gpx' };
  if (containsAscii(data, 'FICHIER GUITAR')) {
    throw new GpImportError('检测到 GP3–GP5 旧格式，当前版本只支持 GP6（.gpx）与 GP7/8（.gp）', 'gp_old_format');
  }
  throw new GpImportError('不是 GP7/8 ZIP 或 GPX BCFZ 容器', 'gp_container');
}

// ---------- 轻量 XML ----------

function decodeEntities(value) {
  return value.replace(/&(#x?[0-9a-fA-F]+|amp|lt|gt|quot|apos);/g, (whole, body) => {
    if (body === 'amp') return '&';
    if (body === 'lt') return '<';
    if (body === 'gt') return '>';
    if (body === 'quot') return '"';
    if (body === 'apos') return "'";
    const hex = body[1] === 'x' || body[1] === 'X';
    const code = Number.parseInt(body.slice(hex ? 2 : 1), hex ? 16 : 10);
    return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : whole;
  });
}

function parseAttributes(body) {
  const attrs = {};
  const re = /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let match;
  while ((match = re.exec(body))) {
    attrs[match[1]] = decodeEntities(match[2] ?? match[3] ?? '');
  }
  return attrs;
}

export function parseXml(source) {
  const root = { name: '#document', attrs: {}, children: [], text: '' };
  const stack = [root];
  const re = /<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<![^>]*>|<[^>]+>/g;
  let position = 0;
  let match;
  while ((match = re.exec(source))) {
    if (match.index > position) {
      stack[stack.length - 1].text += decodeEntities(source.slice(position, match.index));
    }
    position = re.lastIndex;
    const token = match[0];
    if (token.startsWith('<?') || token.startsWith('<!')) {
      if (token.startsWith('<![CDATA[')) stack[stack.length - 1].text += token.slice(9, -3);
      continue;
    }
    if (token[1] === '/') {
      if (stack.length > 1) stack.pop();
      continue;
    }
    const selfClosing = token.endsWith('/>');
    const body = token.slice(1, selfClosing ? -2 : -1).trim();
    if (!body) continue;
    const nameMatch = /^([^\s]+)/.exec(body);
    if (!nameMatch) continue;
    const node = {
      name: nameMatch[1],
      attrs: parseAttributes(body.slice(nameMatch[1].length)),
      children: [],
      text: ''
    };
    stack[stack.length - 1].children.push(node);
    if (!selfClosing) stack.push(node);
  }
  if (position < source.length) {
    stack[stack.length - 1].text += decodeEntities(source.slice(position));
  }
  return root.children.find((node) => node.name === 'GPIF') || root.children[0] || null;
}

// ---------- GPIF 映射 ----------

function kids(node, name) {
  return node?.children?.filter((child) => child.name === name) || [];
}

function kid(node, name) {
  return node?.children?.find((child) => child.name === name) || null;
}

function textOf(node, name, fallback = '') {
  const child = kid(node, name);
  return child ? child.text.trim() : fallback;
}

function intText(node, name, fallback = 0) {
  const value = Number.parseInt(textOf(node, name, ''), 10);
  return Number.isFinite(value) ? value : fallback;
}

function trackProps(track) {
  const props = {};
  for (const container of kids(track, 'Properties')) {
    for (const prop of kids(container, 'Property')) {
      if (prop.attrs.name) props[prop.attrs.name] = prop;
    }
  }
  for (const staff of kids(kid(track, 'Staves'), 'Staff')) {
    for (const container of kids(staff, 'Properties')) {
      for (const prop of kids(container, 'Property')) {
        if (prop.attrs.name) props[prop.attrs.name] = prop;
      }
    }
  }
  return props;
}

function propText(props, name, child, fallback = '') {
  const prop = props[name];
  return prop ? textOf(prop, child, fallback) : fallback;
}

function nodeProp(node, name) {
  for (const container of kids(node, 'Properties')) {
    for (const prop of kids(container, 'Property')) {
      if (prop.attrs.name === name) return prop;
    }
  }
  return null;
}

function noteProp(note, name) {
  return nodeProp(note, name);
}

function beatProp(beat, name) {
  return nodeProp(beat, name);
}

function noteFlag(note, name) {
  return Boolean(noteProp(note, name));
}

// GPIF 的布尔属性有时写空节点，有时写 0/1；不能只看节点是否存在。
function noteFlagOn(note, name) {
  const prop = noteProp(note, name);
  const directNode = kid(note, name);
  if (!prop && !directNode) return false;
  const child = prop ? kid(prop, name) : directNode;
  const direct = String(prop?.text ?? '').trim();
  const childText = String(child?.text ?? '').trim();
  const raw = (direct || childText).toLowerCase();
  if (!raw) return true;
  return !['0', 'false', 'no', 'none', 'off'].includes(raw);
}

// GPIF 的 Accent 是位掩码：0x01 Staccato，0x04 Heavy，0x08 Normal，0x10 Tenuto。
// 不能把 0x01 当重音，否则断音会被误计为重音。
function accentFlags(note) {
  return intText(note, 'Accent', 0);
}

function noteAccent(note) {
  return (accentFlags(note) & (0x04 | 0x08)) !== 0;
}

function noteStaccato(note) {
  return (accentFlags(note) & 0x01) !== 0 || noteFlagOn(note, 'Staccato');
}

// GPIF 的指法图：Fret/@string 是 0 基（0 = 六弦），fret 相对 baseFret。
// 转成谱面统一的 1..stringCount 弦号，供测试与后续 GP Voicing 渲染使用。
function parseChordDiagram(item) {
  const node = kid(item, 'Diagram');
  if (!node) return null;
  const stringCount = Math.max(1, Number.parseInt(node.attrs.stringCount || '6', 10) || 6);
  const fretCount = Math.max(1, Number.parseInt(node.attrs.fretCount || '5', 10) || 5);
  const baseRaw = Number.parseInt(node.attrs.baseFret || '0', 10) || 0;
  const toStringNo = (raw) => {
    const index = Number.parseInt(raw, 10);
    const stringNo = stringCount - index;
    return Number.isInteger(index) && stringNo >= 1 && stringNo <= stringCount ? stringNo : null;
  };
  const frets = [];
  for (const fretNode of kids(node, 'Fret')) {
    const stringNo = toStringNo(fretNode.attrs.string);
    const fret = Number.parseInt(fretNode.attrs.fret, 10);
    if (stringNo === null || !Number.isInteger(fret)) continue;
    frets.push({ string: stringNo, fret });
  }
  const fingers = [];
  // GP8 的 Position/@finger 是枚举名（Index / Middle / Ring / Pinky），
  // 旧式或测试数据可能直接给数字；None 与未设置品位不进入指法表。
  const fingerNo = (raw) => {
    if (Number.isInteger(Number(raw)) && String(raw).trim() !== '') return Number(raw);
    return { index: 1, middle: 2, ring: 3, pinky: 4, thumb: 5 }[String(raw).toLowerCase()] || 0;
  };
  for (const pos of kids(kid(node, 'Fingering'), 'Position')) {
    const stringNo = toStringNo(pos.attrs.string);
    const fret = Number.parseInt(pos.attrs.fret, 10);
    const finger = fingerNo(pos.attrs.finger);
    if (stringNo === null || !Number.isInteger(fret) || fret < 0 || finger < 1) continue;
    fingers.push({ string: stringNo, fret, finger });
  }
  return {
    string_count: stringCount,
    fret_count: fretCount,
    base_fret: baseRaw + 1,
    frets,
    fingers
  };
}

// GP8 的琶音写在 Beat 直下 <Arpeggio>Down</Arpeggio>，旧式导出也可能写成 Property。
// 扫弦与琶音共用 kind.strum，用 technique 区分，音频层再决定展开间隔。
function beatSweepType(beat) {
  if (beatProp(beat, 'Brush')) return 'brush';
  if (kid(beat, 'Arpeggio') || beatProp(beat, 'Arpeggio')) return 'arpeggio';
  return '';
}

function beatSweepDirection(node) {
  const raw = textOf(node, 'Direction', '') || (node?.text || '').trim();
  return raw.toLowerCase() === 'up' ? 'Up' : 'Down';
}

function beatStrum(beat, entries) {
  const brush = beatProp(beat, 'Brush');
  const arpeggio = kid(beat, 'Arpeggio') || beatProp(beat, 'Arpeggio');
  const technique = brush ? 'brush' : arpeggio ? 'arpeggio' : '';
  if (!technique) return null;
  const direction = beatSweepDirection(brush || arpeggio);
  const muted = entries.length > 0 && entries.every((entry) => Boolean(entry.kind?.note?.fret?.muted));
  const accent = entries.some((entry) => noteAccent(entry.note));
  return { direction, muted, accent, technique };
}

const LYRIC_EXTEND_TOKENS = new Set(['-', '—', '–', '_']);

function beatLyricText(beat) {
  const block = kid(beat, 'Lyrics');
  if (!block) return '';
  for (const line of kids(block, 'Line')) {
    const text = (line.text || '').trim() || textOf(line, 'Text', '').trim();
    if (text) return text;
  }
  return '';
}

// GPIF 的逐拍歌词挂在 Beat/Lyrics/Line；首版只画第一条非空歌词行。
// “-” 视为延音，把前一个字的 end_tick 延长到本拍结束。
function buildBeatLyrics(events, capacity, issues) {
  const lyrics = [];
  for (const event of [...events].sort((a, b) => a.tick - b.tick)) {
    const text = event.text;
    if (!text) continue;
    const tick = Math.min(event.tick, capacity - 1);
    const endTick = Math.min(capacity, event.tick + event.duration);
    if (LYRIC_EXTEND_TOKENS.has(text)) {
      if (!lyrics.length) {
        issues.push({
          level: 'Warning',
          code: 'lyrics',
          message: `第 ${event.tick} tick 的歌词延音 "${text}" 前面没有字，已忽略`
        });
        continue;
      }
      const last = lyrics[lyrics.length - 1];
      last.end_tick = Math.max(last.end_tick, endTick);
      continue;
    }
    lyrics.push({ tick, end_tick: endTick, text });
  }
  return lyrics;
}

function noteTie(note) {
  const tie = kid(note, 'Tie');
  const truthy = (value) => value === 'true' || value === '1';
  return {
    origin: truthy(tie?.attrs?.origin),
    destination: truthy(tie?.attrs?.destination)
  };
}

function noteTech(note) {
  const slide = noteProp(note, 'Slide');
  return {
    hopoOrigin: noteFlag(note, 'HopoOrigin'),
    hopoDestination: noteFlag(note, 'HopoDestination'),
    slide: Boolean(slide),
    slideFlags: slide ? intText(slide, 'Flags', 0) : 0,
    tie: noteTie(note)
  };
}

// GPIF 的推弦点：BendOffset 是 0–60 的音符时值百分比，BendValue 是 1/4 音步进。
// 统一成 at（0–1）与 semitones（半音），渲染与调度都不再关心 GP 原始刻度。
function bendPoints(note) {
  const prop = noteProp(note, 'Bend') || noteProp(note, 'Bended');
  if (!prop) return null;
  const bend = kid(prop, 'Bend') || prop;
  const pointNodes = kids(bend, 'BendPoint');
  let points;
  if (pointNodes.length) {
    points = pointNodes.map((point) => {
      const offset = Number.parseFloat(textOf(point, 'BendOffset', ''));
      const value = Number.parseFloat(textOf(point, 'BendValue', ''));
      if (!Number.isFinite(offset) || !Number.isFinite(value)) return null;
      return {
        at: Math.max(0, Math.min(1, offset / 60)),
        semitones: Math.max(-12, Math.min(12, value / 2))
      };
    });
  } else {
    // GP8 的简式推弦：Origin / Destination 各给 0–100 的时值百分比与全音百分比。
    const originOffset = bendFloat(note, 'BendOriginOffset');
    const originValue = bendFloat(note, 'BendOriginValue');
    const destinationOffset = bendFloat(note, 'BendDestinationOffset');
    const destinationValue = bendFloat(note, 'BendDestinationValue');
    if (![originOffset, originValue, destinationOffset, destinationValue].every(Number.isFinite)) return null;
    points = [
      { at: Math.max(0, Math.min(1, originOffset / 100)), semitones: originValue / 50 },
      { at: Math.max(0, Math.min(1, destinationOffset / 100)), semitones: destinationValue / 50 }
    ];
  }
  points = points
    .filter(Boolean)
    .sort((a, b) => a.at - b.at);
  if (!points.length || !points.some((point) => point.semitones !== 0)) return null;
  if (points[0].at > 0) points.unshift({ at: 0, semitones: 0 });
  const unique = [];
  for (const point of points) {
    const previous = unique[unique.length - 1];
    if (previous && Math.abs(previous.at - point.at) < 0.0001) unique[unique.length - 1] = point;
    else unique.push(point);
  }
  const max = Math.max(...unique.map((point) => point.semitones));
  const last = unique[unique.length - 1].semitones;
  const kind = unique[0].at === 0 && unique[0].semitones > 0
    ? 'prebend'
    : last < max ? 'release' : 'bend';
  return { points: unique, kind, text: bendText(max) };
}

function bendFloat(note, name) {
  const prop = noteProp(note, name);
  return prop ? Number.parseFloat(textOf(prop, 'Float', '')) : NaN;
}

function bendText(semitones) {
  if (semitones > 0 && semitones < 1) return '¼';
  if (semitones >= 1 && semitones < 1.75) return '½';
  if (semitones >= 1.75 && semitones < 2.5) return 'Full';
  const tones = semitones / 2;
  const whole = Math.floor(tones + 0.01);
  const half = tones - whole >= 0.25 ? '½' : '';
  return `${whole}${half}`;
}

// GP8 常把普通揉弦写在 Beat 的 Properties 下，旧式导出也可能写在 Note 上。
// 只认 `Vibrato`；`VibratoWTremBar` 是摇把颤音，继续走降级，不能混为一谈。
function vibratoOf(note, beat) {
  const prop = noteProp(note, 'Vibrato') || beatProp(beat, 'Vibrato');
  const direct = kid(note, 'Vibrato') || kid(beat, 'Vibrato');
  const node = prop ? (kid(prop, 'Vibrato') || prop) : direct;
  if (!node) return null;
  const strength = textOf(node, 'Strength', '') || textOf(node, 'Type', '') || 'Slight';
  const raw = strength.toLowerCase();
  const depth = raw.includes('wide') || raw === '2'
    ? 60
    : raw.includes('slight') || raw === '1' ? 32 : 40;
  return { strength, rate_hz: 5.5, depth_cents: depth };
}

// GPIF 的 Trill 直接写在 Note 下，文本是辅助音的 MIDI 音高，不是品数。
// 例如主音高音 E 7 品的 Trill 会写 <Trill>72</Trill>，需按本弦空弦换算成品数。
function trillOf(note, openMidi) {
  const prop = noteProp(note, 'Trill');
  const direct = kid(note, 'Trill');
  const node = prop ? (kid(prop, 'Trill') || prop) : direct;
  if (!node) return null;
  const raw = String(node.text || kid(node, 'Trill')?.text || '').trim();
  const midi = Number.parseInt(raw, 10);
  if (!Number.isFinite(midi) || !Number.isFinite(openMidi)) return null;
  const fret = midi - openMidi;
  if (fret < 0 || fret > 24) return null;
  // GPIF 不写 Trill 的交替周期；按 PyGuitarPro 的十六分音符口径固定。
  return { fret, midi, period_ticks: 120, max_changes: 16 };
}

const GRACE_VELOCITIES = {
  PPP: 0.28, PP: 0.36, P: 0.44, MP: 0.52, MF: 0.6, F: 0.7, FF: 0.8, FFF: 0.9
};

// GPIF 的装饰音是独立 Beat，<GraceNotes>BeforeBeat</GraceNotes> 或 OnBeat；
// 这个 Beat 不占小节时间，必须跳过，并把它的音按同弦挂到下一个真实 Beat 上。
function graceNotesOf(graceBeat, noteById, stringCount, rhythmById) {
  const marker = textOf(graceBeat, 'GraceNotes', '');
  if (!marker) return new Map();
  const rhythmRef = kid(graceBeat, 'Rhythm')?.attrs?.ref || '';
  const graceTicks = rhythmTicks(rhythmById.get(rhythmRef));
  const onBeat = marker.toLowerCase() === 'onbeat';
  const leadTicks = Math.max(15, Math.min(onBeat ? 30 : 60, graceTicks || 30));
  const velocity = GRACE_VELOCITIES[textOf(graceBeat, 'Dynamic', 'MF').toUpperCase()] || 0.6;
  const result = new Map();
  for (const noteId of textOf(graceBeat, 'Notes').split(/\s+/).filter(Boolean)) {
    const note = noteById.get(noteId);
    if (!note) continue;
    const stringIndex = intText(noteProp(note, 'String'), 'String', 0);
    const stringNo = Math.max(1, Math.min(stringCount, stringCount - stringIndex));
    const fret = intText(noteProp(note, 'Fret'), 'Fret', 0);
    if (fret < 0 || fret > 24) continue;
    if (!result.has(stringNo)) result.set(stringNo, []);
    result.get(stringNo).push({
      string: stringNo,
      fret,
      on_beat: onBeat,
      lead_ticks: leadTicks,
      duration_ticks: leadTicks,
      velocity,
      hopo_origin: noteFlagOn(note, 'HopoOrigin'),
      hopo_destination: noteFlagOn(note, 'HopoDestination')
    });
  }
  return result;
}

// GP 允许连续多个 Grace Beat 挂在同一主音前；它们必须按谱面顺序保留，
// 例如 3-h-5-p-3 的两个装饰音是 3 和 5，不能被后一个 Beat 覆盖。
function mergeGraceMaps(maps) {
  const merged = new Map();
  for (const map of maps) {
    for (const [stringNo, notes] of map) {
      if (!merged.has(stringNo)) merged.set(stringNo, []);
      merged.get(stringNo).push(...notes);
    }
  }
  return merged;
}

function kindFret(kindValue) {
  const value = kindFretBody(kindValue);
  if (typeof value?.fret === 'number') return Math.round(value.fret);
  if (typeof value?.harmonic === 'number') return Math.round(value.harmonic);
  if (typeof value?.harmonic?.fret === 'number') return Math.round(value.harmonic.fret);
  return null;
}

function kindFretBody(kindValue) {
  return kindValue?.note?.fret || kindValue?.pluck?.fret || null;
}

function noteCountForTrack(masterBars, barById, voiceById, beatById, trackIndex) {
  let total = 0;
  for (const masterBar of masterBars) {
    const barIds = textOf(masterBar, 'Bars').split(/\s+/).filter(Boolean);
    const bar = barById.get(barIds[trackIndex]);
    if (!bar) continue;
    for (const voiceId of textOf(bar, 'Voices').split(/\s+/).filter(Boolean)) {
      if (Number(voiceId) < 0) continue;
      const voice = voiceById.get(voiceId);
      if (!voice) continue;
      for (const beatId of textOf(voice, 'Beats').split(/\s+/).filter(Boolean)) {
        const beat = beatById.get(beatId);
        if (beat) total += textOf(beat, 'Notes').split(/\s+/).filter(Boolean).length;
      }
    }
  }
  return total;
}

const NOTE_VALUES = {
  Long: 7680,
  DoubleWhole: 3840,
  Whole: 1920,
  Half: 960,
  Quarter: 480,
  Eighth: 240,
  '16th': 120,
  '32nd': 60,
  '64th': 30,
  '128th': 15,
  '256th': 8
};

function rhythmMarks(rhythm) {
  const dot = kid(rhythm, 'AugmentationDot');
  const dots = Number.parseInt(dot?.attrs?.count || '0', 10) || 0;
  const tuplet = kid(rhythm, 'PrimaryTuplet');
  const num = Number.parseFloat(tuplet?.attrs?.num || '0') || 0;
  const den = Number.parseFloat(tuplet?.attrs?.den || '0') || 0;
  return { dots, tuplet: num > 0 && den > 0 ? { num, den } : null };
}

// 记谱时值（不含三连音压缩）：符尾层数、附点判断都以它为准
function rhythmNotatedTicks(rhythm, marks = rhythmMarks(rhythm)) {
  if (!rhythm) return PPQ;
  let value = NOTE_VALUES[textOf(rhythm, 'NoteValue', 'Quarter')] || PPQ;
  if (marks.dots) value *= 2 - 0.5 ** marks.dots;
  return Math.max(1, Math.round(value));
}

function rhythmTicks(rhythm, marks = rhythmMarks(rhythm)) {
  if (!rhythm) return PPQ;
  let value = rhythmNotatedTicks(rhythm, marks);
  if (marks.tuplet) value *= marks.tuplet.den / marks.tuplet.num;
  return Math.max(1, Math.round(value));
}

const HARMONIC_INTERVALS = new Map([[12, 12], [7, 19], [5, 24], [4, 28], [3, 31]]);

// S2-A6：自然泛音的音高按谐波算，不再沿用同品普通音高。
// 触点位置 → 第 n 次泛音：12 品 2 次（+12）、7 / 19 品 3 次（+19）、5 / 24 品 4 次（+24）、
// 4 / 9 / 16 品 5 次（+28）、3 品 6 次（+31）。表外的泛音位退回同品普通音高并计一笔降级。
const NATURAL_HARMONIC_INTERVALS = new Map([
  [12, 12], [19, 19], [7, 19], [24, 24], [5, 24], [4, 28], [9, 28], [16, 28], [3, 31]
]);

// GPIF 的 Pitch 是书写音高；人工 / pinch 泛音用它作为实际发声，缺省时按触弦点补八度。
function pitchMidiOf(node) {
  const pitch = node ? kid(node, 'Pitch') : null;
  if (!pitch) return null;
  const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[textOf(pitch, 'Step', '').toUpperCase()];
  if (base === undefined) return null;
  const octave = intText(pitch, 'Octave', NaN);
  if (!Number.isFinite(octave)) return null;
  const accidental = textOf(pitch, 'Accidental', '').trim().toLowerCase();
  let alter = 0;
  if (accidental === 'sharp' || accidental === '#') alter = 1;
  else if (accidental === 'flat' || accidental === 'b' || accidental === '♭') alter = -1;
  else if (accidental === '##' || accidental === 'doublesharp') alter = 2;
  else if (accidental === 'bb' || accidental === 'doubleflat') alter = -2;
  const midi = (octave + 1) * 12 + base + alter;
  return midi >= 0 && midi <= 127 ? midi : null;
}

function harmonicMidiOf(note) {
  return pitchMidiOf(noteProp(note, 'ConcertPitch'))
    ?? pitchMidiOf(noteProp(note, 'TransposedPitch'));
}

function harmonicOf(note, openMidi) {
  const type = harmonicKind(note);
  if (!type) return null;
  const fret = intText(noteProp(note, 'Fret'), 'Fret', 0);
  const rawHfret = textOf(noteProp(note, 'HarmonicFret'), 'HFret', '');
  const hfretValue = Number.parseFloat(rawHfret);
  const hfret = Number.isFinite(hfretValue) ? hfretValue : null;
  if (type === 'natural') {
    const node = Number.isFinite(hfret) ? Math.round(hfret) : Math.round(fret);
    const interval = NATURAL_HARMONIC_INTERVALS.get(node);
    if (Number.isFinite(openMidi) && Number.isFinite(interval)) {
      const midi = openMidi + interval;
      if (midi >= 0 && midi <= 127) {
        return { fret, type, hfret, midi, source: 'harmonic', fallback: false };
      }
    }
    return { fret, type, hfret, midi: null, source: 'same-fret', fallback: true };
  }
  const provided = harmonicMidiOf(note);
  if (Number.isFinite(provided)) {
    return { fret, type, hfret, midi: provided, source: 'pitch', fallback: false };
  }
  if (Number.isFinite(openMidi)) {
    const interval = HARMONIC_INTERVALS.get(Math.round(hfret)) ?? 12;
    const midi = openMidi + fret + interval;
    if (midi >= 0 && midi <= 127) {
      return { fret, type, hfret, midi, source: 'interval', fallback: true };
    }
  }
  return { fret, type, hfret, midi: null, source: 'none', fallback: true };
}

function fretOf(note, beat = null, openMidi = NaN) {
  const palmMuted = noteFlagOn(note, 'PalmMute');
  const staccato = noteStaccato(note);
  // GP8 常把 LetRing / Ghost 写在 Beat 的 Properties 下，旧式导出也可能写在 Note 上。
  const letRing = noteFlagOn(note, 'LetRing') || noteFlagOn(beat, 'LetRing');
  const ghost = noteFlagOn(note, 'Ghost') || noteFlagOn(beat, 'Ghost');
  let value;
  if (noteFlagOn(note, 'Muted')) {
    value = { muted: {} };
  } else {
    const harmonic = harmonicOf(note, openMidi);
    if (harmonic) value = { harmonic };
    else value = { fret: intText(noteProp(note, 'Fret'), 'Fret', 0) };
  }
  if (palmMuted) value.palm_muted = {};
  if (staccato) value.staccato = {};
  if (letRing) value.let_ring = {};
  if (ghost) value.ghost = {};
  return value;
}

function noteKind(note, stringCount = 6, beat = null, pitches = null) {
  const stringIndex = intText(noteProp(note, 'String'), 'String', 0);
  const stringNo = stringCount - stringIndex;
  const openMidi = Array.isArray(pitches) ? Number(pitches[stringCount - stringNo]) : NaN;
  const trill = trillOf(note, openMidi);
  const value = { note: { string: Math.max(1, Math.min(6, stringNo)), fret: fretOf(note, beat, openMidi) } };
  if (trill) value.note.trill = trill;
  return value;
}

function keyName(masterBar) {
  const key = kid(masterBar, 'Key');
  if (!key) return 'C major';
  const count = intText(key, 'AccidentalCount', 0);
  const mode = textOf(key, 'Mode', 'Major').toLowerCase();
  const major = {
    0: 'C', 1: 'G', 2: 'D', 3: 'A', 4: 'E', 5: 'B', 6: 'F#', 7: 'C#',
    '-1': 'F', '-2': 'Bb', '-3': 'Eb', '-4': 'Ab', '-5': 'Db', '-6': 'Gb', '-7': 'Cb'
  };
  const minor = {
    0: 'A', 1: 'E', 2: 'B', 3: 'F#', 4: 'C#', 5: 'G#', 6: 'D#', 7: 'A#',
    '-1': 'D', '-2': 'G', '-3': 'C', '-4': 'F', '-5': 'Bb', '-6': 'Eb', '-7': 'Ab'
  };
  const name = (mode === 'minor' ? minor : major)[count] || 'C';
  return `${name} ${mode === 'minor' ? 'minor' : 'major'}`;
}

function repeatCountOf(measure) {
  const count = Number.parseInt(measure?.repeat_count, 10);
  return Number.isInteger(count) && count > 0 ? count : 2;
}

// GP 把反复结束线放在结尾之后：先找出反复块，再把块内连续结尾分组。
// 结尾值就是遍号；某遍没有显式结尾时沿用最后一组，兼容只有「1 / 2」而 repeat count > 2 的谱。
function collectEndingGroups(measures, start, close, scanEnd, count, issues) {
  const markers = [];
  for (let k = start; k <= scanEnd; k += 1) {
    const values = measures[k]._ending_values || [];
    if (!values.length) continue;
    markers.push({ index: k, passes: [...new Set(values.filter((value) => Number.isInteger(value) && value > 0))] });
  }
  const groups = [];
  for (let i = 0; i < markers.length; i += 1) {
    const marker = markers[i];
    const next = markers[i + 1];
    let end;
    if (next) end = next.index - 1;
    else if (marker.index > close) end = marker.index;
    else if (marker.index >= close) end = marker.index;
    else end = close - 1;
    if (!marker.passes.length) continue;
    const previous = groups[groups.length - 1];
    if (previous && previous.end + 1 === marker.index && previous.passes.join(',') === marker.passes.join(',')) {
      previous.end = end;
      continue;
    }
    groups.push({ start: marker.index, end, passes: marker.passes });
  }
  const unsupported = groups.filter((group) => group.passes.some((pass) => pass > count));
  if (unsupported.length) {
    issues.push({
      level: 'Warning',
      code: 'ending_unsupported',
      count: unsupported.length,
      message: `第 ${start + 1}–${close + 1} 小节含超过反复次数 ${count} 的结尾 ${unsupported.flatMap((group) => group.passes.filter((pass) => pass > count)).join(', ')}，按最后一组结尾播放`
    });
  }
  return groups;
}

const DIRECTION_TARGETS = new Map([
  ['fine', 'fine'],
  ['segno', 'segno'],
  ['segnosegno', 'segno_segno'],
  ['coda', 'coda'],
  ['doublecoda', 'double_coda']
]);

const DIRECTION_JUMPS = new Map([
  ['dacapo', { jump: 'da_capo' }],
  ['dasegno', { jump: 'da_segno' }],
  ['dasegnosegno', { jump: 'da_segno_segno' }],
  ['dacoda', { jump: 'da_coda' }],
  ['dadoublecoda', { jump: 'da_double_coda' }],
  ['dacapoalcoda', { jump: 'da_capo', al: 'coda' }],
  ['dacapoaldoublecoda', { jump: 'da_capo', al: 'double_coda' }],
  ['dacapoalfine', { jump: 'da_capo', al: 'fine' }],
  ['dasegnoalcoda', { jump: 'da_segno', al: 'coda' }],
  ['dasegnoaldoublecoda', { jump: 'da_segno', al: 'double_coda' }],
  ['dasegnoalfine', { jump: 'da_segno', al: 'fine' }],
  ['dasegnosegnoalcoda', { jump: 'da_segno_segno', al: 'coda' }],
  ['dasegnosegnoaldoublecoda', { jump: 'da_segno_segno', al: 'double_coda' }],
  ['dasegnosegnoalfine', { jump: 'da_segno_segno', al: 'fine' }]
]);

function directionKey(raw) {
  return String(raw || '').toLowerCase().replace(/[^a-z]/g, '');
}

// GPIF 的 Directions 只有 Target / Jump 两个子节点；al Coda / al Fine 既可能
// 直接写在 Jump 里，也可能要靠谱面里的目标来推断，因此统一保留为可选 al。
function parseDirections(masterBar) {
  const node = kid(masterBar, 'Directions');
  if (!node) return null;
  const target = DIRECTION_TARGETS.get(directionKey(textOf(node, 'Target', ''))) || null;
  const jump = DIRECTION_JUMPS.get(directionKey(textOf(node, 'Jump', ''))) || null;
  if (!target && !jump) return null;
  return {
    ...(target ? { target } : {}),
    ...(jump || {})
  };
}

function navigationContext(measures) {
  const targets = { segno: [], segno_segno: [], coda: [], double_coda: [], fine: [] };
  for (const measure of measures) {
    const target = measure.navigation?.target;
    if (target && targets[target]) targets[target].push(measure.index);
  }
  const doubleCodaTarget = targets.double_coda.length ? targets.double_coda[targets.double_coda.length - 1] : null;
  const codaDestination = targets.coda.length ? targets.coda[targets.coda.length - 1] : null;
  const codaTarget = doubleCodaTarget ?? codaDestination;
  // GP 用同一个 Coda 记号表示“To Coda 落点”和“尾段入口”的情况很常见：
  // 出现两次时取第一个作 To Coda 落点、最后一个作尾段；Coda + Double Coda
  // 并存时，单 Coda 是 To Coda 落点，Double Coda 才是尾段。
  let toCodaPoint = null;
  if (doubleCodaTarget !== null) {
    if (targets.coda.length) toCodaPoint = targets.coda[0];
    else if (targets.double_coda.length > 1) toCodaPoint = targets.double_coda[0];
  } else if (targets.coda.length > 1) {
    toCodaPoint = targets.coda[0];
  }
  if (toCodaPoint === codaTarget) toCodaPoint = null;
  if (toCodaPoint !== null) measures[toCodaPoint].navigation.to_coda = true;
  return {
    targets,
    codaTarget,
    doubleCodaTarget,
    toCodaPoint,
    fine: targets.fine[0] ?? null,
    segno: targets.segno[0] ?? targets.segno_segno[0] ?? null,
    segnoSegno: targets.segno_segno[0] ?? null
  };
}

function navigationList(measures) {
  const list = [];
  for (const measure of measures) {
    const nav = measure.navigation;
    if (!nav) continue;
    list.push({
      measure: measure.index + 1,
      ...(nav.jump ? { jump: nav.jump } : {}),
      ...(nav.al ? { al: nav.al } : {}),
      ...(nav.target ? { target: nav.target } : {}),
      ...(nav.to_coda ? { to_coda: true } : {})
    });
  }
  return list;
}

function applyDirections(measures, baseSteps, context, issues) {
  const steps = [];
  let jumped = false;
  let codaJumped = false;
  let baseIndex = 0;
  let linearIndex = null;
  const append = (measureIndex, pass) => steps.push({ measure_index: measureIndex, pass });
  const startLinear = (measureIndex) => {
    linearIndex = measureIndex;
    baseIndex = baseSteps.length;
  };
  // 这一小节在展开后的顺序里是否还会再经过一次
  const hasLaterPass = (measureIndex) => {
    for (let k = baseIndex; k < baseSteps.length; k += 1) {
      if (baseSteps[k].measure_index === measureIndex) return true;
    }
    return false;
  };
  const warn = (code, message) => issues.push({ level: 'Warning', code, message });

  while (true) {
    let index;
    let pass;
    if (linearIndex !== null) {
      if (linearIndex >= measures.length) break;
      index = linearIndex;
      pass = 2;
      linearIndex += 1;
    } else {
      if (baseIndex >= baseSteps.length) break;
      const step = baseSteps[baseIndex];
      baseIndex += 1;
      index = step.measure_index;
      pass = step.pass;
    }

    const nav = measures[index].navigation;
    append(index, pass);

    // Fine 只在已经发生过回跳后生效；第一次顺序经过时只当谱面记号。
    if (nav?.target === 'fine' && jumped) break;

    // D.S./D.C. 回跳后到达 To Coda 落点：本小节照常播放，随后切到尾段。
    if (nav?.to_coda && jumped && !codaJumped) {
      if (context.codaTarget === null) {
        warn('direction_target', `第 ${index + 1} 小节为 To Coda，但谱面没有 Coda 目标，保留线性顺序`);
      } else {
        codaJumped = true;
        startLinear(context.codaTarget);
        continue;
      }
    }

    const jump = nav?.jump;
    if (!jump) continue;

    if (jump === 'da_coda' || jump === 'da_double_coda') {
      const target = jump === 'da_double_coda'
        ? (context.doubleCodaTarget ?? context.codaTarget)
        : context.codaTarget;
      if (target === null) {
        warn('direction_target', `第 ${index + 1} 小节为 ${jump}，但谱面没有对应 Coda 目标，保留线性顺序`);
        continue;
      }
      if (target <= index) {
        warn('direction_loop', `第 ${index + 1} 小节的 ${jump} 目标在第 ${target + 1} 小节，不是向前跳，已忽略以避免循环`);
        continue;
      }
      // 演奏惯例：To Coda 落在反复段里时，前面几遍照常往下走，只在最后一次
      // 经过这一小节时进尾段。否则第一遍就会跳走，反复段整段被吞掉。
      if (linearIndex === null && hasLaterPass(index)) continue;
      if (codaJumped) {
        warn('direction_nested', `第 ${index + 1} 小节重复出现 Coda 跳转，首版只处理一次，已忽略`);
        continue;
      }
      codaJumped = true;
      jumped = true;
      startLinear(target);
      continue;
    }

    if (jumped) {
      warn('direction_nested', `第 ${index + 1} 小节再次出现 ${jump}，首版只处理单层回跳，已忽略`);
      continue;
    }

    let target = null;
    if (jump === 'da_capo') target = measures[0]?.is_pickup ? 1 : 0;
    else if (jump === 'da_segno') target = context.segno;
    else if (jump === 'da_segno_segno') target = context.segnoSegno ?? context.segno;
    if (target === null) {
      warn('direction_target', `第 ${index + 1} 小节为 ${jump}，但谱面没有对应目标，保留线性顺序`);
      continue;
    }
    if (target >= index) {
      warn('direction_loop', `第 ${index + 1} 小节的 ${jump} 目标在第 ${target + 1} 小节，不是回跳，已忽略以避免循环`);
      continue;
    }

    jumped = true;
    if (nav.al === 'coda' && context.toCodaPoint === null) {
      warn('direction_target', `第 ${index + 1} 小节为 ${jump} al Coda，但谱面没有 To Coda 落点，按普通回跳播放`);
    }
    if (nav.al === 'fine' && context.fine === null) {
      warn('direction_target', `第 ${index + 1} 小节为 ${jump} al Fine，但谱面没有 Fine，按普通回跳播放`);
    }
    startLinear(target);
  }
  return steps;
}

function buildGpPlayOrder(measures, issues) {
  const steps = [];
  const repeatBlocks = [];
  const endings = [];
  let primaryCount = 2;
  let hasRepeat = false;
  const append = (measure, pass) => {
    steps.push({ measure_index: measure.index, pass });
  };
  const appendRange = (from, to, pass) => {
    for (let k = from; k <= to; k += 1) append(measures[k], pass);
  };

  // GP 允许同一个 |: 后面出现多条 :|，形成共享起点的嵌套反复。
  // 每个 start 到下一个 |: 之间，所有 :| 都归这个起点；最后一个 :| 是外层，前面的都是内层。
  const starts = [];
  for (let i = 0; i < measures.length; i += 1) {
    if (measures[i].repeat_start) starts.push(i);
  }
  const blocksByStart = new Map();
  for (let s = 0; s < starts.length; s += 1) {
    const start = starts[s];
    const limit = s + 1 < starts.length ? starts[s + 1] : measures.length;
    const closes = [];
    for (let j = start + 1; j < limit; j += 1) {
      if (measures[j].repeat_end) closes.push(j);
    }
    if (!closes.length) continue;
    hasRepeat = true;
    blocksByStart.set(start, closes.map((close) => ({
      start,
      close,
      count: repeatCountOf(measures[close]),
      groups: [],
      bodyEnd: close,
      contentEnd: close
    })));
  }

  for (const [start, blocks] of blocksByStart) {
    const outer = blocks[blocks.length - 1];
    const startIndex = starts.indexOf(start);
    const scanEnd = startIndex + 1 < starts.length ? starts[startIndex + 1] - 1 : measures.length - 1;
    const count = outer.count;
    if (!repeatBlocks.length) primaryCount = count;

    const groups = collectEndingGroups(measures, start, outer.close, scanEnd, count, issues);
    outer.groups = groups;
    outer.bodyEnd = groups.length ? groups[0].start - 1 : outer.close;
    outer.contentEnd = groups.length ? groups[groups.length - 1].end : outer.close;
    for (let b = blocks.length - 1; b >= 0; b -= 1) {
      repeatBlocks.push({
        startMeasure: blocks[b].start + 1,
        endMeasure: blocks[b].close + 1,
        count: blocks[b].count
      });
    }

    for (const group of groups) {
      const label = group.passes.join(',');
      for (let k = group.start; k <= group.end; k += 1) {
        const measure = measures[k];
        measure.ending = group.passes[0];
        measure.ending_passes = [...group.passes];
        measure.ending_label = label;
        measure.ending_start = group.start;
        measure.ending_end = group.end;
      }
      endings.push({ startMeasure: group.start + 1, endMeasure: group.end + 1, passes: [...group.passes] });
    }
    if (groups.length) {
      issues.push({
        level: 'Info',
        code: 'repeat_normalized',
        message: `第 ${start + 1}–${outer.close + 1} 小节反复块含 ${groups.length} 组结尾，已按实际演奏顺序生成 play_order`
      });
    }
  }

  const pickBlock = (start, limit, excludeClose) => {
    const blocks = blocksByStart.get(start) || [];
    let found = null;
    for (const block of blocks) {
      if (block.close > limit || block.close === excludeClose) continue;
      if (!found || block.close > found.close) found = block;
    }
    return found;
  };

  let expandBlock;
  const expandRange = (from, to, pass, excludeClose = -1) => {
    let i = from;
    while (i <= to) {
      if (measures[i].repeat_start) {
        const block = pickBlock(i, to, excludeClose);
        if (block) {
          expandBlock(block);
          i = block.contentEnd + 1;
          continue;
        }
      }
      append(measures[i], pass);
      i += 1;
    }
  };

  // 展开一个反复块：每一遍先展开块内（内层反复继续递归），再按遍号附上外层结尾。
  expandBlock = (block) => {
    for (let pass = 1; pass <= block.count; pass += 1) {
      if (block.bodyEnd >= block.start) expandRange(block.start, block.bodyEnd, pass, block.close);
      if (block.groups.length) {
        const group = block.groups.find((item) => item.passes.includes(pass)) || block.groups[block.groups.length - 1];
        appendRange(group.start, group.end, pass);
      }
    }
  };

  expandRange(0, measures.length - 1, 1);

  const baseSteps = hasRepeat
    ? steps
    : measures.map((measure) => ({ measure_index: measure.index, pass: 1 }));
  const context = navigationContext(measures);
  const directional = applyDirections(measures, baseSteps, context, issues);
  const changed = directional.length !== baseSteps.length
    || directional.some((step, i) => step.measure_index !== baseSteps[i]?.measure_index);

  return {
    playOrder: (hasRepeat || changed) ? directional : null,
    repeatCount: primaryCount,
    repeatBlocks,
    endings,
    directions: navigationList(measures)
  };
}

function tuningLabel(strings) {
  const labels = stringLabelsForTuning(strings);
  return [6, 5, 4, 3, 2, 1].map((no) => labels[no]).join(' ');
}

function addTieItem(measures, source, target, stats, seen) {
  const measure = measures[source.measureIndex];
  if (!measure) return;
  const tick = target.absTick - measure.start_tick;
  if (!(tick > source.item.tick)) return;
  const key = `${source.measureIndex}:${tick}:${source.stringNo}`;
  if (seen.has(key)) return;
  seen.add(key);
  measure.items.push({
    tick,
    duration: target.item.duration,
    voice: 0,
    kind: kind.tie(source.item.tick, source.stringNo),
    modifiers: []
  });
  stats.tie += 1;
}

// GPIF Slide@Flags 位：1 移滑、2 连滑、4 下滑、8 上滑、16 由下进入、32 由上进入、
// 64 拨片下滑、128 拨片上滑。滑入与滑出可以同时存在（例如 17 = 16 + 1）。
function slideOutKind(flags) {
  const bits = Number(flags) || 0;
  if (bits & 1) return 'shift';
  if (bits & 2) return 'legato';
  if (bits & 4) return 'outDown';
  if (bits & 8) return 'outUp';
  if (bits & 64) return 'pickDown';
  if (bits & 128) return 'pickUp';
  return '';
}

function slideInKind(flags) {
  const bits = Number(flags) || 0;
  if (bits & 16) return 'below';
  if (bits & 32) return 'above';
  return '';
}

// GPIF 的技巧都挂在单个 Note 上；这里按同弦前后音配对，生成现有渲染器认识的 modifier。
// 同时写入目标音的绝对 tick / 弦号，音频层据此只拨一次弦，再改音高或延长时值。
function applyTechniques(measures, entries, issues) {
  const stats = {
    tie: 0, hammer: 0, pull: 0, slide: 0, slideIn: 0, strum: 0, arpeggio: 0, lyrics: 0, accent: 0,
    rest: 0, dotted: 0, tuplet: 0, harmonic: 0, palmMute: 0, cut: 0, bend: 0, vibrato: 0,
    letRing: 0, ghost: 0, trill: 0, grace: 0, skipped: 0
  };
  const seenTies = new Set();
  const byString = new Map();

  for (const entry of entries) {
    if (entry.fret === null) continue;
    const key = `${entry.stringNo}:${entry.voiceOrder}`;
    if (!byString.has(key)) byString.set(key, []);
    byString.get(key).push(entry);
  }

  for (const group of byString.values()) {
    group.sort((a, b) => a.absTick - b.absTick);
    for (let i = 0; i < group.length; i += 1) {
      const entry = group[i];
      if (!entry.tech.tie.destination) continue;
      const prev = group[i - 1];
      if (!prev || !prev.tech.tie.origin || prev.fret !== entry.fret) {
        stats.skipped += 1;
        continue;
      }
      addTieItem(measures, prev, entry, stats, seenTies);
    }

    for (let i = 0; i < group.length - 1; i += 1) {
      const prev = group[i];
      const next = group[i + 1];
      if (prev.absTick === next.absTick) continue;

      const hopo = next.tech.hopoDestination || prev.tech.hopoOrigin;
      if (hopo && !next.tech.tie.destination && prev.fret !== next.fret) {
        const target = next.fret;
        const meta = { target_tick: next.absTick, target_string: prev.stringNo };
        if (target > prev.fret) {
          prev.item.modifiers.push(modifier.hammer(target, meta));
          stats.hammer += 1;
        } else if (target < prev.fret) {
          prev.item.modifiers.push(modifier.pull(target, meta));
          stats.pull += 1;
        } else {
          stats.skipped += 1;
        }
      } else if (hopo && !next.tech.tie.destination) {
        stats.skipped += 1;
      }

      const slideIn = slideInKind(prev.tech.slideFlags);
      if (slideIn) {
        prev.item.modifiers.push(modifier.slideIn(slideIn, { flags: prev.tech.slideFlags }));
        stats.slideIn += 1;
      }
      const slideOut = slideOutKind(prev.tech.slideFlags);
      if (slideOut) {
        if (next.tech.tie.destination || prev.fret === next.fret) {
          stats.skipped += 1;
        } else {
          // 4/8 的走向以 Flags 为准；1/2 由前后品数决定。
          const direction = slideOut === 'outDown'
            ? 'Down'
            : slideOut === 'outUp'
              ? 'Up'
              : next.fret > prev.fret ? 'Up' : 'Down';
          prev.item.modifiers.push(modifier.slide(next.fret, direction, {
            kind: slideOut,
            target_tick: next.absTick,
            target_string: prev.stringNo
          }));
          stats.slide += 1;
        }
      }
    }
  }

  for (const measure of measures) {
    for (const item of measure.items || []) {
      if (item.kind?.rest) stats.rest += 1;
      if (item.kind?.strum) {
        if (item.kind.strum.technique === 'arpeggio') stats.arpeggio += 1;
        else stats.strum += 1;
      }
      if (item.kind?.strum?.accent || (item.modifiers || []).some((m) => m.accent)) stats.accent += 1;
      if ((item.modifiers || []).some((m) => m.dotted)) stats.dotted += 1;
      if ((item.modifiers || []).some((m) => m.tuplet)) stats.tuplet += 1;
      if ((item.modifiers || []).some((m) => m.cut)) stats.cut += 1;
      if ((item.modifiers || []).some((m) => m.bend)) stats.bend += 1;
      if ((item.modifiers || []).some((m) => m.vibrato)) stats.vibrato += 1;
      if ((item.modifiers || []).some((m) => m.trill)) stats.trill += 1;
      for (const modifier of item.modifiers || []) {
        if (modifier.grace) stats.grace += modifier.grace.notes?.length || 1;
      }
      const fretBody = kindFretBody(item.kind);
      if (fretBody?.harmonic !== undefined) stats.harmonic += 1;
      if (fretBody?.palm_muted) stats.palmMute += 1;
      if (fretBody?.let_ring) stats.letRing += 1;
      if (fretBody?.ghost) stats.ghost += 1;
    }
    stats.lyrics += (measure.lyrics || []).length;
  }

  return stats;
}

const MAPPED_LABELS = [
  ['tie', '延音线'],
  ['hammer', '击弦'],
  ['pull', '勾弦'],
  ['slide', '滑音'],
  ['slideIn', '滑入'],
  ['strum', '扫弦'],
  ['arpeggio', '琶音'],
  ['lyrics', '歌词'],
  ['accent', '重音'],
  ['rest', '休止'],
  ['dotted', '附点'],
  ['tuplet', '三连音'],
  ['harmonic', '泛音'],
  ['bend', '推弦'],
  ['vibrato', '揉弦'],
  ['letRing', 'Let Ring'],
  ['ghost', '幽灵音'],
  ['trill', '震音'],
  ['grace', '装饰音'],
  ['palmMute', '手掌闷音'],
  ['cut', '切音']
];

const DEGRADED_FLAGS = [
  ['vibrato', '摇把颤音', ['VibratoWTremBar']],
  ['tap', '点弦', ['Tap', 'Tapping']],
  ['slap', 'Slap', ['Slap']],
  ['pop', 'Pop', ['Pop']]
];

function issueCount(issues, code) {
  return issues
    .filter((issue) => issue.code === code)
    .reduce((sum, issue) => sum + (Number(issue.count) || 1), 0);
}

function harmonicKind(note) {
  if (noteFlagOn(note, 'PinchHarmonic')) return 'pinch';
  const harmonic = noteProp(note, 'HarmonicType');
  const type = harmonic ? textOf(harmonic, 'HType', '').toLowerCase() : '';
  if (type && type !== 'noharmonic') {
    if (type === 'natural') return 'natural';
    if (type === 'pinch') return 'pinch';
    return 'artificial';
  }
  // 只有 <Harmonic><Enable/></Harmonic> 没写类型时，GP 按自然泛音处理。
  return noteFlagOn(note, 'Harmonic') ? 'natural' : '';
}

function buildImportReport({ tracksCount, trackIndex, trackName, measures, noteEntries, techStats, issues, tuning, capo, tempo, timeSignature, repeatCount, repeatBlocks = [], endings = [], directions = [], playOrder }) {
  const noteCount = noteEntries.length;
  const mutedCount = noteEntries.filter((entry) => {
    const fret = kindFretBody(entry.item.kind);
    return Boolean(fret?.muted);
  }).length;
  const chordCount = measures.reduce((sum, measure) => sum + (measure.chords?.length || 0), 0);
  const timeSignatureChanges = [];
  let previousTimeSignature = measures[0]?.time_signature || null;
  for (let index = 1; index < measures.length; index += 1) {
    const ts = measures[index].time_signature;
    if (!ts) continue;
    if (!previousTimeSignature
      || ts.numerator !== previousTimeSignature.numerator
      || ts.denominator !== previousTimeSignature.denominator) {
      timeSignatureChanges.push({
        measure: index + 1,
        timeSignature: `${ts.numerator}/${ts.denominator}`
      });
    }
    previousTimeSignature = ts;
  }

  const sounding = noteEntries
    .filter((entry) => !kindFretBody(entry.item.kind)?.muted)
    .map((entry) => ({
      start: entry.absTick,
      end: entry.absTick + (Number(entry.item.duration) || 0)
    }));
  const firstTick = sounding.length ? Math.min(...sounding.map((item) => item.start)) : null;
  const lastTick = sounding.length ? Math.max(...sounding.map((item) => item.end)) : null;

  const mapped = [
    { key: 'note', label: '音符', count: noteCount },
    { key: 'chord', label: '和弦名', count: chordCount },
    ...MAPPED_LABELS.map(([key, label]) => ({ key, label, count: techStats[key] || 0 })),
    { key: 'muted', label: '死音', count: mutedCount }
  ].filter((item) => item.count > 0);

  const flagCounts = new Map();
  let naturalHarmonic = 0;
  let naturalHarmonicFallback = 0;
  let harmonicFallback = 0;
  for (const entry of noteEntries) {
    for (const [key, , names] of DEGRADED_FLAGS) {
      if (names.some((name) => noteFlagOn(entry.note, name) || noteFlagOn(entry.beat, name))) {
        flagCounts.set(key, (flagCounts.get(key) || 0) + 1);
        break;
      }
    }
    const harmonic = kindFretBody(entry.item.kind)?.harmonic;
    if (harmonic && typeof harmonic === 'object') {
      if (harmonic.type === 'natural') {
        if (harmonic.fallback) naturalHarmonicFallback += 1;
        else naturalHarmonic += 1;
      } else if (harmonic.fallback) harmonicFallback += 1;
    } else if (harmonic !== undefined) {
      // 旧式数字写法（harmonic: 12）没有泛音位信息，按同品普通音处理。
      naturalHarmonicFallback += 1;
    }
  }

  const degraded = [
    ...[...flagCounts].map(([key, count]) => ({
      key,
      label: DEGRADED_FLAGS.find(([flagKey]) => flagKey === key)?.[1] || key,
      count
    })),
    { key: 'natural_harmonic_fallback', label: '自然泛音位置不在谐波表内，按同品普通音高', count: naturalHarmonicFallback },
    { key: 'artificial_harmonic_fallback', label: '人工 / pinch 泛音缺实际音高，按八度上移', count: harmonicFallback },
    { key: 'technique_target', label: '技巧目标缺失，保留普通音', count: techStats.skipped || 0 },
    { key: 'voice_conflict', label: '双声部同弦冲突，保留主声部', count: issueCount(issues, 'voice_conflict') }
  ].filter((item) => item.count > 0);

  const ignored = [
    { key: 'tempo_change', label: '曲中变速', count: issueCount(issues, 'tempo_change') },
    { key: 'other_tracks', label: '非采用轨', count: Math.max(0, tracksCount - 1) }
  ].filter((item) => item.count > 0);

  const unsupported = [
    {
      key: 'ending_span',
      label: '超出反复次数的结尾，按最后一组播放',
      count: issueCount(issues, 'ending_unsupported')
    }
  ].filter((item) => item.count > 0);

  const total = (items) => items.reduce((sum, item) => sum + item.count, 0);
  const detail = (items) => (items.length ? items.map((item) => `${item.label} ${item.count}`).join('、') : '无');
  const summary = (items) => `${items.length} 类 / ${total(items)} 项`;
  const repeatText = playOrder ? ` · 反复 ${repeatCount} 遍` : '';
  const meterText = timeSignatureChanges.length
    ? ` · 变拍 ${timeSignatureChanges.map((item) => `第 ${item.measure} 小节 ${item.timeSignature}`).join('、')}`
    : '';
  const directText = directions.length
    ? ` · 导航 ${directions.length} 处（${directions.map((item) => `第 ${item.measure} 小节 ${item.jump || item.target}${item.to_coda ? ' / To Coda' : ''}`).join('、')}）`
    : '';
  // S2-A6：自然泛音口径改了，报告要说明按哪套谐波算，别让「46 品泛音」当普通音看。
  const notes = naturalHarmonic > 0
    ? [`自然泛音按谐波音高（12 品 2 次 / 7·19 品 3 次 / 5·24 品 4 次 / 4·9·16 品 5 次 / 3 品 6 次）${naturalHarmonic} 处`]
    : [];
  const harmonicText = naturalHarmonic > 0 ? ` · 自然泛音按谐波音高 ${naturalHarmonic} 处` : '';
  const message = `导入报告：轨 ${trackIndex + 1}「${trackName}」 · 调弦 ${tuning.label} · capo ${capo} · ${tempo} BPM · ${timeSignature} · ${measures.length} 小节${repeatText}${meterText}${directText} · ${noteCount} 音符 · 发声 ${firstTick ?? '—'}–${lastTick ?? '—'} tick｜已映射 ${summary(mapped)}：${detail(mapped)}｜降级 ${summary(degraded)}：${detail(degraded)}｜忽略 ${summary(ignored)}：${detail(ignored)}｜不支持 ${summary(unsupported)}：${detail(unsupported)}${harmonicText}`;

  return {
    track: { index: trackIndex, number: trackIndex + 1, name: trackName, totalTracks: tracksCount },
    tuning,
    capo,
    tempo,
    timeSignature,
    measures: measures.length,
    noteCount,
    firstTick,
    lastTick,
    structure: { repeatCount, repeatBlocks, endings, directions, playOrder, timeSignatureChanges },
    mapped,
    degraded,
    ignored,
    unsupported,
    notes,
    message
  };
}

export function parseGpif(xml, { trackIndex = null, trackIndexes = null } = {}) {
  const root = parseXml(xml);
  if (!root) throw new GpImportError('score.gpif 为空或 XML 结构损坏', 'gpif_xml');
  const tracks = kids(kid(root, 'Tracks'), 'Track');
  const masterBars = kids(kid(root, 'MasterBars'), 'MasterBar');
  const bars = kids(kid(root, 'Bars'), 'Bar');
  const voices = kids(kid(root, 'Voices'), 'Voice');
  const beats = kids(kid(root, 'Beats'), 'Beat');
  const notes = kids(kid(root, 'Notes'), 'Note');
  const rhythms = kids(kid(root, 'Rhythms'), 'Rhythm');

  const barById = new Map(bars.map((bar) => [bar.attrs.id, bar]));
  const voiceById = new Map(voices.map((voice) => [voice.attrs.id, voice]));
  const beatById = new Map(beats.map((beat) => [beat.attrs.id, beat]));
  const noteById = new Map(notes.map((note) => [note.attrs.id, note]));
  const rhythmById = new Map(rhythms.map((rhythm) => [rhythm.attrs.id, rhythm]));
  const issues = [];
  const noteEntries = [];

  const summaries = tracks.map((track, index) => {
    const props = trackProps(track);
    const pitches = propText(props, 'Tuning', 'Pitches').split(/\s+/).filter(Boolean).map(Number);
    const name = textOf(track, 'Name', '未命名');
    const instrumentType = textOf(kid(track, 'InstrumentSet'), 'Type', '').toLowerCase();
    const percussion = ['drum', 'percussion'].some((word) => instrumentType.includes(word) || name.toLowerCase().includes(word));
    const count = noteCountForTrack(masterBars, barById, voiceById, beatById, index);
    let reason = '';
    if (percussion) reason = '打击乐轨';
    else if (!count) reason = '空轨';
    else if (pitches.length !== 6) reason = `${pitches.length} 弦`;
    return { index, track, props, pitches, name, percussion, count, reason };
  });
  const selectable = summaries.filter((item) => !item.reason);
  const selectedIndexes = Array.isArray(trackIndexes)
    ? trackIndexes.filter((index) => Number.isInteger(index)).slice(0, 2)
    : null;

  const parseTracks = (indexes) => {
    const results = indexes.map((index) => parseGpif(xml, { trackIndex: index }));
    const failed = results.find((result) => !result.score);
    if (failed) return failed;
    const first = results[0];
    const usedTracks = results.map((result, i) => {
      const source = result.score.tracks[0];
      const summary = summaries.find((item) => item.index === result.trackIndex);
      return {
        ...source,
        id: `guitar-${i + 1}`,
        name: summary?.name || source.name || `轨 ${i + 1}`,
        source_track_index: result.trackIndex,
        capo: Number(result.report?.capo ?? result.score.metadata?.capo ?? 0)
      };
    });
    const trackIds = usedTracks.map((track) => track.id);
    const trackNames = usedTracks.map((track) => track.name);
    const score = {
      ...first.score,
      metadata: {
        ...first.score.metadata,
        track_count: usedTracks.length,
        track_ids: trackIds,
        track_names: trackNames,
        selected_track_id: trackIds[0]
      },
      tracks: usedTracks
    };
    const unusedTracks = summaries
      .filter((item) => !indexes.includes(item.index))
      .map((item) => ({ index: item.index, number: item.index + 1, name: item.name, reason: item.reason || '超出双轨上限' }));
    const issues = results.flatMap((result) => (result.issues || []).filter((issue) => issue.code !== 'import_report'));
    unusedTracks.forEach((item) => {
      issues.push({
        level: 'Info',
        code: 'skip_track',
        message: `未采用轨 ${item.number}「${item.name}」：${item.reason}`
      });
    });
    const used = usedTracks.map((track, i) => ({
      id: track.id,
      index: track.source_track_index,
      number: track.source_track_index + 1,
      name: track.name
    }));
    const baseMessage = String(first.report.message || '').split('｜已采用轨 A「')[0];
    const report = {
      ...first.report,
      track: { ...first.report.track, name: trackNames[0], id: trackIds[0] },
      tracks: usedTracks.map((track, i) => ({
        ...results[i].report.track,
        id: track.id,
        name: trackNames[i],
        sourceIndex: track.source_track_index
      })),
      used_tracks: used,
      unused_tracks: unusedTracks,
      ignored: [
        ...(first.report.ignored || []).filter((item) => item.key !== 'other_tracks'),
        ...(unusedTracks.length ? [{ key: 'other_tracks', label: '未采用轨', count: unusedTracks.length }] : [])
      ],
      message: `导入报告：已采用 ${used.length} 条轨（${used.map((item) => `${item.id === 'guitar-1' ? 'A' : 'B'}「${item.name}」`).join('、')}）${unusedTracks.length ? `｜未采用 ${unusedTracks.map((item) => `轨 ${item.number}「${item.name}」${item.reason}`).join('、')}` : ''}｜${baseMessage.replace(/^导入报告：/, '')}`
    };
    issues.push({ level: 'Info', code: 'import_report', message: report.message });
    return {
      score,
      issues,
      trackIndex: results[0].trackIndex,
      trackIndexes: indexes,
      standardCapacity: first.standardCapacity,
      repeatCount: first.repeatCount,
      techStats: first.techStats,
      report
    };
  };

  if (selectedIndexes) {
    if (!selectedIndexes.length) {
      issues.push({ level: 'Error', code: 'track', message: '没有指定可导入的轨' });
      return { score: null, issues, trackIndex: null };
    }
    const invalid = selectedIndexes.find((index) => index < 0 || index >= tracks.length || summaries[index]?.reason);
    if (invalid !== undefined) {
      const summary = summaries[invalid];
      issues.push({
        level: 'Error',
        code: 'track',
        message: summary
          ? `指定轨 ${invalid + 1}「${summary.name}」不可导入：${summary.reason}`
          : `轨索引 ${invalid} 越界`
      });
      return { score: null, issues, trackIndex: null };
    }
    return parseTracks(selectedIndexes);
  }

  let chosen = null;
  if (trackIndex !== null && trackIndex !== undefined) {
    if (!Number.isInteger(trackIndex) || trackIndex < 0 || trackIndex >= tracks.length) {
      issues.push({ level: 'Error', code: 'track', message: `轨索引 ${trackIndex} 越界` });
      return { score: null, issues, trackIndex: null };
    }
    const summary = summaries[trackIndex];
    if (summary.pitches.length !== 6) {
      issues.push({ level: 'Error', code: 'strings', message: `指定轨 ${summary.name} 为 ${summary.pitches.length} 弦，拒绝导入` });
      return { score: null, issues, trackIndex: null };
    }
    chosen = summary;
  } else {
    if (selectable.length > 1) return parseTracks(selectable.slice(0, 2).map((item) => item.index));
    summaries.forEach((item) => {
      if (!item.reason || (selectable.length && item.index === selectable[0].index)) return;
      const code = item.percussion ? 'skip_percussion' : (!item.count ? 'skip_empty' : 'skip_strings');
      issues.push({
        level: 'Info',
        code,
        message: `跳过${item.reason}：${item.name}`
      });
    });
    chosen = selectable[0] || null;
  }

  if (!chosen) {
    issues.push({ level: 'Error', code: 'track', message: '没有可导入的 6 弦非打击乐轨' });
    return { score: null, issues, trackIndex: null };
  }

  const { index: chosenIndex, track, props, pitches } = chosen;
  const tuningStrings = normalizeTuning([...pitches].reverse());
  const tuningName = tuningDisplayName(tuningStrings);
  const capo = Number.parseInt(propText(props, 'CapoFret', 'Fret', '0'), 10) || 0;
  if (capo > 7) {
    issues.push({ level: 'Warning', code: 'capo', message: `变调夹 ${capo} 品超出播放器当前上限 7，按 7 品播放` });
  }

  const title = textOf(kid(root, 'Score'), 'Title');
  const artist = textOf(kid(root, 'Score'), 'Artist');
  const firstTime = masterBars.length ? textOf(masterBars[0], 'Time', '4/4') : '4/4';
  let [numerator, denominator] = firstTime.split('/').map(Number);
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    numerator = 4;
    denominator = 4;
  }
  const capacity = Math.round((PPQ * 4 * numerator) / denominator);
  const standardCapacity = capacity;

  const tempoAutomations = [];
  for (const automation of kids(kid(kid(root, 'MasterTrack'), 'Automations'), 'Automation')) {
    if (textOf(automation, 'Type') !== 'Tempo') continue;
    const value = textOf(automation, 'Value').split(/\s+/).filter(Boolean);
    const bpm = Number.parseFloat(value[0]);
    if (Number.isFinite(bpm)) tempoAutomations.push(bpm);
  }
  const tempo = tempoAutomations.length ? Math.round(tempoAutomations[0]) : 120;
  if (tempoAutomations.length > 1) {
    issues.push({ level: 'Info', code: 'tempo_change', count: tempoAutomations.length - 1, message: `检测到 ${tempoAutomations.length} 个速度标记，按初始 ${tempo} BPM 播放` });
  }
  const timeSignatures = new Set(masterBars.map((bar) => textOf(bar, 'Time', firstTime)));
  if (timeSignatures.size > 1) {
    issues.push({ level: 'Info', code: 'time_change', count: timeSignatures.size - 1, message: `检测到 ${timeSignatures.size} 种拍号，已按小节拍号播放并标注` });
  }

  const chordNames = new Map();
  const chordDiagrams = new Map();
  // GP7/8 把可显示的和弦名与指法放在 DiagramCollection；ChordCollection 常为空。
  // GP6 也可能只填其中一处，因此两处都读，后读的 DiagramCollection 覆盖前者。
  for (const name of ['ChordCollection', 'DiagramCollection']) {
    for (const item of kids(kid(props[name], 'Items'), 'Item')) {
      const chordName = item.attrs.name || '';
      if (chordName) chordNames.set(item.attrs.id, chordName);
      const diagram = parseChordDiagram(item);
      if (diagram) chordDiagrams.set(item.attrs.id, diagram);
    }
  }

  const measures = [];
  let startTick = 0;
  let overflow = null;
  for (let index = 0; index < masterBars.length; index += 1) {
    const masterBar = masterBars[index];
    const timeText = textOf(masterBar, 'Time', firstTime);
    let [num, den] = timeText.split('/').map(Number);
    if (!Number.isFinite(num) || !Number.isFinite(den) || den <= 0) {
      num = numerator;
      den = denominator;
    }
    const measureCapacity = Math.round((PPQ * 4 * num) / den);
    const barIds = textOf(masterBar, 'Bars').split(/\s+/).filter(Boolean);
    const bar = barById.get(barIds[chosenIndex]) || null;
    const voiceIds = bar ? textOf(bar, 'Voices').split(/\s+/).filter(Boolean) : [];
    const voiceEvents = [];

    for (let voiceIndex = 0; voiceIndex < voiceIds.length; voiceIndex += 1) {
      const voiceId = voiceIds[voiceIndex];
      if (Number(voiceId) < 0) continue;
      const voice = voiceById.get(voiceId);
      if (!voice) continue;
      let tick = 0;
      let pendingGraces = [];
      for (const beatId of textOf(voice, 'Beats').split(/\s+/).filter(Boolean)) {
        const beat = beatById.get(beatId);
        if (!beat) continue;
        // 装饰音 Beat 不占小节时间：跳过它的时值，把音符挂到下一个真实 Beat。
        if (textOf(beat, 'GraceNotes', '')) {
          pendingGraces.push(beat);
          continue;
        }
        const rhythmRef = kid(beat, 'Rhythm')?.attrs?.ref || '';
        const rhythm = rhythmById.get(rhythmRef);
        const marks = rhythmMarks(rhythm);
        const duration = rhythmTicks(rhythm, marks);
        const event = {
          tick,
          duration,
          notated: rhythmNotatedTicks(rhythm, marks),
          dots: marks.dots,
          tuplet: marks.tuplet,
          beat,
          noteIds: textOf(beat, 'Notes').split(/\s+/).filter(Boolean),
          voice: voiceId,
          voiceOrder: voiceIndex,
          chord: textOf(beat, 'Chord')
        };
        if (pendingGraces.length) {
          event.graces = mergeGraceMaps(
            pendingGraces.map((graceBeat) => graceNotesOf(graceBeat, noteById, 6, rhythmById))
          );
          pendingGraces = [];
        }
        voiceEvents.push(event);
        tick += duration;
      }
    }

    const byTick = new Map();
    for (const event of voiceEvents) {
      if (!byTick.has(event.tick)) byTick.set(event.tick, []);
      byTick.get(event.tick).push(event);
    }
    const lyricEvents = [];
    for (const event of voiceEvents) {
      if (event.voiceOrder !== 0) continue;
      const text = beatLyricText(event.beat);
      if (text) lyricEvents.push({ tick: event.tick, duration: event.duration, text });
    }
    const items = [];
    let conflicts = 0;
    for (const tick of [...byTick.keys()].sort((a, b) => a - b)) {
      const events = byTick.get(tick);
      const strumEvent = events.find((event) => beatSweepType(event.beat));
      const seenStrings = new Set();
      const eventNotes = [];
      for (const event of events) {
        for (const noteId of event.noteIds) {
          const note = noteById.get(noteId);
          if (!note) continue;
          const noteValue = noteKind(note, 6, event.beat, pitches);
          const stringNo = noteValue.note.string;
          if (seenStrings.has(stringNo)) {
            conflicts += 1;
            continue;
          }
          seenStrings.add(stringNo);
          eventNotes.push({ stringNo, kind: noteValue, event, note });
        }
      }
      if (!eventNotes.length) {
        if (events[0].voice === voiceIds[0]) {
          const restModifiers = [];
          if (events[0].dots) restModifiers.push(modifier.dotted(events[0].dots));
          items.push({ tick, duration: events[0].duration, voice: 0, kind: { rest: {} }, modifiers: restModifiers });
        }
        continue;
      }
      for (const entry of eventNotes.sort((a, b) => a.stringNo - b.stringNo)) {
        const accented = !strumEvent && noteAccent(entry.note);
        const modifiers = [];
        if (accented) modifiers.push(modifier.accent());
        if (entry.event.dots) modifiers.push(modifier.dotted(entry.event.dots));
        if (entry.event.tuplet) modifiers.push(modifier.tuplet(entry.event.tuplet.num, entry.event.tuplet.den));
        if (kindFretBody(entry.kind)?.staccato) modifiers.push(modifier.cut());
        const bend = bendPoints(entry.note);
        if (bend) modifiers.push(modifier.bend(bend.points, { kind: bend.kind, text: bend.text }));
        const vibrato = vibratoOf(entry.note, entry.event.beat);
        if (vibrato) modifiers.push(modifier.vibrato(vibrato));
        if (entry.kind.note.trill) modifiers.push(modifier.trill(entry.kind.note.trill));
        const graces = entry.event.graces?.get(entry.stringNo);
        if (graces?.length) modifiers.push(modifier.grace({ notes: graces, ...graces[0] }));
        const item = {
          tick,
          duration: entry.event.duration,
          notated: entry.event.notated,
          voice: 0,
          kind: entry.kind,
          modifiers
        };
        items.push(item);
        noteEntries.push({
          item,
          note: entry.note,
          beat: entry.event.beat,
          measureIndex: index,
          absTick: startTick + tick,
          stringNo: entry.stringNo,
          voiceOrder: entry.event.voiceOrder,
          fret: kindFret(entry.kind),
          tech: noteTech(entry.note)
        });
      }
      if (strumEvent) {
        const strum = beatStrum(strumEvent.beat, eventNotes);
        const strings = eventNotes.map((entry) => entry.stringNo);
        items.push({
          tick,
          duration: strumEvent.duration,
          voice: 0,
          kind: kind.strum({
            ...strum,
            from: Math.max(...strings),
            to: Math.min(...strings)
          }),
          modifiers: []
        });
      }
    }
    if (conflicts) {
      issues.push({ level: 'Warning', code: 'voice_conflict', count: conflicts, message: `第 ${index + 1} 小节双声部同弦冲突 ${conflicts} 处，已保留主声部，冲突声部不发声` });
    }
    const chordEvents = [];
    for (const event of voiceEvents) {
      if (event.chord) chordEvents.push([event.tick, chordNames.get(event.chord) || event.chord, chordDiagrams.get(event.chord) || null]);
    }
    chordEvents.sort((a, b) => a[0] - b[0]);
    const chords = [];
    for (let i = 0; i < chordEvents.length; i += 1) {
      const [tick, name, diagram] = chordEvents[i];
      const end = i + 1 < chordEvents.length ? chordEvents[i + 1][0] : measureCapacity;
      if (end <= tick) continue;
      chords.push({
        name,
        start_tick: Math.min(tick, measureCapacity - 1),
        end_tick: Math.min(end, measureCapacity),
        ...(diagram ? { diagram } : {})
      });
    }

    const measure = makeMeasure(index, startTick, measureCapacity, {
      timeSignature: { numerator: num, denominator: den }
    });
    measure.chords = chords;
    measure.lyrics = buildBeatLyrics(lyricEvents, measureCapacity, issues);
    measure.items = sortItems(items);
    const repeat = kid(masterBar, 'Repeat');
    if (repeat) {
      if (repeat.attrs.start?.toLowerCase() === 'true') measure.repeat_start = true;
      if (repeat.attrs.end?.toLowerCase() === 'true') {
        measure.repeat_end = true;
        const count = Number.parseInt(repeat.attrs.count || '2', 10);
        measure.repeat_count = Number.isInteger(count) && count > 0 ? count : 2;
      }
    }
    const alt = textOf(masterBar, 'AlternateEndings');
    if (alt) {
      const values = alt.split(/\s+/).filter(Boolean).map(Number).filter(Number.isFinite);
      if (values.length) {
        measure.ending = values[0];
        measure._ending_values = values;
        issues.push({ level: 'Info', code: 'ending', message: `第 ${index + 1} 小节为 ${alt} 结尾，已纳入 play_order` });
      }
    }

    const navigation = parseDirections(masterBar);
    if (navigation) {
      measure.navigation = navigation;
      const parts = [];
      if (navigation.target) parts.push(`目标 ${navigation.target}`);
      if (navigation.jump) parts.push(`跳转 ${navigation.jump}`);
      issues.push({ level: 'Info', code: 'direction', message: `第 ${index + 1} 小节${parts.join('，')}，已纳入导航表` });
    }

    for (const item of items) {
      // 只拒绝“起点已经落在小节容量之外”的音符；跨小节延音是正常现象。
      if (item.tick >= measureCapacity) {
        overflow = { measure: index + 1, capacity: measureCapacity, tick: item.tick };
        break;
      }
    }
    if (overflow) break;

    measures.push(measure);
    startTick += measureCapacity;
  }

  if (overflow) {
    issues.push({
      level: 'Error',
      code: 'measure_overflow',
      message: `第 ${overflow.measure} 小节有音符起点 ${overflow.tick} ticks，超过容量 ${overflow.capacity}；首版不拆虚拟小节，拒绝导入`
    });
    return { score: null, issues, trackIndex: null };
  }

  const techStats = applyTechniques(measures, noteEntries, issues);
  for (const measure of measures) measure.items = sortItems(measure.items);

  const structure = buildGpPlayOrder(measures, issues);
  const { playOrder, repeatBlocks, endings, directions } = structure;
  const repeatCount = structure.repeatCount;
  for (const measure of measures) delete measure._ending_values;

  const metadata = makeMetadata({
    timeSignature: { numerator, denominator },
    tempo_bpm: tempo,
    render_mode: 'Rhythm',
    source_syntax: 'GP',
    title,
    artist,
    key_signature: masterBars.length ? keyName(masterBars[0]) : 'C major',
    capo,
    repeat_count: repeatCount,
    play_order: playOrder
  });

  const score = makeScore({
    metadata,
    measures,
    tuning: {
      strings: tuningStrings,
      label: tuningName || tuningLabel(tuningStrings),
      name: tuningName || ''
    }
  });
  score.tracks[0].name = chosen.name;
  score.tracks[0].source_track_index = chosenIndex;
  score.tracks[0].capo = capo;
  score.metadata.track_count = 1;
  score.metadata.track_ids = [score.tracks[0].id];
  score.metadata.track_names = [chosen.name];
  score.metadata.selected_track_id = score.tracks[0].id;
  const report = buildImportReport({
    tracksCount: tracks.length,
    trackIndex: chosenIndex,
    trackName: chosen.name,
    measures,
    noteEntries,
    techStats,
    issues,
    tuning: { label: tuningName || tuningLabel(tuningStrings), name: tuningName || '', strings: tuningStrings },
    capo,
    tempo,
    timeSignature: firstTime,
    repeatCount,
    repeatBlocks,
    endings,
    directions,
    playOrder
  });
  const unusedTracks = summaries
    .filter((item) => item.index !== chosenIndex)
    .map((item) => ({ index: item.index, number: item.index + 1, name: item.name, reason: item.reason || '未选择' }));
  report.used_tracks = [{ id: score.tracks[0].id, index: chosenIndex, number: chosenIndex + 1, name: chosen.name }];
  report.unused_tracks = unusedTracks;
  report.ignored = [
    ...(report.ignored || []).filter((item) => item.key !== 'other_tracks'),
    ...(unusedTracks.length ? [{ key: 'other_tracks', label: '未采用轨', count: unusedTracks.length }] : [])
  ];
  if (unusedTracks.length) {
    report.message += `｜已采用轨 A「${chosen.name}」｜未采用 ${unusedTracks.map((item) => `轨 ${item.number}「${item.name}」${item.reason}`).join('、')}`;
  }
  issues.push({ level: 'Info', code: 'import_report', message: report.message });
  return { score, issues, trackIndex: chosenIndex, trackIndexes: [chosenIndex], standardCapacity, repeatCount, techStats, report };
}

export async function importGpBytes(input, options = {}) {
  const { xml, format } = await decodeGpContainer(input);
  const result = parseGpif(xml, options);
  if (!result.score) {
    const fatal = (result.issues || []).find((issue) => issue.level === 'Error');
    throw new GpImportError(fatal?.message || 'GP 谱面解析失败，未生成可播放谱面', fatal?.code || 'gp_import_failed');
  }
  return { ...result, format, xmlLength: xml.length };
}
