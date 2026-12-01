// P2 · 播放线与 tick 时间轴验收断言

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from '../proto/parser.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';
import { locateTick, scoreTotalTicks, secondsToTick, tickToSeconds } from '../proto/tab-timeline.js';

let pass = 0;
const fail = [];
function test(name, fn) {
  try { fn(); pass += 1; console.log(`  ok   ${name}`); }
  catch (err) { fail.push(name); console.log(`  FAIL ${name}\n       ${err.message}`); }
}

test('P2-a：tick ↔ 秒 round-trip 误差 < 1 tick', () => {
  [60, 76, 90, 120, 180].forEach((tempo) => {
    [0, 1, 240, 480, 960, 1920, 9999].forEach((tick) => {
      const seconds = tickToSeconds(tick, tempo);
      const back = secondsToTick(seconds, tempo);
      assert.ok(Math.abs(back - tick) < 1, `tempo=${tempo} tick=${tick} back=${back}`);
    });
  });
  assert.equal(tickToSeconds(0, 90), 0);
  assert.ok(tickToSeconds(480, 90) > 0.666 && tickToSeconds(480, 90) < 0.667);
});

test('P2-a：t=0 与总时长边界', () => {
  const src = `# syntax=tab
# time=4/4

@ C
e|0-0-0-0-|
B|1-1-1-1-|
G|0-0-0-0-|
D|2-2-2-2-|
A|3-3-3-3-|
E|--------|`;
  const { score } = parse(src);
  const layout = layoutTab(score, { width: 720, showChordDiagrams: true });
  const total = scoreTotalTicks(score);
  assert.equal(total, 1920);

  const start = locateTick(score, layout, 0);
  assert.ok(start);
  assert.equal(start.localTick, 0);
  assert.equal(start.x, layout.tickToX(start.box, 0));

  const end = locateTick(score, layout, total);
  assert.ok(end);
  assert.equal(end.localTick, 1920);
  assert.equal(end.x, layout.tickToX(end.box, 1920));
});

test('P2-a：拆段小节 tickStart/tickEnd 左闭右开，最后一段闭区间兜底', () => {
  const sixteen = (fret) => Array.from({ length: 16 }, () => fret).join(',');
  const src = `# syntax=tab
# time=4/4

%${':'.repeat(16)}
>|d,u,d,u,d,u,d,u,d,u,d,u,d,u,d,u|
e|${sixteen(3)}|
B|${sixteen(3)}|
G|${sixteen(0)}|
D|${sixteen(0)}|
A|${sixteen(2)}|
E|${sixteen(3)}|`;
  const { score } = parse(src);
  const layout = layoutTab(score, { width: 390, showChordDiagrams: true, showStrumArrows: true });
  const boxes = layout.systems.flatMap((system) => system.measures);
  assert.ok(boxes.length >= 2, `expected split, got ${boxes.length}`);
  assert.equal(boxes[0].tickStart, 0);
  assert.equal(boxes[0].tickEnd, 480);
  assert.equal(boxes[1].tickStart, 480);
  assert.equal(boxes[1].tickEnd, 960);

  const atStart = locateTick(score, layout, 0);
  const atBoundary = locateTick(score, layout, 480);
  const atEnd = locateTick(score, layout, 1920);
  assert.equal(atStart.box.tickStart, 0);
  assert.equal(atBoundary.box.tickStart, 480, '480 应归入下一段');
  assert.equal(atEnd.box.tickStart, 1440, '最后一段 tickEnd 应闭区间兜底');
});

test('P2-a：播放线 y 覆盖符干层和歌词行，不进入和弦名区', () => {
  const src = `# syntax=tab
# time=4/4
# key=C

@ C Dm
L: 春 风 吹 过
>|d-u-d-u-|
e|--------|
B|0-0-0-0-|
G|0-0-0-0-|
D|0-0-0-0-|
A|0-0-0-0-|
E|--------|`;
  const { score } = parse(src);
  const layout = layoutTab(score, { width: 720, showChordDiagrams: true, showStrumArrows: true });
  const pos = locateTick(score, layout, 0);
  assert.equal(pos.yTop, pos.system.staffTop);
  assert.ok(pos.yBottom > pos.system.staffBottom, '应包含符干层');
  assert.ok(pos.yBottom >= pos.system.lyricTop + 24, '应包含歌词行');
  assert.ok(pos.yTop >= pos.system.chordTop + 24, '不进入和弦名区');
});

test('P2-b：三份改前快照在统一坐标后几何不变', () => {
  const cases = [
    ['tab-lyrics.svg', `# syntax=tab
# time=4/4

@ C Dm
L: 春 风 吹 过
>|d-u-d-u-|
e|--------|
B|0-0-0-0-|
G|0-0-0-0-|
D|0-0-0-0-|
A|0-0-0-0-|
E|--------|`],
    ['tab-strumAB.svg', `# title=五弦扫到二弦
# tempo=90
# time=4/4
# syntax=tab

%--------
>|d-u-d-u-|
e|--------|
B|0-0-0-0-|
G|0-0-0-0-|
D|0-0-0-0-|
A|0-0-0-0-|
E|--------|`],
    ['tab-chord-beat.svg', `# title=和弦按拍定位
# tempo=90
# time=4/4
# syntax=tab

@ C Dm
>|d-u-d-u-|
e|--------|
B|0-0-0-0-|
G|0-0-0-0-|
D|0-0-0-0-|
A|0-0-0-0-|
E|--------|`]
  ];
  cases.forEach(([file, src]) => {
    const { score } = parse(src);
    const layout = layoutTab(score, { width: 720, showChordDiagrams: true, showStrumArrows: true });
    const expected = readFileSync(new URL(`../proto/snapshots/${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    assert.equal(renderTabSVG(score, layout, {}), expected, file);
  });
});

test('P2-b：playheadTick 可选；传入时画线，不传时快照不变', () => {
  const src = `# syntax=tab
# time=4/4

@ C
e|0-0-0-0-|
B|1-1-1-1-|
G|0-0-0-0-|
D|2-2-2-2-|
A|3-3-3-3-|
E|--------|`;
  const { score } = parse(src);
  const layout = layoutTab(score, { width: 720, showChordDiagrams: true });
  const without = renderTabSVG(score, layout, {});
  assert.ok(!without.includes('data-role="playhead"'));
  const withLine = renderTabSVG(score, layout, { playheadTick: 480 });
  assert.ok(withLine.includes('data-role="playhead"'));
  assert.ok(withLine.includes('stroke-opacity="0.6"'));
  assert.ok(withLine.includes('stroke-width="1.5"'));
});

console.log(`\nP2：${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
