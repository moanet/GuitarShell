import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseGpif } from '../proto/gpif.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';
import { resolveChordEntry } from '../proto/chord-resolve.js';

function property(name, inner) {
  return `<Property name="${name}">${inner}</Property>`;
}

function note(id, string, fretValue) {
  return `<Note id="${id}"><Properties>` +
    property('String', `<String>${string}</String>`) +
    property('Fret', `<Fret>${fretValue}</Fret>`) +
    `</Properties></Note>`;
}

function diagram(id, name, frets, fingers = '', baseFret = 0) {
  return `<Item id="${id}" name="${name}"><Diagram stringCount="6" fretCount="5" baseFret="${baseFret}" barsStates="1 1 1 1 1">` +
    frets.map(([string, fret]) => `<Fret string="${string}" fret="${fret}"/>`).join('') +
    (fingers ? `<Fingering>${fingers}</Fingering>` : '') +
    '<Property name="ShowDiagram" type="bool" value="true"/>' +
    '<Property name="ShowName" type="bool" value="true"/>' +
    '<Property name="ShowFingering" type="bool" value="true"/>' +
    `</Diagram></Item>`;
}

function chordDiagramXml() {
  const notes = [
    note(0, 5, 0), note(1, 4, 0), note(2, 3, 2), note(3, 2, 2), note(4, 1, 1), note(5, 0, 0),
    note(6, 4, 3), note(7, 3, 2), note(8, 2, 0), note(9, 1, 1), note(10, 0, 0)
  ].join('');
  const am = diagram(1, 'Am', [[4, 0], [3, 2], [2, 2], [1, 1], [0, 0]],
    '<Position finger="1" fret="1" string="1"/><Position finger="2" fret="2" string="2"/><Position finger="3" fret="2" string="3"/>');
  // C x32010：低音 E 不发声，所以没有 string=5 的 Fret 节点。
  const c = diagram(2, 'C', [[4, 3], [3, 2], [2, 0], [1, 1], [0, 0]],
    '<Position finger="3" fret="3" string="4"/><Position finger="2" fret="2" string="3"/><Position finger="1" fret="1" string="1"/>');
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>Chord diagrams</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>100 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>38 45 50 55 59 64</Pitches></Property>
<Property name="ChordCollection"><Items><Item id="1" name="Am"/><Item id="2" name="C"/></Items></Property>
<Property name="DiagramCollection"><Items>${am}${c}</Items></Property>
</Properties></Staff></Staves></Track></Tracks>
<MasterBars><MasterBar><Time>4/4</Time><Bars>0</Bars></MasterBar></MasterBars>
<Bars><Bar id="0"><Voices>0</Voices></Bar></Bars>
<Voices><Voice id="0"><Beats>0 1</Beats></Voice></Voices>
<Beats>
<Beat id="0"><Rhythm ref="0"/><Chord>1</Chord><Notes>0 1 2 3 4 5</Notes></Beat>
<Beat id="1"><Rhythm ref="0"/><Chord>2</Chord><Notes>6 7 8 9 10</Notes></Beat>
</Beats>
<Notes>${notes}</Notes><Rhythms><Rhythm id="0"><NoteValue>Half</NoteValue></Rhythm></Rhythms></GPIF>`;
}

test('GPIF 和弦图：解析 DiagramCollection 的弦位、品位、指序与时间跨度', () => {
  const { score } = parseGpif(chordDiagramXml());
  const chords = score.tracks[0].measures[0].chords;
  assert.equal(chords.length, 2);

  const [am, c] = chords;
  assert.equal(am.name, 'Am');
  assert.deepEqual([am.start_tick, am.end_tick], [0, 960]);
  assert.equal(am.diagram.string_count, 6);
  assert.equal(am.diagram.fret_count, 5);
  assert.equal(am.diagram.base_fret, 1);
  assert.deepEqual(am.diagram.frets, [
    { string: 2, fret: 0 }, { string: 3, fret: 2 }, { string: 4, fret: 2 },
    { string: 5, fret: 1 }, { string: 6, fret: 0 }
  ]);
  assert.deepEqual(am.diagram.fingers, [
    { string: 5, fret: 1, finger: 1 },
    { string: 4, fret: 2, finger: 2 },
    { string: 3, fret: 2, finger: 3 }
  ]);

  assert.equal(c.name, 'C');
  assert.deepEqual([c.start_tick, c.end_tick], [960, 1920]);
  assert.deepEqual(c.diagram.frets, [
    { string: 2, fret: 3 }, { string: 3, fret: 2 }, { string: 4, fret: 0 },
    { string: 5, fret: 1 }, { string: 6, fret: 0 }
  ]);
});

test('GPIF 和弦图：导入和弦优先使用 GP 自定义 Voicing，SVG 结构与和弦名一致', () => {
  const { score } = parseGpif(chordDiagramXml());
  const layout = layoutTab(score, { width: 720, showChordDiagrams: true });
  const svg = renderTabSVG(score, layout);
  assert.ok(!svg.includes('NaN'));

  const groups = [...svg.matchAll(/<g class="chord-diagram"[\s\S]*?<\/g>/g)].map((match) => match[0]);
  assert.equal(groups.length, 2);
  assert.ok(groups[0].includes('data-chord="Am"'));
  assert.ok(groups[0].includes('data-base-fret="1"'));
  assert.ok(groups[0].includes('data-source="gp"'));
  assert.ok(groups[1].includes('data-chord="C"'));
  for (const group of groups) {
    assert.ok((group.match(/<line /g) || []).length >= 11, '缺少弦线或品线');
    assert.ok((group.match(/<circle/g) || []).length >= 2, '缺少按弦点或空弦');
  }

  const am = resolveChordEntry('Am', { diagram: score.tracks[0].measures[0].chords[0].diagram });
  assert.equal(am.source, 'gp');
  assert.deepEqual(am.frets, [0, 1, 2, 2, 0, -1]);
});

test('M13 高把位 D：GP 自定义 Voicing 覆盖内置开把位，横按与 5fr 标签进入 SVG', () => {
  const xml = fs.readFileSync(new URL('./fixtures/gp7-chord-diagrams.gpif', import.meta.url), 'utf8');
  const { score } = parseGpif(xml);
  const chords = score.tracks.flatMap((track) => track.measures.flatMap((measure) => measure.chords || []));
  const barre = chords.find((chord) => chord.name === 'D' && chord.diagram.base_fret === 5);
  assert.ok(barre, '真实样本缺少高把位 D');

  const entry = resolveChordEntry('D', { diagram: barre.diagram });
  assert.equal(entry.source, 'gp');
  assert.deepEqual(entry.frets, [-1, 5, 7, 7, 7, 5]);
  assert.deepEqual(entry.barres, [{ fret: 5, from: 1, to: 5 }]);

  const layout = layoutTab(score, { width: 1200, showChordDiagrams: true });
  const svg = renderTabSVG(score, layout);
  assert.ok(!svg.includes('NaN'));
  const groups = [...svg.matchAll(/<g class="chord-diagram"[\s\S]*?<\/g>/g)].map((match) => match[0]);
  const group = groups.find((item) => item.includes('data-chord="D"') && item.includes('data-base-fret="5"'));
  assert.ok(group, 'SVG 缺少高把位 D 指法图');
  assert.ok(group.includes('data-source="gp"'));
  assert.ok(group.includes('>5fr<'));
  assert.equal((group.match(/<circle/g) || []).length, 5);
  assert.ok(group.includes('<rect '), '高把位 D 缺少横按胶囊');
});

test('M17 golden：GP DiagramCollection 自定义 Voicing SVG 稳定', () => {
  const xml = fs.readFileSync(new URL('./fixtures/gp7-chord-diagrams.gpif', import.meta.url), 'utf8');
  const { score } = parseGpif(xml);
  const svg = renderTabSVG(score, layoutTab(score, { width: 1200, showChordDiagrams: true }), {});
  assert.ok(!svg.includes('NaN'));

  const groups = [...svg.matchAll(/<g class="chord-diagram"[\s\S]*?<\/g>/g)].map((match) => match[0]);
  assert.equal(groups.length, 8);
  assert.equal(
    [...new Set(groups.map((group) => group.match(/data-chord="([^"]+)"/)?.[1]))].sort().join(','),
    'C,Cm,D,Dm'
  );
  assert.ok(groups.some((group) => group.includes('data-chord="C"') && group.includes('data-base-fret="1"')));
  assert.ok(groups.some((group) => group.includes('data-chord="Cm"') && group.includes('data-base-fret="1"')));
  const highD = groups.find((group) => group.includes('data-chord="D"') && group.includes('data-base-fret="5"'));
  const highDm = groups.find((group) => group.includes('data-chord="Dm"') && group.includes('data-base-fret="5"'));
  assert.ok(highD);
  assert.ok(highDm);
  for (const group of [highD, highDm]) {
    assert.ok(group.includes('data-source="gp"'));
    assert.ok(group.includes('>5fr<'));
    assert.ok(group.includes('<rect '), '高把位和弦缺少横按胶囊');
  }

  const expected = fs.readFileSync(new URL('../proto/snapshots/tab-gp-chord-diagram.svg', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  assert.equal(svg, expected);
});

test('M13 非 6 弦 Diagram 不采用，回退内置库', () => {
  const entry = resolveChordEntry('D', {
    diagram: { string_count: 7, base_fret: 1, frets: [{ string: 1, fret: 1 }], fingers: [] }
  });
  assert.equal(entry.source, 'manual');
  assert.deepEqual(entry.frets, [-1, -1, 0, 2, 3, 2]);
});

test('GPIF 和弦图：真实 GP7 样本的枚举指法与高把位 baseFret', () => {
  const xml = fs.readFileSync(new URL('./fixtures/gp7-chord-diagrams.gpif', import.meta.url), 'utf8');
  const { score } = parseGpif(xml);
  const chords = score.tracks.flatMap((track) => track.measures.flatMap((measure) => measure.chords || []));
  assert.deepEqual([...new Set(chords.map((chord) => chord.name))].sort(), ['C', 'Cm', 'D', 'Dm']);

  const c = chords.find((chord) => chord.name === 'C' && chord.start_tick === 0);
  assert.deepEqual([c.start_tick, c.end_tick], [0, 480]);
  assert.equal(c.diagram.base_fret, 1);
  assert.deepEqual(c.diagram.frets, [
    { string: 5, fret: 3 }, { string: 4, fret: 2 }, { string: 3, fret: 0 },
    { string: 2, fret: 1 }, { string: 1, fret: 0 }
  ]);
  assert.deepEqual(c.diagram.fingers, [
    { string: 2, fret: 1, finger: 1 },
    { string: 4, fret: 2, finger: 2 },
    { string: 5, fret: 3, finger: 3 }
  ]);

  const barre = chords.find((chord) => chord.name === 'D' && chord.diagram.base_fret === 5);
  assert.equal(barre.diagram.frets[0].fret, 1);
  assert.equal(barre.diagram.fingers.length, 5);
  assert.ok(barre.diagram.fingers.every((finger) => finger.finger >= 1 && finger.finger <= 4));
});
