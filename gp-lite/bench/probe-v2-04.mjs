// V2-04 验收：ChordPro 拍号 / 和弦时长 / 和弦起点高亮。
// 3/4 样谱 + 6/8 合成谱；只验证起点高亮，不验证区间横线 / 边界竖线。
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { tmpRoot } from './_tmp.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const OUT = path.dirname(fileURLToPath(import.meta.url));
const ROOT = 'I:/My Projects/GuitarShell';
const GP_LITE = path.join(ROOT, 'gp-lite');
const THREE = path.join(ROOT, 'gp-lite', 'samples', 'chordpro-3-4.cho');
const GTM = path.join(GP_LITE, 'songs', 'first-study.gtm');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 29348;
const EDITOR = pathToFileURL(path.join(GP_LITE, 'editor.html')).href;
const PLAYER = pathToFileURL(path.join(GP_LITE, 'player.html')).href;

const SIX = `{title: 六八拍骨架}
{tempo: 180}
{time: 6/8}
[C]一 [G]二 [Am]三 [F]四 [C]五 [G]六
[F]七 [C]八 [G]九 [Am]十 [F]十一 [G]十二
`;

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

async function setFile(cdp, selector, file) {
  const { root } = await cdp.send('DOM.getDocument', { depth: 2 });
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
  assert.ok(nodeId, `${selector} 未找到`);
  await cdp.send('DOM.setFileInputFiles', { nodeId, files: [file] });
}

async function activeChord(cdp) {
  return evaluate(cdp, `(() => {
    const state = window.__m1.state();
    const active = document.querySelectorAll('#cp-sheet .cp-chord.is-current');
    const el = active[0];
    return {
      state,
      activeCount: active.length,
      chord: el?.textContent || '',
      bar: el?.closest('.cp-line')?.dataset.bar ?? null,
      chordIndex: el?.dataset.chordIndex ?? null,
      svg: document.querySelectorAll('#cp-sheet svg').length,
      tabSvg: document.querySelectorAll('#window svg').length,
      playhead: document.querySelectorAll('#cp-sheet .playhead').length,
      meta: document.querySelector('#cp-sheet .cp-meta')?.textContent || '',
      lines: document.querySelectorAll('#cp-sheet .cp-line').length,
      status: document.getElementById('status').textContent
    };
  })()`);
}

async function waitChord(cdp, name, timeout = 4000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const item = await activeChord(cdp);
    if (item.activeCount === 1 && item.chord === name) return item;
    await sleep(50);
  }
  throw new Error(`等待和弦 ${name} 超时`);
}

async function setCheckbox(cdp, id, checked) {
  await evaluate(cdp, `(() => {
    const el = document.getElementById(${JSON.stringify(id)});
    el.checked = ${checked ? 'true' : 'false'};
    el.dispatchEvent(new Event('change'));
  })()`);
}

async function main() {
  const profile = mkdtempSync(path.join(tmpRoot(), 'gs-v2-04-'));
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

    await cdp.send('Page.navigate', { url: PLAYER });
    await waitPlayer(cdp);
    await evaluate(cdp, `window.__m1.loadChordPro(${JSON.stringify(readFileSync(THREE, 'utf8'))}, 'chordpro-3-4.cho')`);
    await sleep(200);
    let dom = await activeChord(cdp);
    expect('3/4 样谱识别 4 小节 / 12 个和弦', dom.state.mode === 'chordpro' && dom.state.chordpro?.barCount === 4 && dom.state.chordpro?.chordSpanCount === 12 && dom.lines === 4,
      JSON.stringify({ mode: dom.state.mode, bars: dom.state.chordpro?.barCount, spans: dom.state.chordpro?.chordSpanCount, lines: dom.lines }));
    expect('3/4 时间轴为 1440 ticks / 5760 total', dom.state.chordpro?.barTicks === 1440 && dom.state.total === 5760 && dom.state.chordpro?.time?.numerator === 3 && dom.state.chordpro?.time?.denominator === 4,
      JSON.stringify({ barTicks: dom.state.chordpro?.barTicks, total: dom.state.total, time: dom.state.chordpro?.time }));
    expect('播放页显示实际拍号', dom.meta.includes('3/4'), dom.meta);

    await setCheckbox(cdp, 'metronome', true);
    await setCheckbox(cdp, 'countin-on', true);
    await evaluate(cdp, `document.getElementById('play').click()`);
    await sleep(250);
    const countIn = await activeChord(cdp);
    expect('3/4 预备拍数 3 拍', countIn.state.countInSources === 3 && countIn.state.countInRemaining > 0 && countIn.status.includes('预备拍 1/3'),
      JSON.stringify({ sources: countIn.state.countInSources, remaining: countIn.state.countInRemaining, status: countIn.status }));

    const first = await waitChord(cdp, 'G', 5000);
    expect('3/4 进入播放并按 12 个和弦调度节拍器', first.state.playing === true && first.state.events.clicks === 12 && first.state.events.notes === 0,
      JSON.stringify({ playing: first.state.playing, clicks: first.state.events.clicks, notes: first.state.events.notes }));
    expect('当前和弦切到 G，且只高亮一个 token', first.chord === 'G' && first.activeCount === 1 && first.bar === '0' && first.chordIndex === '1',
      JSON.stringify({ chord: first.chord, active: first.activeCount, bar: first.bar, index: first.chordIndex }));

    await evaluate(cdp, `document.getElementById('play').click()`);
    await sleep(250);
    const paused = await activeChord(cdp);
    expect('暂停保留当前和弦高亮', paused.state.paused === true && paused.activeCount === 1 && paused.chord === 'G' && paused.chordIndex === '1',
      JSON.stringify({ paused: paused.state.paused, chord: paused.chord, index: paused.chordIndex, active: paused.activeCount }));

    await evaluate(cdp, `document.getElementById('play').click()`);
    await sleep(250);
    const resumed = await activeChord(cdp);
    expect('继续不重数预备拍，仍只高亮一个和弦', resumed.state.playing === true && resumed.state.countInRemaining === 0 && resumed.activeCount === 1,
      JSON.stringify({ playing: resumed.state.playing, countIn: resumed.state.countInRemaining, active: resumed.activeCount }));
    await evaluate(cdp, `document.getElementById('play').click()`);
    await sleep(100);

    await setCheckbox(cdp, 'countin-on', false);
    await setCheckbox(cdp, 'metronome', true);
    await evaluate(cdp, `window.__m1.loadChordPro(${JSON.stringify(SIX)}, 'six-eight.cho')`);
    await sleep(200);
    const six = await activeChord(cdp);
    expect('6/8 时间轴为 1440 ticks / 2880 total', six.state.chordpro?.time?.numerator === 6 && six.state.chordpro?.time?.denominator === 8 && six.state.chordpro?.barTicks === 1440 && six.state.total === 2880,
      JSON.stringify({ time: six.state.chordpro?.time, barTicks: six.state.chordpro?.barTicks, total: six.state.total }));
    await evaluate(cdp, `document.getElementById('play').click()`);
    await sleep(300);
    const sixPlay = await activeChord(cdp);
    expect('6/8 每小节 6 个 click，不生成音符', sixPlay.state.playing === true && sixPlay.state.events.clicks === 12 && sixPlay.state.events.notes === 0,
      JSON.stringify({ playing: sixPlay.state.playing, clicks: sixPlay.state.events.clicks, notes: sixPlay.state.events.notes }));
    await evaluate(cdp, `document.getElementById('play').click()`);
    await sleep(100);

    const bad = await evaluate(cdp, `(() => {
      window.__m1.loadChordPro('{time: 5/5}\\n[C]一', 'bad-time.cho');
      return { state: window.__m1.state() };
    })()`);
    expect('非法拍号回落 4/4 并给 warning', bad.state.chordpro?.time?.numerator === 4 && bad.state.chordpro?.time?.denominator === 4 && bad.state.chordpro?.issues >= 1,
      JSON.stringify({ time: bad.state.chordpro?.time, issues: bad.state.chordpro?.issues }));

    const pure = await evaluate(cdp, `(() => {
      window.__m1.loadChordPro('{title: 纯和弦行}\\nC | G | Am | F\\n', 'pure.cho');
      const line = document.querySelector('#cp-sheet .cp-chord-only');
      return {
        text: line?.textContent || '',
        spans: line?.querySelectorAll('.cp-chord[data-chord-index]').length || 0,
        state: window.__m1.state()
      };
    })()`);
    expect('纯和弦行保留 | 分隔符并保留可高亮 token', pure.text === 'C | G | Am | F' && pure.spans === 4 && pure.state.chordpro?.chordSpanCount === 4,
      JSON.stringify({ text: pure.text, spans: pure.spans, spanCount: pure.state.chordpro?.chordSpanCount }));

    await evaluate(cdp, `window.__m1.loadChordPro(${JSON.stringify(readFileSync(THREE, 'utf8'))}, 'chordpro-3-4.cho')`);
    await sleep(200);
    await setCheckbox(cdp, 'countin-on', false);
    await setCheckbox(cdp, 'metronome', true);
    await evaluate(cdp, `document.getElementById('play').click()`);
    await sleep(350);
    const shot960 = await activeChord(cdp);
    expect('960 宽可见当前和弦高亮，且无 SVG 播放线', shot960.activeCount === 1 && shot960.playhead === 0 && shot960.svg === 0,
      JSON.stringify({ active: shot960.activeCount, chord: shot960.chord, bar: shot960.bar, svg: shot960.svg }));
    await snapshot(cdp, 'v2-04-chordpro-3-4-960.png');

    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 640,
      deviceScaleFactor: 1,
      mobile: true
    });
    await evaluate(cdp, `new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))`);
    await sleep(350);
    const shot390 = await activeChord(cdp);
    expect('390 宽保持 3/4 谱面与高亮', shot390.state.mode === 'chordpro' && shot390.state.chordpro?.barCount === 4 && shot390.activeCount === 1,
      JSON.stringify({ mode: shot390.state.mode, bars: shot390.state.chordpro?.barCount, active: shot390.activeCount, chord: shot390.chord }));
    await snapshot(cdp, 'v2-04-chordpro-3-4-390.png');

    const gtmText = readFileSync(GTM, 'utf8');
    await evaluate(cdp, `window.__m1.load(${JSON.stringify(gtmText)}, 'first-study.gtm')`);
    await sleep(250);
    const tab = await activeChord(cdp);
    expect('打开 .gtm 回到 tick，清掉和弦高亮', tab.state.mode === 'tab' && tab.state.playheadMode === 'tick' && tab.activeCount === 0 && tab.tabSvg === 1,
      JSON.stringify({ mode: tab.state.mode, playheadMode: tab.state.playheadMode, active: tab.activeCount, tabSvg: tab.tabSvg }));

    await cdp.send('Page.navigate', { url: EDITOR });
    await waitEditor(cdp);
    await setFile(cdp, '#file-cho', THREE);
    await sleep(400);
    const editor = await evaluate(cdp, `(() => ({
      state: window.__editor.state(),
      previewMeta: document.getElementById('preview-meta').textContent
    }))()`);
    expect('编辑器预览显示 3/4', editor.state.mode === 'chordpro' && editor.state.chordpro?.time?.numerator === 3 && editor.previewMeta.includes('3/4'),
      JSON.stringify({ mode: editor.state.mode, time: editor.state.chordpro?.time, previewMeta: editor.previewMeta }));

    const errors = cdp.events.filter((message) => {
      if (message.method === 'Runtime.exceptionThrown') return true;
      if (message.method === 'Log.entryAdded') return message.params?.entry?.level === 'error';
      if (message.method === 'Runtime.consoleAPICalled') return message.params?.type === 'error';
      return false;
    });
    expect('全程 0 个控制台 / 运行时错误', errors.length === 0, JSON.stringify(errors.map((item) => item.method)));

    cdp.close();
    console.log('\nV2-04 通过：ChordPro 支持 3/4、6/8，小节时长按拍号计算，和弦起点高亮随播放跳转。');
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
