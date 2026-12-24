// ==========================================
// js/services/plan/store.js
// 练习计划的落库入口：plans 表读写 + 「当前计划」单标记 + 模板去重
// 约定：当前计划用 plan.current 布尔存在记录上（不再另开 key-value 表），读出来就能保证唯一
// ==========================================
import { dbService } from '../storage/db.js';
import { normBpm } from './model.js';

// 存量清洗（幂等）：BPM 旧三档值（"70-80-90"）只留最小与最大，读出来就顺手写回
async function cleanBpm(plans) {
  for (const plan of plans) {
    let dirty = false;
    for (const mod of plan.modules || []) {
      for (const it of mod.items || []) {
        const next = normBpm(it.bpm);
        if (next !== it.bpm) {
          it.bpm = next;
          dirty = true;
        }
      }
    }
    if (dirty) await dbService.putPlan(plan);
  }
}

export async function loadPlans() {
  const plans = await dbService.getAllPlans();
  await cleanBpm(plans);
  if (plans.length && !plans.some((p) => p.current)) {
    plans[0].current = true;
    await dbService.putPlan(plans[0]);
  }
  return plans;
}

export async function savePlan(plan) {
  plan.updatedAt = Date.now();
  await dbService.putPlan(plan);
  return plan;
}

// 保存草稿时把「当前」标记顺手挪到这份计划上（用户刚编辑完的自然是当前在练的）
export async function savePlanAsCurrent(plans, plan) {
  plan.updatedAt = Date.now();
  plan.current = true;
  const others = plans.filter((p) => p.id !== plan.id && p.current);
  for (const other of others) {
    other.current = false;
    await dbService.putPlan(other);
  }
  await dbService.putPlan(plan);
  return plan;
}

export async function removePlan(plans, id) {
  await dbService.deletePlan(id);
  const remaining = plans.filter((p) => p.id !== id);
  if (remaining.length && !remaining.some((p) => p.current)) {
    remaining[0].current = true;
    await dbService.putPlan(remaining[0]);
  }
  return remaining;
}

export const currentPlan = (plans) => plans.find((p) => p.current) || null;

export const hasTemplate = (plans, tplId) => plans.some((p) => p.fromTpl === tplId);
