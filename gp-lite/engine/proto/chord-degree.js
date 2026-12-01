// 级数显示（P1）：只把「调内、可明确映射」的三和弦/七和弦换成罗马级数。
// 回退规则见 docs/Sheet Music Engine/spec/v0.2-Decisions.md §2：
// 非调内、slash、add/sus/6/9/11/13 等一律返回 null，调用方显示原和弦名。

const NOTE_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const SEVENTHS = new Set(['maj7', 'min7', 'dom7', 'halfdim7', 'dim7']);

// 大调、自然小调、和声小调各一套级数性质；小调允许 V / vii° 用和声小调写法。
const VARIANTS = {
  major: [{
    steps: [0, 2, 4, 5, 7, 9, 11],
    triads: ['major', 'minor', 'minor', 'major', 'major', 'minor', 'dim'],
    sevenths: ['maj7', 'min7', 'min7', 'maj7', 'dom7', 'min7', 'halfdim7']
  }],
  minor: [{
    steps: [0, 2, 3, 5, 7, 8, 10],
    triads: ['minor', 'dim', 'major', 'minor', 'minor', 'major', 'major'],
    sevenths: ['min7', 'halfdim7', 'maj7', 'min7', 'min7', 'maj7', 'dom7']
  }, {
    steps: [0, 2, 3, 5, 7, 8, 11],
    triads: ['minor', 'dim', 'major', 'minor', 'major', 'major', 'dim'],
    sevenths: ['min7', 'halfdim7', 'maj7', 'min7', 'dom7', 'maj7', 'dim7']
  }]
};

export function parseKeySignature(raw) {
  const text = String(raw == null ? '' : raw).trim();
  const m = text.match(/^([A-Ga-g])([#b]?)\s*(.*)$/);
  if (!m) return null;
  const suffix = m[3].trim();
  let minor = false;
  if (!suffix || /^(major|maj)$/i.test(suffix)) minor = false;
  else if (suffix === 'm' || /^(minor|min)$/i.test(suffix)) minor = true;
  else return null;
  return {
    pc: pitchClass(m[1], m[2]),
    minor,
    raw: text
  };
}

export function degreeForChord(name, keySignature) {
  const key = parseKeySignature(keySignature);
  if (!key) return null;
  const chord = parseChord(name);
  if (!chord) return null;

  const relative = (chord.pc - key.pc + 12) % 12;
  const seventh = SEVENTHS.has(chord.quality);
  for (const variant of VARIANTS[key.minor ? 'minor' : 'major']) {
    const degree = variant.steps.indexOf(relative);
    if (degree < 0) continue;
    const expected = seventh ? variant.sevenths[degree] : variant.triads[degree];
    if (expected !== chord.quality) continue;
    return degreeLabel(degree, chord.quality);
  }
  return null;
}

function parseChord(raw) {
  const text = String(raw == null ? '' : raw).trim();
  if (!text || text.includes('/')) return null;
  const m = text.match(/^([A-Ga-g])([#b]?)(.*)$/);
  if (!m) return null;
  const quality = qualityOf(m[3]);
  if (!quality) return null;
  return { pc: pitchClass(m[1], m[2]), quality };
}

function qualityOf(raw) {
  const suffix = String(raw || '');
  if (!suffix) return 'major';
  if (suffix === 'm' || /^min$/i.test(suffix)) return 'minor';
  if (/^(maj|M)$/.test(suffix) || /^maj$/i.test(suffix)) return 'major';
  if (suffix === '7') return 'dom7';
  if (/^maj7$/i.test(suffix) || suffix === 'M7' || suffix === 'Δ7') return 'maj7';
  if (suffix === 'm7' || /^min7$/i.test(suffix)) return 'min7';
  if (/^dim$/i.test(suffix) || suffix === '°') return 'dim';
  if (/^dim7$/i.test(suffix) || suffix === '°7') return 'dim7';
  if (/^m7b5$/i.test(suffix) || suffix === 'ø7' || suffix === 'ø') return 'halfdim7';
  return null;
}

function degreeLabel(degree, quality) {
  const base = ROMAN[degree];
  const lower = quality === 'minor' || quality === 'min7' ||
    quality === 'dim' || quality === 'dim7' || quality === 'halfdim7';
  const label = lower ? base.toLowerCase() : base;
  if (quality === 'dim') return `${label}°`;
  if (quality === 'maj7') return `${label}maj7`;
  if (quality === 'min7' || quality === 'dom7') return `${label}7`;
  if (quality === 'halfdim7') return `${label}ø7`;
  if (quality === 'dim7') return `${label}°7`;
  return label;
}

function pitchClass(letter, accidental = '') {
  const pc = NOTE_PC[letter.toUpperCase()];
  if (pc == null) return null;
  const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  return (pc + shift + 12) % 12;
}
