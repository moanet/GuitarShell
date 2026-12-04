// B9 · 谱面取指法：手工库优先，查不到才用生成候选补图。
// lookupChord 仍然只查手工库；这里单独做 fallback，避免污染“手工命中”的语义。

import { lookupChord } from './chord-library.js';
import { bestVoicing } from './chord-voicing.js';

const DEFAULT_MAX_FRET = 5;
const CACHE = new Map();

/**
 * 谱面渲染用：返回可直接交给 renderChordDiagram 的条目。
 * GP 自定义 Voicing 优先；缺失或不是 6 弦时回退手工库 / 生成候选。
 * @param {string} name
 * @param {{maxFret?: number, diagram?: object}} options
 */
export function resolveChordEntry(name, options = {}) {
  const key = String(name == null ? '' : name).trim();
  if (!key) return null;

  const fromGp = entryFromDiagram(key, options.diagram);
  if (fromGp) return fromGp;

  const maxFret = Math.max(1, Math.min(9, Number.isInteger(options.maxFret) ? options.maxFret : DEFAULT_MAX_FRET));
  const cacheKey = `${key}\u0000${maxFret}`;
  if (CACHE.has(cacheKey)) return CACHE.get(cacheKey);

  const manual = lookupChord(key);
  if (manual) {
    CACHE.set(cacheKey, manual);
    return manual;
  }

  const voicing = bestVoicing(key, { maxFret });
  if (!voicing) {
    CACHE.set(cacheKey, null);
    return null;
  }

  // 图上仍显示原和弦名；frets / barres 用生成结果。
  const entry = {
    ...voicing,
    name: key,
    generated: true
  };
  CACHE.set(cacheKey, entry);
  return entry;
}

export function clearChordResolveCache() {
  CACHE.clear();
}

/**
 * 把 GPIF 的 Diagram 转成谱面条目。
 * Diagram 的 fret 是相对 baseFret 的 0 基值：0 为开放弦，1 为 baseFret 那一品。
 * 缺失的弦按不发声处理，避免把“没弹”误画成空弦。
 */
export function entryFromDiagram(name, diagram) {
  if (!diagram || diagram.string_count !== 6) return null;

  const frets = Array(6).fill(-1);
  for (const item of diagram.frets || []) {
    const stringNo = Number(item.string);
    const fret = Number(item.fret);
    if (!Number.isInteger(stringNo) || stringNo < 1 || stringNo > 6) continue;
    if (!Number.isInteger(fret) || fret < 0) continue;
    const absolute = fret === 0 ? 0 : Math.max(1, Number(diagram.base_fret) || 1) + fret - 1;
    frets[6 - stringNo] = absolute;
  }
  if (!frets.some((fret) => fret >= 0)) return null;

  return {
    name: String(name == null ? '' : name).trim(),
    frets,
    barres: inferBarres(diagram),
    source: 'gp'
  };
}

// GP 的指法表会重复标同一根手指在同一品的两个落点，这就是横按。
// 只信 Fingering，不从“同品多点”猜，避免把普通多音和弦误画成横按。
function inferBarres(diagram) {
  const groups = new Map();
  for (const item of diagram.fingers || []) {
    const stringNo = Number(item.string);
    const fret = Number(item.fret);
    const finger = Number(item.finger);
    if (!Number.isInteger(stringNo) || stringNo < 1 || stringNo > 6) continue;
    if (!Number.isInteger(fret) || fret <= 0) continue;
    if (!Number.isInteger(finger) || finger < 1 || finger > 4) continue;
    const key = `${finger}:${fret}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ string: stringNo, fret });
  }

  const barres = [];
  for (const points of groups.values()) {
    if (points.length < 2) continue;
    const strings = points.map((point) => point.string);
    const from = Math.min(...strings);
    const to = Math.max(...strings);
    if (to - from < 2) continue;
    const relative = points[0].fret;
    const fret = Math.max(1, Number(diagram.base_fret) || 1) + relative - 1;
    if (!barres.some((barre) => barre.fret === fret && barre.from === from && barre.to === to)) {
      barres.push({ fret, from, to });
    }
  }
  return barres;
}
