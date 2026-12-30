// ==========================================
// scripts/regress-ui-cdp.mjs
// 主 App 综合 UI 回归（CDP 真实交互，不是单元测试）：
//   A. 360x900 深/浅 × 五 Tab：主题 token、横向溢出（含 shadowRoot，排除隐藏弹层）、
//      底栏可见、主 CTA 纯色
//   B. 360 下三类弹层开合：乐谱排序下拉、全局设置抽屉 + 外观胶囊、调音器设置 + A4 卡
//   C. 320x720 深/浅 × 五 Tab：横向溢出 + 底栏可见（布局边界升级）
//   D. 全程收集 Runtime 异常 / console.error
//
// 前置（仓库根目录，两个独立进程）：
//   1) 静态服务：  python -m http.server 8123
//   2) Edge CDP：  msedge --headless=new --remote-debugging-port=9422
//                    --user-data-dir="D:\guitarshell-tmp\ui-regress-edge" about:blank
//   3) 运行：      npm run regress:ui
//      可选环境变量：GS_WEB_ORIGIN（默认 http://127.0.0.1:8123）、
//                    GS_CDP_HTTP（默认 http://127.0.0.1:9422）
//
// 维护注意（踩过的坑，勿删）：
//   1. 跨 shadowRoot 同名 id：metronome.js 与 tuner.js 都有 id="settingsMask"，
//      全局穿透 dq() 会按 DOM 顺序先命中 metronome 的 mask；组件内查询必须限定到
//      对应 host 的 shadowRoot（document.querySelector('guitar-tuner').shadowRoot）。
//   2. tuner.closeSettings() 先 remove('show')，setTimeout 220ms 后才置 hidden=true；
//      关闭断言需等待 >220ms，且严格断言 hidden===true && show===false。
//   3. BG/PRI 是当前主题基线色值（0.3.8 中性橙配色）；改 --bg0 / --primary token 后
//      必须同步这两个期望值，否则会误报。
// ==========================================

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const ORIGIN = process.env.GS_WEB_ORIGIN || 'http://127.0.0.1:8123';
const CDP_HTTP = process.env.GS_CDP_HTTP || 'http://127.0.0.1:9422';
const ORIGIN_HOST = new URL(ORIGIN).host;
const TABS = [['view-reader', '乐谱'], ['view-metronome', '节拍器'], ['view-tuner', '调音器'], ['view-log', '记录'], ['view-plan', '计划']];
// 当前主题基线（0.3.8 中性橙配色）；改主题 token 时同步这两个期望值。
const BG = { deep: '#161412', light: '#f6f3ec' };
const PRI = { deep: '#d29c56', light: '#a83f16' };

async function waitCdp(timeoutMs = 20000) {
  const t0 = Date.now();
  let lastErr = '';
  while (Date.now() - t0 < timeoutMs) {
    try {
      const list = await (await fetch(`${CDP_HTTP}/json/list`)).json();
      const pages = list.filter(t => t.type === 'page' && t.webSocketDebuggerUrl);
      const page = pages.find(t => t.url.includes(ORIGIN_HOST)) || pages.find(t => t.url === 'about:blank') || pages[0];
      if (page) return page;
    } catch (e) {
      lastErr = String(e?.message || e);
    }
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error(
    `CDP 未就绪：无法连接 ${CDP_HTTP}（${lastErr}）。` +
    '请先启动静态服务（python -m http.server 8123）与 Edge headless CDP' +
    '（msedge --headless=new --remote-debugging-port=9422 --user-data-dir=<独立profile> about:blank），再运行 npm run regress:ui。'
  );
}

// ---------- 可选 --serve：自起静态服务 + headless Edge（默认隐藏窗口、退出按键 PID 收尾） ----------
// 不带 --serve 时保持旧行为：要求外部先起 8123 与 9422。
// 0.4.1 实战踩过：手工起 python.exe 漏 -WindowStyle Hidden 会弹黑窗（TASK §8 第 25 条）；
// 这里用 spawn + windowsHide，等价于隐藏窗口，且只结束自己起的 PID（taskkill /PID /T /F）。
const SERVE = process.argv.includes('--serve');
const OWN = [];

function probe(url, ms = 1500) {
  return new Promise((res) => {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), ms);
    fetch(url, { signal: ac.signal })
      .then((r) => { clearTimeout(t); res(Boolean(r.ok)); })
      .catch(() => { clearTimeout(t); res(false); });
  });
}

function pickExe(cands) {
  for (const p of cands) if (p && existsSync(p)) return p;
  return null;
}

function findPython() {
  const direct = pickExe([process.env.GS_PYTHON_EXE, 'D:\\Program\\Python\\python.exe']);
  if (direct) return direct;
  for (const name of ['python', 'python3', 'py']) {
    const w = spawnSync('where', [name], { encoding: 'utf8', windowsHide: true });
    if (w.status === 0) {
      const p = (w.stdout || '').split(/\r?\n/).map((s) => s.trim()).find(Boolean);
      if (p) return p;
    }
  }
  return null;
}

function findEdge() {
  return pickExe([
    process.env.GS_BROWSER,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
  ]);
}

function killOwn() {
  for (const p of OWN) {
    try { spawnSync('taskkill', ['/PID', String(p.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true }); } catch { /* 已退出 */ }
    if (p.dir) { try { rmSync(p.dir, { recursive: true, force: true }); } catch { /* 忽略 */ } }
  }
  OWN.length = 0;
}
process.on('exit', killOwn);
process.on('SIGINT', () => { killOwn(); process.exit(130); });

// 临时根目录：默认 D:\guitarshell-tmp（2026-12-28 起从 %TEMP%\guitarshell 迁出）。
// 原因：Edge 独立 profile 单次回归会写 5k–7k 个文件，落在 %TEMP% 等于持续给用户 profile 加文件数，
// 实测把开机登录从 26s 拖回 178s 量级（Windows 登录时枚举 profile 内容）；D 盘不可用时回退 %TEMP%\guitarshell。
// 可用 GS_TMP_ROOT 覆盖根目录、GS_SERVE_PROFILE 覆盖整个 profile 路径。
function tmpRoot() {
  const want = process.env.GS_TMP_ROOT || 'D:\\guitarshell-tmp';
  try { mkdirSync(want, { recursive: true }); return want; } catch { /* D 盘不可用，回退 */ }
  return join(process.env.TEMP || '.', 'guitarshell');
}

async function ensureServices() {
  const pyUp = await probe(`${ORIGIN}/index.html`);
  const edUp = await probe(`${CDP_HTTP}/json/version`);
  if (pyUp && edUp) { console.log('--serve：8123 / 9422 已在运行，直接复用'); return; }
  if (!pyUp) {
    const py = findPython();
    if (!py) throw new Error('--serve 找不到 python（可用 GS_PYTHON_EXE 指定）');
    const c = spawn(py, ['-m', 'http.server', '8123'], { cwd: process.cwd(), windowsHide: true, stdio: 'ignore' });
    OWN.push({ pid: c.pid, label: 'http.server 8123' });
    console.log(`--serve：已起静态服务 ${py} -m http.server 8123（pid ${c.pid}，退出时按 PID 结束）`);
  }
  if (!edUp) {
    const edge = findEdge();
    if (!edge) throw new Error('--serve 找不到 Edge / Chrome（可用 GS_BROWSER 指定）');
    // profile 固定复用（与手工命令同款路径）：新 profile 首跑会出现 1 条清理期 Uncaught，
    // 同 profile 第二遍才是 0/0——验收口径本来就是「同 profile 连跑两次」，所以这里不删、下次直接复用。
    const profile = process.env.GS_SERVE_PROFILE || join(tmpRoot(), 'ui-regress-edge');
    mkdirSync(profile, { recursive: true });
    const c = spawn(edge, ['--headless=new', '--remote-debugging-port=9422', `--user-data-dir=${profile}`, '--window-size=390,844', 'about:blank'], { windowsHide: true, stdio: 'ignore' });
    OWN.push({ pid: c.pid, label: 'headless Edge 9422' });
    console.log(`--serve：已起 headless Edge ${edge}（pid ${c.pid}，profile ${profile}）`);
  }
  const t0 = Date.now();
  while (Date.now() - t0 < 30000) {
    if ((await probe(`${ORIGIN}/index.html`)) && (await probe(`${CDP_HTTP}/json/version`))) {
      console.log('--serve：服务就绪');
      return;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error('--serve 启动的服务 30s 内未就绪：请检查 8123 / 9422 端口占用或浏览器路径');
}

async function connect() {
  if (SERVE) await ensureServices();
  const page = await waitCdp();
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let mid = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id); pending.delete(m.id);
      m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result);
    } else if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      const f0 = d.stackTrace && d.stackTrace.callFrames && d.stackTrace.callFrames[0];
      const where = f0 ? `${(f0.url || '').split('/').pop()}:${f0.lineNumber + 1}:${f0.columnNumber + 1}` : `${(d.url || '').split('/').pop()}:${d.lineNumber + 1}`;
      errors.push(`EXCEPTION: ${d.exception?.description || d.text} @${where}`);
    } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      const text = (m.params.args || []).map(a => a.value ?? a.description ?? '').join(' ');
      // 过滤 Edge 自身遥测上报（"appType":"edgeChromium" / app error sampling），与本项目代码无关
      if (text && !/favicon|serviceWorker|SW |Failed to register|net::ERR|Download the React|edgeChromium|app error sampling/i.test(text)) {
        errors.push('CONSOLE.ERROR: ' + text.slice(0, 300));
      }
    }
  };
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++mid;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  return { ws, send, sleep, errors };
}

const CLEAN_FN = `(async()=>{
  const out={sw:0,caches:0,ls:0,plans:0};
  try{const rs=await navigator.serviceWorker.getRegistrations();out.sw=rs.length;await Promise.all(rs.map(r=>r.unregister()));}catch(e){out.swErr=String(e);}
  try{const ks=await caches.keys();out.caches=ks.length;await Promise.all(ks.map(k=>caches.delete(k)));}catch(e){out.cacheErr=String(e);}
  try{out.ls=localStorage.length;localStorage.clear();}catch(e){}
  // 计划表 + 内容库表：每轮清空，保证「我的计划默认为空」「内容库 14 条」等断言可重复
  // （planLib 清空后由 ensureSeeded 在首屏重新播种，回到 14 条基线）
  // 直接 open 已知库名清表，不用 indexedDB.databases() 枚举——Chromium 在库被其它连接占用时，
  // databases() 会以「Uncaught (in promise)」形式抛 InvalidStateError（清理期噪声，2026-12-27 复现，
  // 位置固定在 CLEAN_FN 第 9 行）；库不存在时 open 会建空库，页面随后 open v7 按 contains 补齐表，无副作用。
  try{
    await new Promise((res)=>{
      const req=indexedDB.open('GuitarShellDB');
      req.onerror=()=>res();
      req.onblocked=()=>res();
      req.onsuccess=()=>{
        const db=req.result;
        const stores=['plans','planLib'].filter(n=>db.objectStoreNames.contains(n));
        if(!stores.length){db.close();res();return;}
        const tx=db.transaction(stores,'readwrite');
        stores.forEach(n=>tx.objectStore(n).clear());
        tx.oncomplete=()=>{out.plans=1;db.close();res();};
        tx.onerror=()=>{db.close();res();};
      };
    });
  }catch(e){out.planErr=String(e);}
  return out;
})()`;

// 每次导航后注入：穿透 shadowRoot 的查询 / 可见性 / 溢出检测
const HELPERS = `(()=>{
  const dq=(sel,root=document)=>{
    const d=root.querySelector(sel); if(d) return d;
    for(const el of root.querySelectorAll('*')){ if(el.shadowRoot){ const f=dq(sel,el.shadowRoot); if(f) return f; } }
    return null;
  };
  const vis=(el)=>{
    if(!el || el.hidden) return false;
    const r=el.getBoundingClientRect();
    if(r.width<=0 || r.height<=0) return false;
    const cs=getComputedStyle(el);
    if(cs.display==='none' || cs.visibility==='hidden' || parseFloat(cs.opacity||'1')===0) return false;
    return true;
  };
  const overflow=()=>{
    const vw=window.innerWidth, bad=[];
    if(document.documentElement.scrollWidth>vw+1) bad.push('html.sw='+document.documentElement.scrollWidth);
    if(document.body.scrollWidth>vw+1) bad.push('body.sw='+document.body.scrollWidth);
    const skip=(el)=>!!(el.closest && el.closest('.mask,.settings-mask,.sort-menu,.sort-scrim,.drawer,.modal,.sheet,[role=dialog]'));
    const walk=(root)=>{
      root.querySelectorAll('*').forEach(el=>{
        if(skip(el)) return;
        const r=el.getBoundingClientRect();
        if(r.width>0 && r.height>0){
          if(r.right>vw+1.5) bad.push((el.id||el.className||el.tagName)+' R='+Math.round(r.right));
          if(r.left<-1.5) bad.push((el.id||el.className||el.tagName)+' L='+Math.round(r.left));
        }
        if(el.shadowRoot) walk(el.shadowRoot);
      });
    };
    walk(document);
    return {vw, sw:document.documentElement.scrollWidth, bad:[...new Set(bad)].slice(0,10)};
  };
  const navRects=()=>{
    const out=[];
    document.querySelectorAll('.tab-btn[data-target]').forEach(b=>{
      const r=b.getBoundingClientRect();
      out.push({t:b.getAttribute('data-target'), top:Math.round(r.top), bottom:Math.round(r.bottom), w:Math.round(r.width), vis:r.width>0&&r.height>0});
    });
    return out;
  };
  window.__uiReg={dq,vis,overflow,navRects};
  return 'ok';
})()`;

let failures = 0;
const ok = (cond, msg) => { console.log(`  ${cond ? 'PASS' : 'FAIL'}  ${msg}`); if (!cond) failures++; };

console.log(`[ui-regress] origin=${ORIGIN} cdp=${CDP_HTTP} 矩阵=360x900 深/浅×四Tab + 三弹层，320x720 深/浅×四Tab`);
const { ws, send, sleep, errors } = await connect();
const evalJs = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) return { __err: r.exceptionDetails.exception?.description || r.exceptionDetails.text };
  return r.result.value;
};

async function freshLoad(w, h, theme) {
  await evalJs(CLEAN_FN);
  await send('Network.clearBrowserCache').catch(() => {});
  await sleep(700);
  const add = await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('gs_theme','${theme}');` });
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
  const url = `${ORIGIN}/index.html?regress=ui&theme=${theme}&w=${w}&t=${Date.now()}`;
  await send('Page.navigate', { url });
  await sleep(5200);
  // 上一版 SW（cache-first）会把旧 js 喂给首次导航：清掉注册与缓存后再强制重载一次，确保拿到本版文件
  await evalJs(CLEAN_FN);
  await sleep(300);
  await send('Page.reload', { ignoreCache: true });
  // 每轮 freshLoad 都清了浏览器缓存 + SW 换版要重新预缓存，首帧会比热缓存慢很多；
  // 固定 sleep 会拍到半挂载状态（组件 shadowRoot 还没升级）→ 改成轮询关键组件就绪，超时兜底。
  await sleep(1200);
  {
    const t0 = Date.now();
    while (Date.now() - t0 < 25000) {
      const ready = await evalJs(`(()=>{const p=document.querySelector('guitar-plan');const s=document.querySelector('guitar-settings');const sr=s&&s.shadowRoot;return !!(p&&p.shadowRoot&&sr&&sr.querySelector('.mask'));})()`);
      if (ready === true) break;
      await sleep(300);
    }
  }
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: add.identifier });
  await evalJs(HELPERS);
}

async function clickTab(target) {
  await evalJs(`document.querySelector('.tab-btn[data-target="${target}"]')?.click(); 'ok'`);
  await sleep(1100);
}

// 阅读器若还停在某个谱面上（前面的用例开过谱），书架工具栏（含 #sortBtn）不在 DOM 可见态；
// 断言书架类控件前先退回书架，返回 'shelf' / 'already' / 'no-host'
async function readerToShelf() {
  const r = await evalJs(`(()=>{const sr=document.querySelector('guitar-sheet-reader')?.shadowRoot;if(!sr)return 'no-host';const b=sr.querySelector('#btnBack');if(!b)return 'no-host';if(getComputedStyle(b).display==='none')return 'already';b.click();return 'shelf';})()`);
  if (r === 'shelf') await sleep(900);
  return r;
}

// ---------- 计划板块专项（0.4.0 M1–M5）----------
const PLAN_SR = "document.querySelector('guitar-plan').shadowRoot";
// 重载后计划组件要等首帧渲染完才有 seg / 列表；SW 换版后首次冷加载会更慢，
// 不等就点会在 null 上 .click() 抛错，整段断言全变 undefined（假红）。轮询到 3 个 seg 再继续。
const waitPlanReady = async (timeout = 9000) => {
  const t0 = Date.now();
  let backTries = 0;
  while (Date.now() - t0 < timeout) {
    const n = await evalJs(`(()=>{const h=document.querySelector('guitar-plan');const sr=h&&h.shadowRoot;return sr?sr.querySelectorAll('[data-act="seg"]').length:0;})()`);
    if (n === 3) return true;
    // 落到详情 / 执行台等子页时首页三段不存在：点一次子页返回，最多两次
    if (backTries < 2 && Date.now() - t0 > 1800) {
      await evalJs(`(()=>{const h=document.querySelector('guitar-plan');const sr=h&&h.shadowRoot;const b=sr&&sr.querySelector('[data-act="back"]');if(b){b.click();return 1;}return 0;})()`);
      backTries++;
      await sleep(500);
    }
    await sleep(300);
  }
  return false;
};
const planAct = async (actExpr) => { await evalJs(`(()=>{const sr=${PLAN_SR};${actExpr};return 'ok';})()`); await sleep(420); };
// 全局设置组件同理：冷加载时元素还没升级，panel.open 不是函数会抛 TypeError（假红）。
const waitSettingsReady = async (timeout = 8000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const r = await evalJs(`(()=>{const el=document.querySelector('guitar-settings');return !!(el&&el.shadowRoot&&typeof el.open==='function'&&el.shadowRoot.querySelectorAll('[data-theme-pref]').length===4);})()`);
    if (r === true) return true;
    await sleep(300);
  }
  return false;
};
// 真实坐标点击（.click() 绕过命中测试，测不出遮罩层级问题）
const tapAt = async (x, y) => {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', clickCount: 0 });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(420);
};

async function planSection(theme) {
  console.log('  -- 练习计划：三段 / 脏返回 / 只读详情 / 内容库 --');
  await clickTab('view-plan');
  await waitPlanReady();
  const base = await evalJs(`(()=>{const sr=${PLAN_SR};const e=sr.querySelector('.lib-entry');return {segs:[...sr.querySelectorAll('.seg-btn')].map(b=>b.textContent.trim()),empty:!!sr.querySelector('.empty'),libH:e?e.getBoundingClientRect().height:0};})()`);
  ok(base.segs.length === 3 && base.segs.join('/') === '我的计划/预设计划/新建', `三段切换=${base.segs.join(' / ')}`);
  ok(base.empty, '我的计划默认为空（一行提示）');
  ok(Math.round(base.libH) === 48, `首页内容库入口为列表尾行、高=${Math.round(base.libH)}（期望 48，与随手练同级）`);
  // 内容库与「随手练」「三段」同级 = 三个 tab 下都有，且形态/宽度/左缘一致、恒在列表尾
  const libPerSeg = {};
  for (const k of ['mine', 'tpl', 'new']) {
    await planAct(`sr.querySelector('[data-act="seg"][data-seg="${k}"]').click()`);
    libPerSeg[k] = await evalJs(`(()=>{const sr=${PLAN_SR};const e=sr.querySelector('.lib-entry');if(!e)return null;const b=e.getBoundingClientRect();return {w:Math.round(b.width),l:Math.round(b.left),h:Math.round(b.height),tail:e.parentElement.lastElementChild===e,name:e.querySelector('.li-name')?e.querySelector('.li-name').textContent.trim():null};})()`);
  }
  await planAct(`sr.querySelector('[data-act="seg"][data-seg="mine"]').click()`);
  const libSegs = ['mine', 'tpl', 'new'].map((k) => libPerSeg[k]);
  ok(libSegs.every((v) => v && v.h === 48 && v.tail && v.name === '内容库' && v.w === libSegs[0].w && v.l === libSegs[0].l), `内容库入口三 tab 下都在、同级同缘且为列表尾行（${libSegs.map((v) => (v ? v.w + '@' + v.l + '/h' + v.h : 'n/a')).join(' · ')}）`);
  const segOn = await evalJs(`(()=>{const sr=${PLAN_SR};const on=sr.querySelector('.seg-btn.on');const off=[...sr.querySelectorAll('.seg-btn')].find(b=>!b.classList.contains('on'));if(!on||!off)return {missing:true};const qt=sr.querySelector('.q-title');const li=sr.querySelector('.li-name');
    return {onBg:getComputedStyle(on).backgroundColor,offBg:getComputedStyle(off).backgroundColor,
      onW:getComputedStyle(on).fontWeight,offW:getComputedStyle(off).fontWeight,
      offC:getComputedStyle(off).color,qtC:qt?getComputedStyle(qt).color:null,liC:li?getComputedStyle(li).color:null,
      qtW:qt?getComputedStyle(qt).fontWeight:null,liW:li?getComputedStyle(li).fontWeight:null};})()`);
  ok(!segOn.missing && segOn.onBg !== segOn.offBg && segOn.onBg !== 'rgba(0, 0, 0, 0)', `三段选中为实心填充（${segOn.onBg} vs 未选 ${segOn.offBg}）`);
  ok(segOn.offW === '700' && segOn.onW === segOn.offW && segOn.qtW === '700' && segOn.liW === '700', `三段两态与「随手练」「内容库」同字重 14/700（选中 ${segOn.onW} / 未选 ${segOn.offW} / 随手练 ${segOn.qtW} / 内容库 ${segOn.liW}）`);
  ok(segOn.offC === segOn.qtC && segOn.offC === segOn.liC, `三段未选中与「随手练」「内容库」同字色（未选 ${segOn.offC} / 随手练 ${segOn.qtC} / 内容库 ${segOn.liC}）`);

  // 新建后不改任何东西直接退出：不应在「我的计划」里留下空计划（回归 bug）
  await planAct(`sr.querySelector('[data-act="seg"][data-seg="new"]').click()`);
  const opts = await evalJs(`(()=>{const sr=${PLAN_SR};const rows=[...sr.querySelectorAll('.start-row')];const fld=sr.querySelector('[data-field="new-name"]');
    const box=(el)=>el?{w:Math.round(el.getBoundingClientRect().width),l:Math.round(el.getBoundingClientRect().left)}:null;
    return {n:rows.length,titles:rows.map(r=>r.querySelector('.sr-title').textContent.trim()),
      hs:rows.map(r=>Math.round(r.getBoundingClientRect().height)),on:rows.filter(r=>r.classList.contains('on')).length,
      row:box(rows[0]),fld:box(fld),rowW:rows[0]?Math.round(rows[0].getBoundingClientRect().width):0,fldW:fld?Math.round(fld.getBoundingClientRect().width):0,
      srW:rows[0]?getComputedStyle(rows[0].querySelector('.sr-title')).fontWeight:null,liW:(()=>{const li=sr.querySelector('.li-name');return li?getComputedStyle(li).fontWeight:null;})(),
      ctaRow:!!sr.querySelector('.cta-row'),hint:!!sr.querySelector('.hint')};})()`);
  ok(opts.n === 2 && opts.on === 0, `起步方式为两个入口行、无选中态（${opts.titles.join(' / ')}）`);
  ok(opts.hs.every((h) => h === 48) && opts.rowW === opts.fldW && opts.row.l === opts.fld.l, `入口行 48 高、与计划名同宽同左缘（${opts.hs.join('/')} / ${opts.row.w}@${opts.row.l} vs ${opts.fld.w}@${opts.fld.l}）`);
  ok(opts.srW === '600' && opts.liW === '700', `入口行名称列 14/600，比页面级入口条（${opts.liW}）低一档（实测 ${opts.srW}）`);
  await planAct(`sr.querySelector('[data-act="seg"][data-seg="tpl"]').click()`);
  const cardBox = await evalJs(`(()=>{const sr=${PLAN_SR};const c=sr.querySelector('.row-card');if(!c)return null;const b=c.getBoundingClientRect();return {w:Math.round(b.width),l:Math.round(b.left)};})()`);
  ok(cardBox && opts.fld.w === cardBox.w && opts.fld.l === cardBox.l, `新建表单与「预设计划」计划卡同宽同缘（${opts.fld.w}@${opts.fld.l} vs 卡 ${cardBox ? cardBox.w + '@' + cardBox.l : 'n/a'}）`);
  await planAct(`sr.querySelector('[data-act="seg"][data-seg="new"]').click()`);
  ok(!opts.ctaRow && !opts.hint, `新建页不再有独立「创建」按钮与说明小字`);
  await planAct(`sr.querySelectorAll('.start-row')[0].click()`);
  const editing = await evalJs(`(()=>{const sr=${PLAN_SR};return {hasName:!!sr.querySelector('[data-field="plan-name"]')||!!sr.querySelector('.name-view'),mods:sr.querySelectorAll('.mod-card').length,addbar:!!sr.querySelector('.addmod-bar')};})()`);
  ok(editing.hasName && editing.mods === 0 && editing.addbar, `点「从空白开始」直接进编辑页：${editing.mods} 个空模块 + 底部「添加模块」`);
  await planAct(`sr.querySelector('[data-act="back"]').click()`);
  const back1 = await evalJs(`(()=>{const sr=${PLAN_SR};const h=sr.host;const on=sr.querySelector('.seg-btn.on');return {home:!!sr.querySelector('.home'),plans:h.state.plans.length,seg:on?on.getAttribute('data-seg'):null,dlg:!!sr.querySelector('.dlg')};})()`);
  ok(back1.home && back1.plans === 0 && !back1.dlg && back1.seg === 'new', `新建草稿未改动退出：不落库且回到「新建」tab（home=${back1.home}, plans=${back1.plans}, seg=${back1.seg}）`);
  await planAct(`sr.querySelector('[data-act="seg"][data-seg="new"]').click()`);
  await planAct(`sr.querySelectorAll('.start-row')[1].click()`);
  const preset = await evalJs(`(()=>{const sr=${PLAN_SR};return {mods:sr.querySelectorAll('.mod-card').length,edit:!!sr.querySelector('.addmod-bar')};})()`);
  ok(preset.edit && preset.mods === 5, `点「预置 5 个空模块」直接进编辑页：${preset.mods} 个空模块`);
  await planAct(`sr.querySelector('[data-act="back"]').click()`);
  const back1b = await evalJs(`(()=>{const sr=${PLAN_SR};const h=sr.host;const on=sr.querySelector('.seg-btn.on');return {home:!!sr.querySelector('.home'),plans:h.state.plans.length,seg:on?on.getAttribute('data-seg'):null};})()`);
  ok(back1b.home && back1b.plans === 0 && back1b.seg === 'new', `预置草稿未改动退出：不落库且回到「新建」tab（home=${back1b.home}, plans=${back1b.plans}, seg=${back1b.seg}）`);

  // 有改动才弹脏返回，且为三选一（保存并返回整行 + 下排两钮等宽）
  await planAct(`sr.querySelector('[data-act="seg"][data-seg="new"]').click()`);
  await planAct(`sr.querySelectorAll('.start-row')[0].click()`);
  await planAct(`sr.querySelector('[data-act="mod-add"]').click()`);
  await planAct(`sr.querySelector('.mod-more').click()`);
  await evalJs(`(()=>{const sr=${PLAN_SR};const inp=sr.querySelector('[data-field="mod-name"]');inp.value='热身改';inp.dispatchEvent(new Event('input',{bubbles:true}));return 'ok';})()`);
  await planAct(`sr.querySelector('[data-act="mod-done"]').click()`);
  await planAct(`sr.querySelector('[data-act="back"]').click()`);
  const dirty = await evalJs(`(()=>{const sr=${PLAN_SR};const d=sr.querySelector('.dlg');if(!d)return {dlg:false};const btns=[...d.querySelectorAll('.dlg-acts .btn')].map(b=>b.textContent.trim());const w=[...d.querySelectorAll('.dlg-row .btn')].map(b=>Math.round(b.getBoundingClientRect().width));
    const main=d.querySelector('[data-act="dlg-save-back"]');return {dlg:true,btns,w,mainW:main?Math.round(main.getBoundingClientRect().width):0};})()`);
  ok(dirty.dlg && dirty.btns.length === 3 && dirty.btns[0] === '保存并返回', `脏返回三选一=${dirty.btns.join(' / ')}`);
  ok(dirty.w.length === 2 && dirty.w.every(v => v === 120), `弹窗并排钮固定 120（${dirty.w.join('/')}）`);
  ok(dirty.mainW === 200, `弹窗单列主钮 200（${dirty.mainW}）`);
  await planAct(`sr.querySelector('[data-act="dlg-drop-back"]').click()`);
  const back2 = await evalJs(`(()=>{const sr=${PLAN_SR};const h=sr.host;return {plans:h.state.plans.length,dlg:!!sr.querySelector('.dlg')};})()`);
  ok(back2.plans === 0 && !back2.dlg, `「直接退出」回首页且不留空计划（plans=${back2.plans}）`);

  // 预设计划：加入我的计划 / 已加入拦截 / 卡片上无「开始」
  await planAct(`sr.querySelector('[data-act="seg"][data-seg="tpl"]').click()`);
  const tpls = await evalJs(`(()=>{const sr=${PLAN_SR};return {rows:sr.querySelectorAll('.row-card').length,join:sr.querySelectorAll('[data-act="join-tpl"]').length,run:sr.querySelectorAll('[data-act="run-row"]').length};})()`);
  ok(tpls.rows === 2 && tpls.join === 2 && tpls.run === 0, `预设计划 ${tpls.rows} 张卡、行上只有「加入我的计划」无「开始」`);
  await planAct(`sr.querySelector('[data-act="join-tpl"]').click()`);
  const joined = await evalJs(`(()=>{const sr=${PLAN_SR};return {joined:sr.querySelectorAll('.joined').length};})()`);
  ok(joined.joined === 1, `加入后首行变「已加入」（${joined.joined}）`);
  await planAct(`sr.querySelector('[data-act="seg"][data-seg="mine"]').click()`);
  const mine = await evalJs(`(()=>{const sr=${PLAN_SR};return {rows:sr.querySelectorAll('.row-card').length,del:sr.querySelectorAll('[data-act="del-plan"]').length,run:sr.querySelectorAll('[data-act="run-row"]').length};})()`);
  ok(mine.rows === 1 && mine.del === 1 && mine.run === 1, `我的计划 1 行、行右固定「删除」+「开始」（${mine.rows}/${mine.del}/${mine.run}）`);
  // 限宽层级 + 行内按钮规格 + 语义键配色（深 primary / 浅 success）+ 标题点击才编辑
  const layout = await evalJs(`(()=>{const sr=${PLAN_SR};
    const hex2rgb=(h)=>{const m=String(h||'').trim().match(/^#?([0-9a-f]{6})$/i);if(!m)return null;const n=parseInt(m[1],16);return 'rgb(' + (n>>16&255) + ', ' + (n>>8&255) + ', ' + (n&255) + ')';};
    const root=getComputedStyle(document.documentElement);
    const seg=sr.querySelector('.seg');const card=sr.querySelector('.row-card');
    const run=sr.querySelector('[data-act="run-row"]');const del=sr.querySelector('[data-act="del-plan"]');
    const rs=run?getComputedStyle(run):null;const ds=del?getComputedStyle(del):null;
    const segBox=seg?seg.getBoundingClientRect():null;
    return {segW:segBox?Math.round(segBox.width):0,segLeft:segBox?Math.round(segBox.left):0,vw:innerWidth,
      cardW:card?Math.round(card.getBoundingClientRect().width):0,
      runFs:rs?rs.fontSize:null,runH:run?Math.round(run.getBoundingClientRect().height):0,runBg:rs?rs.backgroundColor:null,runColor:rs?rs.color:null,
      quickW:(()=>{const q=sr.querySelector('.quick-card');return q?Math.round(q.getBoundingClientRect().width):0;})(),
      quickH:(()=>{const q=sr.querySelector('.quick-card');return q?Math.round(q.getBoundingClientRect().height):0;})(),
      delFs:ds?ds.fontSize:null,delColor:ds?ds.color:null,delBg:ds?ds.backgroundColor:null,
      priRgb:hex2rgb(root.getPropertyValue('--primary')),succRgb:hex2rgb(root.getPropertyValue('--success')),txtRgb:hex2rgb(root.getPropertyValue('--txt')),
      dangerTextRgb:hex2rgb(root.getPropertyValue('--danger-text'))};})()`);
  ok(layout.segW === layout.vw - 32, `三段撑满整行（宽 ${layout.segW} / 视口 ${layout.vw}）`);
  ok(layout.cardW > 0 && layout.cardW < layout.segW, `计划卡比三段窄一档（${layout.cardW} < ${layout.segW}）`);
  ok(layout.quickW === layout.segW && layout.quickH === 48, `随手练卡与三段同级（${layout.quickW}）且压到 48 高（${layout.quickH}）`);
  ok(layout.runFs === '12px' && layout.runH === 36, `行内「开始」字号/高度=${layout.runFs}/${layout.runH}（期望 12px/36）`);
  ok(layout.runColor === layout.succRgb && layout.runBg === 'rgba(0, 0, 0, 0)', `行内「开始」绿字透底（${layout.runColor} / ${layout.runBg}）`);
  ok(layout.delFs === '12px' && layout.delColor === layout.dangerTextRgb && layout.delBg === 'rgba(0, 0, 0, 0)', `行内「删除」= 记录页样式（${layout.delFs} / ${layout.delColor} / 透底 ${layout.delBg}）`);
  await planAct(`sr.querySelector('.row-card').click()`);
  const foot = await evalJs(`(()=>{const sr=${PLAN_SR};const s=sr.querySelector('[data-act="save"]');const st=s?getComputedStyle(s):null;const go=sr.querySelector('[data-act="start"]');const gs=go?getComputedStyle(go):null;return {saveColor:st?st.color:null,saveBg:st?st.backgroundColor:null,startBg:gs?gs.backgroundColor:null,startColor:gs?gs.color:null};})()`);
  ok(foot.saveBg === 'rgba(0, 0, 0, 0)' && foot.saveColor === layout.txtRgb, `编辑页「保存」透底、字色正文（${foot.saveColor}）`);
  ok(foot.startBg === 'rgba(0, 0, 0, 0)' && foot.startColor === layout.succRgb, `编辑页「开始」绿字透底（${foot.startColor}）`);
  const title0 = await evalJs(`(()=>{const sr=${PLAN_SR};return {view:!!sr.querySelector('.name-view'),input:!!sr.querySelector('[data-field="plan-name"]')};})()`);
  ok(title0.view && !title0.input, `编辑页标题默认纯文本（无输入框）`);
  await planAct(`sr.querySelector('[data-act="name-edit"]').click()`);
  const title1 = await evalJs(`(()=>{const sr=${PLAN_SR};const i=sr.querySelector('[data-field="plan-name"]');const top=sr.querySelector('.sub-top');
    return {input:!!i,focused:!!i&&sr.activeElement===i,meta:!!sr.querySelector('.head-meta'),
      inW:i?Math.round(i.getBoundingClientRect().width):0,topW:top?Math.round(top.getBoundingClientRect().width):0};})()`);
  ok(title1.input && title1.focused, `点标题后原地变输入框并聚焦（focus=${title1.focused}）`);
  ok(!title1.meta && title1.inW >= title1.topW - 90, `改名时右侧统计小字收起、输入框独占整行（meta=${title1.meta} / ${title1.inW} of ${title1.topW}）`);
  const blurNat = await evalJs(`(()=>{const sr=${PLAN_SR};const i=sr.querySelector('[data-field="plan-name"]');if(!i)return {missing:true};const a=sr.activeElement===i;i.blur();const b=sr.activeElement===i;return {activeBefore:a,activeAfter:b,still:!!sr.querySelector('[data-field="plan-name"]')};})()`);
  if (blurNat.missing) { ok(false, '标题输入框丢失，无法验证失焦退出'); }
  else if (blurNat.still) {
    // 无窗口焦点的 headless 里原生 blur 可能不派发 focusout：补一发合成事件走同一分支
    await planAct(`(()=>{const sr=${PLAN_SR};const i=sr.querySelector('[data-field="plan-name"]');if(i)i.dispatchEvent(new FocusEvent('focusout',{bubbles:true}));})()`);
  }
  const title2 = await evalJs(`(()=>{const sr=${PLAN_SR};const host=document.querySelector('guitar-plan');return {view:!!sr.querySelector('.name-view'),input:!!sr.querySelector('[data-field="plan-name"]'),nameEdit:host&&host.state?host.state.nameEdit:null};})()`);
  ok(title2.view && !title2.input && title2.nameEdit === false, `失焦后回到纯文本标题（原生 blur 生效=${!blurNat.still}, view=${title2.view}, nameEdit=${title2.nameEdit}）`);
  await planAct(`sr.querySelector('[data-act="back"]').click()`);
  await planAct(`sr.querySelector('[data-act="seg"][data-seg="tpl"]').click()`);
  await planAct(`sr.querySelector('[data-act="tpl-joined"]').click()`);
  await planAct(`sr.querySelector('[data-act="seg"][data-seg="mine"]').click()`);
  const mine2 = await evalJs(`(()=>{const sr=${PLAN_SR};return {rows:sr.querySelectorAll('.row-card').length};})()`);
  ok(mine2.rows === 1, `重复点「已加入」不产生第二份（${mine2.rows}）`);
  // U2 档位收敛：同页按钮高度 / 圆角只允许档位值；辅助说明字统一 11/400
  const tiers = await evalJs(`(()=>{const sr=${PLAN_SR};const bs=[...sr.querySelectorAll('.btn')];const st=bs.map(b=>getComputedStyle(b));const hs=[...new Set(bs.map(b=>Math.round(b.getBoundingClientRect().height)))].sort((a,b)=>a-b);const rs=[...new Set(st.map(s=>Math.round(parseFloat(s.borderRadius))).filter(r=>!isNaN(r)))].sort((a,b)=>a-b);return {hs,rs,n:bs.length};})()`);
  ok(tiers.hs.every((h)=>[46,44,36].includes(h)), `首页按钮高度只取 46/44/36 三档（${tiers.hs.join('/')}，共 ${tiers.n} 个）`);
  ok(tiers.rs.every((r)=>[16,14,8].includes(r)), `首页按钮圆角只取 16/14/8 三档（${tiers.rs.join('/')}）`);
  const aux = await evalJs(`(()=>{const sr=${PLAN_SR};const q=sr.querySelector('.q-note');return {w:q?getComputedStyle(q).fontWeight:null,fs:q?getComputedStyle(q).fontSize:null};})()`);
  ok(aux.w === '400' && aux.fs === '11px', `说明类辅助字 11/400（${aux.fs} / ${aux.w}）`);

  // 只读详情：单「开始」限宽 240 居中
  await planAct(`sr.querySelector('[data-act="seg"][data-seg="tpl"]').click()`);
  await planAct(`sr.querySelector('.row-card').click()`);
  const detail = await evalJs(`(()=>{const sr=${PLAN_SR};const b=sr.querySelector('.bottom .btn');if(!b)return {missing:true};const st=getComputedStyle(b);const r=b.getBoundingClientRect();const box=sr.querySelector('.bottom').getBoundingClientRect();return {w:Math.round(r.width),text:b.textContent.trim(),left:Math.round(r.left-box.left),right:Math.round(box.right-r.right),mods:sr.querySelectorAll('.mod-card').length,more:sr.querySelectorAll('.mod-more').length,bg:st.backgroundColor,color:st.color};})()`);
  ok(detail.text === '开始' && Math.round(detail.w) === 240, `详情底栏单「开始」宽=${detail.w}（期望 240）`);
  ok(detail.bg === 'rgba(0, 0, 0, 0)' && detail.color === layout.succRgb, `详情「开始」绿字透底（${detail.color} / ${detail.bg}）`);
  ok(detail.left >= 40 && detail.right >= 40, `「开始」左右各留 ${detail.left}/${detail.right}px 安全空间`);
  ok(detail.mods === 5 && detail.more === 0, `只读详情 ${detail.mods} 个模块、无编辑钮`);
  const rowLayout = await evalJs(`(()=>{const sr=${PLAN_SR};const b=sr.querySelector('.bottom');const right=sr.querySelector('.it-right');const name=sr.querySelector('.it-name');return {bt:b?getComputedStyle(b).borderTopWidth:null,right:!!right,nameMax:name?getComputedStyle(name).maxWidth:null};})()`);
  ok(rowLayout.bt === '0px', `底栏无分隔细线（border-top=${rowLayout.bt}）`);
  ok(rowLayout.right && rowLayout.nameMax === 'none', `条目右列成组右对齐、名称不设硬上限（max-width=${rowLayout.nameMax}）`);
  // 模块卡整块点击收拢成一行（只收拢被点的那一张，其余仍展开）
  await planAct(`sr.querySelector('.mod-head').click()`);
  const folded = await evalJs(`(()=>{const sr=${PLAN_SR};const card=sr.querySelector('.mod-card');if(!card)return {missing:true};return {h:Math.round(card.getBoundingClientRect().height),bodyInCard:!!card.querySelector('.mod-body'),bodies:sr.querySelectorAll('.mod-body').length,name:sr.querySelector('.mod-name').textContent.trim(),sum:sr.querySelector('.mod-sum').textContent.trim()};})()`);
  ok(!folded.bodyInCard && folded.h >= 42 && folded.h <= 48, `模块收拢为一行（${folded.name} / ${folded.sum}，高 ${folded.h}，其余展开 ${folded.bodies} 张）`);
  await planAct(`sr.querySelector('[data-act="back"]').click()`);

  // 随手练（4.3-10）：先选内容 → 选中立即计时；结束按钮任何时刻可点
  await planAct(`sr.querySelector('.quick-card').click()`);
  let pickerReady = false;
  for (let i = 0; i < 20 && !pickerReady; i++) {
    pickerReady = await evalJs(`(()=>{const sr=${PLAN_SR};return !!sr.querySelector('.qp-group .qp-row');})()`);
    if (!pickerReady) await sleep(150);
  }
  const pick = await evalJs(`(()=>{const sr=${PLAN_SR};const h=sr.host;if(!pickerReadyValue(sr))return {missing:true};const groups=[...sr.querySelectorAll('.qp-title')].map(e=>e.textContent.trim());return {groups,view:h.state.view,rows:sr.querySelectorAll('.qp-row').length};function pickerReadyValue(sr){return !!sr.querySelector('.qp-group .qp-row');}})()`);
  ok(pick.view === 'quick-pick' && pick.groups.join('/') === '最近练过/我的内容库' && pick.rows >= 1, `随手练先进选内容页：${pick.groups.join(' / ')}（${pick.rows} 行）`);
  await planAct(`sr.querySelector('.qp-row[data-kind="lib"]').click()`);
  const quick0 = await evalJs(`(()=>{const sr=${PLAN_SR};const h=sr.host;const f=sr.querySelector('[data-act="quick-finish"]');const p=sr.querySelector('[data-act="quick-pause"]');const hex2rgb=(h)=>{const m=String(h||'').trim().match(/^#?([0-9a-f]{6})$/i);if(!m)return null;const n=parseInt(m[1],16);return 'rgb(' + (n>>16&255) + ', ' + (n>>8&255) + ', ' + (n&255) + ')';};
    const danger=hex2rgb(getComputedStyle(document.documentElement).getPropertyValue('--danger'));
    return {view:h.state.view,running:!!h.state.quick.running,content:h.state.quick.content,title:sr.querySelector('.sheet-title')?sr.querySelector('.sheet-title').textContent.trim():'',fin:!!f,disabled:f?f.disabled:null,pauseBg:p?getComputedStyle(p).backgroundColor:null,dangerRgb:danger};})()`);
  ok(quick0.view === 'quick' && quick0.running && quick0.content && quick0.content.name && quick0.title.indexOf(quick0.content.name) >= 0, `选中内容立即进计时并显示内容名（${quick0.title}，running=${quick0.running}）`);
  ok(quick0.fin && quick0.disabled === false, `随手练运行中「结束」仍可点（disabled=${quick0.disabled}）`);
  ok(quick0.pauseBg === quick0.dangerRgb, `随手练「暂停」为 danger 实心（${quick0.pauseBg}）`);
  await planAct(`sr.querySelector('[data-act="quick-back"]').click()`);
  let quickExitDlg = null;
  for (let i = 0; i < 20 && !quickExitDlg; i++) {
    quickExitDlg = await evalJs(`(()=>{const h=document.querySelector('guitar-plan');const d=document.querySelector('guitar-app-dialog');const dr=d&&d.shadowRoot;const t=dr&&dr.querySelector('#dlgTitle');const m=dr&&dr.querySelector('#dlgMessage');if(!t||!m)return null;return {title:t.textContent.trim(),msg:m.textContent.trim(),view:h?h.state.view:''};})()`);
    if (!quickExitDlg) await sleep(120);
  }
  ok(quickExitDlg && quickExitDlg.title === '退出随手练？' && quickExitDlg.msg.includes('不会记入') && quickExitDlg.view === 'quick',
    `随手练返回先弹退出确认（${JSON.stringify(quickExitDlg)}）`);
  await planAct(`(()=>{const d=document.querySelector('guitar-app-dialog');const dr=d&&d.shadowRoot;if(dr)dr.querySelector('#dlgCancel').click();})()`);
  await sleep(350);
  const quickAfterCancel = await evalJs(`(()=>{const sr=${PLAN_SR};const h=sr.host;return {view:h.state.view,content:!!(h.state.quick&&h.state.quick.content)};})()`);
  ok(quickAfterCancel.view === 'quick' && quickAfterCancel.content, `取消退出仍留在随手练计时页（${JSON.stringify(quickAfterCancel)}）`);
  await planAct(`sr.querySelector('[data-act="quick-back"]').click()`);
  for (let i = 0; i < 20; i++) {
    const ready = await evalJs(`(()=>{const d=document.querySelector('guitar-app-dialog');const dr=d&&d.shadowRoot;return !!(dr&&dr.querySelector('#dlgConfirm'));})()`);
    if (ready) break;
    await sleep(120);
  }
  await planAct(`(()=>{const d=document.querySelector('guitar-app-dialog');const dr=d&&d.shadowRoot;if(dr)dr.querySelector('#dlgConfirm').click();})()`);
  const quickExit = await evalJs(`(()=>{const sr=${PLAN_SR};const h=sr.host;return {view:h.state.view,content:h.state.quick&&h.state.quick.content,running:!!(h.state.quick&&h.state.quick.running)};})()`);
  ok(quickExit.view === 'home' && !quickExit.content && !quickExit.running, `确认退出回首页并清空随手练（${JSON.stringify(quickExit)}）`);

  // 内容库抽屉：五类型方块标签，仅选中显实心
  await planAct(`sr.querySelector('[data-act="seg"][data-seg="mine"]').click()`);
  await planAct(`sr.querySelector('.lib-entry').click()`);
  const lib0 = await evalJs(`(()=>{const sr=${PLAN_SR};const chips=[...sr.querySelectorAll('.type-chips .chip')];if(!chips.length)return {missing:true};const c=chips[0];const st=getComputedStyle(c);const sheet=sr.querySelector('.sheet');return {n:chips.length,h:Math.round(c.getBoundingClientRect().height),radius:Math.round(parseFloat(st.borderRadius)),rows:sr.querySelectorAll('.lib-row').length,foot:!!sr.querySelector('.sheet-foot'),offBg:st.backgroundColor,bottom:sheet?Math.round(sheet.getBoundingClientRect().bottom):0,vh:innerHeight};})()`);
  ok(!lib0.missing && lib0.n === 5 && lib0.h === 32 && lib0.radius === 8, `类型标签 ${lib0.n} 个、${lib0.h} 高、圆角 ${lib0.radius}（期望 5/32/8）`);
  ok(lib0.foot && lib0.rows > 0, `内容库 ${lib0.rows} 行、底部固定「新增内容」`);
  // 类型五色：互不相同，且机能 / 曲目不与按钮三色（primary / success / danger）撞色
  const typeCols = await evalJs(`(()=>{const cs=getComputedStyle(document.documentElement);const keys=['fitness','technique','rhythm','repertoire','theory'];const o={};keys.forEach(k=>{o[k]=cs.getPropertyValue('--t-'+k).trim().toUpperCase();});o.primary=cs.getPropertyValue('--primary').trim().toUpperCase();o.success=cs.getPropertyValue('--success').trim().toUpperCase();o.danger=cs.getPropertyValue('--danger').trim().toUpperCase();return o;})()`);
  const typeVals = ['fitness', 'technique', 'rhythm', 'repertoire', 'theory'].map((k) => typeCols[k]);
  ok(new Set(typeVals).size === 5, `类型五色互不相同（${typeVals.join(' / ')}）`);
  ok(!['fitness', 'repertoire'].some((k) => [typeCols.primary, typeCols.success, typeCols.danger].includes(typeCols[k])),
    `机能 / 曲目不与按钮三色撞色（机能 ${typeCols.fitness} / 曲目 ${typeCols.repertoire} vs primary ${typeCols.primary} / success ${typeCols.success} / danger ${typeCols.danger}）`);
  // 机能必须落在暖黄区（H 40–75），且与技巧蓝的色相差 ≥30°，避免两支冷色并排难分（U17）
  const hueOf = (hex) => {
    const n = parseInt(hex.replace('#', ''), 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    if (!d) return 0;
    let h = mx === r ? 60 * (((g - b) / d + 6) % 6) : mx === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
    return Math.round(h);
  };
  const hFit = hueOf(typeCols.fitness), hTec = hueOf(typeCols.technique);
  ok(hFit >= 40 && hFit <= 75, `机能落在暖黄区（H=${hFit}°）`);
  ok(Math.min(Math.abs(hFit - hTec), 360 - Math.abs(hFit - hTec)) >= 30,
    `机能与技巧色相拉开（${hFit}° vs ${hTec}°，差 ${Math.min(Math.abs(hFit - hTec), 360 - Math.abs(hFit - hTec))}°）`);
  await planAct(`sr.querySelector('[data-act="lib-filter"][data-type="technique"]').click()`);
  const lib1 = await evalJs(`(()=>{const sr=${PLAN_SR};const on=sr.querySelector('.type-chips .chip.on');if(!on)return {missing:true};const st=getComputedStyle(on);const bt=sr.querySelector('.sheet-foot .btn');return {bg:st.backgroundColor,border:st.borderTopColor,color:st.color,rows:sr.querySelectorAll('.lib-row').length,footBottom:bt?Math.round(bt.getBoundingClientRect().bottom):0,h:Math.round(on.getBoundingClientRect().height)};})()`);
  ok(lib1.bg !== lib0.offBg && lib1.border === 'rgba(0, 0, 0, 0)', `选中实心无描边（bg=${lib1.bg}, border=${lib1.border}）`);
  ok(lib1.rows >= 1 && lib1.rows < lib0.rows, `筛选后行数 ${lib1.rows}（全量 ${lib0.rows}）`);
  ok(lib1.footBottom > 0 && lib1.footBottom <= lib0.vh, `「新增内容」仍在内容库底部（bottom=${lib1.footBottom}）`);
  const sheetLine = await evalJs(`(()=>{const sr=${PLAN_SR};const sh=sr.querySelector('.sheet');if(!sh)return {missing:true};const probe=document.createElement('div');probe.style.cssText='position:fixed;left:-999px;border:1px solid var(--line-strong);';document.body.appendChild(probe);const want=getComputedStyle(probe).borderTopColor;probe.remove();return {got:getComputedStyle(sh).borderTopColor,want};})()`);
  ok(!sheetLine.missing && sheetLine.got === sheetLine.want, `抽屉边框已提到强线档（${sheetLine.got} vs --line-strong ${sheetLine.want}）`);

  // 内容库条目弹窗：编辑态标题/主按钮、性质两互斥勾选、时长步进、BPM 双框、遮罩挡住库底部新增
  await planAct(`sr.querySelector('.lib-act.edit').click()`);
  const edDlg = await evalJs(`(()=>{const sr=${PLAN_SR};const d=sr.querySelector('.dlg');if(!d)return {missing:true};const chk=[...d.querySelectorAll('.prop-chk input[type="checkbox"]')];const bpm=[...d.querySelectorAll('.bpm-fld input')];
    const del=d.querySelector('[data-act="dlg-item-del"]');const ds=del?getComputedStyle(del):null;
    const okBtn=d.querySelector('[data-act="dlg-ok"]');const os=okBtn?getComputedStyle(okBtn):null;
    const acts=[...d.querySelectorAll('.dlg-acts .btn')].map(b=>b.getAttribute('data-act'));
    return {head:d.querySelector('.dlg-head').textContent.trim(),ok:d.querySelector('[data-act="dlg-ok"]').textContent.trim(),chk:chk.length,checked:chk.filter(c=>c.checked).length,steps:d.querySelectorAll('.step-btn').length,bpm:bpm.length,dash:!!d.querySelector('.bpm-dash'),
      okColor:os?os.color:null,okBg:os?os.backgroundColor:null,okFs:os?os.fontSize:null,
      back:!!d.querySelector('.dlg-head .icon-btn'),cancelInActs:acts.indexOf('dlg-cancel')>=0,delText:del?del.textContent.trim():null,delFs:ds?ds.fontSize:null,delColor:ds?ds.color:null,delBg:ds?ds.backgroundColor:null,
      delH:del?Math.round(del.getBoundingClientRect().height):null,delR:del?Math.round(parseFloat(ds.borderRadius)):null,
      okH:okBtn?Math.round(okBtn.getBoundingClientRect().height):null,okR:okBtn?Math.round(parseFloat(os.borderRadius)):null,sh:getComputedStyle(d).boxShadow,
      dlgB:getComputedStyle(d).borderTopColor,lineWant:(()=>{const p=document.createElement('div');p.style.cssText='position:fixed;left:-999px;border:1px solid var(--line-strong);';document.body.appendChild(p);const v=getComputedStyle(p).borderTopColor;p.remove();return v;})()};})()`);
  ok(!edDlg.missing && edDlg.head === '编辑条目' && edDlg.ok === '保存', `库内编辑条目：标题=${edDlg.head} / 主按钮=${edDlg.ok}`);
  ok(edDlg.chk === 2 && edDlg.checked === 1, `性质两个互斥勾选（${edDlg.checked}/${edDlg.chk} 勾中）`);
  ok(edDlg.steps === 2 && edDlg.bpm === 2 && edDlg.dash, `时长 ${edDlg.steps} 个步进、BPM ${edDlg.bpm} 框带短横`);
  ok(edDlg.back && !edDlg.cancelInActs && edDlg.delText === '删除', `弹窗头部「‹ 返回」替代取消、底部只留「删除/保存」（返回=${edDlg.back}）`);
  ok(edDlg.delFs === edDlg.okFs && edDlg.delFs === '16px' && edDlg.delBg === 'rgba(0, 0, 0, 0)' && edDlg.delColor === layout.dangerTextRgb, `弹窗「删除」与「保存」同为 16/700 透底，删除取红字色（${edDlg.delFs} / ${edDlg.delColor}）`);
  ok(edDlg.delH === edDlg.okH && edDlg.delR === edDlg.okR && edDlg.okH === 46 && edDlg.okR === 16, `弹窗并排两钮同一模子（高 ${edDlg.delH}/${edDlg.okH}，圆角 ${edDlg.delR}/${edDlg.okR}，期望 46/16）`);
  ok(edDlg.okColor === layout.txtRgb && edDlg.okBg === 'rgba(0, 0, 0, 0)', `弹窗「保存」透底、字色保持正文色（${edDlg.okColor} / ${edDlg.okBg}）`);
  ok(/rgba\(0, 0, 0/.test(edDlg.sh) && !/rgba?\((192|140), (106|107)/.test(edDlg.sh), `弹窗投影为中性黑、不带主题暖色光晕（${edDlg.sh}）`);
  ok(edDlg.dlgB === edDlg.lineWant, `弹窗边框已提到强线档、与块级同一条线（${edDlg.dlgB} vs --line-strong ${edDlg.lineWant}）`);
  const bpmPh = await evalJs(`(()=>{const sr=${PLAN_SR};const d=sr.querySelector('.dlg');const min=d.querySelector('[data-field="dlg-bpm-min"]');const max=d.querySelector('[data-field="dlg-bpm-max"]');min.value='';min.dispatchEvent(new Event('input',{bubbles:true}));max.value='';max.dispatchEvent(new Event('input',{bubbles:true}));return {min:min.placeholder,max:max.placeholder};})()`);
  ok(bpmPh.min === '起' && bpmPh.max === '止', `BPM 两框空时占位=${bpmPh.min}/${bpmPh.max}（期望 起/止）`);
  await planAct(`sr.querySelector('[data-act="dlg-ok"]').click()`);
  const bpmSaved = await evalJs(`(()=>{const sr=${PLAN_SR};const metas=[...sr.querySelectorAll('.lib-meta')].map(t=>t.textContent.trim());return {metas,has:metas.some(t=>t.indexOf('谱面')>=0),dlg:!!sr.querySelector('.dlg')};})()`);
  ok(bpmSaved.has && !bpmSaved.dlg, `BPM 两框都空保存后标记「谱面」并关闭弹窗（${bpmSaved.metas.join(' | ') || '无行'} / dlg=${bpmSaved.dlg}）`);
  // 返回栈：抽屉 + 条目弹窗叠放时，返回键逐层退（先关弹窗、再关抽屉），不掉到「退出应用」
  await planAct(`sr.querySelector('.lib-act.edit').click()`);
  const bkPre = await evalJs(`(()=>{const h=${PLAN_SR}.host;return {sheet:h.state.sheet,dlg:h.state.dialog?h.state.dialog.kind:null,layers:[...h._overlayOffs.keys()]};})()`);
  ok(!!bkPre.dlg && !!bkPre.sheet, `抽屉里打开条目弹窗（层级=${bkPre.layers.length}：${bkPre.layers.join('+')}）`);
  await evalJs(`window.dispatchEvent(new CustomEvent('gs-back-request'))`);
  await sleep(420);
  const bkA = await evalJs(`(()=>{const sr=${PLAN_SR};const h=sr.host;return {sheet:h.state.sheet,dlg:h.state.dialog?h.state.dialog.kind:null,layers:[...h._overlayOffs.keys()]};})()`);
  ok(!bkA.dlg && bkA.sheet, `返回键先关条目弹窗、内容库抽屉保留（dlg=${bkA.dlg} / sheet=${bkA.sheet} / 层级=${bkA.layers.join('+') || '空'}）`);
  await evalJs(`window.dispatchEvent(new CustomEvent('gs-back-request'))`);
  await sleep(420);
  const bkB = await evalJs(`(()=>{const sr=${PLAN_SR};const h=sr.host;return {sheet:h.state.sheet,home:!!sr.querySelector('.seg'),layers:[...h._overlayOffs.keys()]};})()`);
  ok(!bkB.sheet && bkB.home && bkB.layers.length === 0, `再按一次返回关掉抽屉、落回计划首页、层级清零（sheet=${bkB.sheet} / 层级=${bkB.layers.join('+') || '空'}）`);
  // 重开抽屉与条目弹窗，继续验证遮罩挡住库底部「新增内容」
  await planAct(`sr.querySelector('.lib-entry').click()`);
  await planAct(`sr.querySelector('.lib-act.edit').click()`);
  const footPt = await evalJs(`(()=>{const sr=${PLAN_SR};const b=sr.querySelector('.sheet-foot .btn');if(!b)return {missing:true};const r=b.getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)};})()`);
  let tapped = !footPt.missing;
  if (tapped) { try { await tapAt(footPt.x, footPt.y); } catch (e) { tapped = false; console.log('  SKIP  坐标点击不可用：' + String(e.message || e).slice(0, 80)); } }
  if (tapped) {
    const afterTap = await evalJs(`(()=>{const sr=${PLAN_SR};const d=sr.querySelector('.dlg');return {open:!!d,head:d?d.querySelector('.dlg-head').textContent.trim():null};})()`);
    ok(!afterTap.open || afterTap.head !== '新增条目', `点库底部「新增内容」位置被弹窗遮住（点后弹窗=${afterTap.open}${afterTap.head ? ' / ' + afterTap.head : ''}）`);
  }
  await planAct(`sr.querySelector('[data-act="back"]').click()`);
  await planAct(`sr.querySelector('[data-act="sheet-close"]').click()`);

  // 书架筛选条（M4 同批迁移）
  await clickTab('view-reader');
  const book = await evalJs(`(()=>{const sr=document.querySelector('guitar-sheet-reader').shadowRoot;const c=sr.querySelector('.tag-chip');if(!c)return {missing:true};const st=getComputedStyle(c);return {h:Math.round(c.getBoundingClientRect().height),radius:Math.round(parseFloat(st.borderRadius))};})()`);
  if (book.missing) console.log('  SKIP  书架暂无标签 chip');
  else ok(book.h === 32 && book.radius === 8, `书架筛选 chip ${book.h} 高、圆角 ${book.radius}（期望 32/8）`);
}

// ---------- 阶段 A：360x900 深/浅 × 五 Tab ----------
for (const theme of ['deep', 'light']) {
  console.log(`\n===== A 360x900 ${theme} × 五 Tab =====`);
  await freshLoad(360, 900, theme);
  const meta = await evalJs(`(()=>({theme:document.documentElement.dataset.theme,
    bg:getComputedStyle(document.documentElement).getPropertyValue('--bg0').trim(),
    pri:getComputedStyle(document.documentElement).getPropertyValue('--primary').trim()}))()`);
  ok(meta.theme === theme, `data-theme=${meta.theme}`);
  ok(meta.bg.toLowerCase() === BG[theme], `--bg0=${meta.bg}（期望 ${BG[theme]}）`);
  ok(meta.pri.toLowerCase() === PRI[theme], `--primary=${meta.pri}（期望 ${PRI[theme]}）`);

  for (const [target, name] of TABS) {
    await clickTab(target);
    const ov = await evalJs(`window.__uiReg.overflow()`);
    ok(ov.bad.length === 0, `[${name}] 无横向溢出（sw=${ov.sw}, vw=${ov.vw}${ov.bad.length ? '，' + ov.bad.join('；') : ''}）`);
    const nav = await evalJs(`window.__uiReg.navRects()`);
    const allVisible = nav.length === 5 && nav.every(n => n.vis && n.bottom <= 900 + 2 && n.top >= 0);
    ok(allVisible, `[${name}] 底栏 5 Tab 均在视口内（${nav.map(n => n.t.replace('view-', '') + ':' + n.bottom).join(' ')}）`);
  }

  // ---------- 弹层 1：乐谱排序下拉（UI-1） ----------
  console.log(`  -- 弹层：乐谱排序下拉 --`);
  await clickTab('view-reader');
  let sort0 = await evalJs(`(()=>{const b=window.__uiReg.dq('#sortBtn');return b?{disabled:b.disabled}:{missing:true};})()`);
  if (sort0.missing) {
    // 前面段落可能开过谱面，阅读器停在谱上时书架工具栏不可见 → 先退回书架再读一次
    const r = await readerToShelf();
    if (r === 'shelf') sort0 = await evalJs(`(()=>{const b=window.__uiReg.dq('#sortBtn');return b?{disabled:b.disabled}:{missing:true};})()`);
  }
  if (sort0.missing) { console.log('  SKIP  阅读器未回到书架态，跳过排序下拉断言'); }
  else if (sort0.disabled) { console.log('  SKIP  排序按钮处于 manageMode 禁用态'); }
  else {
    await evalJs(`window.__uiReg.dq('#sortBtn').click()`);
    await sleep(450);
    const open = await evalJs(`(()=>{const m=window.__uiReg.dq('#sortMenu');const b=window.__uiReg.dq('#sortBtn');return {hidden:m?m.hidden:null,vis:m?window.__uiReg.vis(m):false,exp:b?b.getAttribute('aria-expanded'):null};})()`);
    ok(open.hidden === false && open.vis && open.exp === 'true', `排序下拉打开（hidden=${open.hidden}, vis=${open.vis}, aria=${open.exp}）`);
    await evalJs(`window.__uiReg.dq('#sortBtn').click()`);
    await sleep(450);
    const close = await evalJs(`(()=>{const m=window.__uiReg.dq('#sortMenu');const b=window.__uiReg.dq('#sortBtn');return {hidden:m?m.hidden:null,exp:b?b.getAttribute('aria-expanded'):null};})()`);
    ok(close.hidden === true && close.exp === 'false', `排序下拉再点收回（hidden=${close.hidden}, aria=${close.exp}）`);
  }

  // ---------- 弹层 2：全局设置抽屉 + 外观胶囊（T4） ----------
  console.log(`  -- 弹层：全局设置抽屉 / 外观胶囊 --`);
  await waitSettingsReady();
  await evalJs(`document.getElementById('btnGlobalSettings').click()`);
  await sleep(650);
  const set = await evalJs(`(()=>{const host=document.querySelector('guitar-settings');const sr=host&&host.shadowRoot;const mask=sr&&sr.querySelector('.mask');const cs=sr?[...sr.querySelectorAll('[data-theme-pref]')]:[];const enabled=cs.filter(c=>!c.disabled);return {host:!!host,show:mask?mask.classList.contains('show'):false,vis:mask?window.__uiReg.vis(mask):false,n:cs.length,enabled:enabled.length,active:(cs.find(c=>c.classList.contains('active'))||{}).dataset?.themePref||null};})()`);
  ok(set.host && set.show && set.vis && set.n === 4 && set.enabled === 3 && set.active === theme,
    `设置抽屉打开、外观下拉 4 项（3 可选 + 1 置灰）且当前=${set.active}（show=${set.show}, n=${set.n}, enabled=${set.enabled}）`);
  // 外观下拉：触发值无框、无填充；选中项不以边框 / 填充标记，只留右侧对勾（U18）
  await evalJs(`(()=>{document.querySelector('guitar-settings').shadowRoot.getElementById('btnToggleAppearance').click();return 'ok';})()`);
  await sleep(420);
  const themeUi = await evalJs(`(()=>{const sr=document.querySelector('guitar-settings').shadowRoot;const sel=sr.querySelector('#btnToggleAppearance .theme-select');const menu=sr.getElementById('appearanceBody');const opts=[...sr.querySelectorAll('[data-theme-pref]')];const act=opts.find((o)=>o.classList.contains('active'))||null;const cs=act?getComputedStyle(act):null;const ck=act?act.querySelector('.theme-check'):null;const ckCs=ck?getComputedStyle(ck):null;const others=opts.filter((o)=>o!==act).map((o)=>{const s=getComputedStyle(o.querySelector('.theme-check'));return s.opacity;});return {selBorder:sel?getComputedStyle(sel).borderTopWidth:null,selBg:sel?getComputedStyle(sel).backgroundColor:null,menuHidden:menu?menu.hidden:null,actBorder:cs?cs.borderTopColor:null,actBg:cs?cs.backgroundColor:null,actWeight:act?getComputedStyle(act.querySelector('.theme-option-name')).fontWeight:null,ckOpacity:ckCs?ckCs.opacity:null,otherCk:others};})()`);
  ok(themeUi.selBorder === '0px' && themeUi.selBg === 'rgba(0, 0, 0, 0)',
    `外观触发值无框无底（border ${themeUi.selBorder}、bg ${themeUi.selBg}）`);
  ok(themeUi.menuHidden === false && themeUi.actBorder === 'rgba(0, 0, 0, 0)' && themeUi.actBg === 'rgba(0, 0, 0, 0)' && themeUi.actWeight === '400',
    `外观选中项无框无填充无字重差（border ${themeUi.actBorder}、bg ${themeUi.actBg}、weight ${themeUi.actWeight}）`);
  ok(themeUi.ckOpacity === '1' && (themeUi.otherCk || []).every((v) => v === '0'),
    `外观选中唯一标记是对勾（选中 opacity ${themeUi.ckOpacity}，未选 ${(themeUi.otherCk || []).join('/')}）`);
  await evalJs(`(()=>{document.querySelector('guitar-settings').shadowRoot.getElementById('btnToggleAppearance').click();return 'ok';})()`);
  await sleep(350);
  await evalJs(`document.querySelector('guitar-settings').close()`);
  await sleep(450);
  const setClosed = await evalJs(`(()=>{const m=document.querySelector('guitar-settings')?.shadowRoot?.querySelector('.mask');return m?m.classList.contains('show'):null;})()`);
  ok(setClosed === false, '设置抽屉关闭');

  // ---------- 弹层 3：调音器设置 + A4 校准卡（UI-5） ----------
  // metronome 组件内部也有同名 #settingsMask（shadow 作用域隔离），全局穿透 dq 会按
  // DOM 顺序先命中 metronome 的 mask；本段一律限定在 guitar-tuner 的 shadowRoot 内查询。
  console.log(`  -- 弹层：调音器设置 / A4 校准 --`);
  await clickTab('view-tuner');
  await evalJs(`(()=>{document.querySelector('guitar-tuner').shadowRoot.getElementById('openSettings').click();return 'ok';})()`);
  await sleep(700);
  const tun = await evalJs(`(()=>{const sr=document.querySelector('guitar-tuner').shadowRoot;const m=sr.getElementById('settingsMask');const a4=sr.querySelector('.a4-line');const val=sr.getElementById('a4SheetVal');const secs=[...sr.querySelectorAll('#settingsMain .sheet-section')].map(s=>(s.querySelector('.section-title')?.textContent||'').trim());return {found:!!m,hidden:m?m.hidden:null,show:m?m.classList.contains('show'):false,vis:m?window.__uiReg.vis(m):false,a4Line:!!a4,a4Val:val?val.textContent.trim():null,sections:secs};})()`);
  ok(tun.found && tun.hidden === false && tun.show && tun.vis, `调音器设置弹层打开（hidden=${tun.hidden}, show=${tun.show}, vis=${tun.vis}）`);
  const a4Ok = !!tun.a4Line && /^\d{3}$/.test(tun.a4Val || '') && (tun.sections || []).some(s => s.includes('A4') && s.includes('校准'));
  ok(a4Ok, `调音器设置含 A4 校准卡片（.a4-line，#a4SheetVal=${tun.a4Val}；sections：${(tun.sections || []).join(' / ')}）`);
  // 自定义调弦页：`.icon-btn::after` 热区必须落在按钮自身，不能盖住整页（曾因缺 position:relative 点哪都退回设置主页）
  await evalJs(`(()=>{document.querySelector('guitar-tuner').shadowRoot.getElementById('customEntry').click();return 'ok';})()`);
  await sleep(500);
  const custom = await evalJs(`(()=>{const sr=document.querySelector('guitar-tuner').shadowRoot;const ed=sr.getElementById('customEditor');const f=sr.querySelector('#customNotes .note-field-btn');const er=ed.getBoundingClientRect();const br=f.getBoundingClientRect();const hitField=sr.elementFromPoint(Math.round(br.left+br.width/2),Math.round(br.top+br.height/2));const hitBlank=sr.elementFromPoint(Math.round(er.left+er.width/2),Math.round(er.top+er.height*0.35));return {editorHidden:ed.hidden,btns:sr.getElementById('customNotes').querySelectorAll('.note-field-btn').length,hitField:!!hitField&&hitField.closest&&!!hitField.closest('.note-field-btn'),hitBlankBack:!!hitBlank&&!!hitBlank.closest&&!!hitBlank.closest('#customBack')};})()`);
  ok(custom.editorHidden === false && custom.btns === 6 && custom.hitField && !custom.hitBlankBack,
    `自定义调弦页可点（字段命中=${custom.hitField}，空白处未落到返回钮=${!custom.hitBlankBack}）`);
  // 音高选择弹层：打开瞬间整块设置面板不得位移（曾因 scrollIntoView 把祖先一起滚，面板上跳 125px 再回弹）
  await evalJs(`(()=>{const sr=document.querySelector('guitar-tuner').shadowRoot;const mask=sr.getElementById('settingsMask');window.__jumpBase=Math.round(mask.getBoundingClientRect().top);window.__jumpTops=[];const t0=performance.now();
  function tick(){window.__jumpTops.push(Math.round(mask.getBoundingClientRect().top));if(performance.now()-t0<700)requestAnimationFrame(tick);}
  requestAnimationFrame(tick);sr.querySelector('#customNotes .note-field-btn').click();return 'ok';})()`);
  await sleep(900);
  const jump = await evalJs(`(()=>{const sr=document.querySelector('guitar-tuner').shadowRoot;const uniq=[...new Set(window.__jumpTops||[])];return {base:window.__jumpBase,uniq,count:(window.__jumpTops||[]).length,pickerOpen:sr.getElementById('notePickerMask').classList.contains('show'),opts:sr.querySelectorAll('#notePickerList .note-option').length,editorHidden:sr.getElementById('customEditor').hidden};})()`);
  ok(jump.pickerOpen && jump.opts > 0 && jump.count > 5 && jump.uniq.length === 1 && jump.uniq[0] === jump.base,
    `音高弹层打开时设置面板无位移（base=${jump.base}px，采样 ${jump.count} 帧唯一值=${JSON.stringify(jump.uniq)}，选项 ${jump.opts} 个）`);
  await evalJs(`(()=>{document.querySelector('guitar-tuner').shadowRoot.getElementById('closeNotePicker').click();return 'ok';})()`);
  await sleep(400);
  await evalJs(`(()=>{document.querySelector('guitar-tuner').shadowRoot.getElementById('customBack').click();return 'ok';})()`);
  await sleep(400);
  const customBack = await evalJs(`(()=>{const sr=document.querySelector('guitar-tuner').shadowRoot;return {mainHidden:sr.getElementById('settingsMain').hidden,editorHidden:sr.getElementById('customEditor').hidden};})()`);
  ok(customBack.mainHidden === false && customBack.editorHidden === true, `返回键从自定义调弦退回设置主页（${JSON.stringify(customBack)}）`);

  await evalJs(`(()=>{document.querySelector('guitar-tuner').shadowRoot.getElementById('settingsDone').click();return 'ok';})()`);
  await sleep(650); // closeSettings 退场 220ms 后才把 hidden 置回 true
  const tunClosed = await evalJs(`(()=>{const sr=document.querySelector('guitar-tuner').shadowRoot;const m=sr.getElementById('settingsMask');return m?{hidden:m.hidden,show:m.classList.contains('show')}:null;})()`);
  ok(tunClosed && tunClosed.hidden === true && tunClosed.show === false, `调音器设置关闭（${JSON.stringify(tunClosed)}）`);

  // ---------- 计划板块专项 ----------
  await planSection(theme);
}

// ---------- 阶段 C：320x720 深/浅 × 五 Tab 边界 ----------
for (const theme of ['deep', 'light']) {
  console.log(`\n===== C 320x720 ${theme} × 五 Tab 边界 =====`);
  await freshLoad(320, 720, theme);
  for (const [target, name] of TABS) {
    await clickTab(target);
    const ov = await evalJs(`window.__uiReg.overflow()`);
    ok(ov.bad.length === 0, `[320/${name}] 无横向溢出（sw=${ov.sw}, vw=${ov.vw}${ov.bad.length ? '，' + ov.bad.join('；') : ''}）`);
    const nav = await evalJs(`window.__uiReg.navRects()`);
    const allVisible = nav.length === 5 && nav.every(n => n.vis && n.bottom <= 720 + 2 && n.top >= 0);
    ok(allVisible, `[320/${name}] 底栏 5 Tab 可见`);
  }
  // 计划板块在窄屏也要守「三 tab 都有内容库条 + 新建表单与计划卡同宽同缘」
  await clickTab('view-plan');
  await waitPlanReady();
  const nar = {};
  for (const k of ['mine', 'tpl', 'new']) {
    await planAct(`sr.querySelector('[data-act="seg"][data-seg="${k}"]').click()`);
    nar[k] = await evalJs(`(()=>{const sr=${PLAN_SR};const e=sr.querySelector('.lib-entry');const b=e?e.getBoundingClientRect():null;const th=b?Math.round(b.height):0;
      const fld=sr.querySelector('[data-field="new-name"]');const f=fld?fld.getBoundingClientRect():null;
      const rows=[...sr.querySelectorAll('.start-row')];const r=rows[0]?rows[0].getBoundingClientRect():null;
      const card=sr.querySelector('.row-card');const c=card?card.getBoundingClientRect():null;
      return {libW:b?Math.round(b.width):0,libL:b?Math.round(b.left):0,libH:th,tail:e?e.parentElement.lastElementChild===e:false,
        fldW:f?Math.round(f.width):0,fldL:f?Math.round(f.left):0,rowW:r?Math.round(r.width):0,srH:r?Math.round(r.height):0,
        cardW:c?Math.round(c.width):0,cardL:c?Math.round(c.left):0};})()`);
  }
  ok(['mine', 'tpl', 'new'].every((k) => nar[k].libH === 48 && nar[k].tail && nar[k].libW === nar.mine.libW && nar[k].libL === nar.mine.libL),
    `[320] 内容库条三 tab 同级同缘且为尾行（${['mine', 'tpl', 'new'].map((k) => nar[k].libW + '@' + nar[k].libL + '/h' + nar[k].libH).join(' · ')}）`);
  ok(nar.new.fldW === nar.new.rowW && nar.new.fldW === nar.tpl.cardW && nar.new.fldL === nar.tpl.cardL && nar.new.srH === 48,
    `[320] 新建表单与计划卡同宽同缘、入口行 48（${nar.new.fldW}@${nar.new.fldL} vs 卡 ${nar.tpl.cardW}@${nar.tpl.cardL}，行高 ${nar.new.srH}）`);
}

// ---------- 异常汇总 ----------
console.log('\n===== 运行时异常 =====');
if (errors.length === 0) console.log('  无未过滤的 JS 异常 / console.error');
else errors.slice(0, 25).forEach(e => console.log('  ' + e));

ws.close();
console.log(`\n==== REGRESS UI DONE, ${failures} failure(s), ${errors.length} runtime-error(s) ====`);
process.exit(failures || errors.length ? 1 : 0);
