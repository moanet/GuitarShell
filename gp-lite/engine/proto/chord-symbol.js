// 和弦符号解析：只负责名字，不负责指法。
// 目标是把 Cmaj7 / CM7 / CΔ7 / Cmaj7/G 这类写法归一成稳定的 canonical key，
// 供 chord-library 查表；显示名仍由调用方保留原样。

const NOTE_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const OPEN_MIDI = { 6: 40, 5: 45, 4: 50, 3: 55, 2: 59, 1: 64 };

// 品质定义：canonical 后缀用于查询键，intervals 用于音高校验。
const QUALITY_DEFS = [
  { quality: 'maj7', suffix: 'maj7', intervals: [0, 4, 7, 11], names: ['maj7', 'major7', 'ma7', 'Δ7', '△7', 'M7'] },
  { quality: 'min7', suffix: 'm7', intervals: [0, 3, 7, 10], names: ['m7', 'min7', 'minor7', '-7'] },
  { quality: 'dom7', suffix: '7', intervals: [0, 4, 7, 10], names: ['7', 'dom7'] },
  { quality: 'm7b5', suffix: 'm7b5', intervals: [0, 3, 6, 10], names: ['m7b5', 'min7b5', 'ø7'] },
  { quality: 'dim7', suffix: 'dim7', intervals: [0, 3, 6, 9], names: ['dim7', '°7'] },
  { quality: 'dim', suffix: 'dim', intervals: [0, 3, 6], names: ['dim', '°'] },
  { quality: 'aug', suffix: 'aug', intervals: [0, 4, 8], names: ['aug', '+'] },
  { quality: 'sus4', suffix: 'sus4', intervals: [0, 5, 7], names: ['sus4', 'sus'] },
  { quality: 'sus2', suffix: 'sus2', intervals: [0, 2, 7], names: ['sus2'] },
  { quality: 'add9', suffix: 'add9', intervals: [0, 4, 7, 2], names: ['add9'] },
  { quality: 'minor', suffix: 'm', intervals: [0, 3, 7], names: ['m', 'min', 'minor', '-'] },
  { quality: 'major', suffix: '', intervals: [0, 4, 7], names: ['', 'maj', 'major'] }
];

export const QUALITY_INTERVALS = Object.fromEntries(
  QUALITY_DEFS.map((def) => [def.quality, def.intervals])
);

// 可弹性指法允许省略五音；七音、三音和挂留音仍必须存在。
export const QUALITY_REQUIRED = {
  major: [0, 4, 7],
  minor: [0, 3, 7],
  dom7: [0, 4, 10],
  min7: [0, 3, 10],
  maj7: [0, 4, 11],
  sus4: [0, 5, 7],
  sus2: [0, 2, 7],
  add9: [0, 4, 7, 2],
  dim: [0, 3, 6],
  dim7: [0, 3, 6, 9],
  m7b5: [0, 3, 6, 10],
  aug: [0, 4, 8]
};

const QUALITY_BY_NAME = new Map();
for (const def of QUALITY_DEFS) {
  for (const name of def.names) QUALITY_BY_NAME.set(name, def);
}

export function normalizeNote(text) {
  const match = String(text == null ? '' : text)
    .trim()
    .replace(/[♯＃]/g, '#')
    .replace(/[♭]/g, 'b')
    .match(/^([A-Ga-g])([#b]?)$/);
  if (!match) return null;
  return match[1].toUpperCase() + (match[2] || '');
}

export function notePitchClass(note) {
  const normalized = normalizeNote(note);
  if (!normalized) return null;
  const letter = normalized[0];
  const accidental = normalized.slice(1);
  return (NOTE_PC[letter] + (accidental === '#' ? 1 : accidental === 'b' ? 11 : 0) + 12) % 12;
}

function parseQuality(rawSuffix) {
  let suffix = String(rawSuffix || '')
    .replace(/[Δ△]/g, 'maj')
    .replace(/^[-−]/, 'm');
  if (suffix === 'M7') suffix = 'maj7';
  const lower = suffix.toLowerCase();
  const def = QUALITY_BY_NAME.get(lower);
  if (def) return { def, suffix: def.suffix, known: true };
  return {
    def: {
      quality: 'other',
      suffix: lower,
      intervals: null,
      names: [lower]
    },
    suffix: lower,
    known: false
  };
}

function qualityAliases(root, def) {
  return def.names.map((name) => `${root}${name}`).filter(Boolean);
}

/**
 * 解析和弦符号。
 * @returns {null | {
 *   raw, root, quality, suffix, bass, baseCanonical, canonical,
 *   intervals, known, aliases
 * }}
 */
export function parseChordSymbol(input) {
  let raw = String(input == null ? '' : input)
    .trim()
    .replace(/[♯＃]/g, '#')
    .replace(/[♭]/g, 'b')
    .replace(/\s+/g, '');
  if (!raw) return null;

  const slash = raw.indexOf('/');
  if (slash !== raw.lastIndexOf('/')) return null;
  const baseText = slash >= 0 ? raw.slice(0, slash) : raw;
  const bassText = slash >= 0 ? raw.slice(slash + 1) : '';

  const base = baseText.match(/^([A-Ga-g])([#b]?)(.*)$/);
  if (!base) return null;
  const root = normalizeNote(`${base[1]}${base[2]}`);
  if (!root) return null;

  const quality = parseQuality(base[3]);
  const baseCanonical = `${root}${quality.suffix}`;
  let bass = null;
  if (bassText) {
    bass = normalizeNote(bassText);
    if (!bass) return null;
  }

  return {
    raw,
    root,
    quality: quality.def.quality,
    suffix: quality.suffix,
    bass,
    baseCanonical,
    canonical: bass ? `${baseCanonical}/${bass}` : baseCanonical,
    intervals: quality.def.intervals,
    known: quality.known,
    aliases: qualityAliases(root, quality.def)
  };
}

export function chordPitchClasses(symbol) {
  const parsed = typeof symbol === 'string' ? parseChordSymbol(symbol) : symbol;
  if (!parsed || !parsed.intervals) return null;
  const rootPc = notePitchClass(parsed.root);
  if (rootPc == null) return null;
  return parsed.intervals.map((interval) => (rootPc + interval + 12) % 12);
}

export function noteAtFret(stringNumber, fret) {
  const open = OPEN_MIDI[stringNumber];
  if (!Number.isFinite(open) || !Number.isInteger(fret) || fret < 0) return null;
  return open + fret;
}

const PITCH_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function pitchClassName(pc) {
  return PITCH_NAMES[((pc % 12) + 12) % 12];
}

/**
 * 校验一个指法是否和和弦名一致。只做结构/音级检查，不做可弹性评分。
 * @returns {{ok: boolean, reasons: string[], parsed: object|null}}
 */
export function validateVoicing(entry) {
  const reasons = [];
  const parsed = parseChordSymbol(entry?.name);
  if (!parsed) {
    return { ok: false, reasons: ['和弦名无法解析'], parsed: null };
  }

  const frets = entry.frets;
  if (!Array.isArray(frets) || frets.length !== 6) {
    reasons.push('frets 必须是 6 个弦位');
    return { ok: false, reasons, parsed };
  }

  frets.forEach((fret, index) => {
    if (!Number.isInteger(fret)) {
      reasons.push(`第 ${6 - index} 弦品位不是整数`);
      return;
    }
    if (fret < -1 || fret > 24) {
      reasons.push(`第 ${6 - index} 弦品位越界：${fret}`);
    }
  });

  const sounding = [];
  frets.forEach((fret, index) => {
    const string = 6 - index;
    if (!Number.isInteger(fret) || fret < 0) return;
    const midi = noteAtFret(string, fret);
    if (midi == null) return;
    sounding.push({ string, fret, midi, pc: midi % 12 });
  });
  if (!sounding.length) reasons.push('没有任何发声音');

  const played = new Set(sounding.map((note) => note.pc));
  if (parsed.intervals) {
    const rootPc = notePitchClass(parsed.root);
    const intervalPcs = parsed.intervals.map((interval) => (rootPc + interval + 12) % 12);
    const allowed = new Set(intervalPcs);
    for (const pc of played) {
      if (!allowed.has(pc)) reasons.push(`出现和弦外音 ${pitchClassName(pc)}`);
    }
    const intervals = QUALITY_REQUIRED[parsed.quality] || parsed.intervals;
    for (const interval of intervals) {
      const pc = (rootPc + interval + 12) % 12;
      if (!played.has(pc)) reasons.push(`缺少音级 ${pitchClassName(pc)}`);
    }
  } else {
    reasons.push(`未支持和弦性质：${parsed.suffix || '(major)'}`);
  }

  if (parsed.bass) {
    const bassPc = notePitchClass(parsed.bass);
    const lowest = sounding[0];
    if (bassPc == null) reasons.push(`低音无法解析：${parsed.bass}`);
    else if (!lowest || lowest.pc !== bassPc) {
      reasons.push(`最低发声音不是指定低音 ${parsed.bass}`);
    }
  }

  const fretted = frets.filter((fret) => Number.isInteger(fret) && fret > 0);
  if (fretted.length) {
    const span = Math.max(...fretted) - Math.min(...fretted);
    if (span > 4) reasons.push(`按弦跨度 ${span} 品，超过 4 品`);
  }

  for (const [i, barre] of (entry.barres || []).entries()) {
    if (!barre || !Number.isInteger(barre.fret) || barre.fret < 1) {
      reasons.push(`barres[${i}] 的 fret 非法`);
      continue;
    }
    if (!Number.isInteger(barre.from) || !Number.isInteger(barre.to)
      || barre.from < 1 || barre.from > 6 || barre.to < 1 || barre.to > 6
      || barre.from < barre.to) {
      reasons.push(`barres[${i}] 的 from/to 非法`);
      continue;
    }
    for (const string of [barre.from, barre.to]) {
      if (frets[6 - string] !== barre.fret) {
        reasons.push(`barres[${i}] 未覆盖第 ${string} 弦`);
      }
    }
  }

  return { ok: reasons.length === 0, reasons, parsed };
}
