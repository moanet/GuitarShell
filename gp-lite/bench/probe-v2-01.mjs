// V2-01 多段文本六线谱验收：两段以上顺序合并、逐段校验、错误可见。
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { tmpRoot } from './_tmp.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const OUT = path.dirname(fileURLToPath(import.meta.url));
const ROOT = 'I:/My Projects/GuitarShell';
const GP_LITE = path.join(ROOT, 'gp-lite');
const SAMPLE = path.join(ROOT, 'gp-lite', 'samples', 'test-multiblock-8bars.gtm');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 29344;
const PAGE = pathToFileURL(path.join(GP_LITE, 'editor.html')).href;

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

async function importThroughDialog(cdp, text, title = '八小节多段骨架') {
  return evaluate(cdp, `(() => {
    window.__editor.openImport();
    document.getElementById('import-title').value = ${JSON.stringify(title)};
    document.getElementById('import-tempo').value = '80';
    document.getElementById('import-source').value = ${JSON.stringify(text)};
    document.getElementById('import-confirm').click();
    return {
      state: window.__editor.state(),
      source: window.__editor.source(),
      dialogOpen: window.__editor.dialogOpen(),
      error: document.getElementById('import-error').textContent,
      status: document.getElementById('status').textContent
    };
  })()`);
}

async function importError(cdp, text) {
  return evaluate(cdp, `(() => {
    try {
      window.__editor.importText(${JSON.stringify(text)}, '错误测试', 84);
      return { ok: true, message: '' };
    } catch (err) {
      return { ok: false, message: err.message || String(err) };
    }
  })()`);
}

async function main() {
  const profile = mkdtempSync(path.join(tmpRoot(), 'gs-v2-01-'));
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
    await waitReady(cdp);

    const sample = readFileSync(SAMPLE, 'utf8');
    const result = await importThroughDialog(cdp, sample);
    expect('两段样谱导入后关闭弹窗', result.dialogOpen === false);
    expect('两段样谱无导入错误', result.error === '', result.error);
    expect('两段合计 8 小节', result.state.measures === 8, String(result.state.measures));
    expect('两段均无 Error', result.state.errors === 0, JSON.stringify({ issues: result.state.issues, errors: result.state.errors }));
    expect('输出保留 2 条和弦行', (result.source.match(/^\s*@/gm) || []).length === 2, String((result.source.match(/^\s*@/gm) || []).length));
    expect('输出保留 2 组 e| 行', (result.source.match(/^\s*e\|/gm) || []).length === 2, String((result.source.match(/^\s*e\|/gm) || []).length));
    expect('第一段和弦在前、第二段在后', result.source.indexOf('@ C') >= 0 && result.source.indexOf('@ F') > result.source.indexOf('@ C'));
    expect('状态栏显示 2 段', result.status.includes('2 段'), result.status);
    await snapshot(cdp, 'v2-01-multiblock-390.png');

    const glued = sample.replace(/\n\n@ F[^\n]*\nL:[^\n]*\n/, '\n');
    const gluedResult = await importError(cdp, glued);
    expect('两段六线直接粘连会报错', gluedResult.ok === false, gluedResult.message);
    expect('粘连错误指出段数 / 行数', /第 2 段|正好 6 行/.test(gluedResult.message), gluedResult.message);

    const missing = sample.replace(/\nE\|1-------\|--------\|3-------\|--------\|/, '\ne|1-------|--------|3-------|--------|');
    const missingResult = await importError(cdp, missing);
    expect('第二段缺弦会报错', missingResult.ok === false, missingResult.message);
    expect('缺弦错误指出第二段和 E', /第 2 段/.test(missingResult.message) && /E/.test(missingResult.message), missingResult.message);

    const dangling = await importError(cdp, `${sample}\n@ C G\n`);
    expect('只有和弦没有六线会报错', dangling.ok === false, dangling.message);
    expect('悬空错误指出没有六线谱', /没有六线谱/.test(dangling.message), dangling.message);

    const errors = cdp.events.filter((message) => {
      if (message.method === 'Runtime.exceptionThrown') return true;
      if (message.method === 'Log.entryAdded') return message.params?.entry?.level === 'error';
      if (message.method === 'Runtime.consoleAPICalled') return message.params?.type === 'error';
      return false;
    });
    expect('全程 0 个控制台 / 运行时错误', errors.length === 0, JSON.stringify(errors.map((item) => item.method)));

    cdp.close();
    console.log('\nV2-01 通过：两段文本六线谱顺序合并，逐段校验，错误不静默。');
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
