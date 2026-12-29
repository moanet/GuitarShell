// V2-00 模板归位验收：从模板重建 editor.html 后，用真实「导入文本」弹窗导入三份 M8 样谱。
// 只验证编辑器构建源与导入链路，不改 parser。

import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { tmpRoot } from './_tmp.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const OUT = path.dirname(fileURLToPath(import.meta.url));
const ROOT = 'I:/My Projects/GuitarShell';
const GP_LITE = path.join(ROOT, 'gp-lite');
const SAMPLES = path.join(ROOT, 'gp-lite', 'samples');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 29343;
const PAGE = pathToFileURL(path.join(GP_LITE, 'editor.html')).href;

const CASES = [
  { file: 'test-4bars.gtm', title: '四小节分解', tempo: 84, measures: 4 },
  { file: 'test-8bars-lyrics.gtm', title: '八小节弹唱骨架', tempo: 76, measures: 8 },
  { file: 'test-8bars-arpeggio.gtm', title: '八小节分解单音', tempo: 92, measures: 8 }
];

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
      if (!window.__editor) return null;
      const s = window.__editor.state();
      return { ready: document.readyState === 'complete' && s.ready, ...s };
    })()`);
    if (state?.ready) return state;
    await sleep(100);
  }
  throw new Error('editor.html 未就绪');
}

async function snapshot(cdp, name) {
  const data = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  mkdirSync(OUT, { recursive: true });
  const file = path.join(OUT, name);
  writeFileSync(file, Buffer.from(data.data, 'base64'));
  return file;
}

async function importThroughDialog(cdp, item) {
  const text = readFileSync(path.join(SAMPLES, item.file), 'utf8');
  return evaluate(cdp, `(() => {
    window.__editor.openImport();
    document.getElementById('import-title').value = ${JSON.stringify(item.title)};
    document.getElementById('import-tempo').value = ${JSON.stringify(String(item.tempo))};
    document.getElementById('import-source').value = ${JSON.stringify(text)};
    document.getElementById('import-confirm').click();
    return {
      state: window.__editor.state(),
      dialogOpen: window.__editor.dialogOpen(),
      error: document.getElementById('import-error').textContent
    };
  })()`);
}

async function main() {
  const profile = mkdtempSync(path.join(tmpRoot(), 'gs-v2-00-'));
  const edge = spawn(EDGE, [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--disable-gpu',
    '--hide-scrollbars',
    'about:blank'
  ], { stdio: 'ignore' });

  try {
    await waitForDebugPort();
    const cdp = await connectPage();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false
    });
    await cdp.send('Page.navigate', { url: PAGE });
    const ready = await waitReady(cdp);
    expect('编辑器从模板重建后可启动', ready.ready === true, `${ready.measures} 小节`);
    expect('导入按钮在页面上', await evaluate(cdp, `Boolean(document.getElementById('import-text'))`));
    expect('导入弹窗在页面上', await evaluate(cdp, `Boolean(document.getElementById('import-dialog'))`));

    for (const item of CASES) {
      const opened = await evaluate(cdp, `(() => { window.__editor.openImport(); return window.__editor.dialogOpen(); })()`);
      expect(`${item.file} 能打开导入弹窗`, opened === true);
      const result = await importThroughDialog(cdp, item);
      expect(`${item.file} 导入后关闭弹窗`, result.dialogOpen === false);
      expect(`${item.file} 无导入错误`, result.error === '', result.error);
      expect(`${item.file} 解析出 ${item.measures} 小节`, result.state.measures === item.measures, String(result.state.measures));
      expect(`${item.file} 标题正确`, result.state.title === item.title, result.state.title);
      expect(`${item.file} 0 个 Error`, result.state.errors === 0, JSON.stringify({ issues: result.state.issues, errors: result.state.errors }));
      await snapshot(cdp, `v2-00-import-${item.file.replace('.gtm', '')}.png`);
    }

    const errors = cdp.events.filter((message) => {
      if (message.method === 'Runtime.exceptionThrown') return true;
      if (message.method === 'Log.entryAdded') return message.params?.entry?.level === 'error';
      if (message.method === 'Runtime.consoleAPICalled') return message.params?.type === 'error';
      return false;
    });
    expect('全程 0 个控制台 / 运行时错误', errors.length === 0, JSON.stringify(errors.map((item) => item.method)));

    cdp.close();
    console.log('\nV2-00 通过：模板重建后的 editor.html 可导入三份 M8 样谱。');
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
