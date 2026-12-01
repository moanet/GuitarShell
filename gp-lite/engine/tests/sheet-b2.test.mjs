// B2 · 歌词连音（一字多拍）验收断言

import assert from 'node:assert/strict';
import { parse } from '../proto/parser.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

let pass = 0;
const fail = [];
function test(name, fn) {
  try { fn(); pass += 1; console.log(`  ok   ${name}`); }
  catch (err) { fail.push(name); console.log(`  FAIL ${name}\n       ${err.message}`); }
}

const MELISMA = `# syntax=tab
# time=4/4

@ C
L: 春 - - 风
e|0-0-0-0-|
B|--------|
G|--------|
D|--------|
A|--------|
E|--------|`;

function build(src) {
  const parsed = parse(src);
  const layout = layoutTab(parsed.score, { width: 720 });
  const svg = renderTabSVG(parsed.score, layout, {});
  return { parsed, layout, svg };
}

console.log('B2 · lyrics melisma');

test('一字多拍：春占 3 拍，风从第 4 拍进', () => {
  const { parsed } = build(MELISMA);
  const lyrics = parsed.score.tracks[0].measures[0].lyrics;
  assert.equal(lyrics.length, 2);
  assert.deepEqual(lyrics[0], { tick: 0, end_tick: 1440, text: '春' });
  assert.deepEqual(lyrics[1], { tick: 1440, end_tick: 1920, text: '风' });
});

test('普通逐拍歌词：每字 end_tick 缺省为一拍，不画延音线', () => {
  const { parsed, svg } = build(`# syntax=tab
# time=4/4

@ C
L: 春 风 吹 过
e|0-0-0-0-|
B|--------|
G|--------|
D|--------|
A|--------|
E|--------|`);
  const lyrics = parsed.score.tracks[0].measures[0].lyrics;
  assert.deepEqual(lyrics.map((l) => [l.tick, l.end_tick, l.text]), [
    [0, 480, '春'], [480, 960, '风'], [960, 1440, '吹'], [1440, 1920, '过']
  ]);
  assert.equal(svg.includes('lyric-extend'), false);
});

test('延音不画线：单字跨 3 拍只落一次字，时值交给谱面', () => {
  const { svg } = build(MELISMA);
  assert.equal(svg.includes('lyric-extend'), false);
  const lyricTexts = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)]
    .map((m) => m[1])
    .filter((t) => t === '春' || t === '风');
  assert.deepEqual(lyricTexts, ['春', '风']);
});

test('延音线前面没有字时 Warning，不生成空歌词', () => {
  const { parsed } = build(`# syntax=tab
# time=4/4

@ C
L: - 春 风 吹
e|0-0-0-0-|
B|--------|
G|--------|
D|--------|
A|--------|
E|--------|`);
  assert.ok(parsed.issues.some((i) => i.level === 'Warning' && i.code === 'lyrics'));
  const lyrics = parsed.score.tracks[0].measures[0].lyrics;
  assert.equal(lyrics[0].text, '春');
  assert.equal(lyrics[0].tick, 480);
});

test('弱起右移时歌词延音 end_tick 一起右移', () => {
  const { parsed } = build(`# syntax=tab
# time=4/4
# pickup=1

@ C
L: 春 - 风
e|0-0-0-0-|
B|--------|
G|--------|
D|--------|
A|--------|
E|--------|`);
  const lyric = parsed.score.tracks[0].measures[0].lyrics[0];
  assert.equal(lyric.tick, 1440);
  assert.equal(lyric.end_tick, 1920);
});

console.log(`\nB2: ${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
