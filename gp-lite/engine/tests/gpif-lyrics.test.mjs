import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { importGpBytes, parseGpif } from '../proto/gpif.js';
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

function beat(id, noteId, lyric = '') {
  const lines = lyric
    ? `<Lyrics><Line><![CDATA[${lyric}]]></Line><Line><![CDATA[]]></Line></Lyrics>`
    : '';
  return `<Beat id="${id}"><Rhythm ref="0"/><Notes>${noteId}</Notes>${lines}</Beat>`;
}

function lyricsXml({ withLyrics = true } = {}) {
  const trackLyrics = withLyrics
    ? `<Lyrics><Line><Text><![CDATA[春 风]]></Text><Offset>0</Offset></Line></Lyrics>`
    : '';
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>Lyrics</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>100 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>38 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves>
${trackLyrics}</Track></Tracks>
<MasterBars><MasterBar><Time>4/4</Time><Bars>0</Bars></MasterBar></MasterBars>
<Bars><Bar id="0"><Voices>0</Voices></Bar></Bars>
<Voices><Voice id="0"><Beats>0 1 2</Beats></Voice></Voices>
<Beats>
${beat(0, 0, withLyrics ? '春' : '')}
${beat(1, 1, withLyrics ? '-' : '')}
${beat(2, 2, withLyrics ? '风' : '')}
</Beats>
<Notes>${note(0, 0, 0)}${note(1, 1, 2)}${note(2, 2, 2)}</Notes>
<Rhythms><Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm></Rhythms></GPIF>`;
}

test('GPIF 歌词：Beat/Lyrics 首行按拍写入 measure.lyrics，延音延长前字', () => {
  const { score, techStats } = parseGpif(lyricsXml());
  const lyrics = score.tracks[0].measures[0].lyrics;
  assert.deepEqual(lyrics, [
    { tick: 0, end_tick: 960, text: '春' },
    { tick: 960, end_tick: 1440, text: '风' }
  ]);
  assert.equal(techStats.lyrics, 2);
});

test('GPIF 歌词：360×900 画歌词行，无歌词谱不画空行', () => {
  const withLyrics = parseGpif(lyricsXml()).score;
  const withLayout = layoutTab(withLyrics, { width: 360 });
  assert.ok(withLayout.metrics.lyricRowHeight > 0);
  const svg = renderTabSVG(withLyrics, withLayout);
  assert.ok(!svg.includes('NaN'));
  assert.ok(svg.includes('>春</text>'));
  assert.ok(svg.includes('>风</text>'));

  const withoutLyrics = parseGpif(lyricsXml({ withLyrics: false })).score;
  const withoutLayout = layoutTab(withoutLyrics, { width: 360 });
  assert.equal(withoutLayout.metrics.lyricRowHeight, 0);
  assert.ok(!renderTabSVG(withoutLyrics, withoutLayout).includes('>春</text>'));
});

test('GPIF 歌词真实样本：A B C D 逐拍对齐', { skip: !existsSync('gp-lite/engine/tests/fixtures/gp/real/guitarpro8__lyrics-placement-below-tab.gp') }, async () => {
  const result = await importGpBytes(readFileSync('gp-lite/engine/tests/fixtures/gp/real/guitarpro8__lyrics-placement-below-tab.gp'));
  const lyrics = result.score.tracks[0].measures[0].lyrics;
  assert.deepEqual(lyrics.map((lyric) => [lyric.tick, lyric.text]), [[0, 'A'], [480, 'B'], [960, 'C'], [1440, 'D']]);
  assert.equal(result.techStats.lyrics, 4);
});
