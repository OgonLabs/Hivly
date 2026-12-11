/**
 * Standalone Hivly PDF Editor Pro (/pdf/pdf-editor/)
 * Kept strictly separate from other suite JS files.
 * Supports: Select/Move, Text, Clickable Hyperlinks, Pen/Brush, Highlighter,
 * Redact Blackout, Rectangle, Circle, Line/Arrow, Image/Stamp, Page Rotate/Add/Delete, Undo/Redo, and PDF Export.
 */
(function (core) {
  'use strict';

  function loadScriptOnce(src, globalCheck) {
    if (globalCheck()) return Promise.resolve();
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      return new Promise((res, rej) => {
        if (globalCheck()) return res();
        existing.addEventListener('load', () => res(), { once: true });
        existing.addEventListener('error', () => rej(new Error(`Failed to load ${src}`)), { once: true });
      });
    }
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => res();
      s.onerror = () => rej(new Error(`Failed to load ${src}`));
      document.head.appendChild(s);
    });
  }

  async function ensurePdfJs() {
    await loadScriptOnce('/js/pdf.min.js', () => Boolean(window.pdfjsLib));
    if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = '/js/pdf.worker.min.js';
    }
    return window.pdfjsLib;
  }

  async function ensurePdfLib() {
    await loadScriptOnce('/js/pdf-lib.min.js', () => Boolean(window.PDFLib));
    return window.PDFLib;
  }

  function hexToRgbNorm(hex) {
    const clean = String(hex || '#000000').replace('#', '');
    const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean.padEnd(6, '0');
    const n = parseInt(full, 16) || 0;
    return {
      r: ((n >> 16) & 255) / 255,
      g: ((n >> 8) & 255) / 255,
      b: (n & 255) / 255
    };
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1000);
  }

  function initPdfEditor() {
    if (!location.pathname.toLowerCase().includes('pdf-editor')) return;
    const island = document.querySelector('astro-island') || document.querySelector('section[aria-label]') || document.querySelector('main');
    if (!island || island.dataset.pdfEditorMounted === '1') return;
    island.dataset.pdfEditorMounted = '1';

    let fileInp = island.querySelector('input[type="file"]');
    let dropZone = island.querySelector('div.border-dashed, .border-dashed');
    if (!fileInp) {
      fileInp = document.createElement('input');
      fileInp.type = 'file';
      fileInp.accept = 'application/pdf,.pdf';
      fileInp.style.display = 'none';
      island.appendChild(fileInp);
    } else {
      fileInp.accept = 'application/pdf,.pdf';
    }
    fileInp.dataset.bound = 'true';

    if (dropZone) dropZone.dataset.bound = 'true';
    island.querySelectorAll('button').forEach(btn => {
      if (btn.closest('.tools-menu')) return;
      const t = (btn.textContent || '').toLowerCase();
      if (t.includes('choose') || t.includes('browse') || t.includes('select') || t.includes('upload')) {
        btn.dataset.bound = 'true';
        btn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          fileInp.click();
        };
      }
    });

    // Add quick "Start with Blank PDF" button inside initial dropzone
    if (dropZone && !dropZone.querySelector('#pe-blank-start')) {
      const blankBtn = document.createElement('button');
      blankBtn.id = 'pe-blank-start';
      blankBtn.type = 'button';
      blankBtn.className = 'mt-3 ml-2 rounded-lg border border-[var(--rule)] px-4 py-2.5 text-sm font-semibold hover:bg-[var(--bg)]';
      blankBtn.textContent = 'Create Blank PDF';
      blankBtn.onclick = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const PDFLib = await ensurePdfLib();
        const d = await PDFLib.PDFDocument.create();
        d.addPage([612, 792]);
        const bytes = await d.save();
        loadPdfBytes(new Uint8Array(bytes), 'blank-document.pdf');
      };
      const chooseBtn = dropZone.querySelector('button');
      if (chooseBtn && chooseBtn.parentNode) chooseBtn.parentNode.insertBefore(blankBtn, chooseBtn.nextSibling);
      else dropZone.appendChild(blankBtn);
    }

    if (dropZone) {
      dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent, #f59e0b)'; });
      dropZone.addEventListener('dragleave', () => { dropZone.style.borderColor = ''; });
      dropZone.addEventListener('drop', async (e) => {
        e.preventDefault();
        dropZone.style.borderColor = '';
        const f = Array.from(e.dataTransfer?.files || []).find(x => x.type === 'application/pdf' || /\.pdf$/i.test(x.name));
        if (f) loadPdfBytes(new Uint8Array(await f.arrayBuffer()), f.name);
      });
    }

    fileInp.addEventListener('change', async () => {
      const f = fileInp.files && fileInp.files[0];
      if (f) loadPdfBytes(new Uint8Array(await f.arrayBuffer()), f.name);
    });

    async function loadPdfBytes(rawBytes, filename) {
      let container = document.getElementById('pdf-editor-workspace');
      if (!container) {
        container = document.createElement('div');
        container.id = 'pdf-editor-workspace';
        container.className = 'mt-6 rounded-2xl border border-[var(--rule)] bg-[var(--card)] overflow-hidden shadow-lg text-left';
        const anchor = dropZone ? (dropZone.closest('.overflow-hidden.rounded-2xl') || dropZone) : island;
        anchor.parentNode.insertBefore(container, anchor.nextSibling);
      }

      container.innerHTML = `<div class="p-8 text-center text-sm text-[var(--muted)]">Loading PDF Editor Pro (${filename})...</div>`;

      const [pdfjs, PDFLib] = await Promise.all([ensurePdfJs(), ensurePdfLib()]);
      // Keep original pristine bytes so re-opening works cleanly
      const sourceBytes = new Uint8Array(rawBytes);
      const pdfJsDoc = await pdfjs.getDocument({ data: new Uint8Array(sourceBytes) }).promise;

      const state = {
        filename: filename || 'document.pdf',
        pages: [], // { srcPageIndex (0-based or -1 if blank), rotation: 0, widthPt, heightPt, deleted: false, items: [] }
        currentPageIdx: 0,
        tool: 'select', // select | text | link | pen | highlight | redact | rect | circle | arrow | image
        color: '#f59e0b',
        fillColor: 'transparent',
        size: 3,
        fontSize: 18,
        opacity: 1,
        zoom: 1.25,
        selectedId: null,
        undoStack: [],
        redoStack: []
      };

      for (let i = 0; i < pdfJsDoc.numPages; i++) {
        const pg = await pdfJsDoc.getPage(i + 1);
        const vp = pg.getViewport({ scale: 1 });
        state.pages.push({
          srcPageIndex: i,
          rotation: 0,
          widthPt: vp.width,
          heightPt: vp.height,
          deleted: false,
          items: []
        });
      }

      const cloneItems = () => JSON.stringify(state.pages.map(p => ({ items: p.items, rotation: p.rotation, deleted: p.deleted })));
      const pushUndo = () => {
        state.undoStack.push(cloneItems());
        if (state.undoStack.length > 40) state.undoStack.shift();
        state.redoStack = [];
      };
      const applySnapshot = (snap) => {
        const parsed = JSON.parse(snap);
        parsed.forEach((p, idx) => {
          if (state.pages[idx]) {
            state.pages[idx].items = p.items;
            state.pages[idx].rotation = p.rotation;
            state.pages[idx].deleted = p.deleted;
          }
        });
        state.selectedId = null;
        renderOverlay();
        renderInspector();
        renderPageStrip();
      };

      container.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] bg-[var(--bg)] px-4 py-2.5">
          <div class="flex flex-wrap items-center gap-1.5" id="pe-tools">
            <button data-tool="select" class="pe-tool-btn px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--rule)] bg-[var(--accent)] text-[var(--accent-ink)]" title="Select / Move">↖ Select</button>
            <button data-tool="text" class="pe-tool-btn px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--rule)]" title="Add Text">T Text</button>
            <button data-tool="link" class="pe-tool-btn px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--rule)]" title="Add Clickable Hyperlink">🔗 Link</button>
            <button data-tool="pen" class="pe-tool-btn px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--rule)]" title="Brush / Freehand Sketch">✏️ Brush</button>
            <button data-tool="highlight" class="pe-tool-btn px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--rule)]" title="Highlighter">🖍️ Highlight</button>
            <button data-tool="redact" class="pe-tool-btn px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--rule)]" title="Redact Blackout">⬛ Redact</button>
            <button data-tool="rect" class="pe-tool-btn px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--rule)]" title="Rectangle">▭ Rect</button>
            <button data-tool="circle" class="pe-tool-btn px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--rule)]" title="Ellipse / Circle">◯ Circle</button>
            <button data-tool="arrow" class="pe-tool-btn px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--rule)]" title="Line / Arrow">↗ Arrow</button>
            <button data-tool="eraser" class="pe-tool-btn px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--rule)]" title="Erase Annotations">🧹 Eraser</button>
            <button id="pe-sign-pad-btn" type="button" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--rule)]" title="Draw Signature">✍️ Sign</button>
            <button id="pe-add-img-btn" type="button" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--rule)]" title="Insert Image">🖼️ Image</button>
            <input id="pe-img-inp" type="file" accept="image/png,image/jpeg,image/webp" class="hidden" />
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button id="pe-undo" type="button" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--rule)]">↶ Undo</button>
            <button id="pe-redo" type="button" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--rule)]">↷ Redo</button>
            <button id="pe-preview-btn" type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--rule)] hover:bg-[var(--card)]">👁️ Preview PDF</button>
            <button id="pe-export" type="button" class="px-4 py-1.5 rounded-lg text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90">Export Edited PDF</button>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] px-4 py-2 text-xs bg-[var(--card)]">
          <div class="flex flex-wrap items-center gap-3">
            <label class="inline-flex items-center gap-1.5 font-semibold text-[var(--muted)]">Color:
              <input id="pe-color" type="color" value="#f59e0b" class="h-6 w-8 rounded border border-[var(--rule)] bg-transparent cursor-pointer" />
            </label>
            <label class="inline-flex items-center gap-1 font-semibold text-[var(--muted)] cursor-pointer">
              <input id="pe-fill-cb" type="checkbox" class="rounded" /> Fill
            </label>
            <label class="inline-flex items-center gap-1.5 font-semibold text-[var(--muted)]">Opacity:
              <input id="pe-opacity" type="range" min="15" max="100" value="100" class="w-16 accent-[var(--accent)]" />
              <span id="pe-op-val">100%</span>
            </label>
            <label class="inline-flex items-center gap-1.5 font-semibold text-[var(--muted)]">Stroke:
              <input id="pe-size" type="range" min="1" max="24" value="3" class="w-16 accent-[var(--accent)]" />
              <span id="pe-size-val">3px</span>
            </label>
            <select id="pe-font-family" class="rounded border border-[var(--rule)] bg-[var(--bg)] px-1.5 py-1 text-xs" title="Font Family">
              <option value="Helvetica">Sans (Helvetica)</option>
              <option value="TimesRoman">Serif (Times)</option>
              <option value="Courier">Mono (Courier)</option>
            </select>
            <label class="inline-flex items-center gap-1 font-semibold text-[var(--muted)]">Size:
              <input id="pe-font-size" type="number" min="8" max="96" value="18" class="w-12 rounded border border-[var(--rule)] bg-[var(--bg)] px-1.5 py-0.5 text-xs" />
            </label>
            <label class="inline-flex items-center gap-1 font-semibold text-[var(--muted)] cursor-pointer" title="Whiteout background behind text">
              <input id="pe-text-bg-cb" type="checkbox" class="rounded" /> Whiteout BG
            </label>
            <select id="pe-stamp-sel" class="rounded border border-[var(--rule)] bg-[var(--bg)] px-2 py-1 text-xs">
              <option value="">+ Quick Stamp...</option>
              <option value="APPROVED">APPROVED</option>
              <option value="CONFIDENTIAL">CONFIDENTIAL</option>
              <option value="DRAFT">DRAFT</option>
              <option value="PAID">PAID</option>
            </select>
            <input id="pe-custom-stamp-inp" type="text" placeholder="New stamp..." class="w-24 rounded border border-[var(--rule)] bg-[var(--bg)] px-2 py-1 text-xs outline-none" />
            <button id="pe-add-stamp-btn" type="button" class="px-2 py-1 rounded border border-[var(--rule)] font-semibold hover:bg-[var(--bg)]">+ Stamp</button>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            <button id="pe-prev-pg" type="button" class="px-2 py-1 rounded border border-[var(--rule)]">‹ Prev</button>
            <span id="pe-pg-ind" class="px-2 font-mono font-semibold">Page 1 / ${state.pages.length}</span>
            <button id="pe-next-pg" type="button" class="px-2 py-1 rounded border border-[var(--rule)]">Next ›</button>
            <button id="pe-rotate-pg" type="button" class="px-2 py-1 rounded border border-[var(--rule)]" title="Rotate Page 90°">↻ 90°</button>
            <button id="pe-add-pg" type="button" class="px-2 py-1 rounded border border-[var(--rule)]" title="Insert Blank Page">+ Page</button>
            <button id="pe-del-pg" type="button" class="px-2 py-1 rounded border border-[var(--rule)] text-rose-400" title="Delete Page">🗑 Page</button>
            <button id="pe-zoom-out" type="button" class="px-2 py-1 rounded border border-[var(--rule)]">−</button>
            <span id="pe-zoom-val" class="px-1 font-mono">125%</span>
            <button id="pe-zoom-in" type="button" class="px-2 py-1 rounded border border-[var(--rule)]">+</button>
          </div>
        </div>

        <div id="pe-inspector" class="hidden border-b border-[var(--rule)] bg-[var(--bg)]/60 px-4 py-2 flex flex-wrap items-center gap-3 text-xs"></div>

        <div id="pe-page-strip" class="border-b border-[var(--rule)] bg-[var(--bg)]/40 px-4 py-2 flex items-center gap-2 overflow-x-auto text-xs"></div>

        <div class="p-4 sm:p-6 bg-black/25 overflow-auto flex justify-center items-start min-h-[520px] max-h-[75vh]">
          <div id="pe-stage" class="relative shadow-2xl bg-white select-none" style="touch-action:none;">
            <canvas id="pe-base-canvas" class="block"></canvas>
            <canvas id="pe-overlay-canvas" class="absolute inset-0 block cursor-crosshair"></canvas>
          </div>
        </div>
      `;

      const stage = container.querySelector('#pe-stage');
      const baseCanvas = container.querySelector('#pe-base-canvas');
      const overCanvas = container.querySelector('#pe-overlay-canvas');
      const inspector = container.querySelector('#pe-inspector');
      const pageStrip = container.querySelector('#pe-page-strip');
      const colorInp = container.querySelector('#pe-color');
      const fillCb = container.querySelector('#pe-fill-cb');
      const opInp = container.querySelector('#pe-opacity');
      const opVal = container.querySelector('#pe-op-val');
      const sizeInp = container.querySelector('#pe-size');
      const sizeVal = container.querySelector('#pe-size-val');
      const fontFamilySel = container.querySelector('#pe-font-family');
      const fontInp = container.querySelector('#pe-font-size');
      const textBgCb = container.querySelector('#pe-text-bg-cb');
      const pgInd = container.querySelector('#pe-pg-ind');
      const zoomVal = container.querySelector('#pe-zoom-val');

      const getActivePages = () => state.pages.filter(p => !p.deleted);
      const getCurrentPage = () => {
        const act = getActivePages();
        if (state.currentPageIdx >= act.length) state.currentPageIdx = Math.max(0, act.length - 1);
        return act[state.currentPageIdx] || state.pages[0];
      };

      const uid = () => 'it_' + Math.random().toString(36).slice(2, 9);

      // Coordinates are stored normalized (0..1 relative to unscaled canvas display width/height) so zoom is lossless!
      function drawItem(ctx, it, W, H, isSelected) {
        ctx.save();
        ctx.strokeStyle = it.color || '#f59e0b';
        ctx.fillStyle = it.color || '#f59e0b';
        ctx.globalAlpha = typeof it.opacity === 'number' ? it.opacity : 1;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(1, (it.size || 3) * state.zoom);

        if (it.type === 'pen' || it.type === 'highlight') {
          if (it.type === 'highlight') ctx.globalAlpha = Math.min(ctx.globalAlpha, 0.35);
          if (!it.points || !it.points.length) { ctx.restore(); return; }
          ctx.beginPath();
          it.points.forEach((pt, idx) => {
            const x = pt.x * W, y = pt.y * H;
            if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          });
          ctx.stroke();
        } else if (it.type === 'redact') {
          ctx.fillStyle = it.color || '#000000';
          ctx.fillRect(it.x * W, it.y * H, it.w * W, it.h * H);
        } else if (it.type === 'rect') {
          if (it.filled) ctx.fillRect(it.x * W, it.y * H, it.w * W, it.h * H);
          ctx.strokeRect(it.x * W, it.y * H, it.w * W, it.h * H);
        } else if (it.type === 'circle') {
          ctx.beginPath();
          ctx.ellipse((it.x + it.w / 2) * W, (it.y + it.h / 2) * H, Math.abs(it.w * W) / 2, Math.abs(it.h * H) / 2, 0, 0, Math.PI * 2);
          if (it.filled) ctx.fill();
          ctx.stroke();
        } else if (it.type === 'arrow') {
          const x1 = it.x * W, y1 = it.y * H, x2 = (it.x + it.w) * W, y2 = (it.y + it.h) * H;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          const ang = Math.atan2(y2 - y1, x2 - x1);
          const head = Math.max(10, ctx.lineWidth * 3.5);
          ctx.beginPath();
          ctx.moveTo(x2, y2);
          ctx.lineTo(x2 - head * Math.cos(ang - Math.PI / 6), y2 - head * Math.sin(ang - Math.PI / 6));
          ctx.moveTo(x2, y2);
          ctx.lineTo(x2 - head * Math.cos(ang + Math.PI / 6), y2 - head * Math.sin(ang + Math.PI / 6));
          ctx.stroke();
        } else if (it.type === 'text') {
          const fs = Math.max(8, (it.fontSize || 18) * state.zoom);
          const fam = it.fontFamily === 'TimesRoman' ? 'serif' : (it.fontFamily === 'Courier' ? 'monospace' : 'sans-serif');
          ctx.font = `bold ${fs}px ${fam}`;
          ctx.textBaseline = 'top';
          const tw = Math.max(24, ctx.measureText(it.text || 'Text').width);
          if (it.whiteout) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(it.x * W - 3, it.y * H - 2, tw + 6, fs * 1.2 + 4);
            ctx.fillStyle = it.color || '#000000';
          }
          ctx.fillText(it.text || 'Text', it.x * W, it.y * H);
        } else if (it.type === 'link') {
          const lx = it.x * W, ly = it.y * H, lw = it.w * W, lh = it.h * H;
          ctx.fillStyle = 'rgba(37, 99, 235, 0.14)';
          ctx.fillRect(lx, ly, lw, lh);
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = it.color || '#2563eb';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(lx, ly, lw, lh);
          ctx.setLineDash([]);
          ctx.fillStyle = it.color || '#1d4ed8';
          const fs = Math.max(11, Math.min(16, lh * 0.55));
          ctx.font = `600 ${fs}px sans-serif`;
          ctx.textBaseline = 'middle';
          ctx.fillText(it.text || it.url || 'https://', lx + 6, ly + lh / 2, Math.max(20, lw - 12));
        } else if (it.type === 'image' && it._img) {
          ctx.drawImage(it._img, it.x * W, it.y * H, it.w * W, it.h * H);
        }

        if (isSelected) {
          const bx = getItemBBox(it, W, H);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([5, 3]);
          ctx.strokeRect(bx.x - 3, bx.y - 3, bx.w + 6, bx.h + 6);
          ctx.setLineDash([]);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(bx.x + bx.w - 3, bx.y + bx.h - 3, 10, 10);
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1;
          ctx.strokeRect(bx.x + bx.w - 3, bx.y + bx.h - 3, 10, 10);
        }
        ctx.restore();
      }

      function getItemBBox(it, W, H) {
        if (it.type === 'text') {
          const fs = (it.fontSize || 18) * state.zoom;
          const tw = Math.max(40, (it.text || 'Text').length * fs * 0.6);
          return { x: it.x * W, y: it.y * H, w: tw, h: fs * 1.2 };
        }
        if (it.type === 'pen' || it.type === 'highlight') {
          const xs = it.points.map(p => p.x * W), ys = it.points.map(p => p.y * H);
          const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
          return { x: minX, y: minY, w: Math.max(12, maxX - minX), h: Math.max(12, maxY - minY) };
        }
        const rx = Math.min(it.x, it.x + (it.w || 0)) * W;
        const ry = Math.min(it.y, it.y + (it.h || 0)) * H;
        return { x: rx, y: ry, w: Math.max(14, Math.abs(it.w || 0.1) * W), h: Math.max(14, Math.abs(it.h || 0.05) * H) };
      }

      function renderOverlay() {
        const pg = getCurrentPage();
        const W = overCanvas.width, H = overCanvas.height;
        const ctx = overCanvas.getContext('2d');
        ctx.clearRect(0, 0, W, H);
        (pg.items || []).forEach(it => drawItem(ctx, it, W, H, it.id === state.selectedId));
      }

      function renderInspector() {
        const pg = getCurrentPage();
        const it = (pg.items || []).find(x => x.id === state.selectedId);
        if (!it) { inspector.classList.add('hidden'); inspector.innerHTML = ''; return; }
        inspector.classList.remove('hidden');
        inspector.innerHTML = `
          <span class="font-bold uppercase tracking-wider text-[11px] text-[var(--accent)]">Selected: ${it.type}</span>
          ${it.type === 'text' || it.type === 'link' ? `
            <label class="inline-flex items-center gap-1.5">Label:
              <input id="pe-ins-text" type="text" value="${(it.text || '').replace(/"/g, '&quot;')}" class="rounded border border-[var(--rule)] bg-[var(--card)] px-2 py-1 text-xs w-40" />
            </label>` : ''}
          ${it.type === 'link' ? `
            <label class="inline-flex items-center gap-1.5">URL:
              <input id="pe-ins-url" type="url" value="${(it.url || 'https://').replace(/"/g, '&quot;')}" class="rounded border border-[var(--rule)] bg-[var(--card)] px-2 py-1 text-xs w-48" />
            </label>` : ''}
          <label class="inline-flex items-center gap-1">Color:
            <input id="pe-ins-col" type="color" value="${it.color || '#000000'}" class="h-6 w-7 rounded border border-[var(--rule)]" />
          </label>
          <label class="inline-flex items-center gap-1">Opacity:
            <input id="pe-ins-op" type="range" min="15" max="100" value="${Math.round((typeof it.opacity === 'number' ? it.opacity : 1) * 100)}" class="w-14 accent-[var(--accent)]" />
          </label>
          ${it.type === 'rect' || it.type === 'circle' ? `
            <label class="inline-flex items-center gap-1 cursor-pointer">
              <input id="pe-ins-fill" type="checkbox" ${it.filled ? 'checked' : ''} class="rounded" /> Fill
            </label>` : ''}
          ${it.type === 'text' ? `
            <select id="pe-ins-fam" class="rounded border border-[var(--rule)] bg-[var(--card)] px-1.5 py-0.5 text-xs">
              <option value="Helvetica" ${(!it.fontFamily || it.fontFamily === 'Helvetica') ? 'selected' : ''}>Sans</option>
              <option value="TimesRoman" ${it.fontFamily === 'TimesRoman' ? 'selected' : ''}>Serif</option>
              <option value="Courier" ${it.fontFamily === 'Courier' ? 'selected' : ''}>Mono</option>
            </select>
            <label class="inline-flex items-center gap-1">Size:
              <input id="pe-ins-fs" type="number" min="8" max="96" value="${it.fontSize || 18}" class="w-12 rounded border border-[var(--rule)] bg-[var(--card)] px-1.5 py-0.5 text-xs" />
            </label>
            <label class="inline-flex items-center gap-1 cursor-pointer">
              <input id="pe-ins-bg" type="checkbox" ${it.whiteout ? 'checked' : ''} class="rounded" /> Whiteout
            </label>` : ''}
          <div class="ml-auto flex items-center gap-1.5">
            <button id="pe-ins-dup" type="button" class="px-2 py-1 rounded border border-[var(--rule)] hover:bg-[var(--card)]" title="Duplicate">⧉ Dup</button>
            <button id="pe-ins-front" type="button" class="px-2 py-1 rounded border border-[var(--rule)] hover:bg-[var(--card)]" title="Bring Forward">⬆ Front</button>
            <button id="pe-ins-back" type="button" class="px-2 py-1 rounded border border-[var(--rule)] hover:bg-[var(--card)]" title="Send Backward">⬇ Back</button>
            <button id="pe-ins-del" type="button" class="px-2.5 py-1 rounded border border-rose-500/40 text-rose-400 font-semibold hover:bg-rose-500/10">Delete</button>
          </div>
        `;
        const tInp = inspector.querySelector('#pe-ins-text');
        if (tInp) tInp.oninput = () => { it.text = tInp.value; renderOverlay(); };
        const uInp = inspector.querySelector('#pe-ins-url');
        if (uInp) uInp.oninput = () => { it.url = uInp.value; renderOverlay(); };
        const cInp = inspector.querySelector('#pe-ins-col');
        if (cInp) cInp.oninput = () => { it.color = cInp.value; renderOverlay(); };
        const opEl = inspector.querySelector('#pe-ins-op');
        if (opEl) opEl.oninput = () => { it.opacity = (parseInt(opEl.value, 10) || 100) / 100; renderOverlay(); };
        const fillEl = inspector.querySelector('#pe-ins-fill');
        if (fillEl) fillEl.onchange = () => { it.filled = fillEl.checked; renderOverlay(); };
        const famEl = inspector.querySelector('#pe-ins-fam');
        if (famEl) famEl.onchange = () => { it.fontFamily = famEl.value; renderOverlay(); };
        const fInp = inspector.querySelector('#pe-ins-fs');
        if (fInp) fInp.oninput = () => { it.fontSize = parseInt(fInp.value, 10) || 18; renderOverlay(); };
        const bgEl = inspector.querySelector('#pe-ins-bg');
        if (bgEl) bgEl.onchange = () => { it.whiteout = bgEl.checked; renderOverlay(); };
        inspector.querySelector('#pe-ins-dup').onclick = () => {
          pushUndo();
          const copy = { ...it, id: uid(), x: Math.min(0.85, (it.x || 0) + 0.03), y: Math.min(0.85, (it.y || 0) + 0.03) };
          if (it.points) copy.points = it.points.map(p => ({ x: p.x + 0.03, y: p.y + 0.03 }));
          pg.items.push(copy);
          state.selectedId = copy.id;
          renderOverlay();
          renderInspector();
        };
        inspector.querySelector('#pe-ins-front').onclick = () => {
          pushUndo();
          pg.items = [...pg.items.filter(x => x.id !== it.id), it];
          renderOverlay();
        };
        inspector.querySelector('#pe-ins-back').onclick = () => {
          pushUndo();
          pg.items = [it, ...pg.items.filter(x => x.id !== it.id)];
          renderOverlay();
        };
        inspector.querySelector('#pe-ins-del').onclick = () => {
          pushUndo();
          pg.items = pg.items.filter(x => x.id !== it.id);
          state.selectedId = null;
          renderOverlay();
          renderInspector();
        };
      }

      function renderPageStrip() {
        const act = getActivePages();
        pageStrip.innerHTML = '<span class="font-semibold text-[var(--muted)] shrink-0 mr-1">Pages:</span>';
        act.forEach((pg, idx) => {
          const isCur = idx === state.currentPageIdx;
          const pill = document.createElement('div');
          pill.className = `inline-flex items-center gap-1 rounded-lg border px-2 py-1 shrink-0 ${isCur ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)] font-bold' : 'border-[var(--rule)] bg-[var(--card)]'}`;
          pill.innerHTML = `
            <button type="button" class="pe-pg-jump cursor-pointer">P${idx + 1}${pg.items?.length ? ` (${pg.items.length})` : ''}</button>
            ${idx > 0 ? '<button type="button" class="pe-pg-left text-[10px] opacity-70 hover:opacity-100" title="Move Left">←</button>' : ''}
            ${idx < act.length - 1 ? '<button type="button" class="pe-pg-right text-[10px] opacity-70 hover:opacity-100" title="Move Right">→</button>' : ''}
          `;
          pill.querySelector('.pe-pg-jump').onclick = () => { state.currentPageIdx = idx; state.selectedId = null; renderPage(); };
          const lBtn = pill.querySelector('.pe-pg-left');
          if (lBtn) lBtn.onclick = () => {
            const aIdx = state.pages.indexOf(act[idx]), bIdx = state.pages.indexOf(act[idx - 1]);
            [state.pages[aIdx], state.pages[bIdx]] = [state.pages[bIdx], state.pages[aIdx]];
            state.currentPageIdx = idx - 1;
            renderPage();
          };
          const rBtn = pill.querySelector('.pe-pg-right');
          if (rBtn) rBtn.onclick = () => {
            const aIdx = state.pages.indexOf(act[idx]), bIdx = state.pages.indexOf(act[idx + 1]);
            [state.pages[aIdx], state.pages[bIdx]] = [state.pages[bIdx], state.pages[aIdx]];
            state.currentPageIdx = idx + 1;
            renderPage();
          };
          pageStrip.appendChild(pill);
        });
      }

      async function renderPage() {
        const act = getActivePages();
        const pg = getCurrentPage();
        pgInd.textContent = `Page ${state.currentPageIdx + 1} / ${act.length}`;
        zoomVal.textContent = `${Math.round(state.zoom * 100)}%`;

        let W, H;
        if (pg.srcPageIndex >= 0) {
          const pdfPage = await pdfJsDoc.getPage(pg.srcPageIndex + 1);
          const totalRot = ((pdfPage.rotate || 0) + pg.rotation) % 360;
          const vp = pdfPage.getViewport({ scale: state.zoom, rotation: totalRot });
          W = Math.max(1, Math.floor(vp.width));
          H = Math.max(1, Math.floor(vp.height));
          baseCanvas.width = overCanvas.width = W;
          baseCanvas.height = overCanvas.height = H;
          stage.style.width = W + 'px';
          stage.style.height = H + 'px';
          const ctx = baseCanvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, W, H);
          await pdfPage.render({ canvasContext: ctx, viewport: vp }).promise;
        } else {
          const rotSwap = (pg.rotation % 180) !== 0;
          W = Math.floor((rotSwap ? pg.heightPt : pg.widthPt) * state.zoom);
          H = Math.floor((rotSwap ? pg.widthPt : pg.heightPt) * state.zoom);
          baseCanvas.width = overCanvas.width = W;
          baseCanvas.height = overCanvas.height = H;
          stage.style.width = W + 'px';
          stage.style.height = H + 'px';
          const ctx = baseCanvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, W, H);
        }
        renderOverlay();
        renderInspector();
        renderPageStrip();
      }

      // Tool switching
      container.querySelectorAll('.pe-tool-btn').forEach(btn => {
        btn.onclick = () => {
          state.tool = btn.dataset.tool;
          if (state.tool === 'redact') { colorInp.value = '#000000'; state.color = '#000000'; }
          else if (state.tool === 'link') { colorInp.value = '#2563eb'; state.color = '#2563eb'; }
          container.querySelectorAll('.pe-tool-btn').forEach(b => {
            const active = b === btn;
            b.classList.toggle('bg-[var(--accent)]', active);
            b.classList.toggle('text-[var(--accent-ink)]', active);
          });
          overCanvas.style.cursor = state.tool === 'select' ? 'default' : 'crosshair';
        };
      });

      colorInp.oninput = () => { state.color = colorInp.value; };
      opInp.oninput = () => { state.opacity = (parseInt(opInp.value, 10) || 100) / 100; opVal.textContent = opInp.value + '%'; };
      sizeInp.oninput = () => { state.size = parseInt(sizeInp.value, 10) || 3; sizeVal.textContent = state.size + 'px'; };
      fontInp.oninput = () => { state.fontSize = parseInt(fontInp.value, 10) || 18; };

      // Draw Signature Pad Modal
      container.querySelector('#pe-sign-pad-btn').onclick = () => {
        const old = document.getElementById('pe-sign-modal');
        if (old) old.remove();
        const modal = document.createElement('div');
        modal.id = 'pe-sign-modal';
        modal.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.72);backdrop-filter:blur(6px);padding:20px;';
        modal.innerHTML = `
          <div style="width:100%;max-width:480px;border-radius:16px;border:1px solid var(--rule);background:var(--card);color:var(--ink);padding:18px;box-shadow:0 25px 50px -12px rgba(0,0,0,0.6);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <span style="font-weight:700;font-size:14px;">Draw Signature</span>
              <div style="display:flex;gap:8px;align-items:center;font-size:12px;">
                <input id="pe-sig-col" type="color" value="#000000" class="h-6 w-7 rounded border border-[var(--rule)]" />
                <button id="pe-sig-clear" type="button" class="px-2 py-1 rounded border border-[var(--rule)]">Clear</button>
              </div>
            </div>
            <canvas id="pe-sig-cv" width="440" height="170" style="width:100%;height:170px;background:#ffffff;border-radius:10px;border:1px solid var(--rule);cursor:crosshair;touch-action:none;"></canvas>
            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;">
              <button id="pe-sig-cancel" type="button" class="px-3 py-1.5 rounded-lg text-xs border border-[var(--rule)]">Cancel</button>
              <button id="pe-sig-insert" type="button" class="px-4 py-1.5 rounded-lg text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)]">Insert Signature</button>
            </div>
          </div>
        `;
        document.body.appendChild(modal);
        const cv = modal.querySelector('#pe-sig-cv');
        const ctx = cv.getContext('2d');
        const col = modal.querySelector('#pe-sig-col');
        let drawing = false;
        const pt = (ev) => {
          const r = cv.getBoundingClientRect();
          return { x: ((ev.clientX - r.left) / r.width) * cv.width, y: ((ev.clientY - r.top) / r.height) * cv.height };
        };
        cv.onpointerdown = (ev) => { drawing = true; const p = pt(ev); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
        cv.onpointermove = (ev) => {
          if (!drawing) return;
          const p = pt(ev);
          ctx.strokeStyle = col.value;
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        };
        cv.onpointerup = () => { drawing = false; };
        modal.querySelector('#pe-sig-clear').onclick = () => ctx.clearRect(0, 0, cv.width, cv.height);
        modal.querySelector('#pe-sig-cancel').onclick = () => modal.remove();
        modal.querySelector('#pe-sig-insert').onclick = () => {
          const dataUrl = cv.toDataURL('image/png');
          const im = new Image();
          im.onload = () => {
            pushUndo();
            const pg = getCurrentPage();
            const item = { id: uid(), type: 'image', x: 0.3, y: 0.65, w: 0.32, h: 0.12, dataUrl, _img: im, opacity: state.opacity };
            pg.items.push(item);
            state.selectedId = item.id;
            renderOverlay();
            renderInspector();
            renderPageStrip();
            modal.remove();
          };
          im.src = dataUrl;
        };
      };

      const stampSel = container.querySelector('#pe-stamp-sel');
      const customStampInp = container.querySelector('#pe-custom-stamp-inp');
      const addStampBtn = container.querySelector('#pe-add-stamp-btn');
      try {
        const savedStamps = JSON.parse(localStorage.getItem('hivly:pdf-editor-stamps') || '[]');
        if (Array.isArray(savedStamps)) {
          savedStamps.forEach((lbl) => {
            if (lbl && !Array.from(stampSel.options).some(o => o.value === lbl)) {
              const opt = document.createElement('option');
              opt.value = opt.textContent = lbl;
              stampSel.appendChild(opt);
            }
          });
        }
      } catch (_) {}

      const placeStamp = (val, col) => {
        if (!val) return;
        pushUndo();
        const pg = getCurrentPage();
        const item = { id: uid(), type: 'text', x: 0.35, y: 0.45, text: val, fontSize: 28, color: col || (val === 'CONFIDENTIAL' ? '#dc2626' : '#16a34a') };
        pg.items.push(item);
        state.selectedId = item.id;
        renderOverlay();
        renderInspector();
        renderPageStrip();
      };

      stampSel.onchange = (e) => {
        const val = e.target.value;
        e.target.value = '';
        placeStamp(val);
      };

      addStampBtn.onclick = () => {
        const lbl = (customStampInp.value || '').trim().slice(0, 40);
        if (!lbl) { customStampInp.focus(); return; }
        if (!Array.from(stampSel.options).some(o => o.value === lbl)) {
          const opt = document.createElement('option');
          opt.value = opt.textContent = lbl;
          stampSel.appendChild(opt);
          try {
            const cur = JSON.parse(localStorage.getItem('hivly:pdf-editor-stamps') || '[]');
            localStorage.setItem('hivly:pdf-editor-stamps', JSON.stringify([...new Set([...(Array.isArray(cur) ? cur : []), lbl])]));
          } catch (_) {}
        }
        customStampInp.value = '';
        placeStamp(lbl, state.color);
      };

      container.querySelector('#pe-add-img-btn').onclick = () => container.querySelector('#pe-img-inp').click();
      container.querySelector('#pe-img-inp').onchange = (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const rd = new FileReader();
        rd.onload = () => {
          const im = new Image();
          im.onload = () => {
            pushUndo();
            const pg = getCurrentPage();
            const item = { id: uid(), type: 'image', x: 0.25, y: 0.25, w: 0.3, h: 0.3 * (im.naturalHeight / Math.max(1, im.naturalWidth)), dataUrl: rd.result, _img: im };
            pg.items.push(item);
            state.selectedId = item.id;
            renderOverlay();
            renderInspector();
          };
          im.src = rd.result;
        };
        rd.readAsDataURL(f);
      };

      // Pointer drawing / dragging / selecting
      let dragState = null;
      const getNormPos = (e) => {
        const r = overCanvas.getBoundingClientRect();
        return {
          x: Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width))),
          y: Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height))),
          px: e.clientX - r.left,
          py: e.clientY - r.top
        };
      };

      overCanvas.onpointerdown = (e) => {
        overCanvas.setPointerCapture(e.pointerId);
        const pos = getNormPos(e);
        const pg = getCurrentPage();
        const W = overCanvas.width, H = overCanvas.height;

        if (state.tool === 'select') {
          // Check bottom-right resize handle of currently selected item first
          if (state.selectedId) {
            const sel = pg.items.find(x => x.id === state.selectedId);
            if (sel) {
              const bx = getItemBBox(sel, W, H);
              const hx = bx.x + bx.w, hy = bx.y + bx.h;
              if (pos.px >= hx - 8 && pos.px <= hx + 14 && pos.py >= hy - 8 && pos.py <= hy + 14) {
                pushUndo();
                dragState = {
                  mode: 'resize',
                  item: sel,
                  startX: pos.x,
                  startY: pos.y,
                  origW: sel.w || 0.1,
                  origH: sel.h || 0.05,
                  origFontSize: sel.fontSize || 18,
                  origPoints: sel.points ? sel.points.map(p => ({ ...p })) : null,
                  bxNorm: { x: bx.x / W, y: bx.y / H, w: Math.max(0.02, bx.w / W), h: Math.max(0.02, bx.h / H) }
                };
                return;
              }
            }
          }

          let hit = null;
          for (let i = pg.items.length - 1; i >= 0; i--) {
            const b = getItemBBox(pg.items[i], W, H);
            if (pos.px >= b.x - 6 && pos.px <= b.x + b.w + 6 && pos.py >= b.y - 6 && pos.py <= b.y + b.h + 6) {
              hit = pg.items[i];
              break;
            }
          }
          state.selectedId = hit ? hit.id : null;
          renderOverlay();
          renderInspector();
          if (hit) {
            pushUndo();
            dragState = { mode: 'move', item: hit, startX: pos.x, startY: pos.y, origPoints: hit.points ? hit.points.map(p => ({ ...p })) : null, origX: hit.x, origY: hit.y };
          }
          return;
        }

        if (state.tool === 'eraser') {
          let hitIdx = -1;
          for (let i = pg.items.length - 1; i >= 0; i--) {
            const b = getItemBBox(pg.items[i], W, H);
            if (pos.px >= b.x - 6 && pos.px <= b.x + b.w + 6 && pos.py >= b.y - 6 && pos.py <= b.y + b.h + 6) {
              hitIdx = i;
              break;
            }
          }
          if (hitIdx >= 0) {
            pushUndo();
            pg.items.splice(hitIdx, 1);
            state.selectedId = null;
            renderOverlay();
            renderInspector();
            renderPageStrip();
          }
          dragState = { mode: 'erase' };
          return;
        }

        if (state.tool === 'text') {
          pushUndo();
          const item = {
            id: uid(),
            type: 'text',
            x: pos.x,
            y: pos.y,
            text: 'Editable Text',
            fontSize: state.fontSize,
            fontFamily: fontFamilySel.value || 'Helvetica',
            whiteout: textBgCb.checked,
            opacity: state.opacity,
            color: state.color
          };
          pg.items.push(item);
          state.selectedId = item.id;
          renderOverlay();
          renderInspector();
          renderPageStrip();
          const txtInp = inspector.querySelector('#pe-ins-text');
          if (txtInp) { txtInp.focus(); txtInp.select(); }
          return;
        }

        pushUndo();
        if (state.tool === 'pen' || state.tool === 'highlight') {
          const item = { id: uid(), type: state.tool, color: state.color, opacity: state.opacity, size: state.tool === 'highlight' ? Math.max(12, state.size * 3) : state.size, points: [{ x: pos.x, y: pos.y }] };
          pg.items.push(item);
          dragState = { mode: 'draw-pen', item };
        } else {
          const item = {
            id: uid(),
            type: state.tool,
            x: pos.x,
            y: pos.y,
            w: 0.01,
            h: 0.01,
            color: state.color,
            filled: fillCb.checked,
            opacity: state.opacity,
            size: state.size,
            url: state.tool === 'link' ? 'https://example.com' : undefined,
            text: state.tool === 'link' ? 'Visit Link' : undefined
          };
          pg.items.push(item);
          dragState = { mode: 'draw-box', item, startX: pos.x, startY: pos.y };
        }
        renderOverlay();
        renderPageStrip();
      };

      overCanvas.onpointermove = (e) => {
        if (!dragState) return;
        const pos = getNormPos(e);
        const pg = getCurrentPage();
        const W = overCanvas.width, H = overCanvas.height;
        if (dragState.mode === 'erase') {
          for (let i = pg.items.length - 1; i >= 0; i--) {
            const b = getItemBBox(pg.items[i], W, H);
            if (pos.px >= b.x - 6 && pos.px <= b.x + b.w + 6 && pos.py >= b.y - 6 && pos.py <= b.y + b.h + 6) {
              pg.items.splice(i, 1);
              renderPageStrip();
              break;
            }
          }
          renderOverlay();
          return;
        }
        const it = dragState.item;
        if (dragState.mode === 'resize') {
          const dx = pos.x - dragState.startX, dy = pos.y - dragState.startY;
          if (it.type === 'text') {
            it.fontSize = Math.max(8, Math.min(120, Math.round(dragState.origFontSize * Math.max(0.3, 1 + dy * 4))));
          } else if (dragState.origPoints) {
            const b = dragState.bxNorm;
            const sx = Math.max(0.2, (b.w + dx) / b.w);
            const sy = Math.max(0.2, (b.h + dy) / b.h);
            it.points = dragState.origPoints.map(p => ({
              x: b.x + (p.x - b.x) * sx,
              y: b.y + (p.y - b.y) * sy
            }));
          } else if (it.type === 'arrow') {
            it.w = dragState.origW + dx;
            it.h = dragState.origH + dy;
          } else {
            it.w = Math.max(0.02, dragState.origW + dx);
            it.h = Math.max(0.02, dragState.origH + dy);
          }
        } else if (dragState.mode === 'move') {
          const dx = pos.x - dragState.startX, dy = pos.y - dragState.startY;
          if (dragState.origPoints) {
            it.points = dragState.origPoints.map(p => ({ x: p.x + dx, y: p.y + dy }));
          } else {
            it.x = dragState.origX + dx;
            it.y = dragState.origY + dy;
          }
        } else if (dragState.mode === 'draw-pen') {
          it.points.push({ x: pos.x, y: pos.y });
        } else if (dragState.mode === 'draw-box') {
          if (it.type === 'arrow') {
            it.w = pos.x - dragState.startX;
            it.h = pos.y - dragState.startY;
          } else {
            it.x = Math.min(dragState.startX, pos.x);
            it.y = Math.min(dragState.startY, pos.y);
            it.w = Math.max(0.02, Math.abs(pos.x - dragState.startX));
            it.h = Math.max(0.02, Math.abs(pos.y - dragState.startY));
          }
        }
        renderOverlay();
      };

      overCanvas.onpointerup = () => {
        if (!dragState) return;
        const item = dragState.item;
        if (dragState.mode === 'draw-box' && (item.type === 'link')) {
          if (item.w < 0.04) item.w = 0.22;
          if (item.h < 0.03) item.h = 0.045;
          state.selectedId = item.id;
          renderOverlay();
          renderInspector();
          const urlInp = inspector.querySelector('#pe-ins-url');
          if (urlInp) { urlInp.focus(); urlInp.select(); }
        } else if (dragState.mode !== 'draw-pen') {
          state.selectedId = item.id;
          renderOverlay();
          renderInspector();
        }
        dragState = null;
      };

      // Undo / Redo / Page nav / Zoom / Page edits
      container.querySelector('#pe-undo').onclick = () => {
        if (!state.undoStack.length) return;
        state.redoStack.push(cloneItems());
        applySnapshot(state.undoStack.pop());
      };
      container.querySelector('#pe-redo').onclick = () => {
        if (!state.redoStack.length) return;
        state.undoStack.push(cloneItems());
        applySnapshot(state.redoStack.pop());
      };
      container.querySelector('#pe-prev-pg').onclick = () => { if (state.currentPageIdx > 0) { state.currentPageIdx--; state.selectedId = null; renderPage(); } };
      container.querySelector('#pe-next-pg').onclick = () => { if (state.currentPageIdx < getActivePages().length - 1) { state.currentPageIdx++; state.selectedId = null; renderPage(); } };
      container.querySelector('#pe-rotate-pg').onclick = () => { pushUndo(); getCurrentPage().rotation = (getCurrentPage().rotation + 90) % 360; renderPage(); };
      container.querySelector('#pe-add-pg').onclick = () => {
        pushUndo();
        const cur = getCurrentPage();
        const idx = state.pages.indexOf(cur);
        state.pages.splice(idx + 1, 0, { srcPageIndex: -1, rotation: 0, widthPt: cur.widthPt || 612, heightPt: cur.heightPt || 792, deleted: false, items: [] });
        state.currentPageIdx++;
        renderPage();
      };
      container.querySelector('#pe-del-pg').onclick = () => {
        if (getActivePages().length <= 1) return;
        pushUndo();
        getCurrentPage().deleted = true;
        state.currentPageIdx = Math.max(0, state.currentPageIdx - 1);
        renderPage();
      };
      container.querySelector('#pe-zoom-in').onclick = () => { state.zoom = Math.min(2.5, +(state.zoom + 0.25).toFixed(2)); renderPage(); };
      container.querySelector('#pe-zoom-out').onclick = () => { state.zoom = Math.max(0.5, +(state.zoom - 0.25).toFixed(2)); renderPage(); };

      // Keyboard shortcuts (Delete, Ctrl+Z, Ctrl+Y, Esc)
      if (!container.dataset.keysBound) {
        container.dataset.keysBound = '1';
        document.addEventListener('keydown', (e) => {
          if (!document.body.contains(container)) return;
          const t = e.target;
          if (t && (/^(INPUT|TEXTAREA|SELECT)$/i.test(t.tagName) || t.isContentEditable)) return;
          if ((e.key === 'Delete' || e.key === 'Backspace') && state.selectedId) {
            e.preventDefault();
            pushUndo();
            const pg = getCurrentPage();
            pg.items = pg.items.filter(x => x.id !== state.selectedId);
            state.selectedId = null;
            renderOverlay();
            renderInspector();
            renderPageStrip();
          } else if (e.key === 'Escape' && state.selectedId) {
            state.selectedId = null;
            renderOverlay();
            renderInspector();
          } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
            e.preventDefault();
            container.querySelector('#pe-undo')?.click();
          } else if ((e.metaKey || e.ctrlKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
            e.preventDefault();
            container.querySelector('#pe-redo')?.click();
          }
        });
      }

      async function buildEditedPdfBytes() {
        const srcDoc = await PDFLib.PDFDocument.load(sourceBytes);
        const outDoc = await PDFLib.PDFDocument.create();
        const fonts = {
          Helvetica: await outDoc.embedFont(PDFLib.StandardFonts.HelveticaBold),
          TimesRoman: await outDoc.embedFont(PDFLib.StandardFonts.TimesRomanBold),
          Courier: await outDoc.embedFont(PDFLib.StandardFonts.CourierBold)
        };

        for (const pgModel of getActivePages()) {
          let outPage;
          if (pgModel.srcPageIndex >= 0) {
            const [copied] = await outDoc.copyPages(srcDoc, [pgModel.srcPageIndex]);
            if (pgModel.rotation) copied.setRotation(PDFLib.degrees((copied.getRotation().angle + pgModel.rotation) % 360));
            outPage = outDoc.addPage(copied);
          } else {
            outPage = outDoc.addPage([pgModel.widthPt || 612, pgModel.heightPt || 792]);
          }

          const { width: PW, height: PH } = outPage.getSize();
          const items = pgModel.items || [];

          const needsOverlayPng = items.some(it => it.type === 'pen' || it.type === 'highlight' || it.type === 'arrow' || it.type === 'circle' || it.type === 'rect');
          if (needsOverlayPng) {
            const cv = document.createElement('canvas');
            const sc = 2;
            cv.width = Math.max(1, Math.floor(PW * sc));
            cv.height = Math.max(1, Math.floor(PH * sc));
            const ctx = cv.getContext('2d');
            const prevZoom = state.zoom;
            state.zoom = sc;
            items.filter(it => it.type === 'pen' || it.type === 'highlight' || it.type === 'arrow' || it.type === 'circle' || it.type === 'rect')
              .forEach(it => drawItem(ctx, it, cv.width, cv.height, false));
            state.zoom = prevZoom;
            const pngBytes = await fetch(cv.toDataURL('image/png')).then(r => r.arrayBuffer());
            const emb = await outDoc.embedPng(pngBytes);
            outPage.drawImage(emb, { x: 0, y: 0, width: PW, height: PH });
          }

          for (const it of items) {
            const alpha = typeof it.opacity === 'number' ? it.opacity : 1;
            if (it.type === 'redact') {
              const c = hexToRgbNorm(it.color || '#000000');
              outPage.drawRectangle({
                x: it.x * PW,
                y: PH - (it.y + it.h) * PH,
                width: it.w * PW,
                height: it.h * PH,
                color: PDFLib.rgb(c.r, c.g, c.b),
                opacity: alpha
              });
            } else if (it.type === 'text') {
              const c = hexToRgbNorm(it.color || '#000000');
              const fs = it.fontSize || 18;
              const font = fonts[it.fontFamily] || fonts.Helvetica;
              if (it.whiteout) {
                const tw = font.widthOfTextAtSize(it.text || '', fs);
                outPage.drawRectangle({
                  x: it.x * PW - 3,
                  y: PH - it.y * PH - fs * 1.15 - 2,
                  width: tw + 6,
                  height: fs * 1.2 + 4,
                  color: PDFLib.rgb(1, 1, 1)
                });
              }
              outPage.drawText(it.text || '', {
                x: it.x * PW,
                y: PH - it.y * PH - fs,
                size: fs,
                font,
                color: PDFLib.rgb(c.r, c.g, c.b),
                opacity: alpha
              });
            } else if (it.type === 'image' && it.dataUrl) {
              const bytes = await fetch(it.dataUrl).then(r => r.arrayBuffer());
              const emb = /image\/png/i.test(it.dataUrl) ? await outDoc.embedPng(bytes) : await outDoc.embedJpg(bytes);
              outPage.drawImage(emb, {
                x: it.x * PW,
                y: PH - (it.y + it.h) * PH,
                width: it.w * PW,
                height: it.h * PH,
                opacity: alpha
              });
            } else if (it.type === 'link') {
              const x1 = it.x * PW;
              const y1 = PH - (it.y + it.h) * PH;
              const x2 = x1 + it.w * PW;
              const y2 = PH - it.y * PH;
              if (it.text) {
                const c = hexToRgbNorm(it.color || '#1d4ed8');
                outPage.drawText(it.text, { x: x1 + 4, y: (y1 + y2) / 2 - 5, size: 11, font: fonts.Helvetica, color: PDFLib.rgb(c.r, c.g, c.b), opacity: alpha });
              }
              const annotRef = outDoc.context.register(outDoc.context.obj({
                Type: 'Annot',
                Subtype: 'Link',
                Rect: [x1, y1, x2, y2],
                Border: [0, 0, 0],
                A: {
                  Type: 'Action',
                  S: 'URI',
                  URI: PDFLib.PDFString.of(it.url || 'https://hivly.live/')
                }
              }));
              let annots = outPage.node.lookup(PDFLib.PDFName.of('Annots'), PDFLib.PDFArray);
              if (!annots) {
                annots = outDoc.context.obj([]);
                outPage.node.set(PDFLib.PDFName.of('Annots'), annots);
              }
              annots.push(annotRef);
            }
          }
        }
        return await outDoc.save();
      }

      // Live Preview Modal
      container.querySelector('#pe-preview-btn').onclick = async () => {
        const prevBtn = container.querySelector('#pe-preview-btn');
        prevBtn.disabled = true;
        prevBtn.textContent = 'Rendering Preview...';
        try {
          const savedBytes = await buildEditedPdfBytes();
          const previewDoc = await pdfjs.getDocument({ data: new Uint8Array(savedBytes) }).promise;
          let modal = document.getElementById('pe-preview-modal');
          if (modal) modal.remove();
          modal = document.createElement('div');
          modal.id = 'pe-preview-modal';
          modal.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.75);backdrop-filter:blur(6px);padding:24px;';
          modal.innerHTML = `
            <div style="width:100%;max-width:860px;max-height:90vh;display:flex;flex-direction:column;border-radius:16px;border:1px solid var(--rule);background:var(--card);color:var(--ink);overflow:hidden;box-shadow:0 25px 50px -12px rgba(0,0,0,0.6);">
              <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid var(--rule);">
                <span style="font-weight:700;font-size:14px;">Edited PDF Preview (${previewDoc.numPages} page${previewDoc.numPages > 1 ? 's' : ''})</span>
                <div style="display:flex;gap:8px;align-items:center;">
                  <button id="pe-prev-dl" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)]">Download PDF</button>
                  <button id="pe-prev-close" type="button" class="px-2.5 py-1.5 rounded-lg text-xs border border-[var(--rule)]">Close</button>
                </div>
              </div>
              <div id="pe-prev-pages" style="flex:1;overflow-y:auto;padding:20px;display:flex;flex-direction:column;align-items:center;gap:16px;background:rgba(0,0,0,0.25);"></div>
            </div>
          `;
          document.body.appendChild(modal);
          modal.querySelector('#pe-prev-close').onclick = () => modal.remove();
          modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
          modal.querySelector('#pe-prev-dl').onclick = () => triggerDownload(new Blob([savedBytes], { type: 'application/pdf' }), `edited-${state.filename}`);
          const holder = modal.querySelector('#pe-prev-pages');
          for (let p = 1; p <= previewDoc.numPages; p++) {
            const pg = await previewDoc.getPage(p);
            const vp = pg.getViewport({ scale: 1.15 });
            const cv = document.createElement('canvas');
            cv.width = Math.floor(vp.width);
            cv.height = Math.floor(vp.height);
            cv.style.cssText = 'max-width:100%;height:auto;border-radius:8px;background:#fff;box-shadow:0 8px 24px rgba(0,0,0,0.35);';
            await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
            holder.appendChild(cv);
          }
        } finally {
          prevBtn.disabled = false;
          prevBtn.textContent = '👁️ Preview PDF';
        }
      };

      // Export PDF
      container.querySelector('#pe-export').onclick = async () => {
        const expBtn = container.querySelector('#pe-export');
        expBtn.disabled = true;
        expBtn.textContent = 'Exporting PDF...';
        try {
          const savedBytes = await buildEditedPdfBytes();
          triggerDownload(new Blob([savedBytes], { type: 'application/pdf' }), `edited-${state.filename}`);
        } finally {
          expBtn.disabled = false;
          expBtn.textContent = 'Export Edited PDF';
        }
      };

      renderPage();
    }
  }

  if (core && typeof core.registerSuite === 'function') {
    core.registerSuite('pdf-editor', initPdfEditor);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPdfEditor);
  } else {
    initPdfEditor();
  }
})(window.__hivlyCore);
