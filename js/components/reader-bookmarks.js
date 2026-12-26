// ==========================================
// js/components/reader-bookmarks.js
// 页级书签（R7 Step 2：从 sheet-reader.js 的 initLogic 闭包整体外移，行为零变化）
// 进模块的是「组件实例 + 闭包里的兄弟函数」，出模块的是同一批函数引用；
// 元素查询与事件绑定仍在模块内一次完成，调用点留在原位置，执行顺序与原来一致。
// ==========================================

import { dbService } from '../services/storage/db.js';
import { bindBackdrop } from '../services/ui/ui-layer.js';

export function createReaderBookmarks(ctx) {
  const {
    reader: R, showToast, scrollToPage, getReadingPosition, trackLayer, untrackLayer
  } = ctx;
  const $ = (id) => R.shadowRoot.getElementById(id);

  // ==================== 页级书签（存进乐谱记录的 bookmarks 字段，随备份 / 云同步一起走） ====================
  const btnBookmarks = $('btnBookmarks');
  const bookmarkMask = $('bookmarkMask');
  const bmList = $('bmList');

  const updateBookmarkBadge = () => {
    const badge = $('bookmarkBadge');
    if (!badge) return;
    const count = R.bookmarks.length;
    badge.textContent = count > 9 ? '9+' : String(count);
    badge.hidden = count === 0;
    btnBookmarks.setAttribute('aria-label', count ? `本书书签，共 ${count} 个` : '本书书签');
  };

  const persistBookmarks = async () => {
    if (!R.currentScoreId) return;
    await dbService.updateScore(R.currentScoreId, { bookmarks: R.bookmarks.slice() });
    const cached = R.allScores.find(s => s.id === R.currentScoreId);
    if (cached) cached.bookmarks = R.bookmarks.slice();
  };

  const renderBookmarkList = () => {
    if (!R.bookmarks.length) {
      bmList.innerHTML = `<div class="bm-empty">还没有书签：翻到想记住的一页，点上面的「收藏当前页」</div>`;
      return;
    }
    bmList.innerHTML = '';
    R.bookmarks.slice().sort((a, b) => a.page - b.page).forEach(bm => {
      const d = new Date(bm.at || Date.now());
      const timeStr = `${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      const row = document.createElement('div');
      row.className = 'bm-row';
      row.innerHTML = `
        <div class="bm-page">第 ${bm.page} 页</div>
        <div class="bm-time">${timeStr}</div>
        <button class="bm-del">删除</button>
      `;
      row.onclick = (e) => {
        if (e.target.closest('.bm-del')) return;
        closeBookmarks();
        scrollToPage(bm.page, 0);
      };
      row.querySelector('.bm-del').onclick = async (e) => {
        e.stopPropagation();
        R.bookmarks = R.bookmarks.filter(b => b.page !== bm.page);
        await persistBookmarks();
        updateBookmarkBadge();
        renderBookmarkList();
      };
      bmList.appendChild(row);
    });
  };

  const addBookmark = async () => {
    if (!R.currentScoreId) return showToast('还没有打开的谱子');
    const page = Math.max(1, getReadingPosition().page || 1);
    const now = Date.now();
    const existing = R.bookmarks.find(b => b.page === page);
    if (existing) existing.at = now;
    else R.bookmarks.push({ page, at: now });

    // 最多留 30 个，超出按收藏时间丢最旧的
    if (R.bookmarks.length > 30) {
      R.bookmarks.sort((a, b) => a.at - b.at).splice(0, R.bookmarks.length - 30);
    }
    R.bookmarks.sort((a, b) => a.page - b.page);

    await persistBookmarks();
    updateBookmarkBadge();
    renderBookmarkList();
    showToast(`已收藏第 ${page} 页`);
  };

  const closeBookmarks = () => {
    untrackLayer('bookmarks');
    bookmarkMask.classList.remove('show');
  };
  btnBookmarks.onclick = () => {
    renderBookmarkList();
    bookmarkMask.classList.add('show');
    trackLayer('bookmarks', closeBookmarks);
  };
  $('bmClose').onclick = closeBookmarks;
  $('bmAdd').onclick = addBookmark;
  bindBackdrop(bookmarkMask, closeBookmarks);

  return { updateBookmarkBadge, renderBookmarkList, addBookmark, closeBookmarks, persistBookmarks };
}
