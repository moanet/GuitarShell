import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const SHELF = readFileSync(`${HERE}../../../js/components/sheet-reader.js`, 'utf8');

test('书架卡片不再渲染“源码 / 原谱”二级按钮', () => {
  assert.equal(SHELF.includes('card-source-btn'), false);
  assert.equal(SHELF.includes("const sourceLabel"), false);
});

test('卡片本体仍直接打开 GP-lite 练习页', () => {
  assert.match(SHELF, /if \(playable\) \{\s*this\.openGpLiteFromScore\(score\);\s*return;/);
});
