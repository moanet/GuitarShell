// ==========================================
// js/components/reader-log.js
// 练习记录（打卡）弹窗（R7 Step 2b：从 initLogic 闭包整体外移）
// 表单读取、脏返回确认、弹窗开关、打卡提交都在这里；绑定随代码一起搬。
// ==========================================

import { dbService } from '../services/storage/db.js';
import { SCORE_FORMAT } from '../services/score/score-format.js';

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

}
