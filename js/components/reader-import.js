// ==========================================
// js/components/reader-import.js
// 导入（R7 Step 2c：从 initLogic 闭包整体外移）
// 逻辑原样搬迁，this. 改 R.；组件只创建模块。
// ==========================================

import { dbService } from '../services/storage/db.js';
import { hashBlob } from '../services/score/file-hash.js';
import { findDuplicateScore } from '../services/score/score-dedup.js';
import { showConfirm, showAlert } from './app-dialog.js';
import { isNativeGalleryAvailable, pickGalleryImages, takeGalleryFiles } from '../services/app/gallery-picker.js';
import { detectScoreFormat, formatDisplay, formatIcon, isPdfBlob, SCORE_FORMAT, isGpLiteScore, isGpScore, gpLiteFormat, fileExtension, textFormatLabel } from '../services/score/score-format.js';
import { sniffScoreText, withScoreExtension } from '../services/score/score-text-sniff.js';
import { inspectGpFile } from '../services/score/gp-import.js';

export function createReaderImport(ctx) {
  const { reader: R,
    loading,
    name,
    showToast,
    closeActionSheet,
    btnImportMain,
    actionSheetMask,
    trackLayer
  } = ctx;
  const $ = (id) => R.shadowRoot.getElementById(id);

  const handleFiles = async (filesArray, { extraNotice = '' } = {}) => {
    if (!filesArray || filesArray.length === 0) return;
    loading.textContent = `正在导入 ${filesArray.length} 个文件...`; loading.classList.add('show');
    
    let addedCount = 0;
    let dupCount = 0;
    let failCount = 0;
    const importErrors = [];
    
    try {
      const existingScores = await dbService.getAllScores();
      for (const file of filesArray) {
        const importName = (file.name || '').trim() || '未命名乐谱';
        let format = detectScoreFormat(importName, file.type);
        // Android 文件选择器遇到超长文件名时可能截断 .pdf 后缀，
        // 且部分来源的 MIME 是 application/octet-stream；此时用文件头兜底。
        if (!format && await isPdfBlob(file)) format = SCORE_FORMAT.PDF;
        // 文件名 / 扩展名 / MIME 都无法判断时，读前 8 KB 看是否为 GTM / ChordPro。
        let sniffedKind = '';
        if (!format) {
          const sniffed = await sniffScoreText(file);
          if (sniffed.kind) {
            format = SCORE_FORMAT.TEXT;
            sniffedKind = sniffed.kind;
          }
        }
        const storedName = sniffedKind ? withScoreExtension(importName, sniffedKind) : importName;
        if (format) {
          let gpMeta = null;
          if (format === SCORE_FORMAT.GP) {
            loading.textContent = `正在解析 GP 谱 ${importName}...`;
            try {
              const inspected = await inspectGpFile(file);
              gpMeta = {
                format: inspected.format,
                title: inspected.title,
                measures: inspected.measures,
                tuning: inspected.tuning,
                playOrder: inspected.playOrder,
                trackIndex: inspected.trackIndex,
                trackIds: inspected.trackIds,
                trackNames: inspected.trackNames,
                trackCount: inspected.trackCount,
                selectedTrackId: inspected.selectedTrackId
              };
            } catch (gpErr) {
              console.error('GP 解析失败:', importName, gpErr);
              importErrors.push(`${importName}：${gpErr.message}`);
              failCount++;
              continue;
            }
          }
          let fileHash = '';
          try {
            loading.textContent = `正在校验 ${importName}...`;
            fileHash = await hashBlob(file);
          } catch (hashErr) {
            // 哈希失败不阻断导入，退回名称 + 大小判重
            console.warn('[导入] 计算文件哈希失败:', importName, hashErr.message);
          }

          const duplicate = await findDuplicateScore(existingScores, file, fileHash);
          if (duplicate) {
            dupCount++;
            continue;
          }
          
          try {
            const id = await dbService.addScore(storedName, file, { fileHash, format, gpMeta });
            existingScores.push({ id, name: storedName, fileBlob: file, fileHash, format, gpMeta });
            addedCount++;
          } catch (err) {
            console.error('保存文件失败:', importName, err);
            failCount++;
          }
        } else {
          failCount++;
        }
      }
      
      let msg = `导入完成: 成功 ${addedCount} 本`;
      if (dupCount > 0) msg += `, 跳过重复 ${dupCount} 本`;
      if (failCount > 0) msg += `, 失败/不支持 ${failCount} 本`;
      
      if (addedCount > 0 || dupCount > 0) {
        showToast(msg + extraNotice);
      } else {
        showToast('没有找到支持的格式或全部导入失败' + extraNotice);
      }
      if (importErrors.length) {
        await showAlert(importErrors.join('\n'), { title: '部分 GP 谱无法导入' });
      }
      
      R.loadShelf();
    } catch (err) {
      console.error(err);
      showToast(`导入出错：${err.message}`);
    } finally {
      loading.classList.remove('show'); 
    }
  };

  // 核心修复：先将 FileList 转为真正的 Array 拷贝，然后再清空 input 的值，防止异步操作中文件被浏览器销毁！
  const handleInputChange = (e) => {
    const input = e.target;
    const files = Array.from(input.files);
    input.value = ''; 
    closeActionSheet();
    if (input.id === 'inputGallery') {
      const { files: limited, truncated } = takeGalleryFiles(files);
      handleFiles(limited, {
        extraNotice: truncated ? '，一次最多 20 张，已取前 20 张' : ''
      });
      return;
    }
    handleFiles(files); 
  };

  $('inputSingleFile').onchange = handleInputChange;
  $('inputFolder').onchange = handleInputChange;
  $('inputCamera').onchange = handleInputChange;
  $('inputGallery').onchange = handleInputChange;
  $('inputMobileFile').onchange = handleInputChange;
  
  btnImportMain.onclick = () => {
    if (R.isMobile) {
      actionSheetMask.classList.add('show');
      trackLayer('import-sheet', closeActionSheet);
    } else {
      $('inputSingleFile').click();
    }
  };
  $('btnFolderMain').onclick = () => $('inputFolder').click();
  $('btnCancel').onclick = closeActionSheet;
  $('btnCamera').onclick = () => {
    closeActionSheet();
    $('inputCamera').click();
  };
  $('btnMobileFile').onclick = () => {
    closeActionSheet();
    $('inputMobileFile').click();
  };
  $('btnGallery').onclick = async () => {
    closeActionSheet();

    if (!isNativeGalleryAvailable()) {
      $('inputGallery').click();
      return;
    }

    try {
      const result = await pickGalleryImages({
        limit: 20,
        onPicked: () => {
          loading.textContent = '正在读取照片...';
          loading.classList.add('show');
        }
      });

      const notices = [];
      if (result.failed > 0) notices.push(`${result.failed} 张读取失败`);
      if (result.truncated > 0) notices.push(`已取前 20 张`);
      await handleFiles(result.files, {
        extraNotice: notices.length ? `，${notices.join('，')}` : ''
      });
    } catch (err) {
      if (err && err.code === 'PICK_CANCELLED') return;
      if (err && err.code === 'PICK_UNAVAILABLE') {
        loading.classList.remove('show');
        $('inputGallery').click();
        return;
      }
      console.error('[相册导入]', err);
      showToast(`相册导入失败：${err && err.message ? err.message : '请重试'}`);
    } finally {
      loading.classList.remove('show');
    }
  };

  return {};
}
