// ==========================================
// js/services/storage/backup.js
// 全局设置抽屉与读谱页共用的备份格式辅助
// 备份载荷保持与既有「备份 / 恢复」完全兼容：
//   scores[]（含 base64 文件、标签、阅读进度、书签）+ logs[]
// ==========================================

import { dbService } from './db.js';
import { scoreUidOf } from './uid.js';
import { APP_VERSION, BACKUP_SCHEMA } from '../app/version.js';

const readAsDataURL = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});

const pad = (n) => String(n).padStart(2, '0');

export function backupFileName(now = new Date()) {
  return `GuitarShell-backup-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}.json`;
}

export async function getDataStats() {
  const [scores, logs, plans, planLib] = await Promise.all([
    dbService.getAllScores(),
    dbService.getAllLogs(),
    dbService.getAllPlans(),
    dbService.getAllPlanLib()
  ]);
  let usage = 0;
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      usage = est.usage || 0;
    }
  } catch (err) {}
  return { scores: scores.length, logs: logs.length, plans: plans.length, libItems: planLib.length, usage };
}

export async function buildBackupPayload() {
  const scores = await dbService.getAllScores();
  const logs = await dbService.getAllLogs();
  const plans = await dbService.getAllPlans();
  const planLib = await dbService.getAllPlanLib();
  if (!scores.length && !logs.length && !plans.length && !planLib.length) return null;

  const exportScores = [];
  for (const item of scores) {
    exportScores.push({
      uid: item.uid || '',
      name: item.name,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt || 0,
      data: await readAsDataURL(item.fileBlob),
      tags: item.tags || [],
      lastReadPage: item.lastReadPage || 0,
      lastReadPageRatio: item.lastReadPageRatio || 0,
      lastReadScrollY: item.lastReadScrollY || 0,
      lastReadAt: item.lastReadAt || 0,
      bookmarks: Array.isArray(item.bookmarks) ? item.bookmarks : [],
      fileHash: item.fileHash || '',
      format: item.format || '',
      gpMeta: item.gpMeta || null,
      pageCount: item.pageCount || 0
    });
  }

  return {
    version: APP_VERSION,
    schema: BACKUP_SCHEMA,
    exportedAt: Date.now(),
    scores: exportScores,
    logs,
    plans,
    planLib
  };
}

export function downloadBackup(payload) {
  const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = backupFileName();
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

// Android WebView 不认 <a download> + blob，备份会「提示成功但没有文件」。
// 壳内改走原生 SaveBackup：API 29+ 用 MediaStore 写系统下载目录，
// API 22–28 写公共 Download 目录；网页端仍走浏览器下载。
const getNativeSavePlugin = () => {
  try {
    const cap = window.Capacitor;
    if (!cap) return null;
    if (typeof cap.isNativePlatform === 'function' && !cap.isNativePlatform()) return null;
    if (cap.Plugins && cap.Plugins.SaveBackup) return cap.Plugins.SaveBackup;
    if (typeof cap.nativePromise === 'function') {
      return { save: (opts) => cap.nativePromise('SaveBackup', 'save', opts) };
    }
  } catch (err) {}
  return null;
};

export async function saveBackupFile(payload) {
  const fileName = backupFileName();
  const json = JSON.stringify(payload);
  const plugin = getNativeSavePlugin();

  if (plugin) {
    const result = await plugin.save({ fileName, data: json });
    const savedName = (result && result.fileName) || fileName;
    return {
      native: true,
      fileName: savedName,
      path: (result && result.path) || `Download/GuitarShell/${savedName}`,
      uri: (result && result.uri) || ''
    };
  }

  downloadBackup(payload);
  return {
    native: false,
    fileName,
    path: '浏览器下载目录',
    uri: ''
  };
}

/**
 * 备份载荷校验（唯一口径）：本地「从文件恢复」与云端「覆盖本地」共用这一份。
 * 必须保留 schema / plans / planLib——恢复链路靠 schema 判断是否动本机计划，
 * 下载侧一旦把它们丢掉，云端备份里的计划就再也恢复不回来（R5.1）。
 * @param {object} payload 已 JSON.parse 的备份对象
 * @param {'file'|'cloud'} source 只影响报错文案
 * @returns {object} 原样返回 payload（不裁剪字段）
 */
export function validateBackupPayload(payload, source = 'file') {
  const where = source === 'cloud' ? '云端备份' : '备份文件';
  if (!payload || !Array.isArray(payload.scores)) throw new Error(`${where}格式不正确`);
  if (payload.logs && !Array.isArray(payload.logs)) throw new Error(`${where}的练习记录格式不正确`);
  if (payload.plans && !Array.isArray(payload.plans)) throw new Error(`${where}的练习计划格式不正确`);
  if (payload.planLib && !Array.isArray(payload.planLib)) throw new Error(`${where}的内容库格式不正确`);
  const badScore = payload.scores.find((item) => (
    !item || typeof item.name !== 'string' || typeof item.data !== 'string' || !item.data.startsWith('data:')
  ));
  if (badScore) throw new Error(`存在无效的乐谱数据（${where}）`);
  return payload;
}

export async function parseBackupFile(file) {
  if (!file) throw new Error('没有选择备份文件');
  let payload;
  try {
    payload = JSON.parse(await file.text());
  } catch (err) {
    throw new Error('备份文件不是有效 JSON');
  }
  return validateBackupPayload(payload, 'file');
}

// 备份里的乐谱是 data URI，进库前必须解码；解码失败直接抛错，一条都不写。
// 「覆盖本地」与「合并同步」（R8）共用这一份解码，uid 用 scoreUidOf 兜底：
// 旧备份没有 uid 时按内容派生，保证同一份旧备份在任一台设备上得到同一个 uid。
async function decodeScoreEntries(payload) {
  const scoreRecords = [];
  for (let i = 0; i < payload.scores.length; i++) {
    const item = payload.scores[i];
    let blob;
    try {
      blob = await (await fetch(item.data)).blob();
    } catch (err) {
      throw new Error(`第 ${i + 1} 份乐谱数据无效（${(err && err.message) || '无法解码'}）`);
    }
    scoreRecords.push({
      uid: scoreUidOf(item),
      name: item.name,
      fileBlob: blob,
      createdAt: item.createdAt || Date.now(),
      updatedAt: item.updatedAt || item.createdAt || Date.now(),
      tags: item.tags || [],
      fileHash: item.fileHash || '',
      lastReadPage: item.lastReadPage || 0,
      lastReadPageRatio: item.lastReadPageRatio || 0,
      lastReadScrollY: item.lastReadScrollY || 0,
      lastReadAt: item.lastReadAt || 0,
      bookmarks: Array.isArray(item.bookmarks) ? item.bookmarks : [],
      format: item.format || '',
      gpMeta: item.gpMeta || null,
      pageCount: item.pageCount || 0
    });
  }
  return scoreRecords;
}

export async function restoreBackup(payload) {
  // 先构建：所有乐谱解码成功之后才动库，解码失败直接抛错、本机数据一行不动
  const scoreRecords = await decodeScoreEntries(payload);
  // schema 3 的旧备份不带 plans / planLib：不清本机计划、也不写计划表（避免把用户攒下的计划洗掉）
  const hasPlans = Number(payload.schema) >= 4 && Array.isArray(payload.plans);
  const plans = hasPlans ? payload.plans : [];
  const planLib = hasPlans && Array.isArray(payload.planLib) ? payload.planLib : [];
  // 后替换：清空与写回同一个事务，失败整体回滚（旧实现是 clear / import 两个独立事务，中途失败就丢数据）
  await dbService.replaceAll({
    scores: scoreRecords,
    logs: payload.logs || [],
    plans,
    planLib,
    includePlans: hasPlans
  });
  return {
    scores: scoreRecords.length,
    logs: (payload.logs || []).length,
    plans: plans.length,
    planLib: planLib.length,
    keptLocalPlans: !hasPlans
  };
}

/**
 * R8「合并同步」：把云端备份并进本机，不清库。
 * 只增改、不传播删除——本机有、云端没有的记录原样留着；同键取较新者（口径见 merge-sync.js）。
 * @returns {Promise<{ stats: object, keptLocalPlans: boolean }>}
 */
export async function mergeBackup(payload) {
  const scoreRecords = await decodeScoreEntries(payload);
  const hasPlans = Number(payload.schema) >= 4 && Array.isArray(payload.plans);
  const { stats } = await dbService.mergeAll({
    scores: scoreRecords,
    logs: payload.logs || [],
    plans: hasPlans ? payload.plans : [],
    planLib: hasPlans && Array.isArray(payload.planLib) ? payload.planLib : []
  });
  return { stats, keptLocalPlans: !hasPlans };
}

