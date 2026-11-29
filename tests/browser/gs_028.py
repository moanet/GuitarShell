#!/usr/bin/env python3
# ==========================================
# tests/browser/gs_028.py
# 0.1.28 dev 练习记录页回归：折叠摘要、时间范围筛选、单条编辑/删除、列表首屏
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

try:
    from websocket import create_connection
except ImportError:
    print("缺少依赖：pip install websocket-client", file=sys.stderr)
    sys.exit(2)

ROOT = Path(__file__).resolve().parents[2]
BASE = os.environ.get("GS_BASE_URL", "http://127.0.0.1:8123/").rstrip("/") + "/"
PORT = int(os.environ.get("GS_CDP_PORT", "9372"))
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
    const db = await import('/js/services/db.js');
    await db.dbService.clearAllData();
    for (let i = 1; i <= 6; i++) {
      await db.dbService.addLog({ name: `练习 ${i}`, minutes: 10, bpm: 90 + i });
    }
    window.dispatchEvent(new Event('log-updated'));
    document.querySelector('.tab-btn[data-target="view-log"]').click();
    await sleep(600);

    const log = document.querySelector('guitar-practice-log');
    if (!log?.shadowRoot) throw new Error('练习记录组件未就绪');
    const r = log.shadowRoot;
    const $ = (id) => r.getElementById(id);
    const formBox = $('formBox');
    const formToggle = $('formToggle');
    const formPeek = $('formPeek');
    const formBody = $('formBody');
    const inpName = $('inpName');
    const inpTime = $('inpTime');
    const inpBpm = $('inpBpm');
    const btnSubmit = $('btnSubmit');
    const trendBox = $('trendBox');
    const trendToggle = $('trendToggle');
    const logList = $('logList');
    const listHead = r.querySelector('.list-head');
    const listLabel = r.querySelector('.list-head-label');
    const listIcon = listLabel?.querySelector('svg');
    const formTitleSafe = r.querySelector('.form-title');
    const trendTitleSafe = r.querySelector('.trend-title');
    const textLeft = (el) => {
      const node = Array.from(el.childNodes).find((n) => n.nodeType === 3 && n.nodeValue.trim());
      if (!node) return 0;
      const range = document.createRange();
      range.selectNodeContents(node);
      return range.getBoundingClientRect().left;
    };
    const cards = Array.from(r.querySelectorAll('.log-card'));
    const visibleText = (root) => {
      const parts = [];
      const walk = (node) => {
        if (!node) return;
        if (node.nodeType === 3) { parts.push(node.nodeValue); return; }
        if (node.nodeName === 'SCRIPT' || node.nodeName === 'STYLE') return;
        if (node.shadowRoot) walk(node.shadowRoot);
        for (const child of node.childNodes || []) walk(child);
      };
      walk(root);
      return parts.join(' ').replace(/\s+/g, ' ').trim();
    };

    const formRect = formBox.getBoundingClientRect();
    const headRect = formToggle.getBoundingClientRect();
    const listRect = logList.getBoundingClientRect();
    const cardRects = cards.map((el) => el.getBoundingClientRect());
    const fullyVisible = cardRects.filter((rect) => rect.top >= listRect.top - 1 && rect.bottom <= listRect.bottom + 1).length;
    const firstCard = cardRects[0] || null;
    const summaryText = formPeek.textContent.replace(/\s+/g, ' ').trim();

    check('默认折叠', formBox.classList.contains('collapsed') && getComputedStyle(formBody).display === 'none', getComputedStyle(formBody).display);
    check('摘要行 48–50px', headRect.height >= 48 && headRect.height <= 50, `${headRect.width.toFixed(1)}×${headRect.height.toFixed(1)}`);
    check('折叠表单总高不超过 52', formRect.height <= 52, formRect.height.toFixed(1));
    check('摘要行为整行按钮并带 aria', formToggle.tagName === 'BUTTON' && formToggle.getAttribute('aria-controls') === 'formBody' && formToggle.getAttribute('aria-expanded') === 'false', `${formToggle.tagName}/${formToggle.getAttribute('aria-expanded')}`);
    check('摘要显示今日次数与分钟', /^今天 6 次 · 60 分钟$/.test(summaryText), summaryText);
    check('摘要两项数字有强调', formPeek.querySelectorAll('b').length === 2, `${formPeek.querySelectorAll('b').length}`);
    check('摘要行箭头为 SVG', !!formToggle.querySelector('.form-chevron svg'), '');
    check('摘要行无横向溢出', formToggle.scrollWidth <= formToggle.clientWidth + 1, `${formToggle.scrollWidth}/${formToggle.clientWidth}`);
    check('标题单行', r.querySelector('.form-title').getBoundingClientRect().height <= 20, `${r.querySelector('.form-title').getBoundingClientRect().height.toFixed(1)}`);
    check('摘要单行', formPeek.getBoundingClientRect().height <= 18, `${formPeek.getBoundingClientRect().height.toFixed(1)}`);
    check('趋势默认仍收起', trendBox.classList.contains('collapsed') && trendToggle.getAttribute('aria-expanded') === 'false', '');
    check('列表标题在趋势之后', Math.abs(listHead.getBoundingClientRect().top - trendBox.getBoundingClientRect().bottom) < 2, `${listHead.getBoundingClientRect().top.toFixed(0)}/${trendBox.getBoundingClientRect().bottom.toFixed(0)}`);
    check('列表标题有图标', !!listIcon && Math.round(listIcon.getBoundingClientRect().width) === 14, listIcon ? `${listIcon.getBoundingClientRect().width}` : 'none');
    check('列表标题文字与上方标题左对齐', Math.abs(textLeft(listLabel) - textLeft(formTitleSafe)) <= 1 && Math.abs(textLeft(listLabel) - textLeft(trendTitleSafe)) <= 1, `${textLeft(listLabel).toFixed(1)}/${textLeft(formTitleSafe).toFixed(1)}/${textLeft(trendTitleSafe).toFixed(1)}`);
    check('三处标题图标同色', getComputedStyle(listIcon).color === getComputedStyle(formTitleSafe).color && getComputedStyle(listIcon).color === getComputedStyle(trendTitleSafe.querySelector('svg')).color, `${getComputedStyle(listIcon).color}/${getComputedStyle(formTitleSafe).color}`);
    check('列表标题到列表保留 12px 安全区', (listRect.top - listLabel.getBoundingClientRect().bottom) >= 10 && Math.abs(parseFloat(getComputedStyle(listHead).paddingBottom) - 12) <= 1, `${(listRect.top - listLabel.getBoundingClientRect().bottom).toFixed(1)}/${getComputedStyle(listHead).paddingBottom}`);
    check('首条记录明显上移', firstCard && firstCard.top <= 250, firstCard ? firstCard.top.toFixed(1) : 'none');
    check('首屏至少 4 条完整记录', fullyVisible >= 4, `${fullyVisible}/${cards.length}, list=${listRect.top.toFixed(0)}–${listRect.bottom.toFixed(0)}`);
    check('记录数量 6', $('listCount').textContent.trim() === '6 条', $('listCount').textContent.trim());
    check('页面无横向溢出', document.documentElement.scrollWidth <= innerWidth + 1, `${document.documentElement.scrollWidth}/${innerWidth}`);

    formToggle.click();
    await sleep(120);
    check('点击摘要行展开', !formBox.classList.contains('collapsed') && getComputedStyle(formBody).display === 'flex' && formToggle.getAttribute('aria-expanded') === 'true', `${getComputedStyle(formBody).display}/${formToggle.getAttribute('aria-expanded')}`);
    check('展开后输入框与按钮可见', [inpName, inpTime, inpBpm, btnSubmit].every((el) => el.getBoundingClientRect().height > 0), '');
    check('展开不自动聚焦输入框', r.activeElement?.tagName !== 'INPUT', r.activeElement?.tagName || 'none');
    const expandedHeight = formBox.getBoundingClientRect().height;
    check('展开高度符合 44 输入 + 46 主按钮', expandedHeight >= 220 && expandedHeight <= 240, expandedHeight.toFixed(1));
    const formTitle = r.querySelector('.form-title');
    const logTitle = r.querySelector('.log-title');
    const logDetail = r.querySelector('.log-detail');
    const btnDel = r.querySelector('.btn-del');
    const shareBtn = r.querySelector('.share-btn');
    const segBtn = r.querySelector('.seg-btn');
    const trendHead = r.querySelector('.trend-head');
    const shareRect = shareBtn.getBoundingClientRect();
    const trendHeadRect = trendHead.getBoundingClientRect();
    const labelText = (el) => el.textContent.replace(/\s+/g, '');
    check('记录页输入框与主按钮高度', inpName.getBoundingClientRect().height === 44 && inpTime.getBoundingClientRect().height === 44 && btnSubmit.getBoundingClientRect().height === 46, `${inpName.getBoundingClientRect().height}/${btnSubmit.getBoundingClientRect().height}`);
    check('记录页字号收口', getComputedStyle(formTitle).fontSize === '14px' && getComputedStyle(logTitle).fontSize === '14px' && getComputedStyle(logDetail).fontSize === '11px' && getComputedStyle(r.querySelector('.stats-line')).fontSize === '11px' && getComputedStyle(r.querySelector('.stat-val')).fontSize === '14px', `${getComputedStyle(formTitle).fontSize}/${getComputedStyle(logTitle).fontSize}/${getComputedStyle(logDetail).fontSize}`);
    check('记录页操作热区：删除 44，分享 32，范围 30', btnDel.getBoundingClientRect().height === 44 && shareRect.height === 32 && parseFloat(getComputedStyle(segBtn).height) === 30, `${btnDel.getBoundingClientRect().height}/${shareRect.height}/${getComputedStyle(segBtn).height}`);
    check('分享按钮不顶天顶底', shareRect.top - trendHeadRect.top >= 7 && trendHeadRect.bottom - shareRect.bottom >= 7, `${(shareRect.top - trendHeadRect.top).toFixed(1)}/${(trendHeadRect.bottom - shareRect.bottom).toFixed(1)}`);
    check('分享按钮底色与趋势行一致', getComputedStyle(shareBtn).backgroundColor === getComputedStyle(trendBox).backgroundColor, `${getComputedStyle(shareBtn).backgroundColor}/${getComputedStyle(trendBox).backgroundColor}`);
    check('趋势行无残留悬停底色', !r.querySelector('style').textContent.includes('.trend-toggle-row:hover'), 'hover rule removed');
    check('三处标题统一四字', labelText(formTitleSafe) === '记录练习' && labelText(trendTitleSafe) === '练习趋势' && labelText(listLabel) === '练习列表', `${labelText(formTitleSafe)}/${labelText(trendTitleSafe)}/${labelText(listLabel)}`);

    inpName.value = '草稿曲目';
    inpTime.value = '12';
    inpBpm.value = '88';
    inpName.focus();
    await sleep(60);
    formToggle.click();
    await sleep(120);
    check('收起后输入框失焦', r.activeElement?.tagName !== 'INPUT', r.activeElement?.tagName || 'none');
    check('收起后字段隐藏', getComputedStyle(formBody).display === 'none', getComputedStyle(formBody).display);
    check('收起不清空草稿', inpName.value === '草稿曲目' && inpTime.value === '12' && inpBpm.value === '88', `${inpName.value}/${inpTime.value}/${inpBpm.value}`);

    formToggle.click();
    await sleep(120);
    check('再次展开草稿仍在', inpName.value === '草稿曲目' && inpTime.value === '12' && inpBpm.value === '88', `${inpName.value}/${inpTime.value}/${inpBpm.value}`);

    inpName.value = '';
    btnSubmit.click();
    await sleep(120);
    check('空内容保存不收起', !formBox.classList.contains('collapsed'), formBox.className);
    check('空内容保存提示正确', $('toast').textContent.trim() === '请输入练习内容', $('toast').textContent.trim());

    inpName.value = '新记录';
    inpTime.value = '15';
    inpBpm.value = '120';
    btnSubmit.click();
    await sleep(600);
    const cardsAfterSave = r.querySelectorAll('.log-card').length;
    check('保存成功自动折叠', formBox.classList.contains('collapsed') && formToggle.getAttribute('aria-expanded') === 'false', formBox.className);
    check('保存成功后清空字段', inpName.value === '' && inpTime.value === '' && inpBpm.value === '', `${inpName.value}/${inpTime.value}/${inpBpm.value}`);
    check('保存后记录新增', cardsAfterSave === 7 && $('listCount').textContent.trim() === '7 条', `${cardsAfterSave}/${$('listCount').textContent.trim()}`);
    check('保存后摘要更新', /^今天 7 次 · 75 分钟$/.test(formPeek.textContent.replace(/\s+/g, ' ').trim()), formPeek.textContent.replace(/\s+/g, ' ').trim());
    check('保存成功提示正确', $('toast').textContent.trim() === '打卡成功！', $('toast').textContent.trim());

    const allLogs = await db.dbService.getAllLogs();
    await db.dbService.deleteLog(allLogs[0].id);
    window.dispatchEvent(new Event('log-updated'));
    await sleep(450);
    const cardsAfterDelete = r.querySelectorAll('.log-card').length;
    check('删除后列表与摘要同步', cardsAfterDelete === 6 && /^今天 6 次 · \d+ 分钟$/.test(formPeek.textContent.replace(/\s+/g, ' ').trim()), `${cardsAfterDelete}/${formPeek.textContent.replace(/\s+/g, ' ').trim()}`);

    trendToggle.click();
    await sleep(120);
    check('趋势独立展开', !trendBox.classList.contains('collapsed') && formBox.classList.contains('collapsed'), `${trendBox.className}/${formBox.className}`);
    check('趋势图表仍渲染', !!r.querySelector('#chartWrap svg'), `${r.querySelectorAll('#chartWrap svg').length}`);
    r.querySelector('.seg-btn[data-range="month"]').click();
    await sleep(150);
    check('近 12 月切换仍生效', r.querySelector('.seg-btn[data-range="month"]').classList.contains('active') && localStorage.getItem('gs_trend_range') === 'month', `${localStorage.getItem('gs_trend_range')}`);
    check('趋势摘要仍更新', $('trendSummary').textContent.includes('近 12 个月共'), $('trendSummary').textContent.trim());
    trendToggle.click();
    await sleep(100);
    check('趋势可再收起', trendBox.classList.contains('collapsed'), '');

    const beforeTheme = document.documentElement.dataset.theme;
    const deepColor = getComputedStyle(formPeek).color;
    const nextTheme = beforeTheme === 'light' ? 'deep' : 'light';
    document.documentElement.dataset.theme = nextTheme;
    await sleep(120);
    const lightColor = getComputedStyle(formPeek).color;
    const lightBg = getComputedStyle(formBox).backgroundColor;
    document.documentElement.dataset.theme = beforeTheme;
    await sleep(100);
    check('主题切换摘要颜色跟随', deepColor !== lightColor, `${beforeTheme}:${deepColor} → ${nextTheme}:${lightColor}`);
    check('对比主题表单背景跟随变量', lightBg !== 'rgba(0, 0, 0, 0)', lightBg);

    // ==================== 时间范围筛选 + 单条编辑 ====================
    const dayMs = 86400000;
    const today = new Date(); today.setHours(0, 0, 0, 0);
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
    const cardByName = (name) => Array.from(r.querySelectorAll('.log-card'))
      .find((card) => (card.querySelector('.log-title')?.textContent || '').includes(name));

    await db.dbService.clearAllData();
    const seedIds = [];
    seedIds.push(await db.dbService.addLog({ name: '今天 A', minutes: 10, bpm: 90 }));
    seedIds.push(await db.dbService.addLog({ name: '今天 B', minutes: 20, bpm: 100, scoreId: 'score-b', page: 3, pageRatio: 0.5, totalPages: 10 }));
    seedIds.push(await db.dbService.addLog({ name: '今天 C', minutes: 30, bpm: 110 }));
    seedIds.push(await db.dbService.addLog({ name: '十天前 A', minutes: 40, bpm: 120 }));
    seedIds.push(await db.dbService.addLog({ name: '十天前 B', minutes: 50, bpm: 130 }));
    seedIds.push(await db.dbService.addLog({ name: '四十天前', minutes: 60, bpm: 140 }));
    await setCreatedAt(seedIds[3], todayStart - 10 * dayMs + 3600000);
    await setCreatedAt(seedIds[4], todayStart - 10 * dayMs + 7200000);
    await setCreatedAt(seedIds[5], todayStart - 40 * dayMs + 3600000);
    window.dispatchEvent(new Event('log-updated'));
    await sleep(600);

    const logFilter = $('logFilter');
    logFilter.value = 'all';
    logFilter.dispatchEvent(new Event('change'));
    await sleep(150);
    check('筛选器为 30px 三段选项', logFilter.getBoundingClientRect().height === 30 && Array.from(logFilter.options).map((o) => o.textContent).join('/') === '全部/近7天/近30天', `${logFilter.getBoundingClientRect().height}/${Array.from(logFilter.options).map((o) => o.textContent).join('/')}`);
    check('筛选默认全部', logFilter.value === 'all' && $('listCount').textContent.trim() === '6 条' && r.querySelectorAll('.log-card').length === 6, `${logFilter.value}/${$('listCount').textContent.trim()}`);

    logFilter.value = '7';
    logFilter.dispatchEvent(new Event('change'));
    await sleep(150);
    const sevenNames = Array.from(r.querySelectorAll('.log-card .log-title')).map((el) => el.textContent.trim());
    check('近7天只显示范围内记录', r.querySelectorAll('.log-card').length === 3 && sevenNames.every((name) => name.startsWith('今天')), sevenNames.join('/'));
    check('近7天计数为范围内/全部', $('listCount').textContent.trim() === '3 / 6 条', $('listCount').textContent.trim());
    check('筛选状态写入 localStorage', localStorage.getItem('gs_log_filter') === '7', String(localStorage.getItem('gs_log_filter')));
    const freshLog = document.createElement('guitar-practice-log');
    freshLog.style.display = 'none';
    document.body.appendChild(freshLog);
    await sleep(400);
    check('重新挂载后筛选状态保留', freshLog.shadowRoot.getElementById('logFilter').value === '7' && freshLog.shadowRoot.getElementById('listCount').textContent.trim() === '3 / 6 条', `${freshLog.shadowRoot.getElementById('logFilter').value}/${freshLog.shadowRoot.getElementById('listCount').textContent.trim()}`);
    freshLog.remove();
    check('筛选不影响累计统计', $('statCount').textContent.trim() === '6' && $('statTime').textContent.trim() === '210', `${$('statCount').textContent.trim()}/${$('statTime').textContent.trim()}`);

    logFilter.value = '30';
    logFilter.dispatchEvent(new Event('change'));
    await sleep(150);
    check('近30天计数为范围内/全部', $('listCount').textContent.trim() === '5 / 6 条' && r.querySelectorAll('.log-card').length === 5, `${$('listCount').textContent.trim()}/${r.querySelectorAll('.log-card').length}`);

    logFilter.value = 'all';
    logFilter.dispatchEvent(new Event('change'));
    await sleep(150);
    check('切回全部恢复 6 条', $('listCount').textContent.trim() === '6 条' && r.querySelectorAll('.log-card').length === 6, `${$('listCount').textContent.trim()}/${r.querySelectorAll('.log-card').length}`);

    const manualCard = cardByName('今天 B');
    const manualId = Number(manualCard.dataset.id);
    const manualBefore = (await db.dbService.getAllLogs()).find((item) => item.id === manualId);
    manualCard.querySelector('.log-info').click();
    await sleep(150);
    const manualEdit = Array.from(r.querySelectorAll('.log-card')).find((card) => card.classList.contains('editing'));
    check('点卡片正文进入内联编辑', !!manualEdit && manualEdit.dataset.id === String(manualId), manualEdit ? manualEdit.dataset.id : 'none');
    const manualName = manualEdit?.querySelector('.log-edit-name');
    const manualTime = manualEdit?.querySelector('.log-edit-time');
    const manualBpm = manualEdit?.querySelector('.log-edit-bpm');
    check('手动记录编辑字段完整', manualName?.value === '今天 B' && manualTime?.value === '20' && manualBpm?.value === '100', `${manualName?.value}/${manualTime?.value}/${manualBpm?.value}`);
    manualName.value = '今天 B 改';
    manualTime.value = '25';
    manualBpm.value = '105';
    manualEdit.querySelector('.btn-edit-save').click();
    await sleep(600);
    const manualAfter = (await db.dbService.getAllLogs()).find((item) => item.id === manualId);
    check('手动记录保存名称/时长/BPM', manualAfter.name === '今天 B 改' && manualAfter.minutes === 25 && manualAfter.bpm === 105 && manualAfter.createdAt === manualBefore.createdAt, JSON.stringify(manualAfter));
    check('编辑保留来源与页码字段', manualAfter.scoreId === 'score-b' && manualAfter.page === 3 && manualAfter.pageRatio === 0.5 && manualAfter.totalPages === 10, JSON.stringify(manualAfter));
    check('编辑后列表与统计同步', !!cardByName('今天 B 改') && $('statTime').textContent.trim() === '215', `${!!cardByName('今天 B 改')}/${$('statTime').textContent.trim()}`);

    const cancelCard = cardByName('今天 A');
    cancelCard.querySelector('.log-info').click();
    await sleep(150);
    const cancelEdit = Array.from(r.querySelectorAll('.log-card')).find((card) => card.classList.contains('editing'));
    cancelEdit.querySelector('.log-edit-name').value = '不应保存';
    cancelEdit.querySelector('.btn-edit-cancel').click();
    await sleep(250);
    check('取消编辑不写库', !(await db.dbService.getAllLogs()).some((item) => item.name === '不应保存') && !!cardByName('今天 A'), '');

    const autoId = await db.dbService.addLog({ name: '自动 90 秒', minutes: 2, durationSec: 90, bpm: 100, bpmStart: 80, bpmEnd: 100, auto: true });
    window.dispatchEvent(new Event('log-updated'));
    await sleep(600);
    const autoBefore = (await db.dbService.getAllLogs()).find((item) => item.id === autoId);
    const autoCard = cardByName('自动 90 秒');
    check('自动记录带自动标记', !!autoCard?.querySelector('.auto-badge'), autoCard ? 'auto-badge' : 'none');
    autoCard.querySelector('.log-info').click();
    await sleep(150);
    const autoEdit = Array.from(r.querySelectorAll('.log-card')).find((card) => card.classList.contains('editing'));
    check('自动记录 BPM 区间只读', !!autoEdit?.querySelector('.log-edit-readonly') && !autoEdit?.querySelector('.log-edit-bpm'), autoEdit ? autoEdit.innerHTML.slice(0, 80) : 'none');
    check('自动记录时长按分钟显示', autoEdit?.querySelector('.log-edit-time')?.value === '2', autoEdit?.querySelector('.log-edit-time')?.value);
    autoEdit.querySelector('.log-edit-name').value = '自动 90 秒 改';
    autoEdit.querySelector('.btn-edit-save').click();
    await sleep(600);
    const autoAfterName = (await db.dbService.getAllLogs()).find((item) => item.id === autoId);
    check('只改名保留秒级时长与 BPM 区间', autoAfterName.name === '自动 90 秒 改' && autoAfterName.durationSec === 90 && autoAfterName.minutes === 2 && autoAfterName.bpmStart === 80 && autoAfterName.bpmEnd === 100 && autoAfterName.auto === true && autoAfterName.createdAt === autoBefore.createdAt, JSON.stringify(autoAfterName));

    cardByName('自动 90 秒 改').querySelector('.log-info').click();
    await sleep(150);
    const autoEditTime = Array.from(r.querySelectorAll('.log-card')).find((card) => card.classList.contains('editing'));
    autoEditTime.querySelector('.log-edit-time').value = '3';
    autoEditTime.querySelector('.btn-edit-save').click();
    await sleep(600);
    const autoAfterTime = (await db.dbService.getAllLogs()).find((item) => item.id === autoId);
    check('自动记录改时长同步 durationSec', autoAfterTime.durationSec === 180 && autoAfterTime.minutes === 3 && autoAfterTime.bpmStart === 80 && autoAfterTime.bpmEnd === 100, JSON.stringify(autoAfterTime));
    check('自动记录时长显示 03:00', (cardByName('自动 90 秒 改')?.textContent || '').includes('03:00'), cardByName('自动 90 秒 改')?.textContent || '');

    cardByName('今天 B 改').querySelector('.log-info').click();
    await sleep(150);
    const clearBpmEdit = Array.from(r.querySelectorAll('.log-card')).find((card) => card.classList.contains('editing'));
    clearBpmEdit.querySelector('.log-edit-bpm').value = '';
    clearBpmEdit.querySelector('.btn-edit-save').click();
    await sleep(600);
    const bpmCleared = (await db.dbService.getAllLogs()).find((item) => item.id === manualId);
    check('手动记录 BPM 可清空', bpmCleared.bpm === null && !(cardByName('今天 B 改')?.textContent || '').includes('BPM'), JSON.stringify(bpmCleared));

    logFilter.value = '7';
    logFilter.dispatchEvent(new Event('change'));
    await sleep(150);
    const todayA = (await db.dbService.getAllLogs()).find((item) => item.name === '今天 A');
    await db.dbService.deleteLog(todayA.id);
    window.dispatchEvent(new Event('log-updated'));
    await sleep(600);
    check('删除后筛选状态保持', logFilter.value === '7' && localStorage.getItem('gs_log_filter') === '7', `${logFilter.value}/${localStorage.getItem('gs_log_filter')}`);
    check('删除后筛选计数同步', $('listCount').textContent.trim() === '3 / 6 条', $('listCount').textContent.trim());

    for (const name of ['今天 B 改', '今天 C', '自动 90 秒 改']) {
      const item = (await db.dbService.getAllLogs()).find((logItem) => logItem.name === name);
      if (item) await db.dbService.deleteLog(item.id);
    }
    window.dispatchEvent(new Event('log-updated'));
    await sleep(600);
    check('筛选空态文案', ($('logList').querySelector('.empty-tip')?.textContent || '').includes('这个范围内没有记录'), $('logList').textContent.trim());
    check('筛选空态计数', $('listCount').textContent.trim() === '0 / 3 条', $('listCount').textContent.trim());

    // 留一个编辑态给外层截图，顺便检查编辑表单不横向溢出
    await db.dbService.addLog({ name: '编辑中的手动记录', minutes: 20, bpm: 100 });
    await db.dbService.addLog({ name: '编辑中的自动记录', minutes: 2, durationSec: 90, bpm: 100, bpmStart: 80, bpmEnd: 100, auto: true });
    window.dispatchEvent(new Event('log-updated'));
    await sleep(600);
    logFilter.value = 'all';
    logFilter.dispatchEvent(new Event('change'));
    await sleep(150);
    cardByName('编辑中的手动记录').querySelector('.log-info').click();
    await sleep(200);
    const shotEdit = Array.from(r.querySelectorAll('.log-card')).find((card) => card.classList.contains('editing'));
    check('编辑表单无横向溢出', shotEdit && shotEdit.scrollWidth <= shotEdit.clientWidth + 1, shotEdit ? `${shotEdit.scrollWidth}/${shotEdit.clientWidth}` : 'none');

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
        print(" ", cdp.shot("edit"))
        cdp.ev("document.querySelector('guitar-practice-log').shadowRoot.querySelector('.btn-edit-cancel')?.click(); true")
        time.sleep(0.2)
        cdp.ev("""
const log = document.querySelector('guitar-practice-log');
const r = log.shadowRoot;
if (!r.getElementById('formBox').classList.contains('collapsed')) r.getElementById('formToggle').click();
if (!r.getElementById('trendBox').classList.contains('collapsed')) r.getElementById('trendToggle').click();
r.getElementById('toast').classList.remove('show');
r.getElementById('logList').scrollTop = 0;
true
""")
        cdp.ev(f"document.documentElement.dataset.theme = '{THEME}'; true")
        time.sleep(0.25)
        print(" ", cdp.shot("collapsed"))
        cdp.ev("document.querySelector('guitar-practice-log').shadowRoot.getElementById('formToggle').click(); true")
        time.sleep(0.3)
        print(" ", cdp.shot("expanded"))
        cdp.ev("document.querySelector('guitar-practice-log').shadowRoot.getElementById('formToggle').click(); true")
        time.sleep(0.2)
        cdp.ev("document.querySelector('guitar-practice-log').shadowRoot.getElementById('trendToggle').click(); true")
        time.sleep(0.35)
        print(" ", cdp.shot("trend"))
        cdp.ev("document.querySelector('guitar-practice-log').shadowRoot.getElementById('trendToggle').click(); true")
        time.sleep(0.2)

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
