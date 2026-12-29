// V3-05 验收：.gtm 正式格式、卡片直达 GP-lite、.cho 二级原谱入口、App 模式隐藏打开按钮。
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { tmpRoot } from './_tmp.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const OUT = path.dirname(fileURLToPath(import.meta.url));
const ROOT = 'I:/My Projects/GuitarShell';
const GP_LITE = path.join(ROOT, 'gp-lite');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 29355;
const DEBUG_PORT = 29356;
const APP = `http://127.0.0.1:${PORT}/index.html`;
const PLAYER = `http://127.0.0.1:${PORT}/gp-lite/player.html`;
const PLAYER_APP = `${PLAYER}?app=1&draft=1`;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function expect(name, ok, detail = '') {
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ` · ${detail}` : ''}`);
  assert.ok(ok, `${name}${detail ? ` · ${detail}` : ''}`);
}

function contentType(file) {
  if (file.endsWith('.html')) return 'text/html; charset=utf-8';
  if (file.endsWith('.js') || file.endsWith('.mjs')) return 'text/javascript; charset=utf-8';
  if (file.endsWith('.css')) return 'text/css; charset=utf-8';
  if (file.endsWith('.json') || file.endsWith('.webmanifest')) return 'application/json; charset=utf-8';
  if (file.endsWith('.png')) return 'image/png';
  if (file.endsWith('.svg')) return 'image/svg+xml';
  if (file.endsWith('.woff2')) return 'font/woff2';
  return 'application/octet-stream';
}

function startServer() {
  const server = http.createServer((req, res) => {
    try {
      const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
      const relative = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
      const file = path.join(ROOT, relative.replace(/^\/+/, ''));
      if (!file.startsWith(path.resolve(ROOT))) {
        res.writeHead(403); res.end('forbidden'); return;
      }
      const data = readFileSync(file);
      res.writeHead(200, { 'Content-Type': contentType(file) });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end('not found');
    }
  });
  return new Promise((resolve) => server.listen(PORT, '127.0.0.1', () => resolve(server)));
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
      const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`);
      if (res.ok) {
        const info = await res.json();
        if (String(info.webSocketDebuggerUrl || '').includes(`:${DEBUG_PORT}/`)) return;
      }
    } catch { /* wait */ }
    await sleep(100);
  }
  throw new Error('Edge 调试端口未启动');
}

async function connectPage() {
  const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`);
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

async function waitFor(cdp, expression, label, timeout = 15000) {
  const deadline = Date.now() + timeout;
  let last = null;
  while (Date.now() < deadline) {
    try {
      const value = await evaluate(cdp, expression);
      if (value) return value;
      last = value;
    } catch (err) {
      last = err.message;
    }
    await sleep(100);
  }
  throw new Error(`${label} 超时${last ? ` · ${last}` : ''}`);
}

async function waitApp(cdp) {
  return waitFor(cdp, `(() => {
    const reader = document.querySelector('guitar-sheet-reader');
    return !!(reader && reader.loadShelf && reader.shadowRoot && reader.shadowRoot.getElementById('shelfView'));
  })()`, 'App 书架未就绪');
}

async function waitPlayer(cdp) {
  return waitFor(cdp, `(() => {
    if (!window.__m1 || document.readyState !== 'complete') return null;
    return { ...window.__m1.state() };
  })()`, 'player.html 未就绪');
}

async function waitUrl(cdp, includes, label) {
  return waitFor(cdp, `location.href.includes(${JSON.stringify(includes)})`, label);
}

async function snapshot(cdp, name) {
  const data = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  mkdirSync(OUT, { recursive: true });
  const file = path.join(OUT, name);
  writeFileSync(file, Buffer.from(data.data, 'base64'));
  return file;
}

async function setWidth(cdp, width) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height: 900,
    deviceScaleFactor: 1,
    mobile: width <= 390
  });
}

async function seedAndRender(cdp, gtmSource, choSource) {
  return evaluate(cdp, `(async () => {
    const { dbService } = await import('/js/services/storage/db.js');
    const existing = await dbService.getAllScores();
    for (const score of existing) await dbService.deleteScore(score.id);
    const gtm = ${JSON.stringify(gtmSource)};
    const cho = ${JSON.stringify(choSource)};
    await dbService.addScore('first-study.gtm', new File([gtm], 'first-study.gtm', { type: 'text/plain' }), { format: 'text' });
    await dbService.addScore('chordpro-8bars.cho', new File([cho], 'chordpro-8bars.cho', { type: 'text/plain' }), { format: 'text' });
    const reader = document.querySelector('guitar-sheet-reader');
    await reader.loadShelf();
    const tab = document.querySelector('.tab-btn[data-target="view-reader"]');
    if (tab) tab.click();
    return true;
  })()`);
}

async function shelfCards(cdp) {
  return evaluate(cdp, `(() => {
    const reader = document.querySelector('guitar-sheet-reader');
    const cards = Array.from(reader.shadowRoot.querySelectorAll('.score-card'));
    return cards.map((card) => {
      const source = card.querySelector('.card-source-btn');
      const rect = card.getBoundingClientRect();
      return {
        name: card.querySelector('.score-name')?.textContent || '',
        meta: card.querySelector('.score-meta')?.textContent || '',
        source: source?.textContent || '',
        sourceTitle: source?.title || '',
        cardRect: { width: rect.width, height: rect.height }
      };
    });
  })()`);
}

async function clickCard(cdp, name) {
  return evaluate(cdp, `(() => {
    const reader = document.querySelector('guitar-sheet-reader');
    const card = Array.from(reader.shadowRoot.querySelectorAll('.score-card'))
      .find((item) => (item.querySelector('.score-name')?.textContent || '').includes(${JSON.stringify(name)}));
    if (!card) return false;
    card.click();
    return true;
  })()`);
}

async function clickSource(cdp, name) {
  return evaluate(cdp, `(() => {
    const reader = document.querySelector('guitar-sheet-reader');
    const card = Array.from(reader.shadowRoot.querySelectorAll('.score-card'))
      .find((item) => (item.querySelector('.score-name')?.textContent || '').includes(${JSON.stringify(name)}));
    const source = card && card.querySelector('.card-source-btn');
    if (!source) return false;
    source.click();
    return true;
  })()`);
}

async function main() {
  const gtmSource = readFileSync(path.join(GP_LITE, 'songs', 'first-study.gtm'), 'utf8');
  const choSource = readFileSync(path.join(GP_LITE, 'samples', 'chordpro-8bars.cho'), 'utf8');
  const server = await startServer();
  const profile = mkdtempSync(path.join(tmpRoot(), 'gs-v3-05-'));
  const edge = spawn(EDGE, [
    '--headless=new',
    `--remote-debugging-port=${DEBUG_PORT}`,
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

    await setWidth(cdp, 390);
    await cdp.send('Page.navigate', { url: APP });
    await waitApp(cdp);

    // 纯函数层：格式识别、标签、可播放判定
    const formatState = await evaluate(cdp, `(async () => {
      const mod = await import('/js/services/score/score-format.js');
      return {
        gtm: mod.detectScoreFormat('first-study.gtm', ''),
        cho: mod.detectScoreFormat('chordpro-8bars.cho', ''),
        gtmLabel: mod.textFormatLabel('first-study.gtm'),
        choLabel: mod.textFormatLabel('chordpro-8bars.cho'),
        gtmPlayable: mod.isGpLiteScore('first-study.gtm'),
        pdfPlayable: mod.isGpLiteScore('scan.pdf'),
        gtmFormat: mod.gpLiteFormat('first-study.gtm'),
        choFormat: mod.gpLiteFormat('chordpro-8bars.cho')
      };
    })()`);
    expect('.gtm 识别为文本谱', formatState.gtm === 'text', JSON.stringify(formatState));
    expect('.cho 识别为文本谱', formatState.cho === 'text', JSON.stringify(formatState));
    expect('.gtm 显示 GT', formatState.gtmLabel === 'GT', JSON.stringify(formatState));
    expect('.cho 显示 CHO', formatState.choLabel === 'CHO', JSON.stringify(formatState));
    expect('.gtm / .cho 均判定可播放', formatState.gtmPlayable && formatState.choFormat === 'cho'
      && formatState.gtmFormat === 'gtm' && formatState.pdfPlayable === false, JSON.stringify(formatState));

    // 390 宽书架：.gtm 卡片带 GT 与“源码”，.cho 带 CHO 与“原谱”
    await seedAndRender(cdp, gtmSource, choSource);
    await waitFor(cdp, `(() => document.querySelector('guitar-sheet-reader').shadowRoot.querySelectorAll('.score-card').length === 2)()`, '书架卡片未出现');
    const cards390 = await shelfCards(cdp);
    const gtmCard = cards390.find((card) => card.name === 'first-study.gtm');
    const choCard = cards390.find((card) => card.name === 'chordpro-8bars.cho');
    expect('.gtm 卡片存在', !!gtmCard, JSON.stringify(cards390));
    expect('.cho 卡片存在', !!choCard, JSON.stringify(cards390));
    expect('.gtm 卡片显示 GT', gtmCard?.meta === 'GT', JSON.stringify(gtmCard));
    expect('.cho 卡片显示 CHO', choCard?.meta === 'CHO', JSON.stringify(choCard));
    expect('.gtm 卡片有“源码”二级入口', gtmCard?.source === '源码', JSON.stringify(gtmCard));
    expect('.cho 卡片有“原谱”二级入口', choCard?.source === '原谱', JSON.stringify(choCard));
    await waitFor(cdp, `!!document.querySelector('guitar-settings')?.shadowRoot`, '设置组件未就绪');
    const shelfAudit = await evaluate(cdp, `(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      labCard: !!document.querySelector('guitar-settings')?.shadowRoot?.getElementById('labCard'),
      labButton: !!document.querySelector('guitar-settings')?.shadowRoot?.getElementById('btnLabPlayer')
    }))()`);
    expect('390 宽书架不横向溢出', shelfAudit.scrollWidth <= shelfAudit.innerWidth, JSON.stringify(shelfAudit));
    expect('设置页不再有实验入口', !shelfAudit.labCard && !shelfAudit.labButton, JSON.stringify(shelfAudit));
    await snapshot(cdp, 'v3-05-shelf-390.png');

    // .cho 的“原谱”二级入口仍进旧阅读器，旧阅读器里的 GP-lite 按钮保留
    expect('.cho 原谱入口可点击', await clickSource(cdp, 'chordpro-8bars.cho'));
    await waitFor(cdp, `(() => {
      const reader = document.querySelector('guitar-sheet-reader');
      const btn = reader.shadowRoot.getElementById('btnGpLite');
      return reader.classList.contains('reading') && btn && getComputedStyle(btn).display !== 'none';
    })()`, '.cho 未进入旧阅读器');
    const readerState = await evaluate(cdp, `(() => {
      const reader = document.querySelector('guitar-sheet-reader');
      return {
        reading: reader.classList.contains('reading'),
        gpLiteDisplay: getComputedStyle(reader.shadowRoot.getElementById('btnGpLite')).display,
        title: reader.shadowRoot.getElementById('readerTitle')?.textContent || ''
      };
    })()`);
    expect('.cho 原谱入口进入旧阅读器', readerState.reading, JSON.stringify(readerState));
    expect('.cho 旧阅读器保留 GP-lite 按钮', readerState.gpLiteDisplay !== 'none', JSON.stringify(readerState));
    const readerChrome = await evaluate(cdp, `(() => {
      const reader = document.querySelector('guitar-sheet-reader');
      const root = reader.shadowRoot;
      root.getElementById('btnMore').click();
      const toolbar = root.getElementById('readerToolbar');
      return {
        toolbarButtons: [...toolbar.querySelectorAll('button')].map((btn) => btn.id),
        title: root.getElementById('readerTitle')?.textContent || '',
        moreHidden: root.getElementById('readerMore').hidden,
        moreButtons: [...root.getElementById('readerMore').querySelectorAll('button')].map((btn) => btn.id)
      };
    })()`);
    expect('旧阅读器顶栏收为返回 / 标题 / 更多',
      JSON.stringify(readerChrome.toolbarButtons) === JSON.stringify(['btnBack', 'btnMore'])
      && readerChrome.title === 'chordpro-8bars' && readerChrome.moreHidden === false,
      JSON.stringify(readerChrome));
    expect('旧阅读器操作收进更多面板',
      readerChrome.moreButtons.includes('btnLog') && readerChrome.moreButtons.includes('btnGpLite')
      && readerChrome.moreButtons.includes('btnSavePos') && readerChrome.moreButtons.includes('btnBookmarks'),
      JSON.stringify(readerChrome.moreButtons));
    await snapshot(cdp, 'v3-06-reader-more-390.png');
    await evaluate(cdp, `document.querySelector('guitar-sheet-reader').shadowRoot.getElementById('btnMore').click()`);
    await evaluate(cdp, `document.querySelector('guitar-sheet-reader').shadowRoot.getElementById('btnBack').click()`);
    await waitFor(cdp, `!document.querySelector('guitar-sheet-reader').classList.contains('reading')`, '.cho 旧阅读器未返回书架');

    // .gtm 卡片主点击直达 GP-lite
    expect('.gtm 卡片可点击', await clickCard(cdp, 'first-study.gtm'));
    await waitUrl(cdp, '/gp-lite/player.html?draft=1', '.gtm 未进入播放页');
    const gtmPlayer = await waitPlayer(cdp);
    const gtmDraft = await evaluate(cdp, `({
      source: localStorage.getItem('gs-gp-lite-source'),
      name: localStorage.getItem('gs-gp-lite-name'),
      format: localStorage.getItem('gs-gp-lite-format')
    })`);
    expect('.gtm 草稿格式为 gtm', gtmDraft.format === 'gtm' && /\.gtm$/i.test(gtmDraft.name), JSON.stringify(gtmDraft));
    expect('.gtm 播放器进入 tab 模式', gtmPlayer.mode === 'tab', JSON.stringify(gtmPlayer));

    // 返回书架，.cho 卡片主点击直达 GP-lite ChordPro
    await cdp.send('Page.navigate', { url: APP });
    await waitApp(cdp);
    await waitFor(cdp, `(() => document.querySelector('guitar-sheet-reader').shadowRoot.querySelectorAll('.score-card').length === 2)()`, '返回书架后卡片未出现');
    expect('.cho 卡片可点击', await clickCard(cdp, 'chordpro-8bars.cho'));
    await waitUrl(cdp, '/gp-lite/player.html?draft=1', '.cho 未进入播放页');
    const choPlayer = await waitPlayer(cdp);
    const choDraft = await evaluate(cdp, `({
      name: localStorage.getItem('gs-gp-lite-name'),
      format: localStorage.getItem('gs-gp-lite-format')
    })`);
    expect('.cho 草稿格式为 cho', choDraft.format === 'cho' && /\.cho$/i.test(choDraft.name), JSON.stringify(choDraft));
    expect('.cho 播放器进入 chordpro 模式', choPlayer.mode === 'chordpro', JSON.stringify(choPlayer));

    // App 模式：打开入口隐藏，返回 App 仍在
    await cdp.send('Page.navigate', { url: PLAYER_APP });
    const appPlayer = await waitPlayer(cdp);
    const appState = await evaluate(cdp, `(() => {
      const open = document.getElementById('open');
      const edit = document.getElementById('edit');
      const back = document.getElementById('app-back');
      return {
        openDisplay: getComputedStyle(open).display,
        editDisplay: getComputedStyle(edit).display,
        backVisible: !back.hidden && getComputedStyle(back).display !== 'none',
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth
      };
    })()`);
    expect('App 模式播放器 #open 隐藏', appState.openDisplay === 'none', JSON.stringify(appState));
    expect('App 模式播放器 #edit 隐藏', appState.editDisplay === 'none', JSON.stringify(appState));
    expect('App 模式返回 App 可见', appState.backVisible, JSON.stringify(appState));
    expect('390 宽播放器不横向溢出', appState.scrollWidth <= appState.innerWidth, JSON.stringify(appState));
    expect('App 模式仍能读草稿', appPlayer.mode === 'chordpro', JSON.stringify(appPlayer));
    await snapshot(cdp, 'v3-05-player-app-390.png');

    // 960 宽书架只验不横向溢出
    await setWidth(cdp, 960);
    await cdp.send('Page.navigate', { url: APP });
    await waitApp(cdp);
    await waitFor(cdp, `(() => document.querySelector('guitar-sheet-reader').shadowRoot.querySelectorAll('.score-card').length === 2)()`, '960 宽书架卡片未出现');
    const wide = await evaluate(cdp, `({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth })`);
    expect('960 宽书架不横向溢出', wide.scrollWidth <= wide.innerWidth, JSON.stringify(wide));
    await snapshot(cdp, 'v3-05-shelf-960.png');

    console.log('\nV3-05 通过：.gtm / .cho 卡片直达 GP-lite，GT / CHO 角标与二级入口正确，App 模式不再显示打开按钮。');
  } finally {
    edge.kill();
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((error) => {
  console.error(`\nV3-05 验收失败：${error.message}`);
  process.exit(1);
});
