// 六线谱渲染（TabView v0.1）：弦线、品数字、技巧记号、和弦行、和弦指法图
// 所有颜色来自 THEMES；几何来自 layoutTab，本文件不重新排版。

import { diagramMetrics, diagramWidth } from './chord-library.js';
import { resolveChordEntry } from './chord-resolve.js';
import { renderChordDiagram } from './chord-diagram.js';
import { degreeForChord } from './chord-degree.js';
import { locateTick } from './tab-timeline.js';
import { beatGroupIndexForTick } from './tab-layout.js';
import { TECH_ROW, techMarksForMeasure } from './tab-tech-row.js';
import { stringLabelsForTuning } from './tuning.js';

const FONT = "Inter, 'Helvetica Neue', Arial, sans-serif";

const THEMES = {
  light: {
    surface: '#ffffff',
    chord: '#1f2328',
    lyric: '#3f4550',
    staffLine: '#4b525c',
    stringLabel: '#8a909c',
    fret: '#1f2328',
    modifier: '#5a626d',
    barline: '#2b3037',
    muted: '#6b7280',
    accent: '#c8562a',
    diagramLine: '#4b525c',
    diagramDot: '#1f2328',
    diagramMark: '#8a909c',
    diagramLabel: '#6b7280'
  },
  dark: {
    /* 2026-12-21 定稿（第二轮）：深色保持「暖黑纸」#1B1814，但墨色回到色板同色相（暖金 H30–35°），
       不用中性灰（中性灰是色板外的第二种彩度，与暖金体系观感脱节），也不回退旧暖米墨——
       旧墨的谱线只有 2.25:1，低于图形 3:1 底线。做法：沿用暖色相，亮度按对比度重定。
       主墨 #E6DED3 与纸 13.27:1（接近用户目标 13.2）；梯度沿亮度递减：
       小节线 10.3 > 歌词 8.7 > 修饰/和弦图标签 7.2 > 和弦图记号 6.7 > 谱线 5.5 > 弦标 4.7 > 弱化 4.6。
       accent 保留 #F2C26E 暖金，与播放页动态播放头 var(--playhead)=var(--accent) 同源。
       surface 与 layout.css --score-paper 同源，viewer 同步，窗口化缝隙不露色。 */
    surface: '#1B1814',
    chord: '#E6DED3',
    lyric: '#C3B4A2',
    staffLine: '#A08D79',
    stringLabel: '#93806C',
    fret: '#E6DED3',
    modifier: '#B4A28E',
    barline: '#D0C4B3',
    muted: '#8D7F71',
    accent: '#F2C26E',
    diagramLine: '#A08D79',
    diagramDot: '#E6DED3',
    diagramMark: '#AE9D89',
    diagramLabel: '#B4A28E'
  }
};

const DEFAULT_STRING_LABELS = { 1: 'e', 2: 'B', 3: 'G', 4: 'D', 5: 'A', 6: 'E' };

export function renderTabSVG(score, layout, options = {}) {
  const color = THEMES[options.theme || 'light'];
  const metrics = layout.metrics;
  const width = layout.width;
  const systems = Array.isArray(options.systems) ? options.systems : layout.systems;
  const height = Number.isFinite(options.height) ? options.height : layout.height;
  const offsetY = Number.isFinite(options.offsetY) ? options.offsetY : 0;
  const out = [];
  const tieYOffset = Number.isFinite(options.tieYOffset) ? options.tieYOffset : 5;

  // 渲染阶段的 Warning 不混进 parser 的 issues；页面把两者合并展示。
  layout.issues = [];

  const isPair = Boolean(layout.pair && Array.isArray(layout.lanes) && layout.lanes.length > 1);
  const tieTargets = isPair ? null : collectTieTargets(score, layout);
  const stringLabels = isPair
    ? null
    : stringLabelsForTuning(score?.tracks?.[layout.trackIndex ?? 0]?.tuning?.strings);

  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${round(width)}" height="${round(height)}" viewBox="0 0 ${round(width)} ${round(height)}">`);
  out.push(`<rect x="0" y="0" width="${round(width)}" height="${round(height)}" fill="${color.surface}"/>`);
  // B5-a：窗口只渲染可见 system，用一层 g 把绝对坐标平移到窗口坐标。
  // 全量导出保持原输出，不额外包 g（黄金快照依赖这个形状）。
  const windowed = Array.isArray(options.systems) || offsetY !== 0;
  if (windowed) out.push(`<g${offsetY ? ` transform="translate(0,${-round(offsetY)})"` : ''}>`);

  if (isPair && systems.some((system) => system.pairIndex === 0)) {
    drawPairHeader(out, layout, color, options);
  }

  if (options.loopRange) drawLoopHighlights(out, systems, options.loopRange, color);

  if (isPair) {
    for (const lane of layout.lanes) {
      const laneLayout = lane.layout;
      const laneSystems = systems.filter((system) => system.laneIndex === lane.index);
      if (!laneSystems.length) continue;
      const laneTargets = collectTieTargets(score, laneLayout);
      const laneLabels = stringLabelsForTuning(score?.tracks?.[lane.trackIndex]?.tuning?.strings);
      for (const system of laneSystems) {
        drawPairLaneBadge(out, system, lane, color);
        drawTuningLabel(out, system, laneLayout, color);
        drawStaffLines(out, system, laneLayout, color);
        drawStringLabels(out, system, laneLayout, color, laneLabels);
        drawBarlines(out, system, color);
        drawRepeatMarks(out, system, color);
        drawNavigationMarks(out, system, color);
        drawMeasureNumbers(out, system, color);
        drawTimeSignatureChanges(out, system, color);
        drawRests(out, system, laneLayout, color);
        drawRhythmStems(out, system, laneLayout, color, laneTargets);
        const anchors = drawChordDiagrams(out, system, laneLayout, color);
        drawChords(out, system, laneLayout, color, anchors, {
          showDegrees: Boolean(options.showDegrees),
          keySignature: score.metadata.key_signature
        });
        drawNotes(out, system, laneLayout, color, laneTargets);
        drawStrumArrows(out, system, laneLayout, color, laneTargets);
        drawTuplets(out, system, laneLayout, color);
        drawPalmMutes(out, system, laneLayout, color);
        drawLyrics(out, system, laneLayout, color);
      }
      for (const system of laneSystems) {
        drawTieTargetNotes(out, system, laneLayout, color, laneTargets);
      }
      drawTies(out, score, laneLayout, color, { tieYOffset, systems: laneSystems });
    }
  } else {
    for (const system of systems) {
      drawTuningLabel(out, system, layout, color);
      drawStaffLines(out, system, layout, color);
      drawStringLabels(out, system, layout, color, stringLabels);
      drawBarlines(out, system, color);
      drawRepeatMarks(out, system, color);
      drawNavigationMarks(out, system, color);
      drawMeasureNumbers(out, system, color);
      drawTimeSignatureChanges(out, system, color);
      drawRests(out, system, layout, color);
      drawRhythmStems(out, system, layout, color, tieTargets);
      const anchors = drawChordDiagrams(out, system, layout, color);
      drawChords(out, system, layout, color, anchors, {
        showDegrees: Boolean(options.showDegrees),
        keySignature: score.metadata.key_signature
      });
      drawNotes(out, system, layout, color, tieTargets);
      drawStrumArrows(out, system, layout, color, tieTargets);
      drawTuplets(out, system, layout, color);
      drawPalmMutes(out, system, layout, color);
      drawLyrics(out, system, layout, color);
    }

    // 跨系统 tie 的目标音必须晚于所有系统的底色/弦线绘制，
    // 否则会被目标系统的白底盖住（源系统先渲染、目标系统后渲染）。
    for (const system of systems) {
      drawTieTargetNotes(out, system, layout, color, tieTargets);
    }

    drawTies(out, score, layout, color, { tieYOffset, systems });
  }

  if (options.playheadTick !== null && options.playheadTick !== undefined) {
    drawPlayhead(out, score, layout, color, options.playheadTick);
  }

  if (windowed) out.push('</g>');
  out.push('</svg>');
  return out.join('\n');
}

function drawLoopHighlights(out, systems, range, color) {
  const start = Math.max(1, Math.round(Number(range.start) || 1));
  const end = Math.max(start, Math.round(Number(range.end) || start));
  for (const system of systems) {
    for (const box of system.measures) {
      const bar = (box.index ?? 0) + 1;
      if (bar < start || bar > end) continue;
      out.push(`<rect class="loop-highlight" data-loop-highlight="${bar}" x="${round(box.x)}" y="${round(system.y)}" width="${round(box.width)}" height="${round(system.height)}" fill="${color.accent}" fill-opacity="0.075" stroke="${color.accent}" stroke-opacity="0.32" stroke-width="1" pointer-events="none"/>`);
    }
  }
}

function drawPairHeader(out, layout, color, options) {
  const header = layout.pairHeader;
  if (!header) return;
  const mute = Array.isArray(options.pairMute) ? options.pairMute : [];
  const solo = Array.isArray(options.pairSolo) ? options.pairSolo : [];
  // A 轨头固定在页面顶部；B 轨头紧贴 A 谱表下方、B 谱表上方，而不是两行都堆在页顶。
  const firstB = (layout.systems || []).find((system) => system.laneIndex === 1 && system.pairIndex === 0);
  const tops = header.rows.map((row, index) => (
    index === 0 || !firstB
      ? header.padTop + index * header.rowBlock
      : firstB.y - header.rowBlock
  ));
  out.push(`<g class="pair-header" data-pair-header="1">`);
  header.rows.forEach((row, index) => {
    const top = tops[index];
    const center = top + header.rowHeight / 2;
    const isMuted = Boolean(mute[row.trackIndex]);
    const isSolo = Boolean(solo[row.trackIndex]);
    out.push(`<g class="pair-track-head" data-pair-track-head="${row.trackIndex}" data-pair-lane="${row.lane}">`);
    out.push(`<rect x="0" y="${round(top)}" width="${round(layout.width)}" height="${header.rowHeight}" fill="${color.surface}" fill-opacity="0.94"/>`);
    if (index > 0) {
      out.push(`<line x1="0" y1="${round(top)}" x2="${round(layout.width)}" y2="${round(top)}" stroke="${color.staffLine}" stroke-opacity="0.18" stroke-width="0.8"/>`);
    }
    out.push(`<circle cx="13" cy="${round(center)}" r="8.5" fill="${row.lane === 'A' ? color.accent : color.barline}" fill-opacity="0.9"/>`);
    out.push(text(13, center + 0.4, row.lane, {
      size: 9,
      weight: 700,
      fill: color.surface,
      anchor: 'middle'
    }));
    out.push(text(27, center - 5.6, `${row.lane} · ${row.name}`, {
      size: 11,
      weight: 600,
      fill: color.fret,
      anchor: 'start',
      className: 'pair-track-name'
    }));
    out.push(text(27, center + 7.2, `${row.capoLabel} · ${row.tuning}`, {
      size: 9,
      weight: 500,
      fill: color.muted,
      anchor: 'start',
      className: 'pair-track-meta'
    }));
    drawPairStateMarks(out, layout.width, center, row.trackIndex, isMuted, isSolo, color);
    out.push('</g>');
  });
  out.push('</g>');
}

// M20：谱面只保留不可点的 M/S 状态字，不再绘制胶囊与触控区。
function drawPairStateMarks(out, width, center, trackIndex, isMuted, isSolo, color) {
  const labels = [];
  if (isMuted) labels.push('M');
  if (isSolo) labels.push('S');
  if (!labels.length) return;
  out.push(`<g class="pair-track-state" data-pair-state-track="${trackIndex}" data-muted="${isMuted ? '1' : '0'}" data-solo="${isSolo ? '1' : '0'}">`);
  labels.forEach((label, index) => {
    const x = width - 10 - (labels.length - 1 - index) * 13;
    out.push(text(x, center + 3.4, label, {
      size: 9,
      weight: 700,
      fill: label === 'S' ? color.accent : color.muted,
      anchor: 'end',
      className: 'pair-track-state-label'
    }));
  });
  out.push('</g>');
}

function drawPairLaneBadge(out, system, lane, color) {
  out.push(text(4, system.staffTop + 5, lane.lane, {
    size: 8,
    weight: 700,
    fill: color.stringLabel,
    anchor: 'start',
    className: 'pair-lane-badge'
  }));
}

function drawStaffLines(out, system, layout, color) {  for (const k of system.strings) {
    const y = system.stringY[k];
    out.push(`<line x1="${round(system.x0)}" y1="${round(y)}" x2="${round(system.x1)}" y2="${round(y)}" stroke="${color.staffLine}" stroke-width="1"/>`);
  }
}

function drawTuningLabel(out, system, layout, color) {
  const label = layout.metrics?.tuningLabel;
  if (!label) return;
  // 只在每轨第一行标一次；后续行由 layout 把这一行高度收掉，这里也不再画
  if (system.tuningRowHeight !== undefined && !(system.tuningRowHeight > 0)) return;
  out.push(text(system.x0, system.tuningTop + 10, label, {
    size: 9,
    weight: 600,
    fill: color.stringLabel,
    anchor: 'start'
  }));
}

function drawStringLabels(out, system, layout, color, stringLabels = DEFAULT_STRING_LABELS) {
  if (!layout.labelWidth) return;
  for (const k of system.strings) {
    out.push(text(system.x0 - 4, system.stringY[k], stringLabels[k] || DEFAULT_STRING_LABELS[k], {
      size: layout.metrics.labelFontSize,
      weight: 500,
      fill: color.stringLabel,
      anchor: 'end'
    }));
  }
}

function drawBarlines(out, system, color) {
  // 小节线与六线谱同高：从第 1 弦线到第 6 弦线，不向和弦行或谱体下方出头
  const yTop = system.staffTop;
  const yBottom = system.stringY[6];
  system.measures.forEach((box, i) => {
    if (segStart(box) > 0) {
      // 小节被拆行：段首画一条细的续行线，提示这里不是真正的小节线
      out.push(`<line x1="${round(box.x)}" y1="${round(yTop)}" x2="${round(box.x)}" y2="${round(yBottom)}" stroke="${color.barline}" stroke-width="0.8"/>`);
      return;
    }
    const w = i === 0 ? 1.5 : 1;
    out.push(`<line x1="${round(box.x)}" y1="${round(yTop)}" x2="${round(box.x)}" y2="${round(yBottom)}" stroke="${color.barline}" stroke-width="${w}"/>`);
  });
  const lastBox = system.measures[system.measures.length - 1];
  const endW = lastBox && segEnd(lastBox) >= lastBox.capacity - 0.01 ? 1.5 : 0.8;
  out.push(`<line x1="${round(system.x1)}" y1="${round(yTop)}" x2="${round(system.x1)}" y2="${round(yBottom)}" stroke="${color.barline}" stroke-width="${endW}"/>`);
}

// 反复小节线与房子：只画谱面上的标记，播放顺序由 play-plan 负责。
function drawRepeatMarks(out, system, color) {
  const yTop = system.staffTop;
  const yBottom = system.stringY[6];
  const gap = Math.abs((system.stringY[3] || 0) - (system.stringY[4] || 0)) || 14;
  const mid = ((system.stringY[3] || 0) + (system.stringY[4] || 0)) / 2;

  system.measures.forEach((box, i) => {
    const measure = box.measure || {};
    if (measure.repeat_start && segStart(box) <= 0.01) {
      drawRepeatDotPair(out, box.x + 7, mid, gap, color);
      out.push(`<line x1="${round(box.x)}" y1="${round(yTop)}" x2="${round(box.x)}" y2="${round(yBottom)}" stroke="${color.barline}" stroke-width="2.2"/>`);
      out.push(`<line x1="${round(box.x + 4)}" y1="${round(yTop)}" x2="${round(box.x + 4)}" y2="${round(yBottom)}" stroke="${color.barline}" stroke-width="0.8"/>`);
    }
    if (measure.repeat_end && segEnd(box) >= (box.capacity || 0) - 0.01) {
      const x = box.x + box.width;
      drawRepeatDotPair(out, x - 7, mid, gap, color);
      out.push(`<line x1="${round(x)}" y1="${round(yTop)}" x2="${round(x)}" y2="${round(yBottom)}" stroke="${color.barline}" stroke-width="2.2"/>`);
      out.push(`<line x1="${round(x - 4)}" y1="${round(yTop)}" x2="${round(x - 4)}" y2="${round(yBottom)}" stroke="${color.barline}" stroke-width="0.8"/>`);
      drawRepeatCount(out, measure, x, system, color);
    }
  });
  drawEndingBrackets(out, system, color);
}

// 反复次数写在反复结束线右侧上方；右对齐向左展开，不压下一小节序号。
function drawRepeatCount(out, measure, x, system, color) {
  const count = Number.parseInt(measure?.repeat_count, 10);
  if (!Number.isFinite(count) || count <= 1) return;
  out.push(text(x - 2, system.staffTop - 6, `x${count}`, {
    size: 8.5,
    weight: 600,
    fill: color.accent,
    anchor: 'end',
    className: 'repeat-count'
  }));
}

function drawRepeatDotPair(out, x, mid, gap, color) {
  const dy = gap * 0.28;
  for (const y of [mid - dy, mid + dy]) {
    out.push(`<circle cx="${round(x)}" cy="${round(y)}" r="1.5" fill="${color.barline}"/>`);
  }
}

// 结尾括号按整组画：第一小节到最后一小节共用一条顶线，组尾再落下两个短竖线。
// 跨行时每行只画当前段；真正起点画左竖线与编号，真正终点画右竖线。
function drawEndingBrackets(out, system, color) {
  const y = system.staffTop - 12;
  const seen = new Set();
  const boxes = system.measures;
  for (let i = 0; i < boxes.length; i += 1) {
    const first = boxes[i];
    const measure = first.measure || {};
    if (!measure.ending) continue;
    const start = Number.isInteger(measure.ending_start) ? measure.ending_start : measure.index;
    if (!Number.isInteger(start) || seen.has(start)) continue;
    const end = Number.isInteger(measure.ending_end) ? measure.ending_end : measure.index;
    const segment = [];
    for (let j = i; j < boxes.length; j += 1) {
      const boxMeasure = boxes[j].measure || {};
      const boxStart = Number.isInteger(boxMeasure.ending_start) ? boxMeasure.ending_start : boxMeasure.index;
      if (!boxMeasure.ending || boxStart !== start) break;
      segment.push(boxes[j]);
    }
    if (!segment.length) continue;
    seen.add(start);
    const last = segment[segment.length - 1];
    const leftOpen = !(measure.index === start && segStart(first) <= 0.01);
    const rightOpen = !(last.measure?.index === end && segEnd(last) >= (last.capacity || 0) - 0.01);
    const x1 = first.x + 4;
    const x2 = last.x + last.width - 4;
    const parts = [`M ${round(x1)} ${round(y)} L ${round(x2)} ${round(y)}`];
    if (!leftOpen) parts.push(`M ${round(x1)} ${round(y)} L ${round(x1)} ${round(y + 4)}`);
    if (!rightOpen) parts.push(`M ${round(x2)} ${round(y)} L ${round(x2)} ${round(y + 4)}`);
    out.push(`<path class="ending-bracket" d="${parts.join(' ')}" fill="none" stroke="${color.barline}" stroke-width="0.9"/>`);
    if (!leftOpen) {
      const number = measureNumberLabel(first);
      const labelX = number == null
        ? x1 + 3
        : measureNumberX(first) + measureNumberWidth(number) + 4;
      out.push(text(labelX, y - 8, `${measure.ending_label || measure.ending}.`, {
        size: 9,
        weight: 600,
        fill: color.barline,
        anchor: 'start',
        className: 'ending-label'
      }));
    }
  }
}


const NAV_MARK_LABELS = {
  segno: 'Segno',
  segno_segno: 'Segno Ⅱ',
  coda: 'Coda',
  double_coda: 'Coda Ⅱ',
  fine: 'Fine',
  da_capo: 'D.C.',
  da_segno: 'D.S.',
  da_segno_segno: 'D.S.S.',
  da_coda: '→Coda',
  da_double_coda: '→Coda Ⅱ'
};

// 导航记号单独占一行，避免和反复房子、小节号、和弦图抢位置。
function drawNavigationMarks(out, system, color) {
  if (!system.measures.some((box) => box.measure?.navigation)) return;
  const y = system.navTop + 10;
  for (const box of system.measures) {
    if (segStart(box) > 0.01) continue;
    const nav = box.measure?.navigation;
    if (!nav) continue;
    const parts = [];
    if (nav.target === 'coda' && nav.to_coda) parts.push('To Coda');
    else if (nav.target) parts.push(NAV_MARK_LABELS[nav.target] || nav.target);
    if (nav.jump) parts.push(NAV_MARK_LABELS[nav.jump] || nav.jump);
    if (!parts.length) continue;
    const label = parts.join('·');
    const kind = [nav.target ? `target-${nav.target}` : '', nav.jump ? `jump-${nav.jump}` : ''].filter(Boolean).join(' ');
    out.push(`<text class="navigation-mark" data-measure="${(box.index ?? 0) + 1}" data-nav="${kind}" x="${round(box.x + 2)}" y="${round(y)}" font-family="${FONT}" font-size="8.5" font-weight="700" fill="${color.accent}" text-anchor="start" dominant-baseline="middle">${label}</text>`);
  }
}

// 小节号：每个小节起始处标在谱体上方，拆行后的续段沿用同一编号。
// 结尾房子的小节也要保留编号；房子数字从编号右侧起排，避免同槽覆盖。
function drawMeasureNumbers(out, system, color) {
  for (const box of system.measures) {
    const number = measureNumberLabel(box);
    if (number == null) continue;
    out.push(text(measureNumberX(box), system.staffTop - 6, String(number), {
      size: 8.5,
      weight: 600,
      fill: color.stringLabel,
      anchor: 'start'
    }));
  }
}

// 结尾房子左侧有竖向短钩；编号右移，避开短钩后再排房子数字。
function measureNumberX(box) {
  return box.x + (box.measure?.ending ? 12 : 2);
}

function measureNumberLabel(box) {
  return box.measureNumber ?? (box.measure?.is_pickup ? null : (box.index ?? 0) + 1);
}

function measureNumberWidth(number) {
  return String(number).length * 5.2;
}

// 曲中变拍号：只在小节起点标注新拍号，避免每行重复。
function drawTimeSignatureChanges(out, system, color) {
  for (const box of system.measures) {
    if (!box.timeSignatureChanged || box.tickStart !== 0) continue;
    const ts = box.timeSignature;
    if (!ts) continue;
    const label = `${ts.numerator}/${ts.denominator}`;
    const number = measureNumberLabel(box);
    const x = Math.max(
      box.x + 18,
      measureNumberX(box) + (number == null ? 0 : measureNumberWidth(number) + 4)
    );
    const y = system.staffTop - 6;
    out.push(`<text class="time-signature-change" data-measure="${(box.index ?? 0) + 1}" x="${round(x)}" y="${round(y)}" font-family="${FONT}" font-size="9" font-weight="700" fill="${color.accent}" text-anchor="start" dominant-baseline="middle">${label}</text>`);
  }
}

function drawChordDiagrams(out, system, layout, color) {
  const anchors = new Map();
  const metrics = layout.metrics;
  if (!metrics.showChordDiagrams) return anchors;
  const m = diagramMetrics(metrics.diagramScale);
  let lastRight = system.x0 - m.width;

  for (const box of system.measures) {
    for (const span of box.measure.chords) {
      if (span.start_tick >= segEnd(box) || span.end_tick <= segStart(box)) continue;
      const entry = resolveChordEntry(span.name, { diagram: span.diagram });
      if (!entry) continue; // 手工和生成都查不到：只画和弦名，不画空框
      const dw = diagramWidth(entry, metrics.diagramScale);
      const sx = layout.tickToX(box, span.start_tick);
      // 指法图中心线对齐该和弦起始拍（与首拍符干/品数字同一竖线）
      let x = sx - dw / 2;
      if (x < box.x + 2) x = box.x + 2;
      if (x < lastRight + 4) continue; // 与上一个和弦图重叠就不画
      if (x + dw > box.x + box.width + 10) continue; // 放不下就不画，避免压邻和弦
      renderChordDiagram(out, entry, x, system.diagramTop, {
        scale: metrics.diagramScale,
        color
      });
      anchors.set(`${box.index}:${span.start_tick}`, { x, width: dw });
      lastRight = x + dw;
    }
  }
  return anchors;
}

function drawChords(out, system, layout, color, anchors = new Map(), options = {}) {
  const metrics = layout.metrics;
  for (const box of system.measures) {
    for (const span of box.measure.chords) {
      if (span.start_tick >= segEnd(box) || span.end_tick <= segStart(box)) continue;
      const label = options.showDegrees
        ? degreeForChord(span.name, options.keySignature) || span.name
        : span.name;
      const sx = layout.tickToX(box, span.start_tick);
      const ex = layout.tickToX(box, span.end_tick);
      const anchor = anchors.get(`${box.index}:${span.start_tick}`);
      if (anchor) {
        // 指法图在上方时，和弦名居中于图下，形成一组
        out.push(text(anchor.x + anchor.width / 2, system.chordTop + 16, label, {
          size: metrics.chordFontSize,
          weight: metrics.chordFontWeight,
          fill: color.chord,
          anchor: 'middle'
        }));
        continue;
      }
      const approx = label.length * metrics.chordFontSize * 0.62;
      const overflow = approx > (ex - sx) + 8;
      const x = overflow ? (sx + ex) / 2 : sx + 4;
      out.push(text(x, system.chordTop + 14, label, {
        size: metrics.chordFontSize,
        weight: metrics.chordFontWeight,
        fill: color.chord,
        anchor: overflow ? 'middle' : 'start'
      }));
    }
  }
}

// 扫弦：竖线决定几何，箭头只挂在端头。
// 竖线下端 = 最低音所在弦线 + gap/2，上端 = 最高音所在弦线 - gap/2；
// 单音时上下各多出半个线距，线不因箭头缩短。
// 下扫从低弦到高弦（页面向上），箭头在上端朝上；上扫反之，箭头在下端朝下。
function drawStrumArrows(out, system, layout, color, tieTargets = []) {
  const metrics = layout.metrics;
  if (!metrics.hasStrum) return;
  // W3：箭头规格全行统一，重音只影响语义不影响粗细
  // 窄画布整小节缩比例时（box.fontScale），箭头跟着等比缩，保持与数字的相对关系
  const BASE_HEAD_H = 8;
  const BASE_HEAD_W = 7;
  const BASE_STEM_W = 1.2;
  const gap = Number(metrics.stringGap) || Math.abs(system.stringY[2] - system.stringY[1]);
  const halfGap = gap / 2;

  for (const box of system.measures) {
    const arrowScale = box.fontScale || 1;
    const headH = BASE_HEAD_H * arrowScale;
    const headW = BASE_HEAD_W * arrowScale;
    const stemW = BASE_STEM_W * Math.max(0.85, arrowScale);
    const strums = box.measure.items
      .filter((item) => Object.keys(item.kind)[0] === 'strum' && inSegment(box, item.tick))
      .sort((a, b) => a.tick - b.tick);
    for (const item of strums) {
      const data = item.kind.strum;
      const { highString, lowString } = strumSpanStrings(box, item, tieTargets);
      // 起止严格由实际发声弦决定，绝不铺满六线
      const spanTop = highString;
      const spanBottom = lowString;
      const yTop = system.stringY[spanTop] ?? system.stringY[1];
      const yBottom = system.stringY[spanBottom] ?? system.stringY[6];
      // 单弦上下各多出 3/4 弦距，多弦贴到弦线外半线距
      const spanPad = spanTop === spanBottom ? gap * 0.75 : halfGap;
      const lineTop = yTop - spanPad;
      const lineBottom = yBottom + spanPad;

      // 轴线贴在「自己这一列」数字左侧 2dp：列中心 −（数字半宽 + 2 + 头半宽）
      // 密集 16 分列距只有 13dp 时，退到相邻两列的中间，避免箭头贴到左边那一列
      const widest = widestLabelAtTick(box, item.tick, metrics);
      const arrowScale = box.fontScale || 1;
      const fontSize = (widest > 1 ? metrics.twoDigitFontSize : metrics.fretFontSize) * arrowScale;
      const halfLabel = (fontSize || 12) * 0.34 + 1.5;
      const columnX = attackX(box, item.tick, layout);
      // 箭头落在「本列数字右边缘」与「下一列数字左边缘」之间的中点：
      // 列距不等（16 分与 8 分混排）时，按最近列距算一半会偏向左边那一列。
      const nextX = nextColumnX(box, item.tick, columnX, layout);
      const prevX = prevColumnX(box, item.tick, columnX, layout);
      const halfNext = (metrics.fretFontSize || 12) * arrowScale * 0.34 + 1.5;
      const clearOwn = halfLabel + 1.5 + headW / 2;
      // 上界要同时避开右侧一列和左侧一列的数字：落在左列数字底色上，
      // 竖线会被那块白底吃掉，只剩箭头（四分音符那一列最容易中招）。
      const upperRight = nextX ? nextX - columnX - halfNext - headW / 2 - 1 : Infinity;
      const upperLeft = prevX ? columnX - prevX - halfNext - headW / 2 - 1 : Infinity;
      const upper = Math.min(upperRight, upperLeft);
      const mid = nextX ? ((nextX - columnX) - halfLabel - halfNext) / 2 + halfLabel : halfLabel + 2.4;
      // 落点：优先落在两列之间的中点，但绝不越过「本列数字左侧」太多，也绝不压到左邻列的数字。
      // 列距只有 10dp 时中点会让位给左邻列（曾出现第二列箭头画到第一列音符上），
      // 这时退到紧贴本列左侧 2.5dp。
      const offsetCap = Math.min(upper, clearOwn + 1.5);
      const offset = Math.max(2.5, Math.min(mid, offsetCap));
      const numberInset = box.measureNumber
        ? String(box.measureNumber).length * (metrics.measureNumberFontSize || 10) * 0.6 + 8
        : 2;
      const x = Math.max(box.x + numberInset, columnX - offset);

      const down = data.direction === 'Down';
      // 记下这一列的箭头轴线，技术行据此避让，避免 sl. 蹭到箭头尖
      if (!system.strumX) system.strumX = new Map();
      system.strumX.set(item.tick, x);
      const baseY = down ? lineTop : lineBottom;
      const apexY = down ? lineTop - headH : lineBottom + headH;

      if (data.technique === 'arpeggio') {
        const amp = 2.2;
        const steps = 6;
        let d = `M ${round(x)} ${round(lineTop)}`;
        for (let i = 1; i <= steps; i += 1) {
          const yy = lineTop + (lineBottom - lineTop) * (i / steps);
          const xx = x + (i % 2 ? amp : -amp);
          d += ` L ${round(xx)} ${round(yy)}`;
        }
        out.push(`<path class="arpeggio-arrow${data.accent ? ' strum-accent' : ''}" d="${d}" fill="none" stroke="${color.barline}" stroke-width="${stemW}" stroke-linejoin="round"/>`);
        out.push(`<path class="arpeggio-head" d="M ${round(x)} ${round(apexY)} L ${round(x - headW / 2)} ${round(baseY)} L ${round(x + headW / 2)} ${round(baseY)} Z" fill="${color.barline}"/>`);
      } else {
        out.push(`<line class="strum-arrow${data.accent ? ' strum-accent' : ''}" x1="${round(x)}" y1="${round(lineTop)}" x2="${round(x)}" y2="${round(lineBottom)}" stroke="${color.barline}" stroke-width="${stemW}"/>`);
        out.push(`<path class="strum-head" d="M ${round(x)} ${round(apexY)} L ${round(x - headW / 2)} ${round(baseY)} L ${round(x + headW / 2)} ${round(baseY)} Z" fill="${color.barline}"/>`);
      }
    }
  }
}

// 右侧最近一列的 x（没有更右的列时返回 null），供箭头定位用
function nextColumnX(box, tick, columnX, layout) {
  let next = null;
  for (const other of box.measure.items || []) {
    const name = Object.keys(other.kind || {})[0];
    if (name !== 'note' && name !== 'pluck' && name !== 'strum') continue;
    if (other.tick === tick) continue;
    const x = layout.tickToX(box, other.tick);
    if (x > columnX + 0.5 && (next === null || x < next)) next = x;
  }
  return next;
}

// 左侧最近一列的 x（没有更左的列时返回 null）
function prevColumnX(box, tick, columnX, layout) {
  let prev = null;
  for (const other of box.measure.items || []) {
    const name = Object.keys(other.kind || {})[0];
    if (name !== 'note' && name !== 'pluck' && name !== 'strum') continue;
    if (other.tick === tick) continue;
    const x = layout.tickToX(box, other.tick);
    if (x < columnX - 0.5 && (prev === null || x > prev)) prev = x;
  }
  return prev;
}

// 与左右相邻发音列的最近距离，用来判断这一列能给出多少横向空间
function columnPitchAt(box, tick, columnX, layout) {
  let pitch = Infinity;
  for (const other of box.measure.items || []) {
    const name = Object.keys(other.kind || {})[0];
    if (name !== 'note' && name !== 'pluck' && name !== 'strum') continue;
    if (other.tick === tick) continue;
    const dx = Math.abs(layout.tickToX(box, other.tick) - columnX);
    if (dx > 0.5 && dx < pitch) pitch = dx;
  }
  return Number.isFinite(pitch) ? pitch : 16;
}

// 箭头起止弦：以该拍实际发声音符为准，缺省才退回谱面记录的 strings
function strumSpanStrings(box, item, tieTargets) {
  const data = item.kind.strum;
  const strings = new Set();
  for (const other of box.measure.items) {
    const name = Object.keys(other.kind)[0];
    if (name !== 'note' && name !== 'pluck') continue;
    if (other.tick !== item.tick) continue;
    const stringNo = soundingString(other);
    if (stringNo) strings.add(stringNo);
  }
  for (const target of tieTargets) {
    if (target.measureIndex === box.index && target.tick === item.tick && target.string) {
      strings.add(target.string);
    }
  }
  if (strings.size) {
    return { highString: Math.min(...strings), lowString: Math.max(...strings) };
  }
  const fallback = strumStringsForRender(box, item, tieTargets);
  const from = Number(fallback.from ?? 6);
  const to = Number(fallback.to ?? 1);
  return { highString: Math.min(from, to), lowString: Math.max(from, to) };
}

function strumStringsForRender(box, item, tieTargets) {
  const data = item.kind.strum;
  const targets = tieTargets.filter((target) => target.measureIndex === box.index && target.tick === item.tick);
  if (!targets.length) return data.strings || { from: 6, to: 1 };

  const strings = new Set(targets.map((target) => target.string));
  for (const other of box.measure.items) {
    const name = Object.keys(other.kind)[0];
    if (name !== 'note' && name !== 'pluck') continue;
    if (other.tick !== item.tick) continue;
    const stringNo = soundingString(other);
    if (stringNo) strings.add(stringNo);
  }
  if (!strings.size) return data.strings;

  const low = Math.max(...strings);
  const high = Math.min(...strings);
  return data.direction === 'Up' ? { from: high, to: low } : { from: low, to: high };
}

function widestLabelAtTick(box, tick, metrics) {
  let widest = 1;
  for (const item of box.measure.items) {
    const name = Object.keys(item.kind)[0];
    if (name !== 'note' && name !== 'pluck') continue;
    if (item.tick !== tick) continue;
    const body = item.kind[name];
    const isMuted = Boolean(body.fret?.muted) || (name === 'pluck' && body.fret == null);
    const label = isMuted ? 'x' : String(body.fret?.fret ?? '');
    if (label.length > widest) widest = label.length;
  }
  return widest;
}

// 节奏符干层（T2b）：谱体下方用符干 + 符梁表示发声点与时值，对齐 band score 惯例
function drawRhythmStems(out, system, layout, color, tieTargets = []) {
  const metrics = layout.metrics;
  const stemTop = system.stringY[6] + metrics.rhythmStemGap;
  const stemBottom = stemTop + metrics.rhythmStemLength;

  for (const box of system.measures) {
    const attacks = collectAttacks(box, tieTargets);
    for (const attack of attacks) {
      const x = attackX(box, attack.tick, layout);
      // 全音符（4 拍及以上）不画符干，否则看着像四分音符
      if (!isWholeNoteAttack(attack, box)) {
        out.push(`<line class="rhythm-stem" x1="${round(x)}" y1="${round(stemTop)}" x2="${round(x)}" y2="${round(stemBottom)}" stroke="${color.barline}" stroke-width="1.2"/>`);
      }
      if (attack.dots > 0) drawDottedMark(out, x, stemBottom, attack.dots, attack.beams, metrics, color);
    }
    const restTicks = collectRestTicks(box);
    for (const group of groupBeamAttacks(box, attacks, restTicks)) {
      const xs = group.map((attack) => attackX(box, attack.tick, layout));
      if (group.length === 1) {
        drawBeamFlags(out, group[0], xs[0], stemBottom, metrics, color);
        continue;
      }
      drawBeamGroup(out, group, xs, stemBottom, metrics, color);
    }
  }
}

// 一个拍组内的符杠：主梁整段一根（不再逐对拼接，消除接缝），
// 次级梁只在相邻两音都够层时连过去，组首 / 组尾用短梁收口。
// 全音符：整小节只有这一个发声点、且时值铺满小节。符干要去掉，否则看着像四分音符。
// 文本谱里 `-` 续音也会把 duration 拉到满小节，所以必须同时限定「本小节只有一个发声点」。
function isWholeNoteAttack(attack, box) {
  const ticks = Math.max(Number(attack?.duration) || 0, Number(attack?.notated) || 0);
  const capacity = Number(box?.capacity) || 0;
  if (!capacity || ticks < capacity) return false;
  const columns = new Set((box?.measure?.items || []).map((item) => item.tick));
  return columns.size <= 1;
}
function drawBeamGroup(out, group, xs, stemBottom, metrics, color) {
  const thickness = metrics.rhythmBeamThickness;
  const step = thickness + metrics.rhythmBeamGap;
  const beamY = (level) => stemBottom - thickness - level * step;
  const left = Math.min(...xs);
  const right = Math.max(...xs);
  out.push(beamRect(left, right - left, beamY(0), thickness, color));

  const maxBeams = Math.max(...group.map((attack) => attack.beams));
  for (let level = 1; level < maxBeams; level += 1) {
    let i = 0;
    while (i < group.length) {
      if (group[i].beams <= level) {
        i += 1;
        continue;
      }
      // 连续够层的音连成一段，整段一根梁，避免逐对拼接的接缝
      let j = i;
      while (j + 1 < group.length && group[j + 1].beams > level) j += 1;
      if (j > i) {
        out.push(beamRect(xs[i], xs[j] - xs[i], beamY(level), thickness, color));
      } else {
        // 孤立的一层：向组内方向伸一截短梁
        const stub = beamStub(xs[i], group[i + 1] ? xs[i + 1] : xs[i - 1]);
        if (group[i + 1]) out.push(beamRect(xs[i], stub, beamY(level), thickness, color));
        else out.push(beamRect(xs[i] - stub, stub, beamY(level), thickness, color));
      }
      i = j + 1;
    }
  }
}

function beamRect(x, width, y, height, color) {
  return `<rect class="rhythm-beam" x="${round(x)}" y="${round(y)}" width="${round(Math.max(2, width))}" height="${height}" fill="${color.barline}"/>`;
}

// 短梁长度：间距的 45%，下限 5、上限 12，不越过邻音
function beamStub(fromX, toX) {
  const span = Math.abs((Number(toX) || fromX) - fromX);
  const length = Math.min(12, Math.max(5, span * 0.45));
  return Math.min(length, Math.max(3, span - 1));
}

// 附点：摆在符干右侧、自身梁 / 符尾的上方，和同组更高层的梁错开；双附点向右并排。
function drawDottedMark(out, x, stemBottom, dots, beams, metrics, color) {
  const thickness = metrics.rhythmBeamThickness;
  const step = thickness + metrics.rhythmBeamGap;
  const levels = Math.max(1, beams || 0);
  const cy = stemBottom - thickness - (levels - 1) * step - step * 0.55;
  const count = Math.max(1, Math.round(dots));
  for (let i = 0; i < count; i += 1) {
    out.push(`<circle class="dotted-mark" cx="${round(x + 4 + i * 3)}" cy="${round(cy)}" r="1.2" fill="${color.fret}"/>`);
  }
}

function drawBeamFlags(out, attack, x, stemBottom, metrics, color) {
  const step = metrics.rhythmBeamThickness + metrics.rhythmBeamGap;
  const flagWidth = Math.max(5, metrics.rhythmBeamThickness * 2.4);
  for (let level = 0; level < attack.beams; level += 1) {
    const y = stemBottom - metrics.rhythmBeamThickness - level * step;
    out.push(`<rect class="rhythm-flag" x="${round(x)}" y="${round(y)}" width="${round(flagWidth)}" height="${metrics.rhythmBeamThickness}" fill="${color.barline}"/>`);
  }
}

// 以拍组为界：组内连续发声点并成一组；四分及更长、休止、跨拍组一律断开。
// 例外：同一个三连音实例内的音即使跨拍组也连在一起。
function groupBeamAttacks(box, attacks, restTicks = []) {
  const groups = [];
  let current = [];
  let prevTick = null;
  let prevBeat = null;
  let prevTupletRun = null;
  const flush = () => {
    if (current.length) groups.push(current);
    current = [];
    prevTupletRun = null;
  };
  for (const attack of attacks) {
    if (attack.beams === 0) {
      flush();
      prevTick = attack.tick;
      prevBeat = null;
      continue;
    }
    const beat = beatGroupIndexForTick(box, attack.tick);
    const sameTuplet = attack.tupletRun != null && attack.tupletRun === prevTupletRun;
    const broken = !current.length
      || (!sameTuplet && beat !== prevBeat)
      || restTicks.some((tick) => tick > prevTick && tick < attack.tick);
    if (broken) flush();
    current.push(attack);
    prevTick = attack.tick;
    prevBeat = beat;
    prevTupletRun = attack.tupletRun;
  }
  flush();
  return groups;
}

function collectRestTicks(box) {
  const ticks = [];
  for (const item of box.measure.items) {
    if (Object.keys(item.kind || {})[0] !== 'rest') continue;
    if (!inSegment(box, item.tick)) continue;
    ticks.push(item.tick);
  }
  return ticks.sort((a, b) => a - b);
}

// 窗口内被音符 / 扫弦占用的弦集合（rest 选避让弦间用）
export function occupiedStrings(box, tick, windowTicks) {
  const strings = new Set();
  for (const item of box.measure.items || []) {
    const name = Object.keys(item.kind || {})[0];
    if (name !== 'note' && name !== 'pluck' && name !== 'strum') continue;
    if (Math.abs(item.tick - tick) > windowTicks) continue;
    const stringNo = item.kind[name]?.string;
    if (stringNo) strings.add(stringNo);
  }
  return strings;
}

// 选最空弦间：相邻两弦占用最少者；平分时退回中间弦间（D/A），避免 rest 靠边
export function restLaneY(system, strings) {
  const Y = system.stringY;
  const lanes = [1, 2, 3, 4, 5].map((gap) => ({
    gap,
    score: (strings.has(gap) ? 1 : 0) + (strings.has(gap + 1) ? 1 : 0),
    y: (Y[gap] + Y[gap + 1]) / 2
  }));
  lanes.sort((a, b) => a.score - b.score || Math.abs(a.gap - 3) - Math.abs(b.gap - 3));
  return lanes[0].y;
}
// 发声点：同一 tick 的多弦（和弦堆叠）合并成一根符干。
// 滑音 / 击弦 / 勾弦的目标音在音频上不重新拨弦，但在谱面上仍是一个有独立时值的音符，
// 必须保留符干；否则源音会被下一根符干推成“四分”，目标音则看起来没有时值。
function collectAttacks(box, tieTargets = []) {
  const sorted = [...box.measure.items].sort((a, b) => a.tick - b.tick);
  const byTick = new Map();
  const tieTargetTicks = new Set(
    tieTargets
      .filter((target) => target.measureIndex === box.index && inSegment(box, target.tick))
      .map((target) => target.tick)
  );

  const addAttack = (tick, duration = 0, dots = 0, tuplet = null, notated = 0) => {
    const prev = byTick.get(tick);
    if (!prev) {
      byTick.set(tick, { tick, duration: Number(duration) || 0, dots, tuplet: tuplet || null, notated: Number(notated) || 0 });
      return;
    }
    prev.duration = Math.max(prev.duration || 0, Number(duration) || 0);
    prev.dots = Math.max(prev.dots || 0, dots);
    prev.notated = Math.max(prev.notated || 0, Number(notated) || 0);
    if (!prev.tuplet && tuplet) prev.tuplet = tuplet;
  };

  for (const item of sorted) {
    const name = Object.keys(item.kind)[0];
    if (name === 'tie') {
      // tie 目标没有独立 note 事件，合成后仍要保留自己的时值线。
      if (tieTargetTicks.has(item.tick)) addAttack(item.tick, item.duration);
      continue;
    }
    if (name !== 'note' && name !== 'pluck') continue;
    if (!inSegment(box, item.tick)) continue;
    const body = item.kind[name];
    if (!body.string) continue;
    const dottedOf = (item.modifiers || []).find((modifier) => modifier.dotted);
    const tupletOf = (item.modifiers || []).find((modifier) => modifier.tuplet);
    addAttack(
      item.tick,
      item.duration,
      dottedOf ? Math.max(1, Number(dottedOf.dotted?.count) || 1) : 0,
      tupletOf ? tupletOf.tuplet : null,
      Number(item.notated) || 0
    );
  }

  const attacks = [...byTick.values()].sort((a, b) => a.tick - b.tick);
  attacks.forEach((attack, i) => {
    const next = attacks[i + 1] ? attacks[i + 1].tick : segEnd(box);
    // 以音符自身时值判断符尾数量；只有导入层缺失时值时才退回“到下一根符干”的间距。
    const base = attack.duration > 0 ? attack.duration : next - attack.tick;
    // 符尾层数看记谱时值：导入层给了 notated 就直接用（三连音的 ticks 已被压缩，
    // 且有的文件 duration 缺失 / 不可靠）；没有时再按 tuplet 比例还原
    const tuplet = attack.tuplet;
    const fallback = tuplet
      ? base * ((Number(tuplet.num) || 3) / (Number(tuplet.den) || 2))
      : base;
    attack.beams = beamCount(attack.notated > 0 ? attack.notated : fallback);
  });
  assignTupletRuns(attacks);
  return attacks;
}

// 三连音常常正好压在拍组边界上（如 0 / 240 / 480），按拍组切梁会把第三个音孤立成单符尾。
// 这里按「同一个 tuplet 实例内连续 num 个音」编号，供分梁时越过拍组边界。
function assignTupletRuns(attacks) {
  let runId = -1;
  let runKey = null;
  let runCount = 0;
  for (const attack of attacks) {
    const tuplet = attack.tuplet;
    if (!tuplet || attack.beams === 0) {
      attack.tupletRun = null;
      runKey = null;
      runCount = 0;
      continue;
    }
    const key = `${Number(tuplet.num) || 0}:${Number(tuplet.den) || 0}`;
    const need = Math.max(2, Number(tuplet.num) || 3);
    if (key !== runKey || runCount >= need) {
      runId += 1;
      runKey = key;
      runCount = 0;
    }
    attack.tupletRun = runId;
    runCount += 1;
  }
}

function beamCount(duration) {
  if (!Number.isFinite(duration) || duration <= 0) return 1;
  if (duration <= 60) return 3;   // 三十二分
  if (duration <= 120) return 2;  // 十六分
  if (duration <= 180) return 2;  // 附点十六分
  if (duration <= 240) return 1;  // 八分
  if (duration <= 360) return 1;  // 附点八分
  return 0;                       // 四分及更长
}

function segStart(box) {
  return box.tickStart ?? 0;
}

function segEnd(box) {
  return box.tickEnd ?? box.capacity;
}

function inSegment(box, tick) {
  return tick >= segStart(box) && tick < segEnd(box);
}

function attackX(box, tick, layout) {
  const x = layout.tickToX(box, tick);
  // 行末最后一列（16 分收尾）会贴到小节线，留 10dp 让两位数字也落在框内
  const right = box.x + box.width - 10;
  return Math.min(x, right);
}

// 休止：用矢量符号画在谱面中线上，不再留空白占位。
// 全休止 / 二分休止用横块，四分及更短用折线；首版只求可辨，不追求 SMuFL 字形。
function drawRests(out, system, layout, color) {
  const gap = Number(layout.metrics?.stringGap) || 18;
  const mid = ((system.stringY[3] || 0) + (system.stringY[4] || 0)) / 2;
  // 短休止避让窗口：前后半拍内相邻音符参与选带
  const REST_WINDOW = 240;
  for (const box of system.measures) {
    for (const item of box.measure.items || []) {
      if (Object.keys(item.kind || {})[0] !== 'rest') continue;
      if (!inSegment(box, item.tick)) continue;
      const x = attackX(box, item.tick, layout);
      const duration = Math.max(1, Number(item.duration) || 480);
      const kindName = duration >= 1920 ? 'whole' : duration >= 960 ? 'half' : duration >= 240 ? 'quarter' : 'eighth';
      // 四分 / 八分折线：按附近窗口各弦音符选最空弦间落位，不再固定 B/G 弦间
      const laneY = kindName === 'whole' || kindName === 'half'
        ? mid
        : restLaneY(system, occupiedStrings(box, item.tick, REST_WINDOW));
      out.push(`<g class="rest rest-${kindName}" data-rest-duration="${Math.round(duration)}">`);
      if (kindName === 'whole') {
        out.push(`<rect x="${round(x - 5)}" y="${round(mid - 2)}" width="10" height="4" rx="0.8" fill="${color.fret}"/>`);
      } else if (kindName === 'half') {
        out.push(`<rect x="${round(x - 5)}" y="${round(mid - 6)}" width="10" height="4" rx="0.8" fill="${color.fret}"/>`);
      } else {
        const top = laneY - gap * 0.55;
        const bottom = laneY + gap * 0.55;
        out.push(`<path d="M ${round(x + 2)} ${round(top)} L ${round(x - 3)} ${round(laneY - gap * 0.18)} L ${round(x + 2)} ${round(laneY)} L ${round(x - 4)} ${round(bottom)}" fill="none" stroke="${color.fret}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`);
      }
      // 休止符附点：与音符附点分开命名，避免和品数字上的附点混在一起。
      const dotted = (item.modifiers || []).find((m) => m.dotted);
      if (dotted) {
        const count = Math.max(1, Number(dotted.dotted?.count) || 1);
        const dotY = kindName === 'whole' ? mid - 6 : kindName === 'half' ? mid - 8 : laneY;
        out.push(`<g class="rest-dotted-mark" data-dots="${count}">`);
        for (let i = 0; i < count; i += 1) {
          out.push(`<circle cx="${round(x + 8 + i * 4)}" cy="${round(dotY)}" r="1.5" fill="${color.fret}"/>`);
        }
        out.push('</g>');
      }
      out.push('</g>');
    }
  }
}

// 三连音：连续同 tuplet 的音按 num 个一组画括号；
// 例如 6 个三连音八分是两条“3”，不是一条跨 6 个音的括号。
function drawTuplets(out, system, layout, color) {
  for (const box of system.measures) {
    const entries = [];
    const seenTicks = new Set();
    for (const item of box.measure.items || []) {
      const name = Object.keys(item.kind || {})[0];
      if (name !== 'note' && name !== 'pluck') continue;
      if (!inSegment(box, item.tick)) continue;
      const tuplet = (item.modifiers || []).find((mod) => mod.tuplet)?.tuplet;
      if (!tuplet || seenTicks.has(item.tick)) continue;
      seenTicks.add(item.tick);
      entries.push({
        tick: item.tick,
        duration: Math.max(1, Number(item.duration) || 1),
        x: attackX(box, item.tick, layout),
        num: Number(tuplet.num) || 3,
        den: Number(tuplet.den) || 2
      });
    }
    entries.sort((a, b) => a.tick - b.tick);

    const drawRun = (run) => {
      if (!run.length) return;
      const first = run[0];
      const last = run[run.length - 1];
      const y = system.staffTop - 18;
      const x1 = first.x - 5;
      const x2 = Math.max(first.x + 5, last.x + 5);
      const label = String(first.num);
      const labelX = (x1 + x2) / 2;
      const rectW = label.length * 5 + 6;
      out.push(`<g class="tuplet-mark" data-tuplet="${first.num}:${first.den}">`);
      out.push(`<rect x="${round(labelX - rectW / 2)}" y="${round(y - 6)}" width="${round(rectW)}" height="11" fill="${color.surface}"/>`);
      out.push(`<path d="M ${round(x1)} ${round(y + 4)} L ${round(x1)} ${round(y)} L ${round(x2)} ${round(y)} L ${round(x2)} ${round(y + 4)}" fill="none" stroke="${color.modifier}" stroke-width="0.9"/>`);
      out.push(text(labelX, y - 5, label, {
        size: 8.5,
        weight: 600,
        fill: color.modifier,
        anchor: 'middle'
      }));
      out.push('</g>');
    };

    let run = [];
    for (const entry of entries) {
      const prev = run[run.length - 1];
      if (prev && (prev.num !== entry.num || prev.den !== entry.den || entry.tick - (prev.tick + prev.duration) > 2)) {
        drawRun(run);
        run = [];
      }
      run.push(entry);
      // 一个 tuplet 括号只覆盖 num 个音；连续 tuplet 需要按组断开。
      if (run.length >= entry.num) {
        drawRun(run);
        run = [];
      }
    }
    drawRun(run);
  }
}

// 手掌闷音：每个发声 tick 只标一次，放在谱表上方，和 x 死音区分。
function drawPalmMutes(out, system, layout, color) {
  // W5：PM / sl. / h / p / vib. / AH 等技术标记统一走技术行（第 1 弦线上方），
  // 谱内不再出现文字徽章，顶线也不会被白底矩形切断。
  for (const box of system.measures) {
    for (const entry of techMarksForMeasure(box.measure)) {
      const { tick, marks } = entry;
      if (!inSegment(box, tick)) continue;
      const x = attackX(box, tick, layout);
      // 同一列有扫弦箭头时，标记让到箭头右侧：箭头尖会伸进技术行，
      // 居中的 sl. 会被压在箭头上（m19/m21 首音最明显）。
      // 跨音标记（h/p/sl.）现在落在两音中间，用同一行里最近的箭头做净距判断。
      let markX = x;
      // 一列上的标记超过行数上限时（最多 3 行），先压字号与行距把标记留住，
      // 压到最小字号仍放不下的才丢掉最低优先级的。
      const total = marks.length;
      const band = TECH_ROW.maxRows * TECH_ROW.lineHeight;
      const dense = total > TECH_ROW.maxRows;
      const step = dense
        ? Math.max(TECH_ROW.minFont + 0.6, Math.min(TECH_ROW.lineHeight, band / Math.max(1, total - 1)))
        : TECH_ROW.lineHeight;
      const markFont = dense ? Math.min(TECH_ROW.fontSize, Math.max(TECH_ROW.minFont, step * 0.9)) : TECH_ROW.fontSize;
      const shown = dense
        ? marks.slice(0, Math.max(TECH_ROW.maxRows, Math.min(total, Math.floor(band / step) + 1)))
        : marks.slice(0, TECH_ROW.maxRows);
      const halfText = Math.max(...shown.map((m) => m.label.length)) * markFont * 0.34 + 0.5;
      const clearance = 3.5 + halfText + 2;
      for (const arrowX of system.strumX?.values() || []) {
        if (Math.abs(markX - arrowX) < clearance) markX = arrowX + clearance;
      }
      const baseY = system.staffTop - TECH_ROW.gap - TECH_ROW.lineHeight / 2;
      const tickLabel = Number.isInteger(tick) ? String(tick) : String(Math.round(tick));
      shown.forEach((mark, index) => {
        const y = baseY - index * step;
        out.push(`<text class="tech-mark" data-mark="${mark.label}" data-tick="${tickLabel}" x="${round(markX)}" y="${round(y)}" font-family="${FONT}" font-size="${round(markFont * 10) / 10}" font-weight="600" fill="${color.modifier}" text-anchor="middle" dominant-baseline="middle">${mark.label}</text>`);
      });
    }
  }
}

// 窄画布下这一小节整体缩了字号（见 tab-layout 的 box.fontScale），
// 与字形相关的度量跟着缩，列位与装箱宽度不变，只是字变小、缝均分。
function scaledMetrics(metrics, scale) {
  if (!scale || scale >= 0.999) return metrics;
  return {
    ...metrics,
    fretFontSize: metrics.fretFontSize * scale,
    twoDigitFontSize: (metrics.twoDigitFontSize || metrics.fretFontSize) * scale,
    modifierFontSize: (metrics.modifierFontSize || 9) * scale
  };
}

function drawNotes(out, system, layout, color, tieTargets = []) {
  const metrics = layout.metrics;
  const previous = new Map();
  // 连接弧统一延后到品数字之后绘制：先画弧会被目标音的白底压掉右半段（W8）。
  const deferred = [];
  // 和弦全音符：同 tick 多弦整组只套一个大椭圆圈（GP 口径），不逐弦画圈。
  const chordRings = [];
  // W4：tie 右侧被连到的音符不打印数字，弧照画，列位仍按 tick 占位
  const suppressed = new Set(
    tieTargets.map((target) => `${target.measureIndex}:${target.tick}:${target.string}`)
  );

  for (const box of system.measures) {
    // 窄画布：整小节等比缩字号后，数字 / 弧 / 箭头的字宽度量都跟着缩
    const boxMetrics = box.fontScale && box.fontScale < 0.999 ? scaledMetrics(metrics, box.fontScale) : metrics;
    for (const item of box.measure.items) {
      const name = Object.keys(item.kind)[0];
      if (name !== 'note' && name !== 'pluck') continue;
      if (!inSegment(box, item.tick)) continue;
      const body = item.kind[name];
      const stringNo = body.string;
      if (!stringNo || !system.stringY[stringNo]) continue;

      const x = attackX(box, item.tick, layout);

      const y = system.stringY[stringNo];
      const fretObj = body.fret;
      const harmonicInfo = fretObj?.harmonic;
      const harmonic = harmonicInfo !== undefined && harmonicInfo !== null;
      const harmonicType = typeof harmonicInfo === 'object' ? harmonicInfo.type : 'natural';
      const isMuted = Boolean(fretObj?.muted) || (name === 'pluck' && fretObj?.fret == null && !harmonic);
      const fretValue = fretObj?.fret ?? (typeof harmonicInfo === 'object' ? harmonicInfo.fret : harmonicInfo);
      const label = isMuted ? 'x' : (fretValue == null ? '' : String(fretValue));
      const twoDigit = label.length > 1;
      const size = twoDigit ? boxMetrics.twoDigitFontSize : boxMetrics.fretFontSize;
      const prev = previous.get(stringNo);
      const grace = (item.modifiers || []).find((m) => m.grace)?.grace;
      const graceCount = grace?.notes?.length || (grace ? 1 : 0);
      // 同弦连续装饰音自带一整套 h/p 连音：主音前的普通连音弧要让位给装饰音组，
      // 否则会出现“0→3”的长弧，而原谱的弧只覆盖 3-h-5-p-3。
      const graceChain = graceCount > 1;
      const graceNotes = Array.isArray(grace?.notes) && grace.notes.length ? grace.notes : (grace ? [grace] : []);
      // 单个装饰音本身带击 / 勾（GP 把「0 击到 2」写成 2 前面的小 0），
      // 这时连接弧只覆盖「装饰音 → 主音」，不能再从上一个音拉一条长弧过去。
      const graceCarriesLegato = graceCount === 1 && Boolean(graceNotes[0]?.hopo_origin);

      // 技巧记号：前一音带 h/p/滑音修饰，且目标品数与本音一致才配对
      let legatoMatch = false;
      if (prev && prev.tech) {
        const targetFret = prev.tech.hammer?.target_fret
          ?? prev.tech.pull?.target_fret
          ?? prev.tech.slide?.to_fret;
        legatoMatch = Number(targetFret) === Number(fretObj?.fret) && !isMuted;
        if (legatoMatch && !graceChain && !graceCarriesLegato) {
          if (prev.tech.slide) drawSlide(deferred, prev, { x, size }, y, prev.tech, boxMetrics, color);
          else drawArcModifier(deferred, prev, { x, size }, y, prev.tech, boxMetrics, color);
        }
      }
      if (legatoMatch && graceCarriesLegato) {
        // 短弧从装饰音拉到主音；h / p 字母由技术行给出，不在谱内重复
        const graceX = x - size * 0.86;
        const mark = Number(fretObj?.fret) >= Number(graceNotes[0]?.fret) ? 'h' : 'p';
        // 装饰音与主音之间本来就窄，允许画比常规更短的弧
        drawGraceSlur(deferred, graceX + 2.0, x - size * 0.44, y - 1, mark, boxMetrics, color, { letter: false, minSpan: 2.5 });
      }

      // 品数字底色（遮住弦线）
      const halfW = (twoDigit ? label.length * size * 0.34 : size * 0.34) + 1.5;
      if (suppressed.has(`${box.measure.index}:${item.tick}:${stringNo}`)) {
        // 被 tie 连到的音：保留位置与弧，不打印数字（GTP 口径）
        out.push(`<g class="tie-suppressed" data-tick="${item.tick}" data-string="${stringNo}" data-x="${x}" data-y="${y}"/>`);
        previous.set(stringNo, { x, label, size, tech: null });
        continue;
      }
      out.push(`<rect x="${round(x - halfW)}" y="${round(y - size / 2 - 1.5)}" width="${round(halfW * 2)}" height="${round(size + 3)}" fill="${color.surface}"/>`);
      out.push(text(x, y, label, {
        size,
        weight: 400,
        fill: isMuted ? color.muted : color.fret,
        anchor: 'middle'
      }));

      // 全音符：单音在数字外套细圈；和弦（同 tick 多弦）整组聚合，小节末补一个大圈。
      if (isWholeNoteAttack(item, box)) {
        const chordCount = (box.measure.items || []).filter((i) => {
          const k = Object.keys(i.kind)[0];
          return i.tick === item.tick && (k === 'note' || k === 'pluck');
        }).length;
        if (chordCount <= 1) {
          const rx = halfW + 2.5;
          const ry = size * 0.62 + 1.5;
          out.push(`<ellipse class="whole-note-ring" cx="${round(x)}" cy="${round(y)}" rx="${round(rx)}" ry="${round(ry)}" fill="none" stroke="${color.muted}" stroke-width="0.9"/>`);
        } else {
          let ring = chordRings.find((r) => r.tick === item.tick && r.box === box);
          if (!ring) { ring = { box, tick: item.tick, rows: [] }; chordRings.push(ring); }
          ring.rows.push({ x, y, size, halfW });
        }
      }

      // 幽灵音：品数字左右加一对括号，仍按弱力度发声。
      if (fretObj?.ghost && label) {
        const inset = halfW + 0.5;
        const height = size * 0.62;
        const top = y - height / 2;
        out.push(`<path class="ghost-mark" d="M ${round(x - inset)} ${round(top)} q -2.2 ${round(height / 2)} 0 ${round(height)} M ${round(x + inset)} ${round(top)} q 2.2 ${round(height / 2)} 0 ${round(height)}" fill="none" stroke="${color.modifier}" stroke-width="1"/>`);
      }

      // 泛音：菱形外框；人工 / pinch 泛音再加 AH，和自然泛音区分。
      if (harmonic) {
        const r = Math.max(5.5, size * 0.62) + (twoDigit ? 2 : 0);
        out.push(`<path class="harmonic-marker" d="M ${round(x)} ${round(y - r)} L ${round(x + r)} ${round(y)} L ${round(x)} ${round(y + r)} L ${round(x - r)} ${round(y)} Z" fill="none" stroke="${color.modifier}" stroke-width="1"/>`);
        // W5：AH / NH / PH 已归入技术行，谱内只留菱形
      }

      // 重音：品数字上方短横线
      if ((item.modifiers || []).some((m) => m.accent)) {
        out.push(`<line x1="${round(x - 4)}" y1="${round(y - size - 3)}" x2="${round(x + 4)}" y2="${round(y - size - 3)}" stroke="${color.accent}" stroke-width="1.5"/>`);
      }
      // 附点改由符干层在梁 / 符尾上方绘制（见 drawDottedMark）
      // 切音：品数字上方的短促点
      if ((item.modifiers || []).some((m) => m.cut)) {
        out.push(`<circle class="staccato-mark" cx="${round(x)}" cy="${round(y - size - 7)}" r="1.35" fill="${color.modifier}"/>`);
      }
      const bend = (item.modifiers || []).find((m) => m.bend)?.bend;
      if (bend) drawBend(out, { x, y, size }, bend, boxMetrics, color);
      const vibrato = (item.modifiers || []).find((m) => m.vibrato)?.vibrato;
      // W5：vib. 已归入技术行，谱内不再画波浪线
      void vibrato;
      // 推弦优先：同一音既有推弦又有揉弦时只画推弦，避免两个音高轨迹互相抢位置。
      if (vibrato && !bend) drawVibrato(out, { x, y, size }, color);
      const trill = (item.modifiers || []).find((m) => m.trill)?.trill;
      if (trill) drawTrill(out, { x, y, size }, boxMetrics, color);
      if (grace) drawGraces(out, { x, y, size }, grace, boxMetrics, color, prev?.x, {
        mainLegato: graceChain && legatoMatch,
        mainFret: fretValue
      });

      // 滑入：滑音只写在当前音上，目标音不再由前一个音配对。
      const slideIn = (item.modifiers || []).find((m) => m.slideIn)?.slideIn;
      if (slideIn) drawSlideIn(out, { x, size }, y, slideIn, boxMetrics, color);
      const tech = (item.modifiers || []).find((m) => m.hammer || m.pull || m.slide) || null;
      previous.set(stringNo, { x, y, size, tech, fret: fretObj?.fret });
    }
  }
  // 和弦全音符整组大圈：包住最高弦到最低弦，只画一个。
  for (const ring of chordRings) {
    const rows = ring.rows;
    const yTop = Math.min(...rows.map((r) => r.y));
    const yBottom = Math.max(...rows.map((r) => r.y));
    const rx = Math.max(...rows.map((r) => r.halfW)) + 2.5;
    const cy = (yTop + yBottom) / 2;
    const ry = (yBottom - yTop) / 2 + rows[0].size * 0.5 + 1.5;
    out.push(`<ellipse class="whole-note-ring" cx="${round(rows[0].x)}" cy="${round(cy)}" rx="${round(rx)}" ry="${round(ry)}" fill="none" stroke="${color.muted}" stroke-width="0.9"/>`);
  }
  for (const chunk of deferred) out.push(chunk);
}

function drawTieTargetNotes(out, system, layout, color, tieTargets) {
  // W4：tie 右侧音符不再补品数字，只留一个定位标记供测试与交互查询
  for (const box of system.measures) {
    for (const target of tieTargets) {
      if (target.measureIndex !== box.index || !inSegment(box, target.tick)) continue;
      const stringNo = target.string;
      if (!stringNo || !system.stringY[stringNo]) continue;
      const x = attackX(box, target.tick, layout);
      const y = system.stringY[stringNo];
      out.push(`<g class="tie-target-note" data-tick="${target.tick}" data-string="${stringNo}" data-x="${round(x)}" data-y="${round(y)}"/>`);
    }
  }
}

function collectTieTargets(score, layout) {
  const targets = [];
  const measures = score.tracks?.[layout.trackIndex ?? 0]?.measures || [];

  for (const measure of measures) {
    for (const item of measure.items) {
      if (Object.keys(item.kind)[0] !== 'tie') continue;
      const fromTick = Number(item.kind.tie?.from_tick);
      const targetTick = Number(item.tick);
      if (!Number.isFinite(fromTick) || !Number.isFinite(targetTick)) continue;

      const source = findTieSource(measure, fromTick, item.kind.tie?.string);
      if (source.status !== 'ok') continue;

      // tie 目标可能落在小节末尾：按绝对 tick 找到下一小节，局部 tick 从 0 起。
      const target = locateTieTarget(measures, measure, targetTick, layout);
      if (!target) continue;
      // 目标音在谱面里已经是一条独立音符时也要收进来：W4 靠这份清单抑制它印数字

      const name = Object.keys(source.item.kind)[0];
      const body = source.item.kind[name];
      const fret = body?.fret;
      if (!body?.string || typeof fret?.fret !== 'number') continue;

      targets.push({
        measureIndex: target.measure.index,
        tick: target.tick,
        string: Number(body.string),
        fret,
        duration: item.duration
      });
    }
  }
  return targets;
}

// tie 的 tick 以源小节为参照；刚好等于 capacity 时归到下一小节开头。
function locateTieTarget(measures, sourceMeasure, targetTick, layout) {
  const absTick = sourceMeasure.start_tick + targetTick;
  const measure = measures.find((item) => (
    absTick >= item.start_tick && absTick < item.start_tick + item.capacity
  ));
  if (!measure) return null;
  const place = findTieBox(layout, measure.index, absTick - measure.start_tick);
  return { measure, tick: absTick - measure.start_tick, place };
}

function drawArcModifier(out, prev, next, y, tech, metrics, color) {
  const dx = next.x - prev.x;
  const halfPrev = prev.size * 0.34;
  const halfNext = next.size * 0.34;
  const x1 = prev.x + halfPrev + 0.6;
  // 弧在品数字之后绘制，可以直接顶到目标字的边缘；只留 0.6 的净距，不再让给白底
  const x2 = Math.max(x1 + 5, next.x - (halfNext + 0.6));
  const baseY = y - 5;
  const arch = dx < 14 ? 3 : Math.min(6, dx * 0.25);
  const midX = (x1 + x2) / 2;
  out.push(`<path d="M ${round(x1)} ${round(baseY)} Q ${round(midX)} ${round(baseY - arch)} ${round(x2)} ${round(baseY)}" fill="none" stroke="${color.modifier}" stroke-width="1"/>`);
  // W5：h / p 文字已上移到技术行，谱内只留连接弧
}

function drawSlide(out, prev, next, y, tech, metrics, color) {
  const slide = tech.slide;
  const halfPrev = prev.size * 0.34;
  const halfNext = next.size * 0.34;
  const x1 = prev.x + halfPrev + 0.6;
  const x2 = Math.max(x1 + 5, next.x - (halfNext + 0.6));
  const up = slide?.direction !== 'Down';
  const y1 = up ? y + 2 : y - 3;
  const y2 = up ? y - 3 : y + 2;
  out.push(`<line class="slide-out-mark" x1="${round(x1)}" y1="${round(y1)}" x2="${round(x2)}" y2="${round(y2)}" stroke="${color.modifier}" stroke-width="1"/>`);
  // W5：sl. 文字已上移到技术行，谱内只留滑音线段
}

// 推弦：从品数右侧起一条上扬弧线；预推弦额外画左侧起手箭头，释放再补回落箭头。
function drawBend(out, note, bend, metrics, color) {
  const x = note.x;
  const y = note.y;
  const top = y - note.size - 10;
  const kind = bend?.kind || 'bend';
  out.push(`<g class="bend-mark" data-kind="${kind}">`);
  if (kind === 'prebend') {
    out.push(`<line x1="${round(x - 9)}" y1="${round(y + 1)}" x2="${round(x - 9)}" y2="${round(top)}" stroke="${color.modifier}" stroke-width="1"/>`);
    out.push(`<path d="M ${round(x - 12)} ${round(top + 3)} L ${round(x - 9)} ${round(top)} L ${round(x - 6)} ${round(top + 3)}" fill="none" stroke="${color.modifier}" stroke-width="1"/>`);
  }
  out.push(`<path d="M ${round(x - 2)} ${round(y - 4)} Q ${round(x + 3)} ${round(top)} ${round(x + 10)} ${round(top)}" fill="none" stroke="${color.modifier}" stroke-width="1"/>`);
  out.push(`<path d="M ${round(x + 7)} ${round(top + 3)} L ${round(x + 10)} ${round(top)} L ${round(x + 13)} ${round(top + 3)}" fill="none" stroke="${color.modifier}" stroke-width="1"/>`);
  if (kind === 'release') {
    out.push(`<path d="M ${round(x + 10)} ${round(top)} Q ${round(x + 16)} ${round(y - note.size - 2)} ${round(x + 18)} ${round(y - 3)}" fill="none" stroke="${color.modifier}" stroke-width="1"/>`);
    out.push(`<path d="M ${round(x + 15)} ${round(y - 6)} L ${round(x + 18)} ${round(y - 3)} L ${round(x + 21)} ${round(y - 6)}" fill="none" stroke="${color.modifier}" stroke-width="1"/>`);
  }
  out.push('</g>');
}

// 揉弦：品数字上方一条小波浪。
function drawVibrato(out, note, color) {
  const width = 9;
  const x = note.x - width / 2;
  const y = note.y - note.size - 6;
  out.push(`<path class="vibrato-mark" d="M ${round(x)} ${round(y)} q 2.25 -3 4.5 0 t 4.5 0" fill="none" stroke="${color.modifier}" stroke-width="1"/>`);
}

// 震音：品数字上方标 `tr`，与揉弦波浪线区分。
function drawTrill(out, note, metrics, color) {
  out.push(`<g class="trill-mark">`);
  out.push(text(note.x, note.y - note.size - 7, 'tr', {
    size: Math.max(7, metrics.modifierFontSize - 1),
    weight: 600,
    fill: color.modifier,
    anchor: 'middle'
  }));
  out.push('</g>');
}

// 装饰音：主音左侧一组斜线小音符，按谱面顺序标出各自品数。
// 同一弦上前一音过近、或同弦连续多个装饰音时，品数上移，避免互相压字。
function drawGraces(out, note, grace, metrics, color, prevX = null, { mainLegato = false, mainFret = null } = {}) {
  const graces = Array.isArray(grace?.notes) && grace.notes.length ? grace.notes : [grace];
  const count = graces.length;
  const step = count > 1 ? 12 : 0;
  // 多个装饰音时整组左移 count 个步长，最后一个装饰音与主音之间也要留出 p 弧的位置。
  const baseX = note.x - note.size * 0.86 - (count > 1 ? count * step : 0);
  const y = note.y - 1;
  const dense = count === 1 && Number.isFinite(prevX) && note.x - prevX < 22;
  const labelSize = Math.max(6.5, Math.min(7.5, metrics.modifierFontSize - 1));
  graces.forEach((item, index) => {
    const x = baseX + index * step;
    const fretValue = Number(item?.fret);
    const hasFret = Number.isFinite(fretValue);
    const fret = hasFret ? String(Math.round(fretValue)) : '';
    const labelX = count > 1 ? x - 3.2 : (dense ? x - 1.2 : x - 3.2);
    const labelY = count > 1 ? y + 0.6 : (dense ? y - 7.4 : y + 0.6);
    const anchor = count > 1 || !dense ? 'end' : 'middle';
    const labelPosition = dense ? 'above' : 'left';
    const fretAttr = hasFret ? ` data-grace-fret="${fret}"` : '';
    out.push(`<g class="grace-mark"${fretAttr} data-grace-on-beat="${item?.on_beat ? 'true' : 'false'}" data-grace-label-position="${labelPosition}" data-grace-index="${index}" data-grace-count="${count}">`);
    out.push(`<ellipse cx="${round(x)}" cy="${round(y)}" rx="2.1" ry="1.45" transform="rotate(-20 ${round(x)} ${round(y)})" fill="${color.modifier}"/>`);
    out.push(`<line x1="${round(x + 1.4)}" y1="${round(y - 1.1)}" x2="${round(x + 3.8)}" y2="${round(y - 8.5)}" stroke="${color.modifier}" stroke-width="1"/>`);
    out.push(`<line x1="${round(x + 1.1)}" y1="${round(y - 7.2)}" x2="${round(x + 5.5)}" y2="${round(y - 4.2)}" stroke="${color.modifier}" stroke-width="1"/>`);
    if (hasFret) {
      out.push(text(labelX, labelY, fret, {
        size: labelSize,
        weight: 600,
        fill: color.modifier,
        anchor,
        className: 'grace-fret'
      }));
    }
    out.push('</g>');
  });

  if (count > 1) {
    for (let index = 0; index < count - 1; index += 1) {
      const from = graces[index];
      const to = graces[index + 1];
      if (!(from?.hopo_origin || to?.hopo_destination)) continue;
      drawGraceSlur(
        out,
        baseX + index * step + 2.2,
        baseX + (index + 1) * step - 2.2,
        y,
        Number(to?.fret) >= Number(from?.fret) ? 'h' : 'p',
        metrics,
        color
      );
    }
    const last = graces[count - 1];
    if (mainLegato && last?.hopo_origin) {
      drawGraceSlur(
        out,
        baseX + (count - 1) * step + 2.2,
        note.x - note.size * 0.48,
        y,
        Number(mainFret) >= Number(last?.fret) ? 'h' : 'p',
        metrics,
        color
      );
    }
  }
}

// 装饰音组内部的 h/p 弧：短弧、字在上方，避免压住装饰音品数。
function drawGraceSlur(out, x1, x2, y, mark, metrics, color, { letter = true, minSpan = 5 } = {}) {
  const left = Math.min(x1, x2);
  const right = Math.max(x1, x2);
  if (right - left < minSpan) return;
  const baseY = y - 3.4;
  const arch = Math.min(4.2, Math.max(2.2, (right - left) * 0.3));
  const midX = (left + right) / 2;
  out.push(`<path class="grace-slur" data-grace-legato="${mark}" d="M ${round(left)} ${round(baseY)} Q ${round(midX)} ${round(baseY - arch)} ${round(right)} ${round(baseY)}" fill="none" stroke="${color.modifier}" stroke-width="1"/>`);
  if (!letter) return;
  // 字母再抬高一点：h/p 的底部（p 还有下伸部）不能碰到装饰音的斜线。
  out.push(text(midX, baseY - arch - 8.4, mark, {
    size: Math.max(6.5, Math.min(7.5, metrics.modifierFontSize - 1)),
    weight: 600,
    fill: color.modifier,
    anchor: 'middle',
    className: 'grace-legato'
  }));
}
function drawSlideIn(out, note, y, slideIn, metrics, color) {
  const half = note.size * 0.34;
  const above = slideIn?.direction === 'above';
  // 进音滑：一条从休止符 / 弦外斜入首音左侧的斜线，外加独立 s 字母（GTP 只画斜线，
  // 本产品按用户口径保留 s）。s 放在斜线起点外侧（below 时为左下端），与斜线组成
  // “s ↗ 首音”，避开小节开头休止符折线与首音数字；不能放斜线中点上方——窄列距下
  // 那里与 rest 同列相叠（16 小节 t240 即此情形）。
  const x2 = note.x - half - 1.5;
  const x1 = x2 - 9.5;
  const y2 = y;
  const y1 = y + (above ? -7.5 : 7.5);
  out.push(`<line class="slide-in-mark" x1="${round(x1)}" y1="${round(y1)}" x2="${round(x2)}" y2="${round(y2)}" stroke="${color.modifier}" stroke-width="1.1" stroke-linecap="round"/>`);
  const sSize = metrics.modifierFontSize;
  out.push(text(x1 - sSize * 0.42 - 1.4, y1, 's', {
    size: sSize,
    weight: 600,
    fill: color.modifier,
    anchor: 'middle'
  }));
}

function drawLyrics(out, system, layout, color) {
  const metrics = layout.metrics;
  if (!metrics.lyricRowHeight) return;
  for (const box of system.measures) {
    for (const lyric of box.measure.lyrics || []) {
      if (!inSegment(box, lyric.tick)) continue;
      out.push(text(layout.tickToX(box, lyric.tick), system.lyricTop + 16, lyric.text, {
        size: 11.5,
        weight: 500,
        fill: color.lyric,
        anchor: 'middle'
      }));
    }
  }
}

// B7-a：跨行 tie。
// 关键约束：跨段半弧只用 system.x0 / system.x1，不用 tickToX(段边界 tick)。
// tickToX 会把边界 tick clamp 到段内，画出来会偏；半弧必须贴着系统实际边缘收口。
function drawTies(out, score, layout, color, { tieYOffset, systems }) {
  const metrics = layout.metrics;
  const measures = score.tracks[layout.trackIndex ?? 0]?.measures || [];
  // B5-a/B5-c：窗口 / 分页只画当前范围内 system 的那半弧。
  // 不传 systems 时（全量导出）保持原行为，两半都画。
  const visible = Array.isArray(systems) ? new Set(systems) : null;

  for (const measure of measures) {
    for (const item of measure.items) {
      const kind = Object.keys(item.kind)[0];
      if (kind !== 'tie') continue;

      const fromTick = Number(item.kind.tie?.from_tick);
      const targetTick = Number(item.tick);
      if (!Number.isFinite(fromTick) || !Number.isFinite(targetTick)) {
        addTieWarning(layout, 'tie 找不到源音');
        continue;
      }

      const source = findTieSource(measure, fromTick, item.kind.tie?.string);
      if (source.status === 'none') {
        addTieWarning(layout, 'tie 找不到源音');
        continue;
      }
      if (source.status === 'ambiguous') {
        addTieWarning(layout, 'tie 源音歧义');
        continue;
      }
      if (source.status !== 'ok') continue; // x / 闷音 / 裸拨弦：有意不画，也不报错

      const sourcePlace = findTieBox(layout, measure.index, fromTick);
      const target = locateTieTarget(measures, measure, targetTick, layout);
      if (!sourcePlace || !target?.place) {
        addTieWarning(layout, 'tie 找不到源音');
        continue;
      }

      const targetItem = findTieTarget(target.measure, target.tick, source.string);
      const sourceX = layout.tickToX(sourcePlace.box, fromTick);
      const targetPlace = target.place;
      const targetX = layout.tickToX(targetPlace.box, target.tick);
      // 各小节可能独立缩了字号（box.fontScale）：弧的字宽度量 / 垂直偏移按各自缩放，
      // 否则密排时源音半宽偏大、弧起点越过目标列，x2<=x1 被静默跳过（19 小节 tie A 根因）。
      const sourceScale = sourcePlace.box.fontScale || 1;
      const targetScale = targetPlace.box.fontScale || 1;
      const sourceMetrics = sourceScale < 0.999 ? scaledMetrics(metrics, sourceScale) : metrics;
      const targetMetrics = targetScale < 0.999 ? scaledMetrics(metrics, targetScale) : metrics;
      const sourceFret = fretBoxMetrics(source.item, sourceMetrics);
      const targetFret = targetItem ? fretBoxMetrics(targetItem, targetMetrics) : sourceFret;
      const side = tieSide(layout, sourcePlace, targetPlace, sourceX, targetX);
      const yBase = Math.max(sourceFret.size, targetFret.size) / 2 + tieYOffset;

      if (sourcePlace.system === targetPlace.system) {
        if (visible && !visible.has(sourcePlace.system)) continue;
        // 目标音不印数字（W4），弧尾直接贴目标列心；源音从缩放后的数字右侧起弧。
        const x1 = sourceX + sourceFret.halfW + 1.2;
        const x2 = targetX - 1.5;
        const y = sourcePlace.system.stringY[source.string];
        if (Number.isFinite(y)) {
          // 密集小节列距可能小于弧长：端点夹紧到最小正长度，保证弧可见（不再静默跳过）；
          // 弧尾略越过隐藏目标列心，正是 GTP 跨隐藏目标音的画法。
          const MIN_ARC = 2.6;
          const ax2 = Math.max(x2, x1 + MIN_ARC);
          drawTiePath(out, color, side, 'full', x1, tieY(y, side, yBase), ax2, tieY(y, side, yBase));
        }
        continue;
      }

      const sourceY = sourcePlace.system.stringY[source.string];
      const targetY = targetPlace.system.stringY[source.string];
      const sourceVisible = !visible || visible.has(sourcePlace.system);
      const targetVisible = !visible || visible.has(targetPlace.system);
      if (sourceVisible && Number.isFinite(sourceY)) {
        const x2 = sourcePlace.system.x1 - 2;
        // 源音贴在行尾时（词曲末尾的长音），弧头收紧到还剩几像素，不能整段丢掉
        const x1 = Math.min(sourceX + sourceFret.halfW + 1.5, x2 - 3);
        if (x2 - x1 >= 2) drawTiePath(out, color, side, 'start', x1, tieY(sourceY, side, yBase), x2, tieY(sourceY, side, yBase));
      }
      if (targetVisible && Number.isFinite(targetY)) {
        const x1 = targetPlace.system.x0 + 2;
        const x2 = targetX - targetFret.halfW - 2;
        if (x2 - x1 >= 2) drawTiePath(out, color, side, 'end', x1, tieY(targetY, side, yBase), x2, tieY(targetY, side, yBase));
      }
    }
  }
}

function findTieSource(measure, fromTick, stringFilter = null) {
  const wanted = stringFilter === null || stringFilter === undefined || stringFilter === ''
    ? null
    : Number(stringFilter);
  const at = measure.items.filter((item) => {
    const name = Object.keys(item.kind)[0];
    if (name !== 'note' && name !== 'pluck') return false;
    if (item.tick !== fromTick) return false;
    if (wanted !== null && soundingString(item) !== wanted) return false;
    return true;
  });
  if (!at.length) return { status: 'none' };

  const sounding = at.filter((item) => soundingString(item) !== null);
  if (!sounding.length) return { status: 'silent' };

  const byString = new Map();
  for (const item of sounding) {
    const string = soundingString(item);
    if (!byString.has(string)) byString.set(string, item);
  }
  if (byString.size > 1) return { status: 'ambiguous' };

  const [string, item] = [...byString.entries()][0];
  return { status: 'ok', string, item };
}

function findTieTarget(measure, targetTick, string) {
  return measure.items.find((item) => {
    const name = Object.keys(item.kind)[0];
    if (name !== 'note' && name !== 'pluck') return false;
    return item.tick === targetTick && soundingString(item) === string;
  }) || null;
}

function soundingString(item) {
  const name = Object.keys(item.kind)[0];
  if (name !== 'note' && name !== 'pluck') return null;
  const body = item.kind[name];
  if (!body?.string) return null;
  if (typeof body.fret?.fret !== 'number') return null;
  return Number(body.string);
}

function fretBoxMetrics(item, metrics) {
  const name = Object.keys(item.kind)[0];
  const body = item.kind[name];
  const label = String(body?.fret?.fret ?? '');
  const size = label.length > 1 ? metrics.twoDigitFontSize : metrics.fretFontSize;
  const halfW = (label.length > 1 ? label.length * size * 0.34 : size * 0.34) + 1.5;
  return { size, halfW };
}

function findTieBox(layout, measureIndex, tick) {
  const boxes = [];
  for (const system of layout.systems) {
    for (const box of system.measures) {
      if (box.index === measureIndex) boxes.push({ system, box });
    }
  }
  if (!boxes.length) return null;
  for (const place of boxes) {
    if (tick >= segStart(place.box) && tick < segEnd(place.box)) return place;
  }
  // 段边界 / 小节末尾：贴到最近的一段，避免 tick 刚好落在 [start, end) 外。
  if (tick < segStart(boxes[0].box)) return boxes[0];
  return boxes[boxes.length - 1];
}

function tieSide(layout, sourcePlace, targetPlace, sourceX, targetX) {
  if (sourcePlace.system === targetPlace.system) {
    return hasTieCollision(layout, sourcePlace.system, Math.min(sourceX, targetX), Math.max(sourceX, targetX))
      ? 'below' : 'above';
  }
  const sourceHit = hasTieCollision(
    layout,
    sourcePlace.system,
    Math.min(sourceX, sourcePlace.system.x1 - 2),
    sourcePlace.system.x1 - 2
  );
  const targetHit = hasTieCollision(
    layout,
    targetPlace.system,
    targetPlace.system.x0 + 2,
    Math.max(targetPlace.system.x0 + 2, targetX)
  );
  return sourceHit || targetHit ? 'below' : 'above';
}

function hasTieCollision(layout, system, x1, x2) {
  const metrics = layout.metrics;
  const left = Math.min(x1, x2) - 8;
  const right = Math.max(x1, x2) + 8;
  const columns = [];

  for (const box of system.measures) {
    if (metrics.hasStrum) {
      for (const item of box.measure.items) {
        if (Object.keys(item.kind)[0] === 'strum' && inSegment(box, item.tick)) {
          columns.push(layout.tickToX(box, item.tick));
        }
      }
    }
    if (metrics.showChordDiagrams) {
      for (const span of box.measure.chords || []) {
        if (inSegment(box, span.start_tick)) columns.push(layout.tickToX(box, span.start_tick));
      }
    }
    if (metrics.lyricRowHeight) {
      for (const lyric of box.measure.lyrics || []) {
        if (inSegment(box, lyric.tick)) columns.push(layout.tickToX(box, lyric.tick));
      }
    }
  }
  return columns.some((x) => x >= left && x <= right);
}

function tieY(y, side, offset) {
  return side === 'above' ? y - offset : y + offset;
}

function drawTiePath(out, color, side, part, x1, y1, x2, y2) {
  const span = Math.abs(x2 - x1);
  const cx = (x1 + x2) / 2;
  // 拱高随弧长自适应：短弧（密排 / 端点夹紧兜底）拱得低，长弧更舒展，夹在 2.2–6px。
  const arch = Math.max(2.2, Math.min(6, span * 0.38));
  const cy = side === 'above' ? Math.min(y1, y2) - arch : Math.max(y1, y2) + arch;
  out.push(`<path class="tie-arc" data-tie-side="${side}" data-tie-part="${part}" d="M ${round(x1)} ${round(y1)} Q ${round(cx)} ${round(cy)} ${round(x2)} ${round(y2)}" fill="none" stroke="${color.modifier}" stroke-width="1.2" stroke-linecap="round"/>`);
}

function addTieWarning(layout, message) {
  if (!Array.isArray(layout.issues)) layout.issues = [];
  layout.issues.push({ level: 'Warning', code: 'tie', message });
}

function drawPlayhead(out, score, layout, color, tick) {
  const pos = locateTick(score, layout, tick);
  if (!pos) return;
  if (layout.pair) {
    const measureIndex = pos.measure?.index;
    const rows = (layout.systems || []).filter((system) => (
      (system.measures || []).some((box) => box.index === measureIndex)
    ));
    if (rows.length) {
      const yTop = Math.min(...rows.map((system) => system.staffTop));
      const yBottom = Math.max(...rows.map((system) => system.staffBottom + 38));
      out.push(`<line class="playhead" data-role="playhead" x1="${round(pos.x)}" y1="${round(yTop)}" x2="${round(pos.x)}" y2="${round(yBottom)}" stroke="${color.accent}" stroke-width="1.5" stroke-opacity="0.6"/>`);
      return;
    }
  }
  out.push(`<line class="playhead" data-role="playhead" x1="${round(pos.x)}" y1="${round(pos.yTop)}" x2="${round(pos.x)}" y2="${round(pos.yBottom)}" stroke="${color.accent}" stroke-width="1.5" stroke-opacity="0.6"/>`);
}

function text(x, y, content, { size, weight, fill, anchor, className = '' }) {
  const escaped = String(content)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const classAttr = className ? ` class="${className}"` : '';
  return `<text${classAttr} x="${round(x)}" y="${round(y)}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" dominant-baseline="middle">${escaped}</text>`;
}

function round(n) {
  return Math.round(n * 10) / 10;
}
