// U5 · 播放页两个面板弹层化
// 「更多」面板为底部 sheet（遮罩 + 抓手 + 标题 + 内容 + 底部完成 + 下滑关闭）；
// 音轨面板（pair-panel）为入口上方居中浮层：无抓手、无下滑拖拽，仅遮罩 / 再点入口 / Esc / 返回键关闭。
// 浮层优先于后退，焦点进面板、关闭后回到触发按钮；「更多」面板底部信息行已移除。

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const template = readFileSync(`${HERE}../pages/player.template.html`, 'utf8');

let pass = 0;
const fail = [];
function test(name, fn) {
  try { fn(); pass += 1; console.log(`  ok   ${name}`); }
  catch (err) { fail.push(name); console.log(`  FAIL ${name}\n       ${err.message}`); }
}

test('两个面板都是 aria-modal 的底部 sheet', () => {
  assert.match(template, /class="app-mask" id="more-mask" hidden/);
  assert.match(template, /class="app-mask" id="pair-mask" hidden/);
  assert.match(template, /id="more-panel" hidden role="dialog" aria-modal="true" aria-labelledby="more-title" tabindex="-1"/);
  assert.match(template, /id="pair-panel" hidden role="dialog" aria-modal="true" aria-label="音轨" tabindex="-1"/);
  const bodyCount = (template.match(/class="sheet-body"/g) || []).length;
  assert.ok(bodyCount >= 2, `sheet-body 应两处都有，实际 ${bodyCount}`);
  // 音轨面板去标题头；sheet-head 仅「更多」面板保留
  assert.equal(/<div class="pair-panel[^>]*>[\s\S]{0,80}?sheet-head/.test(template), false, '音轨面板不应带标题头');
  // 抓手仅「更多」面板保留；音轨面板为浮层、不带抓手
  assert.match(template, /<div class="more-panel"[\s\S]*?<div class="sheet-grabber"/);
  assert.equal(/<div class="pair-panel[^>]*>[\s\S]{0,80}?sheet-grabber/.test(template), false, '音轨面板不应带抓手');
  // 音轨面板按定稿去底部完成键，sheet-foot / sheet-done 仅「更多」面板保留
  assert.match(template, /<button class="sheet-done" id="more-close"/);
});

test('面板外观：更多贴底 sheet 上圆角；音轨浮层全圆角、居中 400', () => {
  assert.match(template, /\.more-panel \{[\s\S]*?width: min\(400px, 92vw\)/);
  assert.match(template, /\.pair-panel \{[\s\S]*?width: min\(400px, 92vw\)/);
  assert.match(template, /\.more-panel \{[\s\S]*?border-radius: 18px 18px 0 0/);
  assert.match(template, /\.pair-panel \{[\s\S]*?bottom: 54px;[\s\S]*?border-radius: 18px;/);
  assert.match(template, /rgba\(var\(--shadow-rgb\), \.68\)/);
  assert.match(template, /backdrop-filter: blur\(2px\)/);
  assert.match(template, /\.sheet-done \{[\s\S]*?min-height: 46px/);
});

test('关闭路径：更多支持完成/遮罩/下滑；音轨仅遮罩/再点入口，无下滑拖拽', () => {
  assert.match(template, /moreCloseBtn\.addEventListener\('click', \(\) => setMoreOpen\(false\)\)/);
  assert.match(template, /moreMask\?\.addEventListener\('click', \(\) => setMoreOpen\(false\)\)/);
  assert.match(template, /pairMask\?\.addEventListener\('click', \(\) => setPairPanelOpen\(false\)\)/);
  assert.match(template, /enableSheetDrag\(morePanel, moreMask/);
  assert.equal(/enableSheetDrag\(pairPanel/.test(template), false, '音轨面板不应绑定下滑拖拽');
  assert.match(template, /function enableSheetDrag\(panel, mask, closeFn\)[\s\S]*?dy > 96/);
  assert.match(template, /if \(event\.key !== 'Escape'\) return;\s*\n\s*if \(closeTopOverlay\(\)\) event\.preventDefault\(\);/);
  assert.match(
    template,
    /addEventListener\('gs-back-request', \(\) => \{[\s\S]*?if \(closeTopOverlay\(\)\) return;[\s\S]*?goBackToApp\(\);/
  );
});

test('竖屏面板锚定入口下方；倍速竖屏垂直下拉', () => {
  // 竖屏控制条在顶部文档流：面板兜底 top 锚定（精确 top 由 positionPairPanel 按入口 rect 写入）
  assert.match(template, /\.pair-panel \{ bottom: auto; top: 70px; \}/);
  assert.match(template, /function positionPairPanel\(\)[\s\S]*?isCompactLandscape\(\)/);
  assert.match(template, /function resetPairPanelPosition\(\)/);
  // 竖屏倍速：垂直列表、向下展开、右对齐，不横向溢出
  assert.match(template, /\.float-speed-pop \{[\s\S]*?right: 0;[\s\S]*?flex-direction: column;/);
  assert.match(template, /\.float-speed-opt \{[\s\S]*?justify-content: flex-start;/);
});

test('浮层栈：开后焦点进面板、关后回触发按钮', () => {
  assert.match(template, /const overlayStack = \[\];/);
  assert.match(template, /function openOverlay\([\s\S]*?panel\.focus\(\{ preventScroll: true \}\)/);
  assert.match(template, /function closeOverlay\([\s\S]*?entry\.trigger\.focus\(\{ preventScroll: true \}\)/);
  assert.match(template, /overlayStack\.push\(entry\)/);
  assert.match(template, /overlayStack\.splice\(index, 1\)/);
});

test('旧的浮层残留清零：无「点击外部关闭」文档监听、无旧关闭键', () => {
  assert.equal(template.includes('more-head'), false, '仍有 .more-head');
  assert.equal(template.includes('pair-panel-head'), false, '仍有 .pair-panel-head');
  const outsideDocClick = template.match(/document\.addEventListener\('click',[\s\S]{0,160}?setMoreOpen\(false\)/g) || [];
  assert.deepEqual(outsideDocClick, [], '仍有文档级点击外部关闭');
  const bareHidden = (template.match(/(morePanel|pairPanel)\.hidden = (true|!next|!(next))/g) || []);
  assert.deepEqual(bareHidden, [], '仍有绕过浮层栈的裸显隐');
});

test('「更多」底部信息说明行已移除', () => {
  assert.equal(template.includes('class="more-hint"'), false, '仍有 more-hint 标记');
  assert.equal(template.includes('.more-hint'), false, '仍有 .more-hint 样式');
});

console.log(`\nU5: ${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
