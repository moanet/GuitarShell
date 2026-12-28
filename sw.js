// 改版本时两处同步：这里 + js/services/app/version.js（SW 是 classic script，无法 import）
const APP_VERSION = '0.4.1';

// 缓存键 = 版本 + 内容哈希：同版本内任何进缓存清单的文件改动都会自动换键，不再手写 rNN。
// CACHE_HASH 由 scripts/check.mjs 按 ASSETS_TO_CACHE 实算回填（scripts/cache-hash.mjs），勿手改。
const CACHE_HASH = 'h2ca42bc4';
const CACHE_NAME = 'guitar-shell-v' + APP_VERSION + '-' + CACHE_HASH;

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './css/layout.css',
  './js/main.js',
  './js/services/storage/db.js',
  './js/services/storage/uid.js',
  './js/services/storage/merge-sync.js',
  './js/services/storage/builtin-samples.js',
  './js/services/storage/webdav.js',
  './js/services/storage/cloud-error.js',
  './js/services/storage/practice-record-queue.js',
  './js/services/app/version.js',
  './js/services/app/error-log.js',
  './js/services/storage/vault.js',
  './js/services/audio/audio.js',
  './js/services/audio/audio-analysis.js',
  './js/services/audio/pitch.js',
  './js/services/audio/tunings.js',
  './js/services/ui/toast.js',
  './js/services/app/theme.js',
  './js/services/app/wakelock.js',
  './js/services/storage/backup.js',
  './js/services/score/file-hash.js',
  './js/services/score/score-format.js',
  './js/services/score/score-text-sniff.js',
  './js/services/ui/icons.js',
  './js/services/score/text-score.js',
  './js/services/storage/cover-cache.js',
  './js/services/storage/storage-stats.js',
  './js/services/share/share-card.js',
  './js/services/share/share-bg.js',
  './js/services/share/quotes.js',
  './js/services/score/score-dedup.js',
  './js/services/score/score-display.js',
  './js/services/storage/sync-state.js',
  './js/services/score/tag-utils.js',
  './js/services/score/pdf-split.js',
  './js/services/score/gp-import.js',
  './js/services/ui/ui-layer.js',
  './js/services/ui/sheet-swipe.js',
  './js/services/app/gallery-picker.js',
  // 自定义调准音效：音频放进 assets/ 后取消下一行注释，并同步 audio.js 的 CUSTOM_CHIME_URL
  // './assets/tuner-ding.mp3',
  './js/ui/base-sheet.js',
  './js/services/plan/model.js',
  './js/services/plan/templates.js',
  './js/services/plan/library.js',
  './js/services/plan/store.js',
  './js/services/plan/run.js',
  './js/services/export/csv-export.js',
  './js/components/plan.js',
  './js/components/app-dialog.js',
  './js/components/metronome.js',
  './js/components/metronome-markup.js',
  './js/components/metronome-prebeat.js',
  './js/components/sheet-reader.js',
  './js/components/reader-bookmarks.js',
  './js/components/reader-split.js',
  './js/components/reader-pdf.js',
  './js/components/reader-covers.js',
  './js/components/reader-text.js',
  './js/components/reader-log.js',
  './js/components/reader-import.js',
  './js/components/reader-zen.js',
  './js/components/reader-mini-metronome.js',
  './js/components/styles/sheet-reader-styles.js',
  './js/components/styles/metronome-styles.js',
  './js/components/practice-log.js',
  './js/components/tuner.js',
  './js/components/settings.js',
  './js/components/cloud-sync.js',
  './js/components/share-preview.js',
  './js/components/share-bg-crop.js',
  './gp-lite/player.html',
  './gp-lite/editor.html',
  './gp-lite/engine/proto/model.js',
  './gp-lite/engine/proto/tuning.js',
  './gp-lite/engine/proto/play-plan.js',
  './gp-lite/engine/proto/gpif.js',
  './js/lib/pdf.js',
  './js/lib/pdf.worker.js',
  './js/lib/pdf-lib.esm.min.js',
  './js/lib/pinyin.js',
  './manifest.json',
  './icon-gShell-32.png',
  './icon-gShell-192.png',
  './icon-gShell-512.png',
  './icon-gShell-light-32.png',
  './icon-gShell-light-192.png',
  './icon-gShell-light-512.png',
  './share-bg-snail-guitar.jpg',
  './samples/builtin/示例-八小节弹唱骨架.gtm',
  './samples/builtin/示例-晨练和弦.cho',
  './samples/builtin/示例-小星星.txt',
  './samples/builtin/示例-两页和弦图.pdf',
  './samples/builtin/示例-单页和弦图.png'
];

// 1. 安装 Service Worker 并缓存文件
self.addEventListener('install', (e) => {
  self.skipWaiting(); 
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('正在将核心文件写入离线缓存...');
      // 核心修复：使用 Promise.all 和 catch，防止因为某一张图标没上传导致全盘崩溃
      return Promise.all(
        ASSETS_TO_CACHE.map(url => {
          return cache.add(url).catch(err => console.warn('缓存失败（忽略该项）:', url));
        })
      );
    })
  );
});

// 2. 激活 Service Worker 并清理旧缓存
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('清理旧版本缓存:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// 3. 拦截网络请求，优先使用缓存（离线可用）
self.addEventListener('fetch', (e) => {
  if (!e.request.url.startsWith('http')) return;
  // lab/ 是后续实验区，实验页不进入正式缓存；GP-lite 已迁到 /gp-lite/。
  try {
    if (new URL(e.request.url).pathname.includes('/lab/')) return;
  } catch { /* 非法 URL 交给默认处理 */ }

  e.respondWith(
    caches.match(e.request).then((response) => {
      if (response) return response;
      return fetch(e.request);
    })
  );
});








