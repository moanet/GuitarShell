// A0 音色库：离线渲染的正确性、预算与选源口径。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_VOICE_ID,
  TONE_LIBRARY,
  TIER_PEAK,
  VOICE_TIERS,
  clearVoiceLibraries,
  createSampledNote,
  dynamicTier,
  ensureVoiceLibrary,
  getLibraryVoice,
  isLegacyVoiceId,
  libraryStats,
  normalizeVoiceId,
  pickSample,
  planVoiceBuffers,
  renderVoiceLibrary
} from '../proto/tone-lib.js';

function mfMidiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function fakeContext(sampleRate = 48000) {
  return {
    sampleRate,
    currentTime: 0,
    destination: { name: 'destination' },
    createBuffer(channels, length, rate) {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return {
        numberOfChannels: channels,
        length,
        sampleRate: rate,
        duration: length / rate,
        getChannelData: (index) => data[index]
      };
    }
  };
}

function statsOf(buffer) {
  const data = buffer.getChannelData(0);
  let peak = 0;
  let nan = 0;
  let energy = 0;
  let head = 0;
  let previous = 0;
  let crossings = 0;
  for (let i = 0; i < data.length; i += 1) {
    const value = data[i];
    if (!Number.isFinite(value)) { nan += 1; continue; }
    peak = Math.max(peak, Math.abs(value));
    energy += value * value;
    if (i < data.length * 0.1) head += value * value;
    if ((value >= 0) !== (previous >= 0)) crossings += 1;
    previous = value;
  }
  return {
    peak,
    nan,
    rms: Math.sqrt(energy / data.length),
    headRms: Math.sqrt(head / Math.max(1, Math.round(data.length * 0.1))),
    crossingRate: crossings / buffer.duration
  };
}

function windowCrossingRate(buffer, from, to) {
  const data = buffer.getChannelData(0);
  const start = Math.round(from * buffer.sampleRate);
  const end = Math.min(data.length, Math.round(to * buffer.sampleRate));
  let crossings = 0;
  let previous = data[start] || 0;
  for (let i = start + 1; i < end; i += 1) {
    if ((data[i] >= 0) !== (previous >= 0)) crossings += 1;
    previous = data[i];
  }
  return crossings / Math.max(0.001, (end - start) / buffer.sampleRate);
}

function segmentRms(buffer, from, to) {
  const data = buffer.getChannelData(0);
  const start = Math.round(from * buffer.sampleRate);
  const end = Math.min(data.length, Math.round(to * buffer.sampleRate));
  let sum = 0;
  for (let i = start; i < end; i += 1) sum += data[i] * data[i];
  return Math.sqrt(sum / Math.max(1, end - start));
}

test('A0：四个音色的 buffer 数量与计划表一致（吉他 18、钢琴/电钢 36）', () => {
  const counts = Object.fromEntries(TONE_LIBRARY.map((voice) => [voice.id, planVoiceBuffers(voice.id).length]));
  assert.deepEqual(counts, { acoustic: 18, electric: 18, piano: 36, epiano: 36 });
  assert.equal(DEFAULT_VOICE_ID, 'acoustic');
  assert.equal(getLibraryVoice('nope').id, 'acoustic');
});

test('A0：渲染采样率取播放上下文，不写死 44100', () => {
  clearVoiceLibraries();
  const at48 = renderVoiceLibrary(fakeContext(48000), 'acoustic');
  assert.equal(at48.sampleRate, 48000);
  const entry48 = at48.buffers.get('40:mf');
  assert.equal(entry48.buffer.sampleRate, 48000);
  assert.ok(Math.abs(entry48.buffer.duration - 2.4) < 0.01);

  const at44 = renderVoiceLibrary(fakeContext(44100), 'acoustic');
  assert.equal(at44.sampleRate, 44100);
  assert.ok(Math.abs(at44.buffers.get('40:mf').buffer.duration - 2.4) < 0.01);
  clearVoiceLibraries();
});

test('A0：三档力度各自归一到目标峰值，且没有 NaN', () => {
  clearVoiceLibraries();
  // 电钢泛音少、能量集中在基频，同峰值下 RMS 比吉他高约 4.8 dB，渲染时压 0.78（见 synthFm 末尾）。
  const levelTrim = (id) => (id === 'epiano' ? 0.78 : 1);
  TONE_LIBRARY.forEach((voice) => {
    const lib = renderVoiceLibrary(fakeContext(48000), voice.id);
    VOICE_TIERS.forEach((tier) => {
      const midi = voice.anchors[0].midi;
      const stats = statsOf(lib.buffers.get(`${midi}:${tier}`).buffer);
      assert.equal(stats.nan, 0, `${voice.id} ${tier} 出现 NaN`);
      assert.ok(
        Math.abs(stats.peak - TIER_PEAK[tier] * levelTrim(voice.id)) < 0.02,
        `${voice.id} ${tier} 峰值 ${stats.peak}`
      );
      assert.ok(stats.rms > 0.005, `${voice.id} ${tier} 几乎是静音`);
    });
  });
  clearVoiceLibraries();
});

test('A0：拨弦音尾段能量衰减，且 ff 比 pp 亮（过零率更高）', () => {
  clearVoiceLibraries();
  const lib = renderVoiceLibrary(fakeContext(48000), 'acoustic');
  const pp = lib.buffers.get('40:pp').buffer;
  const ff = lib.buffers.get('40:ff').buffer;
  assert.ok(segmentRms(pp, 1.2, 1.4) < segmentRms(pp, 0, 0.2), '尾段应比起音弱');
  // 亮度看清音头 150 ms 的过零率：尾段已经衰减到噪声量级，整段平均反映不出拨片亮度。
  assert.ok(
    windowCrossingRate(ff, 0, 0.15) > windowCrossingRate(pp, 0, 0.15) * 1.02,
    `重力度应更亮：ff ${windowCrossingRate(ff, 0, 0.15).toFixed(0)} / pp ${windowCrossingRate(pp, 0, 0.15).toFixed(0)}`
  );
  clearVoiceLibraries();
});

test('A0：选源按真实音高算 rate，落在 0.25–4 且音高正确', () => {
  clearVoiceLibraries();
  const lib = renderVoiceLibrary(fakeContext(48000), 'acoustic');
  [[40, 40], [43, 45], [52, 50], [64, 64]].forEach(([midi, anchor]) => {
    const picked = pickSample(lib, midi, 1);
    assert.equal(picked.sourceMidi, anchor, `${midi} 应取锚点 ${anchor}`);
    assert.ok(Math.abs(picked.rate - Math.pow(2, (midi - anchor) / 12)) < 1e-6);
    assert.ok(picked.rate >= 0.25 && picked.rate <= 4);
  });
  // 高把位只能靠 rate 硬撑，但至少不许跑调（rate 与半音差严格对应）。
  const high = pickSample(lib, 83, 1);
  assert.ok(Math.abs(high.rate - Math.pow(2, (83 - high.sourceMidi) / 12)) < 1e-6);
  clearVoiceLibraries();
});

test('A0：力度按调度器增益口径分档（ghost/palm → pp，重音 → ff）', () => {
  assert.equal(dynamicTier(0.45), 'pp');
  assert.equal(dynamicTier(0.55), 'pp');
  assert.equal(dynamicTier(0.7), 'mf');
  assert.equal(dynamicTier(0.92), 'mf');
  assert.equal(dynamicTier(1), 'ff');
  assert.equal(dynamicTier(1.25), 'ff');
});

test('A0：旧音色 id 静默映射到新音色，未知值回落木吉他', () => {
  assert.equal(normalizeVoiceId('tri'), 'acoustic');
  assert.equal(normalizeVoiceId('tri2'), 'acoustic');
  assert.equal(normalizeVoiceId('sawTri'), 'acoustic');
  assert.equal(normalizeVoiceId('saw2'), 'electric');
  assert.equal(normalizeVoiceId('pick'), 'electric');
  assert.equal(normalizeVoiceId('piano'), 'piano');
  assert.equal(normalizeVoiceId('???'), 'acoustic');
  assert.equal(normalizeVoiceId(null), 'acoustic');
  assert.equal(isLegacyVoiceId('sawTri'), true);
  assert.equal(isLegacyVoiceId('acoustic'), false);
});

test('A0：ensureVoiceLibrary 命中缓存，stats 报告耗时与内存', () => {
  clearVoiceLibraries();
  const context = fakeContext(48000);
  const first = ensureVoiceLibrary(context, 'piano');
  const second = ensureVoiceLibrary(context, 'piano');
  assert.equal(first, second, '第二次应直接命中缓存');
  const stats = libraryStats('piano');
  assert.equal(stats.count, 36);
  assert.equal(stats.sampleRate, 48000);
  assert.ok(stats.elapsedMs >= 0);
  assert.ok(stats.megabytes > 0 && stats.megabytes < 30, `内存 ${stats.megabytes} MB 超出预算`);
  // 桌面 Node 上单音色应在 1.2 s 内渲完；真机预算 ≤500 ms 由真机实测确认。
  assert.ok(stats.elapsedMs < 1200, `渲染 ${stats.elapsedMs} ms 太慢`);
  clearVoiceLibraries();
});

test('A0：延音循环段的接缝与电平（释放阶段的抖动回归）', () => {
  clearVoiceLibraries();
  TONE_LIBRARY.forEach((voice) => {
    const lib = renderVoiceLibrary(fakeContext(48000), voice.id);
    const entry = lib.buffers.get(`${voice.anchors[0].midi}:mf`);
    assert.ok(entry.loopStart > 0 && entry.loopEnd > entry.loopStart, `${voice.id} 没有延音循环点`);
    const data = entry.buffer.getChannelData(0);
    const rate = entry.buffer.sampleRate;
    const a = Math.round(entry.loopStart * rate);
    const b = Math.round(entry.loopEnd * rate);

    // ① 接缝跳变不得超过邻近样本的正常步长：超过就会听见周期性「咔」。
    const jump = Math.abs(data[a] - data[b - 1]);
    let step = 0;
    for (let i = a + 1; i < a + 400; i += 1) step += Math.abs(data[i] - data[i - 1]);
    step /= 399;
    assert.ok(jump <= step * 2, `${voice.id} 循环接缝跳变 ${jump.toFixed(5)} / 正常步长 ${step.toFixed(5)}`);

    // ①.5 循环长度必须是基频整数个周期。差一点（哪怕 0.27 个周期）每绕一圈就丢一段相位，
    // 高次泛音每圈跳一次，听感是「中后段基频突然落下又提上去」——这是钢琴/电钢抖动的主因。
    const f0 = mfMidiToFreq(voice.anchors[0].midi);
    const periods = (b - a) / (rate / f0);
    assert.ok(
      Math.abs(periods - Math.round(periods)) < 0.02,
      `${voice.id} 循环长度 ${periods.toFixed(3)} 个周期，不是整数`
    );

    // ② 循环段内电平要平（否则每圈掉几个 dB，听感是抽吸）。
    const win = Math.round(0.02 * rate);
    const levels = [];
    for (let s = a; s + win < b; s += win) {
      let sum = 0;
      for (let i = s; i < s + win; i += 1) sum += data[i] * data[i];
      levels.push(Math.sqrt(sum / win));
    }
    const rangeDb = 20 * Math.log10(Math.max(...levels) / Math.max(1e-9, Math.min(...levels)));
    assert.ok(rangeDb < 3.5, `${voice.id} 循环段电平起伏 ${rangeDb.toFixed(1)} dB`);

    // ③ 循环段必须是稳态：起点与终点电平差不到 0.5 dB，否则每圈都会听到一次「回弹」。
    const headRms = segmentRms(entry.buffer, entry.loopStart, entry.loopStart + 0.05);
    const tailRms = segmentRms(entry.buffer, entry.loopEnd - 0.05, entry.loopEnd);
    const driftDb = 20 * Math.log10(headRms / Math.max(1e-9, tailRms));
    assert.ok(Math.abs(driftDb) < 0.5, `${voice.id} 循环段仍在衰减 ${driftDb.toFixed(1)} dB`);
  });
  clearVoiceLibraries();
});

test('A0：createSampledNote 用 playbackRate 表达推弦与揉弦，不返回 null', () => {
  clearVoiceLibraries();
  const calls = [];
  const connections = [];
  const param = (name) => ({
    name,
    value: 0,
    setValueAtTime(v, t) { calls.push([name, 'set', v, t]); },
    linearRampToValueAtTime(v, t) { calls.push([name, 'ramp', v, t]); },
    // S3-A1：推弦滑音改成指数斜坡，这里同样记成一次「斜坡」。
    exponentialRampToValueAtTime(v, t) { calls.push([name, 'ramp', v, t]); }
  });
  const node = (name, extra = {}) => ({
    name,
    connect(target) { connections.push([name, target.name || '?']); return target; },
    ...extra
  });
  const context = {
    sampleRate: 48000,
    currentTime: 10,
    destination: node('destination'),
    createBuffer: fakeContext(48000).createBuffer,
    createBufferSource: () => node('source', { playbackRate: param('rate'), detune: param('detune'), start() {}, stop() {} }),
    createGain: () => node('gain', { gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} } }),
    createOscillator: () => node('lfo', { frequency: param('lfo'), detune: param('lfoDetune'), start() {}, stop() {} }),
    createBiquadFilter: () => node('filter', { frequency: param('f'), Q: param('q') })
  };
  const lib = renderVoiceLibrary(context, 'acoustic');
  const note = createSampledNote(context, lib, {
    at: 10,
    midi: 57,
    seconds: 1.6,
    level: 1,
    velocity: 1,
    bends: [{ atSeconds: 0.4, midi: 59, mode: 'glide', glideSeconds: 0.12 }],
    vibrato: { rate_hz: 5.5, depth_cents: 40 }
  });
  assert.ok(note, '应返回可 stop/fadeOut 的音符对象');
  assert.equal(typeof note.fadeOut, 'function');
  const rateCalls = calls.filter(([name, , , time]) => name === 'rate' && time >= 10);
  assert.ok(rateCalls.length >= 2, `起音 + 推弦至少两次 rate 写值，实际 ${rateCalls.length}`);
  assert.ok(calls.some(([name, kind]) => name === 'rate' && kind === 'ramp'), '推弦应是斜坡而不是硬切');
  assert.ok(connections.some(([, target]) => target === 'detune'), '揉弦应接到 detune 上（LFO → 深度 → detune）');
  clearVoiceLibraries();
});
test('A0：键盘音色带衰减时间常数，吉他不带（播放端据此补指数衰减）', () => {
  clearVoiceLibraries();
  const piano = renderVoiceLibrary(fakeContext(48000), 'piano');
  const epiano = renderVoiceLibrary(fakeContext(48000), 'epiano');
  const acoustic = renderVoiceLibrary(fakeContext(48000), 'acoustic');
  assert.ok(piano.buffers.get('56:mf').decayTau > 0.5, '钢琴缺 decayTau');
  assert.ok(epiano.buffers.get('56:mf').decayTau > 0.5, '电钢缺 decayTau');
  assert.equal(acoustic.buffers.get('40:mf').decayTau, undefined, '吉他不需要 decayTau');
  clearVoiceLibraries();
});
