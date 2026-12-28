// 技术行（TAB_MARKING_SPEC §2）：文字/缩写类标记统一上移到第 1 弦上方，
// 谱内只保留必须指向弦位的形状（tie 弧、滑音线、h/p 弧、推弦箭头等）。

export const TECH_ROW = {
  gap: 6,        // 第 1 弦线到技术行底边的距离
  lineHeight: 9,
  fontSize: 8.5,
  maxRows: 3,
  minFont: 7.5
};

// 优先级：数字越小越靠下（离谱面越近），冲突时低优先级先让位
const PRIORITY = { PM: 0, 'sl.': 1, 'sl.in': 1, h: 2, p: 2, 'vib.': 3, AH: 4, NH: 4, PH: 4 };

const markOf = (label, kind, order) => ({ label, kind, order: PRIORITY[label] ?? order ?? 9 });

function harmonicLabel(info) {
  if (info === undefined || info === null) return null;
  const type = typeof info === 'object' ? info.type : 'natural';
  if (type === 'artificial') return 'AH';
  if (type === 'pinch') return 'PH';
  return 'NH';
}

// 同弦上所有发声 tick（升序、去重），用来给「跨音」标记找落点。
function noteTicksByString(measure) {
  const map = new Map();
  const items = [...(measure.items || [])].sort((a, b) => a.tick - b.tick);
  for (const item of items) {
    const name = Object.keys(item.kind || {})[0];
    if (name !== 'note' && name !== 'pluck') continue;
    const stringNo = item.kind[name]?.string;
    if (!stringNo) continue;
    if (!map.has(stringNo)) map.set(stringNo, []);
    const list = map.get(stringNo);
    if (list[list.length - 1] !== item.tick) list.push(item.tick);
  }
  return map;
}

// 跨音标记（h / p / sl. / sl.in）落在前后两个音中间，而不是挂在起音右侧：
// 起点与终点各取一半 tick，渲染时按 tick→x 插值就是视觉中点。
function spanPlacement(ticks, tick, direction) {
  const index = ticks.indexOf(tick);
  if (index < 0) return tick;
  const neighbour = direction === 'next' ? ticks[index + 1] : ticks[index - 1];
  if (neighbour === undefined) return tick;
  return (tick + neighbour) / 2;
}

// 单个装饰音本身带击 / 勾时（GP 把「0 击到 2」写成 2 前面的小 0），
// 真正的连接是「装饰音 → 主音」，标记要跟着这条短弧走，不能落在上一个音到本音的中点。
function graceLeadTicks(item) {
  const grace = (item?.modifiers || []).find((m) => m.grace)?.grace;
  if (!grace) return 0;
  const notes = Array.isArray(grace?.notes) && grace.notes.length ? grace.notes : [grace];
  if (notes.length !== 1 || !notes[0]?.hopo_origin) return 0;
  return Number(notes[0].lead_ticks) || 60;
}

// 单个小节里每个落点上的标记（按落点 tick 升序返回数组）
export function techMarksForMeasure(measure) {
  const byTick = new Map();
  const push = (tick, mark) => {
    if (!byTick.has(tick)) byTick.set(tick, []);
    const list = byTick.get(tick);
    if (!list.some((entry) => entry.label === mark.label)) list.push(mark);
  };

  const ticksByString = noteTicksByString(measure);
  const itemAt = new Map();
  for (const item of measure.items || []) {
    const name = Object.keys(item.kind || {})[0];
    if (name !== 'note' && name !== 'pluck') continue;
    const stringNo = item.kind[name]?.string;
    if (!stringNo) continue;
    itemAt.set(`${stringNo}:${item.tick}`, item);
  }
  // 击 / 勾弦落点：目标音若带单装饰音击勾，标记前移到「装饰音 → 主音」的弧心
  const legatoPlacement = (item, stringNo) => {
    const ticks = ticksByString.get(stringNo) || [];
    const index = ticks.indexOf(item.tick);
    if (index < 0) return item.tick;
    const nextTick = ticks[index + 1];
    const base = spanPlacement(ticks, item.tick, 'next');
    if (nextTick === undefined) return base;
    const lead = graceLeadTicks(itemAt.get(`${stringNo}:${nextTick}`));
    return lead ? nextTick - lead / 2 : base;
  };
  let lastPmTick = null;
  const items = [...(measure.items || [])].sort((a, b) => a.tick - b.tick);
  for (const item of items) {
    const name = Object.keys(item.kind || {})[0];
    if (name !== 'note' && name !== 'pluck') continue;
    const body = item.kind[name];
    const fret = body?.fret;
    const stringNo = body?.string;

    if (fret?.palm_muted && lastPmTick === null) {
      push(item.tick, markOf('PM', 'palm'));
      lastPmTick = item.tick;
    }
    const harmonic = harmonicLabel(fret?.harmonic);
    if (harmonic) push(item.tick, markOf(harmonic, 'harmonic'));

    for (const modifier of item.modifiers || []) {
      if (modifier.vibrato) push(item.tick, markOf('vib.', 'vibrato'));
      if (modifier.hammer) push(legatoPlacement(item, stringNo), markOf('h', 'legato'));
      if (modifier.pull) push(legatoPlacement(item, stringNo), markOf('p', 'legato'));
      if (modifier.slide) push(spanPlacement(ticksByString.get(stringNo) || [], item.tick, 'next'), markOf('sl.', 'slide'));
      if (modifier.slide_in) push(spanPlacement(ticksByString.get(stringNo) || [], item.tick, 'prev'), markOf('sl.in', 'slide'));
      const bendText = modifier.bend?.text ?? modifier.bend?.amount
        ?? modifier.prebend?.text ?? modifier.release?.text;
      if ((modifier.bend || modifier.prebend || modifier.release) && bendText) {
        push(item.tick, markOf(String(bendText), 'bend', 5));
      }
    }
  }

  return [...byTick.entries()]
    .map(([tick, marks]) => ({ tick, marks: marks.sort((a, b) => a.order - b.order) }))
    .sort((a, b) => a.tick - b.tick);
}

// 一个小节最多几行技术行（封顶 2 行）
export function techRowCount(measures) {
  let rows = 0;
  for (const measure of measures || []) {
    for (const entry of techMarksForMeasure(measure)) {
      rows = Math.max(rows, Math.min(TECH_ROW.maxRows, entry.marks.length));
    }
  }
  return rows;
}

// 技术行占用的垂直空间（0 表示无标记）
// options.compact（0.4.2 C2）：横屏矮视口收紧档，间距 6→4、行高 9→8，单行 15→12
export function techRowHeight(rows, options = {}) {
  if (!(rows > 0)) return 0;
  const compact = Boolean(options.compact);
  const gap = compact ? 4 : TECH_ROW.gap;
  const lineHeight = compact ? 8 : TECH_ROW.lineHeight;
  return gap + lineHeight * rows;
}