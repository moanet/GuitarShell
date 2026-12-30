// ==========================================
// js/services/plan/model.js
// 练习计划的数据模型与纯函数（0.4.0）
// 约定：
//   - 计划 / 模块 / 条目都用字符串 id（plans 表 keyPath 是 id，不 autoIncrement）
//   - 模块序号不落库：数据只存业务名，渲染时按数组位置拼「模块一 · 热身」
//   - 条目是内容库条目的**拷贝**：库改不回写已加入的计划
// ==========================================

export const TYPES = {
  fitness: '机能',
  technique: '技巧',
  rhythm: '节奏',
  repertoire: '曲目',
  theory: '乐理'
};

export const TYPE_KEYS = Object.keys(TYPES);

// 模块序号中文，最多到十二（超过就退回阿拉伯数字）
const CN_NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];

export const MOD_DEF = [
  { name: '热身', budget: 10 },
  { name: '专项', budget: 30 },
  { name: '节奏 / 识谱 / 听力', budget: 20 },
  { name: '乐曲', budget: 60 },
  { name: '乐理', budget: 10 }
];

export const modLabel = (index, name) => `模块${CN_NUM[index] || (index + 1)} · ${name}`;

let uidSeq = 0;
export function newId(prefix) {
  uidSeq += 1;
  return `${prefix || 'x'}_${Date.now().toString(36)}${uidSeq.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

// 条目字段一次性写全：将来要用的（绑谱 / 选做组）留默认值，不等上线再补字段
export function mkItem(overrides = {}) {
  return Object.assign({
    id: newId('it'),
    name: '新条目',
    type: 'fitness',
    minutes: 5,
    bpm: '60',
    must: true,
    req: '',
    book: '',
    page: null,
    gpRange: null,
    // 绑谱落位类型：'page'（PDF 落页）/ 'gp'（GP 落小节）/ ''（无额外落位或未绑定）
    bindKind: '',
    block: null,
    groupId: null,
    refHash: ''
  }, overrides);
}

export function mkModule(overrides = {}) {
  return Object.assign({ id: newId('m'), name: '新模块', budget: 0, items: [] }, overrides);
}

export function mkPlan(name, modDefs) {
  // 显式传数组就按传入的来（空数组 = 全新零模块起步）；不传才落默认五模块
  const defs = Array.isArray(modDefs) ? modDefs : MOD_DEF;
  const now = Date.now();
  return {
    id: newId('p'),
    name: name || '新计划',
    current: false,
    fromTpl: null,
    createdAt: now,
    updatedAt: now,
    pomodoro: null,
    modules: defs.map((def, i) => mkModule({
      id: newId('m'),
      name: def.name,
      budget: def.budget || 0,
      items: Array.isArray(def.items) ? def.items.map((it) => mkItem(it)) : []
    }))
  };
}

export const clone = (value) => JSON.parse(JSON.stringify(value));

export const sumMin = (plan) => (plan && plan.modules ? plan.modules : [])
  .reduce((acc, m) => acc + (m.items || []).reduce((inner, it) => inner + (Number(it.minutes) || 0), 0), 0);

export const countItems = (plan) => (plan && plan.modules ? plan.modules : [])
  .reduce((acc, m) => acc + (m.items || []).length, 0);

export const metaOf = (plan) => `${plan.modules.length} 模块 · ${countItems(plan)} 条 · ${sumMin(plan)} 分`;

export const moduleSum = (mod) => (mod.items || []).reduce((acc, it) => acc + (Number(it.minutes) || 0), 0);

// 计划预算合计：只累加 budget > 0 的模块；0 / 缺省预算的模块不参与「已分配 / 总时长」比对
export const planBudget = (plan) => (plan && plan.modules ? plan.modules : [])
  .reduce((acc, m) => acc + (Number(m && m.budget) > 0 ? Number(m.budget) : 0), 0);

export const moduleSummary = (mod) => (mod.budget > 0
  ? `${(mod.items || []).length} 条 · ${moduleSum(mod)} / ${mod.budget} 分`
  : `${(mod.items || []).length} 条 · ${moduleSum(mod)} 分`);

export const moduleOver = (mod) => mod.budget > 0 && moduleSum(mod) > mod.budget;

// 时长只允许 5 的倍数，范围 5–120：手填非 5 倍数就近取整
export const clamp5 = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return 5;
  return Math.max(5, Math.min(120, Math.round(n / 5) * 5));
};

export const isPlanEmpty = (plan) => countItems(plan) === 0;

// BPM 只保留最小与最大值：三档及以上的旧值（"70-80-90"）收敛成「最小-最大」，
// 非数字写法（"谱面" / 空串 / 单值 / 两段）原样返回，幂等
export const normBpm = (text) => {
  const raw = String(text === undefined || text === null ? '' : text).trim();
  if (!raw) return '';
  const parts = raw.split(/[-–—~]/).map((s) => s.trim()).filter(Boolean);
  if (parts.length < 3) return raw;
  const min = parts[0];
  const max = parts[parts.length - 1];
  return min === max ? min : `${min}-${max}`;
};
