// L0 总线参数 + A7a 音符时长：这两项一起落，S1 才能同时验「长音能响完」和「长音叠加不炸」。

import test from 'node:test';
import assert from 'node:assert/strict';
import { buildNoteEvents } from '../proto/audio-scheduler.js';
import { BUS_DEFAULTS, softClipCurve } from '../proto/audio-bus.js';

function scoreOf(measures, tempo = 60) {
  return {
    metadata: { tempo_bpm: tempo, time_signature: { numerator: 4, denominator: 4 } },
    tracks: [{ tuning: { strings: [64, 59, 55, 50, 45, 40] }, measures }]
  };
}

function note(tick, string, fret, duration = 480, extra = {}) {
  return { tick, duration, kind: { note: { string, fret: { fret, ...extra } } }, modifiers: [] };
}

test('A7a：非延音音不再被 0.5 s 截断，全音符按自身时值发声', () => {
  const score = scoreOf([{ index: 0, start_tick: 0, capacity: 1920, items: [note(0, 1, 0, 1920)] }]);
  const [event] = buildNoteEvents(score, { trackIndex: 0 });
  assert.ok(event, '应生成一个音符事件');
  assert.equal(event.sustain, undefined);
  assert.ok(event.durationSeconds > 3.9, `60 bpm 全音符应约 4 s，实际 ${event.durationSeconds}`);
});

test('A7a：同一根弦的下一音会截断前一个音', () => {
  const score = scoreOf([{
    index: 0,
    start_tick: 0,
    capacity: 1920,
    items: [note(0, 6, 0, 1920), note(960, 6, 3, 480)]
  }]);
  const events = buildNoteEvents(score, { trackIndex: 0 });
  const first = events.find((event) => event.string === 6 && event.tick === 0);
  assert.ok(first, '应有第一个音');
  assert.ok(Math.abs(first.durationSeconds - 2) < 1e-6, `应截到 2 s，实际 ${first.durationSeconds}`);
});

test('A7a：跨不过小节末', () => {
  const score = scoreOf([{ index: 0, start_tick: 0, capacity: 480, items: [note(0, 2, 5, 1920)] }]);
  const [event] = buildNoteEvents(score, { trackIndex: 0 });
  assert.ok(Math.abs(event.durationSeconds - 1) < 1e-6, `应截到本小节末 1 s，实际 ${event.durationSeconds}`);
});

test('A7a：cut 与 palm mute 的短促上限保留', () => {
  const cutScore = scoreOf([{ index: 0, start_tick: 0, capacity: 1920, items: [{ ...note(0, 3, 5, 960), modifiers: [{ cut: true }] }] }]);
  const [cutEvent] = buildNoteEvents(cutScore, { trackIndex: 0 });
  assert.equal(cutEvent.durationSeconds, 0.12);

  const palmScore = scoreOf([{ index: 0, start_tick: 0, capacity: 1920, items: [note(0, 3, 5, 960, { palm_muted: true })] }]);
  const [palmEvent] = buildNoteEvents(palmScore, { trackIndex: 0 });
  assert.equal(palmEvent.durationSeconds, 0.18);
});

test('A7a：延音音保留 8 s 绝对上限', () => {
  const score = scoreOf([
    { index: 0, start_tick: 0, capacity: 1920, items: [note(0, 6, 0, 1920)] },
    { index: 1, start_tick: 1920, capacity: 1920, items: [{ tick: 0, duration: 1920, kind: { tie: { from_tick: 0, string: 6 } }, modifiers: [] }] },
    { index: 2, start_tick: 3840, capacity: 1920, items: [{ tick: 0, duration: 1920, kind: { tie: { from_tick: 0, string: 6 } }, modifiers: [] }] },
    { index: 3, start_tick: 5760, capacity: 1920, items: [{ tick: 0, duration: 1920, kind: { tie: { from_tick: 0, string: 6 } }, modifiers: [] }] }
  ]);
  const events = buildNoteEvents(score, { trackIndex: 0 });
  assert.equal(events.length, 1, 'tie 链只应有一次拨弦');
  assert.ok(events[0].durationSeconds <= 8 + 1e-6, `不得超过 8 s，实际 ${events[0].durationSeconds}`);
});

test('L0：软削波曲线单调、上限封在 −1 dBFS', () => {
  const curve = softClipCurve(1024);
  let previous = -Infinity;
  for (let index = 0; index < curve.length; index += 1) {
    assert.ok(curve[index] >= previous, `曲线必须单调递增，第 ${index} 点掉头`);
    previous = curve[index];
  }
  const ceiling = BUS_DEFAULTS.softClip.ceiling;
  assert.ok(Math.abs(curve[curve.length - 1] - ceiling) < 1e-6, '末端应等于 ceiling');
  assert.ok(Math.abs(curve[0] + ceiling) < 1e-6, '起点应对称');
  assert.ok(20 * Math.log10(ceiling) <= -1, '−3 dBFS 以上软膝后最终不超过 −1 dBFS');
  // 线性区（knee 以下）斜率接近 1，避免干净信号被压：x = 0.5 时约为 0.5 × 整体缩放。
  const knee = BUS_DEFAULTS.softClip.knee;
  const scale = ceiling / (knee + (1 - knee) * Math.tanh(1));
  const linear = curve[Math.round(curve.length * (0.5 + 1) / 2) - 1];
  assert.ok(Math.abs(linear - 0.5 * scale) < 0.02, `线性区应约为 ${(0.5 * scale).toFixed(3)}，实际 ${linear.toFixed(3)}`);
});
// ---- 总线拓扑：用最小 AudioContext 替身验证接线与参数（不依赖浏览器） ----
function fakeContext({ withConvolver = true } = {}) {
  const node = (name, extra = {}) => ({
    name,
    outputs: [],
    connect(target) { this.outputs.push(target); return target; },
    ...extra
  });
  const param = (value = 0) => ({ value, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime(v) { this.value = v; }, exponentialRampToValueAtTime(v) { this.value = v; }, cancelScheduledValues() {} });
  const context = {
    sampleRate: 48000,
    destination: node('destination'),
    createGain: () => node('gain', { gain: param(0) }),
    createDynamicsCompressor: () => node('compressor', { threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }),
    createWaveShaper: () => node('shaper', { curve: null, oversample: 'none' }),
    createBuffer: (channels, length, rate) => ({
      numberOfChannels: channels,
      length,
      sampleRate: rate,
      data: Array.from({ length: channels }, () => new Float32Array(length)),
      getChannelData(index) { return this.data[index]; }
    })
  };
  if (withConvolver) context.createConvolver = () => node('convolver', { buffer: null, normalize: true });
  return context;
}

test('L0：总线用软膝压缩 + 85/15 干湿 + 软削波，click 走压缩器入口', async () => {
  const { createAudioBus, BUS_DEFAULTS } = await import('../proto/audio-bus.js');
  const context = fakeContext();
  const bus = createAudioBus(context, { volume: 2.25 });

  assert.equal(bus.noteBus.gain.value, 2.25);
  assert.equal(bus.dryGain.gain.value, BUS_DEFAULTS.dry);
  assert.equal(bus.wetGain.gain.value, BUS_DEFAULTS.wet);
  assert.equal(bus.limiter.threshold.value, -12);
  assert.equal(bus.limiter.knee.value, 6);
  assert.equal(bus.limiter.ratio.value, 4);
  assert.equal(bus.limiter.attack.value, 0.003);
  assert.equal(bus.limiter.release.value, 0.12);
  assert.equal(bus.shaper.oversample, '4x');
  assert.ok(bus.shaper.curve.length > 64);
  assert.equal(bus.input, bus.limiter, 'click 应接压缩器入口，绕开 noteBus 与混响');

  assert.deepEqual(bus.noteBus.outputs.map((n) => n.name), ['gain', 'gain'], 'noteBus 应同时接干路与湿路');
  assert.deepEqual(bus.dryGain.outputs.map((n) => n.name), ['compressor']);
  assert.deepEqual(bus.limiter.outputs.map((n) => n.name), ['shaper']);
  assert.deepEqual(bus.shaper.outputs.map((n) => n.name), ['destination']);
  assert.deepEqual(bus.wetGain.outputs.map((n) => n.name), ['convolver']);
  assert.deepEqual(bus.reverb.outputs.map((n) => n.name), ['compressor'], '湿声也要过限幅');

  assert.equal(bus.reverb.buffer.numberOfChannels, 2);
  assert.equal(bus.reverb.buffer.length, Math.round(0.9 * 48000));
  assert.equal(bus.reverb.normalize, false);
});

test('L0：拿不到 ConvolverNode 时降级为纯干声，不抛错', async () => {
  const { createAudioBus } = await import('../proto/audio-bus.js');
  const context = fakeContext({ withConvolver: false });
  const bus = createAudioBus(context, {});
  assert.equal(bus.reverb, null);
  assert.equal(bus.wetGain, null);
  assert.deepEqual(bus.noteBus.outputs.map((n) => n.name), ['gain']);
});
