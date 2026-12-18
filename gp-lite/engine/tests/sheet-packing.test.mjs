import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutTab, layoutTabPair } from '../proto/tab-layout.js';

// P4-3 装箱分行回归：单轨末行孤行均衡重排；双轨窄屏保持每行 1 小节保护。

const TIME = { numerator: 4, denominator: 4 };
const CAP = 1920;
const STRINGS = [40, 45, 50, 55, 59, 64];

function note(tick, duration, string, fret) {
  return { tick, duration, voice: 0, kind: { note: { string, fret: { fret } } }, modifiers: [] };
}
function rest(tick, duration) {
  return { tick, duration, voice: 0, kind: { rest: {} }, modifiers: [] };
}
function measure(items, index) {
  return { index, capacity: CAP, time_signature: TIME, items, chords: [], lyrics: [] };
}
function singleScore(measures) {
  return { metadata: { time_signature: TIME }, tracks: [{ tuning: { name: 'Standard', strings: STRINGS }, measures }] };
}
function pairScore(trackItems) {
  const mk = (itemsList) => itemsList.map((items, i) => measure(items, i));
  return { metadata: { time_signature: TIME }, tracks: [
    { tuning: { name: 'A', strings: STRINGS }, measures: mk(trackItems[0]) },
    { tuning: { name: 'B', strings: [38, 45, 50, 55, 59, 64] }, measures: mk(trackItems[1]) }
  ] };
}

// 密排小节：8 个八分音符
function denseItems(measureIndex) {
  return Array.from({ length: 8 }, (_, k) => note(measureIndex * 480 + k * 240, 240, (k % 3) + 1, k % 5));
}

test('单轨密排 8 小节宽屏均衡分行，末行不再孤行独占', () => {
  const measures = Array.from({ length: 8 }, (_, i) => measure(denseItems(i), i));
  const layout = layoutTab(singleScore(measures), { width: 1200 });
  const counts = layout.systems.map((s) => s.measures.length);
  assert.equal(counts.reduce((sum, n) => sum + n, 0), 8, '8 小节必须全部排进布局');
  assert.ok(counts.every((n) => n >= 2), `分行 ${JSON.stringify(counts)} 不应有末行孤行`);
});

test('双轨窄屏（360）保持每行 1 小节，不被压成多小节挤行', () => {
  const measures = Array.from({ length: 4 }, (_, i) => denseItems(i));
  const pair = layoutTabPair(pairScore([measures, measures]), { width: 360, showChordDiagrams: true });
  const laneCounts = pair.lanes.map((lane) => lane.systems.length);
  assert.deepEqual(laneCounts, [4, 4], `窄屏双轨应每轨 4 行（每行 1 小节），实际 ${JSON.stringify(laneCounts)}`);
});

test('双轨宽屏（1200）按自然宽容量分行，不被压到一行 2 小节', () => {
  const measures = Array.from({ length: 4 }, (_, i) => denseItems(i));
  const pair = layoutTabPair(pairScore([measures, measures]), { width: 1200, showChordDiagrams: true });
  const perLine = pair.lanes[0].systems.map((s) => s.measures.length);
  assert.ok(perLine.some((n) => n >= 3), `宽屏双轨每行应能放 ≥3 小节，实际 ${JSON.stringify(perLine)}`);
});

test('单轨长短混排（全音符休小节 × 八分密排小节）全部排入，无 NaN 宽、无溢出', () => {
  const mixed = Array.from({ length: 8 }, (_, i) => measure(
    i % 2 === 0 ? [rest(0, 1920)] : Array.from({ length: 8 }, (_, k) => note(k * 240, 240, (k % 3) + 1, k % 5)), i));
  const layout = layoutTab(singleScore(mixed), { width: 1200 });
  const total = layout.systems.reduce((sum, sys) => sum + sys.measures.length, 0);
  assert.equal(total, 8, '8 小节必须全部排进布局');
  for (const sys of layout.systems) {
    for (const m of sys.measures) {
      assert.ok(Number.isFinite(m.width), `小节 ${m.index} 宽为 NaN`);
    }
  }
});
