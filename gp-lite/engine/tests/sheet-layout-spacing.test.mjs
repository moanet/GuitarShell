import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutTab } from '../proto/tab-layout.js';

// 极短的相邻列（32 分音符紧贴下一拍正拍）不能让品数字叠在一起：
// 布局在小节内部做局部松弛，只在原有空档里借空间，小节线与整行宽度不动。

const TIME = { numerator: 4, denominator: 4 };
const EPS = 0.01;

function scoreFor(items) {
  return {
    metadata: { time_signature: TIME },
    tracks: [{
      tuning: { name: 'Standard', strings: [40, 45, 50, 55, 59, 64] },
      measures: [{ index: 0, capacity: 1920, time_signature: TIME, items, chords: [], lyrics: [] }]
    }]
  };
}

function note(tick, duration, fret = 3, dots = 0) {
  return {
    tick,
    duration,
    voice: 0,
    kind: { note: { string: 1, fret: { fret } } },
    modifiers: dots ? [{ dotted: { count: dots } }] : []
  };
}

function firstBox(score, width = 344) {
  const layout = layoutTab(score, { width });
  return { layout, box: layout.systems[0].measures[0] };
}

function halfWidth(layout, digits) {
  const size = digits > 1 ? layout.metrics.twoDigitFontSize : layout.metrics.fretFontSize;
  return digits * size * 0.34 + 1.5;
}

test('双附点八分 + 三十二分：紧邻两列的品数字不再重叠', () => {
  const score = scoreFor([note(0, 420, 3, 2), note(420, 60), note(480, 480), note(960, 480), note(1440, 480)]);
  const { layout, box } = firstBox(score);
  const a = layout.tickToX(box, 420);
  const b = layout.tickToX(box, 480);
  // 品数字底色宽 2×halfW，中心距要再留 3px 呼吸缝，弦线才不会从缝里漏出来
  const need = halfWidth(layout, 1) * 2 + 3;
  assert.ok(b - a >= need - EPS, `间距 ${(b - a).toFixed(2)} 应不小于 ${need.toFixed(2)}`);
});

test('附点十六分 + 三十二分：紧邻两列同样推开', () => {
  const score = scoreFor([note(0, 180, 3, 1), note(180, 60), note(240, 240), note(480, 480), note(960, 480), note(1440, 480)]);
  const { layout, box } = firstBox(score);
  const a = layout.tickToX(box, 180);
  const b = layout.tickToX(box, 240);
  assert.ok(b - a >= halfWidth(layout, 1) * 2 + 3 - EPS);
});

test('两位数品数紧邻时按两位数宽度让位', () => {
  const score = scoreFor([note(0, 420, 12, 2), note(420, 60, 13), note(480, 480, 12), note(960, 480, 14), note(1440, 480, 15)]);
  const { layout, box } = firstBox(score);
  const need = halfWidth(layout, 2) * 2 + 3;
  assert.ok(layout.tickToX(box, 480) - layout.tickToX(box, 420) >= need - EPS);
});

test('稀疏小节不受影响：仍按 tick 均分，不生成锚点', () => {
  const score = scoreFor([note(0, 480), note(480, 480), note(960, 480), note(1440, 480)]);
  const { layout, box } = firstBox(score);
  assert.equal(box.anchors, undefined);
  const left = box.x + box.padLeft;
  const inner = box.width - box.padLeft - box.padRight;
  assert.ok(Math.abs(layout.tickToX(box, 480) - (left + inner * 0.25)) < EPS);
});

test('松开后所有列仍落在小节内边距之内', () => {
  const score = scoreFor([
    note(0, 60), note(60, 60), note(120, 60), note(180, 60),
    note(240, 60), note(300, 60), note(360, 60), note(420, 60),
    note(480, 480), note(960, 480), note(1440, 480)
  ]);
  const { layout, box } = firstBox(score);
  const left = box.x + box.padLeft;
  const right = box.x + box.width - box.padRight;
  for (const tick of [0, 60, 120, 180, 240, 300, 360, 420, 480, 960, 1440]) {
    const x = layout.tickToX(box, tick);
    assert.ok(x >= left - EPS && x <= right + EPS, `tick ${tick} 的 x=${x.toFixed(2)} 越界`);
  }
});

test('横坐标反算仍能落回正确列（点击命中）', () => {
  const score = scoreFor([note(0, 420, 3, 2), note(420, 60), note(480, 480), note(960, 480), note(1440, 480)]);
  const { layout, box } = firstBox(score);
  const x = layout.tickToX(box, 480);
  const tick = layout.xToTick(box, x);
  assert.ok(Math.abs(tick - 480) <= 40, `反算 tick=${tick.toFixed(1)} 偏离过大`);
  // 两列推开的中间点应落在两列之间，而不是吸到同一列
  const mid = (layout.tickToX(box, 420) + x) / 2;
  const midTick = layout.xToTick(box, mid);
  assert.ok(midTick > 420 && midTick < 480);
});