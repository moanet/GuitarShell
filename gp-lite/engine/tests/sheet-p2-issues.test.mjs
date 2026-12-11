// P2 · 谱面告警收进「更多」底部
// 约束：谱面区不再有告警块、不挤占视口；Warn/Error 一律写进「更多」面板最后一个 section；
// Error 级另给一次性 toast，只在新谱载入时弹一次，层级高于面板与遮罩。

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

const zIndexOf = (selector) => {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const block = template.match(new RegExp(`${esc}[^{}]{0,40}\\{[\\s\\S]*?\\}`));
  assert.ok(block, `找不到 ${selector} 样式块`);
  const z = block[0].match(/z-index:\s*(\d+)/);
  assert.ok(z, `${selector} 没有 z-index`);
  return Number(z[1]);
};

test('谱面区不再有告警块', () => {
  assert.equal(template.includes('id="issues"'), false, '仍有 #issues 节点');
  assert.equal(/\.issues \{/.test(template), false, '仍有 .issues 样式');
  assert.equal(template.includes("issuesEl = $('issues')"), false, '仍取 #issues 节点');
});

test('告警写进「更多」最后一个 section', () => {
  assert.match(template, /<div class="more-issues" id="more-issues" hidden><\/div>/);
  const openBtn = template.indexOf('id="open"');
  const box = template.indexOf('id="more-issues"');
  assert.ok(openBtn > 0 && box > openBtn, 'more-issues 应排在「打开 .gtm」之后');
  assert.ok(box < template.indexOf('<div class="sheet-foot">'), 'more-issues 应在 sheet-body 内、完成键之前');
  assert.match(template, /const issuesEl = \$\('more-issues'\)/);
});

test('空态不占高度', () => {
  assert.match(template, /\.more-issues\[hidden\] \{ display: none; \}/);
  assert.match(template, /\.more-issues \{[\s\S]*?padding: 10px 0 12px;[\s\S]*?border-top: 1px solid var\(--line\)/);
});

test('行样式：Warn 用弱化色、Error 用错误色，11px', () => {
  assert.match(template, /\.more-issue \{[\s\S]*?color: var\(--muted\);[\s\S]*?font-size: 11px;[\s\S]*?line-height: 1\.5/);
  assert.match(template, /\.more-issue\.err \{ color: var\(--err\); \}/);
  assert.match(template, /class="more-issue\$\{err \? ' err' : ''\}"/);
});

test('toast 存在且可无障碍播报', () => {
  assert.match(template, /<div class="page-toast" id="page-toast" role="status" aria-live="polite"><\/div>/);
  assert.match(template, /const pageToastEl = \$\('page-toast'\)/);
  assert.match(template, /setTimeout\(\(\) => pageToastEl\.classList\.remove\('show'\), 2600\)/);
});

test('toast 层级高于面板与遮罩', () => {
  const toast = zIndexOf('.page-toast');
  assert.ok(toast > zIndexOf('.more-panel'), `toast z=${toast} 应高于面板 z=${zIndexOf('.more-panel')}`);
  assert.ok(toast > zIndexOf('.app-mask'), `toast z=${toast} 应高于遮罩 z=${zIndexOf('.app-mask')}`);
  assert.ok(toast > zIndexOf('.pick-mask'), `toast z=${toast} 应高于选择层 z=${zIndexOf('.pick-mask')}`);
});

test('Error 只在新谱载入时弹一次', () => {
  assert.match(template, /function announceIssues\(visible, key\) \{\s*\n\s*if \(!key \|\| key === announcedIssuesKey\) return;/);
  assert.match(template, /announceIssues\(setIssues\(issues\), sourceKey \|\| name \|\| title\)/);
  assert.match(template, /announceIssues\(setIssues\(parsed\.issues \|\| \[\]\), 'cho:' \+ title\)/);
  assert.match(template, /announceIssues\(setIssues\(\[\{ level: 'Error', code: 'GP_IMPORT'/);
});

test('多条 Error 合并计数、单条直显原文', () => {
  assert.match(template, /errors\.length === 1\s*\n\s*\? errors\[0\]\.message\s*\n\s*: `载入有 \$\{errors\.length\} 处错误，详情见「更多」`/);
});

test('正式版仍过滤 Info', () => {
  assert.match(template, /DEV_DIAGNOSTICS[\s\S]{0,160}String\(issue\.level \|\| 'Info'\)\.toLowerCase\(\) !== 'info'/);
  assert.match(template, /function setIssues\(issues\)/);
});

if (fail.length) {
  console.error(`\nP2 告警条：${pass} 通过 / ${fail.length} 失败`);
  process.exit(1);
}
console.log(`\nP2 告警条：${pass} 项全部通过`);