import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from '../proto/parser.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const SAMPLE = `${HERE}../../samples/test-8bars-arpeggio.gtm`;

function notesOf(measure) {
  return measure.items
    .filter((item) => item.kind.note)
    .sort((a, b) => a.tick - b.tick);
}

function noteAt(measure, tick, string) {
  return notesOf(measure).find((item) => item.tick === tick && item.kind.note.string === string);
}

test('文本六线谱按同弦下一个音计算时值，dash 计入延音', () => {
  const { score } = parse(readFileSync(SAMPLE, 'utf8'));
  const measures = score.tracks[0].measures;

  // 用户点名的四处：第 1/5 小节第一个音、第 2/6 小节第四个音，均应为四分。
  assert.equal(noteAt(measures[0], 0, 5).duration, 480);
  assert.equal(noteAt(measures[1], 720, 2).duration, 480);
  assert.equal(noteAt(measures[4], 0, 5).duration, 480);
  assert.equal(noteAt(measures[5], 720, 2).duration, 480);

  // 同弦两个音之间夹 3 个 dash，应延到下一个同弦音，而不是只占一个八分栅格。
  assert.equal(noteAt(measures[0], 720, 3).duration, 960);
});

test('同弦没有后续音时，用下一个起音收口，不拖到小节末', () => {
  const text = [
    '# time=4/4',
    '# syntax=tab',
    'e|0-------|',
    'B|--------|',
    'G|--------|',
    'D|--------|',
    'A|--------|',
    'E|--------|'
  ].join('\n');
  const { score } = parse(text);
  const [note] = notesOf(score.tracks[0].measures[0]);
  assert.equal(note.duration, 1920);
});

test('点名小节渲染后第一个音不再带八分符尾', () => {
  const { score } = parse(readFileSync(SAMPLE, 'utf8'));
  const layout = layoutTab(score, { width: 720 });
  const svg = renderTabSVG(score, layout);
  const firstBox = layout.systems[0].measures[0];
  const firstX = layout.tickToX(firstBox, 0);
  const flags = [...svg.matchAll(/<rect class="rhythm-flag" x="([\d.]+)" y="([\d.]+)"/g)]
    .map((match) => ({ x: Number(match[1]), y: Number(match[2]) }));
  const firstSystemY = Math.min(...flags.map((flag) => flag.y));
  assert.equal(flags.some((flag) => Math.abs(flag.x - firstX) < 0.2 && flag.y === firstSystemY), false);
});
