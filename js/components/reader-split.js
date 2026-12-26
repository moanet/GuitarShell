// ==========================================
// js/components/reader-split.js
// 拆分建卡（独立 PDF）（R7 Step 2：从 sheet-reader.js 的 initLogic 闭包整体外移，行为零变化）
// 页码输入 / 页码选择器 / 缩略图预览 / 建卡事务全部在这里；组件只负责创建模块。
// ==========================================

import { dbService } from '../services/storage/db.js';
import { hashBlob } from '../services/score/file-hash.js';
import { splitPdfPages } from '../services/score/pdf-split.js';
import { showAlert } from './app-dialog.js';
import { bindBackdrop } from '../services/ui/ui-layer.js';

export function createReaderSplit(ctx) {
  const {
    reader: R, showToast, untrackLayer, trackLayer, getReadingPosition, formChanged, confirmDiscard
  } = ctx;
  const $ = (id) => R.shadowRoot.getElementById(id);
  const btnSplit = $('btnSplit');
  const loading = $('loading');

  // ==================== 拆分建卡（独立 PDF） ====================
  const splitModalMask = $('splitModalMask');
  const splitStart = $('splitStart');
  const splitEnd = $('splitEnd');
  const splitName = $('splitName');
  const splitRangeHint = $('splitRangeHint');
  const splitInherit = $('splitInherit');
  const splitCancel = $('splitCancel');
  const splitConfirm = $('splitConfirm');
  const splitPreviewStart = $('splitPreviewStart');
  const splitPreviewEnd = $('splitPreviewEnd');
  const splitPreviewStartPage = $('splitPreviewStartPage');
  const splitPreviewEndPage = $('splitPreviewEndPage');
  const splitStartCanvas = $('splitStartCanvas');
  const splitEndCanvas = $('splitEndCanvas');
  const splitStartEmpty = $('splitStartEmpty');
  const splitEndEmpty = $('splitEndEmpty');
  const splitPickerMask = $('splitPickerMask');
  const splitPickerTitle = $('splitPickerTitle');
  const splitPickerCurrent = $('splitPickerCurrent');
  const splitPickerGrid = $('splitPickerGrid');
  const splitPickerCancel = $('splitPickerCancel');
  let splitBusy = false;
  let splitNameTouched = false;
  let splitPreviewTimer = null;
  let splitPreviewToken = 0;
  let splitPickerTarget = 'start';
  let splitInitial = null;

  const splitTotalPages = () => (R.pdfDoc && R.pdfDoc.numPages) || 0;
  const splitDefaultName = (start, end) => {
    const base = (R.currentFileName || '乐谱').trim() || '乐谱';
    return `${base} · ${start === end ? `P${start}` : `P${start}-${end}`}`;
  };

  const splitCurrentPage = () => {
    const total = splitTotalPages();
    const pos = getReadingPosition();
    return Math.min(Math.max(1, pos.page || 1), total || 1);
  };

  const splitPageValid = (n, total = splitTotalPages()) => (
    Number.isInteger(n) && n >= 1 && n <= total
  );

  // 输入一侧页码时自动纠正顺序：起始页变大就抬高结束页，结束页变小就压低起始页。
  const normalizeSplitRange = (source) => {
    const total = splitTotalPages();
    if (!total) return;
    const start = Number(splitStart.value);
    const end = Number(splitEnd.value);
    if (!splitPageValid(start, total) || !splitPageValid(end, total)) return;
    if (source === 'start' && start > end) splitEnd.value = String(start);
    if (source === 'end' && end < start) splitStart.value = String(end);
  };

  const clearSplitPreview = () => {
    splitPreviewToken++;
    clearTimeout(splitPreviewTimer);
    splitPreviewTimer = null;
    [splitStartCanvas, splitEndCanvas].forEach((canvas) => {
      canvas.width = 0;
      canvas.height = 0;
      canvas.hidden = true;
    });
    splitStartEmpty.textContent = '加载中…';
    splitEndEmpty.textContent = '加载中…';
    splitStartEmpty.hidden = false;
    splitEndEmpty.hidden = false;
  };

  const renderSplitThumb = async (pageNumber, canvas) => {
    const page = await R.pdfDoc.getPage(pageNumber);
    try {
      const base = page.getViewport({ scale: 1.0 });
      const scale = Math.min(0.8, 160 / Math.max(1, base.width));
      const vp = page.getViewport({ scale });
      canvas.width = Math.max(1, Math.floor(vp.width));
      canvas.height = Math.max(1, Math.floor(vp.height));
      await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
    } finally {
      if (page.cleanup) { try { page.cleanup(); } catch (err) {} }
    }
  };

  const renderSplitPreview = async () => {
    const token = ++splitPreviewToken;
    const total = splitTotalPages();
    const start = Number(splitStart.value);
    const end = Number(splitEnd.value);
    splitPreviewStartPage.textContent = total && start ? `P${start}` : 'P?';
    splitPreviewEndPage.textContent = total && end ? `P${end}` : 'P?';

    const valid = splitPageValid(start, total) && splitPageValid(end, total);
    if (!valid) {
      splitStartCanvas.hidden = true;
      splitEndCanvas.hidden = true;
      splitStartEmpty.textContent = '页码无效';
      splitEndEmpty.textContent = '页码无效';
      splitStartEmpty.hidden = false;
      splitEndEmpty.hidden = false;
      return;
    }

    splitStartCanvas.hidden = true;
    splitEndCanvas.hidden = true;
    splitStartEmpty.textContent = '加载中…';
    splitEndEmpty.textContent = '加载中…';
    splitStartEmpty.hidden = false;
    splitEndEmpty.hidden = false;
    try {
      await renderSplitThumb(start, splitStartCanvas);
      if (token !== splitPreviewToken) return;
      await renderSplitThumb(end, splitEndCanvas);
    } catch (err) {
      if (token !== splitPreviewToken) return;
      console.warn('拆分缩略图渲染失败:', err);
      splitStartEmpty.textContent = '预览失败';
      splitEndEmpty.textContent = '预览失败';
      return;
    }
    if (token !== splitPreviewToken) return;
    splitStartCanvas.hidden = false;
    splitEndCanvas.hidden = false;
    splitStartEmpty.hidden = true;
    splitEndEmpty.hidden = true;
  };

  const scheduleSplitPreview = (delay = 140) => {
    clearTimeout(splitPreviewTimer);
    splitPreviewTimer = setTimeout(renderSplitPreview, delay);
  };

  const updateSplitRange = ({ refreshName = true, refreshPreview = true } = {}) => {
    const total = splitTotalPages();
    const start = Number(splitStart.value);
    const end = Number(splitEnd.value);
    let error = '';

    if (!total) error = '原 PDF 页数不可用，请重新打开乐谱';
    else if (!Number.isInteger(start) || start < 1 || start > total) error = `起始页必须是 1–${total} 之间的整数`;
    else if (!Number.isInteger(end) || end < 1 || end > total) error = `结束页必须是 1–${total} 之间的整数`;
    else if (start > end) error = '起始页不能大于结束页';

    splitRangeHint.textContent = error
      ? error
      : `原谱共 ${total} 页 · 将抽取第 ${start}–${end} 页，共 ${end - start + 1} 页`;
    splitRangeHint.classList.toggle('error', !!error);
    splitConfirm.disabled = !!error || splitBusy;

    if (!error && refreshName && !splitNameTouched) {
      splitName.value = splitDefaultName(start, end);
    }
    if (refreshPreview && splitModalMask.classList.contains('show')) scheduleSplitPreview();
  };

  const closeSplitPicker = () => {
    untrackLayer('split-picker');
    splitPickerMask.classList.remove('show');
  };

  const openSplitPicker = (target) => {
    const total = splitTotalPages();
    if (!total) return showToast('PDF 尚未准备好，请稍后再试');
    splitPickerTarget = target === 'end' ? 'end' : 'start';
    const input = splitPickerTarget === 'start' ? splitStart : splitEnd;
    const selected = Number(input.value);
    const current = splitCurrentPage();
    splitPickerTitle.textContent = splitPickerTarget === 'start' ? '选择起始页' : '选择结束页';
    splitPickerCurrent.textContent = `使用当前阅读页 P${current}`;
    splitPickerCurrent.dataset.page = String(current);

    splitPickerGrid.innerHTML = '';
    for (let i = 1; i <= total; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'split-page-btn';
      if (i === selected) btn.classList.add('selected');
      if (i === current) btn.classList.add('current');
      btn.dataset.page = String(i);
      btn.textContent = String(i);
      btn.setAttribute('aria-label', `第 ${i} 页`);
      splitPickerGrid.appendChild(btn);
    }
    splitPickerMask.classList.add('show');
    trackLayer('split-picker', closeSplitPicker);
    requestAnimationFrame(() => {
      const selectedBtn = splitPickerGrid.querySelector('.split-page-btn.selected');
      if (selectedBtn) selectedBtn.scrollIntoView({ block: 'center' });
    });
  };

  const applySplitPage = (page) => {
    const total = splitTotalPages();
    if (!splitPageValid(page, total)) return;
    if (splitPickerTarget === 'start') {
      splitStart.value = String(page);
      const end = Number(splitEnd.value);
      if (splitPageValid(end, total) && end < page) splitEnd.value = String(page);
    } else {
      splitEnd.value = String(page);
      const start = Number(splitStart.value);
      if (splitPageValid(start, total) && start > page) splitStart.value = String(page);
    }
    closeSplitPicker();
    updateSplitRange();
  };

  const readSplitForm = () => ({
    start: splitStart.value,
    end: splitEnd.value,
    name: splitName.value
  });

  const closeSplitModal = async (opts = {}) => {
    if (splitBusy) return;
    if (!opts.force && splitInitial && formChanged(splitInitial, readSplitForm())) {
      const ok = await confirmDiscard('放弃本次拆分？', '已修改的页码或名称不会保存。');
      if (!ok) return;
    }
    closeSplitPicker();
    clearSplitPreview();
    untrackLayer('split-modal');
    splitInitial = null;
    splitModalMask.classList.remove('show');
  };

  const openSplitModal = () => {
    if (!R.currentScoreId || !R.currentFileBlob) return showToast('还没有打开的 PDF');
    const total = splitTotalPages();
    if (!total) return showToast('PDF 尚未准备好，请稍后再试');

    const current = splitCurrentPage();
    splitBusy = false;
    splitNameTouched = false;
    splitStart.disabled = false;
    splitEnd.disabled = false;
    splitName.disabled = false;
    splitCancel.disabled = false;
    splitConfirm.disabled = false;
    splitConfirm.textContent = '建卡';
    splitStart.max = String(total);
    splitEnd.max = String(total);
    splitStart.value = String(current);
    splitEnd.value = String(current);
    splitInherit.textContent = R.currentTags.length
      ? `将沿用标签：${R.currentTags.join('，')}`
      : '新卡暂无标签，可建卡后在书架编辑';
    closeSplitPicker();
    clearSplitPreview();
    splitInitial = null;
    splitModalMask.classList.add('show');
    updateSplitRange();
    splitInitial = readSplitForm();
    trackLayer('split-modal', closeSplitModal);
    scheduleSplitPreview(0);
  };

  splitStart.oninput = () => { normalizeSplitRange('start'); updateSplitRange(); };
  splitEnd.oninput = () => { normalizeSplitRange('end'); updateSplitRange(); };
  splitName.oninput = () => { splitNameTouched = true; };
  splitPreviewStart.onclick = () => openSplitPicker('start');
  splitPreviewEnd.onclick = () => openSplitPicker('end');
  splitPickerGrid.onclick = (e) => {
    const btn = e.target.closest('.split-page-btn');
    if (!btn) return;
    applySplitPage(Number(btn.dataset.page));
  };
  splitPickerCurrent.onclick = () => applySplitPage(Number(splitPickerCurrent.dataset.page));
  splitPickerCancel.onclick = closeSplitPicker;
  bindBackdrop(splitPickerMask, closeSplitPicker);
  splitCancel.onclick = closeSplitModal;
  bindBackdrop(splitModalMask, closeSplitModal);

  splitConfirm.onclick = async () => {
    if (splitBusy) return;
    updateSplitRange({ refreshName: false });
    if (splitConfirm.disabled) return;

    const start = Number(splitStart.value);
    const end = Number(splitEnd.value);
    const name = splitName.value.trim();
    if (!name) { splitName.focus({ preventScroll: true }); return showToast('请输入新卡名称'); }

    splitBusy = true;
    splitStart.disabled = true;
    splitEnd.disabled = true;
    splitName.disabled = true;
    splitCancel.disabled = true;
    splitConfirm.disabled = true;
    splitPreviewStart.disabled = true;
    splitPreviewEnd.disabled = true;
    closeSplitPicker();
    splitConfirm.textContent = '正在建卡...';
    loading.textContent = '正在拆分 PDF...';
    loading.classList.add('show');

    let created = false;
    try {
      const result = await splitPdfPages(R.currentFileBlob, start, end, name);
      const fileName = /\.pdf$/i.test(name) ? name : `${name}.pdf`;
      const fileHash = await hashBlob(result.blob);
      await dbService.addScore(fileName, result.blob, { tags: R.currentTags.slice(), fileHash });
      created = true;
      try { await R.loadShelf(); } catch (err) { console.warn('建卡后刷新书架失败', err); }
      untrackLayer('split-modal');
      splitInitial = null;
      splitModalMask.classList.remove('show');
      clearSplitPreview();
      showToast(`已建卡：${name} · ${result.pageCount} 页（原谱保留）`);
    } catch (err) {
      console.error(err);
      if (created) {
        untrackLayer('split-modal');
        splitInitial = null;
        splitModalMask.classList.remove('show');
        clearSplitPreview();
        showToast('已建卡，但书架刷新失败');
      } else {
        const msg = /encrypt/i.test(err && err.message ? err.message : '')
          ? '该 PDF 已加密，暂不支持拆分'
          : (err && err.message ? err.message : 'PDF 拆分失败');
        await showAlert(msg, { title: '无法拆分' });
      }
    } finally {
      splitBusy = false;
      loading.classList.remove('show');
      splitStart.disabled = false;
      splitEnd.disabled = false;
      splitName.disabled = false;
      splitCancel.disabled = false;
      splitPreviewStart.disabled = false;
      splitPreviewEnd.disabled = false;
      splitConfirm.textContent = '建卡';
      updateSplitRange({ refreshName: false });
    }
  };

  btnSplit.onclick = openSplitModal;

}
