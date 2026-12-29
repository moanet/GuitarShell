// V3-01 ChordPro 可编辑 + 保存 .cho 验收：改标题 / 拍号 / 和弦 / 歌词后可保存重开，编辑后可直接播放。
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
const PORT = 29347;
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

async function setFile(cdp, selector, file) {
  const { root } = await cdp.send('DOM.getDocument', { depth: 2 });
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
  assert.ok(nodeId, `${selector} 未找到`);
  await cdp.send('DOM.setFileInputFiles', { nodeId, files: [file] });
}

async function domState(cdp) {
  return evaluate(cdp, `(() => {
    const state = window.__editor.state();
    return {
      state,
      readOnly: document.getElementById('source').readOnly,
      source: document.getElementById('source').value,
      sourceHeading: document.getElementById('source-heading').textContent,
      sourceMeta: document.getElementById('source-meta').textContent,
      saveText: document.getElementById('save').textContent,
      tryText: document.getElementById('try').textContent,
      previewTitle: document.querySelector('.cp-title')?.textContent || '',
      previewMeta: document.querySelector('.cp-meta')?.textContent || '',
      previewText: document.getElementById('preview').textContent || '',
      status: document.getElementById('status').textContent
    };
  })()`);
}

async function main() {
  const profile = mkdtempSync(path.join(tmpRoot(), 'gs-v3-01-'));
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
    await cdp.send('Page.navigate', { url: PAGE });
    await waitReady(cdp);

    const choText = readFileSync(CHO, 'utf8').replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
    await setFile(cdp, '#file-cho', CHO);
    await sleep(500);
    const opened = await domState(cdp);
    expect('打开 .cho 后源码可编辑', opened.readOnly === false && opened.state.readonly === false,
      JSON.stringify({ dom: opened.readOnly, state: opened.state.readonly }));
    expect('保存按钮切为 .cho 且可用', opened.state.saveDisabled === false && opened.saveText === '保存 .cho',
      JSON.stringify({ disabled: opened.state.saveDisabled, text: opened.saveText }));
    expect('打开后不是未保存状态', opened.state.dirty === false && !opened.sourceMeta.includes('未保存'),
      JSON.stringify({ dirty: opened.state.dirty, meta: opened.sourceMeta }));

    const editedText = choText
      .replace('{title: 八小节弹唱骨架}', '{title: 八小节弹唱骨架（改）}')
      .replace('{tempo: 76}', '{tempo: 92}')
      .replace('{key: C}', '{key: G}')
      .replace('[C]走过熟悉[G]的街口', '[D]走过熟悉[G]的街口 呀')
      .replace('[F]如果风还[C]记得', '[F]如果风还[C]记得（改）');
    const typed = await evaluate(cdp, `(() => {
      const source = document.getElementById('source');
      source.value = ${JSON.stringify(editedText)};
      source.dispatchEvent(new Event('input', { bubbles: true }));
      return { dirty: window.__editor.state().dirty, status: document.getElementById('status').textContent };
    })()`);
    expect('输入后立即标记未保存', typed.dirty === true && typed.status.includes('未保存'),
      JSON.stringify(typed));

    await sleep(450);
    const dirty = await domState(cdp);
    expect('改标题 / 速度 / 调后实时重解析', dirty.state.title === '八小节弹唱骨架（改）'
      && dirty.state.chordpro?.tempo === 92 && dirty.state.chordpro?.key === 'G',
      JSON.stringify({ title: dirty.state.title, tempo: dirty.state.chordpro?.tempo, key: dirty.state.chordpro?.key }));
    expect('预览同步标题与速度', dirty.previewTitle === '八小节弹唱骨架（改）' && dirty.previewMeta.includes('92 BPM'),
      `${dirty.previewTitle} / ${dirty.previewMeta}`);
    expect('改歌词 / 和弦后预览同步', dirty.state.chordpro?.chords.includes('D')
      && dirty.previewText.includes('走过熟悉') && dirty.previewText.includes('记得（改）'),
      JSON.stringify({ chords: dirty.state.chordpro?.chords, text: dirty.previewText.slice(0, 80) }));
    expect('源码面板显示未保存', dirty.sourceMeta.includes('未保存') && dirty.status.includes('未保存'),
      `${dirty.sourceMeta} / ${dirty.status}`);
    await snapshot(cdp, 'v3-01-chordpro-edited-960.png');

    const saved = await evaluate(cdp, `(() => {
      const result = window.__editor.save();
      return { result, state: window.__editor.state(), status: document.getElementById('status').textContent,
        sourceMeta: document.getElementById('source-meta').textContent };
    })()`);
    expect('保存返回 .cho 文件名和完整源码', /\.cho$/.test(saved.result?.name || '') && saved.result?.text === editedText,
      JSON.stringify({ name: saved.result?.name, length: saved.result?.text?.length }));
    expect('保存后清除未保存标记', saved.state.dirty === false && saved.status.includes('已保存')
      && !saved.sourceMeta.includes('未保存'),
      JSON.stringify({ dirty: saved.state.dirty, status: saved.status, meta: saved.sourceMeta }));

    const reopened = await evaluate(cdp, `(() => {
      window.__editor.loadChordPro(${JSON.stringify(saved.result.text)}, ${JSON.stringify(saved.result.name)});
      const state = window.__editor.state();
      return {
        state,
        source: document.getElementById('source').value,
        title: document.querySelector('.cp-title')?.textContent || ''
      };
    })()`);
    expect('保存的 .cho 重开内容一致', reopened.source === editedText && reopened.title === '八小节弹唱骨架（改）',
      JSON.stringify({ length: reopened.source.length, title: reopened.title }));
    expect('重开后速度 / 调 / 无错误', reopened.state.chordpro?.tempo === 92 && reopened.state.chordpro?.key === 'G'
      && reopened.state.errors === 0,
      JSON.stringify({ tempo: reopened.state.chordpro?.tempo, key: reopened.state.chordpro?.key, errors: reopened.state.errors }));

    const backToTab = await evaluate(cdp, `(() => {
      window.__editor.load(${JSON.stringify(readFileSync(GTM, 'utf8'))}, 'first-study.gtm');
      return { state: window.__editor.state(), saveText: document.getElementById('save').textContent };
    })()`);
    expect('.gtm 保存按钮恢复', backToTab.state.mode === 'tab' && backToTab.state.saveDisabled === false
      && backToTab.saveText === '保存 .gtm',
      JSON.stringify({ mode: backToTab.state.mode, save: backToTab.saveText }));
    const gtmSaved = await evaluate(cdp, `(() => {
      const result = window.__editor.save();
      return { result, state: window.__editor.state() };
    })()`);
    expect('.gtm 仍保存为 .gtm，不受 .cho 影响', /\.gtm$/.test(gtmSaved.result?.name || '')
      && gtmSaved.result?.text === readFileSync(GTM, 'utf8'),
      JSON.stringify({ name: gtmSaved.result?.name }));

    await evaluate(cdp, `(() => {
      window.__editor.loadChordPro(${JSON.stringify(editedText)}, '八小节弹唱骨架（改）.cho');
      document.getElementById('try').click();
    })()`);
    let player = null;
    for (let i = 0; i < 120; i += 1) {
      player = await evaluate(cdp, `(() => {
        if (!location.href.includes('player.html')) return null;
        if (!window.__m1) return null;
        const s = window.__m1.state();
        return { ready: s.mode === 'chordpro' && s.chordpro?.title === '八小节弹唱骨架（改）', ...s };
      })()`);
      if (player?.ready) break;
      await sleep(100);
    }
    expect('编辑后直接播放使用改后的草稿', player?.ready === true && player.chordpro?.tempo === 92
      && player.chordpro?.time?.numerator === 4,
      JSON.stringify({ title: player?.chordpro?.title, tempo: player?.chordpro?.tempo, time: player?.chordpro?.time }));
    expect('播放器识别 8 小节 / 16 个和弦', player.chordpro?.barCount === 8 && player.chordpro?.chordCount === 16,
      JSON.stringify({ bars: player.chordpro?.barCount, chords: player.chordpro?.chordCount }));

    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 900,
      deviceScaleFactor: 1,
      mobile: true
    });
    await evaluate(cdp, `window.dispatchEvent(new Event('resize'))`);
    await sleep(350);
    await snapshot(cdp, 'v3-01-chordpro-player-390.png');

    const errors = cdp.events.filter((message) => {
      if (message.method === 'Runtime.exceptionThrown') return true;
      if (message.method === 'Log.entryAdded') return message.params?.entry?.level === 'error';
      if (message.method === 'Runtime.consoleAPICalled') return message.params?.type === 'error';
      return false;
    });
    expect('全程 0 个控制台 / 运行时错误', errors.length === 0, JSON.stringify(errors.map((item) => item.method)));

    cdp.close();
    console.log('\nV3-01 通过：ChordPro 可编辑、保存 .cho、重开一致，编辑后可直接播放。');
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
