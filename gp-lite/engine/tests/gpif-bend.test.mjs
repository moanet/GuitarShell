import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGpif } from '../proto/gpif.js';
import { buildNoteEvents } from '../proto/audio-scheduler.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

const QUARTER = '<Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm>';

function bend(points) {
  const body = points
    .map(([offset, value]) => `<BendPoint><BendOffset>${offset}</BendOffset><BendValue>${value}</BendValue></BendPoint>`)
    .join('');
  return `<Property name="Bend"><Bend>${body}</Bend></Property>`;
}

function simpleBend(originOffset, originValue, destinationOffset, destinationValue) {
  return '<Property name="Bended"><Enable/></Property>' +
    `<Property name="BendOriginOffset"><Float>${originOffset.toFixed(6)}</Float></Property>` +
    `<Property name="BendOriginValue"><Float>${originValue.toFixed(6)}</Float></Property>` +
    `<Property name="BendDestinationOffset"><Float>${destinationOffset.toFixed(6)}</Float></Property>` +
    `<Property name="BendDestinationValue"><Float>${destinationValue.toFixed(6)}</Float></Property>`;
}

function note(id, string, fret, extra = '') {
  return `<Note id="${id}"><Properties>` +
    `<Property name="String"><String>${string}</String></Property>` +
    `<Property name="Fret"><Fret>${fret}</Fret></Property>` +
    `${extra}</Properties></Note>`;
}

function scoreXml({ notes, bends }) {
  const beatNodes = notes.map((_, index) => (
    `<Beat id="${index}"><Rhythm ref="0"/><Notes>${100 + index}</Notes></Beat>`
  )).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>Bend</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>100 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>40 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves></Track></Tracks>
<MasterBars><MasterBar><Time>4/4</Time><Bars>0</Bars></MasterBar></MasterBars>
<Bars><Bar id="0"><Voices>0</Voices></Bar></Bars>
<Voices><Voice id="0"><Beats>${notes.map((_, index) => index).join(' ')}</Beats></Voice></Voices>
<Beats>${beatNodes}</Beats>
<Notes>${notes.map((item, index) => note(100 + index, item.string, item.fret, bends[index] || '')).join('')}</Notes>
<Rhythms>${QUARTER}</Rhythms></GPIF>`;
}

test('GPIF 推弦：全音推弦与释放解析为归一化推弦点', () => {
  const { score, report, issues } = parseGpif(scoreXml({
    notes: [{ string: 1, fret: 7 }, { string: 2, fret: 5 }],
    bends: [
      bend([[0, 0], [30, 4], [60, 0]]),
      bend([[0, 2], [30, 4], [60, 2]])
    ]
  }));
  assert.ok(score);
  assert.ok(!issues.some((issue) => issue.level === 'Error'));

  const items = score.tracks[0].measures[0].items;
  const first = items.find((item) => item.tick === 0);
  const second = items.find((item) => item.tick === 480);
  const firstBend = first.modifiers.find((modifier) => modifier.bend)?.bend;
  const secondBend = second.modifiers.find((modifier) => modifier.bend)?.bend;
  assert.deepEqual(firstBend.points, [
    { at: 0, semitones: 0 },
    { at: 0.5, semitones: 2 },
    { at: 1, semitones: 0 }
  ]);
  assert.equal(firstBend.kind, 'release');
  assert.equal(firstBend.text, 'Full');
  assert.equal(secondBend.kind, 'prebend');
  assert.equal(secondBend.text, 'Full');

  const mapped = Object.fromEntries(report.mapped.map((item) => [item.key, item.count]));
  assert.equal(mapped.bend, 2);
  assert.ok(!report.degraded.some((item) => item.key === 'bend'));
});

test('GPIF 推弦：调度事件按推弦点改目标音高，起点不重复拨弦', () => {
  const { score } = parseGpif(scoreXml({
    notes: [{ string: 1, fret: 7 }],
    bends: [bend([[0, 0], [30, 4], [60, 0]])]
  }));
  const events = buildNoteEvents(score);
  assert.equal(events.length, 1);
  // S3-A1 之后：起点那个 semitones 0 的推弦点是「起音还在原音高」，不再单独排一条原地动作；
// 推高走指数滑音（kind 'bend'），回落是释放（kind 'release'）。
  assert.deepEqual(events[0].bends.map((item) => item.midi), [54, 52]);
  assert.equal(events[0].bends[0].kind, 'bend');
  assert.equal(events[0].bends[1].kind, 'release');
  // A7a 之后推弦点按音的实际时值等比展开（GP 里 BendOffset 是音符内的相对位置），不再被 0.5 s 压缩。
  const span = events[0].durationSeconds;
  assert.ok(Math.abs(events[0].bends[0].atSeconds - span * 0.5) < 0.01, `第一个推弦点应落在半程，实际 ${events[0].bends[0].atSeconds}`);
  assert.ok(Math.abs(events[0].bends[1].atSeconds - span * 0.999) < 0.01);
});

test('GPIF 推弦：360 宽谱面画推弦标记且无 NaN', () => {
  const { score } = parseGpif(scoreXml({
    notes: [{ string: 1, fret: 7 }, { string: 2, fret: 5 }],
    bends: [bend([[0, 0], [30, 4], [60, 0]]), bend([[0, 2], [30, 4], [60, 2]])]
  }));
  const svg = renderTabSVG(score, layoutTab(score, { width: 360 }));
  assert.ok(!svg.includes('NaN'));
  assert.equal((svg.match(/class="bend-mark"/g) || []).length, 2);
  assert.ok(svg.includes('data-kind="release"'));
  assert.ok(svg.includes('data-kind="prebend"'));
});

test('GPIF 推弦：GP8 简式 Bended 也能按全音百分比解析', () => {
  const { score, report } = parseGpif(scoreXml({
    notes: [{ string: 1, fret: 7 }, { string: 2, fret: 5 }, { string: 3, fret: 4 }],
    bends: [
      simpleBend(0, 0, 100, 100),
      simpleBend(0, 100, 100, 100),
      simpleBend(0, 100, 100, 0)
    ]
  }));
  const items = score.tracks[0].measures[0].items;
  const [first, second, third] = [0, 480, 960].map((tick) => items.find((item) => item.tick === tick));
  const firstBend = first.modifiers.find((modifier) => modifier.bend)?.bend;
  const secondBend = second.modifiers.find((modifier) => modifier.bend)?.bend;
  const thirdBend = third.modifiers.find((modifier) => modifier.bend)?.bend;
  assert.deepEqual(firstBend.points, [{ at: 0, semitones: 0 }, { at: 1, semitones: 2 }]);
  assert.equal(firstBend.kind, 'bend');
  assert.equal(secondBend.kind, 'prebend');
  assert.equal(secondBend.text, 'Full');
  assert.deepEqual(thirdBend.points, [{ at: 0, semitones: 2 }, { at: 1, semitones: 0 }]);
  assert.equal(thirdBend.kind, 'prebend');
  assert.equal(report.mapped.find((item) => item.key === 'bend').count, 3);
});
