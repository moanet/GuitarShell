// GP 技巧发声：tie 只延长、h/p 改音高、slide 连续滑音；目标音不重复拨弦。

import test from 'node:test';
import assert from 'node:assert/strict';
import { buildNoteEvents } from '../proto/audio-scheduler.js';
import { createToneNote } from '../proto/tone-voices.js';

function scoreOf(measures, tempo = 100) {
  return {
    metadata: { tempo_bpm: tempo, time_signature: { numerator: 4, denominator: 4 } },
    tracks: [{ tuning: { strings: [64, 59, 55, 50, 45, 40] }, measures }]
  };
}

function note(tick, string, fret, duration = 480, modifiers = []) {
  return { tick, duration, kind: { note: { string, fret: { fret } } }, modifiers };
}

function tieItem(tick, fromTick, string, duration = 480) {
  return { tick, duration, kind: { tie: { from_tick: fromTick, string } }, modifiers: [] };
}

test('tie：目标音不重复拨弦，源音时值延长到目标音结束', () => {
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

  const events = buildNoteEvents(score);
  assert.equal(events.length, 1, 'tie 目标音不应生成第二次拨弦');
  assert.equal(events[0].tick, 0);
  assert.equal(events[0].duration, 2400);
  assert.equal(events[0].tieExtended, true);
  assert.equal(events[0].sustain, true);
  assert.ok(events[0].durationSeconds > 0.5, 'tie 长音不应被 0.5s 上限截断');
  assert.deepEqual(events[0].bends, []);
});

test('hammer：目标音不重复拨弦，在目标 tick 改到目标音高', () => {
  const score = scoreOf([{
    index: 0,
    start_tick: 0,
    capacity: 1920,
    items: [
      note(0, 6, 5, 480, [{ hammer: { target_fret: 7 } }]),
      note(480, 6, 7)
    ]
  }]);

  const events = buildNoteEvents(score);
  assert.equal(events.length, 1);
  assert.equal(events[0].duration, 960);
  assert.equal(events[0].sustain, true);
  assert.equal(events[0].bends.length, 1);
  assert.equal(events[0].bends[0].midi, 47);
  assert.equal(events[0].bends[0].mode, 'step');
  assert.equal(events[0].bends[0].touch, 'hammer');
  assert.equal(events[0].bends[0].glideSeconds, 0);
  assert.ok(Math.abs(events[0].bends[0].atSeconds - 0.6) < 1e-6);
});

test('slide：短过渡，源音和目标音各保留更长时间', () => {
  const score = scoreOf([{
    index: 0,
    start_tick: 0,
    capacity: 1920,
    items: [
      note(0, 5, 9, 480, [{ slide: { to_fret: 12, direction: 'Up' } }]),
      note(480, 5, 12)
    ]
  }]);

  const events = buildNoteEvents(score);
  assert.equal(events.length, 1);
  assert.equal(events[0].duration, 960);
  assert.equal(events[0].bends.length, 1);
  assert.equal(events[0].bends[0].mode, 'glide');
  assert.equal(events[0].bends[0].midi, 57);
  // S4-A8：滑弦 glide 从「间隙 10%（20–50ms）」改成「间隙 75%，夹在 50–260ms」。
  // 这里间隙 0.6s，所以取上限 0.26s，滑音从 0.34s 起、0.6s 落到目标音。
  assert.ok(Math.abs(events[0].bends[0].glideSeconds - 0.26) < 1e-6);
  assert.ok(Math.abs(events[0].bends[0].atSeconds - 0.34) < 1e-6);
  assert.ok(events[0].bends[0].atSeconds > events[0].bends[0].glideSeconds, '滑音前应稳定在源音');
});

test('createToneNote：按 bends 在目标时间改频，长音不被 0.9 秒截断', () => {
  const frequencyCalls = [];
  const context = mockContext(frequencyCalls);
  const source = createToneNote(context, 'tri', {
    at: 1,
    midi: 45,
    seconds: 2,
    destination: {},
    bends: [{ atSeconds: 0.25, glideSeconds: 0.1, midi: 47 }]
  });

  assert.ok(source);
  assert.ok(source.nodes.some((node) => node.stopAt >= 3), '长音应排到 2 秒后再停');
  const ramp = frequencyCalls.find((call) => call.kind === 'ramp');
  assert.ok(ramp, '应产生一次频率滑音');
  assert.ok(Math.abs(ramp.time - 1.35) < 1e-6, `ramp.time=${ramp.time}`);
  assert.ok(Math.abs(ramp.value - 123.47) < 0.1, `ramp.value=${ramp.value}`);
});

test('hammer：显式 target_tick 优先于同弦下一个音', () => {
  const score = scoreOf([{
    index: 0,
    start_tick: 0,
    capacity: 1920,
    items: [
      note(0, 6, 5, 480, [{ hammer: { target_fret: 7, target_tick: 960, target_string: 6 } }]),
      note(480, 6, 10),
      note(960, 6, 7)
    ]
  }]);

  const events = buildNoteEvents(score);
  assert.deepEqual(events.map((event) => event.tick), [0, 480]);
  assert.equal(events[0].duration, 1440);
  assert.equal(events[0].bends.length, 1);
  assert.equal(events[0].bends[0].mode, 'step');
  assert.equal(events[0].bends[0].midi, 47);
  assert.ok(Math.abs(events[0].bends[0].atSeconds - 1.2) < 1e-6);
});

test('createToneNote：step bend 直接切频，不产生频率 ramp', () => {
  const frequencyCalls = [];
  const context = mockContext(frequencyCalls);
  createToneNote(context, 'tri', {
    at: 0,
    midi: 45,
    seconds: 1,
    destination: {},
    bends: [{ atSeconds: 0.25, mode: 'step', glideSeconds: 0, midi: 47 }]
  });

  const step = frequencyCalls.find((call) => (
    call.kind === 'set' && Math.abs(call.value - 123.47) < 0.1
  ));
  assert.ok(step, '应在目标时间设置目标频率');
  assert.ok(Math.abs(step.time - 0.25) < 1e-6, `step.time=${step.time}`);
  assert.equal(frequencyCalls.filter((call) => call.kind === 'ramp').length, 0, '击勾弦不应有频率滑音');
});

test('createToneNote：hammer touch 在目标 tick 生成短噪声瞬态', () => {
  const starts = [];
  const context = mockContext([]);
  context.createBufferSource = () => ({
    buffer: null,
    connect() {},
    start(time) { starts.push(time); },
    stop() {}
  });

  createToneNote(context, 'tri', {
    at: 0,
    midi: 45,
    seconds: 1,
    destination: {},
    bends: [{ atSeconds: 0.25, mode: 'step', glideSeconds: 0, touch: 'hammer', midi: 47 }]
  });

  assert.deepEqual(starts, [0.25], '瞬态应落在击弦目标 tick，不改变音高');
});

test('createToneNote：延音长音保留平台，不在目标音前衰减到听不见', () => {
  const gainCalls = [];
  const context = mockContext([], gainCalls);
  createToneNote(context, 'tri', { at: 0, midi: 45, seconds: 2, destination: {}, sustain: true });
  const plateau = gainCalls.filter((call) => call.kind === 'set' && call.value > 0.0002);
  assert.ok(plateau.some((call) => call.time > 1.5), '延音应在后半段仍保持可听平台');
  assert.ok(gainCalls.some((call) => call.kind === 'ramp' && call.value === 0.0001 && call.time === 2));
});

function mockContext(frequencyCalls, gainCalls = []) {
  const param = (name) => ({
    value: 0,
    setValueAtTime(value, time) {
      if (name === 'freq') frequencyCalls.push({ kind: 'set', value, time });
      if (name === 'gain') gainCalls.push({ kind: 'set', value, time });
    },
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime(value, time) {
      if (name === 'freq') frequencyCalls.push({ kind: 'ramp', value, time });
      if (name === 'gain') gainCalls.push({ kind: 'ramp', value, time });
    },
    cancelScheduledValues() {}
  });
  const makeOsc = () => ({
    type: 'sine',
    frequency: param('freq'),
    detune: param('detune'),
    connect() {},
    start() {},
    stop(time) { this.stopAt = time; },
    addEventListener() {}
  });
  return {
    currentTime: 0,
    sampleRate: 44100,
    destination: {},
    createGain: () => ({ gain: param('gain'), connect() {} }),
    createOscillator: makeOsc,
    createBiquadFilter: () => ({
      type: 'lowpass',
      frequency: param('filter'),
      Q: param('q'),
      connect() {}
    }),
    createBuffer: (channels, length) => ({
      getChannelData: () => new Float32Array(length)
    }),
    createBufferSource: () => ({
      buffer: null,
      connect() {},
      start() {},
      stop() {}
    })
  };
}
