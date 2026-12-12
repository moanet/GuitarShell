// A0 音色库：四个乐器音色，全部离线预渲染成 AudioBuffer，播放走 BufferSource + playbackRate。
// 合成器用纯 JS DSP 直接写样本（不是 OfflineAudioContext 图）：
//   · Karplus-Strong 需要精确到样本的延迟线反馈，图节点的 DelayNode 最小 128 帧量子会毁掉高音；
//   · 纯函数可以脱离浏览器在 Node 里跑测试，时长/峰值/亮度都能复算。
// 对外仍是「启动时渲染一次 → 存 AudioBuffer → 播放时 BufferSource」，没有实时合成。

export const DEFAULT_VOICE_ID = 'acoustic';

export const VOICE_TIERS = ['pp', 'mf', 'ff'];

// 三个力度档的目标峰值（单 buffer 归一到这里，混音前不再各自漂移）。
export const TIER_PEAK = { pp: 0.18, mf: 0.4, ff: 0.68 };

// buffer 长度到这个比例之后各泛音停止衰减，尾巴成为稳态，供延音循环使用（0.68 = 前 68% 自然衰减，之后才进稳态）。
export const SUSPEND_AT = 0.68;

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
    note: '加法弦模型 + 琴体 EQ + 6ms 拨片噪声',
    kind: 'pluck',
    anchors: GUITAR_ANCHORS
  },
  {
    id: 'electric',
    name: '电吉他',
    short: '电',
    note: '加法弦模型 + 轻过载，尾音更长',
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

// RBJ peaking EQ：只抬/压一段，不像 bandpass 那样把整段频谱掐掉。
function peaking(freq, q, gainDb, sampleRate) {
  const A = Math.pow(10, gainDb / 40);
  const w0 = (2 * Math.PI * Math.min(freq, sampleRate * 0.45)) / sampleRate;
  const cos = Math.cos(w0);
  const alpha = Math.sin(w0) / (2 * q);
  const a0 = 1 + alpha / A;
  const b0 = (1 + alpha * A) / a0;
  const b1 = (-2 * cos) / a0;
  const b2 = (1 - alpha * A) / a0;
  const a1 = (-2 * cos) / a0;
  const a2 = (1 - alpha / A) / a0;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  return (x) => {
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}

// 延音循环段：从 SUSPEND_AT 之后开始。那一段各泛音已经停止衰减（稳态），
// 所以循环的是真正不随时间变化的波形——既不跳相位，也不跳电平，更不会每圈把亮度重启。
// 长度再对齐到基频的整数个周期，并在一个周期内挑跳变最小的起点（采样取整的残差）。
function makeSustainLoop(data, sampleRate, freq) {
  const len = data.length;
  if (!(freq > 0)) return null;
  const minSamples = Math.round(sampleRate * 0.2);
  let loopStart = Math.round(len * SUSPEND_AT);
  if (len - loopStart < minSamples) loopStart = Math.max(0, len - minSamples);
  if (loopStart <= 0) return null;

  const periodSamples = sampleRate / freq;
  const endSample = len - 1; // 循环终点留在 buffer 末尾之前 1 个样本，避开 loopEnd == duration 的边界差一问题
  // 关键：循环长度必须是整数个基频周期，否则每绕一圈就丢掉（或多出）一个相位差，
  // 高次泛音每圈跳一次——听感正是「中后段基频突然落下又提上去」。
  // 所以只在「整周期数」附近微调长度（±2 个样本），起点随之反推，绝不按样本自由平移起点。
  const periodsInLoop = Math.max(1, Math.round((len - loopStart) / periodSamples));
  let bestStart = -1;
  let bestEnd = -1;
  let bestCost = Infinity;
  for (let p = periodsInLoop - 1; p <= periodsInLoop + 1; p += 1) {
    if (p < 1) continue;
    const nominal = Math.round(p * periodSamples);
    for (let delta = -2; delta <= 2; delta += 1) {
      const loopSamples = nominal + delta;
      const start = endSample - loopSamples;
      if (start <= 0 || loopSamples < minSamples) continue;
      // 代价同时看电平跳变与斜率跳变，避免「值相等但方向反了」的接缝。
      const levelJump = Math.abs(data[start] - data[endSample - 1]);
      const slopeJump = Math.abs((data[start] - data[start - 1]) - (data[endSample - 1] - data[endSample - 2]));
      const cost = levelJump + slopeJump * 2;
      if (cost < bestCost) {
        bestCost = cost;
        bestStart = start;
        bestEnd = endSample;
      }
    }
  }
  if (bestStart < 0) return null;
  return { loopStart: bestStart / sampleRate, loopEnd: bestEnd / sampleRate };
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

// ---- 拨弦（木 / 电）：加法弦模型 + 琴体 peaking + 极短拨片噪声 ----
// 旧版是 Karplus-Strong + 三级串联 bandpass 做琴体，实测谱心 229 Hz、800 Hz 以上能量 0%，
// 听感是「竹筷子敲木头」。改成和钢琴同一套思路：泛音列完整、高次泛音衰减更快、
// 琴体用 peaking（只抬几个峰，不掐掉整段），拨片噪声从 32 ms 缩到 6 ms。

function synthString({ sampleRate, freq, seconds, tier, seed, electric = false }) {
  const total = Math.max(1, Math.ceil(sampleRate * seconds));
  const out = new Float32Array(total);
  const rnd = mulberry32(seed);
  const bright = tier === 'ff' ? 1 : tier === 'mf' ? 0.72 : 0.45;
  // 延音循环从这里开始，之后各泛音停止衰减（见 makeSustainLoop）。位置与 renderVoiceLibrary 的 T0 一致。
  const freezeN = Math.round(total * SUSPEND_AT);

  // 拨弦点占弦长的比例：越靠桥，高次泛音越强、基频越薄；电吉他拨得更靠桥。
  const pluckPos = electric ? 0.17 : 0.12;
  // 基频 T60：低音弦长、高音弦短；电吉他整体更长（拾音器不需要靠箱体撑音量）。
  // 木吉他 2026-12-12 调整：t60 基准 3.8 → 4.5，尾音长了约 18%（真机上反馈「干瘪」，衰减比电吉他快一倍）。
  const t60 = Math.min(6.5, Math.max(1.2, (electric ? 5.6 : 4.9) * Math.pow(196 / freq, 0.42)));
  const tau1 = t60 / 6.9078;

  // 泛音上限：木吉他 5 kHz、电吉他 6.5 kHz。再往上真实吉他里主要是拨片噪声，交给噪声段。
  const limitFreq = Math.min(sampleRate * 0.42, electric ? 6500 : 5000);
  const partials = Math.max(1, Math.min(28, Math.floor(limitFreq / freq)));

  for (let k = 1; k <= partials; k += 1) {
    // 拨弦点梳状缺失：位置 p 会把第 1/p、2/p… 次泛音掐掉，这是「弹在哪儿」的音色差别。
    const comb = Math.abs(Math.sin(Math.PI * k * pluckPos));
    if (k > 1 && comb < 0.1) continue;
    // 木吉他倾斜 0.88 → 0.78：实测 G3 上 1–2 kHz 只有 0.2%（纯基频），听感是「只有咚、没有弦」。
    const tilt = electric ? 0.8 : 0.68;
    const amp = ((k === 1 ? 1 : Math.max(0.14, comb)) / Math.pow(k, tilt + 0.3 * (1 - bright))) * 0.55;
    // 高次泛音先死：越高的泛音衰减越快，尾音才是「弦在响」而不是「全频一起淡出」。
    const tauK = tau1 / (1 + (electric ? 0.4 : 0.24) * (k - 1));
    const tauMul = Math.exp(-1 / Math.max(1, tauK * sampleRate));
    const w = (2 * Math.PI * freq * k) / sampleRate;
    const c = 2 * Math.cos(w);
    // 相位随机（和钢琴同一套做法）。全对齐会让所有泛音在 t=0 叠成一个尖峰，
    // 归一化被这个尖峰吃掉，稳态音就变薄，听感是「敲了一下木头」而不是「弦在响」。
    const phase0 = rnd() * Math.PI * 2;
    let y1 = Math.sin(phase0);
    let y2 = Math.sin(phase0 - w);
    let env = amp;
    for (let n = 0; n < total; n += 1) {
      const y = c * y1 - y2;
      y2 = y1;
      y1 = y;
      out[n] += y * env;
      // 过了 freezeN 停止衰减：这一段要拿来当延音循环，必须是稳态，否则每圈音色都会「重新变亮」。
      if (n < freezeN) env *= tauMul;
    }
  }

  // 琴体：只有木吉他有木箱峰。电吉他靠的是拾音器，不是箱体，所以这里不加。
  if (!electric) {
    [[98, 1.0, 3.2], [210, 1.1, 1.6], [430, 1.15, 2.0]].forEach(([f, q, gainDb]) => {
      const filter = peaking(f, q, gainDb, sampleRate);
      for (let i = 0; i < total; i += 1) out[i] = filter(out[i]);
    });
  }

  // 拨片噪声：6 ms（电吉他 4 ms）。旧版 32 ms 把噪声铺成一段「敲击」，是筷子感的另一半。
  const pickMs = electric ? 4 : 6;
  const pickSamples = Math.min(total, Math.round((pickMs / 1000) * sampleRate));
  const pickLevel = (tier === 'ff' ? 0.17 : tier === 'mf' ? 0.115 : 0.06) * (electric ? 0.85 : 1);
  const pickHigh = biquad('highpass', 1100, 0.7, sampleRate);
  const pickLow = biquad('lowpass', electric ? 8000 : 6000, 0.7, sampleRate);
  for (let i = 0; i < pickSamples; i += 1) {
    const decay = Math.pow(1 - i / pickSamples, 3);
    out[i] += pickLow(pickHigh(rnd() * 2 - 1)) * pickLevel * decay;
  }

  if (electric) {
    // 磁拾音器的味道来自三件事：低频薄（没有木箱）、中高频有一块提升、线圈在 2.6 kHz 附近有谐振峰。
    // 试过对波形做全微分（=弦速），实测泛音比基频还高 5 dB、峰均比 28，太尖太薄，退回「高通 + 两级峰 + 轻过载」。
    const lowCut = biquad('highpass', 88, 0.7, sampleRate);
    const pres = peaking(1500, 0.8, 4, sampleRate);
    const resonance = peaking(2600, 1.3, 3, sampleRate);
    const tame = biquad('lowpass', 6500, 0.7, sampleRate);
    const drive = 1.3;
    for (let i = 0; i < total; i += 1) {
      const x = lowCut(out[i]) * drive;
      const sat = (x * (27 + x * x)) / (27 + 9 * x * x);
      out[i] = tame(resonance(pres(sat / drive)));
    }
  } else {
    const tame = biquad('lowpass', 8200, 0.6, sampleRate);
    for (let i = 0; i < total; i += 1) out[i] = tame(out[i]);
  }

  // 极端高音可能一个泛音都放不下，兜底基频正弦，避免整条 buffer 静音。
  if (peakOf(out) < 1e-6) {
    const w = (2 * Math.PI * Math.min(freq, sampleRate * 0.4)) / sampleRate;
    for (let n = 0; n < total; n += 1) out[n] = Math.sin(w * n) * Math.exp(-(n / sampleRate) / tau1);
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
  // 参数回到最初那版（6/8/10 个泛音、k^1.1 的短促攻击、5 ms 2.6 kHz 击弦噪声、7.2 kHz 低通），
  // 那版的音色是用户第一次试听时评「比较接近真实」的。只做两处为循环服务的改动：
  // 非谐性归零、弦组失谐归零——两者都会让泛音不是 f0 的整数倍，延音循环就必然每圈跳相位。
  const inharmonicity = 0;
  const slowTau = (tier === 'ff' ? 1.9 : tier === 'mf' ? 1.5 : tier === 'pp' ? 1.2 : 1.5) * Math.pow(2, -(Math.log2(freq / 130.81) * 0.22));
  const partials = tier === 'ff' ? 10 : tier === 'mf' ? 8 : 6;
  const freezeN = Math.round(total * SUSPEND_AT);

  // 递归振荡器（y[n] = 2cos(w)·y[n-1] − y[n-2]）替代逐样本 Math.sin：
  // 36 个 buffer 的加法合成如果每样本算一次 sin，桌面也要 5 s，超出预算一个数量级。
  for (let k = 1; k <= partials; k += 1) {
    const partialFreq = freq * k * Math.sqrt(1 + inharmonicity * k * k);
    if (partialFreq > sampleRate * 0.42) break;
    const strings = [0];
    const amp = ((1 / Math.pow(k, 1.55 - 0.35 * bright)) * (k === 1 ? 0.85 : 1) * 0.5) / strings.length;
    // 高次泛音衰得更快：所有泛音同速衰减的话，冻结点之后就是一条不变的谐波列，听感是管风琴。
    const slowMulK = Math.exp(-1 / ((slowTau / (1 + 0.1 * (k - 1))) * sampleRate));
    const fastAmp = (0.5 * bright) / Math.pow(k, 1.1);
    const fastMul = Math.exp(-1 / ((0.1 + 0.02 * k) * sampleRate));
    const phase0 = rnd() * Math.PI * 2;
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
        // 尾段冻结成稳态，延音循环才不会每圈把亮度「重启」一次。
        if (n < freezeN) {
          slow *= slowMulK;
          fast *= fastMul;
        }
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
  out.decayTau = slowTau;
  return out;
}

// 贝塞尔函数 J0 的幂级数（|x| ≤ ~4 收敛很好），用来算 FM 里基频的幅度。
function besselJ0(x) {
  let sum = 1;
  let term = 1;
  for (let k = 1; k <= 14; k += 1) {
    term *= -(x * x) / (4 * k * k);
    sum += term;
  }
  return sum;
}

// ---- 电钢：FM 1:1 + 音叉式衰减 ----

function synthFm({ sampleRate, freq, seconds, tier, seed }) {
  const total = Math.max(1, Math.ceil(sampleRate * seconds));
  const out = new Float32Array(total);
  const rnd = mulberry32(seed);
  // 取向是「圆润」（参考 CP73 那类电钢）：指数只到 0.8–2.0，侧带少而柔，不追金属亮。
  // 基频稳定性由「干基频 + J0 补偿」保证，与指数高低无关，可以放心压低。
  const index0 = tier === 'ff' ? 2.6 : tier === 'mf' ? 1.8 : 1.0;
  const indexTau = 0.35 + (tier === 'ff' ? 0.25 : 0);
  // lead 取向（2026-12-12）：延音收短约 20%，旋律句尾不拖泥带水；同时给 2 kHz 补一格存在感。
  const bodyTau = tier === 'ff' ? 1.5 : tier === 'mf' ? 1.2 : 0.92;
  const w = (2 * Math.PI * freq) / sampleRate;
  const wTine = (2 * Math.PI * freq * 4) / sampleRate;
  const wTine2 = (2 * Math.PI * freq * 8) / sampleRate;
  const phase0 = rnd() * Math.PI * 2;
  const freezeAt = (total * SUSPEND_AT) / sampleRate;
  // 调制指数与环境包络都在 freezeAt 处冻住，尾段才是稳态（否则延音循环每圈会变一次音色）。
  const envAtFreeze = Math.exp(-freezeAt / bodyTau);
  const indexAtFreeze = index0 * Math.exp(-freezeAt / indexTau);
  // FM 频谱里基频的幅度是 J0(index)，index 衰减时它会先被抵到 0 再涨回来。
  // 补一条固定权重的干基频，再把整体按 (dry + J0(index)) 归一，基频就全程平直，
  // 同时保留高指数带来的金属亮度与指数衰减的音色变化。
  const dry = 0.6;

  for (let n = 0; n < total; n += 1) {
    const t = n / sampleRate;
    const index = t < freezeAt ? index0 * Math.exp(-t / indexTau) : indexAtFreeze;
    const mod = Math.sin(w * n + phase0);
    const carrier = Math.sin(w * n + phase0 + index * mod);
    const comp = (dry + besselJ0(index0)) / (dry + besselJ0(index));
    const env = t < freezeAt ? Math.exp(-t / bodyTau) : envAtFreeze;
    // 音叉只留一点点「叮」，衰减更短、电平更低：原来 0.5/-55 ms 是「颗粒」的主要来源。
    // 两个音叉模式：4×f0 给「叮」（约 1 kHz 一带），8×f0 补 2 kHz 的存在感——
    // 没有这一层，400 Hz 以上几乎是空的，听感就是「闷」。都做得很短，不形成持续的颗粒。
    const tine = Math.sin(wTine * n) * Math.exp(-t / 0.045) * 0.3 * (tier === 'ff' ? 1.15 : 0.75)
      + Math.sin(wTine2 * n) * Math.exp(-t / 0.03) * 0.10 * (tier === 'ff' ? 1.15 : 0.75);
    // 6 ms 淡入：去掉起音那一下「咔」，圆润的关键之一。
    const attack = Math.min(1, t / 0.006);
    out[n] = ((carrier + Math.sin(w * n + phase0) * dry) * comp * env + tine * env) * 0.6 * attack;
  }

  // 圆润但不闷：琴体 250 Hz 抬一点，中频 0.8–1.5 kHz 补「在」的感觉（CP73 的 EP 就靠这段），
  // 3.5 kHz 只轻压 1 dB 留一点尖头，低通放回 6 kHz。
  [[250, 0.9, 1.8], [1100, 0.7, 2.6], [2000, 1.0, 1.5], [3500, 0.8, -1.0]].forEach(([f, q, gainDb]) => {
    const filter = peaking(f, q, gainDb, sampleRate);
    for (let i = 0; i < total; i += 1) out[i] = filter(out[i]);
  });
  const tame = biquad('lowpass', 6000, 0.6, sampleRate);
  for (let i = 0; i < total; i += 1) out[i] = tame(out[i]);

  normalizeTo(out, TIER_PEAK[tier]);
  // 圆润版的 RMS 比吉他高约 4.8 dB（泛音少、能量集中在基频，峰均比低），压 0.78 让四件乐器响度接近。
  for (let i = 0; i < total; i += 1) out[i] *= 0.78;
  out.decayTau = bodyTau;
  return out;
}

const SYNTHS = { pluck: synthString, piano: synthPiano, fm: synthFm };

// ---- 渲染 ----

function renderOne({ sampleRate, voice, midi, tier, seconds }) {
  const freq = midiToFreq(midi);
  const seed = Math.round(midi * 97 + VOICE_TIERS.indexOf(tier) * 13 + voice.id.length * 31 + (voice.id === 'electric' ? 7 : 0));
  const synth = SYNTHS[voice.kind] || synthString;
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
    const loop = makeSustainLoop(samples, rate, midiToFreq(midi));
    const buffer = context.createBuffer(1, samples.length, rate);
    buffer.getChannelData(0).set(samples);
    buffers.set(`${midi}:${tier}`, { buffer, midi, tier, loopStart: loop?.loopStart, loopEnd: loop?.loopEnd, decayTau: samples.decayTau });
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
  return { buffer: entry.buffer, rate, sourceMidi: best, tier: pickedTier, semitones, loopStart: entry.loopStart, loopEnd: entry.loopEnd, decayTau: entry.decayTau };
}
// ---- 播放：BufferSource + playbackRate / detune ----
// 技巧全部沿用原来的语义，只是把「改振荡器频率」换成「改 playbackRate」：
//   · 推弦 / 震音：playbackRate 定点或斜坡（glide 用线性斜坡，击勾弦定点切换）；
//   · 揉弦：LFO 进 detune（音分），深度与渐入跟原实现一致；
//   · 滑弦：起音时从 ±2 半音的 rate 拉回目标；
//   · 延音：buffer 不够长时走渲染期做好的无缝延音循环段（见 makeSustainLoop）。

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
      // S4-A8：只给 glideSeconds、没写 mode 的调用（试听台 / 手写场景）按滑音处理，
      // 显式 mode:'step' 才算硬切。
      const isGlide = glide > 0 && bend.mode !== 'step';
      return {
        atSeconds,
        midi,
        kind: bend.kind === 'prebend' || bend.kind === 'release' ? bend.kind : 'bend',
        mode: isGlide ? 'glide' : 'step',
        // 连音（击 / 勾 / 滑）与推弦共用 mode:'glide'，这里留一个标记区分：
        // 只有连音才在落点另起目标音 body，推弦的音本来就是同一个采样在拉。
        legato: !bend.kind && (
          bend.touch === 'hammer' || bend.touch === 'pull' ||
          isGlide || Number.isFinite(Number(bend.gapTicks))
        ),
        glideSeconds: Number.isFinite(glide) && glide > 0 ? Math.min(0.5, glide) : 0,
        touch: bend.touch === 'hammer' || bend.touch === 'pull' || bend.touch === 'bend' ? bend.touch : ''
      };
    })
    .filter(Boolean);
}

function scheduleTouchNoise(context, destination, atTime, touch) {
  const hammer = touch === 'hammer';
  const pull = touch === 'pull';
  const landing = touch === 'slideLand';
  const bend = touch === 'bend';
  // S3-A1：推弦起点那一记拨片噪声要更短更薄（9 ms、带通 1.1 kHz），
  // 它只负责把「滑上去」的合成器味压掉，不能变成第二次拨弦。
  // S4-A8：击弦要「重」——16 ms / 带通 1.1 kHz / 峰值 0.32，是落指的一记闷响；
  // 勾弦要「薄」——9 ms / 带通 2 kHz / 峰值 0.18，是指甲擦过；两个必须能一耳朵分开。
  const seconds = hammer ? 0.016 : landing ? 0.007 : pull ? 0.009 : bend ? 0.009 : 0.007;
  const peak = hammer ? 0.32 : landing ? 0.1 : pull ? 0.18 : bend ? 0.13 : 0.15;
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
  filter.frequency.setValueAtTime(hammer || landing ? 1100 : bend ? 1100 : 2000, atTime);
  filter.Q.setValueAtTime(hammer || bend || landing ? 0.85 : 1.1, atTime);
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

// S4-A8：滑弦的手指摩擦声。真实滑弦最容易被听出来的是「过程中「吱」的一层噪声」，
// 光靠把采样拉快，只会像变调（橡皮筋），没有「手指在弦上走」的质感。
function scheduleSlideFriction(context, destination, from, to, peak = 0.08) {
  const seconds = Math.max(0.05, to - from);
  const samples = Math.max(1, Math.round(seconds * context.sampleRate));
  const buffer = context.createBuffer(1, samples, context.sampleRate);
  const data = buffer.getChannelData(0);
  let previous = 0;
  for (let i = 0; i < samples; i += 1) {
    // 一阶低通 + 轻度高频保留：比纯白噪更接近「粗糙表面摩擦」，不刺耳。
    const white = Math.random() * 2 - 1;
    previous = previous * 0.55 + white * 0.45;
    const shape = Math.min(1, i / (0.02 * context.sampleRate)) *
      Math.min(1, (samples - i) / (0.03 * context.sampleRate));
    data[i] = previous * shape;
  }
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1700, from);
  filter.frequency.linearRampToValueAtTime(2300, from + seconds);
  filter.Q.setValueAtTime(1.3, from);
  gain.gain.setValueAtTime(0.0001, from);
  gain.gain.linearRampToValueAtTime(peak, from + Math.min(0.03, seconds * 0.35));
  gain.gain.setValueAtTime(peak, Math.max(from + 0.031, to - Math.min(0.03, seconds * 0.3)));
  gain.gain.linearRampToValueAtTime(0.0001, to);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(destination);
  source.start(from);
  source.stop(to + 0.004);
  return source;
}

// S4-A8：连音落定的一刻另起一条「目标音高的采样体」。
// 只把老采样的 playbackRate 拉快，音色会跟着变薄变轻（0.4 s 之后能量本来就低了），
// 听感是「第二下没砸下来」。所以目标音要有一条自己的、音高正确的 body，老音让位。
function spawnLegatoBody(context, library, {
  midi,
  at,
  end,
  level,
  fadeIn,
  offset = 0,
  destination
}) {
  const picked = pickSample(library, Number(midi), dynamicTier(0.85));
  if (!picked) return null;
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = picked.buffer;
  source.playbackRate.setValueAtTime(picked.rate, at);
  const remaining = Math.max(0.05, end - at);
  const bufferTail = picked.buffer.duration / Math.max(0.5, picked.rate);
  if (remaining > bufferTail * 0.92 && picked.buffer.duration > 0.2) {
    const loopEnd = picked.loopEnd ?? Math.max(0.05, picked.buffer.duration - 0.004);
    const loopStart = picked.loopStart ?? Math.max(0, loopEnd - 0.12);
    source.loop = true;
    source.loopStart = loopStart;
    source.loopEnd = loopEnd;
  }
  const release = Math.min(0.2, Math.max(0.05, remaining * 0.25));
  const releaseStart = Math.max(at + fadeIn + 0.02, end - release);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(level, at + fadeIn);
  gain.gain.setValueAtTime(level, releaseStart);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  source.connect(gain);
  gain.connect(destination);
  source.start(at, Math.min(offset, Math.max(0, picked.buffer.duration - 0.01)));
  source.stop(end + 0.02);
  return { source, gain };
}

// S2-A5 震音（tremolo）：同一根弦被反复拨动，靠「重新起一条 source」制造颤动。
// 机械感的来源不是「重拨」本身，而是每一次都长得一模一样：同一个力度、同一个音色、
// 卡在同一条网格上。真人 tremolo 是四根手指轮转（p-a-m-i），拇指偏重偏厚、无名指与食指偏轻偏薄，
// 落指也不会精确到毫秒。所以这里做三件事：
// ① 四指循环，每指一套力度 / 起播偏移（亮度）/ 起音 / 微音分 / 余音长度；
// ② 每次都叠一点确定性的随机量（时间 ±2.5%、力度 ±6%、音分 ±0.8），可复算但不成节拍器；
// ③ 仍然跳过拨片瞬态（从 8–17 ms 处起播），余音留到 4 个周期之后与下一次叠住。
const TREMOLO_BODY = 0.55;
const TREMOLO_HIT_LEVEL = 0.34;
const TREMOLO_MAX_HITS = 16;

// p（拇指）→ a（无名指）→ m（中指）→ i（食指）：力度、亮度、厚度、余音各不相同。
const TREMOLO_FINGERS = [
  { level: 1.16, offset: 0.008, attack: 0.0034, cents: -1.6, ring: 4.2 },
  { level: 0.84, offset: 0.015, attack: 0.0026, cents: 2.2, ring: 5.2 },
  { level: 1.02, offset: 0.011, attack: 0.003, cents: -0.6, ring: 4.6 },
  { level: 0.78, offset: 0.017, attack: 0.0024, cents: 3.4, ring: 5.6 }
];

// 确定性伪随机（同一段谱子每次渲染完全一致，可在 Node 里复算）。
function tremoloNoise(index, salt) {
  const x = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// S3-A2 揉弦：不是一条「每下都一模一样」的正弦在抖。
// ① 5–6 Hz 基频 LFO 进 detune（音分），拨弦后 150 ms 才起振、120 ms 渐入（真人不会一拨就揉）；
// ② 每个周期给一点速率漂移、再叠一条 0.7 Hz 的慢速音分漫游，避免机械感；
// ③ 音量跟着同一条 LFO 起伏 ±1.5 dB（10^(1.5/20) ≈ 1.19）。
const VIBRATO_RATE_HZ = 5.5;
const VIBRATO_DEPTH_CENTS = 40;
const VIBRATO_DELAY = 0.15;
const VIBRATO_RAMP_IN = 0.12;
const VIBRATO_RATE_JITTER = 0.22;
const VIBRATO_WANDER = 0.22;
const VIBRATO_VOLUME = 0.16;
// S5-A3：延音（tie / Let Ring / 琶音尾巴）的指数衰减终值 —— 收到约 20% 再进收尾段，
// 收尾段落到约 5% 就停（不再砸到 0.0001，那一下听着就是被掐断）。
const RING_FLOOR = 0.2;
const RING_TAIL = 0.05;
// S5-A4：Ghost 的衰减只需普通音的 60%，低通压到 1.5 kHz（1.2–1.8 kHz 里取中）。
const GHOST_DECAY_SCALE = 0.6;
const GHOST_LOWPASS_HZ = 1500;

// 每次重拨：2.4–3.5 ms 起音 → 指数衰减到下一次重拨之后。四指轮转 + 每下一点随机量，
// 时间、力度、亮度、音分都不重复，听感才不像机器在打点。
function scheduleTremolo(context, buffer, baseRate, {
  start,
  end,
  period,
  hits,
  level,
  destination,
  nodes
}) {
  const made = [];
  const maxOffset = Math.max(0, buffer.duration * 0.1);
  for (let index = 1; index <= hits; index += 1) {
    const finger = TREMOLO_FINGERS[(index - 1) % TREMOLO_FINGERS.length];
    // 时间漂移 ±2.5% 个周期：真人落指不会卡在同一格。
    const atTime = start + index * period + (tremoloNoise(index, 1) - 0.5) * period * 0.05;
    if (!(atTime < end - 0.01)) break;
    // 震音只有主音：GPIF 的 <Trill> 辅助音不发声（2026-12-12 用户定）。
    const source = context.createBufferSource();
    source.buffer = buffer;
    // 微音分（各指不同 + 每下 ±0.8 cent）：同一根弦被反复拨，本来就会有这点游移。
    const cents = finger.cents + (tremoloNoise(index, 2) - 0.5) * 1.6;
    source.playbackRate.setValueAtTime(baseRate * Math.pow(2, cents / 1200), atTime);
    const gain = context.createGain();
    const loudness = Math.max(0.05, TREMOLO_HIT_LEVEL * finger.level * (0.94 + tremoloNoise(index, 3) * 0.12) * level);
    const ring = Math.max(0.05, Math.min(period * (finger.ring + tremoloNoise(index, 4) * 0.6), 0.45));
    const attack = finger.attack + tremoloNoise(index, 5) * 0.0008;
    gain.gain.setValueAtTime(0.0001, atTime);
    gain.gain.linearRampToValueAtTime(loudness, atTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, atTime + ring);
    source.connect(gain);
    gain.connect(destination);
    // 起播点跳过拨片/指甲那一下瞬态：拇指起得早（更亮），食指起得晚（更薄）。
    const offset = Math.min(finger.offset + tremoloNoise(index, 6) * 0.0015, maxOffset);
    source.start(atTime, offset);
    source.stop(atTime + ring + 0.02);
    made.push(source, gain);
  }
  nodes.push(...made);
  return made;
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
  sustain = false,
  ghost = false,
  flatEnvelope = true
} = {}) {
  const midiNumber = Number(midi);
  if (!Number.isFinite(midiNumber)) return null;
  const picked = pickSample(library, midiNumber, dynamicTier(velocity));
  if (!picked) return null;

  const start = Math.max(0, Number(at) || 0);
  // S5-A4：Ghost 是「虚按」—— 弦没压实，音量小、泛音少、而且死得快。
  // 衰减按普通音的 60%（只压 velocity 会听起来像「远处有个正常音」）。
  const duration = clampSeconds(seconds) * (ghost ? GHOST_DECAY_SCALE : 1);
  const end = start + duration;
  const gainValue = Math.max(0.02, Math.min(1.6, Number(level) || 1));

  const source = context.createBufferSource();
  source.buffer = picked.buffer;
  source.playbackRate.setValueAtTime(picked.rate, start);

  const out = context.createGain();
  // 收尾要软：原来只有 12–30 ms 的指数收尾，长音结束时像被「掐断」。
  // 现在按时值给 60–250 ms，短音也不会拖到下一个音上。
  const release = Math.min(0.25, Math.max(0.06, duration * 0.28));
  const releaseStart = Math.max(start + 0.02, end - release);
  const bufferTail = source.buffer.duration / Math.max(0.5, picked.rate);
  // S5-A3：延音分支的收尾目标（0.0001 = 完全静音；延音只落到 ~5%，不要「一刀切掉」）。
  let tailTarget = 0.0001;
  // 延音 / 长音：用渲染时做好的无缝循环段，不再现场拿末尾 120 ms 硬循环。
  if (duration > bufferTail * 0.92 && source.buffer.duration > 0.2) {
    const loopEnd = picked.loopEnd ?? Math.max(0.05, source.buffer.duration - 0.004);
    const loopStart = picked.loopStart ?? Math.max(0, loopEnd - 0.12);
    source.loop = true;
    source.loopStart = loopStart;
    source.loopEnd = loopEnd;
    out.gain.setValueAtTime(gainValue, start);
    // 循环段本身是稳态（渲染时把包络冻住了），所以「衰减」只能在播放端补回来。
    // 钢琴 / 电钢带上渲染时的衰减时间常数 decayTau：从冻结点开始按同一时间常数做指数衰减，
    // 听感才和「没冻住的那条尾巴」一致；否则整段是一条平台，就成了管风琴。
    if (picked.decayTau > 0.05) {
      const freezeOut = Math.min(releaseStart, (source.buffer.duration * SUSPEND_AT) / Math.max(0.5, picked.rate));
      out.gain.setValueAtTime(gainValue, Math.max(start, start + freezeOut));
      out.gain.setTargetAtTime(0.0001, Math.max(start + 0.01, start + freezeOut), picked.decayTau);
    } else {
      // S5-A3：吉他长音也别再走「一条几乎平的斜线到 62% + 末端一刀」。
      // Let Ring / tie / 琶音尾巴的时长经常超过采样本身（这里已经是循环段），
      // 衰减要靠播放端补：指数落到约 20%，收尾段再落到约 5%，听感才是「放开了让它响完」。
      const decayEnd = Math.max(start + 0.05, releaseStart);
      out.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainValue * RING_FLOOR), decayEnd);
      tailTarget = Math.max(0.0004, gainValue * RING_TAIL);
    }
  } else if (sustain && duration >= 0.5) {
    // S5-A3：延音（tie / Let Ring / 琶音尾巴）不再走「0.92 → 0.72 平台 + 末端一刀」。
    // 平台听起来就是一条平线，收尾那 60–250 ms 又像被掐断；真实的长音是「先快后慢」的自然衰减。
    // 现在从满电平按剩余时值指数衰减到约 20%，再在收尾段落到 ~5% 停住（不是砸到 0.0001）。
    const decayEnd = Math.max(start + 0.12, releaseStart);
    out.gain.setValueAtTime(gainValue, start);
    out.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainValue * RING_FLOOR), decayEnd);
    tailTarget = Math.max(0.0004, gainValue * RING_TAIL);
  } else if (flatEnvelope) {
    // S3-A12 默认包络：满电平保持到收尾段（releaseStart），只做末端 60–250 ms 的收尾，
    // 「声音变弱」交给采样自带的自然衰减。
    // 旧做法是一条 1 → 0.0001 的指数曲线铺满整个音符时长（25% 处 −20 dB、50% 处 −40 dB），
    // 结果：推弦 / 揉弦这类「音符中途才出现的音」在短音符上永远听不见，单音也成了「蹦豆」。
    out.gain.setValueAtTime(gainValue, start);
    out.gain.setValueAtTime(gainValue, Math.max(start, releaseStart));
  } else {
    // 仅试听台对照用：0.3.1 之前的老包络（整条音符指数衰减）。
    out.gain.setValueAtTime(gainValue, start);
  }
  out.gain.exponentialRampToValueAtTime(tailTarget, end);

  const nodes = [source];
  source.connect(out);
  const bendPlan = normalizeBends(bends, duration);
  // S3-A2：揉弦排期先算出来，好让它参与信号链（音量起伏需要一级自己的 gain）。
  const vibratoPlan = (() => {
    if (trill || !vibrato || !(duration > 0.34)) return null;
    const rate = Math.min(6, Math.max(5, Number(vibrato.rate_hz) || VIBRATO_RATE_HZ));
    const depth = Math.min(50, Math.max(35, Number(vibrato.depth_cents) || VIBRATO_DEPTH_CENTS));
    // 推弦优先：同一音上既有推弦又有揉弦时，揉弦等推弦落定（最后一处推弦的滑音结束）之后才起振。
    const lastBend = bendPlan.reduce(
      (t, bend) => Math.max(t, bend.atSeconds + (bend.kind === 'prebend' ? 0 : bend.glideSeconds)),
      0
    );
    const delay = Math.max(VIBRATO_DELAY, lastBend > 0 ? lastBend + 0.06 : 0);
    const vibStart = start + delay;
    // 起振 + 渐入之后至少要留一个半周期，否则这条音符上揉弦等于没做。
    if (vibStart + VIBRATO_RAMP_IN + 1.5 / rate >= releaseStart) return null;
    return { rate, depth, vibStart };
  })();
  // 揉弦的音量起伏走独立一级，不去动 out.gain（那条包络已经在做衰减和释放）。
  const vibGain = vibratoPlan ? context.createGain() : null;
  if (vibGain) {
    vibGain.gain.setValueAtTime(1, start);
  }
  // S3-A1：释放时音量要跟着音高一起往下走。单独插一级 gain，避免和音符自己的包络打架。
  const bendGain = bendPlan.some((bend) => bend.kind === 'release') ? context.createGain() : null;
  // S4-A8：击弦 / 勾弦 / 滑弦到达目标音时，不是「同一个采样继续被拉快」就够 ——
  // 采样在 0.4 s 之后能量已经掉下去，拉快只会更薄更轻，所以听着「第二下没冲击力」。
  // 做法：目标音落定的一刻另起一条目标音高的采样（body），把老音让位给它。
  const legatoTargets = bendPlan.filter((bend) => bend.legato);
  const legatoGain = legatoTargets.length ? context.createGain() : null;
  if (legatoGain) legatoGain.gain.setValueAtTime(1, start);
  let chain = out;
  if (vibGain) {
    out.connect(vibGain);
    chain = vibGain;
    nodes.push(vibGain);
  }
  if (bendGain) {
    bendGain.gain.setValueAtTime(1, start);
    chain.connect(bendGain);
    chain = bendGain;
    nodes.push(bendGain);
  }
  if (legatoGain) {
    chain.connect(legatoGain);
    chain = legatoGain;
    nodes.push(legatoGain);
  }
  // S2-A5 震音（同音重拨，tremolo）：主体压低到 TREMOLO_BODY，真正的「颤动」由
  // 每个周期重新起一条 buffer source 来给 —— 是同一根弦被反复拨响，不是两音交替，
  // 也不是把 playbackRate 硬切过去（那样只会变成机枪扫射）。
  // S5-A4：Ghost 不只是「小音量」。虚按时手指压在品丝上、弦没压实，
  // 基频还在但高频先掉 —— 加一级低通把泛音削掉，才听得出是「虚按」而不是「远处有个正常音」。
  const ghostFilter = ghost ? context.createBiquadFilter() : null;
  if (ghostFilter) {
    ghostFilter.type = 'lowpass';
    ghostFilter.frequency.setValueAtTime(GHOST_LOWPASS_HZ, start);
    ghostFilter.Q.setValueAtTime(0.7, start);
    ghostFilter.connect(destination);
    nodes.push(ghostFilter);
  }
  const sink = ghostFilter || destination;
  const tremoloGain = trill ? context.createGain() : null;
  if (tremoloGain) {
    tremoloGain.gain.setValueAtTime(TREMOLO_BODY, start);
    chain.connect(tremoloGain);
    tremoloGain.connect(sink);
    nodes.push(tremoloGain);
  } else {
    chain.connect(sink);
  }

  // 滑弦：从 ±2 半音的 rate 拉回目标 rate（沿用原来 12–50 ms 的时长）。
  if (slideIn) {
    const semitones = slideIn.direction === 'above' ? 2 : -2;
    const span = Math.min(0.05, Math.max(0.012, duration * 0.25));
    source.playbackRate.setValueAtTime(picked.rate * Math.pow(2, semitones / 12), start);
    source.playbackRate.linearRampToValueAtTime(picked.rate, start + span);
  }

  if (trill) {
    const period = Math.max(0.04, Math.min(0.25, Number(trill.periodSeconds) || 0.125));
    const hits = Math.min(
      Math.max(1, Number(trill.maxChanges) || TREMOLO_MAX_HITS),
      Math.max(0, Number(trill.changes) || Math.floor(duration / period))
    );
    scheduleTremolo(context, source.buffer, picked.rate, {
      start,
      end,
      period,
      hits,
      level: gainValue,
      destination,
      nodes
    });
  }
  let rateNow = picked.rate;
  bendPlan.forEach((bend) => {
    const atTime = Math.min(end, start + bend.atSeconds);
    const targetRate = picked.rate * Math.pow(2, (bend.midi - midiNumber) / 12);
    if (bend.kind === 'prebend') {
      // 预推弦：起音就在目标音高上，整条音符没有向上的滑音。
      source.playbackRate.setValueAtTime(targetRate, start);
      rateNow = targetRate;
    } else if (bend.mode === 'glide' && bend.glideSeconds > 0) {
      // 指数斜坡比线性更像琴弦被顶上去：前半段变化快、后半段收得住，不会「匀速滑音像合成器」。
      // S4-A8：跨度 ≥3 半音时分段滑（每段约 1.5 半音），避免一条大跨度斜坡把音色拉薄成橡皮筋。
      const glideEnd = Math.min(end, atTime + bend.glideSeconds);
      const ratio = targetRate / rateNow;
      const semitones = Math.abs(12 * Math.log2(ratio));
      const stages = semitones >= 3 ? Math.ceil(semitones / 1.5) : 1;
      source.playbackRate.setValueAtTime(rateNow, atTime);
      for (let s = 1; s <= stages; s += 1) {
        const t = atTime + ((glideEnd - atTime) * s) / stages;
        source.playbackRate.exponentialRampToValueAtTime(rateNow * Math.pow(ratio, s / stages), t);
      }
      rateNow = targetRate;
    } else if (bend.touch === 'hammer' || bend.touch === 'pull') {
      // S4-A8：击弦 / 勾弦不是硬切频率 —— 手指压下去有个几毫秒的过渡；
      // 勾弦还带「弦被放掉的一瞬间往下掉」：切换前 15–25 ms 先掉 20–30 音分，再回到目标音。
      // 击弦过渡压到 4 ms：再长就变成「滑过去」，冲击力被抹平，和勾弦也就分不开了。
      const hammered = bend.touch === 'hammer';
      const transition = hammered ? 0.004 : 0.01;
      if (!hammered) {
        const dipFrom = Math.max(start, atTime - 0.02);
        const dipRate = rateNow * Math.pow(2, -25 / 1200);
        source.playbackRate.setValueAtTime(rateNow, dipFrom);
        source.playbackRate.exponentialRampToValueAtTime(dipRate, Math.max(dipFrom + 0.001, atTime - 0.002));
        source.playbackRate.exponentialRampToValueAtTime(targetRate, Math.min(end, atTime + transition));
      } else {
        source.playbackRate.setValueAtTime(rateNow, atTime);
        source.playbackRate.exponentialRampToValueAtTime(targetRate, Math.min(end, atTime + transition));
      }
      rateNow = targetRate;
    } else {
      source.playbackRate.setValueAtTime(targetRate, atTime);
      rateNow = targetRate;
    }
    if (bend.kind === 'release' && bendGain) {
      const span = Math.max(0.02, Math.min(0.15, bend.glideSeconds || 0.1));
      bendGain.gain.setValueAtTime(1, atTime);
      bendGain.gain.linearRampToValueAtTime(0.72, Math.min(end, atTime + span));
    }
    if (bend.touch) {
      const touch = scheduleTouchNoise(context, destination, atTime, bend.touch);
      if (touch) nodes.push(touch);
    }
  });

  // S4-A8：连音落点接管 —— 击 / 勾落定即刻、滑弦滑到的那一刻。
  if (legatoTargets.length) {
    const bodies = [];
    legatoTargets.forEach((bend, index) => {
      const atTime = Math.min(end, start + bend.atSeconds);
      const isGlide = bend.mode === 'glide';
      const hammered = bend.touch === 'hammer';
      const landAt = isGlide
        ? Math.min(end, atTime + Math.max(0.02, bend.glideSeconds))
        : atTime;
      const fadeIn = isGlide ? 0.03 : hammered ? 0.003 : 0.004;
      // 击弦比勾弦更「实」：击弦 0.62、勾弦 0.45；滑弦落点只是补回厚度，不重新起音（0.7 + 30 ms 渐入 + 跳过拨片瞬态）。
      const factor = isGlide ? 0.7 : hammered ? 0.62 : 0.45;
      for (const previous of bodies) {
        previous.gain.gain.setValueAtTime(previous.level, landAt);
        previous.gain.gain.linearRampToValueAtTime(0.0001, Math.min(end, landAt + 0.05));
      }
      if (index === 0) {
        legatoGain.gain.setValueAtTime(1, Math.max(start, landAt));
        legatoGain.gain.linearRampToValueAtTime(0.0001, Math.min(end, landAt + 0.05));
      }
      const body = spawnLegatoBody(context, library, {
        midi: bend.midi,
        at: landAt,
        end,
        level: gainValue * factor,
        fadeIn,
        // 滑弦的目标音不能带拨片瞬态，否则落点会变成「又拨了一下」。
        offset: isGlide ? 0.012 : 0,
        destination
      });
      if (body) {
        bodies.push({ gain: body.gain, level: gainValue * factor });
        nodes.push(body.source, body.gain);
      }
      if (isGlide) {
        const friction = scheduleSlideFriction(context, destination, atTime, landAt, gainValue * 0.09);
        if (friction) nodes.push(friction);
        const landing = scheduleTouchNoise(context, destination, landAt, 'slideLand');
        if (landing) nodes.push(landing);
      }
    });
  }

  if (vibratoPlan) {
    const { rate, depth, vibStart } = vibratoPlan;
    const period = 1 / rate;
    const rampEnd = vibStart + VIBRATO_RAMP_IN;
    const fadeStart = Math.max(rampEnd, end - 0.08);
    const lfo = context.createOscillator();
    const depthGain = context.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(rate, vibStart);
    // 逐周期速率漂移：±(VIBRATO_RATE_JITTER / rate) 左右，听感上是「手上的速度本来就不匀」。
    let cycle = 0;
    for (let t = vibStart + period; t < fadeStart; t += period) {
      cycle += 1;
      const drift = (tremoloNoise(cycle, midiNumber) - 0.5) * 2;
      lfo.frequency.linearRampToValueAtTime(rate + drift * VIBRATO_RATE_JITTER, t);
    }
    // 渐入必须是线性：从 0.0001 到 40 音分做指数斜坡，前 90 ms 只有 1.6 音分，
    // 最后 20 ms 却猛跳 31 音分 —— 那不是渐入，是一个半音级的台阶，听感就是「呲」。
    depthGain.gain.setValueAtTime(0, vibStart);
    depthGain.gain.linearRampToValueAtTime(depth, rampEnd);
    depthGain.gain.setValueAtTime(depth, fadeStart);
    depthGain.gain.linearRampToValueAtTime(0, end);
    lfo.connect(depthGain);
    depthGain.connect(source.detune);

    // 慢速漫游：整条揉弦的中心音高在 ±(depth × 0.22) 音分上缓慢漂，不是死在一根线上。
    const wander = context.createOscillator();
    const wanderGain = context.createGain();
    wander.type = 'sine';
    wander.frequency.setValueAtTime(0.66 + (midiNumber % 5) * 0.07, vibStart);
    wanderGain.gain.setValueAtTime(0, vibStart);
    wanderGain.gain.linearRampToValueAtTime(depth * VIBRATO_WANDER, rampEnd);
    wanderGain.gain.setValueAtTime(depth * VIBRATO_WANDER, fadeStart);
    wanderGain.gain.linearRampToValueAtTime(0, end);
    wander.connect(wanderGain);
    wanderGain.connect(source.detune);

    // 音量与音高同步起伏（同一条 LFO，相位一致），约 ±1.5 dB。
    if (vibGain) {
      const volDepth = context.createGain();
      volDepth.gain.setValueAtTime(0, vibStart);
      volDepth.gain.linearRampToValueAtTime(VIBRATO_VOLUME, rampEnd);
      volDepth.gain.setValueAtTime(VIBRATO_VOLUME, fadeStart);
      volDepth.gain.linearRampToValueAtTime(0, end);
      lfo.connect(volDepth);
      volDepth.connect(vibGain.gain);
    }

    // 从零相位（sin 0 = 0、正在向上）起步：深度为 0 时起步，第一下不会是一记跳变。
    lfo.start(vibStart);
    lfo.stop(end + 0.03);
    wander.start(vibStart);
    wander.stop(end + 0.03);
    nodes.push(lfo, wander);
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

// ---------------------------------------------------------------------------
// S2-A6 泛音：隐形第 5 套音色（不进音色面板，只在泛音音符上自动切换）
// 泛音本质是「一条基频 + 极少量 2 / 3 次泛音」的近正弦，钟形、低频衰减更快。
// 它不需要同四音色那样常驻一套 6–10 MB 的库：按音高临时渲染一条短 buffer（≤4 s），
// 发声结束就回收，内存只在响的那一会儿占着。渲染仍是纯 JS DSP，可在 Node 里复算。
// ---------------------------------------------------------------------------

// 泛音衰减比同音高普通音短 10%：钟形音头亮、尾巴比钢弦干净，但不该「一闪就没」。
export function harmonicDecayTau(freq) {
  const f = Math.max(40, Math.min(2000, Number(freq) || 440));
  const t60 = Math.min(6.5, Math.max(1.2, 4.9 * Math.pow(196 / f, 0.42)));
  return (t60 / 6.9078) * 0.9;
}

// [次数, 振幅, 微分音（cent）]：自然泛音靠「轻触波节」把基音挡在外面，听到的是那条被选中的分段振动。
// 但它不是一条正弦：8–20 次泛音在音头撑起「叮」的清脆，且掉得比基音快得多（见下面的 0.8 系数），
// 音头亮、尾巴干净——只留基音会闷，只堆低次泛音会像风琴。
export const HARMONIC_PARTIALS = [
  [1, 1, 0],
  [2, 0.45, 0.25],
  [3, 0.3, 0.5],
  [4, 0.28, 0.75],
  [5, 0.3, 1],
  [6, 0.32, 1.25],
  [7, 0.34, 1.5],
  [8, 0.36, 1.75],
  [9, 0.36, 2],
  [10, 0.36, 2.25],
  [11, 0.34, 2.5],
  [12, 0.32, 2.75],
  [13, 0.3, 3],
  [14, 0.28, 3.25],
  [15, 0.26, 3.5],
  [16, 0.26, 3.75],
  [17, 0.24, 4],
  [18, 0.22, 4.25],
  [19, 0.2, 4.5],
  [20, 0.2, 4.75],
  [21, 0.18, 5],
  [22, 0.16, 5.25],
  [23, 0.14, 5.5],
  [24, 0.12, 5.75]
];

// 音头那一下「叮」：16–24 次泛音，0.03 s 衰减，只负责亮，不负责响。
export const HARMONIC_PING = [[16, 0.16], [20, 0.13], [24, 0.07]];

export function renderHarmonicBuffer(context, { freq = 440, seconds = 2.4, tier = 'mf' } = {}) {
  const rate = context.sampleRate;
  const f = Math.max(20, Math.min(4000, Number(freq) || 440));
  const length = Math.max(1, Math.round(rate * Math.max(0.3, Math.min(4, Number(seconds) || 2.4))));
  const buffer = context.createBuffer(1, length, rate);
  const data = buffer.getChannelData(0);
  const tau = harmonicDecayTau(f);
  const attack = 0.001; // 起音 1.0 ms：音头要「脆」，慢一点就成风琴
  // 分音用「复数旋转 + 逐样本衰减系数」算，不再每样本调 Math.sin / Math.exp：
  // 24 条分音 × 每样本 2 次超越函数，一条 2 s 的 buffer 就是 200 万次调用，手机上要 1 s 以上。
  // 泛音在播排程里同步渲染时，这点耗时会让同一个和弦的后一个音错过起播点——双音泛音「先后响」的根因。
  const oscillators = [];
  for (const [k, amp, cents] of HARMONIC_PARTIALS) {
    // 高次泛音衰减快 0.55 倍/阶：音头一闪的清脆都在高次，尾巴迅速回落到近乎纯音。
    const fk = f * k * Math.pow(2, cents / 1200);
    if (fk >= rate * 0.45) continue;
    const w = (2 * Math.PI * fk) / rate;
    oscillators.push({
      re: amp,
      im: 0,
      cos: Math.cos(w),
      sin: Math.sin(w),
      decay: Math.exp(-1 / (rate * (tau / (1 + 0.55 * (k - 1)))))
    });
  }
  // 0.03 s 的金属「叮」：同一套旋转，只是衰减更快、带一点起音。
  const pings = [];
  const pingAttack = Math.exp(-1 / (rate * 0.0012));
  for (const [k, amp] of HARMONIC_PING) {
    const fk = f * k * 1.0007;
    if (fk >= rate * 0.45) continue;
    const w = (2 * Math.PI * fk) / rate;
    pings.push({
      re: amp,
      im: 0,
      cos: Math.cos(w),
      sin: Math.sin(w),
      decay: Math.exp(-1 / (rate * 0.03))
    });
  }
  let pingEnv = 1 - Math.exp(0);
  let peak = 0;
  for (let i = 0; i < length; i += 1) {
    const t = i / rate;
    const env = t < attack ? t / attack : 1;
    let value = 0;
    for (const osc of oscillators) {
      value += osc.im;
      const nextRe = (osc.re * osc.cos - osc.im * osc.sin) * osc.decay;
      osc.im = (osc.re * osc.sin + osc.im * osc.cos) * osc.decay;
      osc.re = nextRe;
    }
    if (pings.length) {
      const ping = pingEnv;
      for (const p of pings) {
        value += p.im * ping;
        const nextRe = (p.re * p.cos - p.im * p.sin) * p.decay;
        p.im = (p.re * p.sin + p.im * p.cos) * p.decay;
        p.re = nextRe;
      }
      pingEnv = 1 - (1 - pingEnv) * pingAttack;
    }
    data[i] = value * env;
    peak = Math.max(peak, Math.abs(data[i]));
  }
  const target = TIER_PEAK[tier] || TIER_PEAK.mf;
  if (peak > 1e-9) {
    const scale = target / peak;
    for (let i = 0; i < length; i += 1) data[i] *= scale;
  }
  return buffer;
}

// 泛音 buffer 缓存：同一个音高/力度档/时长（向上取到 0.25 s 一档）只渲染一次。
// 双音、和弦、反复段落都靠它复用；渲染耗时不再落在「该响的那一刻」。
const HARMONIC_CACHE_LIMIT = 64;
const harmonicCache = new Map();

function harmonicBucketSeconds(seconds) {
  const value = Math.max(0.3, Math.min(4, Number(seconds) || 2.4));
  return Math.min(4, Math.ceil(value * 4) / 4);
}

function harmonicCacheKey(context, freq, seconds, tier) {
  return `${context.sampleRate}|${freq.toFixed(2)}|${tier}|${harmonicBucketSeconds(seconds).toFixed(2)}`;
}

// 提前把谱面里用到的泛音都渲染好（播放在按下播放键之前调用）。
// 返回这一次真正渲染了几条；已经在缓存里的直接跳过。
export function prewarmHarmonicBuffers(context, specs = []) {
  if (!context || !Array.isArray(specs)) return 0;
  let rendered = 0;
  for (const spec of specs) {
    const midiNumber = Number(spec?.midi);
    if (!Number.isFinite(midiNumber)) continue;
    const freq = 440 * Math.pow(2, (midiNumber - 69) / 12);
    const tier = dynamicTier(spec?.velocity ?? 1);
    // spec.seconds 是音符时长（与 createHarmonicNote 的 seconds 同口径），buffer 尾巴由这里统一加 0.35 s。
    const seconds = Math.min(4, Math.max(0.3, (Number(spec?.seconds) || 0.2) + 0.35));
    const key = harmonicCacheKey(context, freq, seconds, tier);
    if (harmonicCache.has(key)) continue;
    const buffer = renderHarmonicBuffer(context, { freq, seconds, tier });
    harmonicCache.set(key, buffer);
    rendered += 1;
    while (harmonicCache.size > HARMONIC_CACHE_LIMIT) {
      const oldest = harmonicCache.keys().next().value;
      harmonicCache.delete(oldest);
    }
  }
  return rendered;
}

function cachedHarmonicBuffer(context, { freq, seconds, tier }) {
  const key = harmonicCacheKey(context, freq, seconds, tier);
  const hit = harmonicCache.get(key);
  if (hit) return hit;
  const buffer = renderHarmonicBuffer(context, { freq, seconds, tier });
  harmonicCache.set(key, buffer);
  while (harmonicCache.size > HARMONIC_CACHE_LIMIT) {
    const oldest = harmonicCache.keys().next().value;
    harmonicCache.delete(oldest);
  }
  return buffer;
}

export function createHarmonicNote(context, {
  at = context.currentTime,
  midi,
  seconds = 0.2,
  destination = context.destination,
  level = 1,
  velocity = 1
} = {}) {
  const midiNumber = Number(midi);
  if (!Number.isFinite(midiNumber)) return null;
  const start = Math.max(0, Number(at) || 0);
  const duration = clampSeconds(seconds);
  const end = start + duration;
  const tier = dynamicTier(velocity);
  const freq = 440 * Math.pow(2, (midiNumber - 69) / 12);
  const buffer = cachedHarmonicBuffer(context, { freq, seconds: Math.min(4, duration + 0.35), tier });

  const source = context.createBufferSource();
  source.buffer = buffer;
  const out = context.createGain();
  const gainValue = Math.max(0.02, Math.min(1.6, Number(level) || 1));
  const release = Math.min(0.2, Math.max(0.05, duration * 0.25));
  const releaseStart = Math.max(start + 0.02, end - release);
  out.gain.setValueAtTime(gainValue, start);
  out.gain.setValueAtTime(gainValue, releaseStart);
  out.gain.exponentialRampToValueAtTime(0.0001, end);
  source.connect(out);
  out.connect(destination);
  source.start(start);
  source.stop(end + 0.05);

  const nodes = [source];
  return {
    nodes,
    gain: out,
    tier,
    kind: 'harmonic',
    // 与 createSampledNote 的返回形状对齐：播放页靠它回收活跃音。
    addEventListener: (type, handler) => {
      if (type !== 'ended' || typeof handler !== 'function') return;
      const delay = Math.max(0, (end - context.currentTime) * 1000) + 20;
      setTimeout(handler, delay);
    },
    stop: (when = context.currentTime + 0.02) => {
      nodes.forEach((node) => {
        try { node.stop(when); } catch (_) { /* 已经停止 */ }
      });
    },
    fadeOut: (releaseSeconds = 0.012) => {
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

