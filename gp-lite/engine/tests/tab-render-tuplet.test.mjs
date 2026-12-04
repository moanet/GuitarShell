import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { importGpBytes } from '../proto/gpif.js';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

// 17 bars 第 6 小节是 6 个连续的三连音八分；应按 3 个音一组画两条括号。
const sample = 'gp-lite/samples/gp/17-bars-test/17-bars-test.gp';

test('17 bars 连续三连音按每 3 个音分组', { skip: !existsSync(sample) }, async () => {
  const { score } = await importGpBytes(readFileSync(sample));
  const measure = score.tracks[0].measures[5];
  const tuplets = measure.items.filter((item) => (
    (item.kind?.note || item.kind?.pluck)
    && item.modifiers?.some((modifier) => modifier.tuplet)
  ));
  assert.equal(tuplets.length, 6);
  assert.ok(tuplets.every((item) => item.duration === 160));

  const svg = renderTabSVG(score, layoutTab(score, { width: 720 }));
  const marks = [...svg.matchAll(/<g class="tuplet-mark"[^>]*>/g)];
  assert.equal(marks.length, 2);
  assert.ok(!svg.includes('NaN'));
});

test('和弦图与三连音同时出现时，三连音行不压住指法图', () => {
  const score = {
    metadata: { time_signature: { numerator: 4, denominator: 4 } },
    tracks: [{
      tuning: { name: 'Standard', strings: [40, 45, 50, 55, 59, 64] },
      measures: [{
        index: 0,
        capacity: 1920,
        items: [
          { tick: 0, duration: 1440, voice: 0, kind: { rest: {} }, modifiers: [{ dotted: { count: 1 } }] },
          ...[1440, 1600, 1760].map((tick) => ({
            tick,
            duration: 160,
            voice: 0,
            kind: { note: { fret: { fret: 0, string: 1 } } },
            modifiers: [{ tuplet: { num: 3, den: 2 } }]
          }))
        ],
        chords: [{ name: 'C', start_tick: 0, end_tick: 1920 }]
      }]
    }]
  };

  const layout = layoutTab(score, { width: 360, showChordDiagrams: true });
  const system = layout.systems[0];
  const diagramBottom = system.diagramTop + layout.metrics.diagramRowHeight;
  const tupletTop = system.staffTop - 24;
  assert.ok(tupletTop >= diagramBottom, `三连音顶部 ${tupletTop} 不应高于指法图底部 ${diagramBottom}`);
  assert.equal(layout.metrics.chordToStaffGap, 30);

  const svg = renderTabSVG(score, layout);
  assert.ok(svg.includes('class="chord-diagram"'));
  assert.ok(svg.includes('class="tuplet-mark"'));
  assert.ok(svg.includes('class="rest-dotted-mark"'));
  assert.ok(!svg.includes('NaN'));
});
