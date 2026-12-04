import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { parseGpif, importGpBytes } from '../proto/gpif.js';
import { buildNoteEvents, buildStrumEvents } from '../proto/audio-scheduler.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

function property(name, inner) {
  return `<Property name="${name}">${inner}</Property>`;
}

function note(id, string, fretValue, accent = false) {
  const flags = accent === true ? 8 : (Number(accent) || 0);
  return `<Note id="${id}">${flags ? `<Accent>${flags}</Accent>` : ''}<Properties>` +
    property('String', `<String>${string}</String>`) +
    property('Fret', `<Fret>${fretValue}</Fret>`) +
    `</Properties></Note>`;
}

function scoreXml({ strum = false } = {}) {
  const brush = strum ? `<Properties>${property('Brush', '<Direction>Down</Direction>')}</Properties>` : '';
  const firstNotes = strum ? '0 1' : '0';
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>Accent</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>100 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>38 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves>
</Track></Tracks>
<MasterBars><MasterBar><Time>4/4</Time><Bars>0</Bars></MasterBar></MasterBars>
<Bars><Bar id="0"><Voices>0</Voices></Bar></Bars>
<Voices><Voice id="0"><Beats>0 1</Beats></Voice></Voices>
<Beats>
<Beat id="0">${brush}<Rhythm ref="0"/><Notes>${firstNotes}</Notes></Beat>
<Beat id="1"><Rhythm ref="0"/><Notes>2</Notes></Beat>
</Beats>
<Notes>${note(0, 5, 3, true)}${note(1, 4, 5, true)}${note(2, 6, 0)}</Notes>
<Rhythms><Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm></Rhythms></GPIF>`;
}

test('GPIF 重音：普通音符写入 modifier.accent，播放力度可辨', () => {
  const { score, techStats } = parseGpif(scoreXml());
  const items = score.tracks[0].measures[0].items;
  const first = items.find((item) => item.tick === 0);
  const second = items.find((item) => item.tick === 480);
  assert.ok(first.modifiers.some((mod) => mod.accent));
  assert.ok(!second.modifiers.some((mod) => mod.accent));
  assert.equal(techStats.accent, 1);

  const events = buildNoteEvents(score);
  const accented = events.find((event) => event.tick === 0);
  const plain = events.find((event) => event.tick === 480);
  assert.equal(accented.accent, true);
  assert.equal(accented.velocity, 1.25);
  assert.equal(plain.accent, false);
  assert.equal(plain.velocity, 1);
});

test('GPIF 重音：扫弦拍首重音落在 kind.strum，不重复标每根弦', () => {
  const { score, techStats } = parseGpif(scoreXml({ strum: true }));
  const items = score.tracks[0].measures[0].items;
  const notes = items.filter((item) => item.kind.note);
  const strum = items.find((item) => item.kind.strum);
  assert.ok(strum.kind.strum.accent);
  assert.ok(notes.every((item) => !item.modifiers.some((mod) => mod.accent)));
  assert.equal(techStats.accent, 1);

  const events = buildStrumEvents(score);
  assert.ok(events.length > 0);
  assert.ok(events.every((event) => event.accent === true));
  assert.ok(events.every((event) => event.velocity >= 1.15 && event.velocity <= 1.35));

  const layout = layoutTab(score, { width: 360 });
  const svg = renderTabSVG(score, layout);
  assert.ok(svg.includes('strum-accent'));
  assert.ok(!svg.includes('NaN'));
});

test('GPIF Accent 位掩码：0x01 是断音，不得计为重音', () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>AccentBits</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>100 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>38 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves>
</Track></Tracks>
<MasterBars><MasterBar><Time>4/4</Time><Bars>0</Bars></MasterBar></MasterBars>
<Bars><Bar id="0"><Voices>0</Voices></Bar></Bars>
<Voices><Voice id="0"><Beats>0</Beats></Voice></Voices>
<Beats><Beat id="0"><Rhythm ref="0"/><Notes>0 1</Notes></Beat></Beats>
<Notes>${note(0, 5, 3, 1)}${note(1, 4, 5, 8)}</Notes>
<Rhythms><Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm></Rhythms></GPIF>`;
  const { score, techStats } = parseGpif(xml);
  const items = score.tracks[0].measures[0].items;
  const staccato = items.find((item) => item.kind.note?.fret?.fret === 3);
  const accent = items.find((item) => item.kind.note?.fret?.fret === 5);
  assert.ok(staccato.modifiers.some((mod) => mod.cut));
  assert.ok(!staccato.modifiers.some((mod) => mod.accent));
  assert.ok(accent.modifiers.some((mod) => mod.accent));
  assert.ok(!accent.modifiers.some((mod) => mod.cut));
  assert.equal(techStats.accent, 1);
  assert.equal(techStats.cut, 1);
});

test('GPIF 重音真实样本：三套二拍首重音计数', { skip: !existsSync('I:/吉他/三套二节奏练习.gp') }, async () => {
  const result = await importGpBytes(readFileSync('I:/吉他/三套二节奏练习.gp'));
  assert.equal(result.techStats.accent, 12);
  assert.equal(result.techStats.strum, 32);
  const strums = result.score.tracks[0].measures
    .flatMap((measure) => measure.items)
    .filter((item) => item.kind.strum);
  assert.equal(strums.filter((item) => item.kind.strum.accent).length, 12);
  assert.ok(strums.every((item) => !item.modifiers.some((mod) => mod.accent)));
});
