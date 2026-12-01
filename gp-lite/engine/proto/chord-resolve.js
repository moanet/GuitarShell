// B9 · 谱面取指法：手工库优先，查不到才用生成候选补图。
// lookupChord 仍然只查手工库；这里单独做 fallback，避免污染“手工命中”的语义。

import { lookupChord } from './chord-library.js';
import { bestVoicing } from './chord-voicing.js';

const DEFAULT_MAX_FRET = 5;
const CACHE = new Map();

/**
 * 谱面渲染用：返回可直接交给 renderChordDiagram 的条目。
 * @param {string} name
 * @param {{maxFret?: number}} options
 */
export function resolveChordEntry(name, options = {}) {
  const key = String(name == null ? '' : name).trim();
  if (!key) return null;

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
