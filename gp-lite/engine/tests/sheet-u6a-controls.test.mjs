// U6 · 第一批（自绘 checkbox / range / 文本数字输入）
// 约束：勾选框与滑杆不再交给系统绘制；数字输入去掉原生 spinner 与系统校验气泡，
// 越界只在页内描边 + 行内提示；数据读写仍走原生 input 的 value / checked。

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const template = readFileSync(`${HERE}../pages/player.template.html`, 'utf8');

let pass = 0;
const fail = [];
function test(name, fn) {
  try { fn(); pass += 1; console.log(`  ok   ${name}`); }
  catch (err) { fail.push(name); console.log(`  FAIL ${name}\n       ${err.message}`); }
}

test('6 个勾选框都有自绘块，且原生 input 仍保留语义', () => {
  const boxes = template.match(/<input id="(follow|metronome|countin-on|sound|loop|accel)" type="checkbox"[^>]*>/g) || [];
  assert.equal(boxes.length, 6, `应有 6 个 checkbox，实际 ${boxes.length}`);
  const visuals = template.match(/<span class="check-visual" aria-hidden="true"><\/span>/g) || [];
  assert.equal(visuals.length, 6, `自绘块应 6 个，实际 ${visuals.length}`);
  for (const box of boxes) {
    assert.ok(box.includes('type="checkbox"'), '原生 checkbox 类型未保留');
  }
});

test('勾选框视觉 20×20，命中盒 44 高且透明覆盖', () => {
  assert.match(template, /\.check-visual \{[\s\S]*?width: 20px;[\s\S]*?height: 20px;/);
  assert.match(template, /\.check input \{[\s\S]*?height: 44px;[\s\S]*?opacity: 0;/);
  assert.match(template, /\.check input:checked \+ \.check-visual \{[\s\S]*?background: var\(--accent\)/);
  assert.match(template, /\.check-visual::after \{[\s\S]*?border-left: 2px solid var\(--on-primary\)/);
  assert.match(template, /\.check:has\(input:focus-visible\) \.check-visual \{[\s\S]*?outline: 2px solid var\(--accent\)/);
});

test('滑杆 appearance:none，轨道 4 高、拇指 18 圆，Webkit 与 Firefox 都有', () => {
  assert.match(template, /input\[type="range"\] \{[\s\S]*?-webkit-appearance: none;[\s\S]*?appearance: none;/);
  assert.match(template, /input\[type="range"\]::-webkit-slider-runnable-track \{[\s\S]*?height: 4px;[\s\S]*?var\(--range-fill/);
  assert.match(template, /input\[type="range"\]::-webkit-slider-thumb \{[\s\S]*?width: 18px;[\s\S]*?height: 18px;/);
  assert.match(template, /input\[type="range"\]::-moz-range-thumb \{[\s\S]*?width: 18px;/);
  assert.match(template, /function paintRange\(el\)[\s\S]*?--range-fill/);
  assert.match(template, /paintAllRanges\(\);/);
});

test('数字输入全部改 text + inputmode，type=number 清零', () => {
  assert.equal((template.match(/type="number"/g) || []).length, 0, '仍有 type="number"');
  for (const id of ['bpm', 'accel-target', 'accel-every', 'accel-step']) {
    const line = template.match(new RegExp(`id="${id}"[^>]*`))[0];
    assert.ok(line.includes('type="text"'), `${id} 未改 type=text`);
    assert.ok(line.includes('inputmode="numeric"'), `${id} 缺 inputmode`);
    assert.ok(line.includes('data-min=') && line.includes('data-max='), `${id} 缺值域声明`);
  }
});

test('越界只做行内提示，不依赖系统 :invalid 气泡', () => {
  assert.match(template, /function attachNumericField\(input\)[\s\S]*?is-invalid/);
  assert.match(template, /\.field-hint \{[\s\S]*?color: var\(--danger-text\)/);
  assert.match(template, /\.bpm-input\.is-invalid,[\s\S]*?\.mini-input\.is-invalid \{[\s\S]*?outline: 1px solid var\(--danger-text\)/);
  assert.equal(/input:invalid|:invalid \{/.test(template), false, '仍引用系统 :invalid');
  const vars = { bpm: 'bpmInput', 'accel-target': 'accelTargetInput', 'accel-every': 'accelEveryInput', 'accel-step': 'accelStepInput' };
  for (const [id, varName] of Object.entries(vars)) {
    assert.match(template, new RegExp(`attachNumericField\\(${varName}\\)`), `${id} 未接入校验`);
  }
});

test('1b：预备拍固定 1 小节且默认不勾，节拍器 / 预备拍勾选记忆', () => {
  const countinInput = template.match(/<input id="countin-on" type="checkbox"[^>]*>/)[0];
  assert.ok(!/checked/.test(countinInput), '预备拍默认应不勾选（HTML 无 checked）');
  assert.ok(!/id="countin-choice"/.test(template), '不应再有预备拍长度选择器宿主');
  assert.ok(!/countInSelect/.test(template), '不应再引用 countInSelect');
  assert.match(template, /function currentCountInBars\(\) \{[\s\S]*?return countInOn\.checked \? 1 : 0;/);
  assert.match(template, /const METRONOME_PREF_KEY = 'gs-player-metronome'/);
  assert.match(template, /function saveMetronomePref\(\)/);
  assert.match(template, /function loadMetronomePref\(\)/);
  assert.match(template, /metronomeBox\.addEventListener\('change', \(\) => \{\s*saveMetronomePref\(\)/);
  assert.match(template, /loadCountInPref\(\);\s*loadMetronomePref\(\);/);
  assert.match(template, /countInOn\.checked = Boolean\(pref && pref\.on === true\)/);
});

console.log(`\nU6a: ${pass} 通过，${fail.length} 失败`);
if (fail.length) process.exitCode = 1;
