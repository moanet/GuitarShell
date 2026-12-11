// 把 audio-lab.template.html 打成自包含的音频试听页（双击即开，file:// 可用）。
// 只内联 tone-voices.js：试听台只验“单音怎么合成”，不碰调度 / 乐谱 / 渲染。
// lab/ 是独立工具目录，不进 APK（scripts/build-www.mjs 走白名单，不收集 lab）。

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const TEMPLATE = path.join(HERE, 'audio-lab.template.html');
const LAYOUT_CSS = path.join(ROOT, 'css', 'layout.css');
const VOICES_DIR = path.join(ROOT, 'gp-lite', 'engine', 'proto');
const OUTPUT = path.join(HERE, 'audio-lab.html');

function extractBlock(css, selector) {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`layout.css 里找不到 ${selector}`);
  let i = start + selector.length + 2;
  let depth = 1;
  while (i < css.length && depth > 0) {
    const ch = css[i];
    if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
    i += 1;
  }
  if (depth !== 0) throw new Error(`${selector} 花括号不闭合`);
  return css.slice(start, i);
}

const layoutCss = readFileSync(LAYOUT_CSS, 'utf8');
const TOKENS = [
  extractBlock(layoutCss, ':root, html[data-theme="deep"]'),
  extractBlock(layoutCss, 'html[data-theme="light"]')
].join('\n');

const ORDER = ['audio-bus.js', 'tone-voices.js', 'tone-lib.js'];

function transform(code) {
  const out = code.replace(/^export\s+/gm, '');
  return out;
}

function exportedNames(code) {
  return [...code.matchAll(/^export\s+(?:async\s+)?(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/gm)]
    .map((m) => m[1]);
}

const chunks = ['const MODULES = {};'];
for (const file of ORDER) {
  const code = readFileSync(path.join(VOICES_DIR, file), 'utf8');
  const names = exportedNames(code);
  chunks.push(`MODULES['${file}'] = (function () {`);
  chunks.push(transform(code));
  chunks.push(`return { ${names.join(', ')} };`);
  chunks.push('})();');
}

const template = readFileSync(TEMPLATE, 'utf8');
const html = template
  .replace('/*__TOKENS__*/', TOKENS)
  .replace('/*__BUNDLE__*/', chunks.join('\n'));

writeFileSync(OUTPUT, html, 'utf8');

console.log(`已生成 ${path.relative(ROOT, OUTPUT)}（${Buffer.byteLength(html, 'utf8')} 字节）`);