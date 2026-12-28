import assert from 'node:assert/strict';
import { createRun, currentEntry, finishCurrent, skipCurrent, runProgress } from '../js/services/plan/run.js';

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok   ${name}`);
}

const mkPlan = (n = 3) => ({
  id: 'p1',
  name: '进度用例',
  modules: [{ name: '基础', items: Array.from({ length: n }, (_, i) => ({ name: `条目 ${i + 1}`, type: 'fingering' })) }]
});

check('刚开练：第 1 条显示 1 / N', () => {
  const run = createRun(mkPlan(3));
  assert.equal(run.index, 0);
  assert.equal(runProgress(run), '1 / 3');
  assert.equal(currentEntry(run).item.name, '条目 1');
});

check('走到第 2 条显示 2 / N（原 0 起算这里会显示 1 / 3）', () => {
  const run = createRun(mkPlan(3));
  finishCurrent(run, 30);
  assert.equal(run.index, 1);
  assert.equal(runProgress(run), '2 / 3');
  assert.equal(currentEntry(run).item.name, '条目 2');
});

check('走到末条与收工都恒为 N / N，不越界', () => {
  const run = createRun(mkPlan(3));
  finishCurrent(run, 30);
  finishCurrent(run, 30);
  assert.equal(runProgress(run), '3 / 3');
  finishCurrent(run, 30);
  assert.equal(run.index, 3);
  assert.equal(runProgress(run), '3 / 3');
});

check('跳过也推进进度', () => {
  const run = createRun(mkPlan(3));
  skipCurrent(run);
  assert.equal(runProgress(run), '2 / 3');
});

check('单条计划：1 / 1 起，不出现 0 / 1', () => {
  const run = createRun(mkPlan(1));
  assert.equal(runProgress(run), '1 / 1');
});

check('空计划与空 run 不抛异常', () => {
  assert.equal(runProgress(createRun(mkPlan(0))), '0 / 0');
  assert.equal(runProgress(null), '0 / 0');
  assert.equal(runProgress({}), '0 / 0');
});

console.log(`plan-run-progress: ${passed} passed`);
