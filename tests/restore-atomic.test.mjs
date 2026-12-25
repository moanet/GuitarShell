import { test } from 'node:test';
import assert from 'node:assert/strict';

import { restoreBackup } from '../js/services/storage/backup.js';
import { dbService } from '../js/services/storage/db.js';

// 本文件只测恢复链路的「先构建、后替换」顺序，不依赖真实 IndexedDB：
// dbService 的三个方法在这里被替换成记录调用的桩，fetch 被替换成可控的解码桩。
function stubDb() {
  const calls = { replaceAll: [], clearAllData: [], bulkImport: [] };
  dbService.replaceAll = async (arg) => { calls.replaceAll.push(arg); };
  dbService.clearAllData = async (arg) => { calls.clearAllData.push(arg); };
  dbService.bulkImport = async (...arg) => { calls.bulkImport.push(arg); };
  return calls;
}

function stubFetch(handler) {
  const real = globalThis.fetch;
  globalThis.fetch = handler;
  return () => { globalThis.fetch = real; };
}

const okFetch = async (url) => ({ blob: async () => new Blob([String(url)]) });
const badFetch = async () => { throw new TypeError('Failed to fetch'); };

test('坏乐谱数据：抛错且完全不触碰数据库', async () => {
  const calls = stubDb();
  const restore = stubFetch(badFetch);
  try {
    await assert.rejects(
      () => restoreBackup({
        schema: 4,
        scores: [{ name: '坏谱.pdf', data: 'data:application/pdf;base64,@@@' }],
        logs: [],
        plans: [],
        planLib: []
      }),
      /第 1 份乐谱数据无效/
    );
    assert.equal(calls.replaceAll.length, 0, '解码失败时不应调用 replaceAll');
    assert.equal(calls.clearAllData.length, 0, '解码失败时不应清库');
    assert.equal(calls.bulkImport.length, 0, '解码失败时不应导入');
  } finally {
    restore();
  }
});

test('schema 4 备份：一次 replaceAll 带全字段，includePlans 为 true', async () => {
  const calls = stubDb();
  const restore = stubFetch(okFetch);
  try {
    const result = await restoreBackup({
      schema: 4,
      scores: [
        { name: 'A.pdf', data: 'data:application/pdf;base64,QQ==' },
        { name: 'B.gp5', data: 'data:application/octet-stream;base64,Qg==' }
      ],
      logs: [{ id: 1, date: '2026-12-25' }, { id: 2, date: '2026-12-25' }],
      plans: [{ id: 'p1' }, { id: 'p2' }],
      planLib: [{ id: 'lib1' }]
    });

    assert.equal(calls.replaceAll.length, 1);
    assert.equal(calls.clearAllData.length, 0, '不应再走两段式清库');
    assert.equal(calls.bulkImport.length, 0, '不应再走两段式导入');

    const arg = calls.replaceAll[0];
    assert.equal(arg.includePlans, true);
    assert.equal(arg.scores.length, 2);
    assert.equal(arg.logs.length, 2);
    assert.equal(arg.plans.length, 2);
    assert.equal(arg.planLib.length, 1);

    assert.deepEqual(result, { scores: 2, logs: 2, plans: 2, planLib: 1, keptLocalPlans: false });
  } finally {
    restore();
  }
});

test('schema 3 旧备份：不动计划两表（includePlans=false，plans 为空）', async () => {
  const calls = stubDb();
  const restore = stubFetch(okFetch);
  try {
    const result = await restoreBackup({
      schema: 3,
      scores: [{ name: 'old.pdf', data: 'data:application/pdf;base64,QQ==' }],
      logs: []
    });

    const arg = calls.replaceAll[0];
    assert.equal(arg.includePlans, false);
    assert.deepEqual(arg.plans, []);
    assert.deepEqual(arg.planLib, []);
    assert.equal(result.keptLocalPlans, true);
  } finally {
    restore();
  }
});

test('替换事务失败：错误上报，且只调用一次 replaceAll', async () => {
  const calls = stubDb();
  const quotaErr = new DOMException('quota exceeded', 'QuotaExceededError');
  dbService.replaceAll = async (arg) => {
    calls.replaceAll.push(arg);
    throw quotaErr;
  };
  const restore = stubFetch(okFetch);
  try {
    await assert.rejects(
      () => restoreBackup({ schema: 4, scores: [], logs: [], plans: [{ id: 'p1' }], planLib: [] }),
      /quota exceeded/
    );
    assert.equal(calls.replaceAll.length, 1);
  } finally {
    restore();
  }
});
