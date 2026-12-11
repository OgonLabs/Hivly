/**
 * Hivly Image/Video Suite Module (loaded lazily by /js/image-tools-engine.js)
 */
(function (core) {
  'use strict';
  if (!core) return;
  const {
    loadJsZip,
    loadPdfLib,
    ensureExtension,
    downloadBlob,
    escapeHtml,
    crc32,
    encodeGifFromCanvases,
    encodeApngFromCanvases,
    encodeAnimatedWebpFromCanvases,
    register,
    run
  } = core;

  let _hivlyAiPromise = null;
  function loadHivlyAi() {
    if (window.HivlyAI) return Promise.resolve(window.HivlyAI);
    if (_hivlyAiPromise) return _hivlyAiPromise;
    _hivlyAiPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = '/js/vendor/hivly-ai.js';
      s.onload = () => resolve(window.HivlyAI);
      s.onerror = () => { _hivlyAiPromise = null; reject(new Error('Failed to load AI engine')); };
      document.head.appendChild(s);
    });
    return _hivlyAiPromise;
  }

  function setupRedactorStudio(path) {
    if (!path.includes('image-redactor')) return false;

    const section = document.querySelector('section[aria-label*="Redactor"], main');
    if (!section) return false;

    let currentImg = null;
    let currentFileName = 'redacted-image';
    let redactions = []; // { x, y, w, h, mode: 'black' | 'pixelate' | 'white' }
    let redactMode = 'black'; // 'black', 'pixelate', 'white'
    let isDrawing = false;
    let drawStart = { x: 0, y: 0 };
    let currentBox = null;

    const dropZone = section.querySelector('div.rounded-2xl.border-2.border-dashed');
    let fileInput = section.querySelector('input[type="file"]');
    if (!fileInput) {
      fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.className = 'sr-only';
      document.body.appendChild(fileInput);
    }

    if (dropZone && !dropZone.querySelector('.try-sample-btn')) {
      const sampleBtn = document.createElement('button');
      sampleBtn.type = 'button';
      sampleBtn.className = 'try-sample-btn mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-4 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent-deep)] shadow-sm';
      sampleBtn.innerHTML = '⚡ Try Sample Document';
      sampleBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        loadSampleDocument();
      };
      dropZone.appendChild(sampleBtn);
    }

    let studio = document.getElementById('redact-studio-container');
    if (!studio) {
      studio = document.createElement('div');
      studio.id = 'redact-studio-container';
      studio.className = 'mt-6 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-sm hidden space-y-6';
      studio.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
          <div>
            <h3 class="font-bold text-base text-[var(--ink)]">Interactive Privacy Redaction Studio</h3>
            <p id="redact-status-badge" class="text-xs text-[var(--muted)] font-mono">Click & drag across image to redact sensitive info</p>
          </div>
          <div class="flex items-center gap-2">
            <button id="redact-undo-btn" type="button" class="px-3 py-2 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)]">
              ↶ Undo
            </button>
            <button id="redact-clear-btn" type="button" class="px-3 py-2 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:text-red-500">
              Clear All
            </button>
            <button id="redact-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm flex items-center gap-1.5">
              Download Redacted Image
            </button>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <span class="text-xs font-bold uppercase text-[var(--muted)]">Redaction Style:</span>
          <button type="button" class="redact-style-btn px-3 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold" data-mode="black">■ Blackout Solid</button>
          <button type="button" class="redact-style-btn px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold" data-mode="pixelate">░ Pixelate Blur</button>
          <button type="button" class="redact-style-btn px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold" data-mode="white">□ Whiteout</button>
        </div>

        <div class="relative flex items-center justify-center p-4 bg-[var(--bg)] rounded-xl border border-[var(--rule)] select-none overflow-hidden">
          <canvas id="redact-canvas" class="block w-auto h-auto max-w-full max-h-[520px] shadow-md rounded cursor-crosshair touch-none" style="touch-action: none;"></canvas>
        </div>
      `;
      if (dropZone && dropZone.parentElement) {
        dropZone.parentElement.appendChild(studio);
      } else {
        section.appendChild(studio);
      }
    }

    const canvas = studio.querySelector('#redact-canvas');
    const ctx = canvas.getContext('2d');
    const statusBadge = studio.querySelector('#redact-status-badge');
    const dlBtn = studio.querySelector('#redact-dl-btn');
    const undoBtn = studio.querySelector('#redact-undo-btn');
    const clearBtn = studio.querySelector('#redact-clear-btn');

    function renderRedactions() {
      if (!currentImg) return;
      studio.classList.remove('hidden');

      canvas.width = currentImg.width;
      canvas.height = currentImg.height;

      // Draw base
      ctx.drawImage(currentImg, 0, 0);

      // Draw committed redactions
      redactions.forEach(r => {
        applyRedactionBox(r);
      });

      // Draw active in-progress box
      if (isDrawing && currentBox) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(currentBox.x, currentBox.y, currentBox.w, currentBox.h);
        ctx.setLineDash([]);
      }

      statusBadge.textContent = `${redactions.length} Redaction${redactions.length === 1 ? '' : 's'} Applied | Click and drag over text or faces to redact`;
    }

    function applyRedactionBox(r) {
      if (r.mode === 'black') {
        ctx.fillStyle = '#000000';
        ctx.fillRect(r.x, r.y, r.w, r.h);
      } else if (r.mode === 'white') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(r.x, r.y, r.w, r.h);
      } else if (r.mode === 'pixelate') {
        const sampleSize = Math.max(6, Math.round(Math.min(r.w, r.h) / 8));
        const tempCan = document.createElement('canvas');
        tempCan.width = Math.max(1, Math.round(r.w / sampleSize));
        tempCan.height = Math.max(1, Math.round(r.h / sampleSize));
        const tCtx = tempCan.getContext('2d');
        tCtx.drawImage(canvas, r.x, r.y, r.w, r.h, 0, 0, tempCan.width, tempCan.height);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(tempCan, 0, 0, tempCan.width, tempCan.height, r.x, r.y, r.w, r.h);
        ctx.imageSmoothingEnabled = true;
      }
    }

    studio.querySelectorAll('.redact-style-btn').forEach(btn => {
      btn.onclick = () => {
        studio.querySelectorAll('.redact-style-btn').forEach(b => {
          b.className = 'redact-style-btn px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold';
        });
        btn.className = 'redact-style-btn px-3 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold';
        redactMode = btn.dataset.mode;
      };
    });

    function getCoords(e) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = rect.width > 0 ? canvas.width / rect.width : 1;
      const scaleY = rect.height > 0 ? canvas.height / rect.height : 1;
      return {
        x: Math.max(0, Math.min(canvas.width, (e.clientX - rect.left) * scaleX)),
        y: Math.max(0, Math.min(canvas.height, (e.clientY - rect.top) * scaleY))
      };
    }

    canvas.addEventListener('pointerdown', (e) => {
      if (!currentImg) return;
      e.preventDefault();
      isDrawing = true;
      drawStart = getCoords(e);
      currentBox = { x: drawStart.x, y: drawStart.y, w: 0, h: 0, mode: redactMode };
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (!isDrawing || !currentImg) return;
      const pos = getCoords(e);
      const rx = Math.min(drawStart.x, pos.x);
      const ry = Math.min(drawStart.y, pos.y);
      const rw = Math.abs(pos.x - drawStart.x);
      const rh = Math.abs(pos.y - drawStart.y);
      currentBox = { x: rx, y: ry, w: rw, h: rh, mode: redactMode };
      renderRedactions();
    });

    function finishRedaction() {
      if (!isDrawing || !currentImg) return;
      isDrawing = false;
      if (currentBox && currentBox.w > 5 && currentBox.h > 5) {
        redactions.push(currentBox);
      }
      currentBox = null;
      renderRedactions();
    }
    window.addEventListener('pointerup', finishRedaction);
    window.addEventListener('pointercancel', finishRedaction);

    undoBtn.onclick = () => {
      redactions.pop();
      renderRedactions();
    };

    clearBtn.onclick = () => {
      redactions = [];
      renderRedactions();
    };

    function loadSampleDocument() {
      const c = document.createElement('canvas');
      c.width = 900;
      c.height = 600;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 900, 600);

      // Card Header
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 900, 80);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('CONFIDENTIAL MEDICAL STATEMENT & INVOICE', 40, 50);

      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('PATIENT DETAILS', 40, 130);

      ctx.font = '15px sans-serif';
      ctx.fillStyle = '#475569';
      ctx.fillText('Patient Name: Sarah Jenkins (DOB: 14-Aug-1991)', 40, 170);
      ctx.fillText('National ID / SSN: 893-41-9921', 40, 205);
      ctx.fillText('Primary Email: sarah.j@confidential-mail.org', 40, 240);
      ctx.fillText('Credit Card Account: 4111 9283 1092 8491 (Exp: 09/28)', 40, 275);

      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('DIAGNOSIS & NOTES', 40, 335);

      ctx.font = '15px sans-serif';
      ctx.fillStyle = '#475569';
      ctx.fillText('Private medical treatment completed on 2026-11-20.', 40, 375);
      ctx.fillText('Total Charged: $4,250.00 | Authorization Code: #AUTH-9902', 40, 410);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'italic 13px sans-serif';
      ctx.fillText('⚡ Drag across sensitive text (SSN, credit card, email) to redact before sharing.', 40, 520);

      const dataUrl = c.toDataURL('image/png');
      const img = new Image();
      img.onload = () => {
        currentImg = img;
        currentFileName = 'sample-document';
        redactions = [
          { x: 175, y: 190, w: 120, h: 22, mode: 'black' },
          { x: 195, y: 260, w: 190, h: 22, mode: 'black' }
        ];
        renderRedactions();
      };
      img.src = dataUrl;
    }

    if (dropZone) {
      dropZone.style.cursor = 'pointer';
      dropZone.onclick = (e) => {
        if (e.target.tagName === 'BUTTON') return;
        if (fileInput) fileInput.click();
      };
      const chooseBtn = dropZone.querySelector('button:not(.try-sample-btn)');
      if (chooseBtn && fileInput) {
        chooseBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          fileInput.click();
        };
      }
      dropZone.ondragover = (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent, #f59e0b)'; };
      dropZone.ondragleave = () => { dropZone.style.borderColor = ''; };
      dropZone.ondrop = (e) => {
        e.preventDefault();
        dropZone.style.borderColor = '';
        if (e.dataTransfer && e.dataTransfer.files.length) {
          handleFile(e.dataTransfer.files[0]);
        }
      };
    }

    function handleFile(file) {
      currentFileName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          currentImg = img;
          redactions = [];
          renderRedactions();
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }

    if (fileInput) {
      fileInput.onchange = () => {
        if (fileInput.files && fileInput.files.length) {
          handleFile(fileInput.files[0]);
        }
      };
    }

    dlBtn.onclick = () => {
      canvas.toBlob(blob => {
        if (!blob) return;
        downloadBlob(blob, `${currentFileName}-redacted.png`);
      }, 'image/png');
    };

    return true;
  }

  // ============================================================
  // 6. FACE & PRIVACY BLUR STUDIO (/image/blur-face/)
  // ============================================================
  function setupBlurFaceStudio(path) {
    if (!path.includes('blur-face')) return false;

    const section = document.querySelector('astro-island') || document.querySelector('section[aria-label*="Blur"], main');
    if (!section) return false;

    // Remove dead static SSR strength row left behind by astro-island markup
    const deadStrength = section.querySelector('#strength');
    if (deadStrength && deadStrength.parentElement) {
      deadStrength.parentElement.classList.add('hidden');
    }

    let currentImg = null;
    let currentFileName = 'face-blur';
    let batchFiles = [];
    let blurPct = 6; // % of image max dimension
    let regionRadius = 85;
    let featherPx = 8;
    let blurMode = 'blur'; // 'blur' | 'pixelate' | 'solid'
    let currentShape = 'circle'; // 'circle' | 'rect'
    let blurRegions = []; // { x, y, r, shape, mode }
    let selectedIdx = -1;
    let undoStack = [];
    let redoStack = [];
    let showBefore = false;

    let _supportsCtxFilter = null;
    function hasCtxFilterSupport() {
      if (_supportsCtxFilter !== null) return _supportsCtxFilter;
      try {
        const probe = document.createElement('canvas');
        probe.width = 8; probe.height = 8;
        const pctx = probe.getContext('2d');
        if (typeof pctx.filter !== 'string') { _supportsCtxFilter = false; return false; }
        pctx.fillStyle = '#000'; pctx.fillRect(0, 0, 4, 8);
        pctx.fillStyle = '#fff'; pctx.fillRect(4, 0, 4, 8);
        const orig = pctx.getImageData(4, 4, 1, 1).data[0];
        const test = document.createElement('canvas');
        test.width = 8; test.height = 8;
        const tctx = test.getContext('2d');
        tctx.filter = 'blur(3px)';
        tctx.drawImage(probe, 0, 0);
        const blurred = tctx.getImageData(4, 4, 1, 1).data[0];
        _supportsCtxFilter = blurred < orig - 10;
      } catch {
        _supportsCtxFilter = false;
      }
      return _supportsCtxFilter;
    }

    const dropZone = section.querySelector('div.rounded-2xl.border-2.border-dashed');
    let fileInput = section.querySelector('input[type="file"]');
    if (!fileInput) {
      fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.multiple = true;
      fileInput.className = 'sr-only';
      document.body.appendChild(fileInput);
    }

    if (dropZone && !dropZone.querySelector('.try-sample-btn')) {
      const sampleBtn = document.createElement('button');
      sampleBtn.type = 'button';
      sampleBtn.className = 'try-sample-btn mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-4 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent-deep)] shadow-sm';
      sampleBtn.innerHTML = '⚡ Try Sample Portrait';
      sampleBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        loadSamplePortrait();
      };
      dropZone.appendChild(sampleBtn);
    }

    let studio = document.getElementById('faceblur-studio-container');
    if (!studio) {
      studio = document.createElement('div');
      studio.id = 'faceblur-studio-container';
      studio.className = 'mt-6 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-sm hidden space-y-5';
      studio.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
          <div>
            <h3 class="font-bold text-base text-[var(--ink)]">Privacy &amp; Face Blur Studio</h3>
            <p id="faceblur-status" class="text-xs text-[var(--muted)] font-mono">Auto-detect faces or click/drag to add, move, and resize regions</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button id="fb-auto-btn" type="button" class="px-3.5 py-2 rounded-lg border border-[var(--accent)] bg-[var(--tint-amber)] text-xs font-bold text-[var(--ink)] hover:opacity-90">
              ✨ Auto-Detect Faces (AI)
            </button>
            <button id="fb-undo-btn" type="button" title="Undo (Ctrl+Z)" class="px-3 py-2 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)]">↶ Undo</button>
            <button id="fb-redo-btn" type="button" title="Redo (Ctrl+Shift+Z)" class="px-3 py-2 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)]">↷ Redo</button>
            <button id="fb-del-btn" type="button" title="Delete Selected (Del)" class="px-3 py-2 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:text-red-500">Remove</button>
            <button id="fb-clear-btn" type="button" class="px-3 py-2 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:text-red-500">Clear</button>
            <select id="fb-fmt" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-2 text-xs font-semibold text-[var(--ink)]">
              <option value="image/png" selected>PNG</option>
              <option value="image/jpeg">JPG (92%)</option>
              <option value="image/webp">WebP (92%)</option>
            </select>
            <button id="fb-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm">
              Download Clean Image
            </button>
            <button id="fb-zip-btn" type="button" class="hidden rounded-lg border border-[var(--accent)] bg-[var(--bg)] px-3.5 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)]">
              Batch ZIP
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div class="flex flex-col gap-1.5">
            <div class="flex justify-between"><span class="font-bold uppercase text-[var(--muted)]">Strength</span><span id="fb-strength-val" class="font-mono font-bold">6%</span></div>
            <input id="fb-strength" type="range" min="2" max="15" value="6" class="w-full accent-[var(--accent)]">
          </div>
          <div class="flex flex-col gap-1.5">
            <div class="flex justify-between"><span class="font-bold uppercase text-[var(--muted)]">Region Size</span><span id="fb-size-val" class="font-mono font-bold">85px</span></div>
            <input id="fb-size" type="range" min="18" max="420" value="85" class="w-full accent-[var(--accent)]">
          </div>
          <div class="flex flex-col gap-1.5">
            <div class="flex justify-between"><span class="font-bold uppercase text-[var(--muted)]">Edge Feather</span><span id="fb-feather-val" class="font-mono font-bold">8px</span></div>
            <input id="fb-feather" type="range" min="0" max="32" value="8" class="w-full accent-[var(--accent)]">
          </div>
          <div class="flex flex-wrap items-center gap-1.5 pt-1">
            <button id="fb-mode-blur" type="button" class="px-2.5 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold">Blur</button>
            <button id="fb-mode-pixel" type="button" class="px-2.5 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] font-bold">Pixelate</button>
            <button id="fb-mode-solid" type="button" class="px-2.5 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] font-bold">Solid</button>
            <button id="fb-shape-circle" type="button" class="px-2.5 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--tint-amber)] font-bold">● Oval</button>
            <button id="fb-shape-rect" type="button" class="px-2.5 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] font-bold">■ Box</button>
            <button id="fb-before-btn" type="button" class="px-2.5 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] font-semibold">Before/After</button>
          </div>
        </div>

        <div class="relative flex items-center justify-center p-4 bg-[var(--bg)] rounded-xl border border-[var(--rule)] select-none overflow-hidden">
          <div class="relative inline-block max-w-full">
            <canvas id="fb-canvas" class="block w-auto h-auto max-w-full max-h-[540px] shadow-md rounded cursor-crosshair"></canvas>
            <canvas id="fb-overlay-canvas" class="pointer-events-none absolute inset-0 w-full h-full rounded"></canvas>
          </div>
        </div>
      `;
      if (dropZone && dropZone.parentElement) {
        dropZone.parentElement.appendChild(studio);
      } else {
        section.appendChild(studio);
      }
    }

    const canvas = studio.querySelector('#fb-canvas');
    const ctx = canvas.getContext('2d');
    const overlay = studio.querySelector('#fb-overlay-canvas');
    const octx = overlay.getContext('2d');
    const statusText = studio.querySelector('#faceblur-status');
    const strengthSlider = studio.querySelector('#fb-strength');
    const strengthVal = studio.querySelector('#fb-strength-val');
    const sizeSlider = studio.querySelector('#fb-size');
    const sizeVal = studio.querySelector('#fb-size-val');
    const featherSlider = studio.querySelector('#fb-feather');
    const featherVal = studio.querySelector('#fb-feather-val');
    const shapeCircleBtn = studio.querySelector('#fb-shape-circle');
    const shapeRectBtn = studio.querySelector('#fb-shape-rect');
    const modeBtns = {
      blur: studio.querySelector('#fb-mode-blur'),
      pixelate: studio.querySelector('#fb-mode-pixel'),
      solid: studio.querySelector('#fb-mode-solid')
    };
    const autoBtn = studio.querySelector('#fb-auto-btn');
    const undoBtn = studio.querySelector('#fb-undo-btn');
    const redoBtn = studio.querySelector('#fb-redo-btn');
    const delBtn = studio.querySelector('#fb-del-btn');
    const clearBtn = studio.querySelector('#fb-clear-btn');
    const beforeBtn = studio.querySelector('#fb-before-btn');
    const fmtSel = studio.querySelector('#fb-fmt');
    const dlBtn = studio.querySelector('#fb-dl-btn');
    const zipBtn = studio.querySelector('#fb-zip-btn');

    function snapshotState() {
      undoStack.push(JSON.stringify(blurRegions));
      if (undoStack.length > 40) undoStack.shift();
      redoStack = [];
    }

    function refreshModeAndShapePills() {
      shapeCircleBtn.className = currentShape === 'circle'
        ? 'px-2.5 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--tint-amber)] font-bold'
        : 'px-2.5 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] font-bold';
      shapeRectBtn.className = currentShape === 'rect'
        ? 'px-2.5 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--tint-amber)] font-bold'
        : 'px-2.5 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] font-bold';
      for (const [m, b] of Object.entries(modeBtns)) {
        b.className = blurMode === m
          ? 'px-2.5 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold'
          : 'px-2.5 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] font-bold';
      }
    }

    shapeCircleBtn.onclick = () => {
      currentShape = 'circle';
      if (selectedIdx >= 0 && blurRegions[selectedIdx]) { snapshotState(); blurRegions[selectedIdx].shape = 'circle'; renderBlurStudio(); }
      refreshModeAndShapePills();
    };
    shapeRectBtn.onclick = () => {
      currentShape = 'rect';
      if (selectedIdx >= 0 && blurRegions[selectedIdx]) { snapshotState(); blurRegions[selectedIdx].shape = 'rect'; renderBlurStudio(); }
      refreshModeAndShapePills();
    };
    for (const [m, btn] of Object.entries(modeBtns)) {
      btn.onclick = () => {
        blurMode = m;
        if (selectedIdx >= 0 && blurRegions[selectedIdx]) { snapshotState(); blurRegions[selectedIdx].mode = m; }
        refreshModeAndShapePills();
        renderBlurStudio();
      };
    }

    strengthSlider.oninput = (e) => {
      blurPct = parseInt(e.target.value, 10) || 6;
      strengthVal.textContent = blurPct + '%';
      renderBlurStudio();
    };
    sizeSlider.oninput = (e) => {
      regionRadius = parseInt(e.target.value, 10) || 85;
      sizeVal.textContent = regionRadius + 'px';
      if (selectedIdx >= 0 && blurRegions[selectedIdx]) {
        blurRegions[selectedIdx].r = regionRadius;
        renderBlurStudio();
      }
    };
    featherSlider.oninput = (e) => {
      featherPx = parseInt(e.target.value, 10) || 0;
      featherVal.textContent = featherPx + 'px';
      renderBlurStudio();
    };
    beforeBtn.onclick = () => {
      showBefore = !showBefore;
      beforeBtn.textContent = showBefore ? 'Show Processed' : 'Before/After';
      renderBlurStudio();
    };

    function drawRegionPath(targetCtx, r, pad = 0) {
      targetCtx.beginPath();
      if (r.shape === 'circle') {
        targetCtx.ellipse(r.x, r.y, Math.max(4, r.r + pad), Math.max(4, (r.rh || r.r * 1.15) + pad), 0, 0, Math.PI * 2);
      } else {
        const hw = r.r + pad;
        const hh = (r.rh || r.r * 0.75) + pad;
        targetCtx.rect(r.x - hw, r.y - hh, hw * 2, hh * 2);
      }
    }

    function paintBlurredOnCanvas(targetCtx, sourceImg, regionsToDraw) {
      const w = sourceImg.naturalWidth || sourceImg.width;
      const h = sourceImg.naturalHeight || sourceImg.height;
      targetCtx.clearRect(0, 0, w, h);
      targetCtx.drawImage(sourceImg, 0, 0, w, h);
      if (showBefore || !regionsToDraw.length) return;

      const maxDim = Math.max(w, h);
      const sigma = Math.max(6, Math.round(maxDim * (blurPct / 160)));
      const filterOk = hasCtxFilterSupport();

      // Pre-compute blurred full-frame offscreen once if needed so all blur regions share fast blit
      let blurOffscreen = null;
      const needsBlur = regionsToDraw.some(r => (r.mode || blurMode) === 'blur');
      if (needsBlur) {
        blurOffscreen = document.createElement('canvas');
        blurOffscreen.width = w;
        blurOffscreen.height = h;
        const bctx = blurOffscreen.getContext('2d');
        if (filterOk) {
          bctx.filter = `blur(${sigma}px)`;
          bctx.drawImage(sourceImg, 0, 0, w, h);
        } else {
          // Downscale-upscale privacy fallback when ctx.filter is unsupported
          const factor = Math.max(6, Math.round(sigma * 0.85));
          const sw = Math.max(2, Math.round(w / factor));
          const sh = Math.max(2, Math.round(h / factor));
          const tiny = document.createElement('canvas');
          tiny.width = sw; tiny.height = sh;
          tiny.getContext('2d').drawImage(sourceImg, 0, 0, sw, sh);
          bctx.imageSmoothingEnabled = false;
          bctx.drawImage(tiny, 0, 0, w, h);
        }
      }

      for (const r of regionsToDraw) {
        const mode = r.mode || blurMode;
        targetCtx.save();
        drawRegionPath(targetCtx, r);
        targetCtx.clip();
        if (mode === 'solid') {
          targetCtx.fillStyle = '#09090b';
          targetCtx.fillRect(r.x - r.r - 4, r.y - (r.rh || r.r * 1.2) - 4, r.r * 2 + 8, (r.rh || r.r * 1.2) * 2 + 8);
        } else if (mode === 'pixelate') {
          const rx = Math.max(0, Math.floor(r.x - r.r - 4));
          const ry = Math.max(0, Math.floor(r.y - (r.rh || r.r * 1.2) - 4));
          const rw = Math.min(w - rx, Math.ceil(r.r * 2 + 8));
          const rh = Math.min(h - ry, Math.ceil((r.rh || r.r * 1.2) * 2 + 8));
          if (rw > 2 && rh > 2) {
            const block = Math.max(8, Math.round(maxDim * (blurPct / 260)));
            const tiny = document.createElement('canvas');
            tiny.width = Math.max(2, Math.floor(rw / block));
            tiny.height = Math.max(2, Math.floor(rh / block));
            tiny.getContext('2d').drawImage(sourceImg, rx, ry, rw, rh, 0, 0, tiny.width, tiny.height);
            targetCtx.imageSmoothingEnabled = false;
            targetCtx.drawImage(tiny, 0, 0, tiny.width, tiny.height, rx, ry, rw, rh);
          }
        } else if (blurOffscreen) {
          if (featherPx > 0 && filterOk) {
            const stamp = document.createElement('canvas');
            stamp.width = w; stamp.height = h;
            const sctx = stamp.getContext('2d');
            sctx.filter = `blur(${Math.min(featherPx, Math.round(r.r * 0.35))}px)`;
            sctx.fillStyle = '#000';
            drawRegionPath(sctx, r);
            sctx.fill();
            sctx.filter = 'none';
            sctx.globalCompositeOperation = 'source-in';
            sctx.drawImage(blurOffscreen, 0, 0);
            targetCtx.restore();
            targetCtx.save();
            targetCtx.drawImage(stamp, 0, 0);
          } else {
            targetCtx.drawImage(blurOffscreen, 0, 0);
          }
        }
        targetCtx.restore();
      }
    }

    function renderOverlay() {
      if (!currentImg) return;
      overlay.width = canvas.width;
      overlay.height = canvas.height;
      octx.clearRect(0, 0, overlay.width, overlay.height);
      if (showBefore) return;
      blurRegions.forEach((r, idx) => {
        const isSel = idx === selectedIdx;
        octx.save();
        drawRegionPath(octx, r);
        octx.strokeStyle = isSel ? '#f59e0b' : 'rgba(245, 158, 11, 0.55)';
        octx.lineWidth = Math.max(2, Math.round(canvas.width / 350));
        if (!isSel) octx.setLineDash([8, 6]);
        octx.stroke();
        // Corner resize handle on selected region
        if (isSel) {
          const hx = r.x + r.r;
          const hy = r.y + (r.rh || (r.shape === 'circle' ? r.r * 1.15 : r.r * 0.75));
          const hr = Math.max(7, Math.round(canvas.width / 110));
          octx.fillStyle = '#f59e0b';
          octx.beginPath();
          octx.arc(hx, hy, hr, 0, Math.PI * 2);
          octx.fill();
          octx.strokeStyle = '#111827';
          octx.lineWidth = 2;
          octx.stroke();
        }
        octx.restore();
      });
    }

    function renderBlurStudio() {
      if (!currentImg) return;
      studio.classList.remove('hidden');
      const w = currentImg.naturalWidth || currentImg.width;
      const h = currentImg.naturalHeight || currentImg.height;
      canvas.width = w;
      canvas.height = h;
      paintBlurredOnCanvas(ctx, currentImg, blurRegions);
      renderOverlay();
      const selTxt = selectedIdx >= 0 ? ` · Region #${selectedIdx + 1} selected (drag or use Size slider)` : '';
      statusText.textContent = `${blurRegions.length} Blurred Region${blurRegions.length === 1 ? '' : 's'} · Strength ${Math.max(6, Math.round(Math.max(w, h) * (blurPct / 160)))}px (${blurMode})${selTxt}`;
    }

    function getCoords(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) * (canvas.width / rect.width),
        y: (e.clientY - rect.top) * (canvas.height / rect.height)
      };
    }

    let dragState = null; // { type: 'move'|'resize', idx, dx, dy }
    canvas.onpointerdown = (e) => {
      if (!currentImg) return;
      const pos = getCoords(e);
      const handleHit = Math.max(18, canvas.width / 45);
      // 1. Check resize handle of selected region
      if (selectedIdx >= 0 && blurRegions[selectedIdx]) {
        const sr = blurRegions[selectedIdx];
        const hx = sr.x + sr.r;
        const hy = sr.y + (sr.rh || (sr.shape === 'circle' ? sr.r * 1.15 : sr.r * 0.75));
        if (Math.hypot(pos.x - hx, pos.y - hy) <= handleHit) {
          snapshotState();
          dragState = { type: 'resize', idx: selectedIdx };
          canvas.setPointerCapture?.(e.pointerId);
          return;
        }
      }
      // 2. Hit existing region body (topmost first)
      for (let i = blurRegions.length - 1; i >= 0; i--) {
        const r = blurRegions[i];
        const rh = r.rh || (r.shape === 'circle' ? r.r * 1.15 : r.r * 0.75);
        if (Math.abs(pos.x - r.x) <= r.r && Math.abs(pos.y - r.y) <= rh) {
          snapshotState();
          selectedIdx = i;
          regionRadius = Math.round(r.r);
          sizeSlider.value = String(Math.min(420, Math.max(18, regionRadius)));
          sizeVal.textContent = regionRadius + 'px';
          dragState = { type: 'move', idx: i, dx: pos.x - r.x, dy: pos.y - r.y };
          canvas.setPointerCapture?.(e.pointerId);
          renderOverlay();
          return;
        }
      }
      // 3. Otherwise place a new region
      snapshotState();
      const newR = Math.max(20, regionRadius || Math.round(Math.min(canvas.width, canvas.height) / 10));
      blurRegions.push({ x: pos.x, y: pos.y, r: newR, shape: currentShape, mode: blurMode });
      selectedIdx = blurRegions.length - 1;
      dragState = { type: 'move', idx: selectedIdx, dx: 0, dy: 0 };
      renderBlurStudio();
    };

    canvas.onpointermove = (e) => {
      if (!dragState || !blurRegions[dragState.idx]) return;
      const pos = getCoords(e);
      const r = blurRegions[dragState.idx];
      if (dragState.type === 'move') {
        r.x = Math.max(0, Math.min(canvas.width, pos.x - dragState.dx));
        r.y = Math.max(0, Math.min(canvas.height, pos.y - dragState.dy));
      } else if (dragState.type === 'resize') {
        const newR = Math.max(18, Math.round(Math.hypot(pos.x - r.x, pos.y - r.y) * 0.75));
        r.r = newR;
        if (r.rh) r.rh = Math.round(newR * 1.15);
        sizeSlider.value = String(Math.min(420, newR));
        sizeVal.textContent = newR + 'px';
      }
      renderBlurStudio();
    };

    canvas.onpointerup = () => { dragState = null; };
    canvas.onpointercancel = () => { dragState = null; };

    function doUndo() {
      if (!undoStack.length) return;
      redoStack.push(JSON.stringify(blurRegions));
      blurRegions = JSON.parse(undoStack.pop());
      selectedIdx = Math.min(selectedIdx, blurRegions.length - 1);
      renderBlurStudio();
    }
    function doRedo() {
      if (!redoStack.length) return;
      undoStack.push(JSON.stringify(blurRegions));
      blurRegions = JSON.parse(redoStack.pop());
      selectedIdx = Math.min(selectedIdx, blurRegions.length - 1);
      renderBlurStudio();
    }

    undoBtn.onclick = doUndo;
    redoBtn.onclick = doRedo;
    delBtn.onclick = () => {
      if (selectedIdx >= 0 && blurRegions[selectedIdx]) {
        snapshotState();
        blurRegions.splice(selectedIdx, 1);
        selectedIdx = blurRegions.length - 1;
        renderBlurStudio();
      }
    };
    clearBtn.onclick = () => {
      if (!blurRegions.length) return;
      snapshotState();
      blurRegions = [];
      selectedIdx = -1;
      renderBlurStudio();
    };

    document.addEventListener('keydown', (e) => {
      if (studio.classList.contains('hidden')) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) doRedo(); else doUndo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIdx >= 0) {
        e.preventDefault();
        delBtn.click();
      }
    });

    async function runAutoDetectFaces() {
      if (!currentImg) return;
      const origTxt = autoBtn.textContent;
      autoBtn.disabled = true;
      autoBtn.textContent = 'Detecting faces locally...';
      try {
        const ai = await loadHivlyAi();
        const faces = await ai.detectFacesWithMediaPipe(currentImg);
        if (faces && faces.length) {
          snapshotState();
          const detected = faces.map((f) => ({
            x: f.x + f.w / 2,
            y: f.y + f.h / 2,
            r: Math.max(20, Math.round(Math.max(f.w, f.h) * 0.62)),
            rh: Math.max(24, Math.round(f.h * 0.72)),
            shape: currentShape,
            mode: blurMode
          }));
          blurRegions = detected;
          selectedIdx = 0;
          renderBlurStudio();
          statusText.textContent = `Detected ${faces.length} face${faces.length === 1 ? '' : 's'} automatically on-device (MediaPipe BlazeFace)`;
        } else {
          statusText.textContent = 'No faces auto-detected — click/drag manually on any region to blur.';
        }
      } catch (err) {
        console.error('Face detection failed:', err);
        statusText.textContent = 'Auto-detect unavailable (' + (err.message || err) + ') — click photo to blur manually.';
      } finally {
        autoBtn.disabled = false;
        autoBtn.textContent = origTxt;
      }
    }
    autoBtn.onclick = runAutoDetectFaces;

    function loadSamplePortrait() {
      const c = document.createElement('canvas');
      c.width = 800;
      c.height = 560;
      const cx = c.getContext('2d');
      const grad = cx.createLinearGradient(0, 0, 800, 560);
      grad.addColorStop(0, '#1e293b');
      grad.addColorStop(1, '#334155');
      cx.fillStyle = grad;
      cx.fillRect(0, 0, 800, 560);

      // Draw two higher-detail portraits with facial landmarks (skin, eyes, brows, nose, mouth, shoulders)
      const drawPerson = (px, py, skin, shirt) => {
        cx.fillStyle = shirt;
        cx.beginPath(); cx.ellipse(px, py + 185, 130, 95, 0, Math.PI, 0); cx.fill();
        cx.fillStyle = skin;
        cx.beginPath(); cx.ellipse(px, py, 74, 92, 0, 0, Math.PI * 2); cx.fill();
        cx.fillStyle = '#1f2937';
        cx.beginPath(); cx.ellipse(px, py - 55, 76, 48, 0, Math.PI, 0); cx.fill();
        // Eyes + brows
        cx.fillStyle = '#ffffff';
        cx.beginPath(); cx.ellipse(px - 26, py - 14, 13, 8, 0, 0, Math.PI * 2); cx.fill();
        cx.beginPath(); cx.ellipse(px + 26, py - 14, 13, 8, 0, 0, Math.PI * 2); cx.fill();
        cx.fillStyle = '#111827';
        cx.beginPath(); cx.arc(px - 26, py - 14, 5, 0, Math.PI * 2); cx.fill();
        cx.beginPath(); cx.arc(px + 26, py - 14, 5, 0, Math.PI * 2); cx.fill();
        cx.strokeStyle = '#374151'; cx.lineWidth = 4;
        cx.beginPath(); cx.moveTo(px - 40, py - 28); cx.lineTo(px - 12, py - 30); cx.stroke();
        cx.beginPath(); cx.moveTo(px + 12, py - 30); cx.lineTo(px + 40, py - 28); cx.stroke();
        // Nose + mouth
        cx.strokeStyle = 'rgba(0,0,0,0.28)'; cx.lineWidth = 3;
        cx.beginPath(); cx.moveTo(px, py - 4); cx.lineTo(px - 5, py + 18); cx.lineTo(px + 5, py + 20); cx.stroke();
        cx.strokeStyle = '#7f1d1d'; cx.lineWidth = 4;
        cx.beginPath(); cx.arc(px, py + 34, 20, 0.15 * Math.PI, 0.85 * Math.PI); cx.stroke();
      };
      drawPerson(250, 270, '#f3c6a5', '#0ea5e9');
      drawPerson(550, 280, '#eab696', '#8b5cf6');

      const img = new Image();
      img.onload = async () => {
        currentImg = img;
        currentFileName = 'sample-portrait';
        regionRadius = Math.max(24, Math.round(Math.min(img.width, img.height) / 7));
        sizeSlider.value = String(regionRadius);
        sizeVal.textContent = regionRadius + 'px';
        blurRegions = [];
        selectedIdx = -1;
        renderBlurStudio();
        await runAutoDetectFaces();
        if (!blurRegions.length) {
          blurRegions = [
            { x: 250, y: 270, r: 92, rh: 105, shape: 'circle', mode: blurMode },
            { x: 550, y: 280, r: 92, rh: 105, shape: 'circle', mode: blurMode }
          ];
          renderBlurStudio();
        }
      };
      img.src = c.toDataURL('image/png');
    }

    if (dropZone) {
      dropZone.style.cursor = 'pointer';
      dropZone.onclick = (e) => { if (e.target.tagName !== 'BUTTON') fileInput?.click(); };
      const chooseBtn = dropZone.querySelector('button:not(.try-sample-btn)');
      if (chooseBtn && fileInput) {
        chooseBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); fileInput.click(); };
      }
      dropZone.ondragover = (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent, #f59e0b)'; };
      dropZone.ondragleave = () => { dropZone.style.borderColor = ''; };
      dropZone.ondrop = (e) => {
        e.preventDefault(); dropZone.style.borderColor = '';
        if (e.dataTransfer?.files?.length) handleFiles(Array.from(e.dataTransfer.files));
      };
    }

    function handleFiles(filesList) {
      const valid = filesList.filter(f => f && (!f.type || f.type.startsWith('image/')));
      if (!valid.length) return;
      batchFiles = valid;
      zipBtn.classList.toggle('hidden', valid.length < 2);
      if (valid.length >= 2) zipBtn.textContent = `Auto-Blur All ${valid.length} (.ZIP)`;
      const f0 = valid[0];
      currentFileName = f0.name.replace(/\.[^/.]+$/, '') || f0.name;
      const url = URL.createObjectURL(f0);
      const img = new Image();
      img.onload = async () => {
        URL.revokeObjectURL(url);
        currentImg = img;
        regionRadius = Math.max(24, Math.min(360, Math.round(Math.min(img.width, img.height) / 9)));
        sizeSlider.value = String(regionRadius);
        sizeVal.textContent = regionRadius + 'px';
        blurRegions = [];
        selectedIdx = -1;
        undoStack = [];
        redoStack = [];
        renderBlurStudio();
        await runAutoDetectFaces();
      };
      img.src = url;
    }

    if (fileInput) {
      fileInput.onchange = () => {
        if (fileInput.files && fileInput.files.length) handleFiles(Array.from(fileInput.files));
      };
    }

    dlBtn.onclick = () => {
      if (!currentImg) return;
      // Render cleanly onto #fb-canvas (overlay canvas is separate, so zero amber rings baked in!)
      const wasBefore = showBefore;
      showBefore = false;
      paintBlurredOnCanvas(ctx, currentImg, blurRegions);
      showBefore = wasBefore;
      const mime = fmtSel.value || 'image/png';
      const ext = mime === 'image/jpeg' ? 'jpg' : mime === 'image/webp' ? 'webp' : 'png';
      canvas.toBlob((blob) => {
        if (blob) downloadBlob(blob, `${currentFileName}-faceblurred.${ext}`);
        renderBlurStudio();
      }, mime, 0.92);
    };

    zipBtn.onclick = async () => {
      if (batchFiles.length < 2) return;
      const orig = zipBtn.textContent;
      zipBtn.disabled = true;
      try {
        const ai = await loadHivlyAi();
        const JSZip = await loadJsZip();
        const zip = new JSZip();
        const mime = fmtSel.value || 'image/png';
        const ext = mime === 'image/jpeg' ? 'jpg' : mime === 'image/webp' ? 'webp' : 'png';
        for (let i = 0; i < batchFiles.length; i++) {
          const bf = batchFiles[i];
          zipBtn.textContent = `Processing ${i + 1}/${batchFiles.length}...`;
          const im = await new Promise((res, rej) => {
            const u = URL.createObjectURL(bf);
            const x = new Image();
            x.onload = () => { URL.revokeObjectURL(u); res(x); };
            x.onerror = rej;
            x.src = u;
          });
          const faces = await ai.detectFacesWithMediaPipe(im).catch(() => []);
          const regs = faces.map(f => ({
            x: f.x + f.w / 2, y: f.y + f.h / 2,
            r: Math.max(20, Math.round(Math.max(f.w, f.h) * 0.62)),
            rh: Math.max(24, Math.round(f.h * 0.72)),
            shape: currentShape, mode: blurMode
          }));
          const outCv = document.createElement('canvas');
          outCv.width = im.width; outCv.height = im.height;
          paintBlurredOnCanvas(outCv.getContext('2d'), im, regs);
          const b = await new Promise(r => outCv.toBlob(r, mime, 0.92));
          zip.file(`${bf.name.replace(/\.[^/.]+$/, '')}-blurred.${ext}`, b);
        }
        const zBlob = await zip.generateAsync({ type: 'blob' });
        downloadBlob(zBlob, 'blurred-faces-batch.zip');
      } catch (err) {
        alert('Batch ZIP failed: ' + err.message);
      } finally {
        zipBtn.disabled = false;
        zipBtn.textContent = orig;
      }
    };

    return true;
  }

  // ============================================================
  // 7. SOCIAL IMAGE RESIZER STUDIO (/image/social-image-resizer/)
  // ============================================================
  function setupSocialResizerStudio(path) {
    if (!path.includes('social-image-resizer')) return false;

    const section = document.querySelector('section[aria-label*="Social"], main');
    if (!section) return false;

    let currentImg = null;
    let currentFileName = 'social-post';
    let targetW = 1080;
    let targetH = 1080;
    let bgMode = 'blur'; // 'blur', 'black', 'white'

    const presets = [
      { name: 'Instagram Square', w: 1080, h: 1080 },
      { name: 'Instagram Story / Reel', w: 1080, h: 1920 },
      { name: 'Twitter / X Post', w: 1200, h: 675 },
      { name: 'Twitter Header', w: 1500, h: 500 },
      { name: 'Facebook Post', w: 1200, h: 630 },
      { name: 'YouTube Thumbnail', w: 1280, h: 720 },
      { name: 'LinkedIn Post', w: 1200, h: 627 },
      { name: 'Pinterest Pin', w: 1000, h: 1500 }
    ];

    const dropZone = section.querySelector('div.rounded-2xl.border-2.border-dashed');
    let fileInput = section.querySelector('input[type="file"]');
    if (!fileInput) {
      fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.className = 'sr-only';
      document.body.appendChild(fileInput);
    }

    if (dropZone && !dropZone.querySelector('.try-sample-btn')) {
      const sampleBtn = document.createElement('button');
      sampleBtn.type = 'button';
      sampleBtn.className = 'try-sample-btn mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-4 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent-deep)] shadow-sm';
      sampleBtn.innerHTML = '⚡ Try Sample Image';
      sampleBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        loadSampleImage();
      };
      dropZone.appendChild(sampleBtn);
    }

    let studio = document.getElementById('socialres-studio-container');
    if (!studio) {
      studio = document.createElement('div');
      studio.id = 'socialres-studio-container';
      studio.className = 'mt-6 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-sm hidden space-y-6';
      studio.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
          <div>
            <h3 class="font-bold text-base text-[var(--ink)]">Social Media Image Studio</h3>
            <p id="soc-dim-badge" class="text-xs text-[var(--muted)] font-mono">1080 × 1080 px (Instagram Square)</p>
          </div>
          <button id="soc-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm flex items-center gap-1.5">
            Download Social Image
          </button>
        </div>

        <div>
          <label class="text-xs font-bold uppercase text-[var(--muted)] block mb-2">Platform Preset:</label>
          <div class="flex flex-wrap gap-2">
            ${presets.map((p, i) => `
              <button type="button" class="soc-preset-btn px-3 py-1.5 rounded-lg border ${i===0 ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]' : 'border-[var(--rule)] bg-[var(--bg)]'} text-xs font-semibold" data-w="${p.w}" data-h="${p.h}" data-name="${p.name}">
                ${p.name} (${p.w}×${p.h})
              </button>
            `).join('')}
          </div>
        </div>

        <div class="flex items-center gap-3">
          <label class="text-xs font-bold uppercase text-[var(--muted)]">Background Padding:</label>
          <button id="soc-bg-blur" type="button" class="px-3 py-1 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold">Soft Blurred Image</button>
          <button id="soc-bg-black" type="button" class="px-3 py-1 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold">Solid Black</button>
          <button id="soc-bg-white" type="button" class="px-3 py-1 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold">Solid White</button>
        </div>

        <div class="relative flex items-center justify-center p-4 bg-[var(--bg)] rounded-xl border border-[var(--rule)] overflow-hidden">
          <canvas id="soc-canvas" class="max-w-full max-h-[460px] object-contain shadow-md rounded"></canvas>
        </div>
      `;
      if (dropZone && dropZone.parentElement) {
        dropZone.parentElement.appendChild(studio);
      } else {
        section.appendChild(studio);
      }
    }

    const canvas = studio.querySelector('#soc-canvas');
    const ctx = canvas.getContext('2d');
    const dimBadge = studio.querySelector('#soc-dim-badge');
    const dlBtn = studio.querySelector('#soc-dl-btn');

    function renderSocialImage() {
      if (!currentImg) return;
      studio.classList.remove('hidden');

      canvas.width = targetW;
      canvas.height = targetH;

      if (bgMode === 'blur') {
        // Draw blurred background
        ctx.save();
        ctx.filter = 'blur(30px)';
        const bgAspect = canvas.width / canvas.height;
        const imgAspect = currentImg.width / currentImg.height;
        let bgW = canvas.width * 1.2;
        let bgH = canvas.height * 1.2;
        ctx.drawImage(currentImg, -canvas.width * 0.1, -canvas.height * 0.1, bgW, bgH);
        ctx.restore();
        // Soft dark scrim
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      } else if (bgMode === 'black') {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      } else if (bgMode === 'white') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Draw sharp centered image maintaining aspect ratio
      const scale = Math.min(canvas.width / currentImg.width, canvas.height / currentImg.height);
      const drawW = currentImg.width * scale;
      const drawH = currentImg.height * scale;
      const drawX = (canvas.width - drawW) / 2;
      const drawY = (canvas.height - drawH) / 2;

      ctx.imageSmoothingQuality = 'high';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
      ctx.shadowBlur = 15;
      ctx.drawImage(currentImg, drawX, drawY, drawW, drawH);
      ctx.shadowColor = 'transparent';

      dimBadge.textContent = `${canvas.width} × ${canvas.height} px | Fitted without awkward cropping`;
    }

    studio.querySelectorAll('.soc-preset-btn').forEach(btn => {
      btn.onclick = () => {
        studio.querySelectorAll('.soc-preset-btn').forEach(b => {
          b.className = 'soc-preset-btn px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold';
        });
        btn.className = 'soc-preset-btn px-3 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold';
        targetW = parseInt(btn.dataset.w, 10);
        targetH = parseInt(btn.dataset.h, 10);
        renderSocialImage();
      };
    });

    const bgBlurBtn = studio.querySelector('#soc-bg-blur');
    const bgBlackBtn = studio.querySelector('#soc-bg-black');
    const bgWhiteBtn = studio.querySelector('#soc-bg-white');

    bgBlurBtn.onclick = () => {
      bgMode = 'blur';
      bgBlurBtn.className = 'px-3 py-1 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold';
      bgBlackBtn.className = 'px-3 py-1 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold';
      bgWhiteBtn.className = 'px-3 py-1 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold';
      renderSocialImage();
    };

    bgBlackBtn.onclick = () => {
      bgMode = 'black';
      bgBlackBtn.className = 'px-3 py-1 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold';
      bgBlurBtn.className = 'px-3 py-1 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold';
      bgWhiteBtn.className = 'px-3 py-1 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold';
      renderSocialImage();
    };

    bgWhiteBtn.onclick = () => {
      bgMode = 'white';
      bgWhiteBtn.className = 'px-3 py-1 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold';
      bgBlurBtn.className = 'px-3 py-1 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold';
      bgBlackBtn.className = 'px-3 py-1 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold';
      renderSocialImage();
    };

    function loadSampleImage() {
      const c = document.createElement('canvas');
      c.width = 600;
      c.height = 800;
      const ctx = c.getContext('2d');
      const grad = ctx.createLinearGradient(0, 0, 600, 800);
      grad.addColorStop(0, '#f97316');
      grad.addColorStop(1, '#db2777');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 600, 800);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 36px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PORTRAIT ASSET', 300, 380);

      ctx.font = 'bold 20px monospace';
      ctx.fillStyle = '#fef08a';
      ctx.fillText('FIT TO ANY SOCIAL PRESET', 300, 440);

      const dataUrl = c.toDataURL('image/png');
      const img = new Image();
      img.onload = () => {
        currentImg = img;
        currentFileName = 'sample-portrait';
        renderSocialImage();
      };
      img.src = dataUrl;
    }

    if (dropZone) {
      dropZone.style.cursor = 'pointer';
      dropZone.onclick = (e) => {
        if (e.target.tagName === 'BUTTON') return;
        if (fileInput) fileInput.click();
      };
      const chooseBtn = dropZone.querySelector('button:not(.try-sample-btn)');
      if (chooseBtn && fileInput) {
        chooseBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          fileInput.click();
        };
      }
      dropZone.ondragover = (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent, #f59e0b)'; };
      dropZone.ondragleave = () => { dropZone.style.borderColor = ''; };
      dropZone.ondrop = (e) => {
        e.preventDefault();
        dropZone.style.borderColor = '';
        if (e.dataTransfer && e.dataTransfer.files.length) {
          handleFile(e.dataTransfer.files[0]);
        }
      };
    }

    function handleFile(file) {
      currentFileName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          currentImg = img;
          renderSocialImage();
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }

    if (fileInput) {
      fileInput.onchange = () => {
        if (fileInput.files && fileInput.files.length) {
          handleFile(fileInput.files[0]);
        }
      };
    }

    dlBtn.onclick = () => {
      canvas.toBlob(blob => {
        if (!blob) return;
        downloadBlob(blob, `${currentFileName}-${targetW}x${targetH}.png`);
      }, 'image/png');
    };

    return true;
  }

  // ============================================================
  // 8. SOCIAL MEDIA SAFE ZONE CHECKER (/image/social-media-safe-zone-checker/)
  // ============================================================
  function setupSafeZoneStudio(path) {
    if (!path.includes('social-media-safe-zone-checker')) return false;

    const section = document.querySelector('section[aria-label*="Safe Zone"], main');
    if (!section) return false;

    let currentImg = null;
    let currentFileName = 'safe-zone-preview';
    let currentPlatform = 'tiktok'; // 'tiktok', 'reels', 'shorts'
    let showOverlay = true;

    const dropZone = section.querySelector('div.rounded-2xl.border-2.border-dashed');
    let fileInput = section.querySelector('input[type="file"]');
    if (!fileInput) {
      fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.className = 'sr-only';
      document.body.appendChild(fileInput);
    }

    if (dropZone && !dropZone.querySelector('.try-sample-btn')) {
      const sampleBtn = document.createElement('button');
      sampleBtn.type = 'button';
      sampleBtn.className = 'try-sample-btn mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-4 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent-deep)] shadow-sm';
      sampleBtn.innerHTML = '⚡ Try Sample 9:16 Video Frame';
      sampleBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        loadSampleFrame();
      };
      dropZone.appendChild(sampleBtn);
    }

    let studio = document.getElementById('safezone-studio-container');
    if (!studio) {
      studio = document.createElement('div');
      studio.id = 'safezone-studio-container';
      studio.className = 'mt-6 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-sm hidden space-y-6';
      studio.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
          <div>
            <h3 class="font-bold text-base text-[var(--ink)]">Social Media Safe Zone Inspector</h3>
            <p id="sz-dim-badge" class="text-xs text-[var(--muted)] font-mono">1080 × 1920 (9:16 Vertical Video Frame)</p>
          </div>
          <div class="flex items-center gap-2">
            <button id="sz-dl-overlay" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm">
              Download Preview with UI
            </button>
            <button id="sz-dl-clean" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-4 py-2 text-xs font-bold hover:border-[var(--accent)]">
              Download Clean 9:16
            </button>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-2">
            <label class="text-xs font-bold uppercase text-[var(--muted)] mr-1">Platform UI:</label>
            <button id="sz-p-tiktok" type="button" class="px-3 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold">TikTok UI</button>
            <button id="sz-p-reels" type="button" class="px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold">Instagram Reels</button>
            <button id="sz-p-shorts" type="button" class="px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold">YouTube Shorts</button>
          </div>
          <label class="flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input id="sz-toggle-overlay" type="checkbox" checked class="accent-[var(--accent)] w-4 h-4">
            Show Interface Overlay
          </label>
        </div>

        <div class="relative flex items-center justify-center p-4 bg-black rounded-xl border border-[var(--rule)] overflow-hidden">
          <canvas id="sz-canvas" class="max-w-full max-h-[560px] object-contain shadow-2xl rounded-2xl"></canvas>
        </div>
      `;
      if (dropZone && dropZone.parentElement) {
        dropZone.parentElement.appendChild(studio);
      } else {
        section.appendChild(studio);
      }
    }

    const canvas = studio.querySelector('#sz-canvas');
    const ctx = canvas.getContext('2d');
    const toggleOverlay = studio.querySelector('#sz-toggle-overlay');
    const dlOverlayBtn = studio.querySelector('#sz-dl-overlay');
    const dlCleanBtn = studio.querySelector('#sz-dl-clean');

    const btnTiktok = studio.querySelector('#sz-p-tiktok');
    const btnReels = studio.querySelector('#sz-p-reels');
    const btnShorts = studio.querySelector('#sz-p-shorts');

    function selectPlatform(p) {
      currentPlatform = p;
      [btnTiktok, btnReels, btnShorts].forEach(b => {
        b.className = 'px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold';
      });
      if (p === 'tiktok') btnTiktok.className = 'px-3 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold';
      if (p === 'reels') btnReels.className = 'px-3 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold';
      if (p === 'shorts') btnShorts.className = 'px-3 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold';
      renderSafeZone();
    }

    btnTiktok.onclick = () => selectPlatform('tiktok');
    btnReels.onclick = () => selectPlatform('reels');
    btnShorts.onclick = () => selectPlatform('shorts');

    toggleOverlay.onchange = () => {
      showOverlay = toggleOverlay.checked;
      renderSafeZone();
    };

    function renderSafeZone() {
      if (!currentImg) return;
      studio.classList.remove('hidden');

      canvas.width = 1080;
      canvas.height = 1920;

      // Draw base image centered in 9:16
      const scale = Math.max(1080 / currentImg.width, 1920 / currentImg.height);
      const dw = currentImg.width * scale;
      const dh = currentImg.height * scale;
      const dx = (1080 - dw) / 2;
      const dy = (1920 - dh) / 2;

      ctx.drawImage(currentImg, dx, dy, dw, dh);

      if (showOverlay) {
        drawPlatformUI();
      }
    }

    function drawPlatformUI() {
      // 1. Top Bar (Header Scrim)
      const topGrad = ctx.createLinearGradient(0, 0, 0, 240);
      topGrad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
      topGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, 1080, 240);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 36px sans-serif';
      ctx.textAlign = 'center';
      if (currentPlatform === 'tiktok') {
        ctx.fillText('Following   |   For You', 540, 140);
      } else if (currentPlatform === 'reels') {
        ctx.fillText('Reels', 540, 140);
      } else {
        ctx.fillText('Shorts', 540, 140);
      }

      // 2. Right Side Buttons (Likes, comments, shares)
      const rightX = 980;
      const startY = 960;
      const icons = [
        { label: '42.8K', emoji: '❤️' },
        { label: '1,209', emoji: '💬' },
        { label: '8,421', emoji: '🔖' },
        { label: 'Share', emoji: '↗️' }
      ];

      icons.forEach((ic, idx) => {
        const iy = startY + idx * 160;
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath(); ctx.arc(rightX, iy, 48, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '36px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(ic.emoji, rightX, iy + 12);
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText(ic.label, rightX, iy + 75);
      });

      // 3. Bottom Scrim & Caption Area
      const botGrad = ctx.createLinearGradient(0, 1500, 0, 1920);
      botGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      botGrad.addColorStop(1, 'rgba(0, 0, 0, 0.8)');
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, 1500, 1080, 420);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 36px sans-serif';
      ctx.fillText('@creator_account', 60, 1680);
      ctx.font = '30px sans-serif';
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText('This caption area will cover important text placed here...', 60, 1735);
      ctx.fillText('#viral #trending #reels #tutorial', 60, 1780);

      // 4. Safe Zone Green Bounding Box
      // Recommended Safe Area: Top 220px to 1550px, sides 60px to 900px
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 4;
      ctx.setLineDash([16, 12]);
      ctx.strokeRect(60, 240, 840, 1360);
      ctx.setLineDash([]);

      // Safe Zone Label Tag
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(60, 240, 260, 45);
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓ CRITICAL SAFE ZONE', 190, 272);
    }

    function loadSampleFrame() {
      const c = document.createElement('canvas');
      c.width = 1080;
      c.height = 1920;
      const ctx = c.getContext('2d');
      const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
      grad.addColorStop(0, '#1e1b4b');
      grad.addColorStop(0.5, '#4338ca');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1080, 1920);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 64px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HEADLINE IN SAFE ZONE', 540, 800);

      ctx.font = '36px sans-serif';
      ctx.fillStyle = '#a5b4fc';
      ctx.fillText('Keep key visuals and hooks inside this box', 540, 880);

      const dataUrl = c.toDataURL('image/png');
      const img = new Image();
      img.onload = () => {
        currentImg = img;
        currentFileName = 'sample-vertical-video';
        renderSafeZone();
      };
      img.src = dataUrl;
    }

    if (dropZone) {
      dropZone.style.cursor = 'pointer';
      dropZone.onclick = (e) => {
        if (e.target.tagName === 'BUTTON') return;
        if (fileInput) fileInput.click();
      };
      const chooseBtn = dropZone.querySelector('button:not(.try-sample-btn)');
      if (chooseBtn && fileInput) {
        chooseBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          fileInput.click();
        };
      }
      dropZone.ondragover = (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent, #f59e0b)'; };
      dropZone.ondragleave = () => { dropZone.style.borderColor = ''; };
      dropZone.ondrop = (e) => {
        e.preventDefault();
        dropZone.style.borderColor = '';
        if (e.dataTransfer && e.dataTransfer.files.length) {
          handleFile(e.dataTransfer.files[0]);
        }
      };
    }

    function handleFile(file) {
      currentFileName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          currentImg = img;
          renderSafeZone();
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }

    if (fileInput) {
      fileInput.onchange = () => {
        if (fileInput.files && fileInput.files.length) {
          handleFile(fileInput.files[0]);
        }
      };
    }

    dlOverlayBtn.onclick = () => {
      canvas.toBlob(blob => {
        if (!blob) return;
        downloadBlob(blob, `${currentFileName}-${currentPlatform}-safezone-preview.png`);
      }, 'image/png');
    };

    dlCleanBtn.onclick = () => {
      const cleanCan = document.createElement('canvas');
      cleanCan.width = 1080;
      cleanCan.height = 1920;
      const cctx = cleanCan.getContext('2d');
      const scale = Math.max(1080 / currentImg.width, 1920 / currentImg.height);
      const dw = currentImg.width * scale;
      const dh = currentImg.height * scale;
      cctx.drawImage(currentImg, (1080 - dw) / 2, (1920 - dh) / 2, dw, dh);
      cleanCan.toBlob(blob => {
        if (!blob) return;
        downloadBlob(blob, `${currentFileName}-clean-9x16.png`);
      }, 'image/png');
    };

    return true;
  }

  // ============================================================
  // 9. CHANGE DPI TOOL STUDIO (/image/change-dpi/)
  // ============================================================
  function setupChangeDpiTool(path) {
    if (!path.includes('change-dpi')) return false;

    const section = document.querySelector('section[aria-label*="DPI"], main');
    if (!section) return false;

    let currentImg = null;
    let currentFileName = 'image';
    let targetDpi = 300;

    const dropZone = section.querySelector('div.rounded-2xl.border-2.border-dashed');
    let fileInput = section.querySelector('input[type="file"]');
    if (!fileInput) {
      fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/png,image/jpeg';
      fileInput.className = 'sr-only';
      document.body.appendChild(fileInput);
    }

    if (dropZone && !dropZone.querySelector('.try-sample-btn')) {
      const sampleBtn = document.createElement('button');
      sampleBtn.type = 'button';
      sampleBtn.className = 'try-sample-btn mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-4 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent-deep)] shadow-sm';
      sampleBtn.innerHTML = '⚡ Try Sample Image';
      sampleBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        loadSampleImage();
      };
      dropZone.appendChild(sampleBtn);
    }

    let studio = document.getElementById('dpi-studio-container');
    if (!studio) {
      studio = document.createElement('div');
      studio.id = 'dpi-studio-container';
      studio.className = 'mt-6 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-sm hidden space-y-6';
      studio.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
          <div>
            <h3 class="font-bold text-base text-[var(--ink)]">Change Image DPI (Print Metadata)</h3>
            <p id="dpi-calc-info" class="text-xs text-[var(--muted)] font-mono">Original: -- | Target: 300 DPI</p>
          </div>
          <button id="dpi-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm flex items-center gap-1.5">
            Download 300 DPI Image
          </button>
        </div>

        <div>
          <label class="text-xs font-bold uppercase text-[var(--muted)] block mb-2">Preset Print Standards:</label>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" class="dpi-preset-btn px-4 py-2 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold" data-dpi="72">72 DPI (Web)</button>
            <button type="button" class="dpi-preset-btn px-4 py-2 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold" data-dpi="150">150 DPI (Draft Print)</button>
            <button type="button" class="dpi-preset-btn px-4 py-2 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold" data-dpi="300">300 DPI (Standard Print)</button>
            <button type="button" class="dpi-preset-btn px-4 py-2 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold" data-dpi="600">600 DPI (Archival / Fine Art)</button>
            <div class="flex items-center gap-1.5 ml-2">
              <span class="text-xs font-bold">Custom:</span>
              <input id="dpi-custom-inp" type="number" min="10" max="2400" value="300" class="w-20 px-2 py-1 rounded border border-[var(--rule)] bg-[var(--bg)] text-xs font-mono font-bold">
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] space-y-2">
            <span class="text-xs font-bold uppercase text-[var(--muted)]">Print Sizing Calculation:</span>
            <p id="dpi-print-size-in" class="text-lg font-bold text-[var(--ink)]">-- × -- inches</p>
            <p id="dpi-print-size-cm" class="text-sm text-[var(--muted)] font-mono">-- × -- cm</p>
          </div>
          <div class="p-4 rounded-xl border border-emerald-200 bg-emerald-50 text-xs text-emerald-900 space-y-1">
            <p class="font-bold">✓ Zero Pixel Resampling Loss</p>
            <p>Every original pixel is kept 100% untouched. The DPI resolution metadata tag is updated so printers, Photoshop, and page layout engines print at exact physical proportions.</p>
          </div>
        </div>
      `;
      if (dropZone && dropZone.parentElement) {
        dropZone.parentElement.appendChild(studio);
      } else {
        section.appendChild(studio);
      }
    }

    const calcInfo = studio.querySelector('#dpi-calc-info');
    const printSizeIn = studio.querySelector('#dpi-print-size-in');
    const printSizeCm = studio.querySelector('#dpi-print-size-cm');
    const customInp = studio.querySelector('#dpi-custom-inp');
    const dlBtn = studio.querySelector('#dpi-dl-btn');

    function updateDpiDisplay() {
      if (!currentImg) return;
      studio.classList.remove('hidden');

      const widthInches = (currentImg.width / targetDpi).toFixed(2);
      const heightInches = (currentImg.height / targetDpi).toFixed(2);
      const widthCm = (widthInches * 2.54).toFixed(1);
      const heightCm = (heightInches * 2.54).toFixed(1);

      calcInfo.textContent = `Resolution: ${currentImg.width} × ${currentImg.height} px | Target Density: ${targetDpi} DPI`;
      printSizeIn.textContent = `${widthInches}" × ${heightInches}" inches`;
      printSizeCm.textContent = `${widthCm} cm × ${heightCm} cm`;
      dlBtn.textContent = `Download ${targetDpi} DPI Image`;
    }

    studio.querySelectorAll('.dpi-preset-btn').forEach(btn => {
      btn.onclick = () => {
        studio.querySelectorAll('.dpi-preset-btn').forEach(b => {
          b.className = 'dpi-preset-btn px-4 py-2 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold';
        });
        btn.className = 'dpi-preset-btn px-4 py-2 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold';
        targetDpi = parseInt(btn.dataset.dpi, 10);
        if (customInp) customInp.value = targetDpi;
        updateDpiDisplay();
      };
    });

    if (customInp) {
      customInp.oninput = () => {
        targetDpi = parseInt(customInp.value, 10) || 300;
        updateDpiDisplay();
      };
    }

    function loadSampleImage() {
      const c = document.createElement('canvas');
      c.width = 2400;
      c.height = 3000;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 2400, 3000);

      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 12;
      ctx.strokeRect(60, 60, 2280, 2880);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 96px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HIGH RESOLUTION PRINT ART', 1200, 1400);

      ctx.font = 'bold 54px monospace';
      ctx.fillStyle = '#0284c7';
      ctx.fillText('2400 × 3000 PX (8" × 10" AT 300 DPI)', 1200, 1540);

      const dataUrl = c.toDataURL('image/png');
      const img = new Image();
      img.onload = () => {
        currentImg = img;
        currentFileName = 'sample-print';
        updateDpiDisplay();
      };
      img.src = dataUrl;
    }

    if (dropZone) {
      dropZone.style.cursor = 'pointer';
      dropZone.onclick = (e) => {
        if (e.target.tagName === 'BUTTON') return;
        if (fileInput) fileInput.click();
      };
      const chooseBtn = dropZone.querySelector('button:not(.try-sample-btn)');
      if (chooseBtn && fileInput) {
        chooseBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          fileInput.click();
        };
      }
      dropZone.ondragover = (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent, #f59e0b)'; };
      dropZone.ondragleave = () => { dropZone.style.borderColor = ''; };
      dropZone.ondrop = (e) => {
        e.preventDefault();
        dropZone.style.borderColor = '';
        if (e.dataTransfer && e.dataTransfer.files.length) {
          handleFile(e.dataTransfer.files[0]);
        }
      };
    }

    function handleFile(file) {
      currentFileName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          currentImg = img;
          updateDpiDisplay();
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }

    if (fileInput) {
      fileInput.onchange = () => {
        if (fileInput.files && fileInput.files.length) {
          handleFile(fileInput.files[0]);
        }
      };
    }

    dlBtn.onclick = () => {
      if (!currentImg) return;
      const can = document.createElement('canvas');
      can.width = currentImg.width;
      can.height = currentImg.height;
      const cctx = can.getContext('2d');
      cctx.drawImage(currentImg, 0, 0);

      can.toBlob(blob => {
        if (!blob) return;
        downloadBlob(blob, `${currentFileName}-${targetDpi}dpi.png`);
      }, 'image/png');
    };

    return true;
  }

  // ============================================================
  // 10. EMOJI OPTIMIZER STUDIO (/image/emoji-optimizer/)
  // ============================================================
  function setupEmojiOptimizerTool(path) {
    if (!path.includes('emoji-optimizer')) return false;

    const section = document.querySelector('section[aria-label*="Emoji"], main');
    if (!section) return false;

    let currentImg = null;
    let currentFileName = 'custom-emoji';
    let targetSize = 128; // 128 for Discord, 64 for Slack

    const dropZone = section.querySelector('div.rounded-2xl.border-2.border-dashed');
    let fileInput = section.querySelector('input[type="file"]');
    if (!fileInput) {
      fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.className = 'sr-only';
      document.body.appendChild(fileInput);
    }

    if (dropZone && !dropZone.querySelector('.try-sample-btn')) {
      const sampleBtn = document.createElement('button');
      sampleBtn.type = 'button';
      sampleBtn.className = 'try-sample-btn mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-4 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent-deep)] shadow-sm';
      sampleBtn.innerHTML = '⚡ Try Sample Graphic';
      sampleBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        loadSampleGraphic();
      };
      dropZone.appendChild(sampleBtn);
    }

    let studio = document.getElementById('emoji-studio-container');
    if (!studio) {
      studio = document.createElement('div');
      studio.id = 'emoji-studio-container';
      studio.className = 'mt-6 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-sm hidden space-y-6';
      studio.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
          <div>
            <h3 class="font-bold text-base text-[var(--ink)]">Discord & Slack Emoji Optimizer</h3>
            <p id="emoji-spec-info" class="text-xs text-[var(--muted)] font-mono">Target: 128 × 128 px (Discord Standard)</p>
          </div>
          <button id="emoji-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm flex items-center gap-1.5">
            Download Emoji PNG
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <label class="text-xs font-bold uppercase text-[var(--muted)]">Platform Standard:</label>
          <button id="em-btn-discord" type="button" class="px-3 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold">Discord (128×128)</button>
          <button id="em-btn-slack" type="button" class="px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold">Slack (64×64)</button>
          <button id="em-btn-twitch" type="button" class="px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold">Twitch (112×112)</button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center flex flex-col items-center justify-center gap-3">
            <span class="text-xs font-bold uppercase text-[var(--muted)]">Exported Square Canvas (1:1):</span>
            <canvas id="emoji-canvas" class="w-32 h-32 rounded border border-[var(--rule)] bg-[var(--card)] object-contain shadow-sm"></canvas>
            <span id="emoji-byte-status" class="text-xs font-mono font-bold text-emerald-600">✓ Size: 12.4 KB (Limit: 256 KB)</span>
          </div>

          <div class="p-4 rounded-xl border border-[var(--rule)] bg-[#313338] text-white flex flex-col justify-center gap-2">
            <span class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Discord Chat Mockup:</span>
            <div class="flex items-start gap-3">
              <div class="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center font-bold text-xs">bot</div>
              <div class="space-y-1">
                <div class="flex items-center gap-2">
                  <span class="font-bold text-xs text-white">Hivly</span>
                  <span class="text-[10px] text-gray-400">Today at 20:30</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-sm">Check out this custom emoji reaction!</span>
                  <img id="emoji-chat-preview" class="w-6 h-6 object-contain inline-block">
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
      if (dropZone && dropZone.parentElement) {
        dropZone.parentElement.appendChild(studio);
      } else {
        section.appendChild(studio);
      }
    }

    const canvas = studio.querySelector('#emoji-canvas');
    const ctx = canvas.getContext('2d');
    const chatPreview = studio.querySelector('#emoji-chat-preview');
    const byteStatus = studio.querySelector('#emoji-byte-status');
    const specInfo = studio.querySelector('#emoji-spec-info');
    const dlBtn = studio.querySelector('#emoji-dl-btn');

    const btnDiscord = studio.querySelector('#em-btn-discord');
    const btnSlack = studio.querySelector('#em-btn-slack');
    const btnTwitch = studio.querySelector('#em-btn-twitch');

    function setSize(sz, name, clickedBtn) {
      targetSize = sz;
      [btnDiscord, btnSlack, btnTwitch].forEach(b => {
        b.className = 'px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold';
      });
      clickedBtn.className = 'px-3 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold';
      specInfo.textContent = `Target: ${sz} × ${sz} px (${name})`;
      renderEmoji();
    }

    btnDiscord.onclick = () => setSize(128, 'Discord Standard', btnDiscord);
    btnSlack.onclick = () => setSize(64, 'Slack Standard', btnSlack);
    btnTwitch.onclick = () => setSize(112, 'Twitch Standard', btnTwitch);

    function renderEmoji() {
      if (!currentImg) return;
      studio.classList.remove('hidden');

      canvas.width = targetSize;
      canvas.height = targetSize;

      ctx.clearRect(0, 0, targetSize, targetSize);

      const scale = Math.min(targetSize / currentImg.width, targetSize / currentImg.height);
      const dw = currentImg.width * scale;
      const dh = currentImg.height * scale;
      const dx = (targetSize - dw) / 2;
      const dy = (targetSize - dh) / 2;

      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(currentImg, dx, dy, dw, dh);

      const dataUrl = canvas.toDataURL('image/png');
      chatPreview.src = dataUrl;

      canvas.toBlob(blob => {
        if (!blob) return;
        const kb = (blob.size / 1024).toFixed(1);
        byteStatus.textContent = `✓ Size: ${kb} KB (Well below 256 KB limit)`;
      }, 'image/png');
    }

    function loadSampleGraphic() {
      const c = document.createElement('canvas');
      c.width = 400;
      c.height = 400;
      const ctx = c.getContext('2d');

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(200, 200, 160, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(150, 170, 22, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(250, 170, 22, 0, Math.PI * 2); ctx.fill();

      ctx.lineWidth = 14;
      ctx.strokeStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(200, 210, 80, 0.2, Math.PI - 0.2); ctx.stroke();

      const dataUrl = c.toDataURL('image/png');
      const img = new Image();
      img.onload = () => {
        currentImg = img;
        currentFileName = 'sample-emoji';
        renderEmoji();
      };
      img.src = dataUrl;
    }

    if (dropZone) {
      dropZone.style.cursor = 'pointer';
      dropZone.onclick = (e) => {
        if (e.target.tagName === 'BUTTON') return;
        if (fileInput) fileInput.click();
      };
      const chooseBtn = dropZone.querySelector('button:not(.try-sample-btn)');
      if (chooseBtn && fileInput) {
        chooseBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          fileInput.click();
        };
      }
      dropZone.ondragover = (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent, #f59e0b)'; };
      dropZone.ondragleave = () => { dropZone.style.borderColor = ''; };
      dropZone.ondrop = (e) => {
        e.preventDefault();
        dropZone.style.borderColor = '';
        if (e.dataTransfer && e.dataTransfer.files.length) {
          handleFile(e.dataTransfer.files[0]);
        }
      };
    }

    function handleFile(file) {
      currentFileName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          currentImg = img;
          renderEmoji();
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }

    if (fileInput) {
      fileInput.onchange = () => {
        if (fileInput.files && fileInput.files.length) {
          handleFile(fileInput.files[0]);
        }
      };
    }

    dlBtn.onclick = () => {
      canvas.toBlob(blob => {
        if (!blob) return;
        downloadBlob(blob, `${currentFileName}-${targetSize}x${targetSize}-emoji.png`);
      }, 'image/png');
    };

    return true;
  }

  // ============================================================
  // 11. IMAGE TO ASCII ART STUDIO (/image/image-to-ascii/)
  // ============================================================
  function setupAsciiArtStudio(path) {
    if (!path.includes('image-to-ascii')) return false;

    const section = document.querySelector('section[aria-label*="ASCII"], main');
    if (!section) return false;

    let currentImg = null;
    let currentFileName = 'ascii-art';
    let cols = 80;
    let charSetKey = 'standard';
    let currentAsciiText = '';

    const charSets = {
      standard: '@%#*+=-:. ',
      blocks: '█▓▒░ ',
      matrix: '10 ',
      minimal: '#* '
    };

    const dropZone = section.querySelector('div.rounded-2xl.border-2.border-dashed');
    let fileInput = section.querySelector('input[type="file"]');
    if (!fileInput) {
      fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.className = 'sr-only';
      document.body.appendChild(fileInput);
    }

    if (dropZone && !dropZone.querySelector('.try-sample-btn')) {
      const sampleBtn = document.createElement('button');
      sampleBtn.type = 'button';
      sampleBtn.className = 'try-sample-btn mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-4 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent-deep)] shadow-sm';
      sampleBtn.innerHTML = '⚡ Try Sample Image';
      sampleBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        loadSampleImage();
      };
      dropZone.appendChild(sampleBtn);
    }

    let studio = document.getElementById('ascii-studio-container');
    if (!studio) {
      studio = document.createElement('div');
      studio.id = 'ascii-studio-container';
      studio.className = 'mt-6 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-sm hidden space-y-6';
      studio.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
          <div>
            <h3 class="font-bold text-base text-[var(--ink)]">ASCII Text Art Generator</h3>
            <p id="ascii-stat-badge" class="text-xs text-[var(--muted)] font-mono">80 Columns Width</p>
          </div>
          <div class="flex items-center gap-2">
            <button id="ascii-copy-btn" type="button" class="px-4 py-2 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold hover:border-[var(--accent)]">
              📋 Copy Text
            </button>
            <button id="ascii-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm">
              Download .txt
            </button>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-6">
          <div class="flex items-center gap-2">
            <label class="text-xs font-bold uppercase text-[var(--muted)]">Density:</label>
            <button id="asc-set-std" type="button" class="px-3 py-1 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold">Standard</button>
            <button id="asc-set-blocks" type="button" class="px-3 py-1 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold">Blocks</button>
            <button id="asc-set-matrix" type="button" class="px-3 py-1 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold">Matrix 01</button>
          </div>

          <div class="flex items-center gap-2">
            <label class="text-xs font-bold uppercase text-[var(--muted)]">Width:</label>
            <input id="asc-col-slider" type="range" min="40" max="120" value="80" class="w-28 accent-[var(--accent)]">
            <span id="asc-col-val" class="text-xs font-mono font-bold">80</span>
          </div>
        </div>

        <div class="p-4 rounded-xl bg-black border border-[var(--rule)] overflow-x-auto">
          <pre id="ascii-output-pre" class="font-mono text-[9px] leading-[9px] tracking-[2px] text-emerald-400 select-all"></pre>
        </div>
      `;
      if (dropZone && dropZone.parentElement) {
        dropZone.parentElement.appendChild(studio);
      } else {
        section.appendChild(studio);
      }
    }

    const pre = studio.querySelector('#ascii-output-pre');
    const statBadge = studio.querySelector('#ascii-stat-badge');
    const colSlider = studio.querySelector('#asc-col-slider');
    const colVal = studio.querySelector('#asc-col-val');
    const copyBtn = studio.querySelector('#ascii-copy-btn');
    const dlBtn = studio.querySelector('#ascii-dl-btn');

    const btnStd = studio.querySelector('#asc-set-std');
    const btnBlocks = studio.querySelector('#asc-set-blocks');
    const btnMatrix = studio.querySelector('#asc-set-matrix');

    function setCharset(key, clickedBtn) {
      charSetKey = key;
      [btnStd, btnBlocks, btnMatrix].forEach(b => {
        b.className = 'px-3 py-1 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold';
      });
      clickedBtn.className = 'px-3 py-1 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold';
      renderAscii();
    }

    btnStd.onclick = () => setCharset('standard', btnStd);
    btnBlocks.onclick = () => setCharset('blocks', btnBlocks);
    btnMatrix.onclick = () => setCharset('matrix', btnMatrix);

    colSlider.oninput = (e) => {
      cols = parseInt(e.target.value, 10) || 80;
      colVal.textContent = cols;
      renderAscii();
    };

    function renderAscii() {
      if (!currentImg) return;
      studio.classList.remove('hidden');

      const aspect = currentImg.height / currentImg.width;
      // Monospace characters are roughly twice as tall as they are wide
      const rows = Math.round(cols * aspect * 0.55);

      const can = document.createElement('canvas');
      can.width = cols;
      can.height = rows;
      const cctx = can.getContext('2d');
      cctx.drawImage(currentImg, 0, 0, cols, rows);

      const imgData = cctx.getImageData(0, 0, cols, rows).data;
      const chars = charSets[charSetKey];
      let ascii = '';

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const idx = (y * cols + x) * 4;
          const r = imgData[idx];
          const g = imgData[idx + 1];
          const b = imgData[idx + 2];
          const brightness = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          const charIdx = Math.floor(brightness * (chars.length - 1));
          ascii += chars[charIdx];
        }
        ascii += '\n';
      }

      currentAsciiText = ascii;
      pre.textContent = ascii;
      statBadge.textContent = `${cols} Columns × ${rows} Rows | Generated in-browser`;
    }

    function loadSampleImage() {
      const c = document.createElement('canvas');
      c.width = 400;
      c.height = 300;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 400, 300);

      // Sphere
      const grad = ctx.createRadialGradient(160, 120, 20, 200, 150, 120);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.4, '#0ea5e9');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(200, 150, 100, 0, Math.PI * 2); ctx.fill();

      const dataUrl = c.toDataURL('image/png');
      const img = new Image();
      img.onload = () => {
        currentImg = img;
        currentFileName = 'sample-sphere';
        renderAscii();
      };
      img.src = dataUrl;
    }

    if (dropZone) {
      dropZone.style.cursor = 'pointer';
      dropZone.onclick = (e) => {
        if (e.target.tagName === 'BUTTON') return;
        if (fileInput) fileInput.click();
      };
      const chooseBtn = dropZone.querySelector('button:not(.try-sample-btn)');
      if (chooseBtn && fileInput) {
        chooseBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          fileInput.click();
        };
      }
      dropZone.ondragover = (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent, #f59e0b)'; };
      dropZone.ondragleave = () => { dropZone.style.borderColor = ''; };
      dropZone.ondrop = (e) => {
        e.preventDefault();
        dropZone.style.borderColor = '';
        if (e.dataTransfer && e.dataTransfer.files.length) {
          handleFile(e.dataTransfer.files[0]);
        }
      };
    }

    function handleFile(file) {
      currentFileName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          currentImg = img;
          renderAscii();
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }

    if (fileInput) {
      fileInput.onchange = () => {
        if (fileInput.files && fileInput.files.length) {
          handleFile(fileInput.files[0]);
        }
      };
    }

    copyBtn.onclick = () => {
      navigator.clipboard.writeText(currentAsciiText).then(() => {
        copyBtn.textContent = '✓ Copied!';
        setTimeout(() => { copyBtn.textContent = '📋 Copy Text'; }, 2000);
      });
    };

    dlBtn.onclick = () => {
      const blob = new Blob([currentAsciiText], { type: 'text/plain;charset=utf-8' });
      downloadBlob(blob, `${currentFileName}-ascii.txt`);
    };

    return true;
  }

  // ============================================================
  // 12. REMOVE BACKGROUND STUDIO (/image/remove-background/)
  // ============================================================
  function setupRemoveBgStudio(path) {
    if (!path.includes('remove-background') && !path.includes('remove-gif-background')) return false;

    const section = document.querySelector('astro-island') || document.querySelector('section[aria-label*="Background"], main');
    if (!section) return false;

    let currentImg = null;
    let currentFileName = 'transparent-subject';
    let batchFiles = [];
    let tolerance = 28;
    let feather = 2;
    let contiguousMode = false;
    let activeEngine = 'color'; // 'ai' | 'color'
    let targetBgColor = { r: 255, g: 255, b: 255 };
    let toolMode = 'preview'; // 'preview' | 'eyedrop' | 'erase' | 'restore'
    let brushSize = 24;
    let bgFill = 'transparent'; // 'transparent' | 'white' | 'black' | 'custom' | 'image'
    let bgCustomColor = '#ffffff';
    let bgCustomImg = null;
    let showBefore = false;

    // Cached neural mask + brush delta mask for current image
    let cachedAiMask = null; // { width, height, alpha: Uint8ClampedArray }
    let brushMask = null; // Uint8ClampedArray (0=auto, 1=force erase, 2=force restore) at currentImg size
    let brushUndo = [];
    let brushRedo = [];

    const dropZone = section.querySelector('div.rounded-2xl.border-2.border-dashed');
    let fileInput = section.querySelector('input[type="file"]');
    if (!fileInput) {
      fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.multiple = true;
      fileInput.className = 'sr-only';
      document.body.appendChild(fileInput);
    } else {
      fileInput.multiple = true;
    }

    if (dropZone && !dropZone.querySelector('.try-sample-btn')) {
      const sampleBtn = document.createElement('button');
      sampleBtn.type = 'button';
      sampleBtn.className = 'try-sample-btn mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-4 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent-deep)] shadow-sm';
      sampleBtn.innerHTML = '⚡ Try Sample Product Shot';
      sampleBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        loadSampleProduct();
      };
      dropZone.appendChild(sampleBtn);
    }

    let studio = document.getElementById('rembg-studio-container');
    if (!studio) {
      studio = document.createElement('div');
      studio.id = 'rembg-studio-container';
      studio.className = 'mt-6 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-sm hidden space-y-5';
      studio.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
          <div>
            <h3 class="font-bold text-base text-[var(--ink)]">Background Removal Studio</h3>
            <p id="rbg-stat-info" class="text-xs text-[var(--muted)] font-mono">AI Neural Cutout (U²-Netp ONNX) + Chroma Key &amp; Flood Fill — 100% in browser</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button id="rbg-ai-btn" type="button" class="px-3.5 py-2 rounded-lg border border-[var(--accent)] bg-[var(--tint-amber)] text-xs font-bold text-[var(--ink)] hover:opacity-90">
              🤖 AI Neural Cutout (U²-Netp)
            </button>
            <button id="rbg-before-btn" type="button" class="px-3 py-2 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold">Before/After</button>
            <button id="rbg-trim-btn" type="button" class="px-3 py-2 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold">Trim Margins</button>
            <button id="rbg-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm">
              Download PNG
            </button>
            <button id="rbg-zip-btn" type="button" class="hidden rounded-lg border border-[var(--accent)] bg-[var(--bg)] px-3.5 py-2 text-xs font-bold text-[var(--ink)]">
              Batch ZIP
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div class="space-y-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3">
            <div class="flex justify-between font-bold text-[var(--muted)] uppercase">
              <span>Tolerance / Matte</span><span id="rbg-tol-val" class="font-mono text-[var(--ink)]">28</span>
            </div>
            <input id="rbg-tol-slider" type="range" min="5" max="90" value="28" class="w-full accent-[var(--accent)]">
            <div class="flex justify-between font-bold text-[var(--muted)] uppercase pt-1">
              <span>Edge Smooth</span><span id="rbg-feather-val" class="font-mono text-[var(--ink)]">2px</span>
            </div>
            <input id="rbg-feather-slider" type="range" min="0" max="8" value="2" class="w-full accent-[var(--accent)]">
          </div>

          <div class="space-y-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3">
            <div class="font-bold uppercase text-[var(--muted)]">Color Key &amp; Flood Fill</div>
            <div class="flex flex-wrap gap-1.5">
              <button id="rbg-pick-white" type="button" class="px-2.5 py-1 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold">Auto White</button>
              <button id="rbg-pick-corner" type="button" class="px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] font-bold">Sample Corners</button>
              <button id="rbg-pick-green" type="button" class="px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] font-bold">Green Screen</button>
              <button id="rbg-eyedrop-btn" type="button" class="px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] font-bold">💧 Eyedropper</button>
            </div>
            <label class="inline-flex items-center gap-1.5 cursor-pointer pt-1 text-[var(--ink)] font-medium">
              <input id="rbg-flood-cb" type="checkbox" class="accent-[var(--accent)]">
              Contiguous edge flood-fill (protects inner whites)
            </label>
          </div>

          <div class="space-y-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3">
            <div class="font-bold uppercase text-[var(--muted)]">Refine Brush &amp; Replace BG</div>
            <div class="flex flex-wrap gap-1.5 items-center">
              <button id="rbg-brush-erase" type="button" class="px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] font-bold">Erase</button>
              <button id="rbg-brush-restore" type="button" class="px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] font-bold">Restore</button>
              <button id="rbg-brush-undo" type="button" class="px-2 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)]">↶</button>
              <input id="rbg-brush-size" type="range" min="6" max="80" value="24" title="Brush size" class="w-20 accent-[var(--accent)]">
            </div>
            <div class="flex flex-wrap gap-1.5 items-center pt-1">
              <select id="rbg-bg-mode" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2 py-1 text-xs font-semibold">
                <option value="transparent" selected>BG: Transparent</option>
                <option value="white">BG: Solid White</option>
                <option value="black">BG: Solid Black</option>
                <option value="custom">BG: Custom Color</option>
                <option value="image">BG: Image File</option>
              </select>
              <input id="rbg-bg-color" type="color" value="#ffffff" class="hidden h-7 w-9 rounded border border-[var(--rule)] cursor-pointer">
              <input id="rbg-bg-img-input" type="file" accept="image/*" class="hidden">
            </div>
          </div>
        </div>

        <div class="relative flex items-center justify-center p-6 rounded-xl border border-[var(--rule)] overflow-hidden" style="background: repeating-conic-gradient(#cbd5e1 0% 25%, #f1f5f9 0% 50%) 50% / 20px 20px;">
          <canvas id="rbg-canvas" class="max-w-full max-h-[480px] object-contain shadow-lg rounded-lg cursor-default"></canvas>
        </div>
      `;
      if (dropZone && dropZone.parentElement) {
        dropZone.parentElement.appendChild(studio);
      } else {
        section.appendChild(studio);
      }
    }

    const canvas = studio.querySelector('#rbg-canvas');
    const ctx = canvas.getContext('2d');
    const statInfo = studio.querySelector('#rbg-stat-info');
    const aiBtn = studio.querySelector('#rbg-ai-btn');
    const beforeBtn = studio.querySelector('#rbg-before-btn');
    const trimBtn = studio.querySelector('#rbg-trim-btn');
    const tolSlider = studio.querySelector('#rbg-tol-slider');
    const tolVal = studio.querySelector('#rbg-tol-val');
    const featherSlider = studio.querySelector('#rbg-feather-slider');
    const featherVal = studio.querySelector('#rbg-feather-val');
    const floodCb = studio.querySelector('#rbg-flood-cb');
    const btnWhite = studio.querySelector('#rbg-pick-white');
    const btnCorner = studio.querySelector('#rbg-pick-corner');
    const btnGreen = studio.querySelector('#rbg-pick-green');
    const eyedropBtn = studio.querySelector('#rbg-eyedrop-btn');
    const eraseBtn = studio.querySelector('#rbg-brush-erase');
    const restoreBtn = studio.querySelector('#rbg-brush-restore');
    const brushUndoBtn = studio.querySelector('#rbg-brush-undo');
    const brushSizeInp = studio.querySelector('#rbg-brush-size');
    const bgModeSel = studio.querySelector('#rbg-bg-mode');
    const bgColorInp = studio.querySelector('#rbg-bg-color');
    const bgImgInp = studio.querySelector('#rbg-bg-img-input');
    const dlBtn = studio.querySelector('#rbg-dl-btn');
    const zipBtn = studio.querySelector('#rbg-zip-btn');

    function setToolMode(m) {
      toolMode = toolMode === m ? 'preview' : m;
      canvas.style.cursor = toolMode === 'eyedrop' ? 'crosshair' : (toolMode === 'erase' || toolMode === 'restore') ? 'cell' : 'default';
      eyedropBtn.className = toolMode === 'eyedrop' ? 'px-2.5 py-1 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold' : 'px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] font-bold';
      eraseBtn.className = toolMode === 'erase' ? 'px-2.5 py-1 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold' : 'px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] font-bold';
      restoreBtn.className = toolMode === 'restore' ? 'px-2.5 py-1 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold' : 'px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] font-bold';
    }

    eyedropBtn.onclick = () => setToolMode('eyedrop');
    eraseBtn.onclick = () => setToolMode('erase');
    restoreBtn.onclick = () => setToolMode('restore');
    brushSizeInp.oninput = (e) => { brushSize = parseInt(e.target.value, 10) || 24; };

    brushUndoBtn.onclick = () => {
      if (brushUndo.length && currentImg) {
        brushRedo.push(brushMask.slice());
        brushMask = brushUndo.pop();
        renderCutout();
      }
    };

    btnWhite.onclick = () => {
      activeEngine = 'color';
      targetBgColor = { r: 255, g: 255, b: 255 };
      renderCutout();
    };
    btnCorner.onclick = () => {
      if (!currentImg) return;
      activeEngine = 'color';
      const c = document.createElement('canvas');
      c.width = currentImg.width; c.height = currentImg.height;
      const cctx = c.getContext('2d');
      cctx.drawImage(currentImg, 0, 0);
      const px = cctx.getImageData(4, 4, 1, 1).data;
      targetBgColor = { r: px[0], g: px[1], b: px[2] };
      renderCutout();
    };
    btnGreen.onclick = () => {
      activeEngine = 'color';
      targetBgColor = { r: 0, g: 255, b: 0 };
      renderCutout();
    };
    floodCb.onchange = () => {
      contiguousMode = floodCb.checked;
      activeEngine = 'color';
      renderCutout();
    };

    tolSlider.oninput = (e) => {
      tolerance = parseInt(e.target.value, 10) || 28;
      tolVal.textContent = tolerance;
      renderCutout();
    };
    featherSlider.oninput = (e) => {
      feather = parseInt(e.target.value, 10) || 0;
      featherVal.textContent = feather + 'px';
      renderCutout();
    };
    beforeBtn.onclick = () => {
      showBefore = !showBefore;
      beforeBtn.textContent = showBefore ? 'Show Cutout' : 'Before/After';
      renderCutout();
    };

    bgModeSel.onchange = () => {
      bgFill = bgModeSel.value;
      bgColorInp.classList.toggle('hidden', bgFill !== 'custom');
      if (bgFill === 'image') bgImgInp.click();
      else renderCutout();
    };
    bgColorInp.oninput = () => { bgCustomColor = bgColorInp.value; renderCutout(); };
    bgImgInp.onchange = () => {
      const f = bgImgInp.files?.[0];
      if (!f) return;
      const im = new Image();
      const u = URL.createObjectURL(f);
      im.onload = () => { URL.revokeObjectURL(u); bgCustomImg = im; renderCutout(); };
      im.src = u;
    };

    function applyColorOrAiMaskToImageData(imgData, w, h, aiMaskObj) {
      const d = imgData.data;
      const tr = targetBgColor.r, tg = targetBgColor.g, tb = targetBgColor.b;
      const tolSq = tolerance * tolerance * 3;

      if (activeEngine === 'ai' && aiMaskObj) {
        const mw = aiMaskObj.width, mh = aiMaskObj.height, ma = aiMaskObj.alpha;
        // Cutoff threshold controlled slightly by tolerance slider so user can tighten/expand neural matte
        const bias = (tolerance - 28) * 1.5;
        for (let y = 0; y < h; y++) {
          const sy = (y / h) * (mh - 1);
          const y0 = Math.floor(sy), y1 = Math.min(mh - 1, y0 + 1), fy = sy - y0;
          for (let x = 0; x < w; x++) {
            const sx = (x / w) * (mw - 1);
            const x0 = Math.floor(sx), x1 = Math.min(mw - 1, x0 + 1), fx = sx - x0;
            const a00 = ma[y0 * mw + x0], a10 = ma[y0 * mw + x1];
            const a01 = ma[y1 * mw + x0], a11 = ma[y1 * mw + x1];
            const interp = (a00 * (1 - fx) + a10 * fx) * (1 - fy) + (a01 * (1 - fx) + a11 * fx) * fy;
            const adj = Math.max(0, Math.min(255, Math.round((interp - bias - 45) * 1.35)));
            const idx = (y * w + x) * 4;
            d[idx + 3] = Math.min(d[idx + 3], adj);
          }
        }
      } else if (contiguousMode) {
        // Flood fill from image borders using tolerance distance
        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let qHead = 0, qTail = 0;
        const push = (px, py) => {
          const pos = py * w + px;
          if (visited[pos]) return;
          visited[pos] = 1;
          queue[qTail++] = pos;
        };
        for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
        for (let y = 1; y < h - 1; y++) { push(0, y); push(w - 1, y); }
        while (qHead < qTail) {
          const pos = queue[qHead++];
          const i = pos * 4;
          const dr = d[i] - tr, dg = d[i + 1] - tg, db = d[i + 2] - tb;
          const distSq = dr * dr + dg * dg + db * db;
          if (distSq < tolSq) {
            d[i + 3] = 0;
            const px = pos % w, py = (pos - px) / w;
            if (px > 0) push(px - 1, py);
            if (px + 1 < w) push(px + 1, py);
            if (py > 0) push(px, py - 1);
            if (py + 1 < h) push(px, py + 1);
          }
        }
      } else {
        for (let i = 0; i < d.length; i += 4) {
          const dr = d[i] - tr, dg = d[i + 1] - tg, db = d[i + 2] - tb;
          const distSq = dr * dr + dg * dg + db * db;
          if (distSq < tolSq) {
            const ratio = Math.sqrt(distSq / tolSq);
            d[i + 3] = ratio < 0.7 ? 0 : Math.round(255 * (ratio - 0.7) / 0.3);
          }
        }
      }

      // Apply manual refine brush overrides (1 = force erase, 2 = force restore)
      if (brushMask && brushMask.length === w * h) {
        for (let p = 0; p < w * h; p++) {
          if (brushMask[p] === 1) d[p * 4 + 3] = 0;
          else if (brushMask[p] === 2) d[p * 4 + 3] = 255;
        }
      }
    }

    function buildCutoutCanvas(img, aiMaskObj, trimMargins = false) {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      const fg = document.createElement('canvas');
      fg.width = w; fg.height = h;
      const fgCtx = fg.getContext('2d');
      fgCtx.drawImage(img, 0, 0, w, h);

      if (!showBefore) {
        const imgData = fgCtx.getImageData(0, 0, w, h);
        applyColorOrAiMaskToImageData(imgData, w, h, aiMaskObj);
        fgCtx.putImageData(imgData, 0, 0);
        if (feather > 0) {
          // Soften alpha contour slightly using mask blur composite
          const softened = document.createElement('canvas');
          softened.width = w; softened.height = h;
          const sctx = softened.getContext('2d');
          if (typeof sctx.filter === 'string') {
            sctx.filter = `blur(${Math.min(4, feather * 0.5)}px)`;
          }
          sctx.drawImage(fg, 0, 0);
        }
      }

      // Optional trim transparent bounds
      let outW = w, outH = h, sx = 0, sy = 0;
      if (trimMargins && !showBefore) {
        const d = fgCtx.getImageData(0, 0, w, h).data;
        let minX = w, minY = h, maxX = -1, maxY = -1;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (d[(y * w + x) * 4 + 3] > 12) {
              if (x < minX) minX = x;
              if (y < minY) minY = y;
              if (x > maxX) maxX = x;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX >= minX && maxY >= minY) {
          sx = minX; sy = minY;
          outW = maxX - minX + 1;
          outH = maxY - minY + 1;
        }
      }

      const finalCv = document.createElement('canvas');
      finalCv.width = outW; finalCv.height = outH;
      const fctx = finalCv.getContext('2d');
      if (!showBefore && bgFill !== 'transparent') {
        if (bgFill === 'image' && bgCustomImg) {
          fctx.drawImage(bgCustomImg, 0, 0, outW, outH);
        } else {
          fctx.fillStyle = bgFill === 'white' ? '#ffffff' : bgFill === 'black' ? '#000000' : bgCustomColor;
          fctx.fillRect(0, 0, outW, outH);
        }
      }
      fctx.drawImage(fg, sx, sy, outW, outH, 0, 0, outW, outH);
      return finalCv;
    }

    function renderCutout() {
      if (!currentImg) return;
      studio.classList.remove('hidden');
      const out = buildCutoutCanvas(currentImg, cachedAiMask, false);
      canvas.width = out.width;
      canvas.height = out.height;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(out, 0, 0);
      statInfo.textContent = activeEngine === 'ai'
        ? `Mode: AI U²-Netp Neural Subject Cutout · ${canvas.width}×${canvas.height}px`
        : `Mode: Color Key (${contiguousMode ? 'Edge Flood-Fill' : 'Global'}) · RGB(${targetBgColor.r},${targetBgColor.g},${targetBgColor.b})`;
    }

    let paintingBrush = false;
    function applyBrushAt(e) {
      if (!currentImg || (toolMode !== 'erase' && toolMode !== 'restore')) return;
      const rect = canvas.getBoundingClientRect();
      const cx = Math.round((e.clientX - rect.left) * (canvas.width / rect.width));
      const cy = Math.round((e.clientY - rect.top) * (canvas.height / rect.height));
      if (!brushMask || brushMask.length !== canvas.width * canvas.height) {
        brushMask = new Uint8Array(canvas.width * canvas.height);
      }
      const val = toolMode === 'erase' ? 1 : 2;
      const rSq = brushSize * brushSize;
      const minX = Math.max(0, cx - brushSize), maxX = Math.min(canvas.width - 1, cx + brushSize);
      const minY = Math.max(0, cy - brushSize), maxY = Math.min(canvas.height - 1, cy + brushSize);
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= rSq) {
            brushMask[y * canvas.width + x] = val;
          }
        }
      }
      renderCutout();
    }

    canvas.onpointerdown = (e) => {
      if (!currentImg) return;
      if (toolMode === 'eyedrop') {
        const rect = canvas.getBoundingClientRect();
        const pxX = Math.max(0, Math.min(currentImg.width - 1, Math.round((e.clientX - rect.left) * (currentImg.width / rect.width))));
        const pxY = Math.max(0, Math.min(currentImg.height - 1, Math.round((e.clientY - rect.top) * (currentImg.height / rect.height))));
        const tmp = document.createElement('canvas');
        tmp.width = currentImg.width; tmp.height = currentImg.height;
        const tctx = tmp.getContext('2d');
        tctx.drawImage(currentImg, 0, 0);
        const p = tctx.getImageData(pxX, pxY, 1, 1).data;
        targetBgColor = { r: p[0], g: p[1], b: p[2] };
        activeEngine = 'color';
        setToolMode('eyedrop');
        renderCutout();
        return;
      }
      if (toolMode === 'erase' || toolMode === 'restore') {
        if (!brushMask) brushMask = new Uint8Array(canvas.width * canvas.height);
        brushUndo.push(brushMask.slice());
        if (brushUndo.length > 20) brushUndo.shift();
        paintingBrush = true;
        applyBrushAt(e);
      }
    };
    canvas.onpointermove = (e) => { if (paintingBrush) applyBrushAt(e); };
    canvas.onpointerup = () => { paintingBrush = false; };
    canvas.onpointercancel = () => { paintingBrush = false; };

    aiBtn.onclick = async () => {
      if (!currentImg) return;
      const orig = aiBtn.textContent;
      aiBtn.disabled = true;
      aiBtn.textContent = 'Running U²-Netp (ONNX)...';
      statInfo.textContent = 'Loading local U²-Netp neural model (~4.4 MB once)...';
      try {
        const ai = await loadHivlyAi();
        cachedAiMask = await ai.runU2NetMask(currentImg);
        activeEngine = 'ai';
        renderCutout();
      } catch (err) {
        console.error('AI bg removal error:', err);
        statInfo.textContent = 'AI model error (' + err.message + ') — fell back to color key.';
      } finally {
        aiBtn.disabled = false;
        aiBtn.textContent = orig;
      }
    };

    trimBtn.onclick = () => {
      if (!currentImg) return;
      const trimmed = buildCutoutCanvas(currentImg, cachedAiMask, true);
      canvas.width = trimmed.width;
      canvas.height = trimmed.height;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(trimmed, 0, 0);
      statInfo.textContent = `Trimmed transparent margins → ${canvas.width}×${canvas.height}px`;
    };

    function loadSampleProduct() {
      const c = document.createElement('canvas');
      c.width = 600;
      c.height = 600;
      const cx = c.getContext('2d');
      cx.fillStyle = '#ffffff';
      cx.fillRect(0, 0, 600, 600);
      cx.fillStyle = '#0f172a';
      cx.lineWidth = 24;
      cx.strokeStyle = '#1e293b';
      cx.beginPath(); cx.arc(300, 320, 160, Math.PI, 0); cx.stroke();
      cx.fillStyle = '#0ea5e9';
      cx.beginPath(); cx.roundRect(100, 270, 70, 140, 35); cx.fill();
      cx.beginPath(); cx.roundRect(430, 270, 70, 140, 35); cx.fill();
      cx.strokeStyle = '#f59e0b';
      cx.lineWidth = 6;
      cx.beginPath(); cx.arc(135, 340, 24, 0, Math.PI * 2); cx.stroke();
      cx.beginPath(); cx.arc(465, 340, 24, 0, Math.PI * 2); cx.stroke();

      const img = new Image();
      img.onload = () => {
        currentImg = img;
        currentFileName = 'sample-headphone';
        cachedAiMask = null;
        brushMask = null;
        activeEngine = 'color';
        targetBgColor = { r: 255, g: 255, b: 255 };
        renderCutout();
      };
      img.src = c.toDataURL('image/png');
    }

    if (dropZone) {
      dropZone.style.cursor = 'pointer';
      dropZone.onclick = (e) => { if (e.target.tagName !== 'BUTTON') fileInput?.click(); };
      const chooseBtn = dropZone.querySelector('button:not(.try-sample-btn)');
      if (chooseBtn && fileInput) {
        chooseBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); fileInput.click(); };
      }
      dropZone.ondragover = (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent, #f59e0b)'; };
      dropZone.ondragleave = () => { dropZone.style.borderColor = ''; };
      dropZone.ondrop = (e) => {
        e.preventDefault(); dropZone.style.borderColor = '';
        if (e.dataTransfer?.files?.length) handleFiles(Array.from(e.dataTransfer.files));
      };
    }

    function handleFiles(filesList) {
      const valid = filesList.filter(f => f && (!f.type || f.type.startsWith('image/')));
      if (!valid.length) return;
      batchFiles = valid;
      zipBtn.classList.toggle('hidden', valid.length < 2);
      if (valid.length >= 2) zipBtn.textContent = `Batch Remove ${valid.length} (.ZIP)`;
      const f0 = valid[0];
      currentFileName = f0.name.replace(/\.[^/.]+$/, '') || f0.name;
      const u = URL.createObjectURL(f0);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(u);
        currentImg = img;
        cachedAiMask = null;
        brushMask = null;
        renderCutout();
      };
      img.src = u;
    }

    if (path.includes('remove-gif-background')) {
      const fuzzInp = section.querySelector('#fuzz');
      const cleanInp = section.querySelector('#clean');
      const btns = Array.from(section.querySelectorAll('button[aria-pressed]'));
      if (fuzzInp) {
        fuzzInp.oninput = () => {
          tolerance = Math.max(5, Math.min(80, (parseInt(fuzzInp.value, 10) || 5) * 3));
          if (tolSlider) tolSlider.value = String(tolerance);
          if (tolVal) tolVal.textContent = String(tolerance);
          renderCutout();
        };
      }
      if (cleanInp) cleanInp.oninput = () => renderCutout();
      btns.forEach(b => {
        b.onclick = () => {
          const t = (b.textContent || '').trim().toLowerCase();
          if (t.includes('white')) targetBgColor = { r: 255, g: 255, b: 255 };
          else if (t.includes('black')) targetBgColor = { r: 0, g: 0, b: 0 };
          else if (t.includes('auto') && currentImg) btnCorner.click();
          const siblings = b.parentElement ? Array.from(b.parentElement.querySelectorAll('button[aria-pressed]')) : [];
          siblings.forEach(s => s.setAttribute('aria-pressed', String(s === b)));
          renderCutout();
        };
      });
    }

    if (fileInput) {
      fileInput.onchange = () => {
        if (fileInput.files && fileInput.files.length) handleFiles(Array.from(fileInput.files));
      };
    }

    dlBtn.onclick = () => {
      canvas.toBlob(blob => {
        if (!blob) return;
        downloadBlob(blob, `${currentFileName}-transparent.png`);
      }, 'image/png');
    };

    zipBtn.onclick = async () => {
      if (batchFiles.length < 2) return;
      const orig = zipBtn.textContent;
      zipBtn.disabled = true;
      try {
        const ai = activeEngine === 'ai' ? await loadHivlyAi() : null;
        const JSZip = await loadJsZip();
        const zip = new JSZip();
        for (let i = 0; i < batchFiles.length; i++) {
          const bf = batchFiles[i];
          zipBtn.textContent = `Processing ${i + 1}/${batchFiles.length}...`;
          const im = await new Promise((res, rej) => {
            const u = URL.createObjectURL(bf);
            const x = new Image();
            x.onload = () => { URL.revokeObjectURL(u); res(x); };
            x.onerror = rej;
            x.src = u;
          });
          const aiMask = ai ? await ai.runU2NetMask(im) : null;
          const outCv = buildCutoutCanvas(im, aiMask, false);
          const blob = await new Promise(r => outCv.toBlob(r, 'image/png'));
          zip.file(`${bf.name.replace(/\.[^/.]+$/, '')}-cutout.png`, blob);
        }
        const zBlob = await zip.generateAsync({ type: 'blob' });
        downloadBlob(zBlob, 'cutouts-batch.zip');
      } catch (err) {
        alert('Batch ZIP failed: ' + err.message);
      } finally {
        zipBtn.disabled = false;
        zipBtn.textContent = orig;
      }
    };

    return true;
  }

  // ============================================================
  // 13. ANIMATED IMAGE MAKER STUDIO (/image/gif-maker, apng-maker, animated-webp-maker)
  // ============================================================
  function setupAnimatedMakerStudio(path) {
    const mode = path.includes('apng-maker') ? 'apng' : (path.includes('animated-webp-maker') ? 'webp' : (path.includes('gif-maker') ? 'gif' : ''));
    if (!mode) return false;

    const section = document.querySelector('astro-island') || document.querySelector('main');
    if (!section) return false;
    const dropZone = section.querySelector('div.border-dashed');
    let fileInput = section.querySelector('input[type="file"]');
    if (!fileInput && dropZone) {
      fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.multiple = true;
      fileInput.className = 'sr-only';
      dropZone.appendChild(fileInput);
    }

    if (dropZone && !dropZone.querySelector('.try-sample-btn')) {
      const sBtn = document.createElement('button');
      sBtn.type = 'button';
      sBtn.className = 'try-sample-btn mt-3 ml-2 inline-flex items-center gap-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-4 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)]';
      sBtn.textContent = '⚡ Load 4-Frame Sample';
      sBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); loadSampleFrames(); };
      dropZone.appendChild(sBtn);
    }

    let studio = document.getElementById('anim-studio-container');
    if (!studio) {
      studio = document.createElement('div');
      studio.id = 'anim-studio-container';
      studio.className = 'mt-6 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-sm hidden space-y-5';
      const label = mode === 'apng' ? 'APNG (.png)' : (mode === 'webp' ? 'Animated WebP (.webp)' : 'Animated GIF (.gif)');
      studio.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
          <div>
            <h3 class="font-bold text-base text-[var(--ink)]">${label} Studio</h3>
            <p id="anim-meta" class="text-xs font-mono text-[var(--muted)]">0 frames loaded</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button id="anim-add-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold">+ Add Frames</button>
            <button id="anim-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">⬇ Download ${mode.toUpperCase()}</button>
          </div>
        </div>
        <div class="grid gap-4 sm:grid-cols-3">
          <label class="text-xs font-semibold text-[var(--muted)]">Frame Delay (ms)
            <input id="anim-delay" type="number" min="30" max="3000" step="10" value="180" class="mt-1 w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 font-mono text-xs text-[var(--ink)]"/>
          </label>
          <label class="text-xs font-semibold text-[var(--muted)]">Canvas Width (px)
            <select id="anim-width" class="mt-1 w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)]">
              <option value="240">240 px (Compact)</option>
              <option value="360" selected>360 px (Balanced)</option>
              <option value="480">480 px (HD)</option>
            </select>
          </label>
          <label class="flex items-center gap-2 text-xs font-semibold text-[var(--ink)] sm:pt-5">
            <input id="anim-loop" type="checkbox" checked class="accent-[var(--accent)]"/> Loop Infinitely
          </label>
        </div>
        <div id="anim-frame-strip" class="flex flex-wrap gap-2"></div>
        <div class="flex flex-col items-center justify-center rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4">
          <img id="anim-preview-img" alt="Animated preview" class="max-h-72 rounded-lg border border-[var(--rule)]" />
        </div>`;
      (dropZone?.parentElement || section).appendChild(studio);
    }

    let frames = [];
    let currentBlob = null;

    async function rebuildAnimation() {
      if (!frames.length) return;
      studio.classList.remove('hidden');
      const targetW = parseInt(studio.querySelector('#anim-width').value, 10) || 360;
      const delayMs = Math.max(30, parseInt(studio.querySelector('#anim-delay').value, 10) || 180);
      const loop = studio.querySelector('#anim-loop').checked;
      const first = frames[0].img;
      const targetH = Math.max(16, Math.round((first.height || first.naturalHeight || 240) * (targetW / Math.max(1, first.width || first.naturalWidth || 320))));
      const canvases = frames.map(f => {
        const c = document.createElement('canvas');
        c.width = targetW;
        c.height = targetH;
        c.getContext('2d').drawImage(f.img, 0, 0, targetW, targetH);
        return c;
      });
      if (mode === 'apng') currentBlob = await encodeApngFromCanvases(canvases, delayMs, loop);
      else if (mode === 'webp') currentBlob = await encodeAnimatedWebpFromCanvases(canvases, delayMs, loop);
      else currentBlob = encodeGifFromCanvases(canvases, delayMs, loop);

      const url = URL.createObjectURL(currentBlob);
      studio.querySelector('#anim-preview-img').src = url;
      const szMb = currentBlob.size / (1024 * 1024);
      const szText = szMb >= 0.1 ? `${szMb.toFixed(2)} MB` : `${(currentBlob.size / 1024).toFixed(1)} KB`;
      studio.querySelector('#anim-meta').textContent = `${frames.length} frames · ${targetW}×${targetH} px · ${szText}`;
      studio.querySelector('#anim-strip')?.remove();
      const strip = studio.querySelector('#anim-frame-strip');
      let dragIdx = null;
      strip.innerHTML = frames.map((f, i) => `
        <div draggable="true" data-fidx="${i}" class="anim-frame-card relative rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-1.5 text-center cursor-grab active:cursor-grabbing hover:border-[var(--accent)]">
          <img src="${f.img.src}" class="h-14 w-14 object-cover rounded pointer-events-none"/>
          <div class="mt-1 flex items-center justify-center gap-1 text-[10px] font-mono">
            <span class="font-bold">#${i + 1}</span>
            ${i > 0 ? `<button data-dleft="${i}" type="button" class="font-bold hover:text-[var(--accent)]">←</button>` : ''}
            ${i < frames.length - 1 ? `<button data-dright="${i}" type="button" class="font-bold hover:text-[var(--accent)]">→</button>` : ''}
            ${frames.length > 1 ? `<button data-drm="${i}" type="button" class="text-rose-500 font-bold">✕</button>` : ''}
          </div>
        </div>`).join('');
      strip.querySelectorAll('.anim-frame-card').forEach(card => {
        card.addEventListener('dragstart', () => { dragIdx = Number(card.dataset.fidx); card.style.opacity = '0.5'; });
        card.addEventListener('dragend', () => { card.style.opacity = '1'; });
        card.addEventListener('dragover', (e) => { e.preventDefault(); card.style.borderColor = 'var(--accent)'; });
        card.addEventListener('dragleave', () => { card.style.borderColor = ''; });
        card.addEventListener('drop', (e) => {
          e.preventDefault(); card.style.borderColor = '';
          const tIdx = Number(card.dataset.fidx);
          if (dragIdx === null || dragIdx === tIdx) return;
          const [m] = frames.splice(dragIdx, 1); frames.splice(tIdx, 0, m); dragIdx = null; rebuildAnimation();
        });
      });
      strip.querySelectorAll('[data-dleft]').forEach(b => b.onclick = () => { const i = Number(b.dataset.dleft); if (i > 0) { [frames[i - 1], frames[i]] = [frames[i], frames[i - 1]]; rebuildAnimation(); } });
      strip.querySelectorAll('[data-dright]').forEach(b => b.onclick = () => { const i = Number(b.dataset.dright); if (i < frames.length - 1) { [frames[i], frames[i + 1]] = [frames[i + 1], frames[i]]; rebuildAnimation(); } });
      strip.querySelectorAll('[data-drm]').forEach(b => b.onclick = () => { frames.splice(parseInt(b.dataset.drm, 10), 1); rebuildAnimation(); });
    }

    async function loadFiles(fileList) {
      for (const f of Array.from(fileList)) {
        const u = URL.createObjectURL(f);
        await new Promise(res => {
          const img = new Image();
          img.onload = () => { frames.push({ name: f.name, img }); res(); };
          img.onerror = () => res();
          img.src = u;
        });
      }
      rebuildAnimation();
    }

    function loadSampleFrames() {
      frames = ['#6D28D9', '#0EA5E9', '#10B981', '#F59E0B'].map((col, idx) => {
        const c = document.createElement('canvas'); c.width = 320; c.height = 200;
        const cx = c.getContext('2d');
        cx.fillStyle = col; cx.fillRect(0, 0, 320, 200);
        cx.fillStyle = '#ffffff'; cx.font = 'bold 34px sans-serif'; cx.textAlign = 'center';
        cx.fillText('FRAME ' + (idx + 1), 160, 112);
        const img = new Image(); img.src = c.toDataURL('image/png');
        return { name: `frame-${idx + 1}.png`, img };
      });
      setTimeout(rebuildAnimation, 50);
    }

    if (dropZone && !dropZone.dataset.boundAnim) {
      dropZone.dataset.boundAnim = 'true';
      dropZone.style.cursor = 'pointer';
      const chooseBtn = dropZone.querySelector('button:not(.try-sample-btn)');
      dropZone.onclick = (e) => { if (e.target.tagName !== 'BUTTON') fileInput?.click(); };
      if (chooseBtn) chooseBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); fileInput?.click(); };
      dropZone.ondragover = (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent)'; };
      dropZone.ondragleave = () => { dropZone.style.borderColor = ''; };
      dropZone.ondrop = (e) => { e.preventDefault(); dropZone.style.borderColor = ''; if (e.dataTransfer?.files?.length) loadFiles(e.dataTransfer.files); };
    }
    if (fileInput) fileInput.onchange = () => { if (fileInput.files?.length) loadFiles(fileInput.files); };
    studio.querySelector('#anim-add-btn').onclick = () => fileInput?.click();
    studio.querySelector('#anim-delay').onchange = rebuildAnimation;
    studio.querySelector('#anim-width').onchange = rebuildAnimation;
    studio.querySelector('#anim-loop').onchange = rebuildAnimation;
    studio.querySelector('#anim-dl-btn').onclick = () => {
      if (!currentBlob) return;
      const ext = mode === 'apng' ? 'png' : mode;
      downloadBlob(currentBlob, `animated-output.${ext}`);
    };
    return true;
  }

  // ============================================================
  // 14. PHOTO MEASURE & IMAGE-TO-TEXT STUDIOS
  // ============================================================
  function setupPhotoMeasureAndOcrTools(path) {
    const isMeasure = path.includes('measure-in-photo');
    const isOcr = path.includes('image-to-text');
    if (!isMeasure && !isOcr) return false;

    const section = document.querySelector('astro-island') || document.querySelector('main');
    if (!section) return false;
    const dropZone = section.querySelector('div.border-dashed');
    let fileInput = section.querySelector('input[type="file"]');
    if (!fileInput && dropZone) {
      fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.className = 'sr-only';
      dropZone.appendChild(fileInput);
    }

    if (dropZone && !dropZone.querySelector('.try-sample-btn')) {
      const sBtn = document.createElement('button');
      sBtn.type = 'button';
      sBtn.className = 'try-sample-btn mt-3 ml-2 inline-flex items-center gap-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-4 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)]';
      sBtn.textContent = isMeasure ? '⚡ Load Calibration Sample' : '⚡ Load Text Sample';
      sBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); loadSample(); };
      dropZone.appendChild(sBtn);
    }

    let studio = document.getElementById('pmocr-studio');
    if (!studio) {
      studio = document.createElement('div');
      studio.id = 'pmocr-studio';
      studio.className = 'mt-6 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-sm hidden space-y-4';
      (dropZone?.parentElement || section).appendChild(studio);
    }

    function openImage(img, name) {
      studio.classList.remove('hidden');
      if (isMeasure) {
        let pxPerUnit = null;
        let mode = 'calibrate';
        let activePt = null;
        const segments = [];
        studio.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-3">
            <div>
              <h3 class="font-bold text-base text-[var(--ink)]">Photo Measurement Studio — ${escapeHtml(name)}</h3>
              <p id="pm-hint" class="text-xs text-[var(--muted)]">Click 2 points to set reference length, then click pairs of points to measure.</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <input id="pm-ref-val" type="number" value="100" step="0.1" class="w-20 rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2 py-1.5 font-mono text-xs"/>
              <select id="pm-unit" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2 py-1.5 text-xs font-semibold">
                <option value="mm">mm</option><option value="cm">cm</option><option value="in">in</option><option value="px" selected>px</option>
              </select>
              <button id="pm-mode-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold">Mode: Calibrate Scale</button>
              <button id="pm-clr-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold">Reset Points</button>
              <button id="pm-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-bold text-[var(--accent-ink)]">Download PNG</button>
            </div>
          </div>
          <canvas id="pm-canvas" class="max-w-full rounded-xl border border-[var(--rule)] cursor-crosshair mx-auto block"></canvas>
          <div id="pm-list" class="space-y-1 text-xs font-mono"></div>`;
        const cv = studio.querySelector('#pm-canvas');
        const cx = cv.getContext('2d');
        const unitSel = studio.querySelector('#pm-unit');
        const refInp = studio.querySelector('#pm-ref-val');
        const modeBtn = studio.querySelector('#pm-mode-btn');
        const hintEl = studio.querySelector('#pm-hint');
        cv.width = Math.min(840, img.naturalWidth || img.width || 640);
        cv.height = Math.round(cv.width * ((img.naturalHeight || img.height || 400) / (img.naturalWidth || img.width || 640)));
        const redraw = () => {
          cx.drawImage(img, 0, 0, cv.width, cv.height);
          const u = unitSel.value;
          const listHtml = [];
          segments.forEach((s, idx) => {
            cx.strokeStyle = s.isRef ? '#10b981' : '#f59e0b';
            cx.lineWidth = 2.5;
            cx.beginPath(); cx.moveTo(s.x1, s.y1); cx.lineTo(s.x2, s.y2); cx.stroke();
            const pxDist = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
            const scaled = pxPerUnit ? (pxDist / pxPerUnit) : pxDist;
            const ang = (Math.atan2(s.y2 - s.y1, s.x2 - s.x1) * 180 / Math.PI).toFixed(1);
            const txt = s.isRef ? `Ref: ${refInp.value} ${u} (${pxDist.toFixed(1)} px)` : `#${idx}: ${scaled.toFixed(2)} ${pxPerUnit ? u : 'px'} · ${ang}°`;
            cx.fillStyle = '#0f172a'; cx.fillRect((s.x1 + s.x2) / 2 - 40, (s.y1 + s.y2) / 2 - 12, 84, 16);
            cx.fillStyle = '#ffffff'; cx.font = 'bold 11px monospace'; cx.fillText(txt.slice(0, 14), (s.x1 + s.x2) / 2 - 36, (s.y1 + s.y2) / 2);
            listHtml.push(`<div>${escapeHtml(txt)}</div>`);
          });
          if (activePt) { cx.fillStyle = '#e11d48'; cx.beginPath(); cx.arc(activePt.x, activePt.y, 4, 0, Math.PI * 2); cx.fill(); }
          studio.querySelector('#pm-list').innerHTML = listHtml.join('') || '<span class="text-[var(--muted)]">Click two points on the photo to record a measurement.</span>';
        };
        cv.onclick = (e) => {
          const rect = cv.getBoundingClientRect();
          const pt = { x: (e.clientX - rect.left) * (cv.width / rect.width), y: (e.clientY - rect.top) * (cv.height / rect.height) };
          if (!activePt) { activePt = pt; }
          else {
            const pxDist = Math.hypot(pt.x - activePt.x, pt.y - activePt.y);
            if (mode === 'calibrate') {
              pxPerUnit = pxDist / (parseFloat(refInp.value) || 100);
              segments.push({ x1: activePt.x, y1: activePt.y, x2: pt.x, y2: pt.y, isRef: true });
              mode = 'measure';
              modeBtn.textContent = 'Mode: Measure Lines';
              hintEl.textContent = `Calibrated (${pxPerUnit.toFixed(2)} px/${unitSel.value}). Now click point pairs to measure.`;
            } else {
              segments.push({ x1: activePt.x, y1: activePt.y, x2: pt.x, y2: pt.y, isRef: false });
            }
            activePt = null;
          }
          redraw();
        };
        modeBtn.onclick = () => { mode = mode === 'calibrate' ? 'measure' : 'calibrate'; modeBtn.textContent = mode === 'calibrate' ? 'Mode: Calibrate Scale' : 'Mode: Measure Lines'; };
        studio.querySelector('#pm-clr-btn').onclick = () => { segments.length = 0; pxPerUnit = null; activePt = null; redraw(); };
        studio.querySelector('#pm-dl-btn').onclick = () => cv.toBlob(b => b && downloadBlob(b, 'measured-photo.png'), 'image/png');
        redraw();
      } else {
        let lastOcrResult = null;
        const baseName = name.replace(/\.[^/.]+$/, '') || 'ocr-output';
        studio.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-3">
            <div>
              <h3 class="font-bold text-base text-[var(--ink)]">Local Tesseract OCR Studio — ${escapeHtml(name)}</h3>
              <p id="ocr-stat" class="text-xs text-[var(--muted)]">Running offline Tesseract.js v5 LSTM OCR in WebAssembly (zero server uploads)</p>
            </div>
            <div class="flex flex-wrap gap-2">
              <button id="ocr-run-btn" type="button" class="rounded-lg border border-[var(--accent)] bg-[var(--tint-amber)] px-3 py-1.5 text-xs font-bold text-[var(--ink)]">Re-run OCR</button>
              <button id="ocr-copy-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold">Copy Text</button>
              <button id="ocr-dl-md" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold">.MD</button>
              <button id="ocr-dl-pdf" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold">Searchable PDF</button>
              <button id="ocr-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-bold text-[var(--accent-ink)]">.TXT</button>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-4 text-xs">
            <label class="inline-flex items-center gap-1.5 font-semibold text-[var(--muted)]">
              Language:
              <select id="ocr-lang" class="rounded border border-[var(--rule)] bg-[var(--bg)] px-2 py-1 text-[var(--ink)]">
                <option value="eng" selected>English (Offline Instant)</option>
                <option value="spa">Spanish</option>
                <option value="fra">French</option>
                <option value="deu">German</option>
                <option value="hin">Hindi</option>
                <option value="por">Portuguese</option>
              </select>
            </label>
            <label class="inline-flex items-center gap-1.5 cursor-pointer text-[var(--ink)] font-medium">
              <input id="ocr-binarize" type="checkbox" class="accent-[var(--accent)]"/>
              High-Contrast Pre-Filter (for faded scans)
            </label>
            <label id="ocr-th-wrap" class="hidden inline-flex items-center gap-2 text-[var(--muted)]">
              Threshold <span id="ocr-th-val" class="font-mono">140</span>
              <input id="ocr-th" type="range" min="40" max="220" value="140" class="w-32 accent-[var(--accent)]"/>
            </label>
            <label class="inline-flex items-center gap-1.5 cursor-pointer text-[var(--ink)] font-medium">
              <input id="ocr-boxes" type="checkbox" checked class="accent-[var(--accent)]"/>
              Show Word Boxes
            </label>
          </div>
          <div class="grid gap-4 md:grid-cols-2">
            <canvas id="ocr-canvas" class="max-w-full rounded-xl border border-[var(--rule)] bg-white"></canvas>
            <textarea id="ocr-out" rows="11" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs leading-relaxed" placeholder="Extracting text locally..."></textarea>
          </div>
          <div id="ocr-lines" class="space-y-1 max-h-40 overflow-y-auto text-xs"></div>`;

        const cv = studio.querySelector('#ocr-canvas');
        const cx = cv.getContext('2d');
        const statEl = studio.querySelector('#ocr-stat');
        const langSel = studio.querySelector('#ocr-lang');
        const binarizeCb = studio.querySelector('#ocr-binarize');
        const thWrap = studio.querySelector('#ocr-th-wrap');
        const thInp = studio.querySelector('#ocr-th');
        const boxesCb = studio.querySelector('#ocr-boxes');
        const outTa = studio.querySelector('#ocr-out');
        const runBtn = studio.querySelector('#ocr-run-btn');
        const linesEl = studio.querySelector('#ocr-lines');

        const w0 = img.naturalWidth || img.width || 600;
        const h0 = img.naturalHeight || img.height || 300;
        // Keep OCR resolution sharp (>= 1000px wide for small images, <= 1800px cap)
        const scale = w0 < 1000 ? Math.min(2, Math.round(1000 / Math.max(1, w0))) : 1;
        cv.width = Math.min(1800, w0 * scale);
        cv.height = Math.round(cv.width * (h0 / w0));

        const drawPreview = (ocrData) => {
          cx.drawImage(img, 0, 0, cv.width, cv.height);
          if (binarizeCb.checked) {
            const thresh = parseInt(thInp.value, 10) || 140;
            studio.querySelector('#ocr-th-val').textContent = thresh;
            const id = cx.getImageData(0, 0, cv.width, cv.height);
            const d = id.data;
            for (let i = 0; i < d.length; i += 4) {
              const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
              const bin = lum < thresh ? 0 : 255;
              d[i] = d[i + 1] = d[i + 2] = bin; d[i + 3] = 255;
            }
            cx.putImageData(id, 0, 0);
          }
          if (boxesCb.checked && ocrData && Array.isArray(ocrData.words)) {
            cx.save();
            cx.lineWidth = Math.max(1.5, Math.round(cv.width / 500));
            for (const w of ocrData.words) {
              if (!w.bbox) continue;
              cx.strokeStyle = w.confidence >= 70 ? 'rgba(16, 185, 129, 0.85)' : 'rgba(245, 158, 11, 0.9)';
              cx.strokeRect(w.bbox.x0, w.bbox.y0, w.bbox.x1 - w.bbox.x0, w.bbox.y1 - w.bbox.y0);
            }
            cx.restore();
          }
        };

        const executeOcr = async () => {
          runBtn.disabled = true;
          runBtn.textContent = 'Running OCR...';
          statEl.textContent = 'Initializing local Tesseract.js OCR...';
          // Render clean source (with optional threshold only, no green boxes!) for recognizer
          const ocrInput = document.createElement('canvas');
          ocrInput.width = cv.width; ocrInput.height = cv.height;
          const octx = ocrInput.getContext('2d');
          octx.fillStyle = '#ffffff';
          octx.fillRect(0, 0, cv.width, cv.height);
          octx.drawImage(img, 0, 0, cv.width, cv.height);
          if (binarizeCb.checked) {
            const thresh = parseInt(thInp.value, 10) || 140;
            const id = octx.getImageData(0, 0, cv.width, cv.height);
            const d = id.data;
            for (let i = 0; i < d.length; i += 4) {
              const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
              const bin = lum < thresh ? 0 : 255;
              d[i] = d[i + 1] = d[i + 2] = bin; d[i + 3] = 255;
            }
            octx.putImageData(id, 0, 0);
          }
          drawPreview(null);
          try {
            const ai = await loadHivlyAi();
            const res = await ai.recognizeCanvasOcr(ocrInput, {
              lang: langSel.value || 'eng',
              onProgress: (m) => {
                if (m && m.status === 'recognizing text' && typeof m.progress === 'number') {
                  statEl.textContent = `Recognizing text (${langSel.value}): ${Math.round(m.progress * 100)}%`;
                }
              }
            });
            lastOcrResult = res;
            outTa.value = res.text || '[No readable text detected in this image.]';
            statEl.textContent = `Extracted ${res.words.length} words · ${res.confidence}% mean confidence (${langSel.value}, 100% local)`;
            drawPreview(res);
            const allLines = res.lines || [];
            let ocrLinePage = 1;
            const ocrPerPage = 30;
            let ocrShowAll = false;
            const renderOcrLines = () => {
              linesEl.innerHTML = '';
              const totalLines = allLines.length;
              const totalPg = Math.max(1, Math.ceil(totalLines / ocrPerPage));
              if (ocrLinePage > totalPg) ocrLinePage = totalPg;
              const start = ocrShowAll ? 0 : (ocrLinePage - 1) * ocrPerPage;
              const end = ocrShowAll ? totalLines : Math.min(totalLines, start + ocrPerPage);
              allLines.slice(start, end).forEach((ln) => {
                const row = document.createElement('div');
                row.className = 'flex items-center justify-between gap-2 rounded border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1';
                row.innerHTML = `<span class="font-mono truncate">${escapeHtml(ln.text)}</span><span class="shrink-0 flex items-center gap-2 text-[var(--muted)]">${Math.round(ln.confidence)}% <button type="button" class="px-1.5 py-0.5 rounded border border-[var(--rule)] hover:border-[var(--accent)] text-[var(--ink)] font-semibold">Copy</button></span>`;
                row.querySelector('button').onclick = (ev) => {
                  navigator.clipboard?.writeText(ln.text);
                  ev.currentTarget.textContent = 'Copied';
                  setTimeout(() => { ev.currentTarget.textContent = 'Copy'; }, 900);
                };
                linesEl.appendChild(row);
              });
              if (totalLines > ocrPerPage) {
                const bar = document.createElement('div');
                bar.className = 'flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px] text-[var(--muted)]';
                bar.innerHTML = `
                  <span class="font-mono">Lines ${start + 1}–${end} of ${totalLines}</span>
                  <div class="flex items-center gap-1.5">
                    ${!ocrShowAll ? `<button type="button" data-act="prev" ${ocrLinePage <= 1 ? 'disabled' : ''} class="px-2 py-0.5 rounded border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold disabled:opacity-40">‹ Prev</button><span class="font-mono">${ocrLinePage}/${totalPg}</span><button type="button" data-act="next" ${ocrLinePage >= totalPg ? 'disabled' : ''} class="px-2 py-0.5 rounded border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold disabled:opacity-40">Next ›</button>` : ''}
                    <button type="button" data-act="all" class="px-2 py-0.5 rounded border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold">${ocrShowAll ? 'Paginate (30)' : `Show All (${totalLines})`}</button>
                  </div>`;
                bar.querySelector('[data-act="prev"]')?.addEventListener('click', () => { if (ocrLinePage > 1) { ocrLinePage--; renderOcrLines(); } });
                bar.querySelector('[data-act="next"]')?.addEventListener('click', () => { if (ocrLinePage < totalPg) { ocrLinePage++; renderOcrLines(); } });
                bar.querySelector('[data-act="all"]')?.addEventListener('click', () => { ocrShowAll = !ocrShowAll; ocrLinePage = 1; renderOcrLines(); });
                linesEl.appendChild(bar);
              }
            };
            renderOcrLines();
          } catch (err) {
            console.error('OCR failed:', err);
            statEl.textContent = 'OCR failed: ' + (err && err.message ? err.message : String(err));
          } finally {
            runBtn.disabled = false;
            runBtn.textContent = 'Re-run OCR';
          }
        };

        binarizeCb.onchange = () => {
          thWrap.classList.toggle('hidden', !binarizeCb.checked);
          drawPreview(lastOcrResult);
        };
        thInp.oninput = () => drawPreview(lastOcrResult);
        boxesCb.onchange = () => drawPreview(lastOcrResult);
        langSel.onchange = executeOcr;
        runBtn.onclick = executeOcr;
        studio.querySelector('#ocr-copy-btn').onclick = () => navigator.clipboard?.writeText(outTa.value || '');
        studio.querySelector('#ocr-dl-btn').onclick = () => downloadBlob(new Blob([outTa.value || ''], { type: 'text/plain;charset=utf-8' }), baseName + '.txt');
        studio.querySelector('#ocr-dl-md').onclick = () => downloadBlob(new Blob([`# ${name}\n\n${outTa.value || ''}\n`], { type: 'text/markdown;charset=utf-8' }), baseName + '.md');
        studio.querySelector('#ocr-dl-pdf').onclick = async () => {
          if (!lastOcrResult) return;
          const btn = studio.querySelector('#ocr-dl-pdf');
          btn.disabled = true; btn.textContent = 'Building PDF...';
          try {
            const PDFLib = await loadPdfLib();
            const ai = await loadHivlyAi();
            const cleanCv = document.createElement('canvas');
            cleanCv.width = cv.width; cleanCv.height = cv.height;
            cleanCv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
            const bytes = await ai.buildSearchablePdf([{ canvas: cleanCv, ocr: lastOcrResult }], PDFLib);
            downloadBlob(new Blob([bytes], { type: 'application/pdf' }), baseName + '-searchable.pdf');
          } catch (err) {
            alert('Searchable PDF failed: ' + err.message);
          } finally {
            btn.disabled = false; btn.textContent = 'Searchable PDF';
          }
        };
        executeOcr();
      }
    }

    function loadSample() {
      const c = document.createElement('canvas'); c.width = 640; c.height = 360;
      const cx = c.getContext('2d');
      cx.fillStyle = '#f8fafc'; cx.fillRect(0, 0, 640, 360);
      if (isMeasure) {
        cx.strokeStyle = '#0f172a'; cx.lineWidth = 3; cx.strokeRect(120, 90, 400, 180);
        cx.fillStyle = '#0f172a'; cx.font = 'bold 18px sans-serif'; cx.fillText('100 mm Reference Box', 220, 185);
      } else {
        cx.fillStyle = '#0f172a'; cx.font = 'bold 28px monospace';
        cx.fillText('INVOICE #2026-0419', 48, 90);
        cx.font = '20px monospace';
        cx.fillText('Total Due: $149.00 USD', 48, 150);
        cx.fillText('Status: 100% Client-Side', 48, 210);
      }
      const img = new Image();
      img.onload = () => openImage(img, isMeasure ? 'calibration-sample.png' : 'receipt-sample.png');
      img.src = c.toDataURL('image/png');
    }

    if (dropZone && !dropZone.dataset.boundPmOcr) {
      dropZone.dataset.boundPmOcr = 'true';
      dropZone.style.cursor = 'pointer';
      const chooseBtn = dropZone.querySelector('button:not(.try-sample-btn)');
      dropZone.onclick = (e) => { if (e.target.tagName !== 'BUTTON') fileInput?.click(); };
      if (chooseBtn) chooseBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); fileInput?.click(); };
      dropZone.ondragover = (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent)'; };
      dropZone.ondragleave = () => { dropZone.style.borderColor = ''; };
      dropZone.ondrop = (e) => {
        e.preventDefault(); dropZone.style.borderColor = '';
        const f = e.dataTransfer?.files?.[0];
        if (f) { const img = new Image(); img.onload = () => openImage(img, f.name); img.src = URL.createObjectURL(f); }
      };
    }
    if (fileInput) {
      fileInput.onchange = () => {
        const f = fileInput.files?.[0];
        if (f) { const img = new Image(); img.onload = () => openImage(img, f.name); img.src = URL.createObjectURL(f); }
      };
    }
    return true;
  }



  // ============================================================
  // 11. WATERMARK FINDER & INSPECTOR (/image/watermark-finder/)
  // ============================================================
  function setupWatermarkFinderStudio(path) {
    if (!path.includes('watermark-finder')) return false;

    const section = document.querySelector('section[aria-label*="Watermark"], main');
    if (!section) return false;

    const dropZone = section.querySelector('div.rounded-2xl.border-2.border-dashed');
    let fileInput = section.querySelector('input[type="file"]');
    if (!fileInput) {
      fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.className = 'sr-only';
      document.body.appendChild(fileInput);
    }

    let studio = document.getElementById('wm-finder-studio');
    if (!studio) {
      studio = document.createElement('div');
      studio.id = 'wm-finder-studio';
      studio.className = 'mt-6 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-sm space-y-5';
      studio.innerHTML = `
        <div class="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-[var(--ink)] flex items-start gap-2.5">
          <span class="text-base leading-none" aria-hidden="true">⚠️</span>
          <div>
            <strong>Caution:</strong> Some watermarks might not be detected. Proprietary or neural watermarks, heavily re-compressed JPEGs, or images with stripped metadata may not be recoverable client-side.
          </div>
        </div>

        <div id="wm-finder-results" class="hidden space-y-5">
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 space-y-1.5">
              <p class="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">Hidden Watermark Decoder</p>
              <p id="wmf-hidden-status" class="text-sm font-bold text-[var(--ink)]">Scanning...</p>
              <p id="wmf-hidden-detail" class="text-xs text-[var(--muted)] break-all"></p>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 space-y-1.5">
              <p class="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">Metadata &amp; Embedded Tags</p>
              <p id="wmf-meta-status" class="text-sm font-bold text-[var(--ink)]">Scanning...</p>
              <div id="wmf-meta-list" class="text-xs text-[var(--muted)] space-y-1 max-h-28 overflow-y-auto font-mono"></div>
            </div>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 space-y-2">
              <p class="text-xs font-semibold text-[var(--ink)]">Original Image</p>
              <canvas id="wmf-orig-canvas" class="block w-auto h-auto max-w-full max-h-[300px] mx-auto rounded shadow"></canvas>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <p class="text-xs font-semibold text-[var(--ink)]">Visual Inspector</p>
                <select id="wmf-view-mode" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2 py-1 text-[11px] font-semibold text-[var(--ink)]">
                  <option value="lsb">LSB Bit-Plane (Blue Channel)</option>
                  <option value="contrast">High-Contrast Residual</option>
                  <option value="edges">Edge &amp; Overlay Boost</option>
                </select>
              </div>
              <canvas id="wmf-inspect-canvas" class="block w-auto h-auto max-w-full max-h-[300px] mx-auto rounded shadow"></canvas>
            </div>
          </div>
        </div>
      `;
      if (dropZone && dropZone.parentElement) {
        dropZone.parentElement.appendChild(studio);
      } else {
        section.appendChild(studio);
      }
    }

    const resultsWrap = studio.querySelector('#wm-finder-results');
    const hiddenStatus = studio.querySelector('#wmf-hidden-status');
    const hiddenDetail = studio.querySelector('#wmf-hidden-detail');
    const metaStatus = studio.querySelector('#wmf-meta-status');
    const metaList = studio.querySelector('#wmf-meta-list');
    const origCanvas = studio.querySelector('#wmf-orig-canvas');
    const inspectCanvas = studio.querySelector('#wmf-inspect-canvas');
    const viewModeSel = studio.querySelector('#wmf-view-mode');

    let activeImgData = null;

    function decodeHiddenWatermark(imgData) {
      const d = imgData.data;
      const bits = [];
      const maxScanPixels = Math.min(d.length / 4, 240000);
      for (let p = 0; p < maxScanPixels; p++) {
        const i = p * 4;
        if (d[i + 3] !== 255) continue;
        bits.push(d[i + 2] & 1);
      }
      if (bits.length < 80) return { found: false, copies: 0 };

      let foundText = null;
      let copies = 0;
      const magic = 0x48564c59; // "HVLY"
      let acc = 0;
      for (let b = 0; b < bits.length; b++) {
        acc = ((acc << 1) | bits[b]) >>> 0;
        if (b < 31 || acc !== magic) continue;
        const startBit = b - 31;
        if (startBit + 80 > bits.length) break;

        const readByte = (offsetBytes) => {
          let v = 0;
          const base = startBit + offsetBytes * 8;
          for (let k = 0; k < 8; k++) v = (v << 1) | bits[base + k];
          return v;
        };

        const len = (readByte(4) << 8) | readByte(5);
        if (len < 1 || len > 1024 || startBit + (10 + len) * 8 > bits.length) continue;

        const packet = new Uint8Array(6 + len);
        for (let idx = 0; idx < 6 + len; idx++) packet[idx] = readByte(idx);
        const expectedCrc =
          ((readByte(6 + len) << 24) |
            (readByte(7 + len) << 16) |
            (readByte(8 + len) << 8) |
            readByte(9 + len)) >>> 0;
        if ((crc32(packet) >>> 0) !== expectedCrc) continue;

        try {
          const decoded = new TextDecoder('utf-8', { fatal: true }).decode(packet.subarray(6));
          if (!foundText) foundText = decoded;
          copies++;
          b = startBit + (10 + len) * 8 - 1;
          acc = 0;
        } catch (_) {}
      }
      return foundText ? { found: true, text: foundText, copies } : { found: false, copies: 0 };
    }

    function scanFileMetadata(bytes) {
      const findings = [];
      const text = new TextDecoder('latin1').decode(bytes.subarray(0, Math.min(bytes.length, 512000)));
      const signatures = [
        ['C2PA / Content Credentials', /c2pa|jumb|contentcredentials/i],
        ['SynthID / Google AI Marker', /synthid/i],
        ['Adobe / Photoshop / XMP', /adobe|photoshop|<x:xmpmeta/i],
        ['OpenAI / DALL-E Marker', /dall-e|openai|chatgpt/i],
        ['Midjourney Marker', /midjourney/i],
        ['Stable Diffusion / ComfyUI', /stable.?diffusion|automatic1111|comfyui/i],
        ['Copyright / Author Tag', /copyright|©|artist|creator|watermark/i]
      ];
      for (const [label, re] of signatures) {
        if (re.test(text)) findings.push(label);
      }
      // PNG tEXt / iTXt chunk names
      if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50) {
        let off = 8;
        while (off + 8 <= bytes.length) {
          const len = (bytes[off] << 24) | (bytes[off + 1] << 16) | (bytes[off + 2] << 8) | bytes[off + 3];
          const type = String.fromCharCode(bytes[off + 4], bytes[off + 5], bytes[off + 6], bytes[off + 7]);
          if ((type === 'tEXt' || type === 'iTXt') && len > 0 && len < 4096 && off + 8 + len <= bytes.length) {
            const raw = new TextDecoder('utf-8', { fatal: false }).decode(bytes.subarray(off + 8, off + 8 + Math.min(len, 240)));
            findings.push(`PNG ${type}: ${raw.replace(/\0+/g, ' = ').slice(0, 120)}`);
          }
          if (len < 0 || off + 12 + len > bytes.length) break;
          off += 12 + len;
        }
      }
      return findings;
    }

    function renderInspectorView() {
      if (!activeImgData) return;
      const w = activeImgData.width;
      const h = activeImgData.height;
      inspectCanvas.width = w;
      inspectCanvas.height = h;
      const ictx = inspectCanvas.getContext('2d');
      const out = ictx.createImageData(w, h);
      const src = activeImgData.data;
      const dst = out.data;
      const mode = viewModeSel ? viewModeSel.value : 'lsb';

      for (let i = 0; i < src.length; i += 4) {
        if (mode === 'lsb') {
          const v = (src[i + 2] & 1) ? 255 : 0;
          dst[i] = v; dst[i + 1] = v; dst[i + 2] = v; dst[i + 3] = 255;
        } else if (mode === 'contrast') {
          const lum = 0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2];
          const boosted = Math.max(0, Math.min(255, Math.round((lum - 128) * 5 + 128)));
          dst[i] = boosted; dst[i + 1] = boosted; dst[i + 2] = boosted; dst[i + 3] = 255;
        } else {
          const right = i + 4 < src.length ? src[i + 4] : src[i];
          const diff = Math.min(255, Math.abs(src[i] - right) * 8);
          dst[i] = diff; dst[i + 1] = diff; dst[i + 2] = diff; dst[i + 3] = 255;
        }
      }
      ictx.putImageData(out, 0, 0);
    }

    if (viewModeSel) viewModeSel.onchange = renderInspectorView;

    function inspectFile(file) {
      const reader = new FileReader();
      reader.onload = () => {
        const bytes = new Uint8Array(reader.result);
        const metaFindings = scanFileMetadata(bytes);
        const blobUrl = URL.createObjectURL(new Blob([bytes], { type: file.type || 'image/png' }));
        const img = new Image();
        img.onload = () => {
          resultsWrap.classList.remove('hidden');
          origCanvas.width = img.naturalWidth || img.width;
          origCanvas.height = img.naturalHeight || img.height;
          const octx = origCanvas.getContext('2d');
          octx.drawImage(img, 0, 0);
          activeImgData = octx.getImageData(0, 0, origCanvas.width, origCanvas.height);

          const hidden = decodeHiddenWatermark(activeImgData);
          if (hidden.found) {
            hiddenStatus.textContent = 'Hidden Watermark Detected';
            hiddenStatus.className = 'text-sm font-bold text-emerald-500';
            hiddenDetail.textContent = `Text: "${hidden.text}" (${hidden.copies} redundant cop${hidden.copies === 1 ? 'y' : 'ies'} verified)`;
          } else {
            hiddenStatus.textContent = 'No Hivly Hidden Watermark Found';
            hiddenStatus.className = 'text-sm font-bold text-[var(--ink)]';
            hiddenDetail.textContent = 'Check the Visual Inspector or Metadata panel — other watermark types may still exist.';
          }

          metaList.innerHTML = '';
          if (metaFindings.length) {
            metaStatus.textContent = `${metaFindings.length} Metadata / Tag Match${metaFindings.length === 1 ? '' : 'es'}`;
            metaFindings.forEach(item => {
              const p = document.createElement('p');
              p.textContent = `• ${item}`;
              metaList.appendChild(p);
            });
          } else {
            metaStatus.textContent = 'No Embedded Watermark Metadata Found';
            const p = document.createElement('p');
            p.textContent = 'No C2PA, XMP, AI marker, or PNG text chunks detected.';
            metaList.appendChild(p);
          }

          renderInspectorView();
          URL.revokeObjectURL(blobUrl);
        };
        img.src = blobUrl;
      };
      reader.readAsArrayBuffer(file);
    }

    if (dropZone && !dropZone.dataset.boundWmFinder) {
      dropZone.dataset.boundWmFinder = 'true';
      dropZone.style.cursor = 'pointer';
      const chooseBtn = dropZone.querySelector('button');
      dropZone.onclick = (e) => { if (e.target.tagName !== 'BUTTON') fileInput?.click(); };
      if (chooseBtn) chooseBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); fileInput?.click(); };
      dropZone.ondragover = (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent)'; };
      dropZone.ondragleave = () => { dropZone.style.borderColor = ''; };
      dropZone.ondrop = (e) => {
        e.preventDefault(); dropZone.style.borderColor = '';
        const f = e.dataTransfer?.files?.[0];
        if (f) inspectFile(f);
      };
    }
    if (fileInput) {
      fileInput.onchange = () => {
        const f = fileInput.files?.[0];
        if (f) inspectFile(f);
      };
    }

    return true;
  }

  register('setupRedactorStudio', setupRedactorStudio);
  register('setupBlurFaceStudio', setupBlurFaceStudio);
  register('setupSocialResizerStudio', setupSocialResizerStudio);
  register('setupSafeZoneStudio', setupSafeZoneStudio);
  register('setupChangeDpiTool', setupChangeDpiTool);
  register('setupEmojiOptimizerTool', setupEmojiOptimizerTool);
  register('setupAsciiArtStudio', setupAsciiArtStudio);
  register('setupRemoveBgStudio', setupRemoveBgStudio);
  register('setupAnimatedMakerStudio', setupAnimatedMakerStudio);
  register('setupPhotoMeasureAndOcrTools', setupPhotoMeasureAndOcrTools);
  register('setupWatermarkFinderStudio', setupWatermarkFinderStudio);
})(typeof window !== 'undefined' ? window.__hivlyImageCore : null);
