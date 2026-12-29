// V2-01A 播放线模式接口验收：默认 tick 行为不变，tick / chord 可切换，chord 暂不绘制。
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { tmpRoot } from './_tmp.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const OUT = path.dirname(fileURLToPath(import.meta.url));
const ROOT = 'I:/My Projects/GuitarShell';
const GP_LITE = path.join(ROOT, 'gp-lite');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 29345;
const PAGE = pathToFileURL(path.join(GP_LITE, 'player.html')).href;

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
    this.events = [];
    ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (!message.id) {
        this.events.push(message);
        return;
      }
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
  close() { this.ws.close(); }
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

async function waitReady(cdp) {
  for (let i = 0; i < 150; i += 1) {
    const state = await evaluate(cdp, `(() => {
      if (!window.__m1) return null;
      const s = window.__m1.state();
      return { ready: document.readyState === 'complete' && s.measures > 0, ...s };
    })()`);
    if (state?.ready) return state;
    await sleep(100);
  }
  throw new Error('player.html 未就绪');
}

async function snapshot(cdp, name) {
  const data = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  mkdirSync(OUT, { recursive: true });
  const file = path.join(OUT, name);
  writeFileSync(file, Buffer.from(data.data, 'base64'));
  return file;
}

async function playheadState(cdp) {
  return evaluate(cdp, `(() => {
    const line = document.querySelector('[data-role="playhead"]');
    const state = window.__m1.state();
    return {
      state,
      line: line ? {
        x1: Number(line.getAttribute('x1')),
        y1: Number(line.getAttribute('y1')),
        x2: Number(line.getAttribute('x2')),
        y2: Number(line.getAttribute('y2'))
      } : null,
      lineCount: document.querySelectorAll('[data-role="playhead"]').length
    };
  })()`);
}

async function main() {
  const profile = mkdtempSync(path.join(tmpRoot(), 'gs-v2-01a-'));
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

  try {
    await waitForDebugPort();
    const cdp = await connectPage();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 780,
      deviceScaleFactor: 1,
      mobile: true
    });
    await cdp.send('Page.navigate', { url: PAGE });
    const initial = await waitReady(cdp);

    expect('默认播放线模式是 tick', initial.playheadMode === 'tick', initial.playheadMode);
    expect('初始未播放时没有播放线', initial.playhead === false);

    await evaluate(cdp, `(() => {
      const on = document.getElementById('countin-on');
      on.checked = false;
      on.dispatchEvent(new Event('change'));
    })()`);
    await sleep(100);
    await evaluate(cdp, `(async () => { await window.__m1.play(); })()`);
    await sleep(700);
    await evaluate(cdp, `window.__m1.pause()`);
    await sleep(100);

    const tick = await playheadState(cdp);
    expect('tick 模式播放后画出竖线', tick.state.playhead === true && tick.lineCount === 1, JSON.stringify(tick.state));
    expect('播放线是竖线，且跨出六线谱高度', tick.line && tick.line.x1 === tick.line.x2 && tick.line.y2 > tick.line.y1,
      JSON.stringify(tick.line));
    expect('tick 模式暂停位置大于 0', tick.state.tick > 0, String(tick.state.tick));
    await snapshot(cdp, 'v2-01a-playhead-tick-390.png');

    const switched = await evaluate(cdp, `(() => {
      const ok = window.__m1.setPlayheadMode('chord');
      return { ok, ...window.__m1.state() };
    })()`);
    const chord = await playheadState(cdp);
    expect('可切到 chord 模式', switched.ok === true && chord.state.playheadMode === 'chord', chord.state.playheadMode);
    expect('chord 模式暂不绘制播放线', chord.state.playhead === false && chord.lineCount === 0, JSON.stringify(chord));
    expect('切模式后 tick 不丢', chord.state.tick === tick.state.tick, `${tick.state.tick} -> ${chord.state.tick}`);

    const restored = await evaluate(cdp, `(() => {
      const ok = window.__m1.setPlayheadMode('tick');
      return { ok, ...window.__m1.state() };
    })()`);
    const same = await playheadState(cdp);
    expect('可切回 tick 模式并立即重画', restored.ok === true && same.state.playhead === true && same.lineCount === 1,
      JSON.stringify(same.state));
    expect('切回后仍在同一 tick', same.state.tick === tick.state.tick, `${tick.state.tick} -> ${same.state.tick}`);
    expect('切回后坐标与切换前一致',
      JSON.stringify(same.line) === JSON.stringify(tick.line),
      `${JSON.stringify(tick.line)} -> ${JSON.stringify(same.line)}`);

    await evaluate(cdp, `(async () => { await window.__m1.play(); })()`);
    await sleep(500);
    await evaluate(cdp, `window.__m1.setPlayheadMode('chord')`);
    await sleep(200);
    const liveChord = await playheadState(cdp);
    expect('播放中切到 chord 不打断播放', liveChord.state.playing === true && liveChord.lineCount === 0,
      JSON.stringify({ playing: liveChord.state.playing, lineCount: liveChord.lineCount }));
    await evaluate(cdp, `window.__m1.setPlayheadMode('tick')`);
    await sleep(300);
    const liveTick = await playheadState(cdp);
    expect('播放中切回 tick 会继续画线', liveTick.state.playing === true && liveTick.state.playhead === true && liveTick.lineCount === 1,
      JSON.stringify({ playing: liveTick.state.playing, playhead: liveTick.state.playhead }));
    await evaluate(cdp, `window.__m1.pause()`);
    await sleep(100);

    const invalid = await evaluate(cdp, `(() => {
      const ok = window.__m1.setPlayheadMode('rect');
      return { ok, mode: window.__m1.playheadMode() };
    })()`);
    expect('非法模式被拒绝', invalid.ok === false && invalid.mode === 'tick', JSON.stringify(invalid));

    const errors = cdp.events.filter((message) => {
      if (message.method === 'Runtime.exceptionThrown') return true;
      if (message.method === 'Log.entryAdded') return message.params?.entry?.level === 'error';
      if (message.method === 'Runtime.consoleAPICalled') return message.params?.type === 'error';
      return false;
    });
    expect('全程 0 个控制台 / 运行时错误', errors.length === 0, JSON.stringify(errors.map((item) => item.method)));

    cdp.close();
    console.log('\nV2-01A 通过：tick 播放线行为不变，chord 接口可切换且暂不绘制。');
  } finally {
    edge.kill();
    await sleep(300);
    try { rmSync(profile, { recursive: true, force: true }); } catch { /* Edge 可能仍占用临时目录 */ }
  }
}

main().catch((err) => {
  console.error(err.stack || err.message);
  process.exitCode = 1;
});
