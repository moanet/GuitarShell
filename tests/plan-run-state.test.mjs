import assert from 'node:assert/strict';
import {
  RUN_STATE_KEY, RUN_STATE_TTL_MS,
  createRun, finishCurrent, runProgress,
  saveRunState, loadRunState, clearRunState, isRunStateStale
} from '../js/services/plan/run.js';

// node 环境没有 localStorage：先装一个最小 mock，再按需删掉测降级路径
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

const mkPlan = (n = 3) => ({
  id: 'p1',
  name: '落盘用例',
  modules: [{ name: '基础', items: Array.from({ length: n }, (_, i) => ({ name: `条目 ${i + 1}`, type: 'fingering' })) }]
});

const readRaw = () => JSON.parse(mem.get(RUN_STATE_KEY) || 'null');

check('新建执行台可落盘，快照带 savedAt 与 runId', () => {
  const run = createRun(mkPlan(3));
  assert.equal(saveRunState(run), true);
  const raw = readRaw();
  assert.equal(raw.planId, 'p1');
  assert.equal(raw.items.length, 3);
  assert.equal(raw.index, 0);
  assert.equal(raw.done.length, 0);
  assert.ok(raw.runId.startsWith('p1-'));
  assert.ok(Number(raw.savedAt) > 0);
});

check('空 run / 空 items 不写盘，返回 false', () => {
  assert.equal(saveRunState(null), false);
  assert.equal(saveRunState({}), false);
  assert.equal(saveRunState({ items: [] }), false);
  assert.equal(mem.has(RUN_STATE_KEY), false);
});

check('往返恢复：走到第 2 条落盘，读回仍是 2 / 3 且 done 保留', () => {
  const run = createRun(mkPlan(3));
  finishCurrent(run, 30);
  assert.equal(runProgress(run), '2 / 3');
  saveRunState(run);
  const back = loadRunState(3);
  assert.equal(back.planId, 'p1');
  assert.equal(back.items.length, 3);
  assert.equal(back.index, 1);
  assert.equal(back.done.length, 1);
  assert.equal(back.done[0].item.name, '条目 1');
  assert.equal(back.done[0].seconds, 30);
  assert.equal(runProgress(back), '2 / 3');
});

check('恢复后当前条目正确，计时按 itemStartedAt 继续', () => {
  const run = createRun(mkPlan(3));
  finishCurrent(run, 30);
  run.itemStartedAt = Date.now() - 90 * 1000; // 假装离开 90 秒
  saveRunState(run);
  const back = loadRunState(3);
  const sec = Math.max(0, Math.floor((Date.now() - back.itemStartedAt) / 1000));
  assert.ok(sec >= 89 && sec <= 95, `离开 90 秒后计时应约 90 秒，实际 ${sec}`);
});

check('clearRunState 清键；清完再读为 null', () => {
  saveRunState(createRun(mkPlan(3)));
  assert.equal(mem.has(RUN_STATE_KEY), true);
  assert.equal(clearRunState(), true);
  assert.equal(mem.has(RUN_STATE_KEY), false);
  assert.equal(loadRunState(), null);
});

check('超 24h 判过期：读回 null 且键被清', () => {
  const run = createRun(mkPlan(3));
  saveRunState(run);
  const raw = readRaw();
  raw.savedAt = Date.now() - RUN_STATE_TTL_MS - 60 * 1000;
  mem.set(RUN_STATE_KEY, JSON.stringify(raw));
  assert.equal(loadRunState(), null);
  assert.equal(mem.has(RUN_STATE_KEY), false);
});

check('条目数变了判过期（计划被增删条目）', () => {
  saveRunState(createRun(mkPlan(3)));
  assert.equal(loadRunState(2), null);
  assert.equal(mem.has(RUN_STATE_KEY), false);
});

check('已收工判过期：done 条数 >= items 条数', () => {
  const run = createRun(mkPlan(2));
  finishCurrent(run, 30);
  finishCurrent(run, 30);
  saveRunState(run);
  assert.equal(loadRunState(2), null);
  assert.equal(mem.has(RUN_STATE_KEY), false);
});

check('坏 JSON 判过期并清键，不抛异常', () => {
  mem.set(RUN_STATE_KEY, '{ not json');
  assert.equal(loadRunState(), null);
  assert.equal(mem.has(RUN_STATE_KEY), false);
});

check('isRunStateStale 单独可判：结构坏 / 无 savedAt / index 非法', () => {
  assert.equal(isRunStateStale(null), true);
  assert.equal(isRunStateStale({ items: [] }), true);
  assert.equal(isRunStateStale({ items: [1], savedAt: Date.now(), index: 0 }), false);
  assert.equal(isRunStateStale({ items: [1], savedAt: 0, index: 0 }), true);
  assert.equal(isRunStateStale({ items: [1], savedAt: Date.now(), index: -1 }), true);
});

check('localStorage 不可用时静默降级：不写、不读、不抛', () => {
  const saved = globalThis.localStorage;
  delete globalThis.localStorage;
  const run = createRun(mkPlan(3));
  assert.equal(saveRunState(run), false);
  assert.equal(loadRunState(), null);
  assert.equal(clearRunState(), false);
  globalThis.localStorage = saved;
});

console.log(`plan-run-state: ${passed} passed`);
