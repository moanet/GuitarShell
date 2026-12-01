// GP-lite 页面级方向会话：只负责请求 USER / PORTRAIT，不强制横屏。
// 原生插件缺失时安静降级，桌面浏览器与旧壳不受影响。

export const PRACTICE_ORIENTATION = {
  USER: 'user',
  PORTRAIT: 'portrait'
};

export function getOrientationPlugin(win = globalThis) {
  try {
    const plugin = win && win.Capacitor && win.Capacitor.Plugins
      ? win.Capacitor.Plugins.Orientation
      : null;
    return plugin && typeof plugin.set === 'function' ? plugin : null;
  } catch {
    return null;
  }
}

export async function setPracticeOrientation(mode, options = {}) {
  const next = mode === PRACTICE_ORIENTATION.USER
    ? PRACTICE_ORIENTATION.USER
    : PRACTICE_ORIENTATION.PORTRAIT;
  if (options.appMode === false) {
    return { ok: true, mode: next, native: false, skipped: true, reason: 'not-app-mode' };
  }

  const plugin = options.plugin || getOrientationPlugin(options.win || globalThis);
  if (!plugin) {
    return { ok: true, mode: next, native: false, skipped: true, reason: 'no-native-plugin' };
  }

  try {
    const result = await plugin.set({ mode: next });
    return { ok: true, mode: next, native: true, result };
  } catch (err) {
    return {
      ok: false,
      mode: next,
      native: true,
      reason: err && err.message ? err.message : String(err)
    };
  }
}
