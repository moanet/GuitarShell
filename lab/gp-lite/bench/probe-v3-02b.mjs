// V3-02b 验收（入口段）：App 模式下 #open 可见、#edit 隐藏、390 宽不横向溢出。
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const OUT = path.dirname(fileURLToPath(import.meta.url));
const ROOT = 'I:/My Projects/GuitarShell';
const LAB = path.join(ROOT, 'lab', 'gp-lite');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 29352;
const PLAYER = `${pathToFileURL(path.join(LAB, 'player.html')).href}?app=1`;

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

async function snapshot(cdp, name) {
  const data = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  mkdirSync(OUT, { recursive: true });
  const file = path.join(OUT, name);
  writeFileSync(file, Buffer.from(data.data, 'base64'));
  return file;
}

async function audit(cdp, width, name) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height: width === 390 ? 900 : 900,
    deviceScaleFactor: 1,
    mobile: width === 390
  });
  await cdp.send('Page.navigate', { url: PLAYER });
  await waitPlayer(cdp);
  const state = await evaluate(cdp, `(() => {
    const open = document.getElementById('open');
    const edit = document.getElementById('edit');
    const back = document.getElementById('app-back');
    const file = document.getElementById('file');
    const rect = open.getBoundingClientRect();
    const style = getComputedStyle(open);
    return {
      appMode: document.body.classList.contains('app-mode'),
      openDisplay: style.display,
      openWidth: rect.width,
      openHeight: rect.height,
      editDisplay: getComputedStyle(edit).display,
      backVisible: !back.hidden && getComputedStyle(back).display !== 'none',
      accept: file.getAttribute('accept'),
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth
    };
  })()`);
  expect(`${width} 宽 App 模式已生效`, state.appMode, JSON.stringify({ appMode: state.appMode }));
  expect(`${width} 宽 #open 可见可点`, state.openDisplay !== 'none' && state.openWidth > 0 && state.openHeight > 0,
    JSON.stringify({ display: state.openDisplay, width: state.openWidth, height: state.openHeight }));
  expect(`${width} 宽 #edit 仍隐藏`, state.editDisplay === 'none', JSON.stringify({ display: state.editDisplay }));
  expect(`${width} 宽 返回 App 可见`, state.backVisible, JSON.stringify({ backVisible: state.backVisible }));
  expect(`${width} 宽 文件选择接收 .gtm / .cho`, /\.gtm/.test(state.accept) && /\.cho/.test(state.accept),
    JSON.stringify({ accept: state.accept }));
  expect(`${width} 宽 文件选择允许 octet-stream`, /application\/octet-stream/.test(state.accept),
    JSON.stringify({ accept: state.accept }));
  expect(`${width} 宽 页面不横向溢出`, state.scrollWidth <= state.innerWidth,
    JSON.stringify({ scrollWidth: state.scrollWidth, innerWidth: state.innerWidth }));
  await snapshot(cdp, name);
}

async function auditDraft(cdp, width, name) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height: 900,
    deviceScaleFactor: 1,
    mobile: true
  });
  const source = readFileSync(path.join(LAB, 'samples', 'chordpro-8bars.cho'), 'utf8');
  await evaluate(cdp, `(() => {
    localStorage.setItem('gs-gp-lite-source', ${JSON.stringify(source)});
    localStorage.setItem('gs-gp-lite-name', '八小节弹唱骨架');
    localStorage.setItem('gs-gp-lite-format', 'cho');
  })()`);
  await cdp.send('Page.navigate', { url: `${PLAYER}&draft=1` });
  await waitPlayer(cdp, 'draft=1');
  const state = await evaluate(cdp, `(() => {
    const open = document.getElementById('open');
    const info = window.__m1.state();
    return {
      ...info,
      appMode: document.body.classList.contains('app-mode'),
      openDisplay: getComputedStyle(open).display
    };
  })()`);
  expect(`${width} 宽 App 模式 ?draft=1 读取书架 .cho`, state.appMode && state.mode === 'chordpro'
    && String(state.title || '').includes('八小节弹唱骨架'),
  JSON.stringify({ appMode: state.appMode, mode: state.mode, title: state.title }));
  expect(`${width} 宽 ?draft=1 仍保留打开入口`, state.openDisplay !== 'none',
    JSON.stringify({ display: state.openDisplay }));
  await snapshot(cdp, name);
}

async function main() {
  const profile = mkdtempSync(path.join(os.tmpdir(), 'gs-v3-02b-'));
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

    await audit(cdp, 390, 'v3-02b-open-390.png');
    await auditDraft(cdp, 390, 'v3-02b-cho-draft-390.png');
    await audit(cdp, 960, 'v3-02b-open-960.png');
    console.log('\nV3-02b 通过：App 模式 #open 可见、书架 .cho 草稿可读，390 / 960 无横向溢出。');
  } finally {
    edge.kill();
  }
}

main().catch((error) => {
  console.error(`\nV3-02b 入口段失败：${error.message}`);
  process.exit(1);
});
