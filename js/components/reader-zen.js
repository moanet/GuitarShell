// ==========================================
// js/components/reader-zen.js
// zen（R7 Step 2c：从 initLogic 闭包整体外移）
// 逻辑原样搬迁，this. 改 R.；组件只创建模块。
// ==========================================

import { wakeLock } from '../services/app/wakelock.js';
import { detectScoreFormat, formatDisplay, formatIcon, isPdfBlob, SCORE_FORMAT, isGpLiteScore, isGpScore, gpLiteFormat, fileExtension, textFormatLabel } from '../services/score/score-format.js';

export function createReaderZen(ctx) {
  const { reader: R,
    miniMetronome,
    zoomControls,
    zenLock,
    zenPanel,
    zenUnlock,
    showToast,
    btnMore,
    setReaderMoreOpen,
    trackLayer,
    untrackLayer,
    btnZenLock,
    viewer,
    top,
    applyScale,
    closeReader
  } = ctx;
  const $ = (id) => R.shadowRoot.getElementById(id);

  // 沉浸式虚化状态机：谱面交互 → 虚化；鼠标移入控件 → 实体化（无自动恢复定时器）
  const setMmFaded = (faded) => {
    if (faded) miniMetronome.classList.add('faded');
    else miniMetronome.classList.remove('faded');
  };
  const setZoomFaded = (faded) => {
    if (faded) zoomControls.classList.add('faded');
    else zoomControls.classList.remove('faded');
  };
  const fadeReaderChrome = () => {
    if (!miniMetronome.classList.contains('faded')) setMmFaded(true);
    if (!zoomControls.classList.contains('faded')) setZoomFaded(true);
  };

  // 禅定模式：透明阅读锁；轻点浮出解锁条，连续长按 1 秒解锁
  const ZEN_HOLD_MS = 1000;
  const revealZenControls = () => {
    if (!R.zenLocked) return;
    zenLock.classList.add('revealed');
    zenPanel.setAttribute('aria-hidden', 'false');
  };
  const hideZenControls = () => {
    zenLock.classList.remove('revealed');
    zenPanel.setAttribute('aria-hidden', 'true');
  };
  const cancelZenHold = () => {
    clearTimeout(R.zenHoldTimer);
    R.zenHoldTimer = null;
    R.zenHoldSource = '';
    zenUnlock.classList.remove('holding');
  };
  const startZenHold = (source, showProgress) => {
    if (!R.zenLocked) return;
    clearTimeout(R.zenHoldTimer);
    R.zenHoldSource = source;
    if (showProgress) {
      zenUnlock.classList.remove('holding');
      // 强制重排，保证每次按下进度条都从 0 开始
      void zenUnlock.offsetWidth;
      zenUnlock.classList.add('holding');
    }
    R.zenHoldTimer = setTimeout(() => {
      if (!R.zenLocked) return;
      R.setZenLock(false);
      showToast('已解锁');
    }, ZEN_HOLD_MS);
  };

  R.setZenLock = (on) => {
    const next = !!on;
    if (R.zenLocked === next) return;
    R.zenLocked = next;
    cancelZenHold();
    hideZenControls();
    R.classList.toggle('zen-active', next);
    zenLock.classList.toggle('show', next);
    btnMore.disabled = next;
    if (next) setReaderMoreOpen(false);
    if (next) {
      trackLayer('zen-lock', () => {}, { blocksNavigation: true });
      wakeLock.acquire('reader');
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    } else {
      untrackLayer('zen-lock');
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    }
  };

  btnZenLock.onclick = (e) => {
    e.stopPropagation();
    R.setZenLock(true);
  };

  // 轻点谱面才浮出解锁条；拖动 / 双指缩放不触发
  viewer.addEventListener('pointerdown', (e) => {
    if (!R.zenLocked) { R.zenTapStart = null; return; }
    if (!e.isPrimary || zenPanel.contains(e.target)) { R.zenTapStart = null; return; }
    R.zenTapStart = { x: e.clientX, y: e.clientY, at: Date.now() };
  }, { passive: true });
  viewer.addEventListener('pointerup', (e) => {
    if (!R.zenLocked) return;
    const tap = R.zenTapStart;
    R.zenTapStart = null;
    if (!tap || !e.isPrimary || zenPanel.contains(e.target)) return;
    if (Date.now() - tap.at > 650) return;
    if (Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 10) return;
    revealZenControls();
  }, { passive: true });
  viewer.addEventListener('pointercancel', () => { R.zenTapStart = null; }, { passive: true });

  zenUnlock.addEventListener('pointerdown', (e) => {
    if (!R.zenLocked) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!e.isPrimary) return;
    e.preventDefault();
    e.stopPropagation();
    revealZenControls();
    startZenHold('pointer', true);
  });
  zenUnlock.addEventListener('pointerup', cancelZenHold);
  zenUnlock.addEventListener('pointercancel', cancelZenHold);
  zenUnlock.addEventListener('pointerleave', cancelZenHold);
  zenUnlock.addEventListener('contextmenu', (e) => e.preventDefault());

  R.cancelZenKeyHold = () => {
    if (R.zenHoldSource === 'key') cancelZenHold();
  };
  window.addEventListener('blur', R.cancelZenKeyHold);

  // 仅单页 PDF / 单张图片在全屏时需要垂直居中；文本谱由自身版式控制
  R.updateSinglePageFullscreen = () => {
    const single = R.fullscreen
      && R.totalPages === 1
      && R.currentFormat
      && R.currentFormat !== SCORE_FORMAT.TEXT;
    R.classList.toggle('single-page-fullscreen', !!single);
  };

  // 应用内全屏：只覆盖 GuitarShell 自己的标题栏与 Tab，保留 Android 状态栏。
  // 不接原生 fullscreen API，也不注册第二层返回，Android 返回直接回书架。
  R.setReaderFullscreen = (on) => {
    const next = !!on;
    if (R.fullscreen === next) {
      if (!next) R.classList.remove('single-page-fullscreen');
      return;
    }
    R.fullscreen = next;
    R.classList.toggle('reader-fullscreen', next);
    // 底栏在阅读全屏时整条收起（不占位），返回书架自动恢复
    document.body.classList.toggle('reader-immersive', next);
    R.updateSinglePageFullscreen();
    setMmFaded(false);
    setZoomFaded(false);
  };

  // 桌面键盘：只在阅读页、无弹窗、未聚焦输入框时接管
  const isReaderModalOpen = () => !!R.shadowRoot.querySelector(
    '.modal-mask.show, #bookmarkMask.show, #actionSheetMask.show'
  );

  R.handleReaderKeydown = (e) => {
    if (!R.classList.contains('reading')) return;

    const target = e.composedPath ? e.composedPath()[0] : e.target;
    const tag = target && target.tagName ? target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || (target && target.isContentEditable)) return;

    const key = e.key;
    const lower = key.length === 1 ? key.toLowerCase() : key;

    if (R.zenLocked) {
      // 锁定期间只允许长按 L 解锁；Esc 先退出禅定，其余翻页 / 缩放不执行
      if (key === 'Escape' && !e.repeat) {
        R.setZenLock(false);
        showToast('已解锁');
      } else if (lower === 'l' && !e.repeat) {
        revealZenControls();
        startZenHold('key', true);
      }
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    if (isReaderModalOpen()) return;

    const pageStep = Math.max(120, Math.round(viewer.clientHeight * 0.86));
    let handled = true;

    if (key === 'PageDown') viewer.scrollBy({ top: pageStep, behavior: 'smooth' });
    else if (key === 'PageUp') viewer.scrollBy({ top: -pageStep, behavior: 'smooth' });
    else if (key === 'ArrowDown') viewer.scrollBy({ top: 80, behavior: 'smooth' });
    else if (key === 'ArrowUp') viewer.scrollBy({ top: -80, behavior: 'smooth' });
    else if (key === 'Home') viewer.scrollTo({ top: 0, behavior: 'smooth' });
    else if (key === 'End') viewer.scrollTo({ top: viewer.scrollHeight, behavior: 'smooth' });
    else if (key === '+' || key === '=') {
      R.scale = Math.min(6, R.scale + 0.25);
      applyScale();
      setZoomFaded(false);
    } else if (key === '-') {
      R.scale = Math.max(1, R.scale - 0.25);
      applyScale();
      setZoomFaded(false);
    } else if (lower === 'l' && !e.repeat) {
      R.setZenLock(true);
      startZenHold('key', false);
    } else if (key === ' ' && !e.repeat) {
      if (e.target && e.target.tagName && e.target.tagName.toLowerCase() === 'button') return;
      const mmPlay = $('mmPlay');
      if (mmPlay) mmPlay.click();
    } else if (key === 'Escape' && !e.repeat) {
      closeReader();
    } else {
      handled = false;
    }

    if (handled) {
      e.preventDefault();
      e.stopPropagation();
    }
  };
  R.handleReaderKeyup = (e) => {
    if (!R.classList.contains('reading')) return;
    if (!e.key || e.key.toLowerCase() !== 'l') return;
    if (R.zenHoldSource === 'key') cancelZenHold();
    if (R.zenLocked) {
      e.preventDefault();
      e.stopPropagation();
    }
  };
  window.addEventListener('keydown', R.handleReaderKeydown);
  window.addEventListener('keyup', R.handleReaderKeyup);

  // 鼠标在谱面上移动即虚化（只在状态不同时写 DOM，避免每帧重排）
  viewer.addEventListener('pointermove', () => {
    fadeReaderChrome();
  }, { passive: true });

  // 鼠标移到控件上 / 手指按在控件上 → 立刻实体化
  miniMetronome.addEventListener('pointerenter', () => setMmFaded(false));
  miniMetronome.addEventListener('pointerdown', () => setMmFaded(false));
  miniMetronome.addEventListener('touchstart', () => setMmFaded(false), { passive: true });
  zoomControls.addEventListener('pointerenter', () => setZoomFaded(false));
  zoomControls.addEventListener('pointerdown', () => setZoomFaded(false));
  zoomControls.addEventListener('touchstart', () => setZoomFaded(false), { passive: true });

  viewer.addEventListener('wheel', (e) => {
    if (R.zenLocked) { e.preventDefault(); return; }
    fadeReaderChrome(); // 滚动谱面时虚化
    if (miniMetronome.classList.contains('advanced')) miniMetronome.classList.remove('advanced');
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); const delta = e.deltaY > 0 ? -0.15 : 0.15; R.scale = Math.max(1, Math.min(6, R.scale + delta)); applyScale(); }
  }, { passive: false });
  
  viewer.addEventListener('pointerdown', (e) => {
    if (R.zenLocked) { R.isDragging = false; return; }
    fadeReaderChrome(); // 触摸/拖拽谱面时虚化
    if (miniMetronome.classList.contains('advanced')) miniMetronome.classList.remove('advanced');
    if (e.target.closest('.zoom-controls') || e.target.closest('.toolbar') || e.target.closest('.mini-metronome') || e.target.closest('.nav-zone')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    R.isDragging = true; R.startX = e.clientX; R.startY = e.clientY; R.scrollLeftStart = viewer.scrollLeft; R.scrollTopStart = viewer.scrollTop; viewer.style.cursor = 'grabbing';
  });

  // 触屏按下谱面同样虚化；两指捏合缩放由 touchmove 接管
  let pinchState = null;
  const pinchDistance = (touches) => {
    const a = touches[0], b = touches[1];
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  };
  viewer.addEventListener('touchstart', (e) => {
    if (R.zenLocked) return;
    fadeReaderChrome();
    if (e.touches.length === 2) {
      R.isDragging = false;
      const t1 = e.touches[0], t2 = e.touches[1];
      const rect = viewer.getBoundingClientRect();
      const midX = (t1.clientX + t2.clientX) / 2;
      const midY = (t1.clientY + t2.clientY) / 2;
      pinchState = {
        startDistance: Math.max(1, pinchDistance(e.touches)),
        startScale: R.scale,
        anchorX: (midX - rect.left) + viewer.scrollLeft,
        anchorY: (midY - rect.top) + viewer.scrollTop
      };
    }
  }, { passive: false });

  viewer.addEventListener('touchmove', (e) => {
    if (R.zenLocked) { e.preventDefault(); return; }
    if (!pinchState || e.touches.length !== 2) return;
    e.preventDefault();
    const t1 = e.touches[0], t2 = e.touches[1];
    const nextScale = Math.max(1, Math.min(6,
      pinchState.startScale * (pinchDistance(e.touches) / pinchState.startDistance)));
    if (Math.abs(nextScale - R.scale) < 0.001) return;

    R.scale = nextScale;
    applyScale();

    // 保持双指中点下的谱面内容不跳动
    const rect = viewer.getBoundingClientRect();
    const midX = (t1.clientX + t2.clientX) / 2;
    const midY = (t1.clientY + t2.clientY) / 2;
    const ratio = nextScale / pinchState.startScale;
    viewer.scrollLeft = pinchState.anchorX * ratio - (midX - rect.left);
    viewer.scrollTop = pinchState.anchorY * ratio - (midY - rect.top);
  }, { passive: false });

  const endPinch = (e) => {
    if (!e.touches || e.touches.length < 2) pinchState = null;
  };
  viewer.addEventListener('touchend', endPinch, { passive: true });
  viewer.addEventListener('touchcancel', () => { pinchState = null; }, { passive: true });

  viewer.addEventListener('pointermove', (e) => { if (R.zenLocked || !R.isDragging) return; e.preventDefault(); viewer.scrollLeft = R.scrollLeftStart - (e.clientX - R.startX); viewer.scrollTop = R.scrollTopStart - (e.clientY - R.startY); });
  const onPointerUp = () => { R.isDragging = false; viewer.style.cursor = 'grab'; };
  viewer.addEventListener('pointerup', onPointerUp); viewer.addEventListener('pointercancel', onPointerUp);
  $('zoomIn').onclick = () => { R.scale = Math.min(6, R.scale * 1.25); applyScale(); };
  $('zoomOut').onclick = () => { R.scale = Math.max(1, R.scale / 1.25); applyScale(); };


  return {};
}
