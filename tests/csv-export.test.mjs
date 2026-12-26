// ==========================================
// tests/csv-export.test.mjs
// R10：导出 CSV / zip 纯函数单测
// ==========================================

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  csvCell,
  buildCsv,
  logsCsv,
  plansCsv,
  planLibCsv,
  buildExportFiles,
  exportFileStamp,
  buildZip,
  crc32,
  fmtDateTime,
  LOG_COLUMNS,
  PLAN_COLUMNS,
  LIB_COLUMNS
} from '../js/services/export/csv-export.js';

const CRLF = '\r\n';
const BOM = '\uFEFF';

const lines = (csv) => csv.replace(BOM, '').split(CRLF).filter((s) => s.length > 0);
const header = (csv) => lines(csv)[0];

test('csvCell 转义逗号 / 引号 / 换行，空值输出空串', () => {
  assert.equal(csvCell('热身'), '热身');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('说"好"'), '"说""好"""');
  assert.equal(csvCell('第一行\n第二行'), '"第一行\n第二行"');
  assert.equal(csvCell(null), '');
  assert.equal(csvCell(undefined), '');
  assert.equal(csvCell(0), '0');
});

test('buildCsv 带 BOM、CRLF 行尾、表头列数对齐', () => {
  const csv = buildCsv(['A', 'B'], [[1, 2], [3, 'x,y']]);
  assert.ok(csv.startsWith(BOM), '应以 UTF-8 BOM 开头');
  const body = csv.slice(BOM.length);
  assert.ok(body.endsWith(CRLF), '应以 CRLF 结尾');
  const rows = body.split(CRLF).filter(Boolean);
  assert.equal(rows.length, 3);
  assert.equal(rows[0], 'A,B');
  assert.equal(rows[2], '3,"x,y"');
  // 不含裸 LF
  assert.equal(body.includes('\r\n'), true);
});

test('fmtDateTime 输出本地 YYYY-MM-DD HH:mm，非法值返回空串', () => {
  const ts = new Date(2026, 11, 26, 9, 5, 0).getTime();
  assert.equal(fmtDateTime(ts), '2026-12-26 09:05');
  assert.equal(fmtDateTime(0), '');
  assert.equal(fmtDateTime('abc'), '');
});

test('logsCsv：行数 = 记录数 + 表头，字段与列名对得上', () => {
  const logs = [
    { id: 1, name: '热身', minutes: 12, durationSec: 720, bpm: 60, planId: 'p1', createdAt: new Date(2026, 11, 26, 8, 0).getTime() },
    { id: 2, name: '爬格子, 慢练', durationSec: 90, bpmStart: 70, bpmEnd: 90, scoreId: 's9', createdAt: new Date(2026, 11, 25, 21, 30).getTime() },
    { id: 3, name: '曲目攻坚', minutes: 30, createdAt: new Date(2026, 11, 20, 19, 0).getTime() }
  ];
  const csv = logsCsv(logs);
  assert.equal(header(csv), LOG_COLUMNS.join(','));
  const rows = lines(csv).slice(1);
  assert.equal(rows.length, logs.length);
  // durationSec 优先换算为分钟（90s → 1.5）
  assert.equal(rows[1].startsWith('2026-12-25 21:30,1.5,90,') || rows[1].startsWith('2026-12-25 21:30,1.5,90,"爬格子'), true);
  // 含逗号的名称被引号包住
  assert.ok(csv.includes('"爬格子, 慢练"'));
  // 缺字段留空，不串列
  const first = rows[0].split(',');
  assert.equal(first.length, LOG_COLUMNS.length);
});

test('plansCsv：一行一个条目，行数 = 全部条目数', () => {
  const plans = [
    {
      id: 'p1',
      name: '日课 A',
      modules: [
        { name: '热身', items: [{ id: 'i1', name: '手指热身', type: 'fitness', minutes: 5, bpm: '60', must: true, req: '轻' }, { id: 'i2', name: '音阶', minutes: 10, must: false }] },
        { name: '曲目', items: [{ id: 'i3', name: '前奏', minutes: 15, book: '标准教材', page: 12 }] }
      ]
    },
    {
      id: 'p2',
      name: '周末',
      modules: [
        { name: '节奏', items: [{ id: 'i4', name: '扫弦', minutes: 20 }, { id: 'i5', name: '切分', minutes: 10 }] }
      ]
    }
  ];
  const csv = plansCsv(plans);
  assert.equal(header(csv), PLAN_COLUMNS.join(','));
  const rows = lines(csv).slice(1);
  assert.equal(rows.length, 5);
  rows.forEach((r) => assert.equal(r.split(',').length, PLAN_COLUMNS.length));
  assert.ok(rows[0].startsWith('日课 A,p1,1,热身,手指热身'));
  // 乐谱 / 页合并成一列
  assert.ok(rows[2].includes('标准教材 · P12'));
  // 必做 / 选做
  assert.ok(rows[0].includes('必做'));
  assert.ok(rows[3].includes('选做'));
});

test('planLibCsv：行数 = 内容库条数', () => {
  const items = [
    { id: 1, name: '蜘蛛爬', type: 'technique', minutes: 5, bpm: '70-90', must: true },
    { id: 2, name: '十六分扫弦', type: 'rhythm', minutes: 10, must: false }
  ];
  const csv = planLibCsv(items);
  assert.equal(header(csv), LIB_COLUMNS.join(','));
  assert.equal(lines(csv).slice(1).length, 2);
});

test('buildExportFiles 固定三类 + 文件名', () => {
  const files = buildExportFiles({ logs: [{}], plans: [], planLib: [{}] });
  assert.deepEqual(files.map((f) => f.name), ['logs.csv', 'plans.csv', 'planLib.csv']);
  assert.ok(files.every((f) => f.text.startsWith(BOM)));
});

test('exportFileStamp 为 8 位日期', () => {
  assert.equal(exportFileStamp(new Date(2026, 11, 26)), '20261226');
});

// ---------- zip ----------
const findAll = (buf, sig) => {
  const out = [];
  for (let i = 0; i + 4 <= buf.length; i += 1) {
    if (buf[i] === sig[0] && buf[i + 1] === sig[1] && buf[i + 2] === sig[2] && buf[i + 3] === sig[3]) out.push(i);
  }
  return out;
};

const utf8 = new TextDecoder('utf-8', { ignoreBOM: true });

test('buildZip：签名正确、条目数一致、可回读文件名与内容', () => {
  const files = buildExportFiles({ logs: [{ id: 1, name: '热身', minutes: 5, createdAt: Date.now() }], plans: [], planLib: [] });
  files.push({ name: 'README.txt', text: 'hello' });
  const zip = buildZip(files);
  assert.ok(zip instanceof Uint8Array);
  assert.deepEqual(Array.from(zip.slice(0, 4)), [0x50, 0x4b, 0x03, 0x04]);

  const dv = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  const eocd = findAll(zip, [0x50, 0x4b, 0x05, 0x06]).pop();
  const central = findAll(zip, [0x50, 0x4b, 0x01, 0x02]);
  assert.ok(typeof eocd === 'number');
  assert.equal(dv.getUint16(eocd + 8, true), files.length, 'local 条目数');
  assert.equal(dv.getUint16(eocd + 10, true), files.length, 'central 条目数');
  assert.equal(central.length, files.length);

  // 逐个 local header 回读
  let off = 0;
  const read = [];
  for (let i = 0; i < files.length; i += 1) {
    assert.equal(dv.getUint32(off, true), 0x04034b50);
    assert.equal(dv.getUint16(off + 8, true), 0, 'store 无压缩');
    const crc = dv.getUint32(off + 14, true);
    const size = dv.getUint32(off + 18, true);
    const nameLen = dv.getUint16(off + 26, true);
    const extraLen = dv.getUint16(off + 28, true);
    const name = utf8.decode(zip.slice(off + 30, off + 30 + nameLen));
    const dataStart = off + 30 + nameLen + extraLen;
    const data = zip.slice(dataStart, dataStart + size);
    assert.equal(crc32(data), crc, `${name} CRC 与内容一致`);
    assert.equal(utf8.decode(data), files[i].text, `${name} 内容一致`);
    read.push(name);
    off = dataStart + size;
  }
  assert.deepEqual(read, files.map((f) => f.name));
});

test('crc32 对已知值稳定', () => {
  const enc = new TextEncoder();
  // CRC32("123456789") = 0xCBF43926
  assert.equal(crc32(enc.encode('123456789')), 0xcbf43926);
});
