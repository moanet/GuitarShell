// B5-c：屏幕分页。只把 layout.systems 按页高分组，不重排、不画图。
// 约束：system 不跨页；单个 system 高于页高时保留整页并报 Warning，不静默截断。

export function paginateSystems(systems, pageHeight, options = {}) {
  const list = Array.isArray(systems) ? systems : [];
  const height = Math.max(1, Number(pageHeight) || Number(options.pageHeight) || 1);
  const pages = [];
  const issues = [];

  let start = 0;
  while (start < list.length) {
    const first = list[start];
    const y0 = Number(first?.y) || 0;
    const limit = y0 + height;
    let end = start;

    while (end < list.length) {
      const system = list[end];
      const bottom = (Number(system?.y) || 0) + (Number(system?.height) || 0);
      if (end > start && bottom > limit) break;
      end += 1;
      if (end === start + 1 && bottom > limit) {
        issues.push({
          level: 'Warning',
          code: 'page-overflow',
          message: `system ${system?.index ?? start} 高 ${Math.round(bottom - y0)}，超过页高 ${Math.round(height)}，按单 system 成页`
        });
        break;
      }
    }

    if (end <= start) end = start + 1;
    pages.push({
      index: pages.length,
      start,
      end,
      y0,
      y1: y0 + height,
      pageHeight: height,
      systems: list.slice(start, end)
    });
    start = end;
  }

  return { pages, issues, pageHeight: height };
}

export function pageIndexForSystem(pages, system) {
  if (!Array.isArray(pages) || !system) return -1;
  const index = pages.findIndex((page) => page.systems.some((item) => (
    item === system || item.index === system.index
  )));
  return index;
}

export function pageIndexForMeasure(pages, measureIndex) {
  if (!Array.isArray(pages) || measureIndex == null) return -1;
  return pages.findIndex((page) => page.systems.some((system) => (
    (system.measures || []).some((box) => box.index === measureIndex)
  )));
}
