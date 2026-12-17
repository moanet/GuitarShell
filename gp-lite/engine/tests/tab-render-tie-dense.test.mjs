import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

// 极端密排 tie 回归（《难忘的一天》19 小节根因）：
// 单小节 16 个十六分两位数音符（e 弦 14 品），前两音 tie；窄 width 下字号缩到
// MIN_SCALE(0.68) 仍塞不下，走 buildColumnAnchors 极端等距分支。
// 旧实现 drawTies 用统一度量算源/目标半宽，密排时 x2<=x1+0.8 被静默跳过，tie 弧整条消失。
function denseScore({ count = 16, rest = false } = {}) {
  const capacity = 1920;
  const start = rest ? 240 : 0;
  const step = (capacity - start) / count;
  const items = [];
  if (rest) items.push({ tick: 0, duration: 240, voice: 0, kind: { rest: {} }, modifiers: [] });
  for (let i = 0; i < count; i += 1) {
    const tick = Math.round(start + i * step);
    items.push({ tick, duration: Math.round(step), voice: 0, kind: { note: { string: 1, fret: { fret: 14 } } }, modifiers: [] });
    if (i === 0) {
      // 源音在 tick，目标音在 tick+step（第二个音），tie 挂在目标 tick
      items.push({ tick: tick + Math.round(step), duration: Math.round(step), voice: 0, kind: { tie: { from_tick: tick, string: 1 } }, modifiers: [] });
    }
  }
  return {
    metadata: { tempo_bpm: 120, time_signature: { numerator: 4, denominator: 4 } },
    tracks: [{
      tuning: { name: 'Standard', strings: [40, 45, 50, 55, 59, 64] },
      measures: [{ index: 0, start_tick: 0, capacity, chords: [], items }],
    }],
  };
}

function render(width, opts = {}) {
  const score = denseScore(opts);
  const layout = layoutTab(score, { width });
  const svg = renderTabSVG(score, layout);
  return { layout, svg };
}

test('极端密排（字号压到下限仍塞不下）的同小节 tie 弧不被静默跳过且端点正向', () => {
  const { layout, svg } = render(240);
  const scales = layout.systems.flatMap((system) => system.measures.map((box) => box.fontScale || 1));
  assert.ok(scales.some((scale) => Math.abs(scale - 0.68) < 0.001), `应触发 MIN_SCALE 极端分支，实际字号 ${scales.join(',')}`);

  const arcs = [...svg.matchAll(/<path class="tie-arc"[^>]*d="M ([\d.]+) ([\d.]+) Q [\d.]+ [\d.]+ ([\d.]+) ([\d.]+)"/g)];
  assert.ok(arcs.length >= 1, '密排 tie 弧应渲染（旧实现会因端点倒挂静默跳过）');
  for (const match of arcs) {
    assert.ok(Number(match[3]) > Number(match[1]), `弧端点必须正向 x2>x1，得到 ${match[1]} -> ${match[3]}`);
  }
  assert.ok(svg.includes('tie-suppressed'), 'tie 目标音仍应隐藏数字（W4）');
  assert.ok(!svg.includes('NaN'), '密排渲染不应出现 NaN');
});

test('密排小节开头带休止符：rest 参与事件列，tie 弧仍在且无 NaN', () => {
  const { svg } = render(240, { rest: true });
  assert.ok(svg.includes('class="rest'), '应渲染休止符');
  assert.ok((svg.match(/class="tie-arc"/g) || []).length >= 1, '含开头休止符的密排 tie 弧仍应渲染');
  assert.ok(svg.includes('tie-suppressed'), 'tie 目标音仍应隐藏数字');
  assert.ok(!svg.includes('NaN'));
});
