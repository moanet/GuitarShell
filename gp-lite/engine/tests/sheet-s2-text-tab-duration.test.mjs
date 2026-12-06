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

test('文本六线谱稀疏小节只保留一个四分，其余均为八分', () => {
  const { score } = parse(readFileSync(SAMPLE, 'utf8'));
  const measures = score.tracks[0].measures;

  // 用户点名的四处：第 1/5 小节第一个音、第 2/6 小节第四个音，均应为四分。
  assert.equal(noteAt(measures[0], 0, 5).duration, 480);
  assert.equal(noteAt(measures[1], 720, 2).duration, 480);
  assert.equal(noteAt(measures[4], 0, 5).duration, 480);
  assert.equal(noteAt(measures[5], 720, 2).duration, 480);

  // 除点名四处外，八小节其余音全部保持八分，不再被同弦延音拉长。
  const quarterKeys = new Set(['0:0:5', '1:720:2', '4:0:5', '5:720:2']);
  measures.forEach((measure, measureIndex) => {
    notesOf(measure).forEach((note) => {
      const key = `${measureIndex}:${note.tick}:${note.kind.note.string}`;
      assert.equal(note.duration, quarterKeys.has(key) ? 480 : 240, key);
    });
  });

  // 8 个连续八分槽的小节全部为八分。
  assert.equal(notesOf(measures[2]).every((note) => note.duration === 240), true);
  assert.equal(notesOf(measures[3]).every((note) => note.duration === 240), true);
});

test('单个音只延长到四分，不拖满小节', () => {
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
  assert.equal(note.duration, 480);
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
