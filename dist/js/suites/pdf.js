/**
 * Hivly Category Suite Module (loaded lazily by /js/hivly-core-engine.js)
 */
(function (core) {
  'use strict';
  if (!core) return;
  const {
    getToolContext,
    copyText,
    ensureExtension,
    downloadBlob,
    escapeHtml,
    downloadFile,
    printStyledDocument,
    formatUrl,
    ensureHtml2Canvas,
    ensurePdfLib,
    exportExactElementPdf,
    setSafeText,
    safeNum,
    safeInt,
    formatMoney,
    formatMoneyRound,
    formatPct,
    phase4bHelpers,
    registerSuite,
    runSuite,
    init
  } = core;

  function setupPdfSuite(ctx) {
    const isPdf = ctx.category === 'pdf' || ctx.path.includes('/pdf/') || ctx.host.startsWith('pdf.');
    if (!isPdf) return;
    // Let image-tools-engine.js handle PDF encryption/decryption and pdf-editor.js handle the standalone PDF Editor
    if (ctx.path.includes('protect-pdf') || ctx.path.includes('unlock-pdf') || ctx.path.includes('pdf-editor')) return;

    const island = document.querySelector('astro-island') || document;
    const dropZone = island.querySelector('div.border-dashed:not(a), div[class*="border-dashed"]:not(a)') || island.querySelector('.border-dashed');
    let fileInp = island.querySelector('input[type="file"]');

    if (!fileInp) {
      fileInp = document.createElement('input');
      fileInp.type = 'file';
      fileInp.accept = 'application/pdf,.pdf';
      fileInp.style.display = 'none';
      document.body.appendChild(fileInp);
    } else {
      fileInp.accept = 'application/pdf,.pdf';
      if (ctx.path.includes('merge-pdf')) fileInp.multiple = true;
    }

    const buttons = Array.from(island.querySelectorAll('button')).filter(b => !b.closest('.tools-menu'));
    const chooseBtns = buttons.filter(b => {
      const t = (b.textContent || '').toLowerCase();
      return t.includes('choose') || t.includes('browse') || t.includes('select') || t.includes('upload');
    });

    chooseBtns.forEach(btn => {
      if (!btn.dataset.bound) {
        btn.dataset.bound = 'true';
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          fileInp.click();
        });
      }
    });

    if (dropZone && !dropZone.dataset.bound) {
      dropZone.dataset.bound = 'true';
      ['dragenter', 'dragover'].forEach(name => {
        dropZone.addEventListener(name, (e) => {
          e.preventDefault();
          dropZone.style.borderColor = 'var(--accent, #f59e0b)';
          dropZone.style.background = 'rgba(245, 158, 11, 0.05)';
        });
      });
      ['dragleave', 'drop'].forEach(name => {
        dropZone.addEventListener(name, (e) => {
          e.preventDefault();
          dropZone.style.borderColor = '';
          dropZone.style.background = '';
        });
      });
      dropZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        if (dt && dt.files && dt.files.length) {
          const pdfs = Array.from(dt.files).filter(f => f.type === 'application/pdf' || f.name.endsWith('.pdf'));
          if (pdfs.length) handlePdfFiles(pdfs);
        }
      });
    }

    if (fileInp && !fileInp.dataset.bound) {
      fileInp.dataset.bound = 'true';
      fileInp.addEventListener('change', () => {
        if (fileInp.files && fileInp.files.length) {
          handlePdfFiles(Array.from(fileInp.files));
        }
      });
    }

    function loadPdfLib() {
      if (window.PDFLib) return Promise.resolve(window.PDFLib);
      return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = '/js/pdf-lib.min.js';
        s.onload = () => resolve(window.PDFLib);
        s.onerror = () => reject(new Error('Failed to load local PDF library'));
        document.head.appendChild(s);
      });
    }

    function loadPdfJs() {
      if (window.pdfjsLib) {
        if (window.pdfjsLib.GlobalWorkerOptions && !window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = '/js/pdf.worker.min.js';
        }
        return Promise.resolve(window.pdfjsLib);
      }
      return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = '/js/pdf.min.js';
        s.onload = () => {
          if (window.pdfjsLib) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = '/js/pdf.worker.min.js';
            resolve(window.pdfjsLib);
          } else {
            reject(new Error('pdfjsLib not defined on window'));
          }
        };
        s.onerror = () => reject(new Error('Failed to load local PDF.js'));
        document.head.appendChild(s);
      });
    }

    async function handlePdfFiles(files) {
      if (!files.length) return;
      let resultsContainer = document.getElementById('pdf-results-container');
      if (!resultsContainer) {
        resultsContainer = document.createElement('div');
        resultsContainer.id = 'pdf-results-container';
        resultsContainer.className = 'mt-8 overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-sm';
        const mountPoint = dropZone ? (dropZone.closest('.overflow-hidden.rounded-2xl') || dropZone) : island;
        mountPoint.parentNode.insertBefore(resultsContainer, mountPoint.nextSibling);
      }

      resultsContainer.innerHTML = `
        <div class="flex items-center justify-center py-10">
          <div class="h-8 w-8 animate-spin rounded-full border-4 border-[var(--accent)] border-t-transparent"></div>
          <span class="ml-3 font-semibold text-sm text-[var(--ink)]">Reading PDF(s) on your device...</span>
        </div>
      `;

      try {
        const { PDFDocument, rgb, degrees, StandardFonts } = await loadPdfLib();
        const path = ctx.path;

        const formatSize = (bytes) => {
          const b = Math.max(0, Number(bytes) || 0);
          const mb = b / (1024 * 1024);
          return mb >= 0.1 ? `${mb.toFixed(2)} MB` : `${(b / 1024).toFixed(1)} KB`;
        };

        if (path.includes('count-pdf-pages')) {
          const bytes = await files[0].arrayBuffer();
          const pdf = await PDFDocument.load(bytes);
          const count = pdf.getPageCount();
          const pages = pdf.getPages();
          const pageLines = pages.map((p, i) => `Page ${i + 1}: ${Math.round(p.getWidth())} × ${Math.round(p.getHeight())} pt (${p.getWidth() > p.getHeight() ? 'Landscape' : 'Portrait'})`);
          const dims = pageLines.slice(0, 5).join('<br>');

          resultsContainer.innerHTML = `
            <div class="space-y-4">
              <div class="flex items-center justify-between pb-3 border-b border-[var(--rule)]">
                <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(files[0].name)}</h3>
                <span class="px-2.5 py-1 rounded bg-emerald-100 text-emerald-800 text-xs font-bold font-mono">${formatSize(files[0].size)}</span>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center">
                  <span class="text-xs text-[var(--muted)] uppercase font-semibold">Total Pages</span>
                  <p class="text-3xl font-extrabold text-[var(--accent-deep)] mt-1">${count}</p>
                </div>
                <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center">
                  <span class="text-xs text-[var(--muted)] uppercase font-semibold">Avg Page Size</span>
                  <p class="text-lg font-bold text-[var(--ink)] mt-1">${(files[0].size / 1024 / count).toFixed(1)} KB</p>
                </div>
                <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center col-span-2 sm:col-span-1">
                  <span class="text-xs text-[var(--muted)] uppercase font-semibold">Primary Format</span>
                  <p class="text-lg font-bold text-[var(--ink)] mt-1">${pages[0]?.getWidth() > 590 && pages[0]?.getWidth() < 620 ? 'A4 / Letter' : 'Custom Dimensions'}</p>
                </div>
              </div>
              <div class="text-xs text-[var(--muted)] bg-[var(--bg)] p-3 rounded-lg border border-[var(--rule)] font-mono leading-relaxed">
                <div id="pdf-dims-list" class="max-h-60 overflow-y-auto">${dims}</div>
                ${count > 5 ? `<button type="button" id="pdf-dims-toggle" class="mt-2 font-sans text-xs font-semibold text-[var(--accent-deep)] hover:underline">Show all ${count} pages</button>` : ''}
              </div>
            </div>
          `;
          if (count > 5) {
            let expanded = false;
            const toggleBtn = document.getElementById('pdf-dims-toggle');
            const listEl = document.getElementById('pdf-dims-list');
            toggleBtn.onclick = () => {
              expanded = !expanded;
              listEl.innerHTML = (expanded ? pageLines : pageLines.slice(0, 5)).join('<br>');
              toggleBtn.textContent = expanded ? 'Show first 5 pages' : `Show all ${count} pages`;
            };
          }
          return;
        }

        if (path.includes('merge-pdf')) {
          let orderedFiles = Array.from(files);

          const renderMergeList = () => {
            resultsContainer.innerHTML = `
              <div class="space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--rule)]">
                  <div>
                    <h3 class="font-bold text-base text-[var(--ink)]">${orderedFiles.length} PDFs Ready to Merge</h3>
                    <p class="text-xs text-[var(--muted)]">Choose which PDF comes first using ↑ / ↓ / First</p>
                  </div>
                  <button id="pdf-do-merge" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm cursor-pointer">
                    Merge &amp; Download PDF
                  </button>
                </div>
                <div class="space-y-2" id="pdf-merge-list">
                  ${orderedFiles.map((f, i) => `
                    <div class="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs">
                      <span class="font-semibold text-[var(--ink)] truncate max-w-[260px] sm:max-w-md">${i + 1}. 📄 ${escapeHtml(f.name)}</span>
                      <div class="flex items-center gap-1.5">
                        <span class="text-[var(--muted)] font-mono mr-1">${formatSize(f.size)}</span>
                        ${i > 0 ? `<button type="button" data-act="first" data-idx="${i}" class="px-2 py-1 rounded border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)] text-[11px] font-semibold cursor-pointer" title="Move to First">⤒ First</button>` : ''}
                        ${i > 0 ? `<button type="button" data-act="up" data-idx="${i}" class="px-2 py-1 rounded border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)] text-[11px] font-bold cursor-pointer" title="Move Up">↑</button>` : ''}
                        ${i < orderedFiles.length - 1 ? `<button type="button" data-act="down" data-idx="${i}" class="px-2 py-1 rounded border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)] text-[11px] font-bold cursor-pointer" title="Move Down">↓</button>` : ''}
                        ${orderedFiles.length > 1 ? `<button type="button" data-act="remove" data-idx="${i}" class="px-2 py-1 rounded border border-[var(--rule)] bg-[var(--card)] hover:border-red-500 text-red-500 text-[11px] font-bold cursor-pointer" title="Remove">✕</button>` : ''}
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>
            `;

            resultsContainer.querySelectorAll('#pdf-merge-list button[data-act]').forEach((btn) => {
              btn.addEventListener('click', () => {
                const idx = Number(btn.dataset.idx);
                const act = btn.dataset.act;
                if (act === 'first' && idx > 0) {
                  const [item] = orderedFiles.splice(idx, 1);
                  orderedFiles.unshift(item);
                } else if (act === 'up' && idx > 0) {
                  [orderedFiles[idx - 1], orderedFiles[idx]] = [orderedFiles[idx], orderedFiles[idx - 1]];
                } else if (act === 'down' && idx < orderedFiles.length - 1) {
                  [orderedFiles[idx], orderedFiles[idx + 1]] = [orderedFiles[idx + 1], orderedFiles[idx]];
                } else if (act === 'remove' && orderedFiles.length > 1) {
                  orderedFiles.splice(idx, 1);
                }
                renderMergeList();
              });
            });

            document.getElementById('pdf-do-merge').addEventListener('click', async () => {
              const btn = document.getElementById('pdf-do-merge');
              btn.disabled = true;
              btn.textContent = 'Merging pages...';
              try {
                const merged = await PDFDocument.create();
                for (const f of orderedFiles) {
                  const b = await f.arrayBuffer();
                  const src = await PDFDocument.load(b);
                  const pages = await merged.copyPages(src, src.getPageIndices());
                  pages.forEach(p => merged.addPage(p));
                }
                const bytes = await merged.save();
                downloadBlob(new Blob([bytes], { type: 'application/pdf' }), 'merged-document.pdf');
                btn.textContent = '✓ Merged & Downloaded!';
                setTimeout(() => { btn.textContent = 'Merge & Download PDF'; btn.disabled = false; }, 2000);
              } catch(e) {
                alert('Error merging PDFs: ' + e.message);
                btn.disabled = false;
                btn.textContent = 'Merge & Download PDF';
              }
            });
          };

          renderMergeList();
          return;
        }

        if (path.includes('compress-pdf')) {
          const bytes = await files[0].arrayBuffer();
          const pdf = await PDFDocument.load(bytes);
          const pageCount = pdf.getPageCount();
          const savedBytes = await pdf.save({ useObjectStreams: true });
          const origKb = (files[0].size / 1024).toFixed(1);
          const compKb = (savedBytes.length / 1024).toFixed(1);
          const pct = files[0].size > 0 ? (((files[0].size - savedBytes.length) / files[0].size) * 100).toFixed(1) : '0.0';

          resultsContainer.innerHTML = `
            <div class="space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--rule)]">
                <div>
                  <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(files[0].name)} (${pageCount} page${pageCount === 1 ? '' : 's'})</h3>
                  <p class="text-xs text-[var(--muted)]">Compressed using object streams &amp; structure optimization</p>
                </div>
                <button id="pdf-dl-compressed" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm">
                  Download Compressed PDF
                </button>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center">
                  <span class="text-xs text-[var(--muted)] uppercase font-semibold">Original Size</span>
                  <p class="text-2xl font-bold text-[var(--ink)] mt-1">${origKb} KB</p>
                </div>
                <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center">
                  <span class="text-xs text-[var(--muted)] uppercase font-semibold">Compressed Size</span>
                  <p class="text-2xl font-bold text-emerald-600 mt-1">${compKb} KB</p>
                </div>
                <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center">
                  <span class="text-xs text-[var(--muted)] uppercase font-semibold">Size Difference</span>
                  <p class="text-2xl font-bold ${Number(pct) >= 0 ? 'text-emerald-600' : 'text-amber-500'} mt-1">${Number(pct) >= 0 ? `−${pct}%` : `+${Math.abs(Number(pct)).toFixed(1)}%`}</p>
                </div>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 text-center">
                  <p class="text-[11px] font-bold uppercase text-[var(--muted)] mb-2">Before (Page 1 Preview)</p>
                  <canvas id="pdf-cmp-before" class="max-w-full max-h-[280px] mx-auto rounded border border-[var(--rule)] bg-white"></canvas>
                </div>
                <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 text-center">
                  <p class="text-[11px] font-bold uppercase text-emerald-600 mb-2">After Compressed (Page 1 Preview)</p>
                  <canvas id="pdf-cmp-after" class="max-w-full max-h-[280px] mx-auto rounded border border-[var(--rule)] bg-white"></canvas>
                </div>
              </div>
            </div>
          `;

          (async () => {
            try {
              const pdfjs = await loadPdfJs();
              const [d1, d2] = await Promise.all([
                pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise,
                pdfjs.getDocument({ data: new Uint8Array(savedBytes.slice(0)) }).promise
              ]);
              for (const [doc, id] of [[d1, 'pdf-cmp-before'], [d2, 'pdf-cmp-after']]) {
                const pg = await doc.getPage(1);
                const vp = pg.getViewport({ scale: 0.7 });
                const cv = document.getElementById(id);
                if (cv) {
                  cv.width = Math.max(1, Math.floor(vp.width));
                  cv.height = Math.max(1, Math.floor(vp.height));
                  await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
                }
              }
            } catch (e) { console.warn('Compressed PDF preview skipped:', e); }
          })();

          document.getElementById('pdf-dl-compressed').addEventListener('click', () => {
            downloadBlob(new Blob([savedBytes], { type: 'application/pdf' }), `compressed-${files[0].name}`);
          });
          return;
        }

        if (path.includes('rotate-pdf')) {
          const bytes = await files[0].arrayBuffer();
          const pdfDocOrig = await PDFDocument.load(bytes);
          const count = pdfDocOrig.getPageCount();
          const origPages = pdfDocOrig.getPages();
          const pageRotations = new Array(count).fill(0);

          let pdfJsDoc = null;
          try {
            const pdfjs = await loadPdfJs();
            pdfJsDoc = await pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise;
          } catch (e) {
            console.warn('PDF.js preview fallback for rotate-pdf:', e);
          }

          resultsContainer.innerHTML = `
            <div class="space-y-6">
              <!-- Top Header & Bulk Controls -->
              <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--rule)]">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-[var(--tint-teal)] text-[var(--accent-deep)]">Rotate PDF</span>
                    <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(files[0].name)}</h3>
                  </div>
                  <p class="text-xs text-[var(--muted)] mt-0.5">${count} page${count > 1 ? 's' : ''} · Click individual page rotate buttons or use bulk actions</p>
                </div>
                <div class="flex items-center gap-3">
                  <button id="pdf-dl-rotated" type="button" class="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-md transition-all active:scale-95">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                    Save & Download Rotated PDF
                  </button>
                </div>
              </div>

              <!-- Quick Bulk Rotation Actions Bar -->
              <div class="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-[var(--rule)] bg-[var(--card)] text-xs">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-bold text-[var(--ink)]">Bulk Rotate:</span>
                  <button type="button" id="pdf-rot-all-cw" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 font-semibold text-[var(--ink)] hover:border-[var(--accent)]">
                    ↻ Rotate All 90° CW
                  </button>
                  <button type="button" id="pdf-rot-all-ccw" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 font-semibold text-[var(--ink)] hover:border-[var(--accent)]">
                    ↺ Rotate All 90° CCW
                  </button>
                  <button type="button" id="pdf-rot-all-180" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 font-semibold text-[var(--ink)] hover:border-[var(--accent)]">
                    ⇄ Flip All 180°
                  </button>
                </div>
                <button type="button" id="pdf-rot-reset" class="text-xs font-semibold text-[var(--accent-deep)] hover:underline">
                  Reset All Rotations
                </button>
              </div>

              <!-- Visual Page Grid -->
              <div id="pdf-rot-grid" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                <!-- Dynamically populated page cards -->
              </div>
              <div id="pdf-rot-pager" class="hidden flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--rule)] text-xs text-[var(--muted)]"></div>
            </div>
          `;

          const grid = document.getElementById('pdf-rot-grid');
          const pager = document.getElementById('pdf-rot-pager');
          let rotPage = 1;
          let rotPageSize = 20;

          function updateCardRotation(idx) {
            const cv = document.getElementById(`pdf-rot-cv-${idx}`);
            const degLbl = document.getElementById(`pdf-rot-deg-${idx}`);
            const pOrig = origPages[idx];
            const baseRot = pOrig ? pOrig.getRotation().angle : 0;
            const netRot = (baseRot + pageRotations[idx]) % 360;
            if (cv) cv.style.transform = `rotate(${pageRotations[idx]}deg)`;
            if (degLbl) degLbl.textContent = `${netRot}°`;
          }

          function renderRotateGrid() {
            const showAll = rotPageSize === 'all';
            const per = showAll ? Math.max(1, count) : Math.max(1, Number(rotPageSize) || 20);
            const totalPg = Math.max(1, Math.ceil(count / per));
            if (rotPage > totalPg) rotPage = totalPg;
            if (rotPage < 1) rotPage = 1;
            const start = showAll ? 0 : (rotPage - 1) * per;
            const end = showAll ? count : Math.min(count, start + per);

            grid.innerHTML = '';
            for (let i = start; i < end; i++) {
              const pageNum = i + 1;
              const pOrig = origPages[i];
              const origRot = pOrig ? pOrig.getRotation().angle : 0;
              const netRot = (origRot + pageRotations[i]) % 360;
              const card = document.createElement('div');
              card.className = 'rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3 text-center space-y-2 shadow-xs transition-shadow hover:shadow-md';
              card.innerHTML = `
                <div class="flex items-center justify-between text-xs text-[var(--muted)] pb-1 border-b border-[var(--rule)]">
                  <span class="font-bold text-[var(--ink)]">Page ${pageNum}</span>
                  <span id="pdf-rot-deg-${i}" class="font-mono text-[11px] font-semibold text-[var(--accent-deep)]">${netRot}°</span>
                </div>
                <div class="relative w-full aspect-[3/4] rounded-lg border border-slate-200 bg-white overflow-hidden flex items-center justify-center p-2">
                  <canvas id="pdf-rot-cv-${i}" class="max-w-full max-h-full transition-transform duration-200 pointer-events-none" style="transform: rotate(${pageRotations[i]}deg);"></canvas>
                </div>
                <button type="button" data-idx="${i}" class="pdf-rot-single-btn w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] py-1.5 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-ink)] transition-colors">
                  ↻ Rotate 90°
                </button>
              `;
              grid.appendChild(card);

              // Render thumbnail
              (async (idx) => {
                const cv = document.getElementById(`pdf-rot-cv-${idx}`);
                if (!cv) return;
                if (pdfJsDoc) {
                  try {
                    const jsPage = await pdfJsDoc.getPage(idx + 1);
                    const unscaled = jsPage.getViewport({ scale: 1.0 });
                    const scale = 140 / unscaled.width;
                    const viewport = jsPage.getViewport({ scale: Math.max(0.2, Math.min(1.0, scale)) });
                    cv.width = Math.round(viewport.width);
                    cv.height = Math.round(viewport.height);
                    const ctx = cv.getContext('2d');
                    await jsPage.render({ canvasContext: ctx, viewport }).promise;
                    return;
                  } catch (_) {}
                }
                cv.width = 140;
                cv.height = 190;
                const ctx = cv.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, 140, 190);
                ctx.strokeStyle = '#e2e8f0';
                ctx.strokeRect(8, 8, 124, 174);
                ctx.fillStyle = '#64748b';
                ctx.font = '12px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(`Page ${idx + 1}`, 70, 95);
              })(i);
            }

            grid.querySelectorAll('.pdf-rot-single-btn').forEach(btn => {
              btn.addEventListener('click', () => {
                const idx = parseInt(btn.dataset.idx, 10);
                pageRotations[idx] = (pageRotations[idx] + 90) % 360;
                updateCardRotation(idx);
              });
            });

            if (count > 20) {
              pager.classList.remove('hidden');
              pager.classList.add('flex');
              pager.innerHTML = `
                <span class="font-mono">Showing pages ${start + 1}–${end} of ${count}</span>
                <div class="flex flex-wrap items-center gap-2">
                  <select id="pdf-rot-psize" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2 py-1 text-xs font-semibold text-[var(--ink)]">
                    <option value="20" ${rotPageSize === 20 ? 'selected' : ''}>20 / page</option>
                    <option value="40" ${rotPageSize === 40 ? 'selected' : ''}>40 / page</option>
                    <option value="all" ${rotPageSize === 'all' ? 'selected' : ''}>All (${count})</option>
                  </select>
                  ${!showAll && totalPg > 1 ? `
                    <button id="pdf-rot-prev" type="button" ${rotPage <= 1 ? 'disabled' : ''} class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 font-semibold text-[var(--ink)] disabled:opacity-40">‹ Prev</button>
                    <span class="font-mono font-semibold text-[var(--ink)]">${rotPage} / ${totalPg}</span>
                    <button id="pdf-rot-next" type="button" ${rotPage >= totalPg ? 'disabled' : ''} class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 font-semibold text-[var(--ink)] disabled:opacity-40">Next ›</button>
                  ` : ''}
                </div>
              `;
              const psel = pager.querySelector('#pdf-rot-psize');
              if (psel) psel.onchange = () => {
                rotPageSize = psel.value === 'all' ? 'all' : parseInt(psel.value, 10);
                rotPage = 1;
                renderRotateGrid();
              };
              const pbtn = pager.querySelector('#pdf-rot-prev');
              const nbtn = pager.querySelector('#pdf-rot-next');
              if (pbtn) pbtn.onclick = () => { if (rotPage > 1) { rotPage--; renderRotateGrid(); } };
              if (nbtn) nbtn.onclick = () => { if (rotPage < totalPg) { rotPage++; renderRotateGrid(); } };
            } else {
              pager.classList.add('hidden');
            }
          }

          renderRotateGrid();

          document.getElementById('pdf-rot-all-cw').addEventListener('click', () => {
            for (let i = 0; i < count; i++) {
              pageRotations[i] = (pageRotations[i] + 90) % 360;
              updateCardRotation(i);
            }
          });
          document.getElementById('pdf-rot-all-ccw').addEventListener('click', () => {
            for (let i = 0; i < count; i++) {
              pageRotations[i] = (pageRotations[i] + 270) % 360;
              updateCardRotation(i);
            }
          });
          document.getElementById('pdf-rot-all-180').addEventListener('click', () => {
            for (let i = 0; i < count; i++) {
              pageRotations[i] = (pageRotations[i] + 180) % 360;
              updateCardRotation(i);
            }
          });
          document.getElementById('pdf-rot-reset').addEventListener('click', () => {
            for (let i = 0; i < count; i++) {
              pageRotations[i] = 0;
              updateCardRotation(i);
            }
          });

          // Download handler
          document.getElementById('pdf-dl-rotated').addEventListener('click', async () => {
            const dlBtn = document.getElementById('pdf-dl-rotated');
            const origHtml = dlBtn.innerHTML;
            dlBtn.disabled = true;
            dlBtn.innerHTML = `
              <span class="inline-flex items-center gap-1.5">
                <span class="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
                Saving PDF...
              </span>
            `;
            try {
              const pdfDoc = await PDFDocument.load(bytes);
              const pages = pdfDoc.getPages();
              pages.forEach((p, idx) => {
                const cur = p.getRotation().angle;
                const added = pageRotations[idx] || 0;
                p.setRotation(degrees((cur + added) % 360));
              });
              const outBytes = await pdfDoc.save();
              downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), `rotated-${files[0].name}`);
            } catch (err) {
              console.error('Failed to rotate PDF:', err);
              alert('Error saving rotated PDF: ' + err.message);
            } finally {
              dlBtn.disabled = false;
              dlBtn.innerHTML = origHtml;
            }
          });
          return;
        }

        if (path.includes('watermark-pdf')) {
          const bytes = await files[0].arrayBuffer();
          const pdfDocOrig = await PDFDocument.load(bytes);
          const count = pdfDocOrig.getPageCount();
          const origPages = pdfDocOrig.getPages();

          let pdfJsDoc = null;
          try {
            const pdfjs = await loadPdfJs();
            pdfJsDoc = await pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise;
          } catch (e) {
            console.warn('PDF.js preview fallback for watermark-pdf:', e);
          }

          let activePreviewPage = 1;
          let currentPosMode = 'preset'; // 'preset' | 'custom'
          let currentPreset = 'center';
          let normX = 0.5;
          let normY = 0.5;
          let wmText = 'CONFIDENTIAL';
          let wmAngle = 45;
          let wmOpacity = 0.35;
          let wmSize = 36;
          let wmFontKey = 'Helvetica-Bold';
          let wmColor = '#dc2626';
          let isTile = false;
          let wmScope = 'all'; // 'all' | 'not_first' | 'odd' | 'even'

          function parseHexColor(hex) {
            let c = (hex || '#dc2626').replace('#', '');
            if (c.length === 3) c = c.split('').map(x => x + x).join('');
            const num = parseInt(c, 16) || 0;
            return {
              r: ((num >> 16) & 255) / 255,
              g: ((num >> 8) & 255) / 255,
              b: (num & 255) / 255
            };
          }

          resultsContainer.innerHTML = `
            <div class="space-y-6">
              <!-- Header Bar -->
              <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--rule)]">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-[var(--tint-teal)] text-[var(--accent-deep)]">Watermark PDF</span>
                    <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(files[0].name)}</h3>
                  </div>
                  <p class="text-xs text-[var(--muted)] mt-0.5">${count} page${count > 1 ? 's' : ''} · Drag watermark anywhere on the live preview canvas or pick presets</p>
                </div>
                <div class="flex items-center gap-3">
                  <button id="pdf-dl-watermarked" type="button" class="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-md transition-all active:scale-95">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                    Apply Watermark & Download PDF
                  </button>
                </div>
              </div>

              <!-- Main Workspace -->
              <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <!-- Left: Controls Panel (5 cols) -->
                <div class="lg:col-span-5 space-y-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 sm:p-5 shadow-xs">
                  
                  <!-- Preview Page Selector -->
                  ${count > 1 ? `
                    <div>
                      <label class="block text-xs font-bold text-[var(--ink)] mb-1.5">Preview Document Page</label>
                      <div class="grid grid-cols-2 gap-2">
                        <button type="button" id="pdf-wm-p1" class="rounded-lg border border-[var(--rule)] bg-[var(--accent)] text-[var(--accent-ink)] py-2 text-xs font-bold shadow-xs transition-colors">
                          Page 1 (Cover)
                        </button>
                        <button type="button" id="pdf-wm-p2" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--muted)] py-2 text-xs font-bold shadow-xs hover:border-[var(--accent)] transition-colors">
                          Page 2
                        </button>
                      </div>
                    </div>
                  ` : ''}

                  <!-- Watermark Text -->
                  <div>
                    <label class="block text-xs font-bold text-[var(--ink)] mb-1">Watermark Text</label>
                    <input id="pdf-wm-text" type="text" value="CONFIDENTIAL" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2.5 text-xs font-bold text-[var(--ink)]">
                  </div>

                  <!-- Angle Slider & Presets -->
                  <div>
                    <div class="flex items-center justify-between mb-1">
                      <label class="text-xs font-bold text-[var(--ink)]">Rotation Angle</label>
                      <span id="pdf-wm-angle-val" class="text-xs font-mono font-bold text-[var(--accent-deep)]">45°</span>
                    </div>
                    <input id="pdf-wm-angle" type="range" min="-90" max="90" value="45" step="5" class="w-full accent-[var(--accent)] cursor-pointer">
                    <div class="flex flex-wrap gap-1.5 mt-1.5">
                      <button type="button" data-angle="45" class="pdf-wm-angle-btn px-2.5 py-1 rounded border border-[var(--rule)] bg-[var(--bg)] text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--accent)]">45° Diagonal</button>
                      <button type="button" data-angle="0" class="pdf-wm-angle-btn px-2.5 py-1 rounded border border-[var(--rule)] bg-[var(--bg)] text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--accent)]">0° Horizontal</button>
                      <button type="button" data-angle="-45" class="pdf-wm-angle-btn px-2.5 py-1 rounded border border-[var(--rule)] bg-[var(--bg)] text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--accent)]">-45°</button>
                      <button type="button" data-angle="90" class="pdf-wm-angle-btn px-2.5 py-1 rounded border border-[var(--rule)] bg-[var(--bg)] text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--accent)]">90° Vertical</button>
                    </div>
                  </div>

                  <!-- Opacity Slider & Font Size -->
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <div class="flex items-center justify-between mb-1">
                        <label class="text-xs font-bold text-[var(--ink)]">Opacity</label>
                        <span id="pdf-wm-op-val" class="text-xs font-mono font-bold text-[var(--accent-deep)]">35%</span>
                      </div>
                      <input id="pdf-wm-opacity" type="range" min="0.05" max="1" value="0.35" step="0.05" class="w-full accent-[var(--accent)] cursor-pointer">
                    </div>
                    <div>
                      <div class="flex items-center justify-between mb-1">
                        <label class="text-xs font-bold text-[var(--ink)]">Font Size</label>
                        <span id="pdf-wm-size-val" class="text-xs font-mono font-bold text-[var(--accent-deep)]">36 pt</span>
                      </div>
                      <input id="pdf-wm-size" type="range" min="14" max="80" value="36" step="2" class="w-full accent-[var(--accent)] cursor-pointer">
                    </div>
                  </div>

                  <!-- Font Family & Color Picker -->
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label class="block text-xs font-bold text-[var(--ink)] mb-1">Font Family</label>
                      <select id="pdf-wm-font" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold text-[var(--ink)]">
                        <option value="Helvetica-Bold" selected>Helvetica Bold</option>
                        <option value="Helvetica">Helvetica Clean</option>
                        <option value="Times-Roman-Bold">Times Roman Bold</option>
                        <option value="Times-Roman">Times Roman</option>
                        <option value="Courier-Bold">Courier Bold</option>
                        <option value="Courier">Courier</option>
                      </select>
                    </div>
                    <div>
                      <label class="block text-xs font-bold text-[var(--ink)] mb-1">Watermark Color</label>
                      <div class="flex items-center gap-2">
                        <input id="pdf-wm-color" type="color" value="#dc2626" class="h-8 w-10 cursor-pointer rounded border border-[var(--rule)] bg-[var(--bg)] p-0.5">
                        <div class="flex flex-wrap gap-1" id="pdf-wm-swatches">
                          <button type="button" data-color="#dc2626" class="h-6 w-6 rounded-full border border-gray-300 bg-[#dc2626] shadow-xs hover:scale-110" title="Crimson Red"></button>
                          <button type="button" data-color="#1e293b" class="h-6 w-6 rounded-full border border-gray-300 bg-[#1e293b] shadow-xs hover:scale-110" title="Charcoal"></button>
                          <button type="button" data-color="#0f172a" class="h-6 w-6 rounded-full border border-gray-300 bg-[#0f172a] shadow-xs hover:scale-110" title="Slate Navy"></button>
                          <button type="button" data-color="#2563eb" class="h-6 w-6 rounded-full border border-gray-300 bg-[#2563eb] shadow-xs hover:scale-110" title="Ocean Blue"></button>
                          <button type="button" data-color="#059669" class="h-6 w-6 rounded-full border border-gray-300 bg-[#059669] shadow-xs hover:scale-110" title="Emerald"></button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- Positioning Presets & Tile Toggle -->
                  <div>
                    <label class="block text-xs font-bold text-[var(--ink)] mb-1.5">Position Presets</label>
                    <div class="grid grid-cols-3 gap-2">
                      <button type="button" data-preset="center" class="pdf-wm-pos-btn rounded border border-[var(--rule)] bg-[var(--accent)] text-[var(--accent-ink)] py-1.5 text-xs font-bold shadow-xs">Center</button>
                      <button type="button" data-preset="top" class="pdf-wm-pos-btn rounded border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] py-1.5 text-xs font-semibold hover:border-[var(--accent)]">Header</button>
                      <button type="button" data-preset="bottom" class="pdf-wm-pos-btn rounded border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] py-1.5 text-xs font-semibold hover:border-[var(--accent)]">Footer</button>
                    </div>
                    <label class="flex items-center gap-2 cursor-pointer mt-2.5">
                      <input id="pdf-wm-tile" type="checkbox" class="rounded border-[var(--rule)] text-[var(--accent)]">
                      <span class="text-xs font-medium text-[var(--ink)]">Repeat / Tile across entire page</span>
                    </label>
                  </div>

                  <!-- Target Scope -->
                  <div class="pt-2 border-t border-[var(--rule)]">
                    <label class="block text-xs font-bold text-[var(--ink)] mb-1">Apply To</label>
                    <select id="pdf-wm-scope" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold text-[var(--ink)]">
                      <option value="all" selected>All Pages (1 to ${count})</option>
                      <option value="not_first">Skip First Page (Pages 2 to ${count})</option>
                      <option value="odd">Odd Pages Only</option>
                      <option value="even">Even Pages Only</option>
                    </select>
                  </div>
                </div>

                <!-- Right: Interactive Live Document Preview (7 cols) -->
                <div class="lg:col-span-7 space-y-3">
                  <div class="flex items-center justify-between text-xs text-[var(--muted)] px-1">
                    <span class="font-bold text-[var(--ink)]">Live Document Preview (<span id="pdf-wm-page-lbl">Page 1 of ${count}</span>)</span>
                    <span class="inline-flex items-center gap-1 text-[var(--accent-deep)] font-semibold">
                      <span>👆 Click or drag watermark anywhere</span>
                    </span>
                  </div>

                  <!-- Viewport Stage -->
                  <div class="rounded-2xl border border-[var(--rule)] bg-[var(--bg)] p-4 sm:p-6 flex items-center justify-center">
                    <div id="pdf-wm-stage" class="relative mx-auto rounded-lg shadow-xl border border-slate-300 bg-white overflow-hidden select-none touch-none cursor-crosshair max-w-full">
                      <canvas id="pdf-wm-canvas" class="block w-full h-auto pointer-events-none"></canvas>

                      <!-- Center Snap Guide -->
                      <div id="pdf-wm-snap-line" class="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[1px] border-l border-dashed border-red-500 opacity-0 pointer-events-none transition-opacity duration-150 z-10"></div>

                      <!-- Draggable Watermark Badge -->
                      <div id="pdf-wm-badge" class="absolute z-20 cursor-move inline-flex items-center justify-center rounded px-3 py-1 border border-dashed border-red-400 bg-red-50/20 shadow-xs select-none transition-[box-shadow,transform]" style="left: 50%; top: 50%; transform: translate(-50%, -50%) rotate(45deg);">
                        <span id="pdf-wm-badge-text" class="whitespace-nowrap pointer-events-none font-bold tracking-wider">CONFIDENTIAL</span>
                      </div>
                    </div>
                  </div>

                  <div class="flex items-center justify-between px-2 text-xs text-[var(--muted)]">
                    <span>Placement: <strong id="pdf-wm-mode-indicator" class="text-[var(--ink)]">Preset (Center)</strong></span>
                    <button type="button" id="pdf-wm-reset-pos" class="font-semibold text-[var(--accent-deep)] hover:underline">
                      Reset Position
                    </button>
                  </div>
                </div>
              </div>
            </div>
          `;

          const wmStage = document.getElementById('pdf-wm-stage');
          const wmCanvas = document.getElementById('pdf-wm-canvas');
          const wmBadge = document.getElementById('pdf-wm-badge');
          const wmBadgeText = document.getElementById('pdf-wm-badge-text');
          const wmSnapLine = document.getElementById('pdf-wm-snap-line');
          const wmModeIndicator = document.getElementById('pdf-wm-mode-indicator');
          const angleValLbl = document.getElementById('pdf-wm-angle-val');
          const opValLbl = document.getElementById('pdf-wm-op-val');
          const sizeValLbl = document.getElementById('pdf-wm-size-val');
          const wmPageLbl = document.getElementById('pdf-wm-page-lbl');
          const wmPresetBtns = resultsContainer.querySelectorAll('.pdf-wm-pos-btn');

          function updateWatermarkBadgeUI() {
            if (!wmBadge || !wmBadgeText) return;

            if (angleValLbl) angleValLbl.textContent = `${wmAngle}°`;
            if (opValLbl) opValLbl.textContent = `${Math.round(wmOpacity * 100)}%`;
            if (sizeValLbl) sizeValLbl.textContent = `${wmSize} pt`;
            if (wmPageLbl) wmPageLbl.textContent = `Page ${activePreviewPage} of ${count}`;

            if (currentPosMode === 'preset') {
              if (currentPreset === 'center') { normX = 0.5; normY = 0.5; }
              else if (currentPreset === 'top') { normX = 0.5; normY = 0.12; }
              else if (currentPreset === 'bottom') { normX = 0.5; normY = 0.88; }
              if (wmModeIndicator) wmModeIndicator.textContent = `Preset (${currentPreset})`;
            } else {
              if (wmModeIndicator) wmModeIndicator.textContent = `Custom Drag (${Math.round(normX * 100)}%, ${Math.round(normY * 100)}%)`;
            }

            wmBadge.style.left = `${normX * 100}%`;
            wmBadge.style.top = `${normY * 100}%`;
            wmBadge.style.transform = `translate(-50%, -50%) rotate(${wmAngle}deg)`;
            wmBadge.style.opacity = wmOpacity;
            wmBadge.style.fontSize = `${wmSize}px`;
            wmBadge.style.color = wmColor;

            if (wmFontKey.includes('Helvetica')) {
              wmBadge.style.fontFamily = 'Helvetica, Arial, sans-serif';
            } else if (wmFontKey.includes('Times')) {
              wmBadge.style.fontFamily = '"Times New Roman", Times, serif';
            } else if (wmFontKey.includes('Courier')) {
              wmBadge.style.fontFamily = '"Courier New", Courier, monospace';
            }
            wmBadge.style.fontWeight = wmFontKey.includes('Bold') ? 'bold' : 'normal';

            const isSkipped = (wmScope === 'not_first' && activePreviewPage === 1) || (wmScope === 'odd' && activePreviewPage % 2 === 0) || (wmScope === 'even' && activePreviewPage % 2 === 1);
            if (isSkipped) {
              wmBadgeText.textContent = `(${wmText} — Omitted on Page ${activePreviewPage})`;
              wmBadge.style.opacity = '0.2';
              wmBadge.style.textDecoration = 'line-through';
            } else {
              wmBadge.style.opacity = wmOpacity;
              wmBadge.style.textDecoration = 'none';
              wmBadgeText.textContent = wmText || 'CONFIDENTIAL';
            }
          }

          async function renderWatermarkPreviewPage(pageIdx) {
            if (!wmCanvas || !wmStage) return;
            const pOrig = origPages[Math.min(pageIdx - 1, origPages.length - 1)];
            const pw = pOrig ? pOrig.getWidth() : 595.28;
            const ph = pOrig ? pOrig.getHeight() : 841.89;

            let rendered = false;
            if (pdfJsDoc) {
              try {
                const jsPage = await pdfJsDoc.getPage(pageIdx);
                const unscaled = jsPage.getViewport({ scale: 1.0 });
                const parentW = wmStage.parentElement ? wmStage.parentElement.clientWidth : 500;
                const targetW = Math.min(520, Math.max(300, parentW - 48));
                const scale = targetW / unscaled.width;
                const viewport = jsPage.getViewport({ scale: Math.max(0.4, Math.min(2.5, scale)) });
                wmCanvas.width = Math.round(viewport.width);
                wmCanvas.height = Math.round(viewport.height);
                const ctx = wmCanvas.getContext('2d');
                await jsPage.render({ canvasContext: ctx, viewport }).promise;
                rendered = true;
              } catch (_) {}
            }

            if (!rendered) {
              const parentW = wmStage.parentElement ? wmStage.parentElement.clientWidth : 500;
              const targetW = Math.min(520, Math.max(300, parentW - 48));
              const ratio = ph / pw;
              wmCanvas.width = targetW;
              wmCanvas.height = Math.round(targetW * ratio);
              const ctx = wmCanvas.getContext('2d');
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, wmCanvas.width, wmCanvas.height);
              ctx.strokeStyle = '#e2e8f0';
              ctx.strokeRect(16, 16, wmCanvas.width - 32, wmCanvas.height - 32);
              ctx.fillStyle = '#0f172a';
              ctx.font = 'bold 15px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(`${files[0].name}`, wmCanvas.width / 2, wmCanvas.height / 2 - 12);
              ctx.fillStyle = '#64748b';
              ctx.font = '12px sans-serif';
              ctx.fillText(`Page ${pageIdx} of ${count}`, wmCanvas.width / 2, wmCanvas.height / 2 + 14);
            }
            updateWatermarkBadgeUI();
          }

          // Initial Render
          await renderWatermarkPreviewPage(1);

          // Control Listeners
          const textInp = document.getElementById('pdf-wm-text');
          if (textInp) textInp.addEventListener('input', (e) => { wmText = e.target.value.trim() || 'CONFIDENTIAL'; updateWatermarkBadgeUI(); });

          const angleRange = document.getElementById('pdf-wm-angle');
          if (angleRange) angleRange.addEventListener('input', (e) => { wmAngle = parseInt(e.target.value, 10); updateWatermarkBadgeUI(); });

          resultsContainer.querySelectorAll('.pdf-wm-angle-btn').forEach(btn => {
            btn.addEventListener('click', () => {
              wmAngle = parseInt(btn.dataset.angle, 10);
              if (angleRange) angleRange.value = wmAngle;
              updateWatermarkBadgeUI();
            });
          });

          const opRange = document.getElementById('pdf-wm-opacity');
          if (opRange) opRange.addEventListener('input', (e) => { wmOpacity = parseFloat(e.target.value); updateWatermarkBadgeUI(); });

          const sizeRange = document.getElementById('pdf-wm-size');
          if (sizeRange) sizeRange.addEventListener('input', (e) => { wmSize = parseInt(e.target.value, 10); updateWatermarkBadgeUI(); });

          const fontSel = document.getElementById('pdf-wm-font');
          if (fontSel) fontSel.addEventListener('change', (e) => { wmFontKey = e.target.value; updateWatermarkBadgeUI(); });

          const colorPicker = document.getElementById('pdf-wm-color');
          if (colorPicker) colorPicker.addEventListener('input', (e) => { wmColor = e.target.value; updateWatermarkBadgeUI(); });

          resultsContainer.querySelectorAll('#pdf-wm-swatches button').forEach(sw => {
            sw.addEventListener('click', () => {
              wmColor = sw.dataset.color;
              if (colorPicker) colorPicker.value = wmColor;
              updateWatermarkBadgeUI();
            });
          });

          const tileChk = document.getElementById('pdf-wm-tile');
          if (tileChk) tileChk.addEventListener('change', (e) => { isTile = e.target.checked; updateWatermarkBadgeUI(); });

          const scopeSel = document.getElementById('pdf-wm-scope');
          if (scopeSel) scopeSel.addEventListener('change', (e) => { wmScope = e.target.value; updateWatermarkBadgeUI(); });

          // Presets
          wmPresetBtns.forEach(btn => {
            btn.addEventListener('click', () => {
              currentPosMode = 'preset';
              currentPreset = btn.dataset.preset;
              wmPresetBtns.forEach(b => {
                b.classList.remove('bg-[var(--accent)]', 'text-[var(--accent-ink)]', 'font-bold');
                b.classList.add('bg-[var(--bg)]', 'text-[var(--ink)]', 'font-semibold');
              });
              btn.classList.add('bg-[var(--accent)]', 'text-[var(--accent-ink)]', 'font-bold');
              btn.classList.remove('bg-[var(--bg)]', 'text-[var(--ink)]', 'font-semibold');
              updateWatermarkBadgeUI();
            });
          });

          // Reset
          const resetWmBtn = document.getElementById('pdf-wm-reset-pos');
          if (resetWmBtn) resetWmBtn.addEventListener('click', () => {
            currentPosMode = 'preset';
            currentPreset = 'center';
            wmAngle = 45;
            if (angleRange) angleRange.value = 45;
            wmPresetBtns.forEach(b => {
              const isDefault = b.dataset.preset === 'center';
              b.classList.toggle('bg-[var(--accent)]', isDefault);
              b.classList.toggle('text-[var(--accent-ink)]', isDefault);
              b.classList.toggle('font-bold', isDefault);
              b.classList.toggle('bg-[var(--bg)]', !isDefault);
              b.classList.toggle('text-[var(--ink)]', !isDefault);
              b.classList.toggle('font-semibold', !isDefault);
            });
            updateWatermarkBadgeUI();
          });

          // Page Switcher
          const wmP1 = document.getElementById('pdf-wm-p1');
          const wmP2 = document.getElementById('pdf-wm-p2');
          if (wmP1) wmP1.addEventListener('click', async () => {
            if (activePreviewPage === 1) return;
            activePreviewPage = 1;
            wmP1.classList.add('bg-[var(--accent)]', 'text-[var(--accent-ink)]');
            wmP1.classList.remove('bg-[var(--bg)]', 'text-[var(--muted)]');
            if (wmP2) {
              wmP2.classList.remove('bg-[var(--accent)]', 'text-[var(--accent-ink)]');
              wmP2.classList.add('bg-[var(--bg)]', 'text-[var(--muted)]');
            }
            await renderWatermarkPreviewPage(1);
          });
          if (wmP2) wmP2.addEventListener('click', async () => {
            if (activePreviewPage === 2) return;
            activePreviewPage = 2;
            wmP2.classList.add('bg-[var(--accent)]', 'text-[var(--accent-ink)]');
            wmP2.classList.remove('bg-[var(--bg)]', 'text-[var(--muted)]');
            if (wmP1) {
              wmP1.classList.remove('bg-[var(--accent)]', 'text-[var(--accent-ink)]');
              wmP1.classList.add('bg-[var(--bg)]', 'text-[var(--muted)]');
            }
            await renderWatermarkPreviewPage(2);
          });

          // Drag & Touch Handling
          let isWmDragging = false;

          function applyWmPointerCoord(clientX, clientY) {
            const rect = wmStage.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            let x = (clientX - rect.left) / rect.width;
            let y = (clientY - rect.top) / rect.height;
            x = Math.max(0.08, Math.min(0.92, x));
            y = Math.max(0.08, Math.min(0.92, y));

            if (Math.abs(x - 0.5) < 0.03) {
              x = 0.5;
              if (wmSnapLine) wmSnapLine.style.opacity = '0.85';
            } else {
              if (wmSnapLine) wmSnapLine.style.opacity = '0';
            }

            normX = x;
            normY = y;
            currentPosMode = 'custom';
            wmPresetBtns.forEach(b => {
              b.classList.remove('bg-[var(--accent)]', 'text-[var(--accent-ink)]', 'font-bold');
              b.classList.add('bg-[var(--bg)]', 'text-[var(--ink)]', 'font-semibold');
            });
            updateWatermarkBadgeUI();
          }

          function startWmDrag(e) {
            e.stopPropagation();
            isWmDragging = true;
            if (wmBadge && wmBadge.setPointerCapture && e.pointerId) {
              try { wmBadge.setPointerCapture(e.pointerId); } catch (_) {}
            }
            if (wmBadge) wmBadge.classList.add('ring-2', 'ring-red-500', 'shadow-xl');
          }

          function moveWmDrag(e) {
            if (!isWmDragging) return;
            applyWmPointerCoord(e.clientX, e.clientY);
          }

          function finishWmDrag(e) {
            if (isWmDragging) {
              isWmDragging = false;
              if (wmSnapLine) wmSnapLine.style.opacity = '0';
              if (wmBadge) {
                wmBadge.classList.remove('ring-2', 'ring-red-500', 'shadow-xl');
                if (wmBadge.releasePointerCapture && e.pointerId) {
                  try { wmBadge.releasePointerCapture(e.pointerId); } catch (_) {}
                }
              }
            }
          }

          if (wmBadge) {
            wmBadge.addEventListener('pointerdown', startWmDrag);
            wmBadge.addEventListener('mousedown', startWmDrag);
            window.addEventListener('pointermove', moveWmDrag);
            window.addEventListener('mousemove', moveWmDrag);
            window.addEventListener('pointerup', finishWmDrag);
            window.addEventListener('mouseup', finishWmDrag);
            window.addEventListener('pointercancel', finishWmDrag);
          }

          if (wmStage) {
            const onStageWmTap = (e) => {
              if (e.target === wmBadge || wmBadge.contains(e.target)) return;
              applyWmPointerCoord(e.clientX, e.clientY);
            };
            wmStage.addEventListener('pointerdown', onStageWmTap);
            wmStage.addEventListener('mousedown', onStageWmTap);
          }

          // Stamping Download Handler
          document.getElementById('pdf-dl-watermarked').addEventListener('click', async () => {
            const dlBtn = document.getElementById('pdf-dl-watermarked');
            const origHtml = dlBtn.innerHTML;
            dlBtn.disabled = true;
            dlBtn.innerHTML = `
              <span class="inline-flex items-center gap-1.5">
                <span class="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
                Stamping Watermark...
              </span>
            `;

            try {
              const pdfDoc = await PDFDocument.load(bytes);
              let fontName = StandardFonts.HelveticaBold;
              if (wmFontKey === 'Helvetica') fontName = StandardFonts.Helvetica;
              else if (wmFontKey === 'Times-Roman-Bold') fontName = StandardFonts.TimesRomanBold;
              else if (wmFontKey === 'Times-Roman') fontName = StandardFonts.TimesRoman;
              else if (wmFontKey === 'Courier-Bold') fontName = StandardFonts.CourierBold;
              else if (wmFontKey === 'Courier') fontName = StandardFonts.Courier;

              const font = await pdfDoc.embedFont(fontName);
              const pages = pdfDoc.getPages();
              const rgbColor = parseHexColor(wmColor);

              pages.forEach((p, idx) => {
                const pageNum = idx + 1;
                if (wmScope === 'not_first' && pageNum === 1) return;
                if (wmScope === 'odd' && pageNum % 2 === 0) return;
                if (wmScope === 'even' && pageNum % 2 === 1) return;

                const pw = p.getWidth();
                const ph = p.getHeight();
                const textWidth = font.widthOfTextAtSize(wmText, wmSize);

                if (isTile) {
                  // Tile across 3x3 grid
                  for (let gx = 0.2; gx <= 0.8; gx += 0.3) {
                    for (let gy = 0.2; gy <= 0.8; gy += 0.3) {
                      const cx = gx * pw;
                      const cy = gy * ph;
                      p.drawText(wmText, {
                        x: cx - textWidth / 2,
                        y: cy,
                        size: Math.round(wmSize * 0.75),
                        font,
                        color: rgb(rgbColor.r, rgbColor.g, rgbColor.b),
                        rotate: degrees(wmAngle),
                        opacity: wmOpacity * 0.8
                      });
                    }
                  }
                } else {
                  let cx = pw * normX;
                  let cy = ph * (1.0 - normY);
                  if (currentPosMode === 'preset') {
                    if (currentPreset === 'center') { cx = pw / 2; cy = ph / 2; }
                    else if (currentPreset === 'top') { cx = pw / 2; cy = ph - 54; }
                    else if (currentPreset === 'bottom') { cx = pw / 2; cy = 54; }
                  }

                  p.drawText(wmText, {
                    x: cx - (textWidth / 2) * Math.cos(wmAngle * Math.PI / 180),
                    y: cy - (textWidth / 2) * Math.sin(wmAngle * Math.PI / 180),
                    size: wmSize,
                    font,
                    color: rgb(rgbColor.r, rgbColor.g, rgbColor.b),
                    rotate: degrees(wmAngle),
                    opacity: wmOpacity
                  });
                }
              });

              const outBytes = await pdfDoc.save();
              downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), `watermarked-${files[0].name}`);
            } catch (err) {
              console.error('Failed to watermark PDF:', err);
              alert('Error applying watermark: ' + err.message);
            } finally {
              dlBtn.disabled = false;
              dlBtn.innerHTML = origHtml;
            }
          });
          return;
        }

        if (path.includes('add-page-numbers')) {
          const bytes = await files[0].arrayBuffer();
          const pdfDocOrig = await PDFDocument.load(bytes);
          const count = pdfDocOrig.getPageCount();
          const origPages = pdfDocOrig.getPages();

          // Initialize PDF.js for rendering live page preview
          let pdfJsDoc = null;
          try {
            const pdfjs = await loadPdfJs();
            pdfJsDoc = await pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise;
          } catch (pdfJsErr) {
            console.warn('PDF.js preview initialization fallback:', pdfJsErr);
          }

          let activePreviewPage = 1;
          let currentPosMode = 'preset'; // 'preset' | 'custom'
          let currentPreset = 'bottom-center';
          let normX = 0.5;
          let normY = 0.94;
          let fontSize = 12;
          let fontKey = 'Helvetica';
          let fontColor = '#1e293b';
          let format = 'page_of';
          let startNum = 1;
          let skipCover = false;
          let marginPt = 28;

          function getNumberLabel(n, total, fmt) {
            if (fmt === 'slash') return `${n} / ${total}`;
            if (fmt === 'simple') return `${n}`;
            if (fmt === 'hyphen') return `- ${n} -`;
            if (fmt === 'page_only') return `Page ${n}`;
            return `Page ${n} of ${total}`;
          }

          function parseHexColor(hex) {
            let c = (hex || '#1e293b').replace('#', '');
            if (c.length === 3) c = c.split('').map(x => x + x).join('');
            const num = parseInt(c, 16) || 0;
            return {
              r: ((num >> 16) & 255) / 255,
              g: ((num >> 8) & 255) / 255,
              b: (num & 255) / 255
            };
          }

          resultsContainer.innerHTML = `
            <div class="space-y-6">
              <!-- Header Bar -->
              <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--rule)]">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-[var(--tint-teal)] text-[var(--accent-deep)]">PDF Ready</span>
                    <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(files[0].name)}</h3>
                  </div>
                  <p class="text-xs text-[var(--muted)] mt-0.5">${count} page${count > 1 ? 's' : ''} · ${(files[0].size / 1024).toFixed(1)} KB · Live interactive preview & drag positioning</p>
                </div>
                <div class="flex items-center gap-3">
                  <button id="pdf-dl-numbered" type="button" class="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-md transition-all active:scale-95">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                    Number & Download PDF
                  </button>
                </div>
              </div>

              <!-- Main Interactive Workspace -->
              <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <!-- Left: Controls Panel (5 cols) -->
                <div class="lg:col-span-5 space-y-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 sm:p-5 shadow-xs">
                  
                  <!-- Page Preview Selector (if > 1 page) -->
                  ${count > 1 ? `
                    <div>
                      <label class="block text-xs font-bold text-[var(--ink)] mb-1.5">Preview Document Page</label>
                      <div class="grid grid-cols-2 gap-2">
                        <button type="button" id="pdf-view-p1" class="rounded-lg border border-[var(--rule)] bg-[var(--accent)] text-[var(--accent-ink)] py-2 text-xs font-bold shadow-xs transition-colors">
                          Page 1 (Cover)
                        </button>
                        <button type="button" id="pdf-view-p2" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--muted)] py-2 text-xs font-bold shadow-xs hover:border-[var(--accent)] transition-colors">
                          Page 2
                        </button>
                      </div>
                    </div>
                  ` : ''}

                  <!-- Numbering Format -->
                  <div>
                    <label class="block text-xs font-bold text-[var(--ink)] mb-1">Numbering Format</label>
                    <select id="pdf-num-format" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold text-[var(--ink)]">
                      <option value="page_of" selected>Page {n} of {total} (e.g. Page 1 of ${count})</option>
                      <option value="slash">{n} / {total} (e.g. 1 / ${count})</option>
                      <option value="simple">{n} (e.g. 1)</option>
                      <option value="hyphen">- {n} - (e.g. - 1 -)</option>
                      <option value="page_only">Page {n} (e.g. Page 1)</option>
                    </select>
                  </div>

                  <!-- Font Family & Font Size -->
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label class="block text-xs font-bold text-[var(--ink)] mb-1">Font Family</label>
                      <select id="pdf-num-font" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold text-[var(--ink)]">
                        <option value="Helvetica" selected>Helvetica (Clean Sans)</option>
                        <option value="Helvetica-Bold">Helvetica Bold</option>
                        <option value="Times-Roman">Times Roman (Serif)</option>
                        <option value="Times-Roman-Bold">Times Roman Bold</option>
                        <option value="Courier">Courier (Monospace)</option>
                        <option value="Courier-Bold">Courier Bold</option>
                      </select>
                    </div>
                    <div>
                      <div class="flex items-center justify-between mb-1">
                        <label class="text-xs font-bold text-[var(--ink)]">Font Size</label>
                        <span id="pdf-size-val" class="text-xs font-mono font-bold text-[var(--accent-deep)]">12 pt</span>
                      </div>
                      <input id="pdf-num-size" type="range" min="8" max="36" value="12" step="1" class="w-full accent-[var(--accent)] cursor-pointer">
                    </div>
                  </div>

                  <!-- Color Picker & Quick Swatches -->
                  <div>
                    <div class="flex items-center justify-between mb-1.5">
                      <label class="text-xs font-bold text-[var(--ink)]">Text Color</label>
                      <span id="pdf-color-hex" class="text-xs font-mono text-[var(--muted)]">#1e293b</span>
                    </div>
                    <div class="flex items-center gap-2">
                      <input id="pdf-num-color" type="color" value="#1e293b" class="h-8 w-10 cursor-pointer rounded border border-[var(--rule)] bg-[var(--bg)] p-0.5">
                      <div class="flex flex-wrap items-center gap-1.5" id="pdf-color-swatches">
                        <button type="button" data-color="#1e293b" class="h-6 w-6 rounded-full border border-gray-300 bg-[#1e293b] shadow-xs hover:scale-110 transition-transform" title="Charcoal Black"></button>
                        <button type="button" data-color="#0f172a" class="h-6 w-6 rounded-full border border-gray-300 bg-[#0f172a] shadow-xs hover:scale-110 transition-transform" title="Slate Navy"></button>
                        <button type="button" data-color="#475569" class="h-6 w-6 rounded-full border border-gray-300 bg-[#475569] shadow-xs hover:scale-110 transition-transform" title="Muted Gray"></button>
                        <button type="button" data-color="#ffffff" class="h-6 w-6 rounded-full border border-gray-300 bg-[#ffffff] shadow-xs hover:scale-110 transition-transform" title="Crisp White"></button>
                        <button type="button" data-color="#2563eb" class="h-6 w-6 rounded-full border border-gray-300 bg-[#2563eb] shadow-xs hover:scale-110 transition-transform" title="Ocean Blue"></button>
                        <button type="button" data-color="#dc2626" class="h-6 w-6 rounded-full border border-gray-300 bg-[#dc2626] shadow-xs hover:scale-110 transition-transform" title="Crimson Red"></button>
                        <button type="button" data-color="#059669" class="h-6 w-6 rounded-full border border-gray-300 bg-[#059669] shadow-xs hover:scale-110 transition-transform" title="Forest Emerald"></button>
                      </div>
                    </div>
                  </div>

                  <!-- Positioning Presets & Status -->
                  <div>
                    <div class="flex items-center justify-between mb-1.5">
                      <label class="text-xs font-bold text-[var(--ink)]">Position Presets</label>
                      <span id="pdf-pos-status" class="px-2 py-0.5 rounded text-[11px] font-bold bg-[var(--tint-amber)] text-[var(--ink)]">Bottom Center</span>
                    </div>
                    <div class="grid grid-cols-3 gap-1.5" id="pdf-preset-grid">
                      <button type="button" data-preset="top-left" class="pdf-pos-btn rounded border border-[var(--rule)] bg-[var(--bg)] py-1.5 text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--accent)]">Top Left</button>
                      <button type="button" data-preset="top-center" class="pdf-pos-btn rounded border border-[var(--rule)] bg-[var(--bg)] py-1.5 text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--accent)]">Top Center</button>
                      <button type="button" data-preset="top-right" class="pdf-pos-btn rounded border border-[var(--rule)] bg-[var(--bg)] py-1.5 text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--accent)]">Top Right</button>
                      <button type="button" data-preset="bottom-left" class="pdf-pos-btn rounded border border-[var(--rule)] bg-[var(--bg)] py-1.5 text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--accent)]">Bottom Left</button>
                      <button type="button" data-preset="bottom-center" class="pdf-pos-btn rounded border border-[var(--rule)] bg-[var(--accent)] text-[var(--accent-ink)] py-1.5 text-[11px] font-bold shadow-xs">Bottom Center</button>
                      <button type="button" data-preset="bottom-right" class="pdf-pos-btn rounded border border-[var(--rule)] bg-[var(--bg)] py-1.5 text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--accent)]">Bottom Right</button>
                    </div>
                    <div class="mt-2.5 flex items-center justify-between">
                      <label class="text-[11px] font-semibold text-[var(--muted)]">Edge Margin</label>
                      <span id="pdf-margin-val" class="text-[11px] font-mono text-[var(--muted)]">28 pt</span>
                    </div>
                    <input id="pdf-num-margin" type="range" min="10" max="60" value="28" step="2" class="w-full accent-[var(--accent)] cursor-pointer mt-0.5">
                  </div>

                  <!-- Numbering Rules -->
                  <div class="pt-2 border-t border-[var(--rule)] space-y-2">
                    <div class="flex items-center justify-between">
                      <label class="text-xs font-bold text-[var(--ink)]" for="pdf-start-num">Starting Number</label>
                      <input id="pdf-start-num" type="number" min="0" value="1" class="w-20 rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2 py-1 text-xs font-semibold text-center text-[var(--ink)]">
                    </div>
                    <label class="flex items-center gap-2 cursor-pointer pt-1">
                      <input id="pdf-skip-cover" type="checkbox" class="rounded border-[var(--rule)] text-[var(--accent)] focus:ring-0">
                      <span class="text-xs font-medium text-[var(--ink)]">Skip first page (No number on cover)</span>
                    </label>
                  </div>
                </div>

                <!-- Right: Interactive Document Preview (7 cols) -->
                <div class="lg:col-span-7 space-y-3">
                  <div class="flex items-center justify-between text-xs text-[var(--muted)] px-1">
                    <span class="font-bold text-[var(--ink)]">Live Document Preview (<span id="pdf-preview-page-lbl">Page 1 of ${count}</span>)</span>
                    <span id="pdf-drag-hint" class="inline-flex items-center gap-1 text-[var(--accent-deep)] font-semibold">
                      <span>👆 Drag badge or tap anywhere</span>
                    </span>
                  </div>

                  <!-- Viewport Stage -->
                  <div class="rounded-2xl border border-[var(--rule)] bg-[var(--bg)] p-4 sm:p-6 flex items-center justify-center">
                    <div id="pdf-preview-stage" class="relative mx-auto rounded-lg shadow-xl border border-slate-300 bg-white overflow-hidden select-none touch-none cursor-crosshair max-w-full">
                      <canvas id="pdf-preview-canvas" class="block w-full h-auto pointer-events-none"></canvas>
                      
                      <!-- Subtle vertical center snap guide -->
                      <div id="pdf-snap-line-x" class="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[1px] border-l border-dashed border-teal-500 opacity-0 pointer-events-none transition-opacity duration-150 z-10"></div>
                      
                      <!-- Draggable Page Number Badge -->
                      <div id="pdf-number-badge" class="absolute z-20 cursor-move inline-flex items-center justify-center rounded px-2 py-0.5 border border-dashed border-teal-500 bg-teal-50/90 shadow-md backdrop-blur-xs select-none transition-[box-shadow,transform]" style="left: 50%; top: 94%; transform: translate(-50%, -50%);">
                        <span id="pdf-number-text" class="whitespace-nowrap pointer-events-none">Page 1 of ${count}</span>
                      </div>
                    </div>
                  </div>

                  <!-- Mode status & reset button -->
                  <div class="flex items-center justify-between px-2 text-xs text-[var(--muted)]">
                    <span>Placement: <strong id="pdf-mode-indicator" class="text-[var(--ink)]">Preset Anchor (Bottom Center)</strong></span>
                    <button type="button" id="pdf-reset-pos" class="font-semibold text-[var(--accent-deep)] hover:underline">
                      Reset Position
                    </button>
                  </div>
                </div>
              </div>
            </div>
          `;

          const stage = document.getElementById('pdf-preview-stage');
          const canvas = document.getElementById('pdf-preview-canvas');
          const badge = document.getElementById('pdf-number-badge');
          const badgeText = document.getElementById('pdf-number-text');
          const snapLineX = document.getElementById('pdf-snap-line-x');
          const posStatus = document.getElementById('pdf-pos-status');
          const modeIndicator = document.getElementById('pdf-mode-indicator');
          const sizeVal = document.getElementById('pdf-size-val');
          const colorHex = document.getElementById('pdf-color-hex');
          const marginVal = document.getElementById('pdf-margin-val');
          const previewPageLbl = document.getElementById('pdf-preview-page-lbl');
          const presetButtons = resultsContainer.querySelectorAll('.pdf-pos-btn');

          function updateBadgeUI() {
            if (!badge || !badgeText) return;

            if (sizeVal) sizeVal.textContent = `${fontSize} pt`;
            if (colorHex) colorHex.textContent = fontColor;
            if (marginVal) marginVal.textContent = `${marginPt} pt`;
            if (previewPageLbl) previewPageLbl.textContent = `Page ${activePreviewPage} of ${count}`;

            // Determine normalized coordinates
            if (currentPosMode === 'preset') {
              const marginNormX = marginPt / 595.28;
              const marginNormY = marginPt / 841.89;
              if (currentPreset === 'bottom-center') { normX = 0.5; normY = 1.0 - marginNormY; }
              else if (currentPreset === 'bottom-right') { normX = 1.0 - marginNormX; normY = 1.0 - marginNormY; }
              else if (currentPreset === 'bottom-left') { normX = marginNormX; normY = 1.0 - marginNormY; }
              else if (currentPreset === 'top-center') { normX = 0.5; normY = marginNormY; }
              else if (currentPreset === 'top-right') { normX = 1.0 - marginNormX; normY = marginNormY; }
              else if (currentPreset === 'top-left') { normX = marginNormX; normY = marginNormY; }

              const labels = {
                'bottom-center': 'Bottom Center', 'bottom-right': 'Bottom Right', 'bottom-left': 'Bottom Left',
                'top-center': 'Top Center', 'top-right': 'Top Right', 'top-left': 'Top Left'
              };
              if (posStatus) posStatus.textContent = labels[currentPreset] || currentPreset;
              if (modeIndicator) modeIndicator.textContent = `Preset Anchor (${labels[currentPreset] || currentPreset})`;
            } else {
              if (posStatus) posStatus.textContent = `Custom (${Math.round(normX * 100)}%, ${Math.round(normY * 100)}%)`;
              if (modeIndicator) modeIndicator.textContent = `Custom Drag (${Math.round(normX * 100)}%, ${Math.round(normY * 100)}%)`;
            }

            badge.style.left = `${normX * 100}%`;
            badge.style.top = `${normY * 100}%`;
            badge.style.fontSize = `${fontSize}px`;
            badge.style.color = fontColor;

            if (fontKey.includes('Helvetica')) {
              badge.style.fontFamily = 'Helvetica, Arial, sans-serif';
            } else if (fontKey.includes('Times')) {
              badge.style.fontFamily = '"Times New Roman", Times, serif';
            } else if (fontKey.includes('Courier')) {
              badge.style.fontFamily = '"Courier New", Courier, monospace';
            }
            badge.style.fontWeight = fontKey.includes('Bold') ? 'bold' : 'normal';

            // Check cover skip
            const isSkipped = skipCover && activePreviewPage === 1;
            if (isSkipped) {
              badgeText.textContent = '(Cover Page — No Number)';
              badge.style.opacity = '0.45';
              badge.style.textDecoration = 'line-through';
            } else {
              badge.style.opacity = '1';
              badge.style.textDecoration = 'none';
              let n = startNum;
              if (activePreviewPage === 2) {
                n = skipCover ? startNum : startNum + 1;
              }
              badgeText.textContent = getNumberLabel(n, count, format);
            }
          }

          async function renderPreviewPage(pageIdx) {
            if (!canvas || !stage) return;
            const pOrig = origPages[Math.min(pageIdx - 1, origPages.length - 1)];
            const pw = pOrig ? pOrig.getWidth() : 595.28;
            const ph = pOrig ? pOrig.getHeight() : 841.89;

            let renderedSuccess = false;
            if (pdfJsDoc) {
              try {
                const jsPage = await pdfJsDoc.getPage(pageIdx);
                const unscaled = jsPage.getViewport({ scale: 1.0 });
                const parentW = stage.parentElement ? stage.parentElement.clientWidth : 500;
                const targetW = Math.min(520, Math.max(300, parentW - 48));
                const scale = targetW / unscaled.width;
                const viewport = jsPage.getViewport({ scale: Math.max(0.4, Math.min(2.5, scale)) });
                canvas.width = Math.round(viewport.width);
                canvas.height = Math.round(viewport.height);
                const ctx = canvas.getContext('2d');
                await jsPage.render({ canvasContext: ctx, viewport }).promise;
                renderedSuccess = true;
              } catch (err) {
                console.warn('PDF.js render page fallback:', err);
              }
            }

            if (!renderedSuccess) {
              const parentW = stage.parentElement ? stage.parentElement.clientWidth : 500;
              const targetW = Math.min(520, Math.max(300, parentW - 48));
              const ratio = ph / pw;
              canvas.width = targetW;
              canvas.height = Math.round(targetW * ratio);
              const ctx = canvas.getContext('2d');
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              ctx.strokeStyle = '#e2e8f0';
              ctx.lineWidth = 2;
              ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);
              ctx.fillStyle = '#0f172a';
              ctx.font = 'bold 15px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(`${files[0].name}`, canvas.width / 2, canvas.height / 2 - 12);
              ctx.fillStyle = '#64748b';
              ctx.font = '12px sans-serif';
              ctx.fillText(`Page ${pageIdx} of ${count} (${Math.round(pw)} × ${Math.round(ph)} pt)`, canvas.width / 2, canvas.height / 2 + 14);
            }
            updateBadgeUI();
          }

          // Initial Render
          await renderPreviewPage(1);

          // Control Listeners
          const formatSel = document.getElementById('pdf-num-format');
          if (formatSel) formatSel.addEventListener('change', (e) => { format = e.target.value; updateBadgeUI(); });

          const fontSel = document.getElementById('pdf-num-font');
          if (fontSel) fontSel.addEventListener('change', (e) => { fontKey = e.target.value; updateBadgeUI(); });

          const sizeRange = document.getElementById('pdf-num-size');
          if (sizeRange) sizeRange.addEventListener('input', (e) => { fontSize = parseInt(e.target.value, 10); updateBadgeUI(); });

          const colorPicker = document.getElementById('pdf-num-color');
          if (colorPicker) colorPicker.addEventListener('input', (e) => { fontColor = e.target.value; updateBadgeUI(); });

          resultsContainer.querySelectorAll('#pdf-color-swatches button').forEach(sw => {
            sw.addEventListener('click', () => {
              fontColor = sw.dataset.color;
              if (colorPicker) colorPicker.value = fontColor;
              updateBadgeUI();
            });
          });

          const marginRange = document.getElementById('pdf-num-margin');
          if (marginRange) marginRange.addEventListener('input', (e) => { marginPt = parseInt(e.target.value, 10); updateBadgeUI(); });

          const startNumInp = document.getElementById('pdf-start-num');
          if (startNumInp) startNumInp.addEventListener('input', (e) => { startNum = parseInt(e.target.value, 10) || 1; updateBadgeUI(); });

          const skipCoverChk = document.getElementById('pdf-skip-cover');
          if (skipCoverChk) skipCoverChk.addEventListener('change', (e) => { skipCover = e.target.checked; updateBadgeUI(); });

          // Preset Buttons
          presetButtons.forEach(btn => {
            btn.addEventListener('click', () => {
              currentPosMode = 'preset';
              currentPreset = btn.dataset.preset;
              presetButtons.forEach(b => {
                b.classList.remove('bg-[var(--accent)]', 'text-[var(--accent-ink)]', 'font-bold');
                b.classList.add('bg-[var(--bg)]', 'text-[var(--ink)]', 'font-semibold');
              });
              btn.classList.add('bg-[var(--accent)]', 'text-[var(--accent-ink)]', 'font-bold');
              btn.classList.remove('bg-[var(--bg)]', 'text-[var(--ink)]', 'font-semibold');
              updateBadgeUI();
            });
          });

          // Reset button
          const resetBtn = document.getElementById('pdf-reset-pos');
          if (resetBtn) resetBtn.addEventListener('click', () => {
            currentPosMode = 'preset';
            currentPreset = 'bottom-center';
            presetButtons.forEach(b => {
              const isDefault = b.dataset.preset === 'bottom-center';
              b.classList.toggle('bg-[var(--accent)]', isDefault);
              b.classList.toggle('text-[var(--accent-ink)]', isDefault);
              b.classList.toggle('font-bold', isDefault);
              b.classList.toggle('bg-[var(--bg)]', !isDefault);
              b.classList.toggle('text-[var(--ink)]', !isDefault);
              b.classList.toggle('font-semibold', !isDefault);
            });
            updateBadgeUI();
          });

          // Preview Page Switcher
          const viewP1 = document.getElementById('pdf-view-p1');
          const viewP2 = document.getElementById('pdf-view-p2');
          if (viewP1) viewP1.addEventListener('click', async () => {
            if (activePreviewPage === 1) return;
            activePreviewPage = 1;
            viewP1.classList.add('bg-[var(--accent)]', 'text-[var(--accent-ink)]');
            viewP1.classList.remove('bg-[var(--bg)]', 'text-[var(--muted)]');
            if (viewP2) {
              viewP2.classList.remove('bg-[var(--accent)]', 'text-[var(--accent-ink)]');
              viewP2.classList.add('bg-[var(--bg)]', 'text-[var(--muted)]');
            }
            await renderPreviewPage(1);
          });
          if (viewP2) viewP2.addEventListener('click', async () => {
            if (activePreviewPage === 2) return;
            activePreviewPage = 2;
            viewP2.classList.add('bg-[var(--accent)]', 'text-[var(--accent-ink)]');
            viewP2.classList.remove('bg-[var(--bg)]', 'text-[var(--muted)]');
            if (viewP1) {
              viewP1.classList.remove('bg-[var(--accent)]', 'text-[var(--accent-ink)]');
              viewP1.classList.add('bg-[var(--bg)]', 'text-[var(--muted)]');
            }
            await renderPreviewPage(2);
          });

          // Interactive Pointer Drag & Tap
          let isDragging = false;

          function applyPointerCoord(clientX, clientY) {
            const rect = stage.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            let x = (clientX - rect.left) / rect.width;
            let y = (clientY - rect.top) / rect.height;
            x = Math.max(0.04, Math.min(0.96, x));
            y = Math.max(0.03, Math.min(0.97, y));

            // Center X snapping (within 3%)
            if (Math.abs(x - 0.5) < 0.03) {
              x = 0.5;
              if (snapLineX) snapLineX.style.opacity = '0.85';
            } else {
              if (snapLineX) snapLineX.style.opacity = '0';
            }

            normX = x;
            normY = y;
            currentPosMode = 'custom';
            presetButtons.forEach(b => {
              b.classList.remove('bg-[var(--accent)]', 'text-[var(--accent-ink)]', 'font-bold');
              b.classList.add('bg-[var(--bg)]', 'text-[var(--ink)]', 'font-semibold');
            });
            updateBadgeUI();
          }

          function startDrag(e) {
            e.stopPropagation();
            isDragging = true;
            if (badge && badge.setPointerCapture && e.pointerId) {
              try { badge.setPointerCapture(e.pointerId); } catch (_) {}
            }
            if (badge) badge.classList.add('ring-2', 'ring-teal-500', 'shadow-xl');
          }

          function moveDrag(e) {
            if (!isDragging) return;
            applyPointerCoord(e.clientX, e.clientY);
          }

          function finishDrag(e) {
            if (isDragging) {
              isDragging = false;
              if (snapLineX) snapLineX.style.opacity = '0';
              if (badge) {
                badge.classList.remove('ring-2', 'ring-teal-500', 'shadow-xl');
                if (badge.releasePointerCapture && e.pointerId) {
                  try { badge.releasePointerCapture(e.pointerId); } catch (_) {}
                }
              }
            }
          }

          if (badge) {
            badge.addEventListener('pointerdown', startDrag);
            badge.addEventListener('mousedown', startDrag);
            window.addEventListener('pointermove', moveDrag);
            window.addEventListener('mousemove', moveDrag);
            window.addEventListener('pointerup', finishDrag);
            window.addEventListener('mouseup', finishDrag);
            window.addEventListener('pointercancel', finishDrag);
          }

          if (stage) {
            const onStageTap = (e) => {
              if (e.target === badge || badge.contains(e.target)) return;
              applyPointerCoord(e.clientX, e.clientY);
            };
            stage.addEventListener('pointerdown', onStageTap);
            stage.addEventListener('mousedown', onStageTap);
          }

          // Number & Download Stamping Handler
          document.getElementById('pdf-dl-numbered').addEventListener('click', async () => {
            const dlBtn = document.getElementById('pdf-dl-numbered');
            const origHtml = dlBtn.innerHTML;
            dlBtn.disabled = true;
            dlBtn.innerHTML = `
              <span class="inline-flex items-center gap-1.5">
                <span class="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
                Stamping Numbers...
              </span>
            `;

            try {
              const pdfDoc = await PDFDocument.load(bytes);
              let fontName = StandardFonts.Helvetica;
              if (fontKey === 'Helvetica-Bold') fontName = StandardFonts.HelveticaBold;
              else if (fontKey === 'Times-Roman') fontName = StandardFonts.TimesRoman;
              else if (fontKey === 'Times-Roman-Bold') fontName = StandardFonts.TimesRomanBold;
              else if (fontKey === 'Courier') fontName = StandardFonts.Courier;
              else if (fontKey === 'Courier-Bold') fontName = StandardFonts.CourierBold;

              const font = await pdfDoc.embedFont(fontName);
              const pages = pdfDoc.getPages();
              const rgbColor = parseHexColor(fontColor);

              pages.forEach((p, idx) => {
                if (skipCover && idx === 0) return;

                let n = startNum + idx;
                if (skipCover) {
                  n = startNum + (idx - 1);
                }

                const label = getNumberLabel(n, count, format);
                const textWidth = font.widthOfTextAtSize(label, fontSize);
                const pw = p.getWidth();
                const ph = p.getHeight();

                let x, y;
                if (currentPosMode === 'preset') {
                  if (currentPreset === 'bottom-center') {
                    x = (pw - textWidth) / 2;
                    y = marginPt;
                  } else if (currentPreset === 'bottom-right') {
                    x = pw - textWidth - marginPt;
                    y = marginPt;
                  } else if (currentPreset === 'bottom-left') {
                    x = marginPt;
                    y = marginPt;
                  } else if (currentPreset === 'top-center') {
                    x = (pw - textWidth) / 2;
                    y = ph - marginPt - fontSize;
                  } else if (currentPreset === 'top-right') {
                    x = pw - textWidth - marginPt;
                    y = ph - marginPt - fontSize;
                  } else if (currentPreset === 'top-left') {
                    x = marginPt;
                    y = ph - marginPt - fontSize;
                  }
                } else {
                  // Custom interactive drag & drop position
                  const pdfCenterX = normX * pw;
                  const pdfCenterY = (1.0 - normY) * ph;
                  x = Math.max(marginPt / 2, Math.min(pw - textWidth - marginPt / 2, pdfCenterX - textWidth / 2));
                  y = Math.max(marginPt / 2, Math.min(ph - fontSize - marginPt / 2, pdfCenterY - fontSize / 2));
                }

                p.drawText(label, {
                  x,
                  y,
                  size: fontSize,
                  font,
                  color: rgb(rgbColor.r, rgbColor.g, rgbColor.b)
                });
              });

              const outBytes = await pdfDoc.save();
              downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), `numbered-${files[0].name}`);
            } catch (err) {
              console.error('Failed to number PDF:', err);
              alert('Error numbering PDF: ' + err.message);
            } finally {
              dlBtn.disabled = false;
              dlBtn.innerHTML = origHtml;
            }
          });
          return;
        }

        if (path.includes('split-pdf') || path.includes('extract-pages') || path.includes('delete-pages')) {
          const isDelete = path.includes('delete-pages');
          const bytes = await files[0].arrayBuffer();
          const pdf = await PDFDocument.load(bytes);
          const count = pdf.getPageCount();

          resultsContainer.innerHTML = `
            <div class="space-y-4">
              <div class="flex items-center justify-between pb-3 border-b border-[var(--rule)]">
                <div>
                  <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(files[0].name)}</h3>
                  <p class="text-xs text-[var(--muted)]">${count} total pages detected</p>
                </div>
                <button id="pdf-dl-split" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm">
                  ${isDelete ? 'Remove Pages & Download' : 'Extract Pages & Download'}
                </button>
              </div>
              <div>
                <label class="block text-xs font-bold text-[var(--ink)] mb-1">
                  ${isDelete ? 'Enter page numbers to remove (e.g. 2, 4-5):' : 'Enter page numbers/ranges to extract (e.g. 1-3, 5):'}
                </label>
                <input id="pdf-page-range" type="text" value="${isDelete ? '2' : '1'}" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2.5 text-xs font-semibold font-mono">
                <p class="text-[11px] text-[var(--muted)] mt-1">Comma-separated page numbers or ranges from 1 to ${count}.</p>
              </div>
            </div>
          `;

          document.getElementById('pdf-dl-split').addEventListener('click', async () => {
            const rangeStr = document.getElementById('pdf-page-range').value.trim();
            const targetIndices = new Set();
            rangeStr.split(',').forEach(part => {
              const p = part.trim();
              if (p.includes('-')) {
                const [start, end] = p.split('-').map(x => parseInt(x.trim(), 10));
                if (!isNaN(start) && !isNaN(end)) {
                  for (let i = Math.max(1, start); i <= Math.min(count, end); i++) targetIndices.add(i - 1);
                }
              } else {
                const num = parseInt(p, 10);
                if (!isNaN(num) && num >= 1 && num <= count) targetIndices.add(num - 1);
              }
            });

            let finalIndices = [];
            if (isDelete) {
              for (let i = 0; i < count; i++) {
                if (!targetIndices.has(i)) finalIndices.push(i);
              }
            } else {
              finalIndices = Array.from(targetIndices).sort((a, b) => a - b);
            }

            if (!finalIndices.length) {
              alert('No valid pages selected!');
              return;
            }

            const pdfDoc = await PDFDocument.load(bytes);
            const newDoc = await PDFDocument.create();
            const copied = await newDoc.copyPages(pdfDoc, finalIndices);
            copied.forEach(p => newDoc.addPage(p));
            const outBytes = await newDoc.save();
            downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), `${isDelete ? 'cleaned' : 'extracted'}-${files[0].name}`);
          });
          return;
        }


        if (path.includes('crop-pdf')) {
          const bytes = await files[0].arrayBuffer();
          const pdfDocOrig = await PDFDocument.load(bytes);
          const count = pdfDocOrig.getPageCount();
          const origPages = pdfDocOrig.getPages();
          const p0 = origPages[0];
          const w0 = Math.round(p0 ? p0.getWidth() : 595.28);
          const h0 = Math.round(p0 ? p0.getHeight() : 841.89);

          let pdfJsDoc = null;
          try {
            const pdfjs = await loadPdfJs();
            pdfJsDoc = await pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise;
          } catch (e) {
            console.warn('PDF.js preview fallback for crop-pdf:', e);
          }

          let activePreviewPage = 1;
          let cropTop = 36;
          let cropBottom = 36;
          let cropLeft = 36;
          let cropRight = 36;
          let cropScope = 'all'; // 'all' | 'odd' | 'even' | 'current'

          resultsContainer.innerHTML = `
            <div class="space-y-6">
              <!-- Top Header -->
              <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--rule)]">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-[var(--tint-teal)] text-[var(--accent-deep)]">Crop PDF</span>
                    <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(files[0].name)}</h3>
                  </div>
                  <p class="text-xs text-[var(--muted)] mt-0.5">${count} page${count > 1 ? 's' : ''} · Original: ${w0} × ${h0} pt · Adjust margins visually or using sliders</p>
                </div>
                <div class="flex items-center gap-3">
                  <button id="pdf-dl-cropped" type="button" class="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-md transition-all active:scale-95">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                    Crop & Download PDF
                  </button>
                </div>
              </div>

              <!-- Main Workspace -->
              <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <!-- Left: Margin Sliders & Controls (5 cols) -->
                <div class="lg:col-span-5 space-y-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 sm:p-5 shadow-xs">
                  
                  <!-- Page Preview Selector -->
                  ${count > 1 ? `
                    <div>
                      <label class="block text-xs font-bold text-[var(--ink)] mb-1.5">Preview Document Page</label>
                      <div class="grid grid-cols-2 gap-2">
                        <button type="button" id="pdf-crop-p1" class="rounded-lg border border-[var(--rule)] bg-[var(--accent)] text-[var(--accent-ink)] py-2 text-xs font-bold shadow-xs transition-colors">
                          Page 1 (Cover)
                        </button>
                        <button type="button" id="pdf-crop-p2" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--muted)] py-2 text-xs font-bold shadow-xs hover:border-[var(--accent)] transition-colors">
                          Page 2
                        </button>
                      </div>
                    </div>
                  ` : ''}

                  <!-- Dimension Summary Card -->
                  <div class="p-3 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs space-y-1">
                    <div class="flex justify-between font-bold text-[var(--ink)]">
                      <span>Original Size:</span>
                      <span class="font-mono">${w0} × ${h0} pt</span>
                    </div>
                    <div class="flex justify-between font-bold text-[var(--accent-deep)]">
                      <span>Cropped Output Size:</span>
                      <span id="pdf-crop-new-size" class="font-mono">${Math.max(36, w0 - 72)} × ${Math.max(36, h0 - 72)} pt</span>
                    </div>
                  </div>

                  <!-- Margin Sliders -->
                  <div class="space-y-3">
                    <div>
                      <div class="flex justify-between text-xs mb-1">
                        <label class="font-bold text-[var(--ink)]">Top Margin</label>
                        <span id="pdf-crop-top-val" class="font-mono text-[var(--accent-deep)] font-bold">36 pt</span>
                      </div>
                      <input id="pdf-crop-top-rng" type="range" min="0" max="180" value="36" step="2" class="w-full accent-[var(--accent)] cursor-pointer">
                    </div>
                    <div>
                      <div class="flex justify-between text-xs mb-1">
                        <label class="font-bold text-[var(--ink)]">Bottom Margin</label>
                        <span id="pdf-crop-bot-val" class="font-mono text-[var(--accent-deep)] font-bold">36 pt</span>
                      </div>
                      <input id="pdf-crop-bot-rng" type="range" min="0" max="180" value="36" step="2" class="w-full accent-[var(--accent)] cursor-pointer">
                    </div>
                    <div>
                      <div class="flex justify-between text-xs mb-1">
                        <label class="font-bold text-[var(--ink)]">Left Margin</label>
                        <span id="pdf-crop-left-val" class="font-mono text-[var(--accent-deep)] font-bold">36 pt</span>
                      </div>
                      <input id="pdf-crop-left-rng" type="range" min="0" max="180" value="36" step="2" class="w-full accent-[var(--accent)] cursor-pointer">
                    </div>
                    <div>
                      <div class="flex justify-between text-xs mb-1">
                        <label class="font-bold text-[var(--ink)]">Right Margin</label>
                        <span id="pdf-crop-right-val" class="font-mono text-[var(--accent-deep)] font-bold">36 pt</span>
                      </div>
                      <input id="pdf-crop-right-rng" type="range" min="0" max="180" value="36" step="2" class="w-full accent-[var(--accent)] cursor-pointer">
                    </div>
                  </div>

                  <!-- Quick Margin Presets -->
                  <div>
                    <label class="block text-xs font-bold text-[var(--ink)] mb-1.5">Quick Presets</label>
                    <div class="grid grid-cols-2 gap-1.5">
                      <button type="button" data-margins="36,36,36,36" class="pdf-crop-pre-btn rounded border border-[var(--rule)] bg-[var(--bg)] py-1.5 text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--accent)]">0.5 Inch (36 pt)</button>
                      <button type="button" data-margins="54,54,18,18" class="pdf-crop-pre-btn rounded border border-[var(--rule)] bg-[var(--bg)] py-1.5 text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--accent)]">Trim Headers & Footers</button>
                      <button type="button" data-margins="18,18,18,18" class="pdf-crop-pre-btn rounded border border-[var(--rule)] bg-[var(--bg)] py-1.5 text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--accent)]">Trim Edges (18 pt)</button>
                      <button type="button" data-margins="0,0,0,0" class="pdf-crop-pre-btn rounded border border-[var(--rule)] bg-[var(--bg)] py-1.5 text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--accent)]">Reset (0 pt)</button>
                    </div>
                  </div>

                  <!-- Scope -->
                  <div class="pt-2 border-t border-[var(--rule)]">
                    <label class="block text-xs font-bold text-[var(--ink)] mb-1">Apply Crop To</label>
                    <select id="pdf-crop-scope" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold text-[var(--ink)]">
                      <option value="all" selected>All Pages (1 to ${count})</option>
                      <option value="current">Current Page Only (Page ${activePreviewPage})</option>
                      <option value="odd">Odd Pages Only</option>
                      <option value="even">Even Pages Only</option>
                    </select>
                  </div>
                </div>

                <!-- Right: Interactive Visual Cropping Stage (7 cols) -->
                <div class="lg:col-span-7 space-y-3">
                  <div class="flex items-center justify-between text-xs text-[var(--muted)] px-1">
                    <span class="font-bold text-[var(--ink)]">Live Document Preview (<span id="pdf-crop-page-lbl">Page 1 of ${count}</span>)</span>
                    <span class="inline-flex items-center gap-1 text-[var(--accent-deep)] font-semibold">
                      <span>📐 Visual Crop Box Overlay</span>
                    </span>
                  </div>

                  <!-- Viewport Stage -->
                  <div class="rounded-2xl border border-[var(--rule)] bg-[var(--bg)] p-4 sm:p-6 flex items-center justify-center">
                    <div id="pdf-crop-stage" class="relative mx-auto rounded-lg shadow-xl border border-slate-300 bg-white overflow-hidden select-none max-w-full">
                      <canvas id="pdf-crop-canvas" class="block w-full h-auto pointer-events-none"></canvas>

                      <!-- Shroud masks covering cropped out regions -->
                      <div id="pdf-shroud-top" class="absolute top-0 left-0 right-0 bg-slate-900/40 pointer-events-none transition-all"></div>
                      <div id="pdf-shroud-bottom" class="absolute bottom-0 left-0 right-0 bg-slate-900/40 pointer-events-none transition-all"></div>
                      <div id="pdf-shroud-left" class="absolute left-0 bg-slate-900/40 pointer-events-none transition-all"></div>
                      <div id="pdf-shroud-right" class="absolute right-0 bg-slate-900/40 pointer-events-none transition-all"></div>

                      <!-- Crop Box Target -->
                      <div id="pdf-crop-box" class="absolute border-2 border-dashed border-teal-500 bg-teal-500/10 pointer-events-none shadow-md transition-all">
                        <span class="absolute top-2 left-2 px-1.5 py-0.5 rounded text-[10px] font-bold font-mono bg-teal-600 text-white shadow-xs">Kept Area</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          `;

          const cropStage = document.getElementById('pdf-crop-stage');
          const cropCanvas = document.getElementById('pdf-crop-canvas');
          const shroudTop = document.getElementById('pdf-shroud-top');
          const shroudBot = document.getElementById('pdf-shroud-bottom');
          const shroudLeft = document.getElementById('pdf-shroud-left');
          const shroudRight = document.getElementById('pdf-shroud-right');
          const cropBox = document.getElementById('pdf-crop-box');
          const newSizeLbl = document.getElementById('pdf-crop-new-size');
          const cropPageLbl = document.getElementById('pdf-crop-page-lbl');

          function updateCropOverlayUI() {
            const pOrig = origPages[Math.min(activePreviewPage - 1, origPages.length - 1)];
            const pw = pOrig ? pOrig.getWidth() : 595.28;
            const ph = pOrig ? pOrig.getHeight() : 841.89;

            const topPct = (cropTop / ph) * 100;
            const botPct = (cropBottom / ph) * 100;
            const leftPct = (cropLeft / pw) * 100;
            const rightPct = (cropRight / pw) * 100;

            if (shroudTop) shroudTop.style.height = `${topPct}%`;
            if (shroudBot) shroudBot.style.height = `${botPct}%`;
            if (shroudLeft) {
              shroudLeft.style.top = `${topPct}%`;
              shroudLeft.style.bottom = `${botPct}%`;
              shroudLeft.style.width = `${leftPct}%`;
            }
            if (shroudRight) {
              shroudRight.style.top = `${topPct}%`;
              shroudRight.style.bottom = `${botPct}%`;
              shroudRight.style.width = `${rightPct}%`;
            }

            if (cropBox) {
              cropBox.style.top = `${topPct}%`;
              cropBox.style.bottom = `${botPct}%`;
              cropBox.style.left = `${leftPct}%`;
              cropBox.style.right = `${rightPct}%`;
            }

            document.getElementById('pdf-crop-top-val').textContent = `${cropTop} pt`;
            document.getElementById('pdf-crop-bot-val').textContent = `${cropBottom} pt`;
            document.getElementById('pdf-crop-left-val').textContent = `${cropLeft} pt`;
            document.getElementById('pdf-crop-right-val').textContent = `${cropRight} pt`;

            const nw = Math.max(36, Math.round(pw - cropLeft - cropRight));
            const nh = Math.max(36, Math.round(ph - cropTop - cropBottom));
            if (newSizeLbl) newSizeLbl.textContent = `${nw} × ${nh} pt (${(nw / 72).toFixed(2)}" × ${(nh / 72).toFixed(2)}")`;
            if (cropPageLbl) cropPageLbl.textContent = `Page ${activePreviewPage} of ${count}`;
          }

          async function renderCropPreviewPage(pageIdx) {
            if (!cropCanvas || !cropStage) return;
            const pOrig = origPages[Math.min(pageIdx - 1, origPages.length - 1)];
            const pw = pOrig ? pOrig.getWidth() : 595.28;
            const ph = pOrig ? pOrig.getHeight() : 841.89;

            let rendered = false;
            if (pdfJsDoc) {
              try {
                const jsPage = await pdfJsDoc.getPage(pageIdx);
                const unscaled = jsPage.getViewport({ scale: 1.0 });
                const parentW = cropStage.parentElement ? cropStage.parentElement.clientWidth : 500;
                const targetW = Math.min(520, Math.max(300, parentW - 48));
                const scale = targetW / unscaled.width;
                const viewport = jsPage.getViewport({ scale: Math.max(0.4, Math.min(2.5, scale)) });
                cropCanvas.width = Math.round(viewport.width);
                cropCanvas.height = Math.round(viewport.height);
                const ctx = cropCanvas.getContext('2d');
                await jsPage.render({ canvasContext: ctx, viewport }).promise;
                rendered = true;
              } catch (_) {}
            }

            if (!rendered) {
              const parentW = cropStage.parentElement ? cropStage.parentElement.clientWidth : 500;
              const targetW = Math.min(520, Math.max(300, parentW - 48));
              const ratio = ph / pw;
              cropCanvas.width = targetW;
              cropCanvas.height = Math.round(targetW * ratio);
              const ctx = cropCanvas.getContext('2d');
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, cropCanvas.width, cropCanvas.height);
              ctx.strokeStyle = '#e2e8f0';
              ctx.strokeRect(16, 16, cropCanvas.width - 32, cropCanvas.height - 32);
              ctx.fillStyle = '#0f172a';
              ctx.font = 'bold 15px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(`${files[0].name}`, cropCanvas.width / 2, cropCanvas.height / 2 - 12);
              ctx.fillStyle = '#64748b';
              ctx.font = '12px sans-serif';
              ctx.fillText(`Page ${pageIdx} of ${count}`, cropCanvas.width / 2, cropCanvas.height / 2 + 14);
            }
            updateCropOverlayUI();
          }

          // Initial Render
          await renderCropPreviewPage(1);

          // Slider Listeners
          const topRng = document.getElementById('pdf-crop-top-rng');
          const botRng = document.getElementById('pdf-crop-bot-rng');
          const leftRng = document.getElementById('pdf-crop-left-rng');
          const rightRng = document.getElementById('pdf-crop-right-rng');

          if (topRng) topRng.addEventListener('input', (e) => { cropTop = parseInt(e.target.value, 10); updateCropOverlayUI(); });
          if (botRng) botRng.addEventListener('input', (e) => { cropBottom = parseInt(e.target.value, 10); updateCropOverlayUI(); });
          if (leftRng) leftRng.addEventListener('input', (e) => { cropLeft = parseInt(e.target.value, 10); updateCropOverlayUI(); });
          if (rightRng) rightRng.addEventListener('input', (e) => { cropRight = parseInt(e.target.value, 10); updateCropOverlayUI(); });

          resultsContainer.querySelectorAll('.pdf-crop-pre-btn').forEach(btn => {
            btn.addEventListener('click', () => {
              const parts = btn.dataset.margins.split(',').map(Number);
              cropTop = parts[0]; cropBottom = parts[1]; cropLeft = parts[2]; cropRight = parts[3];
              if (topRng) topRng.value = cropTop;
              if (botRng) botRng.value = cropBottom;
              if (leftRng) leftRng.value = cropLeft;
              if (rightRng) rightRng.value = cropRight;
              updateCropOverlayUI();
            });
          });

          const cropScopeSel = document.getElementById('pdf-crop-scope');
          if (cropScopeSel) cropScopeSel.addEventListener('change', (e) => { cropScope = e.target.value; });

          // Page Switcher
          const cropP1 = document.getElementById('pdf-crop-p1');
          const cropP2 = document.getElementById('pdf-crop-p2');
          if (cropP1) cropP1.addEventListener('click', async () => {
            if (activePreviewPage === 1) return;
            activePreviewPage = 1;
            cropP1.classList.add('bg-[var(--accent)]', 'text-[var(--accent-ink)]');
            cropP1.classList.remove('bg-[var(--bg)]', 'text-[var(--muted)]');
            if (cropP2) {
              cropP2.classList.remove('bg-[var(--accent)]', 'text-[var(--accent-ink)]');
              cropP2.classList.add('bg-[var(--bg)]', 'text-[var(--muted)]');
            }
            await renderCropPreviewPage(1);
          });
          if (cropP2) cropP2.addEventListener('click', async () => {
            if (activePreviewPage === 2) return;
            activePreviewPage = 2;
            cropP2.classList.add('bg-[var(--accent)]', 'text-[var(--accent-ink)]');
            cropP2.classList.remove('bg-[var(--bg)]', 'text-[var(--muted)]');
            if (cropP1) {
              cropP1.classList.remove('bg-[var(--accent)]', 'text-[var(--accent-ink)]');
              cropP1.classList.add('bg-[var(--bg)]', 'text-[var(--muted)]');
            }
            await renderCropPreviewPage(2);
          });

          // Crop Download Handler
          document.getElementById('pdf-dl-cropped').addEventListener('click', async () => {
            const dlBtn = document.getElementById('pdf-dl-cropped');
            const origHtml = dlBtn.innerHTML;
            dlBtn.disabled = true;
            dlBtn.innerHTML = `
              <span class="inline-flex items-center gap-1.5">
                <span class="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
                Cropping PDF...
              </span>
            `;

            try {
              const pdfDoc = await PDFDocument.load(bytes);
              pdfDoc.getPages().forEach((p, idx) => {
                const n = idx + 1;
                if (cropScope === 'current' && n !== activePreviewPage) return;
                if (cropScope === 'odd' && n % 2 === 0) return;
                if (cropScope === 'even' && n % 2 === 1) return;

                const pw = p.getWidth();
                const ph = p.getHeight();
                const cw = Math.max(36, pw - cropLeft - cropRight);
                const ch = Math.max(36, ph - cropTop - cropBottom);
                p.setCropBox(cropLeft, cropBottom, cw, ch);
                p.setMediaBox(cropLeft, cropBottom, cw, ch);
              });

              const outBytes = await pdfDoc.save();
              downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), `cropped-${files[0].name}`);
            } catch (err) {
              console.error('Failed to crop PDF:', err);
              alert('Error cropping PDF: ' + err.message);
            } finally {
              dlBtn.disabled = false;
              dlBtn.innerHTML = origHtml;
            }
          });
          return;
        }

        if (path.includes('organize-pdf')) {
          const bytes = await files[0].arrayBuffer();
          const pdfDocOrig = await PDFDocument.load(bytes);
          const count = pdfDocOrig.getPageCount();
          const origPages = pdfDocOrig.getPages();

          let pdfJsDoc = null;
          try {
            const pdfjs = await loadPdfJs();
            pdfJsDoc = await pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise;
          } catch (e) {
            console.warn('PDF.js preview fallback for organize-pdf:', e);
          }

          let pageItems = Array.from({ length: count }, (_, i) => ({
            uid: 'p_' + Math.random().toString(36).substring(2, 9),
            pageNum: i + 1,
            rot: 0
          }));

          resultsContainer.innerHTML = `
            <div class="space-y-6">
              <!-- Header Bar -->
              <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--rule)]">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-[var(--tint-teal)] text-[var(--accent-deep)]">Organize PDF</span>
                    <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(files[0].name)}</h3>
                  </div>
                  <p class="text-xs text-[var(--muted)] mt-0.5"><span id="pdf-org-page-count">${pageItems.length} pages</span> in output · Reorder, duplicate, rotate, or remove pages</p>
                </div>
                <div class="flex items-center gap-3">
                  <button id="pdf-dl-organized" type="button" class="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-md transition-all active:scale-95">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                    Save Organized PDF
                  </button>
                </div>
              </div>

              <!-- Quick Bulk Actions -->
              <div class="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-[var(--rule)] bg-[var(--card)] text-xs">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-bold text-[var(--ink)]">Actions:</span>
                  <button type="button" id="pdf-org-reverse" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 font-semibold text-[var(--ink)] hover:border-[var(--accent)]">
                    ⇄ Reverse Order
                  </button>
                  <button type="button" id="pdf-org-rot-all" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 font-semibold text-[var(--ink)] hover:border-[var(--accent)]">
                    ↻ Rotate All 90°
                  </button>
                </div>
                <button type="button" id="pdf-org-reset" class="text-xs font-semibold text-[var(--accent-deep)] hover:underline">
                  Reset Original Pages
                </button>
              </div>

              <!-- Page Cards Grid -->
              <div id="pdf-org-grid" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                <!-- Dynamically rendered page cards -->
              </div>
            </div>
          `;

          const orgGrid = document.getElementById('pdf-org-grid');
          const orgCountLbl = document.getElementById('pdf-org-page-count');

          function renderOrganizeGrid() {
            orgGrid.innerHTML = '';
            if (orgCountLbl) orgCountLbl.textContent = `${pageItems.length} page${pageItems.length !== 1 ? 's' : ''}`;

            pageItems.forEach((item, idx) => {
              const card = document.createElement('div');
              card.className = 'rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3 text-center space-y-2 shadow-xs transition-shadow hover:shadow-md';
              card.innerHTML = `
                <div class="flex items-center justify-between text-xs pb-1 border-b border-[var(--rule)]">
                  <span class="font-bold text-[var(--ink)]">Page ${item.pageNum}</span>
                  <span class="px-1.5 py-0.5 rounded bg-[var(--tint-teal)] text-[var(--accent-deep)] text-[10px] font-mono font-bold">#${idx + 1}</span>
                </div>
                <div class="relative w-full aspect-[3/4] rounded-lg border border-slate-200 bg-white overflow-hidden flex items-center justify-center p-2">
                  <canvas id="pdf-org-cv-${item.uid}" class="max-w-full max-h-full transition-transform duration-200 pointer-events-none" style="transform: rotate(${item.rot}deg);"></canvas>
                </div>
                <!-- Card action buttons -->
                <div class="grid grid-cols-4 gap-1 text-xs">
                  <button type="button" data-act="left" data-idx="${idx}" class="pdf-org-btn p-1 rounded border border-[var(--rule)] bg-[var(--bg)] hover:border-[var(--accent)] text-[var(--ink)]" title="Move Left" ${idx === 0 ? 'disabled opacity-30' : ''}>←</button>
                  <button type="button" data-act="right" data-idx="${idx}" class="pdf-org-btn p-1 rounded border border-[var(--rule)] bg-[var(--bg)] hover:border-[var(--accent)] text-[var(--ink)]" title="Move Right" ${idx === pageItems.length - 1 ? 'disabled opacity-30' : ''}>→</button>
                  <button type="button" data-act="rot" data-idx="${idx}" class="pdf-org-btn p-1 rounded border border-[var(--rule)] bg-[var(--bg)] hover:border-[var(--accent)] text-[var(--ink)]" title="Rotate 90°">↻</button>
                  <button type="button" data-act="del" data-idx="${idx}" class="pdf-org-btn p-1 rounded border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 font-bold" title="Delete Page">✕</button>
                </div>
              `;
              orgGrid.appendChild(card);

              // Render page thumbnail
              (async (it) => {
                const cv = document.getElementById(`pdf-org-cv-${it.uid}`);
                if (!cv) return;
                if (pdfJsDoc) {
                  try {
                    const jsPage = await pdfJsDoc.getPage(it.pageNum);
                    const unscaled = jsPage.getViewport({ scale: 1.0 });
                    const scale = 140 / unscaled.width;
                    const viewport = jsPage.getViewport({ scale: Math.max(0.2, Math.min(1.0, scale)) });
                    cv.width = Math.round(viewport.width);
                    cv.height = Math.round(viewport.height);
                    const ctx = cv.getContext('2d');
                    await jsPage.render({ canvasContext: ctx, viewport }).promise;
                    return;
                  } catch (_) {}
                }
                cv.width = 140; cv.height = 190;
                const ctx = cv.getContext('2d');
                ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 140, 190);
                ctx.strokeStyle = '#e2e8f0'; ctx.strokeRect(8, 8, 124, 174);
                ctx.fillStyle = '#64748b'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(`Page ${it.pageNum}`, 70, 95);
              })(item);
            });

            // Attach card button listeners
            orgGrid.querySelectorAll('.pdf-org-btn').forEach(btn => {
              btn.addEventListener('click', () => {
                const act = btn.dataset.act;
                const idx = parseInt(btn.dataset.idx, 10);
                if (act === 'left' && idx > 0) {
                  const temp = pageItems[idx - 1];
                  pageItems[idx - 1] = pageItems[idx];
                  pageItems[idx] = temp;
                  renderOrganizeGrid();
                } else if (act === 'right' && idx < pageItems.length - 1) {
                  const temp = pageItems[idx + 1];
                  pageItems[idx + 1] = pageItems[idx];
                  pageItems[idx] = temp;
                  renderOrganizeGrid();
                } else if (act === 'rot') {
                  pageItems[idx].rot = (pageItems[idx].rot + 90) % 360;
                  const cv = document.getElementById(`pdf-org-cv-${pageItems[idx].uid}`);
                  if (cv) cv.style.transform = `rotate(${pageItems[idx].rot}deg)`;
                } else if (act === 'del') {
                  if (pageItems.length <= 1) {
                    alert('Cannot delete the only page left.');
                    return;
                  }
                  pageItems.splice(idx, 1);
                  renderOrganizeGrid();
                }
              });
            });
          }

          renderOrganizeGrid();

          document.getElementById('pdf-org-reverse').addEventListener('click', () => {
            pageItems.reverse();
            renderOrganizeGrid();
          });
          document.getElementById('pdf-org-rot-all').addEventListener('click', () => {
            pageItems.forEach(it => { it.rot = (it.rot + 90) % 360; });
            renderOrganizeGrid();
          });
          document.getElementById('pdf-org-reset').addEventListener('click', () => {
            pageItems = Array.from({ length: count }, (_, i) => ({
              uid: 'p_' + Math.random().toString(36).substring(2, 9),
              pageNum: i + 1,
              rot: 0
            }));
            renderOrganizeGrid();
          });

          // Download Organized PDF
          document.getElementById('pdf-dl-organized').addEventListener('click', async () => {
            const dlBtn = document.getElementById('pdf-dl-organized');
            const origHtml = dlBtn.innerHTML;
            dlBtn.disabled = true;
            dlBtn.innerHTML = `
              <span class="inline-flex items-center gap-1.5">
                <span class="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
                Saving PDF...
              </span>
            `;

            try {
              const srcDoc = await PDFDocument.load(bytes);
              const outDoc = await PDFDocument.create();
              const indices = pageItems.map(it => it.pageNum - 1);
              const copied = await outDoc.copyPages(srcDoc, indices);

              copied.forEach((p, idx) => {
                const addedRot = pageItems[idx].rot;
                if (addedRot) {
                  p.setRotation(degrees((p.getRotation().angle + addedRot) % 360));
                }
                outDoc.addPage(p);
              });

              const outBytes = await outDoc.save();
              downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), `organized-${files[0].name}`);
            } catch (err) {
              console.error('Failed to organize PDF:', err);
              alert('Error saving organized PDF: ' + err.message);
            } finally {
              dlBtn.disabled = false;
              dlBtn.innerHTML = origHtml;
            }
          });
          return;
        }

        if (path.includes('sign-pdf')) {
          const bytes = await files[0].arrayBuffer();
          const pdfDocOrig = await PDFDocument.load(bytes);
          const count = pdfDocOrig.getPageCount();
          const origPages = pdfDocOrig.getPages();

          let pdfJsDoc = null;
          try {
            const pdfjs = await loadPdfJs();
            pdfJsDoc = await pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise;
          } catch (e) {
            console.warn('PDF.js preview fallback for sign-pdf:', e);
          }

          let activePreviewPage = count; // Default to last page for signature
          let sigMode = 'draw'; // 'draw' | 'type'
          let typedName = 'Alex Morgan';
          let penColor = '#0f296b';
          let strokeWidth = 2.4;
          let includeDate = true;
          let sigScale = 1.0;
          let normX = 0.76;
          let normY = 0.88;
          let hasStrokes = false;
          let currentPosMode = 'preset';
          let currentPreset = 'bottom-right';

          resultsContainer.innerHTML = `
            <div class="space-y-6">
              <!-- Top Header -->
              <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--rule)]">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-[var(--tint-teal)] text-[var(--accent-deep)]">Sign PDF</span>
                    <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(files[0].name)}</h3>
                  </div>
                  <p class="text-xs text-[var(--muted)] mt-0.5">${count} page${count > 1 ? 's' : ''} · Draw or type signature and drag directly onto the signature line</p>
                </div>
                <div class="flex items-center gap-3">
                  <button id="pdf-dl-signed" type="button" class="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-md transition-all active:scale-95">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                    Sign & Download PDF
                  </button>
                </div>
              </div>

              <!-- Main Workspace -->
              <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <!-- Left: Signature Pad & Options (5 cols) -->
                <div class="lg:col-span-5 space-y-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 sm:p-5 shadow-xs">
                  
                  <!-- Target Page Selector -->
                  <div>
                    <label class="block text-xs font-bold text-[var(--ink)] mb-1">Target Document Page</label>
                    <select id="pdf-sig-page-sel" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold text-[var(--ink)]">
                      <option value="${count}" selected>Last Page (Page ${count})</option>
                      <option value="1">First Page (Page 1)</option>
                      ${count > 2 ? Array.from({ length: count - 2 }, (_, i) => `<option value="${i + 2}">Page ${i + 2}</option>`).join('') : ''}
                      <option value="all">Every Page (All ${count} pages)</option>
                    </select>
                  </div>

                  <!-- Draw vs Type Tabs -->
                  <div>
                    <div class="grid grid-cols-2 gap-2 mb-2">
                      <button type="button" id="pdf-sig-tab-draw" class="rounded-lg border border-[var(--rule)] bg-[var(--accent)] text-[var(--accent-ink)] py-2 text-xs font-bold shadow-xs">
                        ✍️ Draw Signature
                      </button>
                      <button type="button" id="pdf-sig-tab-type" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--muted)] py-2 text-xs font-bold shadow-xs hover:border-[var(--accent)]">
                        ⌨️ Type Name
                      </button>
                    </div>

                    <!-- Draw Pad Panel -->
                    <div id="pdf-sig-draw-panel" class="space-y-2">
                      <div class="flex items-center justify-between text-xs">
                        <span class="text-[var(--muted)] font-semibold">Draw inside the box:</span>
                        <button type="button" id="pdf-sig-clear" class="font-bold text-[var(--accent-deep)] hover:underline">Clear Pad</button>
                      </div>
                      <canvas id="pdf-sig-canvas" width="380" height="130" class="w-full rounded-xl border border-slate-300 bg-white cursor-crosshair touch-none shadow-xs"></canvas>
                      <div class="flex items-center justify-between text-xs pt-1">
                        <div class="flex items-center gap-1.5">
                          <span class="text-[var(--muted)] font-semibold">Ink:</span>
                          <button type="button" data-ink="#0f296b" class="pdf-sig-ink-btn h-5 w-5 rounded-full border border-gray-300 bg-[#0f296b] shadow-xs hover:scale-110" title="Navy Blue"></button>
                          <button type="button" data-ink="#111827" class="pdf-sig-ink-btn h-5 w-5 rounded-full border border-gray-300 bg-[#111827] shadow-xs hover:scale-110" title="Black"></button>
                          <button type="button" data-ink="#b91c1c" class="pdf-sig-ink-btn h-5 w-5 rounded-full border border-gray-300 bg-[#b91c1c] shadow-xs hover:scale-110" title="Red"></button>
                        </div>
                        <div class="flex items-center gap-2">
                          <span class="text-[var(--muted)] font-semibold">Size:</span>
                          <input id="pdf-sig-scale" type="range" min="0.6" max="1.6" value="1.0" step="0.1" class="w-20 accent-[var(--accent)] cursor-pointer">
                        </div>
                      </div>
                    </div>

                    <!-- Type Panel -->
                    <div id="pdf-sig-type-panel" class="space-y-2.5 hidden">
                      <div>
                        <label class="block text-xs font-bold text-[var(--ink)] mb-1">Signer Full Name</label>
                        <input id="pdf-sig-name" type="text" value="Alex Morgan" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold text-[var(--ink)]">
                      </div>
                      <div>
                        <label class="block text-xs font-bold text-[var(--ink)] mb-1">Calligraphy Style</label>
                        <select id="pdf-sig-font" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold text-[var(--ink)] font-serif italic text-base">
                          <option value="Dancing Script" style="font-family: 'Dancing Script', cursive;">Dancing Script (Modern Fluid)</option>
                          <option value="Great Vibes" style="font-family: 'Great Vibes', cursive;">Great Vibes (Classic Formal)</option>
                          <option value="Sacramento" style="font-family: 'Sacramento', cursive;">Sacramento (Delicate Cursive)</option>
                          <option value="HelveticaOblique">Helvetica Oblique (Clean Modern)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <!-- Date stamp & Presets -->
                  <div class="pt-2 border-t border-[var(--rule)] space-y-2.5">
                    <label class="flex items-center gap-2 cursor-pointer">
                      <input id="pdf-sig-date-chk" type="checkbox" checked class="rounded border-[var(--rule)] text-[var(--accent)]">
                      <span class="text-xs font-medium text-[var(--ink)]">Include date stamp under signature line</span>
                    </label>
                    <div>
                      <label class="block text-xs font-bold text-[var(--ink)] mb-1.5">Position Presets</label>
                      <div class="grid grid-cols-3 gap-2">
                        <button type="button" data-preset="bottom-right" class="pdf-sig-pos-btn rounded border border-[var(--rule)] bg-[var(--accent)] text-[var(--accent-ink)] py-1.5 text-xs font-bold shadow-xs">Bottom Right</button>
                        <button type="button" data-preset="bottom-center" class="pdf-sig-pos-btn rounded border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] py-1.5 text-xs font-semibold hover:border-[var(--accent)]">Bottom Center</button>
                        <button type="button" data-preset="bottom-left" class="pdf-sig-pos-btn rounded border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] py-1.5 text-xs font-semibold hover:border-[var(--accent)]">Bottom Left</button>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Right: Interactive Document Preview & Draggable Signature (7 cols) -->
                <div class="lg:col-span-7 space-y-3">
                  <div class="flex items-center justify-between text-xs text-[var(--muted)] px-1">
                    <span class="font-bold text-[var(--ink)]">Live Document Preview (<span id="pdf-sig-page-lbl">Page ${count} of ${count}</span>)</span>
                    <span class="inline-flex items-center gap-1 text-[var(--accent-deep)] font-semibold">
                      <span>👆 Click or drag signature badge to place</span>
                    </span>
                  </div>

                  <!-- Viewport Stage -->
                  <div class="rounded-2xl border border-[var(--rule)] bg-[var(--bg)] p-4 sm:p-6 flex items-center justify-center">
                    <div id="pdf-sig-stage" class="relative mx-auto rounded-lg shadow-xl border border-slate-300 bg-white overflow-hidden select-none touch-none cursor-crosshair max-w-full">
                      <canvas id="pdf-sig-doc-canvas" class="block w-full h-auto pointer-events-none"></canvas>

                      <!-- Floating Draggable Signature Badge -->
                      <div id="pdf-sig-badge" class="absolute z-20 cursor-move inline-flex flex-col items-center justify-center rounded px-3 py-1.5 border border-dashed border-teal-500 bg-white/95 shadow-md backdrop-blur-xs select-none transition-[box-shadow,transform]" style="left: 76%; top: 88%; transform: translate(-50%, -50%);">
                        <div id="pdf-sig-preview-content" class="min-w-[130px] flex flex-col items-center pointer-events-none">
                          <span id="pdf-sig-preview-text" class="text-lg font-serif italic text-[#0f296b]">Alex Morgan</span>
                        </div>
                        <div class="w-full border-t border-slate-400 mt-1 pointer-events-none"></div>
                        <span id="pdf-sig-preview-date" class="text-[9px] text-slate-500 font-mono mt-0.5 pointer-events-none">Signed · ${new Date().toISOString().slice(0, 10)}</span>
                      </div>
                    </div>
                  </div>

                  <div class="flex items-center justify-between px-2 text-xs text-[var(--muted)]">
                    <span>Placement: <strong id="pdf-sig-mode-indicator" class="text-[var(--ink)]">Preset (Bottom Right)</strong></span>
                    <button type="button" id="pdf-sig-reset-pos" class="font-semibold text-[var(--accent-deep)] hover:underline">
                      Reset Position
                    </button>
                  </div>
                </div>
              </div>
            </div>
          `;

          const sigStage = document.getElementById('pdf-sig-stage');
          const sigDocCanvas = document.getElementById('pdf-sig-doc-canvas');
          const sigBadge = document.getElementById('pdf-sig-badge');
          const sigPad = document.getElementById('pdf-sig-canvas');
          const sctx = sigPad.getContext('2d');
          const sigPreviewContent = document.getElementById('pdf-sig-preview-content');
          const sigPreviewDate = document.getElementById('pdf-sig-preview-date');
          const sigModeIndicator = document.getElementById('pdf-sig-mode-indicator');
          const sigPageLbl = document.getElementById('pdf-sig-page-lbl');
          const sigPresetBtns = resultsContainer.querySelectorAll('.pdf-sig-pos-btn');

          sctx.strokeStyle = penColor;
          sctx.lineWidth = strokeWidth;
          sctx.lineCap = 'round';
          sctx.lineJoin = 'round';

          function updateSignatureBadgeUI() {
            if (!sigBadge) return;

            if (currentPosMode === 'preset') {
              if (currentPreset === 'bottom-right') { normX = 0.76; normY = 0.88; }
              else if (currentPreset === 'bottom-center') { normX = 0.50; normY = 0.88; }
              else if (currentPreset === 'bottom-left') { normX = 0.24; normY = 0.88; }
              if (sigModeIndicator) sigModeIndicator.textContent = `Preset (${currentPreset})`;
            } else {
              if (sigModeIndicator) sigModeIndicator.textContent = `Custom Drag (${Math.round(normX * 100)}%, ${Math.round(normY * 100)}%)`;
            }

            sigBadge.style.left = `${normX * 100}%`;
            sigBadge.style.top = `${normY * 100}%`;
            sigBadge.style.transform = `translate(-50%, -50%) scale(${sigScale})`;

            if (sigPreviewDate) {
              sigPreviewDate.style.display = includeDate ? 'block' : 'none';
              sigPreviewDate.textContent = `Signed ${typedName} · ${new Date().toISOString().slice(0, 10)}`;
            }

            if (sigMode === 'draw' && hasStrokes) {
              sigPreviewContent.innerHTML = `<img src="${sigPad.toDataURL('image/png')}" class="h-10 w-auto object-contain pointer-events-none">`;
            } else {
              sigPreviewContent.innerHTML = `<span class="text-lg font-serif italic" style="color: ${penColor}; font-family: ${document.getElementById('pdf-sig-font')?.value || 'serif'}">${escapeHtml(typedName)}</span>`;
            }

            if (sigPageLbl) sigPageLbl.textContent = `Page ${activePreviewPage} of ${count}`;
          }

          async function renderSignDocPreview(pageIdx) {
            if (!sigDocCanvas || !sigStage) return;
            const pOrig = origPages[Math.min(pageIdx - 1, origPages.length - 1)];
            const pw = pOrig ? pOrig.getWidth() : 595.28;
            const ph = pOrig ? pOrig.getHeight() : 841.89;

            let rendered = false;
            if (pdfJsDoc) {
              try {
                const jsPage = await pdfJsDoc.getPage(pageIdx);
                const unscaled = jsPage.getViewport({ scale: 1.0 });
                const parentW = sigStage.parentElement ? sigStage.parentElement.clientWidth : 500;
                const targetW = Math.min(520, Math.max(300, parentW - 48));
                const scale = targetW / unscaled.width;
                const viewport = jsPage.getViewport({ scale: Math.max(0.4, Math.min(2.5, scale)) });
                sigDocCanvas.width = Math.round(viewport.width);
                sigDocCanvas.height = Math.round(viewport.height);
                const ctx = sigDocCanvas.getContext('2d');
                await jsPage.render({ canvasContext: ctx, viewport }).promise;
                rendered = true;
              } catch (_) {}
            }

            if (!rendered) {
              const parentW = sigStage.parentElement ? sigStage.parentElement.clientWidth : 500;
              const targetW = Math.min(520, Math.max(300, parentW - 48));
              const ratio = ph / pw;
              sigDocCanvas.width = targetW;
              sigDocCanvas.height = Math.round(targetW * ratio);
              const ctx = sigDocCanvas.getContext('2d');
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, sigDocCanvas.width, sigDocCanvas.height);
              ctx.strokeStyle = '#e2e8f0';
              ctx.strokeRect(16, 16, sigDocCanvas.width - 32, sigDocCanvas.height - 32);
              ctx.fillStyle = '#0f172a';
              ctx.font = 'bold 15px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(`${files[0].name}`, sigDocCanvas.width / 2, sigDocCanvas.height / 2 - 12);
              ctx.fillStyle = '#64748b';
              ctx.font = '12px sans-serif';
              ctx.fillText(`Page ${pageIdx} of ${count}`, sigDocCanvas.width / 2, sigDocCanvas.height / 2 + 14);
            }
            updateSignatureBadgeUI();
          }

          // Drawing Pad Logic
          let isDrawing = false;
          const getCanvasPoint = (e) => {
            const r = sigPad.getBoundingClientRect();
            const cx = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
            const cy = (e.touches ? e.touches[0].clientY : e.clientY) - r.top;
            return [cx * (sigPad.width / (r.width || 380)), cy * (sigPad.height / (r.height || 130))];
          };

          sigPad.addEventListener('pointerdown', (e) => {
            isDrawing = true; hasStrokes = true;
            const [x, y] = getCanvasPoint(e);
            sctx.beginPath(); sctx.moveTo(x, y);
          });
          sigPad.addEventListener('pointermove', (e) => {
            if (!isDrawing) return;
            const [x, y] = getCanvasPoint(e);
            sctx.lineTo(x, y); sctx.stroke();
            updateSignatureBadgeUI();
          });
          window.addEventListener('pointerup', () => { isDrawing = false; });

          document.getElementById('pdf-sig-clear').addEventListener('click', () => {
            sctx.clearRect(0, 0, sigPad.width, sigPad.height);
            hasStrokes = false;
            updateSignatureBadgeUI();
          });

          // Tabs
          const tabDraw = document.getElementById('pdf-sig-tab-draw');
          const tabType = document.getElementById('pdf-sig-tab-type');
          const drawPanel = document.getElementById('pdf-sig-draw-panel');
          const typePanel = document.getElementById('pdf-sig-type-panel');

          if (tabDraw) tabDraw.addEventListener('click', () => {
            sigMode = 'draw';
            tabDraw.classList.add('bg-[var(--accent)]', 'text-[var(--accent-ink)]');
            tabDraw.classList.remove('bg-[var(--bg)]', 'text-[var(--muted)]');
            tabType.classList.remove('bg-[var(--accent)]', 'text-[var(--accent-ink)]');
            tabType.classList.add('bg-[var(--bg)]', 'text-[var(--muted)]');
            drawPanel.classList.remove('hidden');
            typePanel.classList.add('hidden');
            updateSignatureBadgeUI();
          });
          if (tabType) tabType.addEventListener('click', () => {
            sigMode = 'type';
            tabType.classList.add('bg-[var(--accent)]', 'text-[var(--accent-ink)]');
            tabType.classList.remove('bg-[var(--bg)]', 'text-[var(--muted)]');
            tabDraw.classList.remove('bg-[var(--accent)]', 'text-[var(--accent-ink)]');
            tabDraw.classList.add('bg-[var(--bg)]', 'text-[var(--muted)]');
            typePanel.classList.remove('hidden');
            drawPanel.classList.add('hidden');
            updateSignatureBadgeUI();
          });

          const nameInp = document.getElementById('pdf-sig-name');
          if (nameInp) nameInp.addEventListener('input', (e) => { typedName = e.target.value.trim() || 'Alex Morgan'; updateSignatureBadgeUI(); });

          const fontSel = document.getElementById('pdf-sig-font');
          if (fontSel) fontSel.addEventListener('change', () => { updateSignatureBadgeUI(); });

          const scaleRng = document.getElementById('pdf-sig-scale');
          if (scaleRng) scaleRng.addEventListener('input', (e) => { sigScale = parseFloat(e.target.value); updateSignatureBadgeUI(); });

          const dateChk = document.getElementById('pdf-sig-date-chk');
          if (dateChk) dateChk.addEventListener('change', (e) => { includeDate = e.target.checked; updateSignatureBadgeUI(); });

          resultsContainer.querySelectorAll('.pdf-sig-ink-btn').forEach(btn => {
            btn.addEventListener('click', () => {
              penColor = btn.dataset.ink;
              sctx.strokeStyle = penColor;
              updateSignatureBadgeUI();
            });
          });

          const pageSel = document.getElementById('pdf-sig-page-sel');
          if (pageSel) pageSel.addEventListener('change', async (e) => {
            const v = e.target.value;
            activePreviewPage = v === 'all' ? count : parseInt(v, 10);
            await renderSignDocPreview(activePreviewPage);
          });

          sigPresetBtns.forEach(btn => {
            btn.addEventListener('click', () => {
              currentPosMode = 'preset';
              currentPreset = btn.dataset.preset;
              sigPresetBtns.forEach(b => {
                b.classList.remove('bg-[var(--accent)]', 'text-[var(--accent-ink)]', 'font-bold');
                b.classList.add('bg-[var(--bg)]', 'text-[var(--ink)]', 'font-semibold');
              });
              btn.classList.add('bg-[var(--accent)]', 'text-[var(--accent-ink)]', 'font-bold');
              btn.classList.remove('bg-[var(--bg)]', 'text-[var(--ink)]', 'font-semibold');
              updateSignatureBadgeUI();
            });
          });

          const resetSigBtn = document.getElementById('pdf-sig-reset-pos');
          if (resetSigBtn) resetSigBtn.addEventListener('click', () => {
            currentPosMode = 'preset';
            currentPreset = 'bottom-right';
            sigPresetBtns.forEach(b => {
              const isDefault = b.dataset.preset === 'bottom-right';
              b.classList.toggle('bg-[var(--accent)]', isDefault);
              b.classList.toggle('text-[var(--accent-ink)]', isDefault);
              b.classList.toggle('font-bold', isDefault);
              b.classList.toggle('bg-[var(--bg)]', !isDefault);
              b.classList.toggle('text-[var(--ink)]', !isDefault);
              b.classList.toggle('font-semibold', !isDefault);
            });
            updateSignatureBadgeUI();
          });

          // Drag & Touch Signature Placement
          let isSigDragging = false;

          function applySigPointerCoord(clientX, clientY) {
            const rect = sigStage.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            let x = (clientX - rect.left) / rect.width;
            let y = (clientY - rect.top) / rect.height;
            x = Math.max(0.12, Math.min(0.88, x));
            y = Math.max(0.08, Math.min(0.92, y));

            normX = x;
            normY = y;
            currentPosMode = 'custom';
            sigPresetBtns.forEach(b => {
              b.classList.remove('bg-[var(--accent)]', 'text-[var(--accent-ink)]', 'font-bold');
              b.classList.add('bg-[var(--bg)]', 'text-[var(--ink)]', 'font-semibold');
            });
            updateSignatureBadgeUI();
          }

          function startSigDrag(e) {
            e.stopPropagation();
            isSigDragging = true;
            if (sigBadge && sigBadge.setPointerCapture && e.pointerId) {
              try { sigBadge.setPointerCapture(e.pointerId); } catch (_) {}
            }
            if (sigBadge) sigBadge.classList.add('ring-2', 'ring-teal-500', 'shadow-xl');
          }

          function moveSigDrag(e) {
            if (!isSigDragging) return;
            applySigPointerCoord(e.clientX, e.clientY);
          }

          function finishSigDrag(e) {
            if (isSigDragging) {
              isSigDragging = false;
              if (sigBadge) {
                sigBadge.classList.remove('ring-2', 'ring-teal-500', 'shadow-xl');
                if (sigBadge.releasePointerCapture && e.pointerId) {
                  try { sigBadge.releasePointerCapture(e.pointerId); } catch (_) {}
                }
              }
            }
          }

          if (sigBadge) {
            sigBadge.addEventListener('pointerdown', startSigDrag);
            sigBadge.addEventListener('mousedown', startSigDrag);
            window.addEventListener('pointermove', moveSigDrag);
            window.addEventListener('mousemove', moveSigDrag);
            window.addEventListener('pointerup', finishSigDrag);
            window.addEventListener('mouseup', finishSigDrag);
            window.addEventListener('pointercancel', finishSigDrag);
          }

          if (sigStage) {
            const onStageSigTap = (e) => {
              if (e.target === sigBadge || sigBadge.contains(e.target)) return;
              applySigPointerCoord(e.clientX, e.clientY);
            };
            sigStage.addEventListener('pointerdown', onStageSigTap);
            sigStage.addEventListener('mousedown', onStageSigTap);
          }

          // Sign & Download Handler
          document.getElementById('pdf-dl-signed').addEventListener('click', async () => {
            const dlBtn = document.getElementById('pdf-dl-signed');
            const origHtml = dlBtn.innerHTML;
            dlBtn.disabled = true;
            dlBtn.innerHTML = `
              <span class="inline-flex items-center gap-1.5">
                <span class="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
                Signing PDF...
              </span>
            `;

            try {
              const pdfDoc = await PDFDocument.load(bytes);
              const fontOblique = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
              const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);
              const targetScope = pageSel ? pageSel.value : 'last';

              let pngImg = null;
              if (sigMode === 'draw' && hasStrokes) {
                const dataUrl = sigPad.toDataURL('image/png');
                const b64 = dataUrl.split(',')[1] || '';
                if (b64.length > 80) pngImg = await pdfDoc.embedPng(Uint8Array.from(atob(b64), c => c.charCodeAt(0)));
              }

              const pages = pdfDoc.getPages();
              let targets = [pages[pages.length - 1]];
              if (targetScope === 'all') targets = pages;
              else if (targetScope === '1') targets = [pages[0]];
              else if (parseInt(targetScope, 10)) targets = [pages[parseInt(targetScope, 10) - 1]];

              targets.forEach(p => {
                const pw = p.getWidth();
                const ph = p.getHeight();
                const sigW = Math.round(145 * sigScale);
                const sigH = Math.round(50 * sigScale);

                let x = Math.max(20, Math.min(pw - sigW - 20, pw * normX - sigW / 2));
                let y = Math.max(20, Math.min(ph - sigH - 30, ph * (1.0 - normY) - sigH / 2));

                if (currentPosMode === 'preset') {
                  if (currentPreset === 'bottom-right') { x = pw - sigW - 36; y = 36; }
                  else if (currentPreset === 'bottom-center') { x = (pw - sigW) / 2; y = 36; }
                  else if (currentPreset === 'bottom-left') { x = 36; y = 36; }
                }

                if (pngImg) {
                  p.drawImage(pngImg, { x, y: y + 14, width: sigW, height: sigH });
                } else {
                  p.drawText(typedName, { x: x + 8, y: y + 20, size: Math.round(18 * sigScale), font: fontOblique, color: rgb(0.06, 0.16, 0.42) });
                }

                // Signature baseline rule
                p.drawLine({
                  start: { x, y: y + 12 },
                  end: { x: x + sigW, y: y + 12 },
                  thickness: 0.75,
                  color: rgb(0.4, 0.4, 0.4)
                });

                // Date stamp
                if (includeDate) {
                  p.drawText(`Signed ${typedName} · ${new Date().toISOString().slice(0, 10)}`, {
                    x,
                    y: y + 2,
                    size: 7.5,
                    font: fontReg,
                    color: rgb(0.35, 0.35, 0.35)
                  });
                }
              });

              const outBytes = await pdfDoc.save();
              downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), `signed-${files[0].name}`);
            } catch (err) {
              console.error('Failed to sign PDF:', err);
              alert('Error signing PDF: ' + err.message);
            } finally {
              dlBtn.disabled = false;
              dlBtn.innerHTML = origHtml;
            }
          });

          // Initial Render
          await renderSignDocPreview(activePreviewPage);
          return;
        }

        if (path.includes('pdf-to-text')) {
          const bytes = await files[0].arrayBuffer();
          const pdf = await PDFDocument.load(bytes);
          const count = pdf.getPageCount();
          const fileBase = files[0].name.replace(/\.pdf$/i, '') || 'extracted';

          let pdfJsDoc = null;
          try {
            const pdfjs = await loadPdfJs();
            pdfJsDoc = await pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise;
          } catch (err) {
            console.error('PDF.js init error in pdf-to-text:', err);
          }

          function reconstructPageLines(textContent) {
            const items = (textContent && textContent.items) || [];
            if (!items.length) return '';
            const tokens = [];
            for (const it of items) {
              const s = typeof it.str === 'string' ? it.str : '';
              const x = Array.isArray(it.transform) ? it.transform[4] : 0;
              const y = Array.isArray(it.transform) ? it.transform[5] : 0;
              const h = Array.isArray(it.transform) ? Math.abs(it.transform[3]) || Math.abs(it.transform[0]) || 10 : 10;
              if (!s && !it.hasEOL) continue;
              tokens.push({ str: s, x, y, h, w: it.width || 0, eol: Boolean(it.hasEOL) });
            }
            if (!tokens.length) return '';
            // Group into visual lines by baseline Y tolerance
            const lines = [];
            for (const tk of tokens) {
              let line = lines.find((ln) => Math.abs(ln.y - tk.y) <= Math.max(3, tk.h * 0.45));
              if (!line) {
                line = { y: tk.y, h: tk.h, items: [] };
                lines.push(line);
              }
              line.items.push(tk);
            }
            lines.sort((a, b) => b.y - a.y);
            const outLines = [];
            let prevY = null;
            for (const ln of lines) {
              ln.items.sort((a, b) => a.x - b.x);
              let row = '';
              let lastEnd = null;
              for (const it of ln.items) {
                if (lastEnd !== null && it.x - lastEnd > Math.max(2.5, ln.h * 0.22) && !row.endsWith(' ') && !it.str.startsWith(' ')) {
                  row += ' ';
                }
                row += it.str;
                lastEnd = it.x + it.w;
              }
              const cleaned = row.replace(/[ \t]+$/g, '');
              if (cleaned.trim()) {
                if (prevY !== null && prevY - ln.y > ln.h * 1.9) {
                  outLines.push('');
                }
                outLines.push(cleaned);
                prevY = ln.y;
              }
            }
            return outLines.join('\n').trim();
          }

          async function extractTextViaPdfJs(includeMarkers, includeMeta) {
            const pageTexts = [];
            if (includeMeta) {
              const metaParts = [];
              const title = pdf.getTitle();
              const author = pdf.getAuthor();
              if (title) metaParts.push(`Title: ${title}`);
              if (author) metaParts.push(`Author: ${author}`);
              if (metaParts.length) pageTexts.push(metaParts.join('\n'));
            }
            let totalChars = 0;
            if (pdfJsDoc) {
              for (let p = 1; p <= pdfJsDoc.numPages; p++) {
                const pg = await pdfJsDoc.getPage(p);
                const tc = await pg.getTextContent();
                const body = reconstructPageLines(tc);
                totalChars += body.length;
                if (body) {
                  pageTexts.push(includeMarkers ? `--- Page ${p} of ${pdfJsDoc.numPages} ---\n${body}` : body);
                } else if (includeMarkers) {
                  pageTexts.push(`--- Page ${p} of ${pdfJsDoc.numPages} ---\n[No embedded text found on this page — scanned image?]`);
                }
              }
            }
            return { text: pageTexts.join('\n\n').trim(), totalChars };
          }

          async function ensureHivlyAi() {
            if (window.HivlyAI) return window.HivlyAI;
            await new Promise((resolve, reject) => {
              const s = document.createElement('script');
              s.src = '/js/vendor/hivly-ai.js';
              s.onload = resolve;
              s.onerror = reject;
              document.head.appendChild(s);
            });
            return window.HivlyAI;
          }

          let lastOcrPages = null;
          let isScannedPdf = false;

          resultsContainer.innerHTML = `
            <div class="space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--rule)]">
                <div>
                  <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(files[0].name)} (${count} pages)</h3>
                  <p id="pdf-txt-stat" class="text-xs text-[var(--muted)]">Reading PDF text layer locally...</p>
                </div>
                <div class="flex flex-wrap gap-2">
                  <button id="pdf-txt-ocr" type="button" class="rounded-lg border border-[var(--accent)] bg-[var(--tint-amber)] px-3.5 py-2 text-xs font-bold text-[var(--ink)] hover:opacity-90">Run Local OCR (Scanned PDF)</button>
                  <button id="pdf-txt-spdf" type="button" class="hidden rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3.5 py-2 text-xs font-bold text-[var(--ink)]">Save Searchable PDF</button>
                  <button id="pdf-txt-copy" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-4 py-2 text-xs font-bold text-[var(--ink)]">Copy Text</button>
                  <button id="pdf-txt-dl" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Download .TXT</button>
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-4 text-xs text-[var(--muted)]">
                <label class="inline-flex items-center gap-1.5 cursor-pointer font-medium text-[var(--ink)]">
                  <input id="pdf-txt-markers" type="checkbox" checked class="accent-[var(--accent)]" />
                  Include page-break markers
                </label>
                <label class="inline-flex items-center gap-1.5 cursor-pointer font-medium text-[var(--ink)]">
                  <input id="pdf-txt-meta" type="checkbox" class="accent-[var(--accent)]" />
                  Include PDF Title / Author metadata
                </label>
                <label class="inline-flex items-center gap-1.5">
                  <span>OCR Language:</span>
                  <select id="pdf-txt-lang" class="rounded border border-[var(--rule)] bg-[var(--bg)] px-2 py-1 text-xs text-[var(--ink)]">
                    <option value="eng" selected>English (Offline Instant)</option>
                    <option value="spa">Spanish</option>
                    <option value="fra">French</option>
                    <option value="deu">German</option>
                    <option value="hin">Hindi</option>
                  </select>
                </label>
              </div>
              <textarea id="pdf-txt-out" rows="13" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5 text-xs font-mono text-[var(--ink)] leading-relaxed"></textarea>
            </div>
          `;

          const ta = document.getElementById('pdf-txt-out');
          const statEl = document.getElementById('pdf-txt-stat');
          const markersCb = document.getElementById('pdf-txt-markers');
          const metaCb = document.getElementById('pdf-txt-meta');
          const ocrBtn = document.getElementById('pdf-txt-ocr');
          const spdfBtn = document.getElementById('pdf-txt-spdf');
          const langSel = document.getElementById('pdf-txt-lang');

          async function refreshNativeExtraction() {
            const { text, totalChars } = await extractTextViaPdfJs(markersCb.checked, metaCb.checked);
            isScannedPdf = totalChars < 10;
            if (!text || isScannedPdf) {
              ta.value = text || `[${files[0].name} — ${count} page(s) appear to be scanned images with no selectable text layer. Click "Run Local OCR (Scanned PDF)" above to extract text locally with Tesseract.js.]`;
              statEl.textContent = `0 embedded characters found across ${count} page(s) — click "Run Local OCR" to scan image pages`;
            } else {
              ta.value = text;
              const wc = text.split(/\s+/).filter(Boolean).length;
              statEl.textContent = `${wc.toLocaleString()} words · ${text.length.toLocaleString()} chars extracted locally across ${count} page(s)`;
            }
          }

          markersCb.onchange = () => { if (!lastOcrPages) refreshNativeExtraction(); };
          metaCb.onchange = () => { if (!lastOcrPages) refreshNativeExtraction(); };

          ocrBtn.onclick = async () => {
            if (!pdfJsDoc) {
              alert('PDF rendering engine is unavailable for this file.');
              return;
            }
            const origLabel = ocrBtn.textContent;
            ocrBtn.disabled = true;
            try {
              const ai = await ensureHivlyAi();
              const lang = langSel.value || 'eng';
              const ocrBlocks = [];
              const searchablePages = [];
              for (let p = 1; p <= pdfJsDoc.numPages; p++) {
                statEl.textContent = `Running local OCR on page ${p}/${pdfJsDoc.numPages}...`;
                ocrBtn.textContent = `OCR Page ${p}/${pdfJsDoc.numPages}...`;
                const pg = await pdfJsDoc.getPage(p);
                const vp = pg.getViewport({ scale: 2.5 });
                const cv = document.createElement('canvas');
                cv.width = Math.max(1, Math.floor(vp.width));
                cv.height = Math.max(1, Math.floor(vp.height));
                const pctx = cv.getContext('2d');
                pctx.fillStyle = '#ffffff';
                pctx.fillRect(0, 0, cv.width, cv.height);
                await pg.render({ canvasContext: pctx, viewport: vp }).promise;
                const ocr = await ai.recognizeCanvasOcr(cv, {
                  lang,
                  onProgress: (m) => {
                    if (m && m.status === 'recognizing text' && typeof m.progress === 'number') {
                      statEl.textContent = `OCR page ${p}/${pdfJsDoc.numPages}: ${Math.round(m.progress * 100)}% (local)`;
                    }
                  }
                });
                searchablePages.push({ canvas: cv, ocr });
                const txt = ocr.text || '[No readable text detected]';
                ocrBlocks.push(markersCb.checked ? `--- Page ${p} of ${pdfJsDoc.numPages} (OCR ${ocr.confidence}%) ---\n${txt}` : txt);
                ta.value = ocrBlocks.join('\n\n');
              }
              lastOcrPages = searchablePages;
              spdfBtn.classList.remove('hidden');
              const wc = ta.value.split(/\s+/).filter(Boolean).length;
              statEl.textContent = `OCR complete: ${wc.toLocaleString()} words extracted across ${pdfJsDoc.numPages} page(s)`;
            } catch (err) {
              console.error('PDF OCR failed:', err);
              statEl.textContent = 'OCR error: ' + (err && err.message ? err.message : String(err));
            } finally {
              ocrBtn.disabled = false;
              ocrBtn.textContent = origLabel;
            }
          };

          spdfBtn.onclick = async () => {
            if (!lastOcrPages || !window.HivlyAI) return;
            spdfBtn.disabled = true;
            spdfBtn.textContent = 'Building Searchable PDF...';
            try {
              const outBytes = await window.HivlyAI.buildSearchablePdf(lastOcrPages, PDFLib);
              downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), `${fileBase}-searchable.pdf`);
            } catch (err) {
              alert('Searchable PDF export failed: ' + err.message);
            } finally {
              spdfBtn.disabled = false;
              spdfBtn.textContent = 'Save Searchable PDF';
            }
          };

          document.getElementById('pdf-txt-copy').onclick = (e) => copyText(ta.value, e.currentTarget);
          document.getElementById('pdf-txt-dl').onclick = () => downloadFile(ta.value, fileBase + '.txt', 'text/plain');
          await refreshNativeExtraction();
          return;
        }

        if (path.includes('pdf-image-extractor')) {
          resultsContainer.innerHTML = `
            <div class="space-y-5 text-left">
              <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-3">
                <div>
                  <h2 class="text-sm font-bold text-[var(--ink)]">PDF Page &amp; Image Extractor</h2>
                  <p id="pie-status" class="text-xs text-[var(--muted)]">Loading ${escapeHtml(files[0].name)} pages...</p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  <button id="pie-all" type="button" class="rounded-lg border border-[var(--rule)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--bg)]">Select All</button>
                  <button id="pie-none" type="button" class="rounded-lg border border-[var(--rule)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--bg)]">Deselect All</button>
                </div>
              </div>
              <div class="flex flex-wrap items-end gap-3">
                <label class="flex-1 min-w-[220px] text-xs font-semibold text-[var(--muted)] block">
                  Page Range (e.g. <code>3, 4, 5, 10</code> or <code>3-5, 10</code>):
                  <input id="pie-range" type="text" placeholder="e.g. 1, 3-5, 10" class="mt-1 w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-xs font-mono outline-none focus:border-[var(--accent)]" />
                </label>
                <button id="pie-apply-range" type="button" class="rounded-lg border border-[var(--rule)] px-3 py-2 text-xs font-semibold hover:bg-[var(--bg)]">Apply Range</button>
                <button id="pie-dl-imgs" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 disabled:opacity-40" disabled>Download Selected Images</button>
                <button id="pie-to-pdf" type="button" class="rounded-lg border border-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent)] hover:bg-[var(--accent)]/10 disabled:opacity-40" disabled>Convert Selected to PDF</button>
              </div>
              <div id="pie-grid" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 max-h-[540px] overflow-y-auto p-1"></div>
            </div>
          `;

          const statusEl = resultsContainer.querySelector('#pie-status');
          const gridEl = resultsContainer.querySelector('#pie-grid');
          const rangeInp = resultsContainer.querySelector('#pie-range');
          const dlImgsBtn = resultsContainer.querySelector('#pie-dl-imgs');
          const toPdfBtn = resultsContainer.querySelector('#pie-to-pdf');
          let pdfDoc = null;
          const pagesState = [];

          const updateButtons = () => {
            const count = pagesState.filter(x => x.selected).length;
            dlImgsBtn.disabled = count === 0;
            toPdfBtn.disabled = count === 0;
            dlImgsBtn.textContent = count > 1 ? `Download ${count} Pages (ZIP)` : 'Download Selected Image';
            toPdfBtn.textContent = count > 0 ? `Convert ${count} Page${count > 1 ? 's' : ''} to PDF` : 'Convert Selected to PDF';
          };

          const parseRange = (str, maxPage) => {
            const set = new Set();
            String(str || '').split(',').map(s => s.trim()).filter(Boolean).forEach(part => {
              const m = part.match(/^(\d+)\s*-\s*(\d+)$/);
              if (m) {
                const a = Math.max(1, parseInt(m[1], 10));
                const b = Math.min(maxPage, parseInt(m[2], 10));
                for (let i = Math.min(a, b); i <= Math.max(a, b); i++) set.add(i);
              } else if (/^\d+$/.test(part)) {
                const n = parseInt(part, 10);
                if (n >= 1 && n <= maxPage) set.add(n);
              }
            });
            return set;
          };

          const syncRangeInput = () => {
            const nums = pagesState.filter(x => x.selected).map(x => x.page);
            rangeInp.value = nums.join(', ');
          };

          const renderGrid = () => {
            gridEl.innerHTML = '';
            pagesState.forEach((item) => {
              const card = document.createElement('label');
              card.dataset.page = String(item.page);
              card.className = `flex flex-col gap-2 rounded-xl border p-2.5 cursor-pointer transition-colors ${item.selected ? 'border-[var(--accent)] bg-[var(--accent)]/10' : 'border-[var(--rule)] bg-[var(--bg)] hover:border-[var(--accent)]/60'}`;
              card.innerHTML = `
                <div class="flex items-center justify-between text-xs">
                  <span class="inline-flex items-center gap-1.5 font-semibold">
                    <input type="checkbox" ${item.selected ? 'checked' : ''} class="pie-cb rounded" />
                    Page ${item.page}
                  </span>
                </div>
                <div class="pie-thumb-wrap flex items-center justify-center rounded-lg bg-black/20 p-1.5 h-40 overflow-hidden">
                  ${item.thumbUrl
                    ? `<img src="${item.thumbUrl}" alt="Page ${item.page}" class="max-h-full max-w-full object-contain rounded" />`
                    : `<span class="text-[11px] text-[var(--muted)]">Rendering p.${item.page}...</span>`}
                </div>
              `;
              const cb = card.querySelector('.pie-cb');
              cb.onchange = () => {
                item.selected = cb.checked;
                card.className = `flex flex-col gap-2 rounded-xl border p-2.5 cursor-pointer transition-colors ${item.selected ? 'border-[var(--accent)] bg-[var(--accent)]/10' : 'border-[var(--rule)] bg-[var(--bg)] hover:border-[var(--accent)]/60'}`;
                syncRangeInput();
                updateButtons();
              };
              gridEl.appendChild(card);
            });
            updateButtons();
          };

          try {
            statusEl.textContent = `Opening ${escapeHtml(files[0].name)}...`;
            const pdfjs = await loadPdfJs();
            const rawBytes = new Uint8Array(await files[0].arrayBuffer());
            pdfDoc = await pdfjs.getDocument({ data: rawBytes }).promise;
            for (let p = 1; p <= pdfDoc.numPages; p++) {
              pagesState.push({ page: p, thumbUrl: '', selected: false });
            }
            statusEl.textContent = `Opened ${pdfDoc.numPages} page${pdfDoc.numPages === 1 ? '' : 's'} — enter a range or pick pages below while previews render...`;
            renderGrid();

            for (let p = 1; p <= pdfDoc.numPages; p++) {
              try {
                const pg = await pdfDoc.getPage(p);
                const baseVp = pg.getViewport({ scale: 1 });
                const scale = Math.min(0.4, 240 / Math.max(1, baseVp.width));
                const vp = pg.getViewport({ scale });
                const cv = document.createElement('canvas');
                cv.width = Math.max(1, Math.floor(vp.width));
                cv.height = Math.max(1, Math.floor(vp.height));
                const ctx = cv.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, cv.width, cv.height);
                await pg.render({ canvasContext: ctx, viewport: vp }).promise;
                const url = cv.toDataURL('image/jpeg', 0.72);
                pagesState[p - 1].thumbUrl = url;
                const wrap = gridEl.querySelector(`label[data-page="${p}"] .pie-thumb-wrap`);
                if (wrap) wrap.innerHTML = `<img src="${url}" alt="Page ${p}" class="max-h-full max-w-full object-contain rounded" />`;
              } catch (_) {
                const wrap = gridEl.querySelector(`label[data-page="${p}"] .pie-thumb-wrap`);
                if (wrap) wrap.innerHTML = `<span class="text-[11px] text-[var(--muted)]">Page ${p} ready</span>`;
              }
              if (p === pdfDoc.numPages) {
                statusEl.textContent = `Loaded ${pdfDoc.numPages} page${pdfDoc.numPages === 1 ? '' : 's'}. Click pages or enter a range (e.g. 3, 4, 5, 10) to extract.`;
              } else if (p % 3 === 0 || p === 1) {
                statusEl.textContent = `Rendering previews ${p}/${pdfDoc.numPages}... (you can select pages or apply a range now)`;
              }
            }
          } catch (err) {
            statusEl.textContent = `Failed to load PDF: ${err && err.message ? err.message : err}`;
          }

          resultsContainer.querySelector('#pie-all').onclick = () => { pagesState.forEach(x => { x.selected = true; }); syncRangeInput(); renderGrid(); };
          resultsContainer.querySelector('#pie-none').onclick = () => { pagesState.forEach(x => { x.selected = false; }); syncRangeInput(); renderGrid(); };
          resultsContainer.querySelector('#pie-apply-range').onclick = () => {
            const set = parseRange(rangeInp.value, pagesState.length);
            pagesState.forEach(x => { x.selected = set.has(x.page); });
            renderGrid();
          };

          dlImgsBtn.onclick = async () => {
            const picks = pagesState.filter(x => x.selected);
            if (!picks.length || !pdfDoc) return;
            dlImgsBtn.disabled = true;
            dlImgsBtn.textContent = 'Rendering HD...';
            try {
              const renderPagePng = async (pNum) => {
                const pg = await pdfDoc.getPage(pNum);
                const vp = pg.getViewport({ scale: 2.0 });
                const cv = document.createElement('canvas');
                cv.width = Math.max(1, Math.floor(vp.width));
                cv.height = Math.max(1, Math.floor(vp.height));
                const ctx = cv.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, cv.width, cv.height);
                await pg.render({ canvasContext: ctx, viewport: vp }).promise;
                return cv.toDataURL('image/png');
              };
              if (picks.length === 1) {
                const url = await renderPagePng(picks[0].page);
                downloadBlob(await (await fetch(url)).blob(), `page-${picks[0].page}.png`);
                return;
              }
              if (!window.JSZip) {
                await new Promise((res, rej) => {
                  const s = document.createElement('script');
                  s.src = '/js/jszip.min.js';
                  s.onload = res;
                  s.onerror = rej;
                  document.head.appendChild(s);
                });
              }
              const zip = new window.JSZip();
              for (const item of picks) {
                const url = await renderPagePng(item.page);
                zip.file(`page-${item.page}.png`, url.split(',')[1], { base64: true });
              }
              const blob = await zip.generateAsync({ type: 'blob' });
              downloadBlob(blob, 'extracted-pages.zip');
            } finally {
              updateButtons();
            }
          };

          toPdfBtn.onclick = async () => {
            const picks = pagesState.filter(x => x.selected);
            if (!picks.length) return;
            toPdfBtn.disabled = true;
            toPdfBtn.textContent = 'Building PDF...';
            try {
              const srcDoc = await PDFDocument.load(await files[0].arrayBuffer());
              const outDoc = await PDFDocument.create();
              const copied = await outDoc.copyPages(srcDoc, picks.map(p => p.page - 1));
              copied.forEach(pg => outDoc.addPage(pg));
              const pdfBytes = await outDoc.save();
              downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'extracted-pages.pdf');
            } finally {
              updateButtons();
            }
          };
          return true;
        }

        if (path.includes('pdf-to-image')) {
          const bytes = await files[0].arrayBuffer();
          const pdf = await PDFDocument.load(bytes);
          const pages = pdf.getPages();
          const count = pages.length;

          let pdfJsDoc = null;
          try {
            const pdfjs = await loadPdfJs();
            pdfJsDoc = await pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise;
          } catch (e) {
            console.warn('PDF.js preview fallback for pdf-to-image:', e);
          }

          let renderedImages = [];

          resultsContainer.innerHTML = `
            <div class="space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--rule)]">
                <div>
                  <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(files[0].name)}</h3>
                  <p class="text-xs text-[var(--muted)]" id="pdf-img-status">${count} page(s) ready to convert</p>
                </div>
                <div class="flex items-center gap-2">
                  <button id="pdf-img-zip" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)] shadow-sm hover:opacity-90 disabled:opacity-50" disabled>Download All (.ZIP)</button>
                </div>
              </div>

              <!-- Conversion Controls -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs">
                <div>
                  <label class="block font-semibold text-[var(--ink)] mb-1">Image Format</label>
                  <select id="pdf-img-fmt" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--card)] p-2 text-xs text-[var(--ink)]">
                    <option value="png" selected>PNG (Lossless, High Quality)</option>
                    <option value="jpeg">JPG (Compressed, Smaller Size)</option>
                  </select>
                </div>
                <div>
                  <label class="block font-semibold text-[var(--ink)] mb-1">Resolution / Scale</label>
                  <select id="pdf-img-scale" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--card)] p-2 text-xs text-[var(--ink)]">
                    <option value="1.0">Standard 72 DPI (1.0x)</option>
                    <option value="1.5" selected>Sharp 108 DPI (1.5x - Recommended)</option>
                    <option value="2.0">High-Res 144 DPI (2.0x)</option>
                    <option value="3.0">Ultra-Crisp 216 DPI (3.0x)</option>
                  </select>
                </div>
                <div class="flex items-end">
                  <button id="pdf-img-rerender" type="button" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--card)] py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)]">
                    🔄 Re-render Pages
                  </button>
                </div>
              </div>

              <!-- Rendering Progress Bar -->
              <div id="pdf-img-progress-wrap" class="hidden space-y-1">
                <div class="flex justify-between text-xs text-[var(--muted)]">
                  <span>Rendering document pages...</span>
                  <span id="pdf-img-progress-text">0%</span>
                </div>
                <div class="w-full h-1.5 rounded-full bg-[var(--card)] overflow-hidden">
                  <div id="pdf-img-progress-bar" class="h-full bg-[var(--accent)] transition-all duration-200" style="width: 0%"></div>
                </div>
              </div>

              <!-- Gallery Grid -->
              <div id="pdf-img-grid" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              </div>
            </div>
          `;

          const grid = document.getElementById('pdf-img-grid');
          const zipBtn = document.getElementById('pdf-img-zip');
          const statusText = document.getElementById('pdf-img-status');
          const progressWrap = document.getElementById('pdf-img-progress-wrap');
          const progressBar = document.getElementById('pdf-img-progress-bar');
          const progressText = document.getElementById('pdf-img-progress-text');

          async function renderAllPages() {
            zipBtn.disabled = true;
            progressWrap.classList.remove('hidden');
            grid.innerHTML = '';
            renderedImages = [];

            const fmt = document.getElementById('pdf-img-fmt').value;
            const mime = fmt === 'jpeg' ? 'image/jpeg' : 'image/png';
            const ext = fmt === 'jpeg' ? 'jpg' : 'png';
            const scale = parseFloat(document.getElementById('pdf-img-scale').value) || 1.5;

            for (let i = 0; i < count; i++) {
              const pNum = i + 1;
              progressBar.style.width = `${Math.round(((i) / count) * 100)}%`;
              progressText.textContent = `${Math.round(((i) / count) * 100)}% (Page ${pNum} of ${count})`;

              let dataUrl = '';
              let w = 0, h = 0;

              if (pdfJsDoc) {
                try {
                  const page = await pdfJsDoc.getPage(pNum);
                  const viewport = page.getViewport({ scale });
                  const cv = document.createElement('canvas');
                  cv.width = Math.round(viewport.width);
                  cv.height = Math.round(viewport.height);
                  w = cv.width;
                  h = cv.height;
                  const ctx = cv.getContext('2d');
                  if (fmt === 'jpeg') {
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(0, 0, w, h);
                  }
                  await page.render({ canvasContext: ctx, viewport }).promise;
                  dataUrl = cv.toDataURL(mime, 0.92);
                } catch (renderErr) {
                  console.warn('PDF.js render failure for page', pNum, renderErr);
                }
              }

              if (!dataUrl) {
                const p = pages[i];
                const pw = Math.round(p ? p.getWidth() : 595.28);
                const ph = Math.round(p ? p.getHeight() : 841.89);
                const cv = document.createElement('canvas');
                cv.width = Math.round(pw * scale);
                cv.height = Math.round(ph * scale);
                w = cv.width;
                h = cv.height;
                const c2 = cv.getContext('2d');
                c2.fillStyle = '#ffffff';
                c2.fillRect(0, 0, cv.width, cv.height);
                c2.strokeStyle = '#e2e8f0';
                c2.lineWidth = 3;
                c2.strokeRect(18, 18, cv.width - 36, cv.height - 36);
                c2.fillStyle = '#0f172a';
                c2.font = 'bold 24px sans-serif';
                c2.fillText(`${files[0].name} — Page ${pNum} of ${count}`, 44, 68);
                dataUrl = cv.toDataURL(mime, 0.92);
              }

              const item = {
                page: pNum,
                width: w,
                height: h,
                name: `${files[0].name.replace(/\.pdf$/i, '')}-page-${pNum}.${ext}`,
                url: dataUrl
              };
              renderedImages.push(item);

              const card = document.createElement('div');
              card.className = 'rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-2.5 text-center space-y-2 shadow-xs flex flex-col justify-between';
              card.innerHTML = `
                <div class="space-y-1">
                  <div class="relative overflow-hidden rounded border border-[var(--rule)] bg-white shadow-xs">
                    <img src="${item.url}" alt="Page ${item.page}" class="w-full h-auto max-h-48 object-contain mx-auto">
                    <span class="absolute top-1.5 left-1.5 px-2 py-0.5 rounded text-[10px] font-bold bg-black/70 text-white">Page ${item.page}</span>
                    <span class="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded text-[9px] font-mono bg-black/60 text-white">${w}×${h}</span>
                  </div>
                </div>
                <div class="flex items-center gap-1.5 pt-1">
                  <button data-dl-idx="${renderedImages.length - 1}" type="button" class="flex-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] py-1.5 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)] transition-all">
                    Download .${ext.toUpperCase()}
                  </button>
                  <button data-view-idx="${renderedImages.length - 1}" type="button" class="px-2 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-xs text-[var(--ink)] hover:text-[var(--accent)]" title="Open full size">
                    🔍
                  </button>
                </div>
              `;
              grid.appendChild(card);
            }

            progressBar.style.width = '100%';
            progressText.textContent = '100%';
            setTimeout(() => {
              progressWrap.classList.add('hidden');
            }, 400);

            statusText.textContent = `Converted ${renderedImages.length} page(s) to ${fmt.toUpperCase()} (${scale}x scale)`;
            zipBtn.disabled = false;

            grid.querySelectorAll('[data-dl-idx]').forEach(btn => {
              btn.addEventListener('click', () => {
                const it = renderedImages[parseInt(btn.dataset.dlIdx, 10)];
                const a = document.createElement('a');
                a.href = it.url;
                a.download = it.name;
                a.click();
              });
            });

            grid.querySelectorAll('[data-view-idx]').forEach(btn => {
              btn.addEventListener('click', () => {
                const it = renderedImages[parseInt(btn.dataset.viewIdx, 10)];
                const w = window.open('');
                if (w) {
                  w.document.write(`<title>${it.name}</title><body style="margin:0;background:#0f172a;display:flex;align-items:center;justify-content:center;min-height:100vh;"><img src="${it.url}" style="max-width:96vw;max-height:96vh;box-shadow:0 8px 30px rgba(0,0,0,0.5);border-radius:4px;background:#fff;" /></body>`);
                }
              });
            });
          }

          document.getElementById('pdf-img-rerender').addEventListener('click', () => {
            renderAllPages();
          });

          zipBtn.addEventListener('click', async () => {
            if (!window.JSZip) {
              await new Promise((res, rej) => {
                const s = document.createElement('script');
                s.src = '/js/jszip.min.js';
                s.onload = res;
                s.onerror = rej;
                document.head.appendChild(s);
              });
            }
            const zip = new window.JSZip();
            renderedImages.forEach(it => {
              zip.file(it.name, it.url.split(',')[1], { base64: true });
            });
            const blob = await zip.generateAsync({ type: 'blob' });
            downloadBlob(blob, `${files[0].name.replace(/\.pdf$/i, '')}-images.zip`);
          });

          await renderAllPages();
          return;
        }

        // Generic PDF fallback
        const bytes = await files[0].arrayBuffer();
        const pdf = await PDFDocument.load(bytes);
        const count = pdf.getPageCount();
        const savedBytes = await pdf.save({ useObjectStreams: true });

        resultsContainer.innerHTML = `
          <div class="space-y-4">
            <div class="flex items-center justify-between pb-3 border-b border-[var(--rule)]">
              <div>
                <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(files[0].name)}</h3>
                <p class="text-xs text-[var(--muted)]">${count} pages · Ready</p>
              </div>
              <button id="pdf-dl-generic" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm">
                Download PDF
              </button>
            </div>
            <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs text-[var(--muted)]">
              Processed privately on-device with zero server uploads.
            </div>
          </div>
        `;
        document.getElementById('pdf-dl-generic').addEventListener('click', () => {
          downloadBlob(new Blob([savedBytes], { type: 'application/pdf' }), `processed-${files[0].name}`);
        });

      } catch(err) {
        resultsContainer.innerHTML = `
          <div class="p-4 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs">
            <p class="font-bold">Error reading PDF:</p>
            <p class="mt-1">${escapeHtml(err.message)}</p>
          </div>
        `;
      }
    }
  }

  // ------------------------------------------
  // 19. INTERACTIVE GAMES SUITE
  // ------------------------------------------

  registerSuite('setupPdfSuite', setupPdfSuite);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
