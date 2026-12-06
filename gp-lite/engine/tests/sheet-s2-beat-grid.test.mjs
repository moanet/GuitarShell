import test from 'node:test';
import assert from 'node:assert/strict';
import { beatGridFor, beatGroupIndexForTick, layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

function meter(numerator, denominator) {
  return { numerator, denominator };
}

function scoreFor(timeSignature, items) {
  const capacity = Math.round(480 * 4 * timeSignature.numerator / timeSignature.denominator);
  return {
    metadata: { time_signature: timeSignature },
    tracks: [{
      tuning: { name: 'Standard', strings: [40, 45, 50, 55, 59, 64] },
      measures: [{
        index: 0,
        capacity,
        time_signature: timeSignature,
        items,
        chords: [],
        lyrics: []
      }]
    }]
  };
}

function note(tick, duration, string = 1) {
  return {
    tick,
    duration,
    voice: 0,
    kind: { note: { string, fret: { fret: 0 } } },
    modifiers: []
  };
}

test('4/4 拍格四等分，1.5+0.5 音符只跨格不移动拍格线', () => {
  const grid = beatGridFor(meter(4, 4), 1920);
  assert.deepEqual(grid.boundaries, [0, 480, 960, 1440, 1920]);
  assert.deepEqual(grid.groups.map((group) => [group.start, group.end]), [
    [0, 480], [480, 960], [960, 1440], [1440, 1920]
  ]);

  const layout = layoutTab(scoreFor(meter(4, 4), [
    note(0, 720),
    note(720, 240),
    note(960, 480),
    note(1440, 480)
  ]), { width: 720 });
  const box = layout.systems[0].measures[0];
  const xs = box.beatGrid.boundaries.map((tick) => layout.tickToX(box, tick));

  for (let i = 1; i < xs.length; i += 1) {
    assert.ok(Math.abs((xs[i] - xs[i - 1]) - (xs[1] - xs[0])) < 0.01, '拍格线应等距');
  }
  const x15 = layout.tickToX(box, 720);
  assert.ok(x15 > xs[1] && x15 < xs[2], '1.5 拍音符应落在第 1、2 拍格之间');
  assert.ok(Math.abs(layout.tickToX(box, 960) - xs[2]) < 0.01, '第 2 拍格线仍应落在正拍 2');
});

test('3/4、2/4 拍格分别为 1+1+1 与 1+1', () => {
  assert.deepEqual(beatGridFor(meter(3, 4), 1440).boundaries, [0, 480, 960, 1440]);
  assert.deepEqual(beatGridFor(meter(2, 4), 960).boundaries, [0, 480, 960]);
});

test('6/8 按 3+3 两组，不是六个单拍', () => {
  const grid = beatGridFor(meter(6, 8), 1440);
  assert.deepEqual(grid.boundaries, [0, 720, 1440]);
  assert.deepEqual(grid.groups.map((group) => [group.start, group.end]), [
    [0, 720], [720, 1440]
  ]);
  const box = { beatGrid: grid };
  assert.deepEqual([0, 240, 480, 720, 960, 1200].map((tick) => beatGroupIndexForTick(box, tick)), [0, 0, 0, 1, 1, 1]);
});

test('6/8 符杠按 3+3 分组，每三个八分音符连成一组', () => {
  const score = scoreFor(meter(6, 8), [0, 240, 480, 720, 960, 1200].map((tick) => note(tick, 240)));
  const layout = layoutTab(score, { width: 720 });
  const svg = renderTabSVG(score, layout);
  assert.equal((svg.match(/class="rhythm-beam"/g) || []).length, 4);
});

test('6/8 扫弦拆行只允许在 720 tick 的拍组边界拆开', () => {
  const score = scoreFor(meter(6, 8), [0, 240, 480, 720, 960, 1200].map((tick) => ({
    tick,
    duration: 240,
    voice: 0,
    kind: { strum: {} },
    modifiers: []
  })));
  const layout = layoutTab(score, { width: 240 });
  assert.equal(layout.systems.length, 2);
  assert.deepEqual(layout.systems.map((system) => [system.measures[0].tickStart, system.measures[0].tickEnd]), [
    [0, 720], [720, 1440]
  ]);
});
