// B5-d：导出分页。只把 layout.systems 按导出页高分组，不重排、不画图。
// 屏幕分页归 score-paginate；这里补导出需要的页高、长图上限与文件名。

import { paginateSystems } from './score-paginate.js';

export const EXPORT_PAGE_HEIGHT = 1120;
export const EXPORT_MAX_SIDE = 8000;
export const EXPORT_SCALE = 2;

// 导出的整页必须把最高的 system 完整装下，避免和屏幕 page-overflow 一样被 viewBox 裁掉。
// 页尾仍留白，不拉伸 system。
export function exportPagePlan(layout, options = {}) {
  const systems = Array.isArray(layout?.systems) ? layout.systems : [];
  const requested = Math.max(240, Number(options.pageHeight) || EXPORT_PAGE_HEIGHT);
  const tallest = systems.reduce((max, system) => Math.max(max, Number(system?.height) || 0), 0);
  const pageHeight = Math.max(requested, Math.ceil(tallest + 24));
  const paged = paginateSystems(systems, pageHeight);

  return {
    pageHeight,
    width: Math.max(0, Number(layout?.width) || 0),
    pages: paged.pages.map((page) => ({
      ...page,
      exportHeight: pageHeight,
      width: Math.max(0, Number(layout?.width) || 0)
    })),
    issues: paged.issues
  };
}

export function canExportLongImage(layout, options = {}) {
  const scale = Number(options.scale) || EXPORT_SCALE;
  const maxSide = Number(options.maxSide) || EXPORT_MAX_SIDE;
  const width = Math.max(0, Number(layout?.width) || 0);
  const height = Math.max(0, Number(layout?.height) || 0);
  return width * scale <= maxSide && height * scale <= maxSide;
}

export function safeFileStem(title, fallback = 'score') {
  const raw = String(title || fallback)
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  return raw || fallback;
}
