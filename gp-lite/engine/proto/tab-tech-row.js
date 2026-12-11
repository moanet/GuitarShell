// 技术行（TAB_MARKING_SPEC §2）：文字/缩写类标记统一上移到第 1 弦上方，
// 谱内只保留必须指向弦位的形状（tie 弧、滑音线、h/p 弧、推弦箭头等）。

export const TECH_ROW = {
  gap: 6,        // 第 1 弦线到技术行底边的距离
  lineHeight: 9,
  fontSize: 8.5,
  maxRows: 2,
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

// 单个小节里每个 tick 上的标记（按 tick 升序返回数组）
export function techMarksForMeasure(measure) {
  const byTick = new Map();
  const push = (tick, mark) => {
    if (!byTick.has(tick)) byTick.set(tick, []);
    const list = byTick.get(tick);
    if (!list.some((entry) => entry.label === mark.label)) list.push(mark);
  };

  let lastPmTick = null;
  const items = [...(measure.items || [])].sort((a, b) => a.tick - b.tick);
  for (const item of items) {
    const name = Object.keys(item.kind || {})[0];
    if (name !== 'note' && name !== 'pluck') continue;
    const body = item.kind[name];
    const fret = body?.fret;

    if (fret?.palm_muted && lastPmTick === null) {
      push(item.tick, markOf('PM', 'palm'));
      lastPmTick = item.tick;
    }
    const harmonic = harmonicLabel(fret?.harmonic);
    if (harmonic) push(item.tick, markOf(harmonic, 'harmonic'));

    for (const modifier of item.modifiers || []) {
      if (modifier.vibrato) push(item.tick, markOf('vib.', 'vibrato'));
      if (modifier.hammer) push(item.tick, markOf('h', 'legato'));
      if (modifier.pull) push(item.tick, markOf('p', 'legato'));
      if (modifier.slide) push(item.tick, markOf('sl.', 'slide'));
      if (modifier.slide_in) push(item.tick, markOf('sl.in', 'slide'));
      const bendText = modifier.bend?.text ?? modifier.bend?.amount
        ?? modifier.prebend?.text ?? modifier.release?.text;
      if ((modifier.bend || modifier.prebend || modifier.release) && bendText) {
        push(item.tick, markOf(String(bendText), 'bend', 5));
      }
    }
  }

  return [...byTick.entries()]
    .map(([tick, marks]) => [tick, marks.sort((a, b) => a.order - b.order)])
    .sort((a, b) => a[0] - b[0]);
}

// 一个小节最多几行技术行（封顶 2 行）
export function techRowCount(measures) {
  let rows = 0;
  for (const measure of measures || []) {
    for (const [, marks] of techMarksForMeasure(measure)) {
      rows = Math.max(rows, Math.min(TECH_ROW.maxRows, marks.length));
    }
  }
  return rows;
}

// 技术行占用的垂直空间（0 表示无标记）
export function techRowHeight(rows) {
  return rows > 0 ? TECH_ROW.gap + TECH_ROW.lineHeight * rows : 0;
}