// U2 · 顶栏与控制条外壳
// 约束：顶栏只有一种标题字号、返回/更多是 44 热区的图标按钮、播放按钮走 App 主按钮配方，
// 并且 360 宽下工具条保持单行（状态文字独占一行）。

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

const compact = template.match(/@media \(max-width: 620px\) \{[\s\S]*?\n  \}/)[0];

console.log('U2 · shell');

test('顶栏标题与阅读器一致：14px/700，无中文字距', () => {
  const h1 = template.match(/#topbar h1 \{[\s\S]*?\n  \}/)[0];
  assert.match(h1, /font-size: 14px/);
  assert.match(h1, /font-weight: 700/);
  assert.doesNotMatch(h1, /letter-spacing: [^0;]/);
});

test('返回与更多按钮统一为 44×44 图标按钮，无文字标签', () => {
  const iconBtn = template.match(/\.icon-btn \{[\s\S]*?\n  \}/)[0];
  assert.match(iconBtn, /width: 44px/);
  assert.match(iconBtn, /height: 44px/);
  assert.equal(template.includes('back-label'), false);
  assert.match(template, /<button class="icon-btn" id="app-back"[^>]*aria-label=/);
  assert.match(template, /<button class="icon-btn" id="more"[^>]*aria-label=/);
});

test('两个图标与阅读器同源：24 画板、1.8 描边', () => {
  const svgCount = (template.match(/viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"/g) || []).length;
  assert.ok(svgCount >= 2, `顶栏图标只找到 ${svgCount} 个同源 SVG`);
});

test('播放按钮与「从头」同外框尺寸：12px 字、边框+内边距合计相等、圆角 10、命中 44', () => {
  const play = template.match(/\.play-btn \{[\s\S]*?\n  \}/)[0];
  const ghost = template.match(/\.ghost-btn \{[\s\S]*?\n  \}/)[0];
  // 纯色主按钮一律无边框，所以播放键用 9×12 内边距补齐「从头」的 1px 边框 + 8×11 内边距
  assert.match(play, /border: 0;/);
  assert.match(play, /padding: 9px 12px/);
  assert.match(play, /border-radius: 10px/);
  assert.match(play, /font-size: 12px/);
  assert.match(play, /font-weight: 700/);
  assert.match(play, /background: var\(--primary\);/);
  assert.doesNotMatch(play, /linear-gradient\(/, '播放主按钮已改纯色 --primary，不应再用渐变');
  assert.match(ghost, /border: 1px solid var\(--line\)/);
  assert.match(ghost, /border-radius: 10px/);
  assert.match(ghost, /padding: 8px 11px/);
  assert.match(ghost, /font-size: 12px/);
  assert.match(template, /\.play-btn::after \{[\s\S]*?inset: -7px 0/);
  assert.equal(/box-shadow/.test(play), false, '播放按钮不应再带投影');
});

test('360 宽下工具条单行：控件不压缩、状态独占一行', () => {
  for (const sel of ['.check', '.control', '.pick']) {
    const rule = template.match(new RegExp(`\\${sel} \\{[\\s\\S]*?\\n  \\}`))[0];
    assert.match(rule, /flex: none/, `${sel} 缺 flex: none`);
  }
  assert.match(compact, /\.status \{ flex: 1 0 100%/);
  assert.match(compact, /\.play-btn \{ padding: 6px 8px; \}/);
});

test('字号收敛到既定六档，圆角收敛到既定七档', () => {
  const sizes = [...template.matchAll(/font-size: (\d+)px/g)].map((m) => Number(m[1]));
  const allowed = new Set([10, 11, 12, 14, 16, 20]);
  const strays = [...new Set(sizes.filter((s) => !allowed.has(s)))];
  assert.deepEqual(strays, [], `越界字号：${strays.join('/')}`);
  const radii = [...template.matchAll(/border-radius: (\d+)px/g)].map((m) => Number(m[1]));
  const allowedRadii = new Set([8, 10, 12, 14, 16, 18, 999]);
  const strayRadii = [...new Set(radii.filter((r) => !allowedRadii.has(r)))];
  assert.deepEqual(strayRadii, [], `越界圆角：${strayRadii.join('/')}`);
});

test('阴影只剩弹层两档，工具条不再自造 1px 阴影', () => {
  const shadows = [...template.matchAll(/box-shadow: ([\s\S]*?);/g)].map((m) => m[1].replace(/\s+/g, ' ').trim());
  for (const s of shadows) {
    assert.ok(
      s.includes('var(--shadow-color)') || s.includes('rgba(var(--primary-rgb), .'),
      `未收敛的阴影：${s}`,
    );
  }
});

console.log(`\nU2: ${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
