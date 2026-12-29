// V3-04 验收：绝对 BPM 调速，播放 tick / 光标 / 页面跟随随 BPM 变化。
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { tmpRoot } from './_tmp.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const OUT = path.dirname(fileURLToPath(import.meta.url));
const ROOT = 'I:/My Projects/GuitarShell';
const GP_LITE = path.join(ROOT, 'gp-lite');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 29355;
const PLAYER = `${pathToFileURL(path.join(GP_LITE, 'player.html')).href}?app=1`;
const TAB = readFileSync(path.join(GP_LITE, 'samples', 'test-4bars.gtm'), 'utf8');
const CHO = readFileSync(path.join(GP_LITE, 'samples', 'chordpro-8bars.cho'), 'utf8');
const LONG_CHO = [
  '{title: 长谱 BPM 跟随}',
  '{tempo: 76}',
  '{key: C}',
  '{start_of_verse}',
  ...Array.from({ length: 40 }, (_, index) => `[C]第 ${index + 1} 行，用来验证 BPM 滚动跟随`),
  '{end_of_verse}'
].join('\n');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function expect(name, ok, detail = '') {
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ` · ${detail}` : ''}`);
  assert.ok(ok, `${name}${detail ? ` · ${detail}` : ''}`);
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (!message.id) return;
      const item = this.pending.get(message.id);
      if (!item) return;
      this.pending.delete(message.id);
      if (message.error) item.reject(new Error(message.error.message));
      else item.resolve(message.result);
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
}

async function waitForDebugPort() {
  for (let i = 0; i < 100; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (res.ok) {
        const info = await res.json();
        if (String(info.webSocketDebuggerUrl || '').includes(`:${PORT}/`)) return;
      }
    } catch { /* wait */ }
    await sleep(100);
  }
  throw new Error('Edge 调试端口未启动');
}

async function connectPage() {
  const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
  const pages = await res.json();
  const page = pages.find((item) => item.type === 'page');
  if (!page) throw new Error('没有可用的 page target');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  return new CDP(ws);
}

async function evaluate(cdp, expression) {
  const result = await cdp.send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
    userGesture: true
  });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Runtime.evaluate 失败');
  return result.result.value;
}

async function waitPlayer(cdp, expectedQuery = '') {
  for (let i = 0; i < 150; i += 1) {
    try {
      const state = await evaluate(cdp, `(() => {
        if (!window.__m1) return null;
        if (${JSON.stringify(expectedQuery)} && !location.search.includes(${JSON.stringify(expectedQuery)})) return null;
        return { ready: document.readyState === 'complete', ...window.__m1.state() };
      })()`);
      if (state?.ready) return state;
    } catch { /* navigating */ }
    await sleep(100);
  }
  throw new Error('player.html 未就绪');
}

async function setViewport(cdp, width, height) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: true
  });
}

async function state(cdp) {
  return evaluate(cdp, `(() => {
    const bpm = document.getElementById('bpm');
    const control = document.querySelector('.bpm-control');
    return {
      ...window.__m1.state(),
      bpmControlDisplay: control ? getComputedStyle(control).display : null,
      bpmInput: bpm.value,
      bpmMin: bpm.min,
      bpmMax: bpm.max,
      bpmStep: bpm.step,
      bpmDownDisabled: document.getElementById('bpm-down').disabled,
      bpmUpDisabled: document.getElementById('bpm-up').disabled,
      bpmResetHidden: document.getElementById('bpm-reset').hidden,
      speedSelect: document.getElementById('speed'),
      metaText: document.getElementById('meta').textContent.trim(),
      statusText: document.getElementById('status').textContent.trim(),
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth
    };
  })()`);
}

async function snapshot(cdp, name) {
  const data = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  mkdirSync(OUT, { recursive: true });
  const file = path.join(OUT, name);
  writeFileSync(file, Buffer.from(data.data, 'base64'));
  return file;
}

async function loadTab(cdp) {
  await evaluate(cdp, `(() => {
    document.getElementById('sound').checked = true;
    document.getElementById('metronome').checked = false;
    document.getElementById('countin-on').checked = false;
    document.getElementById('follow').checked = true;
    window.__m1.load(${JSON.stringify(TAB)}, '四小节 BPM.gtm');
    return true;
  })()`);
  await sleep(160);
}

async function prepareTab(cdp) {
  await setViewport(cdp, 960, 900);
  await cdp.send('Page.navigate', { url: `${PLAYER}&probe=bpm` });
  await waitPlayer(cdp);
  await loadTab(cdp);
}

async function setBpmInput(cdp, value) {
  return evaluate(cdp, `(() => {
    const input = document.getElementById('bpm');
    input.value = ${JSON.stringify(String(value))};
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return window.__m1.state();
  })()`);
}

async function auditControl(cdp) {
  const info = await state(cdp);
  expect('BPM 控件可见，百分比下拉已移除',
    info.bpmControlDisplay !== 'none' && info.speedSelect === null,
    JSON.stringify({ display: info.bpmControlDisplay, speedSelect: Boolean(info.speedSelect) }));
  expect('默认使用曲谱原速 84 BPM', info.bpm === 84 && info.baseBpm === 84 && info.bpmInput === '84',
    JSON.stringify({ bpm: info.bpm, baseBpm: info.baseBpm, input: info.bpmInput }));
  expect('BPM 范围 30–240，步进 1', info.bpmMin === '30' && info.bpmMax === '240' && info.bpmStep === '1',
    JSON.stringify({ min: info.bpmMin, max: info.bpmMax, step: info.bpmStep }));
  expect('原速时 meta 只显示一个 BPM', info.metaText.startsWith('84 BPM') && !/\/ 84 BPM/.test(info.metaText),
    info.metaText);
  expect('原速时复位按钮隐藏', info.bpmResetHidden === true, JSON.stringify({ hidden: info.bpmResetHidden }));
  expect('960 宽工具栏不横向溢出', info.scrollWidth <= info.innerWidth,
    JSON.stringify({ scrollWidth: info.scrollWidth, innerWidth: info.innerWidth }));
  await snapshot(cdp, 'v3-04-bpm-960.png');
}

async function auditCompactTab(cdp) {
  await setViewport(cdp, 390, 900);
  await loadTab(cdp);
  await setBpmInput(cdp, 60);
  const info = await state(cdp);
  expect('390 宽六线谱工具栏不横向溢出', info.scrollWidth <= info.innerWidth,
    JSON.stringify({ scrollWidth: info.scrollWidth, innerWidth: info.innerWidth }));
  await snapshot(cdp, 'v3-04-bpm-tab-390.png');
  await evaluate(cdp, `document.getElementById('bpm-reset').click()`);
}

async function auditStepsAndBounds(cdp) {
  await evaluate(cdp, `document.getElementById('bpm-down').click()`);
  let info = await state(cdp);
  expect('减号把 84 调到 83', info.bpm === 83 && info.bpmInput === '83', JSON.stringify({ bpm: info.bpm, input: info.bpmInput }));
  expect('偏离原速后显示 83 / 84 BPM 和原速复位',
    info.metaText.startsWith('83 / 84 BPM') && info.bpmResetHidden === false,
    JSON.stringify({ meta: info.metaText, resetHidden: info.bpmResetHidden }));

  await evaluate(cdp, `document.getElementById('bpm-up').click()`);
  info = await state(cdp);
  expect('加号回到 84 并隐藏原速复位', info.bpm === 84 && info.bpmResetHidden === true,
    JSON.stringify({ bpm: info.bpm, resetHidden: info.bpmResetHidden }));

  await setBpmInput(cdp, 60);
  info = await state(cdp);
  expect('输入 60 后状态栏显示 BPM 60 / 原速 84',
    info.bpm === 60 && /BPM 60/.test(info.statusText) && /原速 84/.test(info.statusText),
    JSON.stringify({ bpm: info.bpm, status: info.statusText }));
  expect('60 BPM 时 speed 比值兼容为 60 / 84', Math.abs(info.speed - 60 / 84) < 1e-9,
    JSON.stringify({ speed: info.speed }));

  await evaluate(cdp, `document.getElementById('bpm-reset').click()`);
  info = await state(cdp);
  expect('点原速回到 84 BPM', info.bpm === 84 && info.bpmInput === '84' && info.bpmResetHidden === true,
    JSON.stringify({ bpm: info.bpm, input: info.bpmInput, resetHidden: info.bpmResetHidden }));

  await setBpmInput(cdp, 29);
  const low = await state(cdp);
  expect('低于 30 BPM 被夹到 30，减号禁用', low.bpm === 30 && low.bpmDownDisabled === true,
    JSON.stringify({ bpm: low.bpm, downDisabled: low.bpmDownDisabled }));

  await setBpmInput(cdp, 241);
  const high = await state(cdp);
  expect('高于 240 BPM 被夹到 240，加号禁用', high.bpm === 240 && high.bpmUpDisabled === true,
    JSON.stringify({ bpm: high.bpm, upDisabled: high.bpmUpDisabled }));

  await setBpmInput(cdp, 60);
  const invalid = await setBpmInput(cdp, '');
  const afterInvalid = await state(cdp);
  expect('空输入不改变当前 BPM', afterInvalid.bpm === 60 && afterInvalid.bpmInput === '60',
    JSON.stringify({ bpm: afterInvalid.bpm, input: afterInvalid.bpmInput, raw: invalid }));
}

async function measureTick(cdp, bpm) {
  await loadTab(cdp);
  await setBpmInput(cdp, bpm);
  await evaluate(cdp, `window.__m1.play()`);
  await sleep(1200);
  const info = await state(cdp);
  await evaluate(cdp, `window.__m1.pause()`);
  await sleep(80);
  return info;
}

async function auditTiming(cdp) {
  const fast = await measureTick(cdp, 84);
  const slow = await measureTick(cdp, 60);
  expect('84 BPM 播放 1.2 s 后 tick 前进', fast.tick > 0 && fast.playing === true,
    JSON.stringify({ tick: fast.tick, playing: fast.playing }));
  expect('60 BPM 同一时长 tick 明显更少', slow.tick > 0 && slow.tick < fast.tick * 0.85 && slow.tick > fast.tick * 0.55,
    JSON.stringify({ fast: fast.tick, slow: slow.tick, ratio: slow.tick / fast.tick }));
}

async function auditPlayingChange(cdp) {
  await loadTab(cdp);
  await setBpmInput(cdp, 84);
  await evaluate(cdp, `window.__m1.play()`);
  await sleep(650);
  const changed = await setBpmInput(cdp, 60);
  const info = await state(cdp);
  expect('播放中改 BPM 会暂停并保留 tick',
    info.playing === false && info.paused === true && info.tick > 0,
    JSON.stringify({ playing: info.playing, paused: info.paused, tick: info.tick }));
  expect('暂停状态提示 BPM 60 与原速 84',
    /BPM 60/.test(info.statusText) && /原速 84/.test(info.statusText) && /点继续/.test(info.statusText),
    JSON.stringify({ status: info.statusText, changedTick: changed.tick }));
  await snapshot(cdp, 'v3-04-bpm-paused.png');

  await evaluate(cdp, `window.__m1.play()`);
  await sleep(500);
  const resumed = await state(cdp);
  await evaluate(cdp, `window.__m1.pause()`);
  expect('点继续后按新 BPM 播放', resumed.playing === true && Math.abs(resumed.tempo - 60) < 0.01,
    JSON.stringify({ playing: resumed.playing, tempo: resumed.tempo }));
}

async function measureScroll(cdp, bpm) {
  await evaluate(cdp, `window.__m1.loadChordPro(${JSON.stringify(LONG_CHO)}, '长谱 BPM.cho')`);
  await sleep(160);
  await setBpmInput(cdp, bpm);
  await evaluate(cdp, `window.__m1.play()`);
  await sleep(4000);
  const info = await state(cdp);
  await evaluate(cdp, `window.__m1.pause()`);
  await sleep(80);
  return info;
}

async function auditScroll(cdp) {
  await setViewport(cdp, 390, 300);
  await sleep(120);
  const fast = await measureScroll(cdp, 240);
  const slow = await measureScroll(cdp, 60);
  expect('240 BPM 长谱播放 4 s 后页面已跟随下滚', fast.scrollTop > 0,
    JSON.stringify({ scrollTop: fast.scrollTop, bar: fast.bar, tick: fast.tick }));
  expect('60 BPM 同一时长滚动明显更少', slow.scrollTop < fast.scrollTop * 0.6,
    JSON.stringify({ fast: fast.scrollTop, slow: slow.scrollTop }));
  expect('240 BPM 比 60 BPM 更早进入后续小节', fast.bar > slow.bar,
    JSON.stringify({ fastBar: fast.bar, slowBar: slow.bar, fastTick: fast.tick, slowTick: slow.tick }));
}

async function auditPausedChangeKeepsPosition(cdp) {
  await setViewport(cdp, 390, 300);
  await evaluate(cdp, `window.__m1.loadChordPro(${JSON.stringify(LONG_CHO)}, '长谱 BPM.cho')`);
  await sleep(160);
  await setBpmInput(cdp, 120);
  await evaluate(cdp, `window.__m1.play()`);
  await sleep(2600);
  await evaluate(cdp, `window.__m1.pause()`);
  await sleep(100);
  const before = await state(cdp);
  await setBpmInput(cdp, 76);
  const after = await state(cdp);
  expect('暂停时改回原速不丢播放位置', after.paused === true && after.tick === before.tick && after.bar === before.bar,
    JSON.stringify({ beforeTick: before.tick, afterTick: after.tick, beforeBar: before.bar, afterBar: after.bar }));
  expect('暂停时改回原速保留页面位置', after.scrollTop === before.scrollTop,
    JSON.stringify({ before: before.scrollTop, after: after.scrollTop }));
}

async function auditChordProUi(cdp) {
  await setViewport(cdp, 390, 900);
  await evaluate(cdp, `window.__m1.loadChordPro(${JSON.stringify(CHO)}, '八小节 BPM.cho')`);
  await sleep(160);
  const initial = await state(cdp);
  expect('.cho 也显示 BPM 控件并默认原速 76', initial.mode === 'chordpro' && initial.bpmControlDisplay !== 'none' && initial.bpm === 76,
    JSON.stringify({ mode: initial.mode, display: initial.bpmControlDisplay, bpm: initial.bpm }));
  await setBpmInput(cdp, 60);
  const info = await state(cdp);
  expect('.cho 改 60 后 meta 显示 60 / 76 BPM', info.metaText.startsWith('60 / 76 BPM'),
    info.metaText);
  expect('390 宽工具栏不横向溢出', info.scrollWidth <= info.innerWidth,
    JSON.stringify({ scrollWidth: info.scrollWidth, innerWidth: info.innerWidth }));
  await snapshot(cdp, 'v3-04-bpm-390.png');
}

async function auditResetOnLoad(cdp) {
  await cdp.send('Page.navigate', { url: `${PLAYER}&probe=bpm-reload` });
  await waitPlayer(cdp, 'probe=bpm-reload');
  await evaluate(cdp, `window.__m1.loadChordPro(${JSON.stringify(CHO)}, '八小节 BPM.cho')`);
  await sleep(160);
  const info = await state(cdp);
  expect('重新加载曲谱后回到原速，不记忆上次 BPM',
    info.bpm === 76 && info.baseBpm === 76 && info.bpmInput === '76',
    JSON.stringify({ bpm: info.bpm, baseBpm: info.baseBpm, input: info.bpmInput }));
}

async function main() {
  const profile = mkdtempSync(path.join(tmpRoot(), 'gs-v3-04-'));
  const edge = spawn(EDGE, [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--disable-gpu',
    '--hide-scrollbars',
    '--autoplay-policy=no-user-gesture-required',
    'about:blank'
  ], { stdio: 'ignore' });

  let errors = 0;
  try {
    await waitForDebugPort();
    const cdp = await connectPage();
    cdp.ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.method === 'Runtime.exceptionThrown') errors += 1;
      if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') errors += 1;
    });
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    await prepareTab(cdp);
    await auditControl(cdp);
    await auditCompactTab(cdp);
    await auditStepsAndBounds(cdp);
    await auditTiming(cdp);
    await auditPlayingChange(cdp);
    await auditScroll(cdp);
    await auditPausedChangeKeepsPosition(cdp);
    await auditChordProUi(cdp);
    await auditResetOnLoad(cdp);
    expect('全程 0 个控制台 / 运行时错误', errors === 0, JSON.stringify({ errors }));
    console.log('\nV3-04 通过：BPM 是唯一速度源，光标与页面跟随随 BPM 变化。');
  } finally {
    edge.kill();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
