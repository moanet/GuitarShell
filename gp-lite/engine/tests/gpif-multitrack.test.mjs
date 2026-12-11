import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { importGpBytes, parseGpif } from '../proto/gpif.js';
import { layoutTab, layoutTabPair } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';
import { buildPlayPlan } from '../proto/play-plan.js';
import { buildNoteEvents, buildAudioEvents } from '../proto/audio-scheduler.js';
import { locateTick } from '../proto/tab-timeline.js';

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

test('同屏布局：A/B 交错堆叠、共用列宽、各自轨头', () => {
  const { score } = parseGpif(multitrackXml());
  const pair = layoutTabPair(score, { width: 360, showChordDiagrams: true });
  assert.equal(pair.pair, true);
  assert.equal(pair.trackIndexes.length, 2);
  assert.deepEqual(pair.lanes.map((lane) => lane.lane), ['A', 'B']);
  assert.deepEqual(pair.lanes.map((lane) => lane.systems.length), [1, 1]);
  assert.deepEqual(pair.systems.map((system) => system.lane), ['A', 'B']);
  assert.ok(pair.systems[0].y < pair.systems[1].y, 'A 轨应在 B 轨上方');

  const boxA = pair.lanes[0].systems[0].measures[0];
  const boxB = pair.lanes[1].systems[0].measures[0];
  assert.equal(boxA.x, boxB.x, 'A/B 同一小节必须共用左边界');
  assert.equal(boxA.width, boxB.width, 'A/B 同一小节必须共用列宽');
  assert.equal(pair.pairHeader.rows.length, 2);
  assert.equal(pair.pairHeader.rows[0].capoLabel, 'Capo 关');
  assert.equal(pair.pairHeader.rows[1].tuning, 'Drop D');
  assert.equal(pair.metrics.tuningLabel, '');
});

test('同屏渲染：两套轨头、双车道标记、单条播放线贯穿 A/B', () => {
  const { score } = parseGpif(multitrackXml());
  const pair = layoutTabPair(score, { width: 360, showChordDiagrams: true });
  const tick = pair.lanes[0].systems[0].measures[0].tickStart + 120;
  const svg = renderTabSVG(score, pair, { playheadTick: tick });
  assert.ok(!svg.includes('NaN'));
  assert.equal((svg.match(/data-pair-track-head=/g) || []).length, 2);
  assert.equal((svg.match(/pair-lane-badge/g) || []).length, 2);
  assert.equal((svg.match(/data-role="playhead"/g) || []).length, 1);
  assert.equal((svg.match(/data-pair-action/g) || []).length, 0, '谱面不应再有可点的 M/S 热区');
});

test('同屏渲染：M/S 只画不可点状态字', () => {
  const { score } = parseGpif(multitrackXml());
  const pair = layoutTabPair(score, { width: 360, showChordDiagrams: true });
  const svg = renderTabSVG(score, pair, {
    pairMute: [true, false],
    pairSolo: [false, true]
  });
  assert.ok(!svg.includes('data-pair-action'));
  assert.equal((svg.match(/class="pair-track-state"/g) || []).length, 2);
  assert.match(svg, /data-muted="1"/);
  assert.match(svg, /data-solo="1"/);
  assert.equal((svg.match(/pair-track-state-label/g) || []).length, 2);
});

const realDual = 'I:/吉他/经典弹唱歌曲学习/难忘的一天 尾奏solo 新修指法 练习.gp';

test('真实双轨同屏：33 小节共用列宽，B 轨 capo 1 写入音频事件', {
  skip: !existsSync(realDual)
}, async () => {
  const { score } = await importGpBytes(readFileSync(realDual));
  const pair = layoutTabPair(score, { width: 360, showChordDiagrams: true });
  assert.equal(pair.pair, true);
  assert.equal(pair.measureCount, 33);
  assert.equal(pair.systems.length, 66);
  assert.deepEqual(pair.lanes.map((lane) => lane.systems.length), [33, 33]);
  for (let index = 0; index < 33; index += 1) {
    const a = pair.lanes[0].systems[index].measures[0];
    const b = pair.lanes[1].systems[index].measures[0];
    assert.equal(a.x, b.x, `第 ${index + 1} 小节 A/B 左边界`);
    assert.equal(a.width, b.width, `第 ${index + 1} 小节 A/B 列宽`);
  }
  assert.equal(pair.pairHeader.rows[1].capoLabel, 'Capo 1 品');

  for (const index of [0, 16, 32]) {
    const box = pair.lanes[0].systems[index].measures[0];
    const tick = (box.measure.start_tick || 0) + Math.round((box.tickEnd - box.tickStart) / 2);
    const pos = locateTick(score, pair, tick);
    assert.equal(pos?.measure?.index, index, `第 ${index + 1} 小节定位`);
    assert.ok(pos.x >= box.x && pos.x <= box.x + box.width, `第 ${index + 1} 小节播放线落在共享列内`);
    const svg = renderTabSVG(score, pair, { playheadTick: tick });
    const lines = [...svg.matchAll(/data-role="playhead"[^>]*x1="([\d.]+)"[^>]*y1="([\d.]+)"[^>]*x2="([\d.]+)"[^>]*y2="([\d.]+)"/g)];
    assert.equal(lines.length, 1, `第 ${index + 1} 小节只画一条播放线`);
    assert.equal(lines[0][1], lines[0][3], '播放线必须竖直');
    assert.ok(Number(lines[0][4]) - Number(lines[0][2]) > 100, '播放线应贯穿 A/B 两套谱表');
  }

  const events = buildAudioEvents(score, { click: false, notes: true, trackIndexes: [0, 1] });
  const aEvents = events.filter((event) => event.trackIndex === 0);
  const bEvents = events.filter((event) => event.trackIndex === 1);
  assert.ok(aEvents.length > 0);
  assert.equal(bEvents.length, 261);
  assert.ok(aEvents.every((event) => event.capo === 0));
  assert.ok(bEvents.every((event) => event.capo === 1));
  assert.equal(events.length, aEvents.length + bEvents.length);
});

test('真实双轨同屏：短轨尾部补空小节，A/B 仍是 33 对', {
  skip: !existsSync(realDual)
}, async () => {
  const { score } = await importGpBytes(readFileSync(realDual));
  const short = structuredClone(score);
  short.tracks[1].measures = short.tracks[1].measures.slice(0, 5);
  const pair = layoutTabPair(short, { width: 360, showChordDiagrams: true });
  assert.equal(pair.measureCount, 33);
  assert.deepEqual(pair.lanes.map((lane) => lane.systems.length), [33, 33]);
  const lastA = pair.lanes[0].systems[32].measures[0];
  const lastB = pair.lanes[1].systems[32].measures[0];
  assert.equal(lastA.x, lastB.x);
  assert.equal(lastA.width, lastB.width);
  assert.equal(lastB.measure.items.length, 0, 'B 轨第 33 小节应为空白补齐');
  const svg = renderTabSVG(short, pair);
  assert.ok(!svg.includes('NaN'));
});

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
  const measuresB = (score.tracks[1].measures || []).length;
  assert.ok(layoutB.systems.length >= 1 && layoutB.systems.length <= measuresB,
    `B 轨系统数 ${layoutB.systems.length} 应在 1–${measuresB} 之间`);
  assert.ok(layoutB.systems.every((system) => system.measures.every((box) => box.tickStart === 0
    && box.tickEnd === box.capacity)),
    'B 轨不应有任何小节被拆段（含单个 strum 密集小节）');
  assert.equal(layoutB.systems.flatMap((system) => system.measures).length, measuresB, '所有小节都要排进布局');
  assert.equal(report.used_tracks.length, 2);
  assert.equal(report.unused_tracks.length, 0);
  assert.ok(!report.message.includes('未采用'));
});
