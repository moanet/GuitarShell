// ==========================================
// js/services/plan/run.js
// 执行台状态（0.4.0 本期只做内存态 + 结束时写一条练习记录）
// 预留：saveRunState / loadRunState —— 「执行态落盘、杀进程续练」不在本期范围，
//       接的时候把下面的 KEY 和 JSON 序列化启用即可，UI 侧只调这两个函数。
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

// 预留接口（本期空实现，见文件头说明）
export function saveRunState() { /* 预留：执行态落盘，见 TASK.md §4.1 */ }
export function loadRunState() { return null; /* 预留：杀进程续练 */ }
