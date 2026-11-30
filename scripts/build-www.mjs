// 把零构建的 PWA 源文件收进 www/，供 Capacitor 打包
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
  'share-bg-snail-guitar.jpg'
];

for (const item of items) {
  cpSync(join(root, item), join(out, item), { recursive: true });
}

// dev 版本只写进打包副本，源文件始终保留空的 BUILD_STAMP
const buildStamp = process.env.GS_BUILD_STAMP || '';
const versionFile = join(out, 'js', 'services', 'version.js');
const versionText = readFileSync(versionFile, 'utf8');
const marker = "export const BUILD_STAMP = '';";
if (!versionText.includes(marker)) {
  throw new Error('version.js 缺少 BUILD_STAMP 注入标记');
}
writeFileSync(versionFile, versionText.replace(marker, `export const BUILD_STAMP = ${JSON.stringify(buildStamp)};`));

// 乐谱引擎实验页只进 dev 包；正式包不复制 lab/，页面也不会出现在 www。
if (buildStamp) {
  const labPlayer = join(root, 'lab', 'gp-lite', 'player.html');
  if (!existsSync(labPlayer)) {
    throw new Error(`dev 构建缺少实验页：${labPlayer}`);
  }
  const labOut = join(out, 'lab', 'gp-lite');
  mkdirSync(labOut, { recursive: true });
  cpSync(labPlayer, join(labOut, 'player.html'));
  console.log('dev lab: lab/gp-lite/player.html');
}

console.log(`www/ ready: ${items.join(', ')}`);
console.log(`BUILD_STAMP=${buildStamp || '(stable/empty)'}`);
