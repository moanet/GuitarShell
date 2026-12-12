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

function harmonic(type, hfret = 12) {
  return `<Property name="HarmonicType"><HType>${type}</HType></Property>` +
    `<Property name="HarmonicFret"><HFret>${hfret}</HFret></Property>`;
}

function pitch(step, accidental, octave) {
  return `<Pitch><Step>${step}</Step><Accidental>${accidental}</Accidental><Octave>${octave}</Octave></Pitch>`;
}

function scoreXml(notes) {
  const beats = notes.map((_, index) => `<Beat id="${index}"><Rhythm ref="0"/><Notes>${100 + index}</Notes></Beat>`).join('');
  const ids = notes.map((_, index) => index).join(' ');
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>Harmonics</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>100 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>40 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves></Track></Tracks>
<MasterBars><MasterBar><Time>4/4</Time><Bars>0</Bars></MasterBar></MasterBars>
<Bars><Bar id="0"><Voices>0</Voices></Bar></Bars>
<Voices><Voice id="0"><Beats>${ids}</Beats></Voice></Voices>
<Beats>${beats}</Beats>
<Notes>${notes.join('')}</Notes>
<Rhythms>${QUARTER}</Rhythms></GPIF>`;
}

test('M12 泛音：自然泛音按谐波口径（12 品 = +12），人工泛音用 GP 实际音高，pinch 可区分', () => {
  const { score, report } = parseGpif(scoreXml([
    note(100, 3, 12, harmonic('Natural')),
    note(101, 4, 2, harmonic('Artificial') +
      `<Property name="ConcertPitch">${pitch('C', '#', 5)}</Property>` +
      '<Property name="Midi"><Number>61</Number></Property>'),
    note(102, 4, 2, harmonic('Artificial')),
    note(103, 5, 7, '<Property name="PinchHarmonic"><Enable/></Property>' +
      `<Property name="ConcertPitch">${pitch('F', '#', 6)}</Property>`)
  ]));

  const items = score.tracks[0].measures[0].items;
  const natural = items[0].kind.note.fret.harmonic;
  const artificial = items[1].kind.note.fret.harmonic;
  const fallback = items[2].kind.note.fret.harmonic;
  const pinch = items[3].kind.note.fret.harmonic;

  assert.deepEqual(
    { fret: natural.fret, type: natural.type, midi: natural.midi, fallback: natural.fallback },
    { fret: 12, type: 'natural', midi: 67, fallback: false }
  );
  assert.equal(natural.source, 'harmonic', '自然泛音按谐波表算，不再退回同品普通音');
  assert.deepEqual(
    { fret: artificial.fret, type: artificial.type, midi: artificial.midi, source: artificial.source },
    { fret: 2, type: 'artificial', midi: 73, source: 'pitch' }
  );
  assert.deepEqual(
    { midi: fallback.midi, source: fallback.source, fallback: fallback.fallback },
    { midi: 73, source: 'interval', fallback: true }
  );
  assert.deepEqual(
    { fret: pinch.fret, type: pinch.type, midi: pinch.midi, hfret: pinch.hfret },
    { fret: 7, type: 'pinch', midi: 90, hfret: null }
  );

  assert.equal(report.mapped.find((item) => item.key === 'harmonic').count, 4);
  assert.ok(!report.degraded.some((item) => item.key === 'natural_harmonic'), '自然泛音映射成功，不再整体降级');
  assert.equal(report.degraded.find((item) => item.key === 'artificial_harmonic_fallback').count, 1);
  assert.ok(!report.degraded.some((item) => item.key === 'artificial_harmonic'));
});

test('M12 泛音发声：自然 67、人工 73、兜底 73、pinch 90；事件保留泛音类型', () => {
  const { score } = parseGpif(scoreXml([
    note(100, 3, 12, harmonic('Natural')),
    note(101, 4, 2, harmonic('Artificial') +
      `<Property name="ConcertPitch">${pitch('C', '#', 5)}</Property>`),
    note(102, 4, 2, harmonic('Artificial')),
    note(103, 5, 7, '<Property name="PinchHarmonic"><Enable/></Property>' +
      `<Property name="ConcertPitch">${pitch('F', '#', 6)}</Property>`)
  ]));
  const events = buildNoteEvents(score).filter((event) => event.harmonic);
  assert.deepEqual(events.map((event) => event.midi), [67, 73, 73, 90]);
  assert.deepEqual(events.map((event) => event.harmonic_type), ['natural', 'artificial', 'artificial', 'pinch']);
  assert.deepEqual(events.map((event) => event.harmonic_fallback), [false, false, true, false]);
});

test('M12 泛音谱面：菱形保留，人工 / pinch 加 AH，360 宽无 NaN', () => {
  const { score } = parseGpif(scoreXml([
    note(100, 3, 12, harmonic('Natural')),
    note(101, 4, 2, harmonic('Artificial')),
    note(102, 5, 7, '<Property name="PinchHarmonic"><Enable/></Property>')
  ]));
  const svg = renderTabSVG(score, layoutTab(score, { width: 360 }));
  assert.ok(!svg.includes('NaN'));
  assert.equal((svg.match(/harmonic-marker/g) || []).length, 3);
  assert.equal((svg.match(/harmonic-artificial-mark/g) || []).length, 0, '谱内不再写 AH 文字');
  assert.equal((svg.match(/data-mark="AH"|data-mark="PH"/g) || []).length, 2, 'AH / PH 应进技术行');
});
