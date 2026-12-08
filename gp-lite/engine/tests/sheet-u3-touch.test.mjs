// U3 / U4 · 热区与控件状态
// 约束：播放页所有可点控件的命中区补到 44×44（用 ::after 负 inset 向外长，不改视觉盒），
// 且不再出现文本字形图标、每个可点控件都有按下态与 focus-visible 焦点环、动效可降级。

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

const rule = (sel) => template.match(new RegExp(`${sel.replace(/[.#]/g, '\\$&')} \\{[\\s\\S]*?\\n  \\}`))[0];

console.log('U3 · touch');

test('顶栏返回 / 更多是真 44×44 盒，不靠外扩', () => {
  const iconBtn = rule('.icon-btn');
  assert.match(iconBtn, /width: 44px/);
  assert.match(iconBtn, /height: 44px/);
});

test('复选框标签外扩到 44，输入框本身仍是 20', () => {
  const label = rule('.check');
  assert.match(label, /position: relative/);
  assert.match(label, /min-height: 20px/);
  assert.match(template, /\.check input \{[\s\S]*?width: 20px; height: 20px;/);
  assert.match(template, /\.check::after \{[\s\S]*?inset: -12px 0/);
});

test('播放按钮命中 44：视觉 30 高 + ::after 上下各 7', () => {
  assert.match(template, /\.play-btn::after \{[\s\S]*?inset: -7px 0/);
});

test('次级按钮有外扩命中区，面板完成键本身即 46 高', () => {
  assert.match(template, /\.ghost-btn::after \{[\s\S]*?inset: -7px 0/);
  // U5：面板关闭键改成底部整宽主按钮，不再靠 ::after 补命中区
  assert.match(template, /\.sheet-done \{[\s\S]*?min-height: 46px/);
  assert.match(template, /<button class="sheet-done" id="more-close"/);
  assert.match(template, /<button class="sheet-done" id="pair-panel-close"/);
});

test('信息条 chip 与 BPM 步进键外扩，步进键视觉放大到 26', () => {
  assert.match(template, /\.meta-chip::after \{[\s\S]*?inset: -9px -7px/);
  assert.match(template, /\.meta-chip \{[\s\S]*?position: relative/);
  assert.match(template, /\.meta-bpm::after \{ content: none; \}/);
  assert.match(template, /\.meta-bpm-btn::after \{[\s\S]*?inset: -10px -2px/);
  const compact = template.match(/@media \(max-width: 620px\) \{[\s\S]*?\n  \}/)[0];
  assert.match(compact, /\.meta-bpm-btn \{ width: 26px; height: 26px; \}/);
  assert.match(compact, /\.meta-bpm-btn::after \{ inset: -9px -2px; \}/);
});

test('信息条容器留出外扩空间，不被 overflow 裁剪', () => {
  const meta = rule('.meta');
  assert.match(meta, /padding: 10px 18px 10px 2px/);
  assert.match(meta, /margin: -10px 0 -/);
});

test('「更多」面板步进键同步外扩', () => {
  assert.match(template, /\.bpm-btn::after \{[\s\S]*?inset: -9px 0/);
});

console.log('U4 · state');

test('暂停态不撑高控制条：按钮不换行、状态行让位', () => {
  const ghost = rule('.ghost-btn');
  assert.match(ghost, /flex: none/);
  assert.match(ghost, /white-space: nowrap/);
  const compact = template.match(/@media \(max-width: 620px\) \{[\s\S]*?\n  \}/)[0];
  assert.match(compact, /body\.is-paused \.status \{ flex: 1 1 80px; \}/);
  assert.match(template, /function setBackVisible\(visible\) \{/);
  const raw = template.match(/backBtn\.hidden = (true|false)/g) || [];
  assert.deepEqual(raw, [], '仍存在绕过 is-paused 的裸显隐');
});

test('文本字形图标清零：折叠键改内联 SVG', () => {
  assert.equal(template.includes('⌃'), false, '仍有 ⌃ 文本字形');
  assert.match(template, /id="transport-toggle"[^>]*><svg viewBox="0 0 24 24"/);
});

test('每个可点控件都有按下态', () => {
  for (const sel of ['.icon-btn', '.ghost-btn', '.meta-chip', '.meta-bpm-btn', '.bpm-btn', '.play-btn']) {
    assert.match(template, new RegExp(`${sel.replace('.', '\\.')}:active`), `${sel} 缺 :active`);
  }
  assert.match(template, /\.open-btn:active/);
});

test('焦点环统一 2px accent，且只在键盘可见时出现', () => {
  assert.match(template, /button:focus-visible,[\s\S]*?outline: 2px solid var\(--accent\);/);
  for (const sel of ['.pick-btn', '.seg-btn', '.bpm-input', '.mini-input']) {
    assert.match(template, new RegExp(`${sel.replace('.', '\\.') }:focus-visible`), `${sel} 缺 :focus-visible`);
  }
  assert.equal(/\.pick-btn:focus \{|\.seg-btn:focus \{/.test(template), false, '仍有非 focus-visible 的选择器焦点样式');
});

test('统一状态块只声明一处过渡，且动效可降级', () => {
  const transitions = (template.match(/transition: background-color \.12s ease/g) || []).length;
  assert.equal(transitions, 1, `过渡声明重复 ${transitions} 次`);
  assert.match(template, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?transition-duration: 0s/);
  assert.match(template, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\.play-btn:active \{ transform: none; \}/);
});

console.log(`\nU3/U4: ${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
