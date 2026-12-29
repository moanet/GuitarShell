// 0.2.x 练习连续性专项探针：上次位置、点小节循环、逐步加速。
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { tmpRoot } from './_tmp.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PLAYER = `${pathToFileURL(path.join(ROOT, 'gp-lite/player.html')).href}?draft=1&scoreId=probe-v4-01`;
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 29401;
const VIEW_W = Number(process.env.GS_PROBE_W || 390);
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

async function clickPoint(cdp, point) {
  const x = Math.round(point.x);
  const y = Math.round(point.y);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
}

async function dragPoint(cdp, point, dx = 24, dy = 0) {
  const x = Math.round(point.x);
  const y = Math.round(point.y);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x + dx, y: y + dy, button: 'left', buttons: 1 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x + dx, y: y + dy, button: 'left', buttons: 0, clickCount: 1 });
}

async function waitPlayer(cdp, query = '') {
  for (let i = 0; i < 150; i += 1) {
    try {
      const state = await evaluate(cdp, `(() => {
        if (!window.__m1) return null;
        if (${JSON.stringify(query)} && !location.search.includes(${JSON.stringify(query)})) return null;
        return { ready: document.readyState === 'complete', ...window.__m1.state() };
      })()`);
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

const one = `# syntax=tab
# time=1/4

e|0---|
B|----|
G|----|
D|----|
A|----|
E|----|`;

async function seed(cdp, source, name) {
  await evaluate(cdp, `localStorage.setItem('gs-gp-lite-source', ${JSON.stringify(source)}); localStorage.setItem('gs-gp-lite-name', ${JSON.stringify(name)}); localStorage.setItem('gs-gp-lite-format', 'gtm'); 'seeded'`);
}

async function main() {
  const profile = mkdtempSync(path.join(tmpRoot(), 'gs-v4-01-'));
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
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `(() => {
        window.__wakeProbe = { requests: 0, releases: 0 };
        const fake = {
          request: async () => {
            window.__wakeProbe.requests += 1;
            return { addEventListener() {}, release: async () => { window.__wakeProbe.releases += 1; } };
          }
        };
        try {
          Object.defineProperty(navigator, 'wakeLock', { configurable: true, get: () => fake });
        } catch (err) {}
      })();`
    });

    await cdp.send('Page.navigate', { url: PLAYER });
    await waitPlayer(cdp, 'probe-v4-01');
    await sleep(250);
    const orient = await evaluate(cdp, `(() => {
      const state = __m1.orientation();
      return {
        ...state,
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
        docScroll: document.documentElement.scrollWidth,
        bodyScroll: document.body.scrollWidth
      };
    })()`);
    expect('浏览器不强制方向，横竖屏均无横向溢出',
      orient.appMode === false && orient.mode === 'portrait' && orient.skipped === true
      && orient.landscape === (VIEW_W > VIEW_H)
      && orient.docScroll <= orient.innerWidth && orient.bodyScroll <= orient.innerWidth,
      JSON.stringify(orient));
    const wake = await evaluate(cdp, `({ ...__m1.wakeLock(), probe: window.__wakeProbe })`);
    expect('练习页可见时申请屏幕常亮',
      wake.active === true && wake.mode === 'web' && wake.probe.requests >= 1,
      JSON.stringify(wake));
    await seed(cdp, eight, 'probe-v4-01.gtm');
    await cdp.send('Page.reload', { ignoreCache: true });
    await sleep(700);
    await evaluate(cdp, `localStorage.removeItem('gs-gp-lite-session-v1'); 'cleared'`);
    await cdp.send('Page.reload', { ignoreCache: true });
    await sleep(700);
    await evaluate(cdp, `(() => { const box = document.getElementById('countin-on'); if (box?.checked) { box.checked = false; box.dispatchEvent(new Event('change', {bubbles:true})); } return box?.checked; })()`);

    await evaluate(cdp, `__m1.play(); 'started'`);
    await sleep(1600);
    await evaluate(cdp, `__m1.pause(); 'paused'`);
    const paused = await evaluate(cdp, `__m1.state()`);
    const saved = await evaluate(cdp, `__m1.sessionInfo()`);
    expect('暂停后写入 tick / BPM', paused.tick > 0 && saved?.tick === paused.tick && saved.bpm === 90,
      JSON.stringify({ tick: paused.tick, bpm: saved?.bpm }));
    const practiceAfterPause = await evaluate(cdp, `__m1.practiceLogInfo()`);
    expect('实际播放计时随播放开始、暂停停止',
      practiceAfterPause.durationSec >= 1 && practiceAfterPause.durationSec <= 3,
      JSON.stringify(practiceAfterPause));

    await cdp.send('Page.reload', { ignoreCache: true });
    await sleep(900);
    const restored = await evaluate(cdp, `__m1.state()`);
    expect('重开同一份谱回到原 tick 并暂停',
      restored.paused === true && Math.abs(restored.tick - paused.tick) < 2,
      JSON.stringify({ tick: restored.tick, paused: restored.paused }));

    const picks = [];
    await evaluate(cdp, `(() => { const box = document.getElementById('loop'); box.checked = true; box.dispatchEvent(new Event('change', {bubbles:true})); return __m1.loopInfo(); })()`);
    for (const bar of [3, 5, 8]) picks.push(await evaluate(cdp, `__m1.pickLoop(${bar})`));
    expect('点小节：3–3、3–5、8–8',
      picks[0].start === 3 && picks[0].end === 3
      && picks[1].start === 3 && picks[1].end === 5
      && picks[2].start === 8 && picks[2].end === 8,
      JSON.stringify(picks.map((item) => `${item.start}-${item.end}`)));

    const accelDefaults = await evaluate(cdp, `({ target: document.getElementById('accel-target').value, every: document.getElementById('accel-every').value, step: document.getElementById('accel-step').value })`);
    expect('循环开启后加速默认每 2 遍 +5',
      accelDefaults.every === '2' && accelDefaults.step === '5' && Number(accelDefaults.target) > 90,
      JSON.stringify(accelDefaults));

    await evaluate(cdp, `__m1.load(${JSON.stringify(one)}, 'probe-accel-v4.gtm', 'gtm', 'probe-accel-v4'); 'loaded'`);
    await evaluate(cdp, `(() => {
      const count = document.getElementById('countin-on'); if (count?.checked) { count.checked = false; count.dispatchEvent(new Event('change', {bubbles:true})); }
      const set = (id, value) => { const el = document.getElementById(id); el.value = String(value); el.dispatchEvent(new Event('change', {bubbles:true})); };
      const loop = document.getElementById('loop'); loop.checked = true; loop.dispatchEvent(new Event('change', {bubbles:true}));
      set('accel-target', 100); set('accel-step', 5); set('accel-every', 1);
      const accel = document.getElementById('accel'); accel.checked = true; accel.dispatchEvent(new Event('change', {bubbles:true}));
      return true;
    })()`);
    await evaluate(cdp, `__m1.play(); 'started'`);
    const samples = await evaluate(cdp, `new Promise((resolve) => {
      const out = []; const start = performance.now();
      const timer = setInterval(() => {
        const state = __m1.state();
        out.push({ bpm: state.bpm, playing: state.playing });
        if (performance.now() - start > 3200) { clearInterval(timer); resolve(out); }
      }, 60);
    })`);
    await evaluate(cdp, `__m1.pause(); 'paused'`);
    const bpms = [...new Set(samples.map((item) => item.bpm))];
    expect('加速 90→100、+5、每 1 遍到目标', bpms.includes(95) && bpms[bpms.length - 1] === 100,
      JSON.stringify(bpms));
    const atTarget = await evaluate(cdp, `({target:document.getElementById('accel-target').value, session:__m1.sessionInfo(), bpm:__m1.state().bpm})`);
    expect('到达目标后保留 accel 配置且目标不再抬高',
      atTarget.target === '100' && atTarget.session?.accel?.targetBpm === 100 && atTarget.bpm === 100,
      JSON.stringify(atTarget));

    await evaluate(cdp, `localStorage.setItem('gs-gp-lite-source', ${JSON.stringify(one)}); localStorage.setItem('gs-gp-lite-name', 'probe-accel-v4.gtm'); 'seeded'`);
    await cdp.send('Page.navigate', { url: `${pathToFileURL(path.join(ROOT, 'gp-lite/player.html')).href}?draft=1&scoreId=probe-accel-v4` });
    await sleep(900);
    const reopened = await evaluate(cdp, `({target:document.getElementById('accel-target').value, accelOn:document.getElementById('accel').checked, paused:__m1.state().paused})`);
    expect('重新打开恢复加速配置但不自动播放',
      reopened.target === '100' && reopened.accelOn === true && reopened.paused === true,
      JSON.stringify(reopened));

    const loopCycle = await evaluate(cdp, `(() => {
      const loop = document.getElementById('loop');
      loop.checked = false; loop.dispatchEvent(new Event('change', {bubbles:true}));
      const afterOff = document.getElementById('accel-target').value;
      loop.checked = true; loop.dispatchEvent(new Event('change', {bubbles:true}));
      const afterOn = document.getElementById('accel-target').value;
      const accel = document.getElementById('accel');
      accel.checked = true; accel.dispatchEvent(new Event('change', {bubbles:true}));
      return { afterOff, afterOn, afterEnable: document.getElementById('accel-target').value, bpm: __m1.state().bpm };
    })()`);
    expect('关闭再开启循环保留原目标，主动开启加速才抬到当前 +10',
      loopCycle.afterOff === '100' && loopCycle.afterOn === '100' && loopCycle.afterEnable === '110',
      JSON.stringify(loopCycle));

    const logUi = await evaluate(cdp, `(() => {
      localStorage.removeItem('gs-gp-lite-practice-queue-v1');
      const button = document.getElementById('log-save');
      return { text: button?.textContent || '', disabled: Boolean(button?.disabled), panel: button?.closest('#more-panel') != null };
    })()`);
    expect('更多面板出现“记录本次练习”按钮',
      logUi.text === '记录本次练习' && logUi.disabled === false && logUi.panel === true,
      JSON.stringify(logUi));

    if (process.env.GS_PROBE_SHOT) {
      await evaluate(cdp, `(() => { document.getElementById('more').click(); return true; })()`);
      await sleep(250);
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(process.env.GS_PROBE_SHOT, Buffer.from(shot.data, 'base64'));
      await evaluate(cdp, `(() => { document.getElementById('more-close').click(); return true; })()`);
    }

    const short = await evaluate(cdp, `__m1.savePracticeLog()`);
    const shortInfo = await evaluate(cdp, `({ ...__m1.practiceLogInfo(), status: __m1.state().status })`);
    expect('不足 1 分钟不写队列，状态栏提示门槛',
      short.ok === false && short.reason === 'short' && shortInfo.queued === 0 && /满 1 分钟后再记录/.test(shortInfo.status || ''),
      JSON.stringify({ short, shortInfo }));

    const savedLog = await evaluate(cdp, `(() => {
      const result = __m1.savePracticeLogForTest(65);
      const queue = JSON.parse(localStorage.getItem('gs-gp-lite-practice-queue-v1') || '[]');
      return { result, queue, info: __m1.practiceLogInfo() };
    })()`);
    const first = savedLog.queue[0];
    expect('满 1 分钟后入队一条，按钮变为已记录',
      savedLog.result.queued === true && savedLog.queue.length === 1
      && first?.name === 'GP-lite · probe-accel-v4' && first?.durationSec === 65 && first?.auto === false
      && savedLog.info.button === '已记录本次' && savedLog.info.disabled === true,
      JSON.stringify({ result: savedLog.result, first, info: savedLog.info }));

    const again = await evaluate(cdp, `(() => { const result = __m1.savePracticeLog(); return { result, queued: __m1.practiceLogInfo().queued }; })()`);
    expect('同一页面会话不重复写第二条',
      again.result.reason === 'already' && again.queued === 1,
      JSON.stringify(again));

    const guard = await evaluate(cdp, `(() => {
      const stage = document.getElementById('stage');
      const target = document.querySelector('#window svg text') || document.getElementById('window');
      const style = getComputedStyle(target);
      const play = document.getElementById('play');
      return {
        stageSelect: getComputedStyle(stage).userSelect,
        textSelect: style.userSelect,
        callout: style.webkitTouchCallout,
        playSelect: getComputedStyle(play).userSelect,
        contextBlocked: !target.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })),
        selectBlocked: !target.dispatchEvent(new Event('selectstart', { bubbles: true, cancelable: true })),
        dragBlocked: !target.dispatchEvent(new Event('dragstart', { bubbles: true, cancelable: true }))
      };
    })()`);
    expect('GTM 谱面文字禁选且选择 / 长按事件被拦截',
      guard.stageSelect === 'none' && guard.textSelect === 'none'
      && (guard.callout === 'none' || !guard.callout) && guard.playSelect !== 'none'
      && guard.contextBlocked && guard.selectBlocked && guard.dragBlocked,
      JSON.stringify(guard));

    await evaluate(cdp, `__m1.loadChordPro('# title=Probe\\n# tempo=90\\n\\n[Am]Hello [C]world\\n[F]Second [G]line', 'probe-v4-01.cho'); 'loaded'`);
    await sleep(300);
    const chordGuard = await evaluate(cdp, `(() => {
      const target = document.querySelector('#cp-sheet .cp-line') || document.getElementById('cp-sheet');
      const style = getComputedStyle(target);
      return {
        mode: __m1.state().mode,
        select: style.userSelect,
        callout: style.webkitTouchCallout,
        contextBlocked: !target.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))
      };
    })()`);
    expect('ChordPro 谱面同样禁选且不弹出长按菜单',
      chordGuard.mode === 'chordpro' && chordGuard.select === 'none'
      && (chordGuard.callout === 'none' || !chordGuard.callout) && chordGuard.contextBlocked,
      JSON.stringify(chordGuard));

    await evaluate(cdp, `(() => {
      __m1.load(${JSON.stringify(eight)}, 'probe-b.gtm', 'gtm', 'probe-b');
      const loop = document.getElementById('loop');
      loop.checked = false; loop.dispatchEvent(new Event('change', { bubbles: true }));
      const count = document.getElementById('countin-on');
      count.checked = false; count.dispatchEvent(new Event('change', { bubbles: true }));
      const accel = document.getElementById('accel');
      accel.checked = false; accel.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    await sleep(250);
    const bStart = await evaluate(cdp, `__m1.state()`);
    expect('从头：起点不显示', bStart.restartHidden === true && bStart.tick == null,
      JSON.stringify({ hidden: bStart.restartHidden, tick: bStart.tick }));

    await evaluate(cdp, `__m1.play(); 'started'`);
    await sleep(700);
    await evaluate(cdp, `__m1.pause(); 'paused'`);
    const bPaused = await evaluate(cdp, `__m1.state()`);
    expect('从头：暂停曲中显示，文案为“从头”',
      bPaused.paused === true && bPaused.tick > 0
      && bPaused.restartHidden === false && bPaused.restartText === '从头',
      JSON.stringify({ paused: bPaused.paused, tick: bPaused.tick, hidden: bPaused.restartHidden, text: bPaused.restartText }));

    await evaluate(cdp, `__m1.restart(); 'restarted'`);
    await sleep(180);
    const bRestarted = await evaluate(cdp, `__m1.state()`);
    expect('从头：回到全曲起点并播放，播放中隐藏',
      bRestarted.paused === false && bRestarted.playing === true
      && bRestarted.tick < bPaused.tick && bRestarted.restartHidden === true,
      JSON.stringify({ paused: bRestarted.paused, playing: bRestarted.playing, tick: bRestarted.tick, hidden: bRestarted.restartHidden }));
    await evaluate(cdp, `__m1.pause(); 'paused'`);
    await sleep(80);

    const bLayout = await evaluate(cdp, `(() => {
      const play = document.getElementById('play').getBoundingClientRect();
      const restart = document.getElementById('restart').getBoundingClientRect();
      return {
        hidden: document.getElementById('restart').hidden,
        playRight: play.right,
        restartLeft: restart.left,
        playCenter: (play.top + play.bottom) / 2,
        restartCenter: (restart.top + restart.bottom) / 2,
        docScroll: document.documentElement.scrollWidth,
        bodyScroll: document.body.scrollWidth,
        innerWidth: window.innerWidth
      };
    })()`);
    expect('从头：暂停时按钮与播放按钮同排且不横向溢出',
      bLayout.hidden === false && bLayout.restartLeft >= bLayout.playRight
      && Math.abs(bLayout.restartCenter - bLayout.playCenter) < 2
      && bLayout.docScroll <= bLayout.innerWidth && bLayout.bodyScroll <= bLayout.innerWidth,
      JSON.stringify(bLayout));

    await evaluate(cdp, `(() => {
      const count = document.getElementById('countin-on');
      count.checked = true; count.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    await evaluate(cdp, `document.getElementById('play').click(); 'resumed'`);
    await sleep(150);
    const bResume = await evaluate(cdp, `__m1.state()`);
    expect('从头：普通继续不重走预备拍',
      bResume.playing === true && bResume.countInOn === true && bResume.countInRemaining === 0,
      JSON.stringify({ playing: bResume.playing, countInOn: bResume.countInOn, remaining: bResume.countInRemaining }));
    await evaluate(cdp, `__m1.pause(); 'paused'`);
    await sleep(80);

    await evaluate(cdp, `__m1.restart(); 'restarted-with-countin'`);
    await sleep(180);
    const bCountIn = await evaluate(cdp, `__m1.state()`);
    expect('从头：按当前设置走预备拍',
      bCountIn.countInOn === true && bCountIn.countInRemaining > 0 && bCountIn.restartHidden === true,
      JSON.stringify({ countInOn: bCountIn.countInOn, remaining: bCountIn.countInRemaining, hidden: bCountIn.restartHidden }));
    await evaluate(cdp, `__m1.pause(); 'paused'`);
    await sleep(80);

    const bLoopSetup = await evaluate(cdp, `(() => {
      const count = document.getElementById('countin-on');
      count.checked = false; count.dispatchEvent(new Event('change', { bubbles: true }));
      const set = (id, value) => { const el = document.getElementById(id); el.value = String(value); el.dispatchEvent(new Event('change', { bubbles: true })); };
      const loop = document.getElementById('loop');
      loop.checked = true; loop.dispatchEvent(new Event('change', { bubbles: true }));
      set('loop-start', 3); set('loop-end', 4);
      return __m1.loopInfo();
    })()`);
    await evaluate(cdp, `__m1.play(); 'started-loop'`);
    await sleep(700);
    await evaluate(cdp, `__m1.pause(); 'paused-loop'`);
    const bLoopPaused = await evaluate(cdp, `__m1.state()`);
    expect('从头：循环暂停时显示且起点是循环起点',
      bLoopSetup.start === 3 && bLoopSetup.end === 4
      && bLoopPaused.restartHidden === false && bLoopPaused.playStartTick === bLoopSetup.startTick
      && bLoopPaused.tick > bLoopSetup.startTick,
      JSON.stringify({ loop: bLoopSetup, tick: bLoopPaused.tick, startTick: bLoopPaused.playStartTick, hidden: bLoopPaused.restartHidden }));

    await evaluate(cdp, `__m1.restart(); 'restarted-loop'`);
    await sleep(180);
    const bLoopRestart = await evaluate(cdp, `__m1.state()`);
    expect('从头：循环时从循环起点重新开始',
      bLoopRestart.playing === true && bLoopRestart.paused === false
      && bLoopRestart.playStartTick === bLoopSetup.startTick
      && bLoopRestart.tick >= bLoopSetup.startTick
      && bLoopRestart.tick < bLoopSetup.startTick + 960,
      JSON.stringify({ playing: bLoopRestart.playing, tick: bLoopRestart.tick, startTick: bLoopRestart.playStartTick }));
    await evaluate(cdp, `__m1.pause(); 'paused'`);

    await evaluate(cdp, `(() => {
      __m1.load(${JSON.stringify(eight)}, 'probe-c.gtm', 'gtm', 'probe-c');
      const loop = document.getElementById('loop');
      loop.checked = false; loop.dispatchEvent(new Event('change', { bubbles: true }));
      const count = document.getElementById('countin-on');
      count.checked = false; count.dispatchEvent(new Event('change', { bubbles: true }));
      const accel = document.getElementById('accel');
      accel.checked = false; accel.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    await sleep(260);

    const cPoint = await evaluate(cdp, `__m1.measurePoint(2, 0.37)`);
    const cExpectedLocal = Math.min(1919, Math.max(0, Math.round(cPoint.localTick / 120) * 120));
    const cExpected = 1920 + cExpectedLocal;
    await clickPoint(cdp, cPoint);
    await sleep(120);
    const cPaused = await evaluate(cdp, `__m1.state()`);
    expect('C：循环关闭时暂停点击定位到最近 1/4 拍且保持暂停',
      cPaused.paused === true && cPaused.tick === cExpected && cPaused.measure === 1
      && cPaused.playButton === '继续' && /已定位 第 2 小节 · 第 2 拍/.test(cPaused.status || ''),
      JSON.stringify({ point: cPoint, expected: cExpected, state: cPaused }));

    const cBeforeDrag = cPaused.tick;
    const cDragPoint = await evaluate(cdp, `__m1.measurePoint(3, 0.5)`);
    await dragPoint(cdp, cDragPoint);
    await sleep(100);
    const cAfterDrag = await evaluate(cdp, `__m1.state()`);
    expect('C：拖动超过阈值不误触发定位',
      cAfterDrag.tick === cBeforeDrag, JSON.stringify({ before: cBeforeDrag, after: cAfterDrag.tick }));

    const cHoldPoint = await evaluate(cdp, `__m1.measurePoint(3, 0.7)`);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: Math.round(cHoldPoint.x), y: Math.round(cHoldPoint.y), button: 'left', buttons: 1, clickCount: 1 });
    await sleep(760);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: Math.round(cHoldPoint.x), y: Math.round(cHoldPoint.y), button: 'left', buttons: 0, clickCount: 1 });
    await sleep(80);
    const cAfterHold = await evaluate(cdp, `__m1.state()`);
    expect('C：长按超过 700ms 不触发定位',
      cAfterHold.tick === cBeforeDrag, JSON.stringify({ before: cBeforeDrag, after: cAfterHold.tick }));

    const cScrollPoint = await evaluate(cdp, `__m1.measurePoint(4, 0.5)`);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: Math.round(cScrollPoint.x), y: Math.round(cScrollPoint.y), button: 'left', buttons: 1, clickCount: 1 });
    await evaluate(cdp, `(() => { const stage = document.getElementById('stage'); stage.scrollTop += 24; return stage.scrollTop; })()`);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: Math.round(cScrollPoint.x), y: Math.round(cScrollPoint.y), button: 'left', buttons: 0, clickCount: 1 });
    await sleep(100);
    const cAfterScroll = await evaluate(cdp, `__m1.state()`);
    expect('C：按压期间滚动不触发定位',
      cAfterScroll.tick === cBeforeDrag, JSON.stringify({ before: cBeforeDrag, after: cAfterScroll.tick }));

    await evaluate(cdp, `(() => {
      const loop = document.getElementById('loop');
      loop.checked = true; loop.dispatchEvent(new Event('change', { bubbles: true }));
      const set = (id, value) => { const el = document.getElementById(id); el.value = String(value); el.dispatchEvent(new Event('change', { bubbles: true })); };
      set('loop-start', 1); set('loop-end', 2);
      return __m1.loopInfo();
    })()`);
    const cLoopPoint = await evaluate(cdp, `__m1.measurePoint(3, 0.5)`);
    const cLoopBefore = await evaluate(cdp, `__m1.state()`);
    await clickPoint(cdp, cLoopPoint);
    await sleep(120);
    const cLoopAfter = await evaluate(cdp, `({ loop: __m1.loopInfo(), state: __m1.state() })`);
    expect('C：循环勾选时点击仍只选循环小节，不执行定位',
      cLoopAfter.loop.start === 3 && cLoopAfter.loop.end === 3
      && cLoopAfter.state.tick === cLoopAfter.loop.startTick
      && cLoopAfter.state.tick !== Math.round(cLoopPoint.localTick),
      JSON.stringify({ before: cLoopBefore, point: cLoopPoint, after: cLoopAfter }));

    await evaluate(cdp, `(() => {
      const loop = document.getElementById('loop');
      loop.checked = false; loop.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    await evaluate(cdp, `__m1.play(); 'started-c'`);
    await sleep(260);
    const cPlayingBefore = await evaluate(cdp, `__m1.state()`);
    const cPlayPoint = await evaluate(cdp, `__m1.measurePoint(3, 0.25)`);
    const cPlayExpected = 3840 + Math.round(cPlayPoint.localTick / 120) * 120;
    await clickPoint(cdp, cPlayPoint);
    await sleep(320);
    const cPlayingAfter = await evaluate(cdp, `__m1.state()`);
    expect('C：播放中点击定位后继续播放，不进入暂停',
      cPlayingAfter.playing === true && cPlayingAfter.paused === false
      && cPlayingAfter.tick >= cPlayExpected && cPlayingAfter.tick < cPlayExpected + 900,
      JSON.stringify({ before: cPlayingBefore, point: cPlayPoint, expected: cPlayExpected, state: cPlayingAfter }));
    await evaluate(cdp, `__m1.pause(); 'paused'`);

    await evaluate(cdp, `__m1.loadChordPro('# title=Probe\\n# tempo=90\\n\\n[Am]Hello [C]world\\n[F]Second [G]line', 'probe-c.cho'); 'loaded'`);
    await sleep(300);
    const cpPoint = await evaluate(cdp, `__m1.chordProPoint(2, 0.7)`);
    await clickPoint(cdp, cpPoint);
    await sleep(100);
    const cpAfter = await evaluate(cdp, `__m1.state()`);
    expect('C：ChordPro 点击歌词空白吸附到最近和弦起点',
      cpAfter.paused === true && cpAfter.tick === 4800 && cpAfter.bar === 2
      && cpAfter.chord === 'C' && /已定位 第 3 小节 · 第 3 拍/.test(cpAfter.status || ''),
      JSON.stringify({ point: cpPoint, state: cpAfter }));

    const cpBlankPoint = await evaluate(cdp, `__m1.chordProPoint(2, 0.55)`);
    await clickPoint(cdp, cpBlankPoint);
    await sleep(100);
    const cpBlankAfter = await evaluate(cdp, `__m1.state()`);
    expect('C：ChordPro 同一和弦段内点击不离开当前和弦',
      cpBlankAfter.tick === 4800 && cpBlankAfter.chord === 'C',
      JSON.stringify({ point: cpBlankPoint, state: cpBlankAfter }));

    await evaluate(cdp, `__m1.loadChordPro('# title=Probe\\n# tempo=90\\n\\n[Am]Hello\\nplain line', 'probe-c-no-chord.cho'); 'loaded'`);
    await sleep(300);
    const cpNoChordBefore = await evaluate(cdp, `__m1.state()`);
    const cpNoChordPoint = await evaluate(cdp, `__m1.chordProPoint(3, 0.5)`);
    await clickPoint(cdp, cpNoChordPoint);
    await sleep(100);
    const cpNoChordAfter = await evaluate(cdp, `__m1.state()`);
    expect('C：ChordPro 无和弦小节点击不动作',
      cpNoChordAfter.tick === cpNoChordBefore.tick,
      JSON.stringify({ before: cpNoChordBefore.tick, after: cpNoChordAfter.tick, point: cpNoChordPoint }));

    expect('全程 0 个控制台 / 运行时错误', errors === 0, JSON.stringify({ errors }));
    console.log('\nV4-01 通过：上次位置、点小节循环、逐步加速、谱面禁选、从头播放、点击谱面定位。');
  } finally {
    edge.kill();
  }
}

await main();
