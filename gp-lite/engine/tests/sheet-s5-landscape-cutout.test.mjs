// S5 · 手机横屏左侧白条
// 约束：横屏窗口铺满挖孔区，页面只让顶栏控件避让 cutout，不由 .shell 留整条安全区。
// 真机左右横屏截图留到收尾验收。

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const ROOT = `${HERE}../../..`;
const template = readFileSync(`${HERE}../pages/player.template.html`, 'utf8');
const mainActivity = readFileSync(`${ROOT}/android/app/src/main/java/com/guitarshell/MainActivity.java`, 'utf8');

let pass = 0;
const fail = [];
function test(name, fn) {
  try { fn(); pass += 1; console.log(`  ok   ${name}`); }
  catch (err) { fail.push(name); console.log(`  FAIL ${name}\n       ${err.message}`); }
}

const landscape = template.match(/@media \(orientation: landscape\) and \(max-height: 520px\) \{[\s\S]*?\n  \}/);
assert.ok(landscape, '找不到横屏媒体查询');
const css = landscape[0];

console.log('S5 · landscape cutout');

test('viewport 允许铺到安全区', () => {
  assert.match(template, /<meta name="viewport"[^>]*viewport-fit=cover/);
});

test('横屏 .shell 不再用左右 safe-area 留整条空白', () => {
  const shell = css.match(/\.shell \{[\s\S]*?\n    \}/);
  assert.ok(shell, '找不到横屏 .shell');
  assert.equal(/padding:[^;]*safe-area-inset-(left|right)/.test(shell[0]), false, '.shell 仍用左右安全区做 padding');
  assert.match(shell[0], /padding:[^;]*8px[^;]*;/);
});

test('顶栏、信息行和工具栏按 cutout 局部避让', () => {
  assert.match(css, /--cutout-left:\s*max\(0px, calc\(env\(safe-area-inset-left, 0px\) - 8px\)\)/);
  assert.match(css, /--cutout-right:\s*max\(0px, calc\(env\(safe-area-inset-right, 0px\) - 8px\)\)/);
  assert.match(css, /#topbar,\s*\n\s*\.meta \{[\s\S]*?padding-left:\s*calc\(2px \+ var\(--cutout-left\)\)/);
  assert.match(css, /\.toolbar \{[\s\S]*?padding:\s*4px calc\(6px \+ var\(--cutout-right\)\) 4px calc\(6px \+ var\(--cutout-left\)\)/);
});

test('原生 API 30+ 放开长边挖孔，API 28/29 退回短边', () => {
  assert.match(mainActivity, /LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS/);
  assert.match(mainActivity, /LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES/);
  assert.match(mainActivity, /Build\.VERSION\.SDK_INT >= Build\.VERSION_CODES\.R/);
  assert.match(mainActivity, /layoutInDisplayCutoutMode/);
  assert.match(mainActivity, /applyCutoutLayout\(\);/);
  assert.match(mainActivity, /Build\.VERSION\.SDK_INT < Build\.VERSION_CODES\.P/);
});

test('DecorView 不自动内缩，否则 WebView 仍被挖孔挤出整条', () => {
  assert.match(mainActivity, /WindowCompat\.setDecorFitsSystemWindows\(getWindow\(\), false\)/);
});

test('WebView 用上下外边距让进系统栏，顶栏不再消失', () => {
  assert.match(mainActivity, /applyWebViewInsets\(\);/);
  assert.match(mainActivity, /WindowInsets\.Type\.systemBars\(\)/);
  assert.match(mainActivity, /margins\.topMargin = top/);
  assert.match(mainActivity, /margins\.bottomMargin = bottom/);
  assert.match(mainActivity, /onConfigurationChanged\(Configuration newConfig\)/);
  assert.doesNotMatch(mainActivity, /view\.setPadding\(view\.getPaddingLeft/);
});

console.log(`\nS5: ${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
