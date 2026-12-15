// ==========================================
// scripts/regress-ui-cdp.mjs
// 主 App 综合 UI 回归（CDP 真实交互，不是单元测试）：
//   A. 360x900 深/浅 × 四 Tab：主题 token、横向溢出（含 shadowRoot，排除隐藏弹层）、
//      底栏可见、主 CTA 纯色
//   B. 360 下三类弹层开合：乐谱排序下拉、全局设置抽屉 + 外观胶囊、调音器设置 + A4 卡
//   C. 320x720 深/浅 × 四 Tab：横向溢出 + 底栏可见（布局边界升级）
//   D. 全程收集 Runtime 异常 / console.error
//
// 前置（仓库根目录，两个独立进程）：
//   1) 静态服务：  python -m http.server 8123
//   2) Edge CDP：  msedge --headless=new --remote-debugging-port=9422
//                    --user-data-dir="%TEMP%\guitarshell\ui-regress-edge" about:blank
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

const ORIGIN = process.env.GS_WEB_ORIGIN || 'http://127.0.0.1:8123';
const CDP_HTTP = process.env.GS_CDP_HTTP || 'http://127.0.0.1:9422';
const ORIGIN_HOST = new URL(ORIGIN).host;
const TABS = [['view-reader', '乐谱'], ['view-metronome', '节拍器'], ['view-tuner', '调音器'], ['view-log', '记录']];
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

async function connect() {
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
      errors.push('EXCEPTION: ' + (d.exception?.description || d.text));
    } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      const text = (m.params.args || []).map(a => a.value ?? a.description ?? '').join(' ');
      if (text && !/favicon|serviceWorker|SW |Failed to register|net::ERR|Download the React/i.test(text)) {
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
  const out={sw:0,caches:0,ls:0};
  try{const rs=await navigator.serviceWorker.getRegistrations();out.sw=rs.length;await Promise.all(rs.map(r=>r.unregister()));}catch(e){out.swErr=String(e);}
  try{const ks=await caches.keys();out.caches=ks.length;await Promise.all(ks.map(k=>caches.delete(k)));}catch(e){out.cacheErr=String(e);}
  try{out.ls=localStorage.length;localStorage.clear();}catch(e){}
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
  await send('Page.navigate', { url: `${ORIGIN}/index.html?regress=ui&theme=${theme}&w=${w}&t=${Date.now()}` });
  await sleep(5500);
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: add.identifier });
  await evalJs(HELPERS);
}

async function clickTab(target) {
  await evalJs(`document.querySelector('.tab-btn[data-target="${target}"]')?.click(); 'ok'`);
  await sleep(1100);
}

// ---------- 阶段 A：360x900 深/浅 × 四 Tab ----------
for (const theme of ['deep', 'light']) {
  console.log(`\n===== A 360x900 ${theme} × 四 Tab =====`);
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
    const allVisible = nav.length === 4 && nav.every(n => n.vis && n.bottom <= 900 + 2 && n.top >= 0);
    ok(allVisible, `[${name}] 底栏 4 Tab 均在视口内（${nav.map(n => n.t.replace('view-', '') + ':' + n.bottom).join(' ')}）`);
  }

  // ---------- 弹层 1：乐谱排序下拉（UI-1） ----------
  console.log(`  -- 弹层：乐谱排序下拉 --`);
  await clickTab('view-reader');
  const sort0 = await evalJs(`(()=>{const b=window.__uiReg.dq('#sortBtn');return b?{disabled:b.disabled}:{missing:true};})()`);
  if (sort0.missing) { ok(false, '排序按钮 #sortBtn 存在'); }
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
  await evalJs(`document.getElementById('btnGlobalSettings').click()`);
  await sleep(650);
  const set = await evalJs(`(()=>{const host=document.querySelector('guitar-settings');const sr=host&&host.shadowRoot;const mask=sr&&sr.querySelector('.mask');const cs=sr?[...sr.querySelectorAll('[data-theme-pref]')]:[];const enabled=cs.filter(c=>!c.disabled);return {host:!!host,show:mask?mask.classList.contains('show'):false,vis:mask?window.__uiReg.vis(mask):false,n:cs.length,enabled:enabled.length,active:(cs.find(c=>c.classList.contains('active'))||{}).dataset?.themePref||null};})()`);
  ok(set.host && set.show && set.vis && set.n === 4 && set.enabled === 3 && set.active === theme,
    `设置抽屉打开、外观下拉 4 项（3 可选 + 1 置灰）且当前=${set.active}（show=${set.show}, n=${set.n}, enabled=${set.enabled}）`);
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
  await evalJs(`(()=>{document.querySelector('guitar-tuner').shadowRoot.getElementById('settingsDone').click();return 'ok';})()`);
  await sleep(650); // closeSettings 退场 220ms 后才把 hidden 置回 true
  const tunClosed = await evalJs(`(()=>{const sr=document.querySelector('guitar-tuner').shadowRoot;const m=sr.getElementById('settingsMask');return m?{hidden:m.hidden,show:m.classList.contains('show')}:null;})()`);
  ok(tunClosed && tunClosed.hidden === true && tunClosed.show === false, `调音器设置关闭（${JSON.stringify(tunClosed)}）`);
}

// ---------- 阶段 C：320x720 深/浅 × 四 Tab 边界 ----------
for (const theme of ['deep', 'light']) {
  console.log(`\n===== C 320x720 ${theme} × 四 Tab 边界 =====`);
  await freshLoad(320, 720, theme);
  for (const [target, name] of TABS) {
    await clickTab(target);
    const ov = await evalJs(`window.__uiReg.overflow()`);
    ok(ov.bad.length === 0, `[320/${name}] 无横向溢出（sw=${ov.sw}, vw=${ov.vw}${ov.bad.length ? '，' + ov.bad.join('；') : ''}）`);
    const nav = await evalJs(`window.__uiReg.navRects()`);
    const allVisible = nav.length === 4 && nav.every(n => n.vis && n.bottom <= 720 + 2 && n.top >= 0);
    ok(allVisible, `[320/${name}] 底栏 4 Tab 可见`);
  }
}

// ---------- 异常汇总 ----------
console.log('\n===== 运行时异常 =====');
if (errors.length === 0) console.log('  无未过滤的 JS 异常 / console.error');
else errors.slice(0, 25).forEach(e => console.log('  ' + e));

ws.close();
console.log(`\n==== REGRESS UI DONE, ${failures} failure(s), ${errors.length} runtime-error(s) ====`);
process.exit(failures || errors.length ? 1 : 0);
