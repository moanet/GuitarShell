// V3-03 验收：变调夹只偏移播放音高，不改谱面 / 和弦名 / Parser。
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
const PORT = 29354;
const PLAYER = `${pathToFileURL(path.join(GP_LITE, 'player.html')).href}?app=1`;
const TAB = readFileSync(path.join(GP_LITE, 'samples', 'test-4bars.gtm'), 'utf8');
const CHO = readFileSync(path.join(GP_LITE, 'samples', 'chordpro-8bars.cho'), 'utf8');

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
    const capo = document.getElementById('capo');
    const capoSection = capo.closest('.more-section') || capo;
    return {
      ...window.__m1.state(),
      bodyClass: document.body.className,
      capoClass: capoSection.className,
      capoDisplay: getComputedStyle(capoSection).display,
      capoValue: capo.value,
      capoOptions: [...capo.options].map((option) => [option.value, option.textContent.trim()]),
      sound: document.getElementById('sound').checked,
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

async function prepareTab(cdp) {
  await setViewport(cdp, 960, 900);
  await cdp.send('Page.navigate', { url: `${PLAYER}&probe=capo` });
  await waitPlayer(cdp);
  await evaluate(cdp, `(() => {
    localStorage.removeItem('gs-player-capo');
    document.getElementById('sound').checked = true;
    document.getElementById('metronome').checked = false;
    document.getElementById('countin-on').checked = false;
    document.getElementById('follow').checked = false;
    window.__m1.load(${JSON.stringify(TAB)}, '四小节变调夹.gtm');
    return true;
  })()`);
  await sleep(200);
}

async function firstNote(cdp) {
  await evaluate(cdp, `(() => {
    window.__m1.load(${JSON.stringify(TAB)}, '四小节变调夹.gtm');
    document.getElementById('sound').checked = true;
    document.getElementById('metronome').checked = false;
    document.getElementById('countin-on').checked = true;
    document.getElementById('countin').value = '1';
    window.__m1.play();
    return true;
  })()`);
  await sleep(3800);
  const info = await state(cdp);
  await evaluate(cdp, `window.__m1.pause()`);
  await sleep(80);
  return info;
}

async function auditCapoUnit(cdp) {
  const info = await state(cdp);
  expect('变调夹控件可见', info.capoDisplay !== 'none', JSON.stringify({ display: info.capoDisplay }));
  expect('变调夹范围 0–7 品，0 显示“关”',
    JSON.stringify(info.capoOptions) === JSON.stringify([
      ['0', '关'], ['1', '1 品'], ['2', '2 品'], ['3', '3 品'],
      ['4', '4 品'], ['5', '5 品'], ['6', '6 品'], ['7', '7 品']
    ]), JSON.stringify(info.capoOptions));
  expect('默认原调', info.capo === 0 && info.capoValue === '0' && info.capoLabel === '关',
    JSON.stringify({ capo: info.capo, value: info.capoValue, label: info.capoLabel }));

  const map = await evaluate(cdp, `({
    open: window.__m1.capoMidi(40),
    third: (() => { window.__m1.setCapo(3); return window.__m1.capoMidi(40); })(),
    clampHigh: window.__m1.capoMidi(126),
    clampLow: (() => { window.__m1.setCapo(0); const value = window.__m1.capoMidi(-5); window.__m1.setCapo(3); return value; })(),
    invalid: window.__m1.capoMidi('x')
  })`);
  expect('变调夹 3 品把 MIDI 40 变为 43', map.open === 40 && map.third === 43,
    JSON.stringify(map));
  expect('变调夹不越过 MIDI 0–127', map.clampHigh === 127 && map.clampLow === 0 && map.invalid === null,
    JSON.stringify(map));

  await evaluate(cdp, `window.__m1.setCapo(0)`);
  await sleep(60);
  await snapshot(cdp, 'v3-03-capo-960.png');
}

async function auditPlaybackPitch(cdp) {
  const open = await firstNote(cdp);
  expect('原调能产生音符', Number.isFinite(open.firstNoteMidi), JSON.stringify({ firstNoteMidi: open.firstNoteMidi }));
  expect('原调第一个音保持谱面 MIDI', open.firstNoteMidi === 40, JSON.stringify({ firstNoteMidi: open.firstNoteMidi }));

  await evaluate(cdp, `window.__m1.setCapo(3)`);
  const third = await firstNote(cdp);
  expect('3 品第一个音实际升高 3 个半音', third.firstNoteMidi === open.firstNoteMidi + 3,
    JSON.stringify({ open: open.firstNoteMidi, third: third.firstNoteMidi, capo: third.capo }));
  expect('3 品状态与控件一致', third.capo === 3 && third.capoValue === '3' && third.capoLabel === '3 品',
    JSON.stringify({ capo: third.capo, value: third.capoValue, label: third.capoLabel }));

  const notesBefore = await state(cdp);
  expect('谱面音符数不因变调夹改变', JSON.stringify(notesBefore.notes) === JSON.stringify(open.notes),
    JSON.stringify({ open: open.notes, third: notesBefore.notes }));

  await evaluate(cdp, `window.__m1.setCapo(0)`);
  await sleep(60);
}

async function auditPlayingPause(cdp) {
  await evaluate(cdp, `(() => {
    window.__m1.setCapo(0);
    window.__m1.play();
    return true;
  })()`);
  await sleep(700);
  const before = await state(cdp);
  const changed = await evaluate(cdp, `(() => {
    const capo = document.getElementById('capo');
    capo.value = '2';
    capo.dispatchEvent(new Event('change', { bubbles: true }));
    return window.__m1.state();
  })()`);
  expect('播放中改变调夹会暂停', before.playing === true && changed.playing === false && changed.paused === true,
    JSON.stringify({ before: before.playing, after: changed.playing, paused: changed.paused }));
  expect('暂停状态保留位置并提示变调夹', changed.tick > 0 && /变调夹 2 品/.test(changed.status),
    JSON.stringify({ tick: changed.tick, status: changed.status }));
  await snapshot(cdp, 'v3-03-capo-paused.png');
}

async function auditChordPro(cdp) {
  await setViewport(cdp, 390, 900);
  await evaluate(cdp, `(() => {
    localStorage.setItem('gs-gp-lite-source', ${JSON.stringify(CHO)});
    localStorage.setItem('gs-gp-lite-name', '八小节弹唱.cho');
    localStorage.setItem('gs-gp-lite-format', 'cho');
  })()`);
  await cdp.send('Page.navigate', { url: `${PLAYER}&draft=1&probe=cho` });
  await waitPlayer(cdp, 'draft=1');
  const info = await state(cdp);
  expect('ChordPro 模式隐藏变调夹', info.mode === 'chordpro' && info.capoDisplay === 'none',
    JSON.stringify({ mode: info.mode, display: info.capoDisplay, bodyClass: info.bodyClass, capoClass: info.capoClass }));
  expect('.cho 不产生音符事件，变调夹没有可偏移对象', info.events.notes === 0,
    JSON.stringify(info.events));
  expect('变调夹值仍保留在偏好中', info.capo === 2 && info.capoValue === '2',
    JSON.stringify({ capo: info.capo, value: info.capoValue }));
  expect('390 宽 ChordPro 不横向溢出', info.scrollWidth <= info.innerWidth,
    JSON.stringify({ scrollWidth: info.scrollWidth, innerWidth: info.innerWidth }));
  await snapshot(cdp, 'v3-03-cho-390.png');
}

async function auditPersist(cdp) {
  await cdp.send('Page.navigate', { url: `${PLAYER}&probe=persist` });
  await waitPlayer(cdp, 'probe=persist');
  await setViewport(cdp, 390, 900);
  await sleep(120);
  const info = await state(cdp);
  expect('变调夹 2 品刷新后保留', info.capo === 2 && info.capoValue === '2' && info.capoLabel === '2 品',
    JSON.stringify({ capo: info.capo, value: info.capoValue }));
  expect('390 宽六线谱不横向溢出', info.scrollWidth <= info.innerWidth,
    JSON.stringify({ scrollWidth: info.scrollWidth, innerWidth: info.innerWidth }));
  await snapshot(cdp, 'v3-03-capo-390.png');
  await evaluate(cdp, `window.__m1.setCapo(0)`);
  await sleep(60);
  const reset = await state(cdp);
  expect('变调夹可回到关', reset.capo === 0 && reset.capoValue === '0',
    JSON.stringify({ capo: reset.capo, value: reset.capoValue }));
}

async function main() {
  const profile = mkdtempSync(path.join(tmpRoot(), 'gs-v3-03-'));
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
    await auditCapoUnit(cdp);
    await auditPlaybackPitch(cdp);
    await auditPlayingPause(cdp);
    await auditChordPro(cdp);
    await auditPersist(cdp);
    expect('全程 0 个控制台 / 运行时错误', errors === 0, JSON.stringify({ errors }));
    console.log('\nV3-03 通过：变调夹只移播放音高，谱面 / 和弦名 / Parser 未动。');
  } finally {
    edge.kill();
  }
}

main().catch((error) => {
  console.error(`\nV3-03 失败：${error.message}`);
  process.exit(1);
});
