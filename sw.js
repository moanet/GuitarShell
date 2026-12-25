// 改版本时两处同步：这里 + js/services/app/version.js（SW 是 classic script，无法 import）
const APP_VERSION = '0.4.0';
// r3：0.2.0 服务层按功能域拆分，旧缓存路径全部失效，强制重建。
// r4：阶段三 base-sheet 新增共享基线并注册进缓存清单（dev 不 bump APP_VERSION，
//     升后缀强制清旧缓存，TASK.md §8 避坑指南 1）。
// r5：S2 app-dialog 接入 base-sheet（双 adopted 层叠），组件资源内容变更，再升一档刷新 r4 缓存；
//     发版随版本自然重建。
// r6：S4 清零 App 内硬编码色值（layout.css 新增跨主题固定 token，metronome/settings/sheet-reader 改引用），
//     样式资源内容变更，升一档刷新 r5 缓存；发版随版本自然重建。
// r7：S5 七组件（share-bg-crop/share-preview/practice-log/settings/metronome/tuner/sheet-reader）
//     迁移 base-sheet 基线，组件样式资源内容变更，升一档刷新 r6 缓存；发版随版本自然重建。
// r8：S5.5 真机反馈补丁（metronome 输入框/select 焦点去外环、全局滚动条统一 6px 半透明），
//     base-sheet/layout.css/metronome 样式资源内容变更，升一档刷新 r7 缓存；发版随版本自然重建。
// r9：S5.5 真机二次反馈滚动条 6px 仍偏粗（当前仅位置指示、无拖拽），base-sheet/layout.css 宽度 6→4px，
//     样式资源内容变更，升一档刷新 r8 缓存；发版随版本自然重建。
// r10：②预节拍选择器专项，metronome 两个原生 select 改应用内底部 option sheet（metronome.js/icons.js 资源变更），
//      升一档刷新 r9 缓存；发版随版本自然重建。
// r11：②预节拍选择器真机反馈返工，底部 option sheet 改为锚定 trigger 的轻量下拉菜单、小节选项 4→3
//      （metronome.js 资源变更），升一档刷新 r10 缓存；发版随版本自然重建。
// r12：T1 mini 拍号移入展开区、T2 GP-lite 返回首帧底色（index.html 内联主题解析补 auto 口径）、
//      T3 书架列表/小图标布局（sheet-reader.js）、T4 GP-lite 跟随系统外观；本批资源变更漏升后缀，
//      补升一档强制重建缓存，避免覆盖安装时 cache-first 命中旧 SW 缓存。
// r18：0.4.0 s2 U8 页内节拍——区块间 24 / 组内 12 落到首页、编辑页、抽屉、弹窗，
//      升一档刷新 r17 缓存；发版随版本自然重建。
// r17：0.4.0 s2 U7 跟进——计划板块块级描边由 --line 提到 --line-strong（卡与三段同档），
//      升一档刷新 r16 缓存；发版随版本自然重建。
// r16：0.4.0 s2 U7「脏面」收敛——深色 --surface-raised 收到 #262220，plan.js 页面内卡/输入/标签
//      统一改 bg1 填充 + 边框表达层次，升一档刷新 r15 缓存；发版随版本自然重建。
// r15：0.4.0 s2 U2 跟进——内容库入口由固定底条改为「我的计划」列表尾行（plan.js），
//      升一档刷新 r14 缓存；发版随版本自然重建。
// r14：0.4.0 s2 U1 控件档位 token（layout.css）与 base-sheet 按钮角色层新增，
//      资源内容变更，升一档刷新 r13 缓存；发版随版本自然重建。
// r13：0.4.0 M1 练习计划接入（底栏第 5 个 Tab + plan.js 与 services/plan/*、layout.css 新增类型色 token），
//      升一档刷新 r12 缓存；发版随版本自然重建。
// r19：0.4.0 s2 U9 真机反馈——plan.js 浮层层栈改多槽（抽屉+弹窗可叠放，返回键逐层退）、
//      随手练去图标、编辑页统计小字并入标题行、起步方式选中改描边、预设计划说明与卡左对齐、
//      添加模块贴近底部动作区；升一档刷新 r18 缓存；发版随版本自然重建。
// r20：0.4.0 s2 U10 二轮口径——新建页去掉「创建」、起步方式改两个入口行（点即开草稿），
//      改名态收掉右侧统计小字让输入框独占整行；升一档刷新 r19 缓存；发版随版本自然重建。
// r21：0.4.0 s2 U11 三轮口径——新建页草稿返回落到「新建」tab（保存后才归「我的计划」）、
//      浮层投影改中性黑去肉色光晕、浅色遮罩改中性黑去整屏滤镜感、新建表单与卡同宽 328、
//      「第一步」标签字降辅助档；升一档刷新 r20 缓存；发版随版本自然重建。
// r22：U11 修正——新建表单参照物改为计划卡（296@32），不再按 tab 内容宽撑满。
// r23：U12——内容库入口在「我的计划 / 预设计划 / 新建」三个 tab 下同级出现，恒为列表尾行。
// r24：U13——三段未选中字重提到 14/700（与随手练、内容库同级），新建入口行名称列降 600（表单内低一档）。
// r25：U14——三段未选中字色提到正文色（与随手练、内容库同色），选中只靠金底区分。
// r26：U15/U16——浮层边框提到强线档（去掉弱线例外）；类型五色换色（曲目玫）。
// r27：U17/U18——机能改黄（与技巧蓝拉开色相）；全局设置外观下拉去框去填充、选中只留勾。
// r28：0.4.0 收尾——阅读器「更多」菜单右缘对齐 12px 顶栏内边距。
// r29：s3 V0——档位补四档（--r-pill / --r-float / --r-icon / --ctl-h-chip）、规则 3 扩到控件白名单、plan.js 裸值转 token（显示值不变）。
// r30：s3 V1–V6——节拍器 / 调音器 / 记录 / 书架阅读器 / 设置 / 分享两组件 + 通用弹层全部转档位 token，规则 3 全组件清零。
// r31：修自定义调弦页点哪都退回设置主页——.icon-btn 缺 position: relative，::after 热区按最近的定位祖先铺开盖住整页；补齐定位后热区落回按钮自身。
// r32：修音高选择弹层打开时背后设置面板「上跳 125px 再回弹」——openNotePicker 里的 scrollIntoView 会把祖先一起滚，改为只滚列表自身 scrollTop。
// r33：修 R5.1 云端「覆盖本地」丢计划——cloud-sync 下载侧不再裁剪 schema/plans/planLib，改与本地恢复共用 backup.validateBackupPayload。
// r34：修 R5.3 恢复「先清空后导入」两段事务——db 新增 replaceAll，清空与写回同一事务，失败整体回滚。
// r35：修恢复/清空后计划板块不刷新——plan.js 只听 app-tab-changed，boot() 的 _loaded 旗标让页面攥着替换前的数组；补 gs-data-changed 监听重读。
// r36：修云同步失败原因不可读——webdav 错误统一带 status/code，cloud-sync 分档显示（凭据/权限/路径/服务端/超时/网络）并留最近一次失败。
// r37：修「上次失败」记录在成功后就被抹掉——上传/下载成功不再清记录，只由下一次失败覆盖。
// r38：新增本机错误日志环（R4）——全局兜底 error / unhandledrejection，设置「关于」可查看与清空。
// 0.4.0 正式版：CACHE_NAME 前缀随 APP_VERSION 升到 0.4.0；同版本内的代码改动递增 r 序号以换缓存键。
const CACHE_NAME = 'guitar-shell-v' + APP_VERSION + '-r38';

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './css/layout.css',
  './js/main.js',
  './js/services/storage/db.js',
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
  './js/components/plan.js',
  './js/components/app-dialog.js',
  './js/components/metronome.js',
  './js/components/sheet-reader.js',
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








