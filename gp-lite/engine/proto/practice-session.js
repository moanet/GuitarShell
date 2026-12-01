// GP-lite 练习会话：只负责“上次位置 + 练习设置”的纯数据与 localStorage 存取。
// 页面只通过 fingerprint 读写，不把存储细节散到播放 / 渲染代码里。

export const SESSION_KEY = 'gs-gp-lite-session-v1';
export const SESSION_VERSION = 1;
export const SESSION_LIMIT = 50;
export const BPM_MIN = 30;
export const BPM_MAX = 240;
export const CAPO_MAX = 7;

export function hashSource(text) {
  const value = String(text ?? '');
  if (!value) return '';
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 16777619);
    h2 = Math.imul(h2 ^ code, 2246822519);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

export function fingerprintFor(scoreId, text) {
  const hash = hashSource(text);
  if (!hash) return '';
  const id = String(scoreId ?? '').trim();
  return id ? `score:${id}:${hash}` : `text:${hash}`;
}

export function normalizeBarRange(start, end, count, changed = 'end') {
  const total = Math.max(0, Math.floor(Number(count) || 0));
  let from = Math.max(1, Math.floor(Number(start) || 1));
  let to = Math.max(1, Math.floor(Number(end) || from));
  if (total) {
    from = Math.min(total, from);
    to = Math.min(total, to);
  }
  if (from > to) {
    if (changed === 'end') from = to;
    else to = from;
  }
  return { start: from, end: to };
}

export function normalizeLoop(loop, measureCount = 0) {
  if (!loop || typeof loop !== 'object') {
    return { enabled: false, startBar: 1, endBar: 1 };
  }
  const range = normalizeBarRange(loop.startBar, loop.endBar, measureCount, 'end');
  return {
    enabled: Boolean(loop.enabled),
    startBar: range.start,
    endBar: range.end
  };
}

export function normalizeAccel(accel) {
  if (!accel || typeof accel !== 'object') return null;
  const targetBpm = Number(accel.targetBpm);
  if (!Number.isFinite(targetBpm)) return null;
  const step = Number(accel.step);
  const everyLoops = Number(accel.everyLoops);
  return {
    targetBpm: Math.min(BPM_MAX, Math.max(BPM_MIN, targetBpm)),
    step: Math.min(20, Math.max(1, Math.round(Number.isFinite(step) ? step : 5))),
    everyLoops: Math.min(8, Math.max(1, Math.round(Number.isFinite(everyLoops) ? everyLoops : 2)))
  };
}

export function normalizeSession(raw, measureCount = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const tick = Number(raw.tick);
  const scrollTop = Number(raw.scrollTop);
  const bpm = Number(raw.bpm);
  const capo = Number(raw.capo);
  const updatedAt = Number(raw.updatedAt);
  return {
    tick: Number.isFinite(tick) ? Math.max(0, tick) : 0,
    scrollTop: Number.isFinite(scrollTop) ? Math.max(0, scrollTop) : 0,
    bpm: Number.isFinite(bpm) && bpm >= BPM_MIN && bpm <= BPM_MAX ? bpm : 0,
    capo: Number.isFinite(capo) ? Math.max(0, Math.min(CAPO_MAX, Math.round(capo))) : null,
    loop: normalizeLoop(raw.loop, measureCount),
    accel: normalizeAccel(raw.accel),
    updatedAt: Number.isFinite(updatedAt) ? updatedAt : 0
  };
}

export function parseStore(raw) {
  if (!raw) return { version: SESSION_VERSION, sessions: {} };
  let value = raw;
  if (typeof raw === 'string') {
    try { value = JSON.parse(raw); } catch (_) { return { version: SESSION_VERSION, sessions: {} }; }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { version: SESSION_VERSION, sessions: {} };
  }
  const version = Number(value.version);
  if (Number.isFinite(version) && version !== SESSION_VERSION) {
    return { version: SESSION_VERSION, sessions: {} };
  }
  const sessions = value.sessions && typeof value.sessions === 'object' && !Array.isArray(value.sessions)
    ? value.sessions
    : value;
  return { version: SESSION_VERSION, sessions: { ...sessions } };
}

export function pruneSessions(store, limit = SESSION_LIMIT) {
  const entries = Object.entries(store.sessions || {});
  if (entries.length <= limit) return store;
  entries
    .sort((a, b) => (Number(b[1]?.updatedAt) || 0) - (Number(a[1]?.updatedAt) || 0))
    .slice(limit)
    .forEach(([key]) => { delete store.sessions[key]; });
  return store;
}

export function readStore(storage = globalThis.localStorage) {
  try {
    return parseStore(storage?.getItem(SESSION_KEY));
  } catch (_) {
    return { version: SESSION_VERSION, sessions: {} };
  }
}

export function writeStore(storage, store) {
  try {
    pruneSessions(store);
    storage?.setItem(SESSION_KEY, JSON.stringify(store));
    return true;
  } catch (_) {
    return false;
  }
}

export function getSession(storage, fingerprint, measureCount = 0) {
  if (!fingerprint) return null;
  const store = readStore(storage);
  const found = store.sessions[fingerprint];
  if (!found) return null;
  const session = normalizeSession(found, measureCount);
  if (!session) {
    delete store.sessions[fingerprint];
    writeStore(storage, store);
  }
  return session;
}

export function putSession(storage, fingerprint, session, measureCount = 0) {
  if (!fingerprint || !session) return null;
  const store = readStore(storage);
  const normalized = normalizeSession(session, measureCount);
  store.sessions[fingerprint] = normalized;
  writeStore(storage, store);
  return normalized;
}

export function removeSession(storage, fingerprint) {
  if (!fingerprint) return;
  const store = readStore(storage);
  if (!Object.prototype.hasOwnProperty.call(store.sessions, fingerprint)) return;
  delete store.sessions[fingerprint];
  writeStore(storage, store);
}

export function sessionForSave({
  tick = 0,
  scrollTop = 0,
  bpm = 0,
  capo = 0,
  loop = null,
  accel = null,
  measureCount = 0,
  updatedAt = Date.now()
} = {}) {
  return normalizeSession({
    tick,
    scrollTop,
    bpm,
    capo,
    loop,
    accel,
    updatedAt
  }, measureCount);
}
