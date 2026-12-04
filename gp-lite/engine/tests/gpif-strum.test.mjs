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

function note(id, string, fretValue, { muted = false, accent = false } = {}) {
  return `<Note id="${id}"><Properties>` +
    property('String', `<String>${string}</String>`) +
    property('Fret', `<Fret>${fretValue}</Fret>`) +
    (muted ? property('Muted', '<Enable/>') : '') +
    `</Properties>${accent ? '<Accent>8</Accent>' : ''}</Note>`;
}

function brush(direction) {
  return `<Properties>${property('Brush', `<Direction>${direction}</Direction>`)}</Properties>`;
}

function strumXml() {
  const notes = [
    note(0, 0, 0, { accent: true }),
    note(1, 1, 2),
    note(2, 2, 2),
    note(3, 3, 2),
    note(4, 4, 0),
    note(5, 5, 0),
    note(6, 0, 0, { muted: true }),
    note(7, 1, 2, { muted: true }),
    note(8, 2, 2, { muted: true })
  ].join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>Strum</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>100 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>38 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves></Track></Tracks>
<MasterBars><MasterBar><Time>4/4</Time><Bars>0</Bars></MasterBar></MasterBars>
<Bars><Bar id="0"><Voices>0</Voices></Bar></Bars>
<Voices><Voice id="0"><Beats>0 1 2</Beats></Voice></Voices>
<Beats>
<Beat id="0"><Rhythm ref="0"/><Notes>0 1 2</Notes>${brush('Down')}</Beat>
<Beat id="1"><Rhythm ref="0"/><Notes>3 4 5</Notes>${brush('Up')}</Beat>
<Beat id="2"><Rhythm ref="0"/><Notes>6 7 8</Notes>${brush('Down')}</Beat>
</Beats>
<Notes>${notes}</Notes><Rhythms><Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm></Rhythms></GPIF>`;
}

test('GPIF 扫弦：Brush/Direction 映射为 kind.strum，下扫、上扫、闷扫各一', () => {
  const { score, techStats } = parseGpif(strumXml());
  assert.ok(score);
  assert.equal(techStats.strum, 3);

  const items = score.tracks[0].measures[0].items;
  const strums = items.filter((item) => item.kind.strum).map((item) => item.kind.strum);
  assert.equal(strums.length, 3);

  assert.equal(strums[0].direction, 'Down');
  assert.deepEqual(strums[0].strings, { from: 6, to: 4 });
  assert.equal(strums[0].accent, true);

  assert.equal(strums[1].direction, 'Up');
  assert.deepEqual(strums[1].strings, { from: 3, to: 1 });

  assert.equal(strums[2].direction, 'Down');
  assert.equal(strums[2].muted, true);
});

test('GPIF 扫弦：音频按方向展开且不重复拨弦', () => {
  const { score } = parseGpif(strumXml());
  const events = buildPerformanceEvents(score);
  assert.equal(events.length, 6);
  assert.ok(events.every((event) => event.strum === true));

  const down = events.filter((event) => event.tick === 0).sort((a, b) => a.offsetSeconds - b.offsetSeconds);
  assert.deepEqual(down.map((event) => event.string), [6, 5, 4]);
  assert.deepEqual(down.map((event) => event.offsetSeconds), [0, 0.018, 0.036]);
  assert.ok(down[0].velocity > down[1].velocity && down[1].velocity > down[2].velocity);

  const up = events.filter((event) => event.tick === 480).sort((a, b) => a.offsetSeconds - b.offsetSeconds);
  assert.deepEqual(up.map((event) => event.string), [1, 2, 3]);
  assert.deepEqual(up.map((event) => event.offsetSeconds), [0, 0.018, 0.036]);
  assert.ok(up[0].velocity > up[1].velocity && up[1].velocity > up[2].velocity);

  assert.equal(events.filter((event) => event.tick === 960).length, 0);
});

test('GPIF 扫弦：播放计划与调度器保留方向顺序，实际起音按 18 ms 错开', () => {
  const { score } = parseGpif(strumXml());
  const plan = buildPlayPlan(score);
  const events = buildAudioEvents(score, { click: false, playPlan: plan });
  assert.equal(events.length, 6);

  const calls = [];
  const context = { currentTime: 0 };
  const scheduler = new AudioScheduler({
    context,
    events,
    tempo: 100,
    scheduleAheadMs: 1000,
    createNote: (when, event) => {
      calls.push({ when, string: event.string, velocity: event.velocity });
      return { addEventListener() {} };
    }
  });
  scheduler.startAt(0, 0.05);
  scheduler.pump(0);

  const down = calls.filter((call) => call.when < 0.5).sort((a, b) => a.when - b.when);
  assert.deepEqual(down.map((call) => call.string), [6, 5, 4]);
  assert.deepEqual(down.map((call) => Number(call.when.toFixed(3))), [0.05, 0.068, 0.086]);
  assert.ok(down[0].velocity > down[2].velocity);

  const up = calls.filter((call) => call.when >= 0.5).sort((a, b) => a.when - b.when);
  assert.deepEqual(up.map((call) => call.string), [1, 2, 3]);
  assert.deepEqual(up.map((call) => Number(call.when.toFixed(3))), [0.65, 0.668, 0.686]);
  assert.ok(up[0].velocity > up[2].velocity);
});

test('GPIF 扫弦：360×900 谱面画出箭头，不产生 NaN', () => {
  const { score } = parseGpif(strumXml());
  const layout = layoutTab(score, { width: 360 });
  const svg = renderTabSVG(score, layout);
  assert.ok(!svg.includes('NaN'));
  assert.equal((svg.match(/class="strum-arrow/g) || []).length, 3);
  assert.equal((svg.match(/class="strum-head"/g) || []).length, 3);
});
