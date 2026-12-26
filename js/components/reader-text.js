// ==========================================
// js/components/reader-text.js
// 文本谱渲染与当前行高亮（R7 Step 2b：从 initLogic 闭包整体外移）
// 文本谱 DOM 构建、滚动时的高亮调度都在这里；组件只取回两个入口。
// ==========================================

import { SCORE_FORMAT } from '../services/score/score-format.js';
import { parseTextScore, readTextBlob } from '../services/score/text-score.js';

export function createReaderText(ctx) {
  const { reader: R, applyScale } = ctx;
  const $ = (id) => R.shadowRoot.getElementById(id);
  const container = $('contentContainer');
  const viewer = $('viewer');

  // ==================== 文本谱渲染 ====================
  const appendInlineChords = (el, text) => {
    // [C] 和弦原样保留括号，只上色，不重排歌词，保证空格与和弦位置不变
    const parts = String(text).split(/(\[[^\]\n]{1,24}\])/g);
    parts.forEach((part) => {
      if (!part) return;
      if (/^\[[^\]\n]{1,24}\]$/.test(part)) {
        const span = document.createElement('span');
        span.className = 'chord-token';
        span.textContent = part;
        el.appendChild(span);
      } else {
        el.appendChild(document.createTextNode(part));
      }
    });
  };

  const buildTextSheet = (parsed) => {
    const sheet = document.createElement('div');
    sheet.className = 'text-sheet';

    const head = document.createElement('div');
    head.className = 'text-head';
    const title = document.createElement('h2');
    title.className = 'text-title';
    title.textContent = parsed.meta.title || '未命名文本谱';
    head.appendChild(title);

    const subBits = [];
    if (parsed.meta.artist) subBits.push(parsed.meta.artist);
    if (parsed.meta.capo) subBits.push(`Capo ${parsed.meta.capo}`);
    if (parsed.meta.key) subBits.push(`Key ${parsed.meta.key}`);
    if (subBits.length) {
      const sub = document.createElement('p');
      sub.className = 'text-sub';
      sub.textContent = subBits.join(' · ');
      head.appendChild(sub);
    }
    sheet.appendChild(head);

    const blocks = parsed.blocks.slice();
    if (blocks[0] && blocks[0].type === 'section' && blocks[0].text === parsed.meta.title) blocks.shift();

    if (!blocks.length) {
      const empty = document.createElement('div');
      empty.className = 'text-block note';
      empty.textContent = '这份文本谱没有可显示的正文。';
      sheet.appendChild(empty);
      return sheet;
    }

    blocks.forEach((block) => {
      const el = document.createElement('div');
      el.className = `text-block ${block.type}`;
      if (block.type === 'empty') {
        el.textContent = '';
        el.setAttribute('aria-hidden', 'true');
      } else if (block.type === 'divider') {
        el.textContent = '';
        el.setAttribute('aria-hidden', 'true');
      } else if (block.type === 'line') {
        appendInlineChords(el, block.text);
      } else {
        el.textContent = block.text;
      }
      sheet.appendChild(el);
    });
    return sheet;
  };

  const renderTextScore = async (fileBlob, fileName) => {
    R.currentFormat = SCORE_FORMAT.TEXT;
    R.totalPages = 1;
    container.style.padding = '0';
    container.style.width = '100%';
    const parsed = parseTextScore(await readTextBlob(fileBlob), fileName);
    const sheet = buildTextSheet(parsed);
    container.appendChild(sheet);
    container.style.setProperty('--text-scale', String(R.scale));
    requestAnimationFrame(() => {
      updateTextHighlight();
      applyScale();
    });
    return parsed;
  };

  const updateTextHighlight = () => {
    if (R.currentFormat !== SCORE_FORMAT.TEXT) return;
    const blocks = Array.from(container.querySelectorAll('.text-sheet .text-block'));
    if (!blocks.length) return;
    const viewRect = viewer.getBoundingClientRect();
    const probe = viewer.scrollTop + viewer.clientHeight * 0.46;
    let target = blocks[0];
    for (const block of blocks) {
      if (!block.offsetHeight && block.classList.contains('empty')) continue;
      const top = block.getBoundingClientRect().top - viewRect.top + viewer.scrollTop;
      if (top <= probe) target = block;
      else break;
    }
    if (!target) return;
    const current = container.querySelector('.text-sheet .text-block.current');
    if (current === target) return;
    if (current) current.classList.remove('current');
    target.classList.add('current');
  };

  const scheduleTextHighlight = () => {
    if (R.currentFormat !== SCORE_FORMAT.TEXT || R.textHighlightRaf) return;
    R.textHighlightRaf = requestAnimationFrame(() => {
      R.textHighlightRaf = null;
      updateTextHighlight();
    });
  };

  return { renderTextScore, scheduleTextHighlight };
}
