import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGpif } from '../proto/gpif.js';
import { buildClickEvents } from '../proto/audio-scheduler.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

function property(name, inner) {
  return `<Property name="${name}">${inner}</Property>`;
}

function note(id, string, fret) {
  return `<Note id="${id}"><Properties>` +
    property('String', `<String>${string}</String>`) +
    property('Fret', `<Fret>${fret}</Fret>`) +
    `</Properties></Note>`;
}

function scoreXml(times) {
  const masterBars = times.map((time, index) => (
    `<MasterBar><Time>${time}</Time><Bars>${index}</Bars></MasterBar>`
  )).join('');
  const bars = times.map((_, index) => (
    `<Bar id="${index}"><Voices>${index}</Voices></Bar>`
  )).join('');
  const voices = times.map((_, index) => (
    `<Voice id="${index}"><Beats>${index}</Beats></Voice>`
  )).join('');
  const beats = times.map((_, index) => (
    `<Beat id="${index}"><Rhythm ref="0"/><Notes>${100 + index}</Notes></Beat>`
  )).join('');
  const notes = times.map((_, index) => note(100 + index, 5 - index, index + 1)).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>Meter</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>90 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>40 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves>
</Track></Tracks>
<MasterBars>${masterBars}</MasterBars>
<Bars>${bars}</Bars>
<Voices>${voices}</Voices>
<Beats>${beats}</Beats>
<Notes>${notes}</Notes>
<Rhythms><Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm></Rhythms></GPIF>`;
}

test('GPIF 曲中变拍号：每小节写入 time_signature，click 按小节拍号', () => {
  const { score, report, issues } = parseGpif(scoreXml(['4/4', '3/4', '6/8']));
  assert.ok(score);
  const measures = score.tracks[0].measures;
  assert.deepEqual(measures.map((measure) => measure.time_signature), [
    { numerator: 4, denominator: 4 },
    { numerator: 3, denominator: 4 },
    { numerator: 6, denominator: 8 }
  ]);
  assert.deepEqual(measures.map((measure) => measure.capacity), [1920, 1440, 1440]);
  assert.deepEqual(measures.map((measure) => measure.start_tick), [0, 1920, 3360]);
  assert.deepEqual(report.structure.timeSignatureChanges, [
    { measure: 2, timeSignature: '3/4' },
    { measure: 3, timeSignature: '6/8' }
  ]);
  assert.ok(!report.ignored.some((item) => item.key === 'time_change'));
  assert.ok(!issues.some((issue) => issue.level === 'Error'));

  const clicks = buildClickEvents(score);
  assert.equal(clicks.filter((event) => event.measureIndex === 0).length, 4);
  assert.equal(clicks.filter((event) => event.measureIndex === 1).length, 3);
  const third = clicks.filter((event) => event.measureIndex === 2);
  assert.equal(third.length, 6);
  assert.deepEqual(third.map((event) => event.tick), [3360, 3600, 3840, 4080, 4320, 4560]);
  assert.equal(third[0].accent, true);
  assert.ok(third.slice(1).every((event) => event.accent === false));
});

test('GPIF 曲中变拍号：谱面只在变拍小节起点显示新拍号', () => {
  const { score } = parseGpif(scoreXml(['4/4', '3/4', '6/8']));
  const svg = renderTabSVG(score, layoutTab(score, { width: 720 }));
  assert.ok(!svg.includes('NaN'));
  assert.match(svg, /class="time-signature-change" data-measure="2"[^>]*>3\/4<\/text>/);
  assert.match(svg, /class="time-signature-change" data-measure="3"[^>]*>6\/8<\/text>/);
  assert.ok(!svg.includes('data-measure="1">4/4'));
});
