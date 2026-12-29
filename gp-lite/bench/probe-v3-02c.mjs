// V3-02c 验收：120 小节长谱、旋转连续、深色模式、390 宽 App 只读。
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
const PORT = 29353;
const PLAYER = `${pathToFileURL(path.join(GP_LITE, 'player.html')).href}?app=1`;
const SAMPLE = readFileSync(path.join(GP_LITE, 'samples', 'chordpro-8bars.cho'), 'utf8');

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
    const stage = document.getElementById('stage');
    return {
      ...window.__m1.state(),
      appMode: document.body.classList.contains('app-mode'),
      editDisplay: getComputedStyle(document.getElementById('edit')).display,
      openDisplay: getComputedStyle(document.getElementById('open')).display,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      stageClientHeight: stage.clientHeight,
      stageScrollHeight: stage.scrollHeight,
      cpLines: document.querySelectorAll('.cp-line').length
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

function longChordPro(bars = 120, tempo = 120) {
  const lines = [];
  for (let i = 1; i <= bars; i += 1) {
    lines.push(`[C]第 ${i} 小节 [G]长谱滚动 [Am]保持节拍 [F]继续向前`);
  }
  return `{title: 长谱 ${bars} 小节}\n{tempo: ${tempo}}\n{start_of_verse}\n${lines.join('\n')}\n{end_of_verse}`;
}

function fastChordPro(bars = 16, tempo = 240) {
  const lines = [];
  for (let i = 1; i <= bars; i += 1) {
    lines.push(`[C]第 ${i} 小节 [G]旋转连续 [Am]和弦不丢 [F]位置不跳`);
  }
  return `{title: 旋转连续 ${bars} 小节}\n{tempo: ${tempo}}\n{start_of_verse}\n${lines.join('\n')}\n{end_of_verse}`;
}

async function auditLong(cdp) {
  await setViewport(cdp, 390, 900);
  await cdp.send('Page.navigate', { url: `${PLAYER}&probe=long` });
  await waitPlayer(cdp);
  const text = longChordPro();
  const loadMs = await evaluate(cdp, `(() => {
    const start = performance.now();
    window.__m1.loadChordPro(${JSON.stringify(text)}, '长谱-120.cho');
    return performance.now() - start;
  })()`);
  await sleep(150);
  const info = await state(cdp);
  expect('120 小节长谱可加载', info.mode === 'chordpro' && info.chordpro?.barCount === 120
    && info.cpLines === 120, JSON.stringify({ bars: info.chordpro?.barCount, lines: info.cpLines, loadMs }));
  expect('120 小节加载耗时 < 1500ms', loadMs < 1500, JSON.stringify({ loadMs: Math.round(loadMs) }));
  expect('120 小节页面不横向溢出', info.scrollWidth <= info.innerWidth,
    JSON.stringify({ scrollWidth: info.scrollWidth, innerWidth: info.innerWidth }));
  expect('120 小节可纵向滚动', info.stageScrollHeight > info.stageClientHeight * 3,
    JSON.stringify({ scrollHeight: info.stageScrollHeight, clientHeight: info.stageClientHeight }));

  const scroll = await evaluate(cdp, `(async () => {
    const stage = document.getElementById('stage');
    const start = performance.now();
    stage.scrollTop = stage.scrollHeight;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const lines = document.querySelectorAll('.cp-line');
    const last = lines[lines.length - 1].getBoundingClientRect();
    const box = stage.getBoundingClientRect();
    return {
      ms: performance.now() - start,
      top: stage.scrollTop,
      lastVisible: last.bottom <= box.bottom + 2 && last.top >= box.top - 2
    };
  })()`);
  expect('120 小节滚动到底部且末行可见', scroll.top > 0 && scroll.lastVisible,
    JSON.stringify({ top: scroll.top, lastVisible: scroll.lastVisible }));
  expect('120 小节滚动两帧内完成', scroll.ms < 500, JSON.stringify({ ms: Math.round(scroll.ms) }));

  await evaluate(cdp, `document.getElementById('metronome').checked = true; window.__m1.play()`);
  await sleep(2800);
  const playing = await state(cdp);
  expect('120 小节播放启动且不越界', playing.playing && playing.chordpro?.barCount === 120
    && playing.events?.total === 480, JSON.stringify({ playing: playing.playing, events: playing.events }));
  expect('120 小节播放状态显示总小节数', /\/ 120 小节/.test(playing.status), playing.status);
  await snapshot(cdp, 'v3-02c-long-120-390.png');
  await evaluate(cdp, 'window.__m1.pause()');
}

async function auditRotation(cdp) {
  await setViewport(cdp, 390, 900);
  await cdp.send('Page.navigate', { url: `${PLAYER}&probe=rotate` });
  await waitPlayer(cdp);
  await evaluate(cdp, `window.__m1.loadChordPro(${JSON.stringify(fastChordPro())}, '旋转连续.cho')`);
  await sleep(100);
  await evaluate(cdp, 'window.__m1.play()');
  await sleep(4500);
  const before = await state(cdp);
  expect('旋转前已播放到后续小节', before.playing && before.bar >= 2,
    JSON.stringify({ bar: before.bar, chord: before.chord, tick: before.tick }));

  await setViewport(cdp, 900, 390);
  await sleep(650);
  const landscape = await state(cdp);
  expect('横屏旋转后继续播放', landscape.playing && landscape.bar >= before.bar
    && landscape.tick >= before.tick, JSON.stringify({
    before: { bar: before.bar, chord: before.chord, tick: before.tick },
    landscape: { bar: landscape.bar, chord: landscape.chord, tick: landscape.tick, playing: landscape.playing }
  }));
  await snapshot(cdp, 'v3-02c-rotate-900x390.png');

  await evaluate(cdp, 'window.__m1.pause()');
  const paused = await state(cdp);
  await setViewport(cdp, 390, 900);
  await sleep(650);
  const portrait = await state(cdp);
  expect('暂停后旋转竖屏位置不丢', !portrait.playing && portrait.bar === paused.bar
    && portrait.chord === paused.chord && portrait.tick === paused.tick, JSON.stringify({
    paused: { bar: paused.bar, chord: paused.chord, tick: paused.tick },
    portrait: { bar: portrait.bar, chord: portrait.chord, tick: portrait.tick }
  }));
  await snapshot(cdp, 'v3-02c-rotate-390x900.png');
}

async function auditTheme(cdp) {
  await setViewport(cdp, 390, 900);
  await evaluate(cdp, `(() => {
    localStorage.setItem('gs-gp-lite-source', ${JSON.stringify(SAMPLE)});
    localStorage.setItem('gs-gp-lite-name', '深色弹唱.cho');
    localStorage.setItem('gs-gp-lite-format', 'cho');
    localStorage.setItem('gs_theme', 'deep');
  })()`);
  await cdp.send('Page.navigate', { url: `${PLAYER}&draft=1&probe=dark` });
  await waitPlayer(cdp, 'draft=1');
  const dark = await evaluate(cdp, `(() => {
    const body = getComputedStyle(document.body);
    const stage = getComputedStyle(document.querySelector('.viewer'));
    const play = getComputedStyle(document.getElementById('play'));
    return {
      theme: document.documentElement.dataset.theme,
      bg: body.backgroundColor,
      color: body.color,
      stageBg: stage.backgroundColor,
      playColor: play.color,
      mode: window.__m1.state().mode
    };
  })()`);
  expect('深色主题生效', dark.theme === 'deep' && dark.bg === 'rgb(18, 17, 16)'
    && dark.color === 'rgb(234, 227, 217)' && dark.stageBg === 'rgb(23, 20, 17)',
  JSON.stringify(dark));
  expect('深色弹唱谱仍按 ChordPro', dark.mode === 'chordpro', JSON.stringify({ mode: dark.mode }));
  await evaluate(cdp, 'window.__m1.play()');
  await sleep(1200);
  await snapshot(cdp, 'v3-02c-dark-390.png');

  await evaluate(cdp, `localStorage.setItem('gs_theme', 'light')`);
  await cdp.send('Page.navigate', { url: `${PLAYER}&draft=1&probe=light` });
  await waitPlayer(cdp, 'draft=1');
  const light = await evaluate(cdp, `(() => {
    const body = getComputedStyle(document.body);
    return { theme: document.documentElement.dataset.theme, bg: body.backgroundColor };
  })()`);
  expect('浅色主题保持原样', light.theme === 'light' && light.bg === 'rgb(244, 241, 234)',
    JSON.stringify(light));
}

async function auditApp390(cdp) {
  await setViewport(cdp, 390, 900);
  await evaluate(cdp, `(() => {
    localStorage.setItem('gs_theme', 'light');
    localStorage.setItem('gs-gp-lite-source', ${JSON.stringify(SAMPLE)});
    localStorage.setItem('gs-gp-lite-name', '只读弹唱.cho');
    localStorage.setItem('gs-gp-lite-format', 'cho');
  })()`);
  await cdp.send('Page.navigate', { url: `${PLAYER}&draft=1&probe=app390` });
  await waitPlayer(cdp, 'draft=1');
  const info = await state(cdp);
  expect('390 宽 App 内无编辑入口', info.appMode && info.editDisplay === 'none',
    JSON.stringify({ appMode: info.appMode, editDisplay: info.editDisplay }));
  expect('390 宽 App 内 .cho 只读可播且不显示打开入口', info.mode === 'chordpro' && info.openDisplay === 'none',
    JSON.stringify({ mode: info.mode, openDisplay: info.openDisplay }));
  expect('390 宽 App 页面不横向溢出', info.scrollWidth <= info.innerWidth,
    JSON.stringify({ scrollWidth: info.scrollWidth, innerWidth: info.innerWidth }));
}

async function main() {
  const profile = mkdtempSync(path.join(tmpRoot(), 'gs-v3-02c-'));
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

    await auditLong(cdp);
    await auditRotation(cdp);
    await auditTheme(cdp);
    await auditApp390(cdp);
    expect('全程 0 个控制台 / 运行时错误', errors === 0, JSON.stringify({ errors }));
    console.log('\nV3-02c 通过：120 小节长谱、旋转连续、深色模式与 390 宽 App 只读均正常。');
  } finally {
    edge.kill();
  }
}

main().catch((error) => {
  console.error(`\nV3-02c 失败：${error.message}`);
  process.exit(1);
});
