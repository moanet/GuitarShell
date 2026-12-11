import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { importGpBytes, parseGpif, decodeGpContainer } from '../proto/gpif.js';
import { validate } from '../proto/model.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';
import { buildNoteEvents } from '../proto/audio-scheduler.js';

function scoreXml({ overflow = false, diagramChords = false } = {}) {
  const bars = overflow ? 1 : 4;
  const masterBars = [];
  const barNodes = [];
  const voiceNodes = [];
  const beatNodes = [];
  const noteNodes = [];
  for (let i = 0; i < bars; i += 1) {
    const repeat = i === 0 && !overflow ? ' start="true"' : i === bars - 1 && !overflow ? ' end="true" count="2"' : '';
    const ending = !overflow && i === 1 ? '<AlternateEndings>1</AlternateEndings>' : !overflow && i === 2 ? '<AlternateEndings>2</AlternateEndings>' : '';
    masterBars.push(`<MasterBar><Time>4/4</Time><Bars>${i}</Bars>${repeat ? `<Repeat${repeat}/>` : ''}${ending}</MasterBar>`);
    barNodes.push(`<Bar id="${i}"><Voices>${i}</Voices></Bar>`);
    if (overflow) {
      voiceNodes.push(`<Voice id="${i}"><Beats>10 11 12 13 14</Beats></Voice>`);
      for (let beat = 10; beat < 15; beat += 1) {
        beatNodes.push(`<Beat id="${beat}"><Rhythm ref="0"/><Notes>${beat}</Notes></Beat>`);
        noteNodes.push(`<Note id="${beat}"><Properties><Property name="String"><String>0</String></Property><Property name="Fret"><Fret>0</Fret></Property></Properties></Note>`);
      }
    } else {
      voiceNodes.push(`<Voice id="${i}"><Beats>${i}</Beats></Voice>`);
      beatNodes.push(`<Beat id="${i}"><Rhythm ref="0"/><Notes>${i}</Notes>${i === 0 ? '<Chord>1</Chord>' : ''}</Beat>`);
      noteNodes.push(`<Note id="${i}"><Properties><Property name="String"><String>0</String></Property><Property name="Fret"><Fret>${i}</Fret></Property></Properties></Note>`);
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>Fixture</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>100 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>38 45 50 55 59 64</Pitches></Property>
<Property name="CapoFret"><Fret>2</Fret></Property>
<Property name="ChordCollection"><Items>${diagramChords ? '' : '<Item id="1" name="D"/>'}</Items></Property>
${diagramChords ? '<Property name="DiagramCollection"><Items><Item id="1" name="Am"/></Items></Property>' : ''}
</Properties></Staff></Staves></Track></Tracks>
<MasterBars>${masterBars.join('')}</MasterBars><Bars>${barNodes.join('')}</Bars>
<Voices>${voiceNodes.join('')}</Voices><Beats>${beatNodes.join('')}</Beats>
<Notes>${noteNodes.join('')}</Notes><Rhythms><Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm></Rhythms></GPIF>`;
}

function techniqueXml() {
  const property = (name, inner) => `<Property name="${name}">${inner}</Property>`;
  const note = (id, string, fretValue, extra = '', tie = '') => (
    `<Note id="${id}"><Properties>` +
    property('String', `<String>${string}</String>`) +
    property('Fret', `<Fret>${fretValue}</Fret>`) +
    extra +
    `</Properties>${tie}</Note>`
  );
  const notes = [
    note(0, 0, 5, property('HopoOrigin', '<Enable/>')),
    note(1, 0, 7, property('HopoDestination', '<Enable/>')),
    note(2, 0, 7, '', '<Tie origin="true" destination="false"/>'),
    note(3, 0, 7, '', '<Tie origin="true" destination="true"/>'),
    note(4, 0, 7, '', '<Tie origin="false" destination="true"/>'),
    note(5, 1, 9, property('Slide', '<Flags>1</Flags>')),
    note(6, 1, 12)
  ].join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>Techniques</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>100 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>38 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves></Track></Tracks>
<MasterBars><MasterBar><Time>4/4</Time><Bars>0</Bars></MasterBar><MasterBar><Time>4/4</Time><Bars>1</Bars></MasterBar></MasterBars>
<Bars><Bar id="0"><Voices>0</Voices></Bar><Bar id="1"><Voices>1</Voices></Bar></Bars>
<Voices><Voice id="0"><Beats>0 1 2 3</Beats></Voice><Voice id="1"><Beats>4 5 6 7</Beats></Voice></Voices>
<Beats>
<Beat id="0"><Rhythm ref="0"/><Notes>0</Notes></Beat>
<Beat id="1"><Rhythm ref="0"/><Notes>1</Notes></Beat>
<Beat id="2"><Rhythm ref="0"/><Notes>2</Notes></Beat>
<Beat id="3"><Rhythm ref="0"/><Notes>3</Notes></Beat>
<Beat id="4"><Rhythm ref="0"/><Notes>4</Notes></Beat>
<Beat id="5"><Rhythm ref="0"/><Notes>5</Notes></Beat>
<Beat id="6"><Rhythm ref="0"/><Notes>6</Notes></Beat>
<Beat id="7"><Rhythm ref="0"/><Notes></Notes></Beat>
</Beats>
<Notes>${notes}</Notes><Rhythms><Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm></Rhythms></GPIF>`;
}

function makeZip(name, text) {
  const data = Buffer.from(text);
  const compressed = deflateRawSync(data);
  const nameBytes = Buffer.from(name);
  const local = Buffer.alloc(30 + nameBytes.length);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(0, 6);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(compressed.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(nameBytes.length, 26);
  nameBytes.copy(local, 30);
  const central = Buffer.alloc(46 + nameBytes.length);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(0, 8);
  central.writeUInt16LE(8, 10);
  central.writeUInt32LE(compressed.length, 20);
  central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(nameBytes.length, 28);
  central.writeUInt32LE(0, 42);
  nameBytes.copy(central, 46);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(1, 8);
  eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(central.length, 12);
  eocd.writeUInt32LE(local.length + compressed.length, 16);
  return Buffer.concat([local, compressed, central, eocd]);
}

test('GPIF 映射：调弦、capo、和弦、反复/结尾生成 play_order', () => {
  const { score, issues } = parseGpif(scoreXml());
  assert.ok(score);
  assert.equal(score.metadata.capo, 2);
  assert.equal(score.metadata.tempo_bpm, 100);
  assert.equal(score.tracks[0].tuning.name, 'Drop D');
  assert.deepEqual(score.tracks[0].tuning.strings, [64, 59, 55, 50, 45, 38]);
  assert.equal(score.tracks[0].measures.length, 4);
  assert.deepEqual(score.metadata.play_order.map((e) => e.measure_index), [0, 1, 0, 2, 3]);
  assert.equal(score.tracks[0].measures[0].chords[0].name, 'D');
  assert.equal(validate(score).filter((i) => i.level === 'Error').length, 0);
  assert.ok(issues.some((i) => i.code === 'repeat_normalized'));
});

test('GPIF 和弦名：GP7/8 的 DiagramCollection 优先于空 ChordCollection', () => {
  const { score } = parseGpif(scoreXml({ diagramChords: true }));
  assert.ok(score);
  assert.equal(score.tracks[0].measures[0].chords[0].name, 'Am');
});

test('GPIF 容量外音符：拒绝并报告，不静默丢弃', () => {
  const { score, issues } = parseGpif(scoreXml({ overflow: true }));
  assert.equal(score, null);
  const error = issues.find((i) => i.code === 'measure_overflow');
  assert.ok(error);
  assert.match(error.message, /拒绝导入/);
});

test('GPIF 容量外音符：importGpBytes 抛出专用错误而不是返回空谱', async () => {
  await assert.rejects(
    () => importGpBytes(makeZip('Content/score.gpif', scoreXml({ overflow: true }))),
    (err) => err?.name === 'GpImportError'
      && err.code === 'measure_overflow'
      && /拒绝导入/.test(err.message)
  );
});

test('.gp ZIP 容器：解压 Content/score.gpif 后进入同一映射', async () => {
  const result = await importGpBytes(makeZip('Content/score.gpif', scoreXml()));
  assert.equal(result.format, 'gp');
  assert.equal(result.score.tracks[0].measures.length, 4);
});

test('GP3–GP5 拒绝路径：允许文件头前有长度前缀', async () => {
  const header = Uint8Array.from([0x18, ...Buffer.from('FICHIER GUITAR PRO v5.10')]);
  await assert.rejects(
    () => decodeGpContainer(header),
    (err) => err?.name === 'GpImportError'
      && err.code === 'gp_old_format'
      && /GP3–GP5/.test(err.message)
  );
});

test('GP3–GP5 真实样本拒绝路径', { skip: !existsSync('gp-lite/samples/gp/17-bars-test/17-bars-test.gp5') }, async () => {
  await assert.rejects(
    () => importGpBytes(readFileSync('gp-lite/samples/gp/17-bars-test/17-bars-test.gp5')),
    (err) => err?.name === 'GpImportError' && err.code === 'gp_old_format'
  );
});

test('.gpx BCFZ 样本可选回归', { skip: !existsSync('gp-lite/engine/tests/fixtures/gp/real/guitarpro6__chords.gpx') }, async () => {
  const result = await importGpBytes(readFileSync('gp-lite/engine/tests/fixtures/gp/real/guitarpro6__chords.gpx'));
  assert.equal(result.format, 'gpx');
  assert.equal(result.score.tracks[0].measures.length, 5);
});

test('GPIF 技巧：Tie、击弦、滑音映射到现有 kind / modifier', () => {
  const { score, techStats, issues, report } = parseGpif(techniqueXml());
  assert.ok(score);
  assert.equal(techStats.tie, 2);
  assert.equal(techStats.hammer, 1);
  assert.equal(techStats.pull, 0);
  assert.equal(techStats.slide, 1);
  assert.equal(validate(score).filter((i) => i.level === 'Error').length, 0);

  const first = score.tracks[0].measures[0];
  const ties = first.items.filter((item) => item.kind.tie);
  assert.deepEqual(
    ties.map((item) => [item.tick, item.kind.tie.from_tick, item.kind.tie.string]),
    [[1440, 960, 6], [1920, 1440, 6]]
  );

  const hammer = first.items.find((item) => item.tick === 0 && item.kind.note?.string === 6);
  assert.equal(hammer.modifiers[0].hammer.target_fret, 7);
  assert.equal(hammer.modifiers[0].hammer.target_tick, 480);
  assert.equal(hammer.modifiers[0].hammer.target_string, 6);

  const second = score.tracks[0].measures[1];
  const target = second.items.find((item) => item.tick === 0 && item.kind.note?.string === 6);
  assert.ok(target, 'tie 目标音应保留为普通音符');
  const slide = second.items.find((item) => item.tick === 480 && item.kind.note?.string === 5);
  assert.equal(slide.modifiers[0].slide.to_fret, 12);
  assert.equal(slide.modifiers[0].slide.direction, 'Up');
  assert.equal(slide.modifiers[0].slide.target_tick, 2880);
  assert.equal(slide.modifiers[0].slide.target_string, 5);
  assert.equal(report.mapped.find((item) => item.key === 'tie').count, 2);
  assert.ok(issues.some((issue) => issue.code === 'import_report'));
});

test('GPIF 技巧：谱面能画出 tie 弧、h 和 s，不产生 NaN', () => {
  const { score } = parseGpif(techniqueXml());
  const layout = layoutTab(score, { width: 720 });
  const svg = renderTabSVG(score, layout);
  assert.ok(!svg.includes('NaN'));
  assert.ok(svg.includes('class="tie-arc"'));
  assert.ok(svg.includes('data-mark="h"'), 'h 应进技术行');
  assert.ok(svg.includes('data-mark="sl."') || svg.includes('class="slide-out-mark"'), '滑音应留线段并上标 sl.');
});

test('GP 导入报告：四类统计与音符、技巧、发声对得上', {
  skip: !existsSync('gp-lite/engine/tests/fixtures/gp/real/guitarpro8__faulty.gp')
}, async () => {
  const result = await importGpBytes(readFileSync('gp-lite/engine/tests/fixtures/gp/real/guitarpro8__faulty.gp'));
  const { score, report, techStats } = result;

  assert.equal(report.track.number, 1);
  assert.equal(report.track.name, 'David Gilmour');
  assert.equal(report.measures, 98);
  assert.equal(report.tuning.strings.length, 6);
  assert.equal(report.timeSignature, '4/4');
  assert.ok(report.tempo > 0);

  const mapped = new Map(report.mapped.map((item) => [item.key, item.count]));
  assert.equal(mapped.get('note'), report.noteCount);
  assert.equal(mapped.get('tie'), techStats.tie);
  assert.equal(mapped.get('hammer'), techStats.hammer);
  assert.equal(mapped.get('pull'), techStats.pull);
  assert.equal(mapped.get('slide'), techStats.slide);
  assert.ok(mapped.get('muted') >= 1);

  const degraded = new Map(report.degraded.map((item) => [item.key, item.count]));
  assert.ok(mapped.get('bend') > 100, '推弦应进入已映射统计');
  assert.equal(mapped.get('bend'), techStats.bend);
  assert.ok(!degraded.has('bend'), '推弦不再记为降级');
  assert.equal(degraded.get('technique_target'), techStats.skipped);

  const ignored = new Map(report.ignored.map((item) => [item.key, item.count]));
  assert.equal(report.used_tracks.length, 2);
  assert.equal(ignored.get('other_tracks'), report.track.totalTracks - report.used_tracks.length);
  assert.ok(!report.unsupported.some((item) => item.key === 'note'));

  const events = buildNoteEvents(score);
  assert.ok(events.length > 0);
  assert.ok(events.length <= report.noteCount, '发声事件不应多于原始音符');
  assert.ok(report.firstTick <= Math.min(...events.map((event) => event.tick)));
  assert.ok(report.lastTick >= Math.max(...events.map((event) => event.tick)));
  assert.match(report.message, /已映射 .+降级 .+忽略 .+不支持/);
});

test('GP3–GP5 旧格式给出专用提示', async () => {
  await assert.rejects(
    importGpBytes(Buffer.from('FICHIER GUITAR v5.00')),
    /GP3–GP5|旧格式/
  );
});
