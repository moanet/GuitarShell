#!/usr/bin/env python3
# ==========================================
# tests/browser/gs_032.py
# 跨页冒烟（D6 缺口）：书架 GTM / CHO 卡片主点击
#   → openGpLiteDraft 写 3 个 localStorage key + 整页跳 gp-lite/player.html?draft=1
#   → 播放页读草稿渲染（tab / chordpro 模式）、无未捕获脚本异常
#
# 用法（仓库根目录）：
#   python tests/browser/gs_032.py
#   GS_WIDTH=360 GS_HEIGHT=900 python tests/browser/gs_032.py
#
# 设计说明：
# - 这是 CDP 真实交互回归（不是单测），自动探测 Edge/Chrome、起 http.server 8123、
#   使用独立临时 profile，不碰日常浏览器数据。
# - 整页跳转发生在同一个 page target 内（同 origin，CDP WebSocket 不断）；导航瞬间
#   旧执行上下文被销毁，evaluate 会失败，故轮询 location.href / window.__m1 时用
#   ev_safe 容错，直到新文档就绪（等价于等 Page.frameNavigated 后的就绪窗口）。
# - 用 Page.addScriptToEvaluateOnNewDocument 在每个新文档 document_start 注入错误
#   收集器，跨页后读取 player 页的未捕获 error / unhandledrejection；资源 404 等
#   无 message 的错误单独记录、不判失败（favicon 等良性噪声）。
# - 数据用仓库内已被 gp-lite/bench/probe-v3-05.mjs 验证过的 fixture 注入（先清空
#   首次播种的 5 份内置样谱，避免卡片数量 / 同名干扰），不依赖内置样谱的播种时序。
# ==========================================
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
PORT = int(os.environ.get("GS_CDP_PORT", "9412"))
WIDTH = int(os.environ.get("GS_WIDTH", "360"))
HEIGHT = int(os.environ.get("GS_HEIGHT", "900"))

GTM_NAME = "first-study.gtm"
CHO_NAME = "chordpro-8bars.cho"
# 书架卡片显示名已去扩展名（scoreTitleOf），按 stem 匹配；文件与草稿 name 仍用完整名
GTM_STEM = "first-study"
CHO_STEM = "chordpro-8bars"
GTM_FIXTURE = ROOT / "gp-lite" / "songs" / GTM_NAME
CHO_FIXTURE = ROOT / "gp-lite" / "samples" / CHO_NAME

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

    def ev_safe(self, expression):
        """导航 / 执行上下文重建期间 evaluate 会失败，返回 None 让轮询继续。"""
        try:
            return self.ev(expression)
        except Exception:
            return None

    def close(self):
        try:
            self.ws.close()
        except Exception:
            pass


# 每个新文档 document_start 注入：脚本错误 / 未处理 rejection 计入 errs，
# 资源加载错误（无 message）计入 resErrs 仅诊断。
ADD_ERROR_HOOK = r"""
window.__gsErrs032 = [];
window.__gsResErrs032 = [];
window.addEventListener('error', function (e) {
  if (e && e.message) {
    window.__gsErrs032.push(String(e.message || (e.error && e.error.stack) || 'error'));
  } else if (e && e.target && e.target !== window) {
    window.__gsResErrs032.push(String(e.target.tagName || '') + ':' + String(e.target.src || e.target.href || ''));
  }
}, true);
window.addEventListener('unhandledrejection', function (e) {
  var r = e && e.reason;
  window.__gsErrs032.push(String((r && (r.stack || r.message)) || r || 'unhandledrejection'));
});
"""

# 主 App 书架就绪探针
APP_READY_JS = r"""
(() => {
  const reader = document.querySelector('guitar-sheet-reader');
  return !!(reader && reader.shadowRoot && reader.shadowRoot.getElementById('shelfView'));
})()
"""

# 切到乐谱 Tab 并重新加载书架
ENSURE_SHELF_JS = r"""
(async () => {
  const reader = document.querySelector('guitar-sheet-reader');
  const tab = document.querySelector('.tab-btn[data-target="view-reader"]');
  if (tab) tab.click();
  if (reader && reader.loadShelf) await reader.loadShelf();
  return true;
})()
"""

CARD_COUNT_JS = r"""
(() => {
  const reader = document.querySelector('guitar-sheet-reader');
  const cards = reader && reader.shadowRoot && reader.shadowRoot.querySelectorAll('.score-card');
  return cards ? cards.length : 0;
})()
"""

CARD_INFO_JS = r"""
(() => {
  const reader = document.querySelector('guitar-sheet-reader');
  if (!reader || !reader.shadowRoot) return [];
  return Array.from(reader.shadowRoot.querySelectorAll('.score-card')).map((card) => ({
    name: card.querySelector('.score-name')?.textContent || '',
    meta: card.querySelector('.score-meta')?.textContent || '',
    datasetId: card.dataset.scoreId || ''
  }));
})()
"""

# 点击指定显示名（已去扩展名）的书架卡片（合成 click 走 card.onclick 真实分发）
def click_card_js(stem):
    return r"""
(() => {
  const reader = document.querySelector('guitar-sheet-reader');
  const card = Array.from(reader.shadowRoot.querySelectorAll('.score-card'))
    .find((item) => (item.querySelector('.score-name')?.textContent || '') === %s);
  if (!card) return false;
  card.click();
  return true;
})()
""" % json.dumps(stem)

# 导航后 URL 探针（导航中返回 None）
URL_PROBE_JS = r"""
(() => {
  const u = new URL(location.href);
  return {
    href: location.href,
    path: u.pathname,
    draft: u.searchParams.get('draft'),
    scoreId: u.searchParams.get('scoreId'),
    app: u.searchParams.get('app'),
    v: u.searchParams.get('v')
  };
})()
"""

# player 就绪探针：__m1 存在、文档 complete、mode 已解析
PLAYER_PROBE_JS = r"""
(() => {
  if (!window.__m1 || document.readyState !== 'complete') return null;
  const s = window.__m1.state();
  return {
    mode: s.mode,
    measures: s.measures,
    title: s.title,
    systems: s.systems,
    ready: document.readyState
  };
})()
"""

# 读 player 侧草稿 localStorage 与错误收集器
PLAYER_DRAFT_JS = r"""
(() => ({
  source: localStorage.getItem('gs-gp-lite-source'),
  name: localStorage.getItem('gs-gp-lite-name'),
  format: localStorage.getItem('gs-gp-lite-format'),
  errs: window.__gsErrs032 || [],
  resErrs: window.__gsResErrs032 || []
}))()
"""


def build_seed_js(gtm_text, cho_text):
    # 先等首次播种 5 份完成（全新 profile），再清空并注入两份 fixture，避免竞态 / 同名干扰。
    return r"""
(async () => {
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const waitFor = async (fn, timeout = 20000, step = 120) => {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const value = await fn();
      if (value) return value;
      await sleep(step);
    }
    return null;
  };
  const db = await import('/js/services/storage/db.js');
  await waitFor(async () => (await db.dbService.getScoreCount()) === 5, 20000);
  const existing = await db.dbService.getAllScores();
  for (const score of existing) await db.dbService.deleteScore(score.id);
  const gtm = __GTM_TEXT__;
  const cho = __CHO_TEXT__;
  await db.dbService.addScore(__GTM_NAME__, new File([gtm], __GTM_NAME__, { type: 'text/plain' }), { tags: [], format: 'text' });
  await db.dbService.addScore(__CHO_NAME__, new File([cho], __CHO_NAME__, { type: 'text/plain' }), { tags: [], format: 'text' });
  const reader = document.querySelector('guitar-sheet-reader');
  const tab = document.querySelector('.tab-btn[data-target="view-reader"]');
  if (tab) tab.click();
  await reader.loadShelf();
  const all = await db.dbService.getAllScores();
  const findId = (name) => String((all.find((s) => s.name === name) || {}).id || '');
  return {
    count: all.length,
    gtmId: findId(__GTM_NAME__),
    choId: findId(__CHO_NAME__),
    gtmLen: gtm.length,
    choLen: cho.length
  };
})()
""".replace("__GTM_TEXT__", json.dumps(gtm_text)) \
   .replace("__CHO_TEXT__", json.dumps(cho_text)) \
   .replace("__GTM_NAME__", json.dumps(GTM_NAME)) \
   .replace("__CHO_NAME__", json.dumps(CHO_NAME))


def wait_until(cdp, probe, predicate, timeout=20.0, step=0.25, label=""):
    deadline = time.time() + timeout
    last = None
    while time.time() < deadline:
        value = cdp.ev_safe(probe)
        if value is not None:
            last = value
            try:
                if predicate(value):
                    return value
            except Exception:
                pass
        time.sleep(step)
    raise RuntimeError(f"等待超时：{label}；last={json.dumps(last, ensure_ascii=False)[:500]}")


def wait_app(cdp, timeout=40.0):
    return wait_until(cdp, APP_READY_JS, lambda v: v is True, timeout=timeout, label="主 App 书架未就绪")


def wait_cards(cdp, count, timeout=15.0):
    return wait_until(cdp, CARD_COUNT_JS, lambda n: n == count, timeout=timeout,
                      label=f"书架卡片数未到 {count}")


def wait_player(cdp, expected_mode, timeout=25.0):
    return wait_until(
        cdp, PLAYER_PROBE_JS,
        lambda s: isinstance(s, dict) and s.get("mode") == expected_mode,
        timeout=timeout, label=f"player 未进入 {expected_mode} 模式",
    )


def main():
    if not GTM_FIXTURE.exists() or not CHO_FIXTURE.exists():
        raise RuntimeError(f"缺少 fixture：{GTM_FIXTURE} / {CHO_FIXTURE}")
    gtm_text = GTM_FIXTURE.read_text(encoding="utf-8")
    cho_text = CHO_FIXTURE.read_text(encoding="utf-8")

    server = start_server()
    profile = tempfile.mkdtemp(prefix="gs-browser-032-")
    browser = pick_browser()
    proc = subprocess.Popen(
        [browser, "--headless=new", "--disable-gpu", "--no-first-run",
         "--no-default-browser-check", f"--remote-debugging-port={PORT}",
         f"--user-data-dir={profile}", "about:blank"],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    cdp = None
    checks = []

    def check(name, cond, detail=""):
        checks.append((name, bool(cond), detail))

    try:
        target = None
        for _ in range(120):
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json", timeout=1) as r:
                    pages = json.loads(r.read().decode())
                target = next((p for p in pages if p.get("type") == "page"), None)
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
        # 必须在首次导航前注册，后续点击触发的整页导航同样生效。
        cdp.cmd("Page.addScriptToEvaluateOnNewDocument", {"source": ADD_ERROR_HOOK})
        cdp.cmd("Emulation.setDeviceMetricsOverride", {
            "width": WIDTH, "height": HEIGHT, "deviceScaleFactor": 1, "mobile": True,
        })

        # ---- 进入主 App，播种并注入两份 fixture ----
        cdp.cmd("Page.navigate", {"url": BASE})
        wait_app(cdp)
        seed = cdp.ev(build_seed_js(gtm_text, cho_text))
        wait_cards(cdp, 2)
        cards = cdp.ev(CARD_INFO_JS)
        card_names = [c.get("name") for c in cards]
        card_meta = {c.get("name"): c.get("meta") for c in cards}

        check("注入后书架恰有 2 张卡", seed.get("count") == 2, seed)
        check("GTM / CHO 记录 id 均已生成", bool(seed.get("gtmId")) and bool(seed.get("choId")), seed)
        check("fixture 文本非空", seed.get("gtmLen", 0) > 0 and seed.get("choLen", 0) > 0, seed)
        check("两张卡名称正确（显示名去扩展名）", GTM_STEM in card_names and CHO_STEM in card_names, card_names)
        check("卡片显示名不带扩展名", not any(n.endswith((".gtm", ".cho")) for n in card_names), card_names)
        check("GTM 卡 meta=GT", card_meta.get(GTM_STEM) == "GT", card_meta)
        check("CHO 卡 meta=CHO", card_meta.get(CHO_STEM) == "CHO", card_meta)

        # ---- 阶段一：点 GTM 卡 → draft 跳转 → tab 播放页 ----
        clicked_gtm = cdp.ev(click_card_js(GTM_STEM))
        check("GTM 卡可点击", clicked_gtm is True, clicked_gtm)

        url_gtm = wait_until(
            cdp, URL_PROBE_JS,
            lambda u: isinstance(u, dict) and "gp-lite/player.html" in (u.get("path") or "")
            and u.get("draft") == "1",
            timeout=20.0, label="GTM 未跳到 player.html?draft=1",
        )
        check("GTM 跳转 URL 为 player.html?draft=1",
              "gp-lite/player.html" in url_gtm["path"] and url_gtm["draft"] == "1", url_gtm)
        check("GTM URL 透传 scoreId 且与卡 id 一致",
              url_gtm.get("scoreId") == seed.get("gtmId") and bool(url_gtm.get("scoreId")),
              {"url": url_gtm.get("scoreId"), "card": seed.get("gtmId")})
        check("浏览器直跑不带 app=1 / v= 构建戳",
              url_gtm.get("app") is None and url_gtm.get("v") is None, url_gtm)

        player_gtm = wait_player(cdp, "tab")
        check("GTM 播放页进入 tab 模式且解析出多小节",
              player_gtm.get("mode") == "tab" and (player_gtm.get("measures") or 0) >= 4,
              player_gtm)
        check("GTM 播放页标题非空", bool((player_gtm.get("title") or "").strip()), player_gtm)

        draft_gtm = cdp.ev(PLAYER_DRAFT_JS)
        check("GTM 草稿 format=gtm", draft_gtm.get("format") == "gtm", draft_gtm)
        check("GTM 草稿 name 为原文件名", draft_gtm.get("name") == GTM_NAME, draft_gtm.get("name"))
        check("GTM 草稿 source 与注入文本一致", draft_gtm.get("source") == gtm_text,
              {"gotLen": len(draft_gtm.get("source") or ""), "wantLen": len(gtm_text)})
        check("GTM 播放页无未捕获脚本异常", not draft_gtm.get("errs"), draft_gtm.get("errs"))

        # ---- 返回书架，阶段二：点 CHO 卡 → chordpro 播放页 ----
        cdp.cmd("Page.navigate", {"url": BASE})
        wait_app(cdp)
        cdp.ev(ENSURE_SHELF_JS)
        wait_cards(cdp, 2)
        cards2 = cdp.ev(CARD_INFO_JS)
        check("返回书架后仍为 2 张卡（IndexedDB 持久化）", len(cards2) == 2,
              [c.get("name") for c in cards2])

        clicked_cho = cdp.ev(click_card_js(CHO_STEM))
        check("CHO 卡可点击", clicked_cho is True, clicked_cho)

        url_cho = wait_until(
            cdp, URL_PROBE_JS,
            lambda u: isinstance(u, dict) and "gp-lite/player.html" in (u.get("path") or "")
            and u.get("draft") == "1",
            timeout=20.0, label="CHO 未跳到 player.html?draft=1",
        )
        check("CHO 跳转 URL 为 player.html?draft=1",
              "gp-lite/player.html" in url_cho["path"] and url_cho["draft"] == "1", url_cho)
        check("CHO URL 透传 scoreId 且与卡 id 一致",
              url_cho.get("scoreId") == seed.get("choId") and bool(url_cho.get("scoreId")),
              {"url": url_cho.get("scoreId"), "card": seed.get("choId")})

        player_cho = wait_player(cdp, "chordpro")
        check("CHO 播放页进入 chordpro 模式", player_cho.get("mode") == "chordpro", player_cho)
        check("CHO 播放页标题非空", bool((player_cho.get("title") or "").strip()), player_cho)

        draft_cho = cdp.ev(PLAYER_DRAFT_JS)
        check("CHO 草稿 format=cho", draft_cho.get("format") == "cho", draft_cho)
        check("CHO 草稿 name 为原文件名", draft_cho.get("name") == CHO_NAME, draft_cho.get("name"))
        check("CHO 草稿 source 与注入文本一致", draft_cho.get("source") == cho_text,
              {"gotLen": len(draft_cho.get("source") or ""), "wantLen": len(cho_text)})
        check("CHO 播放页无未捕获脚本异常", not draft_cho.get("errs"), draft_cho.get("errs"))

        # 诊断信息（不参与 pass/fail）
        print("GTM player state:", json.dumps(player_gtm, ensure_ascii=False))
        print("CHO player state:", json.dumps(player_cho, ensure_ascii=False))
        if draft_gtm.get("resErrs"):
            print("GTM 资源错误（仅诊断）:", json.dumps(draft_gtm["resErrs"], ensure_ascii=False)[:500])
        if draft_cho.get("resErrs"):
            print("CHO 资源错误（仅诊断）:", json.dumps(draft_cho["resErrs"], ensure_ascii=False)[:500])

        for name, ok, detail in checks:
            print(("[PASS] " if ok else "[FAIL] ") + name + ("" if ok else f" — {json.dumps(detail, ensure_ascii=False)[:400]}"))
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

