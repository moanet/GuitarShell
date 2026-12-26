// ==========================================
// js/components/reader-pdf.js
// PDF 渲染窗口（虚拟化 + 分辨率自适应）（R7 Step 2b：从 sheet-reader.js 的 initLogic 闭包整体外移）
// 位图窗口、串行渲染队列、缩放重渲、销毁都在这里；组件只取回 renderPDFLazy，其余经实例方法调用。
// ==========================================

export function createReaderPdf(ctx) {
  const { reader: R } = ctx;
  const $ = (id) => R.shadowRoot.getElementById(id);
  const container = $('contentContainer');
  const viewer = $('viewer');
  const loading = $('loading');
  let pdfjsLib = null;

  const loadPdfLib = async () => {
    if (window.pdfjsLib) { pdfjsLib = window.pdfjsLib; return pdfjsLib; }
    loading.textContent = '正在加载解析引擎...'; loading.classList.add('show');
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = './js/lib/pdf.js'; 
      script.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = './js/lib/pdf.worker.js';
          pdfjsLib = window.pdfjsLib; loading.classList.remove('show'); resolve(pdfjsLib);
        } else { loading.classList.remove('show'); reject(new Error('pdf.js 加载未挂载')); }
      };
      script.onerror = () => { loading.classList.remove('show'); reject(new Error('找不到本地文件')); };
      document.head.appendChild(script);
    });
  };

  // ==================== PDF 渲染：虚拟化 + 分辨率自适应 ====================
  // 口径：同时只保留「当前可见页 ±3 页」的位图，滚走即释放；
  //      位图密度 = 实际显示宽度 × min(DPR, 2)，缩放后按新宽度重渲。
  const PDF_MAX_DPR = 2;
  const PDF_KEEP_RADIUS = 3;
  const PDF_PRELOAD_RADIUS = 1;

  const currentDensity = () => Math.min(window.devicePixelRatio || 1, PDF_MAX_DPR);

  const pageBoxOf = (n) => container.querySelector(`.page-box[data-page="${n}"]`);

  const pdfRecord = (n) => {
    if (!R.pdfPages) R.pdfPages = new Map();
    let rec = R.pdfPages.get(n);
    if (!rec) {
      rec = { status: 'empty', canvas: null, page: null, task: null, box: null };
      R.pdfPages.set(n, rec);
    }
    if (!rec.box) rec.box = pageBoxOf(n);
    return rec;
  };

  // 当前可视页范围（跨页时两页都算可见）
  const visiblePageRange = () => {
    const boxes = container.querySelectorAll('.page-box');
    if (!boxes.length) return null;
    const viewTop = viewer.getBoundingClientRect().top;
    const scrollTop = viewer.scrollTop;
    const viewBottom = scrollTop + (viewer.clientHeight || 1);
    let first = 0, last = 0;
    for (const box of boxes) {
      const top = box.getBoundingClientRect().top - viewTop + scrollTop;
      const bottom = top + box.offsetHeight;
      if (bottom < scrollTop || top > viewBottom) continue;
      const n = parseInt(box.dataset.page, 10);
      if (!first) first = n;
      last = Math.max(last, n);
    }
    if (!first) {
      // 完全落在页间留白：取离视口最近的一页，避免不渲染
      let nearest = 1, min = Infinity;
      for (const box of boxes) {
        const top = box.getBoundingClientRect().top - viewTop + scrollTop;
        const d = Math.abs(top - scrollTop);
        if (d < min) { min = d; nearest = parseInt(box.dataset.page, 10); }
      }
      first = last = nearest;
    }
    return { first, last };
  };

  const isRetained = (n) => {
    const range = R.pdfWindowRange;
    if (!range) return true;
    return n >= range.from && n <= range.to;
  };

  const evictPage = (n) => {
    const rec = R.pdfPages && R.pdfPages.get(n);
    if (!rec) return;
    if (rec.task) { try { rec.task.cancel(); } catch (err) {} rec.task = null; }
    if (rec.canvas) { rec.canvas.width = 0; rec.canvas.height = 0; rec.canvas = null; }
    if (rec.page && rec.page.cleanup) { try { rec.page.cleanup(); } catch (err) {} }
    rec.page = null;
    if (rec.box) { rec.box.innerHTML = ''; rec.box.classList.remove('loaded'); }
    rec.status = 'empty';
  };

  const renderPdfPage = async (n) => {
    const rec = pdfRecord(n);
    if (!rec.box || !R.pdfDoc) return;
    const page = rec.page || (rec.page = await R.pdfDoc.getPage(n));
    const baseViewport = page.getViewport({ scale: 1.0 });
    const cssWidth = container.clientWidth || viewer.clientWidth || baseViewport.width;
    const scale = Math.max(0.6, Math.min(3.2, (cssWidth / baseViewport.width) * currentDensity()));
    const vp = page.getViewport({ scale });

    if (!rec.canvas) rec.canvas = document.createElement('canvas');
    rec.canvas.width = Math.floor(vp.width);
    rec.canvas.height = Math.floor(vp.height);
    rec.status = 'rendering';
    rec.task = page.render({ canvasContext: rec.canvas.getContext('2d'), viewport: vp });
    try {
      await rec.task.promise;
    } catch (err) {
      rec.status = 'empty';
      throw err;
    }
    rec.task = null;

    // 渲染期间可能已经滚出保留窗口：别把图塞回去，直接释放
    if (!isRetained(n) || !rec.box) { evictPage(n); return; }
    rec.box.innerHTML = '';
    rec.box.appendChild(rec.canvas);
    rec.box.classList.add('loaded');
    rec.status = 'ready';
  };

  // 串行排队：一次只渲染一页，滚动时先渲染可见页，再补窗口内其余页
  const ensurePageRendered = (n) => {
    const rec = pdfRecord(n);
    if (rec.status === 'rendering' || rec.status === 'queued' || rec.status === 'ready') return;
    rec.status = 'queued';
    R.pdfJobChain = (R.pdfJobChain || Promise.resolve()).then(async () => {
      const cur = pdfRecord(n);
      if (cur.status !== 'queued') return; // 排队期间被释放
      try { await renderPdfPage(n); }
      catch (err) { console.warn('PDF 页渲染失败', n, err); cur.status = 'empty'; }
    });
  };

  const updatePdfWindow = () => {
    if (!R.pdfDoc || !R.pdfPages) return;
    const range = visiblePageRange();
    if (!range) return;

    const keepFrom = Math.max(1, range.first - PDF_KEEP_RADIUS);
    const keepTo = Math.min(R.totalPages, range.last + PDF_KEEP_RADIUS);
    R.pdfWindowRange = { from: keepFrom, to: keepTo };

    // 1) 释放窗口外的位图
    for (const n of Array.from(R.pdfPages.keys())) {
      if (n < keepFrom || n > keepTo) evictPage(n);
    }

    // 2) 可见页 ±1 先渲染，其余窗口内页排队补齐
    const visFrom = Math.max(1, range.first - PDF_PRELOAD_RADIUS);
    const visTo = Math.min(R.totalPages, range.last + PDF_PRELOAD_RADIUS);
    const queue = [];
    for (let n = visFrom; n <= visTo; n++) queue.push(n);
    for (let n = keepFrom; n <= keepTo; n++) if (n < visFrom || n > visTo) queue.push(n);
    queue.forEach(ensurePageRendered);
  };
  R.updatePdfWindow = updatePdfWindow;

  const requestPdfWindowUpdate = () => {
    if (R.pdfRaf) return;
    R.pdfRaf = requestAnimationFrame(() => { R.pdfRaf = null; updatePdfWindow(); });
  };
  viewer.addEventListener('scroll', requestPdfWindowUpdate, { passive: true });

  // 窗口尺寸 / 横竖屏变化：容器宽度变了，位图按新宽度重渲
  R.handlePdfResize = () => { if (R.refreshPdfResolution) R.refreshPdfResolution(); };
  window.addEventListener('resize', R.handlePdfResize);

  // 缩放后重渲：先把已就绪的页标 stale，再让窗口逻辑补渲
  R.refreshPdfResolution = () => {
    if (!R.pdfDoc) return;
    clearTimeout(R.pdfRefreshTimer);
    R.pdfRefreshTimer = setTimeout(() => {
      if (!R.pdfDoc || !R.pdfPages) return;
      for (const rec of R.pdfPages.values()) {
        if (rec.status === 'ready') rec.status = 'stale';
      }
      updatePdfWindow();
    }, 250);
  };

  // 关谱 / 换谱时彻底释放：取消渲染、清位图、销毁 pdf 文档
  const destroyPdf = () => {
    clearTimeout(R.pdfRefreshTimer);
    if (R.pdfRaf) { cancelAnimationFrame(R.pdfRaf); R.pdfRaf = null; }
    if (R.pdfPages) {
      for (const n of Array.from(R.pdfPages.keys())) evictPage(n);
      R.pdfPages.clear();
    }
    R.pdfWindowRange = null;
    R.pdfJobChain = Promise.resolve();
    if (R.pdfDoc) {
      try { R.pdfDoc.destroy(); } catch (err) {}
      R.pdfDoc = null;
    }
  };
  R.destroyPdf = destroyPdf;

  const renderPDFLazy = async (fileBlob) => {
    const lib = await loadPdfLib();
    const arrayBuffer = await fileBlob.arrayBuffer();
    const pdf = await lib.getDocument({ data: arrayBuffer }).promise;
    R.pdfDoc = pdf;
    R.pdfPages = new Map();
    R.totalPages = pdf.numPages;

    // 只取首页量一下宽高比，量完立刻释放，别占着页对象
    const firstPage = await pdf.getPage(1);
    const viewport = firstPage.getViewport({ scale: 1.0 });
    const ratio = viewport.height / viewport.width;
    if (firstPage.cleanup) { try { firstPage.cleanup(); } catch (err) {} }

    container.innerHTML = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const pageBox = document.createElement('div');
      pageBox.className = 'page-box';
      pageBox.dataset.page = i;
      pageBox.style.aspectRatio = `1 / ${ratio}`; // 先占位，滚到才渲染，滚动条长度稳定
      container.appendChild(pageBox);
    }

    updatePdfWindow();
    requestAnimationFrame(() => updatePdfWindow());
  };

  return { renderPDFLazy };
}
