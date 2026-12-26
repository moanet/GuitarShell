// ==========================================
// scripts/check.mjs
// 发布前静态检查：版本同步、JS 语法、静态 import、SW 缓存、原生弹窗
// 用法：npm run check
// ==========================================
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { syncCacheHash } from './cache-hash.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const failures = [];
const fail = (msg) => failures.push(msg);

function read(rel) {
  return readFileSync(join(root, rel), 'utf8');
}

function walkJs(dirRel) {
  // 制谱引擎原型是本地实验区，不进 SW 缓存，也不参与发行检查
  if (dirRel === 'js/sheet' || dirRel.startsWith('js/sheet/')) return [];
  const abs = join(root, dirRel);
  const out = [];
  for (const name of readdirSync(abs)) {
    const rel = `${dirRel}/${name}`;
    const st = statSync(join(root, rel));
    if (st.isDirectory()) out.push(...walkJs(rel));
    else if (name.endsWith('.js')) out.push(rel);
  }
  return out;
}

const packageVersion = JSON.parse(read('package.json')).version;
if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(packageVersion)) {
  fail(`package.json=${packageVersion} 不是合法 semver`);
}
const displayVersion = packageVersion.replace(/-([0-9A-Za-z]+)$/, '$1');
const versionJs = read('js/services/app/version.js').match(/APP_VERSION\s*=\s*['"]([^'"]+)['"]/);
const swVersion = read('sw.js').match(/APP_VERSION\s*=\s*['"]([^'"]+)['"]/);
const gradleVersion = read('android/app/build.gradle').match(/def baseVersionName\s*=\s*["']([^"']+)["']/);

if (!versionJs) fail('js/services/app/version.js 找不到 APP_VERSION');
else if (versionJs[1] !== displayVersion) fail(`version.js=${versionJs[1]}，展示版本=${displayVersion}`);
if (!swVersion) fail('sw.js 找不到 APP_VERSION');
else if (swVersion[1] !== displayVersion) fail(`sw.js=${swVersion[1]}，展示版本=${displayVersion}`);
if (!gradleVersion) fail('build.gradle 找不到 baseVersionName');
else if (gradleVersion[1] !== displayVersion) fail(`build.gradle=${gradleVersion[1]}，展示版本=${displayVersion}`);

const readme = read('README.md');
if (!readme.includes(`version-${displayVersion}-`)) fail(`README 版本徽标不是 ${displayVersion}`);

const sw = read('sw.js');

// R3：SW 缓存键改为「APP_VERSION + 内容哈希」，值在这里按缓存清单实算回填。
// 忘了升键曾经让整批改动继续吃旧缓存（r35–r37 三批都漏了），所以改成自动，不再靠记性。
let cacheInfo = null;
try {
  cacheInfo = syncCacheHash(root);
  if (cacheInfo.changed) {
    console.log(`SW 缓存键已自动回填：${cacheInfo.previous} → ${cacheInfo.actual}（${cacheInfo.files} 个缓存文件）`);
  }
} catch (err) {
  fail(`SW 缓存键：${err.message}`);
}
if (/const CACHE_NAME\s*=\s*[^;]*['"]-r\d+['"]/.test(sw)) {
  fail('sw.js 的 CACHE_NAME 仍在用手写 rNN 后缀，应改为 APP_VERSION + CACHE_HASH');
}

const jsFiles = walkJs('js');
for (const rel of jsFiles) {
  const src = read(rel);

  // 必须按 ES module 解析：.js 走 `node --check` 会当 CommonJS，模板字符串被反引号截断这类错误会被漏掉
  const syntax = spawnSync(process.execPath, ['--input-type=module', '--check'], { input: src, encoding: 'utf8' });
  if (syntax.status !== 0) fail(`语法错误：${rel}\n${(syntax.stderr || '').trim()}`);

  const importRe = /(?:from|import)\s*['"](\.[^'"]+\.js)['"]/g;
  for (const m of src.matchAll(importRe)) {
    const target = relative(root, join(root, rel, '..', m[1])).replaceAll('\\', '/');
    try { statSync(join(root, target)); } catch { fail(`${rel} 的静态 import 不存在：${m[1]}`); }
  }

  if (/^\s*(?:window\.)?(?:confirm|alert)\s*\(/m.test(src)) {
    fail(`${rel} 仍直接调用原生 confirm() / alert()`);
  }

  if (/font-size:\s*(?:9|10\.5|11\.5)px|font-weight:\s*800\b/.test(src)) {
    fail(`${rel} 仍有非规范字号 9/10.5/11.5px 或 800 字重`);
  }

  const swPath = `'./${rel}'`;
  if (!sw.includes(swPath)) fail(`sw.js 缓存清单缺少 ${rel}`);
}

// 主 App 主 CTA 按钮（2026-12-14 配色重构）：统一纯色 --primary，不再用 accent→primary 纵向渐变。
// 清单覆盖主 App 全部 12 处主 CTA（8 个文件）；守护“不得回退为 linear-gradient”且背景必须是 var(--primary)。
// 边框：纯色按钮不允许画可见 solid 边框（border:0 / border:none 放行；块内未声明则继承基类，跳过）。
const solidPrimaryButtons = [
  ['js/components/app-dialog.js', '.btn.confirm'],
  ['js/components/styles/metronome-styles.js', '.play-in-knob'],
  ['js/components/practice-log.js', '.btn-submit'],
  ['js/components/settings.js', '.act.primary'],
  ['js/components/share-bg-crop.js', '.btn.primary'],
  ['js/components/share-preview.js', '.btn.primary'],
  ['js/components/tuner.js', '.btn-toggle.start'],
  ['js/components/tuner.js', '.editor-actions .btn-save'],
  ['js/components/styles/sheet-reader-styles.js', '.import-btn'],
  ['js/components/styles/sheet-reader-styles.js', '.empty-action.primary'],
  ['js/components/styles/sheet-reader-styles.js', '.mm-btn'],
  ['js/components/styles/sheet-reader-styles.js', '.modal-btn.confirm'],
];
for (const [rel, selector] of solidPrimaryButtons) {
  const src = read(rel);
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = src.match(new RegExp(esc + '\\s*\\{([^}]*)\\}'));
  if (!m) {
    fail(`${rel} 找不到主 CTA 按钮选择器 ${selector}`);
    continue;
  }
  const body = m[1];
  if (/linear-gradient\s*\(/.test(body)) {
    fail(`${selector}（${rel}）主 CTA 已改纯色 --primary，不应再出现 linear-gradient`);
  }
  if (!/background(?:-image)?\s*:\s*[^;}]*var\(--primary\)/.test(body)) {
    fail(`${selector}（${rel}）主 CTA 背景应为纯色 var(--primary)`);
  }
  const borderM = body.match(/(?:^|[;\s])border\s*:\s*([^;}]+)/);
  if (borderM && /\d+(?:\.\d+)?px\s+solid/.test(borderM[1])) {
    fail(`${selector}（${rel}）主 CTA 不应画可见 solid 边框`);
  }
}

// gp-lite 播放页控件（阶段一 1c，2026-12-15）：主按钮 / 完成钮 / 滑杆拇指统一纯色 --primary，
// 不再用 accent→primary 纵向渐变；滑杆轨道的 to right 已选段填充渐变与 mask 不在此列。
const gpLiteSolidControls = [
  ['gp-lite/engine/pages/player.template.html', '.play-btn'],
  ['gp-lite/engine/pages/player.template.html', '.sheet-done'],
  ['gp-lite/engine/pages/player.template.html', 'input[type="range"]::-webkit-slider-thumb'],
  ['gp-lite/engine/pages/player.template.html', 'input[type="range"]::-moz-range-thumb'],
];
for (const [rel, selector] of gpLiteSolidControls) {
  const src = read(rel);
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = src.match(new RegExp(esc + '\\s*\\{([^}]*)\\}'));
  if (!m) {
    fail(`${rel} 找不到纯色控件选择器 ${selector}`);
    continue;
  }
  const body = m[1];
  if (/linear-gradient\s*\(/.test(body)) {
    fail(`${selector}（${rel}）已改纯色 --primary，不应再出现 linear-gradient`);
  }
  if (!/background(?:-image)?\s*:\s*[^;}]*var\(--primary\)/.test(body)) {
    fail(`${selector}（${rel}）背景应为纯色 var(--primary)`);
  }
  const borderM = body.match(/(?:^|[;\s])border\s*:\s*([^;}]+)/);
  if (borderM && /\d+(?:\.\d+)?px\s+solid/.test(borderM[1])) {
    fail(`${selector}（${rel}）不应画可见 solid 边框`);
  }
}

// ==========================================
// 阶段三 S3：样式分层门禁（规则 1 色值 / 规则 2 基线重复）
// S3 只告警、不阻断存量；S4 规则 1 清零后把 STYLE_COLORS_STRICT 置 true，
// S6 规则 2 阈值 0 时把 STYLE_BASE_DUP_STRICT 置 true（命中即 fail，走末尾统一退出码）。
// 规则 1：只抽组件 `const xxxCSS = `...`` 模板文本（不整文件扫，避免误报 canvas 绘制色）；
//         报 hex 与非白名单 rgb/rgba，白名单仅 rgba(var(--*-rgb), a)；
//         豁免 share-preview / share-bg-crop（D9 导出画布固定色）；不扫 CSS 注释（注释不渲染），
//         排除 ${} 插值与 url(#...) fragment。
// 规则 2：组件 CSS 内以 input/select/textarea/button/[contenteditable 起头的裸元素规则即重复基线；
//         规则上方紧邻的 `/* base-override: 原因 */` 注释豁免该条（S5 有意偏离）。
// ==========================================
const STYLE_COLORS_STRICT = true; // S4：规则1 清零 App 内色值，转硬失败（share-preview/share-bg-crop 仍按 D9 豁免）
const STYLE_BASE_DUP_STRICT = true; // S6：规则2 基线重复阈值 0 转硬失败（S5 后剩余 0 条，base-override 豁免 4 条就位）
const STYLE_BTN_LITERAL_STRICT = true; // 规则3：s3 V7 全组件存量清零后转硬失败（2026-12-25 实测 0 处）；新增裸尺寸一律 fail
const COLOR_EXEMPT_FILES = new Set(['share-preview.js', 'share-bg-crop.js']);

function lineOfIndex(src, idx) {
  let n = 1;
  for (let i = 0; i < idx; i++) if (src.charCodeAt(i) === 10) n++;
  return n;
}
function keepLength(text, re) {
  return text.replace(re, (m) => ' '.repeat(m.length));
}
function stripCssComments(text) {
  return keepLength(text, /\/\*[\s\S]*?\*\//g);
}
function stripInterpolations(text) {
  let out = '';
  let i = 0;
  while (i < text.length) {
    if (text[i] === '$' && text[i + 1] === '{') {
      let depth = 1;
      let j = i + 2;
      while (j < text.length && depth > 0) {
        if (text[j] === '{') depth++;
        else if (text[j] === '}') depth--;
        j++;
      }
      out += ' '.repeat(j - i);
      i = j;
    } else {
      out += text[i];
      i++;
    }
  }
  return out;
}
function stripUrlFragment(text) {
  return keepLength(text, /url\(\s*#[\w-]+\s*\)/g);
}
function extractCssConstants(src) {
  const re = /const\s+([A-Za-z_$][\w$]*CSS)\s*=\s*`/g;
  const out = [];
  let m;
  while ((m = re.exec(src))) {
    const contentStart = m.index + m[0].length;
    let i = contentStart;
    while (i < src.length) {
      if (src[i] === '\\') { i += 2; continue; }
      if (src[i] === '`') break;
      i++;
    }
    out.push({ name: m[1], css: src.slice(contentStart, i), contentStart });
    re.lastIndex = i + 1;
  }
  return out;
}
const RGB_VAR_RE = /^var\(\s*--[A-Za-z0-9-]+-rgb\s*\)(?:\s*,|$)/;
function scanColorViolations(css) {
  const clean = stripUrlFragment(stripInterpolations(stripCssComments(css)));
  const hits = [];
  for (const m of clean.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
    hits.push({ kind: 'hex', value: m[0], rel: m.index });
  }
  // rgba?() 内含嵌套 var(...)，须按括号配对取完整参数，不能用 [^)]*
  const fnRe = /rgba?\s*\(/g;
  let fm;
  while ((fm = fnRe.exec(clean))) {
    const open = fm.index + fm[0].length - 1;
    let depth = 1;
    let j = open + 1;
    while (j < clean.length && depth > 0) {
      if (clean[j] === '(') depth++;
      else if (clean[j] === ')') depth--;
      if (depth === 0) break;
      j++;
    }
    const close = j;
    const args = clean.slice(open + 1, close);
    if (RGB_VAR_RE.test(args.trim())) { fnRe.lastIndex = close + 1; continue; }
    hits.push({ kind: 'rgba', value: clean.slice(fm.index, close + 1).replace(/\s+/g, ' ').trim(), rel: fm.index });
    fnRe.lastIndex = close + 1;
  }
  return hits;
}
const BASE_TARGET_RE = /^(input|select|textarea|button|\[contenteditable\b)/;
/* 规则 3（0.4.0 s2 U1 起；s3 V0 扩面）：组件层直接给控件写尺寸即视为绕过角色层。
   s2 只扫「以 .btn 起头」的选择器块，掩盖了其它七个组件各写一套的真实规模；V0 起改扫控件白名单：
   选择器（去伪类后、且不含后代选择符）的任一类名以 .btn 起头，或以
   -btn / -button / -chip / -opt / -option / -toggle / -step / -act / -tab / -tool / -switch / -seg / -fld / -in 结尾。
   体内 height / border-radius / font-size 取值仍是字面数字（px / em / rem）才记一条；
   已 token 化（含 var(）与几何语义值（50% / 100% / auto / inherit 等）不计。
   选择器上方写 base-override 注释即可豁免该条（与规则 2 同一写法）。
   已迁移组件登记在 BTN_MIGRATED_FILES，必须 0 条（名单外只累计存量，等 V7 转硬失败）。 */
const CONTROL_SUFFIX_RE = /-(btn|button|chip|opt|option|toggle|step|act|tab|tool|switch|seg|fld|in)$/;
const CONTROL_EXPLICIT_CLASSES = new Set(['btn', 'chip', 'switch']);
const BTN_MIGRATED_FILES = new Set(['plan.js', 'metronome.js', 'tuner.js', 'practice-log.js', 'sheet-reader.js', 'sheet-reader-styles.js', 'metronome-styles.js', 'settings.js', 'share-preview.js', 'share-bg-crop.js', 'app-dialog.js']); // 已迁完的组件：必须 0 条存量（V7 转硬失败）；R7 把 sheet-reader / metronome 的样式串搬到 styles/ 后同步登记
const PSEUDO_RE = /::?(?:hover|active|focus|focus-within|focus-visible|disabled|enabled|checked|placeholder|before|after|first-child|last-child|only-child|root|host|is|where|not)\b(?:\([^)]*\))?/g;
const BTN_SIZE_PROP_RE = /(?<![\w-])(height|border-radius|font-size)\s*:\s*([^;}]+)/g;
const NON_LITERAL_VALUE_RE = /var\s*\(|^\s*(?:auto|inherit|initial|unset|revert|revert-layer|max-content|min-content|fit-content)\s*$|^\s*(?:50|100)%\s*$/;
function isControlSelector(sel) {
  const clean = sel.replace(PSEUDO_RE, '').replace(/\s+/g, ' ').trim();
  if (!clean || clean.startsWith('@')) return false;
  // 只看最末一段复合选择器（`.fld .txt-in` 里的 `.txt-in`）；末段是裸元素（span 等）则不算
  const last = clean.split(/[\s>+~]+/).filter(Boolean).pop() || '';
  const classes = [...last.matchAll(/\.([A-Za-z0-9_-]+)/g)].map((x) => x[1]);
  if (!classes.length) return false;
  return classes.some((c) => c.startsWith('btn') || CONTROL_EXPLICIT_CLASSES.has(c) || CONTROL_SUFFIX_RE.test(c));
}
function scanButtonLiterals(css) {
  const hits = [];
  const re = /([^{};]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css))) {
    const headRaw = m[1];
    const headText = headRaw.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\s+/g, ' ').trim();
    if (!headText || headText.startsWith('@')) continue;
    const first = headText.split(',')[0].trim();
    if (!isControlSelector(first)) continue;
    const props = [];
    for (const x of m[2].matchAll(BTN_SIZE_PROP_RE)) {
      const value = x[2].trim();
      if (NON_LITERAL_VALUE_RE.test(value)) continue;
      props.push(`${x[1]} ${value.slice(0, 40)}`);
    }
    if (!props.length) continue;
    const headNoComments = headRaw.replace(/\/\*[\s\S]*?\*\//g, (x) => ' '.repeat(x.length));
    const idx = headNoComments.search(/[^\s]/);
    hits.push({
      selector: first.slice(0, 80),
      props,
      rel: m.index + (idx >= 0 ? idx : 0),
      override: /base-override/.test(headRaw)
    });
  }
  return hits;
}
function scanBaselineDuplicates(css) {
  const hits = [];
  const n = css.length;
  let i = 0;
  let lastBoundary = -1;
  while (i < n) {
    const ch = css[i];
    if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      i = end === -1 ? n : end + 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const q = ch;
      i++;
      while (i < n && css[i] !== q) { if (css[i] === '\\') i++; i++; }
      i++;
      continue;
    }
    if (ch === '{') {
      const headRaw = css.slice(lastBoundary + 1, i);
      const comments = [...headRaw.matchAll(/\/\*([\s\S]*?)\*\//g)].map((x) => x[1]);
      const override = comments.some((c) => /base-override/.test(c));
      const headText = headRaw.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\s+/g, ' ').trim();
      if (headText && !headText.startsWith('@') && BASE_TARGET_RE.test(headText)) {
        // 注释须等长替换后再取偏移；若压缩成单空格，selRel 会与原始 headRaw 错位、行号偏上
        const headNoComments = headRaw.replace(/\/\*[\s\S]*?\*\//g, (m) => ' '.repeat(m.length));
        const firstNonSpace = headNoComments.match(/\S/);
        const selRel = firstNonSpace ? lastBoundary + 1 + firstNonSpace.index : i;
        hits.push({ selector: headText.slice(0, 100), selRel, override });
      }
      lastBoundary = i;
      i++;
      continue;
    }
    if (ch === '}' || ch === ';') { lastBoundary = i; i++; continue; }
    i++;
  }
  return hits;
}

const colorReports = [];
const dupReports = [];
const btnReports = [];
let colorTotal = 0;
let dupTotal = 0;
let dupExemptTotal = 0;
let btnLiteralTotal = 0;
let btnMigratedTotal = 0;
for (const rel of jsFiles) {
  if (!rel.startsWith('js/components/')) continue;
  const src = read(rel);
  const consts = extractCssConstants(src);
  if (!consts.length) continue;
  const fileBase = rel.split('/').pop();
  const colorExempt = COLOR_EXEMPT_FILES.has(fileBase);
  for (const c of consts) {
    if (!colorExempt) {
      const items = scanColorViolations(c.css).map((it) => ({
        ...it,
        line: lineOfIndex(src, c.contentStart + it.rel)
      }));
      if (items.length) {
        colorTotal += items.length;
        colorReports.push({ rel, name: c.name, items });
        for (const it of items) {
          if (STYLE_COLORS_STRICT) fail(`规则1 硬编码色值 ${rel}:${it.line} ${it.value}（${c.name}）`);
        }
      }
    }
    const dups = scanBaselineDuplicates(c.css).map((d) => ({
      ...d,
      line: lineOfIndex(src, c.contentStart + d.selRel)
    }));
    if (dups.length) {
      const active = dups.filter((d) => !d.override);
      const exempt = dups.filter((d) => d.override);
      dupTotal += active.length;
      dupExemptTotal += exempt.length;
      dupReports.push({ rel, name: c.name, active, exempt });
      for (const d of active) {
        if (STYLE_BASE_DUP_STRICT) fail(`规则2 基线重复 ${rel}:${d.line} ${d.selector}（${c.name}）`);
      }
    }
    const btns = scanButtonLiterals(c.css).map((d) => ({
      ...d,
      line: lineOfIndex(src, c.contentStart + d.rel)
    }));
    if (btns.length) {
      const active = btns.filter((b) => !b.override);
      const migrated = BTN_MIGRATED_FILES.has(fileBase);
      btnLiteralTotal += active.length;
      if (migrated) btnMigratedTotal += active.length;
      btnReports.push({ rel, name: c.name, active, exempt: btns.filter((b) => b.override), migrated });
      for (const b of active) {
        if (migrated || STYLE_BTN_LITERAL_STRICT) fail(`规则3 控件尺寸写死 ${rel}:${b.line} ${b.selector}（${b.props.join('/')}）`);
      }
    }
  }
}

console.log(`── 样式分层门禁（规则1 ${STYLE_COLORS_STRICT ? '硬失败' : '告警'}；规则2 ${STYLE_BASE_DUP_STRICT ? '硬失败' : '告警'}）──`);
if (colorReports.length) {
  console.log(`规则1 硬编码色值：App 内 ${colorTotal} 处（share-preview/share-bg-crop 豁免；不扫 CSS 注释）`);
  for (const r of colorReports) {
    console.log(`  ${r.rel} [${r.name}] 硬编码 ${r.items.length} 处：`);
    for (const it of r.items) console.log(`    L${it.line}  ${it.value}`);
  }
} else {
  console.log('规则1 硬编码色值：0 处（App 内非豁免文件）');
}
if (dupReports.length) {
  console.log(`规则2 基线重复：剩余 ${dupTotal} 条，base-override 豁免 ${dupExemptTotal} 条（S6 阈值 0 阻断）`);
  for (const r of dupReports) {
    console.log(`  ${r.rel} [${r.name}] 剩余基线 ${r.active.length} 条${r.exempt.length ? `，豁免 ${r.exempt.length} 条` : ''}：`);
    for (const d of r.active) console.log(`    L${d.line}  ${d.selector} {`);
    for (const d of r.exempt) console.log(`    L${d.line}  [base-override 豁免] ${d.selector} {`);
  }
} else {
  console.log('规则2 基线重复：0 条');
}
const btnStockTotal = btnLiteralTotal - btnMigratedTotal;
if (btnLiteralTotal) {
  console.log(`规则3 控件尺寸写死：其它组件存量 ${btnStockTotal} 处（告警；按文件列出），已迁移组件 ${btnMigratedTotal} 处（名单内必须 0，硬失败）`);
  for (const r of btnReports) {
    if (!r.active.length) continue;
    console.log(`  ${r.rel} [${r.name}] ${r.active.length} 处${r.migrated ? '（已迁移·必须清零）' : ''}${r.exempt.length ? `，豁免 ${r.exempt.length} 处` : ''}：`);
    for (const b of r.active) console.log(`    L${b.line}  ${b.selector}（${b.props.join('/')}）`);
    for (const b of r.exempt) console.log(`    L${b.line}  [base-override 豁免] ${b.selector}`);
  }
} else {
  console.log('规则3 控件尺寸写死：0 处');
}

if (failures.length) {
  console.error('检查失败：');
  failures.forEach((msg) => console.error(`- ${msg}`));
  process.exit(1);
}

console.log(`检查通过：v${displayVersion}，${jsFiles.length} 个 JS 文件，SW 缓存与版本一致。`);
console.log(`样式门禁：规则1 硬编码色值 ${colorTotal} 处（${STYLE_COLORS_STRICT ? '硬失败' : '告警'}）；规则2 剩余基线 ${dupTotal} 条、base-override 豁免 ${dupExemptTotal} 条（${STYLE_BASE_DUP_STRICT ? '硬失败' : '告警'}）；规则3 控件尺寸写死 ${btnLiteralTotal} 处（其它组件存量 ${btnStockTotal} 处告警，已迁移组件 ${btnMigratedTotal} 处必须 0）。`);
