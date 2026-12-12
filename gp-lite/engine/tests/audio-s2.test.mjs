// S2（`0.3.1`）：泛音口径与音色、震音包络、装饰音时长。
// 数字做回归、耳朵做终审：这里断言的全是可以复算的量。
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGpif } from '../proto/gpif.js';
import {
  buildNoteEvents,
  graceCapSeconds,
  materializeEventForTempo,
  GRACE_LONG_SECONDS
} from '../proto/audio-scheduler.js';
import {
  HARMONIC_PARTIALS,
  HARMONIC_PING,
  TIER_PEAK,
  createHarmonicNote,
  createSampledNote,
  ensureVoiceLibrary,
  harmonicDecayTau,
  prewarmHarmonicBuffers,
  renderHarmonicBuffer
} from '../proto/tone-lib.js';

const QUARTER = '<Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm>';

function note(id, string, fret, extra = '') {
  return `<Note id="${id}"><Properties>` +
    `<Property name="String"><String>${string}</String></Property>` +
    `<Property name="Fret"><Fret>${fret}</Fret></Property>` +
    `${extra}</Properties></Note>`;
}

function harmonic(type, hfret) {
  const hfretTag = Number.isFinite(hfret) ? `<Property name="HarmonicFret"><HFret>${hfret}</HFret></Property>` : '';
  return `<Property name="HarmonicType"><HType>${type}</HType></Property>${hfretTag}`;
}

function scoreXml(notes, { tempo = 100, rhythms = QUARTER, beats = null } = {}) {
  const beatXml = beats || notes.map((_, index) => `<Beat id="${index}"><Rhythm ref="0"/><Notes>${100 + index}</Notes></Beat>`).join('');
  const ids = beats ? notes.map((_, index) => index).join(' ') : notes.map((_, index) => index).join(' ');
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>S2</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>${tempo} 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>40 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves></Track></Tracks>
<MasterBars><MasterBar><Time>4/4</Time><Bars>0</Bars></MasterBar></MasterBars>
<Bars><Bar id="0"><Voices>0</Voices></Bar></Bars>
<Voices><Voice id="0"><Beats>${ids}</Beats></Voice></Voices>
<Beats>${beatXml}</Beats>
<Notes>${notes.join('')}</Notes>
<Rhythms>${rhythms}</Rhythms></GPIF>`;
}

// ---- 假 WebAudio：只实现 createSampledNote / createHarmonicNote 用到的那几个节点 ----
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
  const made = { gains: [], sources: [] };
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
      return { type: 'sine', frequency: param(440), detune: param(0), connect() {}, start() {}, stop() {} };
    }
  };
  return ctx;
}

test('S2-A6 泛音口径：12/7/5/4/9/16 品按谐波算，表外的位退回同品普通音高', () => {
  // 3 弦空弦 = 55，12 品 +12 → 67；7 品 +19 → 74；5 品 +24 → 79；4 / 9 / 16 品 +28 → 83。
  const { score, report } = parseGpif(scoreXml([
    note(100, 3, 12, harmonic('Natural', 12)),
    note(101, 3, 7, harmonic('Natural', 7)),
    note(102, 3, 5, harmonic('Natural', 5)),
    note(103, 3, 4, harmonic('Natural', 4)),
    note(104, 3, 9, harmonic('Natural', 9)),
    note(105, 3, 16, harmonic('Natural', 16)),
    note(106, 3, 2, harmonic('Natural', 2))
  ], { rhythms: '<Rhythm id="0"><NoteValue>Eighth</NoteValue></Rhythm>' }));
  const items = score.tracks[0].measures[0].items;
  const pitches = items.map((item) => item.kind.note.fret.harmonic.midi);
  assert.deepEqual(pitches.slice(0, 6), [67, 74, 79, 83, 83, 83]);
  assert.equal(items[6].kind.note.fret.harmonic.fallback, true, '2 品不在谐波表内，应标回退');
  assert.equal(items[6].kind.note.fret.harmonic.source, 'same-fret');

  // 报告：映射里泛音仍是 7 处；降级只记表外那 1 处，并注明新口径。
  assert.equal(report.mapped.find((item) => item.key === 'harmonic').count, 7);
  assert.equal(report.degraded.find((item) => item.key === 'natural_harmonic_fallback').count, 1);
  assert.ok(!report.degraded.some((item) => item.key === 'natural_harmonic'), '不再把自然泛音整体算降级');
  assert.ok(report.notes.some((line) => line.includes('按谐波音高')), '报告要注明新口径');
  assert.ok(report.message.includes('自然泛音按谐波音高'));

  const events = buildNoteEvents(score).filter((event) => event.harmonic);
  assert.deepEqual(events.map((event) => event.midi), [67, 74, 79, 83, 83, 83, 57]);
  assert.deepEqual(events.map((event) => event.harmonic_fallback), [false, false, false, false, false, false, true]);
});

test('S2-A6 泛音音色：1–24 次泛音、音头清脆（高次衰减更快）、峰值对齐力度档', () => {
  const ctx = fakeContext(48000);
  const freq = 440;
  const buffer = renderHarmonicBuffer(ctx, { freq, seconds: 1.2, tier: 'mf' });
  const data = buffer.getChannelData(0);

  let peak = 0;
  let nan = 0;
  for (const value of data) {
    if (!Number.isFinite(value)) nan += 1;
    peak = Math.max(peak, Math.abs(value));
  }
  assert.equal(nan, 0);
  assert.ok(Math.abs(peak - TIER_PEAK.mf) < 0.01, `峰值应归一到 ${TIER_PEAK.mf}，实际 ${peak.toFixed(3)}`);

  // 前 0.25 s 做多点 DFT：泛音必须有「亮」的中高次成分，不能只剩一条基频。
  const rate = ctx.sampleRate;
  const window = Math.round(rate * 0.25);
  const magnitude = (k) => {
    let re = 0;
    let im = 0;
    for (let i = 0; i < window; i += 1) {
      const angle = 2 * Math.PI * freq * k * (i / rate);
      re += data[i] * Math.cos(angle);
      im += data[i] * Math.sin(angle);
    }
    return Math.hypot(re, im);
  };
  const base = magnitude(1);
  const ratios = [1, 2, 3, 4, 5, 6].map((k) => magnitude(k) / base);
  assert.ok(ratios[1] > 0.3, `2 次泛音要有厚度，实际 ${ratios[1].toFixed(2)}`);
  assert.ok(ratios[2] > 0.15, `3 次泛音要有亮度，实际 ${ratios[2].toFixed(2)}`);
  assert.ok(ratios[3] > 0.1, `4 次泛音不能消失，实际 ${ratios[3].toFixed(2)}`);
  assert.ok(ratios[4] > 0.05, `5 次泛音不能消失，实际 ${ratios[4].toFixed(2)}`);
  // 高次泛音要铺到 20 次：清脆来自音头那一层 8–20 次的「叮」，只留低次就是风琴。
  assert.ok(HARMONIC_PARTIALS.length >= 18, '泛音要铺到 18 次以上');
  assert.ok(HARMONIC_PARTIALS.at(-1)[0] >= 18, '最高分音应到 18 次以上');
  assert.equal(HARMONIC_PARTIALS[0][1], 1);
  assert.ok(HARMONIC_PING.some(([k]) => k >= 16), '音头的金属层要到 16 次以上');

  // 衰减：比同音高普通音（t60 同一条锚点公式）短 20%。
  const tau = harmonicDecayTau(freq);
  const guitarT60 = Math.min(6.5, Math.max(1.2, 4.9 * Math.pow(196 / freq, 0.42)));
  assert.ok(Math.abs(tau - (guitarT60 / 6.9078) * 0.9) < 1e-9);
  assert.ok(tau < guitarT60 / 6.9078, '泛音衰减时间常数仍短于普通音');
});

test('S2-A5 震音：同音反复重拨、余音叠住不「哒哒」、跳过拨片瞬态', () => {
  const ctx = fakeContext(48000);
  const library = ensureVoiceLibrary(ctx, 'acoustic');
  const note = createSampledNote(ctx, library, {
    at: 0,
    midi: 62,
    seconds: 1.2,
    trill: { midi: 62, periodSeconds: 0.0625, changes: 16 }
  });
  assert.ok(note);

  const main = ctx.made.sources[0];
  // 主音音高全程不动：没有滑音、没有 rate 切换。
  assert.equal(main.playbackRate.calls.filter((call) => call[0] === 'lin').length, 0, '震音不该再切音高');
  assert.equal(main.playbackRate.calls.filter((call) => call[0] === 'set').length, 1);

  // 16 次重拨 = 16 条额外 source，音高仍是 62（只允许各指那点微音分游移）。
  const hits = ctx.made.sources.slice(1);
  assert.equal(hits.length, 16, `应重拨 16 次，实际 ${hits.length}`);
  const rate62 = main.playbackRate.calls[0][1];
  const hitRates = hits.map((hit) => {
    assert.equal(hit.playbackRate.calls.length, 1);
    const ratio = hit.playbackRate.calls[0][1] / rate62;
    assert.ok(Math.abs(ratio - 1) < 0.004, '微音分只能在 ±7 cent 内，不能变成另一个音');
    assert.ok(hit.startArgs[1] >= 0.007, '重拨要跳过拨片瞬态');
    return ratio;
  });
  // 反机械感：四指轮转 + 每下随机量，音高/起播点都不能一模一样。
  assert.ok(new Set(hitRates.map((r) => r.toFixed(6))).size >= 4, '每次重拨的音分不能完全相同');
  assert.ok(new Set(hits.map((h) => h.startArgs[1].toFixed(6))).size >= 4, '每次起播点不能完全相同');
  // 落指时间不能整齐卡在网格上。
  const gridError = hits.map((hit, i) => Math.abs(hit.startArgs[0] - (i + 1) * 0.0625));
  assert.ok(Math.max(...gridError) > 0.0008, '落指时间要有±2.5% 个周期的漂移');
  assert.ok(new Set(gridError.map((e) => e.toFixed(6))).size >= 8, '时间漂移不能是固定序列');

  // 余音必须叠到下一次之后（否则就是「哒哒哒」）。
  const hitGains = ctx.made.gains.filter((node) => node.gain.calls.some((call) => call[0] === 'set' && call[1] === 0.0001));
  assert.ok(hitGains.length >= 16, `每次重拨都要有起音包络，实际 ${hitGains.length}`);
  hitGains.slice(0, 16).forEach((node, index) => {
    const attack = node.gain.calls.find((call) => call[0] === 'lin');
    const startAt = node.gain.calls.find((call) => call[0] === 'set')[2];
    const decay = node.gain.calls.find((call) => call[0] === 'exp');
    assert.ok(attack[2] - startAt >= 0.002 && attack[2] - startAt < 0.0045, '起音应在 2.4–4.4 ms 之间并逐下不同');
    const ring = decay[2] - startAt;
    assert.ok(ring > 0.0625 * 1.8, `第 ${index + 1} 次余音只有 ${ring.toFixed(3)}s，没叠住下一次`);
  });

  // 主体压到 0.55 垫底，不再是 1 → 0.45 → 1 的「挖坑」。
  const body = note.nodes.find((node) => node.gain && node.gain.calls?.some((call) => call[0] === 'set' && call[1] === 0.55));
  assert.ok(body, '延音主体应压到 0.55');
  assert.ok(!ctx.made.gains.some((node) => node.gain.calls.some((call) => call[0] === 'lin' && call[1] === 0.45)), '不该再有 0.45 的谷底');

  // 只有主音：辅助音（不同 MIDI）不该出现。
  assert.ok(!ctx.made.sources.slice(1).some((hit) => Math.abs(hit.playbackRate.calls[0][1] / rate62 - 1) > 0.02), '震音只有主音，不响辅助音');
});

test('S2-A6 双音泛音：同一拍两个泛音同时起播，buffer 命中缓存不重复渲染', () => {
  const ctx = fakeContext(48000);
  let renders = 0;
  const createBuffer = ctx.createBuffer;
  ctx.createBuffer = (channels, length, rate) => {
    renders += 1;
    return createBuffer.call(ctx, channels, length, rate);
  };
  const first = createHarmonicNote(ctx, { at: 1, midi: 67, seconds: 1.5, velocity: 1 });
  const second = createHarmonicNote(ctx, { at: 1, midi: 71, seconds: 1.5, velocity: 1 });
  assert.ok(first && second);
  // 两个音必须落在同一个起播时刻：差一点就是「先后响」。
  assert.equal(first.nodes[0].startArgs[0], 1);
  assert.equal(second.nodes[0].startArgs[0], 1);
  assert.equal(renders, 2, '两个不同音高各渲染一条');

  // 同一音高再来一次（反复段、和弦里的同音）必须命中缓存。
  const again = createHarmonicNote(ctx, { at: 2, midi: 67, seconds: 1.5, velocity: 1 });
  assert.ok(again);
  assert.equal(renders, 2, '同音高同力度档同长度应复用缓存，不再渲染');

  // 预渲染接口：已经缓存过的不会再渲染。
  const warmed = prewarmHarmonicBuffers(ctx, [
    { midi: 67, seconds: 1.5, velocity: 1 },
    { midi: 71, seconds: 1.5, velocity: 1 }
  ]);
  assert.equal(warmed, 0);
  // 新的音高才渲染，且只渲染一次。
  assert.equal(prewarmHarmonicBuffers(ctx, [{ midi: 74, seconds: 1.5, velocity: 1 }]), 1);
  assert.equal(prewarmHarmonicBuffers(ctx, [{ midi: 74, seconds: 1.5, velocity: 1 }]), 0);
});

test('S2-A10 装饰音：按 BPM 在 0.18–0.25 s 之间取档，不带 cut，力度收在 0.55–0.7', () => {
  assert.equal(graceCapSeconds(60), GRACE_LONG_SECONDS);
  assert.equal(graceCapSeconds(70), 0.25);
  assert.equal(graceCapSeconds(120), 0.18);
  assert.equal(graceCapSeconds(160), 0.18);
  assert.equal(graceCapSeconds(95), 0.215);

  const build = (tempo) => {
    const beats = '<Beat id="0"><GraceNotes>BeforeBeat</GraceNotes><Rhythm ref="0"/><Notes>100</Notes></Beat>' +
      '<Beat id="1"><Rhythm ref="0"/><Notes>101</Notes></Beat>';
    const { score } = parseGpif(scoreXml([
      note(100, 4, 5),
      note(101, 4, 7)
    ], { tempo, beats }));
    const events = buildNoteEvents(score);
    const grace = events.find((event) => event.grace);
    const main = events.find((event) => !event.grace);
    return { grace, main, events, runtime: materializeEventForTempo(grace, tempo) };
  };

  const slow = build(60);
  assert.equal(slow.grace.cut, false, '装饰音不应再带 cut');
  assert.equal(slow.runtime.durationSeconds, 0.25);
  assert.ok(slow.grace.velocity >= 0.55 && slow.grace.velocity <= 0.7);

  const fast = build(160);
  assert.equal(fast.runtime.durationSeconds, 0.18);

  const middle = build(95);
  assert.equal(middle.runtime.durationSeconds, 0.215);

  // 装饰音仍然挂在主音之前（或贴着主音），主音时长不受影响。
  assert.ok(slow.grace.tick <= slow.main.tick);
  assert.ok(slow.events.indexOf(slow.grace) < slow.events.indexOf(slow.main));
  assert.ok(slow.main.durationSeconds > 0.5, '主音不再被 0.5 s 截断');
});

test('S2-A10 装饰音：极短 lead 也不低于 0.18 s', () => {
  const { score } = parseGpif(scoreXml([
    note(100, 4, 5),
    note(101, 4, 7)
  ], {
    tempo: 200,
    beats: '<Beat id="0"><GraceNotes>OnBeat</GraceNotes><Rhythm ref="0"/><Notes>100</Notes></Beat>' +
      '<Beat id="1"><Rhythm ref="0"/><Notes>101</Notes></Beat>'
  }));
  const grace = buildNoteEvents(score).find((event) => event.grace);
  const runtime = materializeEventForTempo(grace, 200);
  assert.ok(runtime.durationSeconds >= 0.18, `实际 ${runtime.durationSeconds}`);
});