// 点小节循环 / 逐步加速的纯逻辑：页面只负责 DOM 与调度器，不在这里碰音频。
import { normalizeBarRange, normalizeAccel } from './practice-session.js';

export const BPM_MIN = 30;
export const BPM_MAX = 240;
export const ACCEL_STEP_MIN = 1;
export const ACCEL_STEP_MAX = 20;
export const ACCEL_EVERY_MIN = 1;
export const ACCEL_EVERY_MAX = 8;

export function clampBpm(value, fallback = 90) {
  const bpm = Number(value);
  const safe = Number.isFinite(bpm) ? bpm : Number(fallback);
  if (!Number.isFinite(safe)) return 90;
  return Math.min(BPM_MAX, Math.max(BPM_MIN, safe));
}

export function nextLoopBar({ anchorBar = null, pickedBar = 1 } = {}) {
  const picked = Math.max(1, Math.round(Number(pickedBar) || 1));
  if (anchorBar == null) {
    return { start: picked, end: picked, anchor: picked };
  }
  const anchor = Math.max(1, Math.round(Number(anchorBar) || picked));
  return {
    start: Math.min(anchor, picked),
    end: Math.max(anchor, picked),
    anchor: null
  };
}

export function normalizeAccelForStart(value, startBpm, { strict = true } = {}) {
  const start = clampBpm(startBpm);
  const normalized = normalizeAccel(value);
  if (!normalized) {
    return {
      targetBpm: Math.min(BPM_MAX, start + 10),
      step: 5,
      everyLoops: 2
    };
  }
  return {
    ...normalized,
    targetBpm: Math.min(BPM_MAX, Math.max(strict ? start + 1 : start, normalized.targetBpm))
  };
}

// 只有用户主动开启加速时才把无效 / 不高于起点的目标抬到可加速区间；
// 关闭再开启循环、暂停 / 继续等被动同步必须保留原目标。
export function accelTargetOnEnable(targetBpm, startBpm) {
  const start = clampBpm(startBpm);
  const target = Number(targetBpm);
  if (!Number.isFinite(target) || target <= start) {
    return Math.min(BPM_MAX, start + 10);
  }
  return Math.min(BPM_MAX, target);
}

export function accelBpmAfterPass({ startBpm, targetBpm, step, everyLoops, passes }) {
  const start = clampBpm(startBpm);
  const target = clampBpm(targetBpm, start);
  const size = Math.min(ACCEL_STEP_MAX, Math.max(ACCEL_STEP_MIN, Math.round(Number(step) || 5)));
  const every = Math.min(ACCEL_EVERY_MAX, Math.max(ACCEL_EVERY_MIN, Math.round(Number(everyLoops) || 2)));
  const completed = Math.max(0, Math.floor(Number(passes) || 0));
  if (target <= start) return start;
  return Math.min(target, start + Math.floor(completed / every) * size);
}

export function shouldAdvanceAccel({ passes, everyLoops }) {
  const completed = Math.max(0, Math.floor(Number(passes) || 0));
  const every = Math.min(ACCEL_EVERY_MAX, Math.max(ACCEL_EVERY_MIN, Math.round(Number(everyLoops) || 2)));
  return completed > 0 && completed % every === 0;
}

export function normalizePickedRange(start, end, count) {
  return normalizeBarRange(start, end, count, 'end');
}
