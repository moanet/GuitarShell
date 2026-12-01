// B8-1 · 和弦符号解析 / 别名归一 / 指法校验

import assert from 'node:assert/strict';
import {
  parseChordSymbol,
  validateVoicing,
  notePitchClass
} from '../proto/chord-symbol.js';
import { CHORD_LIBRARY, lookupChord, chordNames } from '../proto/chord-library.js';

let pass = 0;
const fail = [];
function test(name, fn) {
  try { fn(); pass += 1; console.log(`  ok   ${name}`); }
  catch (err) { fail.push(name); console.log(`  FAIL ${name}\n       ${err.message}`); }
}

console.log('B8-1 · chord symbol');

test('大三 / 小三 / 属七 / 七和弦解析', () => {
  assert.deepEqual(
    (({ root, quality, bass, canonical }) => ({ root, quality, bass, canonical }))(parseChordSymbol('C')),
    { root: 'C', quality: 'major', bass: null, canonical: 'C' }
  );
  assert.equal(parseChordSymbol('Cm').quality, 'minor');
  assert.equal(parseChordSymbol('C7').quality, 'dom7');
  assert.equal(parseChordSymbol('Cm7').quality, 'min7');
  assert.equal(parseChordSymbol('Cmaj7').quality, 'maj7');
});

test('七和弦别名归一：CM7 / CΔ7 / Cmaj7 同一个 canonical', () => {
  for (const name of ['Cmaj7', 'CM7', 'CΔ7', 'C△7', 'Cma7', 'Cmajor7']) {
    assert.equal(parseChordSymbol(name).canonical, 'Cmaj7', name);
  }
});

test('小和弦别名归一：Cm / Cmin / Cminor / C- 同一个 canonical', () => {
  for (const name of ['Cm', 'Cmin', 'Cminor', 'C-', 'C−']) {
    assert.equal(parseChordSymbol(name).canonical, 'Cm', name);
  }
  assert.equal(parseChordSymbol('C-7').canonical, 'Cm7');
});

test('根音升降号与大小写、空格、Unicode 符号', () => {
  assert.equal(parseChordSymbol('f#m7').canonical, 'F#m7');
  assert.equal(parseChordSymbol('Bb').canonical, 'Bb');
  assert.equal(parseChordSymbol('C ♯ m7').canonical, 'C#m7');
  assert.equal(notePitchClass('C'), 0);
  assert.equal(notePitchClass('B#'), 0);
  assert.equal(notePitchClass('Bb'), 10);
});

test('slash 拆分：Cmajor/G → C/G，bass=G', () => {
  const parsed = parseChordSymbol('Cmajor/G');
  assert.equal(parsed.baseCanonical, 'C');
  assert.equal(parsed.bass, 'G');
  assert.equal(parsed.canonical, 'C/G');
  assert.equal(parseChordSymbol('C / G').canonical, 'C/G');
});

test('未知性质不崩，标记 known=false', () => {
  const parsed = parseChordSymbol('Cadd11');
  assert.equal(parsed.quality, 'other');
  assert.equal(parsed.known, false);
  assert.equal(parseChordSymbol('H7'), null);
  assert.equal(parseChordSymbol('C/G/B'), null);
});

test('查表：精确、别名、slash 命中真实 shape', () => {
  assert.equal(lookupChord('Cmaj7').name, 'Cmaj7');
  assert.equal(lookupChord('CM7').name, 'Cmaj7');
  assert.equal(lookupChord('CΔ7').name, 'Cmaj7');
  assert.equal(lookupChord('Cmin').name, 'Cm');
  assert.equal(lookupChord('Cmajor').name, 'C');
  assert.equal(lookupChord('C/G').name, 'C/G');
  assert.equal(lookupChord('Cmajor/G').name, 'C/G');
  assert.deepEqual(lookupChord('C/G').frets, [3, 3, 2, 0, 1, 0]);
  assert.equal(lookupChord('D/F#'), null, '没有 slash shape 时不能回退成 D');
  assert.equal(chordNames().length, CHORD_LIBRARY.length);
});

test('手工条目都带派生元数据，canonical 唯一', () => {
  const seen = new Set();
  for (const entry of CHORD_LIBRARY) {
    assert.ok(entry.root, `${entry.name} 缺 root`);
    assert.ok(entry.quality, `${entry.name} 缺 quality`);
    assert.equal(entry.source, 'manual');
    assert.ok(entry.canonical);
    assert.ok(Array.isArray(entry.aliases));
    assert.equal(seen.has(entry.canonical), false, `${entry.canonical} 重复`);
    seen.add(entry.canonical);
  }
});

test('手工 shape 全部通过 validateVoicing', () => {
  for (const entry of CHORD_LIBRARY) {
    const result = validateVoicing(entry);
    assert.equal(result.ok, true, `${entry.name}: ${result.reasons.join('；')}`);
  }
});

test('Fmaj7 修正后含大七音 E', () => {
  const entry = lookupChord('Fmaj7');
  assert.deepEqual(entry.frets, [-1, 3, 3, 2, 1, 0]);
  assert.equal(validateVoicing(entry).ok, true);
});

test('校验能抓住 bass 错误、缺七音、跨度过大、横按错位', () => {
  assert.equal(validateVoicing({ name: 'C/G', frets: [3, 3, 2, 0, 1, 0] }).ok, true);
  assert.equal(validateVoicing({ name: 'C/G', frets: [-1, 3, 2, 0, 1, 0] }).ok, false);
  assert.equal(validateVoicing({ name: 'Cmaj7', frets: [-1, 3, 2, 0, 1, 0] }).ok, false);
  assert.equal(validateVoicing({ name: 'C', frets: [1, 6, 2, 0, 1, 0] }).ok, false);
  assert.equal(validateVoicing({
    name: 'F',
    frets: [1, 3, 3, 2, 1, 1],
    barres: [{ fret: 2, from: 6, to: 1 }]
  }).ok, false);
});

console.log(`\nB8-1: ${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
