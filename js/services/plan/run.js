// ==========================================
// js/services/plan/run.js
// 执行台状态：内存态 + 跨页 / 跨进程续跑（0.4.3 · 4.3-01）
// 落盘键 RUN_STATE_KEY = 'gs-plan-run'；它与计划内抑制键 'gs-plan-run-v1'
// （js/components/plan.js 的 PLAN_RUN_KEY）是两件事，不要合并。
// 写入时机由 UI 侧决定（新建 / 换条目 / 计时节流 / 页面隐藏与卸载），读写只走本文件的函数。
// ==========================================
import { mkItem } from './model.js';

export const RUN_STATE_KEY = 'gs-plan-run';

export function createRun(plan) {
  const items = [];
  (plan.modules || []).forEach((mod, modIndex) => {
    (mod.items || []).forEach((item) => {
      items.push({ modIndex, modName: mod.name, item: mkItem(item) });
    });
  });
  const now = Date.now();
  return {
    // E3：每开一轮执行台生成一个 runId，练习记录按它归组——「练一次计划」在记录页就是一张卡，
    // 而不是把同一天同一计划的所有练习并成一坨（分组键在 practice-log.js 的 buildListRows）。
    runId: `${plan.id || 'plan'}-${now}-${Math.random().toString(36).slice(2, 7)}`,
    planId: plan.id,
    planName: plan.name,
    items,
    index: 0,
    startedAt: now,
    itemStartedAt: now,
    done: []
  };
}

export const currentEntry = (run) => run.items[run.index] || null;

export const elapsedSec = (since) => Math.max(0, Math.floor((Date.now() - since) / 1000));

export const fmtClock = (seconds) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

// 完成当前条目：记下实际用时，返回下一条（没有下一条返回 null 表示收工）
export function finishCurrent(run, seconds) {
  const entry = currentEntry(run);
  if (!entry) return null;
  run.done.push({ ...entry, seconds: Math.max(1, seconds) });
  run.index += 1;
  run.itemStartedAt = Date.now();
  return currentEntry(run);
}

export function skipCurrent(run) {
  const entry = currentEntry(run);
  if (!entry) return null;
  run.done.push({ ...entry, seconds: 0, skipped: true });
  run.index += 1;
  run.itemStartedAt = Date.now();
  return currentEntry(run);
}

// 进度按「人话」1 起算：站第 1 条显示「1 / N」、站第 2 条「2 / N」，走到末尾恒为「N / N」。
// （原来直接用 0 起的 index，站第 2 条会显示「1 / 3」，见 E1 真机反馈。）
export const runProgress = (run) => {
  const total = (run?.items || []).length;
  const pos = Math.min((run?.index || 0) + 1, total);
  return `${pos} / ${total}`;
};

// ============================================================
// 执行态落盘（4.3-01）：整页跳转 GP、切后台、杀进程后回来都接得上原条目与计时
// ============================================================
export const RUN_STATE_TTL_MS = 24 * 60 * 60 * 1000;

// localStorage 在隐私模式 / 配额满 / node 单测环境下都可能不可用，一律降级为「不落盘」
function storage() {
  try {
    return (typeof localStorage !== 'undefined' && localStorage) || null;
  } catch (err) {
    return null;
  }
}

// 注意：只存结构，不存函数；item 里 undefined 字段序列化后会丢，读取侧按缺省值处理即可
export function saveRunState(run) {
  const store = storage();
  if (!store || !run || !Array.isArray(run.items) || !run.items.length) return false;
  try {
    store.setItem(RUN_STATE_KEY, JSON.stringify({
      runId: run.runId,
      planId: run.planId,
      planName: run.planName,
      items: run.items,
      index: run.index,
      startedAt: run.startedAt,
      itemStartedAt: run.itemStartedAt,
      done: run.done || [],
      savedAt: Date.now()
    }));
    return true;
  } catch (err) {
    return false; // 配额满不打断练习
  }
}

export function clearRunState() {
  const store = storage();
  if (!store) return false;
  try { store.removeItem(RUN_STATE_KEY); return true; } catch (err) { return false; }
}

// 过期三判据（4.3-01.03）：结构坏 / 超 24h / 条目数变了 / 已走完——命中任一即作废
export function isRunStateStale(state, expectedCount) {
  if (!state || !Array.isArray(state.items) || !state.items.length) return true;
  const savedAt = Number(state.savedAt) || 0;
  if (!savedAt || Date.now() - savedAt > RUN_STATE_TTL_MS) return true;
  if (typeof expectedCount === 'number' && expectedCount !== state.items.length) return true;
  const index = Number(state.index);
  if (!Number.isFinite(index) || index < 0) return true;
  const done = Array.isArray(state.done) ? state.done : [];
  if (done.length >= state.items.length) return true;
  return false;
}

// expectedCount 传当前计划的条目数时会把「条目增删」一并判掉；不传则只按时间与收工判
// ============================================================
// 自动开谱开关（4.3-04.01）：默认关，全局共用一份，不按计划各存
// 只决定「进入绑谱条目时要不要自己弹浮层」，与执行态落盘（上面那段）互不干扰
// ============================================================
export const AUTO_SCORE_KEY = 'gs-plan-auto-score';

export function isAutoScoreOn() {
  const store = storage();
  if (!store) return false;
  try {
    return store.getItem(AUTO_SCORE_KEY) === '1';
  } catch (err) {
    return false;
  }
}

export function setAutoScoreOn(on) {
  const store = storage();
  if (!store) return false;
  try {
    store.setItem(AUTO_SCORE_KEY, on ? '1' : '0');
    return true;
  } catch (err) {
    return false; // 配额满 / 隐私模式：开关状态不落盘，本次会话内仍可用
  }
}

export function loadRunState(expectedCount) {
  const store = storage();
  if (!store) return null;
  let raw = null;
  try { raw = store.getItem(RUN_STATE_KEY); } catch (err) { return null; }
  if (!raw) return null;
  let state = null;
  try { state = JSON.parse(raw); } catch (err) { clearRunState(); return null; }
  if (isRunStateStale(state, expectedCount)) { clearRunState(); return null; }
  return state;
}
