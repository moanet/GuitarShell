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
  const db = await import('/js/services/storage/db.js');
  const bs = await import('/js/services/storage/builtin-samples.js');
  const bk = await import('/js/services/storage/backup.js');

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
    const names = ['示例-两页和弦图.pdf', '示例-单页和弦图.png'];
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

  await openCard('示例-单页和弦图.png');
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

  await openCard('示例-两页和弦图.pdf');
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

  const gtmCard = Array.from(reader.shadowRoot.querySelectorAll('.score-card'))
    .find((item) => item.querySelector('.score-name')?.textContent === '示例-八小节弹唱骨架.gtm');
  out.gtmCard = {
    meta: gtmCard?.querySelector('.score-meta')?.textContent || '',
    source: getComputedStyle(gtmCard.querySelector('.card-source-btn')).display
  };
  gtmCard.querySelector('.card-source-btn').click();
  await waitFor(() => reader.classList.contains('reading'), 8000);
  await sleep(500);
  out.gtmReader = {
    format: reader.currentFormat,
    playable: getComputedStyle($('btnGpLite')).display,
    fullscreen: reader.fullscreen
  };
  await closeReader();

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

        assert out["seedState"] == "done", out
        assert out["initialTab"] == "view-reader", out
        assert out["count"] == 5, out
        assert out["names"] == [
            "示例-八小节弹唱骨架.gtm",
            "示例-晨练和弦.cho",
            "示例-小星星.txt",
            "示例-两页和弦图.pdf",
            "示例-单页和弦图.png",
        ], out
        assert all(item["tags"] == ["示例"] for item in out["scores"]), out
        assert [item["format"] for item in out["scores"]] == ["text", "text", "text", "pdf", "image"], out
        assert [item["pageCount"] for item in out["scores"]] == [0, 0, 0, 2, 1], out
        assert all(item["hash"] in ("sha256", "fnv1a64") for item in out["scores"]), out
        assert len(out["cards"]) == 5, out
        assert all(item["tag"] == "#示例" for item in out["cards"]), out
        assert out["hasCovers"] is True, out
        assert out["pngReader"]["format"] == "image" and out["pngReader"]["pages"] == 1, out
        assert out["pngReader"]["fullscreen"] is True and out["pngReader"]["single"] is True, out
        assert abs(out["pngReader"]["hostHeight"] - out["pngReader"]["viewportHeight"]) <= 1, out
        assert out["pngReader"]["imageWidth"] > 200, out
        assert out["pdfReader"]["format"] == "pdf" and out["pdfReader"]["pages"] == 2, out
        assert out["pdfReader"]["fullscreen"] is True and out["pdfReader"]["single"] is False, out
        assert out["pdfReader"]["toolbar"] == "flex" and out["pdfReader"]["toolbarHeight"] == 44, out
        assert out["gtmCard"]["meta"] == "GT" and out["gtmCard"]["source"] != "none", out
        assert out["gtmReader"]["playable"] == "flex" and out["gtmReader"]["fullscreen"] is True, out
        assert out["noReseed"]["result"]["added"] == 0 and out["noReseed"]["count"] == 0, out
        assert out["reseed"]["result"]["added"] == 5 and out["reseed"]["count"] == 5, out
        assert out["retry"]["result"]["added"] == 1 and out["retry"]["count"] == 5, out
        assert out["existingUser"]["result"]["added"] == 0 and out["existingUser"]["count"] == 1, out
        assert out["existingUser"]["names"] == ["用户自己的谱.txt"], out
        assert out["existingUser"]["marker"] == "done", out
        assert out["backup"]["scores"] == 5 and out["backup"]["restored"] == 5, out
        assert out["backup"]["count"] == 5 and out["backup"]["names"] == out["names"], out
        assert out["backup"]["afterRestore"]["added"] == 0 and out["backup"]["marker"] == "done", out
    finally:
        if cdp:
            cdp.close()
        proc.terminate()
        if server:
            server.terminate()


if __name__ == "__main__":
    main()
