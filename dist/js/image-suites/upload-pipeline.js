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
    renderBeforeAfterCompare,
    encodeGifFromCanvases,
    encodeApngFromCanvases,
    encodeAnimatedWebpFromCanvases,
    register,
    run
  } = core;

  function handleVideoProcessing(files, container) {
    return run('handleVideoProcessing', files, container);
  }

  function setupSliders() {
    const sliders = [
      { id: 'q', unit: '' },
      { id: 'cq', unit: '' },
      { id: 'fine', unit: '°' },
      { id: 'strength', unit: 'x' },
      { id: 'size', unit: 'px' }
    ];

    sliders.forEach(({ id, unit }) => {
      const el = document.getElementById(id);
      if (!el || el.dataset.bound) return;
      el.dataset.bound = 'true';

      const label = document.querySelector(`label[for="${id}"]`);
      const valSpan = label ? label.querySelector('span:last-child') : null;

      el.addEventListener('input', () => {
        if (valSpan) valSpan.textContent = el.value + unit;
        if (window._reprocessActiveImages) window._reprocessActiveImages();
      });
    });

    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (island && !island.dataset.liveSpecBound) {
      island.dataset.liveSpecBound = 'true';
      const updateImgSpec = () => {
        if (window._reprocessActiveImages) window._reprocessActiveImages();
        const ctrls = Array.from(island.querySelectorAll('input:not([type="file"]):not([type="hidden"]):not([type="checkbox"]), select, textarea'))
          .filter(c => c.id !== 'cmdk-input' && String(c.value || '').trim() !== '');
        if (!ctrls.length) return;
        let specBar = document.getElementById('img-target-spec');
        if (!specBar) {
          specBar = document.createElement('p');
          specBar.id = 'img-target-spec';
          specBar.className = 'mt-2 text-xs font-mono text-[var(--muted)]';
          island.appendChild(specBar);
        }
        const summary = ctrls.slice(0, 4).map(c => {
          const lbl = (c.closest('label')?.querySelector('span')?.textContent || c.getAttribute('aria-label') || c.placeholder || 'Value').trim().slice(0, 18);
          return `${lbl}: ${String(c.value).trim().slice(0, 24)}`;
        }).join(' · ');
        specBar.textContent = `Active settings — ${summary} (drop or select an image above to apply)`;
      };
      island.addEventListener('input', updateImgSpec);
      island.addEventListener('change', updateImgSpec);
    }
  }

  function setupDropZones() {
    const mainZones = Array.from(document.querySelectorAll('main div.border-dashed, main div[class*="border-dashed"], div.rounded-2xl.border-2.border-dashed'))
      .filter(z => z.tagName === 'DIV');
    if (!mainZones.length) return;

    const primaryZone = mainZones[0];
    if (primaryZone.dataset.bound) return;
    primaryZone.dataset.bound = 'true';

    let fileInput = document.querySelector('input[type="file"]');
    if (window.location.pathname.includes('merge-videos') && fileInput) {
      fileInput.multiple = true;
    }
    if (!fileInput) {
      fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.className = 'sr-only';
      document.body.appendChild(fileInput);
    }

    const chooseBtn = primaryZone.querySelector('button') || document.querySelector('button:has(svg)');
    if (chooseBtn && !chooseBtn.dataset.bound) {
      chooseBtn.dataset.bound = 'true';
      chooseBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        fileInput.click();
      });
    }

    if (!window.location.pathname.includes('/video/') && !window.location.pathname.includes('/pdf/') && !primaryZone.querySelector('.try-sample-btn')) {
      const sBtn = document.createElement('button');
      sBtn.type = 'button';
      sBtn.className = 'try-sample-btn mt-3 ml-2 inline-flex items-center gap-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-4 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent-deep)] shadow-sm';
      sBtn.innerHTML = '⚡ Try Sample Photo';
      sBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const sc = document.createElement('canvas');
        sc.width = 960; sc.height = 640;
        const sx = sc.getContext('2d');
        const g = sx.createLinearGradient(0, 0, 960, 640);
        g.addColorStop(0, '#0f172a'); g.addColorStop(0.5, '#1e3a8a'); g.addColorStop(1, '#b45309');
        sx.fillStyle = g; sx.fillRect(0, 0, 960, 640);
        for (let i = 0; i < 45; i++) {
          sx.fillStyle = `hsla(${(i * 23) % 360}, 75%, 60%, 0.35)`;
          sx.beginPath(); sx.arc((i * 97) % 960, (i * 151) % 640, 28 + (i % 5) * 14, 0, Math.PI * 2); sx.fill();
        }
        sx.fillStyle = '#ffffff'; sx.font = 'bold 42px system-ui'; sx.textAlign = 'center';
        sx.fillText('Hivly Image Quality Test 960×640', 480, 310);
        sx.font = '20px monospace'; sx.fillStyle = '#fde68a';
        sx.fillText('Compare Detail & Compression Savings Locally', 480, 360);
        sc.toBlob((b) => {
          if (b) handleFiles([new File([b], 'sample-photo.png', { type: 'image/png' })], primaryZone);
        }, 'image/png');
      };
      primaryZone.appendChild(sBtn);
    }

    fileInput.addEventListener('click', (e) => {
      e.stopPropagation();
    });

    primaryZone.style.cursor = 'pointer';
    primaryZone.addEventListener('click', (e) => {
      if (e.target === fileInput || e.target === chooseBtn || chooseBtn?.contains(e.target)) {
        return;
      }
      fileInput.click();
    });

    ['dragenter', 'dragover'].forEach((eventName) => {
      primaryZone.addEventListener(eventName, (e) => {
        e.preventDefault();
        primaryZone.style.borderColor = 'var(--accent, #f59e0b)';
        primaryZone.style.background = 'rgba(245, 158, 11, 0.05)';
      });
    });

    ['dragleave', 'drop'].forEach((eventName) => {
      primaryZone.addEventListener(eventName, (e) => {
        e.preventDefault();
        primaryZone.style.borderColor = '';
        primaryZone.style.background = '';
      });
    });

    primaryZone.addEventListener('drop', (e) => {
      const dt = e.dataTransfer;
      if (dt && dt.files && dt.files.length) {
        handleFiles(Array.from(dt.files), primaryZone);
      }
    });

    if (!fileInput.dataset.bound) {
      fileInput.dataset.bound = 'true';
      fileInput.addEventListener('change', () => {
        if (fileInput.files && fileInput.files.length) {
          handleFiles(Array.from(fileInput.files), primaryZone);
        }
      });
    }
  }

  let loadedImages = [];
  let currentRotation = 0;
  let currentFlipH = 1;
  let currentFlipV = 1;
  let currentFormat = 'image/webp';

  function handleFiles(files, zone) {
    const isVideoTool = window.location.pathname.includes('/video/');
    const isPdfTool = window.location.pathname.includes('/pdf/') || window.location.pathname.includes('image-to-pdf');

    const validFiles = files.filter(f => {
      if (isVideoTool) return f.type.startsWith('video/') || f.name.match(/\.(mp4|webm|mov|mkv|avi|gif)$/i);
      if (isPdfTool && !window.location.pathname.includes('image-to-pdf')) return f.type === 'application/pdf' || f.name.endsWith('.pdf');
      return f.type.startsWith('image/') || f.name.match(/\.(png|jpe?g|webp|gif|svg|avif|heic)$/i);
    });

    if (!validFiles.length) {
      alert('Please upload a compatible file format.');
      return;
    }

    let resultsContainer = document.getElementById('tool-results-container');
    if (!resultsContainer) {
      resultsContainer = document.createElement('div');
      resultsContainer.id = 'tool-results-container';
      resultsContainer.className = 'mt-8 space-y-4';
      zone.parentElement.appendChild(resultsContainer);
    }

    if (isVideoTool) {
      handleVideoProcessing(validFiles, resultsContainer);
      return;
    }

    resultsContainer.innerHTML = `
      <div class="flex items-center justify-center py-8">
        <div class="h-8 w-8 animate-spin rounded-full border-4 border-[var(--accent)] border-t-transparent"></div>
        <span class="ml-3 font-semibold text-sm text-[var(--ink)]">Loading ${validFiles.length} image${validFiles.length > 1 ? 's' : ''} in browser memory...</span>
      </div>
    `;

    loadedImages = [];
    let processed = 0;

    validFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          loadedImages.push({ file, img, originalSize: file.size });
          processed++;
          if (processed === validFiles.length) {
            processAndRenderImages(resultsContainer);
          }
        };
        img.onerror = () => {
          processed++;
          if (processed === validFiles.length) {
            if (loadedImages.length) processAndRenderImages(resultsContainer);
            else resultsContainer.innerHTML = `<div class="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-xs font-semibold text-red-700">Failed to decode ${escapeHtml(file.name)} in this browser. Try PNG, JPG, or WebP.</div>`;
          }
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function getToolType() {
    const p = window.location.pathname.toLowerCase();
    if (p.includes('app-icon-generator')) return 'app-icon';
    if (p.includes('passport-photo-maker')) return 'passport';
    if (p.includes('instagram-grid-splitter')) return 'grid-split';
    if (p.includes('mobile-wallpaper')) return 'wallpaper';
    if (p.includes('image-to-pdf')) return 'to-pdf';
    if (p.includes('change-dpi')) return 'dpi';
    if (p.includes('emoji-optimizer')) return 'emoji';
    if (p.includes('image-redactor')) return 'redact';
    if (p.includes('image-to-base64')) return 'base64';
    if (p.includes('color-palette')) return 'palette';
    if (p.includes('image-to-ascii')) return 'ascii';
    if (p.includes('circle-crop')) return 'circle';
    if (p.includes('crop-image')) return 'crop';
    if (p.includes('resize-image') || p.includes('social-image-resizer')) return 'resize';
    if (p.includes('watermark') || p.includes('add-text-to-photo')) return 'watermark';
    if (p.includes('rotate') || p.includes('flip')) return 'rotate';
    if (p.includes('blur-face')) return 'blur';
    if (p.includes('svg-to-png') || p.includes('heic-to-jpg') || p.includes('convert')) return 'convert';
    if (p.includes('compress-image')) return 'compress';
    return 'generic';
  }

  function processAndRenderImages(container) {
    container.innerHTML = '';
    const toolType = getToolType();
    if (!loadedImages.length) return;

    window._reprocessActiveImages = () => {
      processAndRenderImages(container);
    };

    // ----------------------------------------------------------------
    // SPECIAL TOOL 1: APP ICON GENERATOR (/image/app-icon-generator/)
    // ----------------------------------------------------------------
    if (toolType === 'app-icon') {
      const item = loadedImages[0];
      const { img, file } = item;

      const iconSpecs = [
        { name: 'App Store (iOS)', size: 1024, type: 'ios' },
        { name: 'iPhone Home (3x)', size: 180, type: 'ios' },
        { name: 'iPhone Home (2x)', size: 120, type: 'ios' },
        { name: 'Settings / Spotlight (3x)', size: 87, type: 'ios' },
        { name: 'Google Play Store', size: 512, type: 'android' },
        { name: 'Android xxxhdpi', size: 192, type: 'android' },
        { name: 'Android xxhdpi', size: 144, type: 'android' },
        { name: 'Android xhdpi', size: 96, type: 'android' },
        { name: 'Android hdpi', size: 72, type: 'android' },
        { name: 'Android mdpi', size: 48, type: 'android' },
        { name: 'Web Favicon 32', size: 32, type: 'web' },
        { name: 'Web Favicon 16', size: 16, type: 'web' }
      ];

      const blobs = {};
      iconSpecs.forEach(s => {
        const c = document.createElement('canvas');
        c.width = s.size;
        c.height = s.size;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, s.size, s.size);
        blobs[s.size] = c.toDataURL('image/png');
      });

      container.innerHTML = `
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
            <div>
              <h3 class="font-bold text-base text-[var(--ink)]">Generated iOS & Android Icon Set</h3>
              <p class="text-xs text-[var(--muted)]">12 production icon sizes from ${escapeHtml(file.name)}</p>
            </div>
            <button id="app-dl-zip" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm flex items-center gap-1.5">
              Download All Icons (ZIP)
            </button>
          </div>

          <div>
            <h4 class="font-bold text-xs uppercase tracking-wider text-[var(--muted)] mb-3">Live Device Preview</h4>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
              <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] flex flex-col items-center gap-3">
                <img src="${blobs[180]}" class="w-20 h-20 shadow-md" style="border-radius: 22%;">
                <span class="text-xs font-bold text-[var(--ink)]">iOS Squircle (180px)</span>
              </div>
              <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] flex flex-col items-center gap-3">
                <img src="${blobs[192]}" class="w-20 h-20 rounded-full shadow-md">
                <span class="text-xs font-bold text-[var(--ink)]">Android Circle (192px)</span>
              </div>
              <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] flex flex-col items-center gap-3">
                <img src="${blobs[512]}" class="w-20 h-20 rounded-xl shadow-md">
                <span class="text-xs font-bold text-[var(--ink)]">Store Master (512px)</span>
              </div>
            </div>
          </div>

          <div>
            <h4 class="font-bold text-xs uppercase tracking-wider text-[var(--muted)] mb-3">All Sizes</h4>
            <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
              ${iconSpecs.map(s => `
                <div class="p-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center flex flex-col items-center justify-between gap-2">
                  <img src="${blobs[s.size]}" class="w-12 h-12 object-contain rounded">
                  <div>
                    <span class="font-mono text-xs font-bold block text-[var(--ink)]">${s.size}×${s.size}</span>
                    <span class="text-[10px] text-[var(--muted)] truncate max-w-[100px] block">${s.name}</span>
                  </div>
                  <a href="${blobs[s.size]}" download="icon-${s.size}.png" class="text-[10px] font-semibold text-[var(--accent-deep)] underline">Download</a>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;

      document.getElementById('app-dl-zip').onclick = async () => {
        const btn = document.getElementById('app-dl-zip');
        btn.disabled = true;
        btn.textContent = 'Generating ZIP...';
        try {
          const JSZip = await loadJsZip();
          const zip = new JSZip();
          const ios = zip.folder('ios');
          const android = zip.folder('android');
          const web = zip.folder('web');

          for (const s of iconSpecs) {
            const dataUrl = blobs[s.size];
            const base64 = dataUrl.split(',')[1];
            const targetFolder = s.type === 'ios' ? ios : (s.type === 'android' ? android : web);
            targetFolder.file(`icon-${s.size}.png`, base64, { base64: true });
          }

          const blob = await zip.generateAsync({ type: 'blob' });
          downloadBlob(blob, 'app-icons.zip');
          btn.textContent = '✓ Downloaded!';
          setTimeout(() => { btn.textContent = 'Download All Icons (ZIP)'; btn.disabled = false; }, 2000);
        } catch (e) {
          alert('Error generating ZIP: ' + e.message);
          btn.disabled = false;
        }
      };
      return;
    }

    // ----------------------------------------------------------------
    // SPECIAL TOOL 2: PASSPORT PHOTO MAKER (/image/passport-photo-maker/)
    // ----------------------------------------------------------------
    if (toolType === 'passport') {
      const item = loadedImages[0];
      const { img, file } = item;

      container.innerHTML = `
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
            <div>
              <h3 class="font-bold text-base text-[var(--ink)]">Passport Photo Ready</h3>
              <p class="text-xs text-[var(--muted)]">Crop and position face with biometric sizing standards</p>
            </div>
            <div class="flex items-center gap-2">
              <button id="pp-dl-single" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-4 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)]">
                Download Single Photo
              </button>
              <button id="pp-dl-sheet" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm">
                Download 4×6 Print Sheet (4 Photos)
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div class="space-y-4">
              <div>
                <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Standard / Country</label>
                <select id="pp-country" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2.5 text-xs font-semibold">
                  <option value="us">US Passport & Visa (2×2 inches / 51×51 mm)</option>
                  <option value="schengen">Schengen & Europe Visa (35×45 mm)</option>
                  <option value="india">India Passport / OCI (35×45 mm)</option>
                  <option value="uk">UK Passport (35×45 mm)</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Background Tint</label>
                <select id="pp-bg" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                  <option value="none">Original Image Background</option>
                  <option value="#ffffff">Pure White</option>
                  <option value="#f8fafc">Off-White / Soft Light</option>
                  <option value="#e0f2fe">Light Blue (Official Diplomatic)</option>
                </select>
              </div>
              <div class="p-4 rounded-xl border border-amber-200 bg-amber-50 text-xs text-amber-800 space-y-1">
                <p class="font-bold">Biometric Guidelines:</p>
                <p>• Eyes should align with the horizontal guide line.</p>
                <p>• Head crown to chin should occupy 70–80% of the vertical photo height.</p>
              </div>
            </div>

            <div class="flex flex-col items-center justify-center p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)]">
              <span class="text-xs font-bold uppercase text-[var(--muted)] mb-3">Biometric Framing Preview</span>
              <div class="relative rounded-lg overflow-hidden border-2 border-gray-300 shadow-md">
                <canvas id="pp-canvas" class="max-w-full max-h-[280px] block"></canvas>
                <div class="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div class="w-3/5 h-4/5 border-2 border-dashed border-red-500 rounded-full opacity-60"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      const canvas = document.getElementById('pp-canvas');
      const ctx2d = canvas.getContext('2d');

      function renderPassport() {
        const country = document.getElementById('pp-country').value;
        const bg = document.getElementById('pp-bg').value;
        const isSquare = country === 'us';

        const targetW = isSquare ? 600 : 413;
        const targetH = isSquare ? 600 : 531;

        canvas.width = targetW;
        canvas.height = targetH;

        if (bg !== 'none') {
          ctx2d.fillStyle = bg;
          ctx2d.fillRect(0, 0, targetW, targetH);
        }

        const aspect = targetW / targetH;
        let cropW = img.width;
        let cropH = Math.round(img.width / aspect);
        if (cropH > img.height) {
          cropH = img.height;
          cropW = Math.round(img.height * aspect);
        }

        const srcX = (img.width - cropW) / 2;
        const srcY = (img.height - cropH) / 2;
        ctx2d.drawImage(img, srcX, srcY, cropW, cropH, 0, 0, targetW, targetH);
      }

      document.getElementById('pp-country').onchange = renderPassport;
      document.getElementById('pp-bg').onchange = renderPassport;
      renderPassport();

      document.getElementById('pp-dl-single').onclick = () => {
        canvas.toBlob(blob => downloadBlob(blob, 'passport-photo.jpg'), 'image/jpeg', 0.95);
      };

      document.getElementById('pp-dl-sheet').onclick = () => {
        // 4x6 inch sheet at 300 DPI = 1800 x 1200
        const sheet = document.createElement('canvas');
        sheet.width = 1800;
        sheet.height = 1200;
        const sctx = sheet.getContext('2d');
        sctx.fillStyle = '#ffffff';
        sctx.fillRect(0, 0, sheet.width, sheet.height);

        // Grid of 4 photos centered
        const pw = canvas.width;
        const ph = canvas.height;
        const startX = 200;
        const startY = 150;
        const gapX = 100;
        const gapY = 80;

        sctx.drawImage(canvas, startX, startY, pw, ph);
        sctx.drawImage(canvas, startX + pw + gapX, startY, pw, ph);
        sctx.drawImage(canvas, startX, startY + ph + gapY, pw, ph);
        sctx.drawImage(canvas, startX + pw + gapX, startY + ph + gapY, pw, ph);

        sheet.toBlob(blob => downloadBlob(blob, 'passport-4x6-print-sheet.jpg'), 'image/jpeg', 0.98);
      };
      return;
    }

    // ----------------------------------------------------------------
    // SPECIAL TOOL 3: INSTAGRAM GRID SPLITTER (/image/instagram-grid-splitter/)
    // ----------------------------------------------------------------
    if (toolType === 'grid-split') {
      const item = loadedImages[0];
      const { img, file } = item;

      container.innerHTML = `
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
            <div>
              <h3 class="font-bold text-base text-[var(--ink)]">Instagram Grid Splitter</h3>
              <p class="text-xs text-[var(--muted)]">Split panoramic image into seamless multi-tile grid</p>
            </div>
            <button id="grid-dl-all" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm">
              Download All Tiles (ZIP)
            </button>
          </div>

          <div class="flex items-center gap-4">
            <label class="text-xs font-bold uppercase text-[var(--muted)]">Layout:</label>
            <div class="flex gap-2">
              <button type="button" class="grid-mode-btn px-3 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold" data-rows="1">3×1 (Banner)</button>
              <button type="button" class="grid-mode-btn px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-xs font-semibold" data-rows="2">3×2 (6 Grid)</button>
              <button type="button" class="grid-mode-btn px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-xs font-semibold" data-rows="3">3×3 (Giant 9)</button>
            </div>
          </div>

          <div id="grid-tiles-display" class="grid grid-cols-3 gap-2 max-w-xl mx-auto bg-black p-2 rounded-xl"></div>
        </div>
      `;

      let currentRows = 1;
      let tileBlobs = [];

      function renderGrid() {
        const display = document.getElementById('grid-tiles-display');
        display.innerHTML = '';
        tileBlobs = [];

        const cols = 3;
        const rows = currentRows;
        const total = cols * rows;

        const tileW = Math.floor(img.width / cols);
        const tileH = Math.floor(img.height / rows);
        const side = Math.min(tileW, tileH);

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const idx = r * cols + c + 1;
            const can = document.createElement('canvas');
            can.width = side;
            can.height = side;
            const ctx = can.getContext('2d');
            ctx.drawImage(img, c * side, r * side, side, side, 0, 0, side, side);

            const dataUrl = can.toDataURL('image/jpeg', 0.92);
            tileBlobs.push({ index: idx, dataUrl, canvas: can });

            const tileDiv = document.createElement('div');
            tileDiv.className = 'relative group aspect-square rounded overflow-hidden';
            tileDiv.innerHTML = `
              <img src="${dataUrl}" class="w-full h-full object-cover">
              <div class="absolute top-1 left-1 bg-black/70 text-white font-mono text-[10px] px-1.5 py-0.5 rounded">#${idx}</div>
              <a href="${dataUrl}" download="instagram-tile-${idx}.jpg" class="absolute inset-0 bg-black/60 hidden group-hover:flex items-center justify-center text-white text-xs font-bold underline">Download</a>
            `;
            display.appendChild(tileDiv);
          }
        }
      }

      document.querySelectorAll('.grid-mode-btn').forEach(btn => {
        btn.onclick = () => {
          document.querySelectorAll('.grid-mode-btn').forEach(b => {
            b.className = 'grid-mode-btn px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-xs font-semibold';
          });
          btn.className = 'grid-mode-btn px-3 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold';
          currentRows = parseInt(btn.dataset.rows, 10);
          renderGrid();
        };
      });

      document.getElementById('grid-dl-all').onclick = async () => {
        const btn = document.getElementById('grid-dl-all');
        btn.disabled = true;
        btn.textContent = 'Packing ZIP...';
        try {
          const JSZip = await loadJsZip();
          const zip = new JSZip();
          tileBlobs.forEach(t => {
            zip.file(`instagram-tile-${t.index}.jpg`, t.dataUrl.split(',')[1], { base64: true });
          });
          const blob = await zip.generateAsync({ type: 'blob' });
          downloadBlob(blob, 'instagram-grid-tiles.zip');
          btn.textContent = '✓ Downloaded!';
          setTimeout(() => { btn.textContent = 'Download All Tiles (ZIP)'; btn.disabled = false; }, 2000);
        } catch(e) {
          alert('Error packing ZIP: ' + e.message);
          btn.disabled = false;
        }
      };

      renderGrid();
      return;
    }

    // ----------------------------------------------------------------
    // SPECIAL TOOL 4: IMAGE TO PDF (/image/image-to-pdf/)
    // ----------------------------------------------------------------
    if (toolType === 'to-pdf') {
      const formatSz = (b) => {
        const mb = (Number(b) || 0) / (1024 * 1024);
        return mb >= 0.1 ? `${mb.toFixed(2)} MB` : `${((Number(b) || 0) / 1024).toFixed(1)} KB`;
      };
      let dragSrcIdx = null;

      const renderPdfGrid = () => {
        container.innerHTML = `
          <div class="space-y-6">
            <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
              <div>
                <h3 class="font-bold text-base text-[var(--ink)]">${loadedImages.length} Image${loadedImages.length > 1 ? 's' : ''} Ready for PDF</h3>
                <p class="text-xs text-[var(--muted)]">Drag images to arrange order (1, 2, 3...) or use ⤒ / ← / →</p>
              </div>
              <button id="img-pdf-btn" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm flex items-center gap-1.5 cursor-pointer">
                Convert & Download PDF
              </button>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4" id="img-pdf-grid">
              ${loadedImages.map((item, idx) => `
                <div draggable="true" data-idx="${idx}" class="img-pdf-card p-2.5 rounded-xl border border-[var(--rule)] bg-[var(--card)] text-center space-y-2 cursor-grab active:cursor-grabbing hover:border-[var(--accent)] transition">
                  <div class="flex items-center justify-between text-xs font-bold">
                    <span class="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)] font-mono">${idx + 1}</span>
                    <span class="text-[10px] font-mono text-[var(--muted)]">${formatSz(item.file?.size)}</span>
                  </div>
                  <img src="${item.img.src}" class="w-full aspect-square object-cover rounded-lg pointer-events-none">
                  <div class="flex items-center justify-center gap-1 pt-1">
                    ${idx > 0 ? `<button type="button" data-act="first" data-idx="${idx}" class="px-1.5 py-0.5 rounded border border-[var(--rule)] bg-[var(--bg)] text-[10px] font-semibold hover:border-[var(--accent)] cursor-pointer" title="Move to First">⤒</button>` : ''}
                    ${idx > 0 ? `<button type="button" data-act="prev" data-idx="${idx}" class="px-1.5 py-0.5 rounded border border-[var(--rule)] bg-[var(--bg)] text-[10px] font-bold hover:border-[var(--accent)] cursor-pointer" title="Move Left">←</button>` : ''}
                    ${idx < loadedImages.length - 1 ? `<button type="button" data-act="next" data-idx="${idx}" class="px-1.5 py-0.5 rounded border border-[var(--rule)] bg-[var(--bg)] text-[10px] font-bold hover:border-[var(--accent)] cursor-pointer" title="Move Right">→</button>` : ''}
                    ${loadedImages.length > 1 ? `<button type="button" data-act="remove" data-idx="${idx}" class="px-1.5 py-0.5 rounded border border-[var(--rule)] bg-[var(--bg)] text-[10px] font-bold text-red-500 hover:border-red-500 cursor-pointer" title="Remove">✕</button>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `;

        container.querySelectorAll('.img-pdf-card').forEach((card) => {
          card.addEventListener('dragstart', (e) => {
            dragSrcIdx = Number(card.dataset.idx);
            card.style.opacity = '0.5';
            if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
          });
          card.addEventListener('dragend', () => { card.style.opacity = '1'; });
          card.addEventListener('dragover', (e) => { e.preventDefault(); card.style.borderColor = 'var(--accent)'; });
          card.addEventListener('dragleave', () => { card.style.borderColor = ''; });
          card.addEventListener('drop', (e) => {
            e.preventDefault();
            card.style.borderColor = '';
            const targetIdx = Number(card.dataset.idx);
            if (dragSrcIdx === null || dragSrcIdx === targetIdx) return;
            const [moved] = loadedImages.splice(dragSrcIdx, 1);
            loadedImages.splice(targetIdx, 0, moved);
            dragSrcIdx = null;
            renderPdfGrid();
          });
        });

        container.querySelectorAll('#img-pdf-grid button[data-act]').forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const idx = Number(btn.dataset.idx);
            const act = btn.dataset.act;
            if (act === 'first' && idx > 0) {
              const [m] = loadedImages.splice(idx, 1);
              loadedImages.unshift(m);
            } else if (act === 'prev' && idx > 0) {
              [loadedImages[idx - 1], loadedImages[idx]] = [loadedImages[idx], loadedImages[idx - 1]];
            } else if (act === 'next' && idx < loadedImages.length - 1) {
              [loadedImages[idx], loadedImages[idx + 1]] = [loadedImages[idx + 1], loadedImages[idx]];
            } else if (act === 'remove' && loadedImages.length > 1) {
              loadedImages.splice(idx, 1);
            }
            renderPdfGrid();
          });
        });

        document.getElementById('img-pdf-btn').onclick = async () => {
          const btn = document.getElementById('img-pdf-btn');
          btn.disabled = true;
          btn.textContent = 'Generating PDF document...';
          try {
            const PDFLib = await loadPdfLib();
            const doc = await PDFLib.PDFDocument.create();

            for (const item of loadedImages) {
              const { file, img } = item;
              let embedded;
              if (file.type === 'image/png') {
                embedded = await doc.embedPng(await file.arrayBuffer());
              } else if (file.type === 'image/jpeg') {
                embedded = await doc.embedJpg(await file.arrayBuffer());
              } else {
                const cv = document.createElement('canvas');
                cv.width = img.naturalWidth || img.width || 800;
                cv.height = img.naturalHeight || img.height || 600;
                cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
                const pngBlob = await new Promise(r => cv.toBlob(r, 'image/png'));
                embedded = await doc.embedPng(await pngBlob.arrayBuffer());
              }

              const page = doc.addPage([embedded.width, embedded.height]);
              page.drawImage(embedded, {
                x: 0,
                y: 0,
                width: embedded.width,
                height: embedded.height
              });
            }

            const pdfBytes = await doc.save();
            downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'converted-images.pdf');
            btn.textContent = '✓ PDF Downloaded!';
            setTimeout(() => { btn.textContent = 'Convert & Download PDF'; btn.disabled = false; }, 2000);
          } catch (e) {
            alert('Error generating PDF: ' + e.message);
            btn.disabled = false;
          }
        };
      };

      renderPdfGrid();
      return;
    }

    // ----------------------------------------------------------------
    // GENERAL TOOLS (Resize, Compress, Crop, Watermark, Convert, Rotate, Palette, ASCII, Base64)
    // ----------------------------------------------------------------
    const header = document.createElement('div');
    header.className = 'flex items-center justify-between pb-2 border-b border-[var(--rule)]';
    header.innerHTML = `
      <span class="font-bold text-base text-[var(--ink)]">${loadedImages.length} Image${loadedImages.length > 1 ? 's' : ''} Processed</span>
      <span class="text-xs text-[var(--accent-deep)] font-semibold uppercase tracking-wide">100% In-Browser Execution</span>
    `;
    container.appendChild(header);

    const list = document.createElement('div');
    list.className = 'space-y-4 mt-4';
    container.appendChild(list);

    loadedImages.forEach((item, idx) => {
      const { img, file, originalSize } = item;
      const w = img.width;
      const h = img.height;
      const origBaseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;

      if (toolType === 'base64') {
        const card = document.createElement('div');
        card.className = 'p-5 rounded-2xl border border-[var(--rule)] bg-[var(--card)] space-y-3';
        const dataUrl = img.src;
        card.innerHTML = `
          <div class="flex items-center justify-between">
            <span class="font-bold text-sm text-[var(--ink)]">${escapeHtml(file.name)}</span>
            <button id="b64-btn-${idx}" class="px-3 py-1.5 rounded bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs">Copy Data URI</button>
          </div>
          <textarea readonly rows="4" class="w-full p-2 font-mono text-xs rounded border border-[var(--rule)] bg-[var(--bg)]">${dataUrl}</textarea>
        `;
        card.querySelector(`#b64-btn-${idx}`).onclick = () => {
          navigator.clipboard.writeText(dataUrl).then(() => alert('Copied base64 to clipboard!'));
        };
        list.appendChild(card);
        return;
      }

      if (toolType === 'palette') {
        const card = document.createElement('div');
        card.className = 'p-5 rounded-2xl border border-[var(--rule)] bg-[var(--card)] space-y-3';
        const sampleC = document.createElement('canvas');
        sampleC.width = 60;
        sampleC.height = 60;
        const sctx = sampleC.getContext('2d');
        sctx.drawImage(img, 0, 0, 60, 60);
        const data = sctx.getImageData(0, 0, 60, 60).data;
        const colors = [];
        for (let i = 0; i < 6; i++) {
          const px = i * 200 * 4;
          const hex = '#' + [data[px], data[px+1], data[px+2]].map(x => x.toString(16).padStart(2, '0')).join('');
          colors.push(hex);
        }
        card.innerHTML = `
          <h4 class="font-bold text-sm text-[var(--ink)]">Extracted Palette: ${escapeHtml(file.name)}</h4>
          <div class="grid grid-cols-6 gap-2">
            ${colors.map(c => `
              <div class="p-2 rounded border border-[var(--rule)] bg-[var(--bg)] text-center cursor-pointer" onclick="navigator.clipboard.writeText('${c}').then(()=>alert('Copied ${c}!'))">
                <div class="h-12 rounded w-full mb-1" style="background-color: ${c}"></div>
                <span class="font-mono text-[10px] font-bold">${c.toUpperCase()}</span>
              </div>
            `).join('')}
          </div>
        `;
        list.appendChild(card);
        return;
      }

      // Default Canvas Processing + Interactive Before/After Visual Result
      const canvas = document.createElement('canvas');
      const ctx2d = canvas.getContext('2d');
      let outW = w;
      let outH = h;
      const requestedFmt = window._compressOutputFormat || 'auto';
      let exportFormat = file.type || 'image/jpeg';
      if (toolType === 'compress') {
        if (requestedFmt === 'webp') exportFormat = 'image/webp';
        else if (requestedFmt === 'jpeg') exportFormat = 'image/jpeg';
        else if (requestedFmt === 'png') exportFormat = 'image/png';
        else exportFormat = (file.type === 'image/png' || file.type === 'image/bmp') ? 'image/webp' : (file.type || 'image/jpeg');
      }
      let exportExt = exportFormat.includes('webp') ? 'webp' : (exportFormat.includes('png') ? 'png' : 'jpg');
      let quality = 0.85;

      if (toolType === 'circle') {
        const side = Math.min(w, h);
        canvas.width = side;
        canvas.height = side;
        ctx2d.beginPath();
        ctx2d.arc(side/2, side/2, side/2, 0, Math.PI * 2);
        ctx2d.clip();
        ctx2d.drawImage(img, (w - side)/2, (h - side)/2, side, side, 0, 0, side, side);
        exportFormat = 'image/png';
        exportExt = 'png';
      } else if (toolType === 'resize') {
        const wInp = document.querySelector('input[type="number"][value="1280"], input[type="number"]');
        outW = wInp ? parseInt(wInp.value, 10) : 1280;
        outH = Math.round((h * outW) / w);
        canvas.width = outW;
        canvas.height = outH;
        ctx2d.drawImage(img, 0, 0, outW, outH);
      } else if (toolType === 'compress') {
        const qEl = document.getElementById('q');
        quality = qEl ? parseInt(qEl.value, 10) / 100 : 0.72;
        canvas.width = w;
        canvas.height = h;
        ctx2d.drawImage(img, 0, 0, w, h);
      } else if (toolType === 'crop') {
        const side = Math.min(w, h);
        canvas.width = side;
        canvas.height = side;
        ctx2d.drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, side, side);
      } else if (toolType === 'blur') {
        canvas.width = w;
        canvas.height = h;
        ctx2d.filter = 'blur(10px)';
        ctx2d.drawImage(img, 0, 0, w, h);
        ctx2d.filter = 'none';
      } else if (toolType === 'redact') {
        canvas.width = w;
        canvas.height = h;
        ctx2d.drawImage(img, 0, 0, w, h);
        ctx2d.fillStyle = '#000000';
        ctx2d.fillRect(Math.round(w * 0.1), Math.round(h * 0.3), Math.round(w * 0.8), Math.round(h * 0.12));
        ctx2d.fillRect(Math.round(w * 0.2), Math.round(h * 0.5), Math.round(w * 0.6), Math.round(h * 0.1));
      } else if (toolType === 'rotate') {
        const isFlipH = window.location.pathname.includes('flip');
        canvas.width = isFlipH ? w : h;
        canvas.height = isFlipH ? h : w;
        ctx2d.translate(canvas.width / 2, canvas.height / 2);
        if (isFlipH) ctx2d.scale(-1, 1);
        else ctx2d.rotate(Math.PI / 2);
        ctx2d.drawImage(img, -w / 2, -h / 2);
      } else {
        canvas.width = w;
        canvas.height = h;
        ctx2d.drawImage(img, 0, 0, w, h);
      }

      // Add Compress Format + Batch bar once above list
      if (toolType === 'compress' && idx === 0 && !document.getElementById('cmp-img-fmt-bar')) {
        const fmtBar = document.createElement('div');
        fmtBar.id = 'cmp-img-fmt-bar';
        fmtBar.className = 'flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 text-xs';
        fmtBar.innerHTML = `
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-bold text-[var(--muted)] uppercase">Output Format:</span>
            <select id="cmp-img-fmt" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 font-semibold text-[var(--ink)]">
              <option value="auto" ${requestedFmt === 'auto' ? 'selected' : ''}>Auto (WebP/JPG — Smallest Size)</option>
              <option value="webp" ${requestedFmt === 'webp' ? 'selected' : ''}>WebP (Best Compression)</option>
              <option value="jpeg" ${requestedFmt === 'jpeg' ? 'selected' : ''}>JPEG</option>
              <option value="png" ${requestedFmt === 'png' ? 'selected' : ''}>PNG (Lossless)</option>
            </select>
          </div>
          <span class="font-mono text-[var(--muted)]">Adjust Quality slider above to compare live</span>
        `;
        list.parentElement.insertBefore(fmtBar, list);
        fmtBar.querySelector('#cmp-img-fmt').onchange = (ev) => {
          window._compressOutputFormat = ev.target.value;
          processAndRenderImages(container);
        };
      }

      canvas.toBlob(blob => {
        if (!blob) return;
        const resultUrl = URL.createObjectURL(blob);
        const origKb = (file.size / 1024).toFixed(1);
        const newKb = (blob.size / 1024).toFixed(1);
        const diffPct = file.size > 0 ? (((file.size - blob.size) / file.size) * 100) : 0;
        const badgeTxt = diffPct >= 0 ? `−${diffPct.toFixed(1)}% smaller` : `+${Math.abs(diffPct).toFixed(1)}% larger`;

        const card = document.createElement('div');
        card.className = 'p-4 rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm space-y-3';
        card.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <img src="${resultUrl}" alt="Result thumbnail" class="w-14 h-14 object-cover rounded-lg border border-[var(--rule)] shrink-0">
              <div class="min-w-0">
                <p class="font-bold text-sm text-[var(--ink)] truncate">${escapeHtml(file.name)} → .${exportExt}</p>
                <p class="text-xs text-[var(--muted)] font-mono">${origKb} KB → <strong class="text-[var(--ink)]">${newKb} KB</strong> (${canvas.width}×${canvas.height}) <span class="ml-1 font-bold ${diffPct >= 0 ? 'text-emerald-500' : 'text-amber-500'}">${badgeTxt}</span></p>
              </div>
            </div>
            <button type="button" class="cmp-dl-item px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs hover:opacity-90 shadow-sm">
              Download ${exportExt.toUpperCase()}
            </button>
          </div>
          <div id="cmp-visual-${idx}"></div>
        `;
        card.querySelector('.cmp-dl-item').onclick = () => downloadBlob(blob, `${origBaseName}-${toolType}.${exportExt}`);
        list.appendChild(card);

        if (typeof renderBeforeAfterCompare === 'function') {
          renderBeforeAfterCompare(card.querySelector(`#cmp-visual-${idx}`), {
            beforeUrl: img.src,
            afterUrl: resultUrl,
            beforeMeta: `${origKb} KB`,
            afterMeta: `${newKb} KB (.${exportExt.toUpperCase()})`,
            savingsText: badgeTxt,
            savingsPositive: diffPct >= 0
          });
        }
      }, exportFormat, exportFormat === 'image/png' ? undefined : quality);
    });
  }

  // ============================================================
  // VIDEO TOOLS SUITE (Complete 15-Tool Support)
  // ============================================================

  register('setupSliders', setupSliders);
  register('setupDropZones', setupDropZones);
})(typeof window !== 'undefined' ? window.__hivlyImageCore : null);
