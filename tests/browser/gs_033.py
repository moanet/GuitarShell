#!/usr/bin/env python3
# ==========================================
# tests/browser/gs_033.py
# R10 回归：通用弹层键盘可达性（role / aria / Tab 闭环 / Esc / 焦点回还）+ 记录页导出入口
#
# 依赖：
#   pip install websocket-client
#
# 用法（仓库根目录）：
#   python tests/browser/gs_033.py
#   GS_WIDTH=320 python tests/browser/gs_033.py
#   GS_THEME=light python tests/browser/gs_033.py
# ==========================================
import base64
import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path
import _tmp  # 临时产物落 D:\guitarshell-tmp\browser（profile 外，见 _tmp.py）
_tmp.redirect()


try:
    from websocket import create_connection
except ImportError:
    print("缺少依赖：pip install websocket-client", file=sys.stderr)
    sys.exit(2)

ROOT = Path(__file__).resolve().parents[2]
BASE = os.environ.get("GS_BASE_URL", "http://127.0.0.1:8123/").rstrip("/") + "/"
PORT = int(os.environ.get("GS_CDP_PORT", "9413"))
WIDTH = int(os.environ.get("GS_WIDTH", "360"))
HEIGHT = int(os.environ.get("GS_HEIGHT", "900"))
THEME = os.environ.get("GS_THEME", "deep").lower()
if THEME not in ("deep", "light"):
    THEME = "deep"

BROWSERS = [
    os.environ.get("GS_BROWSER", ""),
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
]


def pick_browser():
    for path in BROWSERS:
        if path and Path(path).exists():
            return path
    raise RuntimeError("找不到 Edge / Chrome，请用 GS_BROWSER 指定浏览器路径")


def reachable(url, timeout=1):
    try:
        with urllib.request.urlopen(url, timeout=timeout) as r:
            return r.status < 500
    except Exception:
        return False


def start_server():
    if reachable(BASE):
        return None
    proc = subprocess.Popen(
        [sys.executable, "-m", "http.server", "8123", "--bind", "127.0.0.1"],
        cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    for _ in range(40):
        if reachable(BASE):
            return proc
        time.sleep(0.25)
    proc.terminate()
    raise RuntimeError(f"本地静态服务启动失败：{BASE}")


class CDP:
    def __init__(self, url):
        self.ws = create_connection(url, timeout=180, suppress_origin=True)
        self.n = 0

    def cmd(self, method, params=None):
        self.n += 1
        msg_id = self.n
        self.ws.send(json.dumps({"id": msg_id, "method": method, "params": params or {}}))
        while True:
            msg = json.loads(self.ws.recv())
            if msg.get("id") == msg_id:
                return msg

    def ev(self, expression):
        res = self.cmd("Runtime.evaluate", {
            "expression": expression, "returnByValue": True, "awaitPromise": True,
        })["result"]
        if res.get("exceptionDetails"):
            raise RuntimeError(json.dumps(res["exceptionDetails"], ensure_ascii=False))
        return res.get("result", {}).get("value")

    def shot(self, name):
        data = self.cmd("Page.captureScreenshot", {"format": "png"}).get("result", {}).get("data")
        if not data:
            return None
        path = Path(tempfile.gettempdir()) / f"gs_033_{WIDTH}_{THEME}_{name}.png"
        path.write_bytes(base64.b64decode(data))
        return str(path)

    def close(self):
        try:
            self.ws.close()
        except Exception:
            pass


TEST = r"""
(async () => {
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const checks = [];
  const check = (name, pass, detail = '') => checks.push({ name, pass: !!pass, detail });

  try {
    // 页面初始化异步，先等底栏出现再切到记录页
    for (let i = 0; i < 120; i += 1) {
      if (document.querySelector('.tab-btn[data-target="view-log"]')) break;
      await sleep(100);
    }
    const tabLog = document.querySelector('.tab-btn[data-target="view-log"]');
    if (!tabLog) throw new Error('底栏记录入口未就绪');
    tabLog.click();
    let log = null;
    for (let i = 0; i < 80; i += 1) {
      log = document.querySelector('guitar-practice-log');
      if (log?.shadowRoot?.getElementById('btnExport')) break;
      await sleep(100);
    }

    // ---------- 记录页导出入口 ----------
    if (!log?.shadowRoot) throw new Error('练习记录组件未就绪');
    const r = log.shadowRoot;
    const btnExport = r.getElementById('btnExport');
    const btnFilter = r.getElementById('logFilterBtn');
    check('导出按钮存在', !!btnExport, btnExport ? btnExport.className : 'missing');
    check('导出按钮有可读名', (btnExport?.getAttribute('aria-label') || '').length > 0, btnExport?.getAttribute('aria-label') || '');
    check('导出按钮内是图标无文字', !!btnExport?.querySelector('svg') && !btnExport.textContent.trim(), btnExport?.textContent.trim() || '');
    const exRect = btnExport.getBoundingClientRect();
    const flRect = btnFilter.getBoundingClientRect();
    check('导出按钮 30×30', Math.round(exRect.width) === 30 && Math.round(exRect.height) === 30, `${exRect.width.toFixed(1)}×${exRect.height.toFixed(1)}`);
    check('导出与筛选同高居中', Math.abs((exRect.top + exRect.height / 2) - (flRect.top + flRect.height / 2)) <= 1, `${(exRect.top + exRect.height / 2).toFixed(1)}/${(flRect.top + flRect.height / 2).toFixed(1)}`);
    check('导出在筛选左侧且不重叠', exRect.right <= flRect.left + 0.5 && exRect.right < flRect.left, `${exRect.right.toFixed(1)}/${flRect.left.toFixed(1)}`);
    check('导出按钮不越界', exRect.left >= 0 && exRect.right <= innerWidth + 1, `${exRect.left.toFixed(1)}–${exRect.right.toFixed(1)} @${innerWidth}`);

    // ---------- 通用弹层键盘可达性 ----------
    btnExport.focus({ preventScroll: true });
    check('触发前焦点在导出按钮', r.activeElement === btnExport, r.activeElement?.id || 'none');

    const mod = await import('/js/components/app-dialog.js');
    const p = mod.showConfirm({ title: '弹层键盘自检', message: '', cancelText: '取消', confirmText: '确定' });
    await sleep(280);

    const host = document.querySelector('guitar-app-dialog');
    if (!host?.shadowRoot) throw new Error('弹层未挂载');
    const dr = host.shadowRoot;
    const box = dr.querySelector('.box');
    const titleEl = dr.getElementById('dlgTitle');
    const btnCancel = dr.getElementById('dlgCancel');
    const btnConfirm = dr.getElementById('dlgConfirm');
    const btnExtra = dr.getElementById('dlgExtra');

    check('弹层 role=dialog', box.getAttribute('role') === 'dialog', box.getAttribute('role') || '');
    check('弹层 aria-modal', box.getAttribute('aria-modal') === 'true', box.getAttribute('aria-modal') || '');
    check('弹层 aria-labelledby 指向标题', box.getAttribute('aria-labelledby') === 'dlgTitle' && titleEl.textContent.trim() === '弹层键盘自检', `${box.getAttribute('aria-labelledby')}/${titleEl.textContent.trim()}`);
    check('弹层初始焦点在确定', dr.activeElement === btnConfirm, dr.activeElement?.id || 'none');

    const focusables = Array.from(box.querySelectorAll('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])'))
      .filter((el) => !el.disabled && !el.hidden && (el.offsetWidth || el.offsetHeight));
    check('弹层内可聚焦元素 2 个', focusables.length === 2, `${focusables.length}:${focusables.map((el) => el.id).join(',')}`);

    const pressTab = (shift) => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: !!shift, bubbles: true, cancelable: true }));

    btnConfirm.focus({ preventScroll: true });
    pressTab(false);
    await sleep(80);
    check('Tab 从末尾回到首个', dr.activeElement === btnCancel, dr.activeElement?.id || 'none');

    btnCancel.focus({ preventScroll: true });
    pressTab(true);
    await sleep(80);
    check('Shift+Tab 从首个回到末尾', dr.activeElement === btnConfirm, dr.activeElement?.id || 'none');

    // 焦点被踢出弹层时拉回
    document.body.focus?.();
    pressTab(false);
    await sleep(80);
    check('焦点逃逸后拉回弹层', focusables.includes(dr.activeElement), dr.activeElement?.id || 'none');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await sleep(320);
    const closed = await Promise.race([p.then(() => true), sleep(50).then(() => false)]);
    check('Esc 关闭弹层并 resolve false', closed && !document.querySelector('guitar-app-dialog'), `closed=${closed}, host=${!!document.querySelector('guitar-app-dialog')}`);
    check('关闭后焦点回到触发按钮', r.activeElement === btnExport || document.activeElement === log, r.activeElement?.id || document.activeElement?.tagName || 'none');

    check('运行期无异常', !window.__gsErrs033.length, JSON.stringify(window.__gsErrs033));
    return { checks, errors: window.__gsErrs033, meta: { width: innerWidth, theme: document.documentElement.dataset.theme } };
  } catch (err) {
    checks.push({ name: '测试脚本完成', pass: false, detail: String(err && err.stack || err) });
    return { checks, errors: [String(err && err.stack || err)], meta: { width: innerWidth } };
  }
})()
"""


def main():
    server = start_server()
    browser = pick_browser()
    profile = tempfile.mkdtemp(prefix="gs-browser-033-")
    proc = subprocess.Popen(
        [browser, "--headless=new", "--disable-gpu", "--no-first-run",
         "--no-default-browser-check", f"--remote-debugging-port={PORT}",
         f"--user-data-dir={profile}", BASE],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    cdp = None
    try:
        target = None
        for _ in range(120):
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json", timeout=1) as r:
                    pages = json.loads(r.read().decode())
                target = next((p for p in pages if p.get("type") == "page" and p.get("url", "").startswith(BASE)), None)
                if target:
                    break
            except Exception:
                pass
            time.sleep(0.25)
        if not target:
            raise RuntimeError("浏览器 CDP 页面未就绪")

        cdp = CDP(target["webSocketDebuggerUrl"])
        cdp.cmd("Runtime.enable")
        cdp.cmd("Emulation.setDeviceMetricsOverride", {
            "width": WIDTH, "height": HEIGHT, "deviceScaleFactor": 1, "mobile": True,
        })
        for _ in range(80):
            if cdp.ev("!!document.querySelector('guitar-practice-log')?.shadowRoot"):
                break
            time.sleep(0.25)
        cdp.ev(f"document.documentElement.dataset.theme = '{THEME}'; true")
        time.sleep(0.3)

        cdp.ev("""
window.__gsErrs033 = [];
window.addEventListener('error', e => window.__gsErrs033.push(String(e.message || e.error)));
window.addEventListener('unhandledrejection', e => window.__gsErrs033.push(String(e.reason && e.reason.stack || e.reason)));
""")
        out = cdp.ev(TEST)

        failed = 0
        for c in out["checks"]:
            print(("[PASS] " if c["pass"] else "[FAIL] ") + c["name"] + (f" — {c['detail']}" if c.get("detail") != "" else ""))
            if not c["pass"]:
                failed += 1

        print("截图：")
        print(" ", cdp.shot("list-head"))
        try:
            cdp.ev("""
(() => {
  import('/js/components/app-dialog.js').then((m) => m.showConfirm({ title: '弹层键盘自检', message: '', cancelText: '取消', confirmText: '确定' }));
  return true;
})()
""")
            time.sleep(0.35)
            print(" ", cdp.shot("dialog"))
        except Exception:
            pass

        print(f"结果：{len(out['checks']) - failed}/{len(out['checks'])} 通过，{failed} 失败")
        if out.get("errors"):
            print("运行期异常：", out["errors"])
        return 1 if failed else 0
    finally:
        if cdp:
            cdp.close()
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except Exception:
            proc.kill()
        if server:
            server.terminate()


if __name__ == "__main__":
    sys.exit(main())
