// ==========================================
// js/ui/base-sheet.js
// 阶段三 S1：Shadow DOM 样式基线层（base-sheet）
// 八组件共享的 :host / 表单控件 / 按钮 / 弹层遮罩 / 焦点环 / 滚动条 / 安全区基线。
// 取值来自 2026-12-16 S0《基线取值与冲突裁决表》（用户「全部按建议」冻结），
// 结论回填根 CURRENT_TASK.md「已定口径」。基线内颜色一律 var()，不写死色值。
//
// 注入方式：优先 adoptedStyleSheets（基线在前、组件 <style> 在后，同特异性时组件覆盖基线）；
// 老 WebView 不支持时降级为 shadow 最前的 <style> 注入（BASE_CSS_TEXT 单一数据源）。
//
// 边界：开关（.switch/.switch-track/.slider 结构各异）、checkbox、弹层私有壳
// （.settings-panel/.action-sheet/.modal-box/.bm-panel/.drawer 等）类名不统一，
// 不进本文件选择器，由 S5 逐组件改值对齐（见 CURRENT_TASK.md「已定口径」D4/D5）。
// ==========================================

export const BASE_CSS_TEXT = `
/* === 1. :host 基础（D1） === */
:host {
  font-family: "PingFang SC", "Microsoft YaHei", "Segoe UI", -apple-system, sans-serif;
  color: var(--txt);
  -webkit-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
}
:host, :host *, :host *::before, :host *::after { box-sizing: border-box; }
input, textarea, select, [contenteditable="true"] {
  -webkit-user-select: text;
  user-select: text;
  -webkit-touch-callout: default;
}

/* === 2. 表单控件（D2）：尺寸/边框/背景统一；焦点用 primary 边框，不叠 outline 外环（D2-1） === */
input:not([type]),
input[type="text"], input[type="search"], input[type="number"],
input[type="password"], input[type="email"], input[type="url"],
textarea, select, [contenteditable="true"] {
  min-height: 44px;
  padding: 10px 12px;
  border-radius: 10px;
  font-size: 14px;
  font-family: inherit;
  line-height: 1.4;
  color: var(--txt);
  background: var(--surface-raised);
  border: 1px solid var(--line-strong);
  outline: none; /* D2-1：文本输入不叠 outline 外环，焦点由下方 :focus 边框 primary 承担 */
  box-sizing: border-box;
}
textarea, [contenteditable="true"] { height: auto; }
input:not([type]):focus,
input[type="text"]:focus, input[type="search"]:focus, input[type="number"]:focus,
input[type="password"]:focus, input[type="email"]:focus, input[type="url"]:focus,
textarea:focus, select:focus, [contenteditable="true"]:focus {
  border-color: var(--primary);
}

/* === 3. 按钮三态（D3）：只统一 reset 与可选 .btn 基类；颜色变体与 flex 布局留组件层 === */
button {
  font-family: inherit;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 44px;
  padding: 10px 16px;
  border-radius: 14px;
  border: 1px solid transparent;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.2;
  font-family: inherit;
  box-sizing: border-box;
  -webkit-tap-highlight-color: transparent;
}
.btn:disabled { opacity: .5; cursor: not-allowed; }

/* === 3b. 按钮角色层（0.4.0 s2 U1）：尺寸角色只取 --ctl-* / --r-* / --fs-* 档位，
   颜色角色只给色；组件层不得再写 height / border-radius / font-size（见 UI_DESIGN_SPEC §2.9）。
   组合用法：class="btn btn-main tone-go"。 === */
.btn-main, .btn-sub, .btn-text { display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
.btn-main { height: var(--ctl-h-main); min-height: var(--ctl-h-main); padding: 0 20px; border-radius: var(--r-card); font-size: var(--fs-main); font-weight: 700; }
.btn-sub { height: var(--ctl-h-sub); min-height: var(--ctl-h-sub); padding: 0 16px; border-radius: var(--r-list); font-size: var(--fs-sub); font-weight: 700; }
.btn-text { height: var(--ctl-h-sub); min-height: var(--ctl-h-sub); padding: 0 12px; border-radius: var(--r-list); font-size: var(--fs-sub); font-weight: 600; }
/* 密集行内动作：视觉 36，热区用伪元素外扩补到 44（§2.6 只允许密集行用 36） */
.btn-row { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 4px; height: var(--ctl-h-row); min-height: var(--ctl-h-row); padding: 0 10px; border-radius: var(--r-chip); font-size: var(--fs-row); font-weight: 700; }
.btn-row::after { content: ""; position: absolute; inset: -4px 0; border-radius: inherit; }

.tone-solid { background: var(--primary); color: var(--on-primary); border: 0; }
.tone-go { background: transparent; color: var(--success); border: 0; }
.tone-danger { background: var(--danger); color: var(--on-danger); border: 0; }
.tone-quiet { background: transparent; color: var(--txt); border: 0; }
.tone-quiet-danger { background: transparent; color: var(--danger-text); border: 0; }
.tone-ghost { background: var(--surface-raised); border: 1px solid var(--line-strong); color: var(--txt); }
.tone-dashed { background: transparent; border: 1px dashed var(--line-strong); color: var(--muted); }

/* === 4. 弹层壳（D4）：仅抽 4 个同名 .mask 的遮罩视觉；圆角/标题/私有壳 S5 逐组件改值 === */
.mask {
  background: var(--mask);
  -webkit-backdrop-filter: blur(2px);
  backdrop-filter: blur(2px);
}

/* === 5. 焦点环（D6）：仅键盘/焦点可见，统一 accent 2px + offset2；文本输入类排除（D2-1） === */
button:focus-visible,
a:focus-visible,
[role="button"]:focus-visible,
[tabindex]:not([tabindex="-1"]):not(input):not(select):not(textarea):not([contenteditable="true"]):focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

/* === 6. 滚动条（D7，S5.5 真机反馈：仅位置指示、无拖拽，8px→4px、滑块半透明）：与主文档 layout.css 母本同步 === */
* { scrollbar-width: thin; scrollbar-color: rgba(var(--scroll-rgb), .55) transparent; }
*::-webkit-scrollbar { width: 4px; height: 4px; }
*::-webkit-scrollbar-thumb { background: rgba(var(--scroll-rgb), .55); border-radius: 999px; }
*::-webkit-scrollbar-track { background: transparent; }

/* === 7. 安全区工具类（D8）：仅补 env 增量，不统一各组件基础 padding === */
.safe-bottom { padding-bottom: env(safe-area-inset-bottom, 0px); }
.safe-top { padding-top: env(safe-area-inset-top, 0px); }
`;

// 仅在支持 Constructable Stylesheets 的环境构造；老 WebView 下为 null，adoptBase 走 <style> 降级。
export let baseSheet = null;
if (typeof CSSStyleSheet !== 'undefined') {
  try {
    baseSheet = new CSSStyleSheet();
    baseSheet.replaceSync(BASE_CSS_TEXT);
  } catch {
    baseSheet = null;
  }
}

const adopted = new WeakSet();

// 把基线（+ 可选的组件自身 CSS）挂到指定 shadowRoot。
// 实测（Edge 158 / Chromium）：adoptedStyleSheets 同特异性时会反压 shadow 内的 <style>，
// 因此组件 CSS 也必须走 adopted，统一用数组顺序控制层叠：[baseSheet, componentSheet]，
// 基线在前、组件在后，同特异性时组件覆盖基线（任务书 S2 层叠断言 / L117 fallback）。
// 老 WebView 降级：基线与组件各注入一个 <style>，DOM 顺序为 基线 → 组件 → HTML，组件在后胜出。
// 幂等：同一 shadowRoot 只注入一次。调用方应先设置好 shadowRoot.innerHTML（纯 HTML），再调用本函数。
export function adoptBase(shadowRoot, componentCSS = '') {
  if (!shadowRoot || adopted.has(shadowRoot)) return;

  if (baseSheet && 'adoptedStyleSheets' in shadowRoot) {
    const sheets = [baseSheet];
    if (componentCSS) {
      try {
        const componentSheet = new CSSStyleSheet();
        componentSheet.replaceSync(componentCSS);
        sheets.push(componentSheet);
      } catch {
        // 组件 sheet 构造失败时退回 tree <style>（理论上不应发生，CSS 为自有合法文本）
        const fallback = document.createElement('style');
        fallback.setAttribute('data-component-sheet', '');
        fallback.textContent = componentCSS;
        shadowRoot.appendChild(fallback);
      }
    }
    const existing = Array.from(shadowRoot.adoptedStyleSheets || []);
    shadowRoot.adoptedStyleSheets = [...sheets, ...existing];
    adopted.add(shadowRoot);
    return;
  }

  // 降级路径：先放组件 <style>，再 prepend 基线 <style>，使 DOM 顺序为 基线 → 组件 → HTML。
  if (componentCSS) {
    const componentStyle = document.createElement('style');
    componentStyle.setAttribute('data-component-sheet', '');
    componentStyle.textContent = componentCSS;
    shadowRoot.prepend(componentStyle);
  }
  const baseStyle = document.createElement('style');
  baseStyle.setAttribute('data-base-sheet', '');
  baseStyle.textContent = BASE_CSS_TEXT;
  shadowRoot.prepend(baseStyle);
  adopted.add(shadowRoot);
}
