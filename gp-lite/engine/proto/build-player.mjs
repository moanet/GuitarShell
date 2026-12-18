// 把 player.template.html 打成一个自包含的直达播放页（双击即开，file:// 可用）。
// 样本默认嵌入 first-study.gtm；M1 只验播放 / 暂停 / 播放线 / 页面跟随。

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const GP_LITE = path.resolve(HERE, '../..');
const TEMPLATE = path.join(GP_LITE, 'engine', 'pages', 'player.template.html');
const SAMPLE = path.join(GP_LITE, 'songs', 'first-study.gtm');
const CHORDPRO = path.join(GP_LITE, 'chordpro-core.js');
const LAYOUT_CSS = path.join(ROOT, 'css', 'layout.css');
const OUTPUT = path.join(GP_LITE, 'player.html');

// 色值只有 css/layout.css 一个来源：打包时把深浅两套 token 原样搬进页面，
// 页面内自定义的名字一律 var() 指向这些语义角色，不再自持色板。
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

const ORDER = [
  'normalize.js',
  'model.js',
  'track-model.js',
  'parser.js',
  'play-plan.js',
  'tuning.js',
  'gpif.js',
  'layout.js',
  'render-svg.js',
  'chord-symbol.js',
  'chord-voicing.js',
  'chord-library.js',
  'chord-resolve.js',
  'chord-diagram.js',
  'chord-degree.js',
  'tab-tech-row.js',
  'tab-layout.js',
  'score-viewport.js',
  'score-paginate.js',
  'score-export.js',
  'tab-timeline.js',
  'audio-scheduler.js',
  'audio-bus.js',
  'practice-session.js',
  'practice-loop.js',
  'practice-wakelock.js',
  'practice-record.js',
  'practice-orientation.js',
  'tone-voices.js',
  'tone-lib.js',
  'tab-render-svg.js'
];

function transform(code) {
  let out = code.replace(
    /import\s*\{([^}]*)\}\s*from\s*['"]\.\/([^'"]+)['"];\s*/g,
    (_, names, file) => {
      const list = names.split(',').map((s) => s.trim()).filter(Boolean);
      return `\nconst { ${list.join(', ')} } = MODULES['${file}'];\n`;
    }
  );
  out = out.replace(
    /import\s+(\w+)\s+from\s*['"]\.\/([^'"]+)['"];\s*/g,
    (_, name, file) => `\nconst ${name} = MODULES['${file}'];\n`
  );
  out = out.replace(/^export\s+/gm, '');
  return out;
}

function exportedNames(code) {
  return [...code.matchAll(/^export\s+(?:async\s+)?(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/gm)]
    .map((m) => m[1]);
}

const chunks = ['const MODULES = {};'];
for (const file of ORDER) {
  const code = readFileSync(path.join(HERE, file), 'utf8');
  const names = exportedNames(code);
  chunks.push(`MODULES['${file}'] = (function () {`);
  chunks.push(transform(code));
  chunks.push(`return { ${names.join(', ')} };`);
  chunks.push('})();');
}

const sample = readFileSync(SAMPLE, 'utf8');
const chordpro = readFileSync(CHORDPRO, 'utf8');
const template = readFileSync(TEMPLATE, 'utf8');
const html = template
  .replace('/*__TOKENS__*/', TOKENS)
  .replace('/*__BUNDLE__*/', chunks.join('\n'))
  .replace('/*__CHORDPRO_CORE__*/', chordpro)
  .replace('/*__SAMPLE__*/', JSON.stringify(sample));

writeFileSync(OUTPUT, html, 'utf8');

console.log(`已生成 ${path.relative(ROOT, OUTPUT)}`);
console.log(`模块 ${ORDER.length} 个，样本 ${sample.length} 字符，ChordPro ${chordpro.length} 字符，${Buffer.byteLength(html, 'utf8')} 字节`);
