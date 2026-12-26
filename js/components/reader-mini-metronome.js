// ==========================================
// js/components/reader-mini-metronome.js
// 迷你节拍器（R7 Step 2c：从 initLogic 闭包整体外移）
// 逻辑原样搬迁，this. 改 R.；组件只创建模块。
// ==========================================

import { audioEngine } from '../services/audio/audio.js';
import { themeColor, onThemeChange, drawDialArc } from '../services/app/theme.js';
import { registerLayer, bindBackdrop } from '../services/ui/ui-layer.js';
import { icon } from '../services/ui/icons.js';

export function createReaderMiniMetronome(ctx) {
  const { reader: R,
    miniMetronome,
    untrackLayer,
    trackLayer
  } = ctx;
  const $ = (id) => R.shadowRoot.getElementById(id);

  const mmPlay = $('mmPlay'), mmBpmDisplay = $('mmBpmDisplay'), mmKnobCanvas = $('mmKnobCanvas'), mmKnobWrap = $('mmKnobWrap');
  const mmMinus = $('mmMinus'), mmPlus = $('mmPlus');
  const mmTimeSig = $('mmTimeSig'), mmTimeSigMenu = $('mmTimeSigMenu'), mmTsScrim = $('mmTsScrim');
  R.mmKnob.ctx = mmKnobCanvas.getContext('2d');

  const initMmKnob = () => {
    const size = 120, dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    mmKnobCanvas.width = size * dpr; mmKnobCanvas.height = size * dpr;
    mmKnobCanvas.style.width = size + 'px'; mmKnobCanvas.style.height = size + 'px';
    R.mmKnob.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    R.mmKnob.size = size; R.mmKnob.cx = size / 2; R.mmKnob.cy = size / 2; R.mmKnob.r = size / 2 - 16;
    drawMmKnob();
  };
  R.drawMmKnob = () => {
    const ctx = R.mmKnob.ctx; if (!ctx || R.mmKnob.size < 10) return;
    const { cx, cy, r } = R.mmKnob; ctx.clearRect(0, 0, R.mmKnob.size, R.mmKnob.size);
    const MIN_BPM = 30, MAX_BPM = 250, START_ANG = 0.75 * Math.PI, SWEEP_ANG = 1.5 * Math.PI;
    const lineW = Math.max(8, r * 0.15), t = (R.mmBpm - MIN_BPM) / (MAX_BPM - MIN_BPM), curA = START_ANG + t * SWEEP_ANG;
    const handleColor = themeColor('--heading', '#f3e8d6');
    ctx.beginPath(); ctx.arc(cx, cy, r, START_ANG, START_ANG + SWEEP_ANG); ctx.strokeStyle = themeColor('--line', '#2c2622'); ctx.lineWidth = lineW; ctx.lineCap = 'round'; ctx.stroke();
    // 2d：对角线渐变改沿弧分段插值（方案 A），与主节拍器共用 drawDialArc / --dial-grad-* token
    const dialArc = drawDialArc(ctx, { cx, cy, r, startAngle: START_ANG, endAngle: curA, lineWidth: lineW });
    const hx = cx + Math.cos(curA) * r, hy = cy + Math.sin(curA) * r;
    // 迷你手柄保留 --heading 填充，描边对齐弧端 --dial-grad-2（小尺寸不加光晕，保持简洁）
    ctx.beginPath(); ctx.arc(hx, hy, Math.max(5, lineW * 0.8), 0, Math.PI * 2); ctx.fillStyle = handleColor; ctx.fill(); ctx.strokeStyle = dialArc.endColor; ctx.lineWidth = 2; ctx.stroke();
  };
  const drawMmKnob = R.drawMmKnob; 
  const updateMmBpm = (v, isSync) => {
    R.mmBpm = Math.round(v); if (R.mmBpm < 30) R.mmBpm = 30; if (R.mmBpm > 250) R.mmBpm = 250;
    mmBpmDisplay.textContent = R.mmBpm; drawMmKnob();
    // 正在响就同步变速（引擎会把下一个拍点提前）
    if (R.mmHandle) R.mmHandle.setBpm(R.mmBpm);
    if (!isSync) window.dispatchEvent(new CustomEvent('bpm-changed', { detail: { bpm: R.mmBpm } }));
  };
  const pointerToMmBpm = (e) => {
    const rect = mmKnobCanvas.getBoundingClientRect(), x = e.clientX - rect.left - R.mmKnob.cx, y = e.clientY - rect.top - R.mmKnob.cy;
    let deg = Math.atan2(y, x) * 180 / Math.PI; if (deg < 0) deg += 360; if (deg < 45) deg += 360; if (deg < 135) deg = (deg < 90) ? 405 : 135;
    const t = (deg - 135) / 270; return 30 + t * (250 - 30);
  };
  mmKnobWrap.addEventListener('pointerdown', (e) => { e.preventDefault(); R.mmKnob.dragging = true; mmKnobWrap.setPointerCapture(e.pointerId); updateMmBpm(pointerToMmBpm(e), false); });
  mmKnobWrap.addEventListener('pointermove', (e) => { if (!R.mmKnob.dragging) return; e.preventDefault(); updateMmBpm(pointerToMmBpm(e), false); });
  const onMmKnobUp = (e) => { if (!R.mmKnob.dragging) return; R.mmKnob.dragging = false; try { mmKnobWrap.releasePointerCapture(e.pointerId); } catch(err){} };
  mmKnobWrap.addEventListener('pointerup', onMmKnobUp); mmKnobWrap.addEventListener('pointercancel', onMmKnobUp);
  mmBpmDisplay.onclick = () => {
    const willOpen = !miniMetronome.classList.contains('advanced');
    miniMetronome.classList.toggle('advanced');
    if (willOpen) { initMmKnob(); }
    else if (R.closeMmTsMenu) { R.closeMmTsMenu(); } // 收起高级区时连带关闭拍号弹层，避免 host 直属弹层悬空
  };
  R.setMiniPlayUI = (playing) => {
    const btn = R.shadowRoot.getElementById('mmPlay');
    if (btn) { btn.innerHTML = icon(playing ? 'pause' : 'play', 16); btn.classList.toggle('playing', playing); }
  };

  R.stopMiniMetronome = () => {
    R.mmPlaying = false;
    if (R.mmHandle) { const h = R.mmHandle; R.mmHandle = null; h.stop('user'); }
    R.setMiniPlayUI(false);
    // 停止 / 切走 / 返回书架时顺带收起拍号弹层，避免 host 直属弹层残留
    if (R.closeMmTsMenu) R.closeMmTsMenu();
  };
  // 主节拍器的音色 / 拍号重音存在 localStorage；mini 启动时对齐，避免「两套风格」
  const readMetronomeSettings = () => {
    try {
      const s = JSON.parse(localStorage.getItem('guitar_metronome_settings') || '{}');
      const tsNum = Math.max(1, Math.min(32, parseInt(s.tsNum, 10) || 4));
      const tsDen = Math.max(1, Math.min(64, parseInt(s.tsDen, 10) || 4));
      const accents = new Array(tsNum).fill('beat');
      if (Array.isArray(s.accents) && s.accents.length === tsNum) {
        s.accents.forEach((a, i) => { if (['accent', 'sub', 'beat', 'mute'].includes(a)) accents[i] = a; });
      } else {
        accents[0] = 'accent';
      }
      return { timbre: s.timbre || 'sine', accents, swing: s.swingEnabled === true ? (Number(s.swing) || 0) : 0, tsNum, tsDen };
    } catch (err) {
      return { timbre: 'sine', accents: ['accent', 'beat', 'beat', 'beat'], tsNum: 4, tsDen: 4 };
    }
  };

  // ===== T1：mini 快速拍号（改的是全局主节拍器拍号，不做 mini 独立状态）=====
  const mmTsOptions = Array.from(mmTimeSigMenu.querySelectorAll('.mm-ts-opt'));
  const renderMmTimeSig = () => {
    const num = R.mmTsNum || 4, den = R.mmTsDen || 4;
    if (mmTimeSig) mmTimeSig.textContent = `${num}/${den}`;
    mmTsOptions.forEach((opt) => {
      const on = opt.dataset.ts === `${num}/${den}`;
      opt.classList.toggle('active', on);
      opt.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  };
  R.renderMmTimeSig = renderMmTimeSig;

  const closeMmTsMenu = () => {
    mmTimeSigMenu.hidden = true;
    mmTsScrim.hidden = true;
    mmTimeSig.setAttribute('aria-expanded', 'false');
    untrackLayer('reader-mm-ts');
  };
  R.closeMmTsMenu = closeMmTsMenu;

  const openMmTsMenu = () => {
    if (R.manageMode) return;
    mmTimeSigMenu.hidden = false;
    mmTsScrim.hidden = false;
    mmTimeSig.setAttribute('aria-expanded', 'true');
    // 菜单挂 :host 直属，按按钮视口位置换算到 host 内坐标向上弹出；右边界兜底不溢出
    const hostRect = R.getBoundingClientRect();
    const btnRect = mmTimeSig.getBoundingClientRect();
    const menuW = mmTimeSigMenu.offsetWidth || 132;
    let left = btnRect.left - hostRect.left;
    if (left + menuW > hostRect.width - 8) left = Math.max(8, hostRect.width - menuW - 8);
    mmTimeSigMenu.style.left = `${Math.round(left)}px`;
    mmTimeSigMenu.style.bottom = `${Math.round(hostRect.bottom - btnRect.top + 8)}px`;
    trackLayer('reader-mm-ts', closeMmTsMenu, { blocksNavigation: false });
  };

  const applyMiniTimeSig = (rawNum, rawDen) => {
    const num = Math.min(32, Math.max(1, Math.round(rawNum) || 4));
    const den = Math.min(64, Math.max(1, Math.round(rawDen) || 4));
    // 1) 读-改-写全局设置，保留 bpm/timbre/swing 等其余字段
    let settings = {};
    try { settings = JSON.parse(localStorage.getItem('guitar_metronome_settings') || '{}') || {}; } catch (err) { settings = {}; }
    const oldAccents = Array.isArray(settings.accents) ? settings.accents : [];
    const accents = new Array(num).fill('beat');
    for (let i = 0; i < num; i++) {
      if (['accent', 'sub', 'beat', 'mute'].includes(oldAccents[i])) accents[i] = oldAccents[i];
    }
    if (!accents.includes('accent')) accents[0] = 'accent';
    settings.tsNum = num;
    settings.tsDen = den;
    settings.accents = accents;
    try { localStorage.setItem('guitar_metronome_settings', JSON.stringify(settings)); } catch (err) {}
    // 2) 通知主节拍器反向同步（source=mini；主节拍器外部路径不回广播，避免循环）
    window.dispatchEvent(new CustomEvent('metronome-settings', {
      detail: { source: 'mini', tsNum: num, tsDen: den, accents, timbre: settings.timbre || 'sine', swing: settings.swingEnabled === true ? (Number(settings.swing) || 0) : 0 }
    }));
    // 3) mini 自身：播放中热更新重音（引擎支持变长），并刷新按钮 / 勾选
    R.mmTsNum = num;
    R.mmTsDen = den;
    if (R.mmHandle) R.mmHandle.setAccents(accents);
    renderMmTimeSig();
  };

  mmTimeSig.onclick = (e) => {
    e.stopPropagation();
    if (mmTimeSigMenu.hidden) openMmTsMenu(); else closeMmTsMenu();
  };
  bindBackdrop(mmTsScrim, closeMmTsMenu);
  mmTimeSigMenu.onclick = (e) => {
    const opt = e.target.closest('.mm-ts-opt');
    if (!opt) return;
    const parts = opt.dataset.ts.split('/');
    applyMiniTimeSig(Number(parts[0]), Number(parts[1]));
    closeMmTsMenu();
  };
  // 初始化：以全局设置当前拍号为准渲染按钮与勾选（主节拍器可能已改过拍号）
  (() => {
    const cur = readMetronomeSettings();
    R.mmTsNum = cur.tsNum;
    R.mmTsDen = cur.tsDen;
    renderMmTimeSig();
  })();

  const startMiniMetronome = () => {
    const { timbre, accents, swing } = readMetronomeSettings();
    // 引擎内互斥会让主节拍器自动停下（无需再广播事件）
    R.mmHandle = audioEngine.startMetronome({
      bpm: R.mmBpm,
      slots: [1],
      // 与主节拍器同一套重音：逐拍与主节拍器设置一致（含次重音 / 静音 / Swing）
      accents,
      timbre,
      swing,
      // 被主节拍器抢占时把按钮复位，避免显示「■」但其实已经停了
      onStop: () => {
        if (!R.mmPlaying) return;
        R.mmPlaying = false;
        R.mmHandle = null;
        R.setMiniPlayUI(false);
      }
    });
    R.mmPlaying = true;
    R.setMiniPlayUI(true);
  };

  // 修复：mini 节拍器开始/停止按钮（此前完全没有绑定事件，点「」无任何反应）
  mmPlay.onclick = (e) => {
    e.stopPropagation();
    if (R.mmPlaying) R.stopMiniMetronome();
    else startMiniMetronome();
  };

  // mini 节拍器的步进按钮：与主节拍器一致，每次 ±1 BPM；播放中实时变速
  const nudgeMmBpm = (delta) => (e) => {
    e.stopPropagation();
    updateMmBpm(R.mmBpm + delta, false);
  };
  mmMinus.onclick = nudgeMmBpm(-1);
  mmPlus.onclick = nudgeMmBpm(1);

  // 左右翻页逻辑：切换前先保存当前进度，切换后直接回到目标谱的上次位置

  return {};
}
