// ==========================================
// scripts/bump-version.mjs
// 作用：一次改齐五处版本号（R3），并回填 SW 缓存哈希、跑一遍 check。
// 用法：node scripts/bump-version.mjs 0.4.1 --code 167
//       node scripts/bump-version.mjs 0.4.1            （versionCode 自动 +1）
//       node scripts/bump-version.mjs 0.4.1 --dry      （只报改动，不落盘）
// 不做：不动 CHANGELOG 切段、不打 tag、不构建 —— 那些仍走 release-finalize / 出包闸口。
// ==========================================
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { syncCacheHash } from './cache-hash.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));

const args = process.argv.slice(2);
const target = args.find((arg) => !arg.startsWith('--'));
const dry = args.includes('--dry');
const codeArgIndex = args.indexOf('--code');
const codeArg = codeArgIndex >= 0 ? args[codeArgIndex + 1] : null;

if (!target) {
  console.error('用法：node scripts/bump-version.mjs <x.y.z> [--code N] [--dry]');
  process.exit(1);
}
if (!/^\d+\.\d+\.\d+$/.test(target)) {
  console.error(`版本 ${target} 不是 x.y.z 形式`);
  process.exit(1);
}

const read = (rel) => readFileSync(join(root, rel), 'utf8');
const changes = [];
const edits = [];

function replaceIn(rel, pattern, build, label) {
  // 同一文件可能被多次改（build.gradle 的名称 + code），后续一次必须基于已经改过的内容，
  // 否则后写覆盖前一次、只剩最后一次生效（0.4.1 首个 bump 就踩到：name 回滚成旧值）。
  const idx = edits.findIndex((e) => e.rel === rel);
  const src = idx >= 0 ? edits[idx].next : read(rel);
  const match = src.match(pattern);
  if (!match) throw new Error(`${rel} 找不到${label}`);
  const before = match[1];
  const after = build(before);
  if (String(before) === String(after)) return;
  const next = src.replace(pattern, (full, value) => full.replace(value, String(after)));
  if (idx >= 0) edits[idx].next = next;
  else edits.push({ rel, next });
  changes.push(`${rel}：${label} ${before} → ${after}`);
}

// 1) package.json / 2) version.js / 3) sw.js / 4) build.gradle / 5) README 徽标
replaceIn('package.json', /"version"\s*:\s*"([^"]+)"/, () => target, 'version');
replaceIn('js/services/app/version.js', /export const APP_VERSION\s*=\s*'([^']+)';/, () => target, 'APP_VERSION');
replaceIn('sw.js', /const APP_VERSION\s*=\s*'([^']+)';/, () => target, 'APP_VERSION');
replaceIn('android/app/build.gradle', /def baseVersionName\s*=\s*"([^"]+)"/, () => target, 'baseVersionName');
replaceIn(
  'android/app/build.gradle',
  /def baseVersionCode\s*=\s*(\d+)/,
  (before) => (codeArg ? Number(codeArg) : Number(before) + 1),
  'baseVersionCode'
);

// README 徽标：一个 shields 徽标 + 它的 alt 文案
const readme = read('README.md');
const badgePattern = /version-(\d+\.\d+\.\d+)-/;
const badgeMatch = readme.match(badgePattern);
if (!badgeMatch) throw new Error('README.md 找不到 version-x.y.z- 徽标');
if (badgeMatch[1] !== target) {
  const next = readme
    .replace(badgePattern, `version-${target}-`)
    .replaceAll(`当前版本 ${badgeMatch[1]}`, `当前版本 ${target}`);
  edits.push({ rel: 'README.md', next });
  changes.push(`README.md：版本徽标 ${badgeMatch[1]} → ${target}`);
}

if (!changes.length) {
  console.log(`版本已是 ${target}，无改动。`);
} else {
  console.log(dry ? '将改动（--dry 未落盘）：' : '已改动：');
  for (const line of changes) console.log(`  - ${line}`);
}

if (dry) process.exit(0);

for (const edit of edits) {
  writeFileSync(join(root, edit.rel), edit.next);
}

// SW 缓存键：版本变了哈希也得跟着重算（同版本内改代码则由 check 自动回填）
const hash = syncCacheHash(root);
console.log(`SW 缓存键：${hash.previous} → ${hash.actual}（${hash.files} 个文件参与哈希）`);

try {
  execFileSync(process.execPath, [join(root, 'scripts', 'check.mjs')], { stdio: 'inherit', cwd: root });
} catch (err) {
  console.error('check 未通过，请先修完再提交。');
  process.exit(1);
}
