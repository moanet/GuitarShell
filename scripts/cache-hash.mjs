// ==========================================
// scripts/cache-hash.mjs
// 作用：SW 缓存键的内容哈希（R3）。
//   取 sw.js 里 ASSETS_TO_CACHE 的全部条目，按路径排序后算 sha256，
//   取前 8 位作 `hXXXXXXXX` 后缀。任何被缓存文件改动 → 键必然变化，
//   不再靠人手写 rNN（漏升就会整批吃旧缓存）。
//   哈希只覆盖清单内文件，不含 sw.js 自身，避免自指。
// ==========================================
import { createHash } from 'node:crypto';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const HASH_PATTERN = /const CACHE_HASH = ['"]([^'"]*)['"];/;

export function parseAssetList(swSource) {
  const block = swSource.match(/const ASSETS_TO_CACHE\s*=\s*\[([\s\S]*?)\n\];/);
  if (!block) throw new Error('sw.js 找不到 ASSETS_TO_CACHE 清单');
  // 只认 './xxx' 形式的条目；被注释掉的条目（如 './assets/tuner-ding.mp3'）不参与
  const raw = [...block[1].matchAll(/^\s*'(\.\/[^']*)',$/gm)].map((m) => m[1].slice(2));
  return raw;
}

export function cacheAssetPaths(swSource, root) {
  const set = new Set();
  for (const rel of parseAssetList(swSource)) {
    const fileRel = rel === '' ? 'index.html' : rel; // './' 指站点根，等价 index.html
    const abs = join(root, fileRel);
    let stat;
    try {
      stat = statSync(abs);
    } catch (err) {
      throw new Error(`缓存清单里的文件不存在：${fileRel}`);
    }
    if (!stat.isFile()) throw new Error(`缓存清单里不是文件：${fileRel}`);
    set.add(fileRel.replaceAll('\\', '/'));
  }
  return [...set].sort();
}

export function computeCacheHash(root) {
  const swSource = readFileSync(join(root, 'sw.js'), 'utf8');
  const files = cacheAssetPaths(swSource, root);
  const digest = createHash('sha256');
  for (const rel of files) {
    digest.update(rel);
    digest.update('\0');
    digest.update(readFileSync(join(root, rel)));
    digest.update('\0');
  }
  return `h${digest.digest('hex').slice(0, 8)}`;
}

// 把实算值写回 sw.js；返回 { previous, actual, changed, files }
export function syncCacheHash(root) {
  const swPath = join(root, 'sw.js');
  const swSource = readFileSync(swPath, 'utf8');
  const match = swSource.match(HASH_PATTERN);
  if (!match) throw new Error('sw.js 找不到 CACHE_HASH 声明（应为 const CACHE_HASH = \'h00000000\';）');
  const actual = computeCacheHash(root);
  const previous = match[1];
  if (previous === actual) {
    return { previous, actual, changed: false, files: cacheAssetPaths(swSource, root).length };
  }
  const next = swSource.replace(HASH_PATTERN, `const CACHE_HASH = '${actual}';`);
  writeFileSync(swPath, next);
  return { previous, actual, changed: true, files: cacheAssetPaths(swSource, root).length };
}
