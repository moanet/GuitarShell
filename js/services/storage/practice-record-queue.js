// GP-lite 手动补记队列：生成页只写 localStorage，主应用负责落库。
import { dbService } from './db.js';

export const PRACTICE_QUEUE_KEY = 'gs-gp-lite-practice-queue-v1';
export const PRACTICE_QUEUE_MAX = 50;

const storageOf = (storage) => {
  if (storage) return storage;
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
};

export function readPracticeQueue(storage) {
  const target = storageOf(storage);
  if (!target) return [];
  try {
    const parsed = JSON.parse(target.getItem(PRACTICE_QUEUE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((item) => item && typeof item === 'object') : [];
  } catch {
    return [];
  }
}

export function writePracticeQueue(queue, storage) {
  const target = storageOf(storage);
  if (!target) return false;
  try {
    target.setItem(PRACTICE_QUEUE_KEY, JSON.stringify(queue.slice(-PRACTICE_QUEUE_MAX)));
    return true;
  } catch {
    return false;
  }
}

const queueIdOf = (record) => String(record?.queueId || `${record?.createdAt || 0}:${record?.name || ''}:${record?.durationSec || 0}`);

let flushChain = Promise.resolve(0);

async function doFlush({ db = dbService, storage } = {}) {
  const queue = readPracticeQueue(storage);
  if (!queue.length) return 0;

  let added = 0;
  const done = new Set();
  for (const item of queue) {
    try {
      const { queueId, ...log } = item;
      await db.addLog(log);
      done.add(queueIdOf(item));
      added += 1;
    } catch (err) {
      console.warn('GP-lite 练习记录落库失败，保留待下次:', err);
    }
  }

  if (!done.size) return 0;
  const latest = readPracticeQueue(storage);
  writePracticeQueue(latest.filter((item) => !done.has(queueIdOf(item))), storage);
  return added;
}

// 启动与 pageshow 可能同时触发；串行化，避免同一条被消费两次。
export function flushPracticeRecordQueue(options = {}) {
  flushChain = flushChain.then(
    () => doFlush(options),
    () => doFlush(options)
  );
  return flushChain;
}
