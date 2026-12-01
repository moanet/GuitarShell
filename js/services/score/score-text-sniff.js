// ==========================================
// js/services/score/score-text-sniff.js
// 文件名 / 扩展名 / MIME 都不可靠时的文本谱兜底
//
// 只读文件前 8 KB，识别 GP-lite 六线谱与 ChordPro。
// 不把任意普通文本当乐谱；命中后由导入层补 .gtm / .cho。
// ==========================================

const SNIFF_BYTES = 8192;

const GTM_SYNTAX_RE = /^[ \t]*#[ \t]*syntax[ \t]*=[ \t]*tab\b/im;
const TAB_STAFF_RE = /^[ \t]*[eBGDAE][ \t]*\|/gm;

const CHORDPRO_DIRECTIVE_RE = /^[ \t]*\{[ \t]*(?:title|t|artist|subtitle|st|key|capo|comment|c|note|section|start_of_[a-z_]+|end_of_[a-z_]+|chorus|verse|bridge)\b/im;
const CHORD_TOKEN_RE = /\[[ \t]*[A-G](?:#|b)?(?:maj|min|m|dim|aug|sus)?[0-9]*(?:(?:sus|add|b|#)?[0-9]+)?(?:\/[A-G](?:#|b)?)?[ \t]*\]/g;

function emptyResult(text = '') {
  return { kind: '', text };
}

/**
 * 读取文件名 / MIME 无法判断的文本文件头，识别乐谱类型。
 * @param {Blob} blob
 * @returns {Promise<{kind: 'gtm'|'cho'|'', text: string}>}
 */
export async function sniffScoreText(blob) {
  if (!blob) return emptyResult();
  let text = '';
  try {
    if (typeof blob.slice === 'function') {
      text = await blob.slice(0, SNIFF_BYTES).text();
    } else if (typeof blob.text === 'function') {
      text = await blob.text();
    }
  } catch (err) {
    console.warn('[格式识别] 读取文本文件头失败:', err.message);
    return emptyResult();
  }

  text = String(text || '').replace(/^\uFEFF/, '');
  const head = text.slice(0, SNIFF_BYTES);
  if (!head.trim() || head.includes('\u0000')) return emptyResult(head);

  if (GTM_SYNTAX_RE.test(head) || (head.match(TAB_STAFF_RE) || []).length >= 2) {
    return { kind: 'gtm', text: head };
  }

  if (CHORDPRO_DIRECTIVE_RE.test(head) || (head.match(CHORD_TOKEN_RE) || []).length >= 2) {
    return { kind: 'cho', text: head };
  }

  return emptyResult(head);
}

/**
 * 只给没有扩展名的文件补可播放后缀；已有扩展名不动。
 * @param {string} name
 * @param {'gtm'|'cho'|''} kind
 * @returns {string}
 */
export function withScoreExtension(name = '', kind = '') {
  const value = String(name || '').trim() || '未命名乐谱';
  if (kind !== 'gtm' && kind !== 'cho') return value;
  if (/\.[a-z0-9]+$/i.test(value)) return value;
  return `${value}.${kind}`;
}
