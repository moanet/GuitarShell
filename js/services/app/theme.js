// ==========================================
// js/services/app/theme.js
// 外观偏好三态：auto（跟随系统）/ light（浅色模式）/ deep（深色模式）
// localStorage 的 gs_theme 存「偏好」；<html data-theme> 上是解析后的「实际主题」deep/light。
// 颜色全部由 css/layout.css 的 token 决定；新外观只需补 token 与系统栏 / 图标映射。
// ==========================================

export const THEME_KEY = 'gs_theme';
export const THEME_DEEP = 'deep';
export const THEME_LIGHT = 'light';
export const THEME_AUTO = 'auto';
export const THEME_PREFERENCES = [THEME_AUTO, THEME_LIGHT, THEME_DEEP];
// 新用户（无 gs_theme）默认跟随系统；老用户已存 deep/light 时 readStoredPreference 原样保留（不强制 auto）
export const DEFAULT_PREFERENCE = THEME_AUTO;
// 兼容旧引用：历史默认实际主题为深色
export const DEFAULT_THEME = THEME_DEEP;

const META_COLORS = {
  [THEME_DEEP]: '#161412',
  [THEME_LIGHT]: '#F6F3EC'
};

const FAVICON_PATHS = {
  [THEME_DEEP]: {
    32: './icon-gShell-32.png',
    192: './icon-gShell-192.png'
  },
  [THEME_LIGHT]: {
    32: './icon-gShell-light-32.png',
    192: './icon-gShell-light-192.png'
  }
};

const isTheme = (value) => value === THEME_DEEP || value === THEME_LIGHT;
const isPreference = (value) => THEME_PREFERENCES.includes(value);

// 系统外观：dark 映射到 deep，light 映射到 light；不支持 matchMedia 时兜底深色（历史默认）
function systemTheme() {
  try {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      if (mq && typeof mq.matches === 'boolean') {
        return mq.matches ? THEME_DEEP : THEME_LIGHT;
      }
    }
  } catch (err) { /* 老 WebView 异常时走兜底 */ }
  return THEME_DEEP;
}

export function readStoredPreference() {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return isPreference(value) ? value : DEFAULT_PREFERENCE;
  } catch (err) {
    return DEFAULT_PREFERENCE;
  }
}

// 兼容旧调用：返回当前「实际主题」（deep/light），而非偏好
export function readStoredTheme() {
  return resolveTheme(readStoredPreference());
}

function resolveTheme(preference) {
  if (preference === THEME_LIGHT) return THEME_LIGHT;
  if (preference === THEME_DEEP) return THEME_DEEP;
  return systemTheme(); // auto 或非法值都按系统解析
}

let preference = readStoredPreference();

// 设置页选中态用：返回偏好 auto/light/deep
export function getThemePreference() {
  return preference;
}

export function getTheme() {
  const value = document.documentElement.dataset.theme;
  if (isTheme(value)) return value;
  return resolveTheme(preference);
}

function syncNativeSystemBars(theme) {
  const cap = window.Capacitor;
  if (!cap) return;
  try {
    if (cap.Plugins && cap.Plugins.ThemeBars && typeof cap.Plugins.ThemeBars.setTheme === 'function') {
      Promise.resolve(cap.Plugins.ThemeBars.setTheme({ theme })).catch(() => {});
      return;
    }
    // 当前零构建壳只注入 native-bridge.js：Plugins 命名空间不存在
    if (typeof cap.nativePromise === 'function') {
      Promise.resolve(cap.nativePromise('ThemeBars', 'setTheme', { theme })).catch(() => {});
    }
  } catch (err) {}
}

function paintBrowserChrome(theme) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', META_COLORS[theme]);

  document.querySelectorAll('link[data-theme-favicon]').forEach((link) => {
    const href = FAVICON_PATHS[theme] && FAVICON_PATHS[theme][link.dataset.size];
    if (href && link.getAttribute('href') !== href) link.setAttribute('href', href);
  });
}

// 品牌图标：同一张图准备深/浅两份，切主题时只换 src
export function syncThemeImages(root = document) {
  const theme = getTheme();
  root.querySelectorAll('[data-theme-icon]').forEach((img) => {
    const next = theme === THEME_LIGHT ? img.getAttribute('data-light-src') : img.getAttribute('data-dark-src');
    if (next && img.getAttribute('src') !== next) img.setAttribute('src', next);
  });
}

// 应用「实际主题」deep/light：只负责 DOM / 浏览器 chrome / 原生栏 / 事件，不写 localStorage
export function applyTheme(theme, options = {}) {
  const next = isTheme(theme) ? theme : systemTheme();
  const root = document.documentElement;
  root.dataset.theme = next;
  root.style.colorScheme = next === THEME_LIGHT ? 'light' : 'dark';
  paintBrowserChrome(next);
  syncThemeImages();

  // 注意：gs_theme 存的是偏好（auto/light/deep），由 setTheme() 写入；
  // auto 解析出的实际主题不能回写，否则会把「跟随系统」覆盖成固定主题。
  if (!options.silent) {
    syncNativeSystemBars(next);
    window.dispatchEvent(new CustomEvent('gs-theme-changed', { detail: { theme: next } }));
  }
  return next;
}

// 设置偏好（auto/light/deep）：持久化 + 解析 + 应用；返回解析后的实际主题
export function setTheme(value) {
  const nextPref = isPreference(value) ? value : DEFAULT_PREFERENCE;
  preference = nextPref;
  try { localStorage.setItem(THEME_KEY, nextPref); } catch (err) {}

  const resolved = resolveTheme(nextPref);
  const current = getTheme();
  if (resolved === current) {
    // 实际主题未变（如 auto 下系统仍是当前外观）：仍同步原生栏 / 图标，覆盖冷启动插件就绪较晚
    syncNativeSystemBars(resolved);
    paintBrowserChrome(resolved);
    syncThemeImages();
    return resolved;
  }
  return applyTheme(resolved);
}

// 系统外观变化：仅在偏好为 auto 时跟随，固定主题不受影响
function watchSystemTheme() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
  let mq;
  try { mq = window.matchMedia('(prefers-color-scheme: dark)'); } catch (err) { return; }
  if (!mq) return;
  const onChange = (event) => {
    if (preference !== THEME_AUTO) return;
    const next = event && event.matches ? THEME_DEEP : THEME_LIGHT;
    if (next !== getTheme()) applyTheme(next);
  };
  if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onChange);
  else if (typeof mq.addListener === 'function') mq.addListener(onChange); // 老 WebView 兼容
}

export function initTheme() {
  preference = readStoredPreference();
  const theme = applyTheme(resolveTheme(preference), { silent: true });
  syncNativeSystemBars(theme);
  watchSystemTheme();
  if (document.readyState !== 'complete') {
    window.addEventListener('load', () => syncNativeSystemBars(getTheme()), { once: true });
  }
  return theme;
}

export function onThemeChange(handler) {
  const listener = (event) => handler(event.detail && event.detail.theme ? event.detail.theme : getTheme());
  window.addEventListener('gs-theme-changed', listener);
  return () => window.removeEventListener('gs-theme-changed', listener);
}

// Canvas / SVG 内联生成时用：从 :root 取当前主题色，取不到就用 fallback
export function themeColor(name, fallback = '') {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

// ---- 圆盘弧沿弧分段渐变（阶段二 2d，方案 A；不用 conic-gradient，兼容 Android 5.1 / API22）----
// 解析 #rgb / #rrggbb / rgb() / rgba() 为 [r,g,b]；无法解析返回 null。
function parseColorRgb(input) {
  if (!input) return null;
  const s = String(input).trim();
  let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
  if (m) {
    let hex = m[1];
    if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
    const n = parseInt(hex, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  m = /^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i.exec(s);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  return null;
}

function mixColor(a, b, t) {
  const A = parseColorRgb(a);
  const B = parseColorRgb(b);
  if (!A || !B) return a;
  const k = Math.max(0, Math.min(1, t));
  return `rgb(${Math.round(A[0] + (B[0] - A[0]) * k)},${Math.round(A[1] + (B[1] - A[1]) * k)},${Math.round(A[2] + (B[2] - A[2]) * k)})`;
}

// 三个色标在 u=0 / 0.5 / 1 处分段插值（与 lab 对比板方案 A 一致）。
function sampleDialStops(stops, u) {
  const k = Math.max(0, Math.min(1, u));
  if (k <= 0.5) return mixColor(stops[0], stops[1], k / 0.5);
  return mixColor(stops[1], stops[2], (k - 0.5) / 0.5);
}

// 画「从 startAngle 到 endAngle」的沿弧分段渐变进度弧。
// 颜色沿当前进度弧归一化（起=grad-0、弧端=grad-2），段间 +overlap 重叠 + butt 线帽防缝，
// 起点补 grad-0 同色圆头；始终返回 { endColor, endRgb } 供手柄描边/光晕对齐弧端。
// 新外观只需在 layout.css 补 --dial-grad-0/1/2，主节拍器与 GP-lite 迷你节拍器两处旋钮即跟随。
export function drawDialArc(ctx, options = {}) {
  const {
    cx, cy, r, startAngle, endAngle, lineWidth,
    segments = 72, overlap = 0.006, capStart = true,
    stopNames = ['--dial-grad-0', '--dial-grad-1', '--dial-grad-2'],
    fallbacks = ['#7A5326', '#C9934F', '#F2C26E']
  } = options;

  const stops = stopNames.map((name, i) => themeColor(name, fallbacks[i] || fallbacks[0]));
  const endRgb = parseColorRgb(stops[2]);
  const result = { endColor: stops[2], endRgb: endRgb ? endRgb.join(',') : '242,194,110' };

  const sweep = endAngle - startAngle;
  if (!ctx || !(r > 0) || !(lineWidth > 0) || !(sweep > 0.002)) return result;

  ctx.save();
  ctx.lineCap = 'butt';
  for (let i = 0; i < segments; i += 1) {
    const u = (i + 0.5) / segments;
    const a0 = startAngle + sweep * (i / segments);
    const a1 = startAngle + sweep * ((i + 1) / segments) + overlap;
    ctx.beginPath();
    ctx.arc(cx, cy, r, a0, a1);
    ctx.strokeStyle = sampleDialStops(stops, u);
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  if (capStart) {
    ctx.beginPath();
    ctx.arc(cx + Math.cos(startAngle) * r, cy + Math.sin(startAngle) * r, lineWidth / 2, 0, Math.PI * 2);
    ctx.fillStyle = stops[0];
    ctx.fill();
  }
  ctx.restore();

  return result;
}
