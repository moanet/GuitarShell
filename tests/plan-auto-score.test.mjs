import assert from 'node:assert/strict';
import { AUTO_SCORE_KEY, isAutoScoreOn, setAutoScoreOn } from '../js/services/plan/run.js';

// node 环境没有 localStorage：先装一个最小 mock（口径同 plan-run-state.test.mjs）
const mem = new Map();
const mockStore = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => { mem.set(k, String(v)); },
  removeItem: (k) => { mem.delete(k); }
};
globalThis.localStorage = mockStore;

let passed = 0;
function check(name, fn) {
  mem.clear();
  if (!globalThis.localStorage) globalThis.localStorage = mockStore;
  fn();
  passed += 1;
  console.log(`ok   ${name}`);
}

check('默认关：键不存在时返回 false', () => {
  assert.equal(mem.has(AUTO_SCORE_KEY), false);
  assert.equal(isAutoScoreOn(), false);
});

check('开 → 落盘为 "1"，杀进程重开后仍读到开', () => {
  assert.equal(setAutoScoreOn(true), true);
  assert.equal(mem.get(AUTO_SCORE_KEY), '1');
  assert.equal(isAutoScoreOn(), true);
});

check('关 → 落盘为 "0"，读到关（不删键，避免被当成「从没设过」）', () => {
  assert.equal(setAutoScoreOn(false), true);
  assert.equal(mem.get(AUTO_SCORE_KEY), '0');
  assert.equal(isAutoScoreOn(), false);
});

check('脏值一律按关处理', () => {
  mem.set(AUTO_SCORE_KEY, 'yes');
  assert.equal(isAutoScoreOn(), false);
  mem.set(AUTO_SCORE_KEY, 'true');
  assert.equal(isAutoScoreOn(), false);
});

check('localStorage 不可用（隐私模式 / node）时降级：读 false、写 false，不抛错', () => {
  delete globalThis.localStorage;
  assert.equal(isAutoScoreOn(), false);
  assert.equal(setAutoScoreOn(true), false);
  globalThis.localStorage = mockStore;
});

check('写入抛错（配额满）不打断，返回 false', () => {
  globalThis.localStorage = {
    getItem: () => null,
    setItem: () => { throw new Error('QuotaExceeded'); },
    removeItem: () => {}
  };
  assert.equal(setAutoScoreOn(true), false);
  globalThis.localStorage = mockStore;
});

console.log(`\nplan-auto-score: ${passed} passed`);
