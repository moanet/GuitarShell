#!/usr/bin/env python3
# ==========================================
# tests/browser/gs_016.py
# 0.1.6 浏览器回归：PDF 页段拆分建卡
#
# 依赖：
#   pip install websocket-client
#
# 用法（仓库根目录）：
#   python tests/browser/gs_016.py
#   GS_BROWSER="C:\...\msedge.exe" python tests/browser/gs_016.py
#   GS_BASE_URL=http://127.0.0.1:8123/ python tests/browser/gs_016.py
#   GS_WIDTH=360 python tests/browser/gs_016.py
#
# 脚本会自动探测 Edge / Chrome；本地静态服务没起时会自动拉起并清理。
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
FIXTURE = ROOT / "tests" / "browser" / "fixtures" / "split-source.pdf"
BASE = os.environ.get("GS_BASE_URL", "http://127.0.0.1:8123/").rstrip("/") + "/"
PORT = int(os.environ.get("GS_CDP_PORT", "9352"))
WIDTH = int(os.environ.get("GS_WIDTH", "320"))

BROWSERS = [
    os.environ.get("GS_BROWSER", ""),
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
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
        cwd=str(ROOT),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    for _ in range(40):
        if reachable(BASE):
            return proc
        time.sleep(0.25)
    proc.terminate()
    raise RuntimeError(f"本地静态服务启动失败：{BASE}")


class CDP:
    def __init__(self, url):
        self.ws = create_connection(url, timeout=30)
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
            "expression": expression,
            "returnByValue": True,
            "awaitPromise": True,
        })["result"]
        if res.get("exceptionDetails"):
            raise RuntimeError(json.dumps(res["exceptionDetails"], ensure_ascii=False))
        return res.get("result", {}).get("value")

    def close(self):
        try:
            self.ws.close()
        except Exception:
            pass


def main():
    if not FIXTURE.exists():
        raise RuntimeError(f"缺少测试 PDF：{FIXTURE}")
    pdf_b64 = json.dumps(base64.b64encode(FIXTURE.read_bytes()).decode("ascii"))

    server = start_server()
    browser = pick_browser()
    profile = tempfile.mkdtemp(prefix="gs-browser-016-")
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
        cdp.cmd("Page.enable")
        cdp.cmd("Emulation.setDeviceMetricsOverride", {
            "width": WIDTH, "height": 800, "deviceScaleFactor": 1, "mobile": True,
        })
        # 等自定义元素升级且 initLogic 完成（loadShelf 已挂到实例）。仅等 shadowRoot
        # 会在冷启动慢 / 执行上下文重建时抢在组件初始化前，TEST 里报 loadShelf 不是函数。
        # 串行全量 / Edge 冷启动高负载下早期 CDP 上下文可能重建：不吞异常，记录最后一次
        # 探针与异常，超时把现场带进错误，避免只得到一句无诊断的「30s 不可用」。
        reader_probe = (
            "JSON.stringify({rs:document.readyState,href:location.href,"
            "ce:!!customElements.get('guitar-sheet-reader'),"
            "has:!!document.querySelector('guitar-sheet-reader'),"
            "shadow:!!(document.querySelector('guitar-sheet-reader')||{}).shadowRoot,"
            "ls:typeof (document.querySelector('guitar-sheet-reader')||{}).loadShelf})"
        )
        reader_ready = False
        last_probe = None
        last_err = None
        for _ in range(240):  # 60s：给串行高负载 / 冷启动留就绪余量（非断言阈值）
            try:
                probe = json.loads(cdp.ev(reader_probe))
                last_probe = probe
                if probe.get("ls") == "function":
                    reader_ready = True
                    break
            except Exception as e:
                last_err = repr(e)
            time.sleep(0.25)
        if not reader_ready:
            raise RuntimeError(
                "guitar-sheet-reader 未在 60s 内完成初始化（loadShelf 不可用）；"
                f"last_probe={last_probe!r} last_err={last_err!r}"
            )

        out1 = cdp.ev(r"""
(async () => {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const out = {};
  const b64 = __PDF_B64__;
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const pdfBlob = new Blob([bytes], { type: 'application/pdf' });

  // 用 App 自己的 dbService（openDB 固定 version 4 并在 upgrade 建表），避免裸
  // indexedDB.open 省略 version 时在全新 profile 抢建无 scores store 的空库（启动竞态
  // NotFoundError：App boot 的 seedBuiltinSamples 尚未完成 upgrade）。
  const dbService = (await import('/js/services/storage/db.js')).dbService;
  // 等 App 启动播种结束（标记 done），避免脚本清空后启动 seed 又把内置样谱插回书架。
  for (let i = 0; i < 120 && localStorage.getItem('gs-builtin-samples-seeded') !== 'done'; i++) {
    await sleep(100);
  }
  await dbService.clearAllData();
  await dbService.addScore('三页测试.pdf', pdfBlob, {
    tags: ['练习', '待练'], fileHash: 'split-fixture'
  });

  document.querySelector('.tab-btn[data-target="view-reader"]').click();
  const r = document.querySelector('guitar-sheet-reader');
  await sleep(120); await r.loadShelf(); await sleep(160);
  const sr = r.shadowRoot;
  sr.querySelector('.score-card').click();

  for (let i = 0; i < 60; i++) {
    if (r.pdfDoc && r.pdfDoc.numPages === 3) break;
    await sleep(100);
  }

  const viewer = sr.querySelector('#viewer');
  const box2 = sr.querySelector('.page-box[data-page="2"]');
  const top = box2.getBoundingClientRect().top - viewer.getBoundingClientRect().top + viewer.scrollTop;
  viewer.scrollTop = top + box2.offsetHeight * 0.5 - viewer.clientHeight * 0.5;
  await sleep(160);

  const btnSplit = sr.querySelector('#btnSplit');
  const btnMore = sr.querySelector('#btnMore');
  const readerMore = sr.querySelector('#readerMore');
  out.pdfReady = r.pdfDoc ? r.pdfDoc.numPages : 0;

  // 拆分入口收在顶栏「更多」下拉菜单（#readerMore 默认 hidden；CSS .reader-more[hidden]{display:none}）。
  // 按真实用户路径先展开菜单，再测菜单项可见性与命中；命中兼容按钮内 svg/span 子元素。
  const splitSelfDisplay = getComputedStyle(btnSplit).display;
  const menuHiddenBefore = readerMore.hidden;
  btnMore.click();
  for (let i = 0; i < 30 && readerMore.hidden; i++) await sleep(40);
  await sleep(180);
  const menuOpen = !readerMore.hidden;
  const btnRect = btnSplit.getBoundingClientRect();
  const cx = btnRect.left + btnRect.width / 2;
  const cy = btnRect.top + btnRect.height / 2;
  const btnHit = sr.elementFromPoint(cx, cy);
  const hitInside = !!btnHit && (btnHit === btnSplit || btnSplit.contains(btnHit));
  const hitTag = btnHit
    ? btnHit.tagName.toLowerCase() + (btnHit.id ? '#' + btnHit.id : '')
      + (typeof btnHit.className === 'string' && btnHit.className ? '.' + btnHit.className.trim().split(/\s+/).join('.') : '')
    : null;
  out.toolbar = {
    selfDisplay: splitSelfDisplay,
    menuHiddenBefore,
    menuOpen,
    rect: { left: Math.round(btnRect.left), top: Math.round(btnRect.top), width: Math.round(btnRect.width), height: Math.round(btnRect.height) },
    hitTag,
    hit: hitInside,
    inViewport: btnRect.width > 0 && btnRect.height > 0
      && btnRect.left >= 0 && btnRect.right <= innerWidth
      && btnRect.top >= 0 && btnRect.bottom <= innerHeight
  };

  btnSplit.click(); await sleep(120);
  const box = sr.querySelector('.split-box');
  const boxRect = box.getBoundingClientRect();
  const confirmRect = sr.querySelector('#splitConfirm').getBoundingClientRect();
  const confirmHit = sr.elementFromPoint(confirmRect.left + confirmRect.width / 2, confirmRect.top + confirmRect.height / 2);
  out.open = {
    modal: sr.querySelector('#splitModalMask').classList.contains('show'),
    start: sr.querySelector('#splitStart').value,
    end: sr.querySelector('#splitEnd').value,
    max: sr.querySelector('#splitStart').getAttribute('max'),
    hint: sr.querySelector('#splitRangeHint').textContent,
    error: sr.querySelector('#splitRangeHint').classList.contains('error'),
    confirmDisabled: sr.querySelector('#splitConfirm').disabled,
    confirmHit: confirmHit?.id === 'splitConfirm',
    boxWidth: boxRect.width,
    boxRight: boxRect.right,
    boxOverflow: box.scrollWidth > box.clientWidth,
    inputFocused: sr.activeElement?.id === 'splitStart'
  };

  await sleep(650);
  const sc = sr.querySelector('#splitStartCanvas');
  const ec = sr.querySelector('#splitEndCanvas');
  const previewStart = sr.querySelector('#splitPreviewStart').getBoundingClientRect();
  const previewEnd = sr.querySelector('#splitPreviewEnd').getBoundingClientRect();
  out.preview = {
    startPage: sr.querySelector('#splitPreviewStartPage').textContent,
    endPage: sr.querySelector('#splitPreviewEndPage').textContent,
    startRendered: !sc.hidden && sc.width > 0 && sc.height > 0,
    endRendered: !ec.hidden && ec.width > 0 && ec.height > 0,
    startEmptyDisplay: getComputedStyle(sr.querySelector('#splitStartEmpty')).display,
    endEmptyDisplay: getComputedStyle(sr.querySelector('#splitEndEmpty')).display,
    startSize: { w: Math.round(previewStart.width), h: Math.round(previewStart.height) },
    endSize: { w: Math.round(previewEnd.width), h: Math.round(previewEnd.height) },
    inViewport: previewStart.left >= 0 && previewEnd.right <= innerWidth
  };

  sr.querySelector('#splitPreviewStart').click(); await sleep(90);
  out.picker = {
    open: sr.querySelector('#splitPickerMask').classList.contains('show'),
    title: sr.querySelector('#splitPickerTitle').textContent,
    current: sr.querySelector('#splitPickerCurrent').textContent,
    count: sr.querySelectorAll('#splitPickerGrid .split-page-btn').length,
    selected: sr.querySelector('#splitPickerGrid .split-page-btn.selected')?.textContent || '',
    gridOverflow: (() => {
      const g = sr.querySelector('#splitPickerGrid');
      return g.scrollWidth > g.clientWidth;
    })()
  };
  sr.querySelector('#splitPickerCancel').click(); await sleep(70);
  out.picker.closed = !sr.querySelector('#splitPickerMask').classList.contains('show');
  return out;
})()
""".replace("__PDF_B64__", pdf_b64))

        checks = []

        def check(name, cond, detail=""):
            checks.append((name, bool(cond), detail))

        print(json.dumps(out1, ensure_ascii=False, indent=2))

        tb = out1.get("toolbar") or {}
        op = out1.get("open") or {}
        pv = out1.get("preview") or {}
        pk = out1.get("picker") or {}

        check("PDF 就绪 3 页", out1.get("pdfReady") == 3, out1.get("pdfReady"))
        check("拆分钮自身 display 非 none", tb.get("selfDisplay") not in (None, "none"), tb)
        check("展开前更多菜单为 hidden", tb.get("menuHiddenBefore") is True, tb)
        check("点更多后菜单展开", tb.get("menuOpen") is True, tb)
        check("拆分钮在视口内且尺寸非零", tb.get("inViewport") is True, tb)
        check("拆分钮中心命中自身或子元素", tb.get("hit") is True, tb.get("hitTag"))
        check("拆分弹窗打开", op.get("modal") is True, op)
        check("起始页默认当前页 2", op.get("start") == "2", op.get("start"))
        check("结束页默认当前页 2", op.get("end") == "2", op.get("end"))
        check("页数上限 max=3", op.get("max") == "3", op.get("max"))
        check("范围提示含第 2–2 页", "第 2–2 页" in (op.get("hint") or ""), op.get("hint"))
        check("范围无错误态", op.get("error") is False, op.get("error"))
        check("确认钮可用", op.get("confirmDisabled") is False, op.get("confirmDisabled"))
        check("确认钮中心命中", op.get("confirmHit") is True, op.get("confirmHit"))
        check("弹窗宽度≤320", (op.get("boxWidth") or 0) <= WIDTH, op.get("boxWidth"))
        check("弹窗右缘≤320", (op.get("boxRight") or 0) <= WIDTH, op.get("boxRight"))
        check("弹窗无横向溢出", op.get("boxOverflow") is False, op.get("boxOverflow"))
        check("打开时未自动聚焦输入框", op.get("inputFocused") is False, op.get("inputFocused"))
        check("预览起始页 P2", pv.get("startPage") == "P2", pv.get("startPage"))
        check("预览结束页 P2", pv.get("endPage") == "P2", pv.get("endPage"))
        check("起始预览已渲染", pv.get("startRendered") is True, pv.get("startRendered"))
        check("结束预览已渲染", pv.get("endRendered") is True, pv.get("endRendered"))
        check("起始空态隐藏", pv.get("startEmptyDisplay") == "none", pv.get("startEmptyDisplay"))
        check("结束空态隐藏", pv.get("endEmptyDisplay") == "none", pv.get("endEmptyDisplay"))
        check("预览在视口内", pv.get("inViewport") is True, pv.get("inViewport"))
        check("页选择器打开", pk.get("open") is True, pk)
        check("选择器标题为选择起始页", pk.get("title") == "选择起始页", pk.get("title"))
        check("选择器当前页含 P2", "P2" in (pk.get("current") or ""), pk.get("current"))
        check("选择器共 3 页", pk.get("count") == 3, pk.get("count"))
        check("选择器选中第 2 页", pk.get("selected") == "2", pk.get("selected"))
        check("选择器网格无溢出", pk.get("gridOverflow") is False, pk.get("gridOverflow"))
        check("选择器取消后关闭", pk.get("closed") is True, pk.get("closed"))

        shot = cdp.cmd("Page.captureScreenshot", {"format": "png"})
        shot_path = Path(tempfile.gettempdir()) / f"gs_016_{WIDTH}_split.png"
        shot_path.write_bytes(base64.b64decode(shot["result"]["data"]))

        cdp.ev(r"""
(async () => {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const sr = document.querySelector('guitar-sheet-reader').shadowRoot;
  sr.querySelector('#splitPreviewStart').click();
  await sleep(160);
})()
""")
        picker_shot = cdp.cmd("Page.captureScreenshot", {"format": "png"})
        picker_path = Path(tempfile.gettempdir()) / f"gs_016_{WIDTH}_picker.png"
        picker_path.write_bytes(base64.b64decode(picker_shot["result"]["data"]))
        cdp.ev("document.querySelector('guitar-sheet-reader').shadowRoot.querySelector('#splitPickerCancel').click()")

        out2 = cdp.ev(r"""
(async () => {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const out = {};
  const r = document.querySelector('guitar-sheet-reader');
  const sr = r.shadowRoot;
  const setRange = async (start, end) => {
    const a = sr.querySelector('#splitStart');
    const b = sr.querySelector('#splitEnd');
    a.value = String(start); a.dispatchEvent(new Event('input', { bubbles: true }));
    b.value = String(end); b.dispatchEvent(new Event('input', { bubbles: true }));
    await sleep(60);
  };
  const rangeState = () => ({
    disabled: sr.querySelector('#splitConfirm').disabled,
    error: sr.querySelector('#splitRangeHint').classList.contains('error'),
    hint: sr.querySelector('#splitRangeHint').textContent,
    start: sr.querySelector('#splitStart').value,
    end: sr.querySelector('#splitEnd').value
  });

  await setRange(0, 2); out.zero = rangeState();
  await setRange(2, 4); out.over = rangeState();
  await setRange(3, 2); out.reverse = rangeState();
  sr.querySelector('#splitPreviewStart').click(); await sleep(80);
  sr.querySelector('#splitPickerGrid .split-page-btn[data-page="3"]').click(); await sleep(80);
  out.pickStart = rangeState();
  sr.querySelector('#splitPreviewEnd').click(); await sleep(80);
  sr.querySelector('#splitPickerGrid .split-page-btn[data-page="1"]').click(); await sleep(80);
  out.pickEnd = rangeState();
  await setRange(2, 3);
  out.valid = {
    ...rangeState(),
    name: sr.querySelector('#splitName').value,
    hint: sr.querySelector('#splitRangeHint').textContent
  };
  sr.querySelector('#splitConfirm').click();

  const db = await new Promise((res, rej) => {
    const q = indexedDB.open('GuitarShellDB');
    q.onsuccess = () => res(q.result);
    q.onerror = () => rej(q.error);
  });
  const getAll = () => new Promise((res, rej) => {
    const tx = db.transaction('scores', 'readonly');
    const req = tx.objectStore('scores').getAll();
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });

  for (let i = 0; i < 80; i++) {
    const rows = await getAll();
    if (rows.length === 2) break;
    await sleep(100);
  }
  const rows = await getAll();
  const original = rows.find((x) => x.name === '三页测试.pdf');
  const split = rows.find((x) => x.name === '三页测试 · P2-3.pdf');
  out.created = {
    count: rows.length,
    names: rows.map((x) => x.name),
    toast: sr.querySelector('#toast').textContent,
    modalClosed: !sr.querySelector('#splitModalMask').classList.contains('show'),
    confirmDisabled: sr.querySelector('#splitConfirm').disabled,
    loading: sr.querySelector('#loading')?.classList.contains('show'),
    hint: sr.querySelector('#splitRangeHint').textContent
  };
  const dlg = document.querySelector('guitar-dialog');
  if (dlg && dlg.shadowRoot) {
    const m = dlg.shadowRoot.querySelector('.mask');
    out.created.dialog = {
      open: m?.classList.contains('show'),
      title: dlg.shadowRoot.querySelector('#dlgTitle')?.textContent,
      message: dlg.shadowRoot.querySelector('#dlgMessage')?.textContent
    };
  }
  if (!original || !split) return out;
  const { PDFDocument } = await import('/js/lib/pdf-lib.esm.min.js');
  const originalDoc = await PDFDocument.load(await original.fileBlob.arrayBuffer());
  const splitDoc = await PDFDocument.load(await split.fileBlob.arrayBuffer());

  out.created.pages = { original: originalDoc.getPageCount(), split: splitDoc.getPageCount() };
  out.created.originalTags = original.tags;
  out.created.splitTags = split.tags;
  out.created.splitHashLength = (split.fileHash || '').length;

  sr.querySelector('#btnBack').click();
  for (let i = 0; i < 40; i++) {
    if (sr.querySelector('#shelfView').style.display !== 'none') break;
    await sleep(100);
  }
  const cards = Array.from(sr.querySelectorAll('.score-card'));
  const newCard = cards.find((c) => c.querySelector('.score-name').textContent === '三页测试 · P2-3');
  newCard.click();
  for (let i = 0; i < 60; i++) {
    if (r.pdfDoc && r.pdfDoc.numPages === 2) break;
    await sleep(100);
  }
  out.reopen = {
    opened: r.pdfDoc ? r.pdfDoc.numPages : 0,
    splitVisible: getComputedStyle(sr.querySelector('#btnSplit')).display !== 'none',
    currentName: r.currentFileName
  };

  sr.querySelector('#btnBookmarks').click(); await sleep(80);
  sr.querySelector('#bmAdd').click(); await sleep(150);
  sr.querySelector('#bmClose').click();
  out.bookmark = { count: r.bookmarks.length };

  const viewer = sr.querySelector('#viewer');
  const page2 = sr.querySelector('.page-box[data-page="2"]');
  const p2top = page2.getBoundingClientRect().top - viewer.getBoundingClientRect().top + viewer.scrollTop;
  viewer.scrollTop = p2top + page2.offsetHeight * 0.5 - viewer.clientHeight * 0.5;
  await sleep(150);
  sr.querySelector('#btnSavePos').click(); await sleep(250);
  const saved = (await getAll()).find((x) => x.name === '三页测试 · P2-3.pdf');
  out.progress = { page: saved.lastReadPage, toast: sr.querySelector('#toast').textContent };

  sr.querySelector('#btnSplit').click(); await sleep(120);
  const rsStart = sr.querySelector('#splitStart');
  const rsEnd = sr.querySelector('#splitEnd');
  out.resplit = { max: rsEnd.max, start: rsStart.value, end: rsEnd.value };
  rsStart.value = '1'; rsStart.dispatchEvent(new Event('input', { bubbles: true }));
  rsEnd.value = '1'; rsEnd.dispatchEvent(new Event('input', { bubbles: true }));
  await sleep(80);
  out.resplit.name = sr.querySelector('#splitName').value;
  sr.querySelector('#splitConfirm').click();
  for (let i = 0; i < 80; i++) {
    if ((await getAll()).length === 3) break;
    await sleep(100);
  }
  const rsRows = await getAll();
  const rsCard = rsRows.find((x) => x.name === '三页测试 · P2-3 · P1.pdf');
  out.resplit.count = rsRows.length;
  out.resplit.createdName = rsCard ? rsCard.name : '';
  if (rsCard) {
    const rsDoc = await PDFDocument.load(await rsCard.fileBlob.arrayBuffer());
    out.resplit.pageCount = rsDoc.getPageCount();
  }

  sr.querySelector('#btnBack').click();
  for (let i = 0; i < 40; i++) {
    if (sr.querySelector('#shelfView').style.display !== 'none') break;
    await sleep(100);
  }
  await new Promise((res, rej) => {
    const tx = db.transaction('scores', 'readwrite');
    tx.objectStore('scores').add({
      name: '图片测试.png', createdAt: Date.now(), updatedAt: Date.now(),
      tags: [], fileBlob: new Blob(['x'], { type: 'image/png' }), fileHash: 'image-fixture'
    });
    tx.oncomplete = res; tx.onerror = () => rej(tx.error);
  });
  await r.loadShelf(); await sleep(100);
  const imgCard = Array.from(sr.querySelectorAll('.score-card'))
    .find((c) => c.querySelector('.score-name').textContent === '图片测试');
  imgCard.click(); await sleep(250);
  out.image = {
    splitDisplay: getComputedStyle(sr.querySelector('#btnSplit')).display,
    currentName: r.currentFileName
  };

  let badError = '';
  try {
    const mod = await import('/js/services/score/pdf-split.js');
    await mod.splitPdfPages(new Blob(['not a pdf'], { type: 'application/pdf' }), 1, 1);
  } catch (err) {
    badError = err.message || String(err);
  }
  out.badPdf = { error: badError };
  out.finalCount = (await getAll()).length;
  return out;
})()
""")

        print(json.dumps(out2, ensure_ascii=False, indent=2))

        z = out2.get("zero") or {}
        ov = out2.get("over") or {}
        rv = out2.get("reverse") or {}
        ps = out2.get("pickStart") or {}
        pe = out2.get("pickEnd") or {}
        valid = out2.get("valid") or {}
        created = out2.get("created") or {}
        pages = created.get("pages") or {}
        reopen = out2.get("reopen") or {}
        bookmark = out2.get("bookmark") or {}
        progress = out2.get("progress") or {}
        resplit = out2.get("resplit") or {}
        image = out2.get("image") or {}
        bad = out2.get("badPdf") or {}

        check("拆分建卡写入 2 条", created.get("count") == 2, created.get("count"))
        check("非法起始页禁用并报错", z.get("disabled") is True and z.get("error") is True and "起始页必须是" in (z.get("hint") or ""), z)
        check("超范围结束页禁用并报错", ov.get("disabled") is True and ov.get("error") is True and "结束页必须是" in (ov.get("hint") or ""), ov)
        check("倒序范围不报错且归一为 2-2", rv.get("disabled") is False and rv.get("error") is False and rv.get("start") == "2" and rv.get("end") == "2" and "第 2–2 页" in (rv.get("hint") or ""), rv)
        check("选择器选起始页 3", ps.get("start") == "3" and ps.get("end") == "3", ps)
        check("选择器选结束页 1", pe.get("start") == "1" and pe.get("end") == "1", pe)
        check("合法范围可建卡且命名 P2-3", valid.get("disabled") is False and valid.get("error") is False and valid.get("name") == "三页测试 · P2-3" and "共 2 页" in (valid.get("hint") or ""), valid)
        check("原谱 3 页/拆分卡 2 页", pages.get("original") == 3 and pages.get("split") == 2, pages)
        check("拆分卡沿用原标签", created.get("originalTags") == ["练习", "待练"] and created.get("splitTags") == ["练习", "待练"], created)
        check("拆分卡哈希长度 71(sha256:)", created.get("splitHashLength") == 71, created.get("splitHashLength"))
        check("建卡 toast 含已建卡/2 页", "已建卡" in (created.get("toast") or "") and "2 页" in (created.get("toast") or ""), created.get("toast"))
        check("建卡后弹窗关闭", created.get("modalClosed") is True, created.get("modalClosed"))
        check("重开拆分卡为 2 页", reopen.get("opened") == 2, reopen)
        check("重开后拆分钮可见", reopen.get("splitVisible") is True, reopen)
        check("重开当前名正确", reopen.get("currentName") == "三页测试 · P2-3", reopen.get("currentName"))
        check("书签新增 1 条", bookmark.get("count") == 1, bookmark)
        check("阅读进度保存到第 2 页", progress.get("page") == 2 and "已保存" in (progress.get("toast") or ""), progress)
        check("二次拆分 max=2/默认 2", resplit.get("max") == "2" and resplit.get("start") == "2", resplit)
        check("二次拆分命名 P2-3 · P1", resplit.get("name") == "三页测试 · P2-3 · P1", resplit.get("name"))
        check("二次拆分后共 3 条", resplit.get("count") == 3, resplit.get("count"))
        check("二次拆分卡文件名", resplit.get("createdName") == "三页测试 · P2-3 · P1.pdf", resplit.get("createdName"))
        check("二次拆分卡 1 页", resplit.get("pageCount") == 1, resplit.get("pageCount"))
        check("图片谱隐藏拆分钮", image.get("splitDisplay") == "none", image)
        check("图片谱当前名", image.get("currentName") == "图片测试", image.get("currentName"))
        check("坏 PDF 拆分报错", bool(bad.get("error")), bad)
        check("最终库内 4 条", out2.get("finalCount") == 4, out2.get("finalCount"))

        print(json.dumps({"screenshot": str(shot_path), "pickerScreenshot": str(picker_path)}, ensure_ascii=False, indent=2))
        for name, ok, detail in checks:
            print(("[PASS] " if ok else "[FAIL] ") + name + ("" if ok else f" — {json.dumps(detail, ensure_ascii=False)[:300]}"))
        n_fail = sum(1 for _, ok, _ in checks if not ok)
        print(f"\n{len(checks) - n_fail}/{len(checks)} 通过")
        if n_fail:
            sys.exit(1)
    finally:
        if cdp:
            cdp.close()
        try:
            proc.terminate()
        except Exception:
            pass
        if server:
            try:
                server.terminate()
            except Exception:
                pass


if __name__ == "__main__":
    main()
