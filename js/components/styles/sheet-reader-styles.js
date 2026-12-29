// ==========================================
// js/components/styles/sheet-reader-styles.js
// SheetReader 组件样式（R7 Step 1 机械搬移：只搬位置，选择器 / 数值 / 注释一字未改）
// 注入路径不变：sheet-reader.js 仍按 adoptBase(this.shadowRoot, readerCSS) 一次性注入，
// adoptedStyleSheets 顺序与 base-sheet 基线无关，搬移不改变层叠结果。
// ==========================================

export const readerCSS = `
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
  /* B2：单段计时浮条——挂在标题栏下方（flex 纵向第二行），与 GP-lite 播放壳同款胶囊；不遮挡阅读区、不做投影 */
  .timer-bar {
    display: none; flex: none; align-items: center; gap: 8px; box-sizing: border-box;
    width: 100%; max-width: 1200px; margin: 0 auto; padding: 4px 12px 6px;
    background: var(--bg0);
  }
  .timer-bar.show { display: flex; }
  .timer-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); flex: none; }
  .timer-dot.paused { background: var(--muted); }
  .timer-clock { font-size: var(--fs-sub); font-weight: bold; color: var(--txt); font-variant-numeric: tabular-nums; }
  .timer-state { flex: 1 1 auto; min-width: 0; font-size: var(--fs-aux); color: var(--muted); }
  .timer-do {
    position: relative; flex: none; padding: 4px 10px; border-radius: var(--r-input);
    border: 1px solid var(--line-strong); background: var(--surface-raised); color: var(--txt);
    font-size: var(--fs-aux); font-family: inherit; cursor: pointer;
  }
  .timer-do::after { content: ''; position: absolute; inset: -9px -4px; border-radius: inherit; }
  .timer-do:active { background: var(--surface-hover); }
  .timer-do.go { border-color: var(--line-warm); background: rgba(var(--primary-rgb),.12); color: var(--accent-text); font-weight: bold; }
  /* 4.3-02.02：GP 浮层嵌入——整屏覆盖、主文档不卸载，关掉即回原视图（执行台 / 阅读页）。
     钉在视口上而不是跟滚动走，避免与阅读区滚动容器抢手势。 */
  .gp-embed {
    position: fixed; inset: 0; z-index: 1200;
    display: flex; flex-direction: column;
    background: var(--bg0);
  }
  .gp-embed[hidden] { display: none; }
  .gp-embed-bar {
    flex: none; display: flex; align-items: center; gap: 8px; box-sizing: border-box;
    min-height: 44px; padding: 0 10px; padding-top: env(safe-area-inset-top, 0px);
    background: var(--bg0);
  }
  .gp-embed-title { flex: 1 1 auto; min-width: 0; }
  .gp-embed-frame { flex: 1 1 auto; width: 100%; height: 100%; min-height: 0; border: 0; display: block; background: var(--bg0); }
`;
