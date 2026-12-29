#!/usr/bin/env python3
# ==========================================
# tests/browser/gs_031.py
# 内置示例谱回归：首次空库注入、去重、删除不补、清空后重现
#
# 用法（仓库根目录）：
#   python tests/browser/gs_031.py
#   GS_WIDTH=360 python tests/browser/gs_031.py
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
PORT = int(os.environ.get("GS_CDP_PORT", "9411"))
WIDTH = int(os.environ.get("GS_WIDTH", "360"))
HEIGHT = int(os.environ.get("GS_HEIGHT", "800"))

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
                if "error" in msg:
                    raise RuntimeError(json.dumps(msg["error"], ensure_ascii=False))
                return msg

    def ev(self, expression):
        res = self.cmd("Runtime.evaluate", {
            "expression": expression, "returnByValue": True, "awaitPromise": True,
        })["result"]
        if res.get("exceptionDetails"):
            raise RuntimeError(json.dumps(res["exceptionDetails"], ensure_ascii=False))
        return res.get("result", {}).get("value")

    def close(self):
        try:
            self.ws.close()
        except Exception:
            pass


TEST = r"""
(async () => {
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const waitFor = async (fn, timeout = 12000, step = 120) => {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const value = await fn();
      if (value) return value;
      await sleep(step);
    }
    return null;
  };
  const reader = document.querySelector('guitar-sheet-reader');
  const $ = (id) => reader.shadowRoot.getElementById(id);
  const out = {};
  const errors = [];
  const db = await import('/js/services/storage/db.js');
  const bs = await import('/js/services/storage/builtin-samples.js');
  const bk = await import('/js/services/storage/backup.js');

  // DOM / 阅读器交互段：整段容错，任一交互失败不阻断后面的数据层回归
  try {
  await waitFor(async () => (await db.dbService.getScoreCount()) === 5, 20000);
  out.seedState = localStorage.getItem(bs.BUILTIN_SAMPLES_SEED_KEY);
  out.initialTab = document.querySelector('.tab-btn.active')?.getAttribute('data-target') || '';
  const scores = await db.dbService.getAllScores();
  out.count = scores.length;
  out.scores = scores.map((s) => ({
    name: s.name,
    tags: s.tags,
    format: s.format,
    pageCount: s.pageCount,
    type: s.fileBlob?.type || '',
    bytes: s.fileBlob?.size || 0,
    hash: (s.fileHash || '').split(':')[0]
  }));
  out.names = scores.map((s) => s.name);

  document.querySelector('.tab-btn[data-target="view-reader"]').click();
  reader.loadShelf();
  await waitFor(() => reader.shadowRoot.querySelectorAll('.score-card').length === 5, 8000);
  await sleep(300);
  const cards = Array.from(reader.shadowRoot.querySelectorAll('.score-card'));
  out.cards = cards.map((card) => ({
    name: card.querySelector('.score-name')?.textContent || '',
    meta: card.querySelector('.score-meta')?.textContent || '',
    tag: card.querySelector('.tag-badge')?.textContent || ''
  }));
  out.hasCovers = await waitFor(() => {
    // 卡片显示名已去扩展名（scoreTitleOf）
    const names = ['示例-两页和弦图', '示例-单页和弦图'];
    return names.every((name) => {
      const card = cards.find((item) => item.querySelector('.score-name')?.textContent === name);
      const img = card?.querySelector('.score-cover.has-cover img');
      return img && img.complete && img.naturalWidth > 0;
    });
  }, 20000);

  const openCard = async (name) => {
    const card = Array.from(reader.shadowRoot.querySelectorAll('.score-card'))
      .find((item) => item.querySelector('.score-name')?.textContent === name);
    card.click();
    await waitFor(() => reader.classList.contains('reading'), 8000);
    return card;
  };
  const closeReader = async () => {
    $('btnBack').click();
    await waitFor(() => !reader.classList.contains('reading'), 8000);
    await sleep(250);
  };

  await openCard('示例-单页和弦图');
  await waitFor(() => reader.currentFormat === 'image' && reader.totalPages === 1, 15000);
  await sleep(400);
  out.pngReader = {
    format: reader.currentFormat,
    pages: reader.totalPages,
    fullscreen: reader.fullscreen,
    single: reader.classList.contains('single-page-fullscreen'),
    hostTop: Math.round(reader.getBoundingClientRect().top),
    hostHeight: Math.round(reader.getBoundingClientRect().height),
    viewportHeight: window.innerHeight,
    imageWidth: reader.shadowRoot.querySelector('.content-container img')?.naturalWidth || 0
  };
  await closeReader();

  await openCard('示例-两页和弦图');
  await waitFor(() => reader.currentFormat === 'pdf' && reader.totalPages === 2, 20000);
  await sleep(400);
  out.pdfReader = {
    format: reader.currentFormat,
    pages: reader.totalPages,
    fullscreen: reader.fullscreen,
    single: reader.classList.contains('single-page-fullscreen'),
    toolbar: getComputedStyle($('readerToolbar')).display,
    toolbarHeight: Math.round($('readerToolbar').getBoundingClientRect().height)
  };
  await closeReader();

  // GTM 属可播放谱（PLAYABLE_EXTENSIONS 含 gtm）：现行交互是点卡片直接
  // openGpLiteFromScore → 整页跳转 gp-lite/player.html（sheet-reader.js L1393-1407、
  // L2534-2569）；旧 .card-source-btn 已在 f623215 / 908bf59 重构中移除、不再经 openScore，
  // 故这里不实际点击（会销毁本页上下文、阻断数据层），只验证卡片 meta 与可播放识别。
  const gtmCard = Array.from(reader.shadowRoot.querySelectorAll('.score-card'))
    .find((item) => item.querySelector('.score-name')?.textContent === '示例-八小节弹唱骨架');
  const gtmPlayable = await import('/js/services/score/score-format.js')
    .then((m) => m.isGpLiteScore('示例-八小节弹唱骨架.gtm'))
    .catch(() => false);
  out.gtmCard = {
    meta: gtmCard?.querySelector('.score-meta')?.textContent || '',
    hasCard: !!gtmCard,
    playableRecognized: gtmPlayable,
    sourceBtnRemoved: !gtmCard?.querySelector('.card-source-btn')
  };
  } catch (e) {
    errors.push('dom: ' + (e && e.stack || e));
  }

  // 数据层状态机 / 备份恢复：整段容错，异常记入 errors，不影响 out 返回
  try {
  // 删除后不再自动补：标记仍是 done 时，空库也不注入
  await db.dbService.clearAllData();
  const afterDelete = await bs.seedBuiltinSamples();
  out.noReseed = { result: afterDelete, count: await db.dbService.getScoreCount() };

  // 清空 App 数据：标记清掉后，下次播种应恢复 5 份
  bs.clearBuiltinSamplesSeed();
  const reseed = await bs.seedBuiltinSamples();
  out.reseed = { result: reseed, count: await db.dbService.getScoreCount() };

  // 播种中断：标记为 seeding 且缺 1 份时，下一次只补缺的
  const seeded = await db.dbService.getAllScores();
  await db.dbService.deleteScore(seeded[0].id);
  localStorage.setItem(bs.BUILTIN_SAMPLES_SEED_KEY, 'seeding');
  const retry = await bs.seedBuiltinSamples();
  out.retry = { result: retry, count: await db.dbService.getScoreCount() };

  // 已有乐谱用户升级：空标记 + 非空书架不应塞入示例
  await db.dbService.clearAllData();
  await db.dbService.addScore('用户自己的谱.txt',
    new File(['{title: 自己的谱}\n[C]自己的歌\n'], '用户自己的谱.txt', { type: 'text/plain' }),
    { tags: [] });
  bs.clearBuiltinSamplesSeed();
  const existingUser = await bs.seedBuiltinSamples();
  const existingScores = await db.dbService.getAllScores();
  out.existingUser = {
    result: existingUser,
    count: existingScores.length,
    names: existingScores.map((s) => s.name),
    marker: localStorage.getItem(bs.BUILTIN_SAMPLES_SEED_KEY)
  };

  // 备份 / 恢复：样谱进入备份，恢复后不重复，标记仍为 done
  await db.dbService.clearAllData();
  bs.clearBuiltinSamplesSeed();
  await bs.seedBuiltinSamples();
  const backup = await bk.buildBackupPayload();
  await db.dbService.clearAllData();
  const restored = await bk.restoreBackup(backup);
  const restoredScores = await db.dbService.getAllScores();
  const afterRestore = await bs.seedBuiltinSamples();
  out.backup = {
    scores: backup.scores.length,
    restored: restored.scores,
    count: restoredScores.length,
    names: restoredScores.map((s) => s.name),
    afterRestore,
    marker: localStorage.getItem(bs.BUILTIN_SAMPLES_SEED_KEY)
  };
  } catch (e) {
    errors.push('data: ' + (e && e.stack || e));
  }

  out.errors = errors;
  return out;
})()
"""


def main():
    server = start_server()
    profile = tempfile.mkdtemp(prefix="gs-browser-031-")
    browser = pick_browser()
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
            if cdp.ev("!!document.querySelector('guitar-sheet-reader')?.shadowRoot"):
                break
            time.sleep(0.25)

        out = cdp.ev(TEST)
        print(json.dumps(out, ensure_ascii=False, indent=2))

        checks = []

        def check(name, cond, detail=""):
            checks.append((name, bool(cond), detail))

        names_expected = [
            "示例-八小节弹唱骨架.gtm",
            "示例-晨练和弦.cho",
            "示例-小星星.txt",
            "示例-两页和弦图.pdf",
            "示例-单页和弦图.png",
        ]
        scores = out.get("scores") or []
        cards = out.get("cards") or []
        png = out.get("pngReader") or {}
        pdf = out.get("pdfReader") or {}
        gtm = out.get("gtmCard") or {}
        no_reseed = out.get("noReseed") or {}
        reseed = out.get("reseed") or {}
        retry = out.get("retry") or {}
        existing = out.get("existingUser") or {}
        backup = out.get("backup") or {}

        check("种子标记 done", out.get("seedState") == "done", out.get("seedState"))
        check("初始 Tab 为乐谱", out.get("initialTab") == "view-reader", out.get("initialTab"))
        check("首次播种 5 份", out.get("count") == 5, out.get("count"))
        check("样谱名称顺序", out.get("names") == names_expected, out.get("names"))
        check("标签均为示例", all(i.get("tags") == ["示例"] for i in scores), [i.get("tags") for i in scores])
        check("格式顺序 text/text/text/pdf/image", [i.get("format") for i in scores] == ["text", "text", "text", "pdf", "image"], [i.get("format") for i in scores])
        check("页数顺序 0/0/0/2/1", [i.get("pageCount") for i in scores] == [0, 0, 0, 2, 1], [i.get("pageCount") for i in scores])
        check("文件哈希算法合法", all(i.get("hash") in ("sha256", "fnv1a64") for i in scores), [i.get("hash") for i in scores])
        check("书架渲染 5 张卡片", len(cards) == 5, len(cards))
        check("卡片标签均为 #示例", all(c.get("tag") == "#示例" for c in cards), [c.get("tag") for c in cards])
        check("PDF/PNG 封面加载完成", out.get("hasCovers") is True, out.get("hasCovers"))
        check("PNG 阅读器 image/1 页", png.get("format") == "image" and png.get("pages") == 1, png)
        check("PNG 全屏单页", png.get("fullscreen") is True and png.get("single") is True, png)
        check("PNG 宿主高=视口高", abs((png.get("hostHeight") or 0) - (png.get("viewportHeight") or 0)) <= 1, png)
        check("PNG 图宽>200", (png.get("imageWidth") or 0) > 200, png.get("imageWidth"))
        check("PDF 阅读器 pdf/2 页", pdf.get("format") == "pdf" and pdf.get("pages") == 2, pdf)
        check("PDF 全屏非单页", pdf.get("fullscreen") is True and pdf.get("single") is False, pdf)
        check("PDF 顶栏 flex/44", pdf.get("toolbar") == "flex" and pdf.get("toolbarHeight") == 44, pdf)
        check("GTM 卡片 meta=GT", gtm.get("meta") == "GT", gtm)
        check("GTM 卡片存在且识别为可播放", gtm.get("hasCard") is True and gtm.get("playableRecognized") is True, gtm)
        check("旧 .card-source-btn 已移除", gtm.get("sourceBtnRemoved") is True, gtm)
        check("删除后不自动补(added0/count0)", (no_reseed.get("result") or {}).get("added") == 0 and no_reseed.get("count") == 0, no_reseed)
        check("清标记后重新播种 5", (reseed.get("result") or {}).get("added") == 5 and reseed.get("count") == 5, reseed)
        check("seeding 中断只补缺 1", (retry.get("result") or {}).get("added") == 1 and retry.get("count") == 5, retry)
        check("老用户不塞示例(added0/count1)", (existing.get("result") or {}).get("added") == 0 and existing.get("count") == 1, existing)
        check("老用户仅保留自己的谱", existing.get("names") == ["用户自己的谱.txt"], existing.get("names"))
        check("老用户标记 done", existing.get("marker") == "done", existing.get("marker"))
        check("备份 5 份/恢复 5 份", backup.get("scores") == 5 and backup.get("restored") == 5, backup)
        check("恢复后 5 份且名称一致", backup.get("count") == 5 and backup.get("names") == out.get("names"), backup)
        check("恢复后不重复且标记 done", (backup.get("afterRestore") or {}).get("added") == 0 and backup.get("marker") == "done", backup)
        check("JS 分段无异常", not out.get("errors"), out.get("errors"))

        for name, ok, detail in checks:
            print(("[PASS] " if ok else "[FAIL] ") + name + ("" if ok else f" — {json.dumps(detail, ensure_ascii=False)[:300]}"))
        n_fail = sum(1 for _, ok, _ in checks if not ok)
        print(f"\n{len(checks) - n_fail}/{len(checks)} 通过")
        if n_fail:
            sys.exit(1)
    finally:
        if cdp:
            cdp.close()
        proc.terminate()
        if server:
            server.terminate()


if __name__ == "__main__":
    main()

