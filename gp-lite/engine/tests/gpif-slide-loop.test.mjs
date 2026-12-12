// M8：Slide Flags 滑入 / 滑出、循环起点落在 tie 目标、变速后长音与 bend 重算。

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { parseGpif, importGpBytes } from '../proto/gpif.js';
import { buildNoteEvents, buildAudioEvents, AudioScheduler, materializeEventForTempo } from '../proto/audio-scheduler.js';
import { buildPlayPlan } from '../proto/play-plan.js';
import { createToneNote } from '../proto/tone-voices.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

function noteXml(id, string, fret, flags = null) {
  const slide = flags == null ? '' : `<Property name="Slide"><Flags>${flags}</Flags></Property>`;
  return `<Note id="${id}"><Properties><Property name="String"><String>${string}</String></Property><Property name="Fret"><Fret>${fret}</Fret></Property>${slide}</Properties></Note>`;
}

// 6 个独立小节的 Slide Flags：16/32 只滑入，1/4/2/17 各有一个目标音。
function slideXml({ extra = false } = {}) {
  const specs = [
    { string: 0, fret: 5, flags: 16 },
    { string: 1, fret: 5, flags: 32 },
    { string: 2, fret: 5, flags: 1, target: 9 },
    { string: 3, fret: 5, flags: 4, target: 9 },
    { string: 4, fret: 5, flags: 2, target: 7 },
    { string: 5, fret: 5, flags: 17, target: 9 }
  ];
  if (extra) {
    specs.push(
      { string: 0, fret: 5, flags: 8, target: 9 },
      { string: 1, fret: 5, flags: 64, target: 7 },
      { string: 2, fret: 5, flags: 128, target: 7 }
    );
  }
  const masterBars = [];
  const bars = [];
  const voices = [];
  const beats = [];
  const notes = [];
  specs.forEach((spec, i) => {
    masterBars.push(`<MasterBar><Time>4/4</Time><Bars>${i}</Bars></MasterBar>`);
    bars.push(`<Bar id="${i}"><Voices>${i}</Voices></Bar>`);
    voices.push(`<Voice id="${i}"><Beats>${i * 2} ${i * 2 + 1}</Beats></Voice>`);
    beats.push(`<Beat id="${i * 2}"><Rhythm ref="0"/><Notes>${i * 2}</Notes></Beat>`);
    beats.push(`<Beat id="${i * 2 + 1}"><Rhythm ref="0"/><Notes>${i * 2 + 1}</Notes></Beat>`);
    notes.push(noteXml(i * 2, spec.string, spec.fret, spec.flags));
    notes.push(noteXml(i * 2 + 1, spec.string, spec.target ?? spec.fret));
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>Slide M8</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>120 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>38 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves>
</Track></Tracks>
<MasterBars>${masterBars.join('')}</MasterBars>
<Bars>${bars.join('')}</Bars>
<Voices>${voices.join('')}</Voices>
<Beats>${beats.join('')}</Beats>
<Notes>${notes.join('')}</Notes>
<Rhythms><Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm></Rhythms></GPIF>`;
}

function scoreOf(measures, tempo = 100) {
  return {
    metadata: { tempo_bpm: tempo, time_signature: { numerator: 4, denominator: 4 } },
    tracks: [{ tuning: { strings: [64, 59, 55, 50, 45, 40] }, measures }]
  };
}

function note(tick, string, fret, duration = 1920) {
  return { tick, duration, kind: { note: { string, fret: { fret } } }, modifiers: [] };
}

function tieItem(tick, fromTick, string, duration = 1920) {
  return { tick, duration, kind: { tie: { from_tick: fromTick, string } }, modifiers: [] };
}

test('Slide Flags：16/32 只滑入，1/4/2/17 按位映射滑出', () => {
  const { score, report } = parseGpif(slideXml());
  assert.ok(score);
  const modifiers = score.tracks[0].measures.map((measure) => measure.items[0].modifiers);
  assert.equal(modifiers[0].find((m) => m.slideIn)?.slideIn.direction, 'below');
  assert.equal(modifiers[1].find((m) => m.slideIn)?.slideIn.direction, 'above');
  assert.equal(modifiers[0].some((m) => m.slide), false, '16 不应被当成滑出');
  assert.equal(modifiers[1].some((m) => m.slide), false, '32 不应被当成滑出');

  assert.equal(modifiers[2].find((m) => m.slide)?.slide.kind, 'shift');
  assert.equal(modifiers[3].find((m) => m.slide)?.slide.kind, 'outDown');
  assert.equal(modifiers[3].find((m) => m.slide)?.slide.direction, 'Down', 'Flags 4 的方向不随目标音高改变');
  assert.equal(modifiers[4].find((m) => m.slide)?.slide.kind, 'legato');

  const both = modifiers[5];
  assert.equal(both.find((m) => m.slideIn)?.slideIn.direction, 'below');
  assert.equal(both.find((m) => m.slide)?.slide.kind, 'shift');

  assert.equal(report.mapped.find((item) => item.key === 'slideIn')?.count, 3);
  assert.equal(report.mapped.find((item) => item.key === 'slide')?.count, 4);
  assert.equal(report.degraded.find((item) => item.key === 'technique_target')?.count || 0, 0);
});

test('Slide Flags：8/64/128 映射上滑、拨片下滑、拨片上滑', () => {
  const { score, report } = parseGpif(slideXml({ extra: true }));
  const modifiers = score.tracks[0].measures.map((measure) => measure.items[0].modifiers);
  assert.equal(modifiers[6].find((m) => m.slide)?.slide.kind, 'outUp');
  assert.equal(modifiers[6].find((m) => m.slide)?.slide.direction, 'Up');
  assert.equal(modifiers[7].find((m) => m.slide)?.slide.kind, 'pickDown');
  assert.equal(modifiers[8].find((m) => m.slide)?.slide.kind, 'pickUp');
  assert.equal(report.mapped.find((item) => item.key === 'slide').count, 7);
});

test('滑入 / 滑出有独立谱面标记，跨小节不产生 NaN', () => {
  const { score } = parseGpif(slideXml());
  const svg = renderTabSVG(score, layoutTab(score, { width: 720 }));
  assert.ok(!svg.includes('NaN'));
  assert.equal((svg.match(/class="slide-in-mark"/g) || []).length, 3);
  assert.equal((svg.match(/class="slide-out-mark"/g) || []).length, 4);
});

test('循环从 tie 目标起播：目标音重新起音，不从循环外静默', () => {
  const score = scoreOf([
    {
      index: 0,
      start_tick: 0,
      capacity: 1920,
      items: [note(0, 6, 5), tieItem(1920, 0, 6)]
    },
    {
      index: 1,
      start_tick: 1920,
      capacity: 1920,
      items: [note(0, 6, 5)]
    }
  ]);
  const plan = buildPlayPlan(score);
  const plain = buildAudioEvents(score, { click: false, notes: true, playPlan: plan });
  assert.equal(plain.some((event) => event.tick === 1920), false);

  const loopHead = buildAudioEvents(score, {
    click: false,
    notes: true,
    playPlan: plan,
    loopStartScoreTick: 1920
  });
  const target = loopHead.find((event) => event.tick === 1920);
  assert.ok(target, '循环起点应有独立起音事件');
  assert.equal(target.midi, 45);
  assert.equal(target.role, 'note');
});

test('变速后长音与 bend 按当前 tempo 重算', () => {
  const calls = [];
  const ctx = { currentTime: 0 };
  const scheduler = new AudioScheduler({
    context: ctx,
    events: [{
      tick: 0,
      duration: 960,
      role: 'note',
      midi: 45,
      sustain: true,
      bends: [{ targetTicks: 480, gapTicks: 480, mode: 'glide', atSeconds: 0.25, glideSeconds: 0.025, midi: 47 }]
    }],
    tempo: 240,
    scheduleAheadMs: 0,
    loop: { startTick: 0, endTick: 960 },
    createNote: (at, event) => {
      calls.push(event);
      return { stop() {} };
    }
  });
  scheduler.startAt(0, 0);
  scheduler.setTempoForNextLoop(120);
  scheduler.pump(0.5);

  assert.equal(calls.length, 2);
  assert.ok(Math.abs(calls[0].durationSeconds - 0.5) < 1e-6, `first duration=${calls[0].durationSeconds}`);
  // S4-A8：glide = 间隙 × 75%（夹 50–260ms）。240 BPM 下间隙 0.25s → glide 0.1875s、起点 0.0625s。
  assert.ok(Math.abs(calls[0].bends[0].atSeconds - 0.0625) < 1e-6, `first bend=${calls[0].bends[0].atSeconds}`);
  assert.ok(Math.abs(calls[0].bends[0].glideSeconds - 0.1875) < 1e-6, `first glide=${calls[0].bends[0].glideSeconds}`);
  assert.ok(Math.abs(calls[1].durationSeconds - 1) < 1e-6, `second duration=${calls[1].durationSeconds}`);
  // 120 BPM 下间隙 0.5s → glide 撞上限 0.26s、起点 0.24s。
  assert.ok(Math.abs(calls[1].bends[0].atSeconds - 0.24) < 1e-6, `second bend=${calls[1].bends[0].atSeconds}`);
  assert.ok(Math.abs(calls[1].bends[0].glideSeconds - 0.26) < 1e-6, `second glide=${calls[1].bends[0].glideSeconds}`);
  scheduler.stop();
});

test('materializeEventForTempo 对长音在循环边界截断，避免跨遍叠音', () => {
  const event = { tick: 900, duration: 480, role: 'note', midi: 45, sustain: true, bends: [] };
  const runtime = materializeEventForTempo(event, 120, { loopEndTick: 960 });
  assert.ok(runtime.durationSeconds <= 0.0625 + 1e-6);
});

test('createToneNote 滑入：起音先低于目标，再滑到目标频率', () => {
  const calls = [];
  const context = toneContext(calls);
  createToneNote(context, 'tri', {
    at: 0,
    midi: 45,
    seconds: 1,
    destination: {},
    slideIn: { direction: 'below' }
  });
  const sets = calls.filter((call) => call.kind === 'set');
  const ramps = calls.filter((call) => call.kind === 'ramp');
  assert.ok(sets.some((call) => call.value < 110), '起音应先低于 A2');
  assert.ok(ramps.some((call) => Math.abs(call.value - 110) < 0.1), '应滑到 A2');
});

test('真实滑音样本：难忘的一天包含 Slide Flags 16 滑入', {
  skip: !existsSync('I:/吉他/经典弹唱歌曲学习/难忘的一天 尾奏solo 原速.gp')
}, async () => {
  const result = await importGpBytes(readFileSync('I:/吉他/经典弹唱歌曲学习/难忘的一天 尾奏solo 原速.gp'));
  const slideInCount = result.report.mapped.find((item) => item.key === 'slideIn')?.count || 0;
  assert.equal(slideInCount, 6);
  assert.ok(result.report.mapped.find((item) => item.key === 'slide')?.count > 0);
  const events = buildNoteEvents(result.score);
  assert.ok(events.length > 0);
});

function toneContext(calls) {
  const param = (name) => ({
    value: 0,
    setValueAtTime(value, time) {
      if (name === 'freq') calls.push({ kind: 'set', value, time });
    },
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime(value, time) {
      if (name === 'freq') calls.push({ kind: 'ramp', value, time });
    },
    cancelScheduledValues() {}
  });
  return {
    currentTime: 0,
    sampleRate: 44100,
    destination: {},
    createGain: () => ({ gain: param('gain'), connect() {} }),
    createOscillator: () => ({
      type: 'sine',
      frequency: param('freq'),
      detune: param('detune'),
      connect() {},
      start() {},
      stop() {},
      addEventListener() {}
    }),
    createBiquadFilter: () => ({
      type: 'lowpass',
      frequency: param('filter'),
      Q: param('q'),
      connect() {}
    })
  };
}
