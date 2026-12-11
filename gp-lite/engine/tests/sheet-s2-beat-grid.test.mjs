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
  const stems = [...svg.matchAll(/class="rhythm-stem" x1="([-\d.]+)"/g)].map((m) => Number(m[1]));
  const beams = [...svg.matchAll(/class="rhythm-beam" x="([-\d.]+)" y="([-\d.]+)" width="([-\d.]+)"/g)]
    .map((m) => ({ x: Number(m[1]), w: Number(m[3]) }));
  assert.equal(stems.length, 6);
  assert.equal(beams.length, 2, '3+3 两组各一根主梁');
  for (let group = 0; group < 2; group += 1) {
    assert.ok(Math.abs(beams[group].x - stems[group * 3]) < 0.01, '主梁应从组首符干开始');
    assert.ok(Math.abs(beams[group].x + beams[group].w - stems[group * 3 + 2]) < 0.01, '主梁应连到组尾符干');
  }
});

test('八分滑音的目标音保留符干，按自身时值成对连梁', () => {
  const frets = [8, 6, 6, 6, 5, 6];
  const items = [0, 240, 480, 720, 960, 1200].map((tick, i) => ({
    tick,
    duration: 240,
    voice: 0,
    kind: { note: { string: 3, fret: { fret: frets[i] } } },
    modifiers: []
  }));
  items[0].modifiers = [{ slide: { to_fret: 6, direction: 'Down', kind: 'legato', target_tick: 240 } }];
  items[3].modifiers = [{ slide: { to_fret: 5, direction: 'Down', kind: 'legato', target_tick: 960 } }];
  const score = scoreFor(meter(4, 4), items);
  const layout = layoutTab(score, { width: 720 });
  const svg = renderTabSVG(score, layout);
  assert.equal((svg.match(/class="rhythm-stem"/g) || []).length, 6, '六个八分音符都应有符干');
  assert.equal((svg.match(/class="rhythm-beam"/g) || []).length, 3, '每个拍组两根八分应连梁');
  assert.equal((svg.match(/class="rhythm-flag"/g) || []).length, 0, '成对八分不应再画孤立符尾');
});

test('孤立八分音符用符尾表示，不被画成四分', () => {
  const score = scoreFor(meter(4, 4), [
    note(0, 240),
    note(480, 480),
    { tick: 960, duration: 960, voice: 0, kind: { rest: {} }, modifiers: [] }
  ]);
  const layout = layoutTab(score, { width: 720 });
  const svg = renderTabSVG(score, layout);
  assert.equal((svg.match(/class="rhythm-flag"/g) || []).length, 1);
  assert.equal((svg.match(/class="rhythm-beam"/g) || []).length, 0);
});

test('6/8 扫弦小节不拆行：整小节一行，拍组网格只影响符杠分组', () => {
  const score = scoreFor(meter(6, 8), [0, 240, 480, 720, 960, 1200].map((tick) => ({
    tick,
    duration: 240,
    voice: 0,
    kind: { strum: {} },
    modifiers: []
  })));
  const layout = layoutTab(score, { width: 240 });
  assert.equal(layout.systems.length, 1, '窄宽下也不按 720 tick 拍组切小节');
  assert.deepEqual(layout.systems.map((system) => [system.measures[0].tickStart, system.measures[0].tickEnd]), [
    [0, 1440]
  ]);
  const grid = layout.systems[0].beatGrid || [];
  assert.ok(grid.length === 0 || grid.every((tick) => tick % 720 === 0 || tick % 240 === 0), '拍组网格不能越界');
});
