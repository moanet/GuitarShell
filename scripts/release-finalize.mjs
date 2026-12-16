#!/usr/bin/env node
// ============================================================
// scripts/release-finalize.mjs
// GuitarShell 发布后机械收口 · 只读草稿生成器（阶段 1 / 只读版）
//
// 零写入承诺：
//   - 不写任何文件（TASK.md / CHANGELOG.md / CURRENT_TASK.md 一律只读）；
//   - 不执行任何 git 写操作（仅 rev-parse / status 等只读子命令）；
//   - 所有结果只打印到 stdout，由人工核对后自行 Edit / 提交。
//
// 用法：
//   node scripts/release-finalize.mjs --ver 0.3.9 [--code 160]
//       [--repo moanet/GuitarShell]
//       [--archive-name CURRENT_TASK-0.3.9-dev-xxx]
//       [--upload-note "GitHub API 上传一次成功，"]
//
//   --ver            目标版本（缺省读 package.json 的 version）
//   --code           versionCode（缺省读 android/app/build.gradle 的 baseVersionCode）
//   --repo           GitHub 仓库（默认 moanet/GuitarShell）
//   --archive-name   归档任务档名（不含 .md；缺省读根 CURRENT_TASK.md 的 H1，
//                    若 H1 是空闲模板 CURRENT_TASK 则只打印占位命令）
//   --upload-note    发布块中「；」与「远端 digest」之间的人工过程措辞，
//                    默认空（规划 §4.3：上传一次成功 / 跳过 / 重传等过程不自动写，
//                    由人工按实际填写；回放历史版本时可显式传入以逐字对齐）
//
// 数据来源：
//   GitHub Release API（GS_GH_TOKEN 环境变量；缺省匿名访问公开仓库，限额 60/h）
//   + dist/GuitarShell-<ver>.apk 本地字节 / SHA-256
//   + 只读 git（tag 指向提交、当前 HEAD、工作区状态）
//   网络：若遇 UNABLE_TO_VERIFY_LEAF_SIGNATURE（代理 / 抓包中间人证书），
//         用 node --use-system-ca scripts/release-finalize.mjs ... 运行（走系统证书库）。
//
// 输出五节：① TASK 当前基线 旧行→新行；② CHANGELOG 新版本块草稿；
//           ③ 归档命令；④ 建议 git 命令序列（仅打印）；⑤ 集中核对清单。
// 字段映射 / 人工边界 / 验收口径见 docs/plan/release-tooling-plan.md §4/§5/§8。
// ============================================================

import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const B = '`'; // Markdown 反引号，避免模板字符串转义混乱
const REPO_DEFAULT = 'moanet/GuitarShell';
const ARCHIVE_DIR = 'docs/archive/0.3.X';

// ---------------- 小工具 ----------------

function fail(msg) {
  console.error(`\n❌ ${msg}`);
  process.exit(1);
}

function escRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function thousands(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// GitHub published_at 是 UTC ISO；项目文档按北京时间（UTC+8）记日期，避免跨日差一天。
function cnDate(iso) {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  return new Date(t + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

function readText(rel) {
  try {
    return readFileSync(join(ROOT, rel), 'utf8');
  } catch {
    return null;
  }
}

function git(args) {
  const r = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' });
  return { code: r.status, stdout: (r.stdout || '').trim(), stderr: (r.stderr || '').trim() };
}

function parseArgs(argv) {
  const a = { ver: null, code: null, repo: REPO_DEFAULT, archiveName: null, uploadNote: '' };
  for (let i = 2; i < argv.length; i++) {
    const x = argv[i];
    if (x === '--ver') a.ver = argv[++i];
    else if (x === '--code') a.code = argv[++i];
    else if (x === '--repo') a.repo = argv[++i];
    else if (x === '--archive-name') a.archiveName = argv[++i];
    else if (x === '--upload-note') a.uploadNote = argv[++i] || '';
    else if (x === '-h' || x === '--help') a.help = true;
    else {
      console.error(`未知参数：${x}`);
      a.help = true;
    }
  }
  return a;
}

const args = parseArgs(process.argv);
if (args.help) {
  console.log(`用法：node scripts/release-finalize.mjs --ver <x.y.z> [--code <n>] [--repo <owner/repo>]
  [--archive-name <任务档名>] [--upload-note "<过程措辞>"]

只读生成 TASK 基线 / CHANGELOG 发布块 / 归档与 git 命令草稿，不写盘、不执行 git 写操作。
详见 docs/plan/release-tooling-plan.md。`);
  process.exit(0);
}

// 运行前工作区快照（结尾对比，证明脚本零写入）
const statusBefore = git(['status', '--porcelain']).stdout;

// ---------------- 1. 版本 / versionCode / 日期 ----------------

const pkg = JSON.parse(readText('package.json') || '{}');
const gradleText = readText('android/app/build.gradle') || '';
const codeMatch = gradleText.match(/def\s+baseVersionCode\s*=\s*(\d+)/);

const ver = args.ver || pkg.version;
const code = args.code || (codeMatch ? codeMatch[1] : null);
if (!ver) fail('无法确定版本号：请用 --ver 0.3.10 指定（package.json 也读不到 version）。');
if (!code) fail('无法确定 versionCode：请用 --code 161 指定（build.gradle 未匹配 baseVersionCode）。');
if (pkg.version && pkg.version !== ver) {
  console.log(`⚠️ package.json version=${pkg.version} 与 --ver ${ver} 不一致（以 --ver 为准；发布前需 bump）。`);
}
if (codeMatch && codeMatch[1] !== String(code)) {
  console.log(`⚠️ build.gradle baseVersionCode=${codeMatch[1]} 与 --code ${code} 不一致（以 --code 为准；发布前需 bump）。`);
}

// ---------------- 2. 本地 APK 字节 / SHA ----------------

const apkRel = `dist/GuitarShell-${ver}.apk`;
if (!existsSync(join(ROOT, apkRel))) {
  fail(`APK 不存在：${apkRel}。请先构建对应版本 APK（回放历史版本需该 APK 仍在 dist/）。`);
}
const apkBuf = readFileSync(join(ROOT, apkRel));
const bytes = apkBuf.length;
const shaLower = createHash('sha256').update(apkBuf).digest('hex');
const shaUpper = shaLower.toUpperCase();
// TASK「最终 APK」行缩写口径对齐既有基线：前 8 位 + 省略号 + 后 6 位（如 81545557…AA9296）；
// 完整 64 位 SHA 见「APK SHA-256」行与 CHANGELOG 发布块。
const shaAbbrev = `${shaUpper.slice(0, 8)}…${shaUpper.slice(-6)}`;

// ---------------- 3. 只读 git：tag 提交 / 当前 HEAD ----------------

const tagR = git(['rev-parse', `v${ver}^{commit}`]);
const tagFull = tagR.code === 0 ? tagR.stdout : '';
const tagShort = tagFull ? tagFull.slice(0, 7) : '';
const headShort = git(['rev-parse', '--short', 'HEAD']).stdout;

// ---------------- 4. GitHub Release（ID / asset / digest / 发布日期） ----------------

const token = process.env.GS_GH_TOKEN || '';
if (!token) {
  console.log('ℹ️ 未设置 GS_GH_TOKEN，使用匿名访问 GitHub API（公开仓库限额 60 次/小时）。');
}
const apiHeaders = {
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'guitarshell-release-finalize'
};
if (token) apiHeaders.Authorization = `Bearer ${token}`;

async function api(path) {
  let res;
  try {
    res = await fetch(`https://api.github.com/repos/${args.repo}${path}`, { headers: apiHeaders });
  } catch (e) {
    const causeMsg = (e && e.cause && e.cause.message) || '';
    const code = (e && e.cause && e.cause.code) || '';
    if (code === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' || /certificate|self.?signed|unable to verify/i.test(`${e.message} ${causeMsg}`)) {
      fail(
        `GitHub API TLS 证书校验失败（${code || e.message}）。当前网络可能存在代理 / 抓包的中间人证书，` +
        `Node 自带 CA 不信任系统证书库。\n` +
        `  解决一（推荐）：用系统证书库运行：node --use-system-ca scripts/release-finalize.mjs --ver ${ver} ...\n` +
        `  解决二：设置 NODE_EXTRA_CA_CERTS 指向代理根证书 PEM 后重跑。`
      );
    }
    throw e;
  }
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* 非 JSON 响应 */
  }
  if (!res.ok) {
    const e = new Error(`GitHub API ${path} -> ${res.status} ${res.statusText}\n${text.slice(0, 800)}`);
    e.status = res.status;
    throw e;
  }
  return json;
}

let release;
try {
  release = await api(`/releases/tags/v${ver}`);
} catch (e) {
  if (e.status === 404) {
    fail(`未找到 v${ver} 的 GitHub Release（404）。收口脚本在 Release 发布后运行；若要先预演格式，请先发布或确认 tag 名。`);
  }
  throw e;
}

const rid = String(release.id);
const date = cnDate(release.published_at) || new Date().toISOString().slice(0, 10);
const asset = (release.assets || []).find((a) => a.name === `GuitarShell-${ver}.apk`) || null;
if (!asset) fail(`Release ${rid} 中找不到 asset GuitarShell-${ver}.apk。`);
const aid = String(asset.id);
const assetSize = asset.size;
const remoteDigest = (asset.digest || '').replace(/^sha256:/, '').toLowerCase();

// ---------------- 5. 读 TASK.md「当前基线」区块（只读） ----------------

const taskText = readText('TASK.md') || '';
const taskLines = taskText.split(/\r?\n/);
const baseStart = taskLines.findIndex((l) => /^##\s+当前基线\s*$/.test(l));
let baseEnd = taskLines.length;
if (baseStart >= 0) {
  for (let i = baseStart + 1; i < taskLines.length; i++) {
    if (/^##\s+/.test(taskLines[i])) {
      baseEnd = i;
      break;
    }
  }
}
function findField(field) {
  if (baseStart < 0) return null;
  const re = new RegExp(`^- \\*\\*${escRe(field)}\\*\\*：(.*)$`);
  for (let i = baseStart; i < baseEnd; i++) {
    const m = taskLines[i].match(re);
    if (m) return { index: i, raw: taskLines[i], value: m[1] };
  }
  return null;
}

const oldLatest = findField('最新正式版');
const oldVerMatch = oldLatest ? oldLatest.raw.match(/`(\d+\.\d+\.\d+)`/) : null;
// 磁盘基线版本 == 目标版本时，属于「回放历史版本」，可做逐字一致性校验；否则是发布新版本（旧行是上一版）。
const replay = Boolean(oldVerMatch && oldVerMatch[1] === ver);

// ---------------- 6. 生成 TASK 新行（按 §4.2 字段映射） ----------------

const taskNew = {
  latest: `- **最新正式版**：${B}${ver}${B} / ${B}versionCode ${code}${B}（${date}）`,
  release: `- **GitHub Release**：[v${ver}](https://github.com/${args.repo}/releases/tag/v${ver})（${date}，ID ${B}${rid}${B}，asset ${B}${aid}${B}，${thousands(bytes)} 字节）`,
  apk: `- **最终 APK**：${B}${ver}${B} 已发布；本机 ${B}dist/GuitarShell-${ver}.apk${B}（${thousands(bytes)} 字节，SHA-256 ${B}${shaAbbrev}${B}）`,
  sha: `- **APK SHA-256**：${B}${shaUpper}${B}`
};
const coveredFragment = `${B}${ver}${B} / ${B}${code}${B}、`;

// ---------------- 7. 生成 CHANGELOG 发布块（§4.3 机械块） ----------------

const releaseBlock =
  `> 发布：tag ${B}v${ver}${B}（指向版本提交 ${B}${tagShort}${B}），Release ID ${B}${rid}${B}，` +
  `asset ${B}GuitarShell-${ver}.apk${B}（asset ID ${B}${aid}${B}），` +
  `本地 ${B}dist/GuitarShell-${ver}.apk${B}（${B}${thousands(bytes)}${B} 字节，SHA-256 ${B}${shaUpper}${B}）；` +
  `${args.uploadNote}远端 digest 与本地一致。`;

// 回放：读磁盘 CHANGELOG 该版本块下的「> 发布：」行做逐字比对
const clText = readText('CHANGELOG.md') || '';
const clLines = clText.split(/\r?\n/);
const clStart = clLines.findIndex((l) => new RegExp(`^##\\s+\\[${escRe(ver)}\\]`).test(l));
let clEnd = clLines.length;
if (clStart >= 0) {
  for (let i = clStart + 1; i < clLines.length; i++) {
    if (/^##\s+/.test(clLines[i])) {
      clEnd = i;
      break;
    }
  }
}
let diskReleaseLine = null;
if (clStart >= 0) {
  for (let i = clStart; i < clEnd; i++) {
    if (/^> 发布：/.test(clLines[i])) {
      diskReleaseLine = clLines[i];
      break;
    }
  }
}

// ---------------- 8. 归档名（读根 CURRENT_TASK.md H1） ----------------

const ctText = readText('CURRENT_TASK.md') || '';
const h1Line = ctText.split(/\r?\n/).find((l) => /^#\s+/.test(l)) || '';
const h1Name = h1Line.replace(/^#\s+/, '').trim();
const isIdleH1 = /^CURRENT_TASK\s*$/.test(h1Name);
const archiveName = args.archiveName || (!isIdleH1 && h1Name ? h1Name : '');

// ================= 输出 =================

const line = '='.repeat(72);
console.log(line);
console.log('GuitarShell 发布收口 · 只读草稿生成器（阶段 1，零写入）');
console.log(`版本 v${ver} / versionCode ${code} / 发布日期 ${date}`);
console.log(`仓库 ${args.repo} · 根目录 ${ROOT}`);
console.log(`模式：${replay ? '回放校验（磁盘基线即 v' + ver + '，逐字比对）' : '发布新版本（磁盘基线为上一版，旧→新差异属预期）'}`);
console.log(line);

// ---- ① TASK 基线 ----
console.log('\n[1/5] TASK.md「当前基线」旧行 → 新行（脚本不写盘，人工核对后 Edit）');
if (baseStart < 0) {
  console.log('  ⚠️ 未定位到「## 当前基线」区块，跳过字段对照。');
}
function printField(title, field, newRaw) {
  const found = findField(field);
  const oldRaw = found ? found.raw : null;
  console.log(`  ── ${title}（字段名：**${field}**）`);
  console.log(`    旧: ${oldRaw || '（未找到该字段行）'}`);
  console.log(`    新: ${newRaw}`);
  if (replay && oldRaw) {
    console.log(oldRaw === newRaw ? '    ✅ 与磁盘逐字一致' : '    ⚠️ 与磁盘有差异（见上两行；若仅为模板措辞微调，请同步更新本脚本模板）');
  } else if (!replay && oldRaw) {
    console.log('    · 发布新版本：旧行为上一版基线，差异属预期，人工确认后替换。');
  }
}
printField('最新正式版', '最新正式版', taskNew.latest);
printField('GitHub Release', 'GitHub Release', taskNew.release);
printField('最终 APK', '最终 APK', taskNew.apk);
printField('APK SHA-256', 'APK SHA-256', taskNew.sha);
console.log('  ── 已覆盖构建（不自动改）');
console.log(`    建议在该字段列表最前插入片段：${coveredFragment}`);
console.log('    （人工插到「**已覆盖构建**：」之后、原首个版本之前；脚本不重排整行）');
console.log('  ── 当前阶段（语义行，不自动生成）');
console.log('    人工更新为当前阶段状态与文档指针（一两句，不复述发布证据）。');

// ---- ② CHANGELOG 草稿 ----
console.log('\n[2/5] CHANGELOG.md 新版本块草稿（复制到文件顶部；脚本不写盘）');
console.log('  操作：① 顶部历史说明之后重建空的 [Unreleased] 骨架；');
console.log(`        ② 把原 [Unreleased] 标题改为「## [${ver}] — ${date}」，其下三段条目原样保留为本版内容；`);
console.log('        ③ 在该标题与「**新增**」之间插入下面三个 > 引用块（首块半人工 / 发布块机械 / 验证块人工）。');
console.log('  ── 顶部新 Unreleased 骨架（复制）');
console.log('  ## [Unreleased]');
console.log('');
console.log('  **新增**');
console.log('');
console.log('  **修复**');
console.log('');
console.log('  **变更**');
console.log('');
console.log(`  ── 版本标题`);
console.log(`  ## [${ver}] — ${date}`);
console.log('');
console.log('  ── 首块（半人工：版本 / 来源阶段 / 三段计数，脚本不臆造）');
console.log(`  > 版本号 ${B}${ver}${B} / ${B}versionCode ${code}${B}。本版为 ${B}<上一稳定版>${B} 发布后的 dev 累积（${B}<阶段 / 任务档>${B}），按 ${B}<prev> → ${ver}${B} 净变化归纳为 N 项新增、M 项修复、K 项变更；${B}<文档类改动说明，可选>${B}。`);
console.log('  ── 发布块（机械生成，可直接复制）');
console.log(`  ${releaseBlock}`);
if (replay && diskReleaseLine) {
  console.log(diskReleaseLine === releaseBlock
    ? '  ✅ 与磁盘 CHANGELOG 该版本发布块逐字一致'
    : '  ⚠️ 与磁盘发布块有差异（见下；若差异仅为过程措辞，可用 --upload-note 传入后重跑）：');
  if (diskReleaseLine !== releaseBlock) {
    console.log(`    磁盘: ${diskReleaseLine}`);
    console.log(`    生成: ${releaseBlock}`);
  }
} else if (replay) {
  console.log('  · 磁盘 CHANGELOG 未找到该版本「> 发布：」行（可能尚未写入，属正常）。');
}
console.log('  ── 验证块（人工：npm run check / 测试 / 真机验收结论）');
console.log(`  > 验证：${B}npm run check${B} 通过（v${ver}，<JS 文件数> 个 JS 文件，SW 缓存与版本一致）；<引擎测试 / 浏览器冒烟结果>；<真机验收：用户本人真机确认 / 当轮明确发布>。`);
console.log('  ── 三段语义条目（人工从 dev 提交整理，脚本只搭骨架）');
console.log('  **新增** / **修复** / **变更** 下逐条补入；Release notes 只写这三段，不放验收 / 测试 / APK 校验信息。');

// ---- ③ 归档命令 ----
console.log('\n[3/5] 归档命令（docs/ 被 .gitignore 忽略、不入库；仅打印，不执行）');
if (archiveName) {
  console.log(`  Copy-Item -LiteralPath "CURRENT_TASK.md" -Destination "${ARCHIVE_DIR}/${archiveName}.md" -Force`);
  console.log(`  归档名取自根 CURRENT_TASK.md H1：${archiveName}`);
} else {
  console.log('  当前根 CURRENT_TASK.md 为空闲模板（H1 无任务后缀），无进行中任务档可归档。');
  console.log('  发布当时应在任务档状态下运行；或显式指定：');
  console.log(`  Copy-Item -LiteralPath "CURRENT_TASK.md" -Destination "${ARCHIVE_DIR}/CURRENT_TASK-<起始稳定版>-dev-<主题>.md" -Force`);
  console.log('  （也可用 --archive-name CURRENT_TASK-<起始稳定版>-dev-<主题> 让脚本打印具体命令）');
}

// ---- ④ git 命令序列 ----
console.log('\n[4/5] 建议 git 命令序列（仅打印；只读版不执行任何 git 写操作）');
console.log('  git add TASK.md CHANGELOG.md');
console.log(`  git commit -m "docs(release): ${ver} 发布收口（基线/CHANGELOG 发布块/归档）"`);
console.log('  git push origin dev');
console.log('  # 发布当轮纯文档收尾（dev 推送后）：ff 合 main 并推送，不打 tag / 不发 Release / 不构建 APK；');
console.log('  # 需人工确认后单独执行（阶段 2 的 --ff-main 才会自动化，当前只读版不执行）：');
console.log('  git checkout main');
console.log('  git merge --ff-only dev');
console.log('  git push origin main');
console.log('  git checkout dev');

// ---- ⑤ 核对清单 ----
console.log('\n[5/5] 集中核对清单');
console.log(`  版本 / code / 日期 : v${ver} / ${code} / ${date}`);
console.log(`  Release            : id=${rid}  url=${release.html_url || `https://github.com/${args.repo}/releases/tag/v${ver}`}`);
console.log(`  Asset              : id=${aid}  name=GuitarShell-${ver}.apk  size=${assetSize}（本地 ${bytes}）`);
if (remoteDigest) {
  const digestOk = remoteDigest === shaLower;
  console.log(`  远端 digest 比对   : ${digestOk ? '✅ 一致' : '❌ 不一致'}（remote=${remoteDigest.slice(0, 16)}… local=${shaLower.slice(0, 16)}…）`);
} else {
  console.log(`  远端 digest 比对   : ⚠️ API 未返回 digest 字段，仅核对 size（asset.size=${assetSize} vs 本地 ${bytes}：${assetSize === bytes ? '✅' : '❌'}）`);
}
console.log(`  本地 APK SHA-256   : ${shaUpper}`);
console.log(`  本地 APK 缩写      : ${shaAbbrev}`);
console.log(`  tag v${ver} 提交    : ${tagFull || '（本地无此 tag）'}${tagShort ? `（短 ${tagShort}）` : ''}`);
console.log(`  当前 HEAD          : ${headShort || '（git 不可用）'}`);
if (tagShort && headShort && tagShort !== headShort) {
  console.log('  ℹ️ 当前 HEAD 与 tag 提交不同：发布当时二者应一致；回放历史版本时 HEAD 在 dev 最新属正常。');
}
console.log(`  归档目标           : ${archiveName ? `${ARCHIVE_DIR}/${archiveName}.md` : '（空闲模板，见第③节占位）'}`);

const statusAfter = git(['status', '--porcelain']).stdout;
console.log('');
if (statusBefore === statusAfter) {
  console.log('✅ 工作区自检：运行前后 git status --porcelain 完全一致——脚本零写入、零 git 写操作。');
} else {
  console.log('⚠️ 工作区在脚本运行前后发生变化（脚本本身不应写文件；请检查是否有其他进程改动）：');
  console.log(`  BEFORE: ${statusBefore || '(clean)'}`);
  console.log(`  AFTER : ${statusAfter || '(clean)'}`);
}
console.log(line);
console.log('提示：以上均为草稿，确认无误后由人工 Edit TASK.md / CHANGELOG.md、执行归档与 git 命令。');
