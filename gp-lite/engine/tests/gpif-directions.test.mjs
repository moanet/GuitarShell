import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { importGpBytes, parseGpif } from '../proto/gpif.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

function noteXml(id, string, fret) {
  return `<Note id="${id}"><Properties><Property name="String"><String>${string}</String></Property><Property name="Fret"><Fret>${fret}</Fret></Property></Properties></Note>`;
}

function directionXml({ target, jump } = {}) {
  if (!target && !jump) return '';
  const inner = [
    target ? `<Target>${target}</Target>` : '',
    jump ? `<Jump>${jump}</Jump>` : ''
  ].join('');
  return `<Directions>${inner}</Directions>`;
}

function directionsXml(measures) {
  const masterBars = [];
  const bars = [];
  const voices = [];
  const beats = [];
  const notes = [];
  measures.forEach((spec, i) => {
    masterBars.push(`<MasterBar><Time>4/4</Time><Bars>${i}</Bars>${directionXml(spec)}</MasterBar>`);
    bars.push(`<Bar id="${i}"><Voices>${i}</Voices></Bar>`);
    voices.push(`<Voice id="${i}"><Beats>${i}</Beats></Voice>`);
    beats.push(`<Beat id="${i}"><Rhythm ref="0"/><Notes>${i}</Notes></Beat>`);
    notes.push(noteXml(i, 5, i + 1));
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>Directions M14</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>120 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>38 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves>
</Track></Tracks>
<MasterBars>${masterBars.join('')}</MasterBars>
<Bars>${bars.join('')}</Bars>
<Voices>${voices.join('')}</Voices>
<Beats>${beats.join('')}</Beats>
<Notes>${notes.join('')}</Notes>
<Rhythms><Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm></Rhythms></GPIF>`;
}

const orderOf = (score) => (score.metadata.play_order || []).map((step) => step.measure_index);

test('D.S. al Coda：回跳到 Segno，再在 To Coda 处跳到尾段', () => {
  const { score, report, issues } = parseGpif(directionsXml([
    { target: 'Segno' },
    { target: 'Coda' },
    {},
    { jump: 'DaSegnoAlCoda' },
    {},
    {},
    {},
    { target: 'Coda' }
  ]));
  assert.deepEqual(orderOf(score), [0, 1, 2, 3, 0, 1, 7]);
  assert.deepEqual(score.metadata.play_order.slice(4).map((step) => step.pass), [2, 2, 2]);
  assert.deepEqual(report.structure.directions, [
    { measure: 1, target: 'segno' },
    { measure: 2, target: 'coda', to_coda: true },
    { measure: 4, jump: 'da_segno', al: 'coda' },
    { measure: 8, target: 'coda' }
  ]);
  assert.match(report.message, /导航 4 处/);
  assert.equal(issues.filter((issue) => issue.level === 'Warning').length, 0);
});

test('D.C. al Fine：回跳后只在 Fine 处停止', () => {
  const { score } = parseGpif(directionsXml([
    {},
    {},
    { target: 'Fine' },
    {},
    { jump: 'DaCapoAlFine' }
  ]));
  assert.deepEqual(orderOf(score), [0, 1, 2, 3, 4, 0, 1, 2]);
});

test('Da Coda：只播放当前小节，然后向前进入 Coda', () => {
  const { score, report } = parseGpif(directionsXml([
    {},
    { jump: 'DaCoda' },
    {},
    {},
    {},
    { target: 'Coda' }
  ]));
  assert.deepEqual(orderOf(score), [0, 1, 5]);
  assert.equal(score.metadata.play_order.at(-1).pass, 2);
  assert.deepEqual(report.structure.directions, [
    { measure: 2, jump: 'da_coda' },
    { measure: 6, target: 'coda' }
  ]);
});

test('Coda 与 DoubleCoda 并存：单 Coda 是 To Coda，DoubleCoda 是尾段', () => {
  const { score, report } = parseGpif(directionsXml([
    { target: 'Segno' },
    { target: 'Coda' },
    {},
    { jump: 'DaSegnoAlCoda' },
    {},
    {},
    {},
    { target: 'DoubleCoda' }
  ]));
  assert.deepEqual(orderOf(score), [0, 1, 2, 3, 0, 1, 7]);
  assert.equal(report.structure.directions[1].to_coda, true);
  assert.equal(report.structure.directions[3].target, 'double_coda');
});

test('目标缺失：保留线性顺序并给 Warning，不产生空谱', () => {
  const { score, issues } = parseGpif(directionsXml([
    {},
    { jump: 'DaSegno' },
    {}
  ]));
  assert.ok(score.metadata.play_order == null);
  assert.ok(issues.some((issue) => issue.code === 'direction_target' && issue.level === 'Warning'));
});

test('导航标记：独立一行绘制，To Coda 与 D.S. 不产生 NaN', () => {
  const { score } = parseGpif(directionsXml([
    { target: 'Segno' },
    { target: 'Coda' },
    {},
    { jump: 'DaSegnoAlCoda' },
    {},
    {},
    {},
    { target: 'Coda' }
  ]));
  const layout = layoutTab(score, { width: 390 });
  const svg = renderTabSVG(score, layout, {});
  assert.equal(layout.metrics.navRowHeight, 14);
  assert.equal((svg.match(/class="navigation-mark"/g) || []).length, 4);
  assert.match(svg, /data-measure="2"[^>]*data-nav="target-coda"[^>]*>To Coda</);
  assert.match(svg, /data-measure="4"[^>]*data-nav="jump-da_segno"[^>]*>D\.S\.</);
  assert.ok(!svg.includes('NaN'));
});

const shape = 'I:/吉他/经典弹唱歌曲学习/Shape of my heart.gp';
const rain = 'I:/吉他/弹指之间/雨下一整晚.gp';
const tears = 'I:/吉他/弹指之间/诗人的眼泪/诗人的眼泪.gp';

test('真实样本 Shape of my heart：D.S. 回跳后到 DoubleCoda', { skip: !existsSync(shape) }, async () => {
  const { score, report, issues } = await importGpBytes(readFileSync(shape));
  const order = orderOf(score);
  assert.equal(order.length, 93);
  assert.deepEqual(order.slice(3, 7), [3, 4, 5, 6]);
  assert.deepEqual(order.slice(58, 63), [43, 44, 45, 8, 9]);
  assert.deepEqual(order.slice(83, 88), [30, 31, 46, 47, 48]);
  assert.equal(report.structure.directions.find((item) => item.measure === 32).to_coda, true);
  assert.equal(issues.filter((issue) => issue.code.startsWith('direction_')).length, 0);
});

test('真实样本 雨下一整晚：DaCoda 从第 34 小节直接进入第 69 小节', { skip: !existsSync(rain) }, async () => {
  const { score } = await importGpBytes(readFileSync(rain));
  const order = orderOf(score);
  assert.equal(order.length, 36);
  assert.deepEqual(order.slice(28, 36), [28, 29, 30, 31, 32, 33, 68, 69]);
  assert.ok(!order.slice(34).includes(34));
});

test('真实样本 诗人的眼泪：单独 Fine 只作记号，不截断线性播放', { skip: !existsSync(tears) }, async () => {
  const { score } = await importGpBytes(readFileSync(tears));
  const order = orderOf(score);
  assert.equal(order.length, 61);
  assert.equal(order.at(-1), 37);
});
