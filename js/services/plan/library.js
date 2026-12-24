// ==========================================
// js/services/plan/library.js
// 内容库：跨计划共享的条目池，落 planLib 表
// 首次启动播种 14 条内置条目；用户新增 / 编辑 / 删除都写回本表
// ==========================================
import { dbService } from '../storage/db.js';
import { mkItem, newId, normBpm } from './model.js';

const SEED = [
  { name: '半音阶爬格子（已学指型）', type: 'fitness', minutes: 5, bpm: '70-90', must: true },
  { name: '24 种指型轮换（已掌握）', type: 'fitness', minutes: 5, bpm: '60-70', must: false },
  { name: '右手交替拨弦 im / ma', type: 'fitness', minutes: 10, bpm: '60-70', must: true },
  { name: '左手拨片跨弦', type: 'fitness', minutes: 5, bpm: '60-70', must: true },
  { name: '多米尼克五度音爬格子', type: 'fitness', minutes: 5, bpm: '70-80', must: true },
  { name: '双抬指放松练习 1234 弦', type: 'fitness', minutes: 5, bpm: '60', must: true },
  { name: 'E 大小调击勾弦混合（小指重点）', type: 'technique', minutes: 5, bpm: '60-70', must: true },
  { name: '五线谱识谱第一把位', type: 'technique', minutes: 5, bpm: '60', must: true },
  { name: '四套三节奏练习', type: 'rhythm', minutes: 10, bpm: '80', must: true },
  { name: '南泽大介 · 指弹练习曲', type: 'repertoire', minutes: 20, bpm: '谱面', must: true },
  { name: '董运昌 · 指弹吉他经典', type: 'repertoire', minutes: 20, bpm: '谱面', must: false },
  { name: '卡农（弹指之间）', type: 'repertoire', minutes: 20, bpm: '谱面', must: false },
  { name: '听力练习：音程大小二度', type: 'theory', minutes: 5, bpm: '', must: true },
  { name: '常见调自然音阶 C G D A E', type: 'theory', minutes: 10, bpm: '', must: true }
];

let seedChecked = false;

// 只在库为空时播种：用户把库删空是有意的，不再强行灌回来
export async function ensureSeeded() {
  if (seedChecked) return;
  const existing = await dbService.getAllPlanLib();
  if (existing.length === 0) {
    const now = Date.now();
    const items = SEED.map((s, i) => mkItem({
      ...s,
      id: `lib_seed_${i + 1}`,
      createdAt: now + i,
      seed: true
    }));
    for (const item of items) await dbService.putPlanLibItem(item);
  }
  seedChecked = true;
}

export async function listLibrary() {
  await ensureSeeded();
  const items = await dbService.getAllPlanLib();
  // 存量清洗（幂等）：旧三档 BPM 只留最小与最大
  for (const item of items) {
    const next = normBpm(item.bpm);
    if (next !== item.bpm) {
      item.bpm = next;
      await dbService.putPlanLibItem(item);
    }
  }
  return items;
}

export async function addLibraryItem(data) {
  const now = Date.now();
  const item = mkItem({ ...data, id: newId('lib'), createdAt: now });
  await dbService.putPlanLibItem(item);
  return item;
}

export async function updateLibraryItem(id, patch, baseItem) {
  const item = { ...(baseItem || {}), ...patch, id, updatedAt: Date.now() };
  await dbService.putPlanLibItem(item);
  return item;
}

export async function removeLibraryItem(id) {
  await dbService.deletePlanLibItem(id);
}
