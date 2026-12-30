import assert from 'node:assert/strict';
import { planBudget, sumMin } from '../js/services/plan/model.js';
import { TEMPLATES } from '../js/services/plan/templates.js';

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok   ${name}`);
}

check('planBudget 只累加 budget > 0 的模块', () => {
  const plan = {
    modules: [
      { id: 'm1', budget: 10, items: [{ minutes: 5 }] },
      { id: 'm2', budget: 0, items: [{ minutes: 30 }] },
      { id: 'm3', budget: 20, items: [] },
      { id: 'm4', items: [{ minutes: 10 }] },
      { id: 'm5', budget: -5, items: [] }
    ]
  };
  assert.equal(planBudget(plan), 30);
  assert.equal(sumMin(plan), 45);
});

check('planBudget 空计划 / 无预算模块都为 0', () => {
  assert.equal(planBudget(null), 0);
  assert.equal(planBudget({}), 0);
  assert.equal(planBudget({ modules: [] }), 0);
  assert.equal(planBudget({ modules: [{ budget: 0, items: [] }, { budget: '0', items: [] }] }), 0);
});

check('planBudget 兼容字符串预算，忽略非法值', () => {
  const plan = { modules: [{ budget: '15' }, { budget: 'x' }, { budget: null }, { budget: 25 }] };
  assert.equal(planBudget(plan), 40);
});

check('预设计划 A / B 的预算合计与分档一致', () => {
  const a = TEMPLATES[0].make();
  const b = TEMPLATES[1].make();
  assert.equal(planBudget(a), 130);
  assert.equal(planBudget(b), 130);
  assert.equal(sumMin(a), 130);
});

console.log(`plan-prepare-budget: ${passed} passed`);
