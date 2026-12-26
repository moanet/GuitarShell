// ==========================================
// js/components/app-dialog.js
// 全局应用内确认弹窗：替换原生 confirm / alert
// 挂载到 document.body，跨组件 Shadow DOM 共用
// ==========================================

import { registerLayer, bindBackdrop } from '../services/ui/ui-layer.js';
import { adoptBase } from '../ui/base-sheet.js';

/** 穿透多层 shadowRoot 取真实聚焦元素（组件内按钮触发弹层时，document.activeElement 只是 host） */
function deepActiveElement() {
  let el = document.activeElement;
  while (el && el.shadowRoot && el.shadowRoot.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

const dialogCSS = `
  /* :host 字体/颜色/user-select/box-sizing 由 base-sheet 基线提供；此处只留弹窗定位 */
  :host { position: fixed; inset: 0; z-index: 1400; display: block; }
  .mask {
    position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
    padding: max(20px, env(safe-area-inset-top, 0px)) 16px calc(20px + env(safe-area-inset-bottom, 0px));
    /* 遮罩底色 var(--mask) + blur(2px) 由 base-sheet .mask 基线统一（S0 D4-2）；此处只留布局与过渡 */
    opacity: 0; transition: opacity .18s ease;
  }
  .mask.show { opacity: 1; }
  .box {
    width: min(92vw, 380px); max-height: 100%; overflow-y: auto; -webkit-overflow-scrolling: touch;
    background: var(--surface-raised); border: 1px solid var(--line-warm); border-radius: var(--r-float);
    box-shadow: 0 24px 64px var(--shadow-color); padding: 20px;
    display: flex; flex-direction: column; gap: 14px;
  }
  h3 { margin: 0; text-align: center; color: var(--accent-text); font-size: var(--fs-main); line-height: 1.4; }
  .message { margin: 0; font-size: 13px; line-height: 1.7; color: var(--txt-soft); white-space: pre-line; text-align: center; }
  .details { display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; border-radius: var(--r-input); background: var(--surface-deep); border: 1px solid var(--line); }
  .details[hidden], .extra[hidden], .message[hidden] { display: none !important; }
  .detail-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; font-size: var(--fs-row); line-height: 1.5; }
  .detail-row .k { color: var(--muted); flex: none; }
  .detail-row .v { color: var(--txt); text-align: right; min-width: 0; overflow-wrap: anywhere; }
  /* base-override: 全宽次级操作钮，刻意保留 13px/600/r9 描边外观，不套 .btn 主按钮基类（S0 未冻结其圆角，S2 先保持现状，真机复核） */
  .extra {
    width: 100%; padding: 10px 12px; border-radius: 9px; border: 1px solid var(--line-warm);
    background: transparent; color: var(--accent-text); font-size: 13px; font-weight: 600;
  }
  .extra:hover { background: rgba(var(--primary-rgb), .12); }
  .extra:disabled { opacity: .55; cursor: wait; }
  .footer { display: flex; gap: 10px; margin-top: 2px; }
  /* .btn 尺寸/圆角/字号/字重/焦点环由 base-sheet 基线提供（r14/min-h44/14/700/accent 环）；此处只留并排布局与颜色变体 */
  .btn { flex: 1; }
  .btn.cancel { background: var(--line-strong); color: var(--txt); }
  .btn.confirm { background: var(--primary); color: var(--on-primary); }
  .btn.danger { background: var(--danger); color: var(--on-danger); }
  /* 组件私有禁用透明度 .55 覆盖基线 .5（同特异性，组件 <style> 在后胜出，S2 层叠断言点） */
  .btn:disabled { opacity: .55; cursor: not-allowed; }
  @media (max-width: 360px) {
    .box { padding: 16px; gap: 12px; }
    .footer { flex-direction: column-reverse; }
  }
`;

const dialogHTML = `
  <div class="mask" part="mask">
    <div class="box" role="dialog" aria-modal="true" aria-labelledby="dlgTitle" aria-describedby="dlgMessage" tabindex="-1">
      <h3 id="dlgTitle"></h3>
      <p class="message" id="dlgMessage"></p>
      <div class="details" id="dlgDetails"></div>
      <button class="extra" id="dlgExtra" type="button"></button>
      <div class="footer">
        <button class="btn cancel" id="dlgCancel" type="button">取消</button>
        <button class="btn confirm" id="dlgConfirm" type="button">确定</button>
      </div>
    </div>
  </div>
`;

class GuitarDialog extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._opened = false;
    this._resolve = null;
    this._opts = {};
    this._busy = false;
    this._prevFocus = null;
    this._layerOff = null;
    this._keyHandler = (e) => {
      if (!this._opened) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        this.close(false);
        return;
      }
      if (e.key === 'Tab') this._trapTab(e);
    };
  }

  /** 弹层内可聚焦元素（可见、未禁用），用于 Tab 闭环 */
  _focusables() {
    const root = this.shadowRoot;
    if (!root) return [];
    const sel = 'button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])';
    return Array.from(root.querySelectorAll(sel)).filter((el) => {
      if (el.disabled || el.hidden) return false;
      if (el.getAttribute('aria-hidden') === 'true') return false;
      return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    });
  }

  /** Tab / Shift+Tab 在弹层内循环，越界时回到首个/末个，焦点不落到弹层外 */
  _trapTab(e) {
    const items = this._focusables();
    const box = this.shadowRoot.querySelector('.box');
    if (!items.length) {
      e.preventDefault();
      box?.focus({ preventScroll: true });
      return;
    }
    const active = this.shadowRoot.activeElement;
    const first = items[0];
    const last = items[items.length - 1];
    if (!active || !items.includes(active)) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus({ preventScroll: true });
      return;
    }
    if (e.shiftKey && active === first) {
      e.preventDefault();
      last.focus({ preventScroll: true });
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus({ preventScroll: true });
    }
  }

  connectedCallback() {
    if (this._rootBuilt) return;
    this._rootBuilt = true;
    // 组件 HTML 先入 DOM；基线 + 组件 CSS 由 adoptBase 统一注入（现代双 adopted 数组顺序 /
    // 降级双 <style> DOM 顺序），保证基线在前、组件在后，同特异性组件覆盖基线。
    // S2 实测 adopted 会反压 tree <style>，故组件 CSS 也走 adopted（任务书 L117 fallback）。
    this.shadowRoot.innerHTML = dialogHTML;
    adoptBase(this.shadowRoot, dialogCSS);
    this._mask = this.shadowRoot.querySelector('.mask');
    this._title = this.shadowRoot.querySelector('#dlgTitle');
    this._message = this.shadowRoot.querySelector('#dlgMessage');
    this._details = this.shadowRoot.querySelector('#dlgDetails');
    this._extra = this.shadowRoot.querySelector('#dlgExtra');
    this._cancel = this.shadowRoot.querySelector('#dlgCancel');
    this._confirm = this.shadowRoot.querySelector('#dlgConfirm');

    bindBackdrop(this._mask, () => this.close(false));
    this._cancel.addEventListener('click', () => this.close(false));
    this._confirm.addEventListener('click', () => this.close(true));
    this._extra.addEventListener('click', () => this._runExtra());
  }

  open(options = {}) {
    this._opts = options;
    this._prevFocus = deepActiveElement();
    this._title.textContent = options.title || '请确认';
    this._message.textContent = options.message || '';
    this._message.hidden = !options.message;

    this._details.innerHTML = '';
    const details = Array.isArray(options.details) ? options.details.filter(Boolean) : [];
    details.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'detail-row';
      const k = document.createElement('span');
      k.className = 'k';
      k.textContent = item.label ?? '';
      const v = document.createElement('span');
      v.className = 'v';
      v.textContent = item.value ?? '';
      row.append(k, v);
      this._details.appendChild(row);
    });
    this._details.hidden = details.length === 0;

    this._extra.hidden = !options.extra;
    if (options.extra) {
      this._extra.textContent = options.extra.label || '更多操作';
      this._extra.disabled = false;
    }

    const cancelText = options.cancelText === null ? '' : (options.cancelText || '取消');
    this._cancel.textContent = cancelText;
    this._cancel.hidden = !cancelText;
    this._confirm.textContent = options.confirmText || '确定';
    this._confirm.classList.toggle('danger', !!options.danger);

    this._opened = true;
    this._layerOff = registerLayer({
      id: 'app-dialog',
      close: () => this.close(false)
    });
    document.addEventListener('keydown', this._keyHandler);
    this.dispatchEvent(new CustomEvent('dialog-open', { bubbles: true }));
    requestAnimationFrame(() => this._mask.classList.add('show'));

    const focusTarget = options.danger && cancelText ? this._cancel : this._confirm;
    setTimeout(() => focusTarget.focus({ preventScroll: true }), 0);

    return new Promise((resolve) => {
      this._resolve = resolve;
    });
  }

  async _runExtra() {
    const extra = this._opts.extra;
    if (!extra || this._busy) return;
    this._busy = true;
    this._extra.disabled = true;
    this._cancel.disabled = true;
    this._confirm.disabled = true;
    try {
      await extra.onClick?.();
    } catch (err) {
      console.error('[对话框] 附加操作失败:', err);
    } finally {
      this._busy = false;
      this._extra.disabled = false;
      this._cancel.disabled = false;
      this._confirm.disabled = false;
      this._extra.focus({ preventScroll: true });
    }
  }

  close(result = false) {
    if (!this._opened || this._busy) return;
    this._opened = false;
    document.removeEventListener('keydown', this._keyHandler);
    if (this._layerOff) { this._layerOff(); this._layerOff = null; }
    this._mask.classList.remove('show');
    this._cancel.disabled = true;
    this._confirm.disabled = true;
    this._extra.disabled = true;
    const resolve = this._resolve;
    this._resolve = null;
    setTimeout(() => {
      this.remove();
      resolve?.(!!result);
      try { this._prevFocus?.focus?.({ preventScroll: true }); } catch (err) {}
    }, 180);
  }
}

if (!customElements.get('guitar-app-dialog')) {
  customElements.define('guitar-app-dialog', GuitarDialog);
}

let activeDialog = null;

function openDialog(options) {
  activeDialog?.close(false);

  const el = document.createElement('guitar-app-dialog');
  document.body.appendChild(el);
  activeDialog = el;

  const promise = el.open(options);
  return promise.finally(() => {
    if (activeDialog === el) activeDialog = null;
  });
}

export function showConfirm(options = {}) {
  return openDialog({
    title: '请确认',
    cancelText: '取消',
    confirmText: '确定',
    ...options
  });
}

export function showAlert(message, options = {}) {
  return openDialog({
    title: '提示',
    cancelText: null,
    confirmText: '知道了',
    ...options,
    message
  });
}
