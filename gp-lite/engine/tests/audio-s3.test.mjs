// S3（`0.3.2`）：装饰音被吞。
// 重点回归：装饰音的宿主音被 tie / legato 合并进前一个音时，装饰音仍要独立成一次拨弦。
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGpif } from '../proto/gpif.js';
import { buildNoteEvents } from '../proto/audio-scheduler.js';

const QUARTER = '<Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm>';

function note(id, string, fret, extra = '') {
  return `<Note id="${id}"><Properties>` +
    `<Property name="String"><String>${string}</String></Property>` +
    `<Property name="Fret"><Fret>${fret}</Fret></Property>` +
    `${extra}</Properties></Note>`;
}

const HOPO_ORIGIN = '<Property name="HopoOrigin"></Property>';

function scoreXml(notes, beats, { tempo = 90 } = {}) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>S3</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>${tempo} 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>40 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves></Track></Tracks>
<MasterBars><MasterBar><Time>4/4</Time><Bars>0</Bars></MasterBar></MasterBars>
<Bars><Bar id="0"><Voices>0</Voices></Bar></Bars>
<Voices><Voice id="0"><Beats>0 1 2 3</Beats></Voice></Voices>
<Beats>${beats}</Beats>
<Notes>${notes.join('')}</Notes>
<Rhythms>${QUARTER}</Rhythms></GPIF>`;
}

// 「空弦 → 2 品」击弦，前面挂一个同弦 0 品装饰音（对应《世外桃源.gp》第 24 小节那种写法）。
const HOPO_BEATS =
  '<Beat id="0"><Rhythm ref="0"/><Notes>100</Notes></Beat>' +
  '<Beat id="1"><GraceNotes>BeforeBeat</GraceNotes><Rhythm ref="0"/><Notes>101</Notes></Beat>' +
  '<Beat id="2"><Rhythm ref="0"/><Notes>102</Notes></Beat>' +
  '<Beat id="3"><Rhythm ref="0"/><Notes>103</Notes></Beat>';

const HOPO_NOTES = [
  note(100, 4, 0, HOPO_ORIGIN), // 空弦起音（击弦起点）
  note(101, 4, 0, HOPO_ORIGIN), // 装饰音：同弦 0 品
  note(102, 4, 2), // 主音 2 品（被合并成 hammer 目标）
  note(103, 3, 0)
];

test('S3-A10b 装饰音：宿主音被击弦合并时仍要拨一次', () => {
  const { score } = parseGpif(scoreXml(HOPO_NOTES, HOPO_BEATS, { tempo: 90 }));
  const events = buildNoteEvents(score);
  const graces = events.filter((event) => event.grace);
  assert.equal(graces.length, 1, '装饰音不应因为连音合并而消失');
  assert.equal(graces[0].string, 2);
  assert.equal(graces[0].fret, 0, '装饰音按自己的品位发声（同弦空弦）');
  // lead_ticks 60 @ 90 BPM = 83 ms，装饰音落在主音之前，而不是贴着主音。
  assert.equal(graces[0].tick, 480 - 60);
  assert.ok(graces[0].durationSeconds >= 0.18, '装饰音时长仍走 BPM 档，不退回 cut 的 0.12 s');
  // 主音本身被并进 hammer，不再单独拨弦；事件里只保留起音的连音轨迹。
  const host = events.find((event) => event.tick === 480 && event.string === 2);
  assert.equal(host, undefined, '主音作为 hammer 目标不应二次拨弦');
  const origin = events.find((event) => event.tick === 0 && event.string === 2);
  assert.equal(origin.legato, true);
  assert.equal(origin.bends.at(-1).midi, graces[0].midi + 2, '击弦目标仍是主音的 2 品');
});

test('S3-A10b 装饰音：不带连音的宿主音仍然只发一条装饰音', () => {
  const beats =
    '<Beat id="0"><GraceNotes>BeforeBeat</GraceNotes><Rhythm ref="0"/><Notes>100</Notes></Beat>' +
    '<Beat id="1"><Rhythm ref="0"/><Notes>101</Notes></Beat>' +
    '<Beat id="2"><Rhythm ref="0"/><Notes>102</Notes></Beat>' +
    '<Beat id="3"><Rhythm ref="0"/><Notes>103</Notes></Beat>';
  const { score } = parseGpif(scoreXml([
    note(100, 4, 5),
    note(101, 4, 7, HOPO_ORIGIN),
    note(102, 3, 0),
    note(103, 3, 2)
  ], beats, { tempo: 90 }));
  const events = buildNoteEvents(score);
  assert.equal(events.filter((event) => event.grace).length, 1, '有连音链也不能重复生成装饰音');
  assert.ok(
    events.findIndex((event) => event.grace) < events.findIndex((event) => event.tick === 480 && !event.grace),
    '装饰音排在主音之前'
  );
});

test('S3-A10b 装饰音：多条弦同时带装饰音时全部保留', () => {
  const beats =
    '<Beat id="0"><Rhythm ref="0"/><Notes>100</Notes></Beat>' +
    '<Beat id="1"><GraceNotes>BeforeBeat</GraceNotes><Rhythm ref="0"/><Notes>101 102</Notes></Beat>' +
    '<Beat id="2"><Rhythm ref="0"/><Notes>103 104</Notes></Beat>' +
    '<Beat id="3"><Rhythm ref="0"/><Notes>105</Notes></Beat>';
  const { score } = parseGpif(scoreXml([
    note(100, 4, 0, HOPO_ORIGIN),
    note(101, 4, 0, HOPO_ORIGIN),
    note(102, 3, 0, HOPO_ORIGIN),
    note(103, 4, 2),
    note(104, 3, 2),
    note(105, 5, 0)
  ], beats, { tempo: 90 }));
  const graces = buildNoteEvents(score).filter((event) => event.grace);
  assert.equal(graces.length, 2, '两条弦的装饰音都要响');
  assert.deepEqual(graces.map((event) => event.string).sort(), [2, 3]);
  assert.ok(graces.every((event) => event.tick === 480 - 60));
});