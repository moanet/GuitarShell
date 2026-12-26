// ==========================================
// js/components/metronome-prebeat.js
// 预节拍选择器（R7 Step 3a：从 initLogic 闭包整体外移）
// 逻辑原样搬迁，this. 改 R.；元素仍按 id 现查，绑定随代码一起搬。
// ==========================================

import { registerLayer, bindBackdrop } from '../services/ui/ui-layer.js';
import { icon } from '../services/ui/icons.js';

export function createMetronomePrebeat(ctx) {
  const { reader: R,
    PREBEAT_OPTIONS, prebeatPickerMask, prebeatPickerSheet, prebeatPickerList,
    followAudioPrebeat, followAudioPrebeatMode,
    updateFollowAudioUI, saveSettings, showToast
  } = ctx;

// 预节拍选择器：trigger 点击开 sheet，选项选中即写状态 / 刷新 / 保存 / 提示（②专项，复用 tuner note-picker 范式）
const closePrebeatPicker = () => {
  if (R._prebeatPickerLayerOff) {
    R._prebeatPickerLayerOff();
    R._prebeatPickerLayerOff = null;
  }
  if (R._prebeatPickerEscHandler) {
    document.removeEventListener('keydown', R._prebeatPickerEscHandler);
    R._prebeatPickerEscHandler = null;
  }
  const field = R._prebeatPickerField;
  R._prebeatPickerOpen = false;
  R._prebeatPickerField = null;
  if (prebeatPickerMask) {
    prebeatPickerMask.classList.remove('show');
    prebeatPickerMask.setAttribute('aria-hidden', 'true');
    setTimeout(() => {
      if (!prebeatPickerMask.classList.contains('show')) prebeatPickerMask.hidden = true;
    }, 220);
  }
  if (followAudioPrebeat) followAudioPrebeat.setAttribute('aria-expanded', 'false');
  if (followAudioPrebeatMode) followAudioPrebeatMode.setAttribute('aria-expanded', 'false');
  // 焦点归还触发按钮
  if (field === 'bars' && followAudioPrebeat) followAudioPrebeat.focus({ preventScroll: true });
  else if (field === 'mode' && followAudioPrebeatMode) followAudioPrebeatMode.focus({ preventScroll: true });
};
const applyPrebeat = (field, value) => {
  const cfg = PREBEAT_OPTIONS[field];
  if (!cfg) return;
  cfg.apply(value);
  updateFollowAudioUI();
  saveSettings();
  if (R.isRunning && R.followAudio.buffer) {
    showToast(field === 'bars' ? '预节拍将在下次开始生效' : '预节拍模式将在下次开始生效');
  }
};
const renderPrebeatOptions = (field) => {
  const cfg = PREBEAT_OPTIONS[field];
  if (!cfg || !prebeatPickerList) return;
  prebeatPickerList.innerHTML = '';
  const current = cfg.current();
  for (const opt of cfg.options) {
    const active = opt.value === current;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'prebeat-option' + (active ? ' active' : '');
    btn.setAttribute('role', 'option');
    btn.setAttribute('aria-selected', String(active));
    btn.innerHTML =
      `<span class="prebeat-option-label">${opt.label}</span>` +
      `<span class="prebeat-option-check${active ? '' : ' is-placeholder'}" aria-hidden="true">${icon('check', 16)}</span>`;
    btn.addEventListener('click', () => {
      applyPrebeat(field, opt.value);
      closePrebeatPicker();
    });
    prebeatPickerList.appendChild(btn);
  }
};
// 下拉卡片锚定当前 trigger：与 trigger 等宽、贴其下方 6px；下方空间不足时向上展开；水平 clamp 不越界
const positionPrebeatSheet = (field) => {
  if (!prebeatPickerMask || !prebeatPickerSheet) return;
  const trigger = field === 'bars' ? followAudioPrebeat : followAudioPrebeatMode;
  if (!trigger) return;
  const maskRect = prebeatPickerMask.getBoundingClientRect();
  const tRect = trigger.getBoundingClientRect();
  // 先按 trigger 等宽设好，再强制布局测实际宽高（max-width / border 可能修正宽度）
  prebeatPickerSheet.style.width = `${tRect.width}px`;
  const sheetW = prebeatPickerSheet.offsetWidth || tRect.width;
  const sheetH = prebeatPickerSheet.offsetHeight || 0;
  let left = tRect.left - maskRect.left;
  let top = tRect.bottom - maskRect.top + 6;
  const maxLeft = maskRect.width - sheetW - 8;
  if (left > maxLeft) left = Math.max(8, maxLeft);
  if (left < 8) left = 8;
  if (sheetH && top + sheetH > maskRect.height - 8) {
    const upTop = tRect.top - maskRect.top - sheetH - 6;
    top = upTop >= 8 ? upTop : Math.max(8, maskRect.height - sheetH - 8);
  }
  prebeatPickerSheet.style.left = `${left}px`;
  prebeatPickerSheet.style.top = `${top}px`;
};
const openPrebeatPicker = (field) => {
  const cfg = PREBEAT_OPTIONS[field];
  if (!cfg || !prebeatPickerMask) return;
  const triggerEl = field === 'bars' ? followAudioPrebeat : followAudioPrebeatMode;
  if (!triggerEl) return;
  const triggerRect = triggerEl.getBoundingClientRect();
  if (triggerRect.width === 0 && triggerRect.height === 0) return; // 控件不可见（如 modeRow 隐藏）时不打开
  if (R._prebeatPickerOpen) closePrebeatPicker();
  R._prebeatPickerField = field;
  renderPrebeatOptions(field);
  if (prebeatPickerList) prebeatPickerList.setAttribute('aria-label', cfg.title);
  prebeatPickerMask.hidden = false;
  prebeatPickerMask.setAttribute('aria-hidden', 'false');
  R._prebeatPickerOpen = true;
  // sheet 已可见（display 非 none），先定位测高，下一帧再加 show 播放展开动画
  positionPrebeatSheet(field);
  R._prebeatPickerLayerOff = registerLayer({
    id: 'metronome-prebeat-picker',
    close: closePrebeatPicker
  });
  requestAnimationFrame(() => {
    if (!R._prebeatPickerOpen) return;
    prebeatPickerMask.classList.add('show');
    const selected = prebeatPickerList.querySelector('.prebeat-option.active')
      || prebeatPickerList.querySelector('.prebeat-option');
    if (selected) selected.focus({ preventScroll: true });
  });
  if (R._prebeatPickerEscHandler) document.removeEventListener('keydown', R._prebeatPickerEscHandler);
  R._prebeatPickerEscHandler = (e) => {
    if (e.key === 'Escape' && R._prebeatPickerOpen) {
      e.stopPropagation();
      closePrebeatPicker();
    }
  };
  document.addEventListener('keydown', R._prebeatPickerEscHandler);
  if (followAudioPrebeat) followAudioPrebeat.setAttribute('aria-expanded', String(field === 'bars'));
  if (followAudioPrebeatMode) followAudioPrebeatMode.setAttribute('aria-expanded', String(field === 'mode'));
};
followAudioPrebeat.addEventListener('click', () => openPrebeatPicker('bars'));
followAudioPrebeatMode.addEventListener('click', () => openPrebeatPicker('mode'));
bindBackdrop(prebeatPickerMask, closePrebeatPicker);

  return {};
}
