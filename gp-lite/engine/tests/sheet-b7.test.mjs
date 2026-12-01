// B7-a · 跨行连音（tie）渲染验收断言

import assert from 'node:assert/strict';
import { parse } from '../proto/parser.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

let pass = 0;
const fail = [];
function test(name, fn) {
  try { fn(); pass += 1; console.log(`  ok   ${name}`); }
  catch (err) { fail.push(name); console.log(`  FAIL ${name}\n       ${err.message}`); }
}

const TAB_HEAD = `# syntax=tab
# time=4/4

`;

function render(src, options = {}) {
  const parsed = parse(src);
  const layout = layoutTab(parsed.score, options.layout || { width: 720 });
  const svg = renderTabSVG(parsed.score, layout, options.render || {});
  return { parsed, layout, svg };
}

function count(svg, text) {
  return (svg.match(new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
}

console.log('B7-a · tie');

test('同系统单音 tie 画一条实弧，默认在上方', () => {
  const { parsed, layout, svg } = render(`${TAB_HEAD}@ C
e|3~3-----|
B|--------|
G|--------|
D|--------|
A|--------|
E|--------|`);
  assert.equal(parsed.issues.filter((i) => i.level === 'Error').length, 0, JSON.stringify(parsed.issues));
  assert.equal(count(svg, 'class="tie-arc"'), 1);
  assert.ok(svg.includes('data-tie-side="above"'));
  assert.ok(svg.includes('data-tie-part="full"'));
  assert.equal(layout.issues.length, 0);
});

test('同系统 tie 目标音补出品数字和时值线', () => {
  const { layout, svg } = render(`${TAB_HEAD}e|3~3-----|
B|--------|
G|--------|
D|--------|
A|--------|
E|--------|`);
  assert.equal(count(svg, 'class="tie-target-note"'), 1);
  assert.equal(count(svg, 'class="rhythm-stem"'), 2, '源音和目标音应各有一根时值线');
  assert.equal(count(svg, '>3</text>'), 2, '目标音应显示与源音相同的品数字');
  assert.equal(layout.issues.length, 0);
});

test('跨系统段画两段半弧：源段到 x1-2，目标段从 x0+2 起', () => {
  const { layout, svg } = render(`${TAB_HEAD}>|dudududududududu|
e|---3~3----------|
B|----------------|
G|----------------|
D|----------------|
A|----------------|
E|----------------|`);
  assert.ok(layout.systems.length >= 2, '十六分扫弦没有拆段');
  assert.equal(count(svg, 'class="tie-arc"'), 2);
  assert.ok(svg.includes('data-tie-part="start"'));
  assert.ok(svg.includes('data-tie-part="end"'));
  assert.equal(count(svg, 'class="tie-target-note"'), 1, '跨行 tie 目标音没有补出来');
  assert.equal(count(svg, 'class="rhythm-stem"'), 2, '源音和目标音应各有一根时值线');

  const source = layout.systems[0];
  const target = layout.systems[1];
  const startLine = svg.split('\n').find((line) => line.includes('data-tie-part="start"'));
  const endLine = svg.split('\n').find((line) => line.includes('data-tie-part="end"'));
  const startEndX = Number(startLine.match(/Q [^ ]+ [^ ]+ ([^ ]+)/)[1]);
  const endStartX = Number(endLine.match(/M ([^ ]+)/)[1]);
  assert.ok(Math.abs(startEndX - (source.x1 - 2)) < 0.2, `源段半弧终点 ${startEndX} 应为 ${source.x1 - 2}`);
  assert.ok(Math.abs(endStartX - (target.x0 + 2)) < 0.2, `目标段半弧起点 ${endStartX} 应为 ${target.x0 + 2}`);
});

test('tie 目标音所在的扫弦按单音范围渲染，不穿过六根弦', () => {
  const { layout, svg } = render(`${TAB_HEAD}%${':'.repeat(16)}
>|d,u,d,u,d,u,d,u,d,u,d,u,d,u,d,u|
e|-------3~3------|
B|----------------|
G|----------------|
D|----------------|
A|----------------|
E|----------------|`);
  const arrows = svg.split('\n').filter((line) => line.includes('class="strum-arrow"'));
  assert.equal(arrows.length, 16);
  const gap = layout.metrics.stringGap;
  const targetSystem = layout.systems[1];
  const targetArrowY1 = Number(arrows[8].match(/y1="([^"]+)"/)[1]);
  const targetArrowY2 = Number(arrows[8].match(/y2="([^"]+)"/)[1]);
  assert.ok(Math.abs(targetArrowY1 - (targetSystem.stringY[1] - gap / 2)) < 0.2, '目标音扫弦应按单音起于 1 弦上方半线距');
  assert.ok(Math.abs(targetArrowY2 - (targetSystem.stringY[1] + gap / 2)) < 0.2, '目标音扫弦应按单音止于 1 弦下方半线距');
});

test('同一 from_tick 多根弦都有源音 → 跳过并报“tie 源音歧义”', () => {
  const { layout, svg } = render(`${TAB_HEAD}@ C
e|3~3-----|
B|3-------|
G|--------|
D|--------|
A|--------|
E|--------|`);
  assert.equal(count(svg, 'class="tie-arc"'), 0);
  assert.ok(layout.issues.some((i) => i.level === 'Warning' && i.message === 'tie 源音歧义'), JSON.stringify(layout.issues));
});

test('找不到源音 → 跳过并报“tie 找不到源音”', () => {
  const parsed = parse(`# mode=rhythm
# syntax=compact
# time=4/4

d ~ d d`);
  const layout = layoutTab(parsed.score, { width: 720 });
  const svg = renderTabSVG(parsed.score, layout, {});
  assert.equal(count(svg, 'class="tie-arc"'), 0);
  assert.ok(layout.issues.some((i) => i.level === 'Warning' && i.message === 'tie 找不到源音'), JSON.stringify(layout.issues));
});

test('x / 闷音源音不画 tie，也不报源音 Warning', () => {
  const xOnly = render(`${TAB_HEAD}e|x-------|
B|--------|
G|--------|
D|--------|
A|--------|
E|--------|`);
  assert.equal(count(xOnly.svg, 'class="tie-arc"'), 0);
  assert.equal(xOnly.layout.issues.length, 0);

  const parsed = parse(`${TAB_HEAD}e|3~3-----|
B|--------|
G|--------|
D|--------|
A|--------|
E|--------|`);
  const note = parsed.score.tracks[0].measures[0].items.find((item) => Object.keys(item.kind)[0] === 'note');
  note.kind.note.fret = { muted: {} };
  const layout = layoutTab(parsed.score, { width: 720 });
  const svg = renderTabSVG(parsed.score, layout, {});
  assert.equal(count(svg, 'class="tie-arc"'), 0);
  assert.equal(layout.issues.length, 0, JSON.stringify(layout.issues));
});

test('同列有扫弦箭头 / 和弦图 / 歌词时，tie 自动下移', () => {
  const strum = render(`${TAB_HEAD}>|d-------|
e|3~3-----|
B|--------|
G|--------|
D|--------|
A|--------|
E|--------|`);
  assert.ok(strum.svg.includes('data-tie-side="below"'), '扫弦同列没有下移');

  const chord = render(`${TAB_HEAD}@ C
e|3~3-----|
B|--------|
G|--------|
D|--------|
A|--------|
E|--------|`, { layout: { width: 720, showChordDiagrams: true } });
  assert.ok(chord.svg.includes('data-tie-side="below"'), '和弦图同列没有下移');

  const lyric = render(`${TAB_HEAD}@ C
L: 春 风 吹 过
e|3~3-----|
B|--------|
G|--------|
D|--------|
A|--------|
E|--------|`);
  assert.ok(lyric.svg.includes('data-tie-side="below"'), '歌词同列没有下移');
});

test('tie 落在小节末尾时接到下一小节开头', () => {
  const src = `${TAB_HEAD}e|-------3~|--------|
B|--------|--------|
G|--------|--------|
D|--------|--------|
A|--------|--------|
E|--------|--------|`;
  const wide = render(src);
  assert.equal(count(wide.svg, 'class="tie-target-note"'), 1);
  assert.equal(count(wide.svg, 'data-tie-part="full"'), 1);
  assert.equal(wide.layout.issues.length, 0, JSON.stringify(wide.layout.issues));

  const narrow = render(src, { layout: { width: 390 } });
  assert.equal(count(narrow.svg, 'data-tie-part="start"'), 1);
  assert.equal(count(narrow.svg, 'data-tie-part="end"'), 1);
  assert.equal(narrow.layout.issues.length, 0, JSON.stringify(narrow.layout.issues));
});

test('tieYOffset 默认 5，可调整且不改变水平几何', () => {
  const src = `${TAB_HEAD}e|3~3-----|
B|--------|
G|--------|
D|--------|
A|--------|
E|--------|`;
  const parsed = parse(src);
  const layout = layoutTab(parsed.score, { width: 720 });
  const normal = renderTabSVG(parsed.score, layout, {});
  const shifted = renderTabSVG(parsed.score, layout, { tieYOffset: 9 });
  const normalLine = normal.split('\n').find((line) => line.includes('data-tie-part="full"'));
  const shiftedLine = shifted.split('\n').find((line) => line.includes('data-tie-part="full"'));
  const yOf = (line) => Number(line.match(/M [^ ]+ ([^ ]+)/)[1]);
  assert.ok(yOf(shiftedLine) < yOf(normalLine), 'tieYOffset 没有抬高弧线');
  const xOf = (line) => line.match(/M ([^ ]+)/)[1];
  assert.equal(xOf(shiftedLine), xOf(normalLine));
});

console.log(`\nB7-a：${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
