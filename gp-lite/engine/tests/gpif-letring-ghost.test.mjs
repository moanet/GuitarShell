import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGpif } from '../proto/gpif.js';
import { buildNoteEvents } from '../proto/audio-scheduler.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

const QUARTER = '<Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm>';

function note(id, string, fret) {
  return `<Note id="${id}"><Properties>` +
    `<Property name="String"><String>${string}</String></Property>` +
    `<Property name="Fret"><Fret>${fret}</Fret></Property>` +
    '</Properties></Note>';
}

function scoreXml() {
  const beats = [
    { string: 1, fret: 7, prop: '<Property name="LetRing"><Enable/></Property>' },
    { string: 2, fret: 5, prop: '<Property name="Ghost"><Enable/></Property>' },
    { string: 3, fret: 4, prop: '' },
    { string: 1, fret: 9, prop: '' },
    { string: 1, fret: 7, prop: '<Property name="LetRing"><Enable/></Property><Property name="Ghost"><Enable/></Property>' },
    { string: 4, fret: 2, prop: '' },
    { string: 1, fret: 12, prop: '' },
    { string: 5, fret: 3, prop: '' }
  ];
  const beatNodes = beats.map((item, index) => (
    `<Beat id="${index}"><Properties>${item.prop}</Properties>` +
    `<Rhythm ref="0"/><Notes>${100 + index}</Notes></Beat>`
  )).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>LetRing Ghost</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>120 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>40 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves></Track></Tracks>
<MasterBars>
<MasterBar><Time>4/4</Time><Bars>0</Bars></MasterBar>
<MasterBar><Time>4/4</Time><Bars>1</Bars></MasterBar>
</MasterBars>
<Bars><Bar id="0"><Voices>0</Voices></Bar><Bar id="1"><Voices>1</Voices></Bar></Bars>
<Voices>
<Voice id="0"><Beats>0 1 2 3</Beats></Voice>
<Voice id="1"><Beats>4 5 6 7</Beats></Voice>
</Voices>
<Beats>${beatNodes}</Beats>
<Notes>${beats.map((item, index) => note(100 + index, item.string, item.fret)).join('')}</Notes>
<Rhythms>${QUARTER}</Rhythms></GPIF>`;
}

test('GPIF Let Ring：延到同弦下一次起音，报告进入映射', () => {
  const { score, report } = parseGpif(scoreXml());
  const items = score.tracks[0].measures[0].items;
  const first = items.find((item) => item.tick === 0);
  assert.deepEqual(first.kind.note.fret.let_ring, {});
  assert.equal(first.kind.note.fret.ghost, undefined);

  const events = buildNoteEvents(score);
  const ring = events.find((event) => event.tick === 0);
  assert.equal(ring.duration, 1440);
  assert.equal(ring.sustain, true);
  assert.equal(ring.let_ring, true);

  const mapped = Object.fromEntries(report.mapped.map((item) => [item.key, item.count]));
  const degraded = Object.fromEntries(report.degraded.map((item) => [item.key, item.count]));
  assert.equal(mapped.letRing, 2);
  assert.equal(degraded.letRing, undefined);
});

test('GPIF Ghost：力度降到 0.45，标记保留；与 Let Ring 可同时成立', () => {
  const { score, report } = parseGpif(scoreXml());
  const measures = score.tracks[0].measures;
  const ghost = measures[0].items.find((item) => item.tick === 480);
  assert.deepEqual(ghost.kind.note.fret.ghost, {});
  assert.equal(ghost.kind.note.fret.let_ring, undefined);

  const both = measures[1].items.find((item) => item.tick === 0);
  assert.deepEqual(both.kind.note.fret.let_ring, {});
  assert.deepEqual(both.kind.note.fret.ghost, {});

  const events = buildNoteEvents(score);
  const ghostEvent = events.find((event) => event.tick === 480);
  assert.equal(ghostEvent.velocity, 0.45);
  assert.equal(ghostEvent.ghost, true);
  const bothEvent = events.find((event) => event.tick === 1920);
  assert.equal(bothEvent.velocity, 0.45);
  assert.equal(bothEvent.duration, 960);
  assert.equal(bothEvent.sustain, true);

  const mapped = Object.fromEntries(report.mapped.map((item) => [item.key, item.count]));
  const degraded = Object.fromEntries(report.degraded.map((item) => [item.key, item.count]));
  assert.equal(mapped.ghost, 2);
  assert.equal(degraded.ghost, undefined);
});

test('GPIF Let Ring / Ghost：360 宽谱面画幽灵音括号且无 NaN', () => {
  const { score } = parseGpif(scoreXml());
  const svg = renderTabSVG(score, layoutTab(score, { width: 360 }));
  assert.ok(!svg.includes('NaN'));
  assert.equal((svg.match(/class="ghost-mark"/g) || []).length, 2);
});
