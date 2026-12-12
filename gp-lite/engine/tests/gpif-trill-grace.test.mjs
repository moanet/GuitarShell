import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { importGpBytes, parseGpif } from '../proto/gpif.js';
import { buildNoteEvents, materializeEventForTempo } from '../proto/audio-scheduler.js';
import { createToneNote } from '../proto/tone-voices.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

const QUARTER = '<Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm>';
const THIRTY_SECOND = '<Rhythm id="1"><NoteValue>32nd</NoteValue></Rhythm>';

function note(id, string, fret, extra = '') {
  return `<Note id="${id}"><Properties>` +
    `<Property name="String"><String>${string}</String></Property>` +
    `<Property name="Fret"><Fret>${fret}</Fret></Property>` +
    `</Properties>${extra}</Note>`;
}

function scoreXml() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>Trill Grace</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>120 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>40 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves></Track></Tracks>
<MasterBars><MasterBar><Time>4/4</Time><Bars>0</Bars></MasterBar></MasterBars>
<Bars><Bar id="0"><Voices>0</Voices></Bar></Bars>
<Voices><Voice id="0"><Beats>0 1 2 3</Beats></Voice></Voices>
<Beats>
<Beat id="0"><Rhythm ref="0"/><Notes>100</Notes></Beat>
<Beat id="1"><GraceNotes>BeforeBeat</GraceNotes><Rhythm ref="1"/><Notes>101</Notes></Beat>
<Beat id="2"><Rhythm ref="0"/><Notes>102</Notes></Beat>
<Beat id="3"><Rhythm ref="0"/><Notes>103</Notes></Beat>
</Beats>
<Notes>
${note(100, 5, 7, '<Trill>72</Trill>')}
${note(101, 4, 5)}
${note(102, 4, 7)}
${note(103, 3, 4)}
</Notes>
<Rhythms>${QUARTER}${THIRTY_SECOND}</Rhythms></GPIF>`;
}

test('GPIF Trill：读辅助音 MIDI，主音 tick 不变，报告进入映射', () => {
  const { score, report } = parseGpif(scoreXml());
  const items = score.tracks[0].measures[0].items;
  const trillItem = items.find((item) => item.tick === 0);
  assert.equal(trillItem.kind.note.trill.fret, 8);
  assert.equal(trillItem.kind.note.trill.midi, 72);
  assert.equal(trillItem.kind.note.trill.period_ticks, 120);
  assert.deepEqual(trillItem.modifiers.find((modifier) => modifier.trill).trill, trillItem.kind.note.trill);

  const mapped = Object.fromEntries(report.mapped.map((item) => [item.key, item.count]));
  const degraded = Object.fromEntries(report.degraded.map((item) => [item.key, item.count]));
  assert.equal(mapped.trill, 1);
  assert.equal(degraded.trill, undefined);
});

test('GPIF Grace：独立 Beat 不占小节时间，挂到下一真实音前', () => {
  const { score, report } = parseGpif(scoreXml());
  const items = score.tracks[0].measures[0].items;
  const target = items.find((item) => item.tick === 480);
  const following = items.find((item) => item.tick === 960);
  assert.equal(target.kind.note.fret.fret, 7);
  assert.equal(target.modifiers.find((modifier) => modifier.grace).grace.fret, 5);
  assert.equal(target.modifiers.find((modifier) => modifier.grace).grace.lead_ticks, 60);
  assert.equal(following.tick, 960, '装饰音 Beat 不应把后续音向后推 32 分音符');

  const events = buildNoteEvents(score);
  const graceEvent = events.find((event) => event.grace);
  const mainEvent = events.find((event) => !event.grace && event.tick === 480);
  assert.ok(graceEvent);
  assert.equal(graceEvent.tick, 420);
  assert.equal(graceEvent.duration, 60);
  assert.equal(graceEvent.midi, 64);
  assert.equal(mainEvent.tick, 480);

  const mapped = Object.fromEntries(report.mapped.map((item) => [item.key, item.count]));
  const degraded = Object.fromEntries(report.degraded.map((item) => [item.key, item.count]));
  assert.equal(mapped.grace, 1);
  assert.equal(degraded.grace, undefined);
});

test('GPIF Trill：按十六分周期 ×1.25 放慢生成 3 次重拨，长音不被截成普通短音', () => {
  const { score } = parseGpif(scoreXml());
  const events = buildNoteEvents(score);
  const trillEvent = events.find((event) => event.trill);
  const runtime = materializeEventForTempo(trillEvent, 120);
  assert.equal(runtime.durationSeconds, 0.5);
  assert.equal(runtime.trill.midi, 72);
  // 震音周期按 TREMOLO_PERIOD_SCALE（1.25）放慢：0.125 s → 0.15625 s。
  assert.equal(runtime.trill.periodSeconds, 0.15625);
  assert.equal(runtime.trill.changes, 3);
});

test('GPIF Trill / Grace：360 宽谱面画 tr、斜线小音符与本音品数且无 NaN', () => {
  const { score } = parseGpif(scoreXml());
  const svg = renderTabSVG(score, layoutTab(score, { width: 360 }));
  assert.ok(!svg.includes('NaN'));
  assert.equal((svg.match(/class="trill-mark"/g) || []).length, 1);
  assert.equal((svg.match(/class="grace-mark"/g) || []).length, 1);
  assert.equal((svg.match(/class="grace-fret"/g) || []).length, 1);
  assert.match(svg, /class="grace-mark" data-grace-fret="5" data-grace-on-beat="false"/);
  assert.match(svg, /class="grace-fret"[^>]*>5<\/text>/);
});

test('GPIF Grace：OnBeat 同样显示本音品数', () => {
  const { score } = parseGpif(scoreXml().replace('<GraceNotes>BeforeBeat</GraceNotes>', '<GraceNotes>OnBeat</GraceNotes>'));
  const target = score.tracks[0].measures[0].items.find((item) => item.tick === 480);
  const grace = target.modifiers.find((modifier) => modifier.grace).grace;
  assert.equal(grace.on_beat, true);
  assert.equal(grace.lead_ticks, 30);

  const svg = renderTabSVG(score, layoutTab(score, { width: 360 }));
  assert.match(svg, /class="grace-mark" data-grace-fret="5" data-grace-on-beat="true"/);
  assert.match(svg, /class="grace-fret"[^>]*>5<\/text>/);
});

test('GPIF Grace：多个装饰音各自标品数，不合并成一个标记', () => {
  const twoGraceXml = scoreXml()
    .replace('<Beats>0 1 2 3</Beats>', '<Beats>0 1 2 3 4</Beats>')
    .replace(
      '<Beat id="3"><Rhythm ref="0"/><Notes>103</Notes></Beat>',
      '<Beat id="3"><GraceNotes>BeforeBeat</GraceNotes><Rhythm ref="1"/><Notes>104</Notes></Beat>\n<Beat id="4"><Rhythm ref="0"/><Notes>103</Notes></Beat>'
    )
    .replace(note(103, 3, 4), `${note(103, 3, 4)}\n${note(104, 3, 6)}`);
  const { score } = parseGpif(twoGraceXml);
  const svg = renderTabSVG(score, layoutTab(score, { width: 360 }));

  assert.equal((svg.match(/class="grace-mark"/g) || []).length, 2);
  assert.equal((svg.match(/class="grace-fret"/g) || []).length, 2);
  assert.match(svg, /class="grace-mark" data-grace-fret="5"/);
  assert.match(svg, /class="grace-mark" data-grace-fret="6"/);
  assert.match(svg, /class="grace-fret"[^>]*>5<\/text>/);
  assert.match(svg, /class="grace-fret"[^>]*>6<\/text>/);
});

test('GPIF Grace：同弦连续多个装饰音按谱面顺序保留，3-h-5-p-3 显示 3 和 5', () => {
  const xml = scoreXml()
    .replace(
      '<Beat id="1"><GraceNotes>BeforeBeat</GraceNotes><Rhythm ref="1"/><Notes>101</Notes></Beat>\n<Beat id="2"><Rhythm ref="0"/><Notes>102</Notes></Beat>\n<Beat id="3"><Rhythm ref="0"/><Notes>103</Notes></Beat>',
      '<Beat id="1"><GraceNotes>BeforeBeat</GraceNotes><Rhythm ref="1"/><Notes>101</Notes></Beat>\n<Beat id="2"><GraceNotes>BeforeBeat</GraceNotes><Rhythm ref="1"/><Notes>104</Notes></Beat>\n<Beat id="3"><Rhythm ref="0"/><Notes>103</Notes></Beat>'
    )
    .replace(note(101, 4, 5), note(101, 4, 3))
    .replace(note(103, 3, 4), `${note(103, 4, 3)}\n${note(104, 4, 5)}`);
  const { score, report } = parseGpif(xml);
  const target = score.tracks[0].measures[0].items.find((item) => item.tick === 480);
  const grace = target.modifiers.find((modifier) => modifier.grace).grace;
  assert.deepEqual(grace.notes.map((item) => item.fret), [3, 5]);
  assert.equal(report.mapped.find((item) => item.key === 'grace').count, 2);

  const events = buildNoteEvents(score).filter((event) => event.grace);
  assert.equal(events.length, 2);
  assert.deepEqual(events.map((event) => event.tick), [420, 450]);
  assert.deepEqual(events.map((event) => event.fret), [3, 5]);

  const svg = renderTabSVG(score, layoutTab(score, { width: 360 }));
  assert.equal((svg.match(/class="grace-mark"/g) || []).length, 2);
  assert.equal((svg.match(/class="grace-fret"/g) || []).length, 2);
  assert.match(svg, /data-grace-fret="3"[^>]*data-grace-index="0"[^>]*data-grace-count="2"/);
  assert.match(svg, /data-grace-fret="5"[^>]*data-grace-index="1"[^>]*data-grace-count="2"/);
});

test('GPIF Grace：真实一了白了的 3-h-5-p-3 保留两个装饰音', {
  skip: !existsSync('I:/吉他/弹指之间/一了白了/一了白了.gp')
}, async () => {
  const { score } = await importGpBytes(readFileSync('I:/吉他/弹指之间/一了白了/一了白了.gp'));
  const measure = score.tracks[0].measures[2];
  const target = measure.items.find((item) => item.tick === 640 && item.kind?.note?.fret?.fret === 3);
  const grace = target.modifiers.find((modifier) => modifier.grace).grace;
  assert.deepEqual(grace.notes.map((item) => item.fret), [3, 5]);
  assert.equal(grace.notes[0].hopo_origin, true);
  assert.equal(grace.notes[1].hopo_destination, true);
  assert.equal(grace.notes[1].hopo_origin, true);
  const svg = renderTabSVG(score, layoutTab(score, { width: 393, showChordDiagrams: true }));
  assert.equal((svg.match(/class="grace-fret"/g) || []).length, 2);
  assert.match(svg, /data-grace-fret="3"/);
  assert.match(svg, /data-grace-fret="5"/);
  // 连音线必须落在装饰音组上：3-h-5 与 5-p-3 两条短弧，且品数仍标在音符左侧。
  assert.equal((svg.match(/class="grace-slur"/g) || []).length, 2);
  assert.match(svg, /class="grace-slur" data-grace-legato="h"/);
  assert.match(svg, /class="grace-slur" data-grace-legato="p"/);
  assert.match(svg, /class="grace-legato"[^>]*>h<\/text>/);
  assert.match(svg, /class="grace-legato"[^>]*>p<\/text>/);
  assert.match(svg, /data-grace-fret="3"[^>]*data-grace-label-position="left"/);
  assert.match(svg, /data-grace-fret="5"[^>]*data-grace-label-position="left"/);
});

test('GPIF Grace：360 宽为装饰音本音数字留出横向间距', { skip: !existsSync('I:/吉他/吉他谱/白色公路/白色公路.gp') }, async () => {
  const { score } = await importGpBytes(readFileSync('I:/吉他/吉他谱/白色公路/白色公路.gp'));
  const layout = layoutTab(score, { width: 360 });
  const box = layout.systems[0].measures[0];
  const previousX = layout.tickToX(box, 840);
  const targetX = layout.tickToX(box, 960);
  assert.ok(targetX - previousX >= 24, `装饰音目标音前只留了 ${targetX - previousX}px`);
  assert.ok(Math.abs(layout.xToTick(box, targetX) - 960) < 1);

  const svg = renderTabSVG(score, layout);
  assert.equal((svg.match(/class="grace-fret"/g) || []).length, 18);
  assert.ok(!svg.includes('NaN'));
});


test('createToneNote：震音按周期在主音与辅助音之间硬切换', () => {
  const calls = [];
  createToneNote(toneContext(calls), 'tri', {
    at: 0,
    midi: 71,
    seconds: 0.5,
    destination: {},
    trill: { midi: 72, periodSeconds: 0.125, changes: 4 }
  });
  const sets = calls.filter((call) => call.kind === 'set');
  const near = (value, target) => Math.abs(value - target) < 0.5;
  assert.ok(sets.some((call) => Math.abs(call.time - 0.125) < 1e-6 && near(call.value, 523.25)));
  assert.ok(sets.some((call) => Math.abs(call.time - 0.25) < 1e-6 && near(call.value, 493.88)));
  assert.ok(sets.some((call) => Math.abs(call.time - 0.375) < 1e-6 && near(call.value, 523.25)));
});

function toneContext(calls) {
  const param = (name) => ({
    value: 0,
    setValueAtTime(value, time) {
      if (name === 'freq') calls.push({ kind: 'set', value, time });
    },
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime(value, time) {
      if (name === 'freq') calls.push({ kind: 'ramp', value, time });
    },
    cancelScheduledValues() {}
  });
  return {
    currentTime: 0,
    sampleRate: 44100,
    destination: {},
    createGain: () => ({ gain: param('gain'), connect() {} }),
    createOscillator: () => ({
      type: 'sine',
      frequency: param('freq'),
      detune: param('detune'),
      connect() {},
      start() {},
      stop() {},
      addEventListener() {}
    }),
    createBiquadFilter: () => ({
      type: 'lowpass',
      frequency: param('filter'),
      Q: param('q'),
      connect() {}
    })
  };
}
