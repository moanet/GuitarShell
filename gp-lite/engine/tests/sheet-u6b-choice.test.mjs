import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const template = readFileSync(new URL('../pages/player.template.html', import.meta.url), 'utf8');

test('页面不再有 select，全部换成自绘选择宿主', () => {
  assert.equal(/<select\s+(id|class)=/.test(template), false, '仍有原生 select');
  for (const id of ['track', 'countin', 'capo', 'voice', 'loop-start', 'loop-end']) {
    assert.match(template, new RegExp(`id="${id}-choice"`), `${id} 缺自绘宿主`);
  }
  assert.match(template, /data-pair-choice="\$\{index\}"/, '双轨音色缺自绘宿主');
});

test('三种形态就位：分段 / 锚定 listbox / 底部选择器', () => {
  assert.match(template, /kind: 'seg'/);
  assert.match(template, /kind: 'menu'/);
  assert.match(template, /kind: 'sheet'/);
  assert.match(template, /className = 'seg'/);
  assert.match(template, /className = 'pick-menu'/);
  assert.match(template, /className = 'pick-sheet'/);
});

test('触发按钮有 listbox 语义，列表项有 option 语义', () => {
  assert.match(template, /setAttribute\('aria-haspopup', 'listbox'\)/);
  assert.match(template, /setAttribute\('aria-expanded', 'false'\)/);
  assert.match(template, /class="pick-opt" role="option"/);
  assert.match(template, /aria-selected="\$\{item\.value === value\}/);
});

test('选择栅共用遮罩与浮层栈，遮罩点击与返回键优先关浮层', () => {
  assert.match(template, /className = 'app-mask pick-mask'/);
  assert.match(template, /openOverlay\(\{ panel, mask, trigger/);
  assert.match(template, /sharedChoiceMask\.addEventListener\('click'/);
  assert.match(template, /function closeTopOverlay\(\)/);
});

test('锚定菜单与底部选择器视觉符合规范', () => {
  const menu = template.match(/\.pick-menu \{[\s\S]*?\n  \}/)[0];
  assert.match(menu, /position: fixed/);
  assert.match(menu, /border-radius: 12px/);
  assert.match(menu, /background: var\(--surface-raised\)/);
  assert.match(menu, /box-shadow: 0 10px 30px var\(--shadow-color\)/);
  const sheet = template.match(/\.pick-sheet \{[\s\S]*?\n  \}/)[0];
  assert.match(sheet, /max-height: min\(70dvh, 560px\)/);
  assert.match(sheet, /border-radius: 18px 18px 0 0/);
  assert.match(template, /\.pick-opt\[aria-selected="true"\] \{[^}]*--accent-soft/);
});

test('分段与选择按钮命中区补到 44，视觉高度不挤压工具条', () => {
  const trackSeg = template.match(/\.choice-track \.seg-btn \{[\s\S]*?\n  \}/)[0];
  assert.match(trackSeg, /min-height: 20px/);
  assert.match(template, /\.choice-track \.seg-btn::after \{ inset: -12px 0; \}/);
  assert.match(template, /\.seg-btn::after \{ content: ''; position: absolute; inset: -10px 0; \}/);
  assert.match(template, /\.pick-btn::after \{ content: ''; position: absolute; inset: -6px 0; \}/);
  assert.match(template, /\.pick-btn \{[\s\S]*?min-height: 32px/);
});
