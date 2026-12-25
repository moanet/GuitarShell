import { dbService } from '../services/storage/db.js';
import { audioEngine } from '../services/audio/audio.js';
import { wakeLock } from '../services/app/wakelock.js';
import { matchPinyin } from '../lib/pinyin.js';
import { hashBlob } from '../services/score/file-hash.js';
import { findDuplicateScore } from '../services/score/score-dedup.js';
import { themeColor, onThemeChange, drawDialArc } from '../services/app/theme.js';
import { BUILD_STAMP } from '../services/app/version.js';
import { showConfirm, showAlert } from './app-dialog.js';
import { registerLayer, bindBackdrop } from '../services/ui/ui-layer.js';
import { parseTagInput, uniqueTags, toggleTag, hasTag, applyTagChanges, collectTagStats } from '../services/score/tag-utils.js';
import { splitPdfPages } from '../services/score/pdf-split.js';
import { isNativeGalleryAvailable, pickGalleryImages, takeGalleryFiles } from '../services/app/gallery-picker.js';
import { ensureCoverForScore } from '../services/storage/cover-cache.js';
import { detectScoreFormat, formatDisplay, formatIcon, isPdfBlob, SCORE_FORMAT, isGpLiteScore, isGpScore, gpLiteFormat, fileExtension, textFormatLabel } from '../services/score/score-format.js';
import { sniffScoreText, withScoreExtension } from '../services/score/score-text-sniff.js';
import { parseTextScore, readTextBlob } from '../services/score/text-score.js';
import { inspectGpFile } from '../services/score/gp-import.js';
import { icon } from '../services/ui/icons.js';
import { adoptBase } from '../ui/base-sheet.js';

let pdfjsLib = null;

// 名称 / 标签直接进了 innerHTML，恢复或云下载的备份可能来自他人，必须转义
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

// 书架排序偏好（跨启动持久化；GP-lite 整页往返另用 sessionStorage 快照恢复滚动 / 搜索 / 标签）
const SHELF_SORT_KEY = 'gs_shelf_sort';
const SHELF_SORT_MODES = ['newest', 'oldest', 'name', 'recent'];
function readShelfSortPref() {
  try {
    const saved = localStorage.getItem(SHELF_SORT_KEY);
    return SHELF_SORT_MODES.includes(saved) ? saved : 'newest';
  } catch (err) { return 'newest'; } // 隐私模式 / file:// 存储不可用：默认最新添加
}
function writeShelfSortPref(mode) {
  try { localStorage.setItem(SHELF_SORT_KEY, mode); } catch (err) { /* 静默降级 */ }
}

// 书架显示布局偏好（纯本地 UI 状态，不进备份；GP-lite 整页跳转后 localStorage 仍保留，无需会话快照）
const SHELF_VIEW_KEY = 'gs_shelf_view';
const SHELF_VIEW_MODES = ['card', 'list', 'grid-sm'];
function readShelfViewPref() {
  try {
    const saved = localStorage.getItem(SHELF_VIEW_KEY);
    return SHELF_VIEW_MODES.includes(saved) ? saved : 'card';
  } catch (err) { return 'card'; } // 隐私模式 / file:// 存储不可用：默认卡片
}
function writeShelfViewPref(mode) {
  try { localStorage.setItem(SHELF_VIEW_KEY, mode); } catch (err) { /* 静默降级 */ }
}
// grid-sm 封面角标用的短格式标签（完整描述仍走 formatDisplay）
function formatBadge(format, name = '') {
  if (format === SCORE_FORMAT.PDF) return 'PDF';
  if (format === SCORE_FORMAT.IMAGE) return 'IMG';
  if (format === SCORE_FORMAT.GP) return fileExtension(name).toLowerCase() === 'gpx' ? 'GPX' : 'GP';
  if (format === SCORE_FORMAT.TEXT) return textFormatLabel(name);
  const ext = fileExtension(name);
  return ext ? ext.slice(0, 4).toUpperCase() : 'FILE';
}

// T-05：卡片标题剥掉扩展名（后缀由 meta 行的 formatDisplay 承担），避免 .pdf/.gpx 被拆到第二行。
// 只剥已知看起来像扩展名的尾段，原名仍保留在 title 属性里可悬停查看。
function scoreTitleOf(name = '') {
  const raw = String(name || '');
  const ext = fileExtension(raw);
  if (!ext) return raw;
  const suffix = `.${ext}`;
  if (raw.length <= suffix.length) return raw;
  return raw.toLowerCase().endsWith(suffix) ? raw.slice(0, -suffix.length) : raw;
}

const readerCSS = `
  /* D1：:host 的 user-select/touch-callout/tap-highlight/字体/color/box-sizing 与表单元素选择恢复由 base-sheet 基线提供；
     主阅读宿主保留 --bg0 底与 flex 纵向/overflow/定位布局（D1 主 Tab 四组件保留 bg0，不设全局 line-height/background 之外的重复） */
  :host { display: flex; flex-direction: column; height: 100%; width: 100%; background: var(--bg0); overflow: hidden; position: relative; }
  :host(.reader-fullscreen) {
    position: fixed; inset: 0; z-index: 1000;
    width: 100vw; height: 100vh; height: 100dvh;
    background: var(--bg0); /* UI-6：全屏阅读 host 与标题栏/内容区统一 --bg0，消除底色分界 */
  }
  :host(.reader-fullscreen) .toolbar { display: flex; }
  :host(.reader-fullscreen) .content-container {
    padding-bottom: calc(20px + env(safe-area-inset-bottom, 0px));
  }
  :host(.reader-fullscreen.single-page-fullscreen) .content-container {
    min-height: 100%;
    justify-content: center;
  }
  :host(.reader-fullscreen.single-page-fullscreen) .page-box { margin-bottom: 0; }
  /* D6/D1：全局 button,label,input,select 的 outline!important 裸删（焦点环交基线 button:focus-visible 与下方类级规则）；
     :host,* 的 tap-highlight!important 裸删，tap-highlight 由基线 :host 统一 transparent 并继承到各元素 */
  
  /* UI-3：标题栏对齐 GP-lite 播放页顶栏（UI-2 定稿）——纯 --bg0 底、无下边框，
     UI-6：阅读内容区 .viewer 与全屏 host 同步由 --viewer 改为 --bg0，标题栏与页面底色统一；内容层次改由 PDF/图片纸张 + 投影、txt/md 章节高亮与分隔线承担。 */
  .toolbar { display: none; gap: 4px; padding: 1px 12px; background: var(--bg0); border-bottom: 0; align-items: center; z-index: 10; flex-wrap: nowrap; min-height: var(--ctl-h-sub); box-sizing: border-box; width: 100%; max-width: 1200px; margin: 0 auto; }
  :host(.reading) .toolbar { display: flex; }
  /* base-override: 顶栏工具钮视觉 40（::after inset -2 0 已把热区补到 44），档位无 40 */
  .tool-btn {
    position: relative; flex: 1 1 0; min-width: 0; height: 40px; padding: 0 2px; box-sizing: border-box;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
    border: 1px solid var(--line-strong); border-radius: var(--r-icon);
    background: var(--surface-raised); color: var(--txt); box-shadow: none;
    font-family: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent;
  }
  .tool-btn::after { content: ''; position: absolute; inset: -2px 0; border-radius: inherit; }
  .tool-btn:active { background: var(--surface-hover); border-color: var(--line-warm); }
  .tool-btn:disabled { opacity: .38; cursor: default; }
  .tool-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; } /* D6：环色统一 accent 实色、offset 1→2 */
  .tool-btn .ti { width: 18px; height: 18px; display: grid; place-items: center; flex: none; position: relative; pointer-events: none; }
  .tool-btn .ti svg { display: block; width: 18px; height: 18px; }
  .tool-btn .tl { pointer-events: none; }
  .tool-badge {
    position: absolute; top: -6px; right: -8px; min-width: 14px; height: 14px; padding: 0 3px;
    box-sizing: border-box; border-radius: 7px; background: var(--primary); color: var(--on-primary);
    font-size: var(--fs-micro); font-weight: 700; line-height: 14px; text-align: center;
  }
  .tool-btn .tl { font-size: var(--fs-aux); font-weight: 700; line-height: 1.1; white-space: nowrap; }
  /* UI-3：返回 / 更多等纯图标钮去细框与填充，对齐 GP-lite .icon-btn（透明底、无边框、按下浅底反馈）；
     视觉尺寸保留 40×40，::after 热区仍外扩到约 44。 */
  /* base-override: 图标钮同 40 视觉 + ::after 热区 44，档位无 40 */
  .tool-btn.icon-only { flex: 0 0 40px; width: 40px; min-width: 40px; height: 40px; padding: 0; border: 0; background: transparent; border-radius: var(--r-icon); }
  .tool-btn.icon-only:active { background: var(--surface-hover); border-color: transparent; }
  .reader-title {
    flex: 1 1 auto; min-width: 0; padding: 0 2px;
    font-size: var(--fs-sub); font-weight: 700; line-height: 1.2;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    text-align: left;
  }
  .reader-more {
    position: absolute; top: calc(44px + 6px); right: 12px; z-index: 30;
    width: min(220px, calc(100vw - 24px)); padding: 6px; box-sizing: border-box;
    display: flex; flex-direction: column; gap: 2px;
    border: 1px solid var(--line); border-radius: var(--r-list);
    background: var(--surface-raised); box-shadow: var(--shadow-popover);
  }
  .reader-more[hidden] { display: none; }
  /* base-override: 更多菜单行 42 高 / r9 为弹层密集写法（档位无 42），D① 保留观感 */
  .reader-more .tool-btn {
    flex: none; width: 100%; height: 42px; padding: 0 10px;
    flex-direction: row; justify-content: flex-start; gap: 10px;
    border: 0; border-radius: 9px; box-shadow: none;
  }
  .reader-more .tool-btn .tl { font-size: 13px; }

  /* 0.3.5 E 批：与头部同色连成顶栏；收紧上下内边距与行距，把高度让给谱卡列表。
     配色专项任务3（口径8③）：filter-bar 背景由 surface-deep 改平为 --bg0，与 logo 栏/页面宿主同色，
     不再靠通栏色块分层；搜索框/排序钮改加 --line-strong 描边，靠控件填充 + 描边识别。 */
  .filter-bar { display: flex; flex-direction: column; gap: 6px; padding: 8px 12px 10px; background: var(--bg0); margin: 0 auto; box-sizing: border-box; width: 100%; }
  .search-row { display: flex; gap: 8px; align-items: center; }
  .import-btn {
    flex: 0 0 36px; width: 36px; height: var(--ctl-h-row); padding: 0; border-radius: var(--r-chip);
    border: 0;
    background: var(--primary); color: var(--on-primary);
    font-family: inherit; cursor: pointer; display: grid; place-items: center;
    box-shadow: 0 3px 10px rgba(var(--primary-rgb),.16); position: relative;
  }
  .import-folder {
    flex: 0 0 36px; width: 36px; height: var(--ctl-h-row); padding: 0; border-radius: var(--r-chip);
    border: 1px solid var(--line-warm); background: var(--surface-raised); color: var(--accent-text);
    font-family: inherit; cursor: pointer; display: grid; place-items: center; position: relative;
  }
  .import-btn::after, .import-folder::after { content: ''; position: absolute; inset: -4px; border-radius: var(--r-input); }
  @media (max-width: 640px) { .import-folder { display: none; } }
  /* 配色专项任务3（口径8③）：搜索框默认加 --line-strong 描边（深/浅统一），聚焦显 primary 边；保留 1px 边占位避免抖动 */
  .search-inp { flex: 1; min-width: 0; box-sizing: border-box; height: var(--ctl-h-sub); padding: 0 12px; border-radius: var(--r-input); border: 1px solid var(--line-strong); background: var(--surface-raised); color: var(--txt); font-size: var(--fs-sub); }
  .search-inp:focus { border-color: var(--primary); }
  .sort-wrap { flex: 0 0 92px; width: 92px; min-width: 0; max-width: 92px; position: relative; }
  .sort-btn {
    width: 100%; height: var(--ctl-h-sub); padding: 0 8px; box-sizing: border-box;
    /* 配色专项任务3（口径8③）：排序钮默认加 --line-strong 描边（深/浅统一），展开时由 [aria-expanded] 显 primary 边 */
    border-radius: var(--r-input); border: 1px solid var(--line-strong); background: var(--surface-raised);
    color: var(--txt); font-size: var(--fs-sub); font-family: inherit; cursor: pointer;
    display: flex; align-items: center; justify-content: space-between; gap: 4px;
  }
  .sort-btn > span:first-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .sort-btn .sort-caret { display: grid; place-items: center; color: var(--muted); transform: rotate(90deg); flex: none; }
  .sort-btn[aria-expanded="true"] { border-color: var(--primary); }
  .sort-btn:disabled { opacity: .45; cursor: not-allowed; }
  .sort-menu {
    position: absolute; top: calc(100% + 6px); right: 0; z-index: 82;
    width: 148px; padding: 6px; box-sizing: border-box;
    display: flex; flex-direction: column; gap: 2px;
    background: var(--surface-raised); border: 1px solid var(--line-strong); border-radius: var(--r-list);
    box-shadow: 0 14px 32px var(--shadow-color);
  }
  .sort-menu[hidden] { display: none; }
  .sort-opt {
    width: 100%; min-height: var(--ctl-h-sub); padding: 0 10px; border: 0; border-radius: var(--r-input);
    background: transparent; color: var(--txt); font-size: var(--fs-sub); font-family: inherit;
    text-align: left; cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 8px;
    white-space: nowrap;
  }
  .sort-opt.active { background: rgba(var(--primary-rgb), .14); color: var(--heading); font-weight: 700; }
  .sort-check { visibility: hidden; display: inline-flex; align-items: center; color: var(--accent-text); }
  .sort-opt.active .sort-check { visibility: visible; }
  /* T3：排序 / 视图两段菜单——分隔线 + 视图项（视觉与 .sort-opt 一致；class 独立，避免被排序委托捕获） */
  .sort-menu { max-height: 72vh; overflow-y: auto; }
  .sort-sep { height: 1px; margin: 4px 8px; background: var(--line); flex: none; }
  .view-opt {
    width: 100%; min-height: var(--ctl-h-sub); padding: 0 10px; border: 0; border-radius: var(--r-input);
    background: transparent; color: var(--txt); font-size: var(--fs-sub); font-family: inherit;
    text-align: left; cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 8px;
    white-space: nowrap;
  }
  .view-opt.active { background: rgba(var(--primary-rgb), .14); color: var(--heading); font-weight: 700; }
  .view-opt.active .sort-check { visibility: visible; }
  .sort-scrim { position: fixed; inset: 0; z-index: 81; background: transparent; }
  .sort-scrim[hidden] { display: none; }
  @media (max-width: 380px) {
    .search-row { gap: 6px; }
    .search-inp { font-size: var(--fs-sub); padding: 0 10px; }
    .sort-wrap { flex-basis: 88px; width: 88px; max-width: 88px; }
    .sort-btn { font-size: var(--fs-sub); padding: 0 6px; }
  }
  .tag-row { display: flex; gap: 8px; align-items: center; }
  .tag-bar { display: flex; gap: 8px; overflow-x: auto; flex: 1; min-width: 0; align-items: center; padding: 6px 0; }
  .tag-bar::-webkit-scrollbar { display: none; }
  /* 0.4.0 M4：筛选 chip 与练习计划类型标签统一为方块（32 / 圆角 8 / 11px / 0 12），选中一律实心 */
  .tag-chip { position: relative; height: var(--ctl-h-chip); min-height: var(--ctl-h-chip); box-sizing: border-box; padding: 0 12px; border-radius: var(--r-chip); border: 1px solid var(--line-strong); background: var(--surface-raised); font-size: var(--fs-aux); font-weight: 600; cursor: pointer; white-space: nowrap; color: var(--muted); display: inline-flex; align-items: center; }
  .tag-chip.active { background: var(--primary); border-color: transparent; color: var(--on-primary); font-weight: 700; }
  /* F5：视觉 chip 压到 32px，透明伪元素把触控热区上下外扩到约 44px（落在 .tag-bar 的 6px 纵向 padding 内，不被横滑裁剪） */
  .tag-chip::before { content: ''; position: absolute; top: -6px; bottom: -6px; left: 0; right: 0; }
  .tag-bar.disabled { opacity: .4; pointer-events: none; }
  .manage-btn {
    flex: none; min-height: var(--ctl-h-sub); padding: 0 12px; border-radius: var(--r-list); border: 1px solid var(--line-strong);
    background: var(--surface-raised); color: var(--muted); font-family: inherit; font-size: var(--fs-sub);
    font-weight: 700; cursor: pointer; white-space: nowrap; display: inline-flex; align-items: center;
  }
  .manage-btn.active { background: rgba(var(--primary-rgb), .18); border-color: var(--primary); color: var(--accent-text); }
  .search-inp:disabled, .sort-btn:disabled { opacity: .45; cursor: not-allowed; }
  .import-btn:focus-visible, .import-folder:focus-visible, .tag-chip:focus-visible, .manage-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

  .shelf-view { flex: 1; min-height: 0; overflow-y: auto; padding: 12px; display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; align-content: start; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; margin: 0 auto; box-sizing: border-box; width: 100%; }
  @media (max-width: 640px) {
    .shelf-view { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; padding: 12px; }
  }
  @media (max-width: 340px) {
    .shelf-view { grid-template-columns: minmax(0, 1fr); }
  }
  .shelf-view.managing { padding-bottom: 118px; }
  .back-to-top {
    position: absolute; right: calc(16px + env(safe-area-inset-right, 0px)); bottom: calc(18px + env(safe-area-inset-bottom, 0px));
    width: 44px; height: var(--ctl-h-sub); padding: 0; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    background: var(--surface-raised); color: var(--primary);
    border: 1px solid var(--line-strong);
    box-shadow: 0 4px 14px rgba(var(--shadow-rgb), 0.28);
    z-index: 30; cursor: pointer; -webkit-tap-highlight-color: transparent;
    opacity: 0; transform: translateY(10px) scale(0.92); pointer-events: none;
    transition: opacity 0.22s ease, transform 0.22s ease, background 0.15s ease;
  }
  .back-to-top.show { opacity: 1; transform: translateY(0) scale(1); pointer-events: auto; }
  .back-to-top:active { background: var(--surface-active); }
  :host(.reading) .back-to-top { display: none; }
  @media (prefers-reduced-motion: reduce) { .back-to-top { transition: none; } }
  .score-card { box-sizing: border-box; min-height: 148px; background: var(--surface-raised); border: 1px solid var(--line); border-radius: var(--r-list); padding: 12px; cursor: pointer; display: flex; flex-direction: row; align-items: flex-start; gap: 8px; position: relative; transition: 0.2s; overflow: hidden; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
  .score-card:hover { background: var(--surface-hover); border-color: var(--primary); }
  .score-card.selected { border-color: var(--primary); box-shadow: inset 0 0 0 1px var(--primary), 0 0 0 3px rgba(var(--primary-rgb), .12); }
  .score-cover {
    width: 84px; flex: 0 0 84px; aspect-ratio: 3 / 4; border-radius: var(--r-chip); overflow: hidden; position: relative;
    display: grid; place-items: center; background: var(--surface-deep); border: 1px solid var(--line);
  }
  .score-cover img { width: 100%; height: 100%; object-fit: cover; object-position: top center; display: block; }
  .score-cover.has-cover .score-cover-fallback { display: none; }
  .score-cover-fallback { font-size: 26px; line-height: 1; color: var(--muted); }
  .score-icon { font-size: 36px; margin-bottom: 8px; }
  .score-info { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; padding-top: 1px; }
  .score-name { font-size: var(--fs-sub); text-align: left; display: -webkit-box; width: 100%; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.35; margin-top: 0; word-break: normal; overflow-wrap: break-word; }
  .score-meta { font-size: var(--fs-aux); color: var(--muted); text-align: left; margin-top: 4px; width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  @media (min-width: 341px) and (max-width: 380px) {
    .score-cover { width: 72px; flex-basis: 72px; box-sizing: border-box; }
    .score-name { font-size: var(--fs-sub); }
  }

  .tag-badge {
    display: block; margin-top: 7px; z-index: 2; max-width: 100%; box-sizing: border-box;
    padding: 3px 7px; border-radius: var(--r-chip); border: 1px solid var(--line-strong);
    background: var(--surface-sunken); color: var(--txt-soft);
    font-size: var(--fs-micro); line-height: 1.4; font-weight: 700; pointer-events: none;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: center;
  }

  .select-mark {
    position: absolute; top: 7px; left: 7px; z-index: 4; width: 20px; height: 20px;
    border-radius: 50%; border: 1px solid var(--line-strong); background: var(--surface-raised);
    color: var(--on-primary); font-size: var(--fs-row); font-weight: 700; display: none;
    align-items: center; justify-content: center;
  }
  .shelf-view.managing .tag-badge, .shelf-view.managing .card-edit-btn { display: none; }
  .shelf-view.managing .select-mark { display: flex; }
  .score-card.selected .select-mark { background: var(--primary); border-color: var(--primary); }

  .card-tags { display: flex; flex-wrap: wrap; gap: 4px; justify-content: center; margin-top: 8px; }
  .card-tag { font-size: var(--fs-micro); padding: 2px 6px; border-radius: var(--r-chip); background: var(--surface-sunken); color: var(--txt-soft); border: 1px solid var(--line-strong); }

  /* base-override: 角标视觉 22（热区由 ::after inset -11 补到 44），档位无 22、无 12 字号档 */
  .card-edit-btn {
    position: absolute; top: 6px; left: 6px; z-index: 3; width: 22px; height: 22px;
    border-radius: 50%; border: 1px solid rgba(var(--primary-rgb), .32);
    background: rgba(var(--primary-rgb), .16); color: var(--primary);
    font-family: inherit; font-size: var(--fs-row); cursor: pointer; display: flex;
    align-items: center; justify-content: center;
  }
  .card-edit-btn::after { content: ''; position: absolute; inset: -11px; border-radius: 50%; }
  .card-edit-btn:hover { background: rgba(var(--primary-rgb), .26); }
  .card-edit-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

  /* ===== T3 书架显示布局：同一套卡片 DOM，靠容器 data-view 切样式（card 默认 / list 列表 / grid-sm 小图标） ===== */
  .shelf-view[data-view="list"] { grid-template-columns: minmax(0, 1fr); gap: 8px; padding: 10px 12px; }
  .shelf-view[data-view="grid-sm"] { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; padding: 10px; }
  /* 固定高度滚动 grid 在内容溢出时，隐式 auto 行会被压缩（卡片塌陷、内部 overflow:hidden 裁切文字/封面）；
     max-content 强制行高按卡片内容撑开、超出正常滚动。card 视图卡片有 min-height: 148 兜底，不受影响 */
  .shelf-view[data-view="list"], .shelf-view[data-view="grid-sm"] { grid-auto-rows: max-content; }
  /* 新增节点默认隐藏（card 布局不显示），仅在对应视图覆盖为 flex / inline-flex */
  .score-format-icon, .score-format-badge { display: none; }

  /* list：单列紧凑行，左格式小图标 + 标题（首行）/ 格式 + 标签（次行横排），隐藏大封面 */
  .shelf-view[data-view="list"] .score-card { min-height: 0; padding: 8px 10px; gap: 10px; align-items: center; border-radius: var(--r-input); }
  .shelf-view[data-view="list"] .score-cover { display: none; }
  .shelf-view[data-view="list"] .score-format-icon {
    display: flex; flex: 0 0 32px; width: 32px; height: var(--ctl-h-chip); border-radius: var(--r-chip);
    align-items: center; justify-content: center;
    background: var(--surface-deep); border: 1px solid var(--line); color: var(--primary);
  }
  .shelf-view[data-view="list"] .score-format-icon svg { width: 17px; height: 17px; display: block; }
  .shelf-view[data-view="list"] .score-info {
    flex-direction: row; flex-wrap: wrap; align-items: center;
    column-gap: 8px; row-gap: 3px; padding-top: 0; padding-right: 30px; min-width: 0;
  }
  /* list 文件名独占首行、固定单行省略（不横滑、无滚动条）；min-width:0 让 flex 子项可收缩，右侧 30px 由 .score-info padding 避让编辑/多选钮 */
  .shelf-view[data-view="list"] .score-name {
    flex: 1 1 100%; width: 100%; min-width: 0; margin: 0; font-size: var(--fs-sub);
    display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; word-break: normal;
    -webkit-line-clamp: unset; -webkit-box-orient: initial;
  }
  .shelf-view[data-view="list"] .score-meta { width: auto; margin-top: 0; flex: 0 1 auto; min-width: 0; }
  .shelf-view[data-view="list"] .tag-badge { margin-top: 0; flex: 0 0 auto; padding: 2px 7px; }
  /* list 下编辑 / 多选角标移到行右侧垂直居中，避开左侧格式图标（二者互斥显示，共用同一右位） */
  .shelf-view[data-view="list"] .card-edit-btn,
  .shelf-view[data-view="list"] .select-mark { top: 50%; left: auto; right: 8px; transform: translateY(-50%); }
  .shelf-view[data-view="list"] .select-mark { right: 9px; }

  /* grid-sm：统一 3 列纵向小卡，封面在上、标题在下，隐藏格式 / 标签，格式以封面右上角标呈现 */
  .shelf-view[data-view="grid-sm"] .score-card { flex-direction: column; align-items: stretch; gap: 6px; min-height: 0; padding: 8px; border-radius: var(--r-input); }
  .shelf-view[data-view="grid-sm"] .score-cover { width: 100%; flex: 0 0 auto; aspect-ratio: 1 / 1; border-radius: 7px; }
  .shelf-view[data-view="grid-sm"] .score-format-icon { display: none; }
  .shelf-view[data-view="grid-sm"] .score-info { padding-top: 0; align-items: center; text-align: center; }
  /* 小图标卡封面 1:1 方形，标题固定单行省略、居中（不横滑、无滚动条） */
  .shelf-view[data-view="grid-sm"] .score-name {
    width: 100%; min-width: 0; margin: 0; font-size: var(--fs-row); line-height: 1.3; text-align: center;
    display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; word-break: normal;
    -webkit-line-clamp: unset; -webkit-box-orient: initial;
  }
  .shelf-view[data-view="grid-sm"] .score-meta,
  .shelf-view[data-view="grid-sm"] .tag-badge { display: none; }
  .shelf-view[data-view="grid-sm"] .score-format-badge {
    display: inline-flex; position: absolute; top: 5px; right: 5px; z-index: 3;
    align-items: center; justify-content: center;
    min-width: 28px; height: 17px; padding: 0 6px; border-radius: 5px;
    background: rgba(var(--primary-rgb), .92); color: var(--on-primary);
    font-size: var(--fs-micro); font-weight: 700; letter-spacing: .02em; line-height: 1;
  }

  .batch-bar {
    position: absolute; left: 0; right: 0; bottom: 0; z-index: 160; display: none;
    flex-direction: column; gap: 8px; padding: 10px 12px calc(10px + env(safe-area-inset-bottom, 0px));
    background: var(--surface-raised); border-top: 1px solid var(--line-warm);
    box-shadow: 0 -8px 24px rgba(var(--shadow-rgb), .28);
  }
  .batch-bar.show { display: flex; }
  .batch-line { display: flex; align-items: center; gap: 8px; }
  .batch-count { flex: 1; min-width: 0; font-size: var(--fs-sub); font-weight: 700; color: var(--accent-text); }
  .batch-btn {
    min-height: var(--ctl-h-sub); padding: 0 12px; border-radius: var(--r-list); border: 1px solid var(--line-strong);
    background: var(--surface-deep); color: var(--txt); font-family: inherit; font-size: var(--fs-sub);
    font-weight: 700; cursor: pointer; display: inline-flex; align-items: center;
  }
  .batch-btn.ghost { border-color: transparent; background: transparent; color: var(--muted); padding: 0 6px; }
  .batch-btn.tag { border-color: var(--primary); color: var(--accent-text); background: rgba(var(--primary-rgb), .12); }
  .batch-btn.delete { border-color: rgba(var(--danger-rgb), .5); color: var(--danger); background: rgba(var(--danger-rgb), .10); }
  .batch-btn:disabled { opacity: .4; cursor: not-allowed; }
  .batch-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

  .viewer { flex: 1; overflow: auto; position: relative; background: var(--bg0); cursor: grab; -webkit-overflow-scrolling: touch; touch-action: pan-x pan-y; display: none; }
  .viewer:active { cursor: grabbing; }
  .content-container { display: flex; flex-direction: column; align-items: center; width: 100%; max-width: 1200px; margin: 0 auto; padding: 20px 0; box-sizing: border-box; }
  .page-box { width: 100%; margin-bottom: 15px; background: var(--surface-deep); box-shadow: 0 4px 12px rgba(var(--shadow-rgb),0.5); display: flex; justify-content: center; align-items: center; overflow: hidden; position: relative; }
  .page-box::after { content: '加载中...'; color: var(--muted); font-size: var(--fs-row); position: absolute; }
  .page-box.loaded::after { display: none; }
  .content-container img, .content-container canvas { display: block; width: 100%; height: auto; max-width: none; user-select: none; -webkit-user-drag: none; }

  .empty-tip { text-align: center; color: var(--muted); margin-top: 50px; grid-column: 1 / -1; }
  .empty-state {
    grid-column: 1 / -1; min-height: 380px; box-sizing: border-box;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    text-align: center; padding: 48px 20px 36px; gap: 12px;
  }
  .empty-mark {
    width: 64px; height: 64px; border-radius: var(--r-float);
    display: grid; place-items: center; font-size: 30px;
    color: var(--accent-text); background: rgba(var(--primary-rgb), 0.12);
    border: 1px solid var(--line-warm);
  }
  .empty-title { margin: 0; color: var(--heading); font-size: 20px; font-weight: 700; letter-spacing: .3px; }
  .empty-desc { margin: 0; max-width: 300px; color: var(--muted); font-size: var(--fs-sub); line-height: 1.7; }
  .empty-actions { width: min(260px, 100%); margin-top: 6px; display: flex; flex-direction: column; gap: 8px; }
  .empty-action {
    width: 100%; min-height: var(--ctl-h-sub); box-sizing: border-box; padding: 0 16px; border-radius: var(--r-list);
    font-family: inherit; font-size: var(--fs-sub); font-weight: 700; cursor: pointer;
    display: inline-flex; align-items: center; justify-content: center;
  }
  .empty-action.primary {
    min-height: var(--ctl-h-main); border-radius: var(--r-card); font-size: var(--fs-main);
    color: var(--on-primary); border: 0;
    background: var(--primary);
    box-shadow: 0 6px 16px rgba(var(--primary-rgb),.18);
  }
  .empty-action.secondary {
    color: var(--accent-text); border: 1px solid var(--line-warm); background: transparent;
  }
  .empty-action.secondary:hover { background: rgba(var(--primary-rgb), 0.10); }
  .empty-action:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .zoom-controls { position: absolute; bottom: calc(30px + env(safe-area-inset-bottom, 0px)); right: calc(20px + env(safe-area-inset-right, 0px)); display: none; flex-direction: column; gap: 8px; z-index: 20; transition: opacity 0.25s ease; }
  .zoom-controls.faded { opacity: 0.15; }
  /* base-override: 缩放钮字号 24 为图标尺寸，档位无对应；44 高与圆角已引 --ctl-h-sub / 50% */
  .zoom-btn { width: 44px; height: var(--ctl-h-sub); border-radius: 50%; background: rgba(var(--bg1-rgb), 0.92); border: 1px solid var(--line-warm); color: var(--accent-text); font-size: 24px; cursor: pointer; display: flex; align-items: center; justify-content: center; padding: 0; line-height: 0; }
  .zoom-btn svg { display: block; }
  /* base-override: 图标类字号（24 / 18）为图标尺寸而非控件字号，档位无对应 */
  .zoom-btn.lock-btn { font-size: 18px; }

  /* 文本谱：等宽、保留空格，当前行轻高亮 */
  .text-sheet {
    width: min(900px, 100%); margin: 0 auto; box-sizing: border-box;
    padding: 18px clamp(14px, 4vw, 34px) 46vh;
    font-family: "SFMono-Regular", "Cascadia Mono", "Noto Sans Mono CJK SC", "Sarasa Mono SC", ui-monospace, monospace;
    font-size: calc(var(--text-scale, 1) * 15px); line-height: 1.85; color: var(--txt);
    tab-size: 4; word-break: break-word;
  }
  .text-head { margin: 0 0 18px; padding: 0 0 14px; border-bottom: 1px solid var(--line-warm); }
  .text-title { margin: 0; font-size: calc(var(--text-scale, 1) * 22px); line-height: 1.35; color: var(--txt); letter-spacing: .2px; }
  .text-sub { margin: 5px 0 0; font-size: calc(var(--text-scale, 1) * var(--fs-row)); color: var(--muted); line-height: 1.5; }
  .text-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
  .text-tag { padding: 2px 8px; border-radius: var(--r-chip); border: 1px solid rgba(var(--primary-rgb), .3); background: rgba(var(--primary-rgb), .1); color: var(--accent-text); font-size: calc(var(--text-scale, 1) * var(--fs-aux)); line-height: 1.5; }
  .text-block { white-space: pre-wrap; overflow-wrap: anywhere; padding: 1px 8px; margin: 0 -8px; border-left: 2px solid transparent; border-radius: 4px; }
  .text-block.empty { min-height: 1em; }
  .text-block.section { margin-top: 18px; margin-bottom: 7px; padding: 3px 10px; border-left: 3px solid var(--primary); background: rgba(var(--primary-rgb), .08); color: var(--accent-text); font-weight: 700; letter-spacing: .3px; }
  .text-block.chord { color: var(--accent-text); font-weight: 700; letter-spacing: .3px; }
  .text-block.note { color: var(--muted); font-style: italic; }
  .text-block.divider { height: 1px; min-height: 1px; margin: 16px 0; padding: 0; background: var(--line-warm); }
  .text-block.current { background: rgba(var(--primary-rgb), .13); border-left-color: var(--primary); color: var(--txt); }
  .text-block.section.current { background: rgba(var(--primary-rgb), .17); }
  .chord-token { color: var(--accent-text); font-weight: 700; }

  /* 禅定模式：透明阅读锁，不压暗谱面，只收起阅读控件 */
  .zen-lock {
    position: absolute; inset: 0; z-index: 340; display: none;
    background: transparent; pointer-events: none;
    -webkit-user-select: none; user-select: none;
  }
  .zen-lock.show { display: block; }
  :host(.reader-fullscreen) .zen-lock { position: fixed; }
  :host(.zen-active) .viewer { overflow: hidden; touch-action: none; }
  :host(.zen-active) .zoom-controls,
  :host(.zen-active) .mini-metronome {
    opacity: 0 !important; visibility: hidden; pointer-events: none;
  }
  :host(.zen-active) .nav-zone,
  :host(.zen-active) #progressBanner { display: none !important; }
  .zen-panel {
    position: absolute; left: 50%; bottom: calc(28px + env(safe-area-inset-bottom, 0px));
    transform: translate(-50%, 8px); z-index: 1;
    display: flex; flex-direction: column; align-items: center; gap: 6px;
    max-width: calc(100% - 32px); box-sizing: border-box;
    padding: 8px 12px 10px; border-radius: var(--r-card);
    background: rgba(var(--bg1-rgb), .78); border: 1px solid var(--line-warm);
    box-shadow: 0 8px 24px rgba(var(--shadow-rgb), .22);
    backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
    opacity: 0; pointer-events: none; transition: opacity .18s ease, transform .18s ease;
  }
  .zen-lock.revealed .zen-panel { opacity: 1; transform: translate(-50%, 0); pointer-events: auto; }
  .zen-title { font-size: var(--fs-aux); font-weight: 700; letter-spacing: 1.5px; color: var(--muted); }
  .zen-unlock {
    min-width: 142px; height: 42px; padding: 0 18px; border-radius: var(--r-pill);
    border: 1px solid var(--line-warm); background: rgba(var(--bg1-rgb), .9);
    color: var(--accent-text); font-family: inherit; font-size: 13px; font-weight: 700;
    line-height: 1.2; white-space: nowrap; cursor: pointer; position: relative;
    overflow: hidden; touch-action: none; -webkit-tap-highlight-color: transparent;
  }
  .zen-unlock:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; } /* D6：offset 3→2，环色统一 accent */
  .zen-unlock .zen-progress {
    position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: var(--primary);
    transform: scaleX(0); transform-origin: left center; opacity: .9;
  }
  .zen-unlock.holding .zen-progress { transform: scaleX(1); transition: transform 1s linear; }

  .mini-metronome { position: absolute; bottom: 30px; left: 20px; display: none; flex-direction: column; align-items: center; z-index: 20; }
  .mm-panel { background: rgba(var(--bg1-rgb), 0.95); backdrop-filter: blur(8px); border: 1px solid var(--line-warm); border-radius: var(--r-card); padding: 10px; display: flex; flex-direction: column; align-items: center; gap: 8px; transition: all 0.3s ease; }
  .mm-main-row { display: flex; align-items: center; gap: 12px; }
  .mm-btn { position: relative; background: var(--primary); color: var(--on-primary); border: 0; width: 36px; height: var(--ctl-h-row); border-radius: 50%; font-size: var(--fs-main); font-weight: bold; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(var(--primary-rgb),.22); }
  .mm-btn::after { content: ''; position: absolute; inset: -4px; border-radius: inherit; }
  .card-edit-btn::after { content: ''; position: absolute; inset: -11px; border-radius: 50%; }
  .mm-btn.playing { background: var(--danger); color: var(--on-danger); box-shadow: 0 4px 12px rgba(var(--danger-rgb),.2); }
  .mm-bpm-display { font-size: 20px; font-weight: bold; color: var(--txt); cursor: pointer; min-width: 50px; text-align: center; }
  .mm-bpm-display::after { content: ' BPM'; font-size: var(--fs-micro); color: var(--muted); font-weight: normal; }
  .mm-advanced-area { display: none; flex-direction: column; align-items: center; gap: 8px; width: 100%; border-top: 1px solid var(--line-strong); padding-top: 10px; }
  .mini-metronome.advanced .mm-advanced-area { display: flex; }
  .mm-knob-wrap { width: 120px; height: 120px; position: relative; display: flex; align-items: center; justify-content: center; }
  .mm-knob-wrap canvas { position: absolute; top: 0; left: 0; touch-action: none; cursor: grab; }
  .mm-adv-controls { display: flex; align-items: center; gap: 16px; }
  /* base-override: 迷你播放器步进钮字号 20 为图标尺寸，档位无对应；32 高已引 --ctl-h-chip */
  .mm-step { position: relative; background: var(--surface-raised); color: var(--txt); border: 1px solid var(--line-strong); width: 32px; height: var(--ctl-h-chip); border-radius: var(--r-input); font-size: 20px; cursor: pointer; display: grid; place-items: center; }
  .mm-step::after { content: ''; position: absolute; inset: -6px; border-radius: inherit; }

  /* T1：mini 快速拍号按钮——紧凑视觉，::after 外扩热区到 ≥44px（对齐 .mm-step），不撑高 main-row */
  .mm-timesig { position: relative; flex: none; min-width: 40px; height: 30px; padding: 0 8px; box-sizing: border-box; border-radius: 9px; border: 1px solid var(--line-strong); background: var(--surface-raised); color: var(--txt); font-size: 13px; font-weight: 700; font-family: inherit; line-height: 1; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
  .mm-timesig::after { content: ''; position: absolute; inset: -7px; border-radius: inherit; }
  .mm-timesig[aria-expanded="true"] { border-color: var(--primary); color: var(--accent-text); }
  /* T1 真机反馈：拍号按钮移入展开区（±BPM 下方单独一行），与微调行留出间距、避免热区相叠 */
  .mm-advanced-area .mm-timesig { margin-top: 2px; }
  /* 弹层挂 :host 直属（突破 .mini-metronome 的 z-index:20 层叠上下文）：scrim 覆盖整个 reader host，菜单由 JS 按按钮位置向上弹出 */
  .mm-ts-scrim { position: absolute; inset: 0; z-index: 81; background: transparent; }
  .mm-ts-scrim[hidden] { display: none; }
  .mm-ts-menu { position: absolute; z-index: 82; width: 132px; padding: 6px; box-sizing: border-box; display: flex; flex-direction: column; gap: 2px; background: var(--surface-raised); border: 1px solid var(--line-strong); border-radius: var(--r-list); box-shadow: 0 14px 32px var(--shadow-color); }
  .mm-ts-menu[hidden] { display: none; }
  .mm-ts-opt { width: 100%; min-height: var(--ctl-h-sub); padding: 0 10px; box-sizing: border-box; border: 0; border-radius: var(--r-input); background: transparent; color: var(--txt); font-size: var(--fs-sub); font-family: inherit; text-align: left; cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 8px; white-space: nowrap; }
  .mm-ts-opt.active { background: rgba(var(--primary-rgb), .14); color: var(--heading); font-weight: 700; }
  .mm-ts-check { visibility: hidden; display: inline-flex; align-items: center; color: var(--accent-text); }
  .mm-ts-opt.active .mm-ts-check { visibility: visible; }

  .loading { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(var(--shadow-rgb),0.7); color: var(--primary); font-size: var(--fs-main); z-index: 300; display: none; }
  .loading.show { display: flex; }
  .toast { position: absolute; left: 50%; bottom: 100px; transform: translate(-50%, 10px); width: max-content; max-width: calc(100% - 40px); box-sizing: border-box; text-align: center; background: rgba(var(--accent-rgb), 0.92); color: var(--on-accent); padding: 10px 20px; border-radius: var(--r-list); font-size: var(--fs-sub); font-weight: 700; z-index: 400; opacity: 0; pointer-events: none; transition: 0.3s; }
  .toast.show { opacity: 1; transform: translate(-50%, 0); }

  /* base-override: 类名非基线 .mask，就地统一 var(--mask)+blur2（D4-2，原 shadow-rgb .6 无 blur），保留定位/显隐/对齐 */
  .action-sheet-mask, .modal-mask { position: absolute; inset: 0; background: var(--mask); -webkit-backdrop-filter: blur(2px); backdrop-filter: blur(2px); display: none; align-items: flex-end; z-index: 200; }
  .action-sheet-mask.show, .modal-mask.show { display: flex; }
  .action-sheet { width: 100%; max-height: 80vh; box-sizing: border-box; overflow-y: auto; -webkit-overflow-scrolling: touch; background: var(--surface-raised); border-radius: var(--r-float) var(--r-float) 0 0; padding: 20px 20px calc(20px + env(safe-area-inset-bottom, 0px)); /* D4：底部动作表顶部圆角 16→18 */ display: flex; flex-direction: column; gap: 12px; transform: translateY(100%); transition: transform 0.2s; }
  .action-sheet-mask.show .action-sheet { transform: translateY(0); }
  .action-sheet .action-btn { display: flex; align-items: center; gap: 12px; justify-content: center; width: 100%; box-sizing: border-box; background: var(--surface-hover); color: var(--txt); border: none; padding: 16px; border-radius: var(--r-input); font-size: var(--fs-main); cursor: pointer; }
  .action-sheet .action-btn.cancel { background: transparent; color: var(--muted); }

  .modal-mask { align-items: flex-start; justify-content: center; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: max(20px, env(safe-area-inset-top, 0px)) 20px calc(20px + env(safe-area-inset-bottom, 0px)); }
  .modal-box { box-sizing: border-box; max-height: 100%; overflow-y: auto; -webkit-overflow-scrolling: touch; margin: auto 0; background: var(--surface-raised); border: 1px solid var(--line); border-radius: var(--r-float); padding: 20px; width: 100%; max-width: 360px; /* D4：居中模态圆角 16→18 */ display: flex; flex-direction: column; gap: 16px; }
  .modal-box h3 { margin: 0; text-align: center; color: var(--accent-text); font-size: var(--fs-main); } /* D4：对话框标题 18→16（规范：16 留给对话框标题，18 仅品牌名） */
  .modal-field { display: flex; flex-direction: column; gap: 6px; }
  .modal-field label { font-size: var(--fs-row); color: var(--muted); }
  /* base-override: D2-3 模态内嵌输入——圆角 8→10、删 outline:none，聚焦边框 primary 由基线 :focus 提供（文本输入不叠 outline 外环，D2-1）；
     surface-deep 内嵌底为 D2 允许的私有背景覆盖（裁决 L99/L115）；提升为 input.modal-inp 平级压过基线 input[type=text/number]，
     并显式保留 padding12/自然高/normal 行高，抵消基线注入的 pad10-12/min-h44/line-height1.4，除圆角外几何零回归 */
  input.modal-inp { padding: 12px; border-radius: var(--r-input); border: 1px solid var(--line-strong); background: var(--surface-deep); color: var(--txt); font-size: var(--fs-sub); min-height: auto; line-height: normal; }
  .modal-footer { display: flex; gap: 10px; margin-top: 8px; }
  .modal-btn { flex: 1; padding: 12px; border-radius: var(--r-chip); border: none; font-size: var(--fs-sub); font-weight: bold; cursor: pointer; }
  .modal-btn.cancel { background: var(--line-strong); color: var(--txt); }
  .modal-btn.confirm { background: var(--primary); color: var(--on-primary); }
  .modal-btn.danger { background: var(--danger); color: var(--on-danger); }

  .tag-box { max-width: 380px; gap: 12px; }
  .tag-hint { font-size: var(--fs-row); color: var(--muted); line-height: 1.5; }
  .quick-tags-label { font-size: var(--fs-aux); color: var(--muted); margin-bottom: -4px; }
  .quick-tags { display: flex; flex-wrap: wrap; gap: 6px; max-height: 116px; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 2px; }
  .quick-tag {
    padding: 4px 8px; border-radius: var(--r-chip); border: 1px solid var(--line-strong);
    background: var(--surface-deep); color: var(--txt-soft); font-family: inherit; font-size: var(--fs-aux);
    cursor: pointer; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .quick-tag small { color: var(--muted); font-size: var(--fs-micro); margin-left: 3px; }
  .quick-tag.active { border-color: var(--primary); background: rgba(var(--primary-rgb), .18); color: var(--accent-text); }
  .quick-tag.empty-hint { border-style: dashed; color: var(--muted); cursor: default; }
  .tag-mode-row { display: flex; gap: 8px; }
  /* base-override: 标签模式钮 r9 / 13px 属弹层密集写法（D① 保留观感，13px 为 13/15 例外） */
  .tag-mode-btn {
    flex: 1; padding: 9px; border-radius: 9px; border: 1px solid var(--line-strong);
    background: var(--surface-deep); color: var(--muted); font-family: inherit; font-size: 13px;
    font-weight: 700; cursor: pointer;
  }
  .tag-mode-btn.active { border-color: var(--primary); color: var(--accent-text); background: rgba(var(--primary-rgb), .16); }
  @media (max-width: 360px) {
    .tag-box { padding: 16px; gap: 10px; }
    .quick-tags { max-height: 88px; }
  }
  
  /* 沉浸式虚化：只降透明度，不禁用指针事件，否则鼠标永远移不上去、无法实体化 */
  .mini-metronome { transition: opacity 0.25s ease; }
  .mini-metronome.faded { opacity: 0.15; cursor: pointer; }

  /* 左右点击翻页热区：内缩安全距离，避免压住滚动条 / 手机边缘返回手势 */
  .nav-zone {
    position: absolute; top: 56px; height: 170px; width: 7%; z-index: 15;
    cursor: pointer; opacity: 0; transition: opacity 0.2s; display: none;
    align-items: center; justify-content: center;
    font-size: 30px; color: rgba(var(--tint-rgb),0.35); font-weight: bold;
    user-select: none; -webkit-user-select: none;
    /* base-override: 透明翻页热区刻意无焦点环（D6），!important 压过基线 button/[tabindex] 环 */
    outline: none !important; -webkit-tap-highlight-color: transparent !important;
  }
  /* base-override: 同上，:focus/:focus-visible/:active 均刻意无环（D6） */
  .nav-zone:focus, .nav-zone:focus-visible, .nav-zone:active { outline: none !important; }
  .nav-zone.show { display: flex; }
  .nav-zone:hover, .nav-zone:active { opacity: 1; background: rgba(var(--shadow-rgb),0.18); }
  .nav-zone.left { left: 20px; }
  .nav-zone.right { right: 26px; }

  /* 阅读进度提示条：独立于滚动容器，避免显示/隐藏时把谱面顶偏 */
  #progressBanner {
    position: absolute; top: 70px; left: 50%; transform: translate(-50%, -6px);
    display: none; align-items: center; gap: 10px;
    z-index: 60; background: rgba(var(--accent-rgb), 0.95); color: var(--on-accent);
    padding: 8px 10px 8px 16px; border-radius: 22px; font-size: 13px; font-weight: bold;
    box-shadow: 0 6px 18px rgba(var(--shadow-rgb),0.45); white-space: nowrap;
    opacity: 0; transition: opacity 0.25s ease, transform 0.25s ease;
  }
  #progressBanner.show { display: flex; opacity: 1; transform: translate(-50%, 0); }
  #progressBanner .pb-text { cursor: pointer; }
  #progressBanner .pb-close {
    position: relative;
    background: rgba(var(--shadow-rgb),0.18); border: none; color: var(--on-accent); width: 22px; height: 22px;
    border-radius: 50%; font-size: 13px; font-weight: bold; cursor: pointer; line-height: 1;
  }
  #progressBanner .pb-close::after { content: ''; position: absolute; inset: -11px; border-radius: 50%; }

  /* 打卡弹窗内的「阅读进度」区 */
  .progress-readout { font-size: 13px; color: var(--accent-text); font-weight: bold; }
  .modal-check-row { display: flex; align-items: center; gap: 8px; font-size: var(--fs-row); color: var(--muted); cursor: pointer; }
  .modal-check-row input[type="checkbox"] { width: 20px; height: 20px; accent-color: var(--primary); cursor: pointer; } /* D2-4：勾选框 16→20 对齐规范 §5.2 */
  .modal-btn:disabled { opacity: 0.6; cursor: not-allowed; }
  .split-note { font-size: var(--fs-row); color: var(--muted); line-height: 1.6; margin: -4px 0 0; }
  .split-page-row { display: flex; gap: 10px; }
  .split-page-row .modal-field { flex: 1; min-width: 0; }
  .split-page-row .modal-inp { width: 100%; box-sizing: border-box; }
  .split-range-hint { font-size: var(--fs-row); color: var(--muted); line-height: 1.5; min-height: 1.5em; }
  .split-range-hint.error { color: var(--danger-text); }
  .split-inherit { font-size: var(--fs-aux); color: var(--muted); line-height: 1.5; word-break: break-word; }
  .split-preview { display: flex; gap: 10px; }
  .split-thumb {
    flex: 1; min-width: 0; padding: 0; border: 1px solid var(--line-warm); border-radius: var(--r-icon);
    background: var(--surface-deep); color: var(--txt); cursor: pointer; overflow: hidden;
    display: flex; flex-direction: column; font-family: inherit; text-align: left;
  }
  .split-thumb:active { border-color: var(--primary); transform: translateY(1px); }
  .split-thumb-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 7px 9px 5px; font-size: var(--fs-aux); color: var(--muted); }
  .split-thumb-page { flex: none; font-size: var(--fs-aux); font-weight: 700; color: var(--accent-text); }
  .split-thumb-canvas { position: relative; display: flex; align-items: center; justify-content: center; aspect-ratio: 3 / 4; overflow: hidden; background: var(--surface-active); }
  .split-thumb-canvas canvas { display: block; width: 100%; height: 100%; object-fit: contain; }
  .split-thumb-canvas canvas[hidden], .split-thumb-empty[hidden] { display: none; }
  .split-thumb-empty { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: 8px; font-size: var(--fs-aux); color: var(--muted); text-align: center; }
  .split-preview-tip { margin-top: -10px; font-size: var(--fs-aux); color: var(--muted); line-height: 1.5; }
  .split-picker-mask { z-index: 220; }
  .split-picker-box { gap: 12px; }
  .split-picker-current {
    padding: 9px 12px; border-radius: 9px; border: 1px solid var(--line-warm);
    background: rgba(var(--primary-rgb), .10); color: var(--accent-text);
    font-family: inherit; font-size: var(--fs-row); font-weight: 700; cursor: pointer;
  }
  .split-picker-grid {
    display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px;
    max-height: min(48vh, 360px); overflow-y: auto; -webkit-overflow-scrolling: touch;
    padding: 2px; overscroll-behavior: contain;
  }
  .split-page-btn {
    padding: 10px 0; border-radius: var(--r-chip); border: 1px solid var(--line);
    background: var(--surface-deep); color: var(--txt); font-family: inherit;
    font-size: var(--fs-row); font-weight: 700; cursor: pointer;
  }
  .split-page-btn.current { border-color: var(--line-strong); color: var(--muted); }
  .split-page-btn.selected { border-color: var(--primary); background: rgba(var(--primary-rgb), .16); color: var(--accent-text); }
  @media (max-width: 360px) {
    .split-page-row, .split-preview { gap: 8px; }
  }

  /* 页级书签面板 */
  /* base-override: 书签底表遮罩 ID 异于基线 .mask，就地统一 var(--mask)+blur2（D4-2，补 S0 漏审：原 shadow-rgb .55 无 blur），保留显隐 */
  #bookmarkMask {
    position: absolute; inset: 0; background: var(--mask); -webkit-backdrop-filter: blur(2px); backdrop-filter: blur(2px);
    display: none; z-index: 80;
  }
  #bookmarkMask.show { display: block; }
  .bm-panel {
    position: absolute; left: 0; right: 0; bottom: 0; max-height: 72%;
    background: var(--surface-deep); border-top: 1px solid var(--line-strong); border-radius: var(--r-float) var(--r-float) 0 0; /* D4：书签底表面板顶部圆角 16→18 */
    display: flex; flex-direction: column; padding: 14px 16px calc(18px + env(safe-area-inset-bottom, 0px));
    box-shadow: 0 -10px 30px rgba(var(--shadow-rgb),.5);
  }
  .bm-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
  .bm-title { font-size: var(--fs-sub); font-weight: bold; color: var(--txt); }
  /* D4-3：文字 × 视觉不变，::after 外扩热区到约 44（原 padding 0 4px 热区约 22×20 偏小） */
  .bm-close { position: relative; background: transparent; border: none; color: var(--muted); font-size: 20px; cursor: pointer; line-height: 1; padding: 0 4px; }
  .bm-close::after { content: ''; position: absolute; inset: -12px; border-radius: 50%; }
  .bm-add {
    width: 100%; padding: 10px; margin-bottom: 10px; border-radius: var(--r-input); cursor: pointer;
    border: 1px solid var(--line-warm); background: rgba(var(--primary-rgb),.12); color: var(--accent-text); font-size: 13px; font-weight: bold;
  }
  .bm-list { overflow-y: auto; display: flex; flex-direction: column; gap: 8px; min-height: 40px; }
  .bm-empty { color: var(--muted); font-size: 13px; text-align: center; padding: 18px 0; }
  .bm-row {
    display: flex; align-items: center; gap: 10px; padding: 10px 12px;
    background: var(--surface-raised); border: 1px solid var(--line); border-radius: var(--r-input); cursor: pointer;
  }
  .bm-row:active { background: var(--surface-active); }
  .bm-page { font-size: var(--fs-sub); font-weight: bold; color: var(--accent-text); flex-shrink: 0; min-width: 58px; }
  .bm-time { flex: 1; min-width: 0; font-size: var(--fs-aux); color: var(--muted); }
  .bm-del {
    background: rgba(var(--danger-rgb), 0.12); color: var(--danger); border: none; border-radius: 6px;
    padding: 5px 9px; font-size: var(--fs-row); cursor: pointer; flex-shrink: 0;
  }
`;

  


const readerHTML = `
  <div class="toolbar" id="readerToolbar">
    <button class="tool-btn icon-only" id="btnBack" type="button" aria-label="返回书架">
      <span class="ti" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg></span>
    </button>
    <span class="reader-title" id="readerTitle"></span>
    <button class="tool-btn icon-only" id="btnMore" type="button" aria-label="更多阅读操作" aria-expanded="false">
      <span class="ti" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg></span>
    </button>
  </div>
  <div class="reader-more" id="readerMore" hidden>
    <button class="tool-btn" id="btnLog" type="button" aria-label="记录本次练习">
      <span class="ti" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></span>
      <span class="tl">打卡</span>
    </button>
    <button class="tool-btn" id="btnGpLite" type="button" style="display:none;" aria-label="用 GP-lite 播放">
      <span class="ti" aria-hidden="true">${icon('play', 18)}</span>
      <span class="tl">GP-lite</span>
    </button>
    <button class="tool-btn" id="btnSavePos" type="button" style="display:none;" aria-label="保存阅读进度">
      <span class="ti" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg></span>
      <span class="tl">存进度</span>
    </button>
    <button class="tool-btn" id="btnBookmarks" type="button" style="display:none;" aria-label="本书书签">
      <span class="ti" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18l-6-4-6 4Z"/></svg><span class="tool-badge" id="bookmarkBadge" hidden></span></span>
      <span class="tl">书签</span>
    </button>
    <button class="tool-btn" id="btnSplit" type="button" style="display:none;" aria-label="拆分 PDF 页段">
      <span class="ti" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.1 8.1 20 20"/><path d="M8.1 15.9 20 4"/></svg></span>
      <span class="tl">拆分</span>
    </button>
  </div>
  
  <input type="file" id="inputSingleFile" accept="image/*,application/pdf,.txt,.md,.markdown,.cho,.chordpro,.gtm,.gp,.gpx,.gp3,.gp4,.gp5,text/plain,text/markdown,application/octet-stream" multiple style="display:none">
  <input type="file" id="inputFolder" webkitdirectory multiple style="display:none">
  <input type="file" id="inputCamera" accept="image/*" capture="environment" style="display:none">
  <input type="file" id="inputGallery" accept="image/*" multiple style="display:none">
  <input type="file" id="inputMobileFile" accept=".pdf,application/pdf,image/*,.txt,.md,.markdown,.cho,.chordpro,.gtm,.gp,.gpx,.gp3,.gp4,.gp5,text/plain,text/markdown,application/octet-stream" multiple style="display:none">

  <div class="filter-bar" id="filterBar">
    <div class="search-row">
      <button class="import-btn" id="btnImportMain" type="button" aria-label="导入乐谱" title="导入乐谱">${icon('import', 18)}</button>
      <button class="import-folder" id="btnFolderMain" type="button" title="导入整个文件夹" aria-label="导入整个文件夹">${icon('folder', 18)}</button>
      <input type="text" id="searchInp" class="search-inp" placeholder="搜谱名 / 标签 / 拼音">
      <div class="sort-wrap">
        <button class="sort-btn" id="sortBtn" type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="sortMenu">
          <span id="sortLabel">最新添加</span><span class="sort-caret">${icon('chevronRight', 11)}</span>
        </button>
        <div class="sort-menu" id="sortMenu" role="listbox" aria-label="排序与视图" hidden>
          <button class="sort-opt active" type="button" role="option" data-sort="newest" aria-selected="true">最新添加<span class="sort-check">${icon('check', 14)}</span></button>
          <button class="sort-opt" type="button" role="option" data-sort="oldest" aria-selected="false">最旧添加<span class="sort-check">${icon('check', 14)}</span></button>
          <button class="sort-opt" type="button" role="option" data-sort="name" aria-selected="false">按名称 A-Z<span class="sort-check">${icon('check', 14)}</span></button>
          <button class="sort-opt" type="button" role="option" data-sort="recent" aria-selected="false">最近阅读<span class="sort-check">${icon('check', 14)}</span></button>
          <div class="sort-sep" role="separator" aria-hidden="true"></div>
          <button class="view-opt active" type="button" role="option" data-view="card" aria-selected="true">卡片<span class="sort-check">${icon('check', 14)}</span></button>
          <button class="view-opt" type="button" role="option" data-view="list" aria-selected="false">列表<span class="sort-check">${icon('check', 14)}</span></button>
          <button class="view-opt" type="button" role="option" data-view="grid-sm" aria-selected="false">小图标<span class="sort-check">${icon('check', 14)}</span></button>
        </div>
        <div class="sort-scrim" id="sortScrim" hidden></div>
      </div>
    </div>
    <div class="tag-row">
      <div class="tag-bar" id="tagBar"></div>
      <button class="manage-btn" id="btnManage" type="button">管理</button>
    </div>
  </div>

  <div class="shelf-view" id="shelfView"></div>

  <button class="back-to-top" id="backToTop" type="button" aria-label="回到顶部" aria-hidden="true" tabindex="-1">${icon('chevronUp', 22)}</button>

  <div class="batch-bar" id="batchBar">
    <div class="batch-line">
      <span class="batch-count" id="batchCount">已选 0 份</span>
      <button class="batch-btn ghost" id="batchSelectAll" type="button">全选</button>
      <button class="batch-btn ghost" id="batchExit" type="button">退出管理</button>
    </div>
    <div class="batch-line">
      <button class="batch-btn tag" id="batchTag" type="button" disabled>打标签</button>
      <button class="batch-btn delete" id="batchDelete" type="button" disabled>删除</button>
    </div>
  </div>

  <div class="viewer" id="viewer">
    <div class="content-container" id="contentContainer"></div>
  </div>

  <!-- 翻页热区：放在滚动容器外，滚动谱面时固定在可视区左右两侧 -->
  <div class="nav-zone left" id="navPrev">${icon('chevronLeft', 22)}</div>
  <div class="nav-zone right" id="navNext">${icon('chevronRight', 22)}</div>

  <!-- 阅读进度提示：放在滚动容器外面，跳转后隐藏也不会导致谱面抖动 -->
  <div id="progressBanner">
    <span class="pb-text" id="pbText"></span>
    <button class="pb-close" id="pbClose" title="从第一页开始">✕</button>
  </div>

  <div class="zoom-controls" id="zoomControls">
    <button class="zoom-btn" id="zoomIn" aria-label="放大">${icon('plus', 20)}</button>
    <button class="zoom-btn" id="zoomOut" aria-label="缩小">${icon('minus', 20)}</button>
    <button class="zoom-btn lock-btn" id="btnZenLock" aria-label="锁定阅读页" title="禅定锁定">${icon('lock', 18)}</button>
  </div>

  <div class="mini-metronome" id="miniMetronome">
    <div class="mm-panel">
      <div class="mm-main-row">
        <button class="mm-btn" id="mmPlay">${icon('play', 16)}</button>
        <div class="mm-bpm-display" id="mmBpmDisplay">120</div>
      </div>
      <div class="mm-advanced-area" id="mmAdvancedArea">
        <div class="mm-knob-wrap" id="mmKnobWrap"><canvas id="mmKnobCanvas"></canvas></div>
        <div class="mm-adv-controls">
          <button class="mm-step" id="mmMinus" type="button" aria-label="降低 1 BPM">${icon('minus', 16)}</button>
          <button class="mm-step" id="mmPlus" type="button" aria-label="升高 1 BPM">${icon('plus', 16)}</button>
        </div>
        <button class="mm-timesig" id="mmTimeSig" type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="mmTimeSigMenu" title="快速设置拍号">4/4</button>
      </div>
    </div>
  </div>

  <div class="mm-ts-scrim" id="mmTsScrim" hidden></div>
  <div class="mm-ts-menu" id="mmTimeSigMenu" role="listbox" aria-label="快速设置拍号" hidden>
    <button class="mm-ts-opt" type="button" role="option" data-ts="2/4" aria-selected="false">2/4<span class="mm-ts-check">${icon('check', 14)}</span></button>
    <button class="mm-ts-opt" type="button" role="option" data-ts="3/4" aria-selected="false">3/4<span class="mm-ts-check">${icon('check', 14)}</span></button>
    <button class="mm-ts-opt" type="button" role="option" data-ts="4/4" aria-selected="true">4/4<span class="mm-ts-check">${icon('check', 14)}</span></button>
    <button class="mm-ts-opt" type="button" role="option" data-ts="6/8" aria-selected="false">6/8<span class="mm-ts-check">${icon('check', 14)}</span></button>
  </div>

  <div class="loading" id="loading">处理中...</div>
  <div class="toast" id="toast"></div>

  <div class="zen-lock" id="zenLock" role="dialog" aria-modal="true" aria-label="禅定模式已锁定">
    <div class="zen-panel" id="zenPanel" aria-hidden="true">
      <span class="zen-title">禅定模式</span>
      <button class="zen-unlock" id="zenUnlock" type="button" aria-label="长按 1 秒解锁">长按 1 秒解锁<span class="zen-progress"></span></button>
    </div>
  </div>

  <div id="bookmarkMask">
    <div class="bm-panel">
      <div class="bm-head">
        <span class="bm-title">${icon('bookmark', 16)} 本书书签</span>
        <button class="bm-close" id="bmClose">×</button>
      </div>
      <button class="bm-add" id="bmAdd">${icon('plus', 14)} 收藏当前页</button>
      <div class="bm-list" id="bmList"></div>
    </div>
  </div>

  <div class="action-sheet-mask" id="actionSheetMask">
    <div class="action-sheet">
      <button class="action-btn" id="btnCamera" type="button">${icon('camera', 18)} 拍照</button>
      <button class="action-btn" id="btnGallery" type="button">${icon('image', 18)} 从相册选择</button>
      <button class="action-btn" id="btnMobileFile" type="button">${icon('folder', 18)} 选择文件</button>
      <button class="action-btn cancel" id="btnCancel">取消</button>
    </div>
  </div>

  <div class="modal-mask" id="logModalMask">
    <div class="modal-box">
      <h3>记录本次练习</h3>
      <div class="modal-field"><label>练习内容</label><input type="text" class="modal-inp" id="logName"></div>
      <div class="modal-field"><label>练习时长 (分钟)</label><input type="number" class="modal-inp" id="logTime" min="1"></div>
      <div class="modal-field"><label>练习 BPM</label><input type="number" class="modal-inp" id="logBpm" min="30" max="250"></div>
      <div class="modal-field">
        <label>${icon('pin', 14)} 阅读位置</label>
        <div class="progress-readout" id="logProgressText">第 1 页</div>
        <label class="modal-check-row"><input type="checkbox" id="logSaveProgress" checked> 把这次的位置存到本曲</label>
      </div>
      <div class="modal-footer">
        <button class="modal-btn cancel" id="logCancel">取消</button>
        <button class="modal-btn confirm" id="logConfirm">保存记录</button>
      </div>
    </div>
  </div>

  <div class="modal-mask" id="editModalMask">
    <div class="modal-box">
      <h3>编辑乐谱信息</h3>
      <div class="modal-field"><label>名称</label><input type="text" class="modal-inp" id="editName"></div>
      <div class="modal-field"><label>标签（逗号分隔，点已有标签快捷填入）</label><input type="text" class="modal-inp" id="editTags" placeholder="如: 流行, 练习曲, 待练"></div>
      <div class="quick-tags-label">已有标签（点击即填入 / 再点取消）</div>
      <div class="quick-tags" id="editQuickList"></div>
      <div class="modal-footer">
        <button class="modal-btn danger" id="editDeleteBtn" style="flex:0 0 60px;">删除</button>
        <button class="modal-btn cancel" id="editCancel">取消</button>
        <button class="modal-btn confirm" id="editConfirm">保存</button>
      </div>
    </div>
  </div>

  <div class="modal-mask" id="tagModalMask">
    <div class="modal-box tag-box">
      <h3 id="tagModalTitle">设置标签</h3>
      <div class="modal-field">
        <label id="tagModalHint">输入标签，用逗号分隔</label>
        <input type="text" class="modal-inp" id="tagModalInput" placeholder="如: 流行, 练习曲, 待练">
      </div>
      <div class="tag-mode-row" id="tagModeRow" style="display:none;">
        <button class="tag-mode-btn active" id="tagModeAdd" type="button">追加标签</button>
        <button class="tag-mode-btn" id="tagModeRemove" type="button">移除标签</button>
      </div>
      <div class="quick-tags-label">已有标签（点击即填入 / 再点取消）</div>
      <div class="quick-tags" id="tagQuickList"></div>
      <div class="modal-footer">
        <button class="modal-btn cancel" id="tagModalCancel">取消</button>
        <button class="modal-btn confirm" id="tagModalSave">保存</button>
      </div>
    </div>
  </div>

  <div class="modal-mask" id="splitModalMask">
    <div class="modal-box split-box">
      <h3>拆分建卡</h3>
      <div class="split-note">从当前 PDF 抽取页段，生成一份独立乐谱卡；原谱保持不变。</div>
      <div class="split-page-row">
        <div class="modal-field">
          <label>起始页</label>
          <input type="number" class="modal-inp" id="splitStart" min="1" step="1">
        </div>
        <div class="modal-field">
          <label>结束页</label>
          <input type="number" class="modal-inp" id="splitEnd" min="1" step="1">
        </div>
      </div>
      <div class="split-preview" id="splitPreview">
        <button class="split-thumb" id="splitPreviewStart" type="button" aria-label="选择起始页">
          <span class="split-thumb-head"><span>起始页</span><span class="split-thumb-page" id="splitPreviewStartPage">P1</span></span>
          <span class="split-thumb-canvas"><canvas id="splitStartCanvas"></canvas><span class="split-thumb-empty" id="splitStartEmpty">加载中…</span></span>
        </button>
        <button class="split-thumb" id="splitPreviewEnd" type="button" aria-label="选择结束页">
          <span class="split-thumb-head"><span>结束页</span><span class="split-thumb-page" id="splitPreviewEndPage">P1</span></span>
          <span class="split-thumb-canvas"><canvas id="splitEndCanvas"></canvas><span class="split-thumb-empty" id="splitEndEmpty">加载中…</span></span>
        </button>
      </div>
      <div class="split-preview-tip">点缩略图快速选页；起止页顺序会自动纠正。</div>
      <div class="split-range-hint" id="splitRangeHint"></div>
      <div class="modal-field">
        <label>新卡名称</label>
        <input type="text" class="modal-inp" id="splitName" placeholder="如: 某首曲子">
      </div>
      <div class="split-inherit" id="splitInherit"></div>
      <div class="modal-footer">
        <button class="modal-btn cancel" id="splitCancel">取消</button>
        <button class="modal-btn confirm" id="splitConfirm">建卡</button>
      </div>
    </div>
  </div>

  <div class="modal-mask split-picker-mask" id="splitPickerMask">
    <div class="modal-box split-picker-box">
      <h3 id="splitPickerTitle">选择页码</h3>
      <button class="split-picker-current" id="splitPickerCurrent" type="button">使用当前页</button>
      <div class="split-picker-grid" id="splitPickerGrid"></div>
      <div class="modal-footer">
        <button class="modal-btn cancel" id="splitPickerCancel">返回</button>
      </div>
    </div>
  </div>
`;

class SheetReader extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.currentObjectUrl = null;
    this.scale = 1; 
    this.isDragging = false;
    this.startX = 0; this.startY = 0;
    this.scrollLeftStart = 0; this.scrollTopStart = 0;
    this.observer = null;
    // PDF 虚拟化渲染状态：只保当前页附近的位图，滚走就释放
    this.pdfDoc = null;
    this.pdfPages = null;        // Map<页码, {status, canvas, page, task, box}>
    this.pdfWindowRange = null;  // 当前保留窗口 {from, to}
    this.pdfJobChain = Promise.resolve();
    this.pdfRaf = null;
    this.pdfRefreshTimer = null;
    this.isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
    
    this.allScores = [];
    this.filteredScores = [];
    this.searchKeyword = '';
    this.activeTags = [];
    this.sortMode = readShelfSortPref();
    this.viewMode = readShelfViewPref(); // 书架显示布局 card / list / grid-sm
    this.shelfScrollBeforeReader = 0; // 进入阅读器前的书架滚动位置，供「最近阅读」返回重排后恢复
    this.manageMode = false;
    this.selectedIds = new Set();
    this.shelfLongPressTimer = null;
    this.shelfPressContext = null;
    this.suppressShelfClick = false;
    this.tagModalState = null;
    
    this.mmBpm = 120;
    this.mmPlaying = false;
    this.mmHandle = null;
    this.mmTsNum = 4;
    this.mmTsDen = 4;
    this.toastTimer = null;
    this.mmAutoCollapseTimer = null;
    this.currentFileName = "";
    this.currentScoreId = null;
    this.currentFileBlob = null;
    this.currentTags = [];
    this.closingReader = false;
    this.mmKnob = { ctx: null, size: 0, cx: 0, cy: 0, r: 0, dragging: false };

    // 阅读进度状态
    this.totalPages = 0;
    this.lastKnownPosition = null;   // 缓存的 { page, ratio, scrollY, total }
    this.bannerTimer = null;
    this.bookmarks = [];             // 当前谱的页级书签 [{ page, at }]
    this.fullscreen = false;
    this.currentFormat = '';
    this.coverUrls = new Map();
    this.coverSeq = 0;
    this.zenLocked = false;
    this.zenHoldTimer = null;
    this.zenHoldSource = '';
    this.zenTapStart = null;
    this.zenKeyHeld = false;
    this.zenLayerOff = null;
    this.textHighlightRaf = null;
  }

  connectedCallback() {
    // 纯 HTML 先入 DOM；基线 + 组件 CSS 由 adoptBase 统一注入（现代双 adopted 数组 / 降级双 <style>），须先 innerHTML 再 adoptBase
    this.shadowRoot.innerHTML = readerHTML;
    adoptBase(this.shadowRoot, readerCSS);
    this.initLogic();
    this.loadShelf();

    // 切换到其他标签页（节拍器/记录/调音）时，立刻停掉 mini 节拍器，避免双声道串音
    this.handleTabChange = (e) => {
      if (!e.detail || e.detail.target !== 'view-reader') {
        if (this.stopMiniMetronome) this.stopMiniMetronome();
        wakeLock.release('reader');
      } else {
        // 回到读谱页且仍有打开的谱面时，重新申请常亮并保持应用内全屏
        if (this.currentScoreId && this.classList.contains('reading')) {
          if (this.setReaderFullscreen) this.setReaderFullscreen(true);
          wakeLock.acquire('reader');
        }
        if (this.updatePdfWindow) {
          // 回到读谱页：隐藏期间容器尺寸为 0，窗口可能被算歪，按当前尺寸重建一次
          requestAnimationFrame(() => this.updatePdfWindow());
        }
      }
    };
    window.addEventListener('app-tab-changed', this.handleTabChange);

    // 跟主节拍器保持一致：拍号显示 + 音色、重音（含首拍）、Swing 实时同步
    this.handleMetronomeSettings = (e) => {
      const d = e && e.detail;
      if (!d) return;
      // mini 自己派发的事件已在点击处处理（含引擎热更新），跳过避免重复
      if (d.source === 'mini') return;
      // 主节拍器广播（source=main，或旧版无 source）：先同步拍号显示，即使 mini 未播放
      if (Number.isFinite(d.tsNum)) this.mmTsNum = d.tsNum;
      if (Number.isFinite(d.tsDen)) this.mmTsDen = d.tsDen;
      if (typeof this.renderMmTimeSig === 'function') this.renderMmTimeSig();
      // 播放中再同步音色 / 重音 / Swing
      if (!this.mmHandle) return;
      if (d.timbre) this.mmHandle.setTimbre(d.timbre);
      if (d.accents) this.mmHandle.setAccents(d.accents);
      if (d.swing != null) this.mmHandle.setSwing(d.swing);
    };
    window.addEventListener('metronome-settings', this.handleMetronomeSettings);

    // 全局设置里恢复 / 清空数据后，书架立即重读 IndexedDB
    this.handleDataChanged = () => this.loadShelf();
    window.addEventListener('gs-data-changed', this.handleDataChanged);
    this.offTheme = onThemeChange(() => { if (this.drawMmKnob) this.drawMmKnob(); });
  }

  disconnectedCallback() {
    document.body.classList.remove('reader-immersive');
    wakeLock.release('reader');
    if (this.currentObjectUrl) URL.revokeObjectURL(this.currentObjectUrl);
    if (this.observer) this.observer.disconnect();
    if (this.destroyPdf) this.destroyPdf();
    if (this.stopMiniMetronome) this.stopMiniMetronome();
    if (this.setZenLock) this.setZenLock(false);
    if (this.revokeCoverUrls) this.revokeCoverUrls();
    if (this.handleReaderKeydown) window.removeEventListener('keydown', this.handleReaderKeydown);
    if (this.handleReaderKeyup) window.removeEventListener('keyup', this.handleReaderKeyup);
    if (this.cancelZenKeyHold) window.removeEventListener('blur', this.cancelZenKeyHold);
    if (this.textHighlightRaf) { cancelAnimationFrame(this.textHighlightRaf); this.textHighlightRaf = null; }
    clearTimeout(this.zenHoldTimer);
    if (this.shelfLongPressTimer) { clearTimeout(this.shelfLongPressTimer); this.shelfLongPressTimer = null; }
    this.shelfPressContext = null;
    if (this.releaseShelfSuppress) {
      window.removeEventListener('pointerup', this.releaseShelfSuppress, true);
      window.removeEventListener('pointercancel', this.releaseShelfSuppress, true);
      this.releaseShelfSuppress = null;
    }
    if (this.autoSaveTimer) { clearInterval(this.autoSaveTimer); this.autoSaveTimer = null; }
    if (this.handleTabChange) window.removeEventListener('app-tab-changed', this.handleTabChange);
    if (this.handleMetronomeSettings) window.removeEventListener('metronome-settings', this.handleMetronomeSettings);
    if (this.handleDataChanged) window.removeEventListener('gs-data-changed', this.handleDataChanged);
    if (this.offTheme) { this.offTheme(); this.offTheme = null; }
    if (this.handlePdfResize) window.removeEventListener('resize', this.handlePdfResize);
    if (this.positionNavZones) window.removeEventListener('resize', this.positionNavZones);
    clearTimeout(this.mmAutoCollapseTimer);
    // 1a 回到顶部钮 / 书架会话：清理观察器、window 监听与停稳定时器
    if (this._backTopObservers) { this._backTopObservers.forEach((ob) => ob.disconnect()); this._backTopObservers = []; }
    if (this._backTopOnFocus) window.removeEventListener('focus', this._backTopOnFocus);
    if (this._backTopOnResize) window.removeEventListener('resize', this._backTopOnResize);
    if (this._backTopOnPageShow) window.removeEventListener('pageshow', this._backTopOnPageShow);
    if (this._backTopSettleTimer) clearTimeout(this._backTopSettleTimer);
  }

  initLogic() {
    const SHELF_LONG_PRESS_MS = 500;
    const SHELF_LONG_PRESS_MOVE = 10;
    const $ = (id) => this.shadowRoot.getElementById(id);
    
    const btnBack = $('btnBack');
    const btnLog = $('btnLog');
    const btnMore = $('btnMore');
    const readerMore = $('readerMore');
    const readerTitle = $('readerTitle');
    const btnGpLite = $('btnGpLite');
    const btnSplit = $('btnSplit');
    const btnImportMain = $('btnImportMain');
    const shelfView = $('shelfView');
    const filterBar = $('filterBar');
    const viewer = $('viewer');
    const container = $('contentContainer');
    const zoomControls = $('zoomControls');
    const miniMetronome = $('miniMetronome');
    const zenLock = $('zenLock');
    const zenPanel = $('zenPanel');
    const zenUnlock = $('zenUnlock');
    const btnZenLock = $('btnZenLock');
    const loading = $('loading');
    const toastEl = $('toast');
    const searchInp = $('searchInp');
    const sortBtn = $('sortBtn');
    const sortLabel = $('sortLabel');
    const sortMenu = $('sortMenu');
    const sortScrim = $('sortScrim');
    const tagBar = $('tagBar');
    const btnManage = $('btnManage');
    const backToTop = $('backToTop');
    const batchBar = $('batchBar');
    const batchCount = $('batchCount');
    const batchTag = $('batchTag');
    const batchDelete = $('batchDelete');
    const batchSelectAll = $('batchSelectAll');
    const batchExit = $('batchExit');

    const logModalMask = $('logModalMask');
    const editModalMask = $('editModalMask');
    const editTags = $('editTags');
    const editQuickList = $('editQuickList');
    const tagModalMask = $('tagModalMask');
    const tagModalInput = $('tagModalInput');
    const tagQuickList = $('tagQuickList');
    const tagModalTitle = $('tagModalTitle');
    const tagModalHint = $('tagModalHint');
    const tagModeRow = $('tagModeRow');
    const tagModeAdd = $('tagModeAdd');
    const tagModeRemove = $('tagModeRemove');
    const actionSheetMask = $('actionSheetMask');
    
    const showToast = (msg) => {
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2000);
    };

    const setReaderMoreOpen = (open) => {
      const next = Boolean(open);
      readerMore.hidden = !next;
      btnMore.setAttribute('aria-expanded', String(next));
    };
    btnMore.addEventListener('click', (event) => {
      event.stopPropagation();
      if (this.zenLocked) return;
      setReaderMoreOpen(readerMore.hidden);
    });
    readerMore.addEventListener('click', (event) => {
      if (event.target.closest('button')) setReaderMoreOpen(false);
    });
    this.shadowRoot.addEventListener('click', (event) => {
      if (readerMore.hidden) return;
      if (readerMore.contains(event.target) || btnMore.contains(event.target)) return;
      setReaderMoreOpen(false);
    });

    // 浮层层级：同一 id 只保留一个注册；关闭时必须调用对应 untrack
    const layerOffs = new Map();
    const trackLayer = (id, close, options = {}) => {
      const old = layerOffs.get(id);
      if (old) old();
      const off = registerLayer({ id, close, ...options });
      layerOffs.set(id, off);
    };
    const untrackLayer = (id) => {
      const off = layerOffs.get(id);
      if (off) { off(); layerOffs.delete(id); }
    };
    const formChanged = (before, now) => {
      if (!before) return false;
      return Object.keys(before).some((key) => String(before[key] ?? '') !== String(now[key] ?? ''));
    };

    const confirmDiscard = async (title, message) => showConfirm({
      title,
      message,
      cancelText: '继续编辑',
      confirmText: '放弃',
      danger: true
    });

    const closeActionSheet = () => {
      untrackLayer('import-sheet');
      actionSheetMask.classList.remove('show');
    };

    if (this.isMobile) {
      $('btnFolderMain').style.display = 'none';
    }

    // ==================== 搜索：曲名 / 标签 / 拼音首字母 ====================
    const matchScoreByKeyword = (score, keyword) => {
      if (!keyword) return true;
      const q = keyword.toLowerCase();
      const name = String(score.name || '').toLowerCase();
      const tags = (score.tags || []).map(t => String(t).toLowerCase());

      // 1) 原文包含（中文、英文、数字都能直接搜）
      if (name.includes(q) || tags.some(t => t.includes(q))) return true;

      // 2) 纯字母 / 数字的查询才走拼音首字母（"gb" → 告白气球）
      if (!/^[a-z0-9]+$/.test(q)) return false;
      if (matchPinyin(score.name, q)) return true;
      return tags.some(t => matchPinyin(t, q));
    };

    const sameTags = (a, b) => {
      const left = uniqueTags(a).map(t => t.toLowerCase()).sort();
      const right = uniqueTags(b).map(t => t.toLowerCase()).sort();
      return left.length === right.length && left.every((t, i) => t === right[i]);
    };

    const updateBatchBar = () => {
      const count = this.selectedIds.size;
      batchBar.classList.toggle('show', this.manageMode);
      btnManage.classList.toggle('active', this.manageMode);
      btnManage.textContent = this.manageMode ? '完成' : '管理';
      batchCount.textContent = `已选 ${count} 份`;
      batchTag.disabled = count === 0;
      batchDelete.disabled = count === 0;

      const visible = this.filteredScores || [];
      const allSelected = visible.length > 0 && visible.every(score => this.selectedIds.has(score.id));
      batchSelectAll.textContent = allSelected ? '取消全选' : '全选';
      batchSelectAll.disabled = visible.length === 0;
    };
    this.updateBatchBar = updateBatchBar;

    const setManageMode = (enabled) => {
      this.manageMode = !!enabled;
      if (!this.manageMode) this.selectedIds.clear();
      searchInp.disabled = this.manageMode;
      sortBtn.disabled = this.manageMode;
      if (this.manageMode) closeSortMenu();
      tagBar.classList.toggle('disabled', this.manageMode);
      this.renderList();
      if (this.manageMode) {
        trackLayer('reader-manage', () => setManageMode(false), { blocksNavigation: false });
      } else {
        untrackLayer('reader-manage');
      }
    };
    this.setManageMode = setManageMode;

    const cancelShelfLongPress = () => {
      if (this.shelfLongPressTimer) {
        clearTimeout(this.shelfLongPressTimer);
        this.shelfLongPressTimer = null;
      }
      this.shelfPressContext = null;
    };
    this.cancelShelfLongPress = cancelShelfLongPress;

    // 长按进入管理后，松手仍可能产生 click；保留一次抑制，下一 tick 自动解除。
    this.releaseShelfSuppress = () => {
      if (!this.suppressShelfClick) return;
      setTimeout(() => { this.suppressShelfClick = false; }, 0);
    };
    window.addEventListener('pointerup', this.releaseShelfSuppress, true);
    window.addEventListener('pointercancel', this.releaseShelfSuppress, true);
    shelfView.addEventListener('scroll', cancelShelfLongPress, { passive: true });

    // ===== 1a 书架会话记忆（GP-lite 整页往返）+ 回到顶部悬浮钮 =====
    const SHELF_SESSION_KEY = 'gs-shelf-session-v1';
    const BACK_TOP_SHOW_AT = 240;         // 下滑超过约 240px 才出现
    const BACK_TOP_MIN_SCROLLABLE = 120; // 可滚动距离至少 120px（曲谱足够多）
    const BACK_TOP_SETTLE_MS = 280;      // 停稳 280ms 后淡入
    let pendingShelfScroll = null;
    this._backTopObservers = [];

    // 整页跳 GP-lite 前快照书架状态；返回重载时由 restoreShelfSession 一次性消费
    const saveShelfSession = () => {
      try {
        sessionStorage.setItem(SHELF_SESSION_KEY, JSON.stringify({
          scrollTop: Math.round(shelfView.scrollTop || 0),
          keyword: this.searchKeyword || '',
          tags: Array.isArray(this.activeTags) ? this.activeTags.slice() : [],
          sort: this.sortMode || 'newest',
          ts: Date.now()
        }));
      } catch (err) { /* 隐私模式 / 存储不可用：静默降级，不阻断跳转 */ }
    };
    this.saveShelfSession = saveShelfSession;

    const showBackToTop = () => {
      if (!backToTop) return;
      backToTop.classList.add('show');
      backToTop.setAttribute('aria-hidden', 'false');
      backToTop.tabIndex = 0;
    };
    const hideBackToTop = () => {
      if (!backToTop) return;
      backToTop.classList.remove('show');
      backToTop.setAttribute('aria-hidden', 'true');
      backToTop.tabIndex = -1;
    };
    // 阅读态 / 管理态 / 搜索聚焦 / 排序菜单 / 任意弹层或操作表打开时，按钮一律隐藏
    const isShelfBlocked = () => {
      if (this.classList.contains('reading')) return true;
      if (this.manageMode) return true;
      // shadow DOM 内聚焦时 document.activeElement 会重定向到 host，需用 shadowRoot.activeElement
      if (this.shadowRoot.activeElement === searchInp || document.activeElement === searchInp) return true;
      if (sortMenu && !sortMenu.hidden) return true;
      if (actionSheetMask.classList.contains('show')) return true;
      if (tagModalMask.classList.contains('show') || editModalMask.classList.contains('show')
        || logModalMask.classList.contains('show')
        || $('splitModalMask').classList.contains('show')
        || $('splitPickerMask').classList.contains('show')) return true;
      return false;
    };
    const evaluateBackToTop = () => {
      if (!backToTop) return;
      if (isShelfBlocked()) { hideBackToTop(); return; }
      const maxScroll = shelfView.scrollHeight - shelfView.clientHeight;
      if (maxScroll < BACK_TOP_MIN_SCROLLABLE || shelfView.scrollTop < BACK_TOP_SHOW_AT) {
        hideBackToTop();
        return;
      }
      showBackToTop();
    };
    this.evaluateBackToTop = evaluateBackToTop;

    // 滚动中立即隐藏，停稳后再评估淡入（防翻动误触）
    shelfView.addEventListener('scroll', () => {
      hideBackToTop();
      clearTimeout(this._backTopSettleTimer);
      this._backTopSettleTimer = setTimeout(evaluateBackToTop, BACK_TOP_SETTLE_MS);
    }, { passive: true });

    if (backToTop) backToTop.addEventListener('click', () => {
      shelfView.scrollTo({ top: 0, behavior: 'smooth' });
      hideBackToTop();
    });

    // 弹层 / 菜单 / 管理条 / 阅读态变化时统一重评：打开即隐，关闭后按当前位置恢复
    const observeVisibility = (el) => {
      if (!el || !el.nodeType) return;
      const ob = new MutationObserver(() => evaluateBackToTop());
      ob.observe(el, { attributes: true, attributeFilter: ['class', 'hidden'] });
      this._backTopObservers.push(ob);
    };
    [actionSheetMask, tagModalMask, editModalMask, logModalMask,
      $('splitModalMask'), $('splitPickerMask'), sortMenu, batchBar].forEach(observeVisibility);
    const hostClassObserver = new MutationObserver(() => evaluateBackToTop());
    hostClassObserver.observe(this, { attributes: true, attributeFilter: ['class'] });
    this._backTopObservers.push(hostClassObserver);

    // 搜索聚焦即隐，失焦等键盘收起后再评；桌面端导入 / 文件夹拉起系统选择器时点击即隐
    searchInp.addEventListener('focus', hideBackToTop);
    searchInp.addEventListener('blur', () => setTimeout(evaluateBackToTop, 300));
    btnImportMain.addEventListener('click', () => { if (!this.isMobile) hideBackToTop(); });
    const btnFolderMainRef = $('btnFolderMain');
    if (btnFolderMainRef) btnFolderMainRef.addEventListener('click', hideBackToTop);

    this._backTopOnFocus = () => setTimeout(evaluateBackToTop, 300);
    this._backTopOnResize = () => requestAnimationFrame(evaluateBackToTop);
    this._backTopOnPageShow = (event) => {
      // bfcache 命中返回时主 App 不重载、状态本就在内存：清掉一次性会话备份，避免普通刷新误恢复
      if (event.persisted) {
        try { sessionStorage.removeItem(SHELF_SESSION_KEY); } catch (err) { /* ignore */ }
        // T2 真机反馈：GP-lite 整页跳转若命中 bfcache，DOM 仍是跳转前旧顺序；按最新 lastReadAt 增量移动现有卡片（不重建、不碰封面）
        if (this.reorderShelfForRecent) this.reorderShelfForRecent();
        evaluateBackToTop();
      }
    };
    window.addEventListener('focus', this._backTopOnFocus);
    window.addEventListener('resize', this._backTopOnResize);
    window.addEventListener('pageshow', this._backTopOnPageShow);

    shelfView.addEventListener('contextmenu', (e) => {
      if (e.target.closest && e.target.closest('.score-card')) e.preventDefault();
    });

    const toggleSelected = (id) => {
      if (this.selectedIds.has(id)) this.selectedIds.delete(id);
      else this.selectedIds.add(id);
      const card = Array.from(shelfView.querySelectorAll('.score-card'))
        .find(el => el.dataset.scoreId === String(id));
      if (card) card.classList.toggle('selected', this.selectedIds.has(id));
      updateBatchBar();
    };
    this.toggleSelected = toggleSelected;

    const closeTagModal = () => {
      untrackLayer('tag-modal');
      tagModalMask.classList.remove('show');
      this.tagModalState = null;
    };

    const renderTagQuick = () => {
      const state = this.tagModalState;
      if (!state) return;
      const stats = state.mode === 'batch' && state.tagMode === 'remove'
        ? collectTagStats(state.scores)
        : collectTagStats(this.allScores);

      if (stats.length === 0) {
        tagQuickList.innerHTML = '<span class="quick-tag empty-hint">还没有已有标签</span>';
        return;
      }

      tagQuickList.innerHTML = stats.map(({ tag, count }) => {
        const active = hasTag(state.draft || [], tag);
        return `<button class="quick-tag ${active ? 'active' : ''}" type="button" data-tag="${escapeHtml(tag)}">#${escapeHtml(tag)}<small>${count}</small></button>`;
      }).join('');

      tagQuickList.querySelectorAll('.quick-tag[data-tag]').forEach(btn => {
        btn.onclick = () => {
          // 与编辑乐谱弹窗一致：快捷标签只做选择，不把焦点塞回输入框
          tagModalInput.blur();
          const tag = btn.dataset.tag || '';
          state.draft = toggleTag(state.draft || [], tag);
          tagModalInput.value = state.draft.join(', ');
          renderTagQuick();
        };
      });
    };

    const renderEditQuick = () => {
      const state = this.editModalState;
      if (!state) return;
      const stats = collectTagStats(this.allScores);
      if (stats.length === 0) {
        editQuickList.innerHTML = '<span class="quick-tag empty-hint">还没有已有标签</span>';
        return;
      }
      editQuickList.innerHTML = stats.map(({ tag, count }) => {
        const active = hasTag(state.draft || [], tag);
        return `<button class="quick-tag ${active ? 'active' : ''}" type="button" data-tag="${escapeHtml(tag)}">#${escapeHtml(tag)}<small>${count}</small></button>`;
      }).join('');
      editQuickList.querySelectorAll('.quick-tag[data-tag]').forEach(btn => {
        btn.onclick = () => {
          // 点快捷标签只做选择，不把焦点塞回输入框；否则移动端键盘会重新弹出并挡住标签区
          $('editName').blur();
          editTags.blur();
          const tag = btn.dataset.tag || '';
          state.draft = toggleTag(state.draft || [], tag);
          editTags.value = state.draft.join(', ');
          renderEditQuick();
        };
      });
    };

    let editInitial = null;
    const readEditForm = () => ({
      name: $('editName').value,
      tags: editTags.value
    });
    const closeEditModal = async (opts = {}) => {
      if (!editModalMask.classList.contains('show')) return;
      if (!opts.force && editInitial && formChanged(editInitial, readEditForm())) {
        const ok = await confirmDiscard('放弃本次编辑？', '修改后的名称或标签不会保存。');
        if (!ok) return;
      }
      untrackLayer('edit-modal');
      this.editModalState = null;
      editInitial = null;
      editModalMask.classList.remove('show');
    };

    const openEditModal = (score) => {
      // 打开时只回填内容，不自动聚焦；键盘等用户真正点输入框时再出
      $('editName').blur();
      editTags.blur();
      const tags = uniqueTags(score.tags || []);
      this.editModalState = { scoreId: score.id, draft: tags };
      $('editName').value = score.name;
      editTags.value = tags.join(', ');
      editInitial = readEditForm();
      renderEditQuick();
      editModalMask.classList.add('show');
      trackLayer('edit-modal', closeEditModal);
    };

    const openBatchTagModal = () => {
      tagModalInput.blur();
      const scores = this.allScores.filter(score => this.selectedIds.has(score.id));
      if (scores.length === 0) return;
      this.tagModalState = {
        mode: 'batch',
        tagMode: 'add',
        draft: [],
        scores
      };
      tagModalTitle.textContent = `给 ${scores.length} 份乐谱打标签`;
      tagModalHint.textContent = '选择追加或移除，可一次填多个标签';
      tagModeRow.style.display = 'flex';
      tagModeAdd.classList.add('active');
      tagModeRemove.classList.remove('active');
      tagModalInput.value = '';
      renderTagQuick();
      tagModalMask.classList.add('show');
      trackLayer('tag-modal', closeTagModal);
    };

    const confirmDeleteScore = async (score) => {
      const ok = await showConfirm({
        title: '从书架删除',
        message: '删除后乐谱文件将从本机移除，练习记录会保留。',
        details: [{ label: '乐谱', value: score.name }],
        confirmText: '删除',
        danger: true
      });
      if (!ok) return false;
      await dbService.deleteScore(score.id);
      return true;
    };

    const revokeCoverUrls = () => {
      this.coverUrls.forEach((url) => {
        try { URL.revokeObjectURL(url); } catch (err) {}
      });
      this.coverUrls.clear();
      this.coverSeq += 1;
    };
    this.revokeCoverUrls = revokeCoverUrls;

    const updateCardMeta = (card, score) => {
      const meta = card.querySelector('.score-meta');
      if (!meta) return;
      const format = detectScoreFormat(score.name, score.fileBlob && score.fileBlob.type, score.format);
      meta.textContent = formatDisplay(format, score.name, score.pageCount);
    };

    const hydrateOneCover = async (score, seq) => {
      if (seq !== this.coverSeq) return;
      const card = shelfView.querySelector(`.score-card[data-score-id="${score.id}"]`);
      if (!card) return;
      const cover = card.querySelector('.score-cover');
      if (!cover) return;

      const blob = await ensureCoverForScore(score);
      if (seq !== this.coverSeq) return;
      if (blob) {
        const url = URL.createObjectURL(blob);
        this.coverUrls.set(score.id, url);
        let img = cover.querySelector('img');
        if (!img) {
          img = document.createElement('img');
          img.alt = '';
          img.decoding = 'async';
          cover.appendChild(img);
        }
        img.src = url;
        cover.classList.add('has-cover');
      }
      updateCardMeta(card, score);
    };

    const hydrateCovers = async (scores) => {
      const seq = this.coverSeq;
      // 小批并发：PDF 首页解析不要太挤，也不能让 30 张卡排成一条长队
      const batchSize = 3;
      for (let i = 0; i < scores.length; i += batchSize) {
        if (seq !== this.coverSeq) return;
        await Promise.all(scores.slice(i, i + batchSize).map((score) => hydrateOneCover(score, seq)));
      }
    };

    this.renderList = () => {
      const keyword = (this.searchKeyword || '').trim();
      this.filteredScores = this.allScores.filter(score => {
        // 多标签是「同时满足」（AND）：选了「流行 + 待练」只留下两个标签都有的
        const tags = score.tags || [];
        const tagMatch = this.activeTags.length === 0 || this.activeTags.every(t => tags.includes(t));
        return tagMatch && matchScoreByKeyword(score, keyword);
      });

      this.filteredScores.sort((a, b) => {
        if (this.sortMode === 'newest') return b.createdAt - a.createdAt;
        if (this.sortMode === 'oldest') return a.createdAt - b.createdAt;
        if (this.sortMode === 'name') return a.name.localeCompare(b.name);
        if (this.sortMode === 'recent') {
          // 最近阅读：lastReadAt 降序；从未打开（均为 0）或时间相同按添加时间降序兜底，保证沉底且组内有序
          const byRead = (b.lastReadAt || 0) - (a.lastReadAt || 0);
          if (byRead !== 0) return byRead;
          return b.createdAt - a.createdAt;
        }
        return 0;
      });

      cancelShelfLongPress();
      shelfView.classList.toggle('managing', this.manageMode);
      shelfView.dataset.view = this.viewMode; // 同步布局视图到容器，CSS 按 data-view 切三套样式
      updateBatchBar();

      revokeCoverUrls();
      shelfView.innerHTML = '';
      if (this.allScores.length === 0) {
        shelfView.innerHTML = `
          <div class="empty-state">
            <div class="empty-mark" aria-hidden="true">${icon('metronome', 36)}</div>
            <h3 class="empty-title">还没有乐谱</h3>
            <p class="empty-desc">导入 PDF、图片、TXT / Markdown、.gtm / ChordPro / GP 谱，或拍照，建立你的练琴书架。也可以先用节拍器热身。</p>
            <div class="empty-actions">
              <button class="empty-action primary" id="emptyImport" type="button">导入第一份乐谱</button>
              <button class="empty-action secondary" id="emptyMetronome" type="button">先用节拍器</button>
            </div>
          </div>`;
        const emptyImport = shelfView.querySelector('#emptyImport');
        const emptyMetronome = shelfView.querySelector('#emptyMetronome');
        if (emptyImport) emptyImport.onclick = () => btnImportMain.click();
        if (emptyMetronome) emptyMetronome.onclick = () => {
          window.dispatchEvent(new CustomEvent('app-request-tab', { detail: { target: 'view-metronome' } }));
        };
        return;
      }

      if (this.filteredScores.length === 0) {
        shelfView.innerHTML = `<div class="empty-tip">没有找到符合条件的乐谱</div>`;
        return;
      }

      this.filteredScores.forEach(score => {
        const card = document.createElement('div');
        const selected = this.selectedIds.has(score.id);
        card.className = 'score-card' + (selected ? ' selected' : '');
        card.dataset.scoreId = String(score.id);
        const format = detectScoreFormat(score.name, score.fileBlob && score.fileBlob.type, score.format);
        const formatSvg = formatIcon(format, score.name);
        const formatBadgeText = formatBadge(format, score.name);
        const metaText = formatDisplay(format, score.name, score.pageCount, score.gpMeta);
        const titleText = scoreTitleOf(score.name);
        const playable = isGpLiteScore(score.name);
        const tags = uniqueTags(score.tags || []);
        const badgeText = tags.length === 0
          ? ''
          : (tags.length === 1 ? `#${tags[0]}` : `#${tags[0]} +${tags.length - 1}`);

        card.innerHTML = `
          <button class="card-edit-btn" type="button" title="编辑乐谱信息">${icon('pencil', 12)}</button>
          <span class="select-mark" aria-hidden="true">${icon('check', 11)}</span>
          <div class="score-cover">
            <span class="score-cover-fallback" aria-hidden="true">${formatSvg}</span>
            <span class="score-format-badge" aria-hidden="true">${escapeHtml(formatBadgeText)}</span>
          </div>
          <div class="score-format-icon" aria-hidden="true">${formatSvg}</div>
          <div class="score-info">
            <div class="score-name" title="${escapeHtml(score.name)}">${escapeHtml(titleText)}</div>
            <div class="score-meta">${escapeHtml(metaText)}</div>
            ${tags.length ? `<span class="tag-badge" title="${escapeHtml(tags.join('，'))}">${escapeHtml(badgeText)}</span>` : ''}
          </div>
        `;

        const scoreId = score.id;
        card.addEventListener('pointerdown', (e) => {
          if (this.manageMode) return;
          if (!e.isPrimary || e.button !== 0) return;
          if (e.target.closest && e.target.closest('.card-edit-btn')) return;
          cancelShelfLongPress();
          this.shelfPressContext = { pointerId: e.pointerId, x: e.clientX, y: e.clientY };
          this.shelfLongPressTimer = setTimeout(() => {
            this.shelfLongPressTimer = null;
            this.shelfPressContext = null;
            this.suppressShelfClick = true;
            this.selectedIds.add(scoreId);
            setManageMode(true);
          }, SHELF_LONG_PRESS_MS);
        });
        card.addEventListener('pointermove', (e) => {
          const ctx = this.shelfPressContext;
          if (!ctx || ctx.pointerId !== e.pointerId) return;
          if (Math.hypot(e.clientX - ctx.x, e.clientY - ctx.y) > SHELF_LONG_PRESS_MOVE) {
            cancelShelfLongPress();
          }
        });
        card.addEventListener('pointerup', cancelShelfLongPress);
        card.addEventListener('pointercancel', cancelShelfLongPress);
        card.addEventListener('pointerleave', cancelShelfLongPress);

        card.onclick = () => {
          if (this.suppressShelfClick) {
            this.suppressShelfClick = false;
            return;
          }
          if (this.manageMode) {
            toggleSelected(score.id);
            return;
          }
          if (playable) {
            this.openGpLiteFromScore(score);
            return;
          }
          this.openScore(score.fileBlob, score.name, score.id, score.tags, score);
        };

        card.querySelector('.card-edit-btn').onclick = (e) => {
          e.stopPropagation();
          if (this.manageMode) return;
          openEditModal(score);
        };

        shelfView.appendChild(card);
      });

      hydrateCovers(this.filteredScores);
      // 列表重建后内容高度 / 滚动位置可能变化，下一帧重评回到顶部钮
      requestAnimationFrame(() => { if (this.evaluateBackToTop) this.evaluateBackToTop(); });
    };

    // T2：bfcache 命中返回（GP/GT/CHO 整页跳转）时，按「最近阅读」增量重排现有卡片节点。
    // 只 appendChild 移动已存在的 .score-card（节点与已加载封面保留，不重建、不重新解码、不手动改滚动）；
    // 比较器与 renderList 的 recent 分支保持一致（lastReadAt 降序，相同按 createdAt 降序）。
    this.reorderShelfForRecent = () => {
      if (this.sortMode !== 'recent') return;
      if (!shelfView || !Array.isArray(this.filteredScores) || this.filteredScores.length === 0) return;
      const cardById = new Map();
      shelfView.querySelectorAll('.score-card[data-score-id]').forEach((card) => {
        cardById.set(card.dataset.scoreId, card);
      });
      if (cardById.size === 0) return;
      const ordered = this.filteredScores.slice().sort((a, b) => {
        const byRead = (b.lastReadAt || 0) - (a.lastReadAt || 0);
        if (byRead !== 0) return byRead;
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
      let moved = 0;
      ordered.forEach((score) => {
        const card = cardById.get(String(score.id));
        if (card && card.parentElement === shelfView) {
          shelfView.appendChild(card); // appendChild 对已存在节点是移动而非重建，封面与滚动位置保留
          moved += 1;
        }
      });
      if (moved > 0 && this.evaluateBackToTop) this.evaluateBackToTop();
    };

    this.loadShelf = async () => {
      this.allScores = await dbService.getAllScores();
      const existingIds = new Set(this.allScores.map(s => s.id));
      Array.from(this.selectedIds).forEach(id => {
        if (!existingIds.has(id)) this.selectedIds.delete(id);
      });

      const tagStats = collectTagStats(this.allScores);
      tagBar.innerHTML = `<div class="tag-chip ${this.activeTags.length === 0 ? 'active' : ''}" data-tag="全部">全部</div>`;
      tagStats.forEach(({ tag }) => {
        tagBar.innerHTML += `<div class="tag-chip ${this.activeTags.includes(tag) ? 'active' : ''}" data-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</div>`;
      });

      tagBar.querySelectorAll('.tag-chip').forEach(chip => {
        chip.onclick = () => {
          if (this.manageMode) return;
          const tag = chip.dataset.tag;
          if (tag === '全部') this.activeTags = [];
          else if (this.activeTags.includes(tag)) this.activeTags = this.activeTags.filter(t => t !== tag);
          else this.activeTags = this.activeTags.concat(tag); // 多选，按顺序叠加

          tagBar.querySelectorAll('.tag-chip').forEach(c => {
            const name = c.dataset.tag;
            c.classList.toggle('active', name === '全部' ? this.activeTags.length === 0 : this.activeTags.includes(name));
          });
          this.renderList();
        };
      });

      this.renderList();

      // 从 GP-lite 整页返回（非 bfcache 重载）：首次渲染后一次性恢复书架滚动位置
      if (pendingShelfScroll != null) {
        const top = pendingShelfScroll;
        pendingShelfScroll = null;
        const restoreScroll = () => { shelfView.scrollTop = top; };
        requestAnimationFrame(() => requestAnimationFrame(restoreScroll));
        setTimeout(restoreScroll, 140); // 封面 / 字体首帧后高度校正
      }
    };

    btnManage.onclick = () => setManageMode(!this.manageMode);
    batchExit.onclick = () => setManageMode(false);
    batchSelectAll.onclick = () => {
      const visible = this.filteredScores || [];
      const allSelected = visible.length > 0 && visible.every(score => this.selectedIds.has(score.id));
      if (allSelected) visible.forEach(score => this.selectedIds.delete(score.id));
      else visible.forEach(score => this.selectedIds.add(score.id));
      this.renderList();
    };
    batchTag.onclick = () => openBatchTagModal();
    batchDelete.onclick = async () => {
      const scores = this.allScores.filter(score => this.selectedIds.has(score.id));
      if (scores.length === 0) return;
      const preview = scores.slice(0, 3).map(score => `《${score.name}》`).join('、');
      const more = scores.length > 3 ? ` 等 ${scores.length} 份` : '';
      const ok = await showConfirm({
        title: '批量删除乐谱',
        message: '删除后这些乐谱文件将从本机移除，练习记录会保留。',
        details: [
          { label: '乐谱', value: `${scores.length} 份` },
          { label: '包含', value: preview + more },
          { label: '练习记录', value: '保留' }
        ],
        confirmText: '删除',
        danger: true
      });
      if (!ok) return;
      for (const score of scores) await dbService.deleteScore(score.id);
      this.selectedIds.clear();
      setManageMode(false);
      await this.loadShelf();
      showToast(`已删除 ${scores.length} 份乐谱`);
    };

    tagModalInput.addEventListener('input', () => {
      if (!this.tagModalState) return;
      this.tagModalState.draft = parseTagInput(tagModalInput.value);
      renderTagQuick();
    });
    tagModeAdd.onclick = () => {
      if (!this.tagModalState) return;
      this.tagModalState.tagMode = 'add';
      this.tagModalState.draft = [];
      tagModalInput.value = '';
      tagModeAdd.classList.add('active');
      tagModeRemove.classList.remove('active');
      renderTagQuick();
    };
    tagModeRemove.onclick = () => {
      if (!this.tagModalState) return;
      this.tagModalState.tagMode = 'remove';
      this.tagModalState.draft = [];
      tagModalInput.value = '';
      tagModeRemove.classList.add('active');
      tagModeAdd.classList.remove('active');
      renderTagQuick();
    };
    $('tagModalCancel').onclick = closeTagModal;
    bindBackdrop(tagModalMask, closeTagModal);
    $('tagModalSave').onclick = async () => {
      const state = this.tagModalState;
      if (!state) return;
      const tags = parseTagInput(tagModalInput.value);

      if (state.mode === 'single') {
        await dbService.updateScore(state.scoreId, { tags });
        closeTagModal();
        await this.loadShelf();
        showToast('标签已更新');
        return;
      }

      if (tags.length === 0) {
        showToast(state.tagMode === 'remove' ? '请先选择要移除的标签' : '请先填写要追加的标签');
        return;
      }

      let changed = 0;
      for (const score of state.scores) {
        const before = uniqueTags(score.tags || []);
        const after = applyTagChanges(before, tags, state.tagMode);
        if (sameTags(before, after)) continue;
        await dbService.updateScore(score.id, { tags: after });
        changed += 1;
      }

      closeTagModal();
      await this.loadShelf();
      showToast(changed > 0 ? `已更新 ${changed} 份乐谱的标签` : '没有需要变更的标签');
    };

    const sortLabels = { newest: '最新添加', oldest: '最旧添加', name: '按名称 A-Z', recent: '最近阅读' };
    const sortOptions = Array.from(sortMenu.querySelectorAll('.sort-opt'));
    // 持久化偏好（或 GP-lite 往返快照）可能不是 HTML 默认的 newest：首次绑定即把 label / 勾选态同步到当前 sortMode
    const syncSortUI = (mode) => {
      if (!sortLabels[mode]) return;
      sortLabel.textContent = sortLabels[mode];
      sortOptions.forEach((opt) => {
        const active = opt.dataset.sort === mode;
        opt.classList.toggle('active', active);
        opt.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    };
    syncSortUI(this.sortMode);

    // T3 视图偏好：勾选态 + 容器 data-view 首次同步（renderList 开头也会再同步一次）
    const viewOptions = Array.from(sortMenu.querySelectorAll('.view-opt'));
    const syncViewUI = (mode) => {
      if (!SHELF_VIEW_MODES.includes(mode)) return;
      viewOptions.forEach((opt) => {
        const active = opt.dataset.view === mode;
        opt.classList.toggle('active', active);
        opt.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    };
    syncViewUI(this.viewMode);
    shelfView.dataset.view = this.viewMode;

    // 从 GP-lite 整页返回：恢复搜索词 / 标签 / 排序到状态与控件（滚动位置在 loadShelf 渲染后恢复）
    const restoreShelfSession = () => {
      let raw = null;
      try { raw = sessionStorage.getItem(SHELF_SESSION_KEY); } catch (err) { raw = null; }
      if (!raw) return;
      let data = null;
      try { data = JSON.parse(raw); } catch (err) { data = null; }
      // 一次性消费：读完即删，避免同会话普通刷新也恢复到旧位置
      try { sessionStorage.removeItem(SHELF_SESSION_KEY); } catch (err) { /* ignore */ }
      if (!data || typeof data !== 'object') return;
      if (typeof data.keyword === 'string') {
        this.searchKeyword = data.keyword;
        searchInp.value = data.keyword;
      }
      if (Array.isArray(data.tags)) this.activeTags = data.tags.filter((t) => typeof t === 'string');
      if (data.sort && sortLabels[data.sort]) {
        this.sortMode = data.sort;
        sortLabel.textContent = sortLabels[data.sort];
        sortOptions.forEach((opt) => {
          const active = opt.dataset.sort === data.sort;
          opt.classList.toggle('active', active);
          opt.setAttribute('aria-selected', active ? 'true' : 'false');
        });
      }
      if (Number.isFinite(data.scrollTop) && data.scrollTop > 0) pendingShelfScroll = data.scrollTop;
    };
    restoreShelfSession();

    const closeSortMenu = () => {
      sortMenu.hidden = true;
      sortScrim.hidden = true;
      sortBtn.setAttribute('aria-expanded', 'false');
      untrackLayer('reader-sort');
    };
    const openSortMenu = () => {
      if (this.manageMode) return;
      sortMenu.hidden = false;
      sortScrim.hidden = false;
      sortBtn.setAttribute('aria-expanded', 'true');
      trackLayer('reader-sort', closeSortMenu, { blocksNavigation: false });
    };
    const setSortMode = (mode) => {
      if (!sortLabels[mode]) return;
      this.sortMode = mode;
      writeShelfSortPref(mode);
      syncSortUI(mode);
      this.renderList();
    };
    this.setSortMode = setSortMode;

    const setViewMode = (mode) => {
      if (!SHELF_VIEW_MODES.includes(mode)) return;
      this.viewMode = mode;
      writeShelfViewPref(mode);
      syncViewUI(mode);
      shelfView.dataset.view = mode;
      this.renderList();
    };
    this.setViewMode = setViewMode;
    this.closeSortMenu = closeSortMenu;

    sortBtn.onclick = (e) => {
      e.stopPropagation();
      if (sortMenu.hidden) openSortMenu(); else closeSortMenu();
    };
    // 外点关闭走统一 bindBackdrop：pointerdown/pointerup 都落在遮罩、click 阶段才关闭，
    // 避免 pointerdown 立即隐藏遮罩后补发的 click 穿透到 sortBtn 又触发 openSortMenu（UI-1）
    bindBackdrop(sortScrim, closeSortMenu);
    sortMenu.onclick = (e) => {
      const sortOpt = e.target.closest('.sort-opt');
      if (sortOpt) {
        setSortMode(sortOpt.dataset.sort);
        closeSortMenu();
        return;
      }
      // T3：视图项用独立 .view-opt / data-view，避免被上面的排序委托捕获
      const viewOpt = e.target.closest('.view-opt');
      if (viewOpt) {
        setViewMode(viewOpt.dataset.view);
        closeSortMenu();
      }
    };

    searchInp.oninput = (e) => {
      if (this.manageMode) return;
      this.searchKeyword = e.target.value;
      this.renderList();
    };

    const applyScale = () => {
      this.scale = Math.max(1, Math.min(6, Number(this.scale) || 1));
      if (this.currentFormat === SCORE_FORMAT.TEXT) {
        container.style.width = '100%';
        container.style.setProperty('--text-scale', String(this.scale));
      } else {
        container.style.removeProperty('--text-scale');
        container.style.width = `${this.scale * 100}%`;
      }
      // 缩放改变的是 CSS 宽度，位图要按新宽度重渲才不糊（防抖，滚轮连续缩放不卡）
      if (this.refreshPdfResolution) this.refreshPdfResolution();
    };
    const loadPdfLib = async () => {
      if (window.pdfjsLib) { pdfjsLib = window.pdfjsLib; return pdfjsLib; }
      loading.textContent = '正在加载解析引擎...'; loading.classList.add('show');
      return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = './js/lib/pdf.js'; 
        script.onload = () => {
          if (window.pdfjsLib) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = './js/lib/pdf.worker.js';
            pdfjsLib = window.pdfjsLib; loading.classList.remove('show'); resolve(pdfjsLib);
          } else { loading.classList.remove('show'); reject(new Error('pdf.js 加载未挂载')); }
        };
        script.onerror = () => { loading.classList.remove('show'); reject(new Error('找不到本地文件')); };
        document.head.appendChild(script);
      });
    };

    // ==================== PDF 渲染：虚拟化 + 分辨率自适应 ====================
    // 口径：同时只保留「当前可见页 ±3 页」的位图，滚走即释放；
    //      位图密度 = 实际显示宽度 × min(DPR, 2)，缩放后按新宽度重渲。
    const PDF_MAX_DPR = 2;
    const PDF_KEEP_RADIUS = 3;
    const PDF_PRELOAD_RADIUS = 1;

    const currentDensity = () => Math.min(window.devicePixelRatio || 1, PDF_MAX_DPR);

    const pageBoxOf = (n) => container.querySelector(`.page-box[data-page="${n}"]`);

    const pdfRecord = (n) => {
      if (!this.pdfPages) this.pdfPages = new Map();
      let rec = this.pdfPages.get(n);
      if (!rec) {
        rec = { status: 'empty', canvas: null, page: null, task: null, box: null };
        this.pdfPages.set(n, rec);
      }
      if (!rec.box) rec.box = pageBoxOf(n);
      return rec;
    };

    // 当前可视页范围（跨页时两页都算可见）
    const visiblePageRange = () => {
      const boxes = container.querySelectorAll('.page-box');
      if (!boxes.length) return null;
      const viewTop = viewer.getBoundingClientRect().top;
      const scrollTop = viewer.scrollTop;
      const viewBottom = scrollTop + (viewer.clientHeight || 1);
      let first = 0, last = 0;
      for (const box of boxes) {
        const top = box.getBoundingClientRect().top - viewTop + scrollTop;
        const bottom = top + box.offsetHeight;
        if (bottom < scrollTop || top > viewBottom) continue;
        const n = parseInt(box.dataset.page, 10);
        if (!first) first = n;
        last = Math.max(last, n);
      }
      if (!first) {
        // 完全落在页间留白：取离视口最近的一页，避免不渲染
        let nearest = 1, min = Infinity;
        for (const box of boxes) {
          const top = box.getBoundingClientRect().top - viewTop + scrollTop;
          const d = Math.abs(top - scrollTop);
          if (d < min) { min = d; nearest = parseInt(box.dataset.page, 10); }
        }
        first = last = nearest;
      }
      return { first, last };
    };

    const isRetained = (n) => {
      const range = this.pdfWindowRange;
      if (!range) return true;
      return n >= range.from && n <= range.to;
    };

    const evictPage = (n) => {
      const rec = this.pdfPages && this.pdfPages.get(n);
      if (!rec) return;
      if (rec.task) { try { rec.task.cancel(); } catch (err) {} rec.task = null; }
      if (rec.canvas) { rec.canvas.width = 0; rec.canvas.height = 0; rec.canvas = null; }
      if (rec.page && rec.page.cleanup) { try { rec.page.cleanup(); } catch (err) {} }
      rec.page = null;
      if (rec.box) { rec.box.innerHTML = ''; rec.box.classList.remove('loaded'); }
      rec.status = 'empty';
    };

    const renderPdfPage = async (n) => {
      const rec = pdfRecord(n);
      if (!rec.box || !this.pdfDoc) return;
      const page = rec.page || (rec.page = await this.pdfDoc.getPage(n));
      const baseViewport = page.getViewport({ scale: 1.0 });
      const cssWidth = container.clientWidth || viewer.clientWidth || baseViewport.width;
      const scale = Math.max(0.6, Math.min(3.2, (cssWidth / baseViewport.width) * currentDensity()));
      const vp = page.getViewport({ scale });

      if (!rec.canvas) rec.canvas = document.createElement('canvas');
      rec.canvas.width = Math.floor(vp.width);
      rec.canvas.height = Math.floor(vp.height);
      rec.status = 'rendering';
      rec.task = page.render({ canvasContext: rec.canvas.getContext('2d'), viewport: vp });
      try {
        await rec.task.promise;
      } catch (err) {
        rec.status = 'empty';
        throw err;
      }
      rec.task = null;

      // 渲染期间可能已经滚出保留窗口：别把图塞回去，直接释放
      if (!isRetained(n) || !rec.box) { evictPage(n); return; }
      rec.box.innerHTML = '';
      rec.box.appendChild(rec.canvas);
      rec.box.classList.add('loaded');
      rec.status = 'ready';
    };

    // 串行排队：一次只渲染一页，滚动时先渲染可见页，再补窗口内其余页
    const ensurePageRendered = (n) => {
      const rec = pdfRecord(n);
      if (rec.status === 'rendering' || rec.status === 'queued' || rec.status === 'ready') return;
      rec.status = 'queued';
      this.pdfJobChain = (this.pdfJobChain || Promise.resolve()).then(async () => {
        const cur = pdfRecord(n);
        if (cur.status !== 'queued') return; // 排队期间被释放
        try { await renderPdfPage(n); }
        catch (err) { console.warn('PDF 页渲染失败', n, err); cur.status = 'empty'; }
      });
    };

    const updatePdfWindow = () => {
      if (!this.pdfDoc || !this.pdfPages) return;
      const range = visiblePageRange();
      if (!range) return;

      const keepFrom = Math.max(1, range.first - PDF_KEEP_RADIUS);
      const keepTo = Math.min(this.totalPages, range.last + PDF_KEEP_RADIUS);
      this.pdfWindowRange = { from: keepFrom, to: keepTo };

      // 1) 释放窗口外的位图
      for (const n of Array.from(this.pdfPages.keys())) {
        if (n < keepFrom || n > keepTo) evictPage(n);
      }

      // 2) 可见页 ±1 先渲染，其余窗口内页排队补齐
      const visFrom = Math.max(1, range.first - PDF_PRELOAD_RADIUS);
      const visTo = Math.min(this.totalPages, range.last + PDF_PRELOAD_RADIUS);
      const queue = [];
      for (let n = visFrom; n <= visTo; n++) queue.push(n);
      for (let n = keepFrom; n <= keepTo; n++) if (n < visFrom || n > visTo) queue.push(n);
      queue.forEach(ensurePageRendered);
    };
    this.updatePdfWindow = updatePdfWindow;

    const requestPdfWindowUpdate = () => {
      if (this.pdfRaf) return;
      this.pdfRaf = requestAnimationFrame(() => { this.pdfRaf = null; updatePdfWindow(); });
    };
    viewer.addEventListener('scroll', requestPdfWindowUpdate, { passive: true });

    // 窗口尺寸 / 横竖屏变化：容器宽度变了，位图按新宽度重渲
    this.handlePdfResize = () => { if (this.refreshPdfResolution) this.refreshPdfResolution(); };
    window.addEventListener('resize', this.handlePdfResize);

    // 缩放后重渲：先把已就绪的页标 stale，再让窗口逻辑补渲
    this.refreshPdfResolution = () => {
      if (!this.pdfDoc) return;
      clearTimeout(this.pdfRefreshTimer);
      this.pdfRefreshTimer = setTimeout(() => {
        if (!this.pdfDoc || !this.pdfPages) return;
        for (const rec of this.pdfPages.values()) {
          if (rec.status === 'ready') rec.status = 'stale';
        }
        updatePdfWindow();
      }, 250);
    };

    // 关谱 / 换谱时彻底释放：取消渲染、清位图、销毁 pdf 文档
    const destroyPdf = () => {
      clearTimeout(this.pdfRefreshTimer);
      if (this.pdfRaf) { cancelAnimationFrame(this.pdfRaf); this.pdfRaf = null; }
      if (this.pdfPages) {
        for (const n of Array.from(this.pdfPages.keys())) evictPage(n);
        this.pdfPages.clear();
      }
      this.pdfWindowRange = null;
      this.pdfJobChain = Promise.resolve();
      if (this.pdfDoc) {
        try { this.pdfDoc.destroy(); } catch (err) {}
        this.pdfDoc = null;
      }
    };
    this.destroyPdf = destroyPdf;

    const renderPDFLazy = async (fileBlob) => {
      const lib = await loadPdfLib();
      const arrayBuffer = await fileBlob.arrayBuffer();
      const pdf = await lib.getDocument({ data: arrayBuffer }).promise;
      this.pdfDoc = pdf;
      this.pdfPages = new Map();
      this.totalPages = pdf.numPages;

      // 只取首页量一下宽高比，量完立刻释放，别占着页对象
      const firstPage = await pdf.getPage(1);
      const viewport = firstPage.getViewport({ scale: 1.0 });
      const ratio = viewport.height / viewport.width;
      if (firstPage.cleanup) { try { firstPage.cleanup(); } catch (err) {} }

      container.innerHTML = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const pageBox = document.createElement('div');
        pageBox.className = 'page-box';
        pageBox.dataset.page = i;
        pageBox.style.aspectRatio = `1 / ${ratio}`; // 先占位，滚到才渲染，滚动条长度稳定
        container.appendChild(pageBox);
      }

      updatePdfWindow();
      requestAnimationFrame(() => updatePdfWindow());
    };

    // ==================== 阅读进度：计算 / 恢复 / 提示 ====================
    const pageBoxes = () => Array.from(container.querySelectorAll('.page-box'));

    // 当前阅读位置：页码 + 页内比例（不依赖像素，缩放后也不会偏）
    const getReadingPosition = () => {
      const cached = this.lastKnownPosition;
      if ((!viewer.offsetParent || viewer.clientHeight === 0) && cached) return cached;

      const scrollTop = viewer.scrollTop;
      const viewH = viewer.clientHeight || 1;
      const viewTop = viewer.getBoundingClientRect().top;
      const boxes = pageBoxes();
      let page = 1, ratio = 0;
      const total = boxes.length || this.totalPages || 1;

      if (boxes.length) {
        // 用「视口中心」判定当前页，落在两页之间的留白时也不会误判
        const probe = scrollTop + viewH * 0.5;
        let current = boxes[0];
        for (const box of boxes) {
          const top = box.getBoundingClientRect().top - viewTop + scrollTop;
          if (top <= probe) current = box; else break;
        }
        page = parseInt(current.dataset.page, 10) || 1;
        const top = current.getBoundingClientRect().top - viewTop + scrollTop;
        const h = current.offsetHeight || 1;
        ratio = Math.min(1, Math.max(0, (scrollTop - top) / Math.max(1, h - viewH)));
      } else {
        const img = container.querySelector('img');
        const textSheet = container.querySelector('.text-sheet');
        if (textSheet) {
          page = 1;
          ratio = Math.min(1, Math.max(0, scrollTop / Math.max(1, viewer.scrollHeight - viewH)));
        } else if (img) {
          const top = img.getBoundingClientRect().top - viewTop + scrollTop;
          const h = img.offsetHeight || 1;
          page = 1;
          ratio = Math.min(1, Math.max(0, (scrollTop - top) / Math.max(1, h - viewH)));
        }
      }

      const pos = { page, ratio, scrollY: Math.round(scrollTop), total };
      this.lastKnownPosition = pos;
      return pos;
    };

    // 跳到「第 page 页 + 页内比例」
    const scrollToPage = (page, ratio) => {
      const boxes = pageBoxes();
      const targetEl = boxes.length
        ? (boxes.find(b => parseInt(b.dataset.page, 10) === page) || boxes[boxes.length - 1])
        : (container.querySelector('img') || container.querySelector('.text-sheet'));
      if (!targetEl) return;

      const viewTop = viewer.getBoundingClientRect().top;
      const top = targetEl.getBoundingClientRect().top - viewTop + viewer.scrollTop;
      const h = targetEl.offsetHeight || 1;
      const maxStop = Math.max(0, viewer.scrollHeight - viewer.clientHeight);
      const wanted = top + Math.min(1, Math.max(0, ratio)) * Math.max(0, h - viewer.clientHeight);
      const target = Math.round(Math.min(Math.max(0, wanted), maxStop));

      viewer.scrollTo({ top: target, behavior: 'smooth' });
      this.lastKnownPosition = { page, ratio, scrollY: target, total: boxes.length || this.totalPages || 1 };
    };

    // ==================== 页级书签（存进乐谱记录的 bookmarks 字段，随备份 / 云同步一起走） ====================
    const btnBookmarks = $('btnBookmarks');
    const bookmarkMask = $('bookmarkMask');
    const bmList = $('bmList');

    const updateBookmarkBadge = () => {
      const badge = $('bookmarkBadge');
      if (!badge) return;
      const count = this.bookmarks.length;
      badge.textContent = count > 9 ? '9+' : String(count);
      badge.hidden = count === 0;
      btnBookmarks.setAttribute('aria-label', count ? `本书书签，共 ${count} 个` : '本书书签');
    };

    const persistBookmarks = async () => {
      if (!this.currentScoreId) return;
      await dbService.updateScore(this.currentScoreId, { bookmarks: this.bookmarks.slice() });
      const cached = this.allScores.find(s => s.id === this.currentScoreId);
      if (cached) cached.bookmarks = this.bookmarks.slice();
    };

    const renderBookmarkList = () => {
      if (!this.bookmarks.length) {
        bmList.innerHTML = `<div class="bm-empty">还没有书签：翻到想记住的一页，点上面的「收藏当前页」</div>`;
        return;
      }
      bmList.innerHTML = '';
      this.bookmarks.slice().sort((a, b) => a.page - b.page).forEach(bm => {
        const d = new Date(bm.at || Date.now());
        const timeStr = `${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        const row = document.createElement('div');
        row.className = 'bm-row';
        row.innerHTML = `
          <div class="bm-page">第 ${bm.page} 页</div>
          <div class="bm-time">${timeStr}</div>
          <button class="bm-del">删除</button>
        `;
        row.onclick = (e) => {
          if (e.target.closest('.bm-del')) return;
          closeBookmarks();
          scrollToPage(bm.page, 0);
        };
        row.querySelector('.bm-del').onclick = async (e) => {
          e.stopPropagation();
          this.bookmarks = this.bookmarks.filter(b => b.page !== bm.page);
          await persistBookmarks();
          updateBookmarkBadge();
          renderBookmarkList();
        };
        bmList.appendChild(row);
      });
    };

    const addBookmark = async () => {
      if (!this.currentScoreId) return showToast('还没有打开的谱子');
      const page = Math.max(1, getReadingPosition().page || 1);
      const now = Date.now();
      const existing = this.bookmarks.find(b => b.page === page);
      if (existing) existing.at = now;
      else this.bookmarks.push({ page, at: now });

      // 最多留 30 个，超出按收藏时间丢最旧的
      if (this.bookmarks.length > 30) {
        this.bookmarks.sort((a, b) => a.at - b.at).splice(0, this.bookmarks.length - 30);
      }
      this.bookmarks.sort((a, b) => a.page - b.page);

      await persistBookmarks();
      updateBookmarkBadge();
      renderBookmarkList();
      showToast(`已收藏第 ${page} 页`);
    };

    const closeBookmarks = () => {
      untrackLayer('bookmarks');
      bookmarkMask.classList.remove('show');
    };
    btnBookmarks.onclick = () => {
      renderBookmarkList();
      bookmarkMask.classList.add('show');
      trackLayer('bookmarks', closeBookmarks);
    };
    $('bmClose').onclick = closeBookmarks;
    $('bmAdd').onclick = addBookmark;
    bindBackdrop(bookmarkMask, closeBookmarks);

    // ==================== 拆分建卡（独立 PDF） ====================
    const splitModalMask = $('splitModalMask');
    const splitStart = $('splitStart');
    const splitEnd = $('splitEnd');
    const splitName = $('splitName');
    const splitRangeHint = $('splitRangeHint');
    const splitInherit = $('splitInherit');
    const splitCancel = $('splitCancel');
    const splitConfirm = $('splitConfirm');
    const splitPreviewStart = $('splitPreviewStart');
    const splitPreviewEnd = $('splitPreviewEnd');
    const splitPreviewStartPage = $('splitPreviewStartPage');
    const splitPreviewEndPage = $('splitPreviewEndPage');
    const splitStartCanvas = $('splitStartCanvas');
    const splitEndCanvas = $('splitEndCanvas');
    const splitStartEmpty = $('splitStartEmpty');
    const splitEndEmpty = $('splitEndEmpty');
    const splitPickerMask = $('splitPickerMask');
    const splitPickerTitle = $('splitPickerTitle');
    const splitPickerCurrent = $('splitPickerCurrent');
    const splitPickerGrid = $('splitPickerGrid');
    const splitPickerCancel = $('splitPickerCancel');
    let splitBusy = false;
    let splitNameTouched = false;
    let splitPreviewTimer = null;
    let splitPreviewToken = 0;
    let splitPickerTarget = 'start';
    let splitInitial = null;

    const splitTotalPages = () => (this.pdfDoc && this.pdfDoc.numPages) || 0;
    const splitDefaultName = (start, end) => {
      const base = (this.currentFileName || '乐谱').trim() || '乐谱';
      return `${base} · ${start === end ? `P${start}` : `P${start}-${end}`}`;
    };

    const splitCurrentPage = () => {
      const total = splitTotalPages();
      const pos = getReadingPosition();
      return Math.min(Math.max(1, pos.page || 1), total || 1);
    };

    const splitPageValid = (n, total = splitTotalPages()) => (
      Number.isInteger(n) && n >= 1 && n <= total
    );

    // 输入一侧页码时自动纠正顺序：起始页变大就抬高结束页，结束页变小就压低起始页。
    const normalizeSplitRange = (source) => {
      const total = splitTotalPages();
      if (!total) return;
      const start = Number(splitStart.value);
      const end = Number(splitEnd.value);
      if (!splitPageValid(start, total) || !splitPageValid(end, total)) return;
      if (source === 'start' && start > end) splitEnd.value = String(start);
      if (source === 'end' && end < start) splitStart.value = String(end);
    };

    const clearSplitPreview = () => {
      splitPreviewToken++;
      clearTimeout(splitPreviewTimer);
      splitPreviewTimer = null;
      [splitStartCanvas, splitEndCanvas].forEach((canvas) => {
        canvas.width = 0;
        canvas.height = 0;
        canvas.hidden = true;
      });
      splitStartEmpty.textContent = '加载中…';
      splitEndEmpty.textContent = '加载中…';
      splitStartEmpty.hidden = false;
      splitEndEmpty.hidden = false;
    };

    const renderSplitThumb = async (pageNumber, canvas) => {
      const page = await this.pdfDoc.getPage(pageNumber);
      try {
        const base = page.getViewport({ scale: 1.0 });
        const scale = Math.min(0.8, 160 / Math.max(1, base.width));
        const vp = page.getViewport({ scale });
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
      } finally {
        if (page.cleanup) { try { page.cleanup(); } catch (err) {} }
      }
    };

    const renderSplitPreview = async () => {
      const token = ++splitPreviewToken;
      const total = splitTotalPages();
      const start = Number(splitStart.value);
      const end = Number(splitEnd.value);
      splitPreviewStartPage.textContent = total && start ? `P${start}` : 'P?';
      splitPreviewEndPage.textContent = total && end ? `P${end}` : 'P?';

      const valid = splitPageValid(start, total) && splitPageValid(end, total);
      if (!valid) {
        splitStartCanvas.hidden = true;
        splitEndCanvas.hidden = true;
        splitStartEmpty.textContent = '页码无效';
        splitEndEmpty.textContent = '页码无效';
        splitStartEmpty.hidden = false;
        splitEndEmpty.hidden = false;
        return;
      }

      splitStartCanvas.hidden = true;
      splitEndCanvas.hidden = true;
      splitStartEmpty.textContent = '加载中…';
      splitEndEmpty.textContent = '加载中…';
      splitStartEmpty.hidden = false;
      splitEndEmpty.hidden = false;
      try {
        await renderSplitThumb(start, splitStartCanvas);
        if (token !== splitPreviewToken) return;
        await renderSplitThumb(end, splitEndCanvas);
      } catch (err) {
        if (token !== splitPreviewToken) return;
        console.warn('拆分缩略图渲染失败:', err);
        splitStartEmpty.textContent = '预览失败';
        splitEndEmpty.textContent = '预览失败';
        return;
      }
      if (token !== splitPreviewToken) return;
      splitStartCanvas.hidden = false;
      splitEndCanvas.hidden = false;
      splitStartEmpty.hidden = true;
      splitEndEmpty.hidden = true;
    };

    const scheduleSplitPreview = (delay = 140) => {
      clearTimeout(splitPreviewTimer);
      splitPreviewTimer = setTimeout(renderSplitPreview, delay);
    };

    const updateSplitRange = ({ refreshName = true, refreshPreview = true } = {}) => {
      const total = splitTotalPages();
      const start = Number(splitStart.value);
      const end = Number(splitEnd.value);
      let error = '';

      if (!total) error = '原 PDF 页数不可用，请重新打开乐谱';
      else if (!Number.isInteger(start) || start < 1 || start > total) error = `起始页必须是 1–${total} 之间的整数`;
      else if (!Number.isInteger(end) || end < 1 || end > total) error = `结束页必须是 1–${total} 之间的整数`;
      else if (start > end) error = '起始页不能大于结束页';

      splitRangeHint.textContent = error
        ? error
        : `原谱共 ${total} 页 · 将抽取第 ${start}–${end} 页，共 ${end - start + 1} 页`;
      splitRangeHint.classList.toggle('error', !!error);
      splitConfirm.disabled = !!error || splitBusy;

      if (!error && refreshName && !splitNameTouched) {
        splitName.value = splitDefaultName(start, end);
      }
      if (refreshPreview && splitModalMask.classList.contains('show')) scheduleSplitPreview();
    };

    const closeSplitPicker = () => {
      untrackLayer('split-picker');
      splitPickerMask.classList.remove('show');
    };

    const openSplitPicker = (target) => {
      const total = splitTotalPages();
      if (!total) return showToast('PDF 尚未准备好，请稍后再试');
      splitPickerTarget = target === 'end' ? 'end' : 'start';
      const input = splitPickerTarget === 'start' ? splitStart : splitEnd;
      const selected = Number(input.value);
      const current = splitCurrentPage();
      splitPickerTitle.textContent = splitPickerTarget === 'start' ? '选择起始页' : '选择结束页';
      splitPickerCurrent.textContent = `使用当前阅读页 P${current}`;
      splitPickerCurrent.dataset.page = String(current);

      splitPickerGrid.innerHTML = '';
      for (let i = 1; i <= total; i++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'split-page-btn';
        if (i === selected) btn.classList.add('selected');
        if (i === current) btn.classList.add('current');
        btn.dataset.page = String(i);
        btn.textContent = String(i);
        btn.setAttribute('aria-label', `第 ${i} 页`);
        splitPickerGrid.appendChild(btn);
      }
      splitPickerMask.classList.add('show');
      trackLayer('split-picker', closeSplitPicker);
      requestAnimationFrame(() => {
        const selectedBtn = splitPickerGrid.querySelector('.split-page-btn.selected');
        if (selectedBtn) selectedBtn.scrollIntoView({ block: 'center' });
      });
    };

    const applySplitPage = (page) => {
      const total = splitTotalPages();
      if (!splitPageValid(page, total)) return;
      if (splitPickerTarget === 'start') {
        splitStart.value = String(page);
        const end = Number(splitEnd.value);
        if (splitPageValid(end, total) && end < page) splitEnd.value = String(page);
      } else {
        splitEnd.value = String(page);
        const start = Number(splitStart.value);
        if (splitPageValid(start, total) && start > page) splitStart.value = String(page);
      }
      closeSplitPicker();
      updateSplitRange();
    };

    const readSplitForm = () => ({
      start: splitStart.value,
      end: splitEnd.value,
      name: splitName.value
    });

    const closeSplitModal = async (opts = {}) => {
      if (splitBusy) return;
      if (!opts.force && splitInitial && formChanged(splitInitial, readSplitForm())) {
        const ok = await confirmDiscard('放弃本次拆分？', '已修改的页码或名称不会保存。');
        if (!ok) return;
      }
      closeSplitPicker();
      clearSplitPreview();
      untrackLayer('split-modal');
      splitInitial = null;
      splitModalMask.classList.remove('show');
    };

    const openSplitModal = () => {
      if (!this.currentScoreId || !this.currentFileBlob) return showToast('还没有打开的 PDF');
      const total = splitTotalPages();
      if (!total) return showToast('PDF 尚未准备好，请稍后再试');

      const current = splitCurrentPage();
      splitBusy = false;
      splitNameTouched = false;
      splitStart.disabled = false;
      splitEnd.disabled = false;
      splitName.disabled = false;
      splitCancel.disabled = false;
      splitConfirm.disabled = false;
      splitConfirm.textContent = '建卡';
      splitStart.max = String(total);
      splitEnd.max = String(total);
      splitStart.value = String(current);
      splitEnd.value = String(current);
      splitInherit.textContent = this.currentTags.length
        ? `将沿用标签：${this.currentTags.join('，')}`
        : '新卡暂无标签，可建卡后在书架编辑';
      closeSplitPicker();
      clearSplitPreview();
      splitInitial = null;
      splitModalMask.classList.add('show');
      updateSplitRange();
      splitInitial = readSplitForm();
      trackLayer('split-modal', closeSplitModal);
      scheduleSplitPreview(0);
    };

    splitStart.oninput = () => { normalizeSplitRange('start'); updateSplitRange(); };
    splitEnd.oninput = () => { normalizeSplitRange('end'); updateSplitRange(); };
    splitName.oninput = () => { splitNameTouched = true; };
    splitPreviewStart.onclick = () => openSplitPicker('start');
    splitPreviewEnd.onclick = () => openSplitPicker('end');
    splitPickerGrid.onclick = (e) => {
      const btn = e.target.closest('.split-page-btn');
      if (!btn) return;
      applySplitPage(Number(btn.dataset.page));
    };
    splitPickerCurrent.onclick = () => applySplitPage(Number(splitPickerCurrent.dataset.page));
    splitPickerCancel.onclick = closeSplitPicker;
    bindBackdrop(splitPickerMask, closeSplitPicker);
    splitCancel.onclick = closeSplitModal;
    bindBackdrop(splitModalMask, closeSplitModal);

    splitConfirm.onclick = async () => {
      if (splitBusy) return;
      updateSplitRange({ refreshName: false });
      if (splitConfirm.disabled) return;

      const start = Number(splitStart.value);
      const end = Number(splitEnd.value);
      const name = splitName.value.trim();
      if (!name) { splitName.focus({ preventScroll: true }); return showToast('请输入新卡名称'); }

      splitBusy = true;
      splitStart.disabled = true;
      splitEnd.disabled = true;
      splitName.disabled = true;
      splitCancel.disabled = true;
      splitConfirm.disabled = true;
      splitPreviewStart.disabled = true;
      splitPreviewEnd.disabled = true;
      closeSplitPicker();
      splitConfirm.textContent = '正在建卡...';
      loading.textContent = '正在拆分 PDF...';
      loading.classList.add('show');

      let created = false;
      try {
        const result = await splitPdfPages(this.currentFileBlob, start, end, name);
        const fileName = /\.pdf$/i.test(name) ? name : `${name}.pdf`;
        const fileHash = await hashBlob(result.blob);
        await dbService.addScore(fileName, result.blob, { tags: this.currentTags.slice(), fileHash });
        created = true;
        try { await this.loadShelf(); } catch (err) { console.warn('建卡后刷新书架失败', err); }
        untrackLayer('split-modal');
        splitInitial = null;
        splitModalMask.classList.remove('show');
        clearSplitPreview();
        showToast(`已建卡：${name} · ${result.pageCount} 页（原谱保留）`);
      } catch (err) {
        console.error(err);
        if (created) {
          untrackLayer('split-modal');
          splitInitial = null;
          splitModalMask.classList.remove('show');
          clearSplitPreview();
          showToast('已建卡，但书架刷新失败');
        } else {
          const msg = /encrypt/i.test(err && err.message ? err.message : '')
            ? '该 PDF 已加密，暂不支持拆分'
            : (err && err.message ? err.message : 'PDF 拆分失败');
          await showAlert(msg, { title: '无法拆分' });
        }
      } finally {
        splitBusy = false;
        loading.classList.remove('show');
        splitStart.disabled = false;
        splitEnd.disabled = false;
        splitName.disabled = false;
        splitCancel.disabled = false;
        splitPreviewStart.disabled = false;
        splitPreviewEnd.disabled = false;
        splitConfirm.textContent = '建卡';
        updateSplitRange({ refreshName: false });
      }
    };

    btnSplit.onclick = openSplitModal;

    // 统一的进度写库入口（手动按钮 / 打卡 / 定时兜底 / 返回书架 共用）
    const saveReadingProgress = async (withToast) => {
      if (!this.currentScoreId) return false;
      const pos = getReadingPosition();
      const readAt = Date.now();
      await dbService.updateScore(this.currentScoreId, {
        lastReadPage: pos.page,
        lastReadPageRatio: pos.ratio,
        lastReadScrollY: pos.scrollY,
        lastReadAt: readAt
      });
      // 同步内存记录：返回书架时 closeReader 不重新读库，「最近阅读」排序需用最新时间即时重排
      const memScore = this.allScores.find((s) => s.id === this.currentScoreId);
      if (memScore) memScore.lastReadAt = readAt;
      this.lastKnownPosition = pos;
      if (withToast) {
        if (this.currentFormat === SCORE_FORMAT.TEXT) showToast('已保存文本谱阅读位置');
        else showToast(pos.total > 1 ? `已保存：第 ${pos.page} 页 / 共 ${pos.total} 页` : `已保存当前阅读位置`);
      }
      return true;
    };

    // 打开乐谱瞬间记录「最近阅读」时间（touch:false 不刷 updatedAt，避免把打开动作算成内容修改）；
    // 写库 + 同步内存，不阻塞阅读渲染；GP-lite 整页跳转前必须 await，否则页面卸载会丢未完成的 IndexedDB 写。
    const touchScoreRead = async (scoreId) => {
      if (!scoreId) return;
      const readAt = Date.now();
      try {
        await dbService.updateScore(scoreId, { lastReadAt: readAt }, { touch: false });
      } catch (err) { console.warn('更新最近阅读时间失败', err); return; }
      const memScore = this.allScores.find((s) => s.id === scoreId);
      if (memScore) memScore.lastReadAt = readAt;
    };
    this.touchScoreRead = touchScoreRead;

    // 弱自动兜底：每 5 分钟存一次（仅在阅读页可见时才写，避免隐藏时写 0）
    const stopAutoSave = () => {
      if (this.autoSaveTimer) { clearInterval(this.autoSaveTimer); this.autoSaveTimer = null; }
    };
    const startAutoSave = () => {
      stopAutoSave();
      this.autoSaveTimer = setInterval(() => {
        if (!this.currentScoreId || !viewer.offsetParent) return;
        saveReadingProgress(false).catch(err => console.warn('自动保存进度失败', err));
      }, 5 * 60 * 1000);
    };

    // 翻页热区定位：随 viewer 顶部对齐，只在谱面中线附近保留一小段可点区域
    const positionNavZones = () => {
      const hostTop = this.getBoundingClientRect().top;
      const viewerRect = viewer.getBoundingClientRect();
      const top = Math.max(0, Math.round(viewerRect.top - hostTop));
      const zoneH = 170;
      const centered = top + Math.max(0, Math.round((viewerRect.height - zoneH) / 2));
      $('navPrev').style.top = centered + 'px';
      $('navNext').style.top = centered + 'px';
    };
    window.addEventListener('resize', positionNavZones);
    this.positionNavZones = positionNavZones;

    const hideProgressBanner = () => {
      const banner = $('progressBanner');
      if (!banner) return;
      clearTimeout(this.bannerTimer);
      banner.classList.remove('show');
      this.bannerTimer = setTimeout(() => { banner.style.display = 'none'; }, 260);
    };

    const showProgressBanner = (page, savedAt, total, onJump) => {
      const banner = $('progressBanner');
      const text = $('pbText');
      if (!banner || !text) return;

      // 提示条始终落在工具栏真实高度之下，窄屏工具栏换行时也不会盖住「书签」
      const toolbar = $('readerToolbar');
      const toolbarH = toolbar ? toolbar.offsetHeight : 0;
      banner.style.top = `${toolbarH + 10}px`;

      let when = '';
      if (savedAt) {
        const d = new Date(savedAt);
        when = `${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      }
      const pageText = (total > 1) ? `第 ${page} 页` : '的位置';
      text.textContent = when ? `上次读到${pageText} · ${when}` : `上次读到${pageText}`;
      text.onclick = () => { onJump(); hideProgressBanner(); };

      // 清掉上一次隐藏留下的定时器，避免刚显示就被关掉
      clearTimeout(this.bannerTimer);
      banner.classList.remove('show');
      banner.style.display = 'flex';
      requestAnimationFrame(() => banner.classList.add('show'));
      // 与底部“已恢复上次练习速度”提示保持一致：停留 2 秒
      this.bannerTimer = setTimeout(() => hideProgressBanner(), 2000);
    };

    $('pbClose').onclick = () => hideProgressBanner();

    // 用户自己一开始滚动就收起提示条，别挡视线
    viewer.addEventListener('scroll', () => {
      const banner = $('progressBanner');
      if (banner && banner.classList.contains('show') && viewer.scrollTop > 40) hideProgressBanner();
      scheduleTextHighlight();
    }, { passive: true });

    // ==================== 文本谱渲染 ====================
    const appendInlineChords = (el, text) => {
      // [C] 和弦原样保留括号，只上色，不重排歌词，保证空格与和弦位置不变
      const parts = String(text).split(/(\[[^\]\n]{1,24}\])/g);
      parts.forEach((part) => {
        if (!part) return;
        if (/^\[[^\]\n]{1,24}\]$/.test(part)) {
          const span = document.createElement('span');
          span.className = 'chord-token';
          span.textContent = part;
          el.appendChild(span);
        } else {
          el.appendChild(document.createTextNode(part));
        }
      });
    };

    const buildTextSheet = (parsed) => {
      const sheet = document.createElement('div');
      sheet.className = 'text-sheet';

      const head = document.createElement('div');
      head.className = 'text-head';
      const title = document.createElement('h2');
      title.className = 'text-title';
      title.textContent = parsed.meta.title || '未命名文本谱';
      head.appendChild(title);

      const subBits = [];
      if (parsed.meta.artist) subBits.push(parsed.meta.artist);
      if (parsed.meta.capo) subBits.push(`Capo ${parsed.meta.capo}`);
      if (parsed.meta.key) subBits.push(`Key ${parsed.meta.key}`);
      if (subBits.length) {
        const sub = document.createElement('p');
        sub.className = 'text-sub';
        sub.textContent = subBits.join(' · ');
        head.appendChild(sub);
      }
      sheet.appendChild(head);

      const blocks = parsed.blocks.slice();
      if (blocks[0] && blocks[0].type === 'section' && blocks[0].text === parsed.meta.title) blocks.shift();

      if (!blocks.length) {
        const empty = document.createElement('div');
        empty.className = 'text-block note';
        empty.textContent = '这份文本谱没有可显示的正文。';
        sheet.appendChild(empty);
        return sheet;
      }

      blocks.forEach((block) => {
        const el = document.createElement('div');
        el.className = `text-block ${block.type}`;
        if (block.type === 'empty') {
          el.textContent = '';
          el.setAttribute('aria-hidden', 'true');
        } else if (block.type === 'divider') {
          el.textContent = '';
          el.setAttribute('aria-hidden', 'true');
        } else if (block.type === 'line') {
          appendInlineChords(el, block.text);
        } else {
          el.textContent = block.text;
        }
        sheet.appendChild(el);
      });
      return sheet;
    };

    const renderTextScore = async (fileBlob, fileName) => {
      this.currentFormat = SCORE_FORMAT.TEXT;
      this.totalPages = 1;
      container.style.padding = '0';
      container.style.width = '100%';
      const parsed = parseTextScore(await readTextBlob(fileBlob), fileName);
      const sheet = buildTextSheet(parsed);
      container.appendChild(sheet);
      container.style.setProperty('--text-scale', String(this.scale));
      requestAnimationFrame(() => {
        updateTextHighlight();
        applyScale();
      });
      return parsed;
    };

    const updateTextHighlight = () => {
      if (this.currentFormat !== SCORE_FORMAT.TEXT) return;
      const blocks = Array.from(container.querySelectorAll('.text-sheet .text-block'));
      if (!blocks.length) return;
      const viewRect = viewer.getBoundingClientRect();
      const probe = viewer.scrollTop + viewer.clientHeight * 0.46;
      let target = blocks[0];
      for (const block of blocks) {
        if (!block.offsetHeight && block.classList.contains('empty')) continue;
        const top = block.getBoundingClientRect().top - viewRect.top + viewer.scrollTop;
        if (top <= probe) target = block;
        else break;
      }
      if (!target) return;
      const current = container.querySelector('.text-sheet .text-block.current');
      if (current === target) return;
      if (current) current.classList.remove('current');
      target.classList.add('current');
    };

    const scheduleTextHighlight = () => {
      if (this.currentFormat !== SCORE_FORMAT.TEXT || this.textHighlightRaf) return;
      this.textHighlightRaf = requestAnimationFrame(() => {
        this.textHighlightRaf = null;
        updateTextHighlight();
      });
    };

    const appendGpLiteBuildHint = (params) => {
      if (BUILD_STAMP) {
        params.set('v', BUILD_STAMP);
        return;
      }
      const dev = new URLSearchParams(location.search).get('dev');
      if (dev) params.set('dev', dev);
    };

    const appendNativeAppParam = (params) => {
      const native = !!(window.Capacitor
        && typeof window.Capacitor.isNativePlatform === 'function'
        && window.Capacitor.isNativePlatform());
      if (native) params.set('app', '1');
    };

    const openGpLiteDraft = async (text, name, format, scoreId = '') => {
      localStorage.setItem('gs-gp-lite-source', text);
      localStorage.setItem('gs-gp-lite-name', name);
      localStorage.setItem('gs-gp-lite-format', format);
      const params = new URLSearchParams({ draft: '1' });
      appendNativeAppParam(params);
      if (scoreId !== '' && scoreId != null) params.set('scoreId', String(scoreId));
      appendGpLiteBuildHint(params);
      saveShelfSession();
      // 整页跳转前先落「最近阅读」时间，否则页面卸载会丢未完成的 IndexedDB 写
      await touchScoreRead(scoreId);
      location.href = new URL(`gp-lite/player.html?${params.toString()}`, location.href).href;
    };

    const openGpLiteRecord = async (score) => {
      const id = score?.id || score?.scoreId || '';
      if (id === '' || id == null) { showToast('乐谱记录不可用'); return; }
      const params = new URLSearchParams({ scoreId: String(id), format: 'gp' });
      appendNativeAppParam(params);
      appendGpLiteBuildHint(params);
      saveShelfSession();
      await touchScoreRead(id);
      location.href = new URL(`gp-lite/player.html?${params.toString()}`, location.href).href;
    };

    this.openGpLiteFromScore = async (score) => {
      if (!score || !score.fileBlob) { showToast('乐谱文件不可用'); return; }
      const rawName = score.name || score.fileBlob.name || '';
      if (isGpScore(rawName)) {
        await openGpLiteRecord(score);
        return;
      }
      try {
        const text = await readTextBlob(score.fileBlob);
        const format = gpLiteFormat(rawName);
        await openGpLiteDraft(text, rawName || `未命名.${format}`, format, score.id || score.scoreId || '');
      } catch (err) {
        console.error('GP-lite 打开失败', err);
        showToast('GP-lite 打开失败');
      }
    };

    this.openScore = async (fileBlob, fileName, fileId, tags, scoreData, opts = {}) => {
      this.currentFileName = fileName.replace(/\.[^/.]+$/, ""); 
      this.currentFileNameWithExt = fileName;
      this.currentScoreId = fileId;
      this.currentFileBlob = fileBlob;
      this.currentTags = Array.isArray(tags) ? tags.slice() : [];
      this.closingReader = false;
      const format = detectScoreFormat(fileName, fileBlob && fileBlob.type, scoreData && scoreData.format);
      const isPdf = format === SCORE_FORMAT.PDF;
      const isText = format === SCORE_FORMAT.TEXT;
      const playable = isGpLiteScore(fileName);
      this.currentFormat = format;
      if (!format) { showToast('不支持的文件格式'); return; }
      btnSplit.style.display = isPdf ? 'flex' : 'none';
      btnGpLite.style.display = playable ? 'flex' : 'none';
      untrackLayer('split-modal');
      untrackLayer('split-picker');
      untrackLayer('bookmarks');
      $('splitModalMask').classList.remove('show');

      // 载入这份谱已有的书签（存于乐谱记录里，随备份 / 云同步一起走）
      this.bookmarks = (!isText && scoreData && Array.isArray(scoreData.bookmarks))
        ? scoreData.bookmarks
            .filter(b => b && Number(b.page) > 0)
            .map(b => ({ page: Number(b.page), at: Number(b.at) || 0 }))
        : [];
      if (typeof updateBookmarkBadge === 'function') updateBookmarkBadge();
      $('bookmarkMask').classList.remove('show');
      
      // 首次从书架进入阅读器前保存滚动位置（切歌时已在阅读态，不覆盖），供「最近阅读」返回重排后恢复
      if (!this.classList.contains('reading')) this.shelfScrollBeforeReader = shelfView.scrollTop || 0;
      shelfView.style.display = 'none';
      filterBar.style.display = 'none';
      this.classList.add('reading');
      readerTitle.textContent = this.currentFileName || '阅读';
      setReaderMoreOpen(false);
      trackLayer('reader', () => this.closeReader(), { blocksNavigation: false });
      
      btnBack.style.display = 'flex'; btnLog.style.display = 'flex'; viewer.style.display = 'block'; miniMetronome.style.display = 'flex'; 
      $('btnSavePos').style.display = 'flex';
      $('btnBookmarks').style.display = isText ? 'none' : 'flex';
      $('navPrev').classList.add('show'); $('navNext').classList.add('show');
      // 阅读器进入即铺满应用视口；Android 返回直接回书架，不再保留第二层全屏返回。
      this.setReaderFullscreen(true);
      
      if (miniMetronome.classList.contains('advanced')) miniMetronome.classList.remove('advanced');
      miniMetronome.classList.remove('faded'); // 刚打开文件时保持实体化
      zoomControls.classList.remove('faded');
      clearTimeout(this.mmAutoCollapseTimer);

      if (this.currentObjectUrl) URL.revokeObjectURL(this.currentObjectUrl);
      if (this.destroyPdf) this.destroyPdf();
      if (this.observer) { this.observer.disconnect(); this.observer = null; }
      container.innerHTML = ''; this.scale = 1; applyScale();
      viewer.scrollTop = 0; viewer.scrollLeft = 0;
      
      this.totalPages = 0;
      this.lastKnownPosition = null;
      hideProgressBanner();
      this.updateSinglePageFullscreen();

      // 关键修复：向数据库要「最新」记录，不要用书架里的旧快照
      let fresh = null;
      try { fresh = await dbService.getScore(fileId); } catch (e) { console.warn('读取乐谱记录失败', e); }
      if (!fresh && scoreData) fresh = scoreData;

      try {
        const lastLog = await dbService.getLatestLogByName(this.currentFileName);
        if (lastLog && lastLog.bpm) { updateMmBpm(lastLog.bpm, true); showToast(`已恢复上次练习速度：${this.mmBpm} BPM`); }
      } catch(e) { console.error(e); }

      // 统一渲染：PDF 与图片共用同一个滚动容器，父级才能拿到真实 scrollTop
      zoomControls.style.display = 'flex';
      container.style.removeProperty('padding'); container.style.height = ''; container.style.position = 'static';

      if (isPdf) {
        try { await renderPDFLazy(fileBlob); } catch (err) { await showAlert(err.message, { title: '无法打开乐谱' }); }
      } else if (isText) {
        try { await renderTextScore(fileBlob, fileName); } catch (err) { await showAlert(err.message, { title: '无法打开文本谱' }); }
      } else {
        this.currentObjectUrl = URL.createObjectURL(fileBlob);
        const img = document.createElement('img'); img.src = this.currentObjectUrl; img.draggable = false;
        container.appendChild(img);
        this.totalPages = 1;
        // 图片必须解码完才有真实高度，否则算出来的恢复位置恒为 0
        await new Promise((resolve) => {
          if (img.complete && img.naturalHeight) return resolve();
          img.onload = () => resolve();
          img.onerror = () => resolve();
        });
      }
      this.updateSinglePageFullscreen();

      // 恢复阅读进度：按「页码 + 页内比例」，换缩放/换屏宽都不会偏
      const savedPage = fresh ? (fresh.lastReadPage || 0) : 0;
      const savedRatio = fresh ? (fresh.lastReadPageRatio || 0) : 0;
      const savedScrollY = fresh ? (fresh.lastReadScrollY || 0) : 0;
      const savedAt = fresh ? (fresh.lastReadAt || 0) : 0;

      if (savedPage > 0) {
        if (opts.autoRestore) {
          // 翻页切换（上一本/下一本）：直接回到上次位置，不再弹提示条
          scrollToPage(savedPage, savedRatio);
        } else {
          showProgressBanner(savedPage, savedAt, this.totalPages, () => scrollToPage(savedPage, savedRatio));
        }
      } else if (savedScrollY > 0) {
        // 兼容旧数据：只有像素值，没有页码
        if (opts.autoRestore) {
          viewer.scrollTo({ top: savedScrollY, behavior: 'smooth' });
        } else {
          showProgressBanner(1, savedAt, this.totalPages, () => {
            viewer.scrollTo({ top: savedScrollY, behavior: 'smooth' });
          });
        }
      }

      // 阅读模式收尾：热区对齐 + 启动 5 分钟兜底自动保存
      if (isText) requestAnimationFrame(scheduleTextHighlight);
      positionNavZones();
      startAutoSave();
      // 读谱期间保持屏幕常亮，直到返回书架 / 切走读谱页
      wakeLock.acquire('reader');
      // 打开瞬间即记「最近阅读」（须在上面 fresh 进度恢复读取之后，避免污染「上次阅读时间」提示）
      await touchScoreRead(fileId || (scoreData && scoreData.id) || '');
    };

    const closeReader = async () => {
      if (!this.classList.contains('reading') || this.closingReader) return;
      this.closingReader = true;
      // 弱自动兜底之一：返回书架时强制保存一次，防止意外退出丢位置
      if (this.currentScoreId) {
        try { await saveReadingProgress(false); } catch (e) { console.warn('返回时保存进度失败', e); }
      }
      stopAutoSave();
      wakeLock.release('reader');
      hideProgressBanner();
      this.lastKnownPosition = null;

      if (this.setZenLock) this.setZenLock(false);
      if (this.textHighlightRaf) { cancelAnimationFrame(this.textHighlightRaf); this.textHighlightRaf = null; }
      this.currentFormat = '';
      container.style.removeProperty('--text-scale');

      $('btnSavePos').style.display = 'none';
      $('btnBookmarks').style.display = 'none';
      $('btnSplit').style.display = 'none';
      btnGpLite.style.display = 'none';
      $('splitModalMask').classList.remove('show');
      $('bookmarkMask').classList.remove('show');
      $('navPrev').classList.remove('show'); $('navNext').classList.remove('show');

      viewer.style.display = 'none'; zoomControls.style.display = 'none'; btnLog.style.display = 'none'; miniMetronome.style.display = 'none';
      if (this.setReaderFullscreen) this.setReaderFullscreen(false);
      if (this.stopMiniMetronome) this.stopMiniMetronome();
      if (miniMetronome.classList.contains('advanced')) miniMetronome.classList.remove('advanced');
      miniMetronome.classList.remove('faded');
      zoomControls.classList.remove('faded');
      clearTimeout(this.mmAutoCollapseTimer);

      btnBack.style.display = 'none'; shelfView.style.display = 'grid'; filterBar.style.display = 'flex';
      this.classList.remove('reading');
      // 「最近阅读」排序：返回书架时按最新 lastReadAt 重排并保持滚动位置；其他排序不依赖阅读时间，保留原 DOM 与位置
      if (this.sortMode === 'recent') {
        const keepScroll = shelfView.scrollTop || this.shelfScrollBeforeReader || 0;
        this.renderList();
        const restoreScroll = () => { shelfView.scrollTop = keepScroll; };
        requestAnimationFrame(() => requestAnimationFrame(restoreScroll));
        setTimeout(restoreScroll, 140); // 封面 / 字体首帧后高度校正，与 loadShelf 恢复范式一致
        this.shelfScrollBeforeReader = 0;
      }
      setReaderMoreOpen(false);
      if (this.observer) this.observer.disconnect();
      if (this.destroyPdf) this.destroyPdf();
      this.currentFileBlob = null;
      this.currentTags = [];
      untrackLayer('split-modal');
      untrackLayer('split-picker');
      untrackLayer('bookmarks');
      untrackLayer('reader');
      this.closingReader = false;
    };
    this.closeReader = closeReader;
    btnBack.onclick = () => closeReader();

    btnGpLite.onclick = async () => {
      if (!this.currentFileBlob) return;
      try {
        const text = await readTextBlob(this.currentFileBlob);
        const rawName = this.currentFileBlob.name || this.currentFileNameWithExt || '';
        const format = gpLiteFormat(rawName);
        const name = rawName || `${this.currentFileName || '未命名'}.${format}`;
        await openGpLiteDraft(text, name, format, this.currentScoreId || '');
      } catch (err) {
        console.error('GP-lite 打开失败', err);
        showToast('GP-lite 打开失败');
      }
    };

    let logInitial = null;
    const readLogForm = () => ({
      name: $('logName').value,
      time: $('logTime').value,
      bpm: $('logBpm').value,
      saveProgress: $('logSaveProgress').checked ? '1' : '0'
    });
    const closeLogModal = async (opts = {}) => {
      if (!logModalMask.classList.contains('show')) return;
      if (!opts.force && logInitial && formChanged(logInitial, readLogForm())) {
        const ok = await confirmDiscard('放弃本次记录？', '已填写的练习内容不会保存。');
        if (!ok) return;
      }
      untrackLayer('log-modal');
      logInitial = null;
      logModalMask.classList.remove('show');
    };
    $('logCancel').onclick = closeLogModal;
    bindBackdrop(logModalMask, closeLogModal);

    // 手动档：一键存进度（与「打卡」互补——只想存位置时不用编练习时长）
    $('btnSavePos').onclick = async () => {
      if (!this.currentScoreId) return showToast('还没有打开的谱子');
      const btn = $('btnSavePos');
      btn.disabled = true;
      try { await saveReadingProgress(true); }
      catch (err) { console.error(err); showToast('保存进度失败，请重试'); }
      finally { btn.disabled = false; }
    };

    btnLog.onclick = () => {
      $('logName').value = this.currentFileName; $('logBpm').value = this.mmBpm; $('logTime').value = '';
      // 打开弹窗时快照当前阅读位置并展示出来
      const pos = getReadingPosition();
      $('logProgressText').textContent = this.currentFormat === SCORE_FORMAT.TEXT
        ? (pos.ratio > 0 ? `文本谱 · 约 ${Math.round(pos.ratio * 100)}%` : '文本谱 · 开头')
        : ((pos.total > 1) ? `第 ${pos.page} 页 / 共 ${pos.total} 页` : '第 1 页');
      logInitial = readLogForm();
      logModalMask.classList.add('show');
      trackLayer('log-modal', closeLogModal);
    };
    $('logConfirm').onclick = async () => {
      const name = $('logName').value.trim(), time = $('logTime').value.trim(), bpm = $('logBpm').value.trim();
      const saveProgress = $('logSaveProgress').checked;
      const hasTime = !!time && !isNaN(time) && Number(time) > 0;

      if (!name) return showToast('请输入练习内容');
      if (!hasTime && !saveProgress) return showToast('请输入练习时长，或勾选保存阅读进度');

      const pos = getReadingPosition();
      const confirmBtn = $('logConfirm');
      confirmBtn.disabled = true;

      try {
        // 1) 先写进度（用户勾选时才写）—— 与手动按钮共用同一入口
        if (saveProgress) {
          if (!this.currentScoreId) return showToast('还没有打开的谱子，无法保存进度');
          await saveReadingProgress(false);
        }

        // 2) 再写练习日志（填了合法时长才写），带上阅读位置，便于回溯
        if (hasTime) {
          await dbService.addLog({
            name: name,
            minutes: parseInt(time, 10),
            bpm: bpm ? parseInt(bpm, 10) : null,
            scoreId: this.currentScoreId,
            page: pos.page,
            pageRatio: pos.ratio,
            totalPages: pos.total
          });
          window.dispatchEvent(new CustomEvent('log-updated'));
        }

        untrackLayer('log-modal');
        logInitial = null;
        logModalMask.classList.remove('show');
        if (hasTime && saveProgress) showToast(`打卡完成，已记到第 ${pos.page} 页`);
        else if (hasTime) showToast('打卡成功！');
        else showToast(`已记录阅读进度：第 ${pos.page} 页`);
      } catch (err) {
        console.error('保存失败', err);
        showToast('保存失败，请重试');
      } finally {
        confirmBtn.disabled = false;
      }
    };

    $('editConfirm').onclick = async () => {
      const state = this.editModalState;
      if (!state) return;
      const newName = $('editName').value.trim();
      if (!newName) return showToast('名称不能为空');
      const newTags = uniqueTags(state.draft || []);
      await dbService.updateScore(state.scoreId, { name: newName, tags: newTags });
      untrackLayer('edit-modal');
      this.editModalState = null;
      editInitial = null;
      showToast('修改成功');
      editModalMask.classList.remove('show');
      this.loadShelf();
    };

    $('editDeleteBtn').onclick = async () => {
      const state = this.editModalState;
      if (!state) return;
      const score = this.allScores.find(s => s.id === state.scoreId);
      if (!score) return;
      const deleted = await confirmDeleteScore(score);
      if (deleted) {
        untrackLayer('edit-modal');
        this.editModalState = null;
        editInitial = null;
        editModalMask.classList.remove('show');
        showToast('已删除');
        this.loadShelf();
      }
    };

    editTags.oninput = () => {
      const state = this.editModalState;
      if (!state) return;
      state.draft = uniqueTags(parseTagInput(editTags.value));
      renderEditQuick();
    };

    $('editCancel').onclick = closeEditModal;
    bindBackdrop(editModalMask, closeEditModal);

    // 核心修复：极其宽容的文件过滤逻辑
    const handleFiles = async (filesArray, { extraNotice = '' } = {}) => {
      if (!filesArray || filesArray.length === 0) return;
      loading.textContent = `正在导入 ${filesArray.length} 个文件...`; loading.classList.add('show');
      
      let addedCount = 0;
      let dupCount = 0;
      let failCount = 0;
      const importErrors = [];
      
      try {
        const existingScores = await dbService.getAllScores();
        for (const file of filesArray) {
          const importName = (file.name || '').trim() || '未命名乐谱';
          let format = detectScoreFormat(importName, file.type);
          // Android 文件选择器遇到超长文件名时可能截断 .pdf 后缀，
          // 且部分来源的 MIME 是 application/octet-stream；此时用文件头兜底。
          if (!format && await isPdfBlob(file)) format = SCORE_FORMAT.PDF;
          // 文件名 / 扩展名 / MIME 都无法判断时，读前 8 KB 看是否为 GTM / ChordPro。
          let sniffedKind = '';
          if (!format) {
            const sniffed = await sniffScoreText(file);
            if (sniffed.kind) {
              format = SCORE_FORMAT.TEXT;
              sniffedKind = sniffed.kind;
            }
          }
          const storedName = sniffedKind ? withScoreExtension(importName, sniffedKind) : importName;
          if (format) {
            let gpMeta = null;
            if (format === SCORE_FORMAT.GP) {
              loading.textContent = `正在解析 GP 谱 ${importName}...`;
              try {
                const inspected = await inspectGpFile(file);
                gpMeta = {
                  format: inspected.format,
                  title: inspected.title,
                  measures: inspected.measures,
                  tuning: inspected.tuning,
                  playOrder: inspected.playOrder,
                  trackIndex: inspected.trackIndex,
                  trackIds: inspected.trackIds,
                  trackNames: inspected.trackNames,
                  trackCount: inspected.trackCount,
                  selectedTrackId: inspected.selectedTrackId
                };
              } catch (gpErr) {
                console.error('GP 解析失败:', importName, gpErr);
                importErrors.push(`${importName}：${gpErr.message}`);
                failCount++;
                continue;
              }
            }
            let fileHash = '';
            try {
              loading.textContent = `正在校验 ${importName}...`;
              fileHash = await hashBlob(file);
            } catch (hashErr) {
              // 哈希失败不阻断导入，退回名称 + 大小判重
              console.warn('[导入] 计算文件哈希失败:', importName, hashErr.message);
            }

            const duplicate = await findDuplicateScore(existingScores, file, fileHash);
            if (duplicate) {
              dupCount++;
              continue;
            }
            
            try {
              const id = await dbService.addScore(storedName, file, { fileHash, format, gpMeta });
              existingScores.push({ id, name: storedName, fileBlob: file, fileHash, format, gpMeta });
              addedCount++;
            } catch (err) {
              console.error('保存文件失败:', importName, err);
              failCount++;
            }
          } else {
            failCount++;
          }
        }
        
        let msg = `导入完成: 成功 ${addedCount} 本`;
        if (dupCount > 0) msg += `, 跳过重复 ${dupCount} 本`;
        if (failCount > 0) msg += `, 失败/不支持 ${failCount} 本`;
        
        if (addedCount > 0 || dupCount > 0) {
          showToast(msg + extraNotice);
        } else {
          showToast('没有找到支持的格式或全部导入失败' + extraNotice);
        }
        if (importErrors.length) {
          await showAlert(importErrors.join('\n'), { title: '部分 GP 谱无法导入' });
        }
        
        this.loadShelf();
      } catch (err) {
        console.error(err);
        showToast(`导入出错：${err.message}`);
      } finally {
        loading.classList.remove('show'); 
      }
    };

    // 核心修复：先将 FileList 转为真正的 Array 拷贝，然后再清空 input 的值，防止异步操作中文件被浏览器销毁！
    const handleInputChange = (e) => {
      const input = e.target;
      const files = Array.from(input.files);
      input.value = ''; 
      closeActionSheet();
      if (input.id === 'inputGallery') {
        const { files: limited, truncated } = takeGalleryFiles(files);
        handleFiles(limited, {
          extraNotice: truncated ? '，一次最多 20 张，已取前 20 张' : ''
        });
        return;
      }
      handleFiles(files); 
    };

    $('inputSingleFile').onchange = handleInputChange;
    $('inputFolder').onchange = handleInputChange;
    $('inputCamera').onchange = handleInputChange;
    $('inputGallery').onchange = handleInputChange;
    $('inputMobileFile').onchange = handleInputChange;
    
    btnImportMain.onclick = () => {
      if (this.isMobile) {
        actionSheetMask.classList.add('show');
        trackLayer('import-sheet', closeActionSheet);
      } else {
        $('inputSingleFile').click();
      }
    };
    $('btnFolderMain').onclick = () => $('inputFolder').click();
    $('btnCancel').onclick = closeActionSheet;
    $('btnCamera').onclick = () => {
      closeActionSheet();
      $('inputCamera').click();
    };
    $('btnMobileFile').onclick = () => {
      closeActionSheet();
      $('inputMobileFile').click();
    };
    $('btnGallery').onclick = async () => {
      closeActionSheet();

      if (!isNativeGalleryAvailable()) {
        $('inputGallery').click();
        return;
      }

      try {
        const result = await pickGalleryImages({
          limit: 20,
          onPicked: () => {
            loading.textContent = '正在读取照片...';
            loading.classList.add('show');
          }
        });

        const notices = [];
        if (result.failed > 0) notices.push(`${result.failed} 张读取失败`);
        if (result.truncated > 0) notices.push(`已取前 20 张`);
        await handleFiles(result.files, {
          extraNotice: notices.length ? `，${notices.join('，')}` : ''
        });
      } catch (err) {
        if (err && err.code === 'PICK_CANCELLED') return;
        if (err && err.code === 'PICK_UNAVAILABLE') {
          loading.classList.remove('show');
          $('inputGallery').click();
          return;
        }
        console.error('[相册导入]', err);
        showToast(`相册导入失败：${err && err.message ? err.message : '请重试'}`);
      } finally {
        loading.classList.remove('show');
      }
    };
    bindBackdrop(actionSheetMask, closeActionSheet);

    // 沉浸式虚化状态机：谱面交互 → 虚化；鼠标移入控件 → 实体化（无自动恢复定时器）
    const setMmFaded = (faded) => {
      if (faded) miniMetronome.classList.add('faded');
      else miniMetronome.classList.remove('faded');
    };
    const setZoomFaded = (faded) => {
      if (faded) zoomControls.classList.add('faded');
      else zoomControls.classList.remove('faded');
    };
    const fadeReaderChrome = () => {
      if (!miniMetronome.classList.contains('faded')) setMmFaded(true);
      if (!zoomControls.classList.contains('faded')) setZoomFaded(true);
    };

    // 禅定模式：透明阅读锁；轻点浮出解锁条，连续长按 1 秒解锁
    const ZEN_HOLD_MS = 1000;
    const revealZenControls = () => {
      if (!this.zenLocked) return;
      zenLock.classList.add('revealed');
      zenPanel.setAttribute('aria-hidden', 'false');
    };
    const hideZenControls = () => {
      zenLock.classList.remove('revealed');
      zenPanel.setAttribute('aria-hidden', 'true');
    };
    const cancelZenHold = () => {
      clearTimeout(this.zenHoldTimer);
      this.zenHoldTimer = null;
      this.zenHoldSource = '';
      zenUnlock.classList.remove('holding');
    };
    const startZenHold = (source, showProgress) => {
      if (!this.zenLocked) return;
      clearTimeout(this.zenHoldTimer);
      this.zenHoldSource = source;
      if (showProgress) {
        zenUnlock.classList.remove('holding');
        // 强制重排，保证每次按下进度条都从 0 开始
        void zenUnlock.offsetWidth;
        zenUnlock.classList.add('holding');
      }
      this.zenHoldTimer = setTimeout(() => {
        if (!this.zenLocked) return;
        this.setZenLock(false);
        showToast('已解锁');
      }, ZEN_HOLD_MS);
    };

    this.setZenLock = (on) => {
      const next = !!on;
      if (this.zenLocked === next) return;
      this.zenLocked = next;
      cancelZenHold();
      hideZenControls();
      this.classList.toggle('zen-active', next);
      zenLock.classList.toggle('show', next);
      btnMore.disabled = next;
      if (next) setReaderMoreOpen(false);
      if (next) {
        trackLayer('zen-lock', () => {}, { blocksNavigation: true });
        wakeLock.acquire('reader');
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      } else {
        untrackLayer('zen-lock');
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      }
    };

    btnZenLock.onclick = (e) => {
      e.stopPropagation();
      this.setZenLock(true);
    };

    // 轻点谱面才浮出解锁条；拖动 / 双指缩放不触发
    viewer.addEventListener('pointerdown', (e) => {
      if (!this.zenLocked) { this.zenTapStart = null; return; }
      if (!e.isPrimary || zenPanel.contains(e.target)) { this.zenTapStart = null; return; }
      this.zenTapStart = { x: e.clientX, y: e.clientY, at: Date.now() };
    }, { passive: true });
    viewer.addEventListener('pointerup', (e) => {
      if (!this.zenLocked) return;
      const tap = this.zenTapStart;
      this.zenTapStart = null;
      if (!tap || !e.isPrimary || zenPanel.contains(e.target)) return;
      if (Date.now() - tap.at > 650) return;
      if (Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 10) return;
      revealZenControls();
    }, { passive: true });
    viewer.addEventListener('pointercancel', () => { this.zenTapStart = null; }, { passive: true });

    zenUnlock.addEventListener('pointerdown', (e) => {
      if (!this.zenLocked) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (!e.isPrimary) return;
      e.preventDefault();
      e.stopPropagation();
      revealZenControls();
      startZenHold('pointer', true);
    });
    zenUnlock.addEventListener('pointerup', cancelZenHold);
    zenUnlock.addEventListener('pointercancel', cancelZenHold);
    zenUnlock.addEventListener('pointerleave', cancelZenHold);
    zenUnlock.addEventListener('contextmenu', (e) => e.preventDefault());

    this.cancelZenKeyHold = () => {
      if (this.zenHoldSource === 'key') cancelZenHold();
    };
    window.addEventListener('blur', this.cancelZenKeyHold);

    // 仅单页 PDF / 单张图片在全屏时需要垂直居中；文本谱由自身版式控制
    this.updateSinglePageFullscreen = () => {
      const single = this.fullscreen
        && this.totalPages === 1
        && this.currentFormat
        && this.currentFormat !== SCORE_FORMAT.TEXT;
      this.classList.toggle('single-page-fullscreen', !!single);
    };

    // 应用内全屏：只覆盖 GuitarShell 自己的标题栏与 Tab，保留 Android 状态栏。
    // 不接原生 fullscreen API，也不注册第二层返回，Android 返回直接回书架。
    this.setReaderFullscreen = (on) => {
      const next = !!on;
      if (this.fullscreen === next) {
        if (!next) this.classList.remove('single-page-fullscreen');
        return;
      }
      this.fullscreen = next;
      this.classList.toggle('reader-fullscreen', next);
      // 底栏在阅读全屏时整条收起（不占位），返回书架自动恢复
      document.body.classList.toggle('reader-immersive', next);
      this.updateSinglePageFullscreen();
      setMmFaded(false);
      setZoomFaded(false);
    };

    // 桌面键盘：只在阅读页、无弹窗、未聚焦输入框时接管
    const isReaderModalOpen = () => !!this.shadowRoot.querySelector(
      '.modal-mask.show, #bookmarkMask.show, #actionSheetMask.show'
    );

    this.handleReaderKeydown = (e) => {
      if (!this.classList.contains('reading')) return;

      const target = e.composedPath ? e.composedPath()[0] : e.target;
      const tag = target && target.tagName ? target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (target && target.isContentEditable)) return;

      const key = e.key;
      const lower = key.length === 1 ? key.toLowerCase() : key;

      if (this.zenLocked) {
        // 锁定期间只允许长按 L 解锁；Esc 先退出禅定，其余翻页 / 缩放不执行
        if (key === 'Escape' && !e.repeat) {
          this.setZenLock(false);
          showToast('已解锁');
        } else if (lower === 'l' && !e.repeat) {
          revealZenControls();
          startZenHold('key', true);
        }
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      if (isReaderModalOpen()) return;

      const pageStep = Math.max(120, Math.round(viewer.clientHeight * 0.86));
      let handled = true;

      if (key === 'PageDown') viewer.scrollBy({ top: pageStep, behavior: 'smooth' });
      else if (key === 'PageUp') viewer.scrollBy({ top: -pageStep, behavior: 'smooth' });
      else if (key === 'ArrowDown') viewer.scrollBy({ top: 80, behavior: 'smooth' });
      else if (key === 'ArrowUp') viewer.scrollBy({ top: -80, behavior: 'smooth' });
      else if (key === 'Home') viewer.scrollTo({ top: 0, behavior: 'smooth' });
      else if (key === 'End') viewer.scrollTo({ top: viewer.scrollHeight, behavior: 'smooth' });
      else if (key === '+' || key === '=') {
        this.scale = Math.min(6, this.scale + 0.25);
        applyScale();
        setZoomFaded(false);
      } else if (key === '-') {
        this.scale = Math.max(1, this.scale - 0.25);
        applyScale();
        setZoomFaded(false);
      } else if (lower === 'l' && !e.repeat) {
        this.setZenLock(true);
        startZenHold('key', false);
      } else if (key === ' ' && !e.repeat) {
        if (e.target && e.target.tagName && e.target.tagName.toLowerCase() === 'button') return;
        const mmPlay = $('mmPlay');
        if (mmPlay) mmPlay.click();
      } else if (key === 'Escape' && !e.repeat) {
        closeReader();
      } else {
        handled = false;
      }

      if (handled) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    this.handleReaderKeyup = (e) => {
      if (!this.classList.contains('reading')) return;
      if (!e.key || e.key.toLowerCase() !== 'l') return;
      if (this.zenHoldSource === 'key') cancelZenHold();
      if (this.zenLocked) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', this.handleReaderKeydown);
    window.addEventListener('keyup', this.handleReaderKeyup);

    // 鼠标在谱面上移动即虚化（只在状态不同时写 DOM，避免每帧重排）
    viewer.addEventListener('pointermove', () => {
      fadeReaderChrome();
    }, { passive: true });

    // 鼠标移到控件上 / 手指按在控件上 → 立刻实体化
    miniMetronome.addEventListener('pointerenter', () => setMmFaded(false));
    miniMetronome.addEventListener('pointerdown', () => setMmFaded(false));
    miniMetronome.addEventListener('touchstart', () => setMmFaded(false), { passive: true });
    zoomControls.addEventListener('pointerenter', () => setZoomFaded(false));
    zoomControls.addEventListener('pointerdown', () => setZoomFaded(false));
    zoomControls.addEventListener('touchstart', () => setZoomFaded(false), { passive: true });

    viewer.addEventListener('wheel', (e) => {
      if (this.zenLocked) { e.preventDefault(); return; }
      fadeReaderChrome(); // 滚动谱面时虚化
      if (miniMetronome.classList.contains('advanced')) miniMetronome.classList.remove('advanced');
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); const delta = e.deltaY > 0 ? -0.15 : 0.15; this.scale = Math.max(1, Math.min(6, this.scale + delta)); applyScale(); }
    }, { passive: false });
    
    viewer.addEventListener('pointerdown', (e) => {
      if (this.zenLocked) { this.isDragging = false; return; }
      fadeReaderChrome(); // 触摸/拖拽谱面时虚化
      if (miniMetronome.classList.contains('advanced')) miniMetronome.classList.remove('advanced');
      if (e.target.closest('.zoom-controls') || e.target.closest('.toolbar') || e.target.closest('.mini-metronome') || e.target.closest('.nav-zone')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      this.isDragging = true; this.startX = e.clientX; this.startY = e.clientY; this.scrollLeftStart = viewer.scrollLeft; this.scrollTopStart = viewer.scrollTop; viewer.style.cursor = 'grabbing';
    });

    // 触屏按下谱面同样虚化；两指捏合缩放由 touchmove 接管
    let pinchState = null;
    const pinchDistance = (touches) => {
      const a = touches[0], b = touches[1];
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    };
    viewer.addEventListener('touchstart', (e) => {
      if (this.zenLocked) return;
      fadeReaderChrome();
      if (e.touches.length === 2) {
        this.isDragging = false;
        const t1 = e.touches[0], t2 = e.touches[1];
        const rect = viewer.getBoundingClientRect();
        const midX = (t1.clientX + t2.clientX) / 2;
        const midY = (t1.clientY + t2.clientY) / 2;
        pinchState = {
          startDistance: Math.max(1, pinchDistance(e.touches)),
          startScale: this.scale,
          anchorX: (midX - rect.left) + viewer.scrollLeft,
          anchorY: (midY - rect.top) + viewer.scrollTop
        };
      }
    }, { passive: false });

    viewer.addEventListener('touchmove', (e) => {
      if (this.zenLocked) { e.preventDefault(); return; }
      if (!pinchState || e.touches.length !== 2) return;
      e.preventDefault();
      const t1 = e.touches[0], t2 = e.touches[1];
      const nextScale = Math.max(1, Math.min(6,
        pinchState.startScale * (pinchDistance(e.touches) / pinchState.startDistance)));
      if (Math.abs(nextScale - this.scale) < 0.001) return;

      this.scale = nextScale;
      applyScale();

      // 保持双指中点下的谱面内容不跳动
      const rect = viewer.getBoundingClientRect();
      const midX = (t1.clientX + t2.clientX) / 2;
      const midY = (t1.clientY + t2.clientY) / 2;
      const ratio = nextScale / pinchState.startScale;
      viewer.scrollLeft = pinchState.anchorX * ratio - (midX - rect.left);
      viewer.scrollTop = pinchState.anchorY * ratio - (midY - rect.top);
    }, { passive: false });

    const endPinch = (e) => {
      if (!e.touches || e.touches.length < 2) pinchState = null;
    };
    viewer.addEventListener('touchend', endPinch, { passive: true });
    viewer.addEventListener('touchcancel', () => { pinchState = null; }, { passive: true });

    viewer.addEventListener('pointermove', (e) => { if (this.zenLocked || !this.isDragging) return; e.preventDefault(); viewer.scrollLeft = this.scrollLeftStart - (e.clientX - this.startX); viewer.scrollTop = this.scrollTopStart - (e.clientY - this.startY); });
    const onPointerUp = () => { this.isDragging = false; viewer.style.cursor = 'grab'; };
    viewer.addEventListener('pointerup', onPointerUp); viewer.addEventListener('pointercancel', onPointerUp);
    $('zoomIn').onclick = () => { this.scale = Math.min(6, this.scale * 1.25); applyScale(); };
    $('zoomOut').onclick = () => { this.scale = Math.max(1, this.scale / 1.25); applyScale(); };

    const mmPlay = $('mmPlay'), mmBpmDisplay = $('mmBpmDisplay'), mmKnobCanvas = $('mmKnobCanvas'), mmKnobWrap = $('mmKnobWrap');
    const mmMinus = $('mmMinus'), mmPlus = $('mmPlus');
    const mmTimeSig = $('mmTimeSig'), mmTimeSigMenu = $('mmTimeSigMenu'), mmTsScrim = $('mmTsScrim');
    this.mmKnob.ctx = mmKnobCanvas.getContext('2d');
    const initMmKnob = () => {
      const size = 120, dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      mmKnobCanvas.width = size * dpr; mmKnobCanvas.height = size * dpr;
      mmKnobCanvas.style.width = size + 'px'; mmKnobCanvas.style.height = size + 'px';
      this.mmKnob.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.mmKnob.size = size; this.mmKnob.cx = size / 2; this.mmKnob.cy = size / 2; this.mmKnob.r = size / 2 - 16;
      drawMmKnob();
    };
    this.drawMmKnob = () => {
      const ctx = this.mmKnob.ctx; if (!ctx || this.mmKnob.size < 10) return;
      const { cx, cy, r } = this.mmKnob; ctx.clearRect(0, 0, this.mmKnob.size, this.mmKnob.size);
      const MIN_BPM = 30, MAX_BPM = 250, START_ANG = 0.75 * Math.PI, SWEEP_ANG = 1.5 * Math.PI;
      const lineW = Math.max(8, r * 0.15), t = (this.mmBpm - MIN_BPM) / (MAX_BPM - MIN_BPM), curA = START_ANG + t * SWEEP_ANG;
      const handleColor = themeColor('--heading', '#f3e8d6');
      ctx.beginPath(); ctx.arc(cx, cy, r, START_ANG, START_ANG + SWEEP_ANG); ctx.strokeStyle = themeColor('--line', '#2c2622'); ctx.lineWidth = lineW; ctx.lineCap = 'round'; ctx.stroke();
      // 2d：对角线渐变改沿弧分段插值（方案 A），与主节拍器共用 drawDialArc / --dial-grad-* token
      const dialArc = drawDialArc(ctx, { cx, cy, r, startAngle: START_ANG, endAngle: curA, lineWidth: lineW });
      const hx = cx + Math.cos(curA) * r, hy = cy + Math.sin(curA) * r;
      // 迷你手柄保留 --heading 填充，描边对齐弧端 --dial-grad-2（小尺寸不加光晕，保持简洁）
      ctx.beginPath(); ctx.arc(hx, hy, Math.max(5, lineW * 0.8), 0, Math.PI * 2); ctx.fillStyle = handleColor; ctx.fill(); ctx.strokeStyle = dialArc.endColor; ctx.lineWidth = 2; ctx.stroke();
    };
    const drawMmKnob = this.drawMmKnob; 
    const updateMmBpm = (v, isSync) => {
      this.mmBpm = Math.round(v); if (this.mmBpm < 30) this.mmBpm = 30; if (this.mmBpm > 250) this.mmBpm = 250;
      mmBpmDisplay.textContent = this.mmBpm; drawMmKnob();
      // 正在响就同步变速（引擎会把下一个拍点提前）
      if (this.mmHandle) this.mmHandle.setBpm(this.mmBpm);
      if (!isSync) window.dispatchEvent(new CustomEvent('bpm-changed', { detail: { bpm: this.mmBpm } }));
    };
    const pointerToMmBpm = (e) => {
      const rect = mmKnobCanvas.getBoundingClientRect(), x = e.clientX - rect.left - this.mmKnob.cx, y = e.clientY - rect.top - this.mmKnob.cy;
      let deg = Math.atan2(y, x) * 180 / Math.PI; if (deg < 0) deg += 360; if (deg < 45) deg += 360; if (deg < 135) deg = (deg < 90) ? 405 : 135;
      const t = (deg - 135) / 270; return 30 + t * (250 - 30);
    };
    mmKnobWrap.addEventListener('pointerdown', (e) => { e.preventDefault(); this.mmKnob.dragging = true; mmKnobWrap.setPointerCapture(e.pointerId); updateMmBpm(pointerToMmBpm(e), false); });
    mmKnobWrap.addEventListener('pointermove', (e) => { if (!this.mmKnob.dragging) return; e.preventDefault(); updateMmBpm(pointerToMmBpm(e), false); });
    const onMmKnobUp = (e) => { if (!this.mmKnob.dragging) return; this.mmKnob.dragging = false; try { mmKnobWrap.releasePointerCapture(e.pointerId); } catch(err){} };
    mmKnobWrap.addEventListener('pointerup', onMmKnobUp); mmKnobWrap.addEventListener('pointercancel', onMmKnobUp);
    mmBpmDisplay.onclick = () => {
      const willOpen = !miniMetronome.classList.contains('advanced');
      miniMetronome.classList.toggle('advanced');
      if (willOpen) { initMmKnob(); }
      else if (this.closeMmTsMenu) { this.closeMmTsMenu(); } // 收起高级区时连带关闭拍号弹层，避免 host 直属弹层悬空
    };
    this.setMiniPlayUI = (playing) => {
      const btn = this.shadowRoot.getElementById('mmPlay');
      if (btn) { btn.innerHTML = icon(playing ? 'pause' : 'play', 16); btn.classList.toggle('playing', playing); }
    };

    this.stopMiniMetronome = () => {
      this.mmPlaying = false;
      if (this.mmHandle) { const h = this.mmHandle; this.mmHandle = null; h.stop('user'); }
      this.setMiniPlayUI(false);
      // 停止 / 切走 / 返回书架时顺带收起拍号弹层，避免 host 直属弹层残留
      if (this.closeMmTsMenu) this.closeMmTsMenu();
    };
    // 主节拍器的音色 / 拍号重音存在 localStorage；mini 启动时对齐，避免「两套风格」
    const readMetronomeSettings = () => {
      try {
        const s = JSON.parse(localStorage.getItem('guitar_metronome_settings') || '{}');
        const tsNum = Math.max(1, Math.min(32, parseInt(s.tsNum, 10) || 4));
        const tsDen = Math.max(1, Math.min(64, parseInt(s.tsDen, 10) || 4));
        const accents = new Array(tsNum).fill('beat');
        if (Array.isArray(s.accents) && s.accents.length === tsNum) {
          s.accents.forEach((a, i) => { if (['accent', 'sub', 'beat', 'mute'].includes(a)) accents[i] = a; });
        } else {
          accents[0] = 'accent';
        }
        return { timbre: s.timbre || 'sine', accents, swing: s.swingEnabled === true ? (Number(s.swing) || 0) : 0, tsNum, tsDen };
      } catch (err) {
        return { timbre: 'sine', accents: ['accent', 'beat', 'beat', 'beat'], tsNum: 4, tsDen: 4 };
      }
    };

    // ===== T1：mini 快速拍号（改的是全局主节拍器拍号，不做 mini 独立状态）=====
    const mmTsOptions = Array.from(mmTimeSigMenu.querySelectorAll('.mm-ts-opt'));
    const renderMmTimeSig = () => {
      const num = this.mmTsNum || 4, den = this.mmTsDen || 4;
      if (mmTimeSig) mmTimeSig.textContent = `${num}/${den}`;
      mmTsOptions.forEach((opt) => {
        const on = opt.dataset.ts === `${num}/${den}`;
        opt.classList.toggle('active', on);
        opt.setAttribute('aria-selected', on ? 'true' : 'false');
      });
    };
    this.renderMmTimeSig = renderMmTimeSig;

    const closeMmTsMenu = () => {
      mmTimeSigMenu.hidden = true;
      mmTsScrim.hidden = true;
      mmTimeSig.setAttribute('aria-expanded', 'false');
      untrackLayer('reader-mm-ts');
    };
    this.closeMmTsMenu = closeMmTsMenu;

    const openMmTsMenu = () => {
      if (this.manageMode) return;
      mmTimeSigMenu.hidden = false;
      mmTsScrim.hidden = false;
      mmTimeSig.setAttribute('aria-expanded', 'true');
      // 菜单挂 :host 直属，按按钮视口位置换算到 host 内坐标向上弹出；右边界兜底不溢出
      const hostRect = this.getBoundingClientRect();
      const btnRect = mmTimeSig.getBoundingClientRect();
      const menuW = mmTimeSigMenu.offsetWidth || 132;
      let left = btnRect.left - hostRect.left;
      if (left + menuW > hostRect.width - 8) left = Math.max(8, hostRect.width - menuW - 8);
      mmTimeSigMenu.style.left = `${Math.round(left)}px`;
      mmTimeSigMenu.style.bottom = `${Math.round(hostRect.bottom - btnRect.top + 8)}px`;
      trackLayer('reader-mm-ts', closeMmTsMenu, { blocksNavigation: false });
    };

    const applyMiniTimeSig = (rawNum, rawDen) => {
      const num = Math.min(32, Math.max(1, Math.round(rawNum) || 4));
      const den = Math.min(64, Math.max(1, Math.round(rawDen) || 4));
      // 1) 读-改-写全局设置，保留 bpm/timbre/swing 等其余字段
      let settings = {};
      try { settings = JSON.parse(localStorage.getItem('guitar_metronome_settings') || '{}') || {}; } catch (err) { settings = {}; }
      const oldAccents = Array.isArray(settings.accents) ? settings.accents : [];
      const accents = new Array(num).fill('beat');
      for (let i = 0; i < num; i++) {
        if (['accent', 'sub', 'beat', 'mute'].includes(oldAccents[i])) accents[i] = oldAccents[i];
      }
      if (!accents.includes('accent')) accents[0] = 'accent';
      settings.tsNum = num;
      settings.tsDen = den;
      settings.accents = accents;
      try { localStorage.setItem('guitar_metronome_settings', JSON.stringify(settings)); } catch (err) {}
      // 2) 通知主节拍器反向同步（source=mini；主节拍器外部路径不回广播，避免循环）
      window.dispatchEvent(new CustomEvent('metronome-settings', {
        detail: { source: 'mini', tsNum: num, tsDen: den, accents, timbre: settings.timbre || 'sine', swing: settings.swingEnabled === true ? (Number(settings.swing) || 0) : 0 }
      }));
      // 3) mini 自身：播放中热更新重音（引擎支持变长），并刷新按钮 / 勾选
      this.mmTsNum = num;
      this.mmTsDen = den;
      if (this.mmHandle) this.mmHandle.setAccents(accents);
      renderMmTimeSig();
    };

    mmTimeSig.onclick = (e) => {
      e.stopPropagation();
      if (mmTimeSigMenu.hidden) openMmTsMenu(); else closeMmTsMenu();
    };
    bindBackdrop(mmTsScrim, closeMmTsMenu);
    mmTimeSigMenu.onclick = (e) => {
      const opt = e.target.closest('.mm-ts-opt');
      if (!opt) return;
      const parts = opt.dataset.ts.split('/');
      applyMiniTimeSig(Number(parts[0]), Number(parts[1]));
      closeMmTsMenu();
    };
    // 初始化：以全局设置当前拍号为准渲染按钮与勾选（主节拍器可能已改过拍号）
    (() => {
      const cur = readMetronomeSettings();
      this.mmTsNum = cur.tsNum;
      this.mmTsDen = cur.tsDen;
      renderMmTimeSig();
    })();

    const startMiniMetronome = () => {
      const { timbre, accents, swing } = readMetronomeSettings();
      // 引擎内互斥会让主节拍器自动停下（无需再广播事件）
      this.mmHandle = audioEngine.startMetronome({
        bpm: this.mmBpm,
        slots: [1],
        // 与主节拍器同一套重音：逐拍与主节拍器设置一致（含次重音 / 静音 / Swing）
        accents,
        timbre,
        swing,
        // 被主节拍器抢占时把按钮复位，避免显示「■」但其实已经停了
        onStop: () => {
          if (!this.mmPlaying) return;
          this.mmPlaying = false;
          this.mmHandle = null;
          this.setMiniPlayUI(false);
        }
      });
      this.mmPlaying = true;
      this.setMiniPlayUI(true);
    };

    // 修复：mini 节拍器开始/停止按钮（此前完全没有绑定事件，点「」无任何反应）
    mmPlay.onclick = (e) => {
      e.stopPropagation();
      if (this.mmPlaying) this.stopMiniMetronome();
      else startMiniMetronome();
    };

    // mini 节拍器的步进按钮：与主节拍器一致，每次 ±1 BPM；播放中实时变速
    const nudgeMmBpm = (delta) => (e) => {
      e.stopPropagation();
      updateMmBpm(this.mmBpm + delta, false);
    };
    mmMinus.onclick = nudgeMmBpm(-1);
    mmPlus.onclick = nudgeMmBpm(1);

    // 左右翻页逻辑：切换前先保存当前进度，切换后直接回到目标谱的上次位置
    const openAdjacentScore = async (direction) => {
      if (this.navSwitching) return; // 防连点重入
      if (!this.currentScoreId || !this.filteredScores.length) return;
      const currentIndex = this.filteredScores.findIndex(s => s.id === this.currentScoreId);
      if (currentIndex === -1) return;

      let nextIndex = currentIndex + direction;
      if (nextIndex < 0) nextIndex = this.filteredScores.length - 1; // 循环到最后一个
      if (nextIndex >= this.filteredScores.length) nextIndex = 0; // 循环到第一个

      const nextScore = this.filteredScores[nextIndex];
      if (!nextScore || nextScore.id === this.currentScoreId) return; // 书架只有一本时不重载

      this.navSwitching = true;
      try {
        // 关键修复：离开当前谱之前先存位，否则回到它时会退回第一页
        try { await saveReadingProgress(false); } catch (e) { console.warn('切歌前保存进度失败', e); }
        await this.openScore(nextScore.fileBlob, nextScore.name, nextScore.id, nextScore.tags, nextScore, { autoRestore: true });
      } finally {
        this.navSwitching = false;
      }
    };

    $('navPrev').onclick = () => openAdjacentScore(-1);
    $('navNext').onclick = () => openAdjacentScore(1);

  }
}

customElements.define('guitar-sheet-reader', SheetReader);
