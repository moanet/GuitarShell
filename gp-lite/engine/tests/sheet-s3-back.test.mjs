// S3/S6 · GP 查看页返回入口与返回栈
// 页面逻辑在模板内联，这里对源码做回归断言；真机横竖屏手势留到收尾验收。

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const ROOT = `${HERE}../../..`;
const template = readFileSync(`${HERE}../pages/player.template.html`, 'utf8');
const backGuard = readFileSync(`${ROOT}/android/app/src/main/java/com/guitarshell/BackGuardPlugin.java`, 'utf8');
const mainActivity = readFileSync(`${ROOT}/android/app/src/main/java/com/guitarshell/MainActivity.java`, 'utf8');

let pass = 0;
const fail = [];
function test(name, fn) {
  try { fn(); pass += 1; console.log(`  ok   ${name}`); }
  catch (err) { fail.push(name); console.log(`  FAIL ${name}\n       ${err.message}`); }
}

function functionSource(name) {
  const match = template.match(new RegExp(`function ${name}\\([^)]*\\) \\{[\\s\\S]*?\\n\\}`));
  assert.ok(match, `找不到函数 ${name}`);
  return match[0];
}

console.log('S3/S6 · GP viewer back');

test('返回按钮常显，浏览器独立页也能看到', () => {
  const button = template.match(/<button[^>]*id="app-back"[^>]*>/);
  assert.ok(button, '缺少 #app-back');
  assert.equal(/\bhidden\b/.test(button[0]), false, '#app-back 仍有 hidden');
  assert.match(button[0], /aria-label="返回谱库"/);
});

test('按钮与 gs-back-request 走同一个返回函数', () => {
  // 4.3-08.01：浮层不再自带标题栏，embed 模式下这颗返回钮改发 gs-gp-request-close
  // 请外层关浮层（在 iframe 里 goBackToApp 只会翻自身历史，退不出浮层）；
  // 直达页 / 浏览器独立页仍走原来的 goBackToApp。
  assert.match(
    template,
    /appBackBtn\.addEventListener\('click', \(\) => \{[\s\S]*?__GS_GP_EMBED[\s\S]*?closeGpEmbedFromPlayer\(\)[\s\S]*?goBackToApp\(\)/
  );
  const embedClose = functionSource('closeGpEmbedFromPlayer');
  assert.match(embedClose, /stopPlayback\(/);
  assert.match(embedClose, /resetPracticeSessionPosition\(/);
  assert.match(embedClose, /__GS_GP_POST\('gs-gp-request-close'/);
  // U5：返回键优先关浮层，栈空后再回到 App
  assert.match(
    template,
    /addEventListener\('gs-back-request', \(\) => \{[\s\S]*?if \(closeTopOverlay\(\)\) return;[\s\S]*?goBackToApp\(\);/
  );
  const body = functionSource('goBackToApp');
  assert.match(body, /stopPlayback\(/);
  assert.match(body, /resetPracticeSessionPosition\(\)/);
  assert.match(body, /restorePortraitOrientation\(\)/);
  assert.match(body, /navigateToLibrary\(\)/);
});

test('返回时位置清零，但保留 BPM / 变调夹 / 循环设置', () => {
  const body = functionSource('resetPracticeSessionPosition');
  assert.match(body, /buildSessionSnapshot\(0\)/);
  assert.match(body, /tick: 0/);
  assert.match(body, /scrollTop: 0/);
  assert.match(body, /putSession\(/);
});

test('只回到同源 index.html，不退回壳外页面', () => {
  const code = functionSource('historyBackStaysInApp');
  const fn = new Function('document', 'location', 'URL', `${code}; return historyBackStaysInApp();`);
  const run = (referrer, location) => fn({ referrer }, location, URL);
  const appLocation = { protocol: 'https:', origin: 'https://example.com' };
  assert.equal(run('https://example.com/GuitarShell/index.html', appLocation), true);
  assert.equal(run('https://example.com/GuitarShell/', appLocation), true);
  assert.equal(run('https://evil.example/player.html', appLocation), false);
  assert.equal(run('', appLocation), false);
  assert.equal(
    run('file:///android_asset/public/index.html', { protocol: 'file:', origin: 'null' }),
    true
  );
  assert.match(template, /new URL\('\.\.\/index\.html', location\.href\)/);
  assert.equal(template.includes("'../../index.html'"), false, 'gp-lite/player.html 只上一级到 index.html');
});

test('原生侧为 GP 查看页单独保留返回层', () => {
  assert.match(backGuard, /setViewerActive\(/);
  assert.match(backGuard, /isViewerActive\(/);
  assert.match(mainActivity, /guard\.isViewerActive\(\)/);
  assert.match(template, /syncViewerBackGuard\(true\)/);
  assert.match(template, /syncViewerBackGuard\(false\)/);
});

console.log(`\nS3/S6: ${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
