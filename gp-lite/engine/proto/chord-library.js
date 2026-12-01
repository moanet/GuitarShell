// 内置和弦指法表（ChordDiagram v0.1 §1）
// frets 顺序固定为 6 弦 → 1 弦：0 = 空弦，-1 = 制音，正整数 = 绝对品位。
// barre = { fret, from, to }，from 为大编号弦、to 为小编号弦。
// 指序（fingers）暂不收录：0.85 缩放后圆点直径 5.95 dp < 7 dp，规范要求省略数字。

import { parseChordSymbol } from './chord-symbol.js';

const RAW_CHORDS = [
  // 大三和弦
  { name: 'C', frets: [-1, 3, 2, 0, 1, 0] },
  { name: 'C/G', frets: [3, 3, 2, 0, 1, 0] },
  { name: 'G', frets: [3, 2, 0, 0, 0, 3] },
  { name: 'D', frets: [-1, -1, 0, 2, 3, 2] },
  { name: 'A', frets: [-1, 0, 2, 2, 2, 0] },
  { name: 'E', frets: [0, 2, 2, 1, 0, 0] },
  { name: 'F', frets: [1, 3, 3, 2, 1, 1], barres: [{ fret: 1, from: 6, to: 1 }] },
  { name: 'B', frets: [-1, 2, 4, 4, 4, 2], barres: [{ fret: 2, from: 5, to: 1 }] },
  { name: 'Bb', frets: [-1, 1, 3, 3, 3, 1], barres: [{ fret: 1, from: 5, to: 1 }] },
  { name: 'F#', frets: [2, 4, 4, 3, 2, 2], barres: [{ fret: 2, from: 6, to: 1 }] },

  // 小三和弦
  { name: 'Am', frets: [-1, 0, 2, 2, 1, 0] },
  { name: 'Em', frets: [0, 2, 2, 0, 0, 0] },
  { name: 'Dm', frets: [-1, -1, 0, 2, 3, 1] },
  { name: 'Bm', frets: [-1, 2, 4, 4, 3, 2], barres: [{ fret: 2, from: 5, to: 1 }] },
  { name: 'Cm', frets: [-1, 3, 5, 5, 4, 3], barres: [{ fret: 3, from: 5, to: 1 }] },
  { name: 'Gm', frets: [3, 5, 5, 3, 3, 3], barres: [{ fret: 3, from: 6, to: 1 }] },
  { name: 'Fm', frets: [1, 3, 3, 1, 1, 1], barres: [{ fret: 1, from: 6, to: 1 }] },
  { name: 'F#m', frets: [2, 4, 4, 2, 2, 2], barres: [{ fret: 2, from: 6, to: 1 }] },
  { name: 'C#m', frets: [-1, 4, 6, 6, 5, 4], barres: [{ fret: 4, from: 5, to: 1 }] },

  // 属七
  { name: 'C7', frets: [-1, 3, 2, 3, 1, 0] },
  { name: 'G7', frets: [3, 2, 0, 0, 0, 1] },
  { name: 'D7', frets: [-1, -1, 0, 2, 1, 2] },
  { name: 'A7', frets: [-1, 0, 2, 0, 2, 0] },
  { name: 'E7', frets: [0, 2, 0, 1, 0, 0] },
  { name: 'B7', frets: [-1, 2, 1, 2, 0, 2] },

  // 小七
  { name: 'Am7', frets: [-1, 0, 2, 0, 1, 0] },
  { name: 'Em7', frets: [0, 2, 0, 0, 0, 0] },
  { name: 'Dm7', frets: [-1, -1, 0, 2, 1, 1] },
  { name: 'Bm7', frets: [-1, 2, 4, 2, 3, 2], barres: [{ fret: 2, from: 5, to: 1 }] },
  { name: 'F#m7', frets: [2, 4, 2, 2, 2, 2], barres: [{ fret: 2, from: 6, to: 1 }] },
  { name: 'C#m7', frets: [-1, 4, 6, 4, 5, 4], barres: [{ fret: 4, from: 5, to: 1 }] },

  // 大七
  { name: 'Cmaj7', frets: [-1, 3, 2, 0, 0, 0] },
  { name: 'Gmaj7', frets: [3, 2, 0, 0, 0, 2] },
  { name: 'Dmaj7', frets: [-1, -1, 0, 2, 2, 2] },
  { name: 'Amaj7', frets: [-1, 0, 2, 1, 2, 0] },
  { name: 'Emaj7', frets: [0, 2, 1, 1, 0, 0] },
  { name: 'Fmaj7', frets: [-1, 3, 3, 2, 1, 0] },

  // sus / add
  { name: 'Dsus4', frets: [-1, -1, 0, 2, 3, 3] },
  { name: 'Asus4', frets: [-1, 0, 2, 2, 3, 0] },
  { name: 'Esus4', frets: [0, 2, 2, 2, 0, 0] },
  { name: 'Dsus2', frets: [-1, -1, 0, 2, 3, 0] },
  { name: 'Asus2', frets: [-1, 0, 2, 2, 0, 0] },
  { name: 'Gsus4', frets: [3, 3, 0, 0, 1, 3] },
  { name: 'Cadd9', frets: [-1, 3, 2, 0, 3, 3] }
];

export const CHORD_LIBRARY = RAW_CHORDS.map((entry) => {
  const meta = parseChordSymbol(entry.name);
  return {
    ...entry,
    root: meta?.root ?? null,
    quality: meta?.quality ?? null,
    bass: meta?.bass ?? null,
    canonical: meta?.canonical ?? entry.name,
    aliases: meta?.aliases ?? [],
    source: 'manual'
  };
});

const BY_NAME = new Map(CHORD_LIBRARY.map((entry) => [entry.name, entry]));
const BY_CANONICAL = new Map(CHORD_LIBRARY.map((entry) => [entry.canonical, entry]));

export function lookupChord(name) {
  const key = String(name == null ? '' : name).trim();
  if (!key) return null;

  // 先保留旧的精确匹配；之后才做别名/slash 归一。
  const exact = BY_NAME.get(key);
  if (exact) return exact;

  const parsed = parseChordSymbol(key);
  if (!parsed) return null;

  // slash 只认库中真实存在的 slash shape；绝不回退成 base chord。
  // 例如 C/G 不能返回 C 的指法，否则最低音会弹错。
  return BY_CANONICAL.get(parsed.canonical) || null;
}

export function chordNames() {
  return CHORD_LIBRARY.map((entry) => entry.name);
}

// 显示窗口：base = 窗口最高一品（1 表示从空弦/一品起始）
// 规则：最高品位 <= 4 时从 1 品起；超过 4 品时窗口贴到最高品，左侧标「{base}fr」。
export function chordWindow(entry) {
  const fretted = entry.frets.filter((f) => f > 0);
  const maxFret = fretted.length ? Math.max(...fretted) : 0;
  if (maxFret <= 4) return { base: 1, maxFret, label: null };
  let base = Math.min(...fretted);
  if (maxFret - base > 3) base = maxFret - 3;
  if (base < 1) base = 1;
  return { base, maxFret, label: `${base}fr` };
}

export const DIAGRAM_TOKENS = {
  width: 40,
  stringGap: 7,
  fretGap: 10,
  fretCount: 4,
  dotRadius: 3.5,
  barreHeight: 4,
  openRadius: 2,
  nutWidth: 2.5,
  lineWidth: 1,
  fontSize: 8,
  markSpace: 6, // nut 上方给 ○ / × 留的高度
  fLabelWidth: 12 // 高把位「3fr」的左侧预留
};

export function diagramMetrics(scale = 1) {
  const s = scale;
  return {
    width: DIAGRAM_TOKENS.width * s,
    height: DIAGRAM_TOKENS.fretGap * DIAGRAM_TOKENS.fretCount * s,
    stringGap: DIAGRAM_TOKENS.stringGap * s,
    fretGap: DIAGRAM_TOKENS.fretGap * s,
    dotRadius: DIAGRAM_TOKENS.dotRadius * s,
    barreHeight: DIAGRAM_TOKENS.barreHeight * s,
    openRadius: DIAGRAM_TOKENS.openRadius * s,
    nutWidth: DIAGRAM_TOKENS.nutWidth * s,
    lineWidth: DIAGRAM_TOKENS.lineWidth * s,
    fontSize: DIAGRAM_TOKENS.fontSize * s,
    markSpace: DIAGRAM_TOKENS.markSpace * s,
    sidePad: (DIAGRAM_TOKENS.width - DIAGRAM_TOKENS.stringGap * 5) / 2 * s,
    slotHeight: (DIAGRAM_TOKENS.width + DIAGRAM_TOKENS.markSpace) * s
  };
}

// 高把位时左侧要多留「{n}fr」的宽度，图宽不能只按 40 dp 算
export function diagramWidth(entry, scale = 1) {
  const gutter = chordWindow(entry).label ? DIAGRAM_TOKENS.fLabelWidth : 0;
  return (DIAGRAM_TOKENS.width + gutter) * scale;
}

// 六线谱里的统一缩放：TabView §5 的 tab_diagram_scale
export const TAB_DIAGRAM_SCALE = 0.85;
