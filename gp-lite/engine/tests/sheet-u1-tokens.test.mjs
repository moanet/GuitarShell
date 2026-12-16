// U1 · 色板单一来源
// 约束：播放页不再自持 16 个 hex，深/浅两套 token 由 build-player.mjs 从 css/layout.css 原样注入。

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const ROOT = `${HERE}../../..`;
const template = readFileSync(`${HERE}../pages/player.template.html`, 'utf8');
const player = readFileSync(`${HERE}../../player.html`, 'utf8');
const layoutCss = readFileSync(`${ROOT}/css/layout.css`, 'utf8');

let pass = 0;
const fail = [];
function test(name, fn) {
  try { fn(); pass += 1; console.log(`  ok   ${name}`); }
  catch (err) { fail.push(name); console.log(`  FAIL ${name}\n       ${err.message}`); }
}

function block(source, selector) {
  const at = source.indexOf(selector);
  assert.ok(at >= 0, `找不到 ${selector}`);
  return source.slice(at, source.indexOf('}', at) + 1);
}

console.log('U1 · tokens');

test('模板保留 token 占位符，不自持色值', () => {
  assert.match(template, /\/\*__TOKENS__\*\/|__TOKENS__/);
  const rootBlock = template.match(/<style>[\s\S]*?:root/i);
  assert.ok(rootBlock, '找不到页面根样式');
});

test('页面里不再出现 --text 这个未定义变量', () => {
  assert.equal(template.includes('var(--text)'), false);
  assert.equal(player.includes('var(--text)'), false);
});

test('启动脚本按三态解析主题（auto/未设置跟随系统）并写入 dataset.theme', () => {
  // 模板与构建产物都必须含统一解析函数与系统主题查询，且不再保留「非 deep 即 light」的旧写法
  for (const source of [template, player]) {
    assert.match(source, /__gpResolveTheme/);
    assert.match(source, /prefers-color-scheme:\s*dark/);
    assert.match(source, /dataset\.theme\s*=\s*window\.__gpResolveTheme/);
    assert.doesNotMatch(source, /storedTheme === 'deep' \? 'deep' : 'light'/);
  }
});

test('运行时监听系统外观变化，仅 auto 偏好跟随；storage 回调走同一解析', () => {
  assert.match(player, /addEventListener\('change', onChange\)/);
  assert.match(player, /pref === 'light' \|\| pref === 'deep'\) return/);
  assert.match(player, /__gpResolveTheme\(event\.newValue\)/);
});

test('生成物的深色 token 与 layout.css 一致', () => {
  const css = block(layoutCss, ':root,');
  for (const key of ['--bg0', '--bg1', '--txt', '--muted', '--accent', '--primary']) {
    const m = css.match(new RegExp(`${key}:\\s*(#[0-9A-Fa-f]{3,8})`));
    assert.ok(m, `layout.css 缺少 ${key}`);
    assert.ok(player.toUpperCase().includes(`${key.toUpperCase()}: ${m[1].toUpperCase()}`), `player.html 未注入 ${key}`);
  }
});

test('生成物的浅色 token 来自 layout.css 的 light 段', () => {
  const css = block(layoutCss, 'html[data-theme="light"]');
  const bg0 = css.match(/--bg0:\s*(#[0-9A-Fa-f]{3,8})/);
  assert.ok(bg0, 'layout.css 浅色段缺少 --bg0');
  assert.ok(player.toUpperCase().includes(`--BG0: ${bg0[1].toUpperCase()}`), 'player.html 未注入浅色 --bg0');
});

test('浅色 --muted 达到 4.5:1 正文对比度', () => {
  const css = block(layoutCss, 'html[data-theme="light"]');
  const muted = css.match(/--muted:\s*(#[0-9A-Fa-f]{6})/);
  const bg = css.match(/--bg0:\s*(#[0-9A-Fa-f]{6})/);
  assert.ok(muted && bg, '浅色 --muted / --bg0 缺失');
  const lum = (hex) => {
    const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  };
  const a = lum(muted[1]);
  const b = lum(bg[1]);
  const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  assert.ok(ratio >= 4.5, `浅色 --muted 对比度仅 ${ratio.toFixed(2)}:1`);
});

test('信息行末位 chip 用尾部渐隐而不是硬切', () => {
  const meta = template.match(/\.meta \{[\s\S]*?\n  \}/);
  assert.ok(meta, '找不到 .meta 规则');
  assert.match(meta[0], /mask-image: linear-gradient\(90deg, black 0, black calc\(100% - 16px\), transparent 100%\)/);
  // 右侧 18px 留白保住末位 chip；上下 10px 是 U3 给热区外扩留的余量，用负 margin 抵掉不占高度
  assert.match(meta[0], /padding: 10px 18px 10px 2px/);
});

console.log(`\nU1: ${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
