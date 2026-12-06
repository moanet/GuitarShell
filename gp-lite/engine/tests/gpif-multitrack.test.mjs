import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { importGpBytes, parseGpif } from '../proto/gpif.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';
import { buildPlayPlan } from '../proto/play-plan.js';
import { buildNoteEvents } from '../proto/audio-scheduler.js';

function tuningsFor(strings, index) {
  if (strings === 7) return '33 38 45 50 55 59 64';
  if (index === 1) return '38 45 50 55 59 64'; // Drop D，用于验证切轨重新布局
  return '40 45 50 55 59 64';
}

function multitrackXml({
  strings = [6, 6, 6],
  names = ['主音', '节奏', '第三轨'],
  frets = [5, 7, 9],
  letRing = [false, true, false]
} = {}) {
  const count = strings.length;
  const indexes = Array.from({ length: count }, (_, i) => i).join(' ');
  const tracks = strings.map((stringCount, i) => {
    const letRingProp = letRing[i]
      ? '<Property name="LetRing"><Enable/></Property>'
      : '';
    return `<Track id="${i + 1}"><Name>${names[i]}</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>${tuningsFor(stringCount, i)}</Pitches></Property>${letRingProp}</Properties></Staff></Staves></Track>`;
  }).join('');
  const bars = Array.from({ length: count }, (_, i) => `<Bar id="${i}"><Voices>${i}</Voices></Bar>`).join('');
  const voices = Array.from({ length: count }, (_, i) => `<Voice id="${i}"><Beats>${i}</Beats></Voice>`).join('');
  const beats = Array.from({ length: count }, (_, i) => `<Beat id="${i}"><Rhythm ref="0"/><Notes>${i}</Notes></Beat>`).join('');
  const notes = Array.from({ length: count }, (_, i) => {
    const letRingProp = letRing[i]
      ? '<Property name="LetRing"><Enable/></Property>'
      : '';
    return `<Note id="${i}"><Properties><Property name="String"><String>0</String></Property><Property name="Fret"><Fret>${frets[i]}</Fret></Property>${letRingProp}</Properties></Note>`;
  }).join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>双轨样本</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>100 2</Value></Automation></Automations></MasterTrack>
<Tracks>${tracks}</Tracks>
<MasterBars><MasterBar><Time>4/4</Time><Bars>${indexes}</Bars></MasterBar></MasterBars>
<Bars>${bars}</Bars><Voices>${voices}</Voices><Beats>${beats}</Beats><Notes>${notes}</Notes>
<Rhythms><Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm></Rhythms></GPIF>`;
}

test('双轨：自动采用前两条 6 弦轨，报告列出未采用轨', () => {
  const { score, report, issues } = parseGpif(multitrackXml());
  assert.ok(score);
  assert.equal(score.tracks.length, 2);
  assert.deepEqual(score.tracks.map((track) => track.id), ['guitar-1', 'guitar-2']);
  assert.deepEqual(score.tracks.map((track) => track.name), ['主音', '节奏']);
  assert.equal(score.metadata.track_count, 2);
  assert.deepEqual(score.metadata.track_ids, ['guitar-1', 'guitar-2']);
  assert.equal(score.metadata.selected_track_id, 'guitar-1');
  assert.equal(report.used_tracks.length, 2);
  assert.equal(report.unused_tracks.length, 1);
  assert.equal(report.unused_tracks[0].name, '第三轨');
  assert.ok(issues.some((issue) => issue.code === 'skip_track'));
  assert.ok(!report.message.includes('未采用 轨 2'), '已采用的 B 轨不应出现在未采用列表');
  assert.match(report.message, /已采用 2 条轨/);
});

test('双轨：A 不含 LetRing，B 含 LetRing，音频按当前轨生成', () => {
  const { score } = parseGpif(multitrackXml());
  const eventA = buildNoteEvents(score, { trackIndex: 0 });
  const eventB = buildNoteEvents(score, { trackIndex: 1 });
  assert.equal(eventA.length, 1);
  assert.equal(eventB.length, 1);
  assert.equal(eventA[0].let_ring, false);
  assert.equal(eventB[0].let_ring, true);
});

test('切轨：布局与 SVG 使用目标轨调弦，不出现 NaN', () => {
  const { score } = parseGpif(multitrackXml());
  const layoutA = layoutTab(score, { trackIndex: 0, width: 360, showChordDiagrams: true });
  const layoutB = layoutTab(score, { trackIndex: 1, width: 360, showChordDiagrams: true });
  assert.equal(layoutA.trackIndex, 0);
  assert.equal(layoutB.trackIndex, 1);
  assert.equal(layoutA.metrics.tuningLabel, '');
  assert.equal(layoutB.metrics.tuningLabel, 'Drop D');
  const svgA = renderTabSVG(score, layoutA);
  const svgB = renderTabSVG(score, layoutB);
  assert.ok(!svgA.includes('NaN'));
  assert.ok(!svgB.includes('NaN'));
  assert.ok(svgB.includes('Drop D'));
});

test('三轨：只采用前两条 6 弦非打击乐轨', () => {
  const { score, report } = parseGpif(multitrackXml({ names: ['A', 'B', 'C'] }));
  assert.equal(score.tracks.length, 2);
  assert.deepEqual(score.tracks.map((track) => track.name), ['A', 'B']);
  assert.equal(report.used_tracks.length, 2);
  assert.equal(report.unused_tracks[0].name, 'C');
});

test('七弦在前：跳过七弦，继续采用后面的六弦轨', () => {
  const { score, issues } = parseGpif(multitrackXml({
    strings: [7, 6, 6],
    names: ['七弦', '六弦 A', '六弦 B']
  }));
  assert.ok(score);
  assert.deepEqual(score.tracks.map((track) => track.name), ['六弦 A', '六弦 B']);
  assert.ok(issues.some((issue) => issue.message.includes('七弦')));
});

test('整份只有七弦：拒绝导入', () => {
  const { score, issues } = parseGpif(multitrackXml({ strings: [7], names: ['七弦'] }));
  assert.equal(score, null);
  assert.ok(issues.some((issue) => issue.level === 'Error'));
});

test('显式 trackIndexes：按指定顺序保留轨并生成稳定 id', () => {
  const { score, trackIndexes } = parseGpif(multitrackXml(), { trackIndexes: [2, 0] });
  assert.deepEqual(trackIndexes, [2, 0]);
  assert.deepEqual(score.tracks.map((track) => track.id), ['guitar-1', 'guitar-2']);
  assert.deepEqual(score.tracks.map((track) => track.name), ['第三轨', '主音']);
  assert.equal(score.metadata.selected_track_id, 'guitar-1');
});

test('双轨播放计划按当前轨生成，切轨保留同一小节结构', () => {
  const { score } = parseGpif(multitrackXml());
  const planA = buildPlayPlan(score, { trackIndex: 0 });
  const planB = buildPlayPlan(score, { trackIndex: 1 });
  assert.equal(planA.steps.length, 1);
  assert.equal(planB.steps.length, 1);
  assert.equal(planA.totalTicks, planB.totalTicks);
});

const realDual = 'I:/吉他/经典弹唱歌曲学习/难忘的一天 尾奏solo 新修指法 练习.gp';

test('真实双轨样本：A 音轨 1 / B Steel Guitar，B 轨 261 处 LetRing', {
  skip: !existsSync(realDual)
}, async () => {
  const { score, report } = await importGpBytes(readFileSync(realDual));
  assert.deepEqual(score.tracks.map((track) => track.name), ['音轨 1', 'Steel Guitar']);
  assert.deepEqual(score.tracks.map((track) => track.source_track_index), [0, 1]);
  assert.equal(score.tracks[1].capo, 1);
  const notesOf = (track) => (track.measures || [])
    .flatMap((measure) => measure.items || [])
    .filter((item) => item.kind?.note)
    .map((item) => item.kind.note);
  const notesB = notesOf(score.tracks[1]);
  assert.equal(notesB.length, 261);
  assert.equal(notesB.filter((note) => note.fret?.let_ring !== undefined).length, 261);
  assert.equal(buildNoteEvents(score, { trackIndex: 1 }).length, 261);
  assert.ok(buildNoteEvents(score, { trackIndex: 1 }).every((event) => event.let_ring));
  const layoutB = layoutTab(score, { width: 393, trackIndex: 1, showChordDiagrams: true });
  assert.equal(layoutB.systems.length, 33, 'B 轨应一小节一行，不应被单个 strum 拆成两行');
  assert.ok(layoutB.systems.every((system) => system.measures.length === 1
    && system.measures[0].tickStart === 0
    && system.measures[0].tickEnd === system.measures[0].capacity));
  assert.equal(report.used_tracks.length, 2);
  assert.equal(report.unused_tracks.length, 0);
  assert.ok(!report.message.includes('未采用'));
});
