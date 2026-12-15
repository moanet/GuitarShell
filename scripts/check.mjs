// ==========================================
// scripts/check.mjs
// 发布前静态检查：版本同步、JS 语法、静态 import、SW 缓存、原生弹窗
// 用法：npm run check
// ==========================================
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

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
  ['js/components/metronome.js', '.play-in-knob'],
  ['js/components/practice-log.js', '.btn-submit'],
  ['js/components/settings.js', '.act.primary'],
  ['js/components/share-bg-crop.js', '.btn.primary'],
  ['js/components/share-preview.js', '.btn.primary'],
  ['js/components/tuner.js', '.btn-toggle.start'],
  ['js/components/tuner.js', '.editor-actions .btn-save'],
  ['js/components/sheet-reader.js', '.import-btn'],
  ['js/components/sheet-reader.js', '.empty-action.primary'],
  ['js/components/sheet-reader.js', '.mm-btn'],
  ['js/components/sheet-reader.js', '.modal-btn.confirm'],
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
if (failures.length) {
  console.error('检查失败：');
  failures.forEach((msg) => console.error(`- ${msg}`));
  process.exit(1);
}

console.log(`检查通过：v${displayVersion}，${jsFiles.length} 个 JS 文件，SW 缓存与版本一致。`);
