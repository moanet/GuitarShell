import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { importGpBytes, parseGpif } from '../proto/gpif.js';
import { validate } from '../proto/model.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

function noteXml(id, string, fret) {
  return `<Note id="${id}"><Properties><Property name="String"><String>${string}</String></Property><Property name="Fret"><Fret>${fret}</Fret></Property></Properties></Note>`;
}

function repeatXml({ crossMeasure = false, endingA = '1 3', endingB = '2', count = 4 } = {}) {
  const specs = [
    { repeatStart: true },
    { ending: endingA },
    ...(crossMeasure ? [{}] : [{ ending: endingB }]),
    { repeatEnd: true, count },
    ...(crossMeasure ? [{ ending: endingB }] : []),
    {}
  ];
  const masterBars = [];
  const bars = [];
  const voices = [];
  const beats = [];
  const notes = [];
  specs.forEach((spec, i) => {
    const repeat = spec.repeatStart
      ? '<Repeat start="true" end="false" count="1"/>'
      : spec.repeatEnd
        ? `<Repeat start="false" end="true" count="${count}"/>`
        : '';
    const ending = spec.ending ? `<AlternateEndings>${spec.ending}</AlternateEndings>` : '';
    masterBars.push(`<MasterBar><Time>4/4</Time><Bars>${i}</Bars>${repeat}${ending}</MasterBar>`);
    bars.push(`<Bar id="${i}"><Voices>${i}</Voices></Bar>`);
    voices.push(`<Voice id="${i}"><Beats>${i}</Beats></Voice>`);
    beats.push(`<Beat id="${i}"><Rhythm ref="0"/><Notes>${i}</Notes></Beat>`);
    notes.push(noteXml(i, 5, i + 1));
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>Repeat M7</Title><Artist>Tester</Artist></Score>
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

function conflictXml() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>Voice M7</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>120 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>38 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves>
</Track></Tracks>
<MasterBars><MasterBar><Time>4/4</Time><Bars>0</Bars></MasterBar></MasterBars>
<Bars><Bar id="0"><Voices>0 1</Voices></Bar></Bars>
<Voices><Voice id="0"><Beats>10</Beats></Voice><Voice id="1"><Beats>11 12</Beats></Voice></Voices>
<Beats>
<Beat id="10"><Rhythm ref="0"/><Notes>20</Notes></Beat>
<Beat id="11"><Rhythm ref="0"/><Notes>21</Notes></Beat>
<Beat id="12"><Rhythm ref="0"/><Notes>22</Notes></Beat>
</Beats>
<Notes>${noteXml(20, 0, 3)}${noteXml(21, 0, 5)}${noteXml(22, 1, 7)}</Notes>
<Rhythms><Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm></Rhythms></GPIF>`;
}

test('GP 结尾：1 3 与 repeat count 4 按遍号选择结尾，不进入循环', () => {
  const { score, report, issues } = parseGpif(repeatXml());
  assert.ok(score);
  assert.deepEqual(score.metadata.play_order.map((item) => [item.measure_index, item.pass]), [
    [0, 1], [1, 1],
    [0, 2], [2, 2],
    [0, 3], [1, 3],
    [0, 4], [2, 4],
    [3, 1], [4, 1]
  ]);
  assert.equal(report.structure.repeatCount, 4);
  assert.deepEqual(report.structure.repeatBlocks, [{ startMeasure: 1, endMeasure: 4, count: 4 }]);
  assert.deepEqual(report.structure.endings, [
    { startMeasure: 2, endMeasure: 2, passes: [1, 3] },
    { startMeasure: 3, endMeasure: 3, passes: [2] }
  ]);
  assert.equal(score.tracks[0].measures[1].ending_label, '1,3');
  assert.ok(!issues.some((item) => item.level === 'Error'));
  assert.ok(!report.unsupported.some((item) => item.key === 'ending_span'));
  assert.equal(validate(score).filter((item) => item.level === 'Error').length, 0);
});

test('GP 结尾：跨小节结尾保留一整段跨度，渲染只画组括号', () => {
  const { score, report } = parseGpif(repeatXml({ crossMeasure: true, endingA: '1', endingB: '2', count: 2 }));
  const measures = score.tracks[0].measures;
  assert.deepEqual(report.structure.endings, [
    { startMeasure: 2, endMeasure: 4, passes: [1] },
    { startMeasure: 5, endMeasure: 5, passes: [2] }
  ]);
  assert.deepEqual([measures[1].ending_start, measures[1].ending_end], [1, 3]);
  assert.deepEqual([measures[2].ending_start, measures[2].ending_end], [1, 3]);
  assert.deepEqual([measures[3].ending_start, measures[3].ending_end], [1, 3]);
  assert.deepEqual(score.metadata.play_order.map((item) => item.measure_index), [0, 1, 2, 3, 0, 4, 5]);

  const svg = renderTabSVG(score, layoutTab(score, { width: 720 }));
  assert.ok(!svg.includes('NaN'));
  assert.ok(svg.includes('class="ending-bracket"'));
  assert.equal((svg.match(/>1\.<\/text>/g) || []).length, 1);
  assert.equal((svg.match(/>2\.<\/text>/g) || []).length, 1);
});

test('GP 双声部：同弦冲突保留主声部，给出 Warning 并进入报告', () => {
  const { score, report, issues } = parseGpif(conflictXml());
  assert.ok(score);
  assert.equal(score.tracks[0].measures[0].items.filter((item) => item.kind.note).length, 2);
  assert.equal(report.noteCount, 2);
  assert.equal(report.degraded.find((item) => item.key === 'voice_conflict').count, 1);
  const warning = issues.find((item) => item.code === 'voice_conflict');
  assert.equal(warning.level, 'Warning');
  assert.equal(warning.count, 1);
  assert.match(warning.message, /保留主声部/);
  assert.equal(validate(score).filter((item) => item.level === 'Error').length, 0);
});

test('GP 真实反复：1 3 / 2 与 count 4 的实际顺序', {
  skip: !existsSync('gp-lite/engine/tests/fixtures/gp/real/guitarpro7__repeat-close-alternate-endings.gp')
}, async () => {
  const result = await importGpBytes(readFileSync('gp-lite/engine/tests/fixtures/gp/real/guitarpro7__repeat-close-alternate-endings.gp'));
  assert.equal(result.report.structure.repeatCount, 4);
  assert.deepEqual(result.report.structure.endings, [
    { startMeasure: 2, endMeasure: 2, passes: [1, 3] },
    { startMeasure: 3, endMeasure: 3, passes: [2] }
  ]);
  assert.deepEqual(result.score.metadata.play_order.map((item) => item.measure_index), [0, 1, 0, 2, 0, 1, 0, 2, 3, 4]);
  assert.ok(!result.report.unsupported.some((item) => item.key === 'ending_span'));
});

test('GP 真实跨小节结尾：白色公路 1 结尾 19–22 小节，2 结尾 23 小节', {
  skip: !existsSync('I:/吉他/吉他谱/白色公路/白色公路.gp')
}, async () => {
  const result = await importGpBytes(readFileSync('I:/吉他/吉他谱/白色公路/白色公路.gp'));
  const measures = result.score.tracks[0].measures;
  assert.deepEqual(result.report.structure.endings, [
    { startMeasure: 19, endMeasure: 22, passes: [1] },
    { startMeasure: 23, endMeasure: 23, passes: [2] }
  ]);
  assert.deepEqual([measures[18].ending_start, measures[18].ending_end], [18, 21]);
  assert.deepEqual([measures[22].ending_start, measures[22].ending_end], [22, 22]);
  const passes = result.score.metadata.play_order
    .filter((item) => item.measure_index === 22)
    .map((item) => item.pass);
  assert.deepEqual(passes, [2]);
  const svg = renderTabSVG(result.score, layoutTab(result.score, { width: 720 }));
  assert.ok(!svg.includes('NaN'));
  assert.ok(svg.includes('class="ending-bracket"'));
});

test('GP 真实双声部：诗人的眼泪同弦冲突有 Warning 且计数', {
  skip: !existsSync('I:/吉他/弹指之间/诗人的眼泪/诗人的眼泪.gp')
}, async () => {
  const result = await importGpBytes(readFileSync('I:/吉他/弹指之间/诗人的眼泪/诗人的眼泪.gp'));
  const conflicts = result.issues.filter((item) => item.code === 'voice_conflict');
  assert.ok(conflicts.length > 0);
  assert.ok(conflicts.every((item) => item.level === 'Warning'));
  assert.ok(result.report.degraded.find((item) => item.key === 'voice_conflict').count > 0);
});
