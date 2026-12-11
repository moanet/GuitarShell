// B7-b · 弱起小节（pickup）验收断言

import assert from 'node:assert/strict';
import { parse } from '../proto/parser.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';
import { playbackStartTick, scoreTotalTicks } from '../proto/tab-timeline.js';

let pass = 0;
const fail = [];
function test(name, fn) {
  try { fn(); pass += 1; console.log(`  ok   ${name}`); }
  catch (err) { fail.push(name); console.log(`  FAIL ${name}\n       ${err.message}`); }
}

const PICKUP_SRC = `# syntax=tab
# time=4/4
# pickup=1

%::::|::::::::::::::::
>|d---|d,u,d,u,d,u,d,u,d,u,d,u,d,u,d,u|
e|0---|0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0|
B|----|1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1|
G|----|0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0|
D|----|2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2|
A|----|3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3|
E|----|3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3|`;

const PICKUP_SIMPLE = `# syntax=tab
# time=4/4
# pickup=1

%--|--------
>|d-|d-u-d-u-|
e|0-|0-0-0-0-|
B|--|1-1-1-1-|
G|--|0-0-0-0-|
D|--|2-2-2-2-|
A|--|3-3-3-3-|
E|--|3-3-3-3-|`;

function build(src, options = {}) {
  const parsed = parse(src);
  const layout = layoutTab(parsed.score, options.layout || { width: 720 });
  const svg = renderTabSVG(parsed.score, layout, options.render || {});
  return { parsed, layout, svg };
}

console.log('B7-b · pickup');

test('解析 # pickup=1：metadata 记录拍数，第一小节保留完整宽度并把内容右移', () => {
  const { parsed, layout } = build(PICKUP_SRC);
  const { score, issues } = parsed;
  assert.equal(issues.filter((i) => i.level === 'Error').length, 0, JSON.stringify(issues));
  assert.equal(score.metadata.pickup_beats, 1);
  assert.equal(score.metadata.pickup_ticks, 480);
  const measures = score.tracks[0].measures;
  assert.equal(measures[0].is_pickup, true);
  assert.equal(measures[0].capacity, 1920);
  assert.equal(measures[0].start_tick, 0);
  assert.equal(measures[1].is_pickup, false);
  assert.equal(measures[1].capacity, 1920);
  assert.equal(measures[1].start_tick, 1920);
  const firstNote = measures[0].items.find((item) => Object.keys(item.kind)[0] === 'note');
  assert.equal(firstNote.tick, 1440, '4/4 弱起一拍应落在第四拍 tick 1440');
  assert.equal(scoreTotalTicks(score), 3840);
  assert.equal(layout.issues.length, 0);
});

test('弱起小节保留完整四拍宽度，内容画在第四拍而不是顶头', () => {
  const { layout } = build(PICKUP_SIMPLE);
  assert.equal(layout.systems.length, 1, '简单样例不应拆行');
  const [pickup, full] = layout.systems[0].measures;
  assert.equal(pickup.measureNumber, null);
  assert.equal(full.measureNumber, 1);
  assert.ok(Math.abs(pickup.width / full.width - 1) < 0.02, `宽度比 ${pickup.width}/${full.width}`);
  assert.equal(pickup.tickStart, 0);
  assert.equal(pickup.tickEnd, 1920);
  assert.equal(full.tickStart, 0);
  assert.equal(full.tickEnd, 1920);
  const noteX = layout.tickToX(pickup, 1440);
  assert.ok(noteX > pickup.x + pickup.width * 0.6, `弱起音应在小节后部，实际 x=${noteX}`);
});

test('弱起小节不画小节号，第二小节从 1 开始', () => {
  const { layout } = build(PICKUP_SRC);
  const boxes = layout.systems.flatMap((system) => system.measures);
  assert.equal(boxes.find((box) => box.measure.is_pickup).measureNumber, null);
  assert.ok(boxes.filter((box) => !box.measure.is_pickup).every((box) => box.measureNumber === 1));
});

test('弱起拍数按拍号换算：6/8 的一拍是八分音符 240 tick', () => {
  const { parsed } = build(`# syntax=tab
# time=6/8
# pickup=1

e|0-|
B|--|
G|--|
D|--|
A|--|
E|--|`);
  assert.equal(parsed.score.metadata.pickup_beats, 1);
  assert.equal(parsed.score.metadata.pickup_ticks, 240);
  assert.equal(parsed.score.tracks[0].measures[0].capacity, 1440);
  const note = parsed.score.tracks[0].measures[0].items.find((item) => Object.keys(item.kind)[0] === 'note');
  assert.equal(note.tick, 1200);
});

test('播放从弱起实际拍位起，不从空拍等待', () => {
  const { parsed } = build(PICKUP_SRC);
  assert.equal(playbackStartTick(parsed.score), 1440);
});

test('xToTick 与 tickToX 在小节内可逆，边界夹紧', () => {
  const { layout } = build(PICKUP_SIMPLE);
  const [pickup] = layout.systems[0].measures;
  for (const tick of [0, 120, 480, 1200, 1440, 1919]) {
    const x = layout.tickToX(pickup, tick);
    assert.ok(Math.abs(layout.xToTick(pickup, x) - tick) < 0.01, `tick=${tick} 往返偏差`);
  }
  assert.equal(layout.xToTick(pickup, pickup.x), 0);
  assert.equal(layout.xToTick(pickup, pickup.x + pickup.width), pickup.tickEnd);
});

test('弱起拍数非法时 Warning，不阻断渲染', () => {
  const { parsed } = build(`# syntax=tab
# time=4/4
# pickup=4

e|0-------|
B|--------|
G|--------|
D|--------|
A|--------|
E|--------|`);
  assert.ok(parsed.issues.some((i) => i.level === 'Warning' && i.code === 'pickup'));
  assert.equal(parsed.score.tracks[0].measures[0].is_pickup, false);
});

test('非弱起谱保持原有容量和编号', () => {
  const { parsed, layout } = build(`# syntax=tab
# time=4/4

e|0-------|3-------|
B|--------|--------|
G|--------|--------|
D|--------|--------|
A|--------|--------|
E|--------|--------|`);
  const measures = parsed.score.tracks[0].measures;
  assert.equal(measures[0].capacity, 1920);
  assert.equal(measures[0].is_pickup, false);
  // 全音符小节的自然宽就是整行（稀疏长音独占一行），所以编号要跨行连续，不能假设同一行有两个小节
  const boxes = layout.systems.flatMap((system) => system.measures);
  assert.deepEqual(boxes.map((box) => box.measureNumber), [1, 2]);
});

console.log(`\nB7-b: ${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
