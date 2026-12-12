// S3（`0.3.2`）：装饰音被吞 + 推弦三口径。
// 重点回归：装饰音的宿主音被 tie / legato 合并进前一个音时仍要拨一次；
// 推弦要能区分预推弦 / 推高 / 释放，滑音走指数斜坡而不是硬切。
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGpif } from '../proto/gpif.js';
import { buildNoteEvents, materializeEventForTempo } from '../proto/audio-scheduler.js';
import { createSampledNote, ensureVoiceLibrary } from '../proto/tone-lib.js';

const QUARTER = '<Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm>';

function note(id, string, fret, extra = '') {
  return `<Note id="${id}"><Properties>` +
    `<Property name="String"><String>${string}</String></Property>` +
    `<Property name="Fret"><Fret>${fret}</Fret></Property>` +
    `${extra}</Properties></Note>`;
}

const HOPO_ORIGIN = '<Property name="HopoOrigin"></Property>';

function scoreXml(notes, beats, { tempo = 90 } = {}) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>S3</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>${tempo} 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>40 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves></Track></Tracks>
<MasterBars><MasterBar><Time>4/4</Time><Bars>0</Bars></MasterBar></MasterBars>
<Bars><Bar id="0"><Voices>0</Voices></Bar></Bars>
<Voices><Voice id="0"><Beats>0 1 2 3</Beats></Voice></Voices>
<Beats>${beats}</Beats>
<Notes>${notes.join('')}</Notes>
<Rhythms>${QUARTER}</Rhythms></GPIF>`;
}

// 「空弦 → 2 品」击弦，前面挂一个同弦 0 品装饰音（对应《世外桃源.gp》第 24 小节那种写法）。
const HOPO_BEATS =
  '<Beat id="0"><Rhythm ref="0"/><Notes>100</Notes></Beat>' +
  '<Beat id="1"><GraceNotes>BeforeBeat</GraceNotes><Rhythm ref="0"/><Notes>101</Notes></Beat>' +
  '<Beat id="2"><Rhythm ref="0"/><Notes>102</Notes></Beat>' +
  '<Beat id="3"><Rhythm ref="0"/><Notes>103</Notes></Beat>';

const HOPO_NOTES = [
  note(100, 4, 0, HOPO_ORIGIN), // 空弦起音（击弦起点）
  note(101, 4, 0, HOPO_ORIGIN), // 装饰音：同弦 0 品
  note(102, 4, 2), // 主音 2 品（被合并成 hammer 目标）
  note(103, 3, 0)
];

test('S3-A10b 装饰音：宿主音被击弦合并时仍要拨一次', () => {
  const { score } = parseGpif(scoreXml(HOPO_NOTES, HOPO_BEATS, { tempo: 90 }));
  const events = buildNoteEvents(score);
  const graces = events.filter((event) => event.grace);
  assert.equal(graces.length, 1, '装饰音不应因为连音合并而消失');
  assert.equal(graces[0].string, 2);
  assert.equal(graces[0].fret, 0, '装饰音按自己的品位发声（同弦空弦）');
  // lead_ticks 60 @ 90 BPM = 83 ms，装饰音落在主音之前，而不是贴着主音。
  assert.equal(graces[0].tick, 480 - 60);
  assert.ok(graces[0].durationSeconds >= 0.18, '装饰音时长仍走 BPM 档，不退回 cut 的 0.12 s');
  // 主音本身被并进 hammer，不再单独拨弦；事件里只保留起音的连音轨迹。
  const host = events.find((event) => event.tick === 480 && event.string === 2);
  assert.equal(host, undefined, '主音作为 hammer 目标不应二次拨弦');
  const origin = events.find((event) => event.tick === 0 && event.string === 2);
  assert.equal(origin.legato, true);
  assert.equal(origin.bends.at(-1).midi, graces[0].midi + 2, '击弦目标仍是主音的 2 品');
});

test('S3-A10b 装饰音：不带连音的宿主音仍然只发一条装饰音', () => {
  const beats =
    '<Beat id="0"><GraceNotes>BeforeBeat</GraceNotes><Rhythm ref="0"/><Notes>100</Notes></Beat>' +
    '<Beat id="1"><Rhythm ref="0"/><Notes>101</Notes></Beat>' +
    '<Beat id="2"><Rhythm ref="0"/><Notes>102</Notes></Beat>' +
    '<Beat id="3"><Rhythm ref="0"/><Notes>103</Notes></Beat>';
  const { score } = parseGpif(scoreXml([
    note(100, 4, 5),
    note(101, 4, 7, HOPO_ORIGIN),
    note(102, 3, 0),
    note(103, 3, 2)
  ], beats, { tempo: 90 }));
  const events = buildNoteEvents(score);
  assert.equal(events.filter((event) => event.grace).length, 1, '有连音链也不能重复生成装饰音');
  assert.ok(
    events.findIndex((event) => event.grace) < events.findIndex((event) => event.tick === 480 && !event.grace),
    '装饰音排在主音之前'
  );
});

test('S3-A10b 装饰音：多条弦同时带装饰音时全部保留', () => {
  const beats =
    '<Beat id="0"><Rhythm ref="0"/><Notes>100</Notes></Beat>' +
    '<Beat id="1"><GraceNotes>BeforeBeat</GraceNotes><Rhythm ref="0"/><Notes>101 102</Notes></Beat>' +
    '<Beat id="2"><Rhythm ref="0"/><Notes>103 104</Notes></Beat>' +
    '<Beat id="3"><Rhythm ref="0"/><Notes>105</Notes></Beat>';
  const { score } = parseGpif(scoreXml([
    note(100, 4, 0, HOPO_ORIGIN),
    note(101, 4, 0, HOPO_ORIGIN),
    note(102, 3, 0, HOPO_ORIGIN),
    note(103, 4, 2),
    note(104, 3, 2),
    note(105, 5, 0)
  ], beats, { tempo: 90 }));
  const graces = buildNoteEvents(score).filter((event) => event.grace);
  assert.equal(graces.length, 2, '两条弦的装饰音都要响');
  assert.deepEqual(graces.map((event) => event.string).sort(), [2, 3]);
  assert.ok(graces.every((event) => event.tick === 480 - 60));
});

// ---------------------------------------------------------------------------
// S3-A1 推弦：预推弦 / 推高 / 释放三种口径
// ---------------------------------------------------------------------------

function bendXml(points) {
  const body = points
    .map(([offset, value]) => '<BendPoint><BendOffset>' + offset + '</BendOffset><BendValue>' + value + '</BendValue></BendPoint>')
    .join('');
  return '<Property name="Bend"><Bend>' + body + '</Bend></Property>';
}

function bendEvents(points, { tempo = 90 } = {}) {
  const beats = '<Beat id="0"><Rhythm ref="0"/><Notes>100</Notes></Beat>';
  const { score } = parseGpif(scoreXml([note(100, 3, 5, bendXml(points))], beats, { tempo }));
  return buildNoteEvents(score);
}

function param(initial = 1) {
  return {
    value: initial,
    calls: [],
    setValueAtTime(value, time) { this.calls.push(['set', value, time]); this.value = value; },
    linearRampToValueAtTime(value, time) { this.calls.push(['lin', value, time]); this.value = value; },
    exponentialRampToValueAtTime(value, time) { this.calls.push(['exp', value, time]); this.value = value; },
    setTargetAtTime(value, time, constant) { this.calls.push(['target', value, time, constant]); },
    cancelScheduledValues(time) { this.calls.push(['cancel', time]); }
  };
}

function fakeContext(sampleRate = 48000) {
  const made = { gains: [], sources: [], filters: [], oscillators: [] };
  const ctx = {
    sampleRate,
    currentTime: 0,
    destination: { name: 'destination' },
    made,
    createBuffer(channels, length, rate) {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return {
        numberOfChannels: channels,
        length,
        sampleRate: rate,
        duration: length / rate,
        getChannelData: (index) => data[index]
      };
    },
    createBufferSource() {
      const node = {
        buffer: null,
        loop: false,
        loopStart: 0,
        loopEnd: 0,
        startArgs: null,
        playbackRate: param(1),
        detune: param(0),
        connect() {},
        start(when, offset) { node.startArgs = [when, offset ?? 0]; },
        stop() {},
        addEventListener() {}
      };
      made.sources.push(node);
      return node;
    },
    createGain() {
      const node = { gain: param(1), connect() {} };
      made.gains.push(node);
      return node;
    },
    createOscillator() {
      const node = {
        type: 'sine',
        frequency: param(440),
        detune: param(0),
        startArgs: null,
        stopArgs: null,
        connect() {},
        start(when) { node.startArgs = when; },
        stop(when) { node.stopArgs = when; }
      };
      made.oscillators.push(node);
      return node;
    },
    createBiquadFilter() {
      const node = { type: '', frequency: param(350), Q: param(1), connect() {} };
      made.filters.push(node);
      return node;
    }
  };
  return ctx;
}

test('S3-A1 推弦：推高是 120–200 ms 的指数 glide，起点带拨片噪声', () => {
  const events = bendEvents([[0, 0], [30, 4], [60, 4]]);
  assert.equal(events.length, 1);
  const bend = events[0].bends[0];
  assert.equal(bend.kind, 'bend');
  assert.equal(bend.mode, 'glide');
  assert.ok(bend.glideSeconds >= 0.12 && bend.glideSeconds <= 0.2, 'glide ' + bend.glideSeconds);
  assert.equal(bend.touch, 'bend', '推高起点要补一记拨片噪声');
  assert.equal(bend.midi, events[0].midi + 2);

  const runtime = materializeEventForTempo(events[0], 90);
  assert.ok(
    runtime.bends[0].glideSeconds >= 0.12 && runtime.bends[0].glideSeconds <= 0.2,
    '循环换 tempo 后 glide 仍在窗口内'
  );

  const ctx = fakeContext();
  const library = ensureVoiceLibrary(ctx, 'acoustic');
  assert.ok(createSampledNote(ctx, library, {
    at: 0,
    midi: events[0].midi,
    seconds: 1.2,
    bends: runtime.bends
  }));
  const main = ctx.made.sources[0];
  const ramp = main.playbackRate.calls.find((call) => call[0] === 'exp');
  assert.ok(ramp, '推高要用指数斜坡，不能是硬切');
  const rampSpan = ramp[2] - runtime.bends[0].atSeconds;
  assert.ok(rampSpan > 0.12 && rampSpan < 0.21, '斜坡时长 ' + rampSpan);
  assert.equal(ctx.made.sources.length, 2, '主音 + 一记拨片噪声');
  assert.ok(ctx.made.filters.some((filter) => filter.frequency.calls.some((call) => call[1] === 1100)));
});

test('S3-A1 推弦：预推弦起音就在目标音高，没有向上的滑音', () => {
  const events = bendEvents([[0, 4], [60, 4]]);
  const bend = events[0].bends[0];
  assert.equal(bend.kind, 'prebend');
  assert.equal(bend.mode, 'step');
  assert.equal(bend.glideSeconds, 0);
  assert.equal(bend.touch, '', '预推弦本身就是一次正常拨弦，不补噪声');
  assert.equal(materializeEventForTempo(events[0], 90).bends[0].glideSeconds, 0);

  const ctx = fakeContext();
  const library = ensureVoiceLibrary(ctx, 'acoustic');
  const runtime = materializeEventForTempo(events[0], 90);
  createSampledNote(ctx, library, { at: 0, midi: events[0].midi, seconds: 1.2, bends: runtime.bends });
  const main = ctx.made.sources[0];
  assert.equal(main.playbackRate.calls.filter((call) => call[0] === 'exp').length, 0, '预推弦不能有滑音');
  // 起音就按目标音高播放：最后一次 set 的 rate 是 +2 半音。
  const sets = main.playbackRate.calls.filter((call) => call[0] === 'set');
  const last = sets[sets.length - 1][1];
  const first = sets[0][1];
  assert.ok(Math.abs(last / first - Math.pow(2, 2 / 12)) < 1e-6, '起音 rate 已经是目标音高');
  assert.equal(ctx.made.sources.length, 1, '预推弦不额外发声');
});

test('S3-A1 推弦：释放回落 80–150 ms，音量同步下行', () => {
  const events = bendEvents([[0, 4], [30, 4], [45, 0]]);
  const release = events[0].bends.find((bend) => bend.kind === 'release');
  assert.ok(release, '必须有释放段');
  assert.ok(release.glideSeconds >= 0.1 && release.glideSeconds <= 0.18, '释放 ' + release.glideSeconds);
  const runtime = materializeEventForTempo(events[0], 90);
  assert.ok(runtime.bends.find((bend) => bend.kind === 'release').glideSeconds >= 0.1);

  const ctx = fakeContext();
  const library = ensureVoiceLibrary(ctx, 'acoustic');
  createSampledNote(ctx, library, { at: 0, midi: events[0].midi, seconds: 1.2, bends: runtime.bends });
  const duck = ctx.made.gains.find((node) => node.gain.calls.some((call) => call[0] === 'lin' && Math.abs(call[1] - 0.72) < 1e-9));
  assert.ok(duck, '释放段要有一级 gain 把音量压下去');
});

// ---------------------------------------------------------------------------
// S3-A2 揉弦：延迟起振 / 5–6 Hz / 35–50 音分 / 逐周期漂移 / 音量同步 / 推弦优先
// ---------------------------------------------------------------------------

test('S3-A2 揉弦：150 ms 后起振，速率 5–6 Hz，深度 35–50 音分', () => {
  const ctx = fakeContext();
  const library = ensureVoiceLibrary(ctx, 'acoustic');
  assert.ok(createSampledNote(ctx, library, {
    at: 0,
    midi: 62,
    seconds: 1.8,
    sustain: true,
    vibrato: { rate_hz: 5.5, depth_cents: 40 }
  }), '长音应当挂上揉弦');

  // 主 LFO + 慢速漫游各一条振荡器
  assert.equal(ctx.made.oscillators.length, 2, '揉弦要有主 LFO 与漫游 LFO');
  const [lfo] = ctx.made.oscillators;
  const rate = lfo.frequency.calls.find((call) => call[0] === 'set')[1];
  assert.ok(rate >= 5 && rate <= 6, '速率应在 5–6 Hz，实际 ' + rate);
  assert.ok(
    lfo.frequency.calls.filter((call) => call[0] === 'lin').length >= 3,
    '逐周期速率漂移：至少要排几段频率斜坡，不能是一条死线'
  );

  const depthGain = ctx.made.gains.find((node) =>
    node.gain.calls.some((call) => call[0] === 'lin' && call[1] >= 35 && call[1] <= 50)
  );
  assert.ok(depthGain, '深度要落在 35–50 音分');
  const firstAt = depthGain.gain.calls.find((call) => call[0] === 'set')[2];
  assert.ok(Math.abs(firstAt - 0.15) < 1e-6, '起振时间应是 150 ms，实际 ' + firstAt);
  const reach = depthGain.gain.calls.find((call) => call[0] === 'lin' && call[1] >= 35);
  assert.ok(Math.abs(reach[2] - 0.27) < 1e-6, '120 ms 渐入：0.15 + 0.12 = 0.27');
  assert.equal(
    depthGain.gain.calls.filter((call) => call[0] === 'exp').length,
    0,
    '渐入不能用指数斜坡：从 0.0001 涨到 40 会在最后 20 ms 猛跳 31 音分，听起来就是「呲」'
  );
  // 从零相位起步：LFO 必须在起振点对齐，不能提前半截进来。
  assert.ok(Math.abs(lfo.startArgs - 0.15) < 1e-6, 'LFO 从起振点零相位起步，实际 ' + lfo.startArgs);
});

test('S3-A2 揉弦：音量同步起伏走独立一级 gain，不动音符包络', () => {
  const ctx = fakeContext();
  const library = ensureVoiceLibrary(ctx, 'acoustic');
  createSampledNote(ctx, library, { at: 0, midi: 62, seconds: 1.8, sustain: true, vibrato: { rate_hz: 5.5, depth_cents: 40 } });
  const vol = ctx.made.gains.find((node) =>
    node.gain.calls.some((call) => call[0] === 'lin' && Math.abs(call[1] - 0.16) < 1e-9)
  );
  assert.ok(vol, '±1.5 dB 的音量起伏要有自己的一级 gain（约 0.16 线性幅度）');
  const base = vol.gain.calls.find((call) => call[0] === 'set');
  assert.ok(Math.abs(base[2] - 0.15) < 1e-6, '音量起伏和音高起伏同时起振（150 ms）');
  const reach = vol.gain.calls.find((call) => call[0] === 'lin');
  assert.ok(Math.abs(reach[1] - 0.16) < 1e-9 && Math.abs(reach[2] - 0.27) < 1e-6, '渐入 120 ms 后到 0.16');
  // 音符包络（out.gain）不能被揉弦动过：它仍然只做衰减与释放。
  const outCalls = ctx.made.gains[0].gain.calls;
  assert.equal(
    outCalls.filter((call) => Math.abs(call[1] - 0.16) < 1e-9).length,
    0,
    '揉弦不能写进音符包络'
  );
});

test('S3-A2 揉弦：与推弦同音时推弦优先，揉弦在推弦落定之后才起振', () => {
  const ctx = fakeContext();
  const library = ensureVoiceLibrary(ctx, 'acoustic');
  createSampledNote(ctx, library, {
    at: 0,
    midi: 62,
    seconds: 1.8,
    sustain: true,
    vibrato: { rate_hz: 5.5, depth_cents: 40 },
    bends: [{ atSeconds: 0.1, midi: 64, kind: 'bend', mode: 'glide', glideSeconds: 0.18, touch: 'bend' }]
  });
  // 推弦 0.10 起推、0.18 滑完 → 0.28 落定 → 揉弦 0.34 起振（LFO 相位可能提前不到一个周期）。
  const depthGain = ctx.made.gains.find((node) =>
    node.gain.calls.some((call) => call[0] === 'lin' && call[1] >= 35 && call[1] <= 50)
  );
  const onset = depthGain.gain.calls.find((call) => call[0] === 'set')[2];
  assert.ok(Math.abs(onset - 0.34) < 1e-6, '揉弦起振 ' + onset);
  const lfo = ctx.made.oscillators[0];
  assert.ok(Math.abs(lfo.startArgs - 0.34) < 1e-6, 'LFO 在推弦落定后零相位起步，实际 ' + lfo.startArgs);
});

test('S3-A2 揉弦：太短的音符不硬塞揉弦', () => {
  const ctx = fakeContext();
  const library = ensureVoiceLibrary(ctx, 'acoustic');
  createSampledNote(ctx, library, { at: 0, midi: 62, seconds: 0.2, vibrato: { rate_hz: 5.5, depth_cents: 40 } });
  assert.equal(ctx.made.oscillators.length, 0, '0.2 s 的音符放不下「延迟 + 渐入 + 一个半周期」');
});

// ---------------------------------------------------------------------------
// S3-A12 非延音音包络：满电平保持到收尾段，只在末端收
// ---------------------------------------------------------------------------

test('S3-A12 非延音音默认平直包络：中点不掉到 −40 dB', () => {
  const seconds = 0.667;
  const release = Math.min(0.25, Math.max(0.06, seconds * 0.28));
  const releaseStart = seconds - release;
  const ctx = fakeContext();
  const library = ensureVoiceLibrary(ctx, 'acoustic');
  createSampledNote(ctx, library, { at: 0, midi: 62, seconds });

  const outGain = ctx.made.gains[0].gain;
  const sets = outGain.calls.filter((call) => call[0] === 'set');
  assert.equal(sets.length, 2, '平直包络：起音一次 + 收尾段起点一次');
  assert.equal(sets[1][1], 1, '收尾段之前仍保持满电平');
  assert.ok(Math.abs(sets[1][2] - releaseStart) < 1e-9, '保持到 releaseStart = ' + releaseStart);
  // 全程只有末端那一条收尾斜坡，没有「铺满音符时长」的衰减。
  const ramps = outGain.calls.filter((call) => call[0] === 'exp');
  assert.equal(ramps.length, 1);
  assert.equal(ramps[0][2], seconds, '收尾斜坡落在音符末尾');
});

test('S3-A12 老包络仍可在试听台复现（对照用）', () => {
  const ctx = fakeContext();
  const library = ensureVoiceLibrary(ctx, 'acoustic');
  createSampledNote(ctx, library, { at: 0, midi: 62, seconds: 0.667, flatEnvelope: false });
  const sets = ctx.made.gains[0].gain.calls.filter((call) => call[0] === 'set');
  assert.equal(sets.length, 1, '老包络只有起音一次写值，后面一条指数斜坡铺到结束');
});
