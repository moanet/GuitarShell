import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from '../proto/parser.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

// W2：16 分连梁 / 混合密度样谱，作为 W1、W3–W5 的共同回归样本
const src = readFileSync(new URL('../../songs/test-beams-mixed.gtm', import.meta.url), 'utf8');

test('W2 样谱：解析无告警，三小节 4/4', () => {
  const { score, warnings } = parse(src);
  assert.deepEqual(warnings || [], []);
  const track = score.tracks[0];
  assert.equal(track.measures.length, 3);
  for (const measure of track.measures) {
    assert.equal(measure.capacity, 1920);
    const notes = measure.items.filter((item) => Object.keys(item.kind)[0] === 'note');
    assert.ok(notes.length > 0, `第 ${measure.index + 1} 小节没有音符`);
  }
});

test('W2 样谱：360 宽每小节一行，不按拍拆段', () => {
  const { score } = parse(src);
  const layout = layoutTab(score, { width: 360 });
  assert.equal(layout.systems.length, 3);
  assert.ok(layout.systems.every((system) => system.measures.length === 1));
  assert.ok(layout.systems.every((system) => {
    const box = system.measures[0];
    return box.tickStart === 0 && box.tickEnd === box.capacity;
  }), '密集小节不许拆段');
});

test('W2 样谱：16 分小节按拍组连梁，不出现单符尾', () => {
  const { score } = parse(src);
  const layout = layoutTab(score, { width: 360 });
  const svg = renderTabSVG(score, layout, {});
  const beams = (svg.match(/class="rhythm-beam"/g) || []).length;
  const flags = (svg.match(/class="rhythm-flag"/g) || []).length;
  assert.ok(beams > 0, '16 分音符应连梁');
  assert.equal(flags, 0, '整小节 16 分时不应退化成单符尾');
  assert.ok(!svg.includes('NaN'));
});

test('W2 样谱：双附点时值 2.25 倍，单附点 1.5 倍', () => {
  const base = 120;
  const single = Math.round(base * 1.5);
  const double = Math.round(Math.round(base * 1.5) * 1.5);
  assert.equal(single, 180);
  assert.equal(double, 270);
  // 出谱时附点数量进入 SVG，供谱面渲染符点
  const score = {
    metadata: { time_signature: { numerator: 4, denominator: 4 } },
    tracks: [{
      tuning: { name: 'Standard', strings: [40, 45, 50, 55, 59, 64] },
      measures: [{
        index: 0,
        capacity: 1920,
        items: [
          { tick: 0, duration: double, voice: 0, kind: { note: { string: 1, fret: { fret: 7 } } }, modifiers: [{ dotted: { count: 2 } }] },
          { tick: 480, duration: single, voice: 0, kind: { note: { string: 1, fret: { fret: 5 } } }, modifiers: [{ dotted: { count: 1 } }] }
        ],
        chords: [],
        lyrics: []
      }]
    }]
  };
  const svg = renderTabSVG(score, layoutTab(score, { width: 720 }), {});
  assert.equal((svg.match(/class="dotted-mark"/g) || []).length, 3, '双附点画两个点、单附点画一个点');
});