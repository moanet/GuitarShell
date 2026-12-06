// GuitarTabMark v0.1 → Score（DataModel v0.1）
// 入口：parse(text, { mode?, syntax? }) → { score, issues }

import { normalize, REST_ALIASES } from './normalize.js';
import {
  GRID_TICKS, PPQ, capacityOf, isPowerOfTwo,
  fret, kind, modifier, makeMetadata, makeScore, makeMeasure, sortItems
} from './model.js';

const STRING_LETTERS = { e: 1, B: 2, G: 3, D: 4, A: 5, E: 6 };
const SIX_ROW_RE = /^\s*([eBGDAE])\s*\|/;

const PCT_DURATION = {
  ';': 60,
  ':': 120,
  '-': 240,
  '=': 480,
  '+': 960,
  '#': 1920,
  R: 240,
  r: 240
};

export function parse(text, options = {}) {
  const issues = [];
  const ctx = { issues };

  const src = normalize(text);
  const meta = {};
  const body = [];

  src.split('\n').forEach((line, i) => {
    const m = line.match(/^\s*#\s*([A-Za-z_]+)\s*=\s*(.*)$/);
    if (m) {
      meta[m[1].toLowerCase()] = m[2].trim();
      return;
    }
    if (!line.trim()) return;
    body.push({ text: line.replace(/\t/g, '  '), no: i + 1 });
  });

  annotateImplicitTabRows(body, ctx);

  const timeSignature = parseTimeSignature(meta.time, issues);
  const capacity = capacityOf(timeSignature);
  const pickup = parsePickup(meta.pickup, timeSignature, issues);
  const repeatCount = parseRepeatCount(meta.repeat, issues);

  const letterRowCount = body.filter((row) => SIX_ROW_RE.test(row.text)).length;
  const implicitRowCount = body.filter((row) => row.implicitStringNo).length;
  const barRowCount = body.filter((row) => /^\s*\|/.test(row.text) && !SIX_ROW_RE.test(row.text)).length;
  const hasColumnRows = letterRowCount > 0 || implicitRowCount > 0 || barRowCount >= 4;
  const hasSixRows = hasColumnRows;
  const hasChordRow = body.some((row) => /^\s*@/.test(row.text));
  const hasPctRow = body.some((row) => /^\s*%/.test(row.text));
  const hasParen = body.some((row) => /\(/.test(row.text));
  const hasBracket = body.some((row) => /\[\s*\S+\s*\]/.test(row.text));

  const syntaxRequested = String(options.syntax || meta.syntax || 'auto').toLowerCase();
  const modeRequested = String(options.mode || meta.mode || 'auto').toLowerCase();

  const syntax = resolveSyntax();
  const renderMode = resolveMode();

  let measures = [];
  if (hasSixRows) {
    measures = parseColumnBlocks(body, capacity, ctx);
  } else if (syntax === 'aligned' && hasPctRow) {
    measures = parseAlignedOnly(body, capacity, ctx);
  } else {
    measures = parseCompact(body, capacity, ctx);
  }

  const metadata = makeMetadata({
    tempo_bpm: parseTempo(meta.tempo, issues),
    timeSignature,
    title: meta.title,
    key_signature: meta.key,
    pickup_beats: pickup.beats,
    pickup_ticks: pickup.ticks,
    repeat_count: repeatCount,
    render_mode: renderMode,
    source_syntax: syntax === 'aligned' ? 'Aligned' : 'Compact'
  });

  const score = makeScore({ metadata, measures });
  attachStartTicks(score.tracks[0].measures, capacity, pickup.ticks);

  return { score, issues };

  function resolveSyntax() {
    if (syntaxRequested === 'compact' || syntaxRequested === 'aligned') return syntaxRequested;
    if (syntaxRequested === 'tab') return 'aligned';
    if (hasSixRows) return 'aligned';
    if (hasChordRow && hasPctRow) return 'aligned';
    if (hasParen) return 'compact';
    if (hasBracket) return 'compact';
    if (body.length) {
      ctx.issues.push({ level: 'Warning', code: 'syntax', message: '无法自动判断范式，按 compact 解析；建议显式写 # syntax=' });
    }
    return 'compact';
  }

  function resolveMode() {
    if (modeRequested === 'rhythm') return 'Rhythm';
    if (modeRequested === 'tab') return 'Tab';
    return hasSixRows ? 'Tab' : 'Rhythm';
  }
}

// ---------- 元信息 ----------
function parseTimeSignature(raw, issues) {
  const fallback = { numerator: 4, denominator: 4 };
  if (!raw) return fallback;
  const m = raw.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (!m) {
    issues.push({ level: 'Warning', code: 'time', message: `拍号 "${raw}" 无法识别，按 4/4 处理` });
    return fallback;
  }
  const numerator = Number(m[1]);
  const denominator = Number(m[2]);
  if (numerator <= 0 || !isPowerOfTwo(denominator)) {
    issues.push({ level: 'Warning', code: 'time', message: `拍号 ${raw} 非法（分母须为 2 的幂），按 4/4 处理` });
    return fallback;
  }
  return { numerator, denominator };
}

function parsePickup(raw, timeSignature, issues) {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return { beats: 0, ticks: 0 };
  }
  const n = Number(String(raw).trim());
  if (!Number.isInteger(n) || n < 0) {
    issues.push({ level: 'Warning', code: 'pickup', message: `弱起拍数 "${raw}" 无法识别，忽略` });
    return { beats: 0, ticks: 0 };
  }
  if (n === 0) return { beats: 0, ticks: 0 };
  if (n >= timeSignature.numerator) {
    issues.push({
      level: 'Warning',
      code: 'pickup',
      message: `弱起拍数 ${n} 必须小于每小节 ${timeSignature.numerator} 拍，忽略`
    });
    return { beats: 0, ticks: 0 };
  }
  const beatTicks = (PPQ * 4) / timeSignature.denominator;
  return { beats: n, ticks: Math.round(n * beatTicks) };
}

function parseRepeatCount(raw, issues) {
  if (raw === undefined || raw === null || String(raw).trim() === '') return 2;
  const n = Number(String(raw).trim());
  if (!Number.isInteger(n) || n < 2 || n > 4) {
    issues.push({
      level: 'Error',
      code: 'repeat',
      message: `反复次数 "${raw}" 非法：必须是 2..4 的整数`
    });
    return 2;
  }
  return n;
}

function parseTempo(raw, issues) {  if (!raw) return 90;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) {
    issues.push({ level: 'Warning', code: 'tempo', message: `速度 "${raw}" 无法识别，按 90 处理` });
    return 90;
  }
  if (n < 20 || n > 300) {
    const clamped = Math.min(300, Math.max(20, n));
    issues.push({ level: 'Warning', code: 'tempo', message: `速度 ${n} 超出 20..300，夹取为 ${clamped}` });
    return clamped;
  }
  return n;
}

// ---------- compact ----------
function parseCompact(body, capacity, ctx) {
  const measures = [];
  let pendingChords = [];
  let pendingEnding = null;

  for (const row of body) {
    const text = row.text;
    const chordLine = parseChordOnlyLine(text);
    if (chordLine) {
      pendingChords = pendingChords.concat(chordLine.names);
      if (chordLine.ending) pendingEnding = chordLine.ending;
      continue;
    }
    const parsed = parseRhythmLine(text, capacity, ctx, row.no);
    if (pendingChords.length) {
      applyChordsByRatio(parsed.measures, pendingChords, capacity, ctx, row.no);
      pendingChords = [];
    }
    if (pendingEnding && parsed.measures[0]) {
      parsed.measures[0].ending = pendingEnding;
      pendingEnding = null;
    }
    measures.push(...parsed.measures);
  }

  if (pendingChords.length) {
    ctx.issues.push({ level: 'Warning', code: 'chord', message: '和弦行之后没有节奏行，和弦被忽略' });
  }
  return measures;
}

function parseChordOnlyLine(text) {
  const hasAt = /^\s*@/.test(text);
  const hasBracket = /\[\s*\S+\s*\]/.test(text);
  if (!hasAt && !hasBracket) return null;

  // 去掉和弦名与房子前缀后，若仍残留节奏/谱体符号，就不是纯和弦行。
  const stripped = text
    .replace(/^\s*@/, '')
    .replace(/(\d+)\s*\./g, ' ')
    .replace(/\[\s*\S+\s*\]/g, ' ');
  if (/[duwo0~\-\.\|\{\}1-6]/.test(stripped)) return null;

  const line = parseChordLine(text, { columns: false });
  if (!line.names.length && !line.ending) return null;
  return { names: line.names, ending: line.ending };
}

function parseChordLine(text, { columns = true } = {}) {
  const source = String(text || '');
  let cleaned = source;
  const endings = [];
  for (const match of source.matchAll(/(\d+)\s*\./g)) {
    const ending = Number(match[1]);
    if (ending !== 1 && ending !== 2) continue;
    endings.push({ ending, col: match.index });
    const start = match.index;
    const end = match.index + match[0].length;
    cleaned = cleaned.slice(0, start) + ' '.repeat(end - start) + cleaned.slice(end);
  }
  const names = columns ? collectChordNames(cleaned) : collectChordNames(cleaned).map((entry) => entry.name);
  return { names, endings, ending: endings[0]?.ending ?? null };
}

// 纯和弦行没有时值信息：把「小节序列」当成一条连续时间轴，按和弦数等比切分。
// 规则（GuitarTabMark §3.1）：
//   时间轴总长 = 小节数 × capacity；第 i 个和弦占 [i·L/N, (i+1)·L/N)。
//   跨小节的和弦在每一小节各写一次（续段从该小节 0 tick 起），不丢拍。
//   N > M 时一节内会出现多个和弦（按比例落到节内 tick）；N < M 时后面的小节由前一个和弦续上。
function applyChordsByRatio(measures, names, capacity, ctx, no) {
  const M = measures.length;
  const N = names.length;
  if (!M || !N) return;

  if (N !== M) {
    ctx.issues.push({
      level: 'Warning',
      code: 'chord',
      message: `第 ${no} 行：${N} 个和弦对 ${M} 个小节，按整段时间轴等比切分`
    });
  }

  const total = M * capacity;
  names.forEach((name, i) => {
    const segStart = Math.round((i * total) / N);
    const segEnd = Math.round(((i + 1) * total) / N);
    if (segEnd <= segStart) return;

    const firstMeasure = Math.floor(segStart / capacity);
    const lastMeasure = Math.floor((segEnd - 1) / capacity);

    for (let m = firstMeasure; m <= lastMeasure && m < M; m += 1) {
      const from = Math.max(segStart, m * capacity) - m * capacity;
      const to = Math.min(segEnd, (m + 1) * capacity) - m * capacity;
      if (to <= from) continue;
      measures[m].chords.push({
        name,
        start_tick: Math.min(from, capacity - 1),
        end_tick: Math.min(to, capacity)
      });
    }
  });

  measures.forEach((measure) => measure.chords.sort((a, b) => a.start_tick - b.start_tick));
}

function parseRhythmLine(text, capacity, ctx, lineNo) {
  const measures = [];
  const warnings = [];
  let draft = emptyDraft();
  let tick = 0;
  let accent = false;
  let pendingRepeatStart = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (ch === ' ' || ch === '\t') continue;

    if (ch === '[') {
      const close = text.indexOf(']', i);
      if (close < 0) {
        ctx.issues.push({ level: 'Error', code: 'chord', message: `第 ${lineNo} 行：[ 缺少闭合 ]` });
        break;
      }
      const name = text.slice(i + 1, close).trim();
      if (name) draft.chords.push({ name, tick: Math.min(tick, capacity - 1) });
      i = close;
      continue;
    }

    if (ch === '|') {
      const repeatStart = text[i + 1] === ':' && text[i - 1] !== ':';
      const repeatEnd = text[i - 1] === ':';
      closeDraft(false, { repeatEnd });
      if (repeatStart) pendingRepeatStart = true;
      if (repeatStart) i += 1;
      continue;
    }

    // `:|` 的冒号在竖线前；跳过它，让竖线分支识别 repeatEnd。
    if (ch === ':' && text[i + 1] === '|') { i += 1; continue; }

    if (ch === '>') { accent = true; continue; }

    if (ch === '.') {
      applyDot(draft, warnings, lineNo);
      tick += GRID_TICKS / 2;
      if (tick >= capacity) closeDraft();
      continue;
    }

    if (ch === '(') {
      let depth = 0;
      let j = i;
      for (; j < text.length; j += 1) {
        if (text[j] === '(') depth += 1;
        else if (text[j] === ')') {
          depth -= 1;
          if (depth === 0) break;
        }
      }
      if (j >= text.length) {
        ctx.issues.push({ level: 'Error', code: 'syntax', message: `第 ${lineNo} 行：括号未闭合` });
        break;
      }
      placeGroup(text.slice(i + 1, j), tick, GRID_TICKS);
      accent = false;
      i = j;
      advance(GRID_TICKS);
      continue;
    }

    if (ch === '{') {
      const close = text.indexOf('}', i);
      if (close < 0) {
        ctx.issues.push({ level: 'Error', code: 'syntax', message: `第 ${lineNo} 行：{ 缺少闭合 }` });
        break;
      }
      const inner = text.slice(i + 1, close);
      inner.split(/[\s,]+/).filter(Boolean).forEach((token) => emitAtom(token, tick, GRID_TICKS));
      accent = false;
      i = close;
      advance(GRID_TICKS);
      continue;
    }

    if (ch === 'x' && (text[i + 1] === 'd' || text[i + 1] === 'u')) {
      const direction = text[i + 1] === 'd' ? 'Down' : 'Up';
      draft.items.push(makeStrum(tick, direction, { muted: true, cut: true, accent }));
      accent = false;
      i += 1;
      advance(GRID_TICKS);
      continue;
    }

    if (ch === 'd' || ch === 'u' || ch === 'w' || ch === 'o') {
      if (ch === 'o') {
        // §3.3：o = 切音（正常拨响后立刻止音），不标 muted
        draft.items.push(makeStrum(tick, 'Down', { cut: true, accent }));
      } else {
        const direction = ch === 'd' ? 'Down' : ch === 'u' ? 'Up' : 'Arpeggio';
        draft.items.push(makeStrum(tick, direction, { accent }));
      }
      accent = false;
      advance(GRID_TICKS);
      continue;
    }

    if (ch >= '1' && ch <= '6') {
      const item = {
        tick,
        duration: GRID_TICKS,
        voice: 0,
        kind: kind.pluck(Number(ch)),
        modifiers: accent ? [modifier.accent()] : []
      };
      draft.items.push(item);
      accent = false;
      advance(GRID_TICKS);
      continue;
    }

    if (ch === '0' || REST_ALIASES.has(ch)) {
      draft.items.push(makeRest(tick, GRID_TICKS, accent));
      accent = false;
      advance(GRID_TICKS);
      continue;
    }

    if (ch === '~' || ch === '-') {
      const from = draft.items.length ? draft.items[draft.items.length - 1].tick : tick;
      draft.items.push(makeTie(tick, from));
      advance(GRID_TICKS);
      continue;
    }

    ctx.issues.push({ level: 'Error', code: 'symbol', message: `第 ${lineNo} 行：非法符号 "${ch}"` });
    break;
  }

  closeDraft(true);
  return { measures };

  function emptyDraft() { return { items: [], chords: [] }; }

  function placeGroup(innerText, startTick, totalDuration) {
    const elements = splitElements(innerText);
    if (!elements.length) return;
    const dottedCount = elements.filter((el) => el.dotted).length;
    const denominator = (elements.length - dottedCount) + 1.5 * dottedCount;
    const base = totalDuration / denominator;
    let cursor = startTick;
    for (const el of elements) {
      const duration = Math.round(el.dotted ? base * 1.5 : base);
      if (el.type === 'group') placeGroup(el.inner, cursor, duration);
      else emitAtom(el.token, cursor, duration);
      cursor += duration;
    }
  }

  function splitElements(text) {
    const elements = [];
    let i = 0;
    while (i < text.length) {
      const ch = text[i];
      if (ch === ' ' || ch === '\t') { i += 1; continue; }
      if (ch === '(') {
        let depth = 0;
        let j = i;
        for (; j < text.length; j += 1) {
          if (text[j] === '(') depth += 1;
          else if (text[j] === ')') { depth -= 1; if (depth === 0) break; }
        }
        elements.push({ type: 'group', inner: text.slice(i + 1, j) });
        i = j + 1;
        continue;
      }
      if (ch === '{') {
        const close = text.indexOf('}', i);
        const end = close < 0 ? text.length : close;
        elements.push({ type: 'atom', token: text.slice(i, end + 1), dotted: false });
        i = end + 1;
        continue;
      }
      let token = ch;
      i += 1;
      if (ch === 'x' && (text[i] === 'd' || text[i] === 'u')) {
        token = `x${text[i]}`;
        i += 1;
      }
      const dotted = text[i] === '.';
      if (dotted) i += 1;
      elements.push({ type: 'atom', token, dotted });
    }
    return elements;
  }

  function emitAtom(token, atTick, duration) {
    const withDuration = (item) => ({ ...item, duration });

    if (token === 'd' || token === 'u' || token === 'w' || token === 'o') {
      const direction = token === 'd' ? 'Down' : token === 'u' ? 'Up' : token === 'w' ? 'Arpeggio' : 'Down';
      const opts = token === 'o' ? { cut: true } : {};
      draft.items.push(withDuration(makeStrum(atTick, direction, opts)));
      return;
    }
    if (token === 'xd' || token === 'xu') {
      draft.items.push(withDuration(makeStrum(atTick, token === 'xd' ? 'Down' : 'Up', { muted: true, cut: true })));
      return;
    }
    if (/^[1-6]$/.test(token)) {
      draft.items.push({ tick: atTick, duration, voice: 0, kind: kind.pluck(Number(token)), modifiers: [] });
      return;
    }
    if (token === '0' || REST_ALIASES.has(token)) {
      draft.items.push(makeRest(atTick, duration, false));
      return;
    }
    if (token === '~' || token === '-') {
      const from = draft.items.length ? draft.items[draft.items.length - 1].tick : atTick;
      draft.items.push({ tick: atTick, duration, voice: 0, kind: kind.tie(from), modifiers: [] });
      return;
    }
    if (token.startsWith('{')) {
      const inner = token.slice(1, -1).split(/[\s,]+/).filter(Boolean);
      inner.forEach((part) => {
        if (/^[1-6]$/.test(part)) {
          draft.items.push({ tick: atTick, duration, voice: 0, kind: kind.pluck(Number(part)), modifiers: [] });
        }
      });
      return;
    }
    ctx.issues.push({ level: 'Warning', code: 'group', message: `括号组内的 "${token}" 无法识别，已忽略` });
  }

  function advance(duration) {
    tick += duration;
    if (tick >= capacity) closeDraft();
  }

  function closeDraft(force = false, { repeatEnd = false } = {}) {
    if (!draft.items.length && !draft.chords.length) {
      if (repeatEnd && measures.length) measures[measures.length - 1].repeat_end = true;
      tick = 0;
      return;
    }
    const measure = makeMeasure(measures.length, 0, capacity);
    measure.items = sortItems(draft.items);
    measure.chords = buildSpans(draft.chords, capacity);
    if (pendingRepeatStart) {
      measure.repeat_start = true;
      pendingRepeatStart = false;
    }
    if (repeatEnd) measure.repeat_end = true;
    measures.push(measure);
    draft = emptyDraft();
    tick = 0;
    if (!force) return;
  }
}

function buildSpans(chords, capacity) {
  const sorted = chords.slice().sort((a, b) => a.tick - b.tick);
  const spans = [];
  sorted.forEach((entry, i) => {
    const next = sorted[i + 1];
    const end = next ? next.tick : capacity;
    if (end <= entry.tick) return;
    spans.push({
      name: entry.name,
      start_tick: entry.tick,
      end_tick: Math.min(capacity, end)
    });
  });
  return spans;
}

function makeStrum(tick, direction, { muted = false, cut = false, accent = false } = {}) {
  const modifiers = [];
  if (cut) modifiers.push(modifier.cut());
  if (accent) modifiers.push(modifier.accent());
  return {
    tick,
    duration: GRID_TICKS,
    voice: 0,
    kind: kind.strum({ direction, muted, accent, from: 6, to: 1 }),
    modifiers
  };
}

function makeRest(tick, duration, accent) {
  return {
    tick,
    duration,
    voice: 0,
    kind: kind.rest(),
    modifiers: accent ? [modifier.accent()] : []
  };
}

function makeTie(tick, fromTick) {
  return { tick, duration: GRID_TICKS, voice: 0, kind: kind.tie(fromTick), modifiers: [] };
}

function applyDot(draft, warnings, lineNo) {
  const last = draft.items[draft.items.length - 1];
  if (!last) {
    warnings.push(`第 ${lineNo} 行：附点前面没有事件，已忽略`);
    return;
  }
  last.duration = Math.round(last.duration * 1.5);
  last.modifiers.push(modifier.dotted(1));
}

// ---------- aligned / tab 的列式解析 ----------
// 无 e| 前缀的六线行：必须连续 6 行成一组（依次 1..6 弦），否则报 Error（GuitarTabMark §6）
function annotateImplicitTabRows(body, ctx) {
  const isBarRow = (row) => /^\s*\|/.test(row.text) && !SIX_ROW_RE.test(row.text);
  let i = 0;
  while (i < body.length) {
    if (!isBarRow(body[i])) { i += 1; continue; }
    let j = i;
    while (j < body.length && isBarRow(body[j])) j += 1;
    const run = body.slice(i, j);
    if (run.length % 6 !== 0) {
      ctx.issues.push({
        level: 'Error',
        code: 'tab',
        message: `第 ${run[0].no}–${run[run.length - 1].no} 行：无 e| 前缀的六线行必须连续 6 行成一组（当前 ${run.length} 行）`
      });
    } else {
      run.forEach((row, k) => { row.implicitStringNo = (k % 6) + 1; });
    }
    i = j;
  }
}

// % 行里 = 与 + 同时出现时提示口径（本规范 = 四分、+ 二分）
function notePctConvention(pctText, ctx, lineNo) {
  if (!pctText) return;
  if (pctText.includes('=') && pctText.includes('+')) {
    ctx.issues.push({
      level: 'Warning',
      code: 'syntax',
      message: `第 ${lineNo} 行：本规范 = 四分、+ 二分，如从外部抄谱请确认约定`
    });
  }
}

function parseColumnBlocks(body, capacity, ctx) {
  const blocks = [];
  let current = { chords: [], lyrics: [], pct: null, strum: null, rows: {}, startsWithRepeat: false };

  for (const row of body) {
    const six = row.text.match(SIX_ROW_RE);
    const stringNo = six ? STRING_LETTERS[six[1]] : (row.implicitStringNo ?? null);

    if (stringNo !== null) {
      if (current.rows[stringNo] !== undefined) {
        blocks.push(current);
        current = { chords: [], lyrics: [], pct: null, strum: null, rows: {}, startsWithRepeat: false };
      }
      const firstBar = row.text.indexOf('|');
      const bodyText = row.text.slice(firstBar + 1);
      if (bodyText.startsWith(':')) current.startsWithRepeat = true;
      current.rows[stringNo] = {
        text: bodyText,
        no: row.no,
        offset: firstBar + 1
      };
      continue;
    }
    // 扫弦行（可选）：>|d u ...|，d/u 与 % 行的列对齐，只标方向；扫到的弦由该列的实际音自动取
    if (/^\s*>/.test(row.text)) {
      if (current.strum) {
        ctx.issues.push({ level: 'Warning', code: 'strum', message: `第 ${row.no} 行：同一组已有扫弦行，后一行被忽略` });
        continue;
      }
      const firstBar = row.text.indexOf('|');
      const cut = firstBar >= 0 ? firstBar + 1 : row.text.indexOf('>') + 1;
      current.strum = { text: row.text.slice(cut), no: row.no, offset: cut };
      continue;
    }
    // 歌词行（可选）：L: 春 风 吹 过；按 | 分小节，空格分词后逐拍落位
    if (/^\s*L\s*:/.test(row.text)) {
      if (Object.keys(current.rows).length >= 6) {
        blocks.push(current);
        current = { chords: [], lyrics: [], pct: null, strum: null, rows: {}, startsWithRepeat: false };
      }
      current.lyrics.push(row.text);
      continue;
    }
    if (/^\s*%/.test(row.text)) {
      const idx = row.text.indexOf('%');
      current.pct = row.text.slice(idx + 1).replace(/^ /, '');
      notePctConvention(current.pct, ctx, row.no);
      continue;
    }
    if (/^\s*@/.test(row.text) || /\[\s*\S+\s*\]/.test(row.text)) {
      // 上一组六线已写满，和弦行属于下一组（多组并排时不能并进上一组）
      if (Object.keys(current.rows).length >= 6) {
        blocks.push(current);
        current = { chords: [], lyrics: [], pct: null, strum: null, rows: {}, startsWithRepeat: false };
      }
      if (!/^\s*@/.test(row.text)) {
        ctx.issues.push({
          level: 'Warning',
          code: 'syntax',
          message: `第 ${row.no} 行：aligned 范式的和弦行建议用 @ 开头（[Am] 属于 compact 写法）`
        });
      }
      const idx = row.text.search(/[@[]/);
      current.chords.push(row.text.slice(idx));
      continue;
    }
    ctx.issues.push({ level: 'Warning', code: 'row', message: `第 ${row.no} 行：无法归类的行，已忽略` });
  }
  if (Object.keys(current.rows).length || current.chords.length || current.lyrics.length) blocks.push(current);

  const measures = [];
  for (const block of blocks) {
    measures.push(...parseBlock(block, capacity, ctx));
  }
  return measures;
}

function sliceByColumns(text, from, to) {
  let out = '';
  let col = 0;
  for (const ch of String(text || '')) {
    if (col >= to) break;
    if (ch === ',') {
      if (col >= from) out += ch; // 零宽分隔符：不推进列号
      continue;
    }
    if (col >= from) out += ch;
    col += 1;
  }
  return out;
}

function splitBarSegments(reference, { leadingRepeat = false } = {}) {
  const text = String(reference || '');
  const segments = [];
  let pendingStart = Boolean(leadingRepeat);
  let start = pendingStart ? 1 : 0;

  for (let i = 0; i < text.length; i += 1) {
    if (text[i] !== '|') continue;
    const repeatStart = text[i + 1] === ':' && text[i - 1] !== ':';
    const repeatEnd = text[i - 1] === ':';
    const to = repeatEnd ? i - 1 : i;

    if (to > start) {
      segments.push({ from: start, to, repeatStart: pendingStart, repeatEnd });
    } else if (repeatEnd && segments.length) {
      segments[segments.length - 1].repeatEnd = true;
    }

    pendingStart = repeatStart;
    start = repeatStart ? i + 2 : i + 1;
  }

  if (start < text.length) {
    segments.push({ from: start, to: text.length, repeatStart: pendingStart, repeatEnd: false });
  } else if (!segments.length && text.length) {
    segments.push({ from: 0, to: text.length, repeatStart: false, repeatEnd: false });
  }
  return segments;
}

function parseBlock(block, capacity, ctx) {
  const rowEntries = Object.entries(block.rows);
  if (!rowEntries.length) {
    return parseAlignedOnlyBlock(block, capacity, ctx);
  }

  // `,` 是零宽分隔符：只用于隔开相邻音符，不占时间列（16/32 分音符靠它排布）
  const strip = (s) => String(s || '').replace(/,/g, '');
  // 只看谱体列数：末尾的关闭 | 是分隔线，不算列宽
  const widthOf = (s) => strip(s).replace(/\|\s*$/, '').length;
  const pctWidth = block.pct ? widthOf(block.pct) : null;
  if (pctWidth !== null) {
    rowEntries.forEach(([, row]) => {
      const width = widthOf(row.text);
      if (width > pctWidth) {
        ctx.issues.push({
          level: 'Error',
          code: 'tab/overflow',
          message: `第 ${row.no} 行：六线行 ${width} 列，比 % 行的 ${pctWidth} 列长`
        });
      }
    });
  }

  const reference = block.pct
    ?? rowEntries.map(([, row]) => strip(row.text)).sort((a, b) => b.length - a.length)[0]
    ?? '';

  const segments = splitBarSegments(reference, { leadingRepeat: block.startsWithRepeat });
  const allChords = block.chords.flatMap((text) => parseChordLine(text, { columns: true }).names);
  const endingEntries = block.chords.flatMap((text) => {
    const line = parseChordLine(text, { columns: true });
    return line.endings.map((entry) => ({ ending: entry.ending, col: entry.col }));
  });
  const lyricSegments = collectLyricSegments(block.lyrics || [], segments.length, ctx);

  // 和弦行列号是「printed 坐标」，六线正文从 firstBar+1 开始，要减去这个前缀
  const bodyOffset = rowEntries[0]?.[1]?.offset ?? 1;

  const measures = [];
  segments.forEach((segment, segIndex) => {
    const { from, to } = segment;
    const bodyTexts = {};
    let width = to - from;
    for (let s = 1; s <= 6; s += 1) {
      const row = block.rows[s];
      const text = sliceByColumns(row?.text || '', from, to);
      bodyTexts[s] = text;
      if (pctWidth === null) width = Math.max(width, strip(text).length);
    }
    const pctText = block.pct ? block.pct.slice(from, to) : null;
    const strumText = block.strum ? sliceByColumns(block.strum.text, from, to) : '';

    const chordEntries = allChords
      .map((entry) => ({ name: entry.name, col: Math.max(0, entry.col - bodyOffset) }))
      .filter((entry) => entry.col >= from && entry.col < to)
      .map((entry) => ({ name: entry.name, col: entry.col - from }));
    const endingEntry = endingEntries
      .map((entry) => ({ ...entry, col: Math.max(0, entry.col - bodyOffset) }))
      .find((entry) => entry.col >= from && entry.col < to);

    measures.push(buildColumnMeasure({
      bodyTexts,
      pctText,
      strumText,
      width,
      capacity,
      chordEntries,
      lyricText: lyricSegments[segIndex] || '',
      repeatStart: segment.repeatStart,
      repeatEnd: segment.repeatEnd,
      ending: endingEntry?.ending ?? null,
      ctx
    }));
  });
  return measures;
}

function parseAlignedOnly(body, capacity, ctx) {
  const chords = [];
  let pct = null;
  body.forEach((row) => {
    if (/^\s*@/.test(row.text)) chords.push(row.text.trim().replace(/^@\s*/, ''));
    else if (/\[\s*\S+\s*\]/.test(row.text)) {
      ctx.issues.push({
        level: 'Warning',
        code: 'syntax',
        message: `第 ${row.no} 行：aligned 范式的和弦行建议用 @ 开头（[Am] 属于 compact 写法）`
      });
      chords.push(row.text.trim());
    } else if (/^\s*%/.test(row.text)) {
      pct = row.text.slice(row.text.indexOf('%') + 1).replace(/^ /, '');
      notePctConvention(pct, ctx, row.no);
    }
  });
  if (!pct) return [];
  return parseAlignedOnlyBlock({ chords, pct, rows: {} }, capacity, ctx);
}

function parseAlignedOnlyBlock(block, capacity, ctx) {
  const pct = block.pct || '';
  const segments = splitBarSegments(pct);

  const allChords = block.chords.flatMap((text) => parseChordLine(text, { columns: true }).names);
  const endingEntries = block.chords.flatMap((text) => {
    const line = parseChordLine(text, { columns: true });
    return line.endings.map((entry) => ({ ending: entry.ending, col: Math.max(0, entry.col - 1) }));
  });

  return segments.map((segment) => {
    const { from, to } = segment;
    const pctText = pct.slice(from, to);
    // % 行的第 0 列在 printed 第 1 列（前面是 %），和弦行同基准
    const chordEntries = allChords
      .map((entry) => ({ name: entry.name, col: Math.max(0, entry.col - 1) }))
      .filter((entry) => entry.col >= from && entry.col < to)
      .map((entry) => ({ name: entry.name, col: entry.col - from }));
    const endingEntry = endingEntries.find((entry) => entry.col >= from && entry.col < to);
    return buildColumnMeasure({
      bodyTexts: {},
      pctText,
      width: pctText.length,
      capacity,
      chordEntries,
      repeatStart: segment.repeatStart,
      repeatEnd: segment.repeatEnd,
      ending: endingEntry?.ending ?? null,
      ctx
    });
  });
}

function buildColumnMeasure({ bodyTexts, pctText, strumText, width, capacity, chordEntries, lyricText = '', repeatStart = false, repeatEnd = false, ending = null, ctx }) {
  const slots = buildSlots(pctText, width);

  const items = [];
  for (let s = 1; s <= 6; s += 1) {
    const text = bodyTexts[s] || '';
    items.push(...readStringLine(text, s, slots, ctx));
  }
  // 扫弦行只解方向；弦位范围取该列实际发声的弦（空弦/无音则默认整六弦）
  if (strumText) items.push(...readStrumLine(strumText, slots, items, ctx));

  const chords = buildSpansFromEntries(chordEntries, slots, capacity);

  const measure = makeMeasure(0, 0, capacity);
  measure.items = sortItems(items);
  if (!pctText) applyColumnSustainDurations(measure.items, capacity);
  measure.chords = chords;
  measure.lyrics = buildLyrics(lyricText, capacity, ctx);
  if (repeatStart) measure.repeat_start = true;
  if (repeatEnd) measure.repeat_end = true;
  if (ending) measure.ending = ending;
  return measure;
}

// 文本六线谱没有显式时值行时，默认每个音只占一个八分栅格（240 tick）。
// 稀疏小节（少于 8 个八分槽）允许且只允许一个音延长到四分：优先小节第一个音，
// 且它与下一个起音之间确实空出一格；否则选同弦下一音恰好在一拍后的最高音。
// 这样 7 音分解里只保留一个被按住的长音，其余仍是八分；8 音连续分解全部为八分。
function applyColumnSustainDurations(items, capacity) {
  const notes = items
    .filter((item) => {
      const name = Object.keys(item.kind)[0];
      return (name === 'note' || name === 'pluck') && item.kind[name].string;
    })
    .sort((a, b) => a.tick - b.tick);

  notes.forEach((item) => {
    item.duration = GRID_TICKS;
  });

  const slotCount = Math.max(1, Math.round(capacity / GRID_TICKS));
  if (notes.length >= slotCount) return;

  const first = notes[0];
  const second = notes[1];
  if (first && first.tick === 0 && (!second || second.tick - first.tick >= GRID_TICKS * 2)) {
    first.duration = GRID_TICKS * 2;
    return;
  }

  const candidates = [];
  notes.forEach((item, index) => {
    const name = Object.keys(item.kind)[0];
    const stringNo = item.kind[name].string;
    const next = notes.slice(index + 1).find((other) => {
      const otherName = Object.keys(other.kind)[0];
      return other.kind[otherName].string === stringNo;
    });
    if (next && next.tick - item.tick === GRID_TICKS * 2) {
      candidates.push({ item, stringNo, fret: item.kind[name].fret?.fret ?? 0 });
    }
  });

  if (candidates.length === 0) return;
  candidates.sort((a, b) => a.stringNo - b.stringNo || b.fret - a.fret || a.item.tick - b.item.tick);
  candidates[0].item.duration = GRID_TICKS * 2;
}

function buildSpansFromEntries(entries, slots, capacity) {
  const spans = [];
  entries.forEach((entry, i) => {
    const index = slotIndexAt(slots, entry.col);
    const start = tickAtIndex(slots, index);
    const next = entries[i + 1];
    const end = next ? tickAtIndex(slots, slotIndexAt(slots, next.col)) : capacity;
    if (end <= start) return;
    spans.push({
      name: entry.name,
      start_tick: Math.min(start, capacity - 1),
      end_tick: Math.min(capacity, end)
    });
  });
  return spans;
}

function buildSlots(pctText, width) {
  const slots = [];
  if (pctText && pctText.replace(/ /g, '').length) {
    for (let col = 0; col < width; col += 1) {
      const ch = pctText[col] ?? ' ';
      if (ch === ' ') continue;
      if (ch === '.') {
        if (slots.length) slots[slots.length - 1].duration = Math.round(slots[slots.length - 1].duration * 1.5);
        continue;
      }
      const duration = PCT_DURATION[ch];
      if (duration === undefined) continue;
      slots.push({ col, duration, rest: ch === 'R' || ch === 'r' });
    }
    if (!slots.length) {
      for (let col = 0; col < width; col += 1) slots.push({ col, duration: GRID_TICKS, rest: false });
    }
  } else {
    for (let col = 0; col < width; col += 1) slots.push({ col, duration: GRID_TICKS, rest: false });
  }
  return slots;
}

function slotIndexAt(slots, col) {
  let index = 0;
  for (let i = 0; i < slots.length; i += 1) {
    if (slots[i].col <= col) index = i;
    else break;
  }
  return index;
}

function tickAtIndex(slots, index) {
  let tick = 0;
  for (let i = 0; i < index; i += 1) tick += slots[i].duration;
  return tick;
}

function durationForRun(slots, startCol, length) {
  let duration = 0;
  for (const slot of slots) {
    if (slot.col >= startCol && slot.col < startCol + length) duration += slot.duration;
  }
  return duration || (slots[slotIndexAt(slots, startCol)]?.duration ?? GRID_TICKS);
}

function readStringLine(text, stringNo, slots, ctx) {
  const items = [];
  let warnedUnknown = false;
  let zeroWidth = 0;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === ',') { zeroWidth += 1; continue; }
    const col = i - zeroWidth;

    if (ch === '-' || ch === ' ') continue;
    if (ch === '|') continue;

    if (REST_ALIASES.has(ch)) {
      const index = slotIndexAt(slots, col);
      items.push(makeRest(tickAtIndex(slots, index), slots[index].duration, false));
      continue;
    }

    if (/^\d/.test(ch)) {
      const run = text.slice(i).match(/^\d+/)[0];
      const value = Number(run);
      const index = slotIndexAt(slots, col);
      const tick = tickAtIndex(slots, index);
      const duration = durationForRun(slots, col, run.length);
      const modifiers = [];
      let cursor = i + run.length;
      let tieOnly = false;

      const modMatch = text.slice(cursor).match(/^(h|p|s|~|\/|\\)(\d+)/);
      if (modMatch) {
        const target = Number(modMatch[2]);
        const slideDirection = target > value ? 'Up' : target < value ? 'Down' : null;
        if (modMatch[1] === 's' || modMatch[1] === '/' || modMatch[1] === '\\') {
          if (!slideDirection) {
            ctx.issues.push({
              level: 'Warning',
              code: 'syntax',
              message: `滑音两端品数相同（${value}s${target}），按延音处理`
            });
            tieOnly = true;
          } else {
            if (modMatch[1] === '/' && slideDirection === 'Down') {
              ctx.issues.push({ level: 'Warning', code: 'syntax', message: `滑音 "${modMatch[0]}" 的斜线方向与品数顺序相反，方向以品数为准` });
            } else if (modMatch[1] === '\\' && slideDirection === 'Up') {
              ctx.issues.push({ level: 'Warning', code: 'syntax', message: `滑音 "${modMatch[0]}" 的斜线方向与品数顺序相反，方向以品数为准` });
            }
            modifiers.push(modifier.slide(target, slideDirection));
          }
        } else if (modMatch[1] === 'h') modifiers.push(modifier.hammer(target));
        else if (modMatch[1] === 'p') modifiers.push(modifier.pull(target));
        else if (target === value) tieOnly = true; // 同品 → 延音
        else modifiers.push(target > value ? modifier.hammer(target) : modifier.pull(target));
        cursor += modMatch[0].length;
      }
      // 行尾的 `3~`：延到下一小节（tie 目标落在小节 capacity）。
      const tieNext = text.slice(cursor).match(/^~(?![0-9])/);
      if (tieNext) {
        tieOnly = true;
        cursor += tieNext[0].length;
      }

      items.push({
        tick,
        duration,
        voice: 0,
        kind: kind.note(stringNo, fret.at(value)),
        modifiers
      });
      if (tieOnly) {
        items.push({
          tick: tick + duration,
          duration,
          voice: 0,
          kind: kind.tie(tick),
          modifiers: []
        });
      }
      i = cursor - 1;
      continue;
    }

    if (ch === 'x') {
      const index = slotIndexAt(slots, col);
      items.push({
        tick: tickAtIndex(slots, index),
        duration: slots[index].duration,
        voice: 0,
        kind: kind.pluck(stringNo),
        modifiers: []
      });
      continue;
    }

    if (!warnedUnknown) {
      ctx.issues.push({ level: 'Warning', code: 'symbol', message: `六线行出现无法识别的字符 "${ch}"` });
      warnedUnknown = true;
    }
  }
  // h/p/滑音：补出目标音事件（数据模型不变，Modifier 仅作为语义标记保留）
  const measureEnd = slots.length
    ? tickAtIndex(slots, slots.length - 1) + slots[slots.length - 1].duration
    : GRID_TICKS;
  for (const item of [...items]) {
    const name = Object.keys(item.kind)[0];
    if (name !== 'note') continue;
    const tech = (item.modifiers || []).find((m) => m.hammer || m.pull || m.slide);
    if (!tech) continue;
    const target = tech.hammer?.target_fret ?? tech.pull?.target_fret ?? tech.slide?.to_fret;
    const targetTick = item.tick + GRID_TICKS;
    if (targetTick >= measureEnd) continue;
    const exists = items.some((other) => {
      if (Object.keys(other.kind)[0] !== 'note') return false;
      return other.kind.note.string === item.kind.note.string && other.tick === targetTick;
    });
    if (exists) continue;
    const next = items
      .filter((other) => Object.keys(other.kind)[0] === 'note' && other.kind.note.string === item.kind.note.string && other.tick > targetTick)
      .sort((a, b) => a.tick - b.tick)[0];
    items.push({
      tick: targetTick,
      duration: (next ? next.tick : measureEnd) - targetTick,
      voice: 0,
      kind: kind.note(item.kind.note.string, fret.at(target)),
      modifiers: []
    });
  }

  return items;
}

function readStrumLine(text, slots, items, ctx) {
  const strums = [];
  const seen = new Set();
  let zeroWidth = 0;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === ',') { zeroWidth += 1; continue; }
    const col = i - zeroWidth;
    if (ch === '-' || ch === ' ' || ch === '|') continue;

    const direction = ch === 'd' || ch === 'D' ? 'Down'
      : ch === 'u' || ch === 'U' ? 'Up'
      : null;
    if (!direction) {
      ctx.issues.push({ level: 'Warning', code: 'strum', message: `扫弦行出现无法识别的字符 "${ch}"` });
      continue;
    }

    const index = slotIndexAt(slots, col);
    const tick = tickAtIndex(slots, index);
    if (seen.has(tick)) continue;
    seen.add(tick);

    const range = strumRange(items, tick, direction);
    strums.push({
      tick,
      duration: slots[index].duration,
      voice: 0,
      kind: kind.strum({ direction, ...range }),
      modifiers: []
    });
  }
  return strums;
}

// 扫弦范围：取同一 tick 上真正有音/拨弦的弦；往下先从低音弦起，往上先从高音弦起
function strumRange(items, tick, direction) {
  const strings = items
    .filter((item) => {
      const name = Object.keys(item.kind)[0];
      if (name !== 'note' && name !== 'pluck') return false;
      if (name === 'pluck' && item.kind.pluck.fret == null) return false; // x 制音不算扫到
      return item.tick === tick && item.kind[name].string;
    })
    .map((item) => item.kind[Object.keys(item.kind)[0]].string);

  if (!strings.length) {
    return direction === 'Up' ? { from: 1, to: 6 } : { from: 6, to: 1 };
  }
  const low = Math.max(...strings);
  const high = Math.min(...strings);
  return direction === 'Up' ? { from: high, to: low } : { from: low, to: high };
}

function collectLyricSegments(lines, measureCount, ctx) {
  const parts = [];
  lines.forEach((line) => {
    const body = String(typeof line === 'string' ? line : (line.text || '')).replace(/^\s*L\s*:\s*/, '');
    body.split('|').forEach((part) => parts.push(part.trim()));
  });
  if (parts.length && parts.length !== measureCount) {
    ctx.issues.push({
      level: 'Warning',
      code: 'lyrics',
      message: `歌词行 ${parts.length} 段对 ${measureCount} 小节，缺失的小节不画歌词`
    });
  }
  return parts;
}

function buildLyrics(text, capacity, ctx) {
  const tokens = String(text || '')
    .replace(/[\[\]]/g, ' ')
    .split(/\s+/)
    .filter((token) => token && token !== '|');
  if (!tokens.length) return [];
  const beats = Math.max(1, Math.round(capacity / 480));
  const beatTicks = capacity / beats;
  if (tokens.length > beats) {
    ctx.issues.push({
      level: 'Warning',
      code: 'lyrics',
      message: `一小节有 ${tokens.length} 个歌词词，超过 ${beats} 拍，超出部分已忽略`
    });
  }

  const lyrics = [];
  tokens.slice(0, beats).forEach((text, index) => {
    const tick = Math.round(index * beatTicks);
    if (LYRIC_EXTEND_TOKENS.has(text)) {
      if (!lyrics.length) {
        ctx.issues.push({
          level: 'Warning',
          code: 'lyrics',
          message: `第 ${index + 1} 拍歌词延音 "${text}" 前面没有字，已忽略`
        });
        return;
      }
      const last = lyrics[lyrics.length - 1];
      last.end_tick = Math.min(capacity, Math.round((index + 1) * beatTicks));
      return;
    }
    lyrics.push({
      tick,
      end_tick: Math.min(capacity, Math.round((index + 1) * beatTicks)),
      text
    });
  });
  return lyrics;
}

const LYRIC_EXTEND_TOKENS = new Set(['-', '—', '–', '_']);

function collectChordNames(text) {
  const names = [];
  const bracketRe = /\[\s*(.+?)\s*\]/g;
  let matched = false;
  for (const m of text.matchAll(bracketRe)) {
    matched = true;
    names.push({ name: m[1], col: m.index });
  }
  if (matched) return names;

  const cleaned = text.replace(/^@/, '');
  const re = /([^ ]+)/g;
  const offset = text.length - cleaned.length;
  for (const m of cleaned.matchAll(re)) {
    if (/^[|\-]+$/.test(m[1])) continue;
    names.push({ name: m[1], col: m.index + offset });
  }
  return names;
}

// ---------- 收尾 ----------
function attachStartTicks(measures, capacity, pickupTicks = 0) {
  let start = 0;
  measures.forEach((measure, i) => {
    const isPickup = i === 0 && pickupTicks > 0 && pickupTicks < capacity;
    measure.index = i;
    measure.is_pickup = isPickup;
    measure.capacity = capacity;
    measure.start_tick = start;
    if (isPickup) {
      // 弱起是“小节后部的音”：保留完整小节宽度，把内容右移到最后一拍。
      // 这样谱面能一眼看出从第几拍进，播放时再从右移后的第一个 tick 起。
      const offset = capacity - pickupTicks;
      measure.items.forEach((item) => {
        item.tick += offset;
        if (item.kind?.tie) item.kind.tie.from_tick += offset;
      });
      measure.chords.forEach((span) => {
        span.start_tick = Math.min(span.start_tick + offset, capacity);
        span.end_tick = Math.min(span.end_tick + offset, capacity);
      });
      measure.lyrics.forEach((lyric) => {
        const endTick = Number.isFinite(lyric.end_tick) ? lyric.end_tick : lyric.tick + 480;
        lyric.tick = Math.min(lyric.tick + offset, capacity);
        lyric.end_tick = Math.min(endTick + offset, capacity);
      });
    }
    start += measure.capacity;
    measure.chords.forEach((span) => {
      span.end_tick = Math.min(span.end_tick, measure.capacity);
    });
  });
}
