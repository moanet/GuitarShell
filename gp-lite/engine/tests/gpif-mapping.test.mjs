import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGpif } from '../proto/gpif.js';
import { buildNoteEvents } from '../proto/audio-scheduler.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

const QUARTER = '<Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm>';
const DOTTED_QUARTER = '<Rhythm id="1"><NoteValue>Quarter</NoteValue><AugmentationDot count="1"/></Rhythm>';
const TRIPLET_EIGHTH = '<Rhythm id="2"><NoteValue>Eighth</NoteValue><PrimaryTuplet num="3" den="2"/></Rhythm>';
const EIGHTH = '<Rhythm id="3"><NoteValue>Eighth</NoteValue></Rhythm>';
const DOUBLE_DOTTED_QUARTER = '<Rhythm id="4"><NoteValue>Quarter</NoteValue><AugmentationDot count="2"/></Rhythm>';
const TRIPLET_32ND = '<Rhythm id="5"><NoteValue>32nd</NoteValue><PrimaryTuplet num="3" den="1"/></Rhythm>';

function note(id, string, fret, extra = '') {
  return `<Note id="${id}"><Properties>` +
    `<Property name="String"><String>${string}</String></Property>` +
    `<Property name="Fret"><Fret>${fret}</Fret></Property>` +
    `${extra}</Properties></Note>`;
}

function scoreXml({ time = '4/4', beats, notes, rhythms = [QUARTER], chords = '' }) {
  const beatNodes = beats.map((beat, index) => (
    `<Beat id="${index}"><Rhythm ref="${beat.rhythm ?? 0}"/><Notes>${beat.notes || ''}</Notes>` +
    `${beat.chord ? `<Chord>${beat.chord}</Chord>` : ''}</Beat>`
  )).join('');
  const ids = beats.map((_, index) => index).join(' ');
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>Matrix</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>100 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>40 45 50 55 59 64</Pitches></Property>${chords}</Properties></Staff></Staves></Track></Tracks>
<MasterBars><MasterBar><Time>${time}</Time><Bars>0</Bars></MasterBar></MasterBars>
<Bars><Bar id="0"><Voices>0</Voices></Bar></Bars>
<Voices><Voice id="0"><Beats>${ids}</Beats></Voice></Voices>
<Beats>${beatNodes}</Beats>
<Notes>${notes.join('')}</Notes>
<Rhythms>${rhythms.join('')}</Rhythms></GPIF>`;
}

test('GPIF 直接映射：休止占时值，和弦名与时间跨度正确', () => {
  const { score, issues } = parseGpif(scoreXml({
    beats: [
      { notes: '100', chord: '1' },
      { notes: '' },
      { notes: '101', chord: '2' },
      { notes: '102' }
    ],
    notes: [note(100, 0, 0), note(101, 1, 2), note(102, 2, 2)],
    chords: '<Property name="ChordCollection"><Items><Item id="1" name="D"/></Items></Property>' +
      '<Property name="DiagramCollection"><Items><Item id="2" name="Am"/></Items></Property>'
  }));
  assert.ok(score);
  const measure = score.tracks[0].measures[0];
  const rest = measure.items.find((item) => item.tick === 480);
  assert.ok(rest);
  assert.deepEqual(rest.kind, { rest: {} });
  assert.equal(rest.duration, 480);
  assert.deepEqual(measure.chords.map((chord) => [chord.name, chord.start_tick, chord.end_tick]), [
    ['D', 0, 960],
    ['Am', 960, 1920]
  ]);
  assert.ok(!issues.some((issue) => issue.level === 'Error'));
});

test('GPIF 休止附点：进入 rest modifier 并在谱面画出附点', () => {
  const { score } = parseGpif(scoreXml({
    beats: [
      { rhythm: 1, notes: '' },
      { rhythm: 0, notes: '100' }
    ],
    notes: [note(100, 0, 0)],
    rhythms: [QUARTER, DOTTED_QUARTER]
  }));
  const rest = score.tracks[0].measures[0].items.find((item) => item.tick === 0);
  assert.equal(rest.duration, 720);
  assert.equal(rest.modifiers.find((modifier) => modifier.dotted)?.dotted.count, 1);

  const svg = renderTabSVG(score, layoutTab(score, { width: 360 }));
  assert.ok(svg.includes('class="rest rest-quarter"'));
  assert.ok(svg.includes('class="rest-dotted-mark" data-dots="1"'));
  assert.ok(!svg.includes('NaN'));
});

test('GPIF 直接映射：附点与三连音时值正确，并写入谱面 modifier', () => {
  const { score } = parseGpif(scoreXml({
    beats: [
      { rhythm: 1, notes: '100' },
      { rhythm: 2, notes: '101' },
      { rhythm: 0, notes: '102' },
      { rhythm: 0, notes: '103' }
    ],
    notes: [note(100, 0, 0), note(101, 1, 2), note(102, 2, 3), note(103, 3, 5)],
    rhythms: [QUARTER, DOTTED_QUARTER, TRIPLET_EIGHTH]
  }));
  assert.ok(score);
  const items = new Map(score.tracks[0].measures[0].items.map((item) => [item.tick, item]));
  assert.equal(items.get(0).duration, 720);
  assert.equal(items.get(720).duration, 160);
  assert.equal(items.get(880).duration, 480);
  assert.equal(items.get(1360).duration, 480);
  assert.ok(items.get(0).modifiers.some((modifier) => modifier.dotted?.count === 1));
  assert.ok(items.get(720).modifiers.some((modifier) => modifier.tuplet?.num === 3 && modifier.tuplet?.den === 2));
});

test('GPIF 直接映射：自然泛音写入 fret.harmonic，闷音写入 fret.muted；泛音可听、死音静音', () => {
  const { score } = parseGpif(scoreXml({
    beats: [
      { notes: '100' },
      { notes: '101' },
      { notes: '102' },
      { notes: '' }
    ],
    notes: [
      note(100, 0, 7, '<Property name="HarmonicType"><HType>Natural</HType></Property>'),
      note(101, 1, 5, '<Property name="Muted"><Enable/></Property>'),
      note(102, 2, 3)
    ]
  }));
  assert.ok(score);
  const items = score.tracks[0].measures[0].items;
  const harmonic = items.find((item) => item.tick === 0);
  const muted = items.find((item) => item.tick === 480);
  const normal = items.find((item) => item.tick === 960);
  assert.equal(harmonic.kind.note.fret.harmonic.fret, 7);
  assert.equal(harmonic.kind.note.fret.harmonic.type, 'natural');
  assert.deepEqual(muted.kind.note.fret, { muted: {} });
  assert.deepEqual(normal.kind.note.fret, { fret: 3 });

  const events = buildNoteEvents(score);
  assert.equal(events.length, 2);
  assert.equal(events[0].tick, 0);
  assert.equal(events[0].harmonic, true);
  assert.equal(events[1].tick, 960);
  assert.equal(events[1].fret, 3);
  assert.ok(!events.some((event) => event.tick === 480), '闷音不应发声');

  const svg = renderTabSVG(score, layoutTab(score, { width: 720 }));
  assert.ok(!svg.includes('NaN'));
  assert.ok(svg.includes('>x</text>'), '闷音应显示为 x');
  assert.ok(svg.includes('harmonic-marker'), '泛音应画菱形标记');
});

test('GPIF 直接映射：双附点 count=2 的时值与标记', () => {
  const { score, report } = parseGpif(scoreXml({
    beats: [{ rhythm: 4, notes: '100' }],
    notes: [note(100, 0, 0)],
    rhythms: [QUARTER, DOUBLE_DOTTED_QUARTER]
  }));
  const first = score.tracks[0].measures[0].items[0];
  assert.equal(first.duration, 840);
  assert.ok(first.modifiers.some((modifier) => modifier.dotted?.count === 2));
  assert.equal(report.mapped.find((item) => item.key === 'dotted').count, 1);
});

test('GPIF 直接映射：同一份谱内混合 3/1 与 3/2 tuplet', () => {
  const { score } = parseGpif(scoreXml({
    beats: [
      { rhythm: 2, notes: '100' },
      { rhythm: 5, notes: '101' },
      { rhythm: 0, notes: '102' },
      { rhythm: 0, notes: '103' }
    ],
    notes: [note(100, 0, 0), note(101, 1, 2), note(102, 2, 3), note(103, 3, 5)],
    rhythms: [QUARTER, TRIPLET_EIGHTH, TRIPLET_32ND]
  }));
  const items = new Map(score.tracks[0].measures[0].items.map((item) => [item.tick, item]));
  assert.equal(items.get(0).duration, 160);
  assert.ok(items.get(0).modifiers.some((modifier) => modifier.tuplet?.num === 3 && modifier.tuplet?.den === 2));
  assert.equal(items.get(160).duration, 20);
  assert.ok(items.get(160).modifiers.some((modifier) => modifier.tuplet?.num === 3 && modifier.tuplet?.den === 1));
});

test('GPIF 直接映射：3/4 与 6/8 初始拍号进入 metadata 与小节容量', () => {
  const threeFour = parseGpif(scoreXml({
    time: '3/4',
    beats: [
      { notes: '100' },
      { notes: '101' },
      { notes: '102' }
    ],
    notes: [note(100, 0, 0), note(101, 1, 2), note(102, 2, 3)]
  }));
  assert.ok(threeFour.score);
  assert.deepEqual(threeFour.score.metadata.time_signature, { numerator: 3, denominator: 4 });
  assert.equal(threeFour.score.tracks[0].measures[0].capacity, 1440);

  const sixEight = parseGpif(scoreXml({
    time: '6/8',
    beats: Array.from({ length: 6 }, (_, index) => ({ rhythm: 3, notes: String(200 + index) })),
    notes: Array.from({ length: 6 }, (_, index) => note(200 + index, index % 6, index)),
    rhythms: [QUARTER, DOTTED_QUARTER, TRIPLET_EIGHTH, EIGHTH]
  }));
  assert.ok(sixEight.score);
  assert.deepEqual(sixEight.score.metadata.time_signature, { numerator: 6, denominator: 8 });
  assert.equal(sixEight.score.tracks[0].measures[0].capacity, 1440);
  assert.equal(sixEight.score.tracks[0].measures[0].items.at(-1).tick, 1200);
  assert.ok(!renderTabSVG(sixEight.score, layoutTab(sixEight.score, { width: 720 })).includes('NaN'));
});
