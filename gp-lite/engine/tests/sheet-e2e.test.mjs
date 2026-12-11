// B 级端到端：弱起 + 反复 + 跨小节 tie + 歌词 的组合验收

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from '../proto/parser.js';
import { buildPlayPlan } from '../proto/play-plan.js';
import { playbackStartTick, locatePlayTick } from '../proto/tab-timeline.js';
import { buildAudioEvents } from '../proto/audio-scheduler.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

let pass = 0;
const fail = [];
function test(name, fn) {
  try { fn(); pass += 1; console.log(`  ok   ${name}`); }
  catch (err) { fail.push(name); console.log(`  FAIL ${name}\n       ${err.message}`); }
}

const src = readFileSync(new URL('../../songs/e2e-song.gtm', import.meta.url), 'utf8');
const parsed = parse(src);
const score = parsed.score;
const measures = score.tracks[0].measures;

function render(width) {
  const layout = layoutTab(score, { width, showChordDiagrams: true });
  const svg = renderTabSVG(score, layout, {});
  return { layout, svg };
}

console.log('B 级端到端 · 组合');

test('32 小节 + 一拍弱起解析无告警', () => {
  assert.equal(measures.length, 32);
  assert.equal(score.metadata.pickup_beats, 1);
  assert.equal(parsed.issues.length, 0, JSON.stringify(parsed.issues));
  assert.equal(measures[0].is_pickup, true);
});

test('反复段 m1–m4 标记正确', () => {
  assert.equal(measures[1].repeat_start, true);
  assert.equal(measures[4].repeat_end, true);
  assert.equal(measures.filter((m) => m.repeat_start).length, 1);
  assert.equal(measures.filter((m) => m.repeat_end).length, 1);
});

test('32 小节每节都有和弦与歌词', () => {
  assert.ok(measures.every((m) => m.chords.length > 0), '存在无和弦小节');
  assert.ok(measures.every((m) => m.lyrics.length > 0), '存在无歌词小节');
  assert.equal(measures[0].chords[0].name, 'C');
  assert.equal(measures[1].chords[0].name, 'C');
  assert.equal(measures[3].chords[0].name, 'Am');
  assert.equal(measures[31].chords[0].name, 'C');
});

test('m3 末尾 tie 目标落在下一小节开头（capacity）', () => {
  const ties = measures[3].items.filter((item) => item.kind.tie);
  assert.equal(ties.length, 1);
  assert.equal(ties[0].tick, measures[3].capacity);
  const target = measures[4].items.find((item) => item.kind.note?.string === 1 && item.tick === 0);
  assert.equal(target, undefined, 'm4 第一格应为空，由 tie 合成目标音');
});

test('演奏序列：弱起一遍 + 反复两遍 + 其余一遍', () => {
  const plan = buildPlayPlan(score);
  assert.equal(plan.issues.length, 0, JSON.stringify(plan.issues));
  const order = plan.steps.map((step) => step.measure.index).join(',');
  assert.equal(order, '0,1,2,3,4,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31');
  assert.equal(plan.steps[0].playStartTick, 0);
  assert.equal(plan.steps[0].playEndTick, 480);
  assert.equal(plan.steps[1].playStartTick, 480);
  assert.equal(playbackStartTick(score), 1440);
});

test('音频从弱起第一拍开始，不空等 1440 tick', () => {
  const plan = buildPlayPlan(score);
  const events = buildAudioEvents(score, { click: false, notes: true, playPlan: plan });
  assert.ok(events.length > 0);
  assert.equal(events[0].tick, 0);
  assert.equal(events[0].scoreTick, 1440);
  assert.equal(events[0].measureIndex, 0);
});

test('反复回到 m1 与跳出 m5 时，音频和光标都落在正确小节', () => {
  const plan = buildPlayPlan(score);
  const events = buildAudioEvents(score, { click: false, notes: true, playPlan: plan });
  const pass2 = events.find((event) => event.stepIndex === 5 && event.string === 1);
  assert.equal(pass2.tick, 8160);
  assert.equal(pass2.measureIndex, 1);
  assert.equal(pass2.pass, 2);
  const afterRepeat = events.find((event) => event.stepIndex === 9 && event.string === 1);
  assert.equal(afterRepeat.tick, 15840);
  assert.equal(afterRepeat.measureIndex, 5);

  const layout = layoutTab(score, { width: 720 });
  const backToM1 = locatePlayTick(score, layout, plan, 8160);
  assert.equal(backToM1.measure.index, 1);
  assert.equal(backToM1.localTick, 0);
  const intoM5 = locatePlayTick(score, layout, plan, 15840);
  assert.equal(intoM5.measure.index, 5);
  assert.equal(intoM5.localTick, 0);
});

for (const width of [390, 720, 1024]) {
  test(`${width} 宽：无布局告警，tie 分段与跨行一致`, () => {
    const { layout, svg } = render(width);
    assert.equal(layout.issues.length, 0, JSON.stringify(layout.issues));
    assert.ok(layout.systems.length > 1);
    const parts = [...svg.matchAll(/data-tie-part="([^"]+)"/g)].map((match) => match[1]);
    // 不拆段后同系统内的 tie 画整弧、不带 data-tie-part；只有跨 system 才拆成 start/end
    if (parts.length === 0) {
      assert.equal((svg.match(/class="tie-arc"/g) || []).length, 1, '整弧应恰好一条');
    } else {
      assert.equal(parts.filter((part) => part === 'start').length, parts.filter((part) => part === 'end').length);
    }
    assert.equal((svg.match(/class="tie-target-note"/g) || []).length, 1);
  });
}

console.log(`\nB 级端到端：${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
