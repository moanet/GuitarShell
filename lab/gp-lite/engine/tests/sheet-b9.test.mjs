// B9-1 · 指板搜索与候选排序

import assert from 'node:assert/strict';
import { generateVoicings, bestVoicing } from '../proto/chord-voicing.js';
import { resolveChordEntry } from '../proto/chord-resolve.js';
import { validateVoicing } from '../proto/chord-symbol.js';
import { parse } from '../proto/parser.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

let pass = 0;
const fail = [];
function test(name, fn) {
  try { fn(); pass += 1; console.log(`  ok   ${name}`); }
  catch (err) { fail.push(name); console.log(`  FAIL ${name}\n       ${err.message}`); }
}

function assertCandidate(candidate) {
  assert.equal(candidate.frets.length, 6);
  assert.ok(candidate.source === 'generated' || candidate.source === 'fallback');
  assert.ok(Array.isArray(candidate.barres));
  assert.ok(Array.isArray(candidate.reasons));
  const check = validateVoicing({ name: candidate.name, frets: candidate.frets, barres: candidate.barres });
  assert.equal(check.ok, true, `${candidate.name} ${candidate.frets.join(',')}: ${check.reasons.join('；')}`);
}

console.log('B9-1 · voicing search');

test('C/G 候选全部满足 G 低音，首选是 332010', () => {
  const results = generateVoicings('C/G', { maxResults: 6 });
  assert.ok(results.length >= 3);
  for (const item of results) assertCandidate(item);
  assert.deepEqual(results[0].frets, [3, 3, 2, 0, 1, 0]);
  assert.equal(results[0].bass, 'G');
  assert.ok(results.every((item) => item.bass === 'G'));
});

test('Cmaj7 候选包含 B，且没有和弦外音', () => {
  const results = generateVoicings('Cmaj7', { maxResults: 5 });
  assert.ok(results.length >= 3);
  for (const item of results) assertCandidate(item);
});

test('F#m7 可生成，带横按候选也能过校验', () => {
  const results = generateVoicings('F#m7', { maxResults: 20 });
  assert.ok(results.length >= 3);
  for (const item of results) assertCandidate(item);
  assert.ok(results.some((item) => item.barres.length > 0), '应有横按候选');
});

test('非 slash 和弦首选根音低音，D 首选 xx0232', () => {
  const results = generateVoicings('D', { maxResults: 6 });
  assert.ok(results.length >= 2);
  assert.equal(results[0].rootBass, true, '首选应是根音低音');
  assert.deepEqual(results[0].frets, [-1, -1, 0, 2, 3, 2]);
  assertCandidate(results[0]);
});

test('Dadd9 回退到 D 大三和弦，并标记 fallback', () => {
  const results = generateVoicings('Dadd9', { maxResults: 4 });
  assert.ok(results.length >= 2);
  for (const item of results) {
    assertCandidate(item);
    assert.equal(item.source, 'fallback');
    assert.equal(item.fallbackFrom, 'Dadd9');
    assert.equal(item.name, 'D');
  }
  assert.deepEqual(results[0].frets, [-1, -1, 0, 2, 3, 2]);
});

test('谱面 fallback：手工 C/G 优先于生成', () => {
  const entry = resolveChordEntry('C/G');
  assert.ok(entry);
  assert.equal(entry.source, 'manual');
  assert.equal(entry.generated, undefined);
  assert.deepEqual(entry.frets, [3, 3, 2, 0, 1, 0]);
});

test('谱面 fallback：Dadd9 补生成候选，首选 xx0232', () => {
  const entry = resolveChordEntry('Dadd9');
  assert.ok(entry);
  assert.equal(entry.generated, true);
  assert.equal(entry.source, 'fallback');
  assert.deepEqual(entry.frets, [-1, -1, 0, 2, 3, 2]);
});

test('谱面 fallback：D/F# 生成 F# 低音，不回退 D', () => {
  const entry = resolveChordEntry('D/F#');
  assert.ok(entry);
  assert.equal(entry.generated, true);
  assert.equal(entry.bass, 'F#');
  assert.equal(entry.frets[0], 2);
  assertCandidate(entry);
});

test('谱面 fallback：9/11/13 不生成，返回 null', () => {
  assert.equal(resolveChordEntry('C#9'), null);
  assert.equal(resolveChordEntry('Cadd11'), null);
});

test('9/11/13 暂不生成，返回空', () => {
  assert.deepEqual(generateVoicings('C#9'), []);
  assert.deepEqual(generateVoicings('Cadd11'), []);
});

test('maxFret 与 maxResults 生效', () => {
  const results = generateVoicings('Am7', { maxFret: 2, maxResults: 2 });
  assert.equal(results.length, 2);
  for (const item of results) {
    assert.ok(item.frets.every((fret) => fret <= 2), item.frets.join(','));
    assertCandidate(item);
  }
});

test('谱面渲染：生成 fallback 也会画指法图', () => {
  const src = `# syntax=tab
# time=4/4

@ Dadd9
e|2-2-2-2-|
B|3-3-3-3-|
G|2-2-2-2-|
D|0-0-0-0-|
A|--------|
E|--------|
`;
  const parsed = parse(src);
  const layout = layoutTab(parsed.score, { width: 720, showChordDiagrams: true });
  const svg = renderTabSVG(parsed.score, layout, {});
  assert.ok(svg.includes('class="chord-diagram"'), '应画出指法图');
  assert.ok(svg.includes('data-chord="Dadd9"'), '图上仍标原和弦名');
});

test('bestVoicing 返回最高分候选', () => {
  const best = bestVoicing('C/G');
  assert.ok(best);
  assert.deepEqual(best.frets, [3, 3, 2, 0, 1, 0]);
});

console.log(`\nB9-1: ${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
