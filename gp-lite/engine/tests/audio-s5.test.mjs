// S5（`0.3.4`）：A7b 琶音共享尾巴 / A3 Let Ring 自然衰减 / A4 Ghost 弱化。
// 量测基线（世外桃源 / 白色公路 / Never knows tomorrow 三份真实谱面）：
// 琶音 3 处（5–6 音、步长 60 ms），旧口径每音各截 0.5 s，收尾是 0.5–0.8 s 的阶梯；
// let_ring 2 处（70 BPM 下一小节 3.43 s）；ghost 0 处（只能靠 lab 与断言守住口径）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGpif } from '../proto/gpif.js';
import { buildNoteEvents, buildPerformanceEvents, materializeEventForTempo } from '../proto/audio-scheduler.js';
import { createSampledNote, ensureVoiceLibrary } from '../proto/tone-lib.js';

const QUARTER = '<Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm>';
const WHOLE = '<Rhythm id="2"><NoteValue>Whole</NoteValue></Rhythm>';

function note(id, string, fret, extra = '') {
  return `<Note id="${id}"><Properties>` +
    `<Property name="String"><String>${string}</String></Property>` +
    `<Property name="Fret"><Fret>${fret}</Fret></Property>` +
    `${extra}</Properties></Note>`;
}

function scoreXml(notes, beats, { tempo = 90 } = {}) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>S5</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>${tempo} 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>40 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves></Track></Tracks>
<MasterBars><MasterBar><Time>4/4</Time><Bars>0</Bars></MasterBar></MasterBars>
<Bars><Bar id="0"><Voices>0</Voices></Bar></Bars>
<Voices><Voice id="0"><Beats>0 1 2 3</Beats></Voice></Voices>
<Beats>${beats}</Beats>
<Notes>${notes.join('')}</Notes>
<Rhythms>${QUARTER}${WHOLE}</Rhythms></GPIF>`;
}

const EMPTY_BEATS =
  '<Beat id="0"><Rhythm ref="0"/><Notes></Notes></Beat>' +
  '<Beat id="1"><Rhythm ref="0"/><Notes></Notes></Beat>' +
  '<Beat id="2"><Rhythm ref="0"/><Notes></Notes></Beat>' +
  '<Beat id="3"><Rhythm ref="0"/><Notes></Notes></Beat>';

// 全音符琶音会把整个小节占满，后面再跟空拍就触发 measure_overflow，
// 所以琶音用例单独用「一小节只有一个 beat」的谱面。
function oneBeatXml(notes, beat, { tempo = 90 } = {}) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>S5</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>${tempo} 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>40 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves></Track></Tracks>
<MasterBars><MasterBar><Time>4/4</Time><Bars>0</Bars></MasterBar></MasterBars>
<Bars><Bar id="0"><Voices>0</Voices></Bar></Bars>
<Voices><Voice id="0"><Beats>0</Beats></Voice></Voices>
<Beats>${beat}</Beats>
<Notes>${notes.join('')}</Notes>
<Rhythms>${QUARTER}${WHOLE}</Rhythms></GPIF>`;
}

function beatsWith(first) {
  // 第一个 beat 挂技巧标记与全部音，后三个留空，保证同弦没有下一个音干扰。
  return first + EMPTY_BEATS.slice(EMPTY_BEATS.indexOf('<Beat id="1"'));
}

function param(value) {
  return {
    value,
    calls: [],
    setValueAtTime(v, t) { this.calls.push(['set', v, t]); this.value = v; },
    linearRampToValueAtTime(v, t) { this.calls.push(['lin', v, t]); this.value = v; },
    exponentialRampToValueAtTime(v, t) { this.calls.push(['exp', v, t]); this.value = v; },
    setTargetAtTime(v, t, c) { this.calls.push(['target', v, t, c]); },
    cancelScheduledValues(t) { this.calls.push(['cancel', t]); }
  };
}

function fakeContext(sampleRate = 48000) {
  const made = { gains: [], sources: [], filters: [] };
  const ctx = {
    sampleRate,
    currentTime: 0,
    destination: { name: 'destination' },
    made,
    createBuffer(channels, length, rate) {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return { numberOfChannels: channels, length, sampleRate: rate, duration: length / rate, getChannelData: (i) => data[i] };
    },
    createBufferSource() {
      const node = {
        buffer: null,
        loop: false,
        loopStart: 0,
        loopEnd: 0,
        startArgs: null,
        stopArgs: null,
        playbackRate: param(1),
        detune: param(0),
        connect() {},
        start(when, offset) { node.startArgs = [when, offset ?? 0]; },
        stop(when) { node.stopArgs = when; },
        addEventListener() {}
      };
      made.sources.push(node);
      return node;
    },
    createGain() {
      const node = { gain: param(1), connect() {} };
      made.gains.push(node);
      return node;
    },
    createBiquadFilter() {
      const node = { type: '', frequency: param(350), Q: param(1), connect() {} };
      made.filters.push(node);
      return node;
    },
    createOscillator() {
      return { type: 'sine', frequency: param(440), detune: param(0), connect() {}, start() {}, stop() {} };
    }
  };
  return ctx;
}

// ---------------------------------------------------------------------------
// A7b：琶音共享尾巴
// ---------------------------------------------------------------------------

const ARP_NOTES = [note(100, 1, 0), note(101, 2, 0), note(102, 3, 0), note(103, 4, 0), note(104, 5, 2)];
const ARP_BEAT = '<Beat id="0"><Rhythm ref="2"/><Arpeggio>Down</Arpeggio><Notes>100 101 102 103 104</Notes></Beat>';

test('S5-A7b 琶音：五个音收到同一个时刻，不再是各自的 0.5 s 阶梯', () => {
  const { score } = parseGpif(oneBeatXml(ARP_NOTES, ARP_BEAT));
  const events = buildPerformanceEvents(score).filter((event) => event.role === 'note');
  assert.equal(events.length, 5, '五个音都要发声');
  assert.ok(events.every((event) => event.arpeggio), '都要标成琶音');
  const ends = events.map((event) => (event.offsetSeconds || 0) + event.durationSeconds);
  for (const end of ends) {
    assert.ok(Math.abs(end - ends[0]) < 1e-6, '共同尾巴：' + ends.join(' / '));
  }
  // 90 BPM 下一小节是 4 拍 = 2.667 s，同弦没有下一个音，自然时值就是整小节。
  assert.ok(Math.abs(ends[0] - 2.667) < 0.002, '尾巴长度 ' + ends[0]);
  assert.ok(events.every((event) => event.sustain === true), '琶音尾巴要走进延音包络');
  assert.ok(events.every((event) => event.durationSeconds > 0.5), '不能再被 0.5 s 截断');
});

test('S5-A7b 扫弦不回归：brush 仍是 18 ms 步长、0.5 s 封顶', () => {
  const brush = '<Properties><Property name="Brush"><Direction>Down</Direction></Property></Properties>';
  const beat = `<Beat id="0">${brush}<Rhythm ref="0"/><Notes>100 101 102 103 104</Notes></Beat>`;
  const { score } = parseGpif(scoreXml(ARP_NOTES, beatsWith(beat)));
  const events = buildPerformanceEvents(score).filter((event) => event.role === 'note');
  assert.equal(events.length, 5);
  assert.ok(events.every((event) => event.strum && !event.arpeggio));
  assert.ok(events.every((event) => Math.abs(event.durationSeconds - 0.5) < 1e-6), '扫弦仍封顶 0.5 s');
  assert.ok(Math.abs(events[1].offsetSeconds - 0.018) < 1e-6, '扫弦步长仍是 18 ms');
});

test('S5-A7b 循环加速：按 ticks 重算后五个音仍在同一刻收', () => {
  const { score } = parseGpif(oneBeatXml(ARP_NOTES, ARP_BEAT));
  const events = buildPerformanceEvents(score).filter((event) => event.arpeggio);
  const faster = events.map((event) => materializeEventForTempo(event, 180));
  const ends = faster.map((event) => (event.offsetSeconds || 0) + event.durationSeconds);
  for (const end of ends) {
    assert.ok(Math.abs(end - ends[0]) < 1e-6, '两倍速下仍是共同尾巴：' + ends.join(' / '));
  }
  assert.ok(Math.abs(ends[0] - 1.333) < 0.002, '两倍速尾巴应减半：' + ends[0]);
});

// ---------------------------------------------------------------------------
// A3：Let Ring
// ---------------------------------------------------------------------------

test('S5-A3 Let Ring：时长放到小节末并标延音，不再被写成 0.5 s', () => {
  const notes = [note(200, 5, 3, '<Property name="LetRing"></Property>')];
  const beat = '<Beat id="0"><Rhythm ref="0"/><Notes>200</Notes></Beat>';
  const { score } = parseGpif(scoreXml(notes, beatsWith(beat), { tempo: 70 }));
  const event = buildNoteEvents(score).find((entry) => entry.role === 'note');
  assert.equal(event.let_ring, true);
  assert.equal(event.sustain, true, '要走进延音包络，否则还是「平线 + 一刀」');
  // 70 BPM、4/4 小节 = 3.429 s
  assert.ok(Math.abs(event.durationSeconds - 3.429) < 0.005, '时长 ' + event.durationSeconds);
});

// ---------------------------------------------------------------------------
// Tone 层：延音包络与 Ghost 音色
// ---------------------------------------------------------------------------

test('S5-A3 延音包络：指数收到约 20%，收尾段只落到约 5%', () => {
  const ctx = fakeContext();
  const library = ensureVoiceLibrary(ctx, 'acoustic');
  createSampledNote(ctx, library, { at: 0, midi: 45, seconds: 3.4, sustain: true });
  const out = ctx.made.gains[0];
  const expCalls = out.gain.calls.filter((call) => call[0] === 'exp');
  assert.ok(expCalls.length >= 2, '至少要有一条衰减、一条收尾');
  const decay = expCalls[0];
  assert.ok(Math.abs(decay[1] - 0.2) < 1e-6, '衰减终值应为 20%：' + decay[1]);
  const last = expCalls.at(-1);
  assert.ok(Math.abs(last[1] - 0.05) < 1e-6, '收尾只落到 5%，不要砸到 0.0001：' + last[1]);
  assert.ok(last[2] <= 3.4001 && last[2] > 2.5, '收尾落在音符末端：' + last[2]);
});

test('S5-A4 Ghost：1.5 kHz 低通 + 衰减缩到 60% + 电平 0.45', () => {
  const ctx = fakeContext();
  const library = ensureVoiceLibrary(ctx, 'acoustic');
  createSampledNote(ctx, library, { at: 0, midi: 62, seconds: 1.2, level: 0.45, velocity: 0.45, ghost: true });
  const filter = ctx.made.filters.find((node) => node.type === 'lowpass');
  assert.ok(filter, 'Ghost 必须有一级低通');
  assert.equal(filter.frequency.calls[0][1], 1500, '低通 1.5 kHz');
  const source = ctx.made.sources[0];
  assert.ok(Math.abs(source.stopArgs - 0.74) < 1e-6, '衰减 60%：1.2 × 0.6 + 0.02 = 0.74，实际 ' + source.stopArgs);
  const out = ctx.made.gains[0];
  assert.ok(out.gain.calls.some((call) => call[0] === 'set' && Math.abs(call[1] - 0.45) < 1e-6), '电平仍是 0.45');
});

test('S5-A4 正常音不受 Ghost 影响：没有低通、时长不变', () => {
  const ctx = fakeContext();
  const library = ensureVoiceLibrary(ctx, 'acoustic');
  createSampledNote(ctx, library, { at: 0, midi: 62, seconds: 1.2 });
  assert.equal(ctx.made.filters.filter((node) => node.type === 'lowpass').length, 0);
  assert.ok(Math.abs(ctx.made.sources[0].stopArgs - 1.22) < 1e-6, '普通音仍是 1.2 s');
});
