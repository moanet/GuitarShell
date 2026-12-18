import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

// 全音符：整小节只有一个发声点、时值铺满小节。品数字外画 GP 式椭圆圈，
// 与四分音符（无圈）、全休止符（横块）区分。

const TIME = { numerator: 4, denominator: 4 };
const CAP = 1920;

function wholeNote() {
  return { tick: 0, duration: 1920, voice: 0, kind: { note: { string: 4, fret: { fret: 8 } } }, modifiers: [] };
}
function quarter(tick, string, fret) {
  return { tick, duration: 480, voice: 0, kind: { note: { string, fret: { fret } } }, modifiers: [] };
}
function scoreFor(items) {
  return {
    metadata: { time_signature: TIME },
    tracks: [{
      tuning: { name: 'Standard', strings: [40, 45, 50, 55, 59, 64] },
      measures: [{ index: 0, capacity: CAP, time_signature: TIME, items, chords: [], lyrics: [] }]
    }]
  };
}

test('全音符品数字外画椭圆圈，四分音符不画', () => {
  const whole = scoreFor([wholeNote()]);
  const wl = layoutTab(whole, { width: 1200 });
  const wsvg = renderTabSVG(whole, wl, {});
  assert.ok(wsvg.includes('whole-note-ring'), '全音符应有椭圆圈');

  const q = scoreFor([
    quarter(0, 1, 3), quarter(480, 2, 2), quarter(960, 3, 0), quarter(1440, 4, 3)
  ]);
  const ql = layoutTab(q, { width: 1200 });
  const qsvg = renderTabSVG(q, ql, {});
  assert.ok(!qsvg.includes('whole-note-ring'), '四分音符不应有圈');
});
