// P3-tone-min：5 个最小音色候选。只负责“单音怎么合成”，不碰调度 / 乐谱 / UI。
// 目标是可 AB、可回退；不追求采样级音色。
// 2026-11-29 听感选定 C（锯齿+三角），作为正式默认；其余候选保留在 lab 用于回退。

export const DEFAULT_TONE_VOICE = 'sawTri';

export const TONE_VOICES = [
  {
    id: 'tri',
    name: '原三角波',
    short: '原',
    note: '当前占位音色',
    level: 0.12,
    attack: 0.008,
    filter: { frequency: 4200, q: 0.6 },
    oscillators: [{ type: 'triangle', detune: 0, gain: 1 }]
  },
  {
    id: 'saw2',
    name: '双锯齿',
    short: 'A',
    note: '两把锯齿轻微失谐，低通压掉毛刺',
    level: 0.078,
    attack: 0.0035,
    filter: { frequency: 2300, q: 0.9 },
    oscillators: [
      { type: 'sawtooth', detune: -5, gain: 0.55 },
      { type: 'sawtooth', detune: 5, gain: 0.55 }
    ]
  },
  {
    id: 'tri2',
    name: '双三角',
    short: 'B',
    note: '两把三角轻微失谐，柔和但不单薄',
    level: 0.105,
    attack: 0.004,
    filter: { frequency: 3000, q: 0.7 },
    oscillators: [
      { type: 'triangle', detune: -6, gain: 0.62 },
      { type: 'triangle', detune: 6, gain: 0.62 }
    ]
  },
  {
    id: 'sawTri',
    name: '锯齿+三角',
    short: 'C',
    note: '锯齿给边缘，三角给厚度',
    level: 0.095,
    attack: 0.0035,
    filter: { frequency: 2600, q: 0.8 },
    oscillators: [
      { type: 'sawtooth', detune: -3, gain: 0.5 },
      { type: 'triangle', detune: 4, gain: 0.72 }
    ]
  },
  {
    id: 'pick',
    name: '双三角+拨片',
    short: 'D',
    note: '双三角加 28 ms 噪声瞬态，起音更像拨弦',
    level: 0.1,
    attack: 0.0025,
    filter: { frequency: 3200, q: 0.7 },
    oscillators: [
      { type: 'triangle', detune: -5, gain: 0.58 },
      { type: 'triangle', detune: 5, gain: 0.58 }
    ],
    noise: { level: 0.045, highpass: 1800, duration: 0.028 }
  }
];

const BY_ID = new Map(TONE_VOICES.map((voice) => [voice.id, voice]));

export function getToneVoice(id) {
  return BY_ID.get(String(id)) || BY_ID.get(DEFAULT_TONE_VOICE) || TONE_VOICES[0];
}

export function normalizeToneVoiceId(id) {
  return getToneVoice(id).id;
}

function normalizeBends(bends, duration) {
  if (!Array.isArray(bends)) return [];
  return bends
    .map((bend) => {
      const glideSeconds = Math.max(0, Number(bend?.glideSeconds) || 0);
      return {
        atSeconds: Math.max(0, Number(bend?.atSeconds) || 0),
        mode: bend?.mode === 'step' || glideSeconds <= 0.001 ? 'step' : 'glide',
        glideSeconds,
        touch: bend?.touch === 'hammer' || bend?.touch === 'pull' ? bend.touch : '',
        midi: Number(bend?.midi)
      };
    })
    .filter((bend) => Number.isFinite(bend.midi) && bend.atSeconds < duration)
    .sort((a, b) => a.atSeconds - b.atSeconds);
}

function normalizeVibrato(vibrato, duration) {
  if (!vibrato || !(duration > 0.14)) return null;
  const rate = Math.min(9, Math.max(3, Number(vibrato.rate_hz) || 5.5));
  const depth = Math.min(120, Math.max(4, Number(vibrato.depth_cents) || 32));
  return { rate, depth };
}

// 震音：主音与辅助音按固定周期硬切换，不重新拨弦；次数由事件持续时长决定。
function normalizeTrill(trill, duration) {
  if (!trill || !(duration > 0.08)) return null;
  const midi = Number(trill.midi);
  if (!Number.isFinite(midi)) return null;
  const period = Math.max(0.04, Number(trill.periodSeconds) || 0.125);
  const changes = Math.min(
    Math.max(1, Number(trill.maxChanges) || 16),
    Math.max(0, Number(trill.changes) || Math.floor(duration / period))
  );
  if (changes < 1) return null;
  return { midi, period, changes };
}

// 击弦 / 勾弦的指尖瞬态：极短噪声 click，不改音高，也不是重新拨弦。
function scheduleTouch(context, destination, atTime, touch) {
  if (touch !== 'hammer' && touch !== 'pull') return null;
  const hammer = touch === 'hammer';
  const seconds = hammer ? 0.01 : 0.007;
  const peak = hammer ? 0.22 : 0.15;
  const samples = Math.max(1, Math.round(seconds * context.sampleRate));
  const buffer = context.createBuffer(1, samples, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < samples; i += 1) {
    const decay = Math.pow(1 - i / samples, hammer ? 2.2 : 3);
    data[i] = (Math.random() * 2 - 1) * decay;
  }

  const noise = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  noise.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(hammer ? 1100 : 2000, atTime);
  filter.Q.setValueAtTime(hammer ? 0.9 : 1.1, atTime);
  gain.gain.setValueAtTime(0.0001, atTime);
  gain.gain.exponentialRampToValueAtTime(peak, atTime + 0.0008);
  gain.gain.exponentialRampToValueAtTime(0.0001, atTime + seconds);
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(destination);
  noise.start(atTime);
  noise.stop(atTime + seconds + 0.004);
  return noise;
}

// 创建一个音；返回可 fadeOut / stop 的组，调度器可以把它当成单个 source。
export function createToneNote(context, voiceId, {
  at = context.currentTime,
  midi,
  seconds = 0.2,
  destination = context.destination,
  level = 1,
  bends = [],
  trill = null,
  vibrato = null,
  slideIn = null,
  sustain = false
} = {}) {
  const midiNumber = Number(midi);
  if (!Number.isFinite(midiNumber)) return null;
  const voice = getToneVoice(voiceId);
  const start = Math.max(0, Number(at) || 0);
  const duration = Math.min(8, Math.max(0.08, Number(seconds) || 0.2));
  const frequency = 440 * Math.pow(2, (midiNumber - 69) / 12);

  const out = context.createGain();
  const peak = Math.max(0.0002, voice.level * Math.max(0.05, Number(level) || 1));
  // L0：末段固定留一小段指数收尾（20–30 ms），长音不会在时值终点被"咔"一下截断。
  const release = Math.min(0.03, Math.max(0.012, duration * 0.2));
  const releaseStart = start + Math.max(0.02, duration - release);
  out.gain.setValueAtTime(0.0001, start);
  out.gain.exponentialRampToValueAtTime(peak, start + Math.min(voice.attack, duration * 0.4));
  if (sustain && duration >= 0.5) {
    // 延音线 / 连音不重新拨弦：起音后保留一个平台，结尾再快速收掉，避免长音在目标音前就衰减到听不见。
    const decayEnd = start + Math.min(0.24, Math.max(voice.attack + 0.02, duration * 0.3));
    const holdUntil = Math.max(decayEnd, Math.min(releaseStart, start + duration - 0.02));
    out.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * 0.45), decayEnd);
    out.gain.setValueAtTime(Math.max(0.0002, peak * 0.45), holdUntil);
    out.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  } else {
    // 自然衰减到接近消失，再走 release 段收尾；短音上一取样几乎就是原来的形状。
    out.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * 0.12), releaseStart);
    out.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  }

  let input = out;
  const filter = voice.filter ? context.createBiquadFilter() : null;
  if (filter) {
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(voice.filter.frequency, start);
    filter.Q.setValueAtTime(voice.filter.q, start);
    filter.connect(out);
    input = filter;
  }

  const bendPlan = normalizeBends(bends, duration);
  const trillPlan = normalizeTrill(trill, duration);
  if (trillPlan && !bendPlan.length) {
    for (let index = 1; index <= trillPlan.changes; index += 1) {
      const atSeconds = index * trillPlan.period;
      if (!(atSeconds < duration)) break;
      bendPlan.push({
        atSeconds,
        mode: 'step',
        glideSeconds: 0,
        touch: '',
        midi: index % 2 === 1 ? trillPlan.midi : midiNumber
      });
    }
  }
  const nodes = [];
  const oscillators = voice.oscillators.map((spec) => {
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = spec.type;
    osc.frequency.setValueAtTime(frequency, start);
    if (slideIn) {
      const semitones = slideIn.direction === 'above' ? 2 : -2;
      const from = frequency * Math.pow(2, semitones / 12);
      osc.frequency.setValueAtTime(from, start);
      osc.frequency.exponentialRampToValueAtTime(
        frequency,
        start + Math.min(0.05, Math.max(0.012, duration * 0.25))
      );
    }
    osc.detune.setValueAtTime(spec.detune || 0, start);
    for (const bend of bendPlan) {
      const atTime = start + bend.atSeconds;
      const target = 440 * Math.pow(2, (bend.midi - 69) / 12);
      if (bend.mode === 'glide') {
        osc.frequency.exponentialRampToValueAtTime(target, Math.min(start + duration, atTime + bend.glideSeconds));
      } else {
        // 击弦 / 勾弦：目标音高直接切换，不产生中间频率。
        osc.frequency.setValueAtTime(target, Math.min(start + duration, atTime));
      }
    }
    gain.gain.setValueAtTime(spec.gain, start);
    osc.connect(gain);
    gain.connect(input);
    osc.start(start);
    osc.stop(start + duration + 0.03);
    nodes.push(osc);
    return osc;
  });

  const vibratoPlan = trillPlan ? null : normalizeVibrato(vibrato, duration);
  if (vibratoPlan) {
    const lfo = context.createOscillator();
    const depth = context.createGain();
    const rampIn = Math.min(0.09, Math.max(0.02, duration * 0.16));
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(vibratoPlan.rate, start);
    depth.gain.setValueAtTime(0.0001, start);
    depth.gain.exponentialRampToValueAtTime(vibratoPlan.depth, start + rampIn);
    depth.gain.setValueAtTime(vibratoPlan.depth, start + Math.max(rampIn, duration - 0.06));
    depth.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    lfo.connect(depth);
    for (const osc of oscillators) depth.connect(osc.detune);
    lfo.start(start);
    lfo.stop(start + duration + 0.03);
    nodes.push(lfo);
  }

  for (const bend of bendPlan) {
    if (bend.touch) {
      const touch = scheduleTouch(context, out, start + bend.atSeconds, bend.touch);
      if (touch) nodes.push(touch);
    }
  }

  if (voice.noise) {
    const samples = Math.max(1, Math.round((voice.noise.duration || 0.028) * context.sampleRate));
    const buffer = context.createBuffer(1, samples, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < samples; i += 1) {
      // 越靠后越弱，避免噪声尾巴拖成“沙锤”。
      data[i] = (Math.random() * 2 - 1) * (1 - i / samples);
    }
    const noise = context.createBufferSource();
    const highpass = context.createBiquadFilter();
    const noiseGain = context.createGain();
    noise.buffer = buffer;
    highpass.type = 'highpass';
    highpass.frequency.setValueAtTime(voice.noise.highpass || 1600, start);
    noiseGain.gain.setValueAtTime(voice.noise.level || 0.04, start);
    noise.connect(highpass);
    highpass.connect(noiseGain);
    noiseGain.connect(out);
    noise.start(start);
    noise.stop(start + (voice.noise.duration || 0.028) + 0.01);
    nodes.push(noise);
  }

  out.connect(destination);

  const primary = oscillators[0] || nodes[0];
  return {
    nodes,
    gain: out,
    addEventListener: (...args) => primary?.addEventListener?.(...args),
    stop: (when = context.currentTime + 0.02) => {
      nodes.forEach((node) => {
        try { node.stop(when); } catch (_) { /* 已经停止 */ }
      });
    },
    fadeOut: (releaseSeconds = 0.012) => {
      // L0：复音超限时最早起音的先淡出，默认 40 ms（调用方传值），不影响正常收尾。
      const now = context.currentTime;
      const span = Math.min(0.2, Math.max(0.008, Number(releaseSeconds) || 0.012));
      const current = Math.max(0.0001, Number(out.gain.value) || 0.0001);
      try {
        out.gain.cancelScheduledValues(now);
        out.gain.setValueAtTime(current, now);
        out.gain.exponentialRampToValueAtTime(0.0001, now + span);
      } catch (_) { /* 参数已结束 */ }
      nodes.forEach((node) => {
        try { node.stop(now + span + 0.004); } catch (_) { /* 已经停止 */ }
      });
    }
  };
}
