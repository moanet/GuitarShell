import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { importGpBytes, parseGpif } from '../proto/gpif.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

const SAMPLE = 'gp-lite/samples/gp/17-bars-test/17-bars-test.gp';

function textNodes(svg) {
  return [...svg.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)].map((match) => {
    const attrs = match[1];
    const attr = (name) => {
      const found = attrs.match(new RegExp(`\\b${name}="([^"]*)"`));
      return found ? found[1] : '';
    };
    const x = Number(attr('x'));
    const y = Number(attr('y'));
    const size = Number(attr('font-size')) || 9;
    const anchor = attr('text-anchor') || 'start';
    const width = match[2].length * size * 0.58;
    const left = anchor === 'end' ? x - width : anchor === 'middle' ? x - width / 2 : x;
    return {
      content: match[2],
      className: attr('class'),
      x,
      y,
      left,
      right: left + width,
      top: y - size * 0.55,
      bottom: y + size * 0.55
    };
  });
}

function overlaps(a, b) {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

function noteXml(id, string, fret) {
  return `<Note id="${id}"><Properties><Property name="String"><String>${string}</String></Property><Property name="Fret"><Fret>${fret}</Fret></Property></Properties></Note>`;
}

function oneMeasureXml({ repeatCount = 1, navigation = '' } = {}) {
  const repeat = repeatCount > 1
    ? `<Repeat start="true" end="true" count="${repeatCount}"/>`
    : '';
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>Marker ${repeatCount}</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>120 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>40 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves>
</Track></Tracks>
<MasterBars><MasterBar><Time>4/4</Time><Bars>0</Bars>${repeat}${navigation}</MasterBar></MasterBars>
<Bars><Bar id="0"><Voices>0</Voices></Bar></Bars>
<Voices><Voice id="0"><Beats>0</Beats></Voice></Voices>
<Beats><Beat id="0"><Rhythm ref="0"/><Notes>0</Notes></Beat></Beats>
<Notes>${noteXml(0, 5, 3)}</Notes>
<Rhythms><Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm></Rhythms></GPIF>`;
}

function endingMeterXml() {
  const masterBars = [
    '<MasterBar><Time>4/4</Time><Bars>0</Bars></MasterBar>',
    '<MasterBar><Time>3/4</Time><Bars>1</Bars><Repeat start="false" end="true" count="2"/><AlternateEndings>1</AlternateEndings></MasterBar>'
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>Ending meter</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>120 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>40 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves>
</Track></Tracks>
<MasterBars>${masterBars.join('')}</MasterBars>
<Bars><Bar id="0"><Voices>0</Voices></Bar><Bar id="1"><Voices>1</Voices></Bar></Bars>
<Voices><Voice id="0"><Beats>0</Beats></Voice><Voice id="1"><Beats>1</Beats></Voice></Voices>
<Beats><Beat id="0"><Rhythm ref="0"/><Notes>0</Notes></Beat><Beat id="1"><Rhythm ref="0"/><Notes>1</Notes></Beat></Beats>
<Notes>${noteXml(0, 5, 3)}${noteXml(1, 5, 5)}</Notes>
<Rhythms><Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm></Rhythms></GPIF>`;
}

test('S1 结尾房子：m14/m15 保留小节号，房子号、x2 与小节号不重叠', async () => {
  const { score } = await importGpBytes(readFileSync(SAMPLE));
  for (const width of [360, 720, 1024]) {
    const svg = renderTabSVG(score, layoutTab(score, { width }));
    const texts = textNodes(svg);
    const ending1 = texts.find((node) => node.className === 'ending-label' && node.content === '1.');
    const ending2 = texts.find((node) => node.className === 'ending-label' && node.content === '2.');
    assert.ok(ending1, `${width}: 1. 房子号存在`);
    assert.ok(ending2, `${width}: 2. 房子号存在`);
    const numberY = ending1.y + 14;
    const measure14 = texts.find((node) => node.content === '14' && !node.className
      && Math.abs(node.y - numberY) < 0.5);
    const measure15 = texts.find((node) => node.content === '15' && !node.className
      && Math.abs(node.y - (ending2.y + 14)) < 0.5);
    assert.ok(measure14, `${width}: m14 小节号存在`);
    assert.ok(measure15, `${width}: m15 小节号存在`);
    assert.ok(!overlaps(measure14, ending1), `${width}: m14 小节号与 1. 不重叠`);
    assert.ok(!overlaps(measure15, ending2), `${width}: m15 小节号与 2. 不重叠`);

    const repeatEnd14 = texts.find((node) => node.className === 'repeat-count'
      && node.content === 'x2'
      && Math.abs(node.y - measure14.y) < 0.5);
    assert.ok(repeatEnd14, `${width}: m14 结尾 x2 存在`);
    assert.ok(!overlaps(measure14, repeatEnd14), `${width}: m14 小节号与 x2 不重叠`);
    assert.ok(!overlaps(ending1, repeatEnd14), `${width}: 1. 房子号与 x2 不重叠`);
  }
});

test('S1 反复次数：单小节 repeat_count 3 画成 x3，并与小节号分开', () => {
  const { score } = parseGpif(oneMeasureXml({ repeatCount: 3 }));
  const svg = renderTabSVG(score, layoutTab(score, { width: 360 }));
  const texts = textNodes(svg);
  const repeatCount = texts.find((node) => node.className === 'repeat-count' && node.content === 'x3');
  assert.ok(repeatCount, 'x3 存在');
  const number = texts.find((node) => node.content === '1' && !node.className
    && Math.abs(node.y - repeatCount.y) < 0.5);
  assert.ok(number, '小节号 1 存在');
  assert.ok(!overlaps(number, repeatCount), 'x3 与小节号不重叠');
});

test('S1 变拍号：结尾小节的 3/4 与小节号、房子号分开', () => {
  const { score } = parseGpif(endingMeterXml());
  for (const width of [360, 720]) {
    const svg = renderTabSVG(score, layoutTab(score, { width }));
    const texts = textNodes(svg);
    const meter = texts.find((node) => node.className === 'time-signature-change' && node.content === '3/4');
    assert.ok(meter, `${width}: 3/4 变拍号存在`);
    const number = texts.find((node) => node.content === '2' && !node.className
      && Math.abs(node.y - meter.y) < 0.5);
    const ending = texts.find((node) => node.className === 'ending-label' && node.content === '1.');
    assert.ok(number, `${width}: 小节号 2 存在`);
    assert.ok(ending, `${width}: 1. 房子号存在`);
    assert.ok(!overlaps(number, meter), `${width}: 小节号与 3/4 不重叠`);
    assert.ok(!overlaps(ending, meter), `${width}: 房子号与 3/4 不重叠`);
  }
});

test('S1 导航：Segno / To Coda / Fine / D.C. 在导航行，不压小节号', () => {
  const directions = [
    '<Directions><Target>Segno</Target></Directions>',
    '<Directions><Target>Coda</Target></Directions>',
    '<Directions><Target>Fine</Target></Directions>',
    '<Directions><Jump>DaCapo</Jump></Directions>',
    '<Directions><Target>Coda</Target></Directions>'
  ];
  const masterBars = directions.map((direction, index) => (
    `<MasterBar><Time>4/4</Time><Bars>${index}</Bars>${direction}</MasterBar>`
  ));
  const bars = directions.map((_, index) => `<Bar id="${index}"><Voices>${index}</Voices></Bar>`);
  const voices = directions.map((_, index) => `<Voice id="${index}"><Beats>${index}</Beats></Voice>`);
  const beats = directions.map((_, index) => `<Beat id="${index}"><Rhythm ref="0"/><Notes>${index}</Notes></Beat>`);
  const notes = directions.map((_, index) => noteXml(index, 5, index + 1));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<GPIF><Score><Title>Navigation S1</Title><Artist>Tester</Artist></Score>
<MasterTrack><Automations><Automation><Type>Tempo</Type><Value>120 2</Value></Automation></Automations></MasterTrack>
<Tracks><Track id="1"><Name>Guitar</Name><InstrumentSet><Type>guitar</Type></InstrumentSet>
<Staves><Staff><Properties><Property name="Tuning"><Pitches>40 45 50 55 59 64</Pitches></Property></Properties></Staff></Staves>
</Track></Tracks>
<MasterBars>${masterBars.join('')}</MasterBars>
<Bars>${bars.join('')}</Bars>
<Voices>${voices.join('')}</Voices>
<Beats>${beats.join('')}</Beats>
<Notes>${notes.join('')}</Notes>
<Rhythms><Rhythm id="0"><NoteValue>Quarter</NoteValue></Rhythm></Rhythms></GPIF>`;
  const { score } = parseGpif(xml);
  for (const width of [360, 1024]) {
    const svg = renderTabSVG(score, layoutTab(score, { width }));
    const texts = textNodes(svg);
    const nav = texts.filter((node) => node.className === 'navigation-mark');
    assert.deepEqual(nav.map((node) => node.content), ['Segno', 'To Coda', 'Fine', 'D.C.', 'Coda']);
    const headerYs = nav.map((node) => node.y + 36);
    const numbers = texts.filter((node) => /^\d+$/.test(node.content) && !node.className
      && headerYs.some((y) => Math.abs(node.y - y) < 0.5));
    assert.equal(numbers.length, 5);
    for (const label of nav) {
      for (const number of numbers) {
        assert.ok(!overlaps(label, number), `${width}: ${label.content} 不压 ${number.content}`);
      }
    }
    for (let i = 0; i < nav.length; i += 1) {
      for (let j = i + 1; j < nav.length; j += 1) {
        assert.ok(!overlaps(nav[i], nav[j]), `${width}: 导航标记 ${nav[i].content} / ${nav[j].content} 不重叠`);
      }
    }
    assert.ok(!svg.includes('NaN'));
  }
});
