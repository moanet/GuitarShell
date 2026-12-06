// 六线谱版面（TabView v0.1 的 0.2.x 口径）：只算几何，不画图、不读主题色
// 复用节奏视图的换行与均分策略，纵向改为「和弦行 + 六条弦线」。

import { measuresPerLine } from './layout.js';
import { diagramMetrics, TAB_DIAGRAM_SCALE } from './chord-library.js';
import { capacityOf } from './model.js';
import { tuningDisplayName } from './tuning.js';

export const TAB_LAYER = {
  chordHeight: 24,
  chordToStaffGap: 14,
  navRowHeight: 14,
  padTop: 8,
  padBottom: 8,
  rhythmLaneHeight: 30,
  rhythmStemGap: 4,
  rhythmStemLength: 22,
  rhythmBeamThickness: 2.2,
  rhythmBeamGap: 3.5,
  lyricRowHeight: 24,
  lyricGap: 4
};

export function tabMetricsFor(width, options = {}) {
  const showChordDiagrams = Boolean(options.showChordDiagrams);
  const hasNavigation = Boolean(options.hasNavigation);
  const hasStrum = Boolean(options.hasStrum);
  const hasLyrics = Boolean(options.hasLyrics);
  const hasTuplet = Boolean(options.hasTuplet);
  const tuningLabel = options.tuningLabel || '';
  const tuningRowHeight = tuningLabel ? 14 : 0;
  const diagram = diagramMetrics(TAB_DIAGRAM_SCALE);
  const diagramRowHeight = showChordDiagrams ? Math.ceil(diagram.slotHeight) : 0;
  // 三连音括号要占谱面上方 24 dp；只有和弦图和三连音同时出现时才加高间距，普通谱面保持原行高。
  const chordToStaffGap = showChordDiagrams && hasTuplet
    ? TAB_LAYER.chordToStaffGap + 16
    : TAB_LAYER.chordToStaffGap;
  let stringGap = 14;
  let fretFontSize = 12;
  let chordFontSize = 13;
  let labelWidth = 24;

  if (width < 360) {
    stringGap = 12;
    fretFontSize = 11;
    labelWidth = 0;
  } else if (width > 600) {
    stringGap = 16;
    fretFontSize = 13;
  }

  return {
    stringGap,
    fretFontSize,
    twoDigitFontSize: Math.max(10, fretFontSize - 1),
    chordFontSize,
    chordFontWeight: 700,
    labelWidth,
    labelFontSize: 10,
    edgeGap: 12,
    lineGap: 18,
    fretMinGap: 12,
    modifierFontSize: 9,
    chordRowHeight: TAB_LAYER.chordHeight,
    chordToStaffGap,
    padTop: TAB_LAYER.padTop,
    padBottom: TAB_LAYER.padBottom,
    showChordDiagrams,
    hasNavigation,
    hasTuplet,
    navRowHeight: hasNavigation ? TAB_LAYER.navRowHeight : 0,
    hasStrum,
    hasLyrics,
    tuningLabel,
    tuningRowHeight,
    diagramScale: TAB_DIAGRAM_SCALE,
    diagramRowHeight,
    staffHeight: stringGap * 5,
    rhythmLaneHeight: TAB_LAYER.rhythmLaneHeight,
    rhythmStemGap: TAB_LAYER.rhythmStemGap,
    rhythmStemLength: TAB_LAYER.rhythmStemLength,
    rhythmBeamThickness: TAB_LAYER.rhythmBeamThickness,
    rhythmBeamGap: TAB_LAYER.rhythmBeamGap,
    lyricRowHeight: hasLyrics ? TAB_LAYER.lyricRowHeight : 0,
    lyricGap: hasLyrics ? TAB_LAYER.lyricGap : 0,
    systemHeight:
      TAB_LAYER.padTop + (hasNavigation ? TAB_LAYER.navRowHeight : 0) + tuningRowHeight + diagramRowHeight + TAB_LAYER.chordHeight + chordToStaffGap +
      stringGap * 5 + TAB_LAYER.rhythmLaneHeight +
      (hasLyrics ? TAB_LAYER.lyricGap + TAB_LAYER.lyricRowHeight : 0) +
      TAB_LAYER.padBottom
  };
}

export function layoutTab(score, options = {}) {
  const width = Number(options.width) > 0 ? Number(options.width) : 720;
  const tracks = Array.isArray(score?.tracks) ? score.tracks : [];
  const requestedTrack = Number(options.trackIndex);
  const trackIndex = Number.isInteger(requestedTrack)
    ? Math.max(0, Math.min(tracks.length - 1, requestedTrack))
    : 0;
  const track = tracks[trackIndex] || {};
  const measures = track.measures || [];
  const hasStrumInScore = measures.some((measure) => measure.items.some((item) => {
    const name = Object.keys(item.kind)[0];
    return name === 'strum';
  }));
  const hasStrum = options.showStrumArrows !== false && hasStrumInScore;
  const hasLyrics = measures.some((measure) => (measure.lyrics || []).length > 0);
  const hasNavigation = measures.some((measure) => Boolean(measure.navigation));
  const hasTuplet = measures.some((measure) => measure.items.some((item) => (item.modifiers || []).some((mod) => mod.tuplet)));
  const tuningLabel = options.tuningLabel !== undefined
    ? options.tuningLabel
    : tuningDisplayName(track.tuning?.strings, track.tuning?.name);
  const metrics = tabMetricsFor(width, { showChordDiagrams: options.showChordDiagrams, hasNavigation, hasStrum, hasLyrics, hasTuplet, tuningLabel });
  const standardCapacity = capacityOf(score.metadata.time_signature);
  const beatsPerMeasure = Math.max(1, standardCapacity / 480);
  const changedMeter = (measure) => {
    if (!measure.time_signature || measure.index <= 0) return false;
    const prev = measures[measure.index - 1]?.time_signature;
    return !prev
      || prev.numerator !== measure.time_signature.numerator
      || prev.denominator !== measure.time_signature.denominator;
  };

  const tools = width - metrics.edgeGap * 2 - metrics.labelWidth;
  const baseMeasureWidth = beatsPerMeasure * 48;
  const cap = measuresPerLine(width);
  const densest = measures.reduce((max, measure) => Math.max(max, attackDensity(measure)), 1);
  // 扫弦谱优先用大箭头；一整小节放不下时按 tick 均分拆成几段，每段单独一行
  const segCount = (measure) => {
    if (!hasStrumInScore) return 1;
    // 只有真正带扫弦的小节才需要按列拆行；单轨里偶尔一个 strum 不应把整首谱都拆成两行。
    if (!(measure.items || []).some((item) => item.kind?.strum)) return 1;
    const cols = columnCount(measure);
    const maxCols = Math.max(1, Math.floor(tools / 52));
    const beats = Math.max(1, Math.round(measure.capacity / 480));
    const colsPerBeat = Math.ceil(cols / beats);
    // 只在整拍处拆，避免把一拍里的十六分拦腰截断
    for (let b = beats; b >= 1; b -= 1) {
      if (beats % b === 0 && colsPerBeat * b <= maxCols) return beats / b;
    }
    return beats;
  };
  const anySplit = hasStrumInScore && measures.some((measure) => segCount(measure) > 1);
  const maxPerLine = (anySplit || densest >= 6)
    ? 1
    : Math.max(1, Math.min(cap, Math.floor(tools / baseMeasureWidth)));

  const lineCount = Math.max(1, Math.ceil(measures.length / maxPerLine));
  const perLine = new Array(lineCount).fill(0);
  for (let i = 0; i < measures.length; i += 1) perLine[i % lineCount] += 1;

  const systems = [];
  let cursor = 0;
  let systemIndex = 0;
  const makeSystem = () => ({
    index: systemIndex++,
    y: 0,
    height: metrics.systemHeight,
    navTop: 0,
    diagramTop: 0,
    chordTop: 0,
    strumTop: 0,
    strumBottom: 0,
    staffTop: 0,
    lyricTop: 0,
    measures: [],
    strings: [1, 2, 3, 4, 5, 6]
  });
  perLine.forEach((count) => {
    if (count === 0) return;
    const lineMeasures = [];
    for (let i = 0; i < count; i += 1) {
      lineMeasures.push(measures[cursor]);
      cursor += 1;
    }
    const totalBeats = lineMeasures.reduce((sum, measure) => sum + measure.capacity / 480, 0);
    const lineWidthBeats = Math.max(totalBeats, beatsPerMeasure);
    // 扫弦谱铺满可用宽度，让每一列都拿到足够的横向间距
    let maxDensity = 1;
    for (const measure of lineMeasures) {
      maxDensity = Math.max(maxDensity, attackDensity(measure));
    }
    const lineBeatWidth = hasStrumInScore
      ? tools / lineWidthBeats
      : Math.min(tools / lineWidthBeats, Math.max(48 * 1.35, maxDensity * 20));
    const startX = metrics.edgeGap + metrics.labelWidth;
    const lineWidth = lineBeatWidth * totalBeats;

    if (anySplit) {
      for (const measure of lineMeasures) {
        const k = segCount(measure);
        for (let s = 0; s < k; s += 1) {
          const system = makeSystem();
          const width = measure.is_pickup ? tools * (measure.capacity / standardCapacity) : tools;
          system.x0 = startX;
          system.x1 = startX + width;
          const span = measure.capacity / k;
          system.measures.push({
            index: measure.index,
            measure,
            x: startX,
            width,
            tickStart: Math.round(s * span),
            tickEnd: Math.round((s + 1) * span),
            beats: measure.capacity / 480 / k,
            capacity: measure.capacity,
            graceGaps: graceGapsOf(measure, Math.round(s * span), Math.round((s + 1) * span)),
            measureNumber: measure.is_pickup ? null : measure.index + (measures[0]?.is_pickup ? 0 : 1),
            timeSignature: measure.time_signature || score.metadata.time_signature,
            timeSignatureChanged: changedMeter(measure),
            padLeft: 34,
            padRight: 6
          });
          systems.push(system);
        }
      }
      return;
    }

    const system = makeSystem();
    system.x0 = startX;
    system.x1 = startX + lineWidth;
    let xCursor = startX;
    lineMeasures.forEach((measure) => {
      const measureBeats = measure.capacity / 480;
      const measureWidth = lineBeatWidth * measureBeats;
      system.measures.push({
        index: measure.index,
        measure,
        x: xCursor,
        width: measureWidth,
        tickStart: 0,
        tickEnd: measure.capacity,
        beats: measureBeats,
        capacity: measure.capacity,
        graceGaps: graceGapsOf(measure, 0, measure.capacity),
        measureNumber: measure.is_pickup ? null : measure.index + (measures[0]?.is_pickup ? 0 : 1),
        timeSignature: measure.time_signature || score.metadata.time_signature,
        timeSignatureChanged: changedMeter(measure),
        padLeft: 34,
        padRight: 6
      });
      xCursor += measureWidth;
    });
    systems.push(system);
  });

  let y = metrics.padTop;
  for (const system of systems) {
    system.y = y;
    system.navTop = y;
    system.tuningTop = y + metrics.navRowHeight;
    system.chordTop = system.tuningTop + metrics.tuningRowHeight;
    system.diagramTop = system.chordTop + metrics.chordRowHeight;
    system.strumTop = system.diagramTop + metrics.diagramRowHeight + metrics.chordToStaffGap;
    system.strumBottom = system.strumTop;
    system.staffTop = system.strumTop;
    system.stringY = {};
    for (const k of system.strings) {
      system.stringY[k] = system.staffTop + (k - 1) * metrics.stringGap;
    }
    system.staffBottom = system.staffTop + metrics.stringGap * 5;
    system.lyricTop = system.staffBottom + metrics.rhythmLaneHeight + metrics.lyricGap;
    y += system.height + metrics.lineGap;
  }

  const last = systems[systems.length - 1];
  const height = last ? last.y + last.height : metrics.systemHeight;

  const tickToX = (box, tick) => {
    const start = box.tickStart ?? 0;
    const end = box.tickEnd ?? box.capacity;
    const padLeft = box.padLeft ?? 6;
    const inner = Math.max(1, box.width - padLeft - (box.padRight ?? 6));
    const gaps = box.graceGaps || [];
    const totalGap = gaps.reduce((sum, gap) => sum + gap.gap, 0);
    // 装饰音品数要占位：先从 tick 均分宽度里让出 totalGap，再在目标音前插入固定空隙。
    const usable = Math.max(1, inner - totalGap);
    const pos = (Math.min(Math.max(tick, start), end) - start) / Math.max(1, end - start);
    let x = box.x + padLeft + pos * usable;
    for (const gap of gaps) {
      if (tick >= gap.tick) x += gap.gap;
    }
    return x;
  };
  // 点击谱面反算：只把横坐标映射回该 box 的本地 tick，repeat / 播放序列由调用方处理。
  const xToTick = (box, x) => {
    const start = box.tickStart ?? 0;
    const end = box.tickEnd ?? box.capacity;
    if (end <= start) return start;
    const padLeft = box.padLeft ?? 6;
    const inner = Math.max(1, box.width - padLeft - (box.padRight ?? 6));
    const left = box.x + padLeft;
    const right = left + inner;
    if (x <= left) return start;
    if (x >= right) return end;
    const gaps = box.graceGaps || [];
    if (!gaps.length) {
      const pos = (x - left) / inner;
      return start + pos * (end - start);
    }
    let lo = start;
    let hi = end;
    for (let i = 0; i < 28; i += 1) {
      const mid = (lo + hi) / 2;
      if (tickToX(box, mid) < x) lo = mid;
      else hi = mid;
    }
    return Math.min(end, Math.max(start, (lo + hi) / 2));
  };

  return {
    width,
    height,
    metrics,
    trackIndex,
    timeSignature: score.metadata.time_signature,
    labelWidth: metrics.labelWidth,
    systems,
    issues: [],
    tickToX,
    xToTick
  };
}

export function tabStringY(system, stringNo) {
  return system.stringY[stringNo];
}

// 装饰音品数需要横向占位：目标音不是小节起点时，在该 tick 前让出一段固定空隙。
function graceGapsOf(measure, startTick, endTick) {
  const gaps = new Map();
  for (const item of measure.items || []) {
    if (!(item.tick > startTick && item.tick < endTick)) continue;
    const grace = (item.modifiers || []).find((modifier) => modifier.grace)?.grace;
    if (!grace) continue;
    const count = Math.max(1, grace.notes?.length || 1);
    // 多装饰音要容下“3 h 5 p 3”三段位置：左边两个小音符 + 最后一个到主音的 p 弧。
    const gap = count > 1 ? 14 + 12 * count : 14;
    gaps.set(item.tick, Math.max(gaps.get(item.tick) || 0, gap));
  }
  return [...gaps].sort((a, b) => a[0] - b[0]).map(([tick, gap]) => ({ tick, gap }));
}

// 每拍最多几个发声点：用于给 16/32 分密排小节争取更宽的最小间距
function attackDensity(measure) {
  const ticks = new Set();
  const counts = new Map();
  for (const item of measure.items) {
    const name = Object.keys(item.kind)[0];
    if (name !== 'note' && name !== 'pluck') continue;
    if (ticks.has(item.tick)) continue;
    ticks.add(item.tick);
    const beat = Math.floor(item.tick / 480);
    counts.set(beat, (counts.get(beat) || 0) + 1);
  }
  return counts.size ? Math.max(...counts.values()) : 1;
}

// 该小节实际占几列：发声点与扫弦事件取并集，用来判断要不要拆行
function columnCount(measure) {
  const ticks = new Set();
  for (const item of measure.items) {
    const name = Object.keys(item.kind)[0];
    if (name === 'note' || name === 'pluck' || name === 'strum') ticks.add(item.tick);
  }
  return ticks.size;
}
