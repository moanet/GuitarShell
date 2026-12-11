// A0 音色库：四个乐器音色，全部离线预渲染成 AudioBuffer，播放走 BufferSource + playbackRate。
// 合成器用纯 JS DSP 直接写样本（不是 OfflineAudioContext 图）：
//   · Karplus-Strong 需要精确到样本的延迟线反馈，图节点的 DelayNode 最小 128 帧量子会毁掉高音；
//   · 纯函数可以脱离浏览器在 Node 里跑测试，时长/峰值/亮度都能复算。
// 对外仍是「启动时渲染一次 → 存 AudioBuffer → 播放时 BufferSource」，没有实时合成。

export const DEFAULT_VOICE_ID = 'acoustic';

export const VOICE_TIERS = ['pp', 'mf', 'ff'];

// 三个力度档的目标峰值（单 buffer 归一到这里，混音前不再各自漂移）。
export const TIER_PEAK = { pp: 0.18, mf: 0.4, ff: 0.68 };

// 吉他按六根空弦取锚点；钢琴 / 电钢按 12 半音取锚点。
const GUITAR_ANCHORS = [
  { midi: 40, seconds: 2.4 },
  { midi: 45, seconds: 2.2 },
  { midi: 50, seconds: 1.9 },
  { midi: 55, seconds: 1.6 },
  { midi: 59, seconds: 1.4 },
  { midi: 64, seconds: 1.2 }
];

const KEYBOARD_ANCHORS = (seconds) => Array.from({ length: 12 }, (_, index) => ({ midi: 48 + index, seconds }));

export const TONE_LIBRARY = [
  {
    id: 'acoustic',
    name: '木吉他',
    short: '木',
    note: 'Karplus-Strong + 拨片噪声 + 琴体共振',
    kind: 'pluck',
    anchors: GUITAR_ANCHORS
  },
  {
    id: 'electric',
    name: '电吉他',
    short: '电',
    note: 'Karplus-Strong + 轻过载，尾音更长',
    kind: 'pluck',
    anchors: GUITAR_ANCHORS.map((anchor) => ({ ...anchor, seconds: Math.min(3, anchor.seconds * 1.15) }))
  },
  {
    id: 'piano',
    name: '钢琴',
    short: '钢',
    note: '加法合成 + 双段衰减 + 弦组失谐',
    kind: 'piano',
    anchors: KEYBOARD_ANCHORS(1.6)
  },
  {
    id: 'epiano',
    name: '电钢',
    short: '电钢',
    note: 'FM 1:1 + 音叉衰减',
    kind: 'fm',
    anchors: KEYBOARD_ANCHORS(1.4)
  }
];

export function getLibraryVoice(id) {
  const key = normalizeVoiceId(id);
  return TONE_LIBRARY.find((voice) => voice.id === key) || TONE_LIBRARY[0];
}

// A9：旧占位音色 id（tri / saw2 / tri2 / sawTri / pick）静默映射到新乐器音色。
const LEGACY_VOICE_MAP = {
  tri: 'acoustic',
  tri2: 'acoustic',
  sawTri: 'acoustic',
  saw2: 'electric',
  pick: 'electric'
};

export function normalizeVoiceId(id) {
  const key = String(id == null ? '' : id).trim();
  if (TONE_LIBRARY.some((voice) => voice.id === key)) return key;
  if (LEGACY_VOICE_MAP[key]) return LEGACY_VOICE_MAP[key];
  return DEFAULT_VOICE_ID;
}

export function isLegacyVoiceId(id) {
  const key = String(id == null ? '' : id).trim();
  return Boolean(LEGACY_VOICE_MAP[key]) && !TONE_LIBRARY.some((voice) => voice.id === key);
}

export function velocityTier(velocity) {
  const value = Number(velocity);
  if (!Number.isFinite(value) || value <= 0) return 'mf';
  // 归一后的 level 可能小于 1，velocity 仍按 0–127 口径传；<48 / 48–95 / >95 三档。
  if (value < 48) return 'pp';
  if (value > 95) return 'ff';
  return 'mf';
}

// 调度器给的是增益口径（重音 1.25 / 普通 1.0 / palm 0.55 / ghost 0.45），
// 换成三档力度要按这个口径分界，不能套 0–127。
export function dynamicTier(level) {
  const value = Number(level);
  if (!Number.isFinite(value) || value <= 0) return 'mf';
  if (value < 0.6) return 'pp';
  if (value < 0.95) return 'mf';
  return 'ff';
}

export function planVoiceBuffers(voiceId) {
  const voice = getLibraryVoice(voiceId);
  const plan = [];
  voice.anchors.forEach((anchor) => {
    VOICE_TIERS.forEach((tier) => {
      plan.push({ midi: anchor.midi, tier, seconds: anchor.seconds });
    });
  });
  return plan;
}

// ---- 通用小工具 ----

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function midiToFreq(midi) {
  return 440 * Math.pow(2, (Number(midi) - 69) / 12);
}

// RBJ biquad，返回逐样本处理函数。
function biquad(type, freq, q, sampleRate, gainDb = 0) {
  const w0 = (2 * Math.PI * freq) / sampleRate;
  const cos = Math.cos(w0);
  const sin = Math.sin(w0);
  const alpha = sin / (2 * q);
  const a0 = 1 + alpha;
  let b0;
  let b1;
  let b2;
  if (type === 'lowpass') {
    b0 = (1 - cos) / 2;
    b1 = 1 - cos;
    b2 = (1 - cos) / 2;
  } else if (type === 'highpass') {
    b0 = (1 + cos) / 2;
    b1 = -(1 + cos);
    b2 = (1 + cos) / 2;
  } else {
    // bandpass（0 dB 峰值增益）
    b0 = alpha;
    b1 = 0;
    b2 = -alpha;
  }
  const gain = Math.pow(10, gainDb / 20);
  const n0 = b0 / a0;
  const n1 = b1 / a0;
  const n2 = b2 / a0;
  const d1 = (-2 * cos) / a0;
  const d2 = (1 - alpha) / a0;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  return (x) => {
    const y = n0 * x + n1 * x1 + n2 * x2 - d1 * y1 - d2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y * gain;
  };
}

function peakOf(data) {
  let peak = 0;
  for (let i = 0; i < data.length; i += 1) {
    const v = Math.abs(data[i]);
    if (v > peak) peak = v;
  }
  return peak;
}

function normalizeTo(data, target) {
  const peak = peakOf(data);
  if (peak <= 1e-9) return;
  const gain = target / peak;
  for (let i = 0; i < data.length; i += 1) data[i] *= gain;
}

// ---- 拨弦（木 / 电）：Karplus-Strong + 拨片噪声 + 琴体共振 ----

function synthPluck({ sampleRate, freq, seconds, tier, seed, electric = false }) {
  const total = Math.max(1, Math.ceil(sampleRate * seconds));
  const out = new Float32Array(total);
  const period = Math.max(2, Math.round(sampleRate / freq));
  const rnd = mulberry32(seed);
  const brightness = tier === 'ff' ? 0.62 : tier === 'mf' ? 0.46 : 0.34;

  // 激励：一段低通噪声当「拨片扫过弦」的初始位移。
  const line = new Float32Array(period);
  let state = 0;
  for (let i = 0; i < period; i += 1) {
    const noise = rnd() * 2 - 1;
    state = state * (1 - brightness) + noise * brightness;
    line[i] = state;
  }
  // 拨弦位置：靠桥拾音会造成偶次谐波凹陷，电吉他更明显。
  const pluckOffset = electric ? Math.max(1, Math.round(period * 0.18)) : Math.max(1, Math.round(period * 0.12));

  // 结尾衰减到 ~5%：弦越短、需要保留的时间越长，循环增益越大。
  const loopGain = Math.pow(0.05, 1 / Math.max(1, freq * seconds));
  const dampA = tier === 'ff' ? 0.42 : tier === 'mf' ? 0.5 : 0.56;

  let idx = 0;
  for (let n = 0; n < total; n += 1) {
    const cur = line[idx];
    const next = line[(idx + 1) % period];
    const comb = 0.72 * cur - 0.28 * line[(idx + period - pluckOffset) % period];
    const fed = loopGain * ((1 - dampA) * cur + dampA * next);
    line[idx] = fed;
    out[n] = 0.6 * cur + 0.4 * comb;
    idx = (idx + 1) % period;
  }

  // 琴体共振：木吉他三个峰，电吉他更薄一点。
  const bodySpec = electric
    ? [[120, 1.3, 3], [330, 1.8, 2]]
    : [[100, 1.9, 5], [205, 2.4, 4], [400, 2.2, 2.5]];
  const stage = out;
  bodySpec.forEach(([f, q, gainDb]) => {
    const filter = biquad('bandpass', Math.min(sampleRate * 0.45, f), q, sampleRate, gainDb);
    for (let i = 0; i < total; i += 1) stage[i] = filter(stage[i]);
  });
  for (let i = 0; i < total; i += 1) out[i] = 0.62 * out[i] + 0.38 * stage[i];

  // 拨片噪声：25–40 ms，决定「指尖/拨片触弦」能不能听出来。
  const pickMs = electric ? 26 : tier === 'ff' ? 38 : 32;
  const pickSamples = Math.round((pickMs / 1000) * sampleRate);
  const pickLevel = (tier === 'ff' ? 0.1 : tier === 'mf' ? 0.062 : 0.034) * (electric ? 1.25 : 1);
  const pickHigh = biquad('highpass', electric ? 2400 : 1900, 0.8, sampleRate);
  const pickLow = biquad('lowpass', electric ? 9000 : 6800, 0.7, sampleRate);
  for (let i = 0; i < pickSamples && i < total; i += 1) {
    const decay = Math.pow(1 - i / pickSamples, 2.4);
    out[i] += pickLow(pickHigh(rnd() * 2 - 1)) * pickLevel * decay;
  }

  if (electric) {
    // 轻过载：软饱和 + 6 kHz 以上削掉，避免「毛刺感」。
    // tanh 用 Padé 近似（x(27+x²)/(27+9x²)），逐样本调 Math.tanh 在电吉他 18 个 buffer 上是明显开销。
    const drive = 1.9;
    const shape = 2.9;
    const tame = biquad('lowpass', 6200, 0.7, sampleRate);
    for (let i = 0; i < total; i += 1) {
      const x = out[i] * drive;
      const sat = (x * (27 + x * x)) / (27 + 9 * x * x);
      out[i] = tame(sat / shape);
    }
  } else {
    const tame = biquad('lowpass', 7600, 0.7, sampleRate);
    for (let i = 0; i < total; i += 1) out[i] = tame(out[i]);
  }

  normalizeTo(out, TIER_PEAK[tier]);
  return out;
}

// ---- 钢琴：加法合成 + 双段衰减 + 弦组失谐 ----

function synthPiano({ sampleRate, freq, seconds, tier, seed }) {
  const total = Math.max(1, Math.ceil(sampleRate * seconds));
  const out = new Float32Array(total);
  const rnd = mulberry32(seed);
  const bright = tier === 'ff' ? 1 : tier === 'mf' ? 0.72 : 0.5;
  const inharmonicity = 0.00035 * Math.pow(2, (60 - 12 * Math.log2(freq / 440) - 12) / 24);
  const slowTau = (tier === 'ff' ? 3.4 : tier === 'mf' ? 2.7 : 2.1) * Math.pow(2, -(Math.log2(freq / 130.81) * 0.22));
  const partials = tier === 'ff' ? 10 : tier === 'mf' ? 8 : 6;
  const slowMul = Math.exp(-1 / (slowTau * sampleRate));

  // 递归振荡器（y[n] = 2cos(w)·y[n-1] − y[n-2]）替代逐样本 Math.sin：
  // 36 个 buffer 的加法合成如果每样本算一次 sin，桌面也要 5 s，超出预算一个数量级。
  for (let k = 1; k <= partials; k += 1) {
    const partialFreq = freq * k * Math.sqrt(1 + inharmonicity * k * k);
    if (partialFreq > sampleRate * 0.42) break;
    const strings = k <= 2 ? [-4.5, 0, 4.5] : [0];
    const amp = ((1 / Math.pow(k, 1.55 - 0.35 * bright)) * (k === 1 ? 0.85 : 1) * 0.5) / strings.length;
    const fastAmp = (0.5 * bright) / Math.pow(k, 1.1);
    const fastMul = Math.exp(-1 / ((0.1 + 0.02 * k) * sampleRate));
    const phase0 = rnd() * Math.PI * 2; // 同一 partial 的弦组共用相位，起音是同相叠加而不是互相抵消
    strings.forEach((cents) => {
      const w = (2 * Math.PI * partialFreq * Math.pow(2, cents / 1200)) / sampleRate;
      const c = 2 * Math.cos(w);
      let y1 = Math.sin(phase0);
      let y2 = Math.sin(phase0 - w);
      let slow = 1;
      let fast = fastAmp;
      for (let n = 0; n < total; n += 1) {
        const y = c * y1 - y2;
        y2 = y1;
        y1 = y;
        out[n] += y * (slow + fast) * amp;
        slow *= slowMul;
        fast *= fastMul;
      }
    });
  }

  // 击弦噪声：5 ms 的短瞬态。
  const hammerSamples = Math.round(0.005 * sampleRate);
  const hammerHigh = biquad('highpass', 2600, 0.7, sampleRate);
  for (let i = 0; i < hammerSamples && i < total; i += 1) {
    out[i] += hammerHigh(rnd() * 2 - 1) * 0.08 * bright * Math.pow(1 - i / hammerSamples, 2);
  }

  const tame = biquad('lowpass', 7200, 0.6, sampleRate);
  for (let i = 0; i < total; i += 1) out[i] = tame(out[i]);

  // 极端高音可能一个 partial 都放不下，兜底一个基频正弦，避免整条 buffer 是静音。
  if (peakOf(out) < 1e-6) {
    const w = (2 * Math.PI * Math.min(freq, sampleRate * 0.4)) / sampleRate;
    for (let n = 0; n < total; n += 1) out[n] = Math.sin(w * n) * Math.exp(-(n / sampleRate) / slowTau);
  }

  normalizeTo(out, TIER_PEAK[tier]);
  return out;
}

// ---- 电钢：FM 1:1 + 音叉式衰减 ----

function synthFm({ sampleRate, freq, seconds, tier, seed }) {
  const total = Math.max(1, Math.ceil(sampleRate * seconds));
  const out = new Float32Array(total);
  const rnd = mulberry32(seed);
  const index0 = tier === 'ff' ? 3.5 : tier === 'mf' ? 2.3 : 1.2;
  const indexTau = 0.35 + (tier === 'ff' ? 0.25 : 0);
  const bodyTau = tier === 'ff' ? 1.9 : tier === 'mf' ? 1.5 : 1.15;
  const w = (2 * Math.PI * freq) / sampleRate;
  const wTine = (2 * Math.PI * freq * 4.02) / sampleRate;
  const phase0 = rnd() * Math.PI * 2;

  for (let n = 0; n < total; n += 1) {
    const t = n / sampleRate;
    const index = index0 * Math.exp(-t / indexTau);
    const mod = Math.sin(w * n + phase0);
    const carrier = Math.sin(w * n + phase0 + index * mod);
    const env = Math.exp(-t / bodyTau);
    const tine = Math.sin(wTine * n) * Math.exp(-t / 0.055) * 0.5 * (tier === 'ff' ? 1.15 : 0.75);
    out[n] = (carrier * env + tine * env) * 0.6;
  }

  const tame = biquad('lowpass', 6400, 0.6, sampleRate);
  for (let i = 0; i < total; i += 1) out[i] = tame(out[i]);

  normalizeTo(out, TIER_PEAK[tier]);
  return out;
}

const SYNTHS = { pluck: synthPluck, piano: synthPiano, fm: synthFm };

// ---- 渲染 ----

function renderOne({ sampleRate, voice, midi, tier, seconds }) {
  const freq = midiToFreq(midi);
  const seed = Math.round(midi * 97 + VOICE_TIERS.indexOf(tier) * 13 + voice.id.length * 31 + (voice.id === 'electric' ? 7 : 0));
  const synth = SYNTHS[voice.kind] || synthPluck;
  return synth({ sampleRate, freq, seconds, tier, seed, electric: voice.id === 'electric' });
}

const libraryCache = new Map();

// 同步渲染一整套；返回 { buffers, elapsedMs, bytes, keys }。
export function renderVoiceLibrary(context, voiceId, { sampleRate } = {}) {
  const voice = getLibraryVoice(voiceId);
  const rate = Math.max(8000, Math.round(Number(sampleRate) || context?.sampleRate || 44100));
  const plan = planVoiceBuffers(voice.id);
  const started = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  const buffers = new Map();
  let bytes = 0;
  plan.forEach(({ midi, tier, seconds }) => {
    const samples = renderOne({ sampleRate: rate, voice, midi, tier, seconds });
    const buffer = context.createBuffer(1, samples.length, rate);
    buffer.getChannelData(0).set(samples);
    buffers.set(`${midi}:${tier}`, { buffer, midi, tier });
    bytes += samples.length * 4;
  });
  const elapsedMs = (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()) - started;
  const result = { voiceId: voice.id, sampleRate: rate, buffers, elapsedMs, bytes, count: plan.length };
  libraryCache.set(voice.id, result);
  return result;
}

export function getVoiceLibrary(voiceId) {
  return libraryCache.get(normalizeVoiceId(voiceId)) || null;
}

export function ensureVoiceLibrary(context, voiceId, options) {
  const id = normalizeVoiceId(voiceId);
  const cached = libraryCache.get(id);
  if (cached) return cached;
  return renderVoiceLibrary(context, id, options);
}

export function clearVoiceLibraries() {
  libraryCache.clear();
}

export function libraryStats(voiceId) {
  const cached = getVoiceLibrary(voiceId);
  if (!cached) return null;
  return {
    voiceId: cached.voiceId,
    sampleRate: cached.sampleRate,
    count: cached.count,
    elapsedMs: Math.round(cached.elapsedMs * 10) / 10,
    megabytes: Math.round((cached.bytes / 1048576) * 10) / 10
  };
}

// ---- 选源：按弦近取，不按音高瞎取 ----

export function pickSample(library, midi, tierOrVelocity) {
  const target = Math.round(Number(midi));
  const tier = VOICE_TIERS.includes(tierOrVelocity) ? tierOrVelocity : dynamicTier(tierOrVelocity);
  if (!library || !library.buffers) return null;
  const anchors = [...new Set(Array.from(library.buffers.values()).map((item) => item.midi))].sort((a, b) => a - b);
  if (!anchors.length) return null;

  // 选源：按弦近取。rate 必须是 2^(半音差/12) 才算对了音高，
  // 所以只能在「真实锚点」里挑离目标最近的，不能靠整八度折叠把 rate 拉回 1（那会整体跑低一个八度）。
  let bestAnchor = anchors[0];
  let bestCost = Infinity;
  anchors.forEach((anchor) => {
    const cost = Math.abs(Math.log2(Math.pow(2, (target - anchor) / 12)));
    if (cost < bestCost) {
      bestCost = cost;
      bestAnchor = anchor;
    }
  });
  const best = bestAnchor;
  const rate = Math.max(0.25, Math.min(4, Math.pow(2, (target - best) / 12)));

  // 该锚点没有这个力度档时退到最近的档。
  const tierOrder = VOICE_TIERS;
  const wanted = tierOrder.indexOf(tier);
  const tiers = tierOrder
    .map((name, index) => ({ name, index }))
    .filter((item) => library.buffers.has(`${best}:${item.name}`))
    .sort((a, b) => Math.abs(a.index - wanted) - Math.abs(b.index - wanted));
  const pickedTier = tiers.length ? tiers[0].name : tier;
  const entry = library.buffers.get(`${best}:${pickedTier}`);
  if (!entry) return null;
  const semitones = Math.round(12 * Math.log2(rate) * 100) / 100;
  return { buffer: entry.buffer, rate, sourceMidi: best, tier: pickedTier, semitones };
}
// ---- 播放：BufferSource + playbackRate / detune ----
// 技巧全部沿用原来的语义，只是把「改振荡器频率」换成「改 playbackRate」：
//   · 推弦 / 震音：playbackRate 定点或斜坡（glide 用线性斜坡，击勾弦定点切换）；
//   · 揉弦：LFO 进 detune（音分），深度与渐入跟原实现一致；
//   · 滑弦：起音时从 ±2 半音的 rate 拉回目标；
//   · 延音：buffer 不够长时把尾巴 120 ms 做循环，避免长音提前消失。

function clampSeconds(value, fallback = 0.2) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(8, Math.max(0.08, number));
}

function normalizeBends(bends, duration) {
  if (!Array.isArray(bends)) return [];
  return bends
    .map((bend) => {
      const atSeconds = Number(bend.atSeconds);
      const midi = Number(bend.midi);
      if (!Number.isFinite(atSeconds) || !Number.isFinite(midi)) return null;
      if (atSeconds < 0 || atSeconds >= duration) return null;
      const glide = Number(bend.glideSeconds);
      return {
        atSeconds,
        midi,
        mode: bend.mode === 'glide' ? 'glide' : 'step',
        glideSeconds: Number.isFinite(glide) && glide > 0 ? Math.min(0.5, glide) : 0,
        touch: bend.touch === 'hammer' || bend.touch === 'pull' ? bend.touch : ''
      };
    })
    .filter(Boolean);
}

function scheduleTouchNoise(context, destination, atTime, touch) {
  const hammer = touch === 'hammer';
  const seconds = hammer ? 0.01 : 0.007;
  const peak = hammer ? 0.22 : 0.15;
  const samples = Math.max(1, Math.round(seconds * context.sampleRate));
  const buffer = context.createBuffer(1, samples, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < samples; i += 1) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / samples, hammer ? 2.2 : 3);
  }
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(hammer ? 1100 : 2000, atTime);
  filter.Q.setValueAtTime(hammer ? 0.9 : 1.1, atTime);
  gain.gain.setValueAtTime(0.0001, atTime);
  gain.gain.exponentialRampToValueAtTime(peak, atTime + 0.0008);
  gain.gain.exponentialRampToValueAtTime(0.0001, atTime + seconds);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(destination);
  source.start(atTime);
  source.stop(atTime + seconds + 0.004);
  return source;
}

export function createSampledNote(context, library, {
  at = context.currentTime,
  midi,
  seconds = 0.2,
  destination = context.destination,
  level = 1,
  velocity = 1,
  bends = [],
  trill = null,
  vibrato = null,
  slideIn = null,
  sustain = false
} = {}) {
  const midiNumber = Number(midi);
  if (!Number.isFinite(midiNumber)) return null;
  const picked = pickSample(library, midiNumber, dynamicTier(velocity));
  if (!picked) return null;

  const start = Math.max(0, Number(at) || 0);
  const duration = clampSeconds(seconds);
  const end = start + duration;
  const gainValue = Math.max(0.02, Math.min(1.6, Number(level) || 1));

  const source = context.createBufferSource();
  source.buffer = picked.buffer;
  source.playbackRate.setValueAtTime(picked.rate, start);

  const out = context.createGain();
  const release = Math.min(0.03, Math.max(0.012, duration * 0.2));
  const releaseStart = Math.max(start + 0.02, end - release);
  const bufferTail = source.buffer.duration / Math.max(0.5, picked.rate);
  // 延音 / 长音：buffer 自然长约等于时值时把尾巴做循环，保证长音不会「半路没了」。
  if (duration > bufferTail * 0.92 && source.buffer.duration > 0.2) {
    const loopEnd = Math.max(0.05, source.buffer.duration - 0.004);
    const loopStart = Math.max(0, loopEnd - 0.12);
    source.loop = true;
    source.loopStart = loopStart;
    source.loopEnd = loopEnd;
    out.gain.setValueAtTime(gainValue, start);
    out.gain.setValueAtTime(gainValue, start + Math.max(0, bufferTail * 0.6));
    out.gain.linearRampToValueAtTime(gainValue * 0.45, releaseStart);
  } else if (sustain && duration >= 0.5) {
    out.gain.setValueAtTime(gainValue * 0.92, start);
    out.gain.setValueAtTime(gainValue * 0.72, releaseStart);
  } else {
    out.gain.setValueAtTime(gainValue, start);
  }
  out.gain.exponentialRampToValueAtTime(0.0001, end);

  const nodes = [source];
  source.connect(out);
  out.connect(destination);

  // 滑弦：从 ±2 半音的 rate 拉回目标 rate（沿用原来 12–50 ms 的时长）。
  if (slideIn) {
    const semitones = slideIn.direction === 'above' ? 2 : -2;
    const span = Math.min(0.05, Math.max(0.012, duration * 0.25));
    source.playbackRate.setValueAtTime(picked.rate * Math.pow(2, semitones / 12), start);
    source.playbackRate.linearRampToValueAtTime(picked.rate, start + span);
  }

  const bendPlan = normalizeBends(bends, duration);
  if (trill) {
    const period = Math.max(0.04, Number(trill.periodSeconds) || 0.125);
    const changes = Math.min(
      Math.max(1, Number(trill.maxChanges) || 16),
      Math.max(0, Number(trill.changes) || Math.floor(duration / period))
    );
    const trillMidi = Number(trill.midi);
    if (Number.isFinite(trillMidi) && changes >= 1 && !bendPlan.length) {
      for (let index = 1; index <= changes; index += 1) {
        const atSeconds = index * period;
        if (!(atSeconds < duration)) break;
        bendPlan.push({
          atSeconds,
          midi: index % 2 === 1 ? trillMidi : midiNumber,
          mode: 'step',
          glideSeconds: 0,
          touch: ''
        });
      }
    }
  }
  bendPlan.forEach((bend) => {
    const atTime = Math.min(end, start + bend.atSeconds);
    const targetRate = picked.rate * Math.pow(2, (bend.midi - midiNumber) / 12);
    if (bend.mode === 'glide' && bend.glideSeconds > 0) {
      source.playbackRate.linearRampToValueAtTime(targetRate, Math.min(end, atTime + bend.glideSeconds));
    } else {
      source.playbackRate.setValueAtTime(targetRate, atTime);
    }
    if (bend.touch) {
      const touch = scheduleTouchNoise(context, out, atTime, bend.touch);
      if (touch) nodes.push(touch);
    }
  });

  const vibratoPlan = trill ? null : (() => {
    if (!vibrato || !(duration > 0.14)) return null;
    const rate = Math.min(9, Math.max(3, Number(vibrato.rate_hz) || 5.5));
    const depth = Math.min(120, Math.max(4, Number(vibrato.depth_cents) || 32));
    return { rate, depth };
  })();
  if (vibratoPlan) {
    const lfo = context.createOscillator();
    const depth = context.createGain();
    const rampIn = Math.min(0.09, Math.max(0.02, duration * 0.16));
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(vibratoPlan.rate, start);
    depth.gain.setValueAtTime(0.0001, start);
    depth.gain.exponentialRampToValueAtTime(vibratoPlan.depth, start + rampIn);
    depth.gain.setValueAtTime(vibratoPlan.depth, start + Math.max(rampIn, end - 0.06));
    depth.gain.exponentialRampToValueAtTime(0.0001, end);
    lfo.connect(depth);
    depth.connect(source.detune);
    lfo.start(start);
    lfo.stop(end + 0.03);
    nodes.push(lfo);
  }

  source.start(start);
  source.stop(end + 0.02);

  return {
    nodes,
    gain: out,
    sourceMidi: picked.sourceMidi,
    rate: picked.rate,
    tier: picked.tier,
    addEventListener: (...args) => source.addEventListener?.(...args),
    stop: (when = context.currentTime + 0.02) => {
      nodes.forEach((node) => {
        try { node.stop(when); } catch (_) { /* 已经停止 */ }
      });
    },
    fadeOut: (releaseSeconds = 0.012) => {
      // L0 复音超限：最早起音的先淡出。
      const now = context.currentTime;
      const span = Math.min(0.2, Math.max(0.008, Number(releaseSeconds) || 0.012));
      try {
        out.gain.cancelScheduledValues(now);
        out.gain.setValueAtTime(Math.max(0.0001, Number(out.gain.value) || 0.0001), now);
        out.gain.exponentialRampToValueAtTime(0.0001, now + span);
      } catch (_) { /* 参数已结束 */ }
      nodes.forEach((node) => {
        try { node.stop(now + span + 0.004); } catch (_) { /* 已经停止 */ }
      });
    }
  };
}
