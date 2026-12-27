import { test } from 'node:test';
import assert from 'node:assert/strict';

import { mergeList, mergeSnapshot, describeMergeStats, MERGE_RULES } from '../js/services/storage/merge-sync.js';

const log = (name, createdAt, extra = {}) => ({ name, createdAt, minutes: 30, bpm: 60, scoreId: '', ...extra });

test('并集：两边互不相交时全部保留', () => {
  const local = [log('A', 100), log('B', 200)];
  const remote = [log('C', 300), log('D', 400)];
  const { merged, stats } = mergeList(local, remote, MERGE_RULES.logs);
  assert.equal(merged.length, 4);
  assert.equal(stats.added, 2);
  assert.equal(stats.updated, 0);
  assert.equal(stats.kept, 0);
});

test('同 uid 冲突：取 createdAt 较大的那份（logs）', () => {
  const base = log('爬格子', 100);
  const newer = log('爬格子', 100, { minutes: 45 });
  // 用显式 uid 构造同一键
  const local = [{ ...base, uid: 'k1' }];
  const remote = [{ ...newer, uid: 'k1' }];
  const { merged, stats } = mergeList(local, remote, MERGE_RULES.logs);
  assert.equal(merged.length, 1);
  assert.equal(stats.updated, 0, '同 createdAt 时保留本机，不算更新');
  assert.equal(merged[0].minutes, 30);

  const remoteNewer = [{ ...log('爬格子', 200, { minutes: 45 }), uid: 'k1' }];
  const r2 = mergeList(local, remoteNewer, MERGE_RULES.logs);
  assert.equal(r2.stats.updated, 1);
  assert.equal(r2.merged[0].minutes, 45);
  assert.equal(r2.merged.length, 1);
});

test('本机较新时云端旧数据不覆盖', () => {
  const local = [{ ...log('A', 500, { minutes: 90 }), uid: 'k2' }];
  const remote = [{ ...log('A', 100, { minutes: 10 }), uid: 'k2' }];
  const { merged, stats } = mergeList(local, remote, MERGE_RULES.logs);
  assert.equal(stats.kept, 1);
  assert.equal(merged[0].minutes, 90);
});

test('幂等：同一份云端数据连合两次结果不变', () => {
  const local = [log('A', 100), log('B', 200)];
  const remote = [log('B', 300), log('C', 400)];
  const first = mergeList(local, remote, MERGE_RULES.logs).merged;
  const second = mergeList(first, remote, MERGE_RULES.logs);
  const third = mergeList(second.merged, remote, MERGE_RULES.logs);
  const norm = (list) => list.map((x) => `${x.name}@${x.createdAt}`).sort().join('|');
  assert.equal(norm(second.merged), norm(first));
  assert.equal(norm(third.merged), norm(first));
  assert.equal(second.stats.added, 0);
  assert.equal(second.stats.updated, 0);
  assert.equal(third.stats.added, 0);
  assert.equal(third.stats.updated, 0);
});

test('不传播删除：云端没有的本机记录不会被清掉', () => {
  const local = [log('保留我', 100), log('共同', 200)];
  const remote = [log('共同', 200)];
  const { merged } = mergeList(local, remote, MERGE_RULES.logs);
  assert.equal(merged.length, 2);
  assert.ok(merged.find((x) => x.name === '保留我'));
});

test('旧备份无 uid：同内容派生出同一键，不重复', () => {
  const legacy = { name: '旧记录', minutes: 30, bpm: null, createdAt: 1700000000000, scoreId: '' };
  const remoteSame = { ...legacy };
  const { merged, stats } = mergeList([legacy], [remoteSame], MERGE_RULES.logs);
  assert.equal(merged.length, 1);
  assert.equal(stats.added, 0);
  assert.equal(stats.kept, 1);
});

test('plans / planLib 用字符串 id 合并，缺 id 的条目跳过', () => {
  const local = [{ id: 'p1', name: '计划A', createdAt: 10, updatedAt: 20 }];
  const remote = [
    { id: 'p1', name: '计划A（改）', createdAt: 10, updatedAt: 30 },
    { id: 'p2', name: '计划B', createdAt: 40, updatedAt: 40 },
    { name: '无 id 脏数据', createdAt: 50 }
  ];
  const { merged, stats } = mergeList(local, remote, MERGE_RULES.plans);
  assert.equal(merged.length, 2);
  assert.equal(stats.added, 1);
  assert.equal(stats.updated, 1);
  assert.equal(stats.skipped, 1);
  assert.equal(merged.find((x) => x.id === 'p1').name, '计划A（改）');
});

test('mergeSnapshot：四张表一次合并，缺失表按空数组处理', () => {
  const local = { logs: [log('A', 100)], plans: [{ id: 'p1', createdAt: 10, updatedAt: 10 }] };
  const remote = { logs: [log('B', 200)], planLib: [{ id: 'l1', createdAt: 5, updatedAt: 5 }] };
  const { merged, stats } = mergeSnapshot(local, remote);
  assert.equal(merged.logs.length, 2);
  assert.equal(merged.plans.length, 1);
  assert.equal(merged.planLib.length, 1);
  assert.equal(merged.scores.length, 0);
  assert.equal(stats.logs.added, 1);
});

test('describeMergeStats：只报有变化的表，无变化给一句话', () => {
  const text = describeMergeStats({
    logs: { added: 2, updated: 1 },
    plans: { added: 0, updated: 0 },
    scores: { added: 0, updated: 0 },
    planLib: { added: 3, updated: 0 }
  });
  assert.equal(text, '练习记录新增 2、更新 1 条，内容库新增 3 条');
  assert.equal(describeMergeStats({}), '没有需要合并的新内容');
});
