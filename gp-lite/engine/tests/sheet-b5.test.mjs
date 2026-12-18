// B5-a · 长谱视口窗口：只把可见 system 送进 DOM，改宽度锚定同一小节

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from '../proto/parser.js';
import { layoutTab } from '../proto/tab-layout.js';
import { buildPlayPlan } from '../proto/play-plan.js';
import { locatePlayTick } from '../proto/tab-timeline.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';
import {
  visibleSystemRange,
  anchorForScroll,
  scrollTopForAnchor,
  maxScrollTop,
  systemViewportState,
  followScrollTop,
  spanForSystem,
  spanViewportState,
  followScrollTopForSpan
} from '../proto/score-viewport.js';
import { paginateSystems, pageIndexForMeasure, pageIndexForSystem } from '../proto/score-paginate.js';
import { exportPagePlan, canExportLongImage, safeFileStem, EXPORT_PAGE_HEIGHT } from '../proto/score-export.js';

let pass = 0;
const fail = [];
function test(name, fn) {
  try { fn(); pass += 1; console.log(`  ok   ${name}`); }
  catch (err) { fail.push(name); console.log(`  FAIL ${name}\n       ${err.message}`); }
}

const src = readFileSync(new URL('../../songs/long-100.gtm', import.meta.url), 'utf8');
const parsed = parse(src);
const score = parsed.score;
const layout390 = layoutTab(score, { width: 390, showChordDiagrams: true });
const layout720 = layoutTab(score, { width: 720, showChordDiagrams: true });

console.log('B5-a · 长谱视口窗口');

test('100 小节解析无告警，390 宽按内容装箱、小节不跨行', () => {
  assert.equal(parsed.issues.length, 0, JSON.stringify(parsed.issues));
  assert.equal(score.tracks[0].measures.length, 100);
  const laidOut = layout390.systems.reduce((sum, system) => sum + system.measures.length, 0);
  assert.equal(laidOut, 100);
  assert.ok(layout390.systems.length > 1 && layout390.systems.length < 100, `systems=${layout390.systems.length}`);
  for (const system of layout390.systems) {
    for (const box of system.measures) {
      assert.equal(box.tickStart, 0);
      assert.equal(box.tickEnd, box.capacity);
    }
  }
});

test('首屏只选可见 system + 1 个 overscan，不是全量', () => {
  const win = visibleSystemRange(layout390, 0, 600, 1);
  assert.equal(win.start, 0);
  assert.ok(win.end < layout390.systems.length, `end=${win.end}`);
  assert.ok(win.systems.length <= 6, `选了 ${win.systems.length} 个 system`);
  assert.equal(win.offsetY, layout390.systems[0].y);
  assert.ok(win.height >= 600, `窗口高 ${win.height} 不足一屏`);
});

test('滚到中段只包含附近 system，offsetY 对齐窗口首个 system', () => {
  const mid = Math.floor(layout390.systems.length / 2);
  const target = layout390.systems[mid];
  const win = visibleSystemRange(layout390, target.y + 20, 600, 1);
  assert.ok(win.start <= mid && win.end > mid, `${win.start}..${win.end}`);
  assert.ok(win.systems.length <= 7, `选了 ${win.systems.length} 个 system`);
  assert.equal(win.offsetY, layout390.systems[win.start].y);
});

test('滚到底时窗口收在最后一个 system，不越界', () => {
  const win = visibleSystemRange(layout390, maxScrollTop(layout390, 600), 600, 1);
  assert.equal(win.end, layout390.systems.length);
  assert.equal(win.offsetY, layout390.systems[win.start].y);
  assert.ok(win.start > 0);
});

test('anchorForScroll 记录顶部小节与偏移，scrollTopForAnchor 能回原位', () => {
  const system = layout390.systems[20];
  const anchor = anchorForScroll(layout390, system.y + 37);
  assert.equal(anchor.measureIndex, system.measures[0].index);
  assert.equal(anchor.offset, 37);
  const top = scrollTopForAnchor(layout390, anchor, 600);
  assert.equal(top, system.y + 37);
});

test('390 → 720 改宽后仍锚定同一小节，不回到顶部', () => {
  const anchor = anchorForScroll(layout390, layout390.systems[20].y + 30);
  const top = scrollTopForAnchor(layout720, anchor, 600);
  const target = layout720.systems.find((system) => (
    system.measures.some((box) => box.index === anchor.measureIndex)
  ));
  assert.ok(target, `720 宽找不到 m${anchor.measureIndex + 1}`);
  assert.ok(top >= target.y && top <= target.y + target.height, `top=${top}, system=${target.y}..${target.y + target.height}`);
  assert.ok(top > 0);
});

test('窗口 SVG 的节点数远小于全量，且带 translate 偏移', () => {
  const midSystem = layout390.systems[Math.floor(layout390.systems.length / 2)];
  const win = visibleSystemRange(layout390, midSystem.y, 600, 1);
  const full = renderTabSVG(score, layout390, { showDegrees: true });
  const part = renderTabSVG(score, layout390, {
    showDegrees: true,
    systems: win.systems,
    offsetY: win.offsetY,
    height: win.height
  });
  const lines = (svg) => (svg.match(/<line /g) || []).length;
  assert.ok(lines(part) < lines(full) / 3, `窗口 ${lines(part)} / 全量 ${lines(full)}`);
  assert.ok(part.includes('translate(0,-'));
  assert.ok(!full.includes('translate(0,-'));
});

test('窗口高度与 viewBox 按可见范围收缩，不沿用全谱高度', () => {
  const midSystem = layout390.systems[Math.floor(layout390.systems.length / 2)];
  const win = visibleSystemRange(layout390, midSystem.y, 600, 1);
  const svg = renderTabSVG(score, layout390, {
    systems: win.systems,
    offsetY: win.offsetY,
    height: win.height
  });
  assert.ok(svg.includes(`height="${win.height}"`), svg.slice(0, 160));
  assert.ok(svg.includes(`viewBox="0 0 ${layout390.width} ${win.height}"`));
});

console.log('B5-b · 播放跟随');
test('当前 system 在视口舒适区时不滚', () => {
  const system = layout390.systems[10];
  const scrollTop = system.y - 200;
  const state = systemViewportState(layout390, system, scrollTop, 600);
  assert.equal(state.comfortable, true);
  assert.equal(followScrollTop(layout390, system, scrollTop, 600), null);
});

test('当前 system 落到视口下方时，滚到 system 顶部 1/3', () => {
  const system = layout390.systems[20];
  const target = followScrollTop(layout390, system, 0, 600);
  assert.equal(target, system.y - 200);
  const state = systemViewportState(layout390, system, target, 600);
  assert.equal(state.visible, true);
  assert.equal(state.comfortable, true);
});

test('当前 system 跑到视口上方时，回滚到同一 system', () => {
  const system = layout390.systems[10];
  const target = followScrollTop(layout390, system, system.y + 300, 600);
  assert.equal(target, system.y - 200);
});

test('m1 与谱尾都夹在滚动边界内', () => {
  assert.equal(followScrollTop(layout390, layout390.systems[0], 500, 600), 0);
  const last = layout390.systems[layout390.systems.length - 1];
  const target = followScrollTop(layout390, last, 0, 600);
  assert.equal(target, maxScrollTop(layout390, 600));
  assert.ok(target <= maxScrollTop(layout390, 600));
});

test('高 system 滚到目标后不重复产生同一目标', () => {
  const layout = { height: 5000 };
  const tall = { y: 1000, height: 1000 };
  const target = followScrollTop(layout, tall, 0, 600);
  assert.equal(target, 800);
  assert.equal(followScrollTop(layout, tall, target, 600), null);
});

test('反复第二遍回到 m1 时，跟随目标回到谱首', () => {
  const repeatSrc = `# title=反复记号
# tempo=300
# time=4/4
# repeat=2
# syntax=tab

@  C    G     1. C 2. F
e|:0---|3---:|0---|1---|
B|-----|----:|----|----|
G|-----|----:|----|----|
D|-----|----:|----|----|
A|-----|----:|----|----|
E|-----|----:|----|----|`;
  const repeatScore = parse(repeatSrc).score;
  const repeatLayout = layoutTab(repeatScore, { width: 390, showChordDiagrams: true });
  const plan = buildPlayPlan(repeatScore);
  const secondPass = plan.steps.find((step) => step.pass === 2 && step.measureIndex === 0);
  assert.ok(secondPass, '没有第二遍 m1');
  const pos = locatePlayTick(repeatScore, repeatLayout, plan, secondPass.playStartTick);
  assert.equal(pos.system.index, 0);
  assert.equal(followScrollTop(repeatLayout, pos.system, repeatLayout.height, 600), 0);
});

test('双轨整段：A 行顶到 B 行底算一个整体，单轨退回自身行高', () => {
  const pairLayout = {
    pair: true,
    height: 5000,
    systems: [
      { index: 0, pairIndex: 0, y: 100, height: 200 },
      { index: 1, pairIndex: 0, y: 310, height: 200 },
      { index: 2, pairIndex: 1, y: 520, height: 200 }
    ]
  };
  const pairSpan = spanForSystem(pairLayout, pairLayout.systems[0]);
  assert.equal(pairSpan.top, 100);
  assert.equal(pairSpan.bottom, 510);
  assert.equal(pairSpan.systems.length, 2);
  const singleSpan = spanForSystem({ systems: [] }, { y: 100, height: 200 });
  assert.equal(singleSpan.top, 100);
  assert.equal(singleSpan.bottom, 300);
});

test('双轨跟随按整段居中，B 行底部不会被顶出视口', () => {
  const pairLayout = {
    pair: true,
    height: 5000,
    systems: [
      { index: 0, pairIndex: 0, y: 1000, height: 200 },
      { index: 1, pairIndex: 0, y: 1210, height: 200 }
    ]
  };
  const span = spanForSystem(pairLayout, pairLayout.systems[0]);
  // 末行：整段谱表底贴视口底（bottom=1410，1410-600=810），不再居中。
  const target = followScrollTopForSpan(pairLayout, span, 0, 600);
  assert.equal(target, 810);
  const state = spanViewportState(span, target, 600);
  assert.ok(state.bottom <= target + 600, 'B 行底必须在视口内');
  assert.equal(followScrollTopForSpan(pairLayout, span, target, 600), null);
});

test('双轨非末段仍按整段居中，只有末段改底对齐', () => {
  const layout = {
    pair: true,
    height: 6000,
    systems: [
      { index: 0, pairIndex: 0, y: 100, height: 200 },
      { index: 1, pairIndex: 0, y: 310, height: 200 },
      { index: 2, pairIndex: 1, y: 520, height: 200 }
    ]
  };
  const mid = spanForSystem(layout, layout.systems[0]);
  // 中间段居中：span 100..510，h=410，center=300 → 100-(300-205)=5
  assert.equal(followScrollTopForSpan(layout, mid, 0, 600), 5);
  const tail = spanForSystem(layout, layout.systems[2]);
  // 末段底对齐：bottom=720，720-600=120
  assert.equal(followScrollTopForSpan(layout, tail, 0, 600), 120);
});

test('横屏末行扣悬浮条预留：谱表底贴可视区底，不压进预留', () => {
  const layout = {
    pair: true,
    height: 3000,
    systems: [
      { index: 0, pairIndex: 0, y: 100, height: 200 },
      { index: 1, pairIndex: 0, y: 310, height: 200 },
      { index: 2, pairIndex: 1, y: 2800, height: 150 }
    ]
  };
  const tail = spanForSystem(layout, layout.systems[2]);
  // 横屏视口 306，悬浮条预留 54，可视底 252；末行 bottom=2950 → 2950-252=2698。
  const target = followScrollTopForSpan(layout, tail, 0, 306, 153, 'visual', 252);
  assert.equal(target, 2698);
  assert.equal(2950 - target, 252, '谱表底贴可视区底，距悬浮条上沿 0');
});

test('单轨跟随稳健：首行与谱尾被滚动边界夹住，不出现反复回弹', () => {
  const flat = { height: 5000, systems: [] };
  const head = { y: 0, height: 200 };
  assert.equal(followScrollTopForSpan(flat, spanForSystem(flat, head), 0, 600), null);
  const tail = { y: 4900, height: 200 };
  const target = followScrollTopForSpan(flat, spanForSystem(flat, tail), 0, 600);
  assert.equal(target, maxScrollTop(flat, 600));
  assert.equal(followScrollTopForSpan(flat, spanForSystem(flat, tail), target, 600), null);
});

test('P1.1 换行即居中：已在舒适带内但偏离中心时仍滚到正中', () => {
  // 视口 800 高、当前行 y=400/h=120、scrollTop=100：旧 18%–82% 舒适带判定 comfortable 不滚；
  // P1.1 起每次跟随都居中到视口中央（centered = 400 - (800-120)/2 = 60）。
  const layout = { height: 5000, systems: [] };
  const span = spanForSystem(layout, { y: 400, height: 120 });
  assert.equal(span.top, 400);
  const target = followScrollTopForSpan(layout, span, 100, 800);
  assert.equal(target, 60);
  // 到达居中位置后不再产生重复目标
  assert.equal(followScrollTopForSpan(layout, span, target, 800), null);
});

test('P1.2 横屏屏幕中心：传入 centerY 时行中心对齐该点而非容器中心', () => {
  // 视口高 800（容器中心 400）；横屏顶部有标题栏，屏幕中心在容器坐标系偏上（centerY=360）。
  const layout = { height: 5000, systems: [] };
  const span = spanForSystem(layout, { y: 400, height: 120 });
  // 不传 centerY：仍按容器中心 400，目标 scrollTop=60（P1.1 行为回归保护）
  assert.equal(followScrollTopForSpan(layout, span, 100, 800), 60);
  // 传 centerY=360：行中心内容坐标 460，目标 scrollTop=100（460-100=360）
  assert.equal(followScrollTopForSpan(layout, span, 50, 800, 360), 100);
  // 到达目标后不再产生重复目标
  assert.equal(followScrollTopForSpan(layout, span, 100, 800, 360), null);
  // 段高于视口时退化为顶对齐，centerY 不影响
  const tall = spanForSystem(layout, { y: 200, height: 1000 });
  assert.equal(followScrollTopForSpan(layout, tall, 0, 800, 360), 200);
});

test('P1.2 横屏视觉锚点：anchor=visual 对齐谱表视觉行中心而非预留盒中心', () => {
  // 模拟横屏六线谱行：预留盒 y=767/h=235（上方含和弦/技术行等空层），staffTop=876、staffBottom=956。
  const layout = { height: 4000, systems: [] };
  const sys = { y: 767, height: 235, staffTop: 876, staffBottom: 956, measures: [] };
  const span = spanForSystem(layout, sys);
  // 视觉锚点：top=staffTop-6=870，bottom=staffBottom+30=986，center=928（盒中心=884.5，视觉中心偏下）
  assert.ok(span.visual, '应返回视觉锚点');
  assert.equal(span.visual.top, 870);
  assert.equal(span.visual.bottom, 986);
  assert.equal(span.visual.center, 928);
  // 横屏 centerY=129（屏幕中心在 stage 坐标系）：视觉中心 928 对齐 129 → target=799
  assert.equal(followScrollTopForSpan(layout, span, 0, 306, 129, 'visual'), 799);
  // 默认 box 锚点：盒中心 884.5 对齐 129 → target=755.5（P1.2 第一版行为，回归保护）
  assert.equal(followScrollTopForSpan(layout, span, 0, 306, 129), 755.5);
  // 无 staffTop 的旧 layout / mock：visual=null，anchor=visual 自动回退盒中心
  const old = spanForSystem(layout, { y: 100, height: 200, measures: [] });
  assert.equal(old.visual, null);
  assert.equal(
    followScrollTopForSpan(layout, old, 0, 306, 129, 'visual'),
    followScrollTopForSpan(layout, old, 0, 306, 129)
  );
  // 视觉行高于视口时退化为视觉顶对齐（staffTop-6），不产生负滚动
  const tallSpan = spanForSystem(layout, { y: 0, height: 2000, staffTop: 106, staffBottom: 1900 });
  assert.equal(followScrollTopForSpan(layout, tallSpan, 0, 306, 129, 'visual'), 100);
});

console.log('B5-c · 横向翻页');
const paged390 = paginateSystems(layout390.systems, 616);

test('390 宽 616 页高按 system 高度分页，system 不跨页', () => {
  assert.equal(paged390.issues.length, 0);
  assert.ok(paged390.pages.length > 1, `pages=${paged390.pages.length}`);
  assert.equal(paged390.pages[0].start, 0);
  assert.equal(paged390.pages[paged390.pages.length - 1].end, layout390.systems.length);
  const seen = paged390.pages.flatMap((page) => page.systems.map((system) => system.index));
  assert.deepEqual(seen, layout390.systems.map((system) => system.index));
  for (const page of paged390.pages) {
    const stacked = page.systems.reduce((sum, system) => sum + system.height, 0);
    assert.ok(stacked <= 616 || page.systems.length === 1, `页高 ${stacked}`);
  }
});

test('页码按谱面小节顺序，m1 / m51 / m100 落在正确页', () => {
  const pageOfSystem = (index) => pageIndexForSystem(paged390.pages, layout390.systems[index]);
  const systemOfMeasure = (measureIndex) => layout390.systems.findIndex(
    (system) => system.measures.some((box) => box.index === measureIndex)
  );
  assert.equal(pageIndexForMeasure(paged390.pages, 0), pageOfSystem(systemOfMeasure(0)));
  assert.equal(pageIndexForMeasure(paged390.pages, 50), pageOfSystem(systemOfMeasure(50)));
  assert.equal(pageIndexForMeasure(paged390.pages, 99), pageOfSystem(systemOfMeasure(99)));
});

test('system 映射页码，供播放自动翻页使用', () => {
  const last = layout390.systems.length - 1;
  assert.equal(pageIndexForSystem(paged390.pages, layout390.systems[0]), 0);
  assert.ok(pageIndexForSystem(paged390.pages, layout390.systems[Math.floor(last / 2)]) > 0);
  assert.equal(pageIndexForSystem(paged390.pages, layout390.systems[last]), paged390.pages.length - 1);
  assert.equal(pageIndexForSystem(paged390.pages, { index: 999 }), -1);
});

test('单 system 高于页高时仍单独成页，并给出 page-overflow 警告', () => {
  const tall = { index: 7, y: 100, height: 900, measures: [] };
  const result = paginateSystems([tall], 500);
  assert.equal(result.pages.length, 1);
  assert.equal(result.pages[0].systems.length, 1);
  assert.equal(result.issues[0].code, 'page-overflow');
});

test('分页 SVG 只画当前页 system，高度等于页高，带 translate 偏移', () => {
  const page = paged390.pages[Math.floor(paged390.pages.length / 2)];
  const full = renderTabSVG(score, layout390, { showDegrees: true });
  const part = renderTabSVG(score, layout390, {
    showDegrees: true,
    systems: page.systems,
    offsetY: page.y0,
    height: page.pageHeight
  });
  const lines = (svg) => (svg.match(/<line /g) || []).length;
  assert.ok(lines(part) < lines(full) / 3, `分页 ${lines(part)} / 全量 ${lines(full)}`);
  assert.ok(part.includes(`height="${page.pageHeight}"`));
  assert.ok(part.includes(`viewBox="0 0 ${layout390.width} ${page.pageHeight}"`));
  assert.ok(part.includes(`translate(0,-${page.y0})`));
});

test('tie 弧存在且不成孤：拆到两个 system 时 start / end 成对', () => {
  const e2eScore = parse(readFileSync(new URL('../../songs/e2e-song.gtm', import.meta.url), 'utf8')).score;
  const e2eLayout = layoutTab(e2eScore, { width: 390, showChordDiagrams: true });
  const full = renderTabSVG(e2eScore, e2eLayout, {});
  const count = (needle) => (full.match(new RegExp(needle, 'g')) || []).length;
  assert.ok(count('class="tie-arc"') > 0, '样谱里应当存在 tie');
  assert.equal(count('data-tie-part="start"'), count('data-tie-part="end"'));
});

console.log('B5-d · 导出分页');
const exportPlan = exportPagePlan(layout390, { pageHeight: EXPORT_PAGE_HEIGHT });

test('导出分页按 1120 页高切页，所有 system 只出现一次且不跨页', () => {
  assert.ok(exportPlan.pages.length > 1, `页数 ${exportPlan.pages.length}`);
  assert.ok(exportPlan.pages.length < 50, `页数 ${exportPlan.pages.length}`);
  assert.equal(exportPlan.issues.length, 0);
  const seen = exportPlan.pages.flatMap((page) => page.systems.map((system) => system.index));
  assert.deepEqual(seen, layout390.systems.map((system) => system.index));
  assert.equal(new Set(seen).size, layout390.systems.length);
  for (const page of exportPlan.pages) {
    for (const system of page.systems) {
      const bottom = system.y + system.height;
      assert.ok(bottom <= page.y0 + page.exportHeight + 0.001, `system ${system.index} 超出导出页`);
    }
  }
});

test('最高的 system 高于请求页高时，导出页高自动抬到能完整装下', () => {
  const tallLayout = { width: 390, systems: [{ index: 0, y: 100, height: 1500, measures: [] }] };
  const tallPlan = exportPagePlan(tallLayout, { pageHeight: 1120 });
  assert.ok(tallPlan.pageHeight >= 1524, `页高 ${tallPlan.pageHeight}`);
  assert.equal(tallPlan.issues.length, 0);
  assert.equal(tallPlan.pages.length, 1);
});

test('长图 PNG 受 8000 px 上限约束，超限要改用分页', () => {
  assert.equal(canExportLongImage({ width: 1024, height: 2695 }), true);
  assert.equal(canExportLongImage({ width: 720, height: 5000 }), false);
  assert.equal(canExportLongImage({ width: 390, height: 7781 }), false);
});

test('导出文件名去掉路径分隔符与非法字符', () => {
  assert.equal(safeFileStem('B5 / 长谱: test?'), 'B5 _ 长谱_ test_');
  assert.equal(safeFileStem('   '), 'score');
  assert.equal(safeFileStem('a\\b/c'), 'a_b_c');
});

console.log(`\nB5-a/B5-b/B5-c/B5-d：${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
