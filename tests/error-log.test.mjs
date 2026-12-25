import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  clearErrorLog, formatErrorLog, formatErrorTime, getErrorLog,
  normalizeError, recordError
} from '../js/services/app/error-log.js';

function stubStore() {
  const map = new Map();
  globalThis.localStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear()
  };
  return map;
}

function restoreStore(saved) {
  if (saved === undefined) delete globalThis.localStorage;
  else globalThis.localStorage = saved;
}

test('环形上限 50 条：第 51 条挤掉最早那条', () => {
  const saved = globalThis.localStorage;
  stubStore();
  try {
    for (let i = 1; i <= 51; i++) recordError(new Error(`错误 ${i}`), 'unit');
    const list = getErrorLog();
    assert.equal(list.length, 50);
    assert.equal(list[0].message, '错误 2');
    assert.equal(list[49].message, '错误 51');
  } finally {
    restoreStore(saved);
  }
});

test('单条消息超 4 KB 会截断，非法入参归一成「未知错误」', () => {
  const saved = globalThis.localStorage;
  stubStore();
  try {
    recordError(new Error('x'.repeat(5000)), 'unit');
    const list = getErrorLog();
    assert.equal(list.length, 1);
    assert.ok(list[0].message.length <= 4001);
    assert.ok(list[0].message.endsWith('…'));

    clearErrorLog();
    recordError(undefined, 'unit');
    assert.equal(getErrorLog()[0].message, '未知错误');
    recordError(42, 'unit');
    assert.equal(getErrorLog()[1].message, '42');
    recordError({ type: 'fetch' }, 'unit');
    assert.equal(getErrorLog()[2].message, 'fetch');
  } finally {
    restoreStore(saved);
  }
});

test('存储内容损坏时不崩、返回空列表', () => {
  const saved = globalThis.localStorage;
  const map = stubStore();
  try {
    map.set('gs_error_log', 'not json');
    assert.deepEqual(getErrorLog(), []);
    map.set('gs_error_log', JSON.stringify({ a: 1 }));
    assert.deepEqual(getErrorLog(), []);
    map.set('gs_error_log', JSON.stringify([{ message: 'ok' }, null, { nope: 1 }]));
    const list = getErrorLog();
    assert.equal(list.length, 1);
    assert.equal(list[0].message, 'ok');
  } finally {
    restoreStore(saved);
  }
});

test('formatErrorLog：空态一句，非空带条数提示与来源', () => {
  const saved = globalThis.localStorage;
  stubStore();
  try {
    assert.match(formatErrorLog(), /还没有记录到错误/);

    for (let i = 0; i < 8; i++) recordError(new Error(`事件 ${i}`), 'unhandledrejection');
    const text = formatErrorLog(3);
    assert.match(text, /共 8 条，只显示最近 3 条/);
    assert.match(text, /事件 7（unhandledrejection）/);
    assert.ok(!text.includes('事件 4'), '更早的条目不进 3 条摘要');
  } finally {
    restoreStore(saved);
  }
});

test('normalizeError 与时间格式化', () => {
  const err = new Error('boom');
  assert.deepEqual(normalizeError(err), { message: 'boom', stack: err.stack });
  assert.equal(normalizeError('plain').message, 'plain');
  assert.match(formatErrorTime(1798216e6), /^\d{2}-\d{2} \d{2}:\d{2}$/);
  assert.equal(formatErrorTime(NaN), '未知时间');
});
