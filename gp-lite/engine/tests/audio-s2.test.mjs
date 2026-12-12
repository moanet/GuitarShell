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
  TIER_PEAK,
  createSampledNote,
  ensureVoiceLibrary,
  harmonicDecayTau,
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
        playbackRate: param(1),
        detune: param(0),
        connect() {},
        start() {},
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

test('S2-A6 泛音音色：近正弦、钟形、峰值对齐力度档、衰减比普通音短 40%', () => {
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

  // 前 0.25 s 做三点 DFT，确认是「基频 + 极少量 2 / 3 次泛音」。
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
  assert.ok(magnitude(2) / base < 0.2, '2 次泛音应明显弱于基频');
  assert.ok(magnitude(3) / base < 0.1, '3 次泛音应更弱');
  assert.deepEqual(HARMONIC_PARTIALS.map(([k]) => k), [1, 2, 3]);

  // 衰减：比同音高普通音（t60 同一条锚点公式）短 40%。
  const tau = harmonicDecayTau(freq);
  const guitarT60 = Math.min(6.5, Math.max(1.2, 4.9 * Math.pow(196 / freq, 0.42)));
  assert.ok(Math.abs(tau - (guitarT60 / 6.9078) * 0.6) < 1e-9);
  assert.ok(tau < guitarT60 / 6.9078, '泛音衰减时间常数必须短于普通音');
});

test('S2-A5 震音：每次交替有 10 ms 短包络 + 6 ms 音高过渡，不再是硬切', () => {
  const ctx = fakeContext(48000);
  const library = ensureVoiceLibrary(ctx, 'acoustic');
  const note = createSampledNote(ctx, library, {
    at: 0,
    midi: 62,
    seconds: 1.6,
    trill: { midi: 64, periodSeconds: 0.125, changes: 4 }
  });
  assert.ok(note);

  // 交替次数 = floor(1.6 / 0.125) = 12，但显式给了 4 次上限。
  const source = ctx.made.sources[0];
  const ramps = source.playbackRate.calls.filter((call) => call[0] === 'lin');
  assert.equal(ramps.length, 4, '每次交替都应是一次渐变而不是 setValueAtTime');
  ramps.forEach((call) => {
    const delta = call[2] - (Math.floor(call[2] / 0.125 - 1e-9) * 0.125);
    assert.ok(Math.abs(delta - 0.006) < 1e-6, `过渡应 6 ms，实际 ${delta}`);
  });
  assert.equal(source.playbackRate.calls.filter((call) => call[0] === 'set').length, 1, '只保留起音那一次 set');

  // 短包络：每条交替一个 0.45 的谷底，3 ms 落下、7 ms 回来。
  const trillGain = ctx.made.gains.find((node) => node.gain.calls.some((call) => call[0] === 'lin' && call[1] === 0.45));
  assert.ok(trillGain, '震音必须挂一条独立包络');
  const dips = trillGain.gain.calls.filter((call) => call[0] === 'lin' && call[1] === 0.45);
  assert.equal(dips.length, 4);
  const returns = trillGain.gain.calls.filter((call) => call[0] === 'lin' && call[1] === 1);
  assert.ok(returns.length >= 4, '每次落下都要回到 1');
  dips.forEach((call) => {
    const back = returns.find((item) => item[2] > call[2]);
    assert.ok(back, '谷底后要有回升');
    assert.ok(Math.abs(back[2] - call[2] - 0.007) < 1e-6, '回升应在 7 ms 内完成');
  });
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