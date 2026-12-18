// 音轨可见性模型 / M-S 调度 / 统一音量曲线（纯函数，供播放器页面与单测共用）。
// 只做纯对象 / 数组 / 数字 / 布尔，不依赖 DOM 与音频上下文。

// 每轨默认音量（0–100）：沿用现状双轨默认 75；单轨主音量也用同一默认。
export const DEFAULT_TRACK_VOLUME = 75;

// 音量百分比钳制：非有限值回退默认 75，否则钳到 0–100 并四舍五入。
export function clampTrackVolume(percent) {
  const number = Number(percent);
  if (!Number.isFinite(number)) return DEFAULT_TRACK_VOLUME;
  return Math.max(0, Math.min(100, Math.round(number)));
}

// 统一每轨增益曲线：0 静音；50%→1.0、75%→2.25、100%→4.0（沿用现有 noteVolumeGain 曲线）。
export function trackGainForVolume(percent) {
  const value = clampTrackVolume(percent);
  if (value <= 0) return 0;
  return Math.pow(value / 50, 2);
}

// 归一 visibleTracks：返回长度=轨数的布尔数组，逐项转布尔；轨数 0 返回空数组。
// 全 false 的合法性由上层 D4（至少保留一轨）判定，这里不强制翻 true。
export function normalizeVisibleTracks(value, trackCount) {
  const count = Math.max(0, Number(trackCount) || 0);
  const source = Array.isArray(value) ? value : [];
  const out = [];
  for (let i = 0; i < count; i += 1) out.push(Boolean(source[i]));
  return out;
}

// 旧 viewMode + trackIndex → visibleTracks 迁移映射：
// pair → [true,true]；single + 0 → [true,false]；single + 1 → [false,true]；非法索引回退 0。
export function visibleTracksFromLegacy(legacy = {}, trackCount = 0) {
  const count = Math.max(0, Number(trackCount) || 0);
  const out = new Array(count).fill(false);
  if (count === 0) return out;
  if (legacy && legacy.viewMode === 'pair') {
    for (let i = 0; i < count; i += 1) out[i] = true;
    return out;
  }
  const idx = Number(legacy && legacy.trackIndex);
  const chosen = Number.isInteger(idx) && idx >= 0 && idx < count ? idx : 0;
  out[chosen] = true;
  return out;
}

// M/S 调度：S 优先于 M。任一轨 solo 时只发 solo 轨（两 solo 同播）；无 solo 时未 mute 的轨发声。
export function isTrackAudible(index, { mute, solo } = {}) {
  const muteFlags = Array.isArray(mute) ? mute : [];
  const soloFlags = Array.isArray(solo) ? solo : [];
  const anySolo = soloFlags.some(Boolean);
  if (anySolo) return Boolean(soloFlags[index]);
  return !Boolean(muteFlags[index]);
}
