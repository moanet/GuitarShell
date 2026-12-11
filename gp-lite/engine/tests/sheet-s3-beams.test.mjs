import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutTab } from '../proto/tab-layout.js';
import { renderTabSVG } from '../proto/tab-render-svg.js';

// P3：节奏符杠按拍组整段连梁，次级梁按需连或短梁收口，休止与跨拍组一律断开

const EPS = 0.01;

function meter(numerator, denominator) {
  return { numerator, denominator };
}

function scoreFor(timeSignature, items) {
  const capacity = Math.round(480 * 4 * timeSignature.numerator / timeSignature.denominator);
  return {
    metadata: { time_signature: timeSignature },
    tracks: [{
      tuning: { name: 'Standard', strings: [40, 45, 50, 55, 59, 64] },
      measures: [{ index: 0, capacity, time_signature: timeSignature, items, chords: [], lyrics: [] }]
    }]
  };
}

function note(tick, duration, string = 1, dotted = false) {
  return {
    tick,
    duration,
    voice: 0,
    kind: { note: { string, fret: { fret: 3 } } },
    modifiers: dotted ? [{ dotted: { count: 1 } }] : []
  };
}

function rest(tick, duration) {
  return { tick, duration, voice: 0, kind: { rest: {} }, modifiers: [] };
}

function render(timeSignature, items) {
  const score = scoreFor(timeSignature, items);
  const svg = renderTabSVG(score, layoutTab(score, { width: 720 }));
  const stems = [...svg.matchAll(/class="rhythm-stem" x1="(-?[\d.]+)"/g)].map((m) => Number(m[1]));
  const beams = [...svg.matchAll(/class="rhythm-beam" x="(-?[\d.]+)" y="(-?[\d.]+)" width="(-?[\d.]+)"/g)]
    .map((m) => ({ x: Number(m[1]), y: Number(m[2]), w: Number(m[3]) }));
  const flags = (svg.match(/class="rhythm-flag"/g) || []).length;
  const dots = [...svg.matchAll(/class="dotted-mark" cx="(-?[\d.]+)" cy="(-?[\d.]+)"/g)]
    .map((m) => ({ x: Number(m[1]), y: Number(m[2]) }));
  const stemY = { top: 0, bottom: 0 };
  const stemMatch = svg.match(/class="rhythm-stem" x1="-?[\d.]+" y1="(-?[\d.]+)" x2="-?[\d.]+" y2="(-?[\d.]+)"/);
  if (stemMatch) {
    stemY.top = Number(stemMatch[1]);
    stemY.bottom = Number(stemMatch[2]);
  }
  // 由下至上分层，第 1 层是主梁
  const levels = [...new Set(beams.map((b) => b.y))].sort((a, b) => b - a);
  const rows = levels.map((y) => beams.filter((b) => b.y === y).sort((a, b) => a.x - b.x));
  return { stems, beams, flags, dots, stemY, rows };
}

const near = (a, b) => Math.abs(a - b) < EPS;

test('前八后十六：三个音连成一梁，次梁只覆盖两个十六分', () => {
  const { stems, rows, flags } = render(meter(4, 4), [note(0, 240), note(240, 120), note(360, 120)]);
  assert.equal(stems.length, 3);
  assert.equal(flags, 0, '组内不应出现孤立符尾');
  assert.equal(rows.length, 2, '八分 + 十六分应为两道梁');
  assert.equal(rows[0].length, 1);
  assert.ok(near(rows[0][0].x, stems[0]), '主梁从组首开始');
  assert.ok(near(rows[0][0].x + rows[0][0].w, stems[2]), '主梁连到组尾');
  assert.equal(rows[1].length, 1);
  assert.ok(near(rows[1][0].x, stems[1]), '次梁从第一个十六分开始');
  assert.ok(near(rows[1][0].x + rows[1][0].w, stems[2]), '次梁连到第二个十六分');
});

test('前十六后八：次梁覆盖前两个十六分，八分不再单独断梁', () => {
  const { stems, rows, flags } = render(meter(4, 4), [note(0, 120), note(120, 120), note(240, 240)]);
  assert.equal(stems.length, 3);
  assert.equal(flags, 0);
  assert.equal(rows.length, 2);
  assert.ok(near(rows[0][0].x, stems[0]) && near(rows[0][0].x + rows[0][0].w, stems[2]), '主梁横跨三音');
  assert.equal(rows[1].length, 1);
  assert.ok(near(rows[1][0].x, stems[0]) && near(rows[1][0].x + rows[1][0].w, stems[1]), '次梁只连两个十六分');
});

test('附点八分 + 十六分：连成一梁，附点画在符干右侧梁上方，次梁用组内短梁收口', () => {
  const { stems, rows, dots, stemY, beams } = render(meter(4, 4), [note(0, 360, 1, true), note(360, 120)]);
  assert.equal(dots.length, 1, '附点八分应画出附点');
  const dot = dots[0];
  assert.ok(dot.x > stems[0] && dot.x < stems[1], '附点应在符干右侧、不得压到下一个音的符干');
  assert.ok(dot.y < stemY.bottom - 1, '附点应在符干底端上方');
  assert.ok(dot.y > stemY.bottom - 10, '附点应贴着梁，不要飘回谱体里');
  const primaryTop = Math.max(...beams.map((b) => b.y)); // y 越大越靠下，主梁在最下面
  assert.ok(dot.y < primaryTop, '附点应在主梁上方');
  assert.equal(stems.length, 2);
  assert.equal(rows.length, 2, '附点八分与十六分应连梁');
  const gap = stems[1] - stems[0];
  assert.ok(near(rows[0][0].x, stems[0]) && near(rows[0][0].x + rows[0][0].w, stems[1]), '主梁连接两音');
  const stub = rows[1][0];
  assert.equal(rows[1].length, 1, '只画一截短梁');
  assert.ok(near(stub.x + stub.w, stems[1]), '短梁从十六分向左伸出');
  assert.ok(stub.w >= 5 - EPS && stub.w <= 12 + EPS, `短梁长度应在 5–12 之间，实际 ${stub.w}`);
  assert.ok(stub.w < gap, '短梁不得连到邻音');
});

test('拍内夹休止：休止两侧不得连梁，孤立音改画符尾', () => {
  const { stems, beams, flags } = render(meter(4, 4), [
    note(0, 120), rest(120, 120), note(240, 120), note(360, 120)
  ]);
  assert.equal(stems.length, 3, '休止不占符干');
  assert.equal(flags, 2, '休止前的孤立十六分画两道符尾');
  assert.equal(beams.length, 2, '休止之后两个十六分照常连梁');
  for (const beam of beams) {
    assert.ok(beam.x > stems[0] + EPS, '任何梁都不得跨过休止');
  }
});

test('三十二分连三道梁，主梁一整段', () => {
  const { stems, rows, flags } = render(meter(4, 4), [
    note(0, 60), note(60, 60), note(120, 60), note(180, 60), note(240, 240), note(480, 480)
  ]);
  assert.equal(stems.length, 6);
  assert.equal(flags, 0);
  assert.equal(rows.length, 3, '三十二分三道梁');
  for (const row of rows) assert.equal(row.length, 1, '整段一根，不逐对拼接');
  // 主梁连到同拍组内的八分（stems[4]），次级梁只覆盖四个三十二分
  assert.ok(near(rows[0][0].x, stems[0]) && near(rows[0][0].x + rows[0][0].w, stems[4]), '主梁覆盖整组');
  for (const row of rows.slice(1)) {
    assert.ok(near(row[0].x, stems[0]) && near(row[0].x + row[0].w, stems[3]), '次级梁只覆盖三十二分');
  }
});

test('跨拍组的八分不连梁，各自用符尾', () => {
  const { stems, beams, flags } = render(meter(4, 4), [note(240, 240), note(480, 240)]);
  assert.equal(stems.length, 2);
  assert.equal(beams.length, 0, '第二拍起头的音不与前一拍连梁');
  assert.equal(flags, 2);
});

test('6/8 仍按 3+3 分组，跨组不连梁', () => {
  const { stems, beams } = render(meter(6, 8), [0, 240, 480, 720, 960, 1200].map((tick) => note(tick, 240)));
  assert.equal(stems.length, 6);
  assert.equal(beams.length, 2, '两组各一根主梁');
  assert.ok(near(beams[0].x, stems[0]) && near(beams[0].x + beams[0].w, stems[2]));
  assert.ok(near(beams[1].x, stems[3]) && near(beams[1].x + beams[1].w, stems[5]));
  assert.ok(beams[1].x > beams[0].x + beams[0].w, '两组之间留出断口');
});

test('记谱时值优先：duration 缺失时也不把三连音画成四分', () => {
  const items = [0, 160, 320].map((tick) => {
    const item = tupletNote(tick, 0);
    item.notated = 240;
    return item;
  });
  const { flags, rows, stems, beams } = render(meter(4, 4), items);
  assert.equal(stems.length, 3);
  assert.equal(rows.length, 1, '八分三连音按记谱时值只画一道梁');
  assert.equal(flags, 0);
  assert.ok(near(beams[0].x, stems[0]) && near(beams[0].x + beams[0].w, stems[2]));
});

// 三连音：八分三连音总时长压满一拍，第三个音常正好落在拍组边界上（如 0/240/480 的 3:2），
// 若只按拍组切梁就会把第三个音孤立成单符尾。同一个 tuplet 实例内必须连成一梁。
function tupletNote(tick, duration, num = 3, den = 2) {
  const item = note(tick, duration);
  item.modifiers = [...item.modifiers, { tuplet: { num, den } }];
  return item;
}

test('4/4 起拍三连音：三个音连成一梁，第三个音不孤立', () => {
  const { stems, beams, flags, rows } = render(meter(4, 4), [tupletNote(0, 160), tupletNote(160, 160), tupletNote(320, 160)]);
  assert.equal(stems.length, 3);
  assert.equal(rows.length, 1, '八分三连音只画一道梁');
  assert.equal(beams.length, 1, '一根主梁覆盖三个音');
  assert.equal(flags, 0, '不应出现孤立符尾');
  assert.ok(near(beams[0].x, stems[0]) && near(beams[0].x + beams[0].w, stems[2]));
});

test('三连音跨拍组边界：第三音在下一拍起头也照旧连梁', () => {
  const { stems, beams, flags } = render(meter(4, 4), [tupletNote(240, 160), tupletNote(400, 160), tupletNote(560, 160)]);
  assert.equal(stems.length, 3);
  assert.equal(beams.length, 1, '同一三连音跨拍组仍连成一梁');
  assert.equal(flags, 0);
  assert.ok(near(beams[0].x, stems[0]) && near(beams[0].x + beams[0].w, stems[2]));
});

test('连续两组三连音各自成梁，不并成一整条', () => {
  const items = [0, 160, 320, 480, 640, 800].map((tick) => tupletNote(tick, 160));
  const { stems, beams, flags } = render(meter(4, 4), items);
  assert.equal(stems.length, 6);
  assert.equal(flags, 0);
  assert.equal(beams.length, 2, '两组三连音各一根主梁');
  assert.ok(near(beams[0].x, stems[0]) && near(beams[0].x + beams[0].w, stems[2]));
  assert.ok(near(beams[1].x, stems[3]) && near(beams[1].x + beams[1].w, stems[5]));
});

test('12/8 按 3+3+3+3 分组，三连音压满一组时连成一梁', () => {
  const eighth = [0, 240, 480, 720, 960, 1200, 1440, 1680, 1920, 2160, 2400, 2640].map((tick) => note(tick, 240));
  const plain = render(meter(12, 8), eighth);
  assert.equal(plain.stems.length, 12);
  assert.equal(plain.beams.length, 4, '12/8 每三个八分一组，共四组');
  assert.ok(near(plain.beams[0].x, plain.stems[0]) && near(plain.beams[0].x + plain.beams[0].w, plain.stems[2]));
  assert.ok(near(plain.beams[3].x, plain.stems[9]) && near(plain.beams[3].x + plain.beams[3].w, plain.stems[11]));

  const triplet = render(meter(12, 8), [tupletNote(0, 160), tupletNote(160, 160), tupletNote(320, 160), note(720, 240)]);
  assert.equal(triplet.flags, 1, '只有跨组那一个八分改画符尾');
  assert.ok(near(triplet.beams[0].x, triplet.stems[0]) && near(triplet.beams[0].x + triplet.beams[0].w, triplet.stems[2]),
    '12/8 里的八分三连音不得被拍组边界切断');
});