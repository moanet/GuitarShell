// R5.1 回归：云端 / 本地共用同一份备份载荷校验，且不得裁剪 plans / planLib / schema。
import test from 'node:test';
import assert from 'node:assert/strict';
import { validateBackupPayload } from '../js/services/storage/backup.js';

const score = { name: 'a.pdf', data: 'data:application/pdf;base64,AA' };

test('含计划的云端 payload：schema / plans / planLib 原样保留', () => {
  const payload = {
    version: '0.4.0', schema: 4, exportedAt: 1710000000000,
    scores: [score], logs: [{ id: 'l1' }],
    plans: [{ id: 'p1' }, { id: 'p2' }], planLib: [{ id: 'c1' }]
  };
  const out = validateBackupPayload(payload, 'cloud');
  assert.equal(out.schema, 4, 'schema 被丢掉会让 restoreBackup 走“不清本机计划”分支');
  assert.equal(out.plans.length, 2);
  assert.equal(out.planLib.length, 1);
  assert.equal(out.logs.length, 1);
});

test('plans / planLib 类型非法时抛错，不静默丢弃', () => {
  assert.throws(() => validateBackupPayload({ scores: [score], plans: {} }, 'cloud'), /练习计划格式不正确/);
  assert.throws(() => validateBackupPayload({ scores: [score], planLib: 'x' }, 'cloud'), /内容库格式不正确/);
});

test('报错文案按来源区分（本地文件 / 云端备份）', () => {
  assert.throws(() => validateBackupPayload({ scores: [] , logs: 1 }, 'file'), /备份文件的练习记录/);
  assert.throws(() => validateBackupPayload({ scores: [] , logs: 1 }, 'cloud'), /云端备份的练习记录/);
});

test('乐谱 dataURL 非法仍然拦截', () => {
  assert.throws(() => validateBackupPayload({ scores: [{ name: 'a.pdf', data: 'http://x' }] }, 'cloud'), /无效的乐谱数据/);
});

test('无 plans 的旧备份不被判非法（兼容 schema 3）', () => {
  const out = validateBackupPayload({ schema: 3, scores: [score], logs: [] }, 'cloud');
  assert.equal(out.plans, undefined);
  assert.equal(out.schema, 3);
});
