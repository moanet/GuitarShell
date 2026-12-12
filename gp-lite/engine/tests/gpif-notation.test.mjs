import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { parseGpif, importGpBytes } from '../proto/gpif.js';
import { buildNoteEvents } from '../proto/audio-scheduler.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

function property(name, inner) {
  return `<Property name="${name}">${inner}</Property>`;
}

function note(id, string, fretValue, { palm = false, staccato = false, harmonic = false } = {}) {
  const props = [
    property('String', `<String>${string}</String>`),
    property('Fret', `<Fret>${fretValue}</Fret>`)
  ];
  if (palm) props.push(property('PalmMute', '<PalmMute>true</PalmMute>'));
  if (staccato) props.push(property('Staccato', '<Staccato/>'));
  if (harmonic) props.push(property('HarmonicType', '<HType>Natural</HType>'));
  return `<Note id="${id}"><Properties>${props.join('')}</Properties></Note>`;
}

// 4/4 第一小节：休止、附点四分、三连音八分×3、八分；
// 第二小节：自然泛音、手掌闷音、切音、休止；
// 第三小节 3/4，第四小节 6/8，作为拍号布局样本。
function scoreXml() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>M5 Notation</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>100 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>38 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves>
</Track></Tracks>
<MasterBars>
<MasterBar><Time>4/4</Time><Bars>0</Bars></MasterBar>
<MasterBar><Time>4/4</Time><Bars>1</Bars></MasterBar>
<MasterBar><Time>3/4</Time><Bars>2</Bars></MasterBar>
<MasterBar><Time>6/8</Time><Bars>3</Bars></MasterBar>
</MasterBars>
<Bars>
<Bar id="0"><Voices>0</Voices></Bar>
<Bar id="1"><Voices>1</Voices></Bar>
<Bar id="2"><Voices>2</Voices></Bar>
<Bar id="3"><Voices>3</Voices></Bar>
</Bars>
<Voices>
<Voice id="0"><Beats>0 1 2 3 4 5</Beats></Voice>
<Voice id="1"><Beats>6 7 8 9</Beats></Voice>
<Voice id="2"><Beats>10 11 12</Beats></Voice>
<Voice id="3"><Beats>13 14 15 16 17 18</Beats></Voice>
</Voices>
<Beats>
<Beat id="0"><Rhythm ref="0"/></Beat>
<Beat id="1"><Rhythm ref="1"/><Notes>0</Notes></Beat>
<Beat id="2"><Rhythm ref="2"/><Notes>1</Notes></Beat>
<Beat id="3"><Rhythm ref="2"/><Notes>2</Notes></Beat>
<Beat id="4"><Rhythm ref="2"/><Notes>3</Notes></Beat>
<Beat id="5"><Rhythm ref="3"/><Notes>4</Notes></Beat>
<Beat id="6"><Rhythm ref="0"/><Notes>5</Notes></Beat>
<Beat id="7"><Rhythm ref="0"/><Notes>6</Notes></Beat>
<Beat id="8"><Rhythm ref="0"/><Notes>7</Notes></Beat>
<Beat id="9"><Rhythm ref="0"/></Beat>
<Beat id="10"><Rhythm ref="0"/><Notes>8</Notes></Beat>
<Beat id="11"><Rhythm ref="0"/><Notes>9</Notes></Beat>
<Beat id="12"><Rhythm ref="0"/><Notes>10</Notes></Beat>
<Beat id="13"><Rhythm ref="3"/><Notes>11</Notes></Beat>
<Beat id="14"><Rhythm ref="3"/><Notes>12</Notes></Beat>
<Beat id="15"><Rhythm ref="3"/><Notes>13</Notes></Beat>
<Beat id="16"><Rhythm ref="3"/><Notes>14</Notes></Beat>
<Beat id="17"><Rhythm ref="3"/><Notes>15</Notes></Beat>
<Beat id="18"><Rhythm ref="3"/><Notes>16</Notes></Beat>
</Beats>
<Notes>
${note(0, 5, 5)}
${note(1, 5, 7)}
${note(2, 5, 9)}
${note(3, 5, 7)}
${note(4, 5, 5)}
${note(5, 4, 12, { harmonic: true })}
${note(6, 4, 3, { palm: true })}
${note(7, 4, 5, { staccato: true })}
${note(8, 3, 2)}
${note(9, 3, 4)}
${note(10, 3, 5)}
${note(11, 2, 0)}
${note(12, 2, 2)}
${note(13, 2, 3)}
${note(14, 1, 0)}
${note(15, 1, 2)}
${note(16, 1, 3)}
</Notes>
<Rhythms>
<Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm>
<Rhythm id="1"><NoteValue>Quarter</NoteValue><AugmentationDot count="1"/></Rhythm>
<Rhythm id="2"><NoteValue>Eighth</NoteValue><PrimaryTuplet num="3" den="2"/></Rhythm>
<Rhythm id="3"><NoteValue>Eighth</NoteValue></Rhythm>
</Rhythms></GPIF>`;
}

test('GPIF 记号：休止、附点、三连音、泛音、手掌闷音、切音进入模型与 SVG', () => {
  const { score, techStats, report } = parseGpif(scoreXml());
  assert.equal(techStats.rest, 2);
  assert.equal(techStats.dotted, 1);
  assert.equal(techStats.tuplet, 3);
  assert.equal(techStats.harmonic, 1);
  assert.equal(techStats.palmMute, 1);
  assert.equal(techStats.cut, 1);
  assert.equal(report.noteCount, 17);
  assert.equal(report.track.name, 'Guitar');
  assert.equal(report.tuning.strings.length, 6);
  assert.equal(report.mapped.find((item) => item.key === 'rest').count, techStats.rest);
  assert.equal(report.mapped.find((item) => item.key === 'tuplet').count, techStats.tuplet);
  assert.equal(report.mapped.find((item) => item.key === 'harmonic').count, 1);
  assert.ok(!report.degraded.some((item) => item.key === 'natural_harmonic'), '自然泛音已按谐波音高映射');
  assert.ok(report.firstTick <= 480);
  assert.ok(report.lastTick >= 6720);

  const measures = score.tracks[0].measures;
  assert.equal(measures[0].capacity, 1920);
  assert.equal(measures[2].capacity, 1440);
  assert.equal(measures[3].capacity, 1440);

  const first = measures[0].items;
  const dotted = first.find((item) => item.tick === 480);
  assert.ok(dotted.modifiers.some((mod) => mod.dotted?.count === 1));
  const triplets = first.filter((item) => item.modifiers.some((mod) => mod.tuplet));
  assert.equal(triplets.length, 3);
  assert.ok(triplets.every((item) => item.duration === 160));
  assert.ok(first.some((item) => item.kind.rest && item.tick === 0));

  const second = measures[1].items;
  assert.equal(second.find((item) => item.tick === 0).kind.note.fret.harmonic.fret, 12);
  assert.ok(second.find((item) => item.tick === 480).kind.note.fret.palm_muted);
  assert.ok(second.find((item) => item.tick === 960).modifiers.some((mod) => mod.cut));

  const layout = layoutTab(score, { width: 360 });
  const svg = renderTabSVG(score, layout);
  assert.ok(svg.includes('rest rest-quarter'));
  assert.ok(svg.includes('dotted-mark'));
  assert.ok(svg.includes('tuplet-mark'));
  assert.ok(svg.includes('harmonic-marker'));
  assert.ok(svg.includes('data-mark="PM"'), '手掌闷音应以 PM 进技术行');
  assert.ok(svg.includes('staccato-mark'));
  assert.ok(!svg.includes('NaN'));
});

test('GPIF 发声：泛音可听、手掌闷音弱且短、切音短、死音仍静音', () => {
  const { score } = parseGpif(scoreXml());
  const events = buildNoteEvents(score);
  const harmonic = events.find((event) => event.tick === 1920);
  const palm = events.find((event) => event.tick === 2400);
  const cut = events.find((event) => event.tick === 2880);
  assert.ok(harmonic, '泛音应生成可听事件');
  assert.equal(harmonic.harmonic, true);
  assert.ok(harmonic.midi > 0);
  assert.equal(palm.palm_mute, true);
  assert.equal(palm.velocity, 0.55);
  assert.ok(palm.durationSeconds <= 0.18);
  assert.equal(cut.cut, true);
  assert.ok(cut.durationSeconds <= 0.12);
  assert.ok(!events.some((event) => event.tick === 3360), '休止不应发声');
});

test('GP 真实样本：白色公路泛音计数与 6/8 拍号布局', {
  skip: !existsSync('I:/吉他/吉他谱/白色公路/白色公路.gp') || !existsSync('I:/吉他/弹指之间/再见了 最爱的人.gp')
}, async () => {
  const white = await importGpBytes(readFileSync('I:/吉他/吉他谱/白色公路/白色公路.gp'));
  assert.ok(white.techStats.harmonic >= 6);
  assert.equal(white.score.metadata.time_signature.numerator, 4);

  const sixEight = await importGpBytes(readFileSync('I:/吉他/弹指之间/再见了 最爱的人.gp'));
  assert.deepEqual(sixEight.score.metadata.time_signature, { numerator: 6, denominator: 8 });
  assert.equal(sixEight.score.tracks[0].measures[0].capacity, 1440);
  const layout = layoutTab(sixEight.score, { width: 360 });
  const svg = renderTabSVG(sixEight.score, layout);
  assert.ok(!svg.includes('NaN'));
});
