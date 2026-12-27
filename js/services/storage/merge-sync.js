// ==========================================
// js/services/storage/merge-sync.js
// R8「记录级合并同步」的纯函数层（不碰 IndexedDB，可直接单测）
// 语义（2026-12-26 拍板 ①）：只增改、不传播删除——
//   · 两边的并集全部留下；
//   · 同一个键（uid / 字符串 id）取「较新」的那份；
//   · 本机删掉的记录不会被合并拉回，也不会因为云端没有就删掉本机的。
// 时间取「更新优先、创建兜底」：scores / plans / planLib 用 updatedAt || createdAt，
// logs 没有 updatedAt，用 createdAt（练习记录是追加型，不会被就地改）。
// ==========================================

import { scoreUidOf, logUidOf } from './uid.js';

export const MERGE_RULES = {
  scores: { keyOf: scoreUidOf, timeOf: (item = {}) => item.updatedAt || item.createdAt || 0 },
  logs: { keyOf: logUidOf, timeOf: (item = {}) => item.createdAt || 0 },
  plans: { keyOf: (item = {}) => item.id || '', timeOf: (item = {}) => item.updatedAt || item.createdAt || 0 },
  planLib: { keyOf: (item = {}) => item.id || '', timeOf: (item = {}) => item.updatedAt || item.createdAt || 0 }
};

/**
 * 合并两张同类表。
 * @returns {{ merged: object[], stats: { localCount:number, remoteCount:number, added:number, updated:number, kept:number, skipped:number } }}
 */
export function mergeList(localList = [], remoteList = [], rule = MERGE_RULES.logs) {
  const { keyOf, timeOf } = rule;
  const index = new Map();
  let skipped = 0;
  for (const item of localList) {
    const key = keyOf(item);
    if (!key) { skipped += 1; continue; }
    index.set(key, item);
  }

  let added = 0;
  let updated = 0;
  let kept = 0;
  for (const item of remoteList) {
    const key = keyOf(item);
    if (!key) { skipped += 1; continue; }
    const existing = index.get(key);
    if (!existing) {
      index.set(key, item);
      added += 1;
      continue;
    }
    // 较新者胜；时间相等时保留本机（确定性，避免同一份数据反复合并时来回抖动）
    if (timeOf(item) > timeOf(existing)) {
      index.set(key, item);
      updated += 1;
    } else {
      kept += 1;
    }
  }

  const merged = Array.from(index.values());
  return {
    merged,
    stats: { localCount: localList.length, remoteCount: remoteList.length, added, updated, kept, skipped }
  };
}

/**
 * 一次合并四张表。local / remote 都是「表名 → 数组」的对象，缺失表按空数组处理。
 * @returns {{ merged: Record<string, object[]>, stats: Record<string, object> }}
 */
export function mergeSnapshot(localTables = {}, remoteTables = {}) {
  const merged = {};
  const stats = {};
  for (const table of Object.keys(MERGE_RULES)) {
    const result = mergeList(localTables[table] || [], remoteTables[table] || [], MERGE_RULES[table]);
    merged[table] = result.merged;
    stats[table] = result.stats;
  }
  return { merged, stats };
}

/**
 * 给用户看的一句话摘要（合并结果）：只报有变化的表。
 */
export function describeMergeStats(stats = {}) {
  const parts = [];
  const labels = { scores: '乐谱', logs: '练习记录', plans: '计划', planLib: '内容库' };
  for (const table of Object.keys(labels)) {
    const s = stats[table];
    if (!s) continue;
    if (!s.added && !s.updated) continue;
    const bits = [];
    if (s.added) bits.push(`新增 ${s.added}`);
    if (s.updated) bits.push(`更新 ${s.updated}`);
    parts.push(`${labels[table]}${bits.join('、')} 条`);
  }
  return parts.length ? parts.join('，') : '没有需要合并的新内容';
}
