import { test } from 'node:test';
import assert from 'node:assert/strict';

import { restoreBackup, validateBackupPayload } from '../js/services/storage/backup.js';
import { dbService } from '../js/services/storage/db.js';

// 和 restore-atomic.test.mjs 同一套 stub 思路：只截 replaceAll 的参数，不碰真库
function stubDb() {
  const calls = [];
  const original = dbService.replaceAll;
  dbService.replaceAll = async (payload) => {
    calls.push(payload);
  };
  return {
    calls,
    restore: () => { dbService.replaceAll = original; }
  };
}

async function runRestore(payload) {
  const db = stubDb();
  try {
    const result = await restoreBackup(payload);
    return { result, call: db.calls[0] };
  } finally {
    db.restore();
  }
}

test('老备份没有 schema 字段：不动本机计划', async () => {
  const { result, call } = await runRestore({ scores: [], logs: [] });
  assert.equal(result.keptLocalPlans, true);
  assert.equal(result.plans, 0);
  assert.equal(call.includePlans, false);
  assert.deepEqual(call.plans, []);
});

test('schema 写成字符串 "4" 也认（Number 归一），计划跟着恢复', async () => {
  const plans = [{ id: 'p1', name: '音阶日课', items: [] }];
  const { result, call } = await runRestore({ schema: '4', scores: [], plans });
  assert.equal(result.keptLocalPlans, false);
  assert.equal(result.plans, 1);
  assert.equal(call.includePlans, true);
  assert.deepEqual(call.plans, plans);
});

test('schema 4 但 plans 为 null：当没有计划处理，本机计划照旧保留', async () => {
  const { result, call } = await runRestore({ schema: 4, scores: [], plans: null });
  assert.equal(result.keptLocalPlans, true);
  assert.equal(call.includePlans, false);
  assert.deepEqual(call.plans, []);
});

test('schema 3 却带 plans 字段（异常备份）：schema 优先，仍不清本机计划', async () => {
  const { result, call } = await runRestore({
    schema: 3,
    scores: [],
    plans: [{ id: 'p1', name: '不该被写进去' }]
  });
  assert.equal(result.keptLocalPlans, true);
  assert.equal(call.includePlans, false);
  assert.deepEqual(call.plans, []);
});

test('校验层：plans / planLib 存在但不是数组 → 拒绝整份备份', () => {
  assert.throws(
    () => validateBackupPayload({ scores: [], plans: {} }, 'cloud'),
    /云端备份的练习计划格式不正确/
  );
  assert.throws(
    () => validateBackupPayload({ scores: [], planLib: 'oops' }, 'cloud'),
    /云端备份的内容库格式不正确/
  );
  // 缺字段的老备份仍可用，且原样返回不裁剪
  const old = { scores: [], logs: [] };
  assert.equal(validateBackupPayload(old), old);
});
