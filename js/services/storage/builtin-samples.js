// ==========================================
// js/services/storage/builtin-samples.js
// 首次空库启动时注入内置示例谱。
//
// 约束：
//   - 只在首次启动且书架为空时播种；已有乐谱用户升级时不塞入。
//   - 删除示例后不再自动补；清空 App 数据 / 重装后才重新出现。
//   - 用 fileHash 去重，播种中断后下次启动可继续补齐。
//   - 任一步失败不阻塞启动；标记保持 seeding，下次重试。
// ==========================================

import { dbService } from './db.js';
import { hashBlob } from '../score/file-hash.js';
import { SCORE_FORMAT } from '../score/score-format.js';

export const BUILTIN_SAMPLES_SEED_KEY = 'gs-builtin-samples-seeded';
const SEED_DONE = 'done';
const SEEDING = 'seeding';
const SAMPLE_TAG = '示例';

// 顺序即书架期望顺序：播种时倒序写入，getAllScores 按 createdAt 倒序展示。
export const BUILTIN_SAMPLES = Object.freeze([
  {
    name: '示例-八小节弹唱骨架.gtm',
    file: '示例-八小节弹唱骨架.gtm',
    mime: 'text/plain;charset=utf-8',
    format: SCORE_FORMAT.TEXT,
    pageCount: 0
  },
  {
    name: '示例-晨练和弦.cho',
    file: '示例-晨练和弦.cho',
    mime: 'text/plain;charset=utf-8',
    format: SCORE_FORMAT.TEXT,
    pageCount: 0
  },
  {
    name: '示例-小星星.txt',
    file: '示例-小星星.txt',
    mime: 'text/plain;charset=utf-8',
    format: SCORE_FORMAT.TEXT,
    pageCount: 0
  },
  {
    name: '示例-两页和弦图.pdf',
    file: '示例-两页和弦图.pdf',
    mime: 'application/pdf',
    format: SCORE_FORMAT.PDF,
    pageCount: 2
  },
  {
    name: '示例-单页和弦图.png',
    file: '示例-单页和弦图.png',
    mime: 'image/png',
    format: SCORE_FORMAT.IMAGE,
    pageCount: 1
  }
]);

const SAMPLE_BASE = new URL('../../../samples/builtin/', import.meta.url);

function readSeedState() {
  try {
    return localStorage.getItem(BUILTIN_SAMPLES_SEED_KEY) || '';
  } catch (err) {
    return '';
  }
}

function writeSeedState(value) {
  try {
    if (value) localStorage.setItem(BUILTIN_SAMPLES_SEED_KEY, value);
    else localStorage.removeItem(BUILTIN_SAMPLES_SEED_KEY);
  } catch (err) {
    // 隐私模式 / 存储被禁用时只影响去重标记，不能阻断启动
  }
}

// “清空本机数据”后允许下次启动重新播种；普通删除单份示例不调用。
export function clearBuiltinSamplesSeed() {
  writeSeedState('');
}

async function fetchSample(sample) {
  const url = new URL(sample.file, SAMPLE_BASE);
  const response = await fetch(url.href);
  if (!response.ok) throw new Error(`读取示例失败：${sample.name}`);
  const blob = await response.blob();
  return new File([blob], sample.name, { type: sample.mime, lastModified: 0 });
}

/**
 * 首次空库播种。调用方需保证在 resolveInitialTab 之前执行。
 * @returns {Promise<{added: number, skipped: string}>}
 */
export async function seedBuiltinSamples() {
  const state = readSeedState();
  if (state === SEED_DONE) return { added: 0, skipped: 'done' };

  const count = await dbService.getScoreCount();
  // 已有乐谱的老用户升级：不打乱书架，直接记完成。
  if (count > 0 && state !== SEEDING) {
    writeSeedState(SEED_DONE);
    return { added: 0, skipped: 'not-empty' };
  }

  writeSeedState(SEEDING);
  const existing = await dbService.getAllScores();
  const hashes = new Set(existing.map((score) => score.fileHash).filter(Boolean));
  const names = new Set(existing.map((score) => score.name).filter(Boolean));
  let added = 0;

  // 倒序写入，让最终书架顺序与 BUILTIN_SAMPLES 一致。
  for (const sample of [...BUILTIN_SAMPLES].reverse()) {
    if (names.has(sample.name)) continue;
    const file = await fetchSample(sample);
    const fileHash = await hashBlob(file);
    if (hashes.has(fileHash)) continue;

    await dbService.addScore(sample.name, file, {
      tags: [SAMPLE_TAG],
      fileHash,
      format: sample.format,
      pageCount: sample.pageCount
    });
    hashes.add(fileHash);
    names.add(sample.name);
    added++;
  }

  writeSeedState(SEED_DONE);
  return { added, skipped: '' };
}
