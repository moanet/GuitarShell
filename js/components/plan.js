// ==========================================
// js/components/plan.js
// 练习计划板块（0.4.0）：<guitar-plan>
// 视图：home（我的计划 / 预设计划 / 新建三段） · edit · detail（只读） · prepare · quick-pick · quick · run
// 浮层：sheet（内容库底部弹层） · dialog（条目编辑 / 模块设置 / 脏返回 / 删除确认）
// 口径：UI 全部走 docs/Standard/UI_DESIGN_SPEC.md 的尺寸与 token，不照 lab 原型散值
// ==========================================
import { adoptBase } from '../ui/base-sheet.js';
import { icon } from '../services/ui/icons.js';
import { registerLayer } from '../services/ui/ui-layer.js';
import { showToast } from '../services/ui/toast.js';
import { dbService } from '../services/storage/db.js';
import {
  TYPES, TYPE_KEYS, modLabel, mkItem, mkModule, mkPlan, clone,
  metaOf, moduleSummary, moduleOver, countItems, clamp5, sumMin, planBudget
} from '../services/plan/model.js';
import { TEMPLATES, findTpl, tplDesc } from '../services/plan/templates.js';
import { listLibrary, addLibraryItem, updateLibraryItem, removeLibraryItem, ensureSeeded } from '../services/plan/library.js';
import { loadPlans, savePlan, savePlanAsCurrent, removePlan, hasTemplate } from '../services/plan/store.js';
import { createRun, currentEntry, elapsedSec, fmtClock, finishCurrent, skipCurrent, runProgress, saveRunState, loadRunState, clearRunState, isAutoScoreOn, setAutoScoreOn } from '../services/plan/run.js';
import { isGpScore, isGpLiteScore, fileExtension } from '../services/score/score-format.js';

// B1 绑谱：计划内打开 GP 时的抑制键（gp-lite 播放页同名读取，避免与计划执行台重复记账）
const PLAN_RUN_KEY = 'gs-plan-run-v1';
const IMAGE_EXTS = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'avif'];

// 绑定弹层右侧的类型小字：GP / PDF / 图片 / 文本，决定绑定额外要求落小节还是落页码
const scoreKindLabel = (score) => {
  const name = (score && score.name) || '';
  if (isGpScore(name) || isGpLiteScore(name)) return 'GP';
  const ext = fileExtension(name);
  if (ext === 'pdf') return 'PDF';
  if (IMAGE_EXTS.includes(ext)) return '图片';
  return '文本';
};

const scoreBindKind = (score) => {
  const kind = scoreKindLabel(score);
  if (kind === 'GP') return 'gp';
  if (kind === 'PDF') return 'page';
  return '';
};

const esc = (value) => String(value === undefined || value === null ? '' : value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

// BPM 存的是字符串（"60" / "60-70" / 三档旧值 "70-80-90" / 「谱面」）：编辑框只取数字段的最小与最大值，
// 非数字写法（「谱面」/ 空串）按「还没定」处理，两框留空、占位「起 / 止」
const splitBpm = (bpm) => {
  const parts = String(bpm || '').split(/[-–—~]/).map((s) => s.trim()).filter((s) => /^\d+$/.test(s));
  if (!parts.length) return { bpmMin: '', bpmMax: '' };
  return { bpmMin: parts[0], bpmMax: parts.length > 1 ? parts[parts.length - 1] : '' };
};

// 两个 BPM 框并回一个字符串：只填一格或两格相同 → 存单值；两格不同 → 存「起-止」
const bpmText = (minRaw, maxRaw) => {
  const min = String(minRaw === undefined || minRaw === null ? '' : minRaw).trim();
  const max = String(maxRaw === undefined || maxRaw === null ? '' : maxRaw).trim();
  if (!min && !max) return '';
  if (!min || !max || min === max) return min || max;
  return `${min}-${max}`;
};

const planCSS = `
/* ============================================================
   外壳
   ============================================================ */
:host {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  position: relative;
  overflow: hidden;
  background: var(--bg0);
}
.wrap { position: relative; display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; }

/* ============================================================
   首页
   ============================================================ */
.home { display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; }
.home-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 16px 16px 8px; }

.quick-card {
  display: flex; align-items: center; gap: 12px; width: 100%;
  min-height: 48px; padding: 6px 16px; border-radius: var(--r-card);
  border: 1px solid var(--line-strong); background: var(--bg1);
  color: var(--txt); text-align: left;
}
/* 说明小字挪到「随手练」右侧同一行，卡片压到 48 高 */
.q-txt { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex: 1 1 auto; min-width: 0; }
.q-title { font-size: var(--fs-sub); font-weight: 700; white-space: nowrap; }
/* 说明性辅助字：11/400（拍板 C 二级方案；计数与单位另用 11/600） */
.q-note { font-size: var(--fs-aux); font-weight: 400; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* 三段切换：撑满整行（与首页同宽，不再限宽居中）；只有下面各段里的计划条目卡收窄一档，形成「三段 > 卡片」层级 */
.seg {
  display: flex; gap: 4px; margin: 24px 0 24px; padding: 4px;
  border-radius: var(--r-input); border: 1px solid var(--line-strong); background: var(--bg1);
}
/* 三段与「随手练」「内容库」同级：两态都 14/700 + 正文色，只靠实心底区分选中（不靠加粗、不靠降灰） */
.seg-btn {
  flex: 1 1 0; min-width: 0; height: var(--ctl-h-row); padding: 0 8px;
  border: 0; border-radius: var(--r-chip); background: transparent;
  color: var(--txt); font-size: var(--fs-sub); font-weight: 700;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.seg-btn.on {
  background: var(--primary); color: var(--on-primary); font-weight: 700;
}

.panel { padding-bottom: 4px; }

.row-card {
  display: flex; align-items: center; gap: 12px; min-height: 64px;
  margin: 0 16px 12px; padding: 12px 8px 12px 16px;
  border-radius: var(--r-list); border: 1px solid var(--line-strong); background: var(--bg1);
}
.row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.row-name { display: flex; align-items: center; gap: 8px; min-width: 0; }
.row-name .nm {
  font-size: var(--fs-sub); font-weight: 600; min-width: 0;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.row-meta { font-size: var(--fs-aux); font-weight: 600; color: var(--muted); font-variant-numeric: tabular-nums; }
.cur-pill {
  flex: 0 0 auto; height: 20px; padding: 0 8px; border-radius: var(--r-chip);
  font-size: var(--fs-micro); font-weight: 700; line-height: 18px;
  /* U3：状态角标不用主色实底，改中性描边 + muted 字 */
  background: transparent; border: 1px solid var(--line-strong); color: var(--muted);
}
.row-acts { flex: 0 0 auto; display: flex; align-items: center; gap: 4px; }
.joined { font-size: var(--fs-sub); font-weight: 700; color: var(--success); padding: 0 8px; white-space: nowrap; }

.empty {
  margin: 0 0 12px; padding: 20px 16px; text-align: center;
  border: 1px dashed var(--line-strong); border-radius: var(--r-list);
  color: var(--muted); font-size: var(--fs-sub);
}
.tip { margin: 12px 16px 0; color: var(--muted); font-size: var(--fs-aux); font-weight: 400; line-height: 1.6; }
.hint { margin-bottom: 8px; color: var(--muted); font-size: var(--fs-aux); font-weight: 400; line-height: 1.6; }

/* 新建 */
.new-body { padding: 4px 0 8px; }
.fld { display: flex; flex-direction: column; gap: 6px; margin-bottom: 12px; }
/* 新建表单与行卡同宽（296），整体居中，与三段/卡片形成层级 */
/* 新建表单与两 tab 的计划卡（.row-card）同宽同缘：卡自带 16 外边距叠在 home-scroll 的 16 内边距上 */
.new-body .fld { margin: 0 16px 12px; }
.fld-label { font-size: var(--fs-aux); font-weight: 600; color: var(--muted); }
/* 起步方式改成两个入口行（与内容库条同一套语言：48 高 / 圆角 16 / bg1 面 + 强线），点了直接开草稿 */
.start-opt { display: flex; flex-direction: column; gap: 8px; width: 100%; }
.start-row {
  display: flex; align-items: center; gap: 12px; width: 100%; height: 48px; padding: 6px 16px;
  border: 1px solid var(--line-strong); border-radius: var(--r-card); background: var(--bg1);
  color: var(--txt); text-align: left; font-family: inherit;
}
.start-row:active { background: var(--surface-sunken); }
.sr-main { display: flex; align-items: baseline; gap: 8px; flex: 1 1 auto; min-width: 0; }
/* 名称列定宽，两行副文案左缘对齐（看起来像一张表的名字列 + 说明列） */
/* 名称列 14/600：表单内的选项行，比页面级入口条（随手练 / 内容库，14/700）低一档 */
.sr-title { flex: 0 0 auto; min-width: 112px; font-size: var(--fs-sub); font-weight: 600; white-space: nowrap; }
.sr-note { font-size: var(--fs-aux); font-weight: 400; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sr-go { flex: 0 0 auto; display: flex; color: var(--muted); }
/* 内容库入口：列表尾行，与「随手练」「三段」同级（撑满 / 48 高 / 圆角 16 / bg1 面）
   上边距 12 与计划卡的下边距 12 叠成 24（区块间档） */
.lib-entry {
  display: flex; align-items: center; gap: 12px; width: 100%;
  min-height: 48px; margin-top: 12px; padding: 6px 16px;
  border-radius: var(--r-card); border: 1px solid var(--line-strong);
  background: var(--bg1); color: var(--txt); text-align: left;
}
.li-main { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; gap: 8px; }
.li-name { font-size: var(--fs-sub); font-weight: 700; flex: 0 0 auto; }
.li-count { font-size: var(--fs-aux); font-weight: 400; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* ============================================================
   子页（编辑 / 只读详情 / 随手练 / 执行台共用）
   ============================================================ */
.sub { display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; }
.sub-top { flex: 0 0 auto; display: flex; align-items: center; gap: 4px; padding: 8px 16px 0 4px; }
.icon-btn {
  display: inline-flex; align-items: center; justify-content: center;
  width: var(--ctl-h-sub); height: var(--ctl-h-sub); border: 0; border-radius: var(--r-input);
  background: transparent; color: var(--txt); flex: 0 0 auto;
}
/* 统计小字与计划名同行、靠右，与条目行右侧时长/BPM 同一侧 */
.head-meta {
  flex: 0 0 auto; display: flex; align-items: center; gap: 8px;
  margin-left: 8px; font-size: var(--fs-aux); font-weight: 400; color: var(--muted);
  white-space: nowrap; overflow: hidden;
}
.head-meta .dirty { color: var(--primary); }
.sub-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 16px 16px 12px; }

/* 模块卡：整块点击收拢成一行 */
.mod-card {
  margin-bottom: 12px; border-radius: var(--r-card); overflow: hidden;
  border: 1px solid var(--line-strong); background: var(--bg1);
}
.mod-head { display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 6px 0 8px; }
.mod-arrow {
  flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center;
  width: 24px; height: 24px; color: var(--muted); transition: transform .16s ease;
}
.mod-arrow.open { transform: rotate(90deg); }
.mod-name { flex: 1 1 auto; min-width: 0; font-size: var(--fs-sub); font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mod-sum { flex: 0 0 auto; font-size: var(--fs-aux); font-weight: 600; color: var(--muted); font-variant-numeric: tabular-nums; }
.mod-sum.over { color: var(--danger); }
.mod-more {
  flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center;
  width: var(--ctl-h-sub); height: var(--ctl-h-sub); border: 0; border-radius: var(--r-input);
  background: transparent; color: var(--muted);
}
.mod-body { padding: 0 8px 8px; border-top: 1px solid var(--line); }

/* 条目行：48 高 + 细分隔线（与原型一致，避免纯空白让行距显松）
   名称列自适应、真正放不下才省略；时长与 BPM 收进固定宽右列，逐行右边缘对齐 */
.items { display: block; }
.item { display: flex; align-items: center; gap: 8px; height: 48px; padding: 0 8px; border-bottom: 1px solid var(--line); }
.items .item:last-child { border-bottom: 0; }
/* F4：条目拖拽抓手（只在编辑态出现）。整行高、24 宽，起手即抓，touch-action 关掉滚动让位移跟手
   F6：本体只有 24 宽，真机手指很难戳准 → ::after 横向放大热区到 40（行内还有 8px 间距，不会盖住名称） */
.it-grip {
  position: relative;
  flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center;
  width: 24px; height: 100%; margin-left: -6px; color: var(--muted-soft);
  touch-action: none; cursor: grab; user-select: none;
}
.it-grip::after { content: ''; position: absolute; inset: -2px -8px; }
.it-grip:active { cursor: grabbing; color: var(--accent-text); }
/* 拖拽中：被拖行浮起来（F8）——轻微放大 + 阴影 + 主色竖条 + 字重加粗，
   让「已经抓住这一条」一眼可见；其余行在原位置变淡，落点看得清 */
.item.dragging {
  position: relative; z-index: 4; background: var(--bg1); border-radius: var(--r-list);
  transform: scale(1.02);
  box-shadow: 0 10px 24px rgba(var(--shadow-float-rgb), .22), 0 0 0 1px var(--line-strong);
  transition: transform .12s ease, box-shadow .12s ease;
}
.item.dragging .it-name { font-weight: 700; }
.item.dragging .it-grip { color: var(--accent-text); }
/* 其余条目在拖拽期间让位：变淡 + 去掉分隔线的突兀感 */
.sub-scroll.is-dragging .item:not(.dragging) { opacity: .45; }
.sub-scroll.is-dragging .item:not(.dragging) .it-grip { opacity: .4; }
.sub-scroll .item:not(.dragging) { transition: opacity .12s ease; }
/* F10：整行长按当起手点，必须让行内文字不可选 —— 否则安卓长按会进文字选择 / 长按菜单，
   指针被 pointercancel 掉，浮层就只抬起来不跟手（抓手区有 user-select:none 所以一直好用） */
.sub-scroll .item { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
/* F9：拖拽时原行变成「占位框」——内容藏起来、只剩虚线框提示落点，真正跟手的是下面这层浮层 */
.item.drag-ph { background: transparent; box-shadow: none; transform: none; }
.item.drag-ph > * { visibility: hidden; }
.item.drag-ph::before {
  content: ''; position: absolute; left: 0; right: 0; top: 3px; bottom: 3px;
  border: 1px dashed var(--line-strong); border-radius: var(--r-list);
}
/* F9：跟手的浮层。挂组件外层 + fixed，避开 .mod-card 的 overflow 裁剪；
   位置由 JS 用 left/top 定位、位移用 translate3d 跟手指，自身不吃事件 */
.drag-ghost {
  position: fixed; z-index: 42; margin: 0; pointer-events: none;
  display: flex; align-items: center; gap: 8px; padding: 0 8px;
  border-radius: var(--r-list); border: 1px solid var(--line-strong); background: var(--bg1);
  box-shadow: 0 14px 32px rgba(var(--shadow-float-rgb), .24);
  will-change: transform; transform-origin: center center;
}
.drag-ghost .it-name { font-weight: 700; }
.drag-ghost .it-grip { color: var(--accent-text); }
.dot { flex: 0 0 auto; width: 6px; height: 6px; border-radius: var(--r-pill); }
.dot.t-fitness { background: var(--t-fitness); }
.dot.t-technique { background: var(--t-technique); }
.dot.t-rhythm { background: var(--t-rhythm); }
.dot.t-repertoire { background: var(--t-repertoire); }
.dot.t-theory { background: var(--t-theory); }
.it-name {
  flex: 1 1 auto; min-width: 0; font-size: var(--fs-sub); font-weight: 600;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.it-right {
  flex: 0 0 auto; display: flex; align-items: center; justify-content: flex-end; gap: 6px;
  min-width: 64px; text-align: right;
  font-size: var(--fs-aux); font-weight: 600; color: var(--muted); font-variant-numeric: tabular-nums;
}
.it-meta { flex: 0 0 auto; white-space: nowrap; }
.it-bpm {
  flex: 0 0 auto; max-width: 5.5em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
/* B1 绑谱：条目行「谱」标记。视觉尺寸压小不挤行，热区用伪元素外扩（不撑行高） */
.it-score {
  position: relative; flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center;
  height: 22px; padding: 0 6px; border-radius: var(--r-chip); border: 1px solid var(--line-strong);
  background: var(--bg1); color: var(--muted); font-size: var(--fs-micro); font-weight: 700;
}
.it-score::after { content: ''; position: absolute; inset: -11px -8px; }
/* B1 绑谱：条目弹层里的绑谱行与选择弹层列表 */
.bind-row { display: flex; align-items: center; gap: 8px; min-height: var(--ctl-h-sub); }
.bind-name {
  flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  font-size: var(--fs-sub); font-weight: 600; color: var(--txt);
}
.bind-name.off { color: var(--muted); font-weight: 400; }
.bind-do {
  flex: 0 0 auto; height: var(--ctl-h-sub); padding: 0 12px; border-radius: var(--r-input);
  border: 1px solid var(--line-strong); background: var(--bg1); color: var(--txt);
  font-size: var(--fs-sub); font-weight: 600;
}
.pick-list { display: flex; flex-direction: column; gap: 6px; max-height: 46vh; overflow-y: auto; }
.pick-row {
  display: flex; align-items: center; gap: 10px; width: 100%; min-height: var(--ctl-h-sub); padding: 0 12px;
  border-radius: var(--r-list); border: 1px solid var(--line); background: var(--bg1); text-align: left;
}
.pick-name {
  flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  font-size: var(--fs-sub); font-weight: 600; color: var(--txt);
}
.pick-kind { flex: 0 0 auto; font-size: var(--fs-micro); font-weight: 700; color: var(--muted); }
.pick-empty { padding: 18px 4px; text-align: center; font-size: var(--fs-aux); color: var(--muted); }
/* base-override: 必做/选做状态标 18 高是已验收观感（档位无 18，且它是行内标记、不是点击目标）；圆角与字号已引 --r-chip / --fs-micro */
.it-opt {
  flex: 0 0 auto; height: 18px; padding: 0 8px; border-radius: var(--r-chip); line-height: 18px;
  border: 1px solid var(--line-strong); color: var(--muted); font-size: var(--fs-micro); font-weight: 700;
}
.item-add {
  display: flex; align-items: center; justify-content: center; gap: 4px;
  width: 100%; height: var(--ctl-h-sub); margin-top: 4px; border-radius: var(--r-list);
  border: 1px dashed var(--line-strong); background: transparent;
  /* U3：虚线新增钮不再用主色字，避免与选中态争主色 */
  color: var(--muted); font-size: var(--fs-sub); font-weight: 600;
}

/* 准备台：复用模块卡与条目行骨架，去掉折叠箭头 / 编辑钮，条目右侧换成分钟步进 */
.prep-mod-head { padding: 0 12px; }
.prep-item { padding-right: 4px; }
.prep-step { flex: 0 0 auto; display: inline-flex; align-items: center; gap: 2px; }
.prep-step-btn {
  display: inline-flex; align-items: center; justify-content: center;
  width: var(--ctl-h-chip); height: var(--ctl-h-chip); padding: 0; border: 0; border-radius: var(--r-chip);
  background: transparent; color: var(--txt); font-family: inherit;
  font-size: var(--fs-main); font-weight: 600; line-height: 1;
}
.prep-step-btn:active { color: var(--primary); }
.prep-step-btn:disabled { color: var(--muted-soft); }
.prep-min {
  flex: 0 0 auto; min-width: 34px; text-align: center;
  font-size: var(--fs-aux); font-weight: 600; color: var(--muted); font-variant-numeric: tabular-nums;
}
.prep-foot {
  flex: 0 0 auto; padding: 8px 16px calc(12px + env(safe-area-inset-bottom, 0px));
  background: var(--bg0);
}
.prep-sum {
  text-align: center; font-size: var(--fs-aux); font-weight: 600; color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.prep-warn { margin-top: 4px; text-align: center; font-size: var(--fs-aux); font-weight: 600; color: var(--accent-text); }
.prep-warn.over { color: var(--danger); }
.prep-foot .bottom { padding: 8px 0 0; }

/* 底栏 */
.addmod-bar {
  flex: 0 0 auto; display: flex; align-items: center; justify-content: center; gap: 4px;
  height: var(--ctl-h-sub); margin: 12px 16px 0; border-radius: var(--r-list);
  border: 1px dashed var(--line-strong); background: transparent;
  color: var(--muted); font-size: var(--fs-sub); font-weight: 700;
}
/* 底部动作区：不加分隔细线（滚动内容与按钮同底色，靠留白分开） */
.bottom {
  flex: 0 0 auto; display: flex; gap: 12px;
  padding: 8px 16px calc(12px + env(safe-area-inset-bottom, 0px));
  background: var(--bg0);
}
.bottom .btn { flex: 1 1 0; }
/* 随手练底栏：不平分撑满，两钮固定 132 居中 */
.bottom.tight { justify-content: center; gap: 10px; }
.bottom.tight .btn { flex: 0 0 auto; width: 132px; min-width: 0; padding: 0; }
.bottom.single { justify-content: center; }
.bottom .solo { flex: 0 0 auto; width: 240px; max-width: 100%; }

/* 按钮：尺寸 / 圆角 / 字号全部由 base-sheet 角色层给（.btn-main / .btn-sub / .btn-row），
   颜色由 .tone-* 给。本组件不再声明 height / border-radius / font-size（§2.9 归属 ②）。
   这里只保留本板块特有的宽度分配与投影。 */
/* 主按钮暖色投影：§2.5 唯一例外，只给实心主色钮 */
.btn-main.tone-solid { box-shadow: 0 6px 16px rgba(var(--primary-rgb), .18); }
/* 密集行内动作的视觉宽不撑满，热区由 .btn-row::after 外扩补 44 */
.btn-row.row-act { min-width: 56px; }

/* 输入框：容器选择器提高特异性，压过 base-sheet 的 input[type] 基线 */
.fld .txt-in, .sub-top .txt-in, .sub-top .name-in {
  height: var(--ctl-h-sub); min-height: var(--ctl-h-sub); padding: 0 12px; border-radius: var(--r-input);
  border: 1px solid var(--line-strong); background: var(--bg1);
  color: var(--txt); font-size: var(--fs-sub); font-weight: 600; width: 100%;
}
.sub-top .name-in { font-size: var(--fs-main); font-weight: 700; flex: 1 1 auto; min-width: 0; }
/* 计划标题常态是纯文本（无框无底），点一下才原地展开成输入框 */
.name-view {
  flex: 1 1 auto; min-width: 0; display: block; height: 44px; line-height: 44px; padding: 0 4px;
  border: 0; background: transparent; color: var(--txt);
  font-family: inherit; font-size: var(--fs-main); font-weight: 700; text-align: left;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}

/* ============================================================
   随手练 / 执行台
   ============================================================ */
/* 4.3-10.01：随手练选内容页——三组来源，内容库 / 乐谱组内纵向滚动 */
.qp-scroll {
  flex: 1 1 auto; min-height: 0; overflow-y: auto;
  display: flex; flex-direction: column; gap: 16px;
  padding: 8px 16px 16px;
}
.qp-group { display: flex; flex-direction: column; min-height: 0; }
.qp-title { margin: 0 4px 6px; font-size: var(--fs-aux); font-weight: 600; color: var(--muted); }
.qp-list {
  border: 1px solid var(--line-strong); border-radius: var(--r-card);
  background: var(--bg1); overflow: hidden;
}
.qp-list-scroll { max-height: 216px; overflow-y: auto; }
.qp-row {
  display: flex; align-items: center; gap: 8px; width: 100%; min-height: 48px;
  padding: 0 12px; border: 0; border-bottom: 1px solid var(--line); border-radius: 0;
  background: transparent; color: var(--txt); font-family: inherit; text-align: left;
}
.qp-row:last-child { border-bottom: 0; }
.qp-row:active { background: var(--surface-sunken); }
.qp-name {
  flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  font-size: var(--fs-sub); font-weight: 600;
}
.qp-go { flex: 0 0 auto; display: inline-flex; color: var(--muted-soft); }
.qp-empty {
  margin: 0; padding: 18px 12px; text-align: center;
  border: 1px dashed var(--line-strong); border-radius: var(--r-card);
  color: var(--muted); font-size: var(--fs-aux);
}
.qp-list .qp-empty { border: 0; border-radius: 0; }
.center-body {
  flex: 1 1 auto; min-height: 0; overflow-y: auto;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 8px; padding: 16px; text-align: center;
}
.big-clock { font-size: 72px; font-weight: 700; font-variant-numeric: tabular-nums; line-height: 1.1; }
.run-clock { font-size: 34px; font-weight: 700; font-variant-numeric: tabular-nums; }
.run-prog { font-size: var(--fs-aux); font-weight: 700; color: var(--muted); font-variant-numeric: tabular-nums; }
.run-mod { font-size: var(--fs-aux); font-weight: 600; color: var(--primary); }
.run-name { font-size: 20px; font-weight: 700; line-height: 1.3; max-width: 100%; }
.run-meta { font-size: var(--fs-aux); font-weight: 600; color: var(--muted); }
.run-req { font-size: var(--fs-aux); font-weight: 400; color: var(--muted); line-height: 1.6; max-width: 320px; }
/* 4.3-03.02：执行台中央信息区改「左对齐编辑稿」——进度 → 条目名 → 模块标 → 参数 → 要求 自上而下，
   计时压底右对齐、上方一条全宽细线分开。只作用于 .run-body（执行台 / 收工页），
   随手练那一屏仍走 .center-body 的居中版，不受影响。
   4.3-07.04：左右内边距从 24px 加到 32px——真机反馈「文字再往中间收拢一点，
   给左右两边留安全距离」（原稿文字几乎贴到屏边）。 */
.center-body.run-body { gap: 0; align-items: stretch; text-align: left; padding: 22px 32px; }
.run-body .run-prog { letter-spacing: .06em; font-size: 12px; }
/* 4.3-05.05：条目名与「开谱」角标同一行——角标贴右，条目名两行时也不被挤断 */
.run-body .run-title-row { display: flex; align-items: flex-start; gap: 8px; margin-top: 10px; }
.run-body .run-title-row .run-name { flex: 1 1 auto; min-width: 0; margin-top: 0; }
.run-score-badge { flex: 0 0 auto; margin: -6px -8px 0 0; color: var(--primary); }
.run-body .run-name { margin-top: 10px; font-size: 24px; line-height: 1.28; }
/* 4.3-05.04 / .06：模块名回纯文字（去描边、去填充），字号整体上调一档 */
.run-body .run-mod {
  align-self: flex-start; margin-top: 10px;
  font-size: 12px; font-weight: 600; color: var(--muted);
}
.run-body .run-meta { margin-top: 10px; font-size: 14px; }
.run-body .run-req { margin-top: 10px; max-width: none; font-size: 14px; line-height: 1.6; }
.run-body .run-clock {
  margin-top: 22px; padding-top: 14px; width: 100%; text-align: right;
  border-top: 1px solid var(--line); font-size: 30px;
}
/* 4.3-04.01：执行台顶栏「自动开谱」开关。
   4.3-05.06：按全局规范只用文字颜色表状态——关 = 灰字，开 = accent 字；不描边、不填底色。 */
.run-auto {
  flex: 0 0 auto; margin-left: 8px; padding: 2px 0 2px 8px;
  border: 0; background: none;
  font-family: inherit; font-size: 12px; font-weight: 700; line-height: 1.4;
  color: var(--muted); cursor: pointer;
}
.run-auto[aria-pressed="true"] { color: var(--accent-text); }

/* ============================================================
   内容库抽屉（底部弹层 90% / 最大 400 / 顶部圆角 18）
   ============================================================ */
/* 层序：抽屉 24 < 抽屉之上弹窗的遮罩 26 / 弹窗 28。
   弹窗遮罩必须盖住抽屉底部的「＋ 新增内容」，否则弹窗开着还能点到底下按钮。 */
.scrim { position: absolute; inset: 0; z-index: 20; background: var(--mask); }
.scrim-over { z-index: 26; }
.sheet {
  position: absolute; left: 50%; bottom: 0; transform: translateX(-50%); z-index: 24;
  width: 90%; max-width: 400px; height: 80%; max-height: 86%;
  display: flex; flex-direction: column;
  border-radius: var(--r-float) var(--r-float) 0 0; border: 1px solid var(--line-strong); border-bottom: 0;
  background: var(--bg0); box-shadow: 0 -24px 64px rgba(var(--shadow-float-rgb), .22);
}
.sheet-grab { position: relative; flex: 0 0 auto; width: 36px; height: 4px; margin: 8px auto 0; border-radius: var(--r-pill); background: var(--line-strong); touch-action: none; cursor: grab; }
/* 小短横本体只有 36×4，横向放大热区到 ~196×24（参考控件 ::after 热区的既有做法） */
.sheet-grab::after { content: ''; position: absolute; inset: -10px -80px; }
.sheet-head { flex: 0 0 auto; display: flex; align-items: center; gap: 4px; padding: 4px 12px 8px 4px; touch-action: none; }
.sheet-title { flex: 1 1 auto; min-width: 0; font-size: var(--fs-main); font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.s-tag { flex: 0 0 auto; font-size: var(--fs-aux); font-weight: 400; color: var(--muted); }
.type-chips { flex: 0 0 auto; display: flex; gap: 8px; padding: 0 16px 12px; }

/* 类型标签：方块 32 / 圆角 8 / 11px；仅选中显实心类型色（禁止半透明叠色）
   F7：chip 在锁态曾用 span 渲，span 是行内元素 → 文字落在框左上、不居中；
   这里统一给 inline-flex 居中，button / span 两种载体表现一致 */
.chip {
  position: relative; display: inline-flex; align-items: center; justify-content: center;
  flex: 1 1 0; min-width: 0; height: var(--ctl-h-chip); padding: 0 12px;
  border-radius: var(--r-chip); border: 1px solid var(--line-strong); background: var(--bg1);
  color: var(--muted); font-size: var(--fs-aux); font-weight: 600; white-space: nowrap;
}
.chip::before { content: ""; position: absolute; left: 0; right: 0; top: -6px; bottom: -6px; }
.chip.on { font-weight: 700; border-color: transparent; color: var(--on-primary); background: var(--primary); }
.chip.on.t-fitness { background: var(--t-fitness); color: var(--t-fitness-on); }
.chip.on.t-technique { background: var(--t-technique); color: var(--t-technique-on); }
.chip.on.t-rhythm { background: var(--t-rhythm); color: var(--t-rhythm-on); }
.chip.on.t-repertoire { background: var(--t-repertoire); color: var(--t-repertoire-on); }
.chip.on.t-theory { background: var(--t-theory); color: var(--t-theory-on); }
/* F7：板块在计划与内容库两处都可改（改一边同步另一边），原先 F5 的只读 chip 样式已撤 */

.lib-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 0 16px 8px; }
/* 内容库行：并入 48 裸行 + 细分隔线，与模块内条目同一形态（拍板 D③） */
.lib-row {
  display: flex; align-items: center; gap: 8px; min-height: 48px; height: 48px;
  padding: 0 8px; border-bottom: 1px solid var(--line);
  background: transparent; border-radius: 0;
}
.lib-row:last-child { border-bottom: 0; }
.lib-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.lib-name {
  font-size: var(--fs-sub); font-weight: 600;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.lib-meta { font-size: var(--fs-aux); font-weight: 600; color: var(--muted); font-variant-numeric: tabular-nums; }
/* 行尾动作：U3 由主色字降为 muted 字，主色不再出现在行尾文本动作上 */
.lib-act { flex: 0 0 auto; min-width: 44px; text-align: right; font-size: var(--fs-sub); font-weight: 600; color: var(--muted); }
.lib-act.joined { color: var(--success); font-weight: 700; }
.sheet-foot { flex: 0 0 auto; padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0px)); border-top: 1px solid var(--line); background: var(--bg0); }
.sheet-foot .btn { width: 100%; }

/* ============================================================
   对话框（92vw / 最大 380 / 圆角 18 / 内边距 20 / 动作 44 并排）
   ============================================================ */
.dlg {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 28;
  width: 92vw; max-width: 380px; max-height: 88%;
  display: flex; flex-direction: column; overflow: hidden;
  border-radius: var(--r-float); border: 1px solid var(--line-strong);
  background: var(--bg0); box-shadow: 0 24px 64px rgba(var(--shadow-float-rgb), .26);
}
.dlg-head { flex: 0 0 auto; padding: 20px 20px 0; font-size: var(--fs-main); font-weight: 700; }
/* 带返回箭头的一行头：‹ 等价于取消，标题占满剩余宽度 */
.dlg-head.bar { display: flex; align-items: center; gap: 2px; padding: 8px 16px 0 4px; }
.dlg-title { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dlg-sub { flex: 0 0 auto; padding: 6px 20px 0; font-size: var(--fs-aux); font-weight: 400; color: var(--muted); }
.dlg-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 12px 20px 0; }
.dlg-acts { flex: 0 0 auto; display: flex; flex-direction: column; gap: 12px; padding: 20px 20px 20px; }
.dlg-row { display: flex; gap: 12px; justify-content: center; }
/* 并排钮不再平分撑满，固定 120 居中；单列主钮 200 居中 */
.dlg-row .btn { flex: 0 0 auto; width: 120px; }
.dlg-acts > .btn { width: 200px; max-width: 100%; margin-left: auto; margin-right: auto; }
.dlg-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.dlg-grid .btn { width: 100%; }

/* 性质行：「性质」与两个互斥勾选同排，勾选样式对齐节拍器「启用 Swing」的原生 checkbox */
.prop-row { display: flex; align-items: center; gap: 4px; min-height: 44px; margin-bottom: 8px; }
.prop-label { flex: 0 0 auto; margin-right: 4px; font-size: var(--fs-aux); font-weight: 700; color: var(--muted); }
.prop-chk {
  display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 10px;
  font-size: var(--fs-sub); font-weight: 600; color: var(--muted); cursor: pointer;
}
.prop-chk.on { color: var(--txt); font-weight: 700; }
.prop-row input[type="checkbox"] { width: 20px; height: 20px; accent-color: var(--primary); cursor: pointer; }

/* 时长：框内右侧一列上下步进，步长 5（原生 spinner 隐藏，只留自绘一列） */
.num-fld { position: relative; display: block; }
.num-fld .txt-in { padding-right: 48px; }
.num-fld .txt-in::-webkit-outer-spin-button, .num-fld .txt-in::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
.step-col {
  position: absolute; right: 1px; top: 1px; bottom: 1px; width: 44px;
  display: flex; flex-direction: column;
  border-left: 1px solid var(--line); border-radius: 0 9px 9px 0;
}
.step-btn {
  flex: 1 1 0; display: flex; align-items: center; justify-content: center;
  border: 0; background: transparent; color: var(--primary); font-size: var(--fs-aux); font-weight: 700;
}
.step-btn.up { border-bottom: 1px solid var(--line); }
.step-btn:disabled { color: var(--muted); }

/* BPM 起止双框：中间短横；第二格留空 = 沿用第一格，改了才显示区间 */
.bpm-fld { display: flex; align-items: center; gap: 8px; }
.bpm-fld .txt-in { flex: 1 1 0; min-width: 0; text-align: center; }
.bpm-dash { flex: 0 0 auto; color: var(--muted); font-size: var(--fs-sub); font-weight: 700; }
`;


class GuitarPlan extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._ready = false;
    this._overlayOffs = new Map();
    this._timer = null;
    this._runSaveAt = 0;
    this._scrollMemo = { list: 0 };
    this._loaded = false;
    this.state = {
      view: 'home',
      seg: 'mine',
      plans: [],
      lib: [],
      newName: '新计划',
      draft: null,
      dirty: false,
      nameEdit: false,
      detail: null,
      prepare: null,
      prepareFrom: '',
      sheet: null,
      dialog: null,
      folded: {},
      quick: { running: false, base: 0, startedAt: 0, content: null },
      quickPick: null,
      run: null
    };
  }

  connectedCallback() {
    if (this._ready) return;
    this._ready = true;
    this.shadowRoot.innerHTML = '<div class="wrap"></div>';
    adoptBase(this.shadowRoot, planCSS);
    this.wrap = this.shadowRoot.querySelector('.wrap');

    this.shadowRoot.addEventListener('click', (e) => this.onClick(e));
    this.shadowRoot.addEventListener('input', (e) => this.onInput(e));
    this.shadowRoot.addEventListener('change', (e) => this.onInput(e));
    this.shadowRoot.addEventListener('keydown', (e) => this.onKeyDown(e));

    this._onTab = (e) => {
      if (e.detail && e.detail.target === 'view-plan') this.boot();
    };
    window.addEventListener('app-tab-changed', this._onTab);
    // 整库被替换（云同步「覆盖本机」/ 设置「清空数据」）时重新读库；
    // 缺这一条的话 boot() 的 _loaded 旗标会让计划页一直攥着替换前那份数组。
    this._onDataChanged = () => this.onDataChanged();
    window.addEventListener('gs-data-changed', this._onDataChanged);
    // 4.3-01.01：整页跳 GP / 切后台 / 卸载前落一次盘。WebView 里 location.href 跳转前
    // 一定会触发 pagehide，这是「回来还在原条目」的兜底，不依赖阅读器调用方记得保存。
    this._onPageHide = () => this.persistRun();
    window.addEventListener('pagehide', this._onPageHide);
    this._onVisibility = () => {
      if (document.visibilityState === 'hidden') this.persistRun();
    };
    document.addEventListener('visibilitychange', this._onVisibility);

    if (this.sectionActive()) this.boot();
    else this.render();
  }

  disconnectedCallback() {
    window.removeEventListener('app-tab-changed', this._onTab);
    window.removeEventListener('gs-data-changed', this._onDataChanged);
    if (this._onPageHide) window.removeEventListener('pagehide', this._onPageHide);
    if (this._onVisibility) document.removeEventListener('visibilitychange', this._onVisibility);
    this.persistRun();
    this.stopTimer();
    this.dropViewLayer();
    this.dropOverlay();
  }

  sectionActive() {
    const host = this.closest('.view-section');
    return !!(host && host.classList.contains('active'));
  }

  // 数据被整批替换：手上的详情 / 草稿 / 抽屉都可能指向已不存在的数据，统一回计划首页再重读。
  // 不在计划 tab 时只清需重读的旗标，切回来时由 app-tab-changed 触发 boot。
  onDataChanged() {
    this._loaded = false;
    // 书架乐谱可能被导入/删除，绑谱用的缓存一并作废，下次点「谱」重读
    this._scores = null;
    if (!this.sectionActive()) return;
    this.stopTimer();
    Object.assign(this.state, {
      view: 'home',
      detail: null,
      prepare: null,
      prepareFrom: '',
      draft: null,
      dirty: false,
      dialog: null,
      sheet: null,
      quick: { running: false, base: 0, startedAt: 0, content: null },
      quickPick: null,
      run: null
    });
    clearRunState();
    this.boot();
  }

  async boot() {
    if (!this._loaded) {
      this._loaded = true;
      try {
        await ensureSeeded();
        this.state.plans = await loadPlans();
        this.state.lib = await listLibrary();
      } catch (err) {
        console.error('练习计划数据加载失败', err);
      }
    }
    this.restoreRun();
    this.render();
  }

  // ============================================================
  // 渲染
  // ============================================================
  render() {
    const st = this.state;
    let html = '';
    if (st.view === 'home') html = this.homeHTML();
    else if (st.view === 'edit') html = this.subHTML(true);
    else if (st.view === 'detail') html = this.subHTML(false);
    else if (st.view === 'prepare') html = this.prepareHTML();
    else if (st.view === 'quick-pick') html = this.quickPickHTML();
    else if (st.view === 'quick') html = this.quickHTML();
    else if (st.view === 'run') html = this.runHTML();
    if (st.sheet) html += this.sheetHTML();
    if (st.dialog) html += this.dialogHTML();
    this.wrap.innerHTML = html;
    this.restoreScroll();
    this.bindSheetGesture();
    this.bindItemDrag();
    // 标题点击进入编辑态后接管焦点，光标落到末尾；失焦即退出（只换回文本节点，不整页重绘，避免吞掉紧随的点击）
    if (st.view === 'edit' && st.nameEdit) {
      const nameIn = this.wrap.querySelector('[data-field="plan-name"]');
      if (nameIn) {
        nameIn.addEventListener('focusout', () => this.onFocusOut());
        nameIn.focus();
        try { nameIn.setSelectionRange(nameIn.value.length, nameIn.value.length); } catch (e) { /* number/textarea 不适用，忽略 */ }
      }
    }
  }

  restoreScroll() {
    if (this.state.sheet) {
      const list = this.wrap.querySelector('.lib-scroll');
      if (list) list.scrollTop = this._scrollMemo.list || 0;
    }
  }

  // ============================================================
  // 底部弹层下拉关闭（A3）
  // 只在 .sheet 上做：从 .sheet-grab / .sheet-head 起手（头部按钮除外），跟手位移，
  // 松手超过 min(96px, 1/3 弹层高) 就滑出并 closeSheet()，否则 200ms 回弹。
  // .lib-scroll 内部滚动不接管；居中 .dlg 不受影响（仍点遮罩关闭）。
  // ============================================================
  bindSheetGesture() {
    const sheet = this.wrap.querySelector('.sheet');
    if (!sheet) return;
    let startY = 0, dy = 0, dragging = false, pointerId = null;
    const apply = () => { sheet.style.transform = `translate(-50%, ${dy}px)`; };
    const onMove = (event) => {
      if (event.pointerId !== pointerId) return;
      const delta = event.clientY - startY;
      if (!dragging) {
        if (delta < 8) {          // 8px 内算抖动：不上移、只在向上时给一点阻尼跟手
          dy = delta < 0 ? Math.max(delta / 4, -12) : 0;
          apply();
          return;
        }
        dragging = true;
      }
      dy = delta < 0 ? Math.max(delta / 4, -12) : delta;
      apply();
      if (event.cancelable) event.preventDefault();
    };
    const finish = (event) => {
      if (event.pointerId !== pointerId) return;
      sheet.removeEventListener('pointermove', onMove);
      sheet.removeEventListener('pointerup', finish);
      sheet.removeEventListener('pointercancel', finish);
      pointerId = null;
      if (dragging) {
        const limit = Math.min(96, sheet.offsetHeight / 3);
        sheet.style.transition = 'transform .2s ease';
        if (dy > limit) {
          sheet.style.transform = 'translate(-50%, 100%)';
          clearTimeout(this._sheetCloseTimer);
          this._sheetCloseTimer = setTimeout(() => {
            if (this.state.sheet) this.closeSheet();
          }, 200);
        } else {
          sheet.style.transform = 'translate(-50%, 0)';
        }
      } else {
        sheet.style.transform = 'translate(-50%, 0)';
      }
      dragging = false;
      dy = 0;
    };
    sheet.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (pointerId !== null) return;
      const onGrab = !!event.target.closest('.sheet-grab');
      const onHead = !!event.target.closest('.sheet-head');
      if (!onGrab && !onHead) return;
      if (!onGrab && event.target.closest('button')) return; // 头部关闭按钮保留点击语义
      pointerId = event.pointerId;
      startY = event.clientY;
      dy = 0;
      dragging = false;
      sheet.style.transition = 'none';
      try { sheet.setPointerCapture(event.pointerId); } catch (err) { /* 老 WebView 无捕获也不影响 */ }
      sheet.addEventListener('pointermove', onMove);
      sheet.addEventListener('pointerup', finish);
      sheet.addEventListener('pointercancel', finish);
    });
  }

  // ============================================================
  // 条目拖拽排序（F4）
  // 只在编辑态绑定；起手点是行首抓手（data-act="item-grip"）。
  // 拖动期间直接搬 DOM（不重绘，捕获不会断），松手时按 DOM 顺序回写 mod.items；
  // 支持同模块内换位与跨模块搬移（落到某张卡片的行中点以上插到它前面，否则进该模块末尾）。
  // ============================================================
  bindItemDrag() {
    if (this._dragOff) { try { this._dragOff(); } catch (err) { /* 忽略 */ } this._dragOff = null; }
    if (this.state.view !== 'edit' && this.state.view !== 'prepare') return;
    const scroll = this.wrap.querySelector('.sub-scroll');
    let drag = null;   // { row, pointerId, startY, startX, lastY, active, timer }
    let raf = 0;

    const rowsOf = (card) => Array.from(card.querySelectorAll('.items .item'));

    const placeRow = (row, y) => {
      const cards = Array.from(this.wrap.querySelectorAll('.mod-card'));
      let target = null;
      let best = Infinity;
      for (const card of cards) {
        const rect = card.getBoundingClientRect();
        const dist = y < rect.top ? rect.top - y : (y > rect.bottom ? y - rect.bottom : 0);
        if (dist < best) { best = dist; target = card; }
        if (!dist) break;
      }
      if (!target) return;
      const body = target.querySelector('.items');
      if (!body) return;   // 折叠的模块没有条目容器，跳过
      const rows = rowsOf(target).filter((r) => r !== row);
      let before = null;
      for (const r of rows) {
        const rect = r.getBoundingClientRect();
        if (y < rect.top + rect.height / 2) { before = r; break; }
      }
      if (before) body.insertBefore(row, before);
      else body.appendChild(row);
    };

    const tick = () => {
      raf = 0;
      if (!drag || !drag.active || !scroll) return;
      const rect = scroll.getBoundingClientRect();
      const edge = 56;
      const y = drag.lastY;
      if (y < rect.top + edge) scroll.scrollTop -= Math.ceil((rect.top + edge - y) / 3);
      else if (y > rect.bottom - edge) scroll.scrollTop += Math.ceil((y - (rect.bottom - edge)) / 3);
      raf = requestAnimationFrame(tick);
    };

    // 浮层整体跟着手指走：起点已对齐行原位置，位移就是手指相对起手点的位移
    const follow = (y) => {
      if (!drag || !drag.ghost) return;
      drag.ghost.style.transform = `translate3d(0, ${Math.round(y - drag.startY)}px, 0) scale(1.02)`;
    };

    // F10：拦滚动 + 跟手位移改由「常驻的非 passive touchmove」负责。
    // 关键在常驻：监听在 touchstart 那一刻已经挂在链上，Chrome 才不会走被动滚动快路，
    // 长按成立后再 preventDefault 才拦得住；同时用 touch 的坐标喂浮层，
    // 触屏即便收不到 pointermove（被重定向 / 取消）也照样跟手。
    const onTouchMove = (event) => {
      if (!drag || !drag.active) return;   // 还没成立 → 放行，列表照常滚
      if (event.cancelable) event.preventDefault();
      const t = event.touches && event.touches[0];
      if (!t) return;
      drag.lastY = t.clientY;
      follow(t.clientY);
      placeRow(drag.row, t.clientY);
    };

    const activate = () => {
      if (!drag || drag.active) return;
      drag.active = true;
      if (drag.timer) { clearTimeout(drag.timer); drag.timer = 0; }
      const rect = drag.row.getBoundingClientRect();
      drag.gapY = drag.lastY - rect.top;
      drag.row.classList.add('dragging', 'drag-ph');
      if (scroll) scroll.classList.add('is-dragging');
      // F9：拿一条出来做浮层，原行留在原地当占位框
      const ghost = document.createElement('div');
      ghost.className = 'drag-ghost';
      ghost.innerHTML = drag.row.innerHTML;
      ghost.style.left = `${Math.round(rect.left)}px`;
      ghost.style.top = `${Math.round(rect.top)}px`;
      ghost.style.width = `${Math.round(rect.width)}px`;
      ghost.style.height = `${Math.round(rect.height)}px`;
      ghost.style.transform = 'translate3d(0, 0, 0) scale(1.02)';
      this.wrap.appendChild(ghost);
      drag.ghost = ghost;
      try { drag.row.setPointerCapture(drag.pointerId); } catch (err) { /* 无捕获也能跑 */ }
      this._dragPopped = true;   // 松手后紧跟的那次 click 不打开编辑弹层
      // 抓住那一下给个轻震（Android 有 VIBRATE 权限；桌面 / 无实现则静默跳过）
      try { if (navigator.vibrate) navigator.vibrate(12); } catch (err) { /* 忽略 */ }
      raf = requestAnimationFrame(tick);
    };

    const cleanup = (commit) => {
      const d = drag;
      if (!d) return;
      drag = null;
      if (d.timer) clearTimeout(d.timer);
      window.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerup', onEnd, true);
      window.removeEventListener('pointercancel', onEnd, true);
      try { d.row.releasePointerCapture(d.pointerId); } catch (err) { /* 已释放忽略 */ }
      d.row.classList.remove('dragging', 'drag-ph');
      if (scroll) scroll.classList.remove('is-dragging');
      if (d.ghost) { d.ghost.remove(); d.ghost = null; }
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (commit) this.commitDragOrder();
    };

    function onMove(event) {
      if (!drag || event.pointerId !== drag.pointerId) return;
      drag.lastY = event.clientY;
      if (!drag.active) {
        // 长按还没成立：手指先动了（可能只是想滚列表）→ 放弃这次拖拽，把手势还给列表
        if (Math.abs(event.clientY - drag.startY) > 8 || Math.abs(event.clientX - drag.startX) > 8) cleanup(false);
        return;
      }
      if (event.cancelable) event.preventDefault();
      follow(event.clientY);      // 浮层整个跟着手指走（起点对齐行原位置，位移就是手指相对起点的位移）
      placeRow(drag.row, event.clientY);
    }

    function onEnd(event) {
      if (!drag || event.pointerId !== drag.pointerId) return;
      cleanup(drag.active);
    }

    // 统一在容器上起手：命中抓手 → 立刻拖；命中条目行（触屏）→ 长按 380ms 后拖
    const onPointerDown = (event) => {
      if (drag) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const target = event.target;
      if (!target || !target.closest) return;
      const row = target.closest('.item');
      if (!row) return;
      // 行内的「谱」标记是独立按钮，交给它自己的跳转
      if (target.closest('[data-act="item-score"]')) return;
      // 准备台分钟步进钮：点按只改分钟，不参与长按 / 拖拽
      if (target.closest('.prep-step')) return;
      const grip = target.closest('.it-grip');
      if (!grip && event.pointerType === 'mouse') return;   // 鼠标只认抓手，行其余部位照旧是点击
      this._dragPopped = false;
      drag = {
        row, pointerId: event.pointerId, startY: event.clientY, startX: event.clientX,
        lastY: event.clientY, active: false, timer: 0
      };
      // 位移 / 松手挂在 window 捕获阶段：手指移出行外（或长按后指针被重定向）也照样收得到
      window.addEventListener('pointermove', onMove, true);
      window.addEventListener('pointerup', onEnd, true);
      window.addEventListener('pointercancel', onEnd, true);
      if (grip) {
        // 抓手：戳到就抓，不等长按；不参与聚焦 / 选区，也不打开编辑弹层
        activate();
        if (event.cancelable) event.preventDefault();
        return;
      }
      // 条目行：长按成立才拖（提前动了就放弃，见 onMove）
      drag.timer = setTimeout(() => { if (drag && !drag.active) activate(); }, 380);
    };
    this.wrap.addEventListener('pointerdown', onPointerDown);
    // touchmove 常驻登记（非 passive）：见 onTouchMove 注释；每次重绘先卸旧的，避免监听堆积
    this.wrap.addEventListener('touchmove', onTouchMove, { passive: false });
    this._dragOff = () => {
      this.wrap.removeEventListener('pointerdown', onPointerDown);
      this.wrap.removeEventListener('touchmove', onTouchMove);
    };
  }

  // 松手：按各卡片的 DOM 顺序重排 mod.items（编辑页改 draft，准备台只改 prepare 副本）
  commitDragOrder() {
    const plan = this.state.view === 'prepare' ? this.state.prepare : this.state.draft;
    if (!plan) return;
    const map = new Map();
    for (const m of plan.modules || []) for (const it of (m.items || [])) map.set(it.id, it);
    let moved = false;
    for (const card of Array.from(this.wrap.querySelectorAll('.mod-card'))) {
      const head = card.querySelector('.mod-head');
      const mod = head ? plan.modules.find((m) => m.id === head.getAttribute('data-id')) : null;
      const body = card.querySelector('.items');
      if (!mod || !body) continue;
      const ids = Array.from(body.querySelectorAll('.item')).map((el) => el.getAttribute('data-id'));
      const before = (mod.items || []).map((it) => it.id).join(',');
      if (before === ids.join(',')) continue;
      mod.items = ids.map((id) => map.get(id)).filter(Boolean);
      moved = true;
    }
    if (!moved) return;
    if (this.state.view === 'edit') this.state.dirty = true;
    this.render();
    showToast('已调整条目顺序');
  }

  // ---------- 首页 ----------
  homeHTML() {
    const st = this.state;
    const seg = `<div class="seg" role="tablist">
      ${this.segBtn('mine', '我的计划')}${this.segBtn('tpl', '预设计划')}${this.segBtn('new', '新建')}
    </div>`;
    let panel = '';
    if (st.seg === 'mine') panel = this.minePanel();
    else if (st.seg === 'tpl') panel = this.tplPanel();
    else panel = this.newPanel();
    return `<div class="home">
      <div class="home-scroll">
        <button class="quick-card" type="button" data-act="quick-open">
          <span class="q-txt"><span class="q-title">随手练</span><span class="q-note">不绑计划 · 只记一条</span></span>
          ${icon('chevronRight', 18)}
        </button>
        ${seg}
        <div class="panel">${panel}</div>
      </div>
    </div>`;
  }

  libEntryHTML() {
    return `<button class="lib-entry" type="button" data-act="lib-open">
      <span class="li-main">
        <span class="li-name">内容库</span>
        <span class="li-count">${this.state.lib.length} 条练习条目 · 查看 / 编辑</span>
      </span>
      ${icon('chevronRight', 18)}
    </button>`;
  }

  segBtn(key, label) {
    const on = this.state.seg === key ? ' on' : '';
    return `<button class="seg-btn${on}" type="button" role="tab" data-act="seg" data-seg="${key}">${label}</button>`;
  }

  minePanel() {
    const plans = this.state.plans;
    const body = plans.length
      ? plans.map((p) => `<div class="row-card" data-act="open-plan" data-id="${p.id}">
        <div class="row-main">
          <div class="row-name"><span class="nm">${esc(p.name)}</span>${p.current ? '<span class="cur-pill">当前</span>' : ''}</div>
          <div class="row-meta">${metaOf(p)}</div>
        </div>
        <div class="row-acts">
          <button class="btn btn-row row-act tone-quiet-danger" type="button" data-act="del-plan" data-id="${p.id}">删除</button>
          <button class="btn btn-row row-act tone-go" type="button" data-act="run-row" data-id="${p.id}">开始</button>
        </div>
      </div>`).join('')
      : '<div class="empty">还没有计划 · 去「新建」建一份，或从「预设计划」挑一套</div>';
    return `${body}${this.libEntryHTML()}`;
  }

  tplPanel() {
    const plans = this.state.plans;
    const rows = TEMPLATES.map((t) => {
      const joined = hasTemplate(plans, t.id);
      return `<div class="row-card" data-act="open-tpl" data-id="${t.id}">
        <div class="row-main">
          <div class="row-name"><span class="nm">${esc(t.name)}</span></div>
          <div class="row-meta">${tplDesc(t)}</div>
        </div>
        <div class="row-acts">
          ${joined
    ? '<button class="btn btn-row tone-quiet" type="button" data-act="tpl-joined"><span class="joined">已加入</span></button>'
    : `<button class="btn btn-row tone-quiet" type="button" data-act="join-tpl" data-id="${t.id}">加入我的计划</button>`}
        </div>
      </div>`;
    }).join('');
    return `${rows}<div class="tip">预设计划只读：点开看内容，要改就自己「新建」一份。</div>${this.libEntryHTML()}`;
  }

  newPanel() {
    const st = this.state;
    const opt = (val, title, note) => `<button class="start-row" type="button" data-act="create-plan" data-val="${val}">
        <span class="sr-main"><span class="sr-title">${title}</span><span class="sr-note">${note}</span></span>
        <span class="sr-go">${icon('chevronRight', 18)}</span>
      </button>`;
    return `<div class="new-body">
      <div class="fld">
        <span class="fld-label">计划名</span>
        <input class="txt-in" type="text" data-field="new-name" maxlength="40" value="${esc(st.newName)}" placeholder="给这份计划起个名字">
      </div>
      <div class="fld">
        <span class="fld-label">第一步</span>
        <div class="start-opt">
          ${opt('blank', '从空白开始', '自己一个个搭')}
          ${opt('def', '预置 5 个空模块', '热身到乐理先摆好')}
        </div>
      </div>
    </div>${this.libEntryHTML()}`;
  }

  // ---------- 编辑页 / 只读详情 ----------
  subHTML(editable) {
    const st = this.state;
    const plan = editable ? st.draft : st.detail;
    if (!plan) return '<div class="sub"></div>';
    const title = editable
      ? (st.nameEdit
        ? `<input class="name-in" type="text" data-field="plan-name" maxlength="40" value="${esc(plan.name)}">`
        : `<button class="name-view" type="button" data-act="name-edit">${esc(plan.name)}</button>`)
      : `<span class="sheet-title" style="padding-left:4px">${esc(plan.name)}</span>`;
    const meta = editable
      ? `${metaOf(plan)}${st.dirty ? ' <span class="dirty">· 未保存</span>' : ''}`
      : `${metaOf(plan)} · 预设计划 · 只读`;
    // 改名时收掉右侧统计小字，让输入框独占整行，长名字也能一次看全
    const metaHTML = editable && st.nameEdit ? '' : `<span class="head-meta">${meta}</span>`;
    const mods = plan.modules.map((m, i) => this.modCard(m, i, editable)).join('');
    const footer = editable
      ? `<button class="addmod-bar" type="button" data-act="mod-add">＋ 添加模块</button>
         <div class="bottom">
           <button class="btn btn-main tone-quiet" type="button" data-act="save">保存</button>
           <button class="btn btn-main tone-go" type="button" data-act="start">开始</button>
         </div>`
      : `<div class="bottom single">
           <button class="btn btn-main tone-go solo" type="button" data-act="start">开始</button>
         </div>`;
    return `<div class="sub">
      <div class="sub-top">
        <button class="icon-btn" type="button" data-act="back">${icon('chevronLeft', 20)}</button>
        ${title}
        ${metaHTML}
      </div>
      <div class="sub-scroll">${mods || '<div class="empty">这份计划还没有模块</div>'}</div>
      ${footer}
    </div>`;
  }

  modCard(mod, index, editable) {
    const folded = !!this.state.folded[mod.id];
    const items = (mod.items || []).map((it) => this.itemRow(it, mod.id, editable)).join('');
    const addBtn = editable
      ? `<button class="item-add" type="button" data-act="item-add" data-id="${mod.id}">＋ 添加</button>`
      : '';
    return `<div class="mod-card">
      <div class="mod-head" data-act="fold" data-id="${mod.id}">
        <span class="mod-arrow${folded ? ' open' : ''}">${icon('chevronRight', 18)}</span>
        <span class="mod-name">${esc(modLabel(index, mod.name))}</span>
        <span class="mod-sum${moduleOver(mod) ? ' over' : ''}">${moduleSummary(mod)}</span>
        ${editable ? `<button class="mod-more" type="button" data-act="mod-set" data-id="${mod.id}">${icon('pencil', 18)}</button>` : ''}
      </div>
      ${folded ? '' : `<div class="mod-body"><div class="items">${items}</div>${addBtn}</div>`}
    </div>`;
  }

  itemRow(item, moduleId, editable) {
    const typeCls = TYPE_KEYS.includes(item.type) ? ` t-${item.type}` : '';
    // B1：绑了谱的条目在行尾多一个「谱」标记，点它直接打开对应谱面（落页 / 落小节）
    const scoreBadge = item.refHash
      ? `<button class="it-score" type="button" data-act="item-score" data-id="${item.id}" data-mod="${moduleId}" aria-label="打开绑定乐谱" title="打开绑定乐谱">谱</button>`
      : '';
    // F4：编辑态行首给拖拽抓手；点它不打开编辑弹层（data-act 自成一项，closest 先命中它）
    const grip = editable
      ? `<span class="it-grip" data-act="item-grip" data-id="${item.id}" aria-hidden="true">${icon('grip', 16)}</span>`
      : '';
    return `<div class="item"${editable ? ` data-act="item-edit" data-id="${item.id}" data-mod="${moduleId}"` : ''}>
      ${grip}
      <span class="dot${typeCls}"></span>
      <span class="it-name">${esc(item.name)}</span>
      ${item.must ? '' : '<span class="it-opt">选做</span>'}
      ${scoreBadge}
      <span class="it-right">
        <span class="it-meta">${Number(item.minutes) || 0}′</span>
        ${item.bpm ? `<span class="it-bpm">${esc(item.bpm)}</span>` : ''}
      </span>
    </div>`;
  }

  // ---------- 准备台（4.3-09） ----------
  prepareHTML() {
    const plan = this.state.prepare;
    if (!plan) return '<div class="sub"></div>';
    const mods = (plan.modules || []).map((mod, index) => {
      const items = (mod.items || []).map((it) => this.prepareItemRow(it, mod.id)).join('');
      return `<div class="mod-card prep-mod-card">
        <div class="mod-head prep-mod-head" data-id="${mod.id}">
          <span class="mod-name">${esc(modLabel(index, mod.name))}</span>
          <span class="mod-sum${moduleOver(mod) ? ' over' : ''}">${moduleSummary(mod)}</span>
        </div>
        <div class="mod-body"><div class="items">${items}</div></div>
      </div>`;
    }).join('');
    const x = sumMin(plan);
    const y = planBudget(plan);
    const sumText = y > 0 ? `已分配 ${x} 分 / 总时长 ${y} 分` : `已分配 ${x} 分`;
    const warn = y > 0 && x !== y
      ? (x > y ? `已超出总时长 ${x - y} 分` : `还差 ${y - x} 分`)
      : '';
    return `<div class="sub">
      <div class="sub-top">
        <button class="icon-btn" type="button" data-act="prep-back">${icon('chevronLeft', 20)}</button>
        <span class="sheet-title">${esc(plan.name)}</span>
      </div>
      <div class="sub-scroll">${mods || '<div class="empty">这份计划还没有模块</div>'}</div>
      <div class="prep-foot">
        <div class="prep-sum">${sumText}</div>
        ${warn ? `<div class="prep-warn${x > y ? ' over' : ''}">${warn}</div>` : ''}
        <div class="bottom single">
          <button class="btn btn-main tone-go solo" type="button" data-act="prep-start">开始练习</button>
        </div>
      </div>
    </div>`;
  }

  prepareItemRow(item, moduleId) {
    const typeCls = TYPE_KEYS.includes(item.type) ? ` t-${item.type}` : '';
    const minutes = Number(item.minutes) || 0;
    return `<div class="item prep-item" data-id="${item.id}" data-mod="${moduleId}">
      <span class="it-grip" data-act="item-grip" data-id="${item.id}" aria-hidden="true">${icon('grip', 16)}</span>
      <span class="dot${typeCls}"></span>
      <span class="it-name">${esc(item.name)}</span>
      <span class="prep-step">
        <button class="prep-step-btn" type="button" data-act="prep-min-down" data-id="${item.id}" data-mod="${moduleId}" aria-label="减少 5 分钟"${minutes <= 5 ? ' disabled' : ''}>−</button>
        <span class="prep-min">${minutes}′</span>
        <button class="prep-step-btn" type="button" data-act="prep-min-up" data-id="${item.id}" data-mod="${moduleId}" aria-label="增加 5 分钟"${minutes >= 120 ? ' disabled' : ''}>+</button>
      </span>
    </div>`;
  }

  // ---------- 随手练 ----------
  // 4.3-10.01：先选练什么，再进计时；最近练过 / 我的内容库 / 选乐谱三组只读现有库
  quickPickHTML() {
    const qp = this.state.quickPick || { recent: [], lib: [], scores: [], loading: true };
    if (qp.loading) {
      return `<div class="sub">
        <div class="sub-top">
          <button class="icon-btn" type="button" data-act="quick-pick-back">${icon('chevronLeft', 20)}</button>
          <span class="sheet-title">随手练</span>
        </div>
        <div class="qp-scroll"><div class="qp-empty">正在读取…</div></div>
      </div>`;
    }
    const row = (kind, idx, name, type) => {
      const typeCls = TYPE_KEYS.includes(type) ? ` t-${type}` : '';
      return `<button class="qp-row" type="button" data-act="quick-pick-item" data-kind="${kind}" data-idx="${idx}">
        <span class="dot${typeCls}"></span>
        <span class="qp-name">${esc(name)}</span>
        <span class="qp-go">${icon('chevronRight', 16)}</span>
      </button>`;
    };
    const recent = qp.recent.length
      ? qp.recent.map((it, idx) => row('recent', idx, it.name, it.type)).join('')
      : '<div class="qp-empty">还没有练习记录</div>';
    const lib = qp.lib.length
      ? qp.lib.map((it, idx) => row('lib', idx, it.name, it.type)).join('')
      : '<div class="qp-empty">内容库还没有条目</div>';
    const scores = qp.scores.length
      ? qp.scores.map((s, idx) => row('score', idx, s.name, '')).join('')
      : '<div class="qp-empty">书架还没有乐谱</div>';
    return `<div class="sub">
      <div class="sub-top">
        <button class="icon-btn" type="button" data-act="quick-pick-back">${icon('chevronLeft', 20)}</button>
        <span class="sheet-title">随手练</span>
      </div>
      <div class="qp-scroll">
        <div class="qp-group">
          <div class="qp-title">最近练过</div>
          <div class="qp-list">${recent}</div>
        </div>
        <div class="qp-group">
          <div class="qp-title">我的内容库</div>
          <div class="qp-list qp-list-scroll">${lib}</div>
        </div>
        <div class="qp-group">
          <div class="qp-title">选乐谱</div>
          <div class="qp-list qp-list-scroll">${scores}</div>
        </div>
      </div>
    </div>`;
  }

  quickHTML() {
    const q = this.state.quick;
    const sec = this.quickSeconds();
    const toggle = q.running
      ? `<button class="btn btn-main tone-danger" type="button" data-act="quick-pause">${icon('pause', 18)}暂停</button>`
      : `<button class="btn btn-main tone-go" type="button" data-act="quick-run">${icon('play', 18)}${sec > 0 ? '继续' : '开始'}</button>`;
    const picked = q.content && q.content.name ? `随手练 · ${q.content.name}` : '随手练';
    return `<div class="sub">
      <div class="sub-top">
        <button class="icon-btn" type="button" data-act="quick-back">${icon('chevronLeft', 20)}</button>
        <span class="sheet-title" title="${esc(picked)}">${esc(picked)}</span>
      </div>
      <div class="center-body">
        <div class="big-clock" data-clock>${fmtClock(sec)}</div>
        <div class="q-note">不绑计划 · 只记一条</div>
      </div>
      <div class="bottom tight">
        ${toggle}
        <button class="btn btn-main tone-ghost" type="button" data-act="quick-finish">结束</button>
      </div>
    </div>`;
  }

  quickSeconds() {
    const q = this.state.quick;
    return q.base + (q.running ? elapsedSec(q.startedAt) : 0);
  }

  // ---------- 执行台 ----------
  runHTML() {
    const run = this.state.run;
    if (!run) return '<div class="sub"></div>';
    const entry = currentEntry(run);
    if (!entry) {
      return `<div class="sub">
        <div class="sub-top">
          <button class="icon-btn" type="button" data-act="run-back">${icon('chevronLeft', 20)}</button>
          <span class="sheet-title">${esc(run.planName)}</span>
        </div>
        <div class="center-body run-body">
          <div class="run-name">这一轮练完了</div>
          <div class="run-meta">共 ${run.done.length} 条</div>
          <div class="run-clock" data-clock>${fmtClock(Math.round(this.runTotalSec()))}</div>
        </div>
        <div class="bottom">
          <button class="btn btn-main tone-solid" type="button" data-act="run-back">回到计划</button>
        </div>
      </div>`;
    }
    const it = entry.item;
    // 4.3-04.01：顶栏右侧「自动开谱」开关——计划里一条绑谱都没有就不出现，免得白占位置
    const bindCount = run.items.filter((e) => e.item && e.item.refHash).length;
    const autoOn = isAutoScoreOn();
    return `<div class="sub">
      <div class="sub-top">
        <button class="icon-btn" type="button" data-act="run-quit">${icon('chevronLeft', 20)}</button>
        <span class="sheet-title">${esc(run.planName)}</span>
        ${bindCount ? `<button class="run-auto" type="button" data-act="run-auto" aria-pressed="${autoOn ? 'true' : 'false'}">自动开谱</button>` : ''}
      </div>
      <div class="center-body run-body">
        <div class="run-prog">${runProgress(run)} 条</div>
        <div class="run-title-row">
          <div class="run-name">${esc(it.name)}</div>
          ${it.refHash ? `<button class="icon-btn run-score-badge" type="button" data-act="run-score" aria-label="打开绑定乐谱" title="打开绑定乐谱">${icon('music', 18)}</button>` : ''}
        </div>
        <div class="run-mod">${esc(modLabel(entry.modIndex, entry.modName))}</div>
        <div class="run-meta">${it.minutes}′${it.bpm ? ` · BPM ${esc(it.bpm)}` : ''}${it.must ? '' : ' · 选做'}</div>
        ${it.req ? `<div class="run-req">${esc(it.req)}</div>` : ''}
        <div class="run-clock" data-clock>${fmtClock(elapsedSec(run.itemStartedAt))}</div>
      </div>
      <div class="bottom">
        <button class="btn btn-main tone-ghost" type="button" data-act="run-skip">跳过</button>
        <button class="btn btn-main tone-solid" type="button" data-act="run-done">完成</button>
      </div>
    </div>`;
  }

  runTotalSec() {
    const run = this.state.run;
    if (!run) return 0;
    return run.done.reduce((acc, d) => acc + (d.seconds || 0), 0);
  }

  // ---------- 内容库抽屉 ----------
  sheetHTML() {
    const st = this.state;
    const sheet = st.sheet;
    const manage = sheet.mode === 'manage';
    const filter = sheet.filter || '';
    const lib = st.lib.filter((it) => !filter || it.type === filter);
    const headTitle = manage ? '内容库' : '添加条目';
    const rows = lib.map((it) => {
      const joined = !manage && this.moduleHasItem(sheet.moduleId, it.name);
      const act = manage
        ? '<span class="lib-act edit" data-act="lib-edit" data-id="' + it.id + '">编辑</span>'
        : (joined ? '<span class="lib-act joined">已加入</span>' : '<span class="lib-act" data-act="lib-pick" data-id="' + it.id + '">＋</span>');
      return `<div class="lib-row" data-act="lib-row" data-id="${it.id}">
        <span class="dot t-${it.type}"></span>
        <div class="lib-main">
          <div class="lib-name">${esc(it.name)}</div>
          <div class="lib-meta">${it.minutes} 分${it.bpm ? ` · BPM ${esc(it.bpm)}` : ''} · ${it.must ? '必做' : '选做'}</div>
        </div>
        ${act}
      </div>`;
    }).join('');
    const chips = TYPE_KEYS.map((key) => {
      const on = filter === key ? ` on t-${key}` : '';
      return `<button class="chip${on}" type="button" data-act="lib-filter" data-type="${key}">${TYPES[key]}</button>`;
    }).join('');
    return `<div class="scrim" data-act="sheet-mask"></div>
    <div class="sheet" role="dialog" aria-label="${headTitle}">
      <div class="sheet-grab"></div>
      <div class="sheet-head">
        <button class="icon-btn" type="button" data-act="sheet-close">${icon('chevronLeft', 20)}</button>
        <span class="sheet-title">${headTitle}</span>
        <span class="s-tag">${manage ? `库管理 · ${st.lib.length} 条` : `${lib.length} 条`}</span>
      </div>
      <div class="type-chips">${chips}</div>
      <div class="lib-scroll">${rows || '<div class="empty">这个类型下还没有条目</div>'}</div>
      <div class="sheet-foot"><button class="btn btn-sub tone-dashed" type="button" data-act="lib-new">＋ 新增内容</button></div>
    </div>`;
  }

  moduleHasItem(moduleId, name) {
    const plan = this.state.draft;
    if (!plan) return false;
    const mod = plan.modules.find((m) => m.id === moduleId);
    return !!(mod && (mod.items || []).some((it) => it.name === name));
  }

  // ---------- 对话框 ----------
  dialogHTML() {
    const d = this.state.dialog;
    if (!d) return '';
    if (d.kind === 'item') return this.itemDialogHTML(d);
    if (d.kind === 'mod') return this.modDialogHTML(d);
    if (d.kind === 'score') return this.scorePickHTML(d);
    if (d.kind === 'dirty') {
      return `<div class="scrim scrim-over" data-act="dlg-mask-none"></div>
      <div class="dlg" role="dialog" aria-label="计划还没保存">
        <div class="dlg-head">计划还没保存</div>
        <div class="dlg-sub">「${esc(d.name)}」的改动会丢掉。</div>
        <div class="dlg-acts">
          <button class="btn btn-main tone-solid" type="button" data-act="dlg-save-back">保存并返回</button>
          <div class="dlg-row">
            <button class="btn btn-main tone-ghost" type="button" data-act="dlg-drop-back">直接退出</button>
            <button class="btn btn-main tone-ghost" type="button" data-act="dlg-cancel">取消</button>
          </div>
        </div>
      </div>`;
    }
    if (d.kind === 'confirm-del') {
      return `<div class="scrim scrim-over" data-act="dlg-cancel"></div>
      <div class="dlg" role="dialog" aria-label="删除计划">
        <div class="dlg-head">删除计划</div>
        <div class="dlg-sub">「${esc(d.name)}」及其条目会一起删除。</div>
        <div class="dlg-acts">
          <div class="dlg-row">
            <button class="btn btn-main tone-ghost" type="button" data-act="dlg-cancel">取消</button>
            <button class="btn btn-main tone-danger" type="button" data-act="dlg-del">删除</button>
          </div>
        </div>
      </div>`;
    }
    if (d.kind === 'run-quit') {
      return `<div class="scrim scrim-over" data-act="dlg-cancel"></div>
      <div class="dlg" role="dialog" aria-label="结束这一轮练习">
        <div class="dlg-head">结束这一轮练习？</div>
        <div class="dlg-sub">已完成的 ${this.state.run ? this.state.run.done.length : 0} 条会照常记入练琴记录。</div>
        <div class="dlg-acts">
          <div class="dlg-row">
            <button class="btn btn-main tone-ghost" type="button" data-act="dlg-cancel">继续练</button>
            <button class="btn btn-main tone-danger" type="button" data-act="dlg-run-end">结束</button>
          </div>
        </div>
      </div>`;
    }
    return '';
  }

  itemDialogHTML(d) {
    // F7：板块在两个入口都开放编辑——计划里改会写回内容库同 id 的原件（见 dialogItemOk），
    // 内容库里改会同步所有计划里的副本（见 syncPlanItemType）
    const chips = TYPE_KEYS.map((key) => {
      const on = d.type === key ? ` on t-${key}` : '';
      return `<button class="chip${on}" type="button" data-act="dlg-type" data-type="${key}">${TYPES[key]}</button>`;
    }).join('');
    // 计划内条目（itemId）与内容库条目（libId）都算编辑态：标题「编辑条目」、按钮「保存」
    const isEdit = !!d.itemId || !!d.libId;
    const min = Number(d.minutes) || 0;
    const bpmMin = d.bpmMin || '';
    const bpmMax = d.bpmMax || '';
    return `<div class="scrim scrim-over" data-act="dlg-cancel"></div>
    <div class="dlg" role="dialog" aria-label="${isEdit ? '编辑条目' : '新增条目'}">
      <div class="dlg-head bar">
        <button class="icon-btn" type="button" data-act="dlg-cancel">${icon('chevronLeft', 20)}</button>
        <span class="dlg-title">${isEdit ? '编辑条目' : '新增条目'}</span>
      </div>
      <div class="dlg-sub">${d.toLib ? '写进内容库，之后每个计划都能挑。' : '只写进这份计划，不进内容库。'}</div>
      <div class="dlg-body">
        <div class="fld">
          <span class="fld-label">名称</span>
          <input class="txt-in" type="text" data-field="dlg-name" maxlength="60" value="${esc(d.name)}" placeholder="练什么">
        </div>
        <div class="fld">
          <span class="fld-label">板块</span>
          <div class="type-chips" style="padding:0">${chips}</div>
        </div>
        <div class="prop-row">
          <span class="prop-label">性质</span>
          <label class="prop-chk${d.must ? ' on' : ''}"><input type="checkbox" data-act="dlg-prop" data-val="must"${d.must ? ' checked' : ''}>必做</label>
          <label class="prop-chk${d.must ? '' : ' on'}"><input type="checkbox" data-act="dlg-prop" data-val="opt"${d.must ? '' : ' checked'}>选做</label>
        </div>
        <div class="fld">
          <span class="fld-label">时长（分）</span>
          <div class="num-fld">
            <input class="txt-in" type="number" inputmode="numeric" min="5" max="120" step="5" data-field="dlg-min" value="${min}">
            <span class="step-col">
              <button class="step-btn up" type="button" data-act="dlg-min-up"${min >= 120 ? ' disabled' : ''}>${icon('chevronUp', 14)}</button>
              <button class="step-btn" type="button" data-act="dlg-min-down"${min <= 5 ? ' disabled' : ''}>${icon('chevronDown', 14)}</button>
            </span>
          </div>
        </div>
        <div class="fld">
          <span class="fld-label">BPM</span>
          <div class="bpm-fld">
            <input class="txt-in" type="number" inputmode="numeric" data-field="dlg-bpm-min" value="${esc(bpmMin)}" placeholder="起">
            <span class="bpm-dash">–</span>
            <input class="txt-in" type="number" inputmode="numeric" data-field="dlg-bpm-max" value="${esc(bpmMax)}" placeholder="${esc(bpmMin || '止')}">
          </div>
        </div>
        <div class="hint">时长只能填 5 的倍数（5–120）。BPM 只填左边就按同值练，右边改了才显示区间。</div>
        <div class="fld">
          <span class="fld-label">要求</span>
          <input class="txt-in" type="text" data-field="dlg-req" maxlength="60" value="${esc(d.req)}" placeholder="一句可检查的要点">
        </div>
        <div class="fld">
          <span class="fld-label">绑谱</span>
          <div class="bind-row">
            <span class="bind-name${d.refHash ? '' : ' off'}">${esc(d.refHash ? (d.bindName || d.book || '已绑定乐谱') : '未绑定乐谱')}</span>
            <button class="bind-do" type="button" data-act="dlg-bind">${d.refHash ? '更换' : '选择乐谱'}</button>
            ${d.refHash ? '<button class="bind-do" type="button" data-act="dlg-unbind">解除</button>' : ''}
          </div>
          ${d.refHash && d.bindKind === 'page'
    ? `<input class="txt-in" type="number" inputmode="numeric" min="1" data-field="dlg-page" value="${Number(d.page) > 0 ? Number(d.page) : ''}" placeholder="第几页（可留空，留空按上次阅读位置）">`
    : ''}
          ${d.refHash && d.bindKind === 'gp'
    ? `<input class="txt-in" type="text" data-field="dlg-range" maxlength="20" value="${esc(d.gpRange || '')}" placeholder="起小节，如 3 或 3-8（可留空）">`
    : ''}
        </div>
        <div class="fld">
          <span class="fld-label">备注</span>
          <input class="txt-in" type="text" data-field="dlg-book" maxlength="40" value="${esc(d.book)}" placeholder="书名 / 页码，可留空">
        </div>
      </div>
      <div class="dlg-acts">
        <div class="dlg-row">
          ${isEdit ? '<button class="btn btn-main tone-quiet-danger" type="button" data-act="dlg-item-del">删除</button>' : ''}
          <button class="btn btn-main tone-quiet" type="button" data-act="dlg-ok">保存</button>
        </div>
      </div>
    </div>`;
  }

  // B1：绑谱选择弹层（从条目弹层里「选择乐谱」进入，选完回到条目弹层）
  scorePickHTML(d) {
    const list = (d.scores || []).filter((s) => s && (s.fileHash || s.uid));
    const rows = list.length
      ? list.map((s) => `<button class="pick-row" type="button" data-act="pick-score" data-ref="${esc(s.fileHash || s.uid)}">
          <span class="pick-name">${esc((s.name || '未命名').replace(/\.(pdf|png|jpe?g|webp|gif|bmp|avif|gtm|cho|chordpro|pro|gp|gpx|gp3|gp4|gp5)$/i, ''))}</span>
          <span class="pick-kind">${scoreKindLabel(s)}</span>
        </button>`).join('')
      : '<div class="pick-empty">书架里还没有乐谱，先去「乐谱」页导入。</div>';
    return `<div class="scrim scrim-over" data-act="pick-cancel"></div>
    <div class="dlg" role="dialog" aria-label="选择乐谱">
      <div class="dlg-head">选择乐谱</div>
      <div class="dlg-sub">绑定后条目行会出现「谱」标记：GP 落到你填的小节，PDF 落到你填的页码。</div>
      <div class="dlg-body"><div class="pick-list">${rows}</div></div>
      <div class="dlg-acts">
        <div class="dlg-row">
          <button class="btn btn-main tone-ghost" type="button" data-act="pick-cancel">返回</button>
        </div>
      </div>
    </div>`;
  }

  modDialogHTML(d) {
    const plan = this.state.draft;
    const mod = plan ? plan.modules[d.index] : null;
    if (!mod) return '';
    return `<div class="scrim scrim-over" data-act="dlg-cancel"></div>
    <div class="dlg" role="dialog" aria-label="模块设置">
      <div class="dlg-head">模块设置</div>
      <div class="dlg-sub">当前位置：${esc(modLabel(d.index, mod.name))}</div>
      <div class="dlg-body">
        <div class="fld">
          <span class="fld-label">模块名</span>
          <input class="txt-in" type="text" data-field="mod-name" maxlength="20" value="${esc(mod.name)}">
        </div>
        <div class="hint">序号跟着位置自动变，不用手改。</div>
      </div>
      <div class="dlg-acts">
        <div class="dlg-grid">
          <button class="btn btn-sub tone-ghost" type="button" data-act="mod-up"${d.index === 0 ? ' disabled' : ''}>上移</button>
          <button class="btn btn-sub tone-ghost" type="button" data-act="mod-down"${d.index === plan.modules.length - 1 ? ' disabled' : ''}>下移</button>
          <button class="btn btn-sub tone-ghost" type="button" data-act="mod-del">删除模块</button>
          <button class="btn btn-sub tone-solid" type="button" data-act="mod-done">完成</button>
        </div>
      </div>
    </div>`;
  }

  // ============================================================
  // 浮层与层栈
  // ============================================================
  openSheet(sheet) {
    clearTimeout(this._sheetCloseTimer);
    this.state.sheet = sheet;
    this._scrollMemo.list = 0;
    this.registerOverlay('plan-sheet', () => this.closeSheet());
    this.render();
  }

  closeSheet() {
    if (!this.state.sheet) return;
    clearTimeout(this._sheetCloseTimer);
    this.state.sheet = null;
    this.dropOverlay('plan-sheet');
    this.render();
  }

  openDialog(dialog) {
    this.state.dialog = dialog;
    // 每类弹窗独占一层：抽屉里开条目弹窗、弹窗里再开确认框时，下层不能被一起撤掉
    this.registerOverlay('plan-dialog-' + (dialog && dialog.kind ? dialog.kind : 'misc'), () => this.closeDialog());
    this.render();
  }

  closeDialog() {
    if (!this.state.dialog) return;
    const id = 'plan-dialog-' + (this.state.dialog.kind || 'misc');
    this.state.dialog = null;
    this.dropOverlay(id);
    this.render();
  }

  // 浮层可叠放（抽屉 + 弹窗、弹窗 + 确认框）。按 id 分别登记，关一层只撤自己那层；
  // 早先只用一个槽并在登记时先 drop 旧层，导致「关掉弹窗后抽屉的返回层也没了」，返回键直接退应用。
  registerOverlay(id, close) {
    if (!this._overlayOffs) this._overlayOffs = new Map();
    const prev = this._overlayOffs.get(id);
    if (prev) {
      prev();
      this._overlayOffs.delete(id);
    }
    this._overlayOffs.set(id, registerLayer({ id, close, blocksNavigation: true }));
  }

  dropOverlay(id) {
    if (!this._overlayOffs) return;
    if (id) {
      const off = this._overlayOffs.get(id);
      if (off) {
        off();
        this._overlayOffs.delete(id);
      }
      return;
    }
    for (const off of this._overlayOffs.values()) off();
    this._overlayOffs.clear();
  }

  // 视图层：编辑 / 详情 / 随手练 / 执行台也要吃返回键，否则返回直接退应用
  setViewLayer(id, close) {
    this.dropViewLayer();
    this._viewLayerOff = registerLayer({ id, close, blocksNavigation: false });
  }

  dropViewLayer() {
    if (this._viewLayerOff) { this._viewLayerOff(); this._viewLayerOff = null; }
  }

  // ============================================================
  // 计时
  // ============================================================
  startTimer() {
    this.stopTimer();
    this._timer = setInterval(() => {
      const st = this.state;
      let sec = 0;
      if (st.view === 'quick') sec = this.quickSeconds();
      else if (st.view === 'run' && st.run) {
        const entry = currentEntry(st.run);
        sec = entry ? elapsedSec(st.run.itemStartedAt) : Math.round(this.runTotalSec());
      } else return;
      const clock = this.wrap.querySelector('[data-clock]');
      if (clock) clock.textContent = fmtClock(sec);
      // 4.3-01.01：执行台计时中每 5s 落一次盘，杀进程最多丢 5s
      if (st.view === 'run' && Date.now() - this._runSaveAt >= 5000) this.persistRun();
    }, 250);
  }

  stopTimer() {
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
  }

  // ============================================================
  // 状态切换
  // ============================================================
  goHome() {
    this.state.view = 'home';
    this.state.detail = null;
    this.state.prepare = null;
    this.state.prepareFrom = '';
    this.state.quickPick = null;
    this.dropViewLayer();
    this.stopTimer();
    this.render();
  }

  async openPlan(plan) {
    this.state.draft = clone(plan);
    this.state.dirty = false;
    this.state.nameEdit = false;
    this.state.view = 'edit';
    this.state.folded = {};
    this.setViewLayer('plan-edit', () => this.backFromEdit());
    this.render();
  }

  backFromEdit() {
    if (this.state.dirty) {
      this.openDialog({ kind: 'dirty', name: this.state.draft ? this.state.draft.name : '' });
      return;
    }
    this.state.draft = null;
    this.goHome();
  }

  openDetail(plan) {
    this.state.detail = plan;
    this.state.view = 'detail';
    this.state.folded = {};
    this.setViewLayer('plan-detail', () => this.goHome());
    this.render();
  }

  // 准备台退出：不弹「放弃」，回进准备台之前的视图（详情 / 编辑原路返回）
  backFromPrepare() {
    const st = this.state;
    const from = st.prepareFrom;
    st.prepare = null;
    st.prepareFrom = '';
    if (from === 'edit') {
      st.view = 'edit';
      this.setViewLayer('plan-edit', () => this.backFromEdit());
    } else {
      st.view = 'detail';
      this.setViewLayer('plan-detail', () => this.goHome());
    }
    this.render();
  }

  // ============================================================
  // 动作
  // ============================================================
  async onClick(e) {
    const hit = e.target.closest('[data-act]');
    if (!hit) return;
    const act = hit.getAttribute('data-act');
    const id = hit.getAttribute('data-id');
    const st = this.state;

    switch (act) {
      // ---------- 首页 ----------
      case 'seg':
        st.seg = hit.getAttribute('data-seg');
        this.render();
        return;
      case 'quick-open':
        await this.openQuickPick();
        return;
      case 'quick-pick-back':
        this.backFromQuickPick();
        return;
      case 'quick-pick-item': {
        const kind = hit.getAttribute('data-kind');
        const idx = Number(hit.getAttribute('data-idx'));
        const qp = st.quickPick || {};
        const raw = kind === 'recent' ? (qp.recent || [])[idx]
          : (kind === 'lib' ? (qp.lib || [])[idx] : (qp.scores || [])[idx]);
        if (!raw) return;
        const content = kind === 'lib'
          ? { name: raw.name, type: raw.type, itemId: raw.id }
          : (kind === 'score'
            ? { name: raw.name, scoreId: raw.id }
            : { name: raw.name, ...(raw.type ? { type: raw.type } : {}) });
        st.quick = { running: true, base: 0, startedAt: Date.now(), content };
        st.quickPick = null;
        st.view = 'quick';
        this.setViewLayer('plan-quick', () => this.closeQuick());
        this.startTimer();
        this.render();
        return;
      }
      case 'open-plan': {
        const plan = st.plans.find((p) => p.id === id);
        if (plan) this.openPlan(plan);
        return;
      }
      case 'del-plan': {
        const plan = st.plans.find((p) => p.id === id);
        if (plan) this.openDialog({ kind: 'confirm-del', id: plan.id, name: plan.name });
        return;
      }
      case 'run-row': {
        const plan = st.plans.find((p) => p.id === id);
        if (plan) this.startRun(plan);
        return;
      }
      case 'open-tpl': {
        const tpl = findTpl(id);
        if (tpl) this.openDetail(tpl.make());
        return;
      }
      case 'join-tpl': {
        const tpl = findTpl(id);
        if (!tpl) return;
        if (hasTemplate(st.plans, tpl.id)) { showToast('这份已经在「我的计划」里了'); return; }
        const plan = tpl.make();
        plan.fromTpl = tpl.id;
        plan.current = false;
        st.plans.push(plan);
        // 加入预设计划不抢「当前」标记，用户点「开始」时才切
        await dbService.putPlan(plan);
        this.render();
        showToast('已加入「我的计划」');
        return;
      }
      case 'tpl-joined':
        showToast('这份已经在「我的计划」里了');
        return;
      case 'create-plan': {
        const name = (st.newName || '').trim() || '新计划';
        const val = hit.getAttribute('data-val') || 'blank';
        st.draft = mkPlan(name, val === 'def' ? null : []);
        st.dirty = false;
        st.view = 'edit';
        st.folded = {};
        st.nameEdit = false;
        st.newName = '新计划';
        this.setViewLayer('plan-edit', () => this.backFromEdit());
        this.render();
        return;
      }
      case 'lib-open':
        this.openSheet({ mode: 'manage', moduleId: null, filter: '' });
        return;

      // ---------- 子页通用 ----------
      case 'back':
        this.backFromEdit();
        return;
      case 'name-edit':
        st.nameEdit = true;
        this.render();
        return;
      case 'save':
        await this.saveDraft();
        return;
      case 'start':
        await this.startFromCurrentView();
        return;

      // ---------- 准备台（4.3-09） ----------
      case 'prep-back':
        this.backFromPrepare();
        return;
      case 'prep-start': {
        const plan = st.prepare;
        if (!plan) return;
        this.startRun(plan);
        return;
      }
      case 'prep-min-up':
      case 'prep-min-down': {
        const plan = st.prepare;
        const mods = plan ? (plan.modules || []) : [];
        const mod = mods.find((m) => m.id === hit.getAttribute('data-mod'));
        const item = mod ? (mod.items || []).find((it) => it.id === id) : null;
        if (!item) return;
        const delta = act === 'prep-min-up' ? 5 : -5;
        item.minutes = clamp5((Number(item.minutes) || 0) + delta);
        this.render();
        return;
      }

      // ---------- 模块 ----------
      case 'fold': {
        if (hit.getAttribute('data-act') !== 'fold') return;
        st.folded[id] = !st.folded[id];
        this.render();
        return;
      }
      case 'mod-add': {
        const plan = st.draft;
        if (!plan) return;
        plan.modules.push(mkModule({ name: '新模块', budget: 0 }));
        st.dirty = true;
        this.render();
        return;
      }
      case 'mod-set': {
        const plan = st.draft;
        const index = plan.modules.findIndex((m) => m.id === id);
        if (index < 0) return;
        this.openDialog({ kind: 'mod', index, modId: id });
        return;
      }
      case 'mod-up':
        this.moveModule(-1);
        return;
      case 'mod-down':
        this.moveModule(1);
        return;
      case 'mod-del': {
        const plan = st.draft;
        if (!plan || plan.modules.length <= 1) { showToast('至少留一个模块'); return; }
        const mod = plan.modules[st.dialog.index];
        plan.modules.splice(st.dialog.index, 1);
        st.dirty = true;
        this.closeDialog();
        return;
      }
      case 'mod-done':
        this.closeDialog();
        return;
      case 'item-grip':
        return;   // F4：抓手只负责拖拽，点击不打开编辑弹层
      case 'item-edit': {
        // F6：刚在这行拖拽过，松手那次 click 只吞掉，不打开编辑弹层
        if (this._dragPopped) { this._dragPopped = false; return; }
        const plan = st.draft;
        if (!plan) return;
        const modId = hit.getAttribute('data-mod');
        const mod = plan.modules.find((m) => m.id === modId);
        const item = mod ? mod.items.find((it) => it.id === id) : null;
        if (!item) return;
        this.openDialog({
          kind: 'item',
          moduleId: modId,
          itemId: item.id,
          name: item.name,
          type: item.type,
          minutes: item.minutes,
          ...splitBpm(item.bpm),
          req: item.req,
          book: item.book,
          refHash: item.refHash || '',
          bindKind: item.bindKind || '',
          bindName: '',
          page: item.page,
          gpRange: item.gpRange,
          must: item.must,
          // F7：板块编辑重新开放（原先 F5 锁成只读）；保存时会写回内容库同 id 的原件
          toLib: false
        });
        return;
      }
      case 'item-add':
        this.openSheet({ mode: 'add', moduleId: id, filter: '' });
        return;

      // ---------- 内容库 ----------
      case 'sheet-mask':
      case 'sheet-close':
        this.closeSheet();
        return;
      case 'lib-filter': {
        const type = hit.getAttribute('data-type');
        const list = this.wrap.querySelector('.lib-scroll');
        this._scrollMemo.list = list ? list.scrollTop : 0;
        st.sheet.filter = st.sheet.filter === type ? '' : type;
        this.render();
        return;
      }
      case 'lib-row': {
        if (st.sheet.mode !== 'add') return;
        const item = st.lib.find((it) => it.id === id);
        if (item) this.addLibToModule(item);
        return;
      }
      case 'lib-pick': {
        const item = st.lib.find((it) => it.id === id);
        if (item) this.addLibToModule(item);
        return;
      }
      case 'lib-edit': {
        const item = st.lib.find((it) => it.id === id);
        if (!item) return;
        this.openDialog({
          kind: 'item',
          libId: item.id,
          name: item.name,
          type: item.type,
          minutes: item.minutes,
          ...splitBpm(item.bpm),
          req: item.req,
          book: item.book,
          refHash: item.refHash || '',
          bindKind: item.bindKind || '',
          bindName: '',
          page: item.page,
          gpRange: item.gpRange,
          must: item.must,
          toLib: true
        });
        return;
      }
      case 'lib-new':
        this._libReturnTo = st.sheet;
        this.openDialog({
          kind: 'item',
          name: '新条目',
          type: 'fitness',
          minutes: 5,
          ...splitBpm('60'),
          req: '',
          book: '',
          refHash: '',
          bindKind: '',
          bindName: '',
          page: null,
          gpRange: null,
          must: true,
          toLib: true,
          fromSheet: true
        });
        return;

      // ---------- B1 绑谱 ----------
      case 'item-score': {
        const plan = st.view === 'detail' ? st.detail : st.draft;
        const modId = hit.getAttribute('data-mod');
        const mod = plan ? plan.modules.find((m) => m.id === modId) : null;
        const item = mod ? mod.items.find((it) => it.id === id) : null;
        if (!item) return;
        await this.openItemScore(item);
        return;
      }
      case 'dlg-bind': {
        const d = st.dialog;
        if (!d || d.kind !== 'item') return;
        const scores = await this.loadScores();
        st.dialog = { kind: 'score', back: d, scores };
        this.render();
        return;
      }
      case 'dlg-unbind': {
        const d = st.dialog;
        if (!d) return;
        d.refHash = ''; d.bindKind = ''; d.bindName = ''; d.page = null; d.gpRange = null;
        this.render();
        return;
      }
      case 'pick-score': {
        const d = st.dialog;
        const back = d && d.kind === 'score' ? d.back : null;
        if (!back) { this.closeDialog(); return; }
        const ref = hit.getAttribute('data-ref');
        const picked = (d.scores || []).find((s) => (s.fileHash || s.uid) === ref);
        if (!picked) { st.dialog = back; this.render(); return; }
        const name = picked.name || '';
        const kind = scoreBindKind(picked);
        st.dialog = Object.assign({}, back, {
          refHash: picked.fileHash || picked.uid || '',
          bindKind: kind,
          bindName: name,
          book: String(back.book || '').trim() ? back.book : name.replace(/\.[^/.]+$/, ''),
          page: kind === 'page' ? (back.page || null) : null,
          gpRange: kind === 'gp' ? (back.gpRange || '') : null
        });
        this.render();
        return;
      }
      case 'pick-cancel': {
        const d = st.dialog;
        if (d && d.kind === 'score' && d.back) { st.dialog = d.back; this.render(); return; }
        this.closeDialog();
        return;
      }

      // ---------- 对话框通用 ----------
      case 'dlg-cancel':
        this.closeDialog();
        return;
      case 'dlg-type': {
        st.dialog.type = hit.getAttribute('data-type');
        this.render();
        return;
      }
      case 'dlg-prop':
        st.dialog.must = hit.getAttribute('data-val') === 'must';
        this.render();
        return;
      case 'dlg-min-up':
      case 'dlg-min-down': {
        const d = st.dialog;
        if (!d) return;
        d.minutes = clamp5((Number(d.minutes) || 0) + (act === 'dlg-min-up' ? 5 : -5));
        this.render();
        return;
      }
      case 'dlg-ok':
        await this.dialogItemOk();
        return;
      case 'dlg-item-del':
        await this.dialogItemDelete();
        return;
      case 'dlg-save-back':
        await this.saveDraft();
        this.closeDialog();
        st.draft = null;
        this.goHome();
        return;
      case 'dlg-drop-back':
        this.closeDialog();
        st.draft = null;
        st.dirty = false;
        this.goHome();
        return;
      case 'dlg-del': {
        const planId = st.dialog ? st.dialog.id : null;
        this.closeDialog();
        if (!planId) return;
        st.plans = await removePlan(st.plans, planId);
        this.render();
        showToast('计划已删除');
        return;
      }

      // ---------- 执行台 ----------
      case 'run-done':
        await this.runNext(false);
        return;
      case 'run-skip':
        await this.runNext(true);
        return;
      case 'run-score': {
        // D1：执行台当前条目绑了谱 → 一键跳到谱面；计时账仍由执行台记，谱面按「计划内」不另起计时
        const run = st.run;
        const entry = run ? currentEntry(run) : null;
        if (entry && entry.item) await this.openItemScore(entry.item);
        return;
      }
      case 'run-auto': {
        // 4.3-04.01：只切开关 + 落盘；刚打开时当前条目若绑了谱，立刻把第一次也开掉
        const on = !isAutoScoreOn();
        setAutoScoreOn(on);
        this.render();
        if (on) this.maybeAutoOpenScore();
        return;
      }
      case 'run-quit':
        this.openDialog({ kind: 'run-quit' });
        return;
      case 'run-back':
        this.closeDialogIfAny();
        this.endRun();
        return;
      case 'dlg-run-end':
        this.closeDialog();
        this.endRun();
        return;

      // ---------- 随手练 ----------
      case 'quick-run':
        st.quick.running = true;
        st.quick.startedAt = Date.now();
        this.startTimer();
        this.render();
        return;
      case 'quick-pause':
        st.quick.base = this.quickSeconds();
        st.quick.running = false;
        this.render();
        return;
      case 'quick-finish':
        await this.finishQuick();
        return;
      case 'quick-back':
        this.closeQuick();
        return;
      default:
    }
  }

  closeDialogIfAny() {
    if (this.state.dialog) this.closeDialog();
  }

  onInput(e) {
    const field = e.target.getAttribute && e.target.getAttribute('data-field');
    if (!field) return;
    const st = this.state;
    const value = e.target.value;
    if (field === 'new-name') { st.newName = value; return; }
    if (field === 'plan-name') { if (st.draft) { st.draft.name = value; st.dirty = true; } return; }
    if (field === 'mod-name') {
      const d = st.dialog;
      if (d && st.draft && st.draft.modules[d.index]) {
        st.draft.modules[d.index].name = value;
        st.dirty = true;
        const sub = this.wrap.querySelector('.dlg-sub');
        if (sub) sub.textContent = `当前位置：${modLabel(d.index, value)}`;
      }
      return;
    }
    if (!st.dialog) return;
    if (field === 'dlg-name') st.dialog.name = value;
    else if (field === 'dlg-min') st.dialog.minutes = value;
    else if (field === 'dlg-bpm-min') {
      st.dialog.bpmMin = value;
      // 右格没填时以灰字占位跟随左格（左格也空则回落「止」）；只改 placeholder 不重绘，避免打字时丢焦点
      const maxIn = this.wrap.querySelector('[data-field="dlg-bpm-max"]');
      if (maxIn) maxIn.placeholder = value || '止';
    } else if (field === 'dlg-bpm-max') st.dialog.bpmMax = value;
    else if (field === 'dlg-req') st.dialog.req = value;
    else if (field === 'dlg-book') st.dialog.book = value;
    else if (field === 'dlg-page') st.dialog.page = value;
    else if (field === 'dlg-range') st.dialog.gpRange = value;
  }

  // 标题编辑态：失焦即退出（输入已实时写进 draft）。只把输入框换回文本按钮，不整页重绘
  onFocusOut() {
    if (!this.state.nameEdit) return;
    const input = this.wrap.querySelector('[data-field="plan-name"]');
    this.state.nameEdit = false;
    if (input && input.parentNode) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'name-view';
      btn.setAttribute('data-act', 'name-edit');
      btn.textContent = (this.state.draft && this.state.draft.name) || '';
      input.parentNode.replaceChild(btn, input);
    } else {
      this.render();
    }
    // 局部替换后补一次整页刷新，让底栏按钮等派生状态跟上（排在本次点击之后，避免吞掉 click）
    setTimeout(() => {
      if (this.state.view === 'edit' && !this.state.nameEdit) this.render();
    }, 0);
  }

  onKeyDown(e) {
    if (e.key !== 'Enter') return;
    const field = e.target && e.target.getAttribute && e.target.getAttribute('data-field');
    if (field === 'plan-name') {
      e.preventDefault();
      e.target.blur();
    }
  }

  moveModule(delta) {
    const plan = this.state.draft;
    const d = this.state.dialog;
    if (!plan || !d) return;
    const from = d.index;
    const to = from + delta;
    if (to < 0 || to >= plan.modules.length) return;
    const mods = plan.modules;
    const tmp = mods[from];
    mods[from] = mods[to];
    mods[to] = tmp;
    d.index = to;
    this.state.dirty = true;
    this.render();
  }

  // ============================================================
  // 内容库
  // ============================================================
  async addLibToModule(item) {
    const st = this.state;
    const plan = st.draft;
    if (!plan) return;
    const mod = plan.modules.find((m) => m.id === st.sheet.moduleId);
    if (!mod) return;
    const index = (mod.items || []).findIndex((it) => it.name === item.name);
    if (index >= 0) {
      mod.items.splice(index, 1);
      st.dirty = true;
      this.render();
      return;
    }
    mod.items.push(mkItem(item));
    st.dirty = true;
    this.closeSheet();
    showToast(`已加入「${mod.name}」`);
  }

  async dialogItemOk() {
    const d = this.state.dialog;
    if (!d) return;
    const gpRaw = String(d.gpRange || '').trim();
    const pageNum = Math.floor(Number(d.page) || 0);
    const payload = {
      name: (d.name || '').trim() || '未命名条目',
      type: TYPE_KEYS.includes(d.type) ? d.type : 'fitness',
      minutes: clamp5(d.minutes),
      bpm: bpmText(d.bpmMin, d.bpmMax) || '谱面',
      req: (d.req || '').trim(),
      book: (d.book || '').trim(),
      must: !!d.must,
      // B1：绑定乐谱引用与落位（无绑定则三字段清空，避免留旧引用指向已换掉的谱）
      refHash: (d.refHash || '').trim(),
      bindKind: (d.refHash || '').trim() ? (d.bindKind || '') : '',
      page: (d.refHash || '').trim() && d.bindKind === 'page' && pageNum > 0 ? pageNum : null,
      gpRange: (d.refHash || '').trim() && d.bindKind === 'gp' && gpRaw ? gpRaw : null
    };
    if (d.toLib) {
      const base = d.libId ? this.state.lib.find((it) => it.id === d.libId) : null;
      const typeChanged = !!(base && base.type !== payload.type);
      if (d.libId) await updateLibraryItem(d.libId, payload, base);
      else await addLibraryItem(payload);
      this.state.lib = await listLibrary();
      // F5：库里的板块改了，所有计划里同一条目的副本跟着改（否则「库里曲目、计划里机能」两边对不上）
      const synced = typeChanged ? await this.syncPlanItemType(d.libId, payload.type) : 0;
      this.closeDialog();
      this.render();
      showToast(d.libId
        ? (synced ? `条目已更新 · ${synced} 条计划条目同步板块` : '条目已更新')
        : `已写入内容库（${this.state.lib.length} 条）`);
      return;
    }
    const plan = this.state.draft;
    if (!plan) { this.closeDialog(); return; }
    const mod = plan.modules.find((m) => m.id === d.moduleId);
    if (!mod) { this.closeDialog(); return; }
    let typeSynced = 0;
    let libHit = false;
    if (d.itemId) {
      const item = mod.items.find((it) => it.id === d.itemId);
      if (item) {
        const typeChanged = item.type !== payload.type;
        Object.assign(item, payload);
        // F7：板块在计划里也能改 —— 这条在内容库有原件（计划条目沿用库 id）就把板块写回库，
        // 再让其余计划里的副本一起改；模板 / 自建条目库里没有原件，只改这一份副本
        if (typeChanged) {
          const base = this.state.lib.find((it) => it.id === item.id);
          if (base) {
            await updateLibraryItem(item.id, { type: payload.type }, base);
            this.state.lib = await listLibrary();
            typeSynced = await this.syncPlanItemType(item.id, payload.type);
            libHit = true;
          }
        }
      }
    } else {
      mod.items.push(mkItem(payload));
    }
    this.state.dirty = true;
    this.closeDialog();
    this.render();
    if (libHit) showToast(typeSynced ? `条目已更新 · 内容库已改 · ${typeSynced} 条计划条目同步板块` : '条目已更新 · 内容库已改');
  }

  // F7：改板块（内容库改 or 计划里改）后，把所有计划里同一 id 的副本一起改掉（只动 type，不动其它字段）
  async syncPlanItemType(libId, type) {
    if (!libId || !TYPE_KEYS.includes(type)) return 0;
    let count = 0;
    const touch = (plan) => {
      if (!plan || !Array.isArray(plan.modules)) return false;
      let hit = false;
      for (const mod of plan.modules) {
        for (const it of (mod.items || [])) {
          if (it.id === libId && it.type !== type) {
            it.type = type;
            hit = true;
            count += 1;
          }
        }
      }
      return hit;
    };
    for (const plan of this.state.plans) {
      if (touch(plan)) await savePlan(plan);
    }
    if (touch(this.state.detail)) { /* 只读详情是内存副本，不落库 */ }
    if (touch(this.state.draft)) this.state.dirty = true;
    return count;
  }

  // ============================================================
  // B1 绑谱：书架乐谱读取 + 条目「谱」标记跳转
  // ============================================================
  async loadScores() {
    if (this._scores) return this._scores;
    try {
      this._scores = await dbService.getAllScores();
    } catch (err) {
      console.error('读取书架乐谱失败', err);
      this._scores = [];
    }
    return this._scores;
  }

  async findScoreByRef(ref) {
    const key = String(ref || '').trim();
    if (!key) return null;
    const list = await this.loadScores();
    return list.find((s) => s && (s.fileHash === key || s.uid === key)) || null;
  }

  // 条目行「谱」标记：先写计划内抑制键，再交给阅读器按格式分派（GP 落小节 / PDF 落页码）
  async openItemScore(item) {
    if (!item || !item.refHash) return;
    const score = await this.findScoreByRef(item.refHash);
    if (!score) { showToast('绑定的乐谱已不在书架'); return; }
    const plan = this.state.view === 'detail' ? this.state.detail : this.state.draft;
    // D1：执行台里「开谱」时没有 draft/detail 语境，planId 取当前运行态
    const planId = (this.state.view === 'run' && this.state.run) ? this.state.run.planId : (plan ? plan.id : '');
    try {
      localStorage.setItem(PLAN_RUN_KEY, JSON.stringify({
        planId: planId || '',
        itemId: item.id,
        scoreRef: item.refHash,
        at: Date.now()
      }));
    } catch (err) { /* 隐私模式忽略 */ }
    const reader = document.querySelector('guitar-sheet-reader');
    if (!reader || typeof reader.openBoundScore !== 'function') {
      showToast('阅读器还没准备好，稍后再试');
      return;
    }
    const head = String(item.gpRange || '').split(/[-–—~～]/)[0];
    await reader.openBoundScore(score, {
      keepPlanRun: true,
      startBar: Math.floor(Number(head) || 0),
      startPage: Math.floor(Number(item.page) || 0)
    });
  }

  // 4.3-04.01：自动开谱。只在「新开一轮 / 换条目 / 开关刚打开」三处调用，
  // 恢复态（回头继续练）不自动弹，免得刚进应用就被浮层挡住。
  // 用 runId + index 记「这一条已经自动开过」，关浮层返回后不再重复打开、不闪。
  maybeAutoOpenScore() {
    const run = this.state.run;
    if (!run || this.state.view !== 'run') return;
    if (!isAutoScoreOn()) return;
    const entry = currentEntry(run);
    if (!entry || !entry.item || !entry.item.refHash) return;
    const key = `${run.runId}:${run.index}`;
    if (this._autoScoreKey === key) return;
    this._autoScoreKey = key;
    const item = entry.item;
    // 让 render 先把这一条画出来，再开浮层（openItemScore 内有异步读书架）
    setTimeout(() => { this.openItemScore(item); }, 0);
  }

  async dialogItemDelete() {
    const d = this.state.dialog;
    if (!d) return;
    if (d.toLib && d.libId) {
      await removeLibraryItem(d.libId);
      this.state.lib = await listLibrary();
      this.closeDialog();
      this.render();
      showToast('条目已从内容库删除');
      return;
    }
    const plan = this.state.draft;
    const mod = plan ? plan.modules.find((m) => m.id === d.moduleId) : null;
    if (mod && d.itemId) {
      mod.items = mod.items.filter((it) => it.id !== d.itemId);
      this.state.dirty = true;
    }
    this.closeDialog();
    this.render();
  }

  // ============================================================
  // 保存 / 开始
  // ============================================================
  async saveDraft({ silent = false } = {}) {
    const st = this.state;
    const draft = st.draft;
    if (!draft) return null;
    const idx = st.plans.findIndex((p) => p.id === draft.id);
    if (idx >= 0) st.plans[idx] = draft;
    else st.plans.push(draft);
    await savePlanAsCurrent(st.plans, draft);
    st.dirty = false;
    // 已落库的计划进「我的计划」，保存后返回应落在那个 tab（新建页起始的草稿未保存时保持原 tab）
    st.seg = 'mine';
    if (!silent) { showToast('已保存'); this.render(); }
    return draft;
  }

  // ============================================================
  // 执行态落盘 / 恢复（4.3-01）
  // ============================================================
  persistRun() {
    const run = this.state.run;
    if (!run) return false;
    const ok = saveRunState(run);
    if (ok) this._runSaveAt = Date.now();
    return ok;
  }

  // 进计划页先看有没有未完成的执行态：整页跳 GP 回来、杀进程重开、切 tab 回来都走这里。
  // 计划被删或条目数变了（增删）一律当过期清掉，不弹「恢复上次」；恢复后计时按
  // itemStartedAt 继续走（会补上离开期间的时长）。
  restoreRun() {
    if (this.state.run) return false;
    const saved = loadRunState();
    if (!saved) return false;
    const plan = (this.state.plans || []).find((p) => p && p.id === saved.planId);
    if (!plan || countItems(plan) !== saved.items.length) { clearRunState(); return false; }
    this.state.run = saved;
    this.state.view = 'run';
    this.setViewLayer('plan-run', () => this.openDialog({ kind: 'run-quit' }));
    this.startTimer();
    showToast('继续上次练习');
    return true;
  }

  async startFromCurrentView() {
    const st = this.state;
    const from = st.view === 'detail' ? 'detail' : 'edit';
    const plan = st.view === 'detail' ? st.detail : st.draft;
    if (!plan) return;
    if (countItems(plan) === 0) { showToast('还没有条目，先加一条再开始'); return; }
    if (st.view === 'edit') await this.saveDraft({ silent: true });
    // 4.3-09.01：先停在准备台调顺序 / 分钟，副本退出即丢、不回写计划
    st.prepare = clone(plan);
    st.prepareFrom = from;
    st.view = 'prepare';
    this.setViewLayer('plan-prepare', () => this.backFromPrepare());
    this.render();
  }

  startRun(plan) {
    this.state.prepare = null;
    this.state.prepareFrom = '';
    this.state.run = createRun(plan);
    this.state.view = 'run';
    this.persistRun(); // 4.3-01.01：新建即落盘，之后跳谱 / 切后台都有底
    this.setViewLayer('plan-run', () => this.openDialog({ kind: 'run-quit' }));
    this.startTimer();
    this.render();
    this._autoScoreKey = ''; // 新的一轮：第一条该自动开就自动开
    this.maybeAutoOpenScore();
  }

  async runNext(skipped) {
    const st = this.state;
    const run = st.run;
    if (!run) return;
    const entry = currentEntry(run);
    if (!entry) return;
    const sec = elapsedSec(run.itemStartedAt);
    if (!skipped) {
      try {
        await dbService.addLog({
          name: entry.item.name,
          minutes: Math.max(1, Math.round(sec / 60)),
          durationSec: sec,
          bpm: entry.item.bpm || '',
          type: entry.item.type,
          must: entry.item.must,
          planId: run.planId,
          planName: run.planName,
          runId: run.runId,
          moduleName: entry.modName,
          itemId: entry.item.id,
          source: 'plan'
        });
        window.dispatchEvent(new CustomEvent('log-updated'));
      } catch (err) {
        console.error('写练习记录失败', err);
      }
    }
    const next = skipped ? skipCurrent(run, sec) : finishCurrent(run, sec);
    if (!next) { this.endRun(); return; }
    run.itemStartedAt = Date.now();
    this.persistRun();
    this.render();
    this.maybeAutoOpenScore(); // 4.3-04.01：换到下一条，绑谱且开关开着就自动弹谱
  }

  endRun() {
    const run = this.state.run;
    const done = run ? run.done.filter((d) => !d.skipped) : [];
    const totalMin = done.reduce((acc, d) => acc + Math.max(1, Math.round((d.seconds || 0) / 60)), 0);
    this.state.run = null;
    clearRunState(); // 收工即清落盘，避免下次进来「恢复」一轮已经练完的
    this.dropViewLayer();
    this.stopTimer();
    this.state.view = 'home';
    this.render();
    if (done.length) showToast(`本轮练完 ${done.length} 条 · 约 ${totalMin} 分钟`);
    else showToast('这一轮没有记入条目');
  }

  // ============================================================
  // 随手练
  // ============================================================
  async openQuickPick() {
    const st = this.state;
    st.quick = { running: false, base: 0, startedAt: 0, content: null };
    st.quickPick = { recent: [], lib: [], scores: [], loading: true };
    st.view = 'quick-pick';
    this.setViewLayer('plan-quick-pick', () => this.backFromQuickPick());
    this.render();
    let logs = [], lib = [], scores = [];
    try {
      [logs, lib, scores] = await Promise.all([
        dbService.getAllLogs().catch((err) => { console.error('读取练习记录失败', err); return []; }),
        dbService.getAllPlanLib().catch((err) => { console.error('读取内容库失败', err); return []; }),
        dbService.getAllScores().catch((err) => { console.error('读取书架乐谱失败', err); return []; })
      ]);
    } catch (err) {
      console.error('读取随手练内容失败', err);
    }
    const recent = [];
    const seen = new Set();
    for (const log of (logs || [])) {
      const name = log && log.name ? String(log.name) : '';
      if (!name || seen.has(name)) continue;
      seen.add(name);
      const item = { name };
      if (log.type) item.type = log.type;
      recent.push(item);
      if (recent.length >= 5) break;
    }
    if (st.view !== 'quick-pick') return;
    st.quickPick = { recent, lib: lib || [], scores: scores || [], loading: false };
    this.render();
  }

  backFromQuickPick() {
    this.state.quickPick = null;
    this.goHome();
  }

  closeQuick() {
    this.state.quick = { running: false, base: 0, startedAt: 0, content: null };
    this.dropViewLayer();
    this.stopTimer();
    this.state.view = 'home';
    this.render();
  }

  async finishQuick() {
    const sec = this.quickSeconds();
    const content = (this.state.quick && this.state.quick.content) || null;
    const minutes = Math.max(1, Math.round(sec / 60));
    if (sec < 60) {
      showToast('不足 1 分钟，这次不记入');
    } else {
      try {
        const log = {
          name: (content && content.name) || '随手练',
          minutes,
          durationSec: sec,
          source: 'quick'
        };
        if (content && content.type) log.type = content.type;
        if (content && content.itemId) log.itemId = content.itemId;
        if (content && content.scoreId !== undefined && content.scoreId !== null && content.scoreId !== '') {
          log.scoreId = content.scoreId;
        }
        await dbService.addLog(log);
        window.dispatchEvent(new CustomEvent('log-updated'));
        showToast(`已记入 ${minutes} 分钟`);
      } catch (err) {
        console.error('写练习记录失败', err);
      }
    }
    this.state.quick = { running: false, base: 0, startedAt: 0, content: null };
    this.dropViewLayer();
    this.stopTimer();
    this.state.view = 'home';
    this.render();
  }
}

customElements.define('guitar-plan', GuitarPlan);
