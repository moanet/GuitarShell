// GP-lite 练习页屏幕常亮：页面可见时申请，切后台 / 离开页面释放。
// 原生壳优先走 KeepAwake 插件，浏览器 / PWA 回退 Screen Wake Lock。
// 与 js/services/app/wakelock.js 保持同一策略，但这里是独立直达页，不能依赖主应用模块。

export function createPracticeWakeLock(env = {}) {
  const win = env.window || (typeof window !== 'undefined' ? window : null);
  const doc = env.document || win?.document || null;
  const nav = env.navigator || win?.navigator || null;

  let webLock = null;
  let nativeOn = false;
  let nativeFailed = false;
  let started = false;
  let listenersBound = false;
  let syncChain = Promise.resolve();

  const state = {
    active: false,
    mode: 'none',
    supported: false,
    visible: true,
    nativeFailed: false
  };

  const isVisible = () => !doc || doc.visibilityState !== 'hidden';

  const isNativePlatform = () => {
    try {
      return !!(win?.Capacitor && typeof win.Capacitor.isNativePlatform === 'function' && win.Capacitor.isNativePlatform());
    } catch (err) {
      return false;
    }
  };

  const getNativePlugin = () => {
    if (!isNativePlatform()) return null;
    try {
      const cap = win.Capacitor;
      if (!cap) return null;
      if (cap.Plugins && cap.Plugins.KeepAwake) return cap.Plugins.KeepAwake;
      if (typeof cap.nativePromise === 'function') {
        return {
          enable: () => cap.nativePromise('KeepAwake', 'enable', {}),
          disable: () => cap.nativePromise('KeepAwake', 'disable', {}),
          isEnabled: () => cap.nativePromise('KeepAwake', 'isEnabled', {})
        };
      }
    } catch (err) {}
    return null;
  };

  const shouldHold = () => started && isVisible();

  function refreshState() {
    state.active = !!(webLock || nativeOn);
    state.mode = nativeOn ? 'native' : (webLock ? 'web' : 'none');
    state.visible = isVisible();
    state.nativeFailed = nativeFailed;
    state.supported = !!(nav?.wakeLock || getNativePlugin());
    return state;
  }

  async function enable() {
    if (webLock || nativeOn) return;
    const plugin = getNativePlugin();
    if (plugin && !nativeFailed && typeof plugin.enable === 'function') {
      try {
        await plugin.enable();
        nativeOn = true;
        return;
      } catch (err) {
        nativeFailed = true;
        console.warn('原生常亮不可用，回退 Web Wake Lock:', err);
      }
    }
    if (!nav?.wakeLock || typeof nav.wakeLock.request !== 'function') return;
    try {
      webLock = await nav.wakeLock.request('screen');
      webLock?.addEventListener?.('release', () => {
        webLock = null;
        if (shouldHold()) schedule();
      });
    } catch (err) {
      webLock = null;
      console.warn('屏幕常亮申请失败:', err);
    }
  }

  async function disable() {
    if (nativeOn) {
      nativeOn = false;
      try {
        const plugin = getNativePlugin();
        if (plugin && typeof plugin.disable === 'function') await plugin.disable();
      } catch (err) {}
    }
    if (webLock) {
      const lock = webLock;
      webLock = null;
      try { await lock.release?.(); } catch (err) {}
    }
  }

  async function sync() {
    if (shouldHold()) await enable();
    else await disable();
    refreshState();
  }

  function schedule() {
    syncChain = syncChain.then(sync).catch((err) => {
      console.warn('屏幕常亮状态同步失败:', err);
    });
    return syncChain;
  }

  function onVisibilityChange() {
    refreshState();
    schedule();
  }

  function onPageHide() {
    started = false;
    schedule();
  }

  function onPageShow(event) {
    if (!event?.persisted) return;
    started = true;
    schedule();
  }

  function bindListeners() {
    if (listenersBound) return;
    listenersBound = true;
    doc?.addEventListener?.('visibilitychange', onVisibilityChange);
    win?.addEventListener?.('pagehide', onPageHide);
    win?.addEventListener?.('pageshow', onPageShow);
  }

  function start() {
    started = true;
    bindListeners();
    if (isVisible()) state.visible = true;
    schedule();
    return syncChain.then(() => refreshState());
  }

  function stop() {
    started = false;
    schedule();
    return syncChain.then(() => refreshState());
  }

  return {
    start,
    stop,
    state: () => refreshState(),
    get active() { return !!(webLock || nativeOn); },
    get mode() { return nativeOn ? 'native' : (webLock ? 'web' : 'none'); }
  };
}

export const practiceWakeLock = createPracticeWakeLock();

export const startPracticeWakeLock = () => practiceWakeLock.start();
export const stopPracticeWakeLock = () => practiceWakeLock.stop();
export const practiceWakeLockState = () => practiceWakeLock.state();
