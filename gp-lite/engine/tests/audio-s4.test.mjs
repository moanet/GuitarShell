// S4（`0.3.3`）：A8 击弦 / 勾弦 / 滑弦。
// 量测基线（世外桃源 / 白色公路 / Never knows tomorrow 三份真实谱面）：
// 击弦 19 处、勾弦 11 处、滑弦 37 处；gap 0.143–0.5 s；
// 旧实现滑弦 glide 只有 0.02–0.033 s（间隙的 7%–11%），等于跳音；击/勾是硬切频率。
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGpif } from '../proto/gpif.js';
import { buildNoteEvents } from '../proto/audio-scheduler.js';
import { createSampledNote, ensureVoiceLibrary } from '../proto/tone-lib.js';

const QUARTER = '<Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm>';
const EIGHTH = '<Rhythm id="1"><NoteValue>Eighth</NoteValue></Rhythm>';

function note(id, string, fret, extra = '') {
  return `<Note id="${id}"><Properties>` +
    `<Property name="String"><String>${string}</String></Property>` +
    `<Property name="Fret"><Fret>${fret}</Fret></Property>` +
    `${extra}</Properties></Note>`;
}

function scoreXml(notes, beats, rhythms = QUARTER, { tempo = 90 } = {}) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>S4</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>${tempo} 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>40 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves></Track></Tracks>
<MasterBars><MasterBar><Time>4/4</Time><Bars>0</Bars></MasterBar></MasterBars>
<Bars><Bar id="0"><Voices>0</Voices></Bar></Bars>
<Voices><Voice id="0"><Beats>0 1 2 3</Beats></Voice></Voices>
<Beats>${beats}</Beats>
<Notes>${notes.join('')}</Notes>
<Rhythms>${QUARTER}${EIGHTH}</Rhythms></GPIF>`;
}

const HOPO_ORIGIN = '<Property name="HopoOrigin"></Property>';

function param(value) {
  return {
    value,
    calls: [],
    setValueAtTime(v, t) { this.calls.push(['set', v, t]); this.value = v; },
    linearRampToValueAtTime(v, t) { this.calls.push(['lin', v, t]); this.value = v; },
    exponentialRampToValueAtTime(v, t) { this.calls.push(['exp', v, t]); this.value = v; },
    setTargetAtTime(v, t, c) { this.calls.push(['target', v, t, c]); },
    cancelScheduledValues(t) { this.calls.push(['cancel', t]); }
  };
}

function fakeContext(sampleRate = 48000) {
  const made = { gains: [], sources: [], filters: [] };
  const ctx = {
    sampleRate,
    currentTime: 0,
    destination: { name: 'destination' },
    made,
    createBuffer(channels, length, rate) {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return { numberOfChannels: channels, length, sampleRate: rate, duration: length / rate, getChannelData: (i) => data[i] };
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
    createBiquadFilter() {
      const node = { type: '', frequency: param(350), Q: param(1), connect() {} };
      made.filters.push(node);
      return node;
    },
    createOscillator() {
      const node = {
        type: 'sine',
        frequency: param(440),
        detune: param(0),
        connect() {},
        start() {},
        stop() {}
      };
      return node;
    }
  };
  return ctx;
}

// ---------------------------------------------------------------------------
// 调度层：击 / 勾 / 滑 三种连音的时间参数
// ---------------------------------------------------------------------------

const HAMMER_BEATS =
  '<Beat id="0"><Rhythm ref="0"/><Notes>100</Notes></Beat>' +
  '<Beat id="1"><Rhythm ref="0"/><Notes>101</Notes></Beat>' +
  '<Beat id="2"><Rhythm ref="0"/><Notes>102</Notes></Beat>' +
  '<Beat id="3"><Rhythm ref="0"/><Notes>103</Notes></Beat>';

test('S4-A8 击弦：合并成一个事件、目标音不再二次拨弦', () => {
  const { score } = parseGpif(scoreXml([
    note(100, 4, 0, HOPO_ORIGIN),
    note(101, 4, 2),
    note(102, 3, 0),
    note(103, 3, 2)
  ], HAMMER_BEATS));
  const events = buildNoteEvents(score);
  const origin = events.find((event) => event.tick === 0 && event.string === 2);
  assert.ok(origin, '起音要留下');
  assert.equal(origin.legato, true);
  const bend = origin.bends[0];
  assert.equal(bend.mode, 'step');
  assert.equal(bend.touch, 'hammer');
  assert.equal(bend.glideSeconds, 0, '击弦不滑音，过频交给 tone 层的 8ms 过渡');
  assert.equal(bend.midi, origin.midi + 2);
});

test('S4-A8 滑弦：glide 取间隙 75%（夹 50–260ms），落在目标音的拍点上', () => {
  // 八分音符间隙（0.147 s @ 90 BPM 的四分音符 × 0.5 → 实际 0.0833 s 太短，这里用四分间隙 0.667 s 试上限）
  const beats =
    '<Beat id="0"><Rhythm ref="0"/><Notes>100</Notes></Beat>' +
    '<Beat id="1"><Rhythm ref="0"/><Notes>101</Notes></Beat>' +
    '<Beat id="2"><Rhythm ref="0"/><Notes>102</Notes></Beat>' +
    '<Beat id="3"><Rhythm ref="0"/><Notes>103</Notes></Beat>';
  const { score } = parseGpif(scoreXml([
    note(100, 4, 2, '<Property name="Slide"><Flags>8</Flags></Property>'),
    note(101, 4, 7),
    note(102, 3, 0),
    note(103, 3, 2)
  ], beats));
  const events = buildNoteEvents(score);
  const slide = events.find((event) => event.bends.some((bend) => bend.mode === 'glide'));
  assert.ok(slide, '滑弦要合进起音');
  const bend = slide.bends.find((entry) => entry.mode === 'glide');
  const gap = 60 / 90; // 四分音符间隙
  assert.ok(Math.abs(bend.glideSeconds - 0.26) < 1e-6, 'glide ' + bend.glideSeconds);
  assert.ok(
    Math.abs(bend.atSeconds + bend.glideSeconds - (60 / 90) * 1) < 1e-6,
    '滑音必须在目标音的 tick 上收住，不能提前到'
  );
  assert.ok(bend.glideSeconds > gap * 0.35, '旧实现只有间隙的 7%–11%，这里必须显著更长');
});

// ---------------------------------------------------------------------------
// Tone 层：击弦 / 勾弦 / 滑弦的实际排期
// ---------------------------------------------------------------------------

test('S4-A8 击弦：4ms 过渡 + 16ms 带通 1100Hz 噪声 + 目标音另起 body（0.62）', () => {
  const ctx = fakeContext();
  const library = ensureVoiceLibrary(ctx, 'acoustic');
  createSampledNote(ctx, library, {
    at: 0,
    midi: 62,
    seconds: 1.4,
    bends: [{ atSeconds: 0.5, midi: 64, glideSeconds: 0, mode: 'step', touch: 'hammer' }]
  });
  const main = ctx.made.sources[0];
  const sets = main.playbackRate.calls.filter((call) => call[0] === 'set');
  const ramps = main.playbackRate.calls.filter((call) => call[0] === 'exp');
  assert.equal(ramps.length, 1, '击弦要有一条过渡斜坡，不能是硬切');
  assert.ok(Math.abs(ramps[0][2] - 0.504) < 1e-6, '过渡 4ms：' + ramps[0][2]);
  assert.ok(Math.abs(ramps[0][1] / sets.at(-1)[1] - Math.pow(2, 2 / 12)) < 1e-6, '过渡终点是 +2 半音');

  // 噪声：16 ms、带通 1100 Hz、峰值 0.32
  assert.equal(ctx.made.sources.length, 3, '主音 + 击弦噪声 + 目标音 body');
  const noise = ctx.made.sources[1];
  assert.ok(Math.abs(noise.buffer.duration - 0.016) < 1e-6, '噪声 ' + noise.buffer.duration);
  assert.ok(ctx.made.filters.some((filter) => filter.frequency.calls.some((call) => call[1] === 1100)));

  // body：目标音高、3 ms 起音、电平 0.62
  const body = ctx.made.sources[2];
  assert.ok(Math.abs(12 * Math.log2(body.playbackRate.calls[0][1] / main.playbackRate.calls[0][1]) - 2) < 1e-6,
    'body 就是目标音高，不再靠拉快老采样');
  const bodyGain = ctx.made.gains.find((node) =>
    node.gain.calls.some((call) => call[0] === 'lin' && Math.abs(call[1] - 0.62) < 1e-6));
  assert.ok(bodyGain, '击弦落点要有 0.62 的目标音 body');
});

test('S4-A8 勾弦：切换前先掉 25 音分再回目标音，噪声 9ms 带通 2000Hz，body 0.45', () => {
  const ctx = fakeContext();
  const library = ensureVoiceLibrary(ctx, 'acoustic');
  createSampledNote(ctx, library, {
    at: 0,
    midi: 64,
    seconds: 1.4,
    bends: [{ atSeconds: 0.5, midi: 62, glideSeconds: 0, mode: 'step', touch: 'pull' }]
  });
  const main = ctx.made.sources[0];
  const ramps = main.playbackRate.calls.filter((call) => call[0] === 'exp');
  assert.equal(ramps.length, 2, '先下坠、再落到目标音');
  const dip = ramps[0];
  const settle = ramps[1];
  assert.ok(dip[2] < 0.5 && dip[2] >= 0.47, '下坠要在切换前完成：' + dip[2]);
  const dipBase = main.playbackRate.calls[0][1];
  assert.ok(Math.abs(12 * Math.log2(dip[1] / dipBase) + 0.25) < 0.01, '下坠 25 音分（=0.25 半音）');
  assert.ok(Math.abs(settle[2] - 0.51) < 1e-6, '落定 10ms：' + settle[2]);

  const noise = ctx.made.sources[1];
  assert.ok(Math.abs(noise.buffer.duration - 0.009) < 1e-6, '噪声 ' + noise.buffer.duration);
  assert.ok(ctx.made.filters.some((filter) => filter.frequency.calls.some((call) => call[1] === 2000)));
  const bodyGain = ctx.made.gains.find((node) =>
    node.gain.calls.some((call) => call[0] === 'lin' && Math.abs(call[1] - 0.45) < 1e-6));
  assert.ok(bodyGain, '勾弦落点 body 比击弦更轻（0.45）');
});

test('S4-A8 滑弦：2 品以内一条斜坡，大跨度分段滑', () => {
  const small = fakeContext();
  const smallLib = ensureVoiceLibrary(small, 'acoustic');
  createSampledNote(small, smallLib, {
    at: 0, midi: 62, seconds: 1.4,
    bends: [{ atSeconds: 0.275, midi: 64, glideSeconds: 0.225 }]
  });
  const smallRamps = small.made.sources[0].playbackRate.calls.filter((call) => call[0] === 'exp');
  assert.equal(smallRamps.length, 1, '2 品以内一条斜坡就够');
  const smallBase = small.made.sources[0].playbackRate.calls.find((call) => call[0] === 'set')[1];
  assert.ok(Math.abs(smallRamps[0][1] / smallBase - Math.pow(2, 2 / 12)) < 1e-6);

  const big = fakeContext();
  const bigLib = ensureVoiceLibrary(big, 'acoustic');
  createSampledNote(big, bigLib, {
    at: 0, midi: 62, seconds: 1.4,
    bends: [{ atSeconds: 0.275, midi: 69, glideSeconds: 0.225 }]
  });
  const bigRamps = big.made.sources[0].playbackRate.calls.filter((call) => call[0] === 'exp');
  assert.ok(bigRamps.length >= 4, '7 半音要分段滑，实际 ' + bigRamps.length + ' 段');
  const bigBase = big.made.sources[0].playbackRate.calls.find((call) => call[0] === 'set')[1];
  assert.ok(Math.abs(bigRamps.at(-1)[1] / bigBase - Math.pow(2, 7 / 12)) < 1e-6, '最后一段落在 +7 半音');
});

test('S4-A8 滑弦：落点有目标音 body + 滑动过程的摩擦噪声', () => {
  const ctx = fakeContext();
  const library = ensureVoiceLibrary(ctx, 'acoustic');
  createSampledNote(ctx, library, {
    at: 0, midi: 62, seconds: 1.4,
    bends: [{ atSeconds: 0.39, midi: 67, glideSeconds: 0.11 }]
  });
  // 主音 + 目标音 body + 摩擦噪声 + 落点小音头
  assert.equal(ctx.made.sources.length, 4, 'sources ' + ctx.made.sources.length);
  const main = ctx.made.sources[0];
  const body = ctx.made.sources[1];
  const friction = ctx.made.sources[2];
  assert.ok(Math.abs(12 * Math.log2(body.playbackRate.calls[0][1] / main.playbackRate.calls[0][1]) - 5) < 1e-6,
    'body 直接是 +5 半音的目标音，不走拉快老采样那条路');
  assert.ok(friction.buffer.duration >= 0.1, '摩擦噪声要铺满整段 glide：' + friction.buffer.duration);
  // 摩擦噪声是带通扫描，不是纯白噪贴一层
  assert.ok(ctx.made.filters.some((filter) => filter.frequency.calls.some((call) => call[0] === 'lin')));
});