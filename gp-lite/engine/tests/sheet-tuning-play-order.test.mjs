// 调弦展示与显式播放顺序验收断言

import assert from 'node:assert/strict';
import { parse } from '../proto/parser.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';
import { buildPlayPlan } from '../proto/play-plan.js';
import { identifyTuning, stringLabelsForTuning, tuningDisplayName } from '../proto/tuning.js';
import { makeMetadata, resolveCapo, validate } from '../proto/model.js';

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

function parseScore() {
  const parsed = parse(SIMPLE_REPEAT);
  assert.equal(parsed.issues.filter((i) => i.level === 'Error').length, 0, JSON.stringify(parsed.issues));
  return parsed.score;
}

console.log('调弦展示 / play_order');

test('标准调弦标签保持 e/B/G/D/A/E', () => {
  const labels = stringLabelsForTuning([64, 59, 55, 50, 45, 40]);
  assert.deepEqual(labels, { 1: 'e', 2: 'B', 3: 'G', 4: 'D', 5: 'A', 6: 'E' });
  assert.equal(identifyTuning([64, 59, 55, 50, 45, 40]), 'Standard');
  assert.equal(tuningDisplayName([64, 59, 55, 50, 45, 40]), '');
});

test('Drop D 识别类型并动态生成低音弦 D', () => {
  const strings = [64, 59, 55, 50, 45, 38];
  assert.equal(identifyTuning(strings), 'Drop D');
  assert.equal(tuningDisplayName(strings), 'Drop D');
  const labels = stringLabelsForTuning(strings);
  assert.equal(labels[1], 'e');
  assert.equal(labels[6], 'D');
});

test('未知特殊调弦不猜类型，弦名按实际音名', () => {
  const strings = [64, 59, 55, 50, 45, 37];
  assert.equal(identifyTuning(strings), null);
  assert.equal(tuningDisplayName(strings), '');
  assert.equal(stringLabelsForTuning(strings)[6], 'C#');
});

test('特殊调弦在版面上增加一行类型标注，SVG 同时出现类型与弦名', () => {
  const score = parseScore();
  score.tracks[0].tuning = { strings: [64, 59, 55, 50, 45, 38], label: 'E B G D A D' };
  const layout = layoutTab(score, { width: 720 });
  assert.equal(layout.metrics.tuningLabel, 'Drop D');
  assert.equal(layout.metrics.tuningRowHeight, 14);
  const svg = renderTabSVG(score, layout, {});
  assert.ok(svg.includes('>Drop D</text>'), '应有 Drop D 类型标注');
  assert.ok(svg.includes('>D</text>'), '低音弦应显示 D');
  assert.ok(!svg.includes('>NaN<') && !svg.includes('undefined'), 'SVG 不应有 NaN/undefined');
});

test('特殊调弦只在第一行标一次，后续行回收 14 dp', () => {
  const lines = ['# syntax=tab', '# time=4/4', ''];
  lines.push('@ ' + Array(16).fill('C').join(' '));
  for (const stringName of ['e', 'B', 'G', 'D', 'A', 'E']) {
    lines.push(stringName + '|' + Array(16).fill('0---').join('|') + '|');
  }
  const parsed = parse(lines.join('\n'));
  assert.equal(parsed.issues.filter((i) => i.level === 'Error').length, 0, JSON.stringify(parsed.issues));
  const score = parsed.score;
  score.tracks[0].tuning = { strings: [64, 59, 55, 50, 45, 38], label: 'E B G D A D' };
  const layout = layoutTab(score, { width: 390 });
  assert.ok(layout.systems.length > 1, `systems=${layout.systems.length}`);
  assert.equal(layout.systems[0].tuningRowHeight, 14);
  assert.equal(layout.systems[1].tuningRowHeight, 0);
  assert.equal(layout.systems[0].height - layout.systems[1].height, 14);
  const svg = renderTabSVG(score, layout, {});
  assert.equal((svg.match(/>Drop D<\/text>/g) || []).length, 1, '调弦类型只应出现一次');
});

test('标准调弦不增加类型行', () => {
  const score = parseScore();
  const layout = layoutTab(score, { width: 720 });
  assert.equal(layout.metrics.tuningLabel, '');
  assert.equal(layout.metrics.tuningRowHeight, 0);
});

test('play_order 优先于 repeat 解析，按显式顺序生成步骤', () => {
  const score = parseScore();
  score.metadata.play_order = [
    { measure_index: 1, pass: 1 },
    { measure_index: 0, pass: 2 }
  ];
  const plan = buildPlayPlan(score);
  assert.deepEqual(plan.steps.map((step) => step.measureIndex), [1, 0]);
  assert.deepEqual(plan.steps.map((step) => step.pass), [1, 2]);
  assert.equal(plan.totalTicks, 2 * 1920);
});

test('play_order 越界报 Error 并回退反复解析', () => {
  const score = parseScore();
  score.metadata.play_order = [{ measure_index: 9, pass: 1 }];
  const plan = buildPlayPlan(score);
  assert.ok(plan.issues.some((i) => i.level === 'Error' && i.code === 'play_order'));
  assert.deepEqual(plan.steps.map((step) => step.measureIndex), [0, 1, 0, 1]);
});

test('metadata.capo 写入与非法值校验', () => {
  const metadata = makeMetadata({ capo: 2 });
  assert.equal(metadata.capo, 2);
  const score = { schema_version: '1.0', metadata, tracks: [] };
  assert.equal(validate(score).filter((i) => i.code === 'meta').length, 0);
  metadata.capo = -1;
  assert.ok(validate(score).some((i) => i.level === 'Warning' && i.message.includes('capo')));
});

test('resolveCapo：缺省不覆盖、合法夹取、超上限报告', () => {
  assert.deepEqual(resolveCapo(undefined, 7), { present: false, value: null, issue: null });
  assert.deepEqual(resolveCapo(3, 7), { present: true, value: 3, issue: null });
  const bounded = resolveCapo(9, 7);
  assert.equal(bounded.value, 7);
  assert.ok(bounded.issue && bounded.issue.message.includes('超出当前上限 7'));
  const invalid = resolveCapo('abc', 7);
  assert.equal(invalid.value, null);
  assert.ok(invalid.issue && invalid.issue.message.includes('非法'));
});

console.log(`\n调弦 / play_order: ${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
