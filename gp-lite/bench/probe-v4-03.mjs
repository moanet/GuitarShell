// A 音符音量 / B GTM 暗色专项探针：360×900 / deep 单组。
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PLAYER = `${pathToFileURL(path.join(ROOT, 'gp-lite/player.html')).href}?scoreId=probe-v4-03`;
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 29403;
const VIEW_W = Number(process.env.GS_PROBE_W || 360);
const VIEW_H = Number(process.env.GS_PROBE_H || 900);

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
      if (res.ok) return;
    } catch { /* wait */ }
    await sleep(100);
  }
  throw new Error('Edge 调试端口未启动');
}

async function connectPage() {
  const pages = await fetch(`http://127.0.0.1:${PORT}/json/list`).then((res) => res.json());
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

async function waitPlayer(cdp) {
  for (let i = 0; i < 150; i += 1) {
    try {
      const state = await evaluate(cdp, `window.__m1 ? ({ ready: document.readyState === 'complete', ...__m1.state() }) : null`);
      if (state?.ready) return state;
    } catch { /* navigating */ }
    await sleep(100);
  }
  throw new Error('player.html 未就绪');
}

const eight = `# syntax=tab
# time=4/4

e|0---|0---|0---|0---|0---|0---|0---|0---|
B|----|----|----|----|----|----|----|----|
G|----|----|----|----|----|----|----|----|
D|----|----|----|----|----|----|----|----|
A|----|----|----|----|----|----|----|----|
E|----|----|----|----|----|----|----|----|`;

const cho = `{title: 音量探针}
{time: 4/4}
[C]一行 [G]两行 [Am]三行 [F]四行
[C]五行 [G]六行 [Am]七行 [F]八行`;

async function main() {
  const profile = mkdtempSync(path.join(os.tmpdir(), 'gs-v4-03-'));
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
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: VIEW_W, height: VIEW_H, deviceScaleFactor: 1, mobile: true });
    await cdp.send('Page.navigate', { url: PLAYER });
    await waitPlayer(cdp);
    await evaluate(cdp, `localStorage.setItem('gs_theme', 'deep'); localStorage.setItem('gs-gp-lite-source', ${JSON.stringify(eight)}); localStorage.setItem('gs-gp-lite-name', 'probe-v4-03.gtm'); localStorage.setItem('gs-gp-lite-format', 'gtm'); localStorage.removeItem('gs-player-note-volume'); localStorage.removeItem('gs-gp-lite-session-v1'); 'seeded'`);
    await cdp.send('Page.reload', { ignoreCache: true });
    await sleep(800);
    const boot = await evaluate(cdp, `({ ...__m1.state(), theme: document.documentElement.dataset.theme })`);
    expect('A 默认 75%，50% 对应旧响度基准', boot.noteVolume === 75 && boot.noteGain === 2.25, JSON.stringify({ volume: boot.noteVolume, gain: boot.noteGain }));
    expect('深色主题进入播放页', boot.theme === 'deep', boot.theme);

    const darkTab = await evaluate(cdp, `(() => {
      const svg = document.querySelector('#window svg');      const rect = svg?.querySelector(':scope > rect');
      const line = svg?.querySelector('line');
      const fills = [...new Set([...svg.querySelectorAll('[fill]')].map((el) => el.getAttribute('fill')))];
      const strokes = [...new Set([...svg.querySelectorAll('[stroke]')].map((el) => el.getAttribute('stroke')))];
      return {
        theme: __m1.state().theme,
        surface: rect?.getAttribute('fill') || '',
        staff: line?.getAttribute('stroke') || '',
        fills,
        strokes,
        hasBlueBlack: fills.includes('#14171d') || strokes.includes('#14171d'),
        hasWhite: fills.includes('#ffffff') || strokes.includes('#ffffff')
      };
    })()`);
    expect('GTM 暗色使用暖黑底与浅色谱面', darkTab.theme === 'dark' && darkTab.surface === '#1C1409' && darkTab.staff === '#5A5046' && darkTab.fills.includes('#EAE3D9') && darkTab.fills.includes('#CFC6BA'), JSON.stringify(darkTab));
    expect('GTM 暗色无残留蓝黑 / 白底', darkTab.hasBlueBlack === false && darkTab.hasWhite === false, JSON.stringify(darkTab));

    const darkShot = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    const darkShotPath = path.join(os.tmpdir(), `probe-v4-03-${VIEW_W}-dark-tab.png`);
    writeFileSync(darkShotPath, Buffer.from(darkShot.data, 'base64'));


    const lightTab = await evaluate(cdp, `(() => {
      document.documentElement.dataset.theme = 'light';
      window.dispatchEvent(new CustomEvent('gs-theme-changed', { detail: { theme: 'light' } }));
      const svg = document.querySelector('#window svg');
      return {
        theme: __m1.state().theme,
        surface: svg?.querySelector(':scope > rect')?.getAttribute('fill') || '',
        staff: svg?.querySelector('line')?.getAttribute('stroke') || ''
      };
    })()`);
    expect('切回浅色后谱面重绘为白底', lightTab.theme === 'light' && lightTab.surface === '#ffffff' && lightTab.staff === '#4b525c', JSON.stringify(lightTab));

    const backToDark = await evaluate(cdp, `(() => {
      document.documentElement.dataset.theme = 'deep';
      window.dispatchEvent(new CustomEvent('gs-theme-changed', { detail: { theme: 'deep' } }));
      const svg = document.querySelector('#window svg');
      return {
        theme: __m1.state().theme,
        surface: svg?.querySelector(':scope > rect')?.getAttribute('fill') || ''
      };
    })()`);
    expect('切回暗色后谱面重绘为暖黑底', backToDark.theme === 'dark' && backToDark.surface === '#1C1409', JSON.stringify(backToDark));

    const panel = await evaluate(cdp, `(() => {
      document.getElementById('more').click();
      const panel = document.getElementById('more-panel');
      const row = document.getElementById('note-volume').closest('.more-section');
      const input = document.getElementById('note-volume');
      const value = document.getElementById('note-volume-value');
      const pr = panel.getBoundingClientRect();
      const rr = row.getBoundingClientRect();
      const ir = input.getBoundingClientRect();
      return {
        panelHidden: panel.hidden,
        rowDisplay: getComputedStyle(row).display,
        rowRect: { left: rr.left, right: rr.right, top: rr.top, bottom: rr.bottom, width: rr.width, height: rr.height },
        inputRect: { width: ir.width, height: ir.height },
        panelRect: { left: pr.left, right: pr.right, width: pr.width },
        inputValue: input.value,
        valueText: value.textContent,
        docWidth: document.documentElement.scrollWidth,
        bodyWidth: document.body.scrollWidth
      };
    })()`);
    expect('更多面板出现音量行，默认 75%', panel.rowDisplay !== 'none' && panel.inputValue === '75' && panel.valueText === '75%', JSON.stringify(panel));
    expect('360 宽面板与滑杆不溢出，触控高度可用', panel.panelRect.left >= -0.5 && panel.panelRect.right <= VIEW_W + 0.5 && panel.inputRect.height >= 28 && panel.docWidth <= VIEW_W && panel.bodyWidth <= VIEW_W, JSON.stringify(panel));

    const focusBox = await evaluate(cdp, `(() => {
      const rect = document.getElementById('note-volume').getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })()`);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: focusBox.x, y: focusBox.y, button: 'left', clickCount: 1 });
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: focusBox.x, y: focusBox.y, button: 'left', clickCount: 1 });
    await sleep(120);
    const tapFocus = await evaluate(cdp, `(() => {
      const input = document.getElementById('note-volume');
      const s = getComputedStyle(input);
      return { active: document.activeElement === input, focusVisible: input.matches(':focus-visible'), outlineStyle: s.outlineStyle, outlineWidth: s.outlineWidth, outlineColor: s.outlineColor, tapHighlight: s.webkitTapHighlightColor };
    })()`);

    await evaluate(cdp, `document.getElementById('voice-demo').focus(); 'ready'`);
    await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await sleep(120);
    const keyboardFocus = await evaluate(cdp, `(() => {
      const input = document.getElementById('note-volume');
      const s = getComputedStyle(input);
      return { active: document.activeElement === input, focusVisible: input.matches(':focus-visible'), outlineStyle: s.outlineStyle, outlineWidth: s.outlineWidth, outlineColor: s.outlineColor };
    })()`);
    console.log('  focus probe', JSON.stringify({ tapFocus, keyboardFocus }));
    expect('点按音量滑杆不出现焦点环', tapFocus.active === true && tapFocus.focusVisible === false && tapFocus.outlineStyle === 'none' && tapFocus.tapHighlight === 'rgba(0, 0, 0, 0)', JSON.stringify(tapFocus));
    expect('键盘 Tab 到音量滑杆保留暖色 2px 焦点环', keyboardFocus.active === true && keyboardFocus.focusVisible === true && keyboardFocus.outlineStyle === 'solid' && keyboardFocus.outlineWidth === '2px' && keyboardFocus.outlineColor === 'rgb(232, 185, 106)', JSON.stringify(keyboardFocus));

    const values = await evaluate(cdp, `(() => {
      const input = document.getElementById('note-volume');
      const set = (v) => { input.value = String(v); input.dispatchEvent(new Event('input', { bubbles: true })); return __m1.state(); };
      return { zero: set(0), half: set(50), full: set(100), seventyFive: set(75) };
    })()`);
    expect('0% 静音、50% = 1.0、100% 约 +12 dB', values.zero.noteGain === 0 && values.half.noteGain === 1 && Math.abs(values.full.noteGain - 4) < 0.001, JSON.stringify({ zero: values.zero.noteGain, half: values.half.noteGain, full: values.full.noteGain }));
    expect('滑杆百分比同步且 75 可恢复', values.seventyFive.noteVolume === 75 && values.seventyFive.noteGain === 2.25, JSON.stringify({ volume: values.seventyFive.noteVolume, gain: values.seventyFive.noteGain }));

    await evaluate(cdp, `(() => { const box = document.getElementById('countin-on'); if (box?.checked) { box.checked = false; box.dispatchEvent(new Event('change', {bubbles:true})); } return box?.checked; })()`);
    await evaluate(cdp, `__m1.play(); 'started'`);
    await sleep(500);
    const playing = await evaluate(cdp, `__m1.state()`);
    expect('播放中音符总线已建立并调度音符', playing.noteBus === true && playing.events.notes > 0, JSON.stringify({ noteBus: playing.noteBus, notes: playing.events.notes }));
    await evaluate(cdp, `__m1.setNoteVolume(50); __m1.pause(); 'paused'`);

    await cdp.send('Page.reload', { ignoreCache: true });
    await sleep(800);
    const persisted = await evaluate(cdp, `__m1.state()`);
    expect('重开页面保持 50%', persisted.noteVolume === 50 && persisted.noteGain === 1, JSON.stringify({ volume: persisted.noteVolume, gain: persisted.noteGain }));

    const chord = await evaluate(cdp, `(() => {
      __m1.loadChordPro(${JSON.stringify(cho)});
      document.getElementById('more').click();
      const row = document.getElementById('note-volume').closest('.more-section');
      return { mode: __m1.state().mode, rowDisplay: getComputedStyle(row).display, rowHidden: row.offsetParent === null };
    })()`);
    expect('ChordPro 不显示音符音量', chord.mode === 'chordpro' && chord.rowDisplay === 'none' && chord.rowHidden === true, JSON.stringify(chord));

    await evaluate(cdp, `__m1.load(${JSON.stringify(eight)}, 'probe-v4-03.gtm', 'gtm'); __m1.setNoteVolume(75); 'restored'`);
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    const out = path.join(os.tmpdir(), `probe-v4-03-${VIEW_W}.png`);
    writeFileSync(out, Buffer.from(shot.data, 'base64'));
    expect('运行期无异常', errors === 0, `errors=${errors}`);
    console.log(`\nA 音量探针通过，截图 ${out}`);
  } finally {
    edge.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
