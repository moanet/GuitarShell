// M3 · 六线谱视图（TabView 0.2.x 首版）验收断言

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from '../proto/parser.js';
import { layoutTab, tabMetricsFor } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';
import { CHORD_LIBRARY, lookupChord } from '../proto/chord-library.js';
import { renderChordDiagram } from '../proto/chord-diagram.js';
import { degreeForChord, parseKeySignature } from '../proto/chord-degree.js';
import { parseChordSymbol, notePitchClass } from '../proto/chord-symbol.js';

let pass = 0;
const fail = [];
function test(name, fn) {
  try { fn(); pass += 1; console.log(`  ok   ${name}`); }
  catch (err) { fail.push(name); console.log(`  FAIL ${name}\n       ${err.message}`); }
}

const SRC = `# title=六线谱原型
# tempo=90
# time=4/4
# syntax=tab

@ Am       G
e|0-0-1-0-|3-3-0-3-|
B|1-1-1-1-|0-0-0-0-|
G|2-2-2-2-|0-0-0-0-|
D|2-2-2-2-|0-0-0-0-|
A|0-0-0-0-|2-2-2-2-|
E|--------|3-3-3-3-|`;

const { score, issues } = parse(SRC);
const layout720 = layoutTab(score, { width: 720 });
const svg = renderTabSVG(score, layout720, { theme: 'light' });

console.log('M3 · 版面');

test('解析无错误', () => {
  assert.equal(issues.filter((i) => i.level === 'Error').length, 0, JSON.stringify(issues));
  assert.equal(score.tracks[0].measures.length, 2);
});

test('六条弦线等间距，1 弦在上', () => {
  const system = layout720.systems[0];
  for (let k = 2; k <= 6; k += 1) {
    assert.equal(system.stringY[k] - system.stringY[k - 1], layout720.metrics.stringGap);
  }
  assert.ok(system.stringY[1] < system.stringY[6]);
});

test('手机与宽屏都按内容装箱，小节不跨行', () => {
  const narrow = layoutTab(score, { width: 390 });
  const wide = layoutTab(score, { width: 720 });
  for (const layout of [narrow, wide]) {
    for (const system of layout.systems) {
      for (const box of system.measures) {
        assert.equal(box.tickStart, 0, '小节不得被切成段');
        assert.equal(box.tickEnd, box.capacity);
      }
    }
  }
  assert.ok(narrow.systems[0].measures.length >= 2, '390 宽 4 列小节至少两个一行');
  assert.ok(wide.systems[0].measures.length >= narrow.systems[0].measures.length);
});

test('行高 = 和弦行 + 六弦 + 节奏符干层 + 留白', () => {
  const m = tabMetricsFor(720);
  assert.equal(m.systemHeight, m.padTop + m.chordRowHeight + m.chordToStaffGap + m.stringGap * 5 + m.rhythmLaneHeight + m.padBottom);
  assert.equal(layout720.height, layout720.systems[0].y + m.systemHeight);
});

console.log('M3 · SVG');

test('输出是自洽的 SVG 片段', () => {
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.trimEnd().endsWith('</svg>'));
  assert.ok(svg.includes('viewBox="0 0 720'));
  assert.ok(!svg.includes('NaN'));
  assert.ok(!svg.includes('undefined'));
});

test('六条弦线 + 弦名 e B G D A E', () => {
  assert.equal((svg.match(/stroke-width="1"/g) || []).length >= 6, true);
  for (const label of ['>e<', '>B<', '>G<', '>D<', '>A<', '>E<']) assert.ok(svg.includes(label), label);
});

test('品数字带底色，先铺底色再画字（不线穿字）', () => {
  const rectIndex = svg.indexOf('<rect x=');
  const textIndex = svg.indexOf('>0<');
  assert.ok(rectIndex > -1 && textIndex > rectIndex);
});

test('和弦名出现在和弦层，且与节奏视图同文本', () => {
  assert.ok(svg.includes('>Am<'));
  assert.ok(svg.includes('>G<'));
});

test('行首/行尾边界线加粗，内部小节线 1 dp', () => {
  const count = (svg.match(/stroke-width="1\.5"/g) || []).length;
  assert.equal(count, 2);
  assert.ok(svg.includes('stroke-width="1"'));
});

test('两位数品数降字号，x 用独立颜色', () => {
  const { score: s2 } = parse(`# syntax=tab
# time=4/4

@ Dm
e|10-12-x-0|
B|--------|
G|--------|
D|--------|
A|--------|
E|--------|`);
  const wide = renderTabSVG(s2, layoutTab(s2, { width: 720 }), {});
  const narrow = renderTabSVG(s2, layoutTab(s2, { width: 320 }), {});
  assert.ok(wide.includes('font-size="13"') && wide.includes('font-size="12"'));
  assert.ok(wide.includes('>x<'));
  assert.ok(narrow.includes('font-size="11"') && narrow.includes('font-size="10"'));
});

test('窄屏隐藏弦名标签，宽屏显示', () => {
  const narrow = renderTabSVG(score, layoutTab(score, { width: 320 }), {});
  assert.ok(!narrow.includes('text-anchor="end">e<'));
});

test('h/p 弧线与滑音线按「带修饰 + 目标品数」配对', () => {
  const { score: s2 } = parse(`# syntax=tab
# time=4/4

@ Am
e|0h2-2p0-|5s7-7s5-|
B|--------|--------|
G|--------|--------|
D|--------|--------|
A|--------|--------|
E|--------|--------|`);
  const out = renderTabSVG(s2, layoutTab(s2, { width: 720 }), {});
  assert.ok(out.includes('<path'), '击弦弧线缺失');
  // W5：h / p / sl. 文字统一上移到技术行，谱内只留弧线与线段
  assert.ok(out.includes('data-mark="h"'), '技术行缺 h');
  assert.ok(out.includes('data-mark="p"'), '技术行缺 p');
  assert.ok(out.includes('data-mark="sl."'), '技术行缺 sl.');
  assert.ok(!out.includes('>s</text>'), '谱内不应再出现 s 文字');
});

console.log('M3 · 节奏符干');

test('每个发声点一根符干，和弦堆叠合并为一根', () => {
  const stems = (svg.match(/class="rhythm-stem"/g) || []).length;
  assert.equal(stems, 8); // 两小节 × 每小节 4 个和弦发音点
  const { score: s2 } = parse(`# syntax=tab
# time=4/4

e|0-------|
B|0-------|
G|0-------|
D|--------|
A|--------|
E|--------|`);
  const out = renderTabSVG(s2, layoutTab(s2, { width: 720 }), {});
  // 整小节只有一个发声点、时值铺满小节 = 全音符，全音符不画符干（2026-12-11 用户拍板）
  assert.equal((out.match(/class="rhythm-stem"/g) || []).length, 0);

  // 同一 tick 上的和弦只出一根符干
  const { score: s3 } = parse(`# syntax=tab
# time=4/4

e|0,0,------|
B|0,0,------|
G|0,0,------|
D|---------|
A|---------|
E|---------|`);
  const out3 = renderTabSVG(s3, layoutTab(s3, { width: 720 }), {});
  assert.equal((out3.match(/class="rhythm-stem"/g) || []).length, 2, '两个和弦发声点各一根符干');
});

test('八分音符连梁，符干位于谱体下方', () => {
  const { score: s2 } = parse(`# syntax=tab
# time=4/4

e|0x0x0x0x|
B|--------|
G|--------|
D|--------|
A|--------|
E|--------|`);
  const out = renderTabSVG(s2, layoutTab(s2, { width: 720 }), {});
  assert.equal((out.match(/class="rhythm-stem"/g) || []).length, 8);
  assert.equal((out.match(/class="rhythm-beam"/g) || []).length, 4);
  const match = out.match(/class="rhythm-stem" x1="[^"]+" y1="([^"]+)"/);
  assert.ok(match);
  const y1 = Number(match[1]);
  assert.ok(y1 > layoutTab(score, { width: 720 }).systems[0].stringY[6], '符干没有落在谱体下方');
});

test('四分音符（相邻 480 tick）只有符干，不连梁', () => {
  const { score: s2 } = parse(`# syntax=tab
# time=4/4

e|0---0---|
B|--------|
G|--------|
D|--------|
A|--------|
E|--------|`);
  const out = renderTabSVG(s2, layoutTab(s2, { width: 720 }), {});
  assert.equal((out.match(/class="rhythm-stem"/g) || []).length, 2);
  assert.equal((out.match(/class="rhythm-beam"/g) || []).length, 0);
});

test('十六分音符：120 栅格连两道梁', () => {
  const notes = Array.from({ length: 16 }, () => '0').join(',');
  const { score: s2, issues: iss } = parse(`# syntax=tab
# time=4/4

%${':'.repeat(16)}
e|${notes}
B|${'-'.repeat(16)}
G|${'-'.repeat(16)}
D|${'-'.repeat(16)}
A|${'-'.repeat(16)}
E|${'-'.repeat(16)}`);
  assert.equal(iss.filter((i) => i.level === 'Error').length, 0, JSON.stringify(iss));
  const lay = layoutTab(s2, { width: 720 });
  assert.ok(lay.systems[0].measures[0].width >= 300, '十六分小节没有加宽');
  const out = renderTabSVG(s2, lay, {});
  assert.equal((out.match(/class="rhythm-stem"/g) || []).length, 16);
  const stems = [...out.matchAll(/class="rhythm-stem" x1="([-\d.]+)"/g)].map((m) => Number(m[1]));
  const beams = [...out.matchAll(/class="rhythm-beam" x="([-\d.]+)" y="([-\d.]+)" width="([-\d.]+)"/g)]
    .map((m) => ({ x: Number(m[1]), y: Number(m[2]), w: Number(m[3]) }));
  assert.equal(stems.length, 16);
  assert.equal(beams.length, 8, '4 拍 × (一根主梁 + 一道次梁)');
  const levels = [...new Set(beams.map((b) => b.y))].sort((a, b) => b - a); // 由下至上，主梁在前
  assert.equal(levels.length, 2, '十六分应为两道梁');
  levels.forEach((y, level) => {
    const row = beams.filter((b) => b.y === y).sort((a, b) => a.x - b.x);
    assert.equal(row.length, 4, `第 ${level + 1} 道梁每拍一根`);
    for (let beat = 0; beat < 4; beat += 1) {
      const first = stems[beat * 4];
      const last = stems[beat * 4 + 3];
      assert.ok(Math.abs(row[beat].x - first) < 0.01, '梁应从拍首符干开始');
      assert.ok(Math.abs(row[beat].x + row[beat].w - last) < 0.01, '梁应连到拍尾符干');
    }
  });
});

test('三十二分音符：60 栅格连三道梁', () => {
  const notes = Array.from({ length: 32 }, () => '0').join(',');
  const { score: s2, issues: iss } = parse(`# syntax=tab
# time=4/4

%${';'.repeat(32)}
e|${notes}
B|${'-'.repeat(32)}
G|${'-'.repeat(32)}
D|${'-'.repeat(32)}
A|${'-'.repeat(32)}
E|${'-'.repeat(32)}`);
  assert.equal(iss.filter((i) => i.level === 'Error').length, 0, JSON.stringify(iss));
  const out = renderTabSVG(s2, layoutTab(s2, { width: 720 }), {});
  assert.equal((out.match(/class="rhythm-stem"/g) || []).length, 32);
  const stems3 = [...out.matchAll(/class="rhythm-stem" x1="([-\d.]+)"/g)].map((m) => Number(m[1]));
  const beams3 = [...out.matchAll(/class="rhythm-beam" x="([-\d.]+)" y="([-\d.]+)" width="([-\d.]+)"/g)]
    .map((m) => ({ x: Number(m[1]), y: Number(m[2]), w: Number(m[3]) }));
  assert.equal(stems3.length, 32);
  assert.equal(beams3.length, 12, '4 拍 × 三道梁');
  const levels3 = [...new Set(beams3.map((b) => b.y))].sort((a, b) => b - a);
  assert.equal(levels3.length, 3, '三十二分应为三道梁');
  levels3.forEach((y, level) => {
    const row = beams3.filter((b) => b.y === y).sort((a, b) => a.x - b.x);
    assert.equal(row.length, 4, `第 ${level + 1} 道梁每拍一根`);
    for (let beat = 0; beat < 4; beat += 1) {
      assert.ok(Math.abs(row[beat].x - stems3[beat * 8]) < 0.01, '梁应从拍首符干开始');
      assert.ok(Math.abs(row[beat].x + row[beat].w - stems3[beat * 8 + 7]) < 0.01, '梁应连到拍尾符干');
    }
  });
});

test('h/p 的源音与目标音各有一根符干', () => {
  const { score: s2 } = parse(`# syntax=tab
# time=4/4

@ Am
e|0h2-----|
B|--------|
G|--------|
D|--------|
A|--------|
E|--------|`);
  const out = renderTabSVG(s2, layoutTab(s2, { width: 720 }), {});
  assert.equal((out.match(/class="rhythm-stem"/g) || []).length, 2);
});

console.log('M3 · 扫弦方向层');

const STRUM_SRC = `# syntax=tab
# time=4/4

@ C        G
>|d-u-d-u-|d-u-d-u-|
e|0-0-0-0-|3-3-3-3-|
B|1-1-1-1-|3-3-3-3-|
G|0-0-0-0-|0-0-0-0-|
D|2-2-2-2-|0-0-0-0-|
A|3-3-3-3-|2-2-2-2-|
E|--------|3-3-3-3-|`;

test('扫弦行 > 只解方向，弦位范围取该列实际发声的弦', () => {
  const { score: s2, issues: iss } = parse(STRUM_SRC);
  assert.equal(iss.filter((i) => i.level === 'Error').length, 0, JSON.stringify(iss));
  const strums = s2.tracks[0].measures.flatMap((m) => m.items.filter((i) => Object.keys(i.kind)[0] === 'strum'));
  assert.equal(strums.length, 8);
  assert.equal(strums[0].kind.strum.direction, 'Down');
  assert.deepEqual(strums[0].kind.strum.strings, { from: 5, to: 1 }); // C 不扫 6 弦
  assert.equal(strums[1].kind.strum.direction, 'Up');
  assert.deepEqual(strums[1].kind.strum.strings, { from: 1, to: 5 });
  assert.deepEqual(strums[4].kind.strum.strings, { from: 6, to: 1 }); // G 扫满六弦
});

test('扫弦箭头不占额外行高，直接压在谱体上', () => {
  const { score: s2 } = parse(STRUM_SRC);
  const on = layoutTab(s2, { width: 720 });
  const off = layoutTab(s2, { width: 720, showStrumArrows: false });
  assert.equal(on.metrics.hasStrum, true);
  assert.equal(off.metrics.hasStrum, false);
  assert.equal(on.metrics.systemHeight, off.metrics.systemHeight);
  assert.equal(on.systems[0].staffTop, off.systems[0].staffTop);
  // 关掉箭头不改变谱面横向排布：第一拍与小节线距离固定
  assert.equal(off.systems.length, on.systems.length);
  assert.equal(off.tickToX(off.systems[0].measures[0], 0), on.tickToX(on.systems[0].measures[0], 0));
  assert.ok(on.tickToX(on.systems[0].measures[0], 0) - on.systems[0].measures[0].x >= 30);
});

test('下扫箭头头在上、上扫头在下；竖线上下各多出半个线距', () => {
  const { score: s2 } = parse(STRUM_SRC);
  const lay = layoutTab(s2, { width: 720 });
  const out = renderTabSVG(s2, lay, {});
  const arrows = out.split('\n').filter((l) => l.includes('class="strum-arrow"'));
  assert.equal(arrows.length, 8);
  const heads = out.split('\n').filter((l) => l.includes('class="strum-head"'));
  assert.equal(heads.length, 8);
  const system = lay.systems[0];
  const gap = lay.metrics.stringGap;
  const apex = (line) => Number(line.match(/d="M [^ ]+ ([^ ]+)/)[1]);
  assert.ok(Math.abs(apex(heads[0]) - (system.stringY[1] - gap / 2 - 8)) < 0.2, '下扫头应在 1 弦上方半线距处朝上');
  assert.ok(Math.abs(apex(heads[1]) - (system.stringY[5] + gap / 2 + 8)) < 0.2, '上扫头应在 5 弦下方半线距处朝下');
  const firstLen = Math.abs(Number(arrows[0].match(/y2="([^"]+)"/)[1]) - Number(arrows[0].match(/y1="([^"]+)"/)[1]));
  assert.ok(Math.abs(firstLen - (system.stringY[5] - system.stringY[1] + gap)) < 0.2, '竖线应从 5 弦下方半线距到 1 弦上方半线距');
  const firstX = Number(arrows[0].match(/x1="([^"]+)"/)[1]);
  const box = lay.systems[0].measures[0];
  assert.ok(firstX < lay.tickToX(box, 0), '箭头应在品数字左侧');
  assert.ok(firstX - box.x >= 14, '第一拍箭头贴住了起始小节线');
});

test('单音扫弦：竖线以音所在线为中心，上下各半线距', () => {
  const single = `# syntax=tab
# time=4/4

>|d-u-|
e|3-3-|
B|----|
G|----|
D|----|
A|----|
E|----|`;
  const { score: s3 } = parse(single);
  const lay = layoutTab(s3, { width: 720 });
  const out = renderTabSVG(s3, lay, {});
  const arrows = out.split('\n').filter((l) => l.includes('class="strum-arrow"'));
  const heads = out.split('\n').filter((l) => l.includes('class="strum-head"'));
  assert.equal(arrows.length, 2);
  const system = lay.systems[0];
  const gap = lay.metrics.stringGap;
  // 单弦扫弦兜底 1.5 弦距（上下各 0.75），避免退化成小三角
  for (const line of arrows) {
    const y1 = Number(line.match(/y1="([^"]+)"/)[1]);
    const y2 = Number(line.match(/y2="([^"]+)"/)[1]);
    assert.ok(Math.abs(y1 - (system.stringY[1] - gap * 0.75)) < 0.2);
    assert.ok(Math.abs(y2 - (system.stringY[1] + gap * 0.75)) < 0.2);
  }
  const apex = (line) => Number(line.match(/d="M [^ ]+ ([^ ]+)/)[1]);
  assert.ok(Math.abs(apex(heads[0]) - (system.stringY[1] - gap * 0.75 - 8)) < 0.2, '单音下扫头应在上端朝上');
  assert.ok(Math.abs(apex(heads[1]) - (system.stringY[1] + gap * 0.75 + 8)) < 0.2, '单音上扫头应在下端朝下');
});

test('十六分扫弦不拆行：两种宽度都整小节一行，全部用大箭头', () => {
  const dense = `# syntax=tab
%${':'.repeat(16)}
>|${Array.from({ length: 8 }, () => 'd,u').join(',')}|
e|${Array.from({ length: 16 }, () => 3).join(',')}
B|${Array.from({ length: 16 }, () => 3).join(',')}
G|${Array.from({ length: 16 }, () => 0).join(',')}
D|${Array.from({ length: 16 }, () => 0).join(',')}
A|${Array.from({ length: 16 }, () => 2).join(',')}
E|${Array.from({ length: 16 }, () => 3).join(',')}`;
  const { score: s2 } = parse(dense);
  const wide = layoutTab(s2, { width: 720 });
  assert.equal(wide.systems.length, 1);
  assert.equal(renderTabSVG(s2, wide, {}).split('\n').filter((l) => l.includes('class="strum-arrow"')).length, 16);
  const narrow = layoutTab(s2, { width: 390 });
  assert.equal(narrow.systems.length, 1);
  assert.equal(renderTabSVG(s2, narrow, {}).split('\n').filter((l) => l.includes('class="strum-arrow"')).length, 16);
  assert.equal(narrow.systems[0].measures[0].tickStart, 0);
  assert.equal(narrow.systems[0].measures[0].tickEnd, narrow.systems[0].measures[0].capacity);
  const wideBox = wide.systems[0].measures[0];
  assert.ok(wide.tickToX(wideBox, 120) - wide.tickToX(wideBox, 0) >= 13);
});

console.log('M3 · 和弦指法图');

test('默认关闭指法图：行高不变', () => {
  const m = tabMetricsFor(720);
  assert.equal(m.showChordDiagrams, false);
  assert.equal(m.diagramRowHeight, 0);
  assert.equal(m.systemHeight, 164);
});

test('开启指法图：行高增加 40 dp，和弦行整体下移', () => {
  const off = layoutTab(score, { width: 720 });
  const on = layoutTab(score, { width: 720, showChordDiagrams: true });
  assert.equal(on.metrics.diagramRowHeight, 40);
  assert.equal(on.metrics.systemHeight, off.metrics.systemHeight + 40);
  const sOff = off.systems[0];
  const sOn = on.systems[0];
  assert.equal(sOn.chordTop - sOn.y, 0);
  assert.equal(sOn.diagramTop - sOn.chordTop, 24);
  assert.equal(sOn.staffTop - sOff.staffTop, 40);
  assert.equal(sOn.stringY[1] - sOff.stringY[1], 40);
});

test('% 行列数不再把末尾关闭 | 算成多一列', () => {
  const { score, issues } = parse(`# syntax=tab
# time=4/4

%--------
@ C
>|d-u-d-u-|
e|0-0-0-0-|
B|1-1-1-1-|
G|0-0-0-0-|
D|2-2-2-2-|
A|3-3-3-3-|
E|--------|`);
  assert.equal(score.tracks[0].measures.length, 1);
  assert.equal(issues.filter((issue) => issue.code === 'tab/overflow').length, 0);
});

test('和弦按拍定位：第二个和弦从第二拍 tick 开始', () => {
  const { score: s } = parse(`# syntax=tab
# time=4/4

@ C Dm
>|d-u-d-u-|
e|--------|
B|0-0-0-0-|
G|0-0-0-0-|
D|0-0-0-0-|
A|0-0-0-0-|
E|--------|`);
  const chords = s.tracks[0].measures[0].chords;
  assert.equal(chords.length, 2);
  assert.equal(chords[0].name, 'C');
  assert.equal(chords[0].start_tick, 0);
  assert.equal(chords[1].name, 'Dm');
  assert.equal(chords[1].start_tick, 480);
});

test('歌词行 L: 逐拍落到 T3，行高增加 28 dp', () => {
  const { score: s } = parse(`# syntax=tab
# time=4/4

@ C Dm
L: 春 风 吹 过
>|d-u-d-u-|
e|--------|
B|0-0-0-0-|
G|0-0-0-0-|
D|0-0-0-0-|
A|0-0-0-0-|
E|--------|`);
  const lyrics = s.tracks[0].measures[0].lyrics;
  assert.equal(lyrics.length, 4);
  assert.deepEqual(lyrics.map((l) => l.tick), [0, 480, 960, 1440]);
  assert.deepEqual(lyrics.map((l) => l.text), ['春', '风', '吹', '过']);
  const lay = layoutTab(s, { width: 720, showChordDiagrams: true });
  assert.equal(lay.metrics.lyricRowHeight, 24);
  assert.equal(lay.metrics.systemHeight, 232);
  const sys = lay.systems[0];
  assert.equal(sys.lyricTop, sys.staffBottom + 30 + 4);
  const svg = renderTabSVG(s, lay, {});
  assert.ok(svg.includes('>春<'));
  assert.ok(svg.includes('>过<'));
});

test('级数：C 大调三和弦/七和弦、非调内与扩展音回退', () => {
  const expected = {
    C: 'I', Dm: 'ii', Em: 'iii', F: 'IV', G: 'V', Am: 'vi', Bdim: 'vii°',
    Cmaj7: 'Imaj7', Dm7: 'ii7', G7: 'V7', Bm7b5: 'viiø7'
  };
  Object.entries(expected).forEach(([name, label]) => assert.equal(degreeForChord(name, 'C'), label, name));
  ['Cm', 'C/G', 'Cadd9', 'C6', 'C9', 'C11', 'C13', 'F#', 'C7', 'Caug'].forEach((name) => {
    assert.equal(degreeForChord(name, 'C'), null, name);
  });
  assert.equal(degreeForChord('C', null), null);
});

test('级数：A 小调自然/和声级数', () => {
  const expected = {
    Am: 'i', C: 'III', Dm: 'iv', Em: 'v', E: 'V', F: 'VI', G: 'VII',
    Bdim: 'ii°', E7: 'V7', 'G#dim': 'vii°'
  };
  Object.entries(expected).forEach(([name, label]) => assert.equal(degreeForChord(name, 'Am'), label, name));
  assert.deepEqual(parseKeySignature('F#m'), { pc: 6, minor: true, raw: 'F#m' });
});

test('级数：显式 key 进入 metadata，渲染开关只换显示文本', () => {
  const src = `# syntax=tab
# time=4/4
# key=C

@ C Dm
e|0-0-0-0-|
B|1-1-1-1-|
G|0-0-0-0-|
D|2-2-2-2-|
A|3-3-3-3-|
E|--------|`;
  const { score } = parse(src);
  assert.equal(score.metadata.key_signature, 'C');
  assert.equal(score.tracks[0].measures[0].chords[0].name, 'C');
  const layout = layoutTab(score, { width: 720, showChordDiagrams: true });
  const withDegrees = renderTabSVG(score, layout, { showDegrees: true });
  assert.ok(withDegrees.includes('>I<'));
  assert.ok(withDegrees.includes('>ii<'));
  assert.equal(score.tracks[0].measures[0].chords[0].name, 'C');
  const original = renderTabSVG(score, layout, {});
  assert.ok(original.includes('>C<'));
  assert.ok(original.includes('>Dm<'));
});

test('级数回退：渲染保留原和弦名，不出现 ? 或角标', () => {
  const src = `# syntax=tab
# time=4/4
# key=C

@ Cm C/G
e|0-0-0-0-|
B|1-1-1-1-|
G|0-0-0-0-|
D|2-2-2-2-|
A|3-3-3-3-|
E|--------|`;
  const { score } = parse(src);
  const out = renderTabSVG(score, layoutTab(score, { width: 720, showChordDiagrams: true }), { showDegrees: true });
  assert.ok(out.includes('>Cm<'));
  assert.ok(out.includes('>C/G<'));
  assert.ok(!out.includes('>?<'));
});

test('黄金快照：级数阶段 SVG 稳定', () => {
  const src = `# syntax=tab
# time=4/4
# key=C

@ C        G        Am       F
e|0-0-0-0-|3-3-3-3-|0-0-0-0-|1-1-1-1-|
B|1-1-1-1-|3-3-3-3-|1-1-1-1-|1-1-1-1-|
G|0-0-0-0-|0-0-0-0-|2-2-2-2-|2-2-2-2-|
D|2-2-2-2-|0-0-0-0-|2-2-2-2-|3-3-3-3-|
A|3-3-3-3-|2-2-2-2-|0-0-0-0-|3-3-3-3-|
E|--------|3-3-3-3-|--------|1-1-1-1-|`;
  const expected = readFileSync(new URL('../proto/snapshots/tab-degrees.svg', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const { score } = parse(src);
  const actual = renderTabSVG(score, layoutTab(score, { width: 720, showChordDiagrams: true }), { showDegrees: true });
  assert.equal(actual, expected);
});

test('黄金快照：歌词阶段 SVG 稳定', () => {
  const src = `# syntax=tab
# time=4/4

@ C Dm
L: 春 风 吹 过
>|d-u-d-u-|
e|--------|
B|0-0-0-0-|
G|0-0-0-0-|
D|0-0-0-0-|
A|0-0-0-0-|
E|--------|`;
  const expected = readFileSync(new URL('../proto/snapshots/tab-lyrics.svg', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const { score } = parse(src);
  const actual = renderTabSVG(score, layoutTab(score, { width: 720, showChordDiagrams: true }), {});
  assert.equal(actual, expected);
});

test('每个可查到的和弦画一张图，图数与和弦数一致', () => {
  const out = renderTabSVG(score, layoutTab(score, { width: 720, showChordDiagrams: true }), {});
  const diagrams = out.match(/<g class="chord-diagram"/g) || [];
  assert.equal(diagrams.length, 2); // Am / G
  assert.ok(out.includes('data-chord="Am"'));
  assert.ok(out.includes('data-chord="G"'));
});

test('查不到的和弦只画名，不画空框', () => {
  const { score: s2 } = parse(`# syntax=tab
# time=4/4

@ Cadd11
e|0-0-0-0|
B|--------|
G|--------|
D|--------|
A|--------|
E|--------|`);
  const out = renderTabSVG(s2, layoutTab(s2, { width: 720, showChordDiagrams: true }), {});
  assert.ok(out.includes('>Cadd11<'));
  assert.ok(!out.includes('class="chord-diagram"'));
});

test('C 和弦：空弦 ○ 与制音 × 在 nut 上方', () => {
  const entry = lookupChord('C');
  const out = [];
  const info = renderChordDiagram(out, entry, 20, 10, { scale: 0.85, color: { diagramLine: '#000', diagramDot: '#000', diagramMark: '#000', diagramLabel: '#000' } });
  const svg = out.join('');
  assert.equal(info.base, 1);
  assert.equal((svg.match(/<circle/g) || []).length, 5); // 2 空弦 ○ + 3 按弦点
  assert.equal((svg.match(/<line /g) || []).length >= 12, true); // 6 弦 + 5 品线 + 2 条 × 斜线
  assert.ok(svg.includes('stroke-width="2.1"')); // nut 0.85 × 2.5
});

test('F 和弦：横按胶囊覆盖 6 弦到 1 弦', () => {
  const entry = lookupChord('F');
  const out = [];
  renderChordDiagram(out, entry, 20, 10, { scale: 0.85, color: { diagramLine: '#000', diagramDot: '#000', diagramMark: '#000', diagramLabel: '#000' } });
  const svg = out.join('');
  const capsule = svg.match(/<rect x="[^"]+" y="[^"]+" width="([^"]+)" height="3.4"[^>]*rx="1.7"/);
  assert.ok(capsule, '横按胶囊缺失');
  assert.ok(Number(capsule[1]) > 28, '胶囊未覆盖整宽');
});

test('高把位：base > 1 时左侧标 4fr 且不画粗 nut', () => {
  const entry = lookupChord('C#m');
  const out = [];
  const info = renderChordDiagram(out, entry, 30, 10, { scale: 0.85, color: { diagramLine: '#000', diagramDot: '#000', diagramMark: '#000', diagramLabel: '#000' } });
  const svg = out.join('');
  assert.equal(info.base, 4);
  assert.ok(svg.includes('>4fr<'));
  assert.ok(!svg.includes('stroke-width="2.1"'), '高把位不应有粗 nut');
});

test('内置库全部和弦可渲染，无 NaN', () => {
  let rendered = 0;
  for (const entry of CHORD_LIBRARY) {
    const out = [];
    renderChordDiagram(out, entry, 20, 10, { scale: 0.85, color: { diagramLine: '#000', diagramDot: '#000', diagramMark: '#000', diagramLabel: '#000' } });
    const svg = out.join('');
    assert.ok(svg.includes(`data-chord="${entry.name}"`));
    assert.ok(!svg.includes('NaN'));
    assert.equal(entry.frets.length, 6);
    assert.equal(entry.frets.filter((f) => f > 0).length >= 1, true, `${entry.name} 没有按弦点`);
    rendered += 1;
  }
  assert.equal(rendered, CHORD_LIBRARY.length);
  assert.ok(CHORD_LIBRARY.length >= 40, '内置库少于 40 个');
});

test('内置和弦的音高与和弦名一致', () => {
  const OPEN_PC = { 6: 4, 5: 9, 4: 2, 3: 7, 2: 11, 1: 4 }; // E A D G B E
  const pcSet = (name) => {
    const parsed = parseChordSymbol(name);
    assert.ok(parsed, `和弦名无法解析：${name}`);
    assert.ok(parsed.intervals, `和弦后缀未覆盖：${name}`);
    const root = notePitchClass(parsed.root);
    return { root, tones: new Set(parsed.intervals.map((i) => (root + i) % 12)) };
  };

  for (const entry of CHORD_LIBRARY) {
    const { root, tones } = pcSet(entry.name);
    const played = new Set();
    entry.frets.forEach((fret, i) => {
      if (fret < 0) return;
      played.add((OPEN_PC[6 - i] + fret) % 12);
    });
    for (const pc of played) {
      assert.ok(tones.has(pc), `${entry.name} 出现和弦外音 ${pc}（形状 ${entry.frets.join(',')}）`);
    }
    assert.ok(played.has(root), `${entry.name} 缺少根音`);
  }
});

test('指法图在和弦名下方、谱体上方，不进入谱体', () => {
  const on = layoutTab(score, { width: 720, showChordDiagrams: true });
  const out = renderTabSVG(score, on, {});
  const diagramY = Number(out.match(/<g class="chord-diagram"[^>]*>[\s\S]*?<line x1="[^"]+" y1="([^"]+)"/)?.[1]);
  assert.ok(Number.isFinite(diagramY));
  assert.ok(diagramY < on.systems[0].staffTop, '指法图压到谱体');
});

console.log(`\nM3：${pass} 通过，${fail.length} 失败`);
if (fail.length > 0) process.exit(1);

