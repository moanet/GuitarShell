// P3-a · 节拍器事件与 lookahead 排程验收断言

import assert from 'node:assert/strict';
import {
  AudioScheduler,
  buildAudioEvents,
  buildClickEvents,
  buildNoteEvents,
  buildPerformanceEvents,
  buildStrumEvents,
  firstEventAtOrAfter,
  midiForNote
} from '../proto/audio-scheduler.js';

let pass = 0;
const fail = [];
function test(name, fn) {
  try { fn(); pass += 1; console.log(`  ok   ${name}`); }
  catch (err) { fail.push(name); console.log(`  FAIL ${name}\n       ${err.message}`); }
}

function makeScore(measures, { denominator = 4 } = {}) {
  return {
    metadata: { time_signature: { numerator: 4, denominator } },
    tracks: [{ measures }]
  };
}

function measures4_4(count) {
  return Array.from({ length: count }, (_, index) => ({
    index,
    start_tick: index * 1920,
    capacity: 1920
  }));
}

function noteItem(tick, string, fret = 0) {
  return { tick, duration: 480, kind: { note: { string, fret: { fret } } } };
}

function strumItem(tick, direction, from, to) {
  return { tick, duration: 480, kind: { strum: { direction, strings: { from, to } } } };
}

test('P3-a：4/4 每拍一个 click，第一拍重音', () => {
  const score = makeScore(measures4_4(2));
  const events = buildClickEvents(score);
  assert.equal(events.length, 8);
  assert.deepEqual(events.map((e) => e.tick), [0, 480, 960, 1440, 1920, 2400, 2880, 3360]);
  assert.deepEqual(events.map((e) => e.accent), [true, false, false, false, true, false, false, false]);
  assert.deepEqual(events.map((e) => e.measureIndex), [0, 0, 0, 0, 1, 1, 1, 1]);
  assert.ok(events.every((e) => e.tick < 3840), '不应在总时长端点补一声');
});

test('P3-a：3/4 与 6/8 的拍长和重音', () => {
  const three = buildClickEvents(makeScore([{ index: 0, start_tick: 0, capacity: 1440 }]));
  assert.equal(three.length, 3);
  assert.deepEqual(three.map((e) => e.tick), [0, 480, 960]);
  assert.deepEqual(three.map((e) => e.accent), [true, false, false]);

  const sixEight = buildClickEvents(makeScore(
    [{ index: 0, start_tick: 0, capacity: 1440 }],
    { denominator: 8 }
  ));
  assert.equal(sixEight.length, 6);
  assert.deepEqual(sixEight.map((e) => e.tick), [0, 240, 480, 720, 960, 1200]);
  assert.equal(sixEight[0].accent, true);
});

test('P3-a：空谱与容量边界', () => {
  assert.deepEqual(buildClickEvents({}), []);
  const score = makeScore([{ index: 0, start_tick: 0, capacity: 480 }]);
  const events = buildClickEvents(score);
  assert.deepEqual(events.map((e) => e.tick), [0]);
});

test('P3-a：窗口排程不越过 lookahead，重复 pump 不重排', () => {
  const ctx = { currentTime: 10 };
  const scheduled = [];
  const sources = [];
  const scheduler = new AudioScheduler({
    context: ctx,
    events: buildClickEvents(makeScore(measures4_4(2))),
    tempo: 240,
    createClick: (at, event) => {
      scheduled.push({ at, tick: event.tick });
      const source = { stopped: false, stop() { this.stopped = true; } };
      sources.push(source);
      return source;
    }
  });

  scheduler.startAt(0, 10);
  assert.deepEqual(scheduled.map((s) => s.tick), [0], '100ms 内只应排第一拍');
  assert.ok(scheduled[0].at >= 10 && scheduled[0].at < 10.01);

  scheduler.pump(10);
  assert.equal(scheduled.length, 1, '重复 pump 不应重复排程');

  ctx.currentTime = 10.251;
  scheduler.pump();
  assert.deepEqual(scheduled.map((s) => s.tick), [0, 480]);
  assert.ok(scheduled[1].at >= 10.25 && scheduled[1].at <= 10.255, `at=${scheduled[1].at}`);
});

test('P3-a：从中途 tick 恢复只排后续拍，停止会取消未发声 source', () => {
  const ctx = { currentTime: 20 };
  const scheduled = [];
  const sources = [];
  const scheduler = new AudioScheduler({
    context: ctx,
    events: buildClickEvents(makeScore(measures4_4(1))),
    tempo: 120,
    createClick: (at, event) => {
      scheduled.push({ at, tick: event.tick });
      const source = { stopped: false, stop() { this.stopped = true; } };
      sources.push(source);
      return source;
    }
  });

  scheduler.startAt(480, 20);
  assert.deepEqual(scheduled.map((s) => s.tick), [480], '不应回头排 tick=0');
  scheduler.stop();
  assert.equal(scheduler.running, false);
  assert.ok(sources.every((s) => s.stopped), '停止时应取消未发声 source');
  scheduler.pump(21);
  assert.equal(scheduled.length, 1, 'stop 后不应继续排程');
});

test('P3 收口：停止优先走 fadeOut，避免硬切产生咔哒', () => {
  const calls = [];
  const scheduler = new AudioScheduler({
    context: { currentTime: 0 },
    events: buildClickEvents(makeScore(measures4_4(1))),
    tempo: 120,
    createClick: () => ({
      fadeOut() { calls.push('fade'); },
      stop() { calls.push('stop'); }
    })
  });

  scheduler.startAt(0, 0);
  scheduler.stop();
  assert.deepEqual(calls, ['fade'], '有 fadeOut 时不应直接 stop');
});

test('P3-a：firstEventAtOrAfter 二分定位', () => {
  const events = buildClickEvents(makeScore(measures4_4(2)));
  assert.equal(firstEventAtOrAfter(events, 0), 0);
  assert.equal(firstEventAtOrAfter(events, 480), 1);
  assert.equal(firstEventAtOrAfter(events, 481), 2);
  assert.equal(firstEventAtOrAfter(events, 99999), events.length);
});

test('P3-b：弦号+品数转 MIDI，保留全局 tick 与时长', () => {
  const score = makeScore(measures4_4(2));
  score.tracks[0].tuning = { strings: [64, 59, 55, 50, 45, 40] };
  score.tracks[0].measures[0].items = [
    { tick: 0, duration: 480, kind: { note: { string: 1, fret: { fret: 0 } } } },
    { tick: 480, duration: 240, kind: { pluck: { string: 6, fret: { fret: 3 } } } },
    { tick: 960, duration: 480, kind: { note: { string: 2, fret: { fret: 12 } } } }
  ];
  score.tracks[0].measures[1].items = [
    { tick: 0, duration: 480, kind: { note: { string: 1, fret: { fret: 5 } } } }
  ];

  const events = buildNoteEvents(score);
  assert.equal(events.length, 4);
  assert.deepEqual(events.map((e) => e.tick), [0, 480, 960, 1920]);
  assert.deepEqual(events.map((e) => e.midi), [64, 43, 71, 69]);
  assert.ok(events.every((e) => e.role === 'note'));

  assert.equal(midiForNote(1, 0), 64);
  assert.equal(midiForNote(6, 3), 43);
  assert.equal(midiForNote(1, null), null);
  assert.equal(midiForNote(7, 0), null);
  assert.equal(midiForNote(1, 25), null);
});

test('P3-b：x、闷音、裸拨弦和不支持的事件不发声；泛音按普通品发声', () => {
  const score = makeScore(measures4_4(1));
  score.tracks[0].measures[0].items = [
    { tick: 0, duration: 480, kind: { pluck: { string: 1, fret: null } } },
    { tick: 0, duration: 480, kind: { note: { string: 1, fret: { muted: {} } } } },
    { tick: 0, duration: 480, kind: { note: { string: 1, fret: { unknown: {} } } } },
    { tick: 0, duration: 480, kind: { note: { string: 1, fret: { harmonic: 12 } } } },
    { tick: 0, duration: 480, kind: { note: { string: 7, fret: { fret: 0 } } } },
    { tick: 0, duration: 480, kind: { note: { string: 1, fret: { fret: 25 } } } },
    { tick: 0, duration: 480, kind: { rest: {} } },
    { tick: 0, duration: 480, kind: { strum: { direction: 'Down', strings: { from: 6, to: 1 } } } }
  ];
  const events = buildNoteEvents(score);
  assert.equal(events.length, 1);
  assert.equal(events[0].fret, 12);
  assert.equal(events[0].harmonic, true);
});

test('P3-b：click 与单音按 tick 合并，同 tick 先 click 再 note', () => {
  const score = makeScore(measures4_4(1));
  score.tracks[0].measures[0].items = [
    { tick: 0, duration: 480, kind: { note: { string: 1, fret: { fret: 0 } } } },
    { tick: 480, duration: 480, kind: { note: { string: 2, fret: { fret: 0 } } } }
  ];
  const events = buildAudioEvents(score, { click: true, notes: true });
  assert.deepEqual(events.map((e) => `${e.tick}:${e.role}`), [
    '0:click', '0:note', '480:click', '480:note', '960:click', '1440:click'
  ]);
  assert.deepEqual(buildAudioEvents(score, { click: true, notes: false }).map((e) => e.role), [
    'click', 'click', 'click', 'click'
  ]);
  assert.deepEqual(buildAudioEvents(score, { click: false, notes: true }).map((e) => e.role), [
    'note', 'note'
  ]);
});

test('P3-b：调度器按 role 分派 createClick / createNote', () => {
  const ctx = { currentTime: 10 };
  const scheduled = [];
  const events = [
    { tick: 0, role: 'click', accent: true },
    { tick: 480, role: 'note', midi: 64 }
  ];
  const scheduler = new AudioScheduler({
    context: ctx,
    events,
    tempo: 240,
    scheduleAheadMs: 600,
    createClick: (at, event) => {
      scheduled.push({ at, role: 'click', tick: event.tick });
      return { stopped: false, stop() { this.stopped = true; } };
    },
    createNote: (at, event) => {
      scheduled.push({ at, role: 'note', tick: event.tick, midi: event.midi });
      return { stopped: false, stop() { this.stopped = true; } };
    }
  });

  scheduler.startAt(0, 10);
  assert.deepEqual(scheduled.map((s) => `${s.tick}:${s.role}`), ['0:click', '480:note']);
  assert.equal(scheduled[1].midi, 64);
  assert.ok(scheduled[1].at > scheduled[0].at);
});

test('P3-c：下扫按低弦到高弦展开，原始 note 不重复发声', () => {
  const score = makeScore(measures4_4(1));
  score.tracks[0].measures[0].items = [
    noteItem(0, 3),
    noteItem(0, 2),
    noteItem(0, 1),
    strumItem(0, 'Down', 3, 1)
  ];

  assert.equal(buildNoteEvents(score).length, 3, '原始 note 仍然存在');
  const events = buildPerformanceEvents(score);
  assert.equal(events.length, 3, '被扫弦覆盖的 note 不应再重复');
  assert.deepEqual(events.map((e) => e.string), [3, 2, 1]);
  assert.deepEqual(events.map((e) => e.offsetSeconds), [0, 0.012, 0.024]);
  assert.ok(events.every((e) => e.strum === true && e.role === 'note'));
});

test('P3-c：上扫按高弦到低弦展开，范围外 note 保留', () => {
  const score = makeScore(measures4_4(1));
  score.tracks[0].measures[0].items = [
    noteItem(0, 1),
    noteItem(0, 2),
    noteItem(0, 3),
    noteItem(0, 6),
    strumItem(0, 'Up', 1, 3)
  ];

  const events = buildPerformanceEvents(score);
  assert.deepEqual(events.map((e) => e.string), [1, 6, 2, 3]);
  assert.deepEqual(events.map((e) => e.offsetSeconds), [0, undefined, 0.012, 0.024]);
  assert.equal(events[1].strum, undefined, '范围外的 6 弦仍是普通单音');
});

test('P3-c：没有实际发声弦的扫弦不生成事件；调度器计入 offset', () => {
  const empty = makeScore(measures4_4(1));
  empty.tracks[0].measures[0].items = [strumItem(0, 'Down', 6, 1)];
  assert.deepEqual(buildStrumEvents(empty), []);
  assert.deepEqual(buildPerformanceEvents(empty), []);

  const ctx = { currentTime: 10 };
  const scheduled = [];
  const scheduler = new AudioScheduler({
    context: ctx,
    events: [{ tick: 0, role: 'note', midi: 64, offsetSeconds: 0.024 }],
    tempo: 120,
    scheduleAheadMs: 100,
    createNote: (at, event) => {
      scheduled.push({ at, offset: event.offsetSeconds });
      return { stop() {} };
    }
  });
  scheduler.startAt(0, 10);
  assert.equal(scheduled.length, 1);
  assert.ok(Math.abs(scheduled[0].at - 10.024) < 1e-6, `at=${scheduled[0].at}`);
});

console.log(`\nP3：${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
