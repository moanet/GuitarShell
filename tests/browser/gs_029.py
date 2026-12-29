#!/usr/bin/env python3
# ==========================================
# tests/browser/gs_029.py
# 0.3.6 阅读器外壳回归：顶栏 + 更多菜单、浮动工具组、进度条与触控热区
#
# 用法（仓库根目录）：
#   python tests/browser/gs_029.py
#   GS_WIDTH=320 python tests/browser/gs_029.py
#   GS_THEME=light python tests/browser/gs_029.py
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
PORT = int(os.environ.get("GS_CDP_PORT", "9398"))
WIDTH = int(os.environ.get("GS_WIDTH", "360"))
HEIGHT = int(os.environ.get("GS_HEIGHT", "800"))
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
        self.ws = create_connection(url, timeout=180)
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
        path = Path(tempfile.gettempdir()) / f"gs_029_{WIDTH}_{THEME}_{name}.png"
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
    const db = await import('/js/services/storage/db.js');
    await db.dbService.clearAllData();
    let reader = null;
    for (let i = 0; i < 60; i++) {
      reader = document.querySelector('guitar-sheet-reader');
      if (reader && reader.shadowRoot) break;
      await sleep(200);
    }
    if (!reader || !reader.shadowRoot) throw new Error('乐谱组件未就绪（12s 轮询后 shadowRoot 仍缺失）');
    document.querySelector('.tab-btn[data-target="view-reader"]').click();
    await sleep(250);
    const r = reader.shadowRoot;
    const $ = (id) => r.getElementById(id);
    const lines = Array.from({ length: 36 }, (_, i) => `第 ${i + 1} 行：这是一段用于阅读页外壳检查的歌词。`).join('\n');
    const txt = new File([
      '{title: 外壳检查}\n{artist: 本地}\n[主歌]\n[C]一闪一闪亮晶晶 [Am]满天都是小星星\n' + lines
    ], '外壳检查.txt', { type: 'text/plain' });
    $('inputSingleFile').onchange({ target: { id: 'inputSingleFile', files: [txt], value: '' } });
    for (let i = 0; i < 80; i++) {
      if (Array.from(r.querySelectorAll('.score-name')).some((el) => el.textContent === '外壳检查')) break;
      await sleep(100);
    }
    const card = Array.from(r.querySelectorAll('.score-card')).find((el) => el.querySelector('.score-name')?.textContent === '外壳检查');
    card.click();
    for (let i = 0; i < 80; i++) {
      if ($('contentContainer').querySelector('.text-sheet')) break;
      await sleep(100);
    }
    await sleep(400);

    const cs = (el, pseudo = null) => (el ? getComputedStyle(el, pseudo) : null);
    const rect = (el) => (el ? el.getBoundingClientRect() : null);
    const visible = (el) => !!el && cs(el).display !== 'none';
    const toolbar = $('readerToolbar');
    const readerMore = $('readerMore');
    const btnBack = $('btnBack');
    const btnTimer = $('btnTimer');
    const btnMore = $('btnMore');
    const readerTitle = $('readerTitle');
    const viewer = $('viewer');
    const toolbarRect = rect(toolbar);
    const viewerTop = viewer ? rect(viewer).top : null;
    const topButtons = toolbar ? Array.from(toolbar.querySelectorAll(':scope > .tool-btn')) : [];
    const backRect = rect(btnBack);
    const moreRect = rect(btnMore);
    const titleRect = rect(readerTitle);
    const zoomButtons = Array.from(r.querySelectorAll('.zoom-btn')).map(rect);
    const miniBtn = $('mmPlay');
    const mmStep = $('mmPlus');
    const pbClose = $('pbClose');
    const navPrev = $('navPrev');

    check('进入阅读态', reader.classList.contains('reading') && cs(toolbar)?.display === 'flex', reader.className);

    // 顶栏几何：高 44（min-height）、左右内边距 12
    check('顶栏高度 44', !!toolbarRect && Math.abs(toolbarRect.height - 44) <= 1, toolbarRect ? toolbarRect.height.toFixed(1) : '无顶栏');
    check('顶栏左右内边距 12', !!toolbar && cs(toolbar).paddingLeft === '12px' && cs(toolbar).paddingRight === '12px', toolbar ? `${cs(toolbar).paddingLeft}/${cs(toolbar).paddingRight}` : '无顶栏');
    check('顶栏四段为 返回/谱名/计时/更多', topButtons.length === 3 && topButtons[0] === btnBack && topButtons[1] === btnTimer && topButtons[2] === btnMore && !!readerTitle, `直接工具钮 ${topButtons.length}，谱名 ${!!readerTitle}`);
    check('顶栏与阅读区同底', !!toolbar && !!viewer && cs(toolbar).backgroundColor === cs(viewer).backgroundColor, `${cs(toolbar)?.backgroundColor}/${cs(viewer)?.backgroundColor}`);
    check('顶栏与内容无缝衔接', toolbarRect && viewerTop != null && Math.abs(viewerTop - toolbarRect.bottom) <= 1, `${viewerTop?.toFixed(1)}/${toolbarRect?.bottom.toFixed(1)}`);
    check('顶栏不溢出', !!toolbar && toolbar.scrollWidth <= toolbar.clientWidth + 1, `${toolbar?.scrollWidth}/${toolbar?.clientWidth}`);

    // 顶栏图标钮：40 视觉 / 44 热区（::after 上下 -2）、圆角 12、纯图标无标签、图标 18
    const topBtnInfo = topButtons.map((el) => {
      const box = rect(el);
      const svg = el.querySelector('.ti svg');
      const after = cs(el, '::after');
      return {
        h: box ? box.height : null, w: box ? box.width : null,
        radius: cs(el).borderRadius,
        afterContent: after ? after.content : null,
        afterTop: after ? after.top : null, afterBottom: after ? after.bottom : null,
        hasLabel: !!el.querySelector('.tl'),
        svgW: svg ? rect(svg).width : null,
        color: cs(el).color,
      };
    });
    check('顶栏按钮 40 视觉 / 44 热区', topBtnInfo.length === 3 && topBtnInfo.every((b) => b.h != null && Math.abs(b.h - 40) <= 1 && b.radius === '12px' && b.afterContent !== 'none' && b.afterTop === '-2px' && b.afterBottom === '-2px'), topBtnInfo.map((b) => `${b.w?.toFixed(0)}×${b.h?.toFixed(0)}/${b.radius}/${b.afterTop}`).join(','));
    check('顶栏按钮纯图标无标签且图标 18', topBtnInfo.every((b) => !b.hasLabel && b.svgW != null && Math.abs(b.svgW - 18) <= 1), topBtnInfo.map((b) => `label=${b.hasLabel}/svg=${b.svgW?.toFixed(0)}`).join(','));
    check('顶栏返回在左、更多在右、谱名弹性居中', !!backRect && !!moreRect && !!titleRect && Math.abs(backRect.left - (toolbarRect.left + 12)) <= 2 && Math.abs(moreRect.right - (toolbarRect.right - 12)) <= 2 && titleRect.left >= backRect.right - 2 && titleRect.right <= moreRect.left + 2 && titleRect.width > 100, `backL=${backRect?.left.toFixed(0)} moreR=${moreRect?.right.toFixed(0)} title=${titleRect?.left.toFixed(0)}-${titleRect?.right.toFixed(0)}`);
    check('顶栏图标统一主文字色', topBtnInfo.length === 3 && topBtnInfo.every((b) => b.color === topBtnInfo[0].color), topBtnInfo.map((b) => b.color).join(','));

    // 更多菜单 #readerMore：默认收起 → 点 ··· 展开 → 按谱型显隐 → 再点收起
    const menuItems = readerMore ? Array.from(readerMore.querySelectorAll('.tool-btn')) : [];
    check('更多菜单默认收起', !!readerMore && readerMore.hidden === true && cs(readerMore).display === 'none', readerMore ? `hidden=${readerMore.hidden}/display=${cs(readerMore).display}` : '无菜单');
    btnMore?.click();
    await sleep(60);
    const menuOpen = !!readerMore && readerMore.hidden === false && cs(readerMore).display !== 'none' && btnMore?.getAttribute('aria-expanded') === 'true';
    check('点更多展开菜单并置 aria-expanded', menuOpen, readerMore ? `hidden=${readerMore.hidden}/expanded=${btnMore?.getAttribute('aria-expanded')}` : '无菜单');

    const openMenuRect = rect(readerMore);
    const menuGap = openMenuRect && toolbarRect ? openMenuRect.top - toolbarRect.bottom : null;
    check('菜单贴合顶栏下方且在视口内', !!openMenuRect && menuGap != null && menuGap >= -1 && menuGap <= 12 && openMenuRect.right <= innerWidth + 1 && openMenuRect.left >= -1 && openMenuRect.width >= 160 && openMenuRect.width <= 222, openMenuRect ? `gap=${menuGap?.toFixed(0)} right=${openMenuRect.right.toFixed(0)} w=${openMenuRect.width.toFixed(0)}` : '无菜单');
    check('菜单右缘与更多钮对齐', !!openMenuRect && !!moreRect && Math.abs(openMenuRect.right - moreRect.right) <= 2, openMenuRect && moreRect ? `menuR=${openMenuRect.right.toFixed(0)} moreR=${moreRect.right.toFixed(0)}` : '缺元素');

    const itemState = (id) => {
      const el = $(id);
      return { el, shown: visible(el), display: el ? cs(el).display : '缺失' };
    };
    const logItem = itemState('btnLog');
    const saveItem = itemState('btnSavePos');
    const gpItem = itemState('btnGpLite');
    const bmItem = itemState('btnBookmarks');
    const splitItem = itemState('btnSplit');
    check('TXT 菜单显 打卡/存进度', logItem.shown && saveItem.shown, `打卡=${logItem.display} 存进度=${saveItem.display}`);
    check('TXT 菜单隐 GP-lite/书签/拆分', !gpItem.shown && !bmItem.shown && !splitItem.shown, `GP=${gpItem.display} 书签=${bmItem.display} 拆分=${splitItem.display}`);
    check('TXT 菜单可见项恰为 2', menuItems.filter(visible).length === 2, `可见 ${menuItems.filter(visible).length} 项`);

    const menuBtnInfo = [logItem, saveItem].filter((it) => it.shown).map((it) => {
      const el = it.el;
      const box = rect(el);
      const svg = el.querySelector('.ti svg');
      const label = el.querySelector('.tl');
      return { h: box ? box.height : null, radius: cs(el).borderRadius, dir: cs(el).flexDirection, svgW: svg ? rect(svg).width : null, labelFs: label ? cs(label).fontSize : null, labelText: label ? label.textContent : null };
    });
    check('菜单行 42 高/横向/圆角9/图标18/标签13', menuBtnInfo.length === 2 && menuBtnInfo.every((b) => b.h != null && Math.abs(b.h - 42) <= 1 && b.radius === '9px' && b.dir === 'row' && b.svgW != null && Math.abs(b.svgW - 18) <= 1 && b.labelFs === '13px'), menuBtnInfo.map((b) => `${b.labelText}:${b.h?.toFixed(0)}/${b.radius}/${b.dir}/svg${b.svgW?.toFixed(0)}/fs${b.labelFs}`).join(' | '));

    btnMore?.click();
    await sleep(60);
    check('再点更多收起菜单', !!readerMore && readerMore.hidden === true && btnMore?.getAttribute('aria-expanded') === 'false', `hidden=${readerMore?.hidden}/expanded=${btnMore?.getAttribute('aria-expanded')}`);

    // 阅读区其余控件（保留原断言，全部 null 兜底）
    check('翻页热区在工具栏下方', !!navPrev && rect(navPrev).top >= toolbarRect.bottom - 1, `${rect(navPrev)?.top.toFixed(1)}/${toolbarRect.bottom.toFixed(1)}`);
    check('缩放 +/− / 禅定锁均 44（3 个）', zoomButtons.length === 3 && zoomButtons.every((box) => box && Math.abs(box.width - 44) <= 1 && Math.abs(box.height - 44) <= 1), zoomButtons.map((box) => box ? `${box.width.toFixed(0)}×${box.height.toFixed(0)}` : 'null').join(','));
    check('迷你节拍器播放按钮 36 视觉 / 44 热区', !!miniBtn && parseFloat(cs(miniBtn).width) === 36 && cs(miniBtn, '::after').content !== 'none', `${miniBtn ? cs(miniBtn).width : '缺失'}/${miniBtn ? cs(miniBtn, '::after').content : ''}`);
    check('迷你节拍器步进 32 视觉 / 44 热区', !!mmStep && parseFloat(cs(mmStep).width) === 32 && cs(mmStep, '::after').content !== 'none', `${mmStep ? cs(mmStep).width : '缺失'}/${mmStep ? cs(mmStep, '::after').content : ''}`);
    check('进度条关闭 22 视觉 / 44 热区', !!pbClose && parseFloat(cs(pbClose).width) === 22 && cs(pbClose, '::after').content !== 'none', `${pbClose ? cs(pbClose).width : '缺失'}/${pbClose ? cs(pbClose, '::after').content : ''}`);
    check('阅读器 Toast 14 圆角', !!$('toast') && cs($('toast')).borderRadius === '14px', cs($('toast'))?.borderRadius);
    check('阅读页无横向溢出', document.documentElement.scrollWidth <= innerWidth + 1, `${document.documentElement.scrollWidth}/${innerWidth}`);
    check('运行期无异常', !window.__gsErrs029.length, JSON.stringify(window.__gsErrs029));
    return { checks, errors: window.__gsErrs029, meta: { width: innerWidth, theme: document.documentElement.dataset.theme } };
  } catch (err) {
    checks.push({ name: '测试脚本完成', pass: false, detail: String(err && err.stack || err) });
    return { checks, errors: [String(err && err.stack || err)], meta: { width: innerWidth } };
  }
})()
"""


def main():
    server = start_server()
    browser = pick_browser()
    profile = tempfile.mkdtemp(prefix="gs-browser-029-")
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
        # 与 gs_016/gs_027 对齐：冷启动 / 串行高负载下导航会重建执行上下文，缺 Page
        # domain 时 evaluate 可能落在旧上下文；轮询详细探针、不吞异常、超时 fail-fast。
        cdp.cmd("Page.enable")
        cdp.cmd("Emulation.setDeviceMetricsOverride", {
            "width": WIDTH, "height": HEIGHT, "deviceScaleFactor": 1, "mobile": True,
        })
        reader_probe = (
            "JSON.stringify({rs:document.readyState,href:location.href,"
            "has:!!document.querySelector('guitar-sheet-reader'),"
            "shadow:!!(document.querySelector('guitar-sheet-reader')||{}).shadowRoot,"
            "ce:!!customElements.get('guitar-sheet-reader')})"
        )
        reader_ready = False
        last_probe = None
        last_err = None
        for _ in range(240):  # 60s：串行高负载 / 冷启动就绪余量（非断言阈值）
            try:
                probe = json.loads(cdp.ev(reader_probe))
                last_probe = probe
                if probe.get("shadow"):
                    reader_ready = True
                    break
            except Exception as e:
                last_err = repr(e)
            time.sleep(0.25)
        if not reader_ready:
            raise RuntimeError(
                "guitar-sheet-reader 未在 60s 内就绪（shadowRoot 缺失）；"
                f"last_probe={last_probe!r} last_err={last_err!r}"
            )
        cdp.ev(f"document.documentElement.dataset.theme = '{THEME}'; true")
        time.sleep(0.3)

        cdp.ev("""
window.__gsErrs029 = [];
window.addEventListener('error', e => window.__gsErrs029.push(String(e.message || e.error)));
window.addEventListener('unhandledrejection', e => window.__gsErrs029.push(String(e.reason && e.reason.stack || e.reason)));
""")
        out = cdp.ev(TEST)

        failed = 0
        for c in out["checks"]:
            print(("[PASS] " if c["pass"] else "[FAIL] ") + c["name"] + (f" — {c['detail']}" if c.get("detail") != "" else ""))
            if not c["pass"]:
                failed += 1

        print("截图：")
        cdp.ev(f"document.documentElement.dataset.theme = '{THEME}'; var __r=document.querySelector('guitar-sheet-reader'); var __t=__r&&__r.shadowRoot&&__r.shadowRoot.getElementById('toast'); if(__t)__t.classList.remove('show'); true")
        time.sleep(0.25)
        print(" ", cdp.shot("reader"))

        print("")
        print(f"宽度 {WIDTH} / {THEME}：{'通过' if not failed else '失败 ' + str(failed)}")
        if out["errors"]:
            print("运行期异常：", json.dumps(out["errors"], ensure_ascii=False))
        if failed or out["errors"]:
            sys.exit(1)
    finally:
        if cdp:
            cdp.close()
        proc.terminate()
        if server:
            server.terminate()


if __name__ == "__main__":
    main()
