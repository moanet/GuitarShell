import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const template = readFileSync(new URL('../pages/player.template.html', import.meta.url), 'utf8');

test('所有用 ::after 外扩命中区的宿主都是定位元素', () => {
  // 静态元素上的 absolute 伪元素会以祖先为包含块，热区被放大到整块面板并吞掉点击
  const hitRules = [...template.matchAll(/\n  ([^{}\n]+?)::after \{\s*content: '';\s*position: absolute;\s*inset: -\d+px/g)];
  assert.ok(hitRules.length >= 8, `命中区伪元素数量异常：${hitRules.length}`);
  const missing = [];
  for (const [, selector] of hitRules) {
    const base = selector.trim().split(/\s+/).pop();
    const ruleRe = new RegExp(`\\n  ${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{[\\s\\S]*?\\n  \\}`);
    const block = template.match(ruleRe);
    if (!block || !/position: relative/.test(block[0])) missing.push(base);
  }
  assert.deepEqual(missing, [], `这些命中区宿主缺 position: relative：${missing.join(', ')}`);
});

test('pick-btn 自带定位，热区止于自身 44 高', () => {
  const block = template.match(/\.pick-btn \{[\s\S]*?\n  \}/)[0];
  assert.match(block, /position: relative/);
  assert.match(block, /min-height: 32px/);
  assert.match(template, /\.pick-btn::after \{ content: ''; position: absolute; inset: -6px 0; \}/);
});

test('双轨音色行不再用 label 包按钮，避免整行点击转发', () => {
  assert.equal(/<label class="pair-mix-row">\s*<span>音色<\/span>/.test(template), false, '音色行仍用 label');
  assert.match(template, /<div class="pair-mix-row">\s*\n\s*<span>音色<\/span>\s*\n\s*<div class="choice choice-pair"/);
});
