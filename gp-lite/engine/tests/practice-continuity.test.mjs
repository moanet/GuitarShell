// 0.2.x 练习连续性：会话存储、点小节范围、加速阶梯、循环边界变速。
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
import {
  nextLoopBar,
  normalizeAccelForStart,
  accelTargetOnEnable,
  accelBpmAfterPass,
  shouldAdvanceAccel
} from '../proto/practice-loop.js';
import { AudioScheduler } from '../proto/audio-scheduler.js';
import { createPracticeWakeLock } from '../proto/practice-wakelock.js';
import { parse } from '../proto/parser.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

let pass = 0;
const fail = [];
const pending = [];
function test(name, fn) {
  try {
    const result = fn();
    if (result && typeof result.then === 'function') {
      pending.push(result.then(() => {
        pass += 1;
        console.log(`  ok   ${name}`);
      }).catch((err) => {
        fail.push(name);
        console.log(`  FAIL ${name}\n       ${err.message}`);
      }));
      return;
    }
    pass += 1;
    console.log(`  ok   ${name}`);
  } catch (err) { fail.push(name); console.log(`  FAIL ${name}\n       ${err.message}`); }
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

test('点小节：第一次单节，第二次成范围，第三次重新单节', () => {
  let result = nextLoopBar({ anchorBar: null, pickedBar: 3 });
  assert.deepEqual({ start: result.start, end: result.end, anchor: result.anchor }, { start: 3, end: 3, anchor: 3 });
  result = nextLoopBar({ anchorBar: result.anchor, pickedBar: 5 });
  assert.deepEqual({ start: result.start, end: result.end, anchor: result.anchor }, { start: 3, end: 5, anchor: null });
  result = nextLoopBar({ anchorBar: result.anchor, pickedBar: 8 });
  assert.deepEqual({ start: result.start, end: result.end, anchor: result.anchor }, { start: 8, end: 8, anchor: 8 });
});

test('加速阶梯 80→100、+5、每 2 遍', () => {
  const sequence = [];
  for (let passIndex = 0; passIndex < 9; passIndex += 1) {
    sequence.push(accelBpmAfterPass({
      startBpm: 80,
      targetBpm: 100,
      step: 5,
      everyLoops: 2,
      passes: passIndex
    }));
  }
  assert.deepEqual(sequence, [80, 80, 85, 85, 90, 90, 95, 95, 100]);
  assert.equal(shouldAdvanceAccel({ passes: 2, everyLoops: 2 }), true);
  assert.equal(shouldAdvanceAccel({ passes: 3, everyLoops: 2 }), false);
});

test('目标不高于起点时，默认目标被抬到可加速区间', () => {
  const config = normalizeAccelForStart({ targetBpm: 70, step: 5, everyLoops: 2 }, 80);
  assert.equal(config.targetBpm, 81);
  assert.equal(normalizeAccelForStart({ targetBpm: 200 }, 240).targetBpm, 240);
});

test('到达目标后读取配置不把目标再抬高', () => {
  const config = normalizeAccelForStart({ targetBpm: 100, step: 5, everyLoops: 1 }, 100, { strict: false });
  assert.equal(config.targetBpm, 100);
  assert.equal(normalizeAccelForStart({ targetBpm: 99, step: 5, everyLoops: 1 }, 100, { strict: false }).targetBpm, 100);
});

test('重开循环保留原目标，主动开启加速才抬到当前 +10', () => {
  assert.equal(accelTargetOnEnable(100, 100), 110);
  assert.equal(accelTargetOnEnable(100, 90), 100);
  assert.equal(accelTargetOnEnable('', 100), 110);
  assert.equal(accelTargetOnEnable(240, 240), 240);
});

test('循环边界变速：本遍用旧 tempo，下一遍起用新 tempo', () => {
  const ctx = { currentTime: 0 };
  const scheduled = [];
  const boundaries = [];
  const scheduler = new AudioScheduler({
    context: ctx,
    events: [{ tick: 0, role: 'click' }],
    tempo: 240,
    scheduleAheadMs: 0,
    loop: { startTick: 0, endTick: 480 },
    createClick: (at) => {
      scheduled.push(at);
      return { stop() {} };
    },
    onLoopBoundary: (info) => boundaries.push(info)
  });
  scheduler.startAt(0, 0);
  scheduler.setTempoForNextLoop(120);
  scheduler.pump(0.25);
  assert.equal(boundaries.length, 1);
  assert.equal(boundaries[0].at, 0.25);
  assert.equal(scheduler.tempo, 120);
  assert.equal(scheduled.length, 2);
  assert.ok(Math.abs(scheduled[0] - 0.003) < 1e-9, `first=${scheduled[0]}`);
  assert.ok(Math.abs(scheduled[1] - 0.253) < 1e-9, `second=${scheduled[1]}`);
  scheduler.stop();
});

test('SVG 循环高亮只在传入 loopRange 时出现，默认绘制不变', () => {
  const src = `# syntax=tab
# time=4/4

e|0---|---|
B|----|----|
G|----|----|
D|----|----|
A|----|----|
E|----|----|`;
  const parsed = parse(src);
  const layout = layoutTab(parsed.score, { width: 720 });
  const plain = renderTabSVG(parsed.score, layout, {});
  const highlighted = renderTabSVG(parsed.score, layout, { loopRange: { start: 2, end: 2 } });
  assert.equal((plain.match(/class="loop-highlight"/g) || []).length, 0);
  assert.equal((highlighted.match(/class="loop-highlight"/g) || []).length, 1);
  assert.ok(highlighted.includes('data-loop-highlight="2"'));
});

function fakeWakeEnv({ native = false } = {}) {
  const listeners = new Map();
  const calls = { request: 0, release: 0, enable: 0, disable: 0 };
  const doc = {
    visibilityState: 'visible',
    addEventListener: (type, fn) => listeners.set(`doc:${type}`, fn)
  };
  const nav = {
    wakeLock: {
      request: async () => {
        calls.request += 1;
        return {
          addEventListener: () => {},
          release: async () => { calls.release += 1; }
        };
      }
    }
  };
  let win = {
    document: doc,
    navigator: nav,
    addEventListener: (type, fn) => listeners.set(`win:${type}`, fn)
  };
  if (native) {
    win = {
      ...win,
      Capacitor: {
        isNativePlatform: () => true,
        nativePromise: async (plugin, method) => {
          assert.equal(plugin, 'KeepAwake');
          if (method === 'enable') calls.enable += 1;
          if (method === 'disable') calls.disable += 1;
        }
      }
    };
  }
  return {
    calls,
    doc,
    controller: createPracticeWakeLock({ window: win, document: doc, navigator: native ? null : nav }),
    dispatch: (type) => {
      const fn = listeners.get(`win:${type}`) || listeners.get(`doc:${type}`);
      if (fn) fn({ persisted: false });
    }
  };
}

console.log('\n0.2.x · practice wake lock');

test('练习页可见时申请常亮，隐藏释放，回前台重新申请，退出释放', async () => {
  const env = fakeWakeEnv();
  const state = env.controller.state();
  assert.equal(state.supported, true);

  await env.controller.start();
  assert.equal(env.controller.active, true);
  assert.equal(env.controller.mode, 'web');
  assert.equal(env.calls.request, 1);

  env.doc.visibilityState = 'hidden';
  env.dispatch('visibilitychange');
  await env.controller.start();
  assert.equal(env.controller.active, false);
  assert.equal(env.calls.release, 1);

  env.doc.visibilityState = 'visible';
  env.dispatch('visibilitychange');
  await env.controller.start();
  assert.equal(env.controller.active, true);
  assert.equal(env.calls.request, 2);

  env.dispatch('pagehide');
  await env.controller.stop();
  assert.equal(env.controller.active, false);
  assert.equal(env.calls.release, 2);
});

test('原生壳优先 KeepAwake，退出时 disable', async () => {
  const env = fakeWakeEnv({ native: true });
  await env.controller.start();
  assert.equal(env.controller.mode, 'native');
  assert.equal(env.calls.enable, 1);
  assert.equal(env.calls.request, 0);

  await env.controller.stop();
  assert.equal(env.controller.active, false);
  assert.equal(env.calls.disable, 1);
});

await Promise.all(pending);
console.log(`\n0.2.x: ${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
