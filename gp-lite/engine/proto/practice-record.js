// GP-lite 手动补记练习：只累计实际播放时长，生成待同步记录。
// 生成页不直接写 IndexedDB，统一由主应用消费队列后落库。

export const PRACTICE_QUEUE_KEY = 'gs-gp-lite-practice-queue-v1';
export const PRACTICE_QUEUE_MAX = 50;
export const PRACTICE_MIN_SECONDS = 60;

export function createPracticeTimer(env = {}) {
  const now = env.now || (() => Date.now());
  let accumulatedMs = 0;
  let runningSince = null;
  let running = false;

  function setPlaying(next) {
    const playing = !!next;
    if (playing === running) return;
    const at = now();
    if (playing) {
      runningSince = at;
    } else if (runningSince != null) {
      accumulatedMs += Math.max(0, at - runningSince);
      runningSince = null;
    }
    running = playing;
  }

  function elapsedMs() {
    return accumulatedMs + (running && runningSince != null ? Math.max(0, now() - runningSince) : 0);
  }

  function reset() {
    accumulatedMs = 0;
    runningSince = null;
    running = false;
  }

  return { setPlaying, elapsedMs, reset, isRunning: () => running };
}

const bpmValue = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
};

const scoreTitle = (name) => {
  const text = String(name || '').trim();
  if (!text) return '未命名';
  return text.replace(/\.[^.]+$/, '') || text;
};

export function buildPracticeRecord(input = {}) {
  const durationSec = Math.max(0, Math.round(Number(input.durationSec) || 0));
  const bpmStart = bpmValue(input.bpmStart);
  const bpmEnd = bpmValue(input.bpmEnd);
  const bpmMax = bpmValue(input.bpm);
  const bpm = [bpmStart, bpmEnd, bpmMax].filter((n) => n != null).sort((a, b) => b - a)[0] ?? null;
  const scoreName = String(input.scoreName || input.name || '').trim();
  const title = scoreTitle(scoreName);
  return {
    queueId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: `GP-lite · ${title}`,
    source: 'gp-lite',
    mode: 'practice',
    auto: false,
    minutes: Math.max(1, Math.round(durationSec / 60)),
    durationSec,
    bpm,
    bpmStart,
    bpmEnd,
    scoreId: String(input.scoreId || ''),
    scoreName,
    createdAt: Number(input.createdAt) || Date.now()
  };
}

export function readPracticeQueue(storage) {
  const target = storage || (() => {
    try { return globalThis.localStorage; } catch { return null; }
  })();
  if (!target) return [];
  try {
    const parsed = JSON.parse(target.getItem(PRACTICE_QUEUE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((item) => item && typeof item === 'object') : [];
  } catch {
    return [];
  }
}

export function queuePracticeRecord(record, storage) {
  const target = storage || (() => {
    try { return globalThis.localStorage; } catch { return null; }
  })();
  if (!target) throw new Error('localStorage 不可用');
  const queue = readPracticeQueue(target);
  queue.push(record);
  while (queue.length > PRACTICE_QUEUE_MAX) queue.shift();
  target.setItem(PRACTICE_QUEUE_KEY, JSON.stringify(queue));
  return { queued: true, count: queue.length };
}
