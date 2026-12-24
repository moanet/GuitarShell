import assert from 'node:assert/strict';
import { normBpm } from '../js/services/plan/model.js';

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok   ${name}`);
}

check('三档旧值收敛为最小-最大', () => {
  assert.equal(normBpm('70-80-90'), '70-90');
  assert.equal(normBpm('60 - 70 - 80'), '60-80');
  assert.equal(normBpm('60–70–80'), '60-80');
});

check('三档全同值收敛为单值', () => {
  assert.equal(normBpm('60-60-60'), '60');
});

check('单值 / 两段 / 非数字写法原样', () => {
  assert.equal(normBpm('60'), '60');
  assert.equal(normBpm('60-70'), '60-70');
  assert.equal(normBpm('谱面'), '谱面');
  assert.equal(normBpm(''), '');
  assert.equal(normBpm(null), '');
});

check('幂等：清洗结果再清洗不变', () => {
  const once = normBpm('70-80-90');
  assert.equal(normBpm(once), once);
});

console.log(`plan-bpm: ${passed} passed`);
