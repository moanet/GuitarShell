// ==========================================
// js/services/storage/uid.js
// R8「记录级合并同步」的稳定标识
// logs / scores 原来只有自增 id，恢复后被重写，同一段数据在两台设备上 id 不同，不能当合并主键。
// 这里给两种来源：
//   1. newUid()：新增记录时一次生成，随备份一起走；
//   2. deriveUid(kind, parts)：旧数据（DB v7 迁移）与旧备份（不带 uid）按内容派生——
//      同一份内容在任何设备上派生出同一个 uid，重复合并才幂等。
// ==========================================

const fnv1a = (str, seed) => {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
};

const hex8 = (n) => (n >>> 0).toString(16).padStart(8, '0');

export function newUid() {
  const time = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10) || '0';
  return `${time}${rand}`;
}

export function deriveUid(kind, parts = []) {
  const basis = [kind, ...parts]
    .map((v) => (v === null || v === undefined ? '' : String(v)))
    .join('|');
  return `${kind}-${hex8(fnv1a(basis, 0x811c9dc5))}${hex8(fnv1a(basis, 0x9e3779b9))}`;
}

// 记录内容的派生口径集中放这里：迁移、导入、合并三处必须用同一套字段，
// 否则同一份旧数据在不同入口会派生出不同 uid，合并去重就失效。
export const scoreUidOf = (item = {}) => (
  item.uid || deriveUid('score', [item.fileHash, item.name, item.createdAt])
);

export const logUidOf = (item = {}) => (
  item.uid || deriveUid('log', [item.name, item.minutes, item.bpm, item.createdAt, item.scoreId])
);
