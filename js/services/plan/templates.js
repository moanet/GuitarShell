// ==========================================
// js/services/plan/templates.js
// 预设计划（模板）：只读内容源，加入「我的计划」时深拷贝成用户计划
// 说明：desc 不硬编码条数/分钟，由调用方用 model 的 metaOf(plan) 现算，避免模板改动后文案不同步
// ==========================================
import { mkPlan, mkItem, metaOf } from './model.js';

// A：吉他综合模块化日课（5 模块 14 条 130 分）
function tplComposite() {
  const p = mkPlan('吉他综合模块化日课');
  p.modules[0].items = [
    mkItem({ name: '半音阶爬格子（已学指型）', type: 'fitness', minutes: 5, bpm: '70-80-90', req: 'im 交替、1 品起步、每指型稳定后升档' }),
    mkItem({ name: '24 种指型轮换（已掌握指型）', type: 'fitness', minutes: 5, bpm: '60-70', must: false, req: '每指型 4 次、慢速准确' })
  ];
  p.modules[1].items = [
    mkItem({ name: '右手交替拨弦 im、ma', type: 'fitness', minutes: 10, bpm: '60-70', req: '空弦 / 单弦；挂食指保持放松', book: '《吉他练习王》页码待补' }),
    mkItem({ name: '左手拨片跨弦', type: 'fitness', minutes: 5, bpm: '60-70', req: '跨弦不碰邻弦、慢速准确', book: '《吉他练习王》页码待补' }),
    mkItem({ name: '多米尼克五度音爬格子', type: 'fitness', minutes: 5, bpm: '70-80', req: '五度音型、双手同步、慢起渐快', book: '《徐又中级》P62' }),
    mkItem({ name: 'E 大小调击勾弦混合（小指重点）', type: 'technique', minutes: 5, bpm: '60-70', req: '小指击勾清晰、大小调混合、音头干净', book: '《徐又中级》P64-65' }),
    mkItem({ name: '双抬指放松练习 1234 弦', type: 'fitness', minutes: 5, bpm: '60', req: '不耸肩不僵腕' })
  ];
  p.modules[2].items = [
    mkItem({ name: '四套三节奏练习', type: 'rhythm', minutes: 10, bpm: '80', req: '节拍器、重音准确、可跟拍', book: '《徐又中级》P42-46' }),
    mkItem({ name: '五线谱识谱第一把位', type: 'technique', minutes: 5, bpm: '60', req: '第一把位视奏、拨片下行、不背谱', book: '《卡尔卡西》第一把位（页码待补）' }),
    mkItem({ name: '听力练习：音程大小二度', type: 'theory', minutes: 5, bpm: '', req: '听辨、模唱 / 唱名、先听再答', book: '《徐又进阶 听力》P84' })
  ];
  p.modules[3].items = [
    mkItem({ name: '南泽大介 · 指弹练习曲（复习 + 推进）', type: 'repertoire', minutes: 20, bpm: '谱面', req: '复习已学段 + 推进新段；分段慢练' }),
    mkItem({ name: '董运昌 · 指弹吉他经典（复习 + 推进）', type: 'repertoire', minutes: 20, bpm: '谱面', must: false, req: '难点单独循环' }),
    mkItem({ name: '卡农（弹指之间）', type: 'repertoire', minutes: 20, bpm: '谱面', must: false, req: '分段慢练、注意声部' })
  ];
  p.modules[4].items = [
    mkItem({ name: '常见调自然音阶 C G D A E', type: 'theory', minutes: 10, bpm: '', req: '写出 / 弹奏、比较升降号、口述调号' })
  ];
  return p;
}

// B：高阶基本功日课（5 模块 5 条 50 分）
function tplBasic() {
  const p = mkPlan('高阶基本功日课');
  p.modules[0].items = [mkItem({ name: '爬格 warm-up', type: 'fitness', minutes: 5, bpm: '70', req: 'im 交替、1 品起步' })];
  p.modules[1].items = [
    mkItem({ name: '五线谱视奏第一把位', type: 'technique', minutes: 10, bpm: '60', req: '拨片下行', book: '《卡尔卡西》' }),
    mkItem({ name: '右手交替拨弦', type: 'fitness', minutes: 15, bpm: '60', req: 'im、ma 交替' }),
    mkItem({ name: '双抬指 1234 弦', type: 'fitness', minutes: 5, bpm: '60', req: '保持放松' }),
    mkItem({ name: '斜向练习 C 大调音阶', type: 'fitness', minutes: 15, bpm: '70', req: 'pick 交替拨弦' })
  ];
  return p;
}

// 模板 C（热身与节奏）本轮不做内容，预留锚点：
// 恢复条件见 TASK.md §4.1（#17 模板 C）——补内容时在这里加一条 { id:'tplC', name:'热身与节奏', make() }，
// 其余列表/加入/去重逻辑全部由 make 驱动，不需要再改 UI。
export const TEMPLATES = [
  { id: 'tplA', name: '吉他综合模块化日课', make: tplComposite },
  { id: 'tplB', name: '高阶基本功日课', make: tplBasic }
];

export const tplDesc = (tpl) => metaOf(tpl.make());

export const findTpl = (id) => TEMPLATES.find((t) => t.id === id) || null;
