import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { importGpBytes } from '../proto/gpif.js';
import { buildPlayPlan } from '../proto/play-plan.js';

// 17 bars 第 11 小节是内层 [11–12] 与外层 [11–14] 共享起点。
// 正确顺序：m1–m10 → m11–m12 ×2 → m13 → m14 → m11–m12 ×2 → m13 → m15 → m16–m17。
const sample = 'gp-lite/samples/gp/17-bars-test/17-bars-test.gp';

test('17 bars 共享起点的内外两层反复完整展开', { skip: !existsSync(sample) }, async () => {
  const { score, report, issues } = await importGpBytes(readFileSync(sample));
  const order = score.metadata.play_order.map((item) => item.measure_index + 1);

  assert.deepEqual(order, [
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    11, 12, 11, 12, 13, 14,
    11, 12, 11, 12, 13, 15,
    16, 17
  ]);
  assert.equal(order.length, 24);
  assert.deepEqual(report.structure.repeatBlocks, [
    { startMeasure: 11, endMeasure: 14, count: 2 },
    { startMeasure: 11, endMeasure: 12, count: 2 }
  ]);
  assert.deepEqual(report.structure.endings, [
    { startMeasure: 14, endMeasure: 14, passes: [1] },
    { startMeasure: 15, endMeasure: 15, passes: [2] }
  ]);

  const plan = buildPlayPlan(score);
  assert.equal(plan.totalTicks, 45120);
  assert.equal(plan.steps.length, 24);
  assert.ok(!issues.some((item) => item.code === 'repeat_nested'));
});
