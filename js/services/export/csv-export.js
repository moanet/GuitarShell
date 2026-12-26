// ==========================================
// js/services/export/csv-export.js
// 练习记录 / 计划 / 内容库 → CSV（UTF-8 BOM，Excel 直开），多文件打成 store 模式 zip
// 纯函数：只做数据拼装与字节打包，不碰 DOM / IndexedDB，可单测
// ==========================================

import { APP_VERSION } from '../app/version.js';

const CRLF = '\r\n';
const BOM = '\uFEFF';
const TEXT_ENC = new TextEncoder();

const pad2 = (n) => String(n).padStart(2, '0');

/** 时间戳 → 本地「YYYY-MM-DD HH:mm」 */
export function fmtDateTime(ts) {
  const n = Number(ts);
  if (!Number.isFinite(n) || n <= 0) return '';
  const d = new Date(n);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** 单个单元格：含逗号 / 引号 / 换行时加引号并把内部引号翻倍 */
export function csvCell(value) {
  if (value === null || value === undefined) return '';
  const s = String(value);
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

/** 表头 + 行 → 带 BOM 的 CSV 文本（CRLF 行尾） */
export function buildCsv(columns, rows) {
  const head = columns.map(csvCell).join(',');
  const body = rows.map((row) => row.map(csvCell).join(','));
  return BOM + [head, ...body].join(CRLF) + CRLF;
}

const minutesOf = (log) => {
  const sec = Number(log && log.durationSec);
  if (Number.isFinite(sec) && sec > 0) return Math.round((sec / 60) * 10) / 10;
  return parseInt(log && log.minutes, 10) || 0;
};

export const LOG_COLUMNS = ['日期时间', '时长(分钟)', '时长(秒)', '练习内容', '最高 BPM', 'BPM 起', 'BPM 止', '计划 ID', '乐谱 ID', '记录 ID'];

/** 练习记录：一行一条 */
export function logsCsv(logs = []) {
  const rows = logs.map((log) => [
    fmtDateTime(log.createdAt),
    minutesOf(log),
    Number(log.durationSec) || '',
    log.name || '',
    log.bpm ?? '',
    log.bpmStart ?? '',
    log.bpmEnd ?? '',
    log.planId || '',
    log.scoreId || '',
    log.id ?? ''
  ]);
  return buildCsv(LOG_COLUMNS, rows);
}

export const PLAN_COLUMNS = ['计划', '计划 ID', '模块序号', '模块', '条目', '类型', '时长(分钟)', 'BPM', '必做', '要求', '乐谱 / 页', '条目 ID'];

/** 计划：按条目展开，一行一个条目（计划总行数 = 全部条目数） */
export function plansCsv(plans = []) {
  const rows = [];
  plans.forEach((plan) => {
    (plan.modules || []).forEach((mod, mi) => {
      (mod.items || []).forEach((item) => {
        const ref = item.book
          ? `${item.book}${item.page ? ` · P${item.page}` : ''}${item.gpRange ? ` · ${item.gpRange}` : ''}`
          : '';
        rows.push([
          plan.name || '',
          plan.id || '',
          mi + 1,
          mod.name || '',
          item.name || '',
          item.type || '',
          Number(item.minutes) || 0,
          item.bpm || '',
          item.must ? '必做' : '选做',
          item.req || '',
          ref,
          item.id || ''
        ]);
      });
    });
  });
  return buildCsv(PLAN_COLUMNS, rows);
}

export const LIB_COLUMNS = ['名称', '类型', '时长(分钟)', 'BPM', '必做', '条目 ID'];

/** 内容库：一行一条 */
export function planLibCsv(items = []) {
  const rows = items.map((it) => [
    it.name || '',
    it.type || '',
    Number(it.minutes) || 0,
    it.bpm || '',
    it.must ? '必做' : '选做',
    it.id ?? ''
  ]);
  return buildCsv(LIB_COLUMNS, rows);
}

/** 文件名：guitarshell-export-YYYYMMDD.zip / .csv */
export function exportFileStamp(date = new Date()) {
  return `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}`;
}

export function buildExportFiles({ logs = [], plans = [], planLib = [] } = {}) {
  return [
    { name: 'logs.csv', text: logsCsv(logs) },
    { name: 'plans.csv', text: plansCsv(plans) },
    { name: 'planLib.csv', text: planLibCsv(planLib) }
  ];
}

// ==================== 极简 zip（store，无压缩） ====================
// 只要能被系统解压器与 Excel 打开即可，不做压缩以保持实现最小、零依赖。

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const SIG_LOCAL = 0x04034b50;
const SIG_CENTRAL = 0x02014b50;
const SIG_EOCD = 0x06054b50;
const FLAG_UTF8 = 0x0800;
const DOS_DATE_1980 = 0x21; // 1980-01-01

/** [{name, text}] → Uint8Array（zip） */
export function buildZip(files = []) {
  const entries = files.map((f) => {
    const nameBytes = TEXT_ENC.encode(f.name);
    const dataBytes = TEXT_ENC.encode(f.text ?? '');
    return { nameBytes, dataBytes, crc: crc32(dataBytes) };
  });

  const localSize = entries.reduce((acc, e) => acc + 30 + e.nameBytes.length + e.dataBytes.length, 0);
  const centralSize = entries.reduce((acc, e) => acc + 46 + e.nameBytes.length, 0);
  const out = new Uint8Array(localSize + centralSize + 22);
  const dv = new DataView(out.buffer);
  let off = 0;

  const offsets = [];
  entries.forEach((e) => {
    offsets.push(off);
    dv.setUint32(off, SIG_LOCAL, true); off += 4;
    dv.setUint16(off, 20, true); off += 2;
    dv.setUint16(off, FLAG_UTF8, true); off += 2;
    dv.setUint16(off, 0, true); off += 2; // store
    dv.setUint16(off, 0, true); off += 2; // time
    dv.setUint16(off, DOS_DATE_1980, true); off += 2;
    dv.setUint32(off, e.crc, true); off += 4;
    dv.setUint32(off, e.dataBytes.length, true); off += 4;
    dv.setUint32(off, e.dataBytes.length, true); off += 4;
    dv.setUint16(off, e.nameBytes.length, true); off += 2;
    dv.setUint16(off, 0, true); off += 2;
    out.set(e.nameBytes, off); off += e.nameBytes.length;
    out.set(e.dataBytes, off); off += e.dataBytes.length;
  });

  const cdStart = off;
  entries.forEach((e, i) => {
    dv.setUint32(off, SIG_CENTRAL, true); off += 4;
    dv.setUint16(off, 20, true); off += 2; // made by
    dv.setUint16(off, 20, true); off += 2; // needed
    dv.setUint16(off, FLAG_UTF8, true); off += 2;
    dv.setUint16(off, 0, true); off += 2;
    dv.setUint16(off, 0, true); off += 2;
    dv.setUint16(off, DOS_DATE_1980, true); off += 2;
    dv.setUint32(off, e.crc, true); off += 4;
    dv.setUint32(off, e.dataBytes.length, true); off += 4;
    dv.setUint32(off, e.dataBytes.length, true); off += 4;
    dv.setUint16(off, e.nameBytes.length, true); off += 2;
    dv.setUint16(off, 0, true); off += 2;
    dv.setUint16(off, 0, true); off += 2;
    dv.setUint16(off, 0, true); off += 2;
    dv.setUint16(off, 0, true); off += 2;
    dv.setUint32(off, 0, true); off += 4;
    dv.setUint32(off, offsets[i], true); off += 4;
    out.set(e.nameBytes, off); off += e.nameBytes.length;
  });

  const cdSize = off - cdStart;
  dv.setUint32(off, SIG_EOCD, true); off += 4;
  dv.setUint16(off, 0, true); off += 2;
  dv.setUint16(off, 0, true); off += 2;
  dv.setUint16(off, entries.length, true); off += 2;
  dv.setUint16(off, entries.length, true); off += 2;
  dv.setUint32(off, cdSize, true); off += 4;
  dv.setUint32(off, cdStart, true); off += 4;
  dv.setUint16(off, 0, true); off += 2;

  return out.subarray(0, off);
}

/** 导出文件头（写进每张 CSV 的第一行注释不好做，改为 zip 内附一份说明） */
export function readmeText(counts = {}) {
  return [
    'GuitarShell 数据导出',
    '',
    `版本：${APP_VERSION}`,
    `导出时间：${fmtDateTime(Date.now())}`,
    '',
    `logs.csv      练习记录 ${counts.logs || 0} 条`,
    `plans.csv     计划条目 ${counts.planItems || 0} 条（按条目展开）`,
    `planLib.csv   内容库 ${counts.planLib || 0} 条`,
    '',
    'CSV 均为 UTF-8（带 BOM），Excel 双击可直接打开。',
    '计划按「一行一个条目」展开，同一计划的条目共享计划名与模块列。'
  ].join(CRLF);
}
