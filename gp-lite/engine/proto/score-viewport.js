// B5-a：长谱视口窗口计算。只算“哪些 system 进 DOM”，不画图、不碰 DOM。
// 约定：layout.systems 按 y 从上到下；system.y 是绝对坐标，system.height 含上下 padding。

export const DEFAULT_OVERSCAN = 1;

export function visibleSystemRange(layout, scrollTop, viewportHeight, overscan = DEFAULT_OVERSCAN) {
  const systems = layout?.systems || [];
  if (!systems.length) {
    return { start: 0, end: 0, systems: [], offsetY: 0, height: 0, firstIndex: -1, lastIndex: -1 };
  }

  const top = Math.max(0, Number(scrollTop) || 0);
  const height = Math.max(1, Number(viewportHeight) || 1);
  const bottom = top + height;

  let first = systems.findIndex((system) => system.y + system.height > top);
  if (first < 0) first = systems.length - 1;

  let last = first;
  while (last + 1 < systems.length && systems[last + 1].y < bottom) last += 1;

  const pad = Math.max(0, Math.floor(Number(overscan) || 0));
  const start = Math.max(0, first - pad);
  const end = Math.min(systems.length, last + pad + 1);
  const selected = systems.slice(start, end);
  const offsetY = selected[0].y;
  const lastSystem = selected[selected.length - 1];
  const windowHeight = Math.max(1, lastSystem.y + lastSystem.height - offsetY);

  return { start, end, systems: selected, offsetY, height: windowHeight, firstIndex: first, lastIndex: last };
}

// 记录“视口顶部落在哪个 system、离 system 顶多少”，用于改宽度后回到同一小节。
export function anchorForScroll(layout, scrollTop) {
  const systems = layout?.systems || [];
  if (!systems.length) return null;

  const top = Math.max(0, Number(scrollTop) || 0);
  let system = systems.find((item) => item.y + item.height > top) || systems[systems.length - 1];
  const box = system.measures?.[0];
  return {
    measureIndex: box?.index ?? null,
    systemIndex: system.index ?? 0,
    offset: Math.max(0, top - system.y)
  };
}

// 新 layout 里找到包含 anchor.measureIndex 的 system；找不到时退回原 systemIndex。
export function scrollTopForAnchor(layout, anchor, viewportHeight = 0) {
  const systems = layout?.systems || [];
  if (!systems.length || !anchor) return 0;

  let system = null;
  if (anchor.measureIndex != null) {
    system = systems.find((item) => item.measures?.some((box) => box.index === anchor.measureIndex)) || null;
  }
  if (!system) system = systems[Math.min(Math.max(0, anchor.systemIndex || 0), systems.length - 1)];

  const max = maxScrollTop(layout, viewportHeight);
  return Math.min(max, Math.max(0, system.y + (anchor.offset || 0)));
}

export function maxScrollTop(layout, viewportHeight = 0) {
  const total = Math.max(0, Number(layout?.height) || 0);
  const view = Math.max(0, Number(viewportHeight) || 0);
  return Math.max(0, total - view);
}

// B5-b：播放跟随只看“当前 system 是否在视口舒适区”，不逐 tick 平滑追。
// 舒适区默认是视口 18%–82%；超出后才滚，滚到 system 顶部落在视口 1/3。
export const FOLLOW_EDGE_TOP = 0.18;
export const FOLLOW_EDGE_BOTTOM = 0.82;
export const FOLLOW_TARGET_RATIO = 1 / 3;

export function systemViewportState(layout, system, scrollTop, viewportHeight) {
  const top = Math.max(0, Number(scrollTop) || 0);
  const view = Math.max(1, Number(viewportHeight) || 1);
  const y = Math.max(0, Number(system?.y) || 0);
  const bottom = y + Math.max(0, Number(system?.height) || 0);
  const viewBottom = top + view;
  const edgeTop = top + view * FOLLOW_EDGE_TOP;
  const edgeBottom = top + view * FOLLOW_EDGE_BOTTOM;
  return {
    top: y,
    bottom,
    visible: bottom > top && y < viewBottom,
    comfortable: y >= edgeTop && bottom <= edgeBottom
  };
}

// 返回需要滚到的 scrollTop；已经在舒适区、或目标与当前一致时返回 null。
export function followScrollTop(layout, system, scrollTop, viewportHeight, options = {}) {
  if (!system) return null;
  const state = systemViewportState(layout, system, scrollTop, viewportHeight);
  if (state.comfortable) return null;

  const view = Math.max(1, Number(viewportHeight) || 1);
  const targetRatio = Number.isFinite(Number(options.targetRatio))
    ? Math.min(0.9, Math.max(0.1, Number(options.targetRatio)))
    : FOLLOW_TARGET_RATIO;
  const target = Math.min(
    maxScrollTop(layout, view),
    Math.max(0, state.top - view * targetRatio)
  );
  const current = Math.max(0, Number(scrollTop) || 0);
  return Math.abs(target - current) < 1 ? null : target;
}

// 六线谱「视觉谱表行」锚点：system 预留盒为和弦图 / 调弦 / 技术行 / 歌词等可选层预留了固定高度，
// 普通行这些层为空，盒中心会比实际谱表（六线谱 + 符杠节奏层）中心偏上；横屏矮视口下该偏差肉眼可见。
// 锚点取「小节号 / 谱表上沿 staffTop-6 → 符杠节奏层底 staffBottom+30」，无 staffTop 字段时返回 null。
// 常量与 tab-layout.js（TAB_LAYER.rhythmLaneHeight=30）、tab-render-svg.js（小节号绘于 staffTop-6）对齐。
const VISUAL_TOP_PAD = 6;
const RHYTHM_LANE_HEIGHT = 30;
function visualAnchorOf(rows) {
  const list = (rows || []).filter((item) => item && Number.isFinite(Number(item.staffTop)));
  if (!list.length) return null;
  const top = Math.min(...list.map((item) => Number(item.staffTop) - VISUAL_TOP_PAD));
  const bottom = Math.max(...list.map((item) => {
    const staffTop = Number(item.staffTop);
    const staffBottom = Number.isFinite(Number(item.staffBottom))
      ? Number(item.staffBottom)
      : staffTop + 16 * 5;
    return staffBottom + RHYTHM_LANE_HEIGHT;
  }));
  return { top, bottom, height: bottom - top, center: (top + bottom) / 2 };
}

// 双轨同屏时 A 行与 B 行是一个整体：跟随、裁切都必须按整段算，
// 否则播放 A 轨会把 B 轨底部符尾顶出视口。
export function spanForSystem(layout, system) {
  if (!system) return null;
  const systems = layout?.systems || [];
  const pairIndex = system.pairIndex;
  let rows = [system];
  if (layout?.pair && Number.isInteger(pairIndex)) {
    const paired = systems.filter((item) => item.pairIndex === pairIndex);
    if (paired.length) rows = paired;
  }
  const top = Math.min(...rows.map((item) => Math.max(0, Number(item.y) || 0)));
  const bottom = Math.max(...rows.map((item) => Math.max(0, Number(item.y) || 0) + Math.max(0, Number(item.height) || 0)));
  return { top, bottom, height: bottom - top, systems: rows, visual: visualAnchorOf(rows) };
}

export function spanViewportState(span, scrollTop, viewportHeight) {
  const top = Math.max(0, Number(scrollTop) || 0);
  const view = Math.max(1, Number(viewportHeight) || 1);
  const y = Math.max(0, Number(span?.top) || 0);
  const bottom = Math.max(y, Number(span?.bottom) || y);
  const edgeTop = top + view * FOLLOW_EDGE_TOP;
  const edgeBottom = top + view * FOLLOW_EDGE_BOTTOM;
  return {
    top: y,
    bottom,
    visible: bottom > top && y < top + view,
    comfortable: y >= edgeTop && bottom <= edgeBottom
  };
}

// 整段跟随：每次进入新行都把这一整段（双轨=A 行+B 行）放到视口正中，一次滚到位。
// P1.1：不再因“已落在 18%–82% 舒适带”而跳过居中——播放跟随时当前行始终居中（瞬时跳变）。
// P1.2：新增可选 centerY（期望行中心落在滚动容器视口内的 y，相对容器顶部；缺省 = view/2 容器正中）。
//   横屏矮视口顶部有标题栏，容器中心比整个屏幕中心偏下，调用方可传「屏幕中心在容器坐标系的位置」
//   让当前行对齐整个屏幕正中。
// P1.2：新增可选 anchor：'visual' 时对齐六线谱「视觉谱表行」中心（span.visual，谱表+符杠层），
//   用于横屏——system 预留盒含和弦/技术行等空层，盒中心比实际谱表偏上；缺省 'box' 用整个预留盒中心
//   （竖屏 P1.1 已认可，保持不变）。段高于视口时退化为顶对齐；首尾内容受 0 / maxScrollTop 夹取。
export function followScrollTopForSpan(layout, span, scrollTop, viewportHeight, centerY, anchor, viewBottom) {
  if (!span) return null;
  const state = spanViewportState(span, scrollTop, viewportHeight);

  const view = Math.max(1, Number(viewportHeight) || 1);
  const center = Number.isFinite(Number(centerY)) ? Math.max(0, Number(centerY)) : view / 2;
  const visual = anchor === 'visual' ? span.visual : null;
  const aTop = visual ? visual.top : state.top;
  const aBottom = visual ? visual.bottom : state.bottom;
  const anchorHeight = Math.max(0, aBottom - aTop);
  // 可视区底 y：横屏底部悬浮条预留 padding 不应被谱面盖住；缺省 = 视口物理底。
  const bottom = Number.isFinite(Number(viewBottom)) ? Math.max(0, Number(viewBottom)) : view;

  // 末行：谱表底部贴可视区底部，不再居中。否则末行预留盒底部空层会把谱表顶偏，
  // 视觉上最后一行偏下、谱底与界面底不齐。
  const systems = layout?.systems || [];
  const lastSystem = systems[systems.length - 1];
  const isLast = Boolean(lastSystem && span.systems.includes(lastSystem));

  const target = isLast
    ? aBottom - bottom
    : aTop - Math.max(0, center - anchorHeight / 2);
  // 夹取上限按可视高（扣掉悬浮条预留）：末行才能滚到可视底对齐位，不被压进预留区。
  const maxScroll = Math.max(0, Number(layout?.height) || 0) - bottom;
  const clamped = Math.min(maxScroll, Math.max(0, target));
  const current = Math.max(0, Number(scrollTop) || 0);
  return Math.abs(clamped - current) < 1 ? null : clamped;
}
