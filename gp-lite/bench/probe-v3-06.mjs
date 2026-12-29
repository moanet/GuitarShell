// V3-06 验收：练习阅读页壳——谱面吃满剩余高度，顶部信息 / 控制压到两行内。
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
const PORT = 29356;
const PLAYER = `${pathToFileURL(path.join(GP_LITE, 'player.html')).href}?app=1`;
const TAB = readFileSync(path.join(GP_LITE, 'samples', 'test-4bars.gtm'), 'utf8');
const CHO = readFileSync(path.join(GP_LITE, 'samples', 'chordpro-8bars.cho'), 'utf8');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function expect(name, ok, detail = '') {
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ' · ' + detail : ''}`);
  assert.ok(ok, `${name}${detail ? ' · ' + detail : ''}`);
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
    const box = (id) => {
      const el = document.getElementById(id);
      return el ? el.getBoundingClientRect() : null;
    };
    const topbar = box('topbar');
    const meta = box('meta');
    const transport = box('transport');
    const viewer = box('viewer');
    const panel = box('more-panel');
    const metaChips = [...document.querySelectorAll('#meta-chips .meta-chip')].map((el) => el.textContent.trim());
    const topbarVisible = [...document.getElementById('topbar').children]
      .filter((el) => el.offsetParent !== null)
      .map((el) => el.id || el.tagName.toLowerCase());
    const panelStyle = getComputedStyle(document.getElementById('more-panel'));
    const moreVisible = !document.getElementById('more-panel').hidden && panelStyle.display !== 'none';
    return {
      ...window.__m1.state(),
      viewerHeight: viewer ? viewer.height : 0,
      topbarHeight: topbar ? topbar.height : 0,
      metaHeight: meta ? meta.height : 0,
      transportHeight: transport ? transport.height : 0,
      chromeHeight: (topbar?.height || 0) + (meta?.height || 0) + (transport?.height || 0),
      docScrollWidth: document.documentElement.scrollWidth,
      docScrollHeight: document.documentElement.scrollHeight,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      bodyScrollHeight: document.body.scrollHeight,
      transportCollapsed: document.body.classList.contains('transport-collapsed'),
      metaText: document.getElementById('meta').textContent.trim(),
      metaChips,
      topbarVisible,
      moreHidden: document.getElementById('more-panel').hidden,
      moreVisible,
      moreInViewport: moreVisible && panel
        ? panel.left >= 0 && panel.right <= window.innerWidth && panel.top >= 0 && panel.bottom <= window.innerHeight
        : false,
      bpmInPanelVisible: moreVisible && document.getElementById('bpm').getBoundingClientRect().width > 0,
      capoInPanelVisible: moreVisible && document.getElementById('capo').getBoundingClientRect().width > 0,
      hintVisible: moreVisible && document.getElementById('hint').getBoundingClientRect().height > 0,
      openVisible: getComputedStyle(document.getElementById('open')).display !== 'none',
      editVisible: getComputedStyle(document.getElementById('edit')).display !== 'none',
      cpTitleDisplay: document.querySelector('#cp-sheet .cp-title')
        ? getComputedStyle(document.querySelector('#cp-sheet .cp-title')).display : null,
      cpMetaDisplay: document.querySelector('#cp-sheet .cp-meta')
        ? getComputedStyle(document.querySelector('#cp-sheet .cp-meta')).display : null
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
    window.__m1.load(${JSON.stringify(TAB)}, '四小节 V3-06.gtm');
    return true;
  })()`);
  await sleep(180);
}

async function loadCho(cdp) {
  await evaluate(cdp, `window.__m1.loadChordPro(${JSON.stringify(CHO)}, '八小节 V3-06.cho')`);
  await sleep(180);
}

async function setBpmInput(cdp, value) {
  return evaluate(cdp, `(() => {
    const input = document.getElementById('bpm');
    input.value = ${JSON.stringify(String(value))};
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`);
}

async function setTheme(cdp, theme) {
  await evaluate(cdp, `document.documentElement.dataset.theme = ${JSON.stringify(theme)}`);
  await sleep(80);
}

async function auditTab390(cdp) {
  await setViewport(cdp, 390, 900);
  await setTheme(cdp, 'light');
  await loadTab(cdp);
  const info = await state(cdp);
  expect('390 初始态 #viewer 吃满剩余高度（≥540）', info.viewerHeight >= 540,
    JSON.stringify({ viewer: info.viewerHeight, chrome: info.chromeHeight }));
  expect('390 顶栏 + 信息条 + 控制条总高 ≤180', info.chromeHeight <= 180,
    JSON.stringify({ topbar: info.topbarHeight, meta: info.metaHeight, transport: info.transportHeight, sum: info.chromeHeight }));
  expect('390 控制条仍在两行内', info.transportHeight <= 96,
    JSON.stringify({ transport: info.transportHeight }));
  expect('390 页面无横向溢出', info.docScrollWidth <= info.innerWidth,
    JSON.stringify({ scrollWidth: info.docScrollWidth, innerWidth: info.innerWidth }));
  expect('390 初始态不产生整页纵向滚动', info.bodyScrollHeight <= info.innerHeight + 1,
    JSON.stringify({ bodyScrollHeight: info.bodyScrollHeight, innerHeight: info.innerHeight }));
  expect('顶栏只保留返回 / 歌名 / 更多', info.topbarVisible.length === 3
    && info.topbarVisible.includes('app-back') && info.topbarVisible.includes('title')
    && info.topbarVisible.includes('div'),
    JSON.stringify(info.topbarVisible));
  const topbar = await evaluate(cdp, `(() => {
    const text = document.getElementById('topbar').textContent;
    return { hasEdit: !!document.getElementById('topbar').querySelector('#edit'),
      hasOpen: !!document.getElementById('topbar').querySelector('#open'), text };
  })()`);
  expect('编辑 / 打开不在顶栏', !topbar.hasEdit && !topbar.hasOpen, JSON.stringify(topbar));
  expect('信息条为单行芯片', info.metaHeight <= 32 && info.metaChips.includes('4/4')
    && info.metaChips.includes('4 小节') && info.metaChips.includes('单轨'),
    JSON.stringify({ height: info.metaHeight, chips: info.metaChips }));
  expect('BPM 仍是信息条首项', info.metaText.startsWith('84 BPM'), info.metaText);
  expect('更多面板默认收起', info.moreHidden === true, JSON.stringify({ hidden: info.moreHidden }));
  await snapshot(cdp, 'v3-06-tab-390.png');

  await evaluate(cdp, `document.getElementById('meta-bpm-down').click()`);
  await sleep(80);
  const down = await state(cdp);
  expect('信息条 BPM 芯片可直接降 1 BPM', down.bpm === 83 && down.metaText.startsWith('83 / 84 BPM'),
    JSON.stringify({ bpm: down.bpm, meta: down.metaText }));
  await evaluate(cdp, `document.getElementById('meta-bpm-up').click()`);
  await sleep(80);
  const up = await state(cdp);
  expect('信息条 BPM 芯片可直接加回原速', up.bpm === 84 && up.metaText.startsWith('84 BPM'),
    JSON.stringify({ bpm: up.bpm, meta: up.metaText }));

  await evaluate(cdp, `document.getElementById('capo').value = '2'; document.getElementById('capo').dispatchEvent(new Event('change', { bubbles: true }))`);
  await sleep(80);
  const capo = await state(cdp);
  expect('当前 Capo 写入信息条', capo.metaChips.includes('Capo 2 品'), JSON.stringify(capo.metaChips));
  await evaluate(cdp, `document.getElementById('capo').value = '0'; document.getElementById('capo').dispatchEvent(new Event('change', { bubbles: true }))`);
  await sleep(80);

  await evaluate(cdp, `document.getElementById('more').click()`);
  await sleep(80);
  const more = await state(cdp);
  expect('更多面板可打开且在视口内', more.moreVisible && more.moreInViewport,
    JSON.stringify({ visible: more.moreVisible, inViewport: more.moreInViewport }));
  expect('更多面板含 BPM / 变调夹 / 操作说明', more.bpmInPanelVisible && more.capoInPanelVisible && more.hintVisible,
    JSON.stringify({ bpm: more.bpmInPanelVisible, capo: more.capoInPanelVisible, hint: more.hintVisible }));
  expect('App 模式更多面板隐藏编辑 / 打开', !more.editVisible && !more.openVisible,
    JSON.stringify({ edit: more.editVisible, open: more.openVisible }));
  await snapshot(cdp, 'v3-06-more-390.png');
  await evaluate(cdp, `document.getElementById('more-close').click()`);
  await sleep(60);
  expect('更多面板可关闭', (await state(cdp)).moreHidden === true);

  const beforePlay = await state(cdp);
  await evaluate(cdp, `window.__m1.play()`);
  await sleep(260);
  const playing = await state(cdp);
  expect('播放中控制条收成细栏', playing.playing === true
    && playing.transportCollapsed === true
    && playing.transportHeight <= 46,
    JSON.stringify({ playing: playing.playing, transport: playing.transportHeight }));
  expect('收栏后 #viewer 变高', playing.viewerHeight > beforePlay.viewerHeight,
    JSON.stringify({ before: beforePlay.viewerHeight, after: playing.viewerHeight }));
  await snapshot(cdp, 'v3-06-playing-390.png');

  await evaluate(cdp, `document.getElementById('status').click()`);
  await sleep(80);
  const expanded = await state(cdp);
  expect('点按细栏恢复完整控制条', expanded.transportHeight > 46
    && !(await evaluate(cdp, `document.body.classList.contains('transport-collapsed')`)),
    JSON.stringify({ transport: expanded.transportHeight }));
  await evaluate(cdp, `window.__m1.pause()`);
  await sleep(80);
  const paused = await state(cdp);
  expect('播放 / 暂停正常', paused.playing === false && paused.paused === true,
    JSON.stringify({ playing: paused.playing, paused: paused.paused }));
  await evaluate(cdp, `window.__m1.play()`);
  await sleep(160);
  const resumed = await state(cdp);
  expect('点继续正常', resumed.playing === true, JSON.stringify({ playing: resumed.playing }));
  await evaluate(cdp, `window.__m1.pause()`);
}

async function auditCho390(cdp) {
  await setViewport(cdp, 390, 900);
  await setTheme(cdp, 'light');
  await loadCho(cdp);
  const light = await state(cdp);
  expect('.cho 初始 #viewer ≥540', light.viewerHeight >= 540,
    JSON.stringify({ viewer: light.viewerHeight, chrome: light.chromeHeight }));
  expect('.cho 顶部三段总高 ≤180', light.chromeHeight <= 180,
    JSON.stringify({ sum: light.chromeHeight }));
  expect('.cho 无横向溢出', light.docScrollWidth <= light.innerWidth,
    JSON.stringify({ scrollWidth: light.docScrollWidth, innerWidth: light.innerWidth }));
  expect('.cho 隐藏谱内重复标题 / 元信息', light.cpTitleDisplay === 'none' && light.cpMetaDisplay === 'none',
    JSON.stringify({ title: light.cpTitleDisplay, meta: light.cpMetaDisplay }));
  expect('.cho 信息条含 Key / 拍号 / 小节', light.metaText.startsWith('76 BPM')
    && light.metaChips.includes('Key C') && light.metaChips.includes('4/4') && light.metaChips.includes('8 小节'),
    JSON.stringify(light.metaChips));
  await snapshot(cdp, 'v3-06-cho-390.png');

  await setTheme(cdp, 'deep');
  const dark = await state(cdp);
  expect('.cho 深色无横向溢出', dark.docScrollWidth <= dark.innerWidth,
    JSON.stringify({ scrollWidth: dark.docScrollWidth, innerWidth: dark.innerWidth }));
  expect('.cho 深色 #viewer ≥540', dark.viewerHeight >= 540,
    JSON.stringify({ viewer: dark.viewerHeight }));
  await snapshot(cdp, 'v3-06-cho-dark-390.png');
  await setTheme(cdp, 'light');
}

async function audit960(cdp) {
  await setViewport(cdp, 960, 900);
  await setTheme(cdp, 'light');
  await loadTab(cdp);
  const light = await state(cdp);
  expect('960 初始 #viewer ≥540', light.viewerHeight >= 540,
    JSON.stringify({ viewer: light.viewerHeight, chrome: light.chromeHeight }));
  expect('960 顶部三段总高 ≤180', light.chromeHeight <= 180,
    JSON.stringify({ sum: light.chromeHeight }));
  expect('960 无横向溢出', light.docScrollWidth <= light.innerWidth,
    JSON.stringify({ scrollWidth: light.docScrollWidth, innerWidth: light.innerWidth }));
  await snapshot(cdp, 'v3-06-tab-960.png');

  await setTheme(cdp, 'deep');
  const dark = await state(cdp);
  expect('960 深色无横向溢出', dark.docScrollWidth <= dark.innerWidth,
    JSON.stringify({ scrollWidth: dark.docScrollWidth, innerWidth: dark.innerWidth }));
  expect('960 深色 #viewer ≥540', dark.viewerHeight >= 540,
    JSON.stringify({ viewer: dark.viewerHeight }));
  await snapshot(cdp, 'v3-06-tab-dark-960.png');
  await setTheme(cdp, 'light');
}

async function auditWebMode(cdp) {
  const web = PLAYER.replace('app=1', 'probe=v306web');
  await cdp.send('Page.navigate', { url: web });
  await waitPlayer(cdp, 'probe=v306web');
  await loadTab(cdp);
  const info = await state(cdp);
  expect('Web 模式顶栏不显示返回', info.topbarVisible.includes('app-back') === false,
    JSON.stringify(info.topbarVisible));
  await evaluate(cdp, `document.getElementById('more').click()`);
  await sleep(80);
  const more = await state(cdp);
  expect('Web 模式更多面板显示编辑 / 打开', more.editVisible && more.openVisible,
    JSON.stringify({ edit: more.editVisible, open: more.openVisible }));
}

async function main() {
  const profile = mkdtempSync(path.join(tmpRoot(), 'gs-v3-06-'));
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

    await cdp.send('Page.navigate', { url: `${PLAYER}&probe=v306` });
    await waitPlayer(cdp, 'probe=v306');
    await auditTab390(cdp);
    await auditCho390(cdp);
    await audit960(cdp);
    await auditWebMode(cdp);
    expect('全程 0 个控制台 / 运行时错误', errors === 0, JSON.stringify({ errors }));
    console.log('\nV3-06 通过：壳层收口，谱面吃满剩余高度，顶部信息 / 控制不超过两行。');
  } finally {
    edge.kill();
  }
}

await main();
