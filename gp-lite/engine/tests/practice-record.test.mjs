// 0.2.x D：GP-lite 手动补记的计时、记录归一化与待同步队列。
import assert from 'node:assert/strict';
import {
  PRACTICE_MIN_SECONDS,
  PRACTICE_QUEUE_KEY,
  PRACTICE_QUEUE_MAX,
  buildPracticeRecord,
  createPracticeTimer,
  queuePracticeRecord,
  readPracticeQueue
} from '../proto/practice-record.js';
import {
  flushPracticeRecordQueue,
  readPracticeQueue as readAppQueue
} from '../../../js/services/storage/practice-record-queue.js';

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

console.log('0.2.x · practice record');

test('计时器只累计播放区间，暂停与重置不串', () => {
  let now = 1000;
  const timer = createPracticeTimer({ now: () => now });
  assert.equal(timer.elapsedMs(), 0);
  timer.setPlaying(true);
  now += 12_500;
  assert.equal(timer.elapsedMs(), 12_500);
  timer.setPlaying(false);
  now += 30_000;
  assert.equal(timer.elapsedMs(), 12_500);
  timer.setPlaying(true);
  now += 2_500;
  assert.equal(timer.elapsedMs(), 15_000);
  timer.reset();
  assert.equal(timer.elapsedMs(), 0);
  assert.equal(timer.isRunning(), false);
});

test('重复 setPlaying 不重复计时', () => {
  let now = 0;
  const timer = createPracticeTimer({ now: () => now });
  timer.setPlaying(true);
  timer.setPlaying(true);
  now = 5_000;
  timer.setPlaying(false);
  assert.equal(timer.elapsedMs(), 5_000);
});

test('记录名去扩展名，时长、分钟、BPM 取最大且 auto=false', () => {
  const record = buildPracticeRecord({
    durationSec: 312,
    scoreName: '八小节弹唱骨架.gtm',
    bpmStart: 84,
    bpmEnd: 94,
    bpm: 100,
    scoreId: 'score-1',
    createdAt: 123
  });
  assert.equal(record.name, 'GP-lite · 八小节弹唱骨架');
  assert.equal(record.source, 'gp-lite');
  assert.equal(record.mode, 'practice');
  assert.equal(record.auto, false);
  assert.equal(record.durationSec, 312);
  assert.equal(record.minutes, 5);
  assert.equal(record.bpmStart, 84);
  assert.equal(record.bpmEnd, 94);
  assert.equal(record.bpm, 100);
  assert.equal(record.scoreId, 'score-1');
  assert.equal(record.createdAt, 123);
});

test('记录门槛为 60 秒，空曲名回退未命名', () => {
  assert.equal(PRACTICE_MIN_SECONDS, 60);
  const record = buildPracticeRecord({ durationSec: 1, bpmStart: 80 });
  assert.equal(record.name, 'GP-lite · 未命名');
  assert.equal(record.minutes, 1);
  assert.equal(record.bpmEnd, null);
});

test('队列可读写，超过上限保留最新记录', () => {
  const storage = memoryStorage();
  assert.deepEqual(readPracticeQueue(storage), []);
  for (let i = 0; i < PRACTICE_QUEUE_MAX + 3; i += 1) {
    queuePracticeRecord(buildPracticeRecord({ durationSec: 60 + i, scoreName: `曲目-${i}.gtm` }), storage);
  }
  const queue = readPracticeQueue(storage);
  assert.equal(queue.length, PRACTICE_QUEUE_MAX);
  assert.equal(queue[0].name, 'GP-lite · 曲目-3');
  assert.equal(queue.at(-1).name, `GP-lite · 曲目-${PRACTICE_QUEUE_MAX + 2}`);
  assert.ok(storage.getItem(PRACTICE_QUEUE_KEY));
});

test('损坏队列按空处理，不影响继续写入', () => {
  const storage = memoryStorage({ [PRACTICE_QUEUE_KEY]: '{bad' });
  assert.deepEqual(readPracticeQueue(storage), []);
  queuePracticeRecord(buildPracticeRecord({ durationSec: 60, scoreName: 'a.gtm' }), storage);
  assert.equal(readPracticeQueue(storage).length, 1);
});

test('主应用消费：逐条落库并移除，保留补记 createdAt', async () => {
  const storage = memoryStorage();
  const captured = [];
  const db = {
    addLog: async (log) => { captured.push(log); return 1; }
  };
  queuePracticeRecord(buildPracticeRecord({ durationSec: 61, scoreName: 'a.gtm', createdAt: 777 }), storage);
  queuePracticeRecord(buildPracticeRecord({ durationSec: 62, scoreName: 'b.gtm', createdAt: 888 }), storage);

  const added = await flushPracticeRecordQueue({ db, storage });
  assert.equal(added, 2);
  assert.equal(captured.length, 2);
  assert.equal(captured[0].createdAt, 777);
  assert.equal(captured[0].queueId, undefined);
  assert.equal(readAppQueue(storage).length, 0);
});

test('落库失败保留原记录，下次可重试', async () => {
  const storage = memoryStorage();
  const db = { addLog: async () => { throw new Error('offline'); } };
  queuePracticeRecord(buildPracticeRecord({ durationSec: 61, scoreName: 'a.gtm' }), storage);
  const added = await flushPracticeRecordQueue({ db, storage });
  assert.equal(added, 0);
  assert.equal(readAppQueue(storage).length, 1);
});

test('并发消费不重复写同一条', async () => {
  const storage = memoryStorage();
  let calls = 0;
  const db = {
    addLog: async () => {
      calls += 1;
      await new Promise((resolve) => setTimeout(resolve, 10));
      return 1;
    }
  };
  queuePracticeRecord(buildPracticeRecord({ durationSec: 61, scoreName: 'a.gtm' }), storage);
  const [first, second] = await Promise.all([
    flushPracticeRecordQueue({ db, storage }),
    flushPracticeRecordQueue({ db, storage })
  ]);
  assert.equal(calls, 1);
  assert.equal(first + second, 1);
  assert.equal(readAppQueue(storage).length, 0);
});

await Promise.all(pending);
console.log(`\n0.2.x practice record: ${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
