// 和弦指法图绘制（ChordDiagram v0.1）：只画图，不决定位置
// 六个弦位从 6 弦（左）到 1 弦（右）；0.85 缩放下圆点直径 5.95 dp，按规范省略指序数字。

import { chordWindow, diagramMetrics } from './chord-library.js';

const FONT = "Inter, 'Helvetica Neue', Arial, sans-serif";

export function renderChordDiagram(out, entry, x, slotTop, options = {}) {
  const scale = options.scale ?? 0.85;
  const color = options.color || {};
  const m = diagramMetrics(scale);
  const win = chordWindow(entry);
  const gutter = win.label ? 12 * scale : 0; // 留给「{n}fr」
  const gridX = x + gutter;
  const stringX = (i) => gridX + m.sidePad + i * m.stringGap; // i = 0 → 6 弦
  const boxY = slotTop + m.markSpace;
  const boxH = m.height;

  const sourceAttr = entry.source === 'gp' ? ' data-source="gp"' : '';
  out.push(`<g class="chord-diagram" data-chord="${escapeAttr(entry.name)}" data-base-fret="${win.base}"${sourceAttr}>`);

  // 1. 弦线
  for (let i = 0; i < 6; i += 1) {
    out.push(`<line x1="${round(stringX(i))}" y1="${round(boxY)}" x2="${round(stringX(i))}" y2="${round(boxY + boxH)}" stroke="${color.diagramLine}" stroke-width="${round(m.lineWidth)}"/>`);
  }

  // 2. 品格线（含顶部 nut，base=1 时加粗；最后一条即底框）
  for (let j = 0; j <= 4; j += 1) {
    const y = boxY + j * m.fretGap;
    const isNut = j === 0;
    const w = isNut && win.base === 1 ? m.nutWidth : m.lineWidth;
    out.push(`<line x1="${round(stringX(0))}" y1="${round(y)}" x2="${round(stringX(5))}" y2="${round(y)}" stroke="${color.diagramLine}" stroke-width="${round(w)}"/>`);
  }

  // 3. 空弦 ○ / 制音 ×（nut 上方）
  const markY = boxY - m.markSpace + m.openRadius;
  entry.frets.forEach((fret, i) => {
    if (fret === 0) {
      out.push(`<circle cx="${round(stringX(i))}" cy="${round(markY)}" r="${round(m.openRadius)}" fill="none" stroke="${color.diagramMark}" stroke-width="${round(m.lineWidth)}"/>`);
    } else if (fret < 0) {
      const d = m.openRadius * 1.05;
      out.push(`<line x1="${round(stringX(i) - d)}" y1="${round(markY - d)}" x2="${round(stringX(i) + d)}" y2="${round(markY + d)}" stroke="${color.diagramMark}" stroke-width="${round(m.lineWidth)}"/>`);
      out.push(`<line x1="${round(stringX(i) - d)}" y1="${round(markY + d)}" x2="${round(stringX(i) + d)}" y2="${round(markY - d)}" stroke="${color.diagramMark}" stroke-width="${round(m.lineWidth)}"/>`);
    }
  });

  // 4. 横按胶囊（先画，避免盖住按弦点）
  for (const barre of entry.barres || []) {
    const rel = barre.fret - win.base + 1;
    if (rel < 1 || rel > 4) continue;
    const from = stringX(6 - barre.from);
    const to = stringX(6 - barre.to);
    const left = Math.min(from, to) - m.sidePad * 0.35;
    const right = Math.max(from, to) + m.sidePad * 0.35;
    const cy = boxY + (rel - 0.5) * m.fretGap;
    out.push(`<rect x="${round(left)}" y="${round(cy - m.barreHeight / 2)}" width="${round(right - left)}" height="${round(m.barreHeight)}" rx="${round(m.barreHeight / 2)}" fill="${color.diagramDot}"/>`);
  }

  // 5. 按弦点（相对品位落格）
  entry.frets.forEach((fret, i) => {
    if (fret <= 0) return;
    const rel = fret - win.base + 1;
    if (rel < 1 || rel > 4) return;
    out.push(`<circle cx="${round(stringX(i))}" cy="${round(boxY + (rel - 0.5) * m.fretGap)}" r="${round(m.dotRadius)}" fill="${color.diagramDot}"/>`);
  });

  // 6. 高把位标记（base > 1）
  if (win.label) {
    out.push(text(stringX(0) - 2, boxY + m.fretGap * 0.55, win.label, {
      size: m.fontSize,
      weight: 600,
      fill: color.diagramLabel,
      anchor: 'end'
    }));
  }

  out.push('</g>');
  return { width: gutter + m.width, height: m.slotHeight, base: win.base, label: win.label, gutter };
}

function text(x, y, content, { size, weight, fill, anchor }) {
  return `<text x="${round(x)}" y="${round(y)}" font-family="${FONT}" font-size="${round(size)}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" dominant-baseline="middle">${escapeText(content)}</text>`;
}

function escapeText(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeAttr(value) {
  return escapeText(value).replace(/"/g, '&quot;');
}

function round(n) {
  return Math.round(n * 10) / 10;
}
