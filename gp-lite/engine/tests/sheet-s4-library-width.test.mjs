// S4 · Web 谱库宽度自适应
// 现有实现已在 360 / 390 / 768 / 1280 / 1440 宽通过浏览器探针；这里锁住关键 CSS，
// 防止以后把搜索栏、导入区或卡片网格重新锁回固定宽度。

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const ROOT = `${HERE}../../..`;
// R7 把书架样式串搬到 js/components/styles/sheet-reader-styles.js；两文件拼接后断言，避免再拆时失效
const css = readFileSync(`${ROOT}/js/components/sheet-reader.js`, 'utf8')
  + readFileSync(`${ROOT}/js/components/styles/sheet-reader-styles.js`, 'utf8');

let pass = 0;
const fail = [];
function test(name, fn) {
  try { fn(); pass += 1; console.log(`  ok   ${name}`); }
  catch (err) { fail.push(name); console.log(`  FAIL ${name}\n       ${err.message}`); }
}

console.log('S4 · library width');

test('搜索栏与导入区跟随容器宽度，不再锁 1400', () => {
  const rule = css.match(/\.filter-bar \{[^}]*\}/);
  assert.ok(rule, '找不到 .filter-bar');
  assert.equal(/max-width:\s*1400px/.test(rule[0]), false);
  assert.match(rule[0], /width:\s*100%/);
  assert.match(rule[0], /margin:\s*0 auto/);
});

test('卡片网格按现有卡片宽度自动填充并铺满', () => {
  const rule = css.match(/\.shelf-view \{[^}]*\}/);
  assert.ok(rule, '找不到 .shelf-view');
  assert.match(rule[0], /grid-template-columns:\s*repeat\(auto-fill, minmax\(190px, 1fr\)\)/);
  assert.match(rule[0], /width:\s*100%/);
  assert.equal(/max-width:\s*1400px/.test(rule[0]), false);
});

test('手机两列、窄屏一列，桌面不再锁六列', () => {
  assert.match(css, /@media \(max-width: 640px\) \{[\s\S]*?\.shelf-view \{[^}]*repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(css, /@media \(max-width: 340px\) \{[\s\S]*?\.shelf-view \{[^}]*minmax\(0, 1fr\)/);
  assert.equal(/@media \(min-width: 1200px\) \{[\s\S]*?\.shelf-view \{[^}]*repeat\(6, minmax\(0, 1fr\)\)/.test(css), false);
});

test('谱库区域没有固定 360 宽容器', () => {
  assert.equal(/\.filter-bar \{[^}]*width:\s*360px/.test(css), false);
  assert.equal(/\.shelf-view \{[^}]*width:\s*360px/.test(css), false);
});

console.log(`\nS4: ${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
