// V2-03 验收：ChordPro 接回播放器。打开 / 导入 .cho 后按行滚动，只跑节拍器 / 预备拍；
// 不画和弦 / 音符光标，不做自动伴奏；编辑器“播放”能把 .cho 带过来。
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { tmpRoot } from './_tmp.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const OUT = path.dirname(fileURLToPath(import.meta.url));
const ROOT = 'I:/My Projects/GuitarShell';
const GP_LITE = path.join(ROOT, 'gp-lite');
const CHO = path.join(ROOT, 'gp-lite', 'samples', 'chordpro-8bars.cho');
const GTM = path.join(GP_LITE, 'songs', 'first-study.gtm');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 29347;
const EDITOR = pathToFileURL(path.join(GP_LITE, 'editor.html')).href;
const PLAYER = pathToFileURL(path.join(GP_LITE, 'player.html')).href;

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

async function waitPlayer(cdp) {
  for (let i = 0; i < 200; i += 1) {
    const state = await evaluate(cdp, `(() => {
      if (!window.__m1) return null;
      const s = window.__m1.state();
      return { ready: document.readyState === 'complete', ...s };
    })()`);
    if (state?.ready && state.mode) return state;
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

async function setFile(cdp, selector, file) {
  const { root } = await cdp.send('DOM.getDocument', { depth: 2 });
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
  assert.ok(nodeId, `${selector} 未找到`);
  await cdp.send('DOM.setFileInputFiles', { nodeId, files: [file] });
}

async function playerDom(cdp) {
  return evaluate(cdp, `(() => {
    const state = window.__m1.state();
    const sheet = document.getElementById('cp-sheet');
    return {
      state,
      lines: sheet.querySelectorAll('.cp-line').length,
      sections: sheet.querySelectorAll('.cp-section').length,
      chords: [...sheet.querySelectorAll('.cp-chord')].map((el) => el.textContent).filter(Boolean),
      chordOnly: sheet.querySelectorAll('.cp-chord-only').length,
      sheetText: sheet.textContent || '',
      svg: document.querySelectorAll('#window svg').length,
      playhead: sheet.querySelectorAll('.playhead').length,
      cpVisible: !sheet.hidden,
      spacerHidden: document.getElementById('spacer').hidden,
      soundDisabled: document.getElementById('sound').disabled,
      loopDisabled: document.getElementById('loop').disabled,
      playText: document.getElementById('play').textContent,
      status: document.getElementById('status').textContent,
      scrollTop: document.getElementById('stage').scrollTop
    };
  })()`);
}

async function main() {
  const profile = mkdtempSync(path.join(tmpRoot(), 'gs-v2-03-'));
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
    await cdp.send('DOM.enable');
    await cdp.send('Log.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 960,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false
    });

    await cdp.send('Page.navigate', { url: EDITOR });
    const editorReady = await waitEditor(cdp);
    expect('编辑器默认仍是 GTM', editorReady.mode === 'tab' && editorReady.measures === 8,
      JSON.stringify({ mode: editorReady.mode, measures: editorReady.measures }));

    await setFile(cdp, '#file-cho', CHO);
    await sleep(500);
    const choEditor = await evaluate(cdp, `(() => ({
      state: window.__editor.state(),
      tryDisabled: document.getElementById('try').disabled,
      tryText: document.getElementById('try').textContent
    }))()`);
    expect('编辑器 .cho 可进入播放', choEditor.state.mode === 'chordpro' && choEditor.state.fileName.endsWith('.cho'),
      JSON.stringify({ mode: choEditor.state.mode, name: choEditor.state.fileName }));
    expect('编辑器“播放”已启用，保存也启用', choEditor.tryDisabled === false && choEditor.tryText === '播放' && choEditor.state.saveDisabled === false,
      JSON.stringify({ tryDisabled: choEditor.tryDisabled, tryText: choEditor.tryText, saveDisabled: choEditor.state.saveDisabled }));

    await evaluate(cdp, `document.getElementById('try').click()`);
    let playerReady = null;
    for (let i = 0; i < 120; i += 1) {
      playerReady = await evaluate(cdp, `(() => {
        if (!location.href.includes('player.html')) return null;
        if (!window.__m1) return null;
        const s = window.__m1.state();
        return { ready: s.mode === 'chordpro' && s.chordpro?.barCount === 8, ...s };
      })()`);
      if (playerReady?.ready) break;
      await sleep(100);
    }
    expect('编辑器“播放”进入 ChordPro 播放器', Boolean(playerReady?.ready), JSON.stringify(playerReady));

    let dom = await playerDom(cdp);
    expect('播放器识别 8 行 / 8 小节', dom.state.mode === 'chordpro' && dom.state.chordpro?.barCount === 8 && dom.lines === 8,
      JSON.stringify({ mode: dom.state.mode, barCount: dom.state.chordpro?.barCount, lines: dom.lines }));
    expect('播放器保留标题 / 和弦 / 段落', dom.state.title === '八小节弹唱骨架' && dom.chords.includes('F') && dom.sections === 2,
      JSON.stringify({ title: dom.state.title, chords: dom.chords.slice(0, 4), sections: dom.sections }));
    expect('和弦谱可见，六线谱和播放线都不画', dom.cpVisible === true && dom.spacerHidden === true && dom.svg === 0 && dom.playhead === 0 && dom.state.playhead === false,
      JSON.stringify({ cp: dom.cpVisible, spacer: dom.spacerHidden, svg: dom.svg, playhead: dom.playhead }));
    expect('ChordPro 禁用声音 / 循环', dom.state.sound === false && dom.soundDisabled === true && dom.loopDisabled === true && dom.state.playheadMode === 'chord' && dom.state.notes.length === 0,
      JSON.stringify({ sound: dom.state.sound, soundDisabled: dom.soundDisabled, loopDisabled: dom.loopDisabled, playheadMode: dom.state.playheadMode, notes: dom.state.notes }));
    await snapshot(cdp, 'v2-03-chordpro-player-960.png');

    await evaluate(cdp, `(() => {
      const metro = document.getElementById('metronome');
      metro.checked = true;
      metro.dispatchEvent(new Event('change'));
      document.getElementById('countin-on').checked = true;
      document.getElementById('countin-on').dispatchEvent(new Event('change'));
      document.getElementById('play').click();
    })()`);
    await sleep(250);
    const countIn = await evaluate(cdp, `window.__m1.state()`);
    expect('开始播放先数预备拍', countIn.playing === true && countIn.countInRemaining > 0 && countIn.countInSources > 0 && countIn.status.includes('预备拍'),
      JSON.stringify({ countInRemaining: countIn.countInRemaining, sources: countIn.countInSources, status: countIn.status }));

    await sleep(3400);
    const playing = await playerDom(cdp);
    expect('预备拍结束后进入 ChordPro 滚动', playing.state.playing === true && playing.state.paused === false && playing.state.tick > 0 && playing.status.includes('播放中'),
      JSON.stringify({ playing: playing.state.playing, tick: playing.state.tick, status: playing.status }));

    await sleep(4000);
    const scrolled = await playerDom(cdp);
    expect('播放按行滚动，且不画 SVG 播放线', scrolled.state.bar >= 1 && scrolled.scrollTop > 0 && scrolled.playhead === 0 && scrolled.state.events.clicks === 32 && scrolled.state.events.notes === 0,
      JSON.stringify({ bar: scrolled.state.bar, scrollTop: scrolled.scrollTop, playhead: scrolled.playhead, clicks: scrolled.state.events.clicks, notes: scrolled.state.events.notes }));

    const beforePauseTick = scrolled.state.tick;
    await evaluate(cdp, `document.getElementById('play').click()`);
    await sleep(250);
    const paused = await playerDom(cdp);
    expect('暂停保留位置，页面不被播放线污染', paused.state.paused === true && paused.state.playing === false && paused.state.tick >= beforePauseTick && paused.playhead === 0,
      JSON.stringify({ paused: paused.state.paused, tick: paused.state.tick, playhead: paused.playhead }));

    await evaluate(cdp, `document.getElementById('play').click()`);
    await sleep(300);
    const resumed = await evaluate(cdp, `window.__m1.state()`);
    expect('继续不重数预备拍', resumed.playing === true && resumed.countInRemaining === 0,
      JSON.stringify({ countInRemaining: resumed.countInRemaining, status: resumed.status }));

    await evaluate(cdp, `document.getElementById('play').click()`);
    await sleep(150);

    const shortCho = `{title: 两行收尾}\n{tempo: 220}\n{start_of_verse}\n[C]一\n[G]二\n{end_of_verse}`;
    await evaluate(cdp, `window.__m1.loadChordPro(${JSON.stringify(shortCho)}, 'two.cho')`);
    await sleep(200);
    const two = await evaluate(cdp, `window.__m1.state()`);
    expect('短谱加载为 2 小节', two.mode === 'chordpro' && two.chordpro?.barCount === 2 && two.total === 3840,
      JSON.stringify({ barCount: two.chordpro?.barCount, total: two.total }));
    await evaluate(cdp, `document.getElementById('play').click()`);
    await sleep(3600);
    const finished = await evaluate(cdp, `window.__m1.state()`);
    expect('ChordPro 播放结束可重播，无越界光标', finished.playing === false && finished.playButton === '重播' && finished.status.includes('播放结束') && finished.bar === 1,
      JSON.stringify({ playButton: finished.playButton, status: finished.status, bar: finished.bar }));

    const gtmText = readFileSync(GTM, 'utf8');
    await evaluate(cdp, `window.__m1.load(${JSON.stringify(gtmText)}, 'first-study.gtm')`);
    await sleep(300);
    const tab = await playerDom(cdp);
    expect('打开 .gtm 回到原播放页', tab.state.mode === 'tab' && tab.state.measures === 8 && tab.state.playheadMode === 'tick' && tab.cpVisible === false,
      JSON.stringify({ mode: tab.state.mode, measures: tab.state.measures, playheadMode: tab.state.playheadMode }));

    await setFile(cdp, '#file', CHO);
    await sleep(500);
    const direct = await playerDom(cdp);
    expect('播放页可直接打开 .cho', direct.state.mode === 'chordpro' && direct.state.chordpro?.barCount === 8 && direct.lines === 8,
      JSON.stringify({ mode: direct.state.mode, barCount: direct.state.chordpro?.barCount, lines: direct.lines }));

    await evaluate(cdp, `window.__m1.loadChordPro(${JSON.stringify(readFileSync(CHO, 'utf8'))}, 'chordpro-8bars.cho')`);
    await sleep(300);
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 640,
      deviceScaleFactor: 1,
      mobile: true
    });
    await evaluate(cdp, `new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))`);
    await sleep(300);
    const mobile = await playerDom(cdp);
    expect('390 宽保持 ChordPro 弹唱谱', mobile.state.mode === 'chordpro' && mobile.lines === 8 && mobile.soundDisabled === true,
      JSON.stringify({ mode: mobile.state.mode, lines: mobile.lines, soundDisabled: mobile.soundDisabled }));
    await snapshot(cdp, 'v2-03-chordpro-player-390.png');

    const errors = cdp.events.filter((message) => {
      if (message.method === 'Runtime.exceptionThrown') return true;
      if (message.method === 'Log.entryAdded') return message.params?.entry?.level === 'error';
      if (message.method === 'Runtime.consoleAPICalled') return message.params?.type === 'error';
      return false;
    });
    expect('全程 0 个控制台 / 运行时错误', errors.length === 0, JSON.stringify(errors.map((item) => item.method)));

    cdp.close();
    console.log('\nV2-03 通过：ChordPro 已接回播放器，能按行滚动、数预备拍 / 打节拍，且不画 SVG 播放线、不自动伴奏。');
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
