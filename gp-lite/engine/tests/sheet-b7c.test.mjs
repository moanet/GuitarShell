// B7-c · 反复记号与演奏序列验收断言

import assert from 'node:assert/strict';
import { parse } from '../proto/parser.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';
import { buildPlayPlan, stepAtPlayTick, playTickToScoreTick } from '../proto/play-plan.js';
import { buildAudioEvents } from '../proto/audio-scheduler.js';

let pass = 0;
const fail = [];
function test(name, fn) {
  try { fn(); pass += 1; console.log(`  ok   ${name}`); }
  catch (err) { fail.push(name); console.log(`  FAIL ${name}\n       ${err.message}`); }
}

const SIMPLE_REPEAT = `# syntax=tab
# time=4/4
# repeat=2

@ C C
e|:0---|0---:|
B|-----|----:|
G|-----|----:|
D|-----|----:|
A|-----|----:|
E|-----|----:|`;

// 四小节：A | B :| 1. C | 2. D
// 和弦行用空格对齐到各小节首列，1./2. 是房子标记。
const ENDING_REPEAT = `# syntax=tab
# time=4/4
# repeat=2

${endingChordRow()}
e|:0---|0---:|0---|0---|
B|-----|----:|----|----|
G|-----|----:|----|----|
D|-----|----:|----|----|
A|-----|----:|----|----|
E|-----|----:|----|----|`;

function endingChordRow() {
  const chars = Array(24).fill(' ');
  chars[0] = '@';
  chars[3] = 'C';
  chars[8] = 'C';
  chars[14] = '1';
  chars[15] = '.';
  chars[17] = 'C';
  chars[19] = '2';
  chars[20] = '.';
  chars[22] = 'D';
  return chars.join('').replace(/\s+$/, '');
}

function build(src) {
  const parsed = parse(src);
  const plan = buildPlayPlan(parsed.score);
  return { parsed, plan };
}

console.log('B7-c · repeat');

test('解析 # repeat=2，默认两遍，metadata 记录次数', () => {
  const { parsed } = build(SIMPLE_REPEAT);
  assert.equal(parsed.issues.filter((i) => i.level === 'Error').length, 0, JSON.stringify(parsed.issues));
  assert.equal(parsed.score.metadata.repeat_count, 2);
});

test('|: / :| 标在正确小节上', () => {
  const { parsed } = build(SIMPLE_REPEAT);
  const measures = parsed.score.tracks[0].measures;
  assert.equal(measures.length, 2);
  assert.equal(measures[0].repeat_start, true);
  assert.equal(measures[1].repeat_end, true);
});

test('演奏序列 A B A B', () => {
  const { plan } = build(SIMPLE_REPEAT);
  assert.deepEqual(plan.steps.map((step) => step.measureIndex), [0, 1, 0, 1]);
  assert.equal(plan.totalTicks, 4 * 1920);
});

test('# repeat=5 报 Error，不进入无限循环', () => {
  const { parsed, plan } = build(`# syntax=tab
# time=4/4
# repeat=5

e|0---|---|
B|----|----|
G|----|----|
D|----|----|
A|----|----|
E|----|----|`);
  assert.ok(parsed.issues.some((i) => i.level === 'Error' && i.code === 'repeat'));
  assert.equal(plan.steps.length, 2, '非法次数按 2 遍内层回退，但不放大');
});

test('1. / 2. 房子：第一遍走 1，第二遍走 2', () => {
  const { parsed, plan } = build(ENDING_REPEAT);
  assert.equal(parsed.issues.filter((i) => i.level === 'Error').length, 0, JSON.stringify(parsed.issues));
  const measures = parsed.score.tracks[0].measures;
  assert.equal(measures.length, 4);
  assert.equal(measures[2].ending, 1);
  assert.equal(measures[3].ending, 2);
  assert.deepEqual(plan.steps.map((step) => step.measureIndex), [0, 1, 2, 0, 1, 3]);
});

test('locate/playTick 映射：重复小节能映射回正确谱面 tick', () => {
  const { parsed, plan } = build(SIMPLE_REPEAT);
  assert.equal(playTickToScoreTick(plan, 0), 0);
  assert.equal(playTickToScoreTick(plan, 1920), 1920);
  assert.equal(playTickToScoreTick(plan, 3840), 0, '第三遍从 A 开始');
  const step = stepAtPlayTick(plan, 3840);
  assert.equal(step.measureIndex, 0);
  assert.equal(step.pass, 2);
});

test('音频事件按演奏序列复制：两小节各两遍', () => {
  const { parsed, plan } = build(SIMPLE_REPEAT);
  const events = buildAudioEvents(parsed.score, {
    click: true, notes: true, playPlan: plan
  });
  const clicks = events.filter((e) => e.role === 'click');
  assert.equal(clicks.length, 16, '4/4 两小节 × 2 遍 = 16 个 click');
  assert.deepEqual(clicks.slice(0, 4).map((e) => e.tick), [0, 480, 960, 1440]);
  assert.deepEqual(clicks.slice(8, 12).map((e) => e.tick), [3840, 4320, 4800, 5280]);
});

test('弱起 + 反复：第一遍和回跳都从弱起实际拍位起，不含前面空拍', () => {
  const { parsed, plan } = build(`# syntax=tab
# time=4/4
# pickup=1
# repeat=2

e|:0---|0---:|
B|-----|----:|
G|-----|----:|
D|-----|----:|
A|-----|----:|
E|-----|----:|`);
  const steps = plan.steps;
  assert.equal(steps.length, 4);
  assert.equal(steps[0].fromTick, 1440);
  assert.equal(steps[0].playStartTick, 0);
  assert.equal(steps[0].playEndTick, 480);
  assert.equal(steps[2].fromTick, 1440, '第二遍回跳仍从第四拍起');
  assert.equal(plan.totalTicks, 4800);
});

test('反复标记与房子画进 SVG：重复点、线和小节房子', () => {
  const parsed = parse(ENDING_REPEAT);
  const layout = layoutTab(parsed.score, { width: 720 });
  const svg = renderTabSVG(parsed.score, layout, {});
  assert.ok(svg.includes('class="ending-bracket"'), '应有房子括号');
  assert.ok(svg.includes('>1.<'), '应有 1. 房子标记');
  assert.ok(svg.includes('>2.<'), '应有 2. 房子标记');
  assert.ok((svg.match(/<circle/g) || []).length >= 4, '起止反复各一对点');
});

console.log(`\nB7-c: ${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
