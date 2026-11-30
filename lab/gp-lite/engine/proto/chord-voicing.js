// B9 · 指板搜索与候选排序（纯函数，不直接改渲染）
// 输入和弦符号，输出可弹的 frets / barres / 分数 / 理由。
// 所有候选都必须通过 validateVoicing；slash 必须校验最低音。

import {
  parseChordSymbol,
  notePitchClass,
  noteAtFret,
  pitchClassName,
  validateVoicing,
  QUALITY_REQUIRED
} from './chord-symbol.js';

const DEFAULT_MAX_FRET = 5;
const DEFAULT_MAX_RESULTS = 6;
const FALLBACK_QUALITIES = new Set(['add9', 'sus2', 'sus4']);

function range(max) {
  return Array.from({ length: max + 1 }, (_, i) => i);
}

function soundingNotes(frets) {
  const notes = [];
  frets.forEach((fret, index) => {
    const string = 6 - index;
    if (!Number.isInteger(fret) || fret < 0) return;
    const midi = noteAtFret(string, fret);
    if (midi == null) return;
    notes.push({ string, fret, midi, pc: midi % 12 });
  });
  return notes;
}

function inferBarres(frets) {
  const best = [];
  const maxFret = Math.max(0, ...frets.filter((fret) => fret > 0));
  for (let fret = 1; fret <= maxFret; fret += 1) {
    const strings = frets
      .map((value, index) => (value === fret ? 6 - index : null))
      .filter(Boolean);
    if (strings.length < 2) continue;
    const from = Math.max(...strings);
    const to = Math.min(...strings);
    if (from - to < 3) continue;
    const covered = [];
    for (let string = from; string >= to; string -= 1) covered.push(string);
    if (!covered.every((string) => (frets[6 - string] ?? -1) >= fret)) continue;
    best.push({ fret, from, to, width: from - to });
  }
  best.sort((a, b) => b.width - a.width || a.fret - b.fret);
  return best.length ? [{ fret: best[0].fret, from: best[0].from, to: best[0].to }] : [];
}

function describeCandidate(frets, notes, extra) {
  const openCount = frets.filter((fret) => fret === 0).length;
  const lowMuted = (frets[0] === -1 ? 1 : 0) + (frets[1] === -1 ? 1 : 0);
  const fretted = frets.filter((fret) => fret > 0);
  const maxFret = fretted.length ? Math.max(...fretted) : 0;
  const span = fretted.length ? maxFret - Math.min(...fretted) : 0;
  const lowest = notes[0];
  const rootBass = !extra.slash && lowest && lowest.pc === extra.rootPc ? 6 : 0;
  const reasons = [
    `开放弦 ${openCount} 根`,
    `最高 ${maxFret || 0} 品`,
    `跨度 ${span} 品`,
    `低音 ${lowest ? pitchClassName(lowest.pc) : '无'}`
  ];
  if (rootBass) reasons.push('根音低音');
  if (extra.fallback) reasons.unshift(`回退到 ${extra.validationName}`);
  const fullness = notes.length >= 4 ? 2 : 0;
  return {
    score: openCount * 6 + notes.length * 4 - maxFret * 2.5 - span * 2 - lowMuted * 2 - extra.barres.length * 2 + rootBass + fullness,
    reasons,
    rootBass: Boolean(rootBass),
    noteCount: notes.length,
    openCount,
    lowMuted,
    maxFret,
    span
  };
}

/**
 * 生成候选指法。
 * @param {string} symbol
 * @param {{maxFret?: number, maxResults?: number}} options
 */
export function generateVoicings(symbol, options = {}) {
  const parsed = parseChordSymbol(symbol);
  if (!parsed) return [];
  if (!parsed.intervals) return [];

  const maxFret = Math.max(1, Math.min(9, Number.isInteger(options.maxFret) ? options.maxFret : DEFAULT_MAX_FRET));
  const maxResults = Math.max(1, Math.min(20, Number.isInteger(options.maxResults) ? options.maxResults : DEFAULT_MAX_RESULTS));

  const fallback = FALLBACK_QUALITIES.has(parsed.quality);
  const quality = fallback ? 'major' : parsed.quality;
  const required = QUALITY_REQUIRED[quality];
  if (!required) return [];

  const validationName = fallback
    ? `${parsed.root}${parsed.bass ? `/${parsed.bass}` : ''}`
    : parsed.canonical;
  const rootPc = notePitchClass(parsed.root);
  const requiredPcs = required.map((interval) => (rootPc + interval + 12) % 12);
  const bassPc = parsed.bass ? notePitchClass(parsed.bass) : null;
  if (rootPc == null || (parsed.bass && bassPc == null)) return [];

  const values = [-1, ...range(maxFret)];
  const frets = new Array(6).fill(-1);
  const seen = new Set();
  const candidates = [];

  const evaluate = () => {
    const notes = soundingNotes(frets);
    if (notes.length < 3) return;

    // 默认候选要像"一把能直接按的和弦"：发声音必须连续，不在中间空弦。
    const sounding = frets.map((fret, index) => (fret >= 0 ? index : -1)).filter((index) => index >= 0);
    if (sounding[sounding.length - 1] - sounding[0] + 1 !== notes.length) return;

    const fretted = frets.filter((fret) => fret > 0);
    if (fretted.length) {
      const span = Math.max(...fretted) - Math.min(...fretted);
      if (span > 4) return;
    }

    const counts = new Map();
    for (const note of notes) counts.set(note.pc, (counts.get(note.pc) || 0) + 1);
    if ([...counts.values()].some((count) => count > 3)) return;

    const played = new Set(notes.map((note) => note.pc));
    if (!requiredPcs.every((pc) => played.has(pc))) return;

    if (bassPc != null) {
      const lowest = notes[0];
      if (!lowest || lowest.pc !== bassPc) return;
    }

    const key = frets.join(',');
    if (seen.has(key)) return;
    seen.add(key);

    const barres = inferBarres(frets);
    const candidate = {
      name: validationName,
      requested: parsed.raw,
      canonical: parsed.canonical,
      quality,
      bass: parsed.bass,
      frets: frets.slice(),
      barres,
      source: fallback ? 'fallback' : 'generated',
      fallbackFrom: fallback ? parsed.canonical : null
    };
    const check = validateVoicing(candidate);
    if (!check.ok) return;

    const details = describeCandidate(frets, notes, {
      barres,
      fallback,
      validationName,
      rootPc,
      slash: bassPc != null
    });
    candidates.push({ ...candidate, ...details });
  };

  const walk = (index) => {
    if (index === 6) {
      evaluate();
      return;
    }
    for (const value of values) {
      frets[index] = value;
      walk(index + 1);
    }
  };
  walk(0);

  candidates.sort((a, b) => (
    (b.rootBass === true) - (a.rootBass === true)
    || b.score - a.score
    || a.lowMuted - b.lowMuted
    || b.openCount - a.openCount
    || a.maxFret - b.maxFret
    || a.span - b.span
    || b.reasons.length - a.reasons.length
  ));
  return candidates.slice(0, maxResults);
}

export function bestVoicing(symbol, options = {}) {
  return generateVoicings(symbol, { ...options, maxResults: 1 })[0] || null;
}
