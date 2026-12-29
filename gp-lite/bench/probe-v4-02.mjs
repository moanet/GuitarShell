// V4-02 验收：编辑页语法帮助。
// 360×900 / deep 单组：入口、GTM / ChordPro 两段、关闭按钮 / 遮罩 / Esc、焦点回归、无溢出、无网络依赖。
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { tmpRoot } from './_tmp.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const OUT = path.dirname(fileURLToPath(import.meta.url));
const ROOT = 'I:/My Projects/GuitarShell';
const GP_LITE = path.join(ROOT, 'gp-lite');
const EDITOR = pathToFileURL(path.join(GP_LITE, 'editor.html')).href;
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 29349;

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

async function waitEditor(cdp) {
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

async function clickAt(cdp, x, y) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}

async function waitDialog(cdp, open) {
  for (let i = 0; i < 40; i += 1) {
    const state = await evaluate(cdp, `(() => {
      const dialog = document.getElementById('syntax-dialog');
      return {
        open: Boolean(dialog?.open),
        focus: document.activeElement?.id || '',
        display: dialog ? getComputedStyle(dialog).display : ''
      };
    })()`);
    if (state.open === open) return state;
    await sleep(50);
  }
  throw new Error(`语法帮助未${open ? '打开' : '关闭'}`);
}

async function waitFocus(cdp, id) {
  for (let i = 0; i < 20; i += 1) {
    const focus = await evaluate(cdp, `document.activeElement?.id || ''`);
    if (focus === id) return focus;
    await sleep(25);
  }
  return evaluate(cdp, `document.activeElement?.id || ''`);
}

async function helpState(cdp) {
  return evaluate(cdp, `(() => {
    const dialog = document.getElementById('syntax-dialog');
    const body = document.querySelector('#syntax-dialog .syntax-body');
    const workspace = document.querySelector('.workspace');
    const rect = dialog.getBoundingClientRect();
    const workspaceRect = workspace.getBoundingClientRect();
    const sections = [...document.querySelectorAll('#syntax-dialog .syntax-section')];
    const cards = [...document.querySelectorAll('#syntax-dialog .syntax-card')];
    const gtm = document.getElementById('syntax-gtm');
    const chordpro = document.getElementById('syntax-chordpro');
    const cardsIn = (node) => [...node.querySelectorAll('.syntax-card')].map((card) => card.textContent.replace(/\\s+/g, ' ').trim());
    return {
      open: Boolean(dialog.open),
      focus: document.activeElement?.id || '',
      sections: sections.length,
      cards: cards.length,
      gtmCards: cardsIn(gtm),
      chordproCards: cardsIn(chordpro),
      hasGtmExample: gtm.textContent.includes('# syntax=tab'),
      hasChordProExample: chordpro.textContent.includes('{start_of_verse}'),
      dialog: { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height },
      dialogScrollWidth: dialog.scrollWidth,
      dialogClientWidth: dialog.clientWidth,
      bodyScrollWidth: body.scrollWidth,
      bodyClientWidth: body.clientWidth,
      viewport: { width: innerWidth, height: innerHeight },
      pageScrollWidth: document.documentElement.scrollWidth,
      pageClientWidth: document.documentElement.clientWidth,
      gridColumns: getComputedStyle(document.querySelector('#syntax-dialog .syntax-grid')).gridTemplateColumns,
      workspace: { left: workspaceRect.left, top: workspaceRect.top, width: workspaceRect.width, height: workspaceRect.height },
      externalLinks: dialog.querySelectorAll('a[href^="http"], img[src^="http"], script[src^="http"], link[href^="http"]').length,
      externalResources: performance.getEntriesByType('resource').filter((item) => /^https?:/i.test(item.name)).length,
      dialogHtmlHasHttp: /https?:\\/\\//i.test(dialog.innerHTML)
    };
  })()`);
}

async function main() {
  const profile = mkdtempSync(path.join(tmpRoot(), 'gs-v4-02-'));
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
    await cdp.send('DOM.enable');
    await cdp.send('Log.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 360,
      height: 900,
      deviceScaleFactor: 1,
      mobile: true
    });

    await cdp.send('Page.navigate', { url: EDITOR });
    const initial = await waitEditor(cdp);
    const before = await evaluate(cdp, `(() => {
      const rect = document.querySelector('.workspace').getBoundingClientRect();
      return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
    })()`);

    const button = await evaluate(cdp, `(() => {
      const el = document.getElementById('syntax-help');
      return { text: el?.textContent.trim() || '', visible: Boolean(el && el.getClientRects().length), top: el?.getBoundingClientRect().top || 0 };
    })()`);
    expect('源码栏出现语法帮助入口', button.text === '语法帮助' && button.visible, JSON.stringify(button));
    await snapshot(cdp, 'v4-02-editor-360.png');

    await evaluate(cdp, `document.getElementById('syntax-help').click()`);
    let state = await waitDialog(cdp, true);
    expect('点击入口打开语法帮助并聚焦关闭按钮', state.open && state.focus === 'syntax-close', JSON.stringify(state));

    const opened = await helpState(cdp);
    expect('弹层分 GTM / ChordPro 两段，共 6 张说明卡', opened.sections === 2 && opened.cards === 6, JSON.stringify({ sections: opened.sections, cards: opened.cards }));
    expect('GTM 段含支持项 / 最小示例 / 常见错误', opened.gtmCards.length === 3 && opened.gtmCards[0].includes('支持项') && opened.gtmCards[1].includes('最小示例') && opened.gtmCards[2].includes('常见错误'), JSON.stringify(opened.gtmCards.map((text) => text.slice(0, 12))));
    expect('ChordPro 段含支持项 / 最小示例 / 常见错误', opened.chordproCards.length === 3 && opened.chordproCards[0].includes('支持项') && opened.chordproCards[1].includes('最小示例') && opened.chordproCards[2].includes('常见错误'), JSON.stringify(opened.chordproCards.map((text) => text.slice(0, 12))));
    expect('两段示例可读', opened.hasGtmExample && opened.hasChordProExample, JSON.stringify({ gtm: opened.hasGtmExample, chordpro: opened.hasChordProExample }));
    expect('360 宽弹层不超出视口且页面无横向溢出', opened.dialog.left >= -0.5 && opened.dialog.right <= opened.viewport.width + 0.5 && opened.dialog.width <= opened.viewport.width && opened.pageScrollWidth <= opened.viewport.width,
      JSON.stringify({ dialog: opened.dialog, viewport: opened.viewport, pageScrollWidth: opened.pageScrollWidth }));
    expect('360 宽说明卡改为单列', opened.gridColumns.trim().split(/\s+/).length === 1, opened.gridColumns);
    expect('弹层正文与弹层自身无横向溢出', opened.bodyScrollWidth <= opened.bodyClientWidth + 1 && opened.dialogScrollWidth <= opened.dialogClientWidth + 1,
      JSON.stringify({ body: [opened.bodyScrollWidth, opened.bodyClientWidth], dialog: [opened.dialogScrollWidth, opened.dialogClientWidth] }));
    expect('帮助内容无外链、无外部资源请求', opened.externalLinks === 0 && opened.externalResources === 0 && !opened.dialogHtmlHasHttp,
      JSON.stringify({ links: opened.externalLinks, resources: opened.externalResources, html: opened.dialogHtmlHasHttp }));
    expect('打开弹层不挤压编辑页常驻布局', Math.abs(opened.workspace.width - before.width) < 1 && Math.abs(opened.workspace.height - before.height) < 1 && Math.abs(opened.workspace.top - before.top) < 1,
      JSON.stringify({ before, open: opened.workspace }));

    await snapshot(cdp, 'v4-02-help-360.png');
    await evaluate(cdp, `document.querySelector('#syntax-dialog .syntax-body').scrollTop = 99999`);
    await sleep(100);
    await snapshot(cdp, 'v4-02-help-chordpro-360.png');
    await evaluate(cdp, `document.querySelector('#syntax-dialog .syntax-body').scrollTop = 0`);

    await evaluate(cdp, `document.getElementById('syntax-close').click()`);
    state = await waitDialog(cdp, false);
    state.focus = await waitFocus(cdp, 'syntax-help');
    expect('关闭按钮关闭并回归入口焦点', !state.open && state.focus === 'syntax-help', JSON.stringify(state));

    await evaluate(cdp, `document.getElementById('syntax-help').click()`);
    await waitDialog(cdp, true);
    await clickAt(cdp, 2, 2);
    state = await waitDialog(cdp, false);
    state.focus = await waitFocus(cdp, 'syntax-help');
    expect('遮罩点击关闭并回归入口焦点', !state.open && state.focus === 'syntax-help', JSON.stringify(state));

    await evaluate(cdp, `document.getElementById('syntax-help').click()`);
    await waitDialog(cdp, true);
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
    state = await waitDialog(cdp, false);
    state.focus = await waitFocus(cdp, 'syntax-help');
    expect('Esc 关闭并回归入口焦点', !state.open && state.focus === 'syntax-help', JSON.stringify(state));

    await evaluate(cdp, `document.getElementById('syntax-help').click()`);
    await waitDialog(cdp, true);
    await evaluate(cdp, `document.getElementById('syntax-done').click()`);
    state = await waitDialog(cdp, false);
    const after = await evaluate(cdp, `(() => {
      const rect = document.querySelector('.workspace').getBoundingClientRect();
      return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
    })()`);
    expect('知道了关闭且编辑页布局保持', !state.open && Math.abs(after.width - before.width) < 1 && Math.abs(after.height - before.height) < 1,
      JSON.stringify({ state, before, after }));

    const mode = await evaluate(cdp, `(() => {
      window.__editor.loadChordPro('{title: 帮助探针}\\n[C]一 [G]二\\n', 'help-probe.cho');
      document.getElementById('syntax-help').click();
      return { mode: window.__editor.state().mode, open: window.__editor.helpOpen() };
    })()`);
    expect('ChordPro 模式下入口仍可用', mode.mode === 'chordpro' && mode.open, JSON.stringify(mode));
    await evaluate(cdp, `document.getElementById('syntax-done').click()`);

    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 960,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false
    });
    await sleep(200);
    await evaluate(cdp, `document.getElementById('syntax-help').click()`);
    await waitDialog(cdp, true);
    const desktop = await helpState(cdp);
    expect('960 宽弹层保持双列且不超出视口', desktop.dialog.width >= 700 && desktop.dialog.right <= desktop.viewport.width + 0.5 && desktop.gridColumns.trim().split(/\s+/).length >= 2,
      JSON.stringify({ width: desktop.dialog.width, grid: desktop.gridColumns, viewport: desktop.viewport }));
    await snapshot(cdp, 'v4-02-help-960.png');
    await evaluate(cdp, `document.getElementById('syntax-done').click()`);

    const errors = cdp.events.filter((message) => {
      if (message.method === 'Runtime.exceptionThrown') return true;
      if (message.method === 'Log.entryAdded') return message.params?.entry?.level === 'error';
      if (message.method === 'Runtime.consoleAPICalled') return message.params?.type === 'error';
      return false;
    });
    expect('全程 0 个控制台 / 运行时错误', errors.length === 0, JSON.stringify(errors.map((item) => item.method)));

    cdp.close();
    console.log('\nV4-02 通过：编辑页语法帮助分 GTM / ChordPro 两段，三种关闭方式、焦点回归与 360 宽布局均正常。');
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
