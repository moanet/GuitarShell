// 跨音技法标记的落点：h / p / sl. 落在前后两个音中间，sl.in 落在进音前的空隙。
// 2026-12-11 用户真机反馈：原来是挂在起音右侧，看着像“贴着第一个音”，
// 改成取两个音 tick 的中点（列宽按 tick 比例分配，tick 中点就是视觉中点）。

import assert from 'node:assert/strict';
import test from 'node:test';
import { parse } from '../proto/parser.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';
import { techMarksForMeasure } from '../proto/tab-tech-row.js';

function measureWith(items) {
  return { tickStart: 0, capacity: 1920, items };
}

const note = (tick, string, fret, modifiers = []) => ({
  tick,
  duration: 480,
  kind: { note: { string, fret: { value: fret } } },
  modifiers
});

test('击弦 h 落在两个音的中点', () => {
  const measure = measureWith([
    note(0, 3, 5, [{ hammer: { target_fret: 7 } }]),
    note(480, 3, 7)
  ]);
  const entries = techMarksForMeasure(measure);
  const hammer = entries.find((e) => e.marks.some((m) => m.label === 'h'));
  assert.ok(hammer, '应有 h 标记');
  assert.equal(hammer.tick, 240);
});

test('勾弦 p 落在两个音的中点', () => {
  const measure = measureWith([
    note(0, 2, 7, [{ pull: { target_fret: 5 } }]),
    note(480, 2, 5)
  ]);
  const entries = techMarksForMeasure(measure);
  const pull = entries.find((e) => e.marks.some((m) => m.label === 'p'));
  assert.ok(pull, '应有 p 标记');
  assert.equal(pull.tick, 240);
});

test('滑音 sl. 落在两个音的中点，且按同弦找下一个音', () => {
  const measure = measureWith([
    note(0, 4, 2, [{ slide: { to_fret: 5 } }]),
    note(0, 2, 9),
    note(480, 4, 5)
  ]);
  const entries = techMarksForMeasure(measure);
  const slide = entries.find((e) => e.marks.some((m) => m.label === 'sl.'));
  assert.ok(slide, '应有 sl. 标记');
  assert.equal(slide.tick, 240, '滑音要跟同弦的下一个音取中点，不能被别的弦带走');
});

test('进音滑 sl.in 落在前一个音与当前音之间', () => {
  const measure = measureWith([
    note(0, 3, 5),
    note(480, 3, 7, [{ slide_in: true }])
  ]);
  const entries = techMarksForMeasure(measure);
  const slideIn = entries.find((e) => e.marks.some((m) => m.label === 'sl.in'));
  assert.ok(slideIn, '应有 sl.in 标记');
  assert.equal(slideIn.tick, 240);
});

test('同弦没有下一个音时退回起音位置，不跑到别处', () => {
  const measure = measureWith([note(0, 3, 5, [{ hammer: { target_fret: 7 } }])]);
  const entries = techMarksForMeasure(measure);
  const hammer = entries.find((e) => e.marks.some((m) => m.label === 'h'));
  assert.equal(hammer.tick, 0);
});

test('渲染出来的 h 的 x 等于两列 x 的中点', () => {
  const SRC = `# title=跨音标记
# tempo=90
# time=4/4
# syntax=tab

e|--------|
B|--------|
G|5h7-7---|
D|--------|
A|--------|
E|--------|`;
  const { score } = parse(SRC);
  const layout = layoutTab(score, { width: 720 });
  const svg = renderTabSVG(score, layout, { theme: 'light' });
  const match = svg.match(/data-mark="h"[^>]*x="([0-9.]+)"/);
  assert.ok(match, '技术行里应有 h');

  const box = layout.systems[0].measures[0];
  const mid = (layout.tickToX(box, 0) + layout.tickToX(box, 240)) / 2;
  const x = Number(match[1]);
  assert.ok(Math.abs(x - mid) <= 1.5, `h 应落在两音中点，实际 x=${x}，期望 ≈${mid.toFixed(1)}`);
});