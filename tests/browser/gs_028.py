#!/usr/bin/env python3
# ==========================================
# tests/browser/gs_028.py
# 0.1.29 dev 练习记录页回归：趋势置顶、趋势 / 日历双视图、日期下钻、时间筛选、删除、列表首屏
#
# 依赖：
#   pip install websocket-client
#
# 用法（仓库根目录）：
#   python tests/browser/gs_028.py
#   GS_WIDTH=320 python tests/browser/gs_028.py
#   GS_THEME=light python tests/browser/gs_028.py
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
PORT = int(os.environ.get("GS_CDP_PORT", "9372"))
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


def server_stable(url, probes=4, gap=0.3):
    """连续多次可达才算稳定，避免复用邻居脚本刚 terminate、随后消失的服务器。"""
    for i in range(probes):
        if not reachable(url):
            return False
        if i < probes - 1:
            time.sleep(gap)
    return True


def start_server():
    if server_stable(BASE):
        return None
    for _ in range(3):
        proc = subprocess.Popen(
            [sys.executable, "-m", "http.server", "8123", "--bind", "127.0.0.1"],
            cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        for _ in range(40):
            if server_stable(BASE, probes=2, gap=0.2):
                return proc
            if proc.poll() is not None:
                break
            time.sleep(0.25)
        try:
            proc.terminate()
            proc.wait(timeout=5)
        except Exception:
            pass
        time.sleep(1)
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
        path = Path(tempfile.gettempdir()) / f"gs_028_{WIDTH}_{THEME}_{name}.png"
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
    localStorage.removeItem('gs_log_filter');
    localStorage.removeItem('gs_trend_range');

    const dayMs = 86400000;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStart = today.getTime();
    const setCreatedAt = (id, ts) => new Promise((resolve, reject) => {
      const req = indexedDB.open('GuitarShellDB');
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const idb = req.result;
        const tx = idb.transaction('logs', 'readwrite');
        const store = tx.objectStore('logs');
        const getReq = store.get(id);
        getReq.onsuccess = () => {
          const value = getReq.result;
          if (!value) return reject(new Error('找不到测试记录'));
          value.createdAt = ts;
          store.put(value);
        };
        getReq.onerror = () => reject(getReq.error);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      };
    });

    const ids = [];
    ids.push(await db.dbService.addLog({ name: '今天 A', minutes: 10, bpm: 90 }));
    ids.push(await db.dbService.addLog({ name: '今天 B', minutes: 20, bpm: 100, scoreId: 'score-b', page: 3, pageRatio: 0.5, totalPages: 10 }));
    ids.push(await db.dbService.addLog({ name: '今天 C', minutes: 30, bpm: 110 }));
    ids.push(await db.dbService.addLog({ name: '十天前 A', minutes: 40, bpm: 120 }));
    ids.push(await db.dbService.addLog({ name: '十天前 B', minutes: 50, bpm: 130 }));
    ids.push(await db.dbService.addLog({ name: '四十天前', minutes: 60, bpm: 140 }));
    await setCreatedAt(ids[3], todayStart - 10 * dayMs + 3600000);
    await setCreatedAt(ids[4], todayStart - 10 * dayMs + 7200000);
    await setCreatedAt(ids[5], todayStart - 40 * dayMs + 3600000);
    window.dispatchEvent(new Event('log-updated'));
    document.querySelector('.tab-btn[data-target="view-log"]').click();
    await sleep(600);

    // 组件是动态 import 注册的，冷启动慢时 600ms 不够；轮询等 shadowRoot 出现
    let log = null;
    for (let i = 0; i < 40; i += 1) {
      log = document.querySelector('guitar-practice-log');
      if (log?.shadowRoot) break;
      await sleep(200);
    }
    if (!log?.shadowRoot) throw new Error('练习记录组件未就绪');
    const r = log.shadowRoot;
    const $ = (id) => r.getElementById(id);
    const trendBox = $('trendBox');
    const trendToggle = $('trendToggle');
    const formBox = $('formBox');
    const formToggle = $('formToggle');
    const formPeek = $('formPeek');
    const formBody = $('formBody');
    const logList = $('logList');
    const listHead = r.querySelector('.list-head');
    const listLabel = r.querySelector('.list-head-label');
    const listIcon = listLabel?.querySelector('svg');
    const formTitleSafe = r.querySelector('.form-title');
    const trendTitleSafe = r.querySelector('.trend-title');
    const btnFilter = $('logFilterBtn');
    const filterLabel = $('logFilterLabel');
    const filterMenu = $('logFilterMenu');
    const filterOptions = Array.from(filterMenu.querySelectorAll('.log-filter-option'));
    const cards = Array.from(r.querySelectorAll('.log-card'));
    const textLeft = (el) => {
      const node = Array.from(el.childNodes).find((n) => n.nodeType === 3 && n.nodeValue.trim());
      if (!node) return 0;
      const range = document.createRange();
      range.selectNodeContents(node);
      return range.getBoundingClientRect().left;
    };
    const labelText = (el) => el.textContent.replace(/\s+/g, '');

    const listRect = logList.getBoundingClientRect();
    const cardRects = cards.map((el) => el.getBoundingClientRect());
    const fullyVisible = cardRects.filter((rect) => rect.top >= listRect.top - 1 && rect.bottom <= listRect.bottom + 1).length;
    const trendRect = trendBox.getBoundingClientRect();
    const formRect = formBox.getBoundingClientRect();
    const headRect = listHead.getBoundingClientRect();

    check('趋势置顶', trendRect.top < formRect.top && formRect.top < headRect.top, `${trendRect.top.toFixed(0)}/${formRect.top.toFixed(0)}/${headRect.top.toFixed(0)}`);
    check('趋势与记录练习卡片间距 12', Math.abs((formRect.top - trendRect.bottom) - 12) <= 2, `${(formRect.top - trendRect.bottom).toFixed(1)}`);
    check('记录练习与列表相邻', Math.abs(headRect.top - formRect.bottom) < 2, `${(headRect.top - formRect.bottom).toFixed(1)}`);
    check('记录练习与列表是两个独立块', formBox !== listHead && !formBox.contains(listHead) && !listHead.contains(formBox), '');
    check('趋势默认收起', trendBox.classList.contains('collapsed') && trendToggle.getAttribute('aria-expanded') === 'false', '');
    check('记录表单默认收起', formBox.classList.contains('collapsed') && getComputedStyle(formBody).display === 'none', getComputedStyle(formBody).display);
    const arrowEls = [r.querySelector('.trend-chevron'), r.querySelector('.form-chevron'), r.querySelector('.log-filter-chevron')];
    check('三处箭头均为线性 SVG', arrowEls.every((el) => el && el.querySelector('svg') && !el.textContent.trim()), arrowEls.map((el) => el ? el.innerHTML.slice(0, 24) : 'missing').join(' / '));
    check('默认全部计数 6 条', $('listCount').textContent.trim() === '6 条', $('listCount').textContent.trim());
    check('首屏至少 3 条完整记录', fullyVisible >= 3, `${fullyVisible}/${cards.length}, list=${listRect.top.toFixed(0)}–${listRect.bottom.toFixed(0)}`);
    check('页面无横向溢出', document.documentElement.scrollWidth <= innerWidth + 1, `${document.documentElement.scrollWidth}/${innerWidth}`);
    check('三处标题统一四字', labelText(formTitleSafe) === '记录练习' && labelText(trendTitleSafe) === '练习趋势' && labelText(listLabel) === '练习列表', `${labelText(formTitleSafe)}/${labelText(trendTitleSafe)}/${labelText(listLabel)}`);
    check('列表标题有图标', !!listIcon && Math.round(listIcon.getBoundingClientRect().width) === 14, listIcon ? `${listIcon.getBoundingClientRect().width}` : 'none');
    check('列表标题文字与上方标题左对齐', Math.abs(textLeft(listLabel) - textLeft(formTitleSafe)) <= 1 && Math.abs(textLeft(listLabel) - textLeft(trendTitleSafe)) <= 1, `${textLeft(listLabel).toFixed(1)}/${textLeft(formTitleSafe).toFixed(1)}/${textLeft(trendTitleSafe).toFixed(1)}`);
    check('无原生 select', !r.querySelector('select'), '');
    check('筛选按钮 30 高', btnFilter.getBoundingClientRect().height === 30, `${btnFilter.getBoundingClientRect().height}`);
    check('筛选弹层默认关闭', getComputedStyle(filterMenu).display === 'none' && btnFilter.getAttribute('aria-expanded') === 'false', `${getComputedStyle(filterMenu).display}/${btnFilter.getAttribute('aria-expanded')}`);

    btnFilter.click();
    await sleep(150);
    const menuRect = filterMenu.getBoundingClientRect();
    const cardBg = getComputedStyle(r.querySelector('.log-card')).backgroundColor;
    check('筛选弹层打开', getComputedStyle(filterMenu).display === 'block' && btnFilter.getAttribute('aria-expanded') === 'true', `${getComputedStyle(filterMenu).display}/${btnFilter.getAttribute('aria-expanded')}`);
    check('筛选弹层使用应用表面色', getComputedStyle(filterMenu).backgroundColor === cardBg, `${getComputedStyle(filterMenu).backgroundColor}/${cardBg}`);
    check('筛选弹层圆角 14', getComputedStyle(filterMenu).borderRadius === '14px', getComputedStyle(filterMenu).borderRadius);
    check('筛选弹层有浮起阴影', getComputedStyle(filterMenu).boxShadow !== 'none', getComputedStyle(filterMenu).boxShadow);
    check('筛选弹层三行 44 高', filterOptions.length === 3 && filterOptions.every((el) => el.getBoundingClientRect().height >= 43.5), `${filterOptions.length}/${filterOptions.map((el) => el.getBoundingClientRect().height.toFixed(1)).join(',')}`);
    check('筛选弹层不溢出视口', menuRect.left >= 0 && menuRect.right <= innerWidth + 1 && menuRect.bottom <= innerHeight + 1, `${menuRect.left.toFixed(0)},${menuRect.top.toFixed(0)}–${menuRect.right.toFixed(0)},${menuRect.bottom.toFixed(0)} @${innerWidth}×${innerHeight}`);
    check('筛选选项文案', filterOptions.map((el) => el.textContent.trim()).join('/') === '全部/近7天/近30天', filterOptions.map((el) => el.textContent.trim()).join('/'));

    filterOptions.find((el) => el.dataset.value === '7').click();
    await sleep(200);
    const sevenNames = Array.from(r.querySelectorAll('.log-card .log-title')).map((el) => el.textContent.trim());
    check('近7天只显示范围内记录', r.querySelectorAll('.log-card').length === 3 && sevenNames.every((name) => name.startsWith('今天')), sevenNames.join('/'));
    check('近7天计数为范围内/全部', $('listCount').textContent.trim() === '3 / 6 条', $('listCount').textContent.trim());
    check('筛选按钮文案与选中态同步', filterLabel.textContent.trim() === '近7天' && filterOptions.find((el) => el.dataset.value === '7').getAttribute('aria-selected') === 'true', `${filterLabel.textContent.trim()}/${filterOptions.find((el) => el.dataset.value === '7').getAttribute('aria-selected')}`);
    check('筛选状态写入 localStorage', localStorage.getItem('gs_log_filter') === '7', String(localStorage.getItem('gs_log_filter')));
    check('筛选不影响累计统计', $('statCount').textContent.trim() === '6' && $('statTime').textContent.trim() === '210', `${$('statCount').textContent.trim()}/${$('statTime').textContent.trim()}`);

    const freshLog = document.createElement('guitar-practice-log');
    freshLog.style.display = 'none';
    document.body.appendChild(freshLog);
    await sleep(450);
    check('重新挂载后筛选状态保留', freshLog.shadowRoot.getElementById('logFilterLabel').textContent.trim() === '近7天' && freshLog.shadowRoot.getElementById('listCount').textContent.trim() === '3 / 6 条', `${freshLog.shadowRoot.getElementById('logFilterLabel').textContent.trim()}/${freshLog.shadowRoot.getElementById('listCount').textContent.trim()}`);
    freshLog.remove();

    btnFilter.click();
    await sleep(100);
    filterOptions.find((el) => el.dataset.value === '30').click();
    await sleep(150);
    check('近30天计数为范围内/全部', $('listCount').textContent.trim() === '5 / 6 条' && r.querySelectorAll('.log-card').length === 5, `${$('listCount').textContent.trim()}/${r.querySelectorAll('.log-card').length}`);

    filterOptions.find((el) => el.dataset.value === 'all').click();
    await sleep(150);
    check('切回全部恢复 6 条', $('listCount').textContent.trim() === '6 条' && r.querySelectorAll('.log-card').length === 6, `${$('listCount').textContent.trim()}/${r.querySelectorAll('.log-card').length}`);

    btnFilter.click();
    await sleep(100);
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
    await sleep(100);
    check('点外部关闭筛选弹层', getComputedStyle(filterMenu).display === 'none' && btnFilter.getAttribute('aria-expanded') === 'false', `${getComputedStyle(filterMenu).display}/${btnFilter.getAttribute('aria-expanded')}`);
    btnFilter.click();
    await sleep(100);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await sleep(100);
    check('Escape 关闭筛选弹层', getComputedStyle(filterMenu).display === 'none' && btnFilter.getAttribute('aria-expanded') === 'false', `${getComputedStyle(filterMenu).display}/${btnFilter.getAttribute('aria-expanded')}`);

    const firstInfo = r.querySelector('.log-info');
    const beforeClick = JSON.stringify(await db.dbService.getAllLogs());
    firstInfo.click();
    await sleep(150);
    check('卡片正文不进入编辑', !r.querySelector('.log-edit') && !r.querySelector('.log-card.editing') && !firstInfo.getAttribute('role'), '');
    check('卡片无取消/保存按钮', !r.querySelector('.btn-edit-save') && !r.querySelector('.btn-edit-cancel'), '');
    check('点卡片正文不写库', JSON.stringify(await db.dbService.getAllLogs()) === beforeClick, '');

    formToggle.click();
    await sleep(120);
    check('点击摘要行展开表单', !formBox.classList.contains('collapsed') && formToggle.getAttribute('aria-expanded') === 'true', `${formBox.className}/${formToggle.getAttribute('aria-expanded')}`);
    check('展开后输入框与按钮可见', ['inpName', 'inpTime', 'inpBpm', 'btnSubmit'].every((id) => $(id).getBoundingClientRect().height > 0), '');
    check('展开不自动聚焦输入框', r.activeElement?.tagName !== 'INPUT', r.activeElement?.tagName || 'none');
    check('记录页输入框与主按钮高度', $('inpName').getBoundingClientRect().height === 44 && $('inpTime').getBoundingClientRect().height === 44 && $('btnSubmit').getBoundingClientRect().height === 46, `${$('inpName').getBoundingClientRect().height}/${$('btnSubmit').getBoundingClientRect().height}`);
    formToggle.click();
    await sleep(100);

    $('trendToggle').click();
    await sleep(150);
    check('趋势独立展开', !trendBox.classList.contains('collapsed') && formBox.classList.contains('collapsed'), `${trendBox.className}/${formBox.className}`);
    check('趋势图表仍渲染', !!r.querySelector('#chartWrap svg'), `${r.querySelectorAll('#chartWrap svg').length}`);
    const viewButtons = Array.from($('viewSeg').querySelectorAll('.seg-btn'));
    check('双视图默认趋势', !trendBox.classList.contains('calendar-view') && viewButtons.find((el) => el.dataset.view === 'trend').getAttribute('aria-pressed') === 'true', `${trendBox.className}/${viewButtons.map((el) => el.getAttribute('aria-pressed')).join('/')}`);
    check('趋势视图不显示日历', getComputedStyle($('heatWrap')).display === 'none', getComputedStyle($('heatWrap')).display);
    viewButtons.find((el) => el.dataset.view === 'calendar').click();
    await sleep(150);
    check('切到日历隐藏趋势图', trendBox.classList.contains('calendar-view') && getComputedStyle($('chartWrap')).display === 'none' && getComputedStyle($('heatWrap')).display !== 'none', `${trendBox.className}/${getComputedStyle($('chartWrap')).display}/${getComputedStyle($('heatWrap')).display}`);
    const heatCells = r.querySelectorAll('#heatWrap .heat-cell');
    const heatGrid = r.querySelector('#heatWrap .heat-grid');
    const heatCols = heatGrid ? getComputedStyle(heatGrid).gridTemplateColumns.split(' ').length : 0;
    const heatRect = r.querySelector('#heatWrap').getBoundingClientRect();
    check('日历 5 周 × 7 天', heatCells.length === 35 && heatCols === 8, `${heatCells.length}/${heatCols}`);
    check('日历不横向溢出', heatRect.right <= innerWidth, `${heatRect.right.toFixed(1)}/${innerWidth}`);
    check('日历今天描边', r.querySelectorAll('#heatWrap .heat-cell.today').length === 1, `${r.querySelectorAll('#heatWrap .heat-cell.today').length}`);
    check('日历顶部一三五', Array.from(r.querySelectorAll('#heatWrap .heat-dow')).map((el) => el.textContent.trim()).filter(Boolean).join('') === '一三五', Array.from(r.querySelectorAll('#heatWrap .heat-dow')).map((el) => el.textContent.trim()).join('/'));
    const dowEls = Array.from(r.querySelectorAll('#heatWrap .heat-dow')).filter((el) => el.textContent.trim());
    const firstWeekCells = Array.from(r.querySelectorAll('#heatWrap .heat-cell')).slice(0, 7);
    const centerX = (el) => el.getBoundingClientRect().left + el.getBoundingClientRect().width / 2;
    check('日历顶部标签对齐', dowEls.every((el, i) => Math.abs(centerX(el) - centerX(firstWeekCells[i * 2])) <= 1.5), dowEls.map((el, i) => `${centerX(el).toFixed(1)}/${centerX(firstWeekCells[i * 2]).toFixed(1)}`).join(' '));
    check('日历左侧月份', Array.from(r.querySelectorAll('#heatWrap .heat-month')).filter((el) => el.textContent.trim()).length >= 1, `${r.querySelectorAll('#heatWrap .heat-month').length}`);
    const minCell = innerWidth < 360 ? 28 : 33;  // 320 宽时 8 列自然落到 29，触控下限 28
  check('日历格可点尺寸', Math.round(r.querySelector('#heatWrap .heat-cell').getBoundingClientRect().width) >= minCell, `${r.querySelector('#heatWrap .heat-cell').getBoundingClientRect().width.toFixed(1)}/${minCell}`);
    check('日历标题近 5 周', r.querySelector('#heatWrap .heat-title').textContent.trim() === '近 5 周', r.querySelector('#heatWrap .heat-title').textContent.trim());
    check('日历图例五档', r.querySelectorAll('#heatWrap .heat-key').length === 5, `${r.querySelectorAll('#heatWrap .heat-key').length}`);
    check('折叠摘要同步日历', $('trendPeek').textContent.startsWith('近 5 周 · '), $('trendPeek').textContent.trim());
    const todayCell = r.querySelector('#heatWrap .heat-cell.today[data-day]');
    check('热力图今天可下钻', !!todayCell, todayCell ? todayCell.dataset.day : 'none');
    todayCell.click();
    await sleep(150);
    const dayNames = Array.from(r.querySelectorAll('.log-card .log-title')).map((el) => el.textContent.trim());
    check('点今天只显示当天记录', $('listCount').textContent.trim() === '3 / 6 条' && dayNames.length === 3 && dayNames.every((name) => name.startsWith('今天')), `${$('listCount').textContent.trim()}/${dayNames.join('/')}`);
    check('日期 chip 显示', !$('dayChip').hidden && /^\d+月\d+日$/.test($('dayChipLabel').textContent.trim()), `${$('dayChip').hidden}/${$('dayChipLabel').textContent.trim()}`);
    check('选中格 aria-pressed', r.querySelector('#heatWrap .heat-cell[aria-pressed="true"]')?.dataset.day === todayCell.dataset.day, r.querySelector('#heatWrap .heat-cell[aria-pressed="true"]')?.dataset.day || 'none');
    r.querySelector('#heatWrap .heat-cell.today[data-day]').click();
    await sleep(150);
    check('再点同日取消下钻', $('dayChip').hidden && $('listCount').textContent.trim() === '6 条' && r.querySelectorAll('.log-card').length === 6, `${$('dayChip').hidden}/${$('listCount').textContent.trim()}/${r.querySelectorAll('.log-card').length}`);
    r.querySelector('#heatWrap .heat-cell.today[data-day]').click();
    await sleep(150);
    $('logFilterBtn').click();
    await sleep(100);
    filterOptions.find((el) => el.dataset.value === '7').click();
    await sleep(150);
    check('切时间范围清除日期', $('dayChip').hidden && $('listCount').textContent.trim() === '3 / 6 条' && filterLabel.textContent.trim() === '近7天', `${$('dayChip').hidden}/${$('listCount').textContent.trim()}/${filterLabel.textContent.trim()}`);
    $('logFilterBtn').click();
    await sleep(100);
    filterOptions.find((el) => el.dataset.value === 'all').click();
    await sleep(150);
    viewButtons.find((el) => el.dataset.view === 'trend').click();
    await sleep(150);
    check('切回趋势恢复图表', !trendBox.classList.contains('calendar-view') && getComputedStyle($('chartWrap')).display !== 'none' && getComputedStyle($('heatWrap')).display === 'none', `${trendBox.className}/${getComputedStyle($('chartWrap')).display}/${getComputedStyle($('heatWrap')).display}`);
    r.querySelector('.seg-btn[data-range="month"]').click();
    await sleep(150);
    check('近 12 月切换仍生效', r.querySelector('.seg-btn[data-range="month"]').classList.contains('active') && localStorage.getItem('gs_trend_range') === 'month', `${localStorage.getItem('gs_trend_range')}`);
    check('趋势摘要仍更新', $('trendSummary').textContent.includes('近 12 个月共'), $('trendSummary').textContent.trim());
    $('trendToggle').click();
    await sleep(100);

    filterOptions.find((el) => el.dataset.value === '7').click();
    await sleep(150);
    const todayA = (await db.dbService.getAllLogs()).find((item) => item.name === '今天 A');
    await db.dbService.deleteLog(todayA.id);
    window.dispatchEvent(new Event('log-updated'));
    await sleep(600);
    check('删除后筛选状态保持', filterLabel.textContent.trim() === '近7天' && localStorage.getItem('gs_log_filter') === '7', `${filterLabel.textContent.trim()}/${localStorage.getItem('gs_log_filter')}`);
    check('删除后筛选计数同步', $('listCount').textContent.trim() === '2 / 5 条', $('listCount').textContent.trim());
    check('删除后列表同步', r.querySelectorAll('.log-card').length === 2 && !r.textContent.includes('今天 A'), `${r.querySelectorAll('.log-card').length}`);

    check('运行期无异常', !window.__gsErrs028.length, JSON.stringify(window.__gsErrs028));
    return { checks, errors: window.__gsErrs028, meta: { width: innerWidth, theme: document.documentElement.dataset.theme } };
  } catch (err) {
    checks.push({ name: '测试脚本完成', pass: false, detail: String(err && err.stack || err) });
    return { checks, errors: [String(err && err.stack || err)], meta: { width: innerWidth } };
  }
})()
"""


def main():
    server = start_server()
    browser = pick_browser()
    profile = tempfile.mkdtemp(prefix="gs-browser-028-")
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
window.__gsErrs028 = [];
window.addEventListener('error', e => window.__gsErrs028.push(String(e.message || e.error)));
window.addEventListener('unhandledrejection', e => window.__gsErrs028.push(String(e.reason && e.reason.stack || e.reason)));
""")
        out = cdp.ev(TEST)

        failed = 0
        for c in out["checks"]:
            print(("[PASS] " if c["pass"] else "[FAIL] ") + c["name"] + (f" — {c['detail']}" if c.get("detail") != "" else ""))
            if not c["pass"]:
                failed += 1

        print("截图：")
        cdp.ev("""
(() => {
  const r = document.querySelector('guitar-practice-log').shadowRoot;
  r.getElementById('logFilterBtn').click();
  r.querySelector('.log-filter-option[data-value="all"]').click();
  if (!r.getElementById('formBox').classList.contains('collapsed')) r.getElementById('formToggle').click();
  if (!r.getElementById('trendBox').classList.contains('collapsed')) r.getElementById('trendToggle').click();
  r.getElementById('toast').classList.remove('show');
  r.getElementById('logList').scrollTop = 0;
  return true;
})()
""")
        time.sleep(0.3)
        print(" ", cdp.shot("collapsed"))

        cdp.ev("document.querySelector('guitar-practice-log').shadowRoot.getElementById('logFilterBtn').click(); true")
        time.sleep(0.25)
        print(" ", cdp.shot("filter"))
        cdp.ev("""
(() => {
  const r = document.querySelector('guitar-practice-log').shadowRoot;
  document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
  r.getElementById('formToggle').click();
  return true;
})()
""")
        time.sleep(0.35)
        print(" ", cdp.shot("expanded"))

        cdp.ev("""
(() => {
  const r = document.querySelector('guitar-practice-log').shadowRoot;
  r.getElementById('formToggle').click();
  r.getElementById('trendToggle').click();
  return true;
})()
""")
        time.sleep(0.35)
        print(" ", cdp.shot("trend"))
        cdp.ev("document.querySelector('guitar-practice-log').shadowRoot.querySelector('#viewSeg [data-view=\"calendar\"]').click(); true")
        time.sleep(0.3)
        print(" ", cdp.shot("calendar"))
        cdp.ev("document.querySelector('guitar-practice-log').shadowRoot.querySelector('#heatWrap .heat-cell.today[data-day]').click(); true")
        time.sleep(0.3)
        print(" ", cdp.shot("calendar-drilldown"))
        cdp.ev("document.querySelector('guitar-practice-log').shadowRoot.getElementById('dayChip').click(); true")
        time.sleep(0.2)
        cdp.ev("document.querySelector('guitar-practice-log').shadowRoot.getElementById('trendToggle').click(); true")
        time.sleep(0.2)

        print("")
        print(f"宽度 {WIDTH} x {HEIGHT} / {THEME}：{'通过' if not failed else '失败 ' + str(failed)}")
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
