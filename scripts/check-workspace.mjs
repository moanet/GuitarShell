import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const root = process.cwd();
const errors = [];

function relPath(fullPath) {
  return relative(root, fullPath).split(sep).join('/');
}

function walk(dir, onFile, onDir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      onDir?.(full);
      walk(full, onFile, onDir);
    } else if (entry.isFile()) {
      onFile(full);
    }
  }
}

function checkDist() {
  const dist = join(root, 'dist');
  if (!existsSync(dist)) return;

  const allowedFiles = [
    /^dist\/[^/]+\.(apk|7z)$/i,
    /^dist\/dev\/[^/]+\.apk$/i,
    /^dist\/backup\/[^/]+\.7z$/i
  ];
  const allowedDirs = new Set(['dist/dev', 'dist/backup']);

  walk(
    dist,
    (full) => {
      const rel = relPath(full);
      if (!allowedFiles.some((pattern) => pattern.test(rel))) {
        errors.push(`${rel}：dist 只允许 APK 与 7z 备份`);
      }
    },
    (full) => {
      const rel = relPath(full);
      if (!allowedDirs.has(rel)) {
        errors.push(`${rel}/：dist 下不允许这个目录`);
      }
    }
  );
}

function checkTestPaths() {
  const testRoots = [join(root, 'gp-lite', 'engine', 'tests'), join(root, 'tests')];
  const checkedExtensions = new Set(['.mjs', '.js', '.py']);

  for (const testRoot of testRoots) {
    if (!existsSync(testRoot)) continue;
    walk(testRoot, (full) => {
      const rel = relPath(full);
      if (![...checkedExtensions].some((ext) => full.endsWith(ext))) return;
      if (rel.includes('/fixtures/')) return;

      const lines = readFileSync(full, 'utf8').split(/\r?\n/);
      lines.forEach((line, index) => {
        if (/\bdist[\\/]/.test(line)) {
          errors.push(`${rel}:${index + 1}：测试仍引用 dist/...，请改用测试夹具路径`);
        }
      });
    });
  }
}

checkDist();
checkTestPaths();

if (errors.length > 0) {
  console.error('工作区检查失败：');
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log('工作区检查通过：dist 仅 APK / 7z 备份，测试未引用 dist。');
