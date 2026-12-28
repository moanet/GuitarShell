// 六线谱版面（TabView v0.1 的 0.2.x 口径）：只算几何，不画图、不读主题色
// 复用节奏视图的换行与均分策略，纵向改为「和弦行 + 六条弦线」。
// M19：同一份 Score 的两条 6 弦轨可以按小节共享列宽，上下堆叠成一套同屏版面。

import { diagramMetrics, TAB_DIAGRAM_SCALE } from './chord-library.js';
import { capacityOf } from './model.js';
import { tuningDisplayName } from './tuning.js';
import { techRowCount, techRowHeight } from './tab-tech-row.js';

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
  // C2 紧凑档：横屏矮视口（播放页 (orientation:landscape) and (max-height:520px)）收紧纵向度量，
  // 一屏放得下整对双轨；不传 compact 时数值与原来逐项一致。
  const compact = Boolean(options.compact);
  const layer = compact
    ? Object.assign({}, TAB_LAYER, {
      chordHeight: 20,
      chordToStaffGap: 10,
      navRowHeight: 12,
      padTop: 5,
      padBottom: 5,
      rhythmLaneHeight: 24,
      rhythmStemGap: 3,
      rhythmStemLength: 18,
      lyricRowHeight: 20,
      lyricGap: 2
    })
    : TAB_LAYER;
  const showChordDiagrams = Boolean(options.showChordDiagrams);
  const hasNavigation = Boolean(options.hasNavigation);
  const hasStrum = Boolean(options.hasStrum);
  const hasLyrics = Boolean(options.hasLyrics);
  const hasTuplet = Boolean(options.hasTuplet);
  const hasEndings = Boolean(options.hasEndings);
  const tuningLabel = options.tuningLabel || '';
  const tuningRowHeight = tuningLabel ? (compact ? 12 : 14) : 0;
  const diagram = diagramMetrics(TAB_DIAGRAM_SCALE);
  const diagramRowHeight = showChordDiagrams ? Math.ceil(diagram.slotHeight) : 0;
  // 三连音括号要占谱面上方 24 dp；只有和弦图和三连音同时出现时才加高间距，普通谱面保持原行高。
  // 结尾房子需要两行头部：房子编号在上、小节号在下；加 12 dp 避免压到和弦行。
  const baseChordToStaffGap = showChordDiagrams && hasTuplet
    ? layer.chordToStaffGap + 16
    : layer.chordToStaffGap;
  const chordToStaffGap = baseChordToStaffGap + (hasEndings ? 12 : 0);
  let stringGap = 14;
  let fretFontSize = 12;
  let chordFontSize = 13;
  let labelWidth = 24;

  if (width < 360) {
    stringGap = compact ? 11 : 12;
    fretFontSize = 11;
    labelWidth = 0;
  } else if (width > 600) {
    stringGap = compact ? 13 : 16;
    fretFontSize = 13;
  } else if (compact) {
    stringGap = 12;
  }

  return {
    compact,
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
    chordRowHeight: layer.chordHeight,
    chordToStaffGap,
    padTop: layer.padTop,
    padBottom: layer.padBottom,
    showChordDiagrams,
    hasNavigation,
    hasTuplet,
    hasEndings,
    navRowHeight: hasNavigation ? layer.navRowHeight : 0,
    hasStrum,
    hasLyrics,
    tuningLabel,
    tuningRowHeight,
    diagramScale: TAB_DIAGRAM_SCALE,
    diagramRowHeight,
    staffHeight: stringGap * 5,
    rhythmLaneHeight: layer.rhythmLaneHeight,
    rhythmStemGap: layer.rhythmStemGap,
    rhythmStemLength: layer.rhythmStemLength,
    rhythmBeamThickness: layer.rhythmBeamThickness,
    rhythmBeamGap: layer.rhythmBeamGap,
    lyricRowHeight: hasLyrics ? layer.lyricRowHeight : 0,
    lyricGap: hasLyrics ? layer.lyricGap : 0,
    systemHeight:
      layer.padTop + (hasNavigation ? layer.navRowHeight : 0) + tuningRowHeight + diagramRowHeight + layer.chordHeight + chordToStaffGap +
      stringGap * 5 + layer.rhythmLaneHeight +
      (hasLyrics ? layer.lyricGap + layer.lyricRowHeight : 0) +
      layer.padBottom
  };
}

export function layoutTab(score, options = {}) {
  return layoutTrack(score, options);
}

// S2：小节内“逻辑拍格”。拍格只作为布局与符杠分组依据，不画成真实小节线。
// 4/4、3/4、2/4 每拍一组；6/8、9/8、12/8 等复合拍按 3 个八分音符一组（3+3…），不是六个单拍。
// 5/4、7/8 等不规则拍号本轮不做专门分组，按拍号分母单位逐拍排列。
export function beatGridFor(timeSignature, capacity) {
  const cap = Number(capacity) > 0 ? Number(capacity) : 1920;
  const numerator = Math.max(1, Math.floor(Number(timeSignature?.numerator) || 4));
  const denominator = Math.max(1, Math.floor(Number(timeSignature?.denominator) || 4));
  const unitTicks = cap / numerator;
  const compound = denominator === 8 && numerator % 3 === 0;
  const groupSize = compound ? 3 : 1;
  const groupTicks = unitTicks * groupSize;
  const groups = [];
  for (let start = 0; start < cap - 1e-6; start += groupTicks) {
    groups.push({
      start: Math.round(start),
      end: Math.round(Math.min(cap, start + groupTicks))
    });
  }
  if (!groups.length) groups.push({ start: 0, end: Math.round(cap) });
  return {
    numerator,
    denominator,
    capacity: cap,
    unitTicks,
    groupTicks,
    groupSize,
    boundaries: [0, ...groups.map((group) => group.end)],
    groups
  };
}

// tick 落在第几个拍组：用于符杠分组，保证 6/8 的三个八分音符连在同一组。
export function beatGroupIndexForTick(box, tick) {
  const groups = box?.beatGrid?.groups;
  if (!Array.isArray(groups) || !groups.length) {
    return Math.max(0, Math.floor((Number(tick) || 0) / 480));
  }
  const value = Number(tick) || 0;
  for (let i = 0; i < groups.length; i += 1) {
    if (value < groups[i].end || i === groups.length - 1) return i;
  }
  return groups.length - 1;
}

// 双轨同屏：A/B 共用一套小节列宽、同一组 system 高度节奏。
// 单轨仍走 layoutTab，不改变原输出。
export function layoutTabPair(score, options = {}) {
  const width = Number(options.width) > 0 ? Number(options.width) : 720;
  const tracks = Array.isArray(score?.tracks) ? score.tracks : [];
  const requested = Array.isArray(options.trackIndexes) ? options.trackIndexes : [0, 1];
  const pairIndexes = requested
    .map((value) => Number(value))
    .filter((value, position, list) => Number.isInteger(value) && value >= 0 && value < tracks.length && list.indexOf(value) === position)
    .slice(0, 2);
  if (pairIndexes.length < 2) {
    const single = layoutTrack(score, { ...options, trackIndex: pairIndexes[0] ?? 0 });
    return {
      ...single,
      pair: false,
      lanes: [{ index: 0, lane: 'A', trackIndex: pairIndexes[0] ?? 0, systems: single.systems }],
      trackIndexes: pairIndexes,
      primaryTrackIndex: pairIndexes[0] ?? 0,
      measureCount: single.systems.reduce((max, system) => Math.max(max, ...system.measures.map((box) => box.index + 1)), 0)
    };
  }

  const [trackAIndex, trackBIndex] = pairIndexes;
  const trackA = tracks[trackAIndex] || {};
  const trackB = tracks[trackBIndex] || {};
  const measuresA = trackA.measures || [];
  const measuresB = trackB.measures || [];
  const standardCapacity = capacityOf(score?.metadata?.time_signature) || 1920;
  const measureCount = Math.max(
    Number(options.measureCount) || 0,
    measuresA.length,
    measuresB.length
  );
  const showChordDiagrams = Boolean(options.showChordDiagrams);

  const capacities = [];
  const allMeasures = [];
  for (let index = 0; index < measureCount; index += 1) {
    const a = measuresA[index] || emptyMeasure(index, measuresA, standardCapacity);
    const b = measuresB[index] || emptyMeasure(index, measuresB, standardCapacity);
    capacities[index] = Math.max(
      Number(a.capacity) || 0,
      Number(b.capacity) || 0,
      standardCapacity
    );
    allMeasures.push({ a, b });
  }

  const probe = tabMetricsFor(width, { showChordDiagrams, compact: options.compact });
  const tools = Math.max(1, width - probe.edgeGap * 2 - probe.labelWidth);
  const hasStrum = allMeasures.some(({ a, b }) => hasStrumIn(a) || hasStrumIn(b));
  const densest = allMeasures.reduce((max, { a, b }) => (
    Math.max(max, attackDensity(a), attackDensity(b))
  ), 1);
  const measureGap = 10;
  // 双轨每小节自然宽：取 A/B 两轨较大值（两轨共用同一组 x/width）
  const pairReferenceCols = allMeasures.reduce(
    (max, { a, b }) => Math.max(max, columnCount(a), columnCount(b)), 4);
  const pairCtx = {
    metrics: probe, standardCapacity, tools, referenceColumns: pairReferenceCols,
    padLeft: 34, padRight: 6, columnGap: 3
  };
  const pairNatural = allMeasures.map(({ a, b }) => Math.max(
    measureNaturalWidth(a, pairCtx), measureNaturalWidth(b, pairCtx)
  ));

  // 分行：扫弦 / 极密排每行 1 小节；竖屏窄宽（<600）保持每行 1 小节保护窄屏口径；
  // 中宽屏按自然宽容量反推行数，再均衡分行。
  let lineCount;
  if (hasStrum || densest >= 6 || width < 600) {
    lineCount = measureCount;
  } else {
    const total = pairNatural.reduce((sum, v) => sum + v, 0) + measureGap * Math.max(0, measureCount - 1);
    lineCount = Math.max(1, Math.ceil(total / tools));
  }
  const basePerLine = Math.floor(measureCount / lineCount);
  const extraLines = measureCount % lineCount;
  const perLine = new Array(lineCount).fill(basePerLine);
  for (let index = 0; index < extraLines; index += 1) perLine[index] += 1;

  // 列宽按每行小节自然宽占比分配：密小节多分宽、疏小节少分宽（不再纯按拍数均分）
  const columnWidths = new Array(measureCount).fill(0);
  let cursor = 0;
  perLine.forEach((count) => {
    if (!count) return;
    const lineIndexes = [];
    for (let i = 0; i < count; i += 1) lineIndexes.push(cursor + i);
    const natSum = lineIndexes.reduce((sum, index) => sum + pairNatural[index], 0);
    lineIndexes.forEach((index) => {
      columnWidths[index] = natSum > 0 ? tools * (pairNatural[index] / natSum) : tools / count;
    });
    cursor += count;
  });

  const laneOptions = {
    ...options,
    width,
    showChordDiagrams,
    measureCount,
    perLine,
    columnWidths,
    measureCapacities: capacities
  };
  const laneA = layoutTrack(score, { ...laneOptions, trackIndex: trackAIndex });
  const laneB = layoutTrack(score, { ...laneOptions, trackIndex: trackBIndex });
  const pairHeader = buildPairHeader(score, pairIndexes);
  // C2：紧凑档同时收紧双轨内部纵向间距（laneA 与 laneB 之间、相邻小节对之间）
  const laneGap = options.compact ? 6 : 10;
  const pairGap = options.compact ? 10 : 18;
  const systems = [];
  let y = pairHeader.height;
  const systemCount = Math.max(laneA.systems.length, laneB.systems.length);

  for (let index = 0; index < systemCount; index += 1) {
    const a = laneA.systems[index];
    const b = laneB.systems[index];
    if (a) {
      shiftSystem(a, y - a.y);
      a.pairIndex = index;
      a.laneIndex = 0;
      a.lane = 'A';
      a.trackIndex = trackAIndex;
      systems.push(a);
      y = a.y + a.height + (index === 0 ? pairHeader.rowBlock : laneGap);
    }
    if (b) {
      shiftSystem(b, y - b.y);
      b.pairIndex = index;
      b.laneIndex = 1;
      b.lane = 'B';
      b.trackIndex = trackBIndex;
      systems.push(b);
      y = b.y + b.height + (index < systemCount - 1 ? pairGap : 0);
    }
  }

  const last = systems[systems.length - 1];
  const height = last ? last.y + last.height : pairHeader.height;
  laneA.height = laneA.systems.length ? laneA.systems[laneA.systems.length - 1].y + laneA.systems[laneA.systems.length - 1].height : pairHeader.height;
  laneB.height = laneB.systems.length ? laneB.systems[laneB.systems.length - 1].y + laneB.systems[laneB.systems.length - 1].height : pairHeader.height;

  const primaryTrackIndex = trackEnd(trackA) >= trackEnd(trackB) ? trackAIndex : trackBIndex;
  const tickToX = laneA.tickToX;
  const xToTick = laneA.xToTick;

  return {
    width,
    height,
    metrics: laneA.metrics,
    trackIndex: primaryTrackIndex,
    primaryTrackIndex,
    trackIndexes: [trackAIndex, trackBIndex],
    measureCount,
    labelWidth: laneA.labelWidth,
    timeSignature: score.metadata.time_signature,
    systems,
    lanes: [
      { index: 0, lane: 'A', trackIndex: trackAIndex, layout: laneA, systems: laneA.systems },
      { index: 1, lane: 'B', trackIndex: trackBIndex, layout: laneB, systems: laneB.systems }
    ],
    pair: true,
    pairHeader,
    issues: [],
    tickToX,
    xToTick
  };
}

function layoutTrack(score, options = {}) {
  const width = Number(options.width) > 0 ? Number(options.width) : 720;
  const tracks = Array.isArray(score?.tracks) ? score.tracks : [];
  const requestedTrack = Number(options.trackIndex);
  const trackIndex = Number.isInteger(requestedTrack)
    ? Math.max(0, Math.min(tracks.length - 1, requestedTrack))
    : 0;
  const track = tracks[trackIndex] || {};
  const standardCapacity = capacityOf(score?.metadata?.time_signature) || 1920;
  const measureCount = Math.max(
    Number(options.measureCount) || 0,
    Array.isArray(track.measures) ? track.measures.length : 0
  );
  const measures = [];
  for (let index = 0; index < measureCount; index += 1) {
    measures.push(track.measures?.[index] || emptyMeasure(index, track.measures || [], standardCapacity));
  }
  const columnWidths = Array.isArray(options.columnWidths) ? options.columnWidths : null;
  const measureCapacities = Array.isArray(options.measureCapacities) ? options.measureCapacities : null;
  const hasStrumInScore = measures.some((measure) => measure.items.some((item) => {
    const name = Object.keys(item.kind)[0];
    return name === 'strum';
  }));
  const hasStrum = options.showStrumArrows !== false && hasStrumInScore;
  const hasLyrics = measures.some((measure) => (measure.lyrics || []).length > 0);
  const hasNavigation = measures.some((measure) => Boolean(measure.navigation));
  const hasTuplet = measures.some((measure) => measure.items.some((item) => (item.modifiers || []).some((mod) => mod.tuplet)));
  const hasEndings = measures.some((measure) => Boolean(measure.ending));
  const tuningLabel = options.tuningLabel !== undefined
    ? options.tuningLabel
    : tuningDisplayName(track.tuning?.strings, track.tuning?.name);
  const metrics = tabMetricsFor(width, { showChordDiagrams: options.showChordDiagrams, hasNavigation, hasStrum, hasLyrics, hasTuplet, hasEndings, tuningLabel, compact: options.compact });
  // W5：整谱统一的系统高度预留技术行空间（无标记时为 0，不影响旧版面）
  const techRows = techRowCount(measures);
  const techExtra = techRowHeight(techRows, { compact: options.compact });
  metrics.techRows = techRows;
  metrics.techExtra = techExtra;
  metrics.systemHeight += techExtra;
  const standardCapacityForScore = capacityOf(score.metadata.time_signature);
  const beatsPerMeasure = Math.max(1, standardCapacityForScore / 480);
  const changedMeter = (measure) => {
    if (!measure.time_signature || measure.index <= 0) return false;
    const prev = measures[measure.index - 1]?.time_signature;
    return !prev
      || prev.numerator !== measure.time_signature.numerator
      || prev.denominator !== measure.time_signature.denominator;
  };

  const tools = width - metrics.edgeGap * 2 - metrics.labelWidth;
  // W1：列宽与分行改为「按内容算自然宽 + 行级装箱」。
  // 不再按 52px/列 估预算（那是给扫弦箭头预留 11.5px 的旧口径），也不再按拍把小节拆成几段。
  // 箭头现在压在列内（见 TAB_MARKING_SPEC §3），列宽只由字形与呼吸缝决定。
  const measurePadLeft = 34;
  const measurePadRight = 6;
  const measureGap = 10;
  // 列间呼吸缝：与 buildColumnAnchors 避让口径一致（两列底色之间留 3px 防弦线漏点）
  const columnGap = 3;
  const referenceColumns = (() => {
    const full = measures.filter((measure) => !measure.is_pickup).map((measure) => columnCount(measure));
    return full.length ? Math.max(...full) : 4;
  })();
  const widthCtx = {
    metrics, standardCapacity, tools, referenceColumns,
    padLeft: measurePadLeft, padRight: measurePadRight, columnGap
  };
  const naturalWidthOf = (measure) => measureNaturalWidth(measure, widthCtx);
  const perLineMax = Number(options.maxPerLine) > 0 ? Math.max(1, Math.floor(Number(options.maxPerLine))) : Infinity;
  const packedLinePlans = () => {
    // 贪心初分行：natural 累加超 tools 即换行
    const greedy = [];
    let line = [];
    let used = 0;
    for (const measure of measures) {
      const natural = naturalWidthOf(measure);
      const need = used + natural + (line.length ? measureGap : 0);
      if (line.length && (need > tools || line.length >= perLineMax)) {
        greedy.push(line);
        line = [];
        used = 0;
      }
      used += natural + (line.length ? measureGap : 0);
      line.push(measure);
    }
    if (line.length) greedy.push(line);

    // 末行只剩 1 个小节（孤行）且至少两行：把小节均匀分到已有行数，
    // 消除长尾整行留白；上行随之少放、box 放宽。
    if (greedy.length >= 2 && greedy[greedy.length - 1].length === 1) {
      return balancePlans(measures, greedy.length);
    }
    return greedy;
  };
  const linePlans = columnWidths ? null : packedLinePlans();

  const systems = [];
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
  (linePlans || plansFromPerLine(options.perLine, measures)).forEach((lineMeasures) => {
    if (!lineMeasures.length) return;
    const startX = metrics.edgeGap + metrics.labelWidth;

    if (columnWidths) {
      const system = makeSystem();
      system.x0 = startX;
      let xCursor = startX;
      lineMeasures.forEach((measure) => {
        const capacity = Number(measureCapacities?.[measure.index]) > 0
          ? Number(measureCapacities[measure.index])
          : Number(measure.capacity) || standardCapacity;
        const measureWidth = Number(columnWidths[measure.index]) > 0
          ? Number(columnWidths[measure.index])
          : Math.max(1, tools / Math.max(1, lineMeasures.length));
        system.measures.push({
          index: measure.index,
          measure,
          x: xCursor,
          width: measureWidth,
          tickStart: 0,
          tickEnd: capacity,
          beats: capacity / 480,
          capacity,
          graceGaps: graceGapsOf(measure, 0, capacity),
          beatGrid: beatGridFor(measure.time_signature || score.metadata.time_signature, capacity),
          measureNumber: measure.is_pickup ? null : measure.index + (measures[0]?.is_pickup ? 0 : 1),
          timeSignature: measure.time_signature || score.metadata.time_signature,
          timeSignatureChanged: changedMeter(measure),
          padLeft: 34,
          padRight: 6
        });
        xCursor += measureWidth;
      });
      system.x1 = xCursor;
      systems.push(system);
      return;
    }

    // 自然宽 → 等比放大填满一行，行尾余量平均摊到小节间隙（两端对齐）
    const lineNaturals = lineMeasures.map((measure) => naturalWidthOf(measure));
    const naturalSum = lineNaturals.reduce((sum, value) => sum + value, 0);
    const gapTotal = measureGap * Math.max(0, lineMeasures.length - 1);
    const available = Math.max(1, tools - gapTotal);
    const scale = naturalSum > 0 ? available / naturalSum : 1;
    const lineWidth = naturalSum * scale + gapTotal;

    const system = makeSystem();
    system.x0 = startX;
    system.x1 = startX + lineWidth;
    let xCursor = startX;
    lineMeasures.forEach((measure, lineIndex) => {
      const measureBeats = measure.capacity / 480;
      const measureWidth = lineNaturals[lineIndex] * scale;
      system.measures.push({
        index: measure.index,
        measure,
        x: xCursor,
        width: measureWidth,
        natural: lineNaturals[lineIndex],
        tickStart: 0,
        tickEnd: measure.capacity,
        beats: measureBeats,
        capacity: measure.capacity,
        graceGaps: graceGapsOf(measure, 0, measure.capacity),
        beatGrid: beatGridFor(measure.time_signature || score.metadata.time_signature, measure.capacity),
        measureNumber: measure.is_pickup ? null : measure.index + (measures[0]?.is_pickup ? 0 : 1),
        timeSignature: measure.time_signature || score.metadata.time_signature,
        timeSignatureChanged: changedMeter(measure),
        padLeft: measurePadLeft,
        padRight: measurePadRight
      });
      xCursor += measureWidth + (lineIndex < lineMeasures.length - 1 ? measureGap : 0);
    });
    systems.push(system);
  });

  let y = metrics.padTop;
  for (const system of systems) {
    // 调弦提示只在该轨第一行标一次，后续行不再重复，也不为它留白
    const tuningRowHeight = system.index === 0 ? metrics.tuningRowHeight : 0;
    system.tuningRowHeight = tuningRowHeight;
    system.height = metrics.systemHeight - metrics.tuningRowHeight + tuningRowHeight;
    system.y = y;
    system.navTop = y;
    system.tuningTop = y + metrics.navRowHeight;
    system.chordTop = system.tuningTop + tuningRowHeight;
    system.diagramTop = system.chordTop + metrics.chordRowHeight;
    system.strumTop = system.diagramTop + metrics.diagramRowHeight + metrics.chordToStaffGap;
    system.strumBottom = system.strumTop;
    // W5：技术行占用的高度在第 1 弦线与和弦区之间预留
    system.techTop = system.strumTop;
    system.staffTop = system.strumTop + (metrics.techExtra || 0);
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

  const rawTickToX = (box, tick) => {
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

  // 密排小节里相邻两列的间距可能小于品数字本身占的宽度（32 分音符紧贴下一拍正拍最典型），
  // tick 均分会把两个数字叠在一起。这里给挤在一起的小节做一次局部松弛：只把这几列朝
  // 小节内原有的空档推开，整行宽度和小节线位置都不动。
  for (const system of systems) {
    for (const box of system.measures) {
      const anchors = buildColumnAnchors(box, metrics, rawTickToX);
      if (anchors) box.anchors = anchors;
    }
  }

  const tickToX = (box, tick) => {
    const anchors = box.anchors;
    if (anchors && anchors.length >= 2) {
      const firstA = anchors[0];
      const lastA = anchors[anchors.length - 1];
      if (tick <= firstA.tick) return firstA.x;
      if (tick >= lastA.tick) return lastA.x;
      let lo = 0;
      let hi = anchors.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (anchors[mid].tick <= tick) lo = mid;
        else hi = mid;
      }
      const a = anchors[lo];
      const b = anchors[hi];
      const t = (tick - a.tick) / Math.max(1, b.tick - a.tick);
      return a.x + t * (b.x - a.x);
    }
    return rawTickToX(box, tick);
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
    if (!gaps.length && !box.anchors) {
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

// 把小节均匀分到指定行数：前 extra 行多 1 个，消除末行孤行
function balancePlans(allMeasures, lineCount) {
  const measureCount = Array.isArray(allMeasures) ? allMeasures.length : 0;
  const counts = [];
  const base = Math.floor(measureCount / lineCount);
  const extra = measureCount % lineCount;
  for (let i = 0; i < lineCount; i += 1) counts.push(base + (i < extra ? 1 : 0));
  const plans = [];
  let cursor = 0;
  for (const count of counts) {
    plans.push(allMeasures.slice(cursor, cursor + count));
    cursor += count;
  }
  return plans;
}

function plansFromPerLine(value, allMeasures) {
  const measureCount = Array.isArray(allMeasures) ? allMeasures.length : 0;
  if (!measureCount) return [];
  const counts = normalizePerLine(value, Math.max(1, measureCount), measureCount);
  const plans = [];
  let cursor = 0;
  for (const count of counts) {
    if (count <= 0) continue;
    plans.push(allMeasures.slice(cursor, cursor + count));
    cursor += count;
  }
  return plans;
}

function normalizePerLine(value, fallbackLineCount, measureCount) {
  if (!Array.isArray(value) || !value.length) {
    const lineCount = Math.max(1, fallbackLineCount);
    const perLine = new Array(lineCount).fill(0);
    for (let i = 0; i < measureCount; i += 1) perLine[i % lineCount] += 1;
    return perLine;
  }
  const perLine = value.map((count) => Math.max(0, Math.floor(Number(count) || 0)));
  let total = perLine.reduce((sum, count) => sum + count, 0);
  if (total < measureCount) {
    perLine[perLine.length - 1] += measureCount - total;
    total = measureCount;
  }
  while (total > measureCount && perLine.length) {
    let index = -1;
    for (let i = perLine.length - 1; i >= 0; i -= 1) {
      if (perLine[i] > 0) { index = i; break; }
    }
    if (index < 0) break;
    perLine[index] -= 1;
    total -= 1;
  }
  return perLine;
}

function emptyMeasure(index, measures, capacity) {
  const previous = measures[measures.length - 1];
  const start = previous ? (Number(previous.start_tick) || 0) + (Number(previous.capacity) || 0) : 0;
  return {
    index,
    start_tick: start,
    capacity,
    items: [],
    chords: [],
    lyrics: [],
    is_pickup: false
  };
}

function trackEnd(track) {
  const measures = track?.measures || [];
  const last = measures[measures.length - 1];
  return last ? (Number(last.start_tick) || 0) + (Number(last.capacity) || 0) : 0;
}

function hasStrumIn(measure) {
  return (measure?.items || []).some((item) => item.kind?.strum);
}

function buildPairHeader(score, indexes) {
  const names = ['A', 'B'];
  const rows = indexes.map((trackIndex, position) => {
    const track = score.tracks?.[trackIndex] || {};
    const capo = Number(track.capo);
    return {
      lane: names[position] || String.fromCharCode(65 + position),
      trackIndex,
      name: truncateText(track.name || `轨 ${position + 1}`, 14),
      capo: Number.isFinite(capo) && capo > 0 ? Math.round(capo) : 0,
      capoLabel: Number.isFinite(capo) && capo > 0 ? `Capo ${Math.round(capo)} 品` : 'Capo 关',
      tuning: tuningDisplayName(track.tuning?.strings, track.tuning?.name) || '标准调弦'
    };
  });
  const rowHeight = 34;
  const padTop = 8;
  const padBottom = 4;
  const headerGap = 6;
  return {
    rows,
    rowHeight,
    padTop,
    padBottom,
    headerGap,
    // A 轨头在页面顶部，占住 A 谱表前的空间；B 轨头随后插在 A/B 两套谱表之间。
    rowBlock: rowHeight + headerGap,
    height: padTop + rowHeight + padBottom
  };
}

function truncateText(value, max) {
  const text = String(value ?? '');
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function shiftSystem(system, dy) {
  if (!dy) return;
  system.y += dy;
  system.navTop += dy;
  system.tuningTop += dy;
  system.chordTop += dy;
  system.diagramTop += dy;
  system.strumTop += dy;
  system.strumBottom += dy;
  system.staffTop += dy;
  system.lyricTop += dy;
  system.staffBottom += dy;
  for (const key of Object.keys(system.stringY || {})) {
    system.stringY[key] += dy;
  }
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
  for (const item of measure.items || []) {
    const name = Object.keys(item.kind)[0];
    if (name !== 'note' && name !== 'pluck') continue;
    if (ticks.has(item.tick)) continue;
    ticks.add(item.tick);
    const beat = Math.floor(item.tick / 480);
    counts.set(beat, (counts.get(beat) || 0) + 1);
  }
  return counts.size ? Math.max(...counts.values()) : 1;
}

// 该小节实际事件列：发声点与扫弦事件取并集，按 tick 排序，用来估宽与判断要不要拆行
function eventTicks(measure) {
  const ticks = new Set();
  for (const item of measure.items || []) {
    const name = Object.keys(item.kind)[0];
    if (name === 'note' || name === 'pluck' || name === 'strum') ticks.add(item.tick);
  }
  return [...ticks].sort((a, b) => a - b);
}

// 该小节实际占几列：发声点与扫弦事件取并集，用来判断要不要拆行
function columnCount(measure) {
  return eventTicks(measure).length;
}

// 小节自然宽：逐列真实占用累加（单轨 / 双轨共用）。
// ctx: { metrics, standardCapacity, tools, referenceColumns, padLeft, padRight, columnGap }
function measureNaturalWidth(measure, ctx) {
  const { metrics, referenceColumns, padLeft, padRight, columnGap } = ctx;
  const ticks = eventTicks(measure);
  let content = 0;
  ticks.forEach((tick, i) => {
    content += 2 * columnHalfWidth(measure, tick, metrics);
    if (i > 0) content += columnGap;
  });
  // 弱起：按自身真实列宽补足到整小节密度列数
  if (measure.is_pickup && ticks.length < referenceColumns) {
    const baseHalf = 1 * metrics.fretFontSize * 0.34 + 1.5;
    const colHalf = ticks.length
      ? Math.max(...ticks.map((t) => columnHalfWidth(measure, t, metrics)))
      : baseHalf;
    content = referenceColumns * 2 * colHalf + columnGap * (referenceColumns - 1);
  }
  return padLeft + padRight + content;
}

// 某一列品数字的半个宽度，公式与 tab-render-svg 的品数字底色一致。
// scale < 1 表示这一小节整体缩字号（窄画布下均分空间不够时用），半宽随字号一起缩。
function columnHalfWidth(measure, tick, metrics, scale = 1) {
  let half = 0;
  for (const item of measure.items || []) {
    if (item.tick !== tick) continue;
    const name = Object.keys(item.kind)[0];
    if (name === 'strum') {
      half = Math.max(half, 8 * scale);
      continue;
    }
    if (name !== 'note' && name !== 'pluck') continue;
    const body = item.kind[name];
    const muted = Boolean(body.fret?.muted) || (name === 'pluck' && body.fret?.fret == null && body.fret?.harmonic == null);
    const label = muted ? 'x' : String(body.fret?.fret ?? 0);
    const size = (label.length > 1 ? metrics.twoDigitFontSize : metrics.fretFontSize) * scale;
    half = Math.max(half, label.length * size * 0.34 + 1.5);
  }
  return half;
}

// 这一列字形的「字号 × 位数」，用来反算缩到多少字号才能塞下。
function columnFontSpan(measure, tick, metrics) {
  let span = 0;
  for (const item of measure.items || []) {
    if (item.tick !== tick) continue;
    const name = Object.keys(item.kind)[0];
    if (name === 'strum') continue;
    if (name !== 'note' && name !== 'pluck') continue;
    const body = item.kind[name];
    const muted = Boolean(body.fret?.muted) || (name === 'pluck' && body.fret?.fret == null && body.fret?.harmonic == null);
    const label = muted ? 'x' : String(body.fret?.fret ?? 0);
    const size = label.length > 1 ? metrics.twoDigitFontSize : metrics.fretFontSize;
    span = Math.max(span, size * label.length);
  }
  return span;
}

// 把挤在一起的列推开：只在这些列之间的空档里借空间，首尾不越出小节内边距。
// 返回 null 表示这一小节不需要（或没条件）重排，调用方保持 tick 均分的原样。
function buildColumnAnchors(box, metrics, rawTickToX) {
  const measure = box.measure;
  if (!measure) return null;
  const start = box.tickStart ?? 0;
  const end = box.tickEnd ?? measure.capacity;
  if (end <= start) return null;
  const set = new Set();
  for (const item of measure.items || []) {
    const name = Object.keys(item.kind)[0];
    if (name !== 'note' && name !== 'pluck' && name !== 'strum') continue;
    if (item.tick < start || item.tick >= end) continue;
    set.add(item.tick);
  }
  const ticks = [...set].sort((a, b) => a - b);
  if (ticks.length < 2) return null;

  const left = box.x + (box.padLeft ?? 6);
  const right = box.x + box.width - (box.padRight ?? 6);
  const xs = ticks.map((tick) => rawTickToX(box, tick));
  const halfs = ticks.map((tick) => columnHalfWidth(measure, tick, metrics));
  // 品数字底色本身就比字形宽，两个底色贴住时弦线会从缝里漏出来成一个小点，
  // 所以还得多留 3px 的呼吸缝。
  const need = ticks.map((_, i) => (i === 0 ? 0 : halfs[i - 1] + halfs[i] + 3));

  let crowded = false;
  for (let i = 1; i < ticks.length; i += 1) {
    if (xs[i] - xs[i - 1] < need[i] - 0.01) {
      crowded = true;
      break;
    }
  }
  if (!crowded) return null;

  // 塞不下时先做「整小节等比缩」：字号与箭头一起缩，按真实半宽逐档试算，
  // 找到一个能塞下的最小比例就用它，列位保持均分（不再把首列压到左边）；
  // 连最小比例也塞不下（极端密排）才退回局部松弛。
  const fitsAt = (scale) => {
    const scaledHalfs = ticks.map((tick) => columnHalfWidth(measure, tick, metrics, scale));
    for (let i = 1; i < ticks.length; i += 1) {
      if (xs[i] - xs[i - 1] < scaledHalfs[i - 1] + scaledHalfs[i] + 3 - 0.01) return false;
    }
    return true;
  };
  const MIN_SCALE = 0.68;
  let fitScale = 1;
  for (let s = 0.98; s >= MIN_SCALE - 0.001; s -= 0.02) {
    if (fitsAt(s)) { fitScale = s; break; }
    fitScale = MIN_SCALE;
  }
  if (fitScale < 0.999) box.fontScale = fitScale;

  // 连最小字号（MIN_SCALE）都塞不下的极端密排（如横屏一行硬塞 5 小节的 16–20 小节）：
  // 旧松弛在总宽不足时把开头几列压到 FLOOR=3.5 的畸形等距，造成数字重叠、tie 弧起止
  // 倒挂被 drawTies 静默跳过。改为把音符列在小节内边距间等距铺开（一致、单调、不越界），
  // 配合已设的最小字号；弧由 drawTies 端点夹紧兜底。宽度舒展（真实估宽 + 装箱 / 分行）
  // 归「宽度根治」专项，不在本批。
  if (!fitsAt(MIN_SCALE)) {
    // 极端密排：把休止符也作为独立事件列参与等距。否则 rest 的 x 由 tick 插值落在相邻
    // 音符列之间，窄列距下会贴到某一侧音符（11/13 小节 rest 与 B/G 弦数字 gap<2px），
    // 开头 rest 还会和首音同列（16/25 小节）。事件列等距保证 rest 与音符之间也有间距。
    const restTicks = (box.measure.items || [])
      .filter((it) => Object.keys(it.kind || {})[0] === 'rest' && it.tick >= start && it.tick < end)
      .map((it) => it.tick);
    const events = Array.from(new Set([...ticks, ...restTicks])).sort((a, b) => a - b);
    const gap = (right - left) / Math.max(1, events.length - 1);
    const out = events.map((_, i) => left + i * gap);
    const anchors = [];
    if (events[0] > start) anchors.push({ tick: start, x: left });
    events.forEach((tick, i) => anchors.push({ tick, x: out[i] }));
    if (events[events.length - 1] < end) anchors.push({ tick: end, x: right });
    return anchors;
  }

  // 缩放后可塞下：保持 tick 线性均分（rawTickToX），不重排。
  return null;
}
