// ==========================================
// js/services/score/score-format.js
// 乐谱格式的唯一判定入口：PDF / 图片 / 文本谱
// 旧记录没有 format 字段时，用扩展名与 MIME 惰性推断
// ==========================================

import { icon } from '../ui/icons.js';

export const SCORE_FORMAT = {
  PDF: 'pdf',
  IMAGE: 'image',
  TEXT: 'text',
  GP: 'gp'
};

const TEXT_EXTENSIONS = ['txt', 'md', 'markdown', 'cho', 'chordpro', 'pro', 'gtm'];
const PLAYABLE_EXTENSIONS = ['gtm', 'cho', 'chordpro', 'pro', 'gp', 'gpx'];
// gp3/gp4/gp5 是旧版 Guitar Pro 容器，必须在导入阶段进入 GP 解析器，
// 由解析器给出“仅支持 GP6/GP7”的专用拒绝提示，而不是静默当作未知格式。
const GP_EXTENSIONS = ['gp', 'gpx', 'gp3', 'gp4', 'gp5'];
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'heic', 'heif'];

export function fileExtension(name = '') {
  const match = String(name).toLowerCase().match(/\.([a-z0-9]+)$/);
  return match ? match[1] : '';
}

export function isTextFileName(name = '') {
  return TEXT_EXTENSIONS.includes(fileExtension(name));
}

// GP-lite 可播放入口：.gtm 六线谱，以及 ChordPro 系文本谱。
export function isGpLiteScore(name = '') {
  return PLAYABLE_EXTENSIONS.includes(fileExtension(name));
}

export function isGpScore(name = '') {
  return GP_EXTENSIONS.includes(fileExtension(name));
}

export function isGtmScore(name = '') {
  return fileExtension(name) === 'gtm';
}

export function gpLiteFormat(name = '') {
  if (isGpScore(name)) return 'gp';
  return isGtmScore(name) ? 'gtm' : 'cho';
}

export function isTextMime(mime = '') {
  const value = String(mime).toLowerCase();
  return value === 'text/plain' || value === 'text/markdown' || value === 'text/x-markdown';
}

/**
 * 文件名 / MIME 都不可靠时，用 PDF 文件头兜底。
 * Android 文件选择器对超长文件名可能截断后缀，MIME 又常是 octet-stream。
 * @param {Blob} blob
 * @returns {Promise<boolean>}
 */
export async function isPdfBlob(blob) {
  if (!blob || typeof blob.slice !== 'function') return false;
  try {
    const head = new Uint8Array(await blob.slice(0, 1024).arrayBuffer());
    const magic = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-
    for (let i = 0; i <= head.length - magic.length; i++) {
      if (magic.every((byte, offset) => head[i + offset] === byte)) return true;
    }
  } catch (err) {
    console.warn('[格式识别] 读取文件头失败:', err.message);
  }
  return false;
}

/**
 * @param {string} name 文件名
 * @param {string} mime Blob / File 的 type
 * @param {string} storedFormat 记录里已有的 format
 * @returns {'pdf'|'image'|'text'|'gp'|''}
 */
export function detectScoreFormat(name = '', mime = '', storedFormat = '') {
  if (storedFormat === SCORE_FORMAT.PDF || storedFormat === SCORE_FORMAT.IMAGE || storedFormat === SCORE_FORMAT.TEXT || storedFormat === SCORE_FORMAT.GP) {
    return storedFormat;
  }

  const ext = fileExtension(name);
  const type = String(mime).toLowerCase();

  if (type === 'application/pdf' || ext === 'pdf') return SCORE_FORMAT.PDF;
  if (type.startsWith('image/') || IMAGE_EXTENSIONS.includes(ext)) return SCORE_FORMAT.IMAGE;
  if (GP_EXTENSIONS.includes(ext)) return SCORE_FORMAT.GP;
  if (isTextMime(type) || TEXT_EXTENSIONS.includes(ext)) return SCORE_FORMAT.TEXT;
  return '';
}

export function isTextFormat(name, mime, storedFormat) {
  return detectScoreFormat(name, mime, storedFormat) === SCORE_FORMAT.TEXT;
}

export function textFormatLabel(name = '') {
  const ext = fileExtension(name);
  if (ext === 'md' || ext === 'markdown') return 'MD';
  if (ext === 'cho' || ext === 'chordpro' || ext === 'pro') return 'CHO';
  if (ext === 'gtm') return 'GT';
  if (ext === 'txt') return 'TXT';
  return 'TEXT';
}

export function formatDisplay(format, name = '', pageCount = 0, gpMeta = null) {
  if (format === SCORE_FORMAT.PDF) {
    return pageCount > 0 ? `PDF · ${pageCount} 页` : 'PDF';
  }
  if (format === SCORE_FORMAT.IMAGE) return '图片';
  if (format === SCORE_FORMAT.GP) {
    const ext = fileExtension(name) === 'gpx' ? 'GPX' : 'GP';
    const measures = Number(gpMeta?.measures) || 0;
    return measures > 0 ? `${ext} · ${measures} 小节 · 只读` : `${ext} · 只读`;
  }
  if (format === SCORE_FORMAT.TEXT) return textFormatLabel(name);
  return '未知';
}

export function formatIcon(format, name = '') {
  if (format === SCORE_FORMAT.PDF) return icon('file', 24);
  if (format === SCORE_FORMAT.TEXT) return icon(textFormatLabel(name) === 'TXT' ? 'text' : 'music', 24);
  if (format === SCORE_FORMAT.GP) return icon('music', 24);
  return icon('image', 24);
}
