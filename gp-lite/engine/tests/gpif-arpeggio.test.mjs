import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGpif } from '../proto/gpif.js';
import { AudioScheduler, buildAudioEvents, buildPerformanceEvents } from '../proto/audio-scheduler.js';
import { buildPlayPlan } from '../proto/play-plan.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

function property(name, inner) {
  return `<Property name="${name}">${inner}</Property>`;
}

function note(id, string, fretValue) {
  return `<Note id="${id}"><Properties>` +
    property('String', `<String>${string}</String>`) +
    property('Fret', `<Fret>${fretValue}</Fret>`) +
    `</Properties></Note>`;
}

function arpeggioXml() {
  const notes = [
    note(0, 4, 0), note(1, 3, 2), note(2, 2, 2), note(3, 1, 1),
    note(4, 4, 0), note(5, 3, 2), note(6, 2, 2)
  ].join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>Arpeggio</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>100 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>38 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves></Track></Tracks>
<MasterBars><MasterBar><Time>4/4</Time><Bars>0</Bars></MasterBar></MasterBars>
<Bars><Bar id="0"><Voices>0</Voices></Bar></Bars>
<Voices><Voice id="0"><Beats>0 1</Beats></Voice></Voices>
<Beats>
<Beat id="0"><Rhythm ref="0"/><Arpeggio>Down</Arpeggio><Notes>0 1 2 3</Notes></Beat>
<Beat id="1"><Rhythm ref="1"/><Notes>4 5 6</Notes><Properties>${property('Arpeggio', '<Direction>Up</Direction>')}</Properties></Beat>
</Beats>
<Notes>${notes}</Notes><Rhythms>
<Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm>
<Rhythm id="1"><NoteValue>Quarter</NoteValue></Rhythm>
</Rhythms></GPIF>`;
}

test('GPIF 琶音：Arpeggio 直下与 Property 两种写法都映射为 kind.strum', () => {
  const { score, techStats } = parseGpif(arpeggioXml());
  assert.equal(techStats.arpeggio, 2);
  assert.equal(techStats.strum, 0);

  const strums = score.tracks[0].measures[0].items
    .filter((item) => item.kind.strum)
    .map((item) => item.kind.strum);
  assert.equal(strums.length, 2);

  assert.equal(strums[0].technique, 'arpeggio');
  assert.equal(strums[0].direction, 'Down');
  assert.deepEqual(strums[0].strings, { from: 5, to: 2 });

  assert.equal(strums[1].technique, 'arpeggio');
  assert.equal(strums[1].direction, 'Up');
  assert.deepEqual(strums[1].strings, { from: 4, to: 2 });
});

test('GPIF 琶音：逐音按 60 ms 错开，力度不模拟扫弦衰减', () => {
  const { score } = parseGpif(arpeggioXml());
  const events = buildPerformanceEvents(score);
  assert.equal(events.length, 7);
  assert.ok(events.every((event) => event.arpeggio === true && event.strum === false));

  const down = events.filter((event) => event.tick === 0).sort((a, b) => a.offsetSeconds - b.offsetSeconds);
  assert.deepEqual(down.map((event) => event.string), [5, 4, 3, 2]);
  assert.deepEqual(down.map((event) => event.offsetSeconds), [0, 0.06, 0.12, 0.18]);
  assert.equal(new Set(down.map((event) => event.velocity)).size, 1);

  const up = events.filter((event) => event.tick === 480).sort((a, b) => a.offsetSeconds - b.offsetSeconds);
  assert.deepEqual(up.map((event) => event.string), [2, 3, 4]);
  assert.deepEqual(up.map((event) => event.offsetSeconds), [0, 0.06, 0.12]);
});

test('GPIF 琶音：播放计划与调度器保留 60 ms 起音间隔', () => {
  const { score } = parseGpif(arpeggioXml());
  const plan = buildPlayPlan(score);
  const events = buildAudioEvents(score, { click: false, playPlan: plan });
  const calls = [];
  const scheduler = new AudioScheduler({
    context: { currentTime: 0 },
    events,
    tempo: 100,
    scheduleAheadMs: 1000,
    createNote: (when, event) => {
      calls.push({ when, string: event.string });
      return { addEventListener() {} };
    }
  });
  scheduler.startAt(0, 0.05);
  scheduler.pump(0);

  const down = calls.filter((call) => call.when < 0.5).sort((a, b) => a.when - b.when);
  assert.deepEqual(down.map((call) => call.string), [5, 4, 3, 2]);
  assert.deepEqual(down.map((call) => Number(call.when.toFixed(3))), [0.05, 0.11, 0.17, 0.23]);
});

test('GPIF 琶音：360×900 画波浪箭头而非扫弦直线，不产生 NaN', () => {
  const { score } = parseGpif(arpeggioXml());
  const layout = layoutTab(score, { width: 360 });
  const svg = renderTabSVG(score, layout);
  assert.ok(!svg.includes('NaN'));
  assert.equal((svg.match(/class="arpeggio-arrow/g) || []).length, 2);
  assert.equal((svg.match(/class="arpeggio-head"/g) || []).length, 2);
  assert.equal((svg.match(/class="strum-arrow/g) || []).length, 0);
});
