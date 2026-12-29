// V3-01a 验收：草稿格式标记 cho / gtm、{time: 3/4} 编辑保存重开播放、无标记回退。
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { tmpRoot } from './_tmp.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const OUT = path.dirname(fileURLToPath(import.meta.url));
const ROOT = 'I:/My Projects/GuitarShell';
const GP_LITE = path.join(ROOT, 'gp-lite');
const CHO = path.join(GP_LITE, 'samples', 'chordpro-8bars.cho');
const GTM = path.join(GP_LITE, 'songs', 'first-study.gtm');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 29348;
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
    try {
      const state = await evaluate(cdp, `(() => {
        if (!window.__editor) return null;
        const s = window.__editor.state();
        return { ready: document.readyState === 'complete' && s.ready, ...s };
      })()`);
      if (state?.ready) return state;
    } catch { /* navigating */ }
    await sleep(100);
  }
  throw new Error('editor.html 未就绪');
}

async function waitPlayer(cdp, expected = '') {
  for (let i = 0; i < 150; i += 1) {
    try {
      const state = await evaluate(cdp, `(() => {
        if (!window.__m1) return null;
        if (${JSON.stringify(expected)} && !location.search.includes(${JSON.stringify(expected)})) return null;
        const s = window.__m1.state();
        return { ready: document.readyState === 'complete', ...s };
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

async function main() {
  const profile = mkdtempSync(path.join(tmpRoot(), 'gs-v3-01a-'));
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

    const choText = readFileSync(CHO, 'utf8').replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
    const gtmText = readFileSync(GTM, 'utf8');
    const editedCho = choText
      .replace('{title: 八小节弹唱骨架}', '{title: 八小节拍号编辑}')
      .replace('{tempo: 76}', '{tempo: 92}\n{time: 3/4}');

    await cdp.send('Page.navigate', { url: EDITOR });
    await waitEditor(cdp);
    const edited = await evaluate(cdp, `(() => {
      window.__editor.loadChordPro(${JSON.stringify(editedCho)}, 'chordpro-3-4-edit.cho');
      return { state: window.__editor.state(), meta: document.getElementById('preview-meta').textContent };
    })()`);
    expect('编辑器识别编辑后的 3/4', edited.state.chordpro?.time?.numerator === 3
      && edited.state.chordpro?.time?.denominator === 4 && edited.meta.includes('3/4'),
      JSON.stringify({ time: edited.state.chordpro?.time, meta: edited.meta }));

    const saved = await evaluate(cdp, `(() => {
      const result = window.__editor.save();
      return {
        result,
        state: window.__editor.state(),
        format: localStorage.getItem('gs-gp-lite-format'),
        name: localStorage.getItem('gs-gp-lite-name')
      };
    })()`);
    expect('保存 .cho 时写入 cho 格式标记', saved.format === 'cho' && /\.cho$/.test(saved.name || ''),
      JSON.stringify({ format: saved.format, name: saved.name }));
    expect('保存内容保留 3/4', saved.result?.text.includes('{time: 3/4}') && saved.state.dirty === false,
      JSON.stringify({ dirty: saved.state.dirty }));

    const reopened = await evaluate(cdp, `(() => {
      window.__editor.loadChordPro(${JSON.stringify(saved.result.text)}, ${JSON.stringify(saved.result.name)});
      return { state: window.__editor.state(), source: window.__editor.source() };
    })()`);
    expect('保存的 3/4 .cho 重开一致', reopened.source === editedCho
      && reopened.state.chordpro?.time?.numerator === 3 && reopened.state.errors === 0,
      JSON.stringify({ time: reopened.state.chordpro?.time, errors: reopened.state.errors }));

    await evaluate(cdp, `(() => {
      window.__editor.loadChordPro(${JSON.stringify(saved.result.text)}, ${JSON.stringify(saved.result.name)});
      document.getElementById('try').click();
    })()`);
    let player = await waitPlayer(cdp);
    expect('3/4 草稿进播放页仍按 ChordPro', player.mode === 'chordpro' && player.chordpro?.title === '八小节拍号编辑',
      JSON.stringify({ mode: player.mode, title: player.chordpro?.title }));
    expect('3/4 时间轴为 1440 ticks / 8 小节', player.chordpro?.barTicks === 1440 && player.chordpro?.barCount === 8,
      JSON.stringify({ barTicks: player.chordpro?.barTicks, bars: player.chordpro?.barCount }));

    await evaluate(cdp, `window.__m1.play()`);
    await sleep(350);
    const countIn = await evaluate(cdp, `(() => {
      const s = window.__m1.state();
      return { status: s.status, sources: s.countInSources, playing: s.playing };
    })()`);
    expect('3/4 预备拍为 3 click', countIn.sources === 3 && countIn.status.includes('1/3'),
      JSON.stringify(countIn));
    await sleep(2300);
    const active = await evaluate(cdp, `(() => {
      const s = window.__m1.state();
      return {
        playing: s.playing,
        status: s.status,
        active: document.querySelectorAll('.cp-chord.is-current').length,
        chord: document.querySelector('.cp-chord.is-current')?.textContent || ''
      };
    })()`);
    expect('播放后出现且只出现一个当前和弦高亮', active.playing === true && active.active === 1,
      JSON.stringify(active));
    await snapshot(cdp, 'v3-01a-3-4-highlight-960.png');
    await evaluate(cdp, `window.__m1.pause()`);

    const markerCho = await evaluate(cdp, `(() => {
      localStorage.setItem('gs-gp-lite-source', '只有歌词\\n第二行');
      localStorage.setItem('gs-gp-lite-name', '无扩展名草稿');
      localStorage.setItem('gs-gp-lite-format', 'cho');
      location.href = ${JSON.stringify(PLAYER + '?draft=1&probe=cho')};
      return 'go';
    })()`);
    expect('切换到格式标记 cho 草稿', markerCho === 'go');
    player = await waitPlayer(cdp, 'probe=cho');
    expect('cho 标记优先于扩展名 / 内容判型', player.mode === 'chordpro',
      JSON.stringify({ mode: player.mode, name: player.title }));

    await evaluate(cdp, `(() => {
      localStorage.setItem('gs-gp-lite-source', ${JSON.stringify(gtmText)});
      localStorage.setItem('gs-gp-lite-name', 'draft.cho');
      localStorage.setItem('gs-gp-lite-format', 'gtm');
      location.href = ${JSON.stringify(PLAYER + '?draft=1&probe=gtm')};
      return 'go';
    })()`);
    player = await waitPlayer(cdp, 'probe=gtm');
    expect('gtm 标记优先于 .cho 扩展名', player.mode === 'tab' && player.measures === 8,
      JSON.stringify({ mode: player.mode, measures: player.measures }));

    await evaluate(cdp, `(() => {
      localStorage.setItem('gs-gp-lite-source', ${JSON.stringify(choText)});
      localStorage.setItem('gs-gp-lite-name', 'fallback.cho');
      localStorage.removeItem('gs-gp-lite-format');
      location.href = ${JSON.stringify(PLAYER + '?draft=1&probe=fallback')};
      return 'go';
    })()`);
    player = await waitPlayer(cdp, 'probe=fallback');
    expect('格式标记缺失时回退自动判型', player.mode === 'chordpro' && player.chordpro?.barCount === 8,
      JSON.stringify({ mode: player.mode, bars: player.chordpro?.barCount }));

    await evaluate(cdp, `(() => {
      localStorage.setItem('gs-gp-lite-source', '只有歌词\\n第二行');
      localStorage.setItem('gs-gp-lite-name', '无扩展名草稿');
      localStorage.setItem('gs-gp-lite-format', 'cho');
      location.href = ${JSON.stringify(PLAYER + '?probe=nodraft')};
      return 'go';
    })()`);
    player = await waitPlayer(cdp, 'probe=nodraft');
    expect('不带 ?draft=1 时不读草稿', player.mode === 'tab' && player.measures === 8,
      JSON.stringify({ mode: player.mode, measures: player.measures }));

    const errors = cdp.events.filter((message) => {
      if (message.method === 'Runtime.exceptionThrown') return true;
      if (message.method === 'Log.entryAdded') return message.params?.entry?.level === 'error';
      if (message.method === 'Runtime.consoleAPICalled') return message.params?.type === 'error';
      return false;
    });
    expect('全程 0 个控制台 / 运行时错误', errors.length === 0, JSON.stringify(errors.map((item) => item.method)));

    cdp.close();
    console.log('\nV3-01a 通过：cho / gtm 格式标记生效，3/4 编辑保存重开播放闭环，无标记回退正常。');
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
