import { dbService } from '../services/storage/db.js';
import { showConfirm } from './app-dialog.js';
import { getTodayPracticeSummary } from '../services/share/share-card.js';
import { icon } from '../services/ui/icons.js';
import { buildExportFiles, buildZip, exportFileStamp, readmeText } from '../services/export/csv-export.js';
import { adoptBase } from '../ui/base-sheet.js';

// 练习内容名称可能来自备份恢复（他人数据），进 innerHTML 前必须转义
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

const logCSS = `
  /* :host 字体栈（D1 补全中文栈）/color/user-select/tap-highlight/box-sizing 与表单恢复由 base-sheet 基线提供；
     主 Tab 保留 var(--bg0) 背景与全屏 flex 布局（D1 不统一背景）；删除全局 outline:none!important（D6-3，焦点环交基线，
     连带恢复 .heat-cell.selected/.today 被旧 !important 压制的状态轮廓） */
  :host { display: flex; flex-direction: column; height: 100%; width: 100%; background: var(--bg0); overflow: hidden; }
  .stats-line { display: flex; align-items: baseline; flex-wrap: wrap; gap: 5px; margin: 10px 4px 0; padding: 10px 4px 2px; border-top: 1px solid var(--line); color: var(--muted); font-size: var(--fs-aux); }
  .stats-line .stat-val { font-size: var(--fs-sub); font-weight: 700; color: var(--txt-soft); }
  .stats-line .stats-sep { color: var(--muted-soft); margin: 0 3px; }
  .form-box { margin: 12px 16px 0; padding: 0; background: var(--surface-raised); border: 1px solid var(--line); border-radius: var(--r-list); overflow: hidden; flex-shrink: 0; }
  .form-head { width: 100%; min-height: 48px; padding: 0 16px; border: 0; background: transparent; color: inherit; font-family: inherit; display: flex; align-items: center; gap: 8px; text-align: left; cursor: pointer; }
  .form-title { display: inline-flex; align-items: center; gap: 6px; font-size: var(--fs-sub); font-weight: 700; color: var(--heading); letter-spacing: .3px; flex-shrink: 0; }
  .form-title svg { display: block; color: currentColor; }
  .form-peek { margin-left: auto; min-width: 0; max-width: 58%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--fs-aux); font-weight: 600; color: var(--muted); text-align: right; font-variant-numeric: tabular-nums; }
  .form-peek b { color: var(--accent-text); font-weight: 700; }
  .form-chevron { flex: 0 0 auto; width: 16px; display: grid; place-items: center; color: var(--muted); transition: transform .2s; }
  .form-chevron svg { display: block; }
  .form-box:not(.collapsed) .form-chevron { transform: rotate(90deg); }
  .form-body { display: flex; flex-direction: column; gap: 8px; padding: 0 16px 16px; }
  .form-box.collapsed .form-body { display: none; }
  .form-hint { margin: -2px 2px 0; font-size: var(--fs-aux); color: var(--muted); }
  .input-row { display: flex; gap: 8px; }
  .inp { flex: 1; min-width: 0; box-sizing: border-box; height: var(--ctl-h-sub); padding: 0 12px; border-radius: var(--r-input); border: 1px solid var(--line-strong); background: var(--surface-raised); color: var(--txt); font-size: var(--fs-sub); outline: none; transition: 0.2s; }
  .inp:focus { border-color: var(--primary); box-shadow: 0 0 0 2px rgba(var(--primary-rgb),.12); }
  .btn-submit { width: 100%; height: var(--ctl-h-main); padding: 0 18px; background: var(--primary); color: var(--on-primary); border: 0; border-radius: var(--r-card); font-size: var(--fs-main); font-weight: 700; cursor: pointer; transition: 0.2s; box-shadow: 0 6px 16px rgba(var(--primary-rgb),.18); display: flex; align-items: center; justify-content: center; gap: 6px; }
  .list-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 18px 16px 10px 32px; font-size: var(--fs-sub); font-weight: 700; color: var(--heading); flex-shrink: 0; }
  /* D3：单滚动容器里列表头随页面滚走会把「列表 / 筛选 / 合并 / 导出」一起带走，改成吸顶：
     滚到列表深处时这一行仍在，条目从它下面滚过。 */
  .list-head { position: sticky; top: 0; z-index: 3; background: var(--bg0); }
  .list-head-left { display: inline-flex; align-items: center; gap: 6px; min-width: 0; flex: 1; }
  .list-head-label { display: inline-flex; align-items: center; gap: 6px; min-width: 0; white-space: nowrap; }
  .list-head-label svg { display: block; color: currentColor; flex: none; }
  .list-count { font-size: var(--fs-aux); font-weight: 400; color: var(--muted); white-space: nowrap; }
  .log-filter-wrap { position: relative; display: inline-flex; align-items: center; flex: 0 0 auto; }
  .list-head-right { display: inline-flex; align-items: center; gap: 6px; flex: 0 0 auto; min-width: 0; }
  /* base-override: 与 .log-filter 同高 30px（§6 已验收例外同款），圆角/色值走档位 */
  .log-export {
    position: relative; box-sizing: border-box; width: 30px; height: 30px; flex: none;
    padding: 0; border: 1px solid var(--line); border-radius: var(--r-chip);
    background: var(--surface-raised); color: var(--muted); cursor: pointer;
    display: inline-flex; align-items: center; justify-content: center;
  }
  .log-export::after { content: ''; position: absolute; inset: -7px -2px; }
  .log-export svg { display: block; }
  .log-export:hover, .log-export:active { border-color: var(--primary); color: var(--primary); }
  .log-export:disabled { opacity: .55; cursor: wait; }
  .log-filter {
    position: relative; box-sizing: border-box; height: 30px; min-height: 30px; max-width: 96px;
    padding: 0 22px 0 9px; border: 1px solid var(--line); border-radius: var(--r-chip);
    background: var(--surface-raised); color: var(--txt); font-family: inherit;
    font-size: var(--fs-aux); font-weight: 600; cursor: pointer;
    display: inline-flex; align-items: center; gap: 2px;
  }
  .log-filter::after { content: ''; position: absolute; inset: -7px -2px; }
  .log-filter[aria-expanded="true"] { border-color: var(--primary); }
  .log-filter-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .log-filter-chevron { position: absolute; right: 7px; top: 50%; width: 14px; height: 14px; display: grid; place-items: center; color: var(--muted); pointer-events: none; transform: translateY(-50%) rotate(90deg); transition: transform .2s; }
  .log-filter-chevron svg { display: block; }
  .log-filter[aria-expanded="true"] .log-filter-chevron { transform: translateY(-50%) rotate(-90deg); }
  .log-filter-menu {
    position: absolute; top: calc(100% + 6px); right: 0; z-index: 30;
    box-sizing: border-box; width: 132px; padding: 4px;
    border: 1px solid var(--line); border-radius: var(--r-list);
    background: var(--surface-raised); box-shadow: 0 10px 30px var(--shadow-color);
    display: none;
  }
  .log-filter-menu.open { display: block; }
  .log-filter-option {
    box-sizing: border-box; width: 100%; min-height: var(--ctl-h-sub); padding: 0 10px;
    border: 0; border-radius: var(--r-input); background: transparent; color: var(--txt);
    font-family: inherit; font-size: var(--fs-sub); text-align: left;
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    cursor: pointer;
  }
  .log-filter-option[aria-selected="true"] { color: var(--accent-text); font-weight: 700; }
  .log-filter-check { display: inline-flex; color: var(--primary); opacity: 0; }
  .log-filter-option[aria-selected="true"] .log-filter-check { opacity: 1; }
  .log-filter-check svg { display: block; }
  /* 合并开关：沿用 .log-filter 的高度 / 边框 / 圆角规格，只覆盖内边距与启用态 */
  .log-merge { padding: 0 9px; }
  /* F2：按下只变字色——边框与底色一律不跟随，避免整块发亮像「被选中」 */
  .log-merge[aria-pressed="true"] { color: var(--accent-text); }
  /* 合并组：头部整行可点展开（button 内不用 div，靠 display 补齐原来 div 的行为）
     .log-card 自带 display:flex，这条必须提高特异性压过它 */
  .log-card.log-group { display: block; padding: 0; }
  /* F1：组头是纯点击区域（div），里面两个真按钮——删除独占一格、箭头按钮承载键盘与
     aria-expanded（button 里不能再嵌 button，所以展开动作挂在外层 div 的 click 上）。 */
  .group-head { box-sizing: border-box; width: 100%; padding: 12px 16px; border: 0; border-radius: var(--r-list); background: transparent; color: inherit; font: inherit; text-align: left; display: flex; align-items: center; gap: 8px; cursor: pointer; }
  .group-head .log-info { flex: 1; min-width: 0; }
  .group-chevron { flex: none; width: 18px; height: 18px; padding: 0; border: 0; border-radius: 0; background: transparent; color: var(--muted); cursor: pointer; display: grid; place-items: center; transition: transform .2s; }
  .group-chevron:focus-visible { outline: 2px solid rgba(var(--primary-rgb), .45); outline-offset: 2px; border-radius: var(--r-input); }
  .group-chevron svg { display: block; }
  .log-group.expanded .group-chevron { transform: rotate(90deg); }
  .group-badge { display: inline-block; margin-left: 6px; padding: 1px 5px; border-radius: var(--r-chip); background: var(--surface-sunken); color: var(--txt-soft); font-size: var(--fs-micro); font-weight: 700; vertical-align: 2px; }
  .group-body { border-top: 1px solid var(--line); padding: 4px 16px 8px; display: flex; flex-direction: column; }
  .group-body[hidden] { display: none; }
  .group-row { display: flex; align-items: center; gap: 8px; min-height: var(--ctl-h-sub); font-size: var(--fs-aux); color: var(--muted); }
  .group-row .group-name { flex: 1; min-width: 0; color: var(--txt-soft); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .group-row .group-min { flex: none; color: var(--txt-soft); font-weight: 600; font-variant-numeric: tabular-nums; }
  .group-row .group-time { flex: none; font-variant-numeric: tabular-nums; }
  /* base-override: 趋势日期胶囊 30 高属 §6 已验收例外（B① 原值不动），圆角/字号已引 --r-chip / --fs-aux；::after 已补热区 */
.day-chip {
    box-sizing: border-box; height: 30px; max-width: 96px; padding: 0 7px;
    border: 1px solid rgba(var(--primary-rgb), .42); border-radius: var(--r-chip);
    background: rgba(var(--primary-rgb), .12); color: var(--accent-text);
    font-family: inherit; font-size: var(--fs-aux); font-weight: 700;
    display: inline-flex; align-items: center; gap: 4px;
    white-space: nowrap; cursor: pointer; flex: 0 0 auto;
  }
  .day-chip[hidden] { display: none; }
  .day-chip span { overflow: hidden; text-overflow: ellipsis; }
  .day-chip svg { display: block; flex: none; }
  .day-chip::after { content: ''; position: absolute; inset: -7px -2px; }
  .day-chip { position: relative; }
  /* D3：趋势卡 + 记录表单 + 列表头 + 列表放进同一个滚动区，整页只有一条滚动条；
     趋势展开后不再自己滚（列表也不再独立滚），一路往下能连续看到列表。 */
  .page-scroll { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; }
  .log-list { flex: 0 0 auto; min-height: 0; overflow: visible; padding: 0 16px 16px; display: flex; flex-direction: column; gap: 12px; }
  .log-card { background: var(--surface-raised); border: 1px solid var(--line); border-radius: var(--r-list); padding: 12px 16px; display: flex; align-items: center; justify-content: space-between; }
  .log-info { flex: 1; min-width: 0; }
  .log-title { display: block; font-size: var(--fs-sub); font-weight: 700; color: var(--heading); margin-bottom: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .auto-badge { display:inline-block; margin-left:6px; padding:1px 5px; border-radius: var(--r-chip); background:var(--surface-sunken); color:var(--txt-soft); font-size: var(--fs-micro); font-weight:700; vertical-align:2px; }
  .log-detail { font-size: var(--fs-aux); color: var(--muted); display: flex; flex-wrap: wrap; gap: 4px 10px; line-height: 1.45; }
  .log-detail span { color: var(--muted); font-weight: 600; display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; flex: 0 0 auto; }
  @media (max-width: 360px) {
    .log-detail { font-size: var(--fs-aux); gap: 3px 8px; }
    .log-detail span { gap: 3px; }
  }
  /* 320 窄屏：列表头多了「合并」开关后标题会被挤到换行，收紧左右内边距 */
  @media (max-width: 340px) {
    .list-head { padding-left: 24px; padding-right: 12px; }
  }
  .btn-del { position: relative; min-width: 44px; min-height: var(--ctl-h-sub); background: transparent; border: 0; color: var(--danger-text); padding: 0 4px; font-size: var(--fs-row); font-weight: 700; cursor: pointer; margin-left: 8px; display: inline-flex; align-items: center; justify-content: center; font-family: inherit; }
  .btn-del:active { background: rgba(var(--danger-rgb), 0.08); border-radius: var(--r-input); }
  /* F1：删除按钮统一落在「距卡片右边缘 42px」这一列（内边距 16 + 箭头 18 + 间距 8）。
     单条卡没有箭头位，自己补出这 26px，纵向上下才对齐；组卡靠 [删除][箭头] 在头里自然对齐 */
  .log-card:not(.log-group) .btn-del { margin-right: 26px; }
  .empty-tip { text-align: center; color: var(--muted); font-size: var(--fs-sub); margin-top: 28px; }
  .toast { position: absolute; left: 50%; bottom: 30px; transform: translate(-50%, 10px); background: rgba(var(--accent-rgb), 0.92); color: var(--on-accent); padding: 10px 20px; border-radius: var(--r-pill); font-size: var(--fs-sub); font-weight: 700; opacity: 0; pointer-events: none; transition: 0.3s; z-index: 100; }
  .toast.show { opacity: 1; transform: translate(-50%, 0); }
  .trend-box { margin: 12px 16px 0; background: var(--surface-raised); border: 1px solid var(--line); border-radius: var(--r-list); overflow: hidden; flex-shrink: 0; }
  .trend-head { display: flex; align-items: center; gap: 4px; min-height: 48px; background: transparent; }
  .trend-toggle-row { flex: 1; min-width: 0; min-height: 48px; border: none; background: transparent; display: flex; align-items: center; gap: 6px; padding: 0 0 0 16px; cursor: pointer; color: var(--txt); font-family: inherit; text-align: left; }
  .share-btn {
    position: relative; box-sizing: border-box; flex: 0 0 auto; height: var(--ctl-h-chip); min-height: var(--ctl-h-chip); margin: 0 16px 0 4px; padding: 0 9px; border-radius: var(--r-input);
    border: 1px solid var(--line-strong); background: var(--surface-raised); box-shadow: none;
    color: var(--txt-soft); font-size: var(--fs-row); font-weight: 700; font-family: inherit;
    white-space: nowrap; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;
    -webkit-appearance: none; appearance: none;
  }
  .share-btn::after { content: ''; position: absolute; inset: -6px -4px; }
  .share-btn:active { background: var(--surface-active); filter: none; }
  .share-btn svg { width: 12px; height: 12px; }
  .trend-title { font-size: var(--fs-sub); font-weight: 700; flex-shrink: 0; display: inline-flex; align-items: center; gap: 6px; color: var(--heading); }
  .trend-title svg { display: block; color: currentColor; }
  .trend-peek { flex: 1; min-width: 0; font-size: var(--fs-aux); font-weight: 400; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .trend-chevron { width: 16px; height: 16px; display: grid; place-items: center; color: var(--muted); flex-shrink: 0; transition: transform .2s; }
  .trend-chevron svg { display: block; }
  .trend-box:not(.collapsed) .trend-chevron { transform: rotate(90deg); }
  .trend-box:not(.collapsed) .trend-peek { display: none; }
  .seg { display: flex; background: var(--surface-raised); border: 1px solid var(--line); border-radius: var(--r-chip); padding: 2px; box-sizing: border-box; }
  /* base-override: 范围分段内段 30 高 / r6 属 §6 已验收例外（B① 原值不动），字号已引 --fs-row */
.seg-btn { position: relative; box-sizing: border-box; height: 30px; min-height: 30px; border: none; background: transparent; color: var(--muted); font-size: var(--fs-row); padding: 0 9px; border-radius: 6px; cursor: pointer; }
  /* 4.3-06.04：选中不再铺实心底，改「字色 + 700 + 22×3 主色短杠」（抄底栏 Tab 写法，::before 不占流、不撑高） */
  /* base-override: 选中态短杠指示器 22×3 照底栏 .tab-btn::before 写法，不是控件尺寸 */
  .seg-btn::before { content: ''; position: absolute; left: 50%; bottom: 3px; transform: translateX(-50%); width: 22px; height: 3px; border-radius: 2px; background: var(--primary); visibility: hidden; pointer-events: none; }
  .seg-btn.active { color: var(--accent-text); font-weight: 700; }
  .seg-btn.active::before { visibility: visible; }
  /* T-03：范围组与视图组同形态（accent 字 + 主色短杠），不再铺底 */
  .seg.neutral .seg-btn.active { color: var(--accent-text); }
  .trend-body { padding: 0 16px 16px; }
  .trend-box.collapsed .trend-body { display: none; }
  .trend-controls { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 4px 8px; }
  .trend-controls .seg { flex: 0 0 auto; }
  .trend-box.calendar-view .chart-wrap,
  .trend-box.calendar-view #segBtns,
  .trend-box.calendar-view #trendSummary,
  .trend-box.calendar-view .top-list { display: none; }
  .trend-box:not(.calendar-view) .heat-wrap { display: none; }
  .trend-sub { font-size: var(--fs-aux); color: var(--muted); padding: 0 4px 6px; }
  .chart-wrap svg { display: block; width: 100%; height: auto; }
  .chart-wrap .bar { fill: var(--chart-bar); }
  .chart-wrap .bar.current { fill: var(--chart-current); }
  .chart-wrap .axis-label { fill: var(--muted); }
  .heat-wrap { padding: 0 4px; }
  .heat-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; padding: 0 0 8px; }
  .heat-title { font-size: var(--fs-aux); font-weight: 600; color: var(--txt-soft); }
  .heat-total { font-size: var(--fs-aux); color: var(--muted); white-space: nowrap; }
  .heat-grid { display: grid; grid-template-columns: 22px repeat(7, minmax(0, 1fr)); gap: 3px; align-items: stretch; }
  .heat-dow { font-size: var(--fs-micro); line-height: 14px; text-align: center; color: var(--muted); }
  .heat-month { font-size: var(--fs-micro); line-height: 14px; color: var(--muted); display: flex; align-items: center; white-space: nowrap; }
  .heat-cell { box-sizing: border-box; width: 100%; aspect-ratio: 1; border-radius: var(--r-chip); background: var(--bg1); border: 1px solid var(--line); display: flex; align-items: center; justify-content: center; font-size: var(--fs-aux); font-weight: 600; color: var(--muted); }
  .heat-cell[type="button"] { padding: 0; font: inherit; font-size: var(--fs-aux); font-weight: 600; cursor: pointer; -webkit-appearance: none; appearance: none; }
  .heat-cell[type="button"]:active { transform: scale(.96); }
  .heat-cell[type="button"]:focus-visible { outline: 2px solid var(--accent) !important; outline-offset: 2px; }
  .heat-cell.selected { outline: 2px solid var(--accent); outline-offset: 1px; }
  .heat-cell.l1, .heat-key.l1 { background: rgba(var(--primary-rgb), .22); border-color: transparent; color: var(--txt); }
  .heat-cell.l2, .heat-key.l2 { background: rgba(var(--primary-rgb), .40); border-color: transparent; color: var(--txt); }
  .heat-cell.l3, .heat-key.l3 { background: rgba(var(--primary-rgb), .62); border-color: transparent; color: var(--on-primary); }
  .heat-cell.l4, .heat-key.l4 { background: rgba(var(--primary-rgb), .86); border-color: transparent; color: var(--on-primary); }
  .heat-cell.today { outline: 1px solid var(--accent); outline-offset: 1px; }
  .heat-cell.today.selected { outline-width: 2px; }
  .heat-cell.future { visibility: hidden; }
  .heat-legend { display: flex; align-items: center; gap: 4px; padding: 8px 0 0; font-size: var(--fs-micro); color: var(--muted); }
  .heat-key { box-sizing: border-box; width: 10px; height: 10px; border-radius: 2px; background: var(--bg1); border: 1px solid var(--line); }
  .heat-legend .heat-key { display: inline-block; }
  .top-list { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }
  .top-row { display: flex; align-items: center; gap: 8px; font-size: var(--fs-aux); }
  .top-name { width: 96px; color: var(--txt); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex-shrink: 0; }
  .top-track { flex: 1; height: 6px; background: var(--line); border-radius: 3px; overflow: hidden; }
  .top-fill { height: 100%; background: linear-gradient(90deg, var(--line-warm), var(--accent)); border-radius: 3px; }
  .top-min { width: 52px; text-align: right; color: var(--txt-soft); font-weight: 700; flex-shrink: 0; }
  /* A1：类型分布（五维度横条）。零值不画填充、不画 0 柱，与 T-01 同一语言；整段无记录只留一行提示 */
  .dist-block { margin-top: 12px; }
  .dist-sub { font-size: var(--fs-aux); font-weight: 400; color: var(--muted); margin-bottom: 6px; }
  .dist-rows { display: flex; flex-direction: column; gap: 6px; }
  .dist-row { display: flex; align-items: center; gap: 8px; font-size: var(--fs-aux); }
  .dist-name { width: 52px; flex-shrink: 0; color: var(--txt-soft); white-space: nowrap; }
  .dist-track { flex: 1; height: 6px; background: var(--line); border-radius: 3px; overflow: hidden; }
  .dist-fill { display: block; height: 100%; border-radius: 3px; }
  .dist-fill.t-fitness { background: var(--t-fitness); }
  .dist-fill.t-technique { background: var(--t-technique); }
  .dist-fill.t-rhythm { background: var(--t-rhythm); }
  .dist-fill.t-repertoire { background: var(--t-repertoire); }
  .dist-fill.t-theory { background: var(--t-theory); }
  .dist-fill.t-none { background: var(--muted-soft); }
  .dist-pct { width: 44px; flex-shrink: 0; text-align: right; color: var(--txt-soft); font-weight: 700; font-variant-numeric: tabular-nums; }
  .dist-empty { font-size: var(--fs-aux); color: var(--muted); }
`;

const logHTML = `
  <div class="page-scroll" id="pageScroll">
  <div class="trend-box collapsed" id="trendBox">
    <div class="trend-head">
      <button class="trend-toggle-row" id="trendToggle" type="button" aria-expanded="false">
        <span class="trend-title">${icon('chart', 14)}练习趋势</span>
        <span class="trend-peek" id="trendPeek">近 7 天 · 0 分钟</span>
        <span class="trend-chevron" id="trendChevron" aria-hidden="true">${icon('chevronRight', 14)}</span>
      </button>
      <button class="share-btn" id="btnShare" type="button">${icon('share', 12)} 分享卡片</button>
    </div>
    <div class="trend-body">
      <div class="trend-controls">
        <div class="seg" id="viewSeg" role="group" aria-label="趋势视图">
          <button class="seg-btn active" type="button" data-view="trend" aria-pressed="true">趋势</button>
          <button class="seg-btn" type="button" data-view="calendar" aria-pressed="false">日历</button>
        </div>
        <div class="seg neutral" id="segBtns">
          <button class="seg-btn active" data-range="week">近 7 天</button>
          <button class="seg-btn" data-range="month">近 12 月</button>
        </div>
      </div>
      <div class="trend-sub" id="trendSummary"></div>
      <div class="chart-wrap" id="chartWrap"></div>
      <div class="heat-wrap" id="heatWrap"></div>
      <div class="top-list" id="topList"></div>
      <div class="dist-block" id="distBlock"></div>
      <div class="stats-line">
        <span>累计打卡</span><span class="stat-val" id="statCount">0</span><span>次</span>
        <span class="stats-sep">·</span>
        <span>累计</span><span class="stat-val" id="statTime">0</span><span>分钟</span>
      </div>
    </div>
  </div>
  <div class="form-box collapsed" id="formBox">
    <button class="form-head" id="formToggle" type="button" aria-expanded="false" aria-controls="formBody">
      <span class="form-title">${icon('pencil', 14)}记录练习</span>
      <span class="form-peek" id="formPeek">今天还未打卡</span>
      <span class="form-chevron" aria-hidden="true">${icon('chevronRight', 14)}</span>
    </button>
    <div class="form-body" id="formBody">
      <div class="form-hint">填写后点保存</div>
      <div class="input-row"><input type="text" id="inpName" class="inp" placeholder="练习曲目 / 内容" maxlength="30"></div>
      <div class="input-row">
        <input type="number" id="inpTime" class="inp" placeholder="练习时长 (分钟)" min="1">
        <input type="number" id="inpBpm" class="inp" placeholder="最高 BPM (选填)" min="30" max="250">
      </div>
      <button class="btn-submit" id="btnSubmit">${icon('check', 15)} 保存本次练习</button>
    </div>
  </div>
  <div class="list-head">
    <span class="list-head-left">
      <span class="list-head-label">${icon('list', 14)}练习列表</span>
      <span class="list-count" id="listCount">0 条</span>
      <button class="day-chip" id="dayChip" type="button" hidden>
        <span id="dayChipLabel"></span>${icon('close', 12)}
      </button>
    </span>
    <div class="list-head-right">
      <button class="log-export" id="btnExport" type="button" aria-label="导出练习记录、计划与内容库" title="导出练习记录、计划与内容库（CSV）">${icon('download', 13)}</button>
      <button class="log-filter log-merge" id="btnMerge" type="button" aria-pressed="true" aria-label="按一次练习合并练习记录" title="按一次练习合并记录">合并</button>
      <div class="log-filter-wrap" id="logFilterWrap">
        <button class="log-filter" id="logFilterBtn" type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="logFilterMenu" aria-label="按时间范围筛选练习记录">
          <span class="log-filter-label" id="logFilterLabel">全部</span>
          <span class="log-filter-chevron" aria-hidden="true">${icon('chevronRight', 14)}</span>
        </button>
        <div class="log-filter-menu" id="logFilterMenu" role="listbox" aria-label="时间范围">
          <button class="log-filter-option" type="button" role="option" data-value="all" aria-selected="true">
            <span>全部</span><span class="log-filter-check" aria-hidden="true">${icon('check', 14)}</span>
          </button>
          <button class="log-filter-option" type="button" role="option" data-value="7" aria-selected="false">
            <span>近7天</span><span class="log-filter-check" aria-hidden="true">${icon('check', 14)}</span>
          </button>
          <button class="log-filter-option" type="button" role="option" data-value="30" aria-selected="false">
            <span>近30天</span><span class="log-filter-check" aria-hidden="true">${icon('check', 14)}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
  <div class="log-list" id="logList"><div class="empty-tip">还没有打卡记录，开始你的第一次练习吧！</div></div>
  </div>
  <div class="toast" id="toast"></div>
`;

class GuitarPracticeLog extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.toastTimer = null;
    // 定义好刷新函数，方便后面监听
    this.handleLogUpdate = () => {
      if (this.loadLogs) this.loadLogs();
    };
  }

  connectedCallback() {
    // 纯 HTML 先入 DOM；基线 + 组件 CSS 由 adoptBase 统一注入（现代双 adopted 数组 / 降级双 <style>），
    // 必须在 innerHTML 之后调用（降级 prepend 的基线才不会被覆盖），对齐 app-dialog S2 范式。
    this.shadowRoot.innerHTML = logHTML;
    adoptBase(this.shadowRoot, logCSS);
    this.initLogic();

    // 核心：监听来自其他组件（如看谱器）的更新广播
    window.addEventListener('log-updated', this.handleLogUpdate);
  }

  disconnectedCallback() {
    // 组件卸载时，移除监听，防止内存泄漏
    window.removeEventListener('log-updated', this.handleLogUpdate);
    if (this.filterCleanup) this.filterCleanup();
  }

  initLogic() {
    const $ = (id) => this.shadowRoot.getElementById(id);
    const inpName = $('inpName'), inpTime = $('inpTime'), inpBpm = $('inpBpm');
    const btnSubmit = $('btnSubmit'), logList = $('logList');
    const statCount = $('statCount'), statTime = $('statTime'), toastEl = $('toast');
    const listCount = $('listCount'), trendPeek = $('trendPeek');
    const dayChip = $('dayChip'), dayChipLabel = $('dayChipLabel');
    const logFilterBtn = $('logFilterBtn'), logFilterLabel = $('logFilterLabel');
    const logFilterMenu = $('logFilterMenu'), logFilterWrap = $('logFilterWrap');
    const logFilterOptions = Array.from(logFilterMenu.querySelectorAll('.log-filter-option'));
    const formBox = $('formBox'), formToggle = $('formToggle'), formPeek = $('formPeek');
    const chartWrap = $('chartWrap'), topList = $('topList'), trendSummary = $('trendSummary');
    const distBlock = $('distBlock');
    const heatWrap = $('heatWrap');
    const segBtns = $('segBtns'), trendBox = $('trendBox'), trendToggle = $('trendToggle');
    const viewSeg = $('viewSeg');
    const btnShare = $('btnShare');
    const btnExport = $('btnExport');
    const btnMerge = $('btnMerge');

    // D3 说明：整页只有一个滚动容器（趋势卡 + 记录表单 + 列表头 + 列表），列表头 sticky 吸顶，
    // 所以切筛选 / 切合并 / 清日期 / 切趋势范围后不需要手动复位滚动位置——筛选控件始终可见。

    // ==================== 练习趋势（手写 SVG，不引库） ====================
    const DAY = 86400000;
    const startOfDay = (ts) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
    const logMinutes = (log) => {
      const sec = Number(log && log.durationSec);
      if (Number.isFinite(sec) && sec > 0) return sec / 60;
      return parseInt(log && log.minutes, 10) || 0;
    };
    const formatMinutes = (value) => {
      const n = Number(value) || 0;
      const rounded = Math.round(n * 10) / 10;
      return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
    };
    const fmtDuration = (log) => {
      const sec = Number(log && log.durationSec);
      if (Number.isFinite(sec) && sec > 0) {
        const total = Math.max(1, Math.round(sec));
        return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
      }
      return `${parseInt(log && log.minutes, 10) || 0} 分钟`;
    };
    const bpmRange = (log) => {
      const start = Number(log && log.bpmStart);
      const end = Number(log && log.bpmEnd);
      if (Number.isFinite(start) && Number.isFinite(end)) {
        return start === end ? `${end} BPM` : `${start}→${end} BPM`;
      }
      return log && log.bpm ? `${log.bpm} BPM` : '';
    };
    const sumMinutes = (logs) => logs.reduce((acc, l) => acc + logMinutes(l), 0);

    // ==================== 列表时间范围筛选 ====================
    const FILTER_KEY = 'gs_log_filter';
    const FILTERS = new Set(['all', '7', '30']);
    const FILTER_LABELS = { all: '全部', 7: '近7天', 30: '近30天' };
    const savedFilter = localStorage.getItem(FILTER_KEY);
    this.filterMode = FILTERS.has(savedFilter) ? savedFilter : 'all';
    this.dayFilter = null;
    const filterCutoff = () => {
      if (this.filterMode === 'all') return 0;
      const days = this.filterMode === '30' ? 30 : 7;
      return startOfDay(Date.now()) - (days - 1) * DAY;
    };
    const filterLogs = (logs) => {
      if (this.dayFilter) {
        const start = this.dayFilter;
        const end = start + DAY;
        return logs.filter(log => {
          const ts = Number(log && log.createdAt);
          return Number.isFinite(ts) && ts >= start && ts < end;
        });
      }
      const cutoff = filterCutoff();
      return cutoff ? logs.filter(log => Number(log.createdAt) >= cutoff) : logs;
    };
    const updateFilterUI = () => {
      logFilterLabel.textContent = FILTER_LABELS[this.filterMode] || FILTER_LABELS.all;
      logFilterOptions.forEach((option) => {
        option.setAttribute('aria-selected', option.dataset.value === this.filterMode ? 'true' : 'false');
      });
    };
    const updateDayChip = () => {
      if (!this.dayFilter) {
        dayChip.hidden = true;
        dayChipLabel.textContent = '';
        return;
      }
      const d = new Date(this.dayFilter);
      const text = `${d.getMonth() + 1}月${d.getDate()}日`;
      dayChipLabel.textContent = text;
      dayChip.setAttribute('aria-label', `清除 ${text} 筛选`);
      dayChip.hidden = false;
    };
    let filterOpen = false;
    const detachFilterListeners = () => {
      document.removeEventListener('pointerdown', onFilterOutside, true);
      document.removeEventListener('keydown', onFilterKey, true);
    };
    const onFilterOutside = (event) => {
      if (!event.composedPath().includes(logFilterWrap)) setFilterOpen(false, false);
    };
    const onFilterKey = (event) => {
      if (event.key !== 'Escape' || !filterOpen) return;
      event.preventDefault();
      event.stopPropagation();
      setFilterOpen(false);
    };
    const setFilterOpen = (open, restoreFocus = true) => {
      filterOpen = open;
      logFilterMenu.classList.toggle('open', open);
      logFilterBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        document.addEventListener('pointerdown', onFilterOutside, true);
        document.addEventListener('keydown', onFilterKey, true);
        const selected = logFilterOptions.find((option) => option.dataset.value === this.filterMode);
        if (selected) selected.focus({ preventScroll: true });
      } else {
        detachFilterListeners();
        if (restoreFocus && this.isConnected) logFilterBtn.focus({ preventScroll: true });
      }
    };
    this.filterCleanup = detachFilterListeners;
    updateFilterUI();
    logFilterBtn.onclick = () => setFilterOpen(!filterOpen);
    logFilterOptions.forEach((option) => {
      option.onclick = () => {
        const next = FILTERS.has(option.dataset.value) ? option.dataset.value : 'all';
        const hadDay = !!this.dayFilter;
        this.dayFilter = null;
        if (next !== this.filterMode || hadDay) {
          this.filterMode = next;
          localStorage.setItem(FILTER_KEY, this.filterMode);
          updateFilterUI();
          if (hadDay) this.renderTrend(this.currentLogs || []);
          this.renderLogList(this.currentLogs || []);
        }
        setFilterOpen(false);
      };
    });
    dayChip.onclick = () => {
      if (!this.dayFilter) return;
      this.dayFilter = null;
      this.renderTrend(this.currentLogs || []);
      this.renderLogList(this.currentLogs || []);
    };

    // ==================== 按一次练习合并呈现（A2 起，E3 改粒度） ====================
    // 只改列表呈现、不动 dbService.addLog 写入链路：一次执行（同一个 runId）的记录折成一组，
    // 组内明细按时间倒序（与列表「最新在上」一致）；默认合并，开关状态持久化到 localStorage。
    const MERGE_KEY = 'gs_log_merge';
    let mergeMode = localStorage.getItem(MERGE_KEY) !== '0';
    this.expandedGroups = this.expandedGroups || new Set();
    const dayKeyOf = (ts) => {
      const d = new Date(Number(ts));
      if (!Number.isFinite(d.getTime())) return '';
      return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    };
    const clockOf = (ts) => {
      const d = new Date(Number(ts));
      return Number.isFinite(d.getTime())
        ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
        : '';
    };
    // E3：分组单位从「一天一个计划」改成「一次执行」——每练一次计划，列表里就出现一张组卡，
    // 该次练的条目收在卡里；新记录靠 runId（执行台每轮生成）精确分组。
    // 老记录没有 runId：同一天同一计划内按 30 分钟空档聚成一轮（一次练习内条目间隔一般在几分钟内），
    // 超过空档就断开算另一轮——这样历史记录也能按「练了几次」拆开看。
    const LEGACY_GAP_MS = 30 * 60 * 1000;
    const legacyKeys = (logs) => {
      const buckets = new Map();
      logs.forEach((log) => {
        if (!log || !log.planId || log.runId) return;
        const base = `${dayKeyOf(log.createdAt)}#${log.planId}`;
        if (!buckets.has(base)) buckets.set(base, []);
        buckets.get(base).push(log);
      });
      const keys = new Map();
      buckets.forEach((arr, base) => {
        arr.sort((a, b) => Number(a.createdAt) - Number(b.createdAt));
        let round = 0;
        arr.forEach((log, i) => {
          if (i > 0 && Number(log.createdAt) - Number(arr[i - 1].createdAt) > LEGACY_GAP_MS) round += 1;
          keys.set(log, `${base}#${round}`);
        });
      });
      return keys;
    };
    const buildListRows = (logs) => {
      if (!mergeMode) return logs.map(log => ({ kind: 'one', log }));
      const rows = [];
      const groups = new Map();
      const legacy = legacyKeys(logs);
      logs.forEach((log) => {
        let key = '';
        if (log && log.planId) key = log.runId ? `run#${log.runId}` : (legacy.get(log) || '');
        if (!key) { rows.push({ kind: 'one', log }); return; }
        let group = groups.get(key);
        if (!group) {
          group = { kind: 'group', key, planName: log.planName || log.name || '计划', logs: [] };
          groups.set(key, group);
          rows.push(group);
        }
        group.logs.push(log);
      });
      return rows.map((row) => (row.kind === 'group' && row.logs.length < 2 ? { kind: 'one', log: row.logs[0] } : row));
    };
    const updateMergeUI = () => {
      btnMerge.setAttribute('aria-pressed', mergeMode ? 'true' : 'false');
      btnMerge.title = mergeMode ? '同一次练习已合并，点击改为逐条' : '逐条显示，点击按「一次练习」合并记录';
    };
    updateMergeUI();
    btnMerge.onclick = () => {
      mergeMode = !mergeMode;
      localStorage.setItem(MERGE_KEY, mergeMode ? '1' : '0');
      updateMergeUI();
      this.renderLogList(this.currentLogs || []);
    };

    const removeLog = async (log) => {
      const ok = await showConfirm({
        title: '删除练习记录',
        message: '这条记录会从本机删除，且无法撤销。',
        details: [{ label: '记录', value: log.name || '未命名练习' }],
        confirmText: '删除',
        danger: true
      });
      if (ok) { await dbService.deleteLog(log.id); this.loadLogs(); }
    };

    // F1：合并卡上的删除作用于「这一次练习」，把这一组的记录一次删掉
    const removeGroup = async (group) => {
      const count = group.logs.length;
      const stamps = group.logs.map(log => Number(log.createdAt)).filter(ts => Number.isFinite(ts) && ts > 0);
      const span = stamps.length
        ? `${new Date(Math.min(...stamps)).getMonth() + 1}月${new Date(Math.min(...stamps)).getDate()}日 ${clockOf(Math.min(...stamps))}`
        : '';
      const ok = await showConfirm({
        title: '删除这次练习的记录',
        message: `这次练习的 ${count} 条记录会从本机删除，且无法撤销。`,
        details: [
          { label: '计划', value: group.planName || '计划' },
          { label: '条数', value: `${count} 条` },
          ...(span ? [{ label: '开始时间', value: span }] : [])
        ],
        confirmText: '删除',
        danger: true
      });
      if (!ok) return;
      for (const log of group.logs) await dbService.deleteLog(log.id);
      this.loadLogs();
    };

    const renderOneCard = (log, host) => {
      const card = document.createElement('div');
      card.className = 'log-card';
      card.dataset.id = String(log.id);
      const d = new Date(log.createdAt);
      const timeStr = `${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      const bpmText = bpmRange(log);
      card.innerHTML = `
        <div class="log-info">
          <div class="log-title">${escapeHtml(log.name)}${log.auto ? '<span class="auto-badge">自动</span>' : ''}</div>
          <div class="log-detail"><span>${icon('clock', 13)} ${fmtDuration(log)}</span>${bpmText ? `<span>${icon('gauge', 13)} ${bpmText}</span>` : ''}${log.page ? `<span>${icon('book', 13)} 第 ${log.page} 页</span>` : ''}<span style="color:var(--muted)">${timeStr}</span></div>
        </div>
        <button class="btn-del" data-id="${log.id}">删除</button>
      `;
      card.querySelector('.btn-del').onclick = (e) => { e.stopPropagation(); removeLog(log); };
      host.appendChild(card);
    };

    const renderGroupCard = (group, index, host) => {
      const sorted = [...group.logs].sort((a, b) => Number(b.createdAt) - Number(a.createdAt));
      const stamps = group.logs.map(log => Number(log.createdAt)).filter(ts => Number.isFinite(ts) && ts > 0);
      const first = stamps.length ? Math.min(...stamps) : 0;
      const last = stamps.length ? Math.max(...stamps) : 0;
      const dayStr = first ? `${new Date(first).getMonth() + 1}月${new Date(first).getDate()}日` : '';
      const span = !first ? '' : (first === last ? clockOf(first) : `${clockOf(first)}–${clockOf(last)}`);
      const expanded = this.expandedGroups.has(group.key);
      const card = document.createElement('div');
      card.className = `log-card log-group${expanded ? ' expanded' : ''}`;
      card.dataset.group = group.key;
      card.innerHTML = `
        <div class="group-head">
          <span class="log-info">
            <span class="log-title">${escapeHtml(group.planName)}<span class="group-badge">${group.logs.length} 项</span></span>
            <span class="log-detail"><span>${icon('clock', 13)} ${formatMinutes(sumMinutes(group.logs))} 分钟</span><span style="color:var(--muted)">${dayStr}${span ? ` ${span}` : ''}</span></span>
          </span>
          <button class="btn-del group-del" type="button">删除</button>
          <button class="group-chevron" type="button" aria-expanded="${expanded ? 'true' : 'false'}" aria-controls="groupBody${index}" aria-label="${expanded ? '收起这次练习的记录' : '展开这次练习的记录'}">${icon('chevronRight', 18)}</button>
        </div>
        <div class="group-body" id="groupBody${index}"${expanded ? '' : ' hidden'}></div>
      `;
      const body = card.querySelector('.group-body');
      // F1：展开体只读——条目不再各带删除按钮，删除统一收到组头那一格
      sorted.forEach((log) => {
        const row = document.createElement('div');
        row.className = 'group-row';
        row.innerHTML = `<span class="group-name">${escapeHtml(log.name)}</span>`
          + `<span class="group-min">${formatMinutes(logMinutes(log))} 分钟</span>`
          + `<span class="group-time">${clockOf(log.createdAt)}</span>`;
        body.appendChild(row);
      });
      const head = card.querySelector('.group-head');
      const chevron = card.querySelector('.group-chevron');
      const toggle = () => {
        const next = !this.expandedGroups.has(group.key);
        if (next) this.expandedGroups.add(group.key); else this.expandedGroups.delete(group.key);
        card.classList.toggle('expanded', next);
        body.hidden = !next;
        chevron.setAttribute('aria-expanded', next ? 'true' : 'false');
        chevron.setAttribute('aria-label', next ? '收起这次练习的记录' : '展开这次练习的记录');
      };
      // 整行（含箭头、含空白）点哪里都展开；删除按钮自己 stopPropagation，不连带展开
      head.onclick = toggle;
      head.querySelector('.group-del').onclick = (event) => { event.stopPropagation(); removeGroup(group); };
      host.appendChild(card);
    };

    const svgBars = (items) => {
      const W = 300, TOP = 16, BASE = 104, H = 128;
      const slot = W / items.length;
      const maxVal = Math.max(1, ...items.map(i => i.value));
      const showValue = items.length <= 7;
      let body = '';
      items.forEach((it, i) => {
        const bw = Math.max(6, Math.min(slot * 0.62, 24));
        const x = i * slot + (slot - bw) / 2;
        const h = (it.value / maxVal) * (BASE - TOP);
        const barClass = it.current ? 'bar current' : 'bar';
        // T-01：零分钟不画柱身、不标 0，只保留轴标签与 tooltip
        if (it.value > 0) {
          body += `<g><title>${it.full}：${formatMinutes(it.value)} 分钟</title>`
               + `<rect class="${barClass}" x="${x.toFixed(1)}" y="${(BASE - Math.max(h, 2)).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(h, 2).toFixed(1)}" rx="3"/></g>`;
        } else {
          body += `<g><title>${it.full}：没有记录</title></g>`;
        }
        if (showValue && it.value > 0) {
          body += `<text class="axis-label" x="${(x + bw / 2).toFixed(1)}" y="${(BASE - h - 3).toFixed(1)}" text-anchor="middle" font-size="10">${formatMinutes(it.value)}</text>`;
        }
        body += `<text class="axis-label" x="${(i * slot + slot / 2).toFixed(1)}" y="120" text-anchor="middle" font-size="10">${it.label}</text>`;
      });
      return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="练习时长柱状图">${body}</svg>`;
    };

    const renderCalendar = (logs) => {
      if (!heatWrap) return { activeDays: 0, total: 0 };
      const WEEKS = 5;
      const today0 = startOfDay(Date.now());
      const todayDow = (new Date(today0).getDay() + 6) % 7;
      const thisMonday = today0 - todayDow * DAY;
      const start = thisMonday - (WEEKS - 1) * 7 * DAY;
      const byDay = new Map();
      logs.forEach((log) => {
        const ts = Number(log && log.createdAt);
        if (!Number.isFinite(ts) || ts <= 0) return;
        const day = startOfDay(ts);
        byDay.set(day, (byDay.get(day) || 0) + logMinutes(log));
      });

      let activeDays = 0;
      let total = 0;
      let cells = '<span class="heat-dow" aria-hidden="true"></span>';
      cells += ['一', '', '三', '', '五', '', '']
        .map((label) => `<span class="heat-dow" aria-hidden="true">${label}</span>`)
        .join('');

      let lastMonth = '';
      for (let week = 0; week < WEEKS; week++) {
        const weekStart = start + week * 7 * DAY;
        const weekDate = new Date(weekStart);
        const monthKey = `${weekDate.getFullYear()}-${weekDate.getMonth()}`;
        const showMonth = monthKey !== lastMonth;
        cells += `<span class="heat-month" aria-hidden="true">${showMonth ? `${weekDate.getMonth() + 1}月` : ''}</span>`;
        lastMonth = monthKey;

        for (let dow = 0; dow < 7; dow++) {
          const ts = weekStart + dow * DAY;
          const value = byDay.get(ts) || 0;
          if (value > 0) {
            activeDays += 1;
            total += value;
          }
          if (ts > today0) {
            cells += '<span class="heat-cell future" aria-hidden="true"></span>';
            continue;
          }
          const d = new Date(ts);
          const level = value <= 0 ? 0 : value < 20 ? 1 : value < 40 ? 2 : value < 60 ? 3 : 4;
          const label = `${d.getMonth() + 1}月${d.getDate()}日`;
          const desc = value > 0 ? `${label} · ${formatMinutes(value)} 分钟` : `${label} · 没有记录`;
          const selected = this.dayFilter === ts;
          const cls = `heat-cell l${level}${ts === today0 ? ' today' : ''}${selected ? ' selected' : ''}`;
          if (value > 0) {
            cells += `<button type="button" class="${cls}" data-day="${ts}" aria-pressed="${selected}" aria-label="${desc}，点按筛选当天记录" title="${desc}">${d.getDate()}</button>`;
          } else {
            cells += `<span class="${cls}" aria-hidden="true" title="${desc}">${d.getDate()}</span>`;
          }
        }
      }

      heatWrap.innerHTML = `
        <div class="heat-head">
          <span class="heat-title">近 5 周</span>
          <span class="heat-total">${activeDays ? `${activeDays} 天 · ${formatMinutes(total)} 分钟` : '暂无记录'}</span>
        </div>
        <div class="heat-grid" role="group" aria-label="近 5 周练习日历${activeDays ? `，${activeDays} 天有记录，共 ${formatMinutes(total)} 分钟` : '，暂无记录'}">${cells}</div>
        <div class="heat-legend" aria-hidden="true"><span>少</span><i class="heat-key l0"></i><i class="heat-key l1"></i><i class="heat-key l2"></i><i class="heat-key l3"></i><i class="heat-key l4"></i><span>多</span></div>
      `;
      return { activeDays, total };
    };

    heatWrap.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-day]');
      if (!btn || !heatWrap.contains(btn)) return;
      const day = Number(btn.dataset.day);
      if (!Number.isFinite(day)) return;
      this.dayFilter = this.dayFilter === day ? null : day;
      this.renderTrend(this.currentLogs || []);
      this.renderLogList(this.currentLogs || []);
    });

    this.rangeMode = localStorage.getItem('gs_trend_range') === 'month' ? 'month' : 'week';
    this.trendView = 'trend';
    const setTrendView = (view) => {
      this.trendView = view === 'calendar' ? 'calendar' : 'trend';
      const isCalendar = this.trendView === 'calendar';
      trendBox.classList.toggle('calendar-view', isCalendar);
      viewSeg.querySelectorAll('.seg-btn').forEach((btn) => {
        const active = btn.dataset.view === this.trendView;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    };
    setTrendView(this.trendView);
    const setTrendOpen = (open) => {
      trendBox.classList.toggle('collapsed', !open);
      trendToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    // 默认收起：先看记录，需要看曲线时再展开
    setTrendOpen(false);

    const setFormOpen = (open) => {
      formBox.classList.toggle('collapsed', !open);
      formToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (!open) {
        const focused = this.shadowRoot.activeElement;
        if (focused && focused.tagName === 'INPUT') focused.blur();
      }
    };
    formToggle.onclick = () => setFormOpen(formBox.classList.contains('collapsed'));

    viewSeg.querySelectorAll('.seg-btn').forEach(btn => {
      btn.onclick = () => {
        setTrendView(btn.dataset.view);
        if (this.currentLogs) this.renderTrend(this.currentLogs);
      };
    });
    segBtns.querySelectorAll('.seg-btn').forEach(btn => {
      btn.onclick = () => {
        this.rangeMode = btn.dataset.range;
        localStorage.setItem('gs_trend_range', this.rangeMode);
        if (this.currentLogs) this.renderTrend(this.currentLogs);
      };
    });
    trendToggle.onclick = () => setTrendOpen(trendBox.classList.contains('collapsed'));

    this.renderTrend = (logs) => {
      setTrendView(this.trendView);
      segBtns.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b.dataset.range === this.rangeMode));
      const items = [];

      if (this.rangeMode === 'week') {
        const today0 = startOfDay(Date.now());
        for (let i = 6; i >= 0; i--) {
          const s = today0 - i * DAY;
          const d = new Date(s);
          const value = sumMinutes(logs.filter(l => l.createdAt >= s && l.createdAt < s + DAY));
          items.push({ label: `${d.getMonth() + 1}/${d.getDate()}`, full: `${d.getMonth() + 1}月${d.getDate()}日`, value, current: i === 0 });
        }
        const total = sumMinutes(logs.filter(l => l.createdAt >= today0 - 6 * DAY));
        const count = logs.filter(l => l.createdAt >= today0 - 6 * DAY).length;
        trendSummary.textContent = `近 7 天共 ${formatMinutes(total)} 分钟 · ${count} 次练习`;
        trendPeek.textContent = `近 7 天 · ${formatMinutes(total)} 分钟`;
      } else {
        const now = new Date();
        for (let i = 11; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          const s = d.getTime();
          const e = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
          const value = sumMinutes(logs.filter(l => l.createdAt >= s && l.createdAt < e));
          items.push({ label: `${d.getMonth() + 1}月`, full: `${d.getFullYear()}年${d.getMonth() + 1}月`, value, current: i === 0 });
        }
        const total = sumMinutes(logs.filter(l => l.createdAt >= new Date(now.getFullYear(), now.getMonth() - 11, 1).getTime()));
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
        const monthMin = sumMinutes(logs.filter(l => l.createdAt >= monthStart));
        trendSummary.textContent = `近 12 个月共 ${formatMinutes(total)} 分钟 · 本月 ${formatMinutes(monthMin)} 分钟`;
        trendPeek.textContent = `近 12 月 · ${formatMinutes(total)} 分钟`;
      }

      chartWrap.innerHTML = logs.length
        ? svgBars(items)
        : `<div class="empty-tip" style="margin:14px 0 4px">还没有练习记录，打一次卡就有曲线了</div>`;
      const calendar = renderCalendar(logs);
      if (this.trendView === 'calendar') {
        trendPeek.textContent = `近 5 周 · ${formatMinutes(calendar.total)} 分钟`;
      }

      // 按曲目聚合（全部记录，取累计时长前 5）
      const agg = new Map();
      logs.forEach(l => {
        const key = String(l.name || '未命名');
        agg.set(key, (agg.get(key) || 0) + logMinutes(l));
      });
      const top = Array.from(agg.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);
      const maxMin = top.length ? top[0][1] : 0;
      topList.innerHTML = top.length
        ? `<div class="trend-sub" style="padding-left:0">累计 TOP${top.length}（全部记录）</div>`
          + top.map(([name, min]) => `
            <div class="top-row">
              <div class="top-name" title="${escapeHtml(name)}">${escapeHtml(name)}</div>
              <div class="top-track"><div class="top-fill" style="width:${maxMin ? Math.round(min / maxMin * 100) : 0}%"></div></div>
              <div class="top-min">${formatMinutes(min)} 分</div>
            </div>`).join('')
        : '';

      // A1：类型分布（五维度）。口径与趋势摘要同窗（近 7 天 / 近 12 月），
      // 按 logs.type 聚合；无 type 的记录（随手练 / 手动打卡 / 历史数据）归「未分类」，有值才出这一行。
      const TYPE_ROWS = [
        ['fitness', '机能'], ['technique', '技巧'], ['rhythm', '节奏'],
        ['repertoire', '曲目'], ['theory', '乐理']
      ];
      const nowRef = new Date();
      const windowStart = this.rangeMode === 'week'
        ? startOfDay(nowRef.getTime()) - 6 * DAY
        : new Date(nowRef.getFullYear(), nowRef.getMonth() - 11, 1).getTime();
      const inWindow = logs.filter(l => Number(l.createdAt) >= windowStart);
      const windowTotal = sumMinutes(inWindow);
      const typeMin = new Map();
      let unclassifiedMin = 0;
      inWindow.forEach(l => {
        const m = logMinutes(l);
        if (!m) return;
        if (TYPE_ROWS.some(([key]) => key === l.type)) {
          typeMin.set(l.type, (typeMin.get(l.type) || 0) + m);
        } else {
          unclassifiedMin += m;
        }
      });
      const distRows = TYPE_ROWS.map(([key, label]) => ({ key, label, value: typeMin.get(key) || 0 }));
      if (unclassifiedMin > 0) distRows.push({ key: '', label: '未分类', value: unclassifiedMin });
      const rangeLabel = this.rangeMode === 'week' ? '近 7 天' : '近 12 月';
      distBlock.innerHTML = windowTotal > 0
        ? `<div class="dist-sub">类型分布 · ${rangeLabel}</div><div class="dist-rows">`
          + distRows.map(r => {
            const pct = Math.round(r.value / windowTotal * 100);
            return `<div class="dist-row" title="${r.label}：${formatMinutes(r.value)} 分钟 · ${pct}%">
              <span class="dist-name">${r.label}</span>
              <span class="dist-track"><span class="dist-fill ${r.key ? 't-' + r.key : 't-none'}" style="width:${pct}%"></span></span>
              <span class="dist-pct">${pct}%</span>
            </div>`;
          }).join('')
          + '</div>'
        : `<div class="dist-sub">类型分布</div><div class="dist-empty">${rangeLabel}暂无记录</div>`;
    };

    const showToast = (msg) => {
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2000);
    };

    this.renderLogList = (logs) => {
      const filtered = filterLogs(logs);
      const rows = buildListRows(filtered);
      const total = logs.length;
      updateDayChip();
      const scope = (!total || (this.filterMode === 'all' && !this.dayFilter))
        ? `${total}`
        : `${filtered.length} / ${total}`;
      const hasGroup = rows.some(row => row.kind === 'group');
      listCount.textContent = hasGroup && rows.length < filtered.length
        ? `${rows.length} 行 · ${scope} 条`
        : `${scope} 条`;
      logList.innerHTML = '';
      if (!total) {
        logList.innerHTML = `<div class="empty-tip">还没有打卡记录，开始你的第一次练习吧！</div>`;
        return;
      }
      if (!filtered.length) {
        logList.innerHTML = `<div class="empty-tip">这个范围内没有记录，换个范围看看</div>`;
        return;
      }
      rows.forEach((row, index) => {
        if (row.kind === 'group') renderGroupCard(row, index, logList);
        else renderOneCard(row.log, logList);
      });
    };

    // 将 loadLogs 挂载到 this 上，方便外部广播触发
    this.loadLogs = async () => {
      const logs = await dbService.getAllLogs();
      this.currentLogs = logs;
      const today = getTodayPracticeSummary(logs);
      formPeek.innerHTML = today.count
        ? `今天 <b>${today.count}</b> 次 · <b>${formatMinutes(today.minutes)}</b> 分钟`
        : '今天还未打卡';
      statCount.textContent = String(logs.length);
      statTime.textContent = formatMinutes(sumMinutes(logs));
      this.renderLogList(logs);
      this.renderTrend(logs);
    };

    btnSubmit.onclick = async () => {
      const name = inpName.value.trim(), minutes = inpTime.value.trim(), bpm = inpBpm.value.trim();
      if (!name) return showToast('请输入练习内容');
      if (!minutes || isNaN(minutes) || minutes <= 0) return showToast('请输入正确的练习时长');

      await dbService.addLog({ name, minutes: parseInt(minutes, 10), bpm: bpm ? parseInt(bpm, 10) : null });

      showToast('打卡成功！');
      inpName.value = ''; inpTime.value = ''; inpBpm.value = '';
      setFormOpen(false);

      this.loadLogs();
      // 这里也广播一下，万一未来其他页面需要知道数据变了呢
      window.dispatchEvent(new CustomEvent('log-updated'));
    };

    btnShare.onclick = async () => {
      const summary = getTodayPracticeSummary(this.currentLogs || []);
      if (!summary.count) {
        showToast('今天还没有打卡，先记录一次练习');
        return;
      }
      try {
        await import('../components/share-preview.js');
        const sheet = document.createElement('guitar-share-preview');
        document.body.appendChild(sheet);
        await sheet.open(summary);
      } catch (err) {
        console.error('[分享卡] 打开失败:', err);
        showToast('练习卡片加载失败');
      }
    };

    // ==================== 导出（记录 + 计划 + 内容库，R10） ====================
    // Android WebView 不认 <a download> + blob（同备份导出坑），
    // 壳内逐个走原生 SaveBackup 写 Download/GuitarShell；网页端打成一个 zip 下载。
    const getNativeSave = () => {
      try {
        const cap = window.Capacitor;
        if (!cap) return null;
        if (typeof cap.isNativePlatform === 'function' && !cap.isNativePlatform()) return null;
        if (cap.Plugins && cap.Plugins.SaveBackup) return cap.Plugins.SaveBackup;
        if (typeof cap.nativePromise === 'function') {
          return { save: (opts) => cap.nativePromise('SaveBackup', 'save', opts) };
        }
      } catch (err) {}
      return null;
    };

    // 扩展名 → MIME：MediaStore 会按 MIME 补后缀，只传 application/json 时
    // `${name}.csv` 会被存成 `${name}.csv.json`（R11 修复，见 SaveBackupPlugin.resolveMime）。
    const mimeOfFile = (name) => {
      const lower = String(name || '').toLowerCase();
      if (lower.endsWith('.csv')) return 'text/csv';
      if (lower.endsWith('.txt') || lower.endsWith('.md')) return 'text/plain';
      return 'application/json';
    };

    const saveFilesNative = async (files, stamp) => {
      const plugin = getNativeSave();
      if (!plugin) return false;
      for (const f of files) {
        const dot = f.name.lastIndexOf('.');
        const base = dot > 0 ? f.name.slice(0, dot) : f.name;
        const ext = dot > 0 ? f.name.slice(dot) : '';
        await plugin.save({
          fileName: `guitarshell-export-${stamp}-${base}${ext}`,
          data: f.text,
          mimeType: mimeOfFile(f.name)
        });
      }
      return true;
    };

    btnExport.onclick = async () => {
      if (btnExport.disabled) return;
      btnExport.disabled = true;
      try {
        const [logs, plans, planLib] = await Promise.all([
          dbService.getAllLogs(),
          dbService.getAllPlans(),
          dbService.getAllPlanLib()
        ]);
        const planItems = plans.reduce(
          (acc, p) => acc + (p.modules || []).reduce((n, m) => n + (m.items || []).length, 0),
          0
        );
        const files = buildExportFiles({ logs, plans, planLib });
        files.push({
          name: 'README.txt',
          text: readmeText({ logs: logs.length, planItems, planLib: planLib.length })
        });
        const stamp = exportFileStamp();

        if (await saveFilesNative(files, stamp)) {
          showToast(`已保存 ${files.length} 个文件到 Download/GuitarShell`);
        } else {
          const zip = buildZip(files);
          const blob = new Blob([zip], { type: 'application/zip' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `guitarshell-export-${stamp}.zip`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1500);
          showToast(`已导出：记录 ${logs.length} 条 / 计划条目 ${planItems} 条 / 内容库 ${planLib.length} 条`);
        }
      } catch (err) {
        console.error('[导出] 失败:', err);
        showToast('导出失败，请重试');
      } finally {
        btnExport.disabled = false;
      }
    };

    this.loadLogs();
  }
}
customElements.define('guitar-practice-log', GuitarPracticeLog);
