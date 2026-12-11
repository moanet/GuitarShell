// L0 音频总线：noteBus →（干 85 / 湿 15）→ 软膝压缩 → 软削波保护 → 输出。
// 播放页与试听台共用这一份接线，避免两边对「六音同发会不会炸」给出相反结论。
// click 不进这条链：它直接接 input（压缩器入口），保持干声、不参与归一。

export const BUS_DEFAULTS = {
  dry: 0.85,
  wet: 0.15,
  reverbSeconds: 0.9,
  // 软膝压缩：阈值比旧硬限幅低，靠 knee 把过渡做软，ratio 4 只做兜底不做塑形。
  limiter: { threshold: -12, knee: 6, ratio: 4, attack: 0.003, release: 0.12 },
  // 峰值保护：−3 dBFS 以上进 tanh 软膝，最终封在 −1 dBFS。
  softClip: { knee: 0.7, ceiling: 0.891 }
};

// 归一只是让和弦不比单音吵太多（6 音按 1/√6 相加仍有约 2.45），峰值靠这条曲线兜住。
export function softClipCurve(samples = 4096) {
  const { knee, ceiling } = BUS_DEFAULTS.softClip;
  const edge = knee + (1 - knee) * Math.tanh(1);
  const scale = ceiling / edge;
  const curve = new Float32Array(Math.max(2, samples));
  const last = curve.length - 1;
  for (let index = 0; index <= last; index += 1) {
    const x = (index / last) * 2 - 1;
    const sign = x < 0 ? -1 : 1;
    const abs = Math.abs(x);
    const shaped = abs <= knee ? abs : knee + (1 - knee) * Math.tanh((abs - knee) / (1 - knee));
    curve[index] = sign * shaped * scale;
  }
  return curve;
}

// 0.9 s 小房间：指数衰减白噪声，前 8 ms 留空（别把拨弦瞬态搬进混响），逐声道按能量归一。
export function createReverbBuffer(context, seconds = BUS_DEFAULTS.reverbSeconds) {
  const rate = Math.max(8000, Number(context.sampleRate) || 44100);
  const length = Math.max(1, Math.round(Math.max(0.1, Number(seconds) || 0.9) * rate));
  const buffer = context.createBuffer(2, length, rate);
  const head = Math.min(length, Math.round(0.008 * rate));
  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    const data = buffer.getChannelData(channel);
    let energy = 0;
    for (let index = head; index < length; index += 1) {
      const t = (index - head) / Math.max(1, length - head);
      const value = (Math.random() * 2 - 1) * Math.exp(-3.2 * t);
      data[index] = value;
      energy += value * value;
    }
    const norm = Math.sqrt(energy) || 1;
    for (let index = head; index < length; index += 1) data[index] /= norm;
  }
  return buffer;
}

// 返回 { noteBus, dryGain, wetGain, reverb, limiter, shaper, input }。
// input 是压缩器入口：click 与其它「必须干声」的声音接这里。
export function createAudioBus(context, options = {}) {
  const {
    destination = context.destination,
    dry = BUS_DEFAULTS.dry,
    wet = BUS_DEFAULTS.wet,
    reverbSeconds = BUS_DEFAULTS.reverbSeconds,
    volume = 0
  } = options;

  const noteBus = context.createGain();
  noteBus.gain.value = Math.max(0, Number(volume) || 0);

  const limiter = typeof context.createDynamicsCompressor === 'function'
    ? context.createDynamicsCompressor()
    : null;
  const shaper = typeof context.createWaveShaper === 'function' ? context.createWaveShaper() : null;

  if (limiter) {
    const spec = BUS_DEFAULTS.limiter;
    limiter.threshold.value = spec.threshold;
    limiter.knee.value = spec.knee;
    limiter.ratio.value = spec.ratio;
    limiter.attack.value = spec.attack;
    limiter.release.value = spec.release;
  }
  if (shaper) {
    shaper.curve = softClipCurve();
    shaper.oversample = '4x';
  }
  if (limiter && shaper) limiter.connect(shaper);
  if (shaper) shaper.connect(destination);
  else if (limiter) limiter.connect(destination);

  const head = limiter || shaper || destination;
  const dryGain = context.createGain();
  dryGain.gain.value = Math.max(0, Number(dry) || 0);
  noteBus.connect(dryGain);
  dryGain.connect(head);

  let reverb = null;
  let wetGain = null;
  if (typeof context.createConvolver === 'function' && typeof context.createBuffer === 'function') {
    try {
      reverb = context.createConvolver();
      reverb.normalize = false;
      reverb.buffer = createReverbBuffer(context, reverbSeconds);
      wetGain = context.createGain();
      wetGain.gain.value = Math.max(0, Number(wet) || 0);
      noteBus.connect(wetGain);
      wetGain.connect(reverb);
      reverb.connect(head);
    } catch (_) {
      reverb = null;
      wetGain = null;
    }
  }

  return { noteBus, dryGain, wetGain, reverb, limiter, shaper, input: head };
}