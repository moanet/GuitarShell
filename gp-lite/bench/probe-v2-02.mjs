// V2-02 ChordPro 接回编辑器验收：打开 / 导入 .cho、可编辑源码、右侧预览，保存为 .cho，不转 .gtm。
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
const PORT = 29346;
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
    const preview = document.getElementById('preview');
    return {
      state,
      readOnly: document.getElementById('source').readOnly,
      source: document.getElementById('source').value,
      sourceHeading: document.getElementById('source-heading').textContent,
      sourceMeta: document.getElementById('source-meta').textContent,
      previewTitle: document.querySelector('.cp-title')?.textContent || '',
      previewMeta: document.querySelector('.cp-meta')?.textContent || '',
      sectionCount: document.querySelectorAll('.cp-section').length,
      lineCount: document.querySelectorAll('.cp-line').length,
      chordOnlyCount: document.querySelectorAll('.cp-chord-only').length,
      chords: [...document.querySelectorAll('.cp-chord')].map((el) => el.textContent).filter(Boolean),
      previewText: preview.textContent || '',
      svgCount: preview.querySelectorAll('svg').length,
      saveDisabled: document.getElementById('save').disabled,
      saveText: document.getElementById('save').textContent,
      tryDisabled: document.getElementById('try').disabled,
      tryText: document.getElementById('try').textContent,
      status: document.getElementById('status').textContent
    };
  })()`);
}

async function main() {
  const profile = mkdtempSync(path.join(tmpRoot(), 'gs-v2-02-'));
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
    const initial = await waitReady(cdp);
    expect('默认仍是 GTM 编辑模式', initial.mode === 'tab' && initial.measures === 8, JSON.stringify({ mode: initial.mode, measures: initial.measures }));

    const choText = readFileSync(CHO, 'utf8').replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
    await setFile(cdp, '#file-cho', CHO);
    await sleep(700);
    const opened = await domState(cdp);
    expect('“打开 .cho”进入 ChordPro 模式', opened.state.mode === 'chordpro', opened.state.mode);
    expect('ChordPro 源码可编辑', opened.readOnly === false && opened.state.readonly === false,
      JSON.stringify({ dom: opened.readOnly, state: opened.state.readonly }));
    expect('文件名保留 .cho', /chordpro-8bars\.cho$/.test(opened.state.fileName), opened.state.fileName);
    expect('标题来自 {title}', opened.state.title === '八小节弹唱骨架', opened.state.title);
    expect('识别 8 行正文 / 16 个和弦', opened.state.chordpro?.lines === 8 && opened.state.chordpro?.chordCount === 16,
      JSON.stringify(opened.state.chordpro));
    expect('识别 C / G / Am / F', JSON.stringify(opened.state.chordpro?.chords) === JSON.stringify(['C', 'G', 'Am', 'F']),
      JSON.stringify(opened.state.chordpro?.chords));
    expect('ChordPro 无解析错误', opened.state.issues === 0 && opened.state.errors === 0,
      JSON.stringify({ issues: opened.state.issues, errors: opened.state.errors }));
    expect('预览有 8 行歌词与 2 个段落', opened.lineCount === 8 && opened.sectionCount === 2,
      JSON.stringify({ lines: opened.lineCount, sections: opened.sectionCount }));
    expect('预览显示和弦与歌词', opened.chords.includes('F') && opened.previewText.includes('走过熟悉'),
      JSON.stringify(opened.chords.slice(0, 6)));
    expect('预览不渲染六线谱 SVG', opened.svgCount === 0, String(opened.svgCount));
    expect('ChordPro 保存启用，播放入口启用', opened.saveDisabled === false && opened.saveText === '保存 .cho' && opened.tryDisabled === false && opened.tryText === '播放',
      JSON.stringify({ save: opened.saveDisabled, saveText: opened.saveText, try: opened.tryDisabled, text: opened.tryText }));
    expect('源码面板标明可编辑', opened.sourceHeading === 'ChordPro 源码' && !opened.sourceMeta.startsWith('只读 · '),
      `${opened.sourceHeading} / ${opened.sourceMeta}`);
    expect('源码内容与 .cho 一致', opened.source === choText, `${opened.source.length} / ${choText.length}`);
    await snapshot(cdp, 'v2-02-chordpro-960.png');

    const saved = await evaluate(cdp, `(() => {
      const result = window.__editor.save();
      return { result, state: window.__editor.state(), status: document.getElementById('status').textContent };
    })()`);
    expect('保存为 .cho，不生成 .gtm', /\.cho$/.test(saved.result?.name || '') && saved.result?.text === choText && saved.status.includes('已保存') && saved.state.dirty === false,
      JSON.stringify({ result: saved.result?.name, status: saved.status, dirty: saved.state.dirty }));

    const gtm = readFileSync(GTM, 'utf8');
    await evaluate(cdp, `window.__editor.load(${JSON.stringify(gtm)}, 'first-study.gtm')`);
    await sleep(300);
    const backToTab = await domState(cdp);
    expect('打开 .gtm 回到可编辑模式', backToTab.state.mode === 'tab' && backToTab.readOnly === false && backToTab.svgCount > 0,
      JSON.stringify({ mode: backToTab.state.mode, readonly: backToTab.readOnly, svg: backToTab.svgCount }));
    expect('回到 GTM 后恢复保存 / 试听', backToTab.saveDisabled === false && backToTab.saveText === '保存 .gtm' && backToTab.tryDisabled === false && backToTab.tryText === '试听',
      JSON.stringify({ save: backToTab.saveDisabled, saveText: backToTab.saveText, try: backToTab.tryDisabled, text: backToTab.tryText }));

    const imported = await evaluate(cdp, `(() => {
      window.__editor.openImport();
      document.getElementById('import-title').value = '弹窗标题应被忽略';
      document.getElementById('import-tempo').value = '120';
      document.getElementById('import-source').value = ${JSON.stringify(choText)};
      document.getElementById('import-confirm').click();
      return {
        state: window.__editor.state(),
        dialogOpen: window.__editor.dialogOpen(),
        status: document.getElementById('status').textContent,
        title: document.getElementById('title').textContent
      };
    })()`);
    expect('导入文本可接收 ChordPro', imported.state.mode === 'chordpro' && imported.dialogOpen === false,
      JSON.stringify({ mode: imported.state.mode, dialogOpen: imported.dialogOpen }));
    expect('导入用 {title}，不用弹窗标题 / 速度', imported.title === '八小节弹唱骨架' && imported.state.chordpro?.tempo === 76,
      JSON.stringify({ title: imported.title, tempo: imported.state.chordpro?.tempo }));
    expect('导入状态标明可编辑', imported.status.includes('ChordPro') && !imported.status.includes('只读'), imported.status);
    expect('导入文件名自动为 .cho', /八小节弹唱骨架\.cho$/.test(imported.state.fileName), imported.state.fileName);

    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 900,
      deviceScaleFactor: 1,
      mobile: true
    });
    await evaluate(cdp, `window.dispatchEvent(new Event('resize'))`);
    await sleep(400);
    await evaluate(cdp, `window.scrollTo(0, 0)`);
    await sleep(200);
    const mobile = await domState(cdp);
    expect('390 宽仍保持 ChordPro 可编辑预览', mobile.state.mode === 'chordpro' && mobile.state.readonly === false && mobile.lineCount === 8,
      JSON.stringify({ mode: mobile.state.mode, readonly: mobile.state.readonly, lines: mobile.lineCount }));
    await snapshot(cdp, 'v2-02-chordpro-390.png');
    await evaluate(cdp, `document.getElementById('preview').scrollIntoView({ block: 'start' })`);
    await sleep(200);
    await snapshot(cdp, 'v2-02-chordpro-preview-390.png');

    const bad = `{title: 坏谱}\n[Am 这一行缺少闭合\n`;
    const badResult = await evaluate(cdp, `(() => {
      window.__editor.loadChordPro(${JSON.stringify(bad)}, 'bad.cho');
      return {
        state: window.__editor.state(),
        issues: [...document.querySelectorAll('#issues [data-line]')].map((el) => el.textContent)
      };
    })()`);
    expect('ChordPro 错误行可见', badResult.state.errors > 0 && badResult.issues.some((text) => text.includes('第 2 行')),
      JSON.stringify(badResult.issues));

    const jumped = await evaluate(cdp, `(() => {
      const button = document.querySelector('#issues [data-line]');
      button.click();
      const source = document.getElementById('source');
      return {
        line: source.value.slice(0, source.selectionStart).split('\\n').length,
        focused: document.activeElement === source,
        text: button.textContent
      };
    })()`);
    expect('点 ChordPro 问题行跳到对应源码', jumped.line === 2 && jumped.focused === true,
      JSON.stringify(jumped));

    const errors = cdp.events.filter((message) => {
      if (message.method === 'Runtime.exceptionThrown') return true;
      if (message.method === 'Log.entryAdded') return message.params?.entry?.level === 'error';
      if (message.method === 'Runtime.consoleAPICalled') return message.params?.type === 'error';
      return false;
    });
    expect('全程 0 个控制台 / 运行时错误', errors.length === 0, JSON.stringify(errors.map((item) => item.method)));

    cdp.close();
    console.log('\nV2-02 通过：.cho 可编辑预览已接回编辑器，导入、保存、切回 GTM、错误定位均正常。');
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
