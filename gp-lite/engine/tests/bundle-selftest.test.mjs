// 打包自检：`build:gp-lite` 把每个 proto 模块塞进 MODULES['x.js']。
// 新增模块若忘了写进 build-player.mjs / build-editor.mjs 的 ORDER，
// 生成出来的单文件会在顶层 `const {...} = MODULES['x.js']` 处直接抛
// "Cannot destructure property ... of undefined"，整页白屏且没有任何提示。
// 2026-12-11 的 W5 技术行（tab-tech-row.js）就是踩了这个坑，
// 单测全绿但打包页打不开，所以在这里补一条静态断言。

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const BUNDLES = ['gp-lite/player.html', 'gp-lite/editor.html'];

for (const rel of BUNDLES) {
  test(`${rel}：MODULES 引用的模块都已定义`, () => {
    const html = readFileSync(path.join(ROOT, rel), 'utf8');

    const defined = new Set(
      [...html.matchAll(/MODULES\['([^']+)'\]\s*=\s*\(function/g)].map((m) => m[1])
    );
    const used = new Set(
      [...html.matchAll(/MODULES\['([^']+)'\]/g)].map((m) => m[1])
    );

    assert.ok(defined.size > 0, `${rel} 里没找到任何 MODULES 定义`);
    const missing = [...used].filter((name) => !defined.has(name)).sort();
    assert.deepEqual(missing, [], `${rel} 引用了未打包的模块：${missing.join(', ')}`);
  });
}

test('player.html / editor.html 都打进了技术行模块', () => {
  for (const rel of BUNDLES) {
    const html = readFileSync(path.join(ROOT, rel), 'utf8');
    assert.match(html, /MODULES\['tab-tech-row\.js'\]\s*=\s*\(function/, `${rel} 缺少 tab-tech-row.js`);
  }
});