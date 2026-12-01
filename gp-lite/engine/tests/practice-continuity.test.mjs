// 0.2.x 练习连续性：会话存储与指纹。
import assert from 'node:assert/strict';
import {
  SESSION_KEY,
  fingerprintFor,
  normalizeBarRange,
  normalizeSession,
  parseStore,
  pruneSessions,
  putSession,
  getSession,
  sessionForSave
} from '../proto/practice-session.js';
let pass = 0;
const fail = [];
function test(name, fn) {
  try { fn(); pass += 1; console.log(`  ok   ${name}`); }
  catch (err) { fail.push(name); console.log(`  FAIL ${name}\n       ${err.message}`); }
}

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
    dump: () => map
  };
}

console.log('0.2.x · practice continuity');

test('指纹区分曲目与内容，同名不同内容不串', () => {
  const a = fingerprintFor('score-1', 'same');
  const b = fingerprintFor('score-1', 'same');
  const c = fingerprintFor('score-1', 'changed');
  const d = fingerprintFor('score-2', 'same');
  assert.equal(a, b);
  assert.notEqual(a, c);
  assert.notEqual(a, d);
  assert.ok(fingerprintFor('', 'abc').startsWith('text:'));
  assert.equal(fingerprintFor('', ''), '');
});

test('小节范围夹取：越界回边界，反向按改动端收口', () => {
  assert.deepEqual(normalizeBarRange(3, 5, 8, 'end'), { start: 3, end: 5 });
  assert.deepEqual(normalizeBarRange(9, 12, 8, 'end'), { start: 8, end: 8 });
  assert.deepEqual(normalizeBarRange(6, 2, 8, 'end'), { start: 2, end: 2 });
  assert.deepEqual(normalizeBarRange(6, 2, 8, 'start'), { start: 6, end: 6 });
});

test('会话按指纹存取，loop / accel / bpm 保留', () => {
  const storage = memoryStorage();
  const fp = fingerprintFor('s1', 'source');
  const saved = putSession(storage, fp, sessionForSave({
    tick: 1920,
    scrollTop: 640,
    bpm: 96,
    capo: 3,
    loop: { enabled: true, startBar: 2, endBar: 5 },
    accel: { targetBpm: 120, step: 5, everyLoops: 2 },
    measureCount: 8,
    updatedAt: 10
  }), 8);
  assert.equal(saved.tick, 1920);
  const loaded = getSession(storage, fp, 8);
  assert.deepEqual(loaded.loop, { enabled: true, startBar: 2, endBar: 5 });
  assert.deepEqual(loaded.accel, { targetBpm: 120, step: 5, everyLoops: 2 });
  assert.equal(loaded.bpm, 96);
  assert.equal(loaded.capo, 3);
  assert.ok(storage.getItem(SESSION_KEY));
});

test('会话缺 capo 时保留 null，让页面回退全局 capo', () => {
  const session = normalizeSession({ tick: 10, bpm: 80, updatedAt: 1 }, 4);
  assert.equal(session.capo, null);
});

test('存储最多 50 条，淘汰最旧', () => {
  const store = { version: 1, sessions: {} };
  for (let i = 0; i < 55; i += 1) {
    store.sessions[`k${i}`] = { tick: 0, updatedAt: i };
  }
  pruneSessions(store, 50);
  assert.equal(Object.keys(store.sessions).length, 50);
  assert.equal(store.sessions.k0, undefined);
  assert.ok(store.sessions.k54);
});

test('旧版本存储不被误读', () => {
  const parsed = parseStore(JSON.stringify({ version: 2, sessions: { a: { tick: 1 } } }));
  assert.deepEqual(parsed.sessions, {});
});

console.log(`\n0.2.x: ${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
