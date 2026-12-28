// ==========================================
// js/components/reader-log.js
// 练习记录（打卡）弹窗（R7 Step 2b：从 initLogic 闭包整体外移）
// 表单读取、脏返回确认、弹窗开关、打卡提交都在这里；绑定随代码一起搬。
// ==========================================

import { dbService } from '../services/storage/db.js';
import { SCORE_FORMAT } from '../services/score/score-format.js';
import { fmtClock } from '../services/plan/run.js';

// B2：阅读器单段计时。整条计时状态落在 localStorage，跟着「谱」走——
// 退出阅读（甚至切到别的 Tab）不丢，再开同一份谱接着计时；换谱才丢弃。与 GP-lite 播放壳共用同一个键。
export const READER_TIMER_KEY = 'gs-reader-timer-v1';

const readTimerState = () => {
  try {
    const raw = localStorage.getItem(READER_TIMER_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return null;
    return {
      scoreRef: String(data.scoreRef || ''),
      scoreName: String(data.scoreName || ''),
      startedAt: Number(data.startedAt) || 0,
      accMs: Math.max(0, Number(data.accMs) || 0),
      running: !!data.running
    };
  } catch { return null; }
};

const writeTimerState = (state) => {
  try {
    if (!state) localStorage.removeItem(READER_TIMER_KEY);
    else localStorage.setItem(READER_TIMER_KEY, JSON.stringify(state));
  } catch { /* 隐私模式等场景静默降级 */ }
};

export function timerSecondsOf(state) {
  if (!state) return 0;
  const liveMs = state.running && state.startedAt ? Math.max(0, Date.now() - state.startedAt) : 0;
  return Math.floor((liveMs + (Number(state.accMs) || 0)) / 1000);
}

export function createReaderLog(ctx) {
  const {
    reader: R, showToast, saveReadingProgress, getReadingPosition, untrackLayer, trackLayer, formChanged, confirmDiscard,
    bindBackdrop
  } = ctx;
  const $ = (id) => R.shadowRoot.getElementById(id);
  const logModalMask = $('logModalMask');
  const btnLog = $('btnLog');

  let logInitial = null;
  const readLogForm = () => ({
    name: $('logName').value,
    time: $('logTime').value,
    bpm: $('logBpm').value,
    saveProgress: $('logSaveProgress').checked ? '1' : '0'
  });
  const closeLogModal = async (opts = {}) => {
    if (!logModalMask.classList.contains('show')) return;
    if (!opts.force && logInitial && formChanged(logInitial, readLogForm())) {
      const ok = await confirmDiscard('放弃本次记录？', '已填写的练习内容不会保存。');
      if (!ok) return;
    }
    untrackLayer('log-modal');
    logInitial = null;
    logModalMask.classList.remove('show');
  };
  $('logCancel').onclick = closeLogModal;
  bindBackdrop(logModalMask, closeLogModal);

  btnLog.onclick = () => {
    $('logName').value = R.currentFileName; $('logBpm').value = R.mmBpm; $('logTime').value = '';
    // 打开弹窗时快照当前阅读位置并展示出来
    const pos = getReadingPosition();
    $('logProgressText').textContent = R.currentFormat === SCORE_FORMAT.TEXT
      ? (pos.ratio > 0 ? `文本谱 · 约 ${Math.round(pos.ratio * 100)}%` : '文本谱 · 开头')
      : ((pos.total > 1) ? `第 ${pos.page} 页 / 共 ${pos.total} 页` : '第 1 页');
    logInitial = readLogForm();
    logModalMask.classList.add('show');
    trackLayer('log-modal', closeLogModal);
  };
  $('logConfirm').onclick = async () => {
    const name = $('logName').value.trim(), time = $('logTime').value.trim(), bpm = $('logBpm').value.trim();
    const saveProgress = $('logSaveProgress').checked;
    const hasTime = !!time && !isNaN(time) && Number(time) > 0;

    if (!name) return showToast('请输入练习内容');
    if (!hasTime && !saveProgress) return showToast('请输入练习时长，或勾选保存阅读进度');

    const pos = getReadingPosition();
    const confirmBtn = $('logConfirm');
    confirmBtn.disabled = true;

    try {
      // 1) 先写进度（用户勾选时才写）—— 与手动按钮共用同一入口
      if (saveProgress) {
        if (!R.currentScoreId) return showToast('还没有打开的谱子，无法保存进度');
        await saveReadingProgress(false);
      }

      // 2) 再写练习日志（填了合法时长才写），带上阅读位置，便于回溯
      if (hasTime) {
        await dbService.addLog({
          name: name,
          minutes: parseInt(time, 10),
          bpm: bpm ? parseInt(bpm, 10) : null,
          scoreId: R.currentScoreId,
          page: pos.page,
          pageRatio: pos.ratio,
          totalPages: pos.total
        });
        window.dispatchEvent(new CustomEvent('log-updated'));
      }

      untrackLayer('log-modal');
      logInitial = null;
      logModalMask.classList.remove('show');
      if (hasTime && saveProgress) showToast(`打卡完成，已记到第 ${pos.page} 页`);
      else if (hasTime) showToast('打卡成功！');
      else showToast(`已记录阅读进度：第 ${pos.page} 页`);
    } catch (err) {
      console.error('保存失败', err);
      showToast('保存失败，请重试');
    } finally {
      confirmBtn.disabled = false;
    }
  };

  // ================= B2：单段计时浮条 =================
  const btnTimer = $('btnTimer');
  const timerBar = $('timerBar');
  const timerClock = $('timerClock');
  const timerDot = $('timerDot');
  const timerStateText = $('timerState');
  const timerPause = $('timerPause');
  const timerEnd = $('timerEnd');

  let timer = readTimerState();
  let tickId = 0;
  const seconds = () => timerSecondsOf(timer);

  const paintTimer = () => {
    if (!timer) { timerBar.classList.remove('show'); timerClock.textContent = '00:00'; return; }
    timerBar.classList.add('show');
    timerClock.textContent = fmtClock(seconds());
    timerDot.classList.toggle('paused', !timer.running);
    timerStateText.textContent = timer.running ? '计时中' : '已暂停';
    timerPause.textContent = timer.running ? '暂停' : '继续';
  };
  const startTick = () => {
    if (tickId) return;
    tickId = setInterval(paintTimer, 1000);
  };
  const stopTick = () => { if (tickId) { clearInterval(tickId); tickId = 0; } };

  const persistTimer = () => {
    writeTimerState(timer);
    paintTimer();
    if (timer && timer.running) startTick();
    else stopTick();
  };

  const startTimer = () => {
    const scoreRef = String(R.currentScoreId || '');
    if (!scoreRef) return showToast('还没有打开的谱子');
    timer = { scoreRef, scoreName: R.currentFileName || '', startedAt: Date.now(), accMs: 0, running: true };
    persistTimer();
  };

  // 浮条只认「当前这份谱」：同谱接着走（哪怕中途退出过），换谱丢掉旧计时
  const syncTimer = () => {
    const saved = readTimerState();
    const scoreRef = String(R.currentScoreId || '');
    if (saved && scoreRef && saved.scoreRef === scoreRef) timer = saved;
    else {
      if (saved) writeTimerState(null);
      timer = null;
    }
    paintTimer();
    if (timer && timer.running) startTick();
    else stopTick();
  };

  const hideTimer = () => {
    stopTick();
    timerBar.classList.remove('show');
  };

  btnTimer.onclick = () => {
    if (timer && String(timer.scoreRef) === String(R.currentScoreId || '')) {
      paintTimer();
      if (timer.running) startTick();
      return;
    }
    startTimer();
  };

  timerPause.onclick = () => {
    if (!timer) return;
    if (timer.running) {
      timer.accMs += Math.max(0, Date.now() - timer.startedAt);
      timer.startedAt = 0;
      timer.running = false;
    } else {
      timer.startedAt = Date.now();
      timer.running = true;
    }
    persistTimer();
  };

  timerEnd.onclick = async () => {
    if (!timer) return;
    const sec = seconds();
    const name = timer.scoreName || R.currentFileName || '练习';
    const scoreRef = timer.scoreRef || String(R.currentScoreId || '');
    timerEnd.disabled = true;
    try {
      // 不写 type → 记录页按「未分类」归档；name 取谱名，source 标 reader 方便日后按来源筛
      await dbService.addLog({
        name,
        scoreName: name,
        source: 'reader',
        mode: 'practice',
        auto: false,
        minutes: Math.max(1, Math.round(sec / 60)),
        durationSec: sec,
        bpm: R.mmBpm || null,
        scoreId: scoreRef,
        createdAt: Date.now()
      });
      window.dispatchEvent(new CustomEvent('log-updated'));
      timer = null;
      writeTimerState(null);
      hideTimer();
      showToast(`已记录 ${fmtClock(sec)}`);
    } catch (err) {
      console.error('计时落库失败', err);
      showToast('记录失败，请重试');
    } finally {
      timerEnd.disabled = false;
    }
  };

  // 创建时不显示浮条：等 openScore 后由 syncTimer 按「当前这份谱」决定露不露
  hideTimer();

  return { syncTimer, hideTimer };
}
