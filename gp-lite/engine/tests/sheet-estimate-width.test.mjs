import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutTab } from '../proto/tab-layout.js';

// P4-2 估宽回归：naturalWidthOf 按每列真实符号占用累加，
// 两位数品数 / 扫弦 / 密排列数应比一位数字小节估得更宽，切音按一位宽计。

const TIME = { numerator: 4, denominator: 4 };
const CAP = 1920;

function note(tick, string, fret) {
  return { tick, duration: 480, voice: 0, kind: { note: { string, fret: { fret } } }, modifiers: [] };
}
function strum(tick) {
  return { tick, duration: 240, voice: 0, kind: { strum: { direction: 'down', string: 1 } }, modifiers: [] };
}
function muted(tick) {
  return { tick, duration: 480, voice: 0, kind: { note: { string: 2, fret: { muted: true } } }, modifiers: [] };
}
function scoreFor(items) {
  return {
    metadata: { time_signature: TIME },
    tracks: [{
      tuning: { name: 'Standard', strings: [40, 45, 50, 55, 59, 64] },
      measures: [{ index: 0, capacity: CAP, time_signature: TIME, items, chords: [], lyrics: [] }]
    }]
  };
}
function naturalOf(items, width = 1200) {
  const layout = layoutTab(scoreFor(items), { width });
  return layout.systems[0].measures[0].natural;
}

test('两位数品数比一位数字小节估得更宽（同 4 列）', () => {
  const single = naturalOf([note(0, 1, 3), note(480, 2, 2), note(960, 3, 0), note(1440, 4, 3)]);
  const double = naturalOf([note(0, 1, 12), note(480, 2, 13), note(960, 3, 12), note(1440, 4, 13)]);
  assert.ok(double > single, `两位 ${double} 应大于一位 ${single}`);
});

test('扫弦事件比一位数字小节估得更宽（同 4 列）', () => {
  const single = naturalOf([note(0, 1, 3), note(480, 2, 2), note(960, 3, 0), note(1440, 4, 3)]);
  const strummed = naturalOf([strum(0), strum(480), strum(960), strum(1440)]);
  assert.ok(strummed > single, `扫弦 ${strummed} 应大于一位 ${single}`);
});

test('密排 8 列比疏排 4 列估得更宽', () => {
  const sparse = naturalOf([note(0, 1, 3), note(480, 2, 2), note(960, 3, 0), note(1440, 4, 3)]);
  const dense = naturalOf(Array.from({ length: 8 }, (_, k) => note(k * 240, (k % 3) + 1, k % 5)));
  assert.ok(dense > sparse, `密排 ${dense} 应大于疏排 ${sparse}`);
});

test('切音按一位数字宽度计，不额外加宽', () => {
  const single = naturalOf([note(0, 1, 3), note(480, 2, 2), note(960, 3, 0), note(1440, 4, 3)]);
  const mutedWidth = naturalOf([muted(0), muted(480), muted(960), muted(1440)]);
  assert.ok(Math.abs(mutedWidth - single) < 1, `切音 ${mutedWidth} 应接近一位 ${single}`);
});

test('全音符单音小节不把自然宽撑成整行，窄于密排小节', () => {
  const whole = naturalOf([{ tick: 0, duration: 1920, voice: 0, kind: { note: { string: 4, fret: { fret: 8 } } }, modifiers: [] }]);
  const dense = naturalOf(Array.from({ length: 8 }, (_, k) => note(k * 240, (k % 3) + 1, k % 5)));
  assert.ok(whole < dense, `全音符 ${whole} 应窄于密排 ${dense}`);
  assert.ok(whole < 200, `全音符 natural ${whole} 不应撑成整行宽`);
});
