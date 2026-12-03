// 把零构建的 PWA 源文件收进 www/，供 Capacitor 打包
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const root = process.cwd();
const out = join(root, 'www');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const items = [
  'index.html',
  'manifest.json',
  'sw.js',
  'css',
  'js',
  'icon-gShell-32.png',
  'icon-gShell-192.png',
  'icon-gShell-512.png',
  'icon-gShell-light-32.png',
  'icon-gShell-light-192.png',
  'icon-gShell-light-512.png',
  'share-bg-snail-guitar.jpg',
  'samples/builtin'
];

for (const item of items) {
  cpSync(join(root, item), join(out, item), { recursive: true });
}

// dev 版本只写进打包副本，源文件始终保留空的 BUILD_STAMP
const buildStamp = process.env.GS_BUILD_STAMP || '';
const versionFile = join(out, 'js', 'services', 'app', 'version.js');
const versionText = readFileSync(versionFile, 'utf8');
const marker = "export const BUILD_STAMP = '';";
if (!versionText.includes(marker)) {
  throw new Error('version.js 缺少 BUILD_STAMP 注入标记');
}
writeFileSync(versionFile, versionText.replace(marker, `export const BUILD_STAMP = ${JSON.stringify(buildStamp)};`));

// GP-lite 是正式功能，dev / 稳定构建都先生成页面，再复制到 www/gp-lite/。
const gpLiteRoot = join(root, 'gp-lite');
for (const script of ['build-player.mjs', 'build-editor.mjs']) {
  execFileSync(process.execPath, [join(gpLiteRoot, 'engine', 'proto', script)], {
    cwd: root,
    stdio: 'inherit'
  });
}
const gpLiteOut = join(out, 'gp-lite');
mkdirSync(gpLiteOut, { recursive: true });
for (const page of ['player.html', 'editor.html']) {
  const source = join(gpLiteRoot, page);
  if (!existsSync(source)) {
    throw new Error(`构建缺少 GP-lite 页面：${source}`);
  }
  cpSync(source, join(gpLiteOut, page));
  console.log(`gp-lite: gp-lite/${page}`);
}

// 书架导入校验复用正式 GP 解析器；播放器页面本身是自包含的，
// 这里只复制 GPIF → Score 所需的最小模块集。
const gpProtoOut = join(gpLiteOut, 'engine', 'proto');
mkdirSync(gpProtoOut, { recursive: true });
for (const file of ['model.js', 'tuning.js', 'play-plan.js', 'gpif.js']) {
  cpSync(join(gpLiteRoot, 'engine', 'proto', file), join(gpProtoOut, file));
  console.log(`gp-lite: gp-lite/engine/proto/${file}`);
}

console.log(`www/ ready: ${items.join(', ')}`);
console.log(`BUILD_STAMP=${buildStamp || '(stable/empty)'}`);
