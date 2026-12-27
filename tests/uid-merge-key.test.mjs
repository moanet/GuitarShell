import { test } from 'node:test';
import assert from 'node:assert/strict';

import { newUid, deriveUid, scoreUidOf, logUidOf } from '../js/services/storage/uid.js';

test('newUid：非空且两次不同', () => {
  const a = newUid();
  const b = newUid();
  assert.equal(typeof a, 'string');
  assert.ok(a.length >= 8, `uid 太短：${a}`);
  assert.notEqual(a, b);
});

test('deriveUid：同内容同 uid，不同内容不同 uid', () => {
  const one = deriveUid('log', ['爬格子', 30, 60, 1700000000000, '']);
  const again = deriveUid('log', ['爬格子', 30, 60, 1700000000000, '']);
  assert.equal(one, again);
  assert.notEqual(one, deriveUid('log', ['爬格子', 31, 60, 1700000000000, '']));
  assert.notEqual(one, deriveUid('log', ['爬格子', 30, 60, 1700000000001, '']));
  // 前缀区分表：同内容不同 kind 必须不同
  assert.notEqual(one, deriveUid('score', ['爬格子', 30, 60, 1700000000000, '']));
});

test('deriveUid：null / undefined / 缺字段一律归一，不产生 NaN 或 undefined 片段', () => {
  const a = deriveUid('score', [null, undefined, 'x']);
  const b = deriveUid('score', ['', '', 'x']);
  assert.equal(a, b);
  assert.ok(!a.includes('undefined') && !a.includes('null'));
});

test('scoreUidOf：已有 uid 原样返回，旧条目不重复改变', () => {
  const withUid = { uid: 'abc123', name: '示例', fileHash: 'h', createdAt: 1 };
  assert.equal(scoreUidOf(withUid), 'abc123');

  const legacy = { name: '示例', fileHash: 'h', createdAt: 1 };
  const first = scoreUidOf(legacy);
  assert.match(first, /^score-[0-9a-f]{16}$/);
  // 同一份旧数据在两台设备上派生出同一个 uid —— 合并幂等的前提
  assert.equal(scoreUidOf({ name: '示例', fileHash: 'h', createdAt: 1 }), first);
  // 回填后再取，不再变化
  legacy.uid = first;
  assert.equal(scoreUidOf(legacy), first);
});

test('logUidOf：同一条记录跨设备派生一致，字段差异会分叉', () => {
  const base = { name: '爬格子', minutes: 30, bpm: 60, createdAt: 1700000000000, scoreId: 's1' };
  const a = logUidOf({ ...base });
  const b = logUidOf({ ...base });
  assert.equal(a, b);
  assert.match(a, /^log-[0-9a-f]{16}$/);
  assert.notEqual(a, logUidOf({ ...base, minutes: 20 }));
  assert.notEqual(a, logUidOf({ ...base, scoreId: 's2' }));
});
