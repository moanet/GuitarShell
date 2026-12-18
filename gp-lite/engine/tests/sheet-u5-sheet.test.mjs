// U5 · 播放页两个面板弹层化
// 约束：面板一律为底部 sheet（遮罩 + 抓手 + 标题 + 内容 + 底部完成），
// 关闭路径 = 完成 / 遮罩 / 下滑 / Esc / Android 返回键；浮层优先于后退，
// 焦点进面板、关闭后回到触发按钮；「更多」面板底部信息行已移除。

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
  assert.match(template, /id="pair-panel" hidden role="dialog" aria-modal="true" aria-labelledby="pair-title" tabindex="-1"/);
  for (const part of ['sheet-grabber', 'sheet-head', 'sheet-body']) {
    const count = (template.match(new RegExp(`class="${part}"`, 'g')) || []).length;
    assert.ok(count >= 2, `sheet 结构 ${part} 应两处都有，实际 ${count}`);
  }
  // 音轨面板按定稿去底部完成键，sheet-foot / sheet-done 仅「更多」面板保留
  assert.match(template, /<button class="sheet-done" id="more-close"/);
});

test('sheet 走统一外观：居中 400、顶部圆角 18、遮罩 68% + 模糊', () => {
  assert.match(template, /\.more-panel,\s*\n\s*\.pair-panel \{[\s\S]*?width: min\(400px, 92vw\)/);
  assert.match(template, /border-radius: 18px 18px 0 0/);
  assert.match(template, /rgba\(var\(--shadow-rgb\), \.68\)/);
  assert.match(template, /backdrop-filter: blur\(2px\)/);
  assert.match(template, /\.sheet-done \{[\s\S]*?min-height: 46px/);
});

test('关闭路径齐备：完成 / 遮罩 / 下滑 / Esc / 返回键', () => {
  assert.match(template, /moreCloseBtn\.addEventListener\('click', \(\) => setMoreOpen\(false\)\)/);
  assert.match(template, /moreMask\?\.addEventListener\('click', \(\) => setMoreOpen\(false\)\)/);
  assert.match(template, /pairMask\?\.addEventListener\('click', \(\) => setPairPanelOpen\(false\)\)/);
  assert.match(template, /enableSheetDrag\(morePanel, moreMask/);
  assert.match(template, /enableSheetDrag\(pairPanel, pairMask/);
  assert.match(template, /function enableSheetDrag\(panel, mask, closeFn\)[\s\S]*?dy > 96/);
  assert.match(template, /if \(event\.key !== 'Escape'\) return;\s*\n\s*if \(closeTopOverlay\(\)\) event\.preventDefault\(\);/);
  assert.match(
    template,
    /addEventListener\('gs-back-request', \(\) => \{[\s\S]*?if \(closeTopOverlay\(\)\) return;[\s\S]*?goBackToApp\(\);/
  );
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
