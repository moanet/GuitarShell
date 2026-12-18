import test from 'node:test';
import assert from 'node:assert/strict';
import { occupiedStrings, restLaneY } from '../proto/tab-render-svg.js';

// P4-4 rest 动态垂直选带：按附近窗口各弦音符选最空弦间落位，替代固定 B/G 弦间。

const GAP = 18;
function systemWithStrings() {
  const stringY = {};
  for (let k = 1; k <= 6; k += 1) stringY[k] = k * GAP;
  return { stringY };
}
function mid(a, b) {
  return (a * GAP + b * GAP) / 2;
}

function noteItem(tick, stringNo) {
  return { tick, duration: 240, kind: { note: { string: stringNo, fret: { fret: 0 } } }, modifiers: [] };
}
function measureBox(items) {
  return { measure: { items } };
}

test('高音弦 1/2 被占用：rest 避开上侧，落到中间 D/A 弦间', () => {
  const system = systemWithStrings();
  const laneY = restLaneY(system, new Set([1, 2]));
  assert.ok(Math.abs(laneY - mid(3, 4)) < 0.5, `应落 3/4 弦间中线，实际 ${laneY}`);
});

test('中间弦 3/4 被占用：rest 落到上侧空弦间（1/2），不挤在占用弦上', () => {
  const system = systemWithStrings();
  const laneY = restLaneY(system, new Set([3, 4]));
  assert.ok(Math.abs(laneY - mid(1, 2)) < 0.5, `应落 1/2 弦间中线，实际 ${laneY}`);
});

test('无附近音符：rest 退回中间弦间（D/A），不靠边', () => {
  const system = systemWithStrings();
  const laneY = restLaneY(system, new Set());
  assert.ok(Math.abs(laneY - mid(3, 4)) < 0.5, `空集应落 3/4 弦间中线，实际 ${laneY}`);
});

test('窗口只纳入前后半拍内的音符，窗外音符不参与避让', () => {
  const box = measureBox([
    noteItem(0, 1),
    noteItem(240, 2),
    noteItem(960, 6)
  ]);
  const within = occupiedStrings(box, 480, 240);
  assert.deepEqual([...within].sort(), [2], `480 ±240 只含 tick240 弦2，实际 ${JSON.stringify([...within])}`);
});
