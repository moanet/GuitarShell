// ==========================================
// js/components/reader-covers.js
// 书架封面水化（blob → objectURL → 卡片）(R7 Step 2b：从 initLogic 闭包整体外移)
// 并发 3 批 + 序号作废机制原样保留；组件只取回 hydrateCovers，revokeCoverUrls 仍挂实例。
// ==========================================

import { detectScoreFormat, formatDisplay } from '../services/score/score-format.js';
import { ensureCoverForScore } from '../services/storage/cover-cache.js';

export function createReaderCovers(ctx) {
  const { reader: R } = ctx;
  const $ = (id) => R.shadowRoot.getElementById(id);
  const shelfView = $('shelfView');

  const revokeCoverUrls = () => {
    R.coverUrls.forEach((url) => {
      try { URL.revokeObjectURL(url); } catch (err) {}
    });
    R.coverUrls.clear();
    R.coverSeq += 1;
  };
  R.revokeCoverUrls = revokeCoverUrls;

  const updateCardMeta = (card, score) => {
    const meta = card.querySelector('.score-meta');
    if (!meta) return;
    const format = detectScoreFormat(score.name, score.fileBlob && score.fileBlob.type, score.format);
    meta.textContent = formatDisplay(format, score.name, score.pageCount);
  };

  const hydrateOneCover = async (score, seq) => {
    if (seq !== R.coverSeq) return;
    const card = shelfView.querySelector(`.score-card[data-score-id="${score.id}"]`);
    if (!card) return;
    const cover = card.querySelector('.score-cover');
    if (!cover) return;

    const blob = await ensureCoverForScore(score);
    if (seq !== R.coverSeq) return;
    if (blob) {
      const url = URL.createObjectURL(blob);
      R.coverUrls.set(score.id, url);
      let img = cover.querySelector('img');
      if (!img) {
        img = document.createElement('img');
        img.alt = '';
        img.decoding = 'async';
        cover.appendChild(img);
      }
      img.src = url;
      cover.classList.add('has-cover');
    }
    updateCardMeta(card, score);
  };

  const hydrateCovers = async (scores) => {
    const seq = R.coverSeq;
    // 小批并发：PDF 首页解析不要太挤，也不能让 30 张卡排成一条长队
    const batchSize = 3;
    for (let i = 0; i < scores.length; i += batchSize) {
      if (seq !== R.coverSeq) return;
      await Promise.all(scores.slice(i, i + batchSize).map((score) => hydrateOneCover(score, seq)));
    }
  };

  return { hydrateCovers };
}
