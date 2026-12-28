#!/usr/bin/env node
// ============================================================
// scripts/release-publish.mjs
// GuitarShell 正式 Release 发布执行脚本（P1 参数化沉淀，2026-12-17）
//
// 由 lab/release/release-0.3.10.mjs（一次性硬编码脚本）参数化沉淀：
//   - 版本 / versionCode 自动读 package.json + android/app/build.gradle（--ver/--code 可覆盖）
//   - APK size / SHA-256 实时计算，不再手填期望值
//   - COMMIT 取当前 HEAD 并校验（须在 main、工作区干净、main 指向 HEAD）
//   - 仓库目录相对脚本推导，不硬编码 I:\
//   - Release notes 从 CHANGELOG.md 对应版本段提取（单一数据源，消除两份文本 / shell 传参）
//   - 默认 dry-run（只预检 + 打印将执行步骤，零写入）；显式 --publish 才真正发布
//   - 保留 0.3.10 已验证的幂等断点续跑：push main → 建/复用 draft → 传 asset 并核 digest
//     → 打/推轻量 tag → publish；任何上传/核对失败都停在 draft，不 publish、不打 tag
//
// 三硬门禁（不做无人值守一键发版）：
//   1) 用户本人真机验收（或当轮明确豁免正式包复测）；
//   2) Release note 确认（本脚本从 CHANGELOG 版本段提取，dry-run 先打印）；
//   3) 用户当轮明确「发布」指令 + 运行时显式 --publish。
//
// 用法：
//   node scripts/release-publish.mjs                 # dry-run 预检（不写任何东西）
//   node scripts/release-publish.mjs --publish        # 真正执行发布
//   node scripts/release-publish.mjs --ver 0.3.11 --code 162 --publish
//   node --use-system-ca scripts/release-publish.mjs --publish   # 遇 TLS 证书校验失败时
//
// 认证：GS_GH_TOKEN 环境变量（GitHub PAT，需 repo 权限）；不硬编码、不打印。
// ============================================================
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const REPO_DEFAULT = 'moanet/GuitarShell';

function fail(msg) { console.error(`\n❌ ${msg}`); process.exit(1); }
function ok(msg) { console.log(`✅ ${msg}`); }
function info(msg) { console.log(`   ${msg}`); }

function parseArgs(argv) {
  const a = { publish: false, ver: null, code: null, repo: REPO_DEFAULT, allowBranch: false };
  for (let i = 2; i < argv.length; i++) {
    const x = argv[i];
    if (x === '--publish') a.publish = true;
    else if (x === '--ver') a.ver = argv[++i];
    else if (x === '--code') a.code = argv[++i];
    else if (x === '--repo') a.repo = argv[++i];
    else if (x === '--allow-branch') a.allowBranch = true;
    else if (x === '-h' || x === '--help') a.help = true;
    else fail(`未知参数：${x}`);
  }
  return a;
}
const args = parseArgs(process.argv);
if (args.help) { console.log('见脚本头注释。'); process.exit(0); }

const git = (gargs) => {
  const r = spawnSync('git', gargs, { cwd: ROOT, encoding: 'utf8' });
  if (r.error) fail('git 启动失败: ' + r.error.message);
  return { code: r.status, stdout: (r.stdout || '').trim(), stderr: (r.stderr || '').trim() };
};

// TLS 中间人证书（公司代理 / 杀软 HTTPS 扫描）会让 Node 自带 CA 校验失败：不再只打印办法，
// 直接带 --use-system-ca 重跑一次自己；GS_CA_RETRY 防死循环。release-finalize.mjs 有同名逻辑，改一处请同步另一处。
function relaunchWithSystemCa(why) {
  if (process.env.GS_CA_RETRY === '1') return false;
  console.log(`ℹ️ GitHub API TLS 证书校验失败（${why}）：本机存在代理 / 抓包中间人证书，Node 自带 CA 不认。`);
  console.log('   → 自动带 --use-system-ca 重跑一次（读系统证书库），无需手工加参数。');
  const r = spawnSync(process.execPath, ['--use-system-ca', ...process.argv.slice(1)], {
    stdio: 'inherit',
    env: { ...process.env, GS_CA_RETRY: '1' }
  });
  process.exit(r.status === null ? 1 : r.status);
}

// GS_GH_TOKEN 未设置时的兜底：读 git 凭据管理器里同一把 github.com 凭据（GCM 存的 PAT / OAuth token）。
// 只在本机读，不落盘、不打印。0.4.2 实战本机就没设环境变量，每次手工取一次容易漏。
function tokenFromGitCredential() {
  const r = spawnSync('git', ['credential', 'fill'], {
    cwd: ROOT, encoding: 'utf8', input: 'protocol=https\nhost=github.com\n\n'
  });
  if (r.status !== 0 || !r.stdout) return '';
  const m = /^password=(.+)$/m.exec(r.stdout);
  return m ? m[1].trim() : '';
}

// 工作区干净判定改按「内容」而不是「stat」：git 只差行尾（CRLF/LF）时 status 会报 M，diff 却是空。
// 0.4.2 实战 dry-run 就被 gp-lite/editor.html、player.html 的纯行尾差异挡住过一次。
function worktreeChanges() {
  const list = (g) => git(g).stdout.split('\n').filter(Boolean);
  const tracked = [...list(['diff', '--name-only']), ...list(['diff', '--cached', '--name-only'])];
  const untracked = list(['ls-files', '--others', '--exclude-standard']);
  return [...new Set([...tracked, ...untracked])];
}

// ---------- 1. 版本 / code / 路径 ----------
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const ver = args.ver || pkg.version;
if (!/^\d+\.\d+\.\d+$/.test(ver)) fail(`版本号非法：${ver}（应为 x.y.z）`);
const gradleText = readFileSync(join(ROOT, 'android/app/build.gradle'), 'utf8');
const codeMatch = gradleText.match(/def\s+baseVersionCode\s*=\s*(\d+)/);
const code = args.code || (codeMatch ? codeMatch[1] : null);
if (!code) fail('无法确定 versionCode（build.gradle 未匹配 baseVersionCode，可用 --code 指定）');
const tag = `v${ver}`;
const apkRel = join('dist', `GuitarShell-${ver}.apk`);
const apkPath = join(ROOT, apkRel);
const assetName = `GuitarShell-${ver}.apk`;
const apiBase = `https://api.github.com/repos/${args.repo}`;

// ---------- 2. git 状态 / 提交校验 ----------
const head = git(['rev-parse', 'HEAD']).stdout;
if (!/^[0-9a-f]{40}$/.test(head)) fail('无法读取 HEAD 完整 hash');
const branch = git(['rev-parse', '--abbrev-ref', 'HEAD']).stdout;
const status = worktreeChanges().join('\n'); // 内容级脏改动（行尾差异不算，见 worktreeChanges）
const mainHead = git(['rev-parse', 'main']).stdout;
const localTag = git(['tag', '-l', tag]).stdout.split(/\s+/).filter(Boolean);
const remoteTag = git(['ls-remote', '--tags', 'origin', tag]).stdout;

// ---------- 3. APK 实时校验 ----------
if (!existsSync(apkPath)) fail(`APK 不存在：${apkRel}（请先 npm run apk:release 从干净版本提交构建）`);
const apkBuf = readFileSync(apkPath);
const apkSize = apkBuf.length;
const apkSha = createHash('sha256').update(apkBuf).digest('hex');

// 3b. APK 里的 versionName / versionCode 核对：这一步以前每次人肉 aapt，容易漏掉「打的是 dev 包」。
// 找 aapt 的顺序：GS_AAPT 显式指定 → PATH → ANDROID_HOME / ANDROID_SDK_ROOT 下 build-tools 最新一档。
// 找不到就跳过并说明（不让环境差异挡住发布），找到但版本不符则硬失败。
function findAapt() {
  if (process.env.GS_AAPT && existsSync(process.env.GS_AAPT)) return process.env.GS_AAPT;
  const which = spawnSync('aapt', ['version'], { encoding: 'utf8' });
  if (which.status === 0) return 'aapt';
  for (const key of ['ANDROID_HOME', 'ANDROID_SDK_ROOT']) {
    const sdk = process.env[key];
    if (!sdk || !existsSync(join(sdk, 'build-tools'))) continue;
    const dirs = readdirSync(join(sdk, 'build-tools')).sort().reverse();
    for (const d of dirs) {
      const exe = join(sdk, 'build-tools', d, 'aapt.exe');
      if (existsSync(exe)) return exe;
    }
  }
  return null;
}
const aapt = findAapt();
let apkBadging = null;
if (aapt) {
  const r = spawnSync(aapt, ['dump', 'badging', apkPath], { encoding: 'utf8' });
  const first = (r.stdout || '').split(/\r?\n/)[0] || '';
  const m = /package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'/.exec(first);
  if (!m) fail(`aapt 解析 APK 包信息失败：${first.slice(0, 120)}`);
  apkBadging = { pkg: m[1], code: m[2], name: m[3] };
  if (apkBadging.code !== String(code)) fail(`APK versionCode=${apkBadging.code} 与期望 ${code} 不符（是不是打错包了？）`);
  if (apkBadging.name !== ver) fail(`APK versionName=${apkBadging.name} 与期望 ${ver} 不符（dev 包会带 -dev. 后缀，正式包不该有）`);
}

// ---------- 4. 从 CHANGELOG 提取 Release notes（三段，单一数据源） ----------
function extractNotes(text, v) {
  const lines = text.split(/\r?\n/);
  const re = new RegExp(`^##\\s+\\[?${v.replace(/\./g, '\\.')}\\]?\\s*[—-]`);
  const start = lines.findIndex((l) => re.test(l));
  if (start < 0) fail(`CHANGELOG 找不到版本段：## [${v}] — YYYY-MM-DD（请先切段）`);
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (/^##\s+/.test(lines[i])) { end = i; break; }
  }
  const seg = lines.slice(start + 1, end);
  const firstAdd = seg.findIndex((l) => /^\*\*新增\*\*/.test(l.trim()));
  if (firstAdd < 0) fail(`CHANGELOG [${v}] 段缺少 **新增** 标题`);
  // 只保留三段条目；剔除发布后回填的 > 引用块（发布时本就不存在，防御性过滤）
  const body = seg.slice(firstAdd).filter((l) => !/^>/.test(l.trim()));
  const notes = body.join('\n').replace(/\s+$/, '') + '\n';
  if (!/\*\*修复\*\*/.test(notes) || !/\*\*变更\*\*/.test(notes)) {
    fail(`CHANGELOG [${v}] 段三段不全（需含 新增 / 修复 / 变更）`);
  }
  return notes;
}
const changelog = readFileSync(join(ROOT, 'CHANGELOG.md'), 'utf8');
const notes = extractNotes(changelog, ver);

// ---------- 5. token / GitHub 现有 release（只读预检） ----------
const token = process.env.GS_GH_TOKEN || tokenFromGitCredential();
const tokenSource = process.env.GS_GH_TOKEN ? 'env' : (token ? 'git-credential' : 'none');
const headers = {
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'guitarshell-release-publish'
};
if (token) headers.Authorization = `Bearer ${token}`;

async function api(path, options = {}) {
  // JSON 写请求必须显式声明 Content-Type：undici 对字符串 body 默认按 text/plain 发送，
  // GitHub release 写端点会因此返回空体 500（服务端却可能已落库，造成“报错但 draft 已建”）。
  // 调用方已显式传入 Content-Type 时不覆盖（如非 JSON 上传走独立 fetch，不经此函数）。
  const jsonHeaders = options.body && !options.headers?.['Content-Type']
    ? { 'Content-Type': 'application/json' }
    : {};
  const res = await fetch(apiBase + path, {
    ...options,
    headers: { ...headers, ...jsonHeaders, ...(options.headers || {}) }
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* 非 JSON */ }
  if (!res.ok) {
    const e = new Error(`GitHub API ${options.method || 'GET'} ${path} -> ${res.status} ${res.statusText}\n${text.slice(0, 1200)}`);
    e.status = res.status;
    throw e;
  }
  return json;
}

let existingRelease = null;
let ghError = null;
try {
  const releases = await api('/releases?per_page=100');
  existingRelease = (releases || []).find((r) => r.tag_name === tag) || null;
} catch (e) {
  const cause = (e && e.cause) || {};
  const certLike = (cause.code === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE')
    || /certificate|unable to verify|self.?signed/i.test(`${e.message} ${cause.message || ''}`);
  if (certLike) relaunchWithSystemCa(cause.code || e.message);
  ghError = e;
}

// ---------- 6. 预检报告 ----------
console.log('='.repeat(72));
console.log(`GuitarShell 发布执行 · ${args.publish ? '【--publish 正式执行】' : '【dry-run 预检，零写入】'}`);
console.log('='.repeat(72));
console.log(`版本        : ${tag} / versionCode ${code}`);
console.log(`仓库        : ${args.repo}`);
console.log(`当前分支    : ${branch}${branch !== 'main' && !args.allowBranch ? '  ⚠️ 不在 main（发布要求在 main）' : ''}`);
console.log(`HEAD        : ${head}`);
console.log(`main 指向   : ${mainHead || '(无本地 main)'}${mainHead === head ? '  ✅ main=HEAD' : '  ⚠️ main 与 HEAD 不一致'}`);
console.log(`工作区      : ${status ? '⚠️ 有未提交改动：\n' + status.split('\n').map((l) => '    ' + l).join('\n') : '✅ 干净（忽略纯行尾差异）'}`);
console.log(`APK         : ${apkRel}`);
console.log(`              size=${apkSize}  sha256=${apkSha}`);
console.log(`APK 版本核对: ${apkBadging
  ? `✅ ${apkBadging.pkg} / versionName ${apkBadging.name} / versionCode ${apkBadging.code}`
  : '⚠️ 未找到 aapt，跳过（设 GS_AAPT 指向 aapt.exe 可启用）'}`);
console.log(`本地 tag    : ${localTag.length ? localTag.join(', ') : '（无）'}`);
console.log(`远端 tag    : ${remoteTag ? remoteTag.split('\n').filter(Boolean).join('; ') : '（无）'}`);
console.log(`GS_GH_TOKEN : ${token
  ? (tokenSource === 'env' ? '已设置（不显示）' : '未设环境变量，已从 git 凭据管理器取得（不显示）')
  : '⚠️ 未设置（publish 必需；dry-run 可匿名查公开仓库）'}`);
if (ghError) {
  console.log(`GitHub 预检 : ⚠️ 查询失败：${ghError.message.split('\n')[0]}`);
  if (/UNABLE_TO_VERIFY_LEAF_SIGNATURE|certificate|self.?signed/i.test(ghError.message)) {
    console.log('              若为 TLS 证书问题，用：node --use-system-ca scripts/release-publish.mjs ...');
  }
} else if (existingRelease) {
  console.log(`GitHub release: id=${existingRelease.id} draft=${existingRelease.draft} published=${existingRelease.published_at || '-'}`);
  if (!existingRelease.draft) console.log('              ⚠️ 该 tag 已发布，正式执行将停止（防重复 / 覆盖）');
} else {
  console.log('GitHub release: 无（正式执行将创建 draft）');
}
console.log('-'.repeat(72));
console.log('Release notes（从 CHANGELOG 提取，将作为 Release body）：');
console.log(notes.split('\n').map((l) => '  ' + l).join('\n'));
console.log('-'.repeat(72));

// 硬门禁（dry-run 与 --publish 都必须过）：工作区必须干净。
// 0.4.1 实战答案是靠人工 git stash 绕过去的（脚本只警告不阻断），这里改成一次说清。
if (status) {
  console.log('❌ 工作区不干净：dry-run 与 --publish 都要求干净工作区（脏改动会让快照不可复现、也无法确认发布内容）。');
  console.log('   判定口径：git diff / diff --cached / 未跟踪文件（不含 .gitignore 忽略项）；纯行尾差异（CRLF↔LF）不计。');
  console.log('   处理：git stash push -- <脏文件>，发布收口后再 git stash pop；或先把改动提交。');
  console.log('   当前改动：');
  status.split('\n').forEach((l) => console.log('     ' + l));
  process.exit(1);
}

// 硬门禁预检（publish 前）
const blockers = [];
if (args.publish) {
  if (!token) blockers.push('缺少 GS_GH_TOKEN');
  if (ghError) blockers.push(`GitHub release 预检查询失败（避免盲目创建）：${ghError.message.split('\n')[0]}`);
  if (branch !== 'main' && !args.allowBranch) blockers.push(`当前分支是 ${branch}，须在 main 上发布（或显式 --allow-branch）`);
  if (mainHead && mainHead !== head) blockers.push('本地 main 未指向 HEAD（先在 main 上完成版本提交）');
  if (localTag.includes(tag) && git(['rev-parse', `${tag}^{commit}`]).stdout !== head) {
    blockers.push(`本地 tag ${tag} 已存在但不指向 HEAD`);
  }
  if (remoteTag && !remoteTag.includes(head)) blockers.push(`远端 tag ${tag} 已存在但不指向 HEAD`);
  if (existingRelease && !existingRelease.draft) blockers.push(`Release ${tag} 已发布，停止以防重复`);
  if (blockers.length) {
    console.log('❌ 发布前预检未通过：');
    blockers.forEach((b) => console.log('   - ' + b));
    process.exit(1);
  }
}

if (!args.publish) {
  console.log('dry-run 结束：未做任何写操作。确认无误后加 --publish 正式执行。');
  process.exit(0);
}

// ---------- 7. 正式发布（幂等断点续跑） ----------
console.log('\n== [1/7] git push origin main ==');
{
  const r = git(['push', 'origin', 'main']);
  if (r.stdout) console.log(r.stdout);
  if (r.stderr) console.log(r.stderr);
  if (r.code !== 0) fail('git push origin main 失败（未继续发布）');
  ok('main 已推送');
}

console.log('\n== [2/7] 准备 draft release ==');
let release;
if (existingRelease && existingRelease.draft) {
  release = await api(`/releases/${existingRelease.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ name: tag, body: notes, target_commitish: head })
  });
  ok(`复用现有 draft id=${release.id}`);
} else {
  release = await api('/releases', {
    method: 'POST',
    body: JSON.stringify({ tag_name: tag, target_commitish: head, name: tag, body: notes, draft: true, prerelease: false })
  });
  ok(`draft 已建 id=${release.id} url=${release.html_url}`);
}

console.log('\n== [3/7] 上传 APK asset ==');
let asset = (release.assets || []).find((a) => a.name === assetName);
if (asset && asset.size === apkSize) {
  ok(`asset 已存在且大小匹配，跳过上传 id=${asset.id} digest=${asset.digest}`);
} else {
  if (asset) {
    info(`删除 draft 旧同名 asset id=${asset.id} 后重传`);
    await api(`/releases/${release.id}/assets/${asset.id}`, { method: 'DELETE' });
  }
  info(`上传中（${(apkSize / 1048576).toFixed(2)} MiB）...`);
  const uploadUrl = release.upload_url.split('{')[0];
  const up = await fetch(`${uploadUrl}?name=${encodeURIComponent(assetName)}`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/vnd.android.package-archive', 'Content-Length': apkSize },
    body: apkBuf
  });
  const upText = await up.text();
  if (!up.ok) fail(`asset 上传失败 ${up.status}: ${upText.slice(0, 1000)}\n（draft 已建但未 publish、未打 tag；修复后可重跑本脚本）`);
  asset = JSON.parse(upText);
  ok(`asset 上传成功 id=${asset.id} size=${asset.size} state=${asset.state} digest=${asset.digest}`);
}

console.log('\n== [4/7] 核对 asset ==');
if (asset.name !== assetName) fail(`asset 名称不符：${asset.name}`);
if (asset.size !== apkSize) fail(`asset size 不符：${asset.size} != ${apkSize}`);
const remoteSha = (asset.digest || '').replace(/^sha256:/, '').toLowerCase();
if (remoteSha !== apkSha) fail(`asset digest 不符：远端=${asset.digest} 本地=sha256:${apkSha}`);
ok('asset 名称 / 大小 / digest 全部一致');

console.log('\n== [5/7] 创建并推送 tag ==');
{
  if (localTag.includes(tag)) {
    const t = git(['rev-parse', `${tag}^{commit}`]).stdout;
    if (t !== head) fail(`本地 tag ${tag} 指向 ${t}，不是 ${head}，停止`);
    ok(`本地轻量 tag ${tag} 已存在且指向 ${head}`);
  } else {
    const r = git(['tag', tag, head]);
    if (r.code !== 0) fail('创建本地 tag 失败: ' + (r.stderr || r.stdout));
    ok(`已创建轻量 tag ${tag} -> ${head}`);
  }
  if (remoteTag) {
    if (!remoteTag.includes(head)) fail(`远端 tag ${tag} 已存在但不指向 ${head}，停止`);
    ok(`远端 tag ${tag} 已存在且指向 ${head}`);
  } else {
    const r = git(['push', 'origin', tag]);
    if (r.stdout) console.log(r.stdout);
    if (r.stderr) console.log(r.stderr);
    if (r.code !== 0) fail('推送 tag 失败（release 仍为 draft，可修复后重跑）');
    ok(`tag ${tag} 已推送`);
  }
}

console.log('\n== [6/7] publish draft ==');
const published = await api(`/releases/${release.id}`, {
  method: 'PATCH',
  body: JSON.stringify({ draft: false, tag_name: tag, name: tag, body: notes })
});
if (published.draft !== false) fail('publish 后 draft 仍为 true，停止核对');
ok('已发布（draft=false）');

console.log('\n== [7/7] 发布核对 ==');
const dl = (published.assets || []).find((a) => a.name === assetName);
console.log('version      :', tag, '/ versionCode', code);
console.log('commit       :', head);
console.log('release id   :', published.id);
console.log('release url  :', published.html_url);
console.log('tag          :', published.tag_name, ' target=', published.target_commitish);
console.log('draft        :', published.draft, ' prerelease=', published.prerelease);
console.log('asset id     :', asset.id);
console.log('asset name   :', asset.name);
console.log('asset size   :', asset.size);
console.log('asset digest :', asset.digest);
console.log('asset url    :', dl ? dl.browser_download_url : asset.browser_download_url);
console.log('RELEASE_DONE');
