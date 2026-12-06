// P2 播放线：tick ↔ 秒换算，以及全局 tick → Layout 坐标。
// 只做纯数学/几何，不依赖 DOM、SVG 或 AudioContext。

import { stepAtPlayTick, playTickToScoreTick } from './play-plan.js';

export function scoreTotalTicks(score, trackIndex = 0) {
  const measures = score?.tracks?.[trackIndex]?.measures || [];
  if (!measures.length) return 0;
  const last = measures[measures.length - 1];
  return (last.start_tick || 0) + (last.capacity || 0);
}

// 弱起谱从弱起小节里第一个实际拍位起播；普通谱从 0 开始。
// 弱起内容在数据里有完整小节宽度，因此起点是 capacity - pickup_ticks。
export function playbackStartTick(score, trackIndex = 0) {
  const measures = score?.tracks?.[trackIndex]?.measures || [];
  const first = measures[0];
  if (!first?.is_pickup) return 0;
  const pickupTicks = Number(score.metadata?.pickup_ticks) || 0;
  return first.start_tick + Math.max(0, first.capacity - pickupTicks);
}

export function tickToSeconds(tick, tempoBpm) {  const tempo = Number(tempoBpm);
  if (!Number.isFinite(tempo) || tempo <= 0) return 0;
  return Number(tick) / 480 / tempo * 60;
}

export function secondsToTick(seconds, tempoBpm) {
  const tempo = Number(tempoBpm);
  if (!Number.isFinite(tempo) || tempo <= 0) return 0;
  return Number(seconds) * 480 * tempo / 60;
}

// globalTick 左闭右开；最后一段的 tickEnd 作为闭区间兜底。
export function locateTick(score, layout, globalTick) {
  const measures = score?.tracks?.[layout?.trackIndex ?? 0]?.measures || [];
  const systems = layout?.systems || [];
  if (!measures.length || !systems.length) return null;

  const total = (Array.isArray(layout?.trackIndexes) ? layout.trackIndexes : [layout?.trackIndex ?? 0])
    .reduce((max, index) => Math.max(max, scoreTotalTicks(score, index)), 0);
  const tick = Math.min(Math.max(Number(globalTick) || 0, 0), total);
  let measure = measures.find((m) => tick >= m.start_tick && tick < m.start_tick + m.capacity);
  if (!measure) measure = measures[measures.length - 1];

  const localTick = Math.min(Math.max(tick - measure.start_tick, 0), measure.capacity);
  const boxes = [];
  for (const system of systems) {
    for (const box of system.measures) {
      if (box.measure === measure || box.index === measure.index) boxes.push({ system, box });
    }
  }
  if (!boxes.length) return null;
  boxes.sort((a, b) => (a.box.tickStart || 0) - (b.box.tickStart || 0));

  let hit = null;
  for (let i = 0; i < boxes.length; i += 1) {
    const { system, box } = boxes[i];
    const start = box.tickStart ?? 0;
    const end = box.tickEnd ?? box.capacity ?? measure.capacity;
    const last = i === boxes.length - 1;
    if (localTick >= start && (localTick < end || (last && localTick <= end))) {
      hit = { system, box, start, end };
      break;
    }
  }
  if (!hit) {
    const { system, box } = localTick < (boxes[0].box.tickStart || 0)
      ? boxes[0]
      : boxes[boxes.length - 1];
    hit = { system, box, start: box.tickStart ?? 0, end: box.tickEnd ?? box.capacity };
  }

  const metrics = layout.metrics || {};
  const x = layout.tickToX
    ? layout.tickToX(hit.box, localTick)
    : hit.box.x + (hit.box.padLeft ?? 6);
  return {
    system: hit.system,
    box: hit.box,
    measure,
    localTick,
    tick,
    x,
    yTop: hit.system.staffTop,
    yBottom: hit.system.staffBottom + (metrics.rhythmLaneHeight || 0) +
      (metrics.lyricGap || 0) + (metrics.lyricRowHeight || 0)
  };
}

// 演奏序列定位：playTick 是“第几遍演奏”的累计 tick；先映射回谱面 tick，再复用几何定位。
// locateTick 本身不认反复，避免把几何和演奏顺序混在一起。
export function locatePlayTick(score, layout, plan, playTick) {
  const step = stepAtPlayTick(plan, playTick);
  if (!step) return null;
  const scoreTick = playTickToScoreTick(plan, playTick);
  const pos = locateTick(score, layout, scoreTick);
  if (!pos) return null;
  return {
    ...pos,
    step,
    playTick: Math.max(0, Number(playTick) || 0),
    scoreTick,
    localTick: scoreTick - (Number(step.measure.start_tick) || 0)
  };
}
