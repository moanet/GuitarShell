import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGpif } from '../proto/gpif.js';
import { buildNoteEvents } from '../proto/audio-scheduler.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

const QUARTER = '<Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm>';

function note(id, string, fret, extra = '') {
  return `<Note id="${id}"><Properties>` +
    `<Property name="String"><String>${string}</String></Property>` +
    `<Property name="Fret"><Fret>${fret}</Fret></Property>` +
    `${extra}</Properties></Note>`;
}

function simpleBend(originOffset, originValue, destinationOffset, destinationValue) {
  return '<Property name="Bended"><Enable/></Property>' +
    `<Property name="BendOriginOffset"><Float>${originOffset.toFixed(6)}</Float></Property>` +
    `<Property name="BendOriginValue"><Float>${originValue.toFixed(6)}</Float></Property>` +
    `<Property name="BendDestinationOffset"><Float>${destinationOffset.toFixed(6)}</Float></Property>` +
    `<Property name="BendDestinationValue"><Float>${destinationValue.toFixed(6)}</Float></Property>`;
}

function scoreXml(beatProperties, noteExtras = []) {
  const notes = [
    { string: 1, fret: 7 },
    { string: 2, fret: 5 },
    { string: 3, fret: 4 }
  ];
  const beatNodes = notes.map((_, index) => (
    `<Beat id="${index}"><Properties>${beatProperties[index] || ''}</Properties>` +
    `<Rhythm ref="0"/><Notes>${100 + index}</Notes></Beat>`
  )).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>Vibrato</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>100 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>40 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves></Track></Tracks>
<MasterBars><MasterBar><Time>4/4</Time><Bars>0</Bars></MasterBar></MasterBars>
<Bars><Bar id="0"><Voices>0</Voices></Bar></Bars>
<Voices><Voice id="0"><Beats>${notes.map((_, index) => index).join(' ')}</Beats></Voice></Voices>
<Beats>${beatNodes}</Beats>
<Notes>${notes.map((item, index) => note(
    100 + index,
    item.string,
    item.fret,
    index === 1
      ? '<Property name="VibratoWTremBar"><Enable/></Property>'
      : (noteExtras[index] || '')
  )).join('')}</Notes>
<Rhythms>${QUARTER}</Rhythms></GPIF>`;
}

test('GPIF 揉弦：Beat 上的普通 Vibrato 进入映射，VibratoWTremBar 继续降级', () => {
  const { score, report, issues } = parseGpif(scoreXml([
    '<Property name="Vibrato"><Strength>Wide</Strength></Property>',
    '',
    ''
  ]));
  assert.ok(score);
  assert.ok(!issues.some((issue) => issue.level === 'Error'));

  const items = score.tracks[0].measures[0].items;
  const first = items.find((item) => item.tick === 0);
  const second = items.find((item) => item.tick === 480);
  const vibrato = first.modifiers.find((modifier) => modifier.vibrato)?.vibrato;
  assert.equal(vibrato.strength, 'Wide');
  assert.equal(vibrato.rate_hz, 5.5);
  assert.equal(vibrato.depth_cents, 60);
  assert.ok(!second.modifiers.some((modifier) => modifier.vibrato));

  const mapped = Object.fromEntries(report.mapped.map((item) => [item.key, item.count]));
  const degraded = Object.fromEntries(report.degraded.map((item) => [item.key, item.count]));
  assert.equal(mapped.vibrato, 1);
  assert.equal(degraded.vibrato, 1);
});

test('GPIF 揉弦：调度事件携带周期音高参数，摇把颤音不进入', () => {
  const { score } = parseGpif(scoreXml([
    '<Property name="Vibrato"><Strength>Slight</Strength></Property>',
    '',
    ''
  ]));
  const events = buildNoteEvents(score);
  const first = events.find((event) => event.tick === 0);
  const second = events.find((event) => event.tick === 480);
  assert.equal(first.vibrato.rate_hz, 5.5);
  assert.equal(first.vibrato.depth_cents, 32);
  assert.equal(first.vibrato.strength, 'Slight');
  assert.equal(second.vibrato, null);
});

test('GPIF 揉弦：同一音与推弦冲突时推弦优先，揉弦在推弦落定后才起振', () => {
  const { score } = parseGpif(scoreXml([
    '<Property name="Vibrato"><Strength>Wide</Strength></Property>',
    '',
    ''
  ], [simpleBend(0, 0, 100, 100), '', '']));
  const items = score.tracks[0].measures[0].items;
  const first = items.find((item) => item.tick === 0);
  assert.ok(first.modifiers.some((modifier) => modifier.bend));
  assert.ok(first.modifiers.some((modifier) => modifier.vibrato));

  const firstEvent = buildNoteEvents(score).find((event) => event.tick === 0);
  assert.ok(firstEvent.vibrato, 'S3-A2 起推弦与揉弦共存：揉弦不再被整条砍掉，而是在推弦落定后起振');
  assert.ok(firstEvent.bends.length > 0);

  const svg = renderTabSVG(score, layoutTab(score, { width: 360 }));
  assert.ok(svg.includes('bend-mark'));
  assert.equal((svg.match(/class="vibrato-mark"/g) || []).length, 0);
});

test('GPIF 揉弦：360 宽谱面画 vibrato-mark 且无 NaN', () => {
  const { score } = parseGpif(scoreXml([
    '<Property name="Vibrato"><Strength>Wide</Strength></Property>',
    '',
    ''
  ]));
  const svg = renderTabSVG(score, layoutTab(score, { width: 360 }));
  assert.ok(!svg.includes('NaN'));
  assert.equal((svg.match(/class="vibrato-mark"/g) || []).length, 1);
});
