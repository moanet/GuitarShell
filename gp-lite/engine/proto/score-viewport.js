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

// 双轨同屏时 A 行与 B 行是一个整体：跟随、裁切都必须按整段算，
// 否则播放 A 轨会把 B 轨底部符尾顶出视口。
export function spanForSystem(layout, system) {
  if (!system) return null;
  const systems = layout?.systems || [];
  const pairIndex = system.pairIndex;
  if (layout?.pair && Number.isInteger(pairIndex)) {
    const rows = systems.filter((item) => item.pairIndex === pairIndex);
    if (rows.length) {
      const top = Math.min(...rows.map((item) => Math.max(0, Number(item.y) || 0)));
      const bottom = Math.max(...rows.map((item) => Math.max(0, Number(item.y) || 0) + Math.max(0, Number(item.height) || 0)));
      return { top, bottom, height: bottom - top, systems: rows };
    }
  }
  const top = Math.max(0, Number(system.y) || 0);
  const height = Math.max(0, Number(system.height) || 0);
  return { top, bottom: top + height, height, systems: [system] };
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
// 段高于视口时 max(0,(view-spanHeight)/2)=0，退化为顶对齐；首尾内容受 0 / maxScrollTop 夹取，
// 自然不会出现大片空白。
export function followScrollTopForSpan(layout, span, scrollTop, viewportHeight) {
  if (!span) return null;
  const state = spanViewportState(span, scrollTop, viewportHeight);

  const view = Math.max(1, Number(viewportHeight) || 1);
  const spanHeight = Math.max(0, state.bottom - state.top);
  const centered = state.top - Math.max(0, (view - spanHeight) / 2);
  const target = Math.min(maxScrollTop(layout, view), Math.max(0, centered));
  const current = Math.max(0, Number(scrollTop) || 0);
  return Math.abs(target - current) < 1 ? null : target;
}
