// ==========================================
// js/services/score/score-display.js
// 书架卡片显示层纯函数（R7 Step 1 从 sheet-reader.js 机械搬移）
// 只加 export、不改签名与函数体；依赖 score-format 的 SCORE_FORMAT / fileExtension / textFormatLabel。
// ==========================================

import { SCORE_FORMAT, fileExtension, textFormatLabel } from './score-format.js';

// 名称 / 标签直接进了 innerHTML，恢复或云下载的备份可能来自他人，必须转义
export const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

// grid-sm 封面角标用的短格式标签（完整描述仍走 formatDisplay）
export function formatBadge(format, name = '') {
  if (format === SCORE_FORMAT.PDF) return 'PDF';
  if (format === SCORE_FORMAT.IMAGE) return 'IMG';
  if (format === SCORE_FORMAT.GP) return fileExtension(name).toLowerCase() === 'gpx' ? 'GPX' : 'GP';
  if (format === SCORE_FORMAT.TEXT) return textFormatLabel(name);
  const ext = fileExtension(name);
  return ext ? ext.slice(0, 4).toUpperCase() : 'FILE';
}

// T-05：卡片标题剥掉扩展名（后缀由 meta 行的 formatDisplay 承担），避免 .pdf/.gpx 被拆到第二行。
// 只剥已知看起来像扩展名的尾段，原名仍保留在 title 属性里可悬停查看。
export function scoreTitleOf(name = '') {
  const raw = String(name || '');
  const ext = fileExtension(raw);
  if (!ext) return raw;
  const suffix = `.${ext}`;
  if (raw.length <= suffix.length) return raw;
  return raw.toLowerCase().endsWith(suffix) ? raw.slice(0, -suffix.length) : raw;
}
