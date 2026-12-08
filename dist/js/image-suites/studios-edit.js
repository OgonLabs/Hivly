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

  function setupWatermarkTool(path) {
    if (!path.includes('watermark-image') && !path.includes('add-text-to-photo')) return false;

    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return false;

    const dropzone = island.querySelector('div.border-dashed, div[class*="border-dashed"]');
    let fileInput = island.querySelector('input[type="file"]:not(#wm-logo-file)');
    const chooseBtn = dropzone ? dropzone.querySelector('button') : null;

    if (!fileInput) {
      fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.multiple = true;
      fileInput.className = 'sr-only';
      island.appendChild(fileInput);
    }

    let previewCard = island.querySelector('.order-2.rounded-xl') || island.querySelector('.rounded-xl:has(p)');
    let previewBox = previewCard ? (previewCard.querySelector('.flex.h-\\[280px\\], .h-\\[280px\\]') || previewCard.querySelector('div')) : null;

    if (!previewBox) {
      let grid = island.querySelector('.grid.gap-6');
      if (!grid) {
        grid = document.createElement('div');
        grid.className = 'mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]';
        island.appendChild(grid);
      }
      previewCard = document.createElement('div');
      previewCard.className = 'order-2 rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 lg:order-1';
      previewCard.innerHTML = '<p class="mb-2 text-sm font-semibold">Live preview</p><div class="flex h-[280px] items-center justify-center text-sm text-[var(--muted)]"></div>';
      grid.appendChild(previewCard);
      previewBox = previewCard.querySelector('div');
    }

    previewBox.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.id = 'watermark-live-preview';
    canvas.style.maxWidth = '100%';
    canvas.style.maxHeight = '280px';
    canvas.style.objectFit = 'contain';
    canvas.style.borderRadius = '8px';
    canvas.style.boxShadow = '0 6px 18px rgba(0,0,0,0.25)';
    canvas.style.display = 'block';
    canvas.style.margin = '0 auto';
    previewBox.appendChild(canvas);

    let actionPanel = previewCard.querySelector('#wm-action-panel');
    if (!actionPanel) {
      actionPanel = document.createElement('div');
      actionPanel.id = 'wm-action-panel';
      actionPanel.className = 'mt-4 pt-3 border-t border-[var(--rule)] space-y-2';
      actionPanel.innerHTML = `
        <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 space-y-2">
          <label class="flex items-center gap-2 text-xs font-semibold text-[var(--ink)] cursor-pointer">
            <input id="wm-hidden-toggle" type="checkbox" class="rounded border-[var(--rule)] accent-[var(--accent)]">
            <span>Embed Hidden Watermark (Invisible, Tiled)</span>
          </label>
          <div id="wm-hidden-opts" class="hidden space-y-2 pt-1">
            <input id="wm-hidden-text" type="text" maxlength="512" placeholder="Hidden watermark text (defaults to watermark text)" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 text-xs text-[var(--ink)]" />
            <label class="flex items-center gap-2 text-[11px] text-[var(--muted)] cursor-pointer">
              <input id="wm-hidden-only" type="checkbox" class="rounded border-[var(--rule)] accent-[var(--accent)]">
              <span>Invisible only (hide visible text/logo watermark)</span>
            </label>
            <p class="text-[11px] text-[var(--muted)]">Embedded redundantly across pixels (survives cropping). Always exported as lossless PNG to preserve hidden data.</p>
          </div>
        </div>
        <div class="flex items-center justify-between text-xs text-[var(--muted)]">
          <span id="wm-status-text">Sample preview · Drop your images to apply</span>
          <span id="wm-res-text" class="font-mono">800×600</span>
        </div>
        <button id="wm-download-btn" type="button" class="w-full rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-sm py-2.5 px-4 shadow hover:opacity-90 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
          Download Watermarked Image
        </button>
        <button id="wm-download-zip" type="button" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs py-2 px-3 hover:border-[var(--accent)] transition-all hidden cursor-pointer">
          Download All Images as ZIP
        </button>
      `;
      previewCard.appendChild(actionPanel);
    }

    const statusText = actionPanel.querySelector('#wm-status-text');
    const resText = actionPanel.querySelector('#wm-res-text');
    const dlBtn = actionPanel.querySelector('#wm-download-btn');
    const dlZipBtn = actionPanel.querySelector('#wm-download-zip');
    const hiddenToggle = actionPanel.querySelector('#wm-hidden-toggle');
    const hiddenOpts = actionPanel.querySelector('#wm-hidden-opts');
    const hiddenTextInp = actionPanel.querySelector('#wm-hidden-text');
    const hiddenOnlyCheck = actionPanel.querySelector('#wm-hidden-only');

    if (hiddenToggle && hiddenOpts) {
      hiddenToggle.addEventListener('change', () => {
        hiddenOpts.classList.toggle('hidden', !hiddenToggle.checked);
        render();
      });
    }
    if (hiddenTextInp) hiddenTextInp.addEventListener('input', () => render());
    if (hiddenOnlyCheck) hiddenOnlyCheck.addEventListener('change', () => render());

    const textModeBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'text');
    const logoModeBtn = Array.from(island.querySelectorAll('button')).find(b => /logo/i.test(b.textContent || ''));
    const textInp = island.querySelector('input[type="text"]');
    const fontSel = island.querySelector('select');
    const boldBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'B');
    const italicBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'I');
    const colorInp = island.querySelector('input[type="color"]');
    const sizeInp = island.querySelector('input[aria-label="Size"]');
    const rotInp = island.querySelector('input[aria-label="Rotation"]');
    const opacityInp = island.querySelector('input[aria-label="Opacity"]');
    const marginInp = island.querySelector('input[aria-label="Margin"]');
    const tileCheck = island.querySelector('input[type="checkbox"]');
    const posBtns = Array.from(island.querySelectorAll('button[aria-label]')).filter(b => /top|center|bottom/i.test(b.getAttribute('aria-label') || ''));

    let isLogo = false;
    let logoImg = null;
    let isBold = true;
    let isItalic = false;
    let currentPos = 'bottom-right';
    let customPos = null;
    let isDraggingWm = false;
    let wmHitBox = null;
    let currentImage = null;
    let loadedFiles = [];

    const WM_TEMPLATES = [
      { id: 'corner-white', name: 'Corner White', color: '#ffffff', opacity: 75, rot: 0, size: 5, tile: false, pos: 'bottom-right' },
      { id: 'diagonal-tile', name: 'Diagonal Tile', color: '#ffffff', opacity: 35, rot: -30, size: 5, tile: true, pos: 'center' },
      { id: 'honeycomb-gold', name: 'Honeycomb Gold', color: '#fbbb1f', opacity: 85, rot: 0, size: 6, tile: false, pos: 'bottom-right' },
      { id: 'copyright-bar', name: 'Copyright Bar', color: '#e2e8f0', opacity: 85, rot: 0, size: 4, tile: false, pos: 'bottom-left' },
      { id: 'center-proof', name: 'Center Proof', color: '#ffffff', opacity: 45, rot: -25, size: 10, tile: false, pos: 'center' },
      { id: 'red-confidential', name: 'Red Stamp', color: '#ef4444', opacity: 80, rot: -15, size: 8, tile: false, pos: 'center' },
      { id: 'neon-cyan', name: 'Neon Cyan', color: '#22d3ee', opacity: 85, rot: 0, size: 6, tile: false, pos: 'top-right' },
      { id: 'dark-ink', name: 'Dark Ink', color: '#0f172a', opacity: 70, rot: 0, size: 5, tile: false, pos: 'bottom-right' },
      { id: 'subtle-grid', name: 'Subtle Grid', color: '#cbd5e1', opacity: 22, rot: -35, size: 4, tile: true, pos: 'center' },
      { id: 'mint-tag', name: 'Mint Tag', color: '#34d399', opacity: 85, rot: 0, size: 5, tile: false, pos: 'top-left' },
      { id: 'rose-signature', name: 'Rose Sign', color: '#fb7185', opacity: 85, rot: 0, size: 6, tile: false, pos: 'bottom-center' },
      { id: 'amber-tile', name: 'Amber Tile', color: '#f59e0b', opacity: 30, rot: 25, size: 5, tile: true, pos: 'center' },
      { id: 'top-banner', name: 'Top Header', color: '#ffffff', opacity: 90, rot: 0, size: 5, tile: false, pos: 'top-center' },
      { id: 'violet-glow', name: 'Violet Pop', color: '#a78bfa', opacity: 85, rot: 0, size: 6, tile: false, pos: 'bottom-left' },
      { id: 'warm-cream', name: 'Warm Cream', color: '#fef3c7', opacity: 80, rot: 0, size: 5, tile: false, pos: 'bottom-right' },
      { id: 'micro-corner', name: 'Micro Tag', color: '#ffffff', opacity: 60, rot: 0, size: 3, tile: false, pos: 'bottom-right' }
    ];

    if (!actionPanel.querySelector('#wm-tpl-grid')) {
      const tplWrap = document.createElement('div');
      tplWrap.id = 'wm-tpl-grid';
      tplWrap.className = 'rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 space-y-2';
      tplWrap.innerHTML = `
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">Watermark Templates (${WM_TEMPLATES.length})</span>
          <span class="text-[10px] text-[var(--muted)]">Drag watermark on preview to move</span>
        </div>
        <div class="grid grid-cols-4 gap-1.5 max-h-28 overflow-y-auto">
          ${WM_TEMPLATES.map((t) => `<button type="button" class="wm-tpl-btn rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2 py-1 text-[10px] font-semibold text-[var(--ink)] hover:border-[var(--accent)] truncate cursor-pointer" data-tpl="${t.id}">${t.name}</button>`).join('')}
        </div>
      `;
      actionPanel.insertBefore(tplWrap, actionPanel.firstChild);
      tplWrap.querySelectorAll('.wm-tpl-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tpl = WM_TEMPLATES.find((x) => x.id === btn.dataset.tpl);
          if (!tpl) return;
          if (colorInp) colorInp.value = tpl.color;
          if (opacityInp) opacityInp.value = String(tpl.opacity);
          if (rotInp) rotInp.value = String(tpl.rot);
          if (sizeInp) sizeInp.value = String(tpl.size);
          if (tileCheck) tileCheck.checked = tpl.tile;
          currentPos = tpl.pos;
          customPos = null;
          render();
        });
      });
    }

    posBtns.forEach((b) => b.addEventListener('click', () => { customPos = null; }));

    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'move';
    canvas.addEventListener('pointerdown', (e) => {
      if (tileCheck?.checked) return;
      const rect = canvas.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / Math.max(1, rect.width));
      const py = ((e.clientY - rect.top) / Math.max(1, rect.height));
      isDraggingWm = true;
      customPos = { x: Math.max(0.05, Math.min(0.95, px)), y: Math.max(0.05, Math.min(0.95, py)) };
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      render();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!isDraggingWm) return;
      const rect = canvas.getBoundingClientRect();
      customPos = {
        x: Math.max(0.05, Math.min(0.95, (e.clientX - rect.left) / Math.max(1, rect.width))),
        y: Math.max(0.05, Math.min(0.95, (e.clientY - rect.top) / Math.max(1, rect.height)))
      };
      render();
    });
    const endWmDrag = () => { isDraggingWm = false; };
    canvas.addEventListener('pointerup', endWmDrag);
    canvas.addEventListener('pointercancel', endWmDrag);

    let logoFileInput = island.querySelector('#wm-logo-file');
    if (!logoFileInput) {
      logoFileInput = document.createElement('input');
      logoFileInput.id = 'wm-logo-file';
      logoFileInput.type = 'file';
      logoFileInput.accept = 'image/*';
      logoFileInput.className = 'hidden';
      island.appendChild(logoFileInput);
      logoFileInput.onchange = () => {
        const f = logoFileInput.files?.[0];
        if (f) {
          const r = new FileReader();
          r.onload = () => {
            const im = new Image();
            im.onload = () => {
              logoImg = im;
              isLogo = true;
              render();
            };
            im.src = r.result;
          };
          r.readAsDataURL(f);
        }
      };
    }

    if (textModeBtn && logoModeBtn) {
      textModeBtn.onclick = () => {
        isLogo = false;
        textModeBtn.className = 'flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
        logoModeBtn.className = 'flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-colors hover:bg-[var(--bg)] text-[var(--muted)]';
        render();
      };
      logoModeBtn.onclick = () => {
        isLogo = true;
        logoModeBtn.className = 'flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
        textModeBtn.className = 'flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-colors hover:bg-[var(--bg)] text-[var(--muted)]';
        if (!logoImg) {
          logoFileInput.click();
        } else {
          render();
        }
      };
    }

    if (boldBtn) {
      boldBtn.onclick = () => {
        isBold = !isBold;
        boldBtn.className = isBold
          ? 'rounded-lg border px-3 text-sm font-bold border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
          : 'rounded-lg border px-3 text-sm font-bold border-[var(--rule)] text-[var(--muted)]';
        render();
      };
    }
    if (italicBtn) {
      italicBtn.onclick = () => {
        isItalic = !isItalic;
        italicBtn.className = isItalic
          ? 'rounded-lg border px-3 text-sm italic font-bold border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
          : 'rounded-lg border px-3 text-sm italic border-[var(--rule)] text-[var(--muted)]';
        render();
      };
    }

    const wireSlider = (slider, unit = '%') => {
      if (!slider) return;
      const span = slider.closest('label')?.querySelector('.font-mono');
      const sync = () => {
        if (span) span.textContent = `${slider.value}${unit}`;
        render();
      };
      slider.addEventListener('input', sync);
      slider.addEventListener('change', sync);
    };
    wireSlider(sizeInp, '%');
    wireSlider(rotInp, '°');
    wireSlider(opacityInp, '%');
    wireSlider(marginInp, '%');

    posBtns.forEach(btn => {
      btn.onclick = () => {
        currentPos = btn.getAttribute('aria-label');
        posBtns.forEach(b => {
          b.className = 'h-9 rounded-md border transition-colors border-[var(--rule)] hover:bg-[var(--bg)]';
        });
        btn.className = 'h-9 rounded-md border transition-colors border-[var(--accent)] bg-[var(--accent)]';
        render();
      };
    });

    [textInp, fontSel, colorInp, tileCheck].filter(Boolean).forEach(el => {
      el.addEventListener('input', render);
      el.addEventListener('change', render);
    });

    function createSampleImage() {
      const sc = document.createElement('canvas');
      sc.width = 800;
      sc.height = 600;
      const sctx = sc.getContext('2d');
      const g = sctx.createLinearGradient(0, 0, 800, 600);
      g.addColorStop(0, '#0f172a');
      g.addColorStop(0.5, '#1e293b');
      g.addColorStop(1, '#334155');
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, 800, 600);

      sctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      sctx.lineWidth = 1;
      for (let x = 0; x < 800; x += 40) { sctx.beginPath(); sctx.moveTo(x, 0); sctx.lineTo(x, 600); sctx.stroke(); }
      for (let y = 0; y < 600; y += 40) { sctx.beginPath(); sctx.moveTo(0, y); sctx.lineTo(800, y); sctx.stroke(); }

      sctx.fillStyle = '#f8fafc';
      sctx.font = '700 32px system-ui, sans-serif';
      sctx.textAlign = 'center';
      sctx.textBaseline = 'middle';
      sctx.fillText('Sample Photo Preview', 400, 270);
      sctx.fillStyle = '#94a3b8';
      sctx.font = '500 16px system-ui, sans-serif';
      sctx.fillText('Drop or choose your photos above to watermark', 400, 315);
      return sc;
    }

    let sampleImg = createSampleImage();

    function embedHiddenWatermark(ctx, w, h, secretText) {
      const payloadStr = (secretText || '').trim();
      if (!payloadStr) return;
      const enc = new TextEncoder().encode(payloadStr).slice(0, 1024);
      const packet = new Uint8Array(10 + enc.length);
      packet[0] = 0x48; packet[1] = 0x56; packet[2] = 0x4C; packet[3] = 0x59;
      packet[4] = (enc.length >> 8) & 0xff;
      packet[5] = enc.length & 0xff;
      packet.set(enc, 6);
      const checksum = crc32(packet.subarray(0, 6 + enc.length)) >>> 0;
      const base = 6 + enc.length;
      packet[base] = (checksum >>> 24) & 0xff;
      packet[base + 1] = (checksum >>> 16) & 0xff;
      packet[base + 2] = (checksum >>> 8) & 0xff;
      packet[base + 3] = checksum & 0xff;

      const totalBits = packet.length * 8;
      const imgData = ctx.getImageData(0, 0, w, h);
      const d = imgData.data;
      let bitIdx = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] !== 255) continue;
        const bytePos = bitIdx >> 3;
        const bitPos = 7 - (bitIdx & 7);
        const bit = (packet[bytePos] >> bitPos) & 1;
        d[i + 2] = (d[i + 2] & 0xfe) | bit;
        bitIdx++;
        if (bitIdx >= totalBits) bitIdx = 0;
      }
      ctx.putImageData(imgData, 0, 0);
    }

    function stamp(targetCanvas, sourceImg, includeHidden = false) {
      const w = sourceImg.naturalWidth || sourceImg.width;
      const h = sourceImg.naturalHeight || sourceImg.height;
      targetCanvas.width = w;
      targetCanvas.height = h;
      const ctx = targetCanvas.getContext('2d');
      ctx.drawImage(sourceImg, 0, 0, w, h);

      const useHidden = Boolean(hiddenToggle && hiddenToggle.checked);
      const hiddenOnly = Boolean(useHidden && hiddenOnlyCheck && hiddenOnlyCheck.checked);
      const text = (textInp?.value || 'Your watermark').trim();

      if (!hiddenOnly) {
      const font = fontSel?.value || 'Inter Tight';
      const sizeVal = parseFloat(sizeInp?.value || 6);
      const rotVal = parseFloat(rotInp?.value || 0);
      const opacityVal = parseFloat(opacityInp?.value || 50) / 100;
      const marginVal = parseFloat(marginInp?.value || 4) / 100;
      const isTile = tileCheck?.checked || false;
      const color = colorInp?.value || '#ffffff';
      const rad = (rotVal * Math.PI) / 180;

      const fontSize = Math.max(16, Math.round(w * (sizeVal / 100)));
      ctx.font = `${isItalic ? 'italic ' : ''}${isBold ? 'bold ' : ''}${fontSize}px "${font}", sans-serif`;

      if (isTile) {
        ctx.save();
        ctx.globalAlpha = opacityVal;
        ctx.fillStyle = color;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
        ctx.shadowBlur = Math.max(3, Math.round(fontSize * 0.15));
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const stepX = Math.max(140, fontSize * 6);
        const stepY = Math.max(90, fontSize * 3.5);

        for (let y = -h * 0.4; y < h * 1.4; y += stepY) {
          for (let x = -w * 0.4; x < w * 1.4; x += stepX) {
            ctx.save();
            ctx.translate(x + ((Math.floor(y / stepY) % 2) * (stepX / 2)), y);
            ctx.rotate(rad);
            if (isLogo && logoImg) {
              const lw = (w * (sizeVal / 100));
              const lh = lw * ((logoImg.naturalHeight || logoImg.height) / (logoImg.naturalWidth || logoImg.width));
              ctx.drawImage(logoImg, -lw / 2, -lh / 2, lw, lh);
            } else {
              ctx.fillText(text, 0, 0);
            }
            ctx.restore();
          }
        }
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = opacityVal;

        let posX = w / 2;
        let posY = h / 2;
        const marginPx = Math.round(Math.min(w, h) * marginVal);

        if (isLogo && logoImg) {
          const lw = (w * (sizeVal / 100));
          const lh = lw * ((logoImg.naturalHeight || logoImg.height) / (logoImg.naturalWidth || logoImg.width));

          if (customPos) {
            posX = customPos.x * w;
            posY = customPos.y * h;
          } else {
            if (currentPos.includes('left')) posX = marginPx + lw / 2;
            else if (currentPos.includes('right')) posX = w - marginPx - lw / 2;
            else posX = w / 2;

            if (currentPos.includes('top')) posY = marginPx + lh / 2;
            else if (currentPos.includes('bottom')) posY = h - marginPx - lh / 2;
            else posY = h / 2;
          }

          ctx.translate(posX, posY);
          ctx.rotate(rad);
          ctx.drawImage(logoImg, -lw / 2, -lh / 2, lw, lh);
        } else {
          ctx.fillStyle = color;
          ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
          ctx.shadowBlur = Math.max(3, Math.round(fontSize * 0.15));
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          const metrics = ctx.measureText(text);
          const tw = metrics.width;
          const th = fontSize * 0.8;

          if (customPos) {
            posX = customPos.x * w;
            posY = customPos.y * h;
          } else {
            if (currentPos.includes('left')) posX = marginPx + tw / 2;
            else if (currentPos.includes('right')) posX = w - marginPx - tw / 2;
            else posX = w / 2;

            if (currentPos.includes('top')) posY = marginPx + th / 2;
            else if (currentPos.includes('bottom')) posY = h - marginPx - th / 2;
            else posY = h / 2;
          }

          ctx.translate(posX, posY);
          ctx.rotate(rad);
          ctx.fillText(text, 0, 0);
        }
        ctx.restore();
      }
      }

      if (includeHidden && useHidden) {
        const hiddenPayload = (hiddenTextInp?.value || '').trim() || text;
        embedHiddenWatermark(ctx, w, h, hiddenPayload);
      }
    }

    function render() {
      stamp(canvas, currentImage || sampleImg);
    }

    function loadFiles(files) {
      const valid = files.filter(f => f.type.startsWith('image/') || f.name.match(/\.(png|jpe?g|webp|gif|avif)$/i));
      if (!valid.length) return;
      loadedFiles = valid;

      const first = valid[0];
      const r = new FileReader();
      r.onload = () => {
        const im = new Image();
        im.onload = () => {
          currentImage = im;
          if (statusText) statusText.textContent = `${escapeHtml(first.name)} (${(first.size / 1024).toFixed(1)} KB)`;
          if (resText) resText.textContent = `${im.naturalWidth || im.width}×${im.naturalHeight || im.height}`;
          if (dlZipBtn) {
            if (valid.length > 1) {
              dlZipBtn.classList.remove('hidden');
              dlZipBtn.textContent = `Download All ${valid.length} Images as ZIP`;
            } else {
              dlZipBtn.classList.add('hidden');
            }
          }
          render();
        };
        im.src = r.result;
      };
      r.readAsDataURL(first);
    }

    if (dropzone) {
      dropzone.style.cursor = 'pointer';
      ['dragenter', 'dragover'].forEach(ev => {
        dropzone.addEventListener(ev, e => {
          e.preventDefault();
          dropzone.style.borderColor = 'var(--accent, #f59e0b)';
          dropzone.style.background = 'rgba(245, 158, 11, 0.05)';
        });
      });
      ['dragleave', 'drop'].forEach(ev => {
        dropzone.addEventListener(ev, e => {
          e.preventDefault();
          dropzone.style.borderColor = '';
          dropzone.style.background = '';
        });
      });
      dropzone.addEventListener('drop', e => {
        if (e.dataTransfer && e.dataTransfer.files) {
          loadFiles(Array.from(e.dataTransfer.files));
        }
      });
      dropzone.addEventListener('click', e => {
        if (e.target === fileInput || chooseBtn?.contains(e.target)) return;
        fileInput.click();
      });
    }

    if (chooseBtn) {
      chooseBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        fileInput.click();
      };
    }

    fileInput.onchange = () => {
      if (fileInput.files && fileInput.files.length) {
        loadFiles(Array.from(fileInput.files));
      }
    };

    if (dlBtn) {
      dlBtn.onclick = () => {
        const activeImg = currentImage || sampleImg;
        const exportCanvas = document.createElement('canvas');
        stamp(exportCanvas, activeImg, true);
        exportCanvas.toBlob(blob => {
          if (!blob) return;
          const origName = loadedFiles[0]?.name || 'watermarked-image.png';
          const base = origName.substring(0, origName.lastIndexOf('.')) || origName;
          downloadBlob(blob, `watermarked-${base}.png`);
        }, 'image/png');
      };
    }

    if (dlZipBtn) {
      dlZipBtn.onclick = async () => {
        if (!loadedFiles.length) return;
        dlZipBtn.disabled = true;
        dlZipBtn.textContent = 'Generating watermarked ZIP...';
        try {
          const zipLib = await loadJsZip();
          const zip = new zipLib();

          for (let i = 0; i < loadedFiles.length; i++) {
            const f = loadedFiles[i];
            const imgData = await new Promise((res, rej) => {
              const fr = new FileReader();
              fr.onload = () => {
                const im = new Image();
                im.onload = () => res(im);
                im.onerror = rej;
              };
              fr.readAsDataURL(f);
            });
            const expCv = document.createElement('canvas');
            stamp(expCv, imgData, true);
            const b64 = expCv.toDataURL('image/png').split(',')[1];
            const base = f.name.substring(0, f.name.lastIndexOf('.')) || f.name;
            zip.file(`watermarked-${base}.png`, b64, { base64: true });
          }

          const zipBlob = await zip.generateAsync({ type: 'blob' });
          downloadBlob(zipBlob, 'watermarked-images.zip');
        } catch (err) {
          console.error(err);
        } finally {
          dlZipBtn.disabled = false;
          dlZipBtn.textContent = `Download All ${loadedFiles.length} Images as ZIP`;
        }
      };
    }

    render();
    return true;
  }

  // ============================================================
  // DEDICATED TOOL: AI IMAGE UPSCALER (/image/upscale-image/)
  // Multi-pass Lanczos/Bicubic Super-Sampling + Edge Unsharp Masking
  // ============================================================
  function setupUpscaleTool(path) {
    if (!path.includes("upscale-image")) return false;

    const island = document.querySelector("astro-island") || document.querySelector("section[aria-label=\"AI Image Upscaler\"]") || document.querySelector("main");
    if (!island) return false;

    let currentImg = null;
    let currentFileName = "image";
    let currentScale = 2;
    let currentEngine = "neural";
    let currentSharpen = 40;
    let currentFormat = "png";
    let splitPos = 50;
    let upscaledCanvas = null;
    let isDraggingSplit = false;

    island.innerHTML = `
      <div class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-md">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] bg-[var(--bg)] px-5 py-3.5">
          <div class="flex items-center gap-2.5">
            <span class="inline-grid h-7 w-7 place-items-center rounded-lg bg-[var(--accent)] text-xs font-bold text-[var(--accent-ink)]">AI</span>
            <div>
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Hivly Neural Studio</span>
              <h2 class="text-sm font-bold text-[var(--ink)]">AI Image Upscaler & Detail Reconstructor</h2>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <span class="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span> 100% In-Browser
            </span>
            <button id="up-try-sample" type="button" class="cursor-pointer rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors">
              Try Sample Image
            </button>
          </div>
        </div>

        <div id="up-dropzone-section" class="p-6 sm:p-10">
          <div id="up-dropzone" class="cursor-pointer rounded-2xl border-2 border-dashed border-[var(--rule)] bg-[var(--bg)]/50 p-8 text-center transition-all hover:border-[var(--accent)] hover:bg-[var(--accent)]/5 sm:p-12">
            <input id="up-file-input" type="file" accept="image/*" class="sr-only">
            <div class="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[var(--card)] border border-[var(--rule)] shadow-sm text-[var(--accent)] mb-4">
              <svg class="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
              </svg>
            </div>
            <p class="text-base font-bold text-[var(--ink)]">Drop your image here, or <span class="text-[var(--accent)] underline">browse</span></p>
            <p class="mt-1.5 text-xs text-[var(--muted)]">Supports PNG, JPG, WebP, AVIF, BMP · Enlarge 2×, 3× or 4× without quality loss</p>
            <div class="mt-5 flex flex-wrap justify-center gap-2 text-[11px] font-semibold text-[var(--muted)]">
              <span class="rounded-md border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1">Zero Server Uploads</span>
              <span class="rounded-md border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1">Multi-Pass Bicubic</span>
              <span class="rounded-md border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1">Edge Unsharp Masking</span>
            </div>
          </div>
        </div>

        <div id="up-studio-section" class="hidden p-5 sm:p-6 space-y-6">
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-2">Scale Factor</label>
              <div class="flex rounded-lg border border-[var(--rule)] bg-[var(--card)] p-1 gap-1" id="up-scale-group">
                <button type="button" data-scale="2" class="up-scale-btn flex-1 rounded-md py-1.5 text-xs font-bold transition-all bg-[var(--accent)] text-[var(--accent-ink)]">2×</button>
                <button type="button" data-scale="3" class="up-scale-btn flex-1 rounded-md py-1.5 text-xs font-bold transition-all text-[var(--ink)] hover:bg-[var(--rule)]/20">3×</button>
                <button type="button" data-scale="4" class="up-scale-btn flex-1 rounded-md py-1.5 text-xs font-bold transition-all text-[var(--ink)] hover:bg-[var(--rule)]/20">4×</button>
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-2">AI Filter Mode</label>
              <select id="up-engine-sel" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-2 text-xs font-semibold text-[var(--ink)] outline-none focus:border-[var(--accent)]">
                <option value="neural">Smart Neural Detail (Edge Sharpen)</option>
                <option value="smooth">Smooth Natural (Portraits & Gradients)</option>
                <option value="pixel">Crisp Pixel Art (Nearest-Neighbor)</option>
              </select>
            </div>

            <div id="up-sharpen-box">
              <div class="flex items-center justify-between mb-2">
                <label class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Sharpen Strength</label>
                <span id="up-sharpen-val" class="font-mono text-xs font-bold text-[var(--accent)]">40%</span>
              </div>
              <input id="up-sharpen-range" type="range" min="0" max="100" value="40" class="w-full accent-[var(--accent)]">
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-2">Export Format</label>
              <select id="up-format-sel" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-2 text-xs font-semibold text-[var(--ink)] outline-none focus:border-[var(--accent)]">
                <option value="png">PNG (Lossless Quality)</option>
                <option value="jpg">JPG (High Quality 92%)</option>
                <option value="webp">WebP (Optimized)</option>
              </select>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5 font-medium text-[var(--muted)]">
                Original: <strong id="up-orig-dim" class="font-mono text-[var(--ink)]">0 × 0</strong> (<span id="up-orig-size">0 KB</span>)
              </span>
              <span class="text-[var(--accent)] font-bold">➔</span>
              <span class="rounded-lg border border-[var(--accent)] bg-[var(--accent)]/10 px-3 py-1.5 font-bold text-[var(--accent-deep)]">
                Upscaled: <strong id="up-new-dim" class="font-mono">0 × 0</strong> (<span id="up-scale-badge">2×</span>)
              </span>
            </div>
            <div class="flex items-center gap-2 text-xs text-[var(--muted)]">
              <span>Drag vertical line to compare Before / After</span>
              <button id="up-reset-btn" type="button" class="cursor-pointer text-xs font-semibold text-[var(--accent)] hover:underline ml-2">Upload another image</button>
            </div>
          </div>

          <div id="up-compare-container" class="relative mx-auto w-full select-none overflow-hidden rounded-2xl border border-[var(--rule)] bg-black/5 shadow-inner" style="min-height: 380px; max-height: 580px;">
            <canvas id="up-canvas-after" class="block w-full h-auto object-contain mx-auto" style="max-height: 580px;"></canvas>

            <div id="up-split-clip" class="absolute inset-0 pointer-events-none overflow-hidden" style="width: 50%; border-right: 2px solid #ffffff; box-shadow: 2px 0 8px rgba(0,0,0,0.4);">
              <canvas id="up-canvas-before" class="block w-full h-auto object-contain mx-auto" style="max-height: 580px;"></canvas>
              <span class="absolute top-3 left-3 rounded-md bg-black/70 px-2.5 py-1 text-[11px] font-bold tracking-wider text-white backdrop-blur-xs">ORIGINAL (1×)</span>
            </div>

            <span class="absolute top-3 right-3 rounded-md bg-[var(--accent)] px-2.5 py-1 text-[11px] font-bold tracking-wider text-[var(--accent-ink)] shadow">UPSCALED (<span id="up-label-scale">2×</span>)</span>

            <div id="up-split-handle" class="absolute top-0 bottom-0 z-10 w-8 -ml-4 flex items-center justify-center cursor-ew-resize" style="left: 50%;">
              <div class="grid h-8 w-8 place-items-center rounded-full bg-white text-stone-800 shadow-lg border border-stone-300">
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M8 9l-3 3 3 3m8-6l3 3-3 3"></path>
                </svg>
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[var(--rule)]">
            <span id="up-process-time" class="text-xs font-mono text-[var(--muted)]">Ready</span>
            <button id="up-download-btn" type="button" class="cursor-pointer inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-bold text-[var(--accent-ink)] shadow-md transition-all hover:opacity-90 active:scale-[0.99]">
              <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
              </svg>
              Download Upscaled Image (<span id="up-dl-ext">PNG</span>)
            </button>
          </div>
        </div>
      </div>
    `;

    const dropSection = island.querySelector("#up-dropzone-section");
    const dropzone = island.querySelector("#up-dropzone");
    const fileInput = island.querySelector("#up-file-input");
    const studioSection = island.querySelector("#up-studio-section");
    const sampleBtn = island.querySelector("#up-try-sample");
    const resetBtn = island.querySelector("#up-reset-btn");
    const engineSel = island.querySelector("#up-engine-sel");
    const sharpenBox = island.querySelector("#up-sharpen-box");
    const sharpenRange = island.querySelector("#up-sharpen-range");
    const sharpenVal = island.querySelector("#up-sharpen-val");
    const formatSel = island.querySelector("#up-format-sel");
    const origDim = island.querySelector("#up-orig-dim");
    const origSize = island.querySelector("#up-orig-size");
    const newDim = island.querySelector("#up-new-dim");
    const scaleBadge = island.querySelector("#up-scale-badge");
    const labelScale = island.querySelector("#up-label-scale");
    const processTime = island.querySelector("#up-process-time");
    const dlBtn = island.querySelector("#up-download-btn");
    const dlExt = island.querySelector("#up-dl-ext");
    const scaleGroup = island.querySelector("#up-scale-group");

    const compareContainer = island.querySelector("#up-compare-container");
    const canvasAfter = island.querySelector("#up-canvas-after");
    const canvasBefore = island.querySelector("#up-canvas-before");
    const splitClip = island.querySelector("#up-split-clip");
    const splitHandle = island.querySelector("#up-split-handle");

    function applyAdaptiveSharpen(ctx, w, h, amount) {
      if (amount <= 0) return;
      const imgData = ctx.getImageData(0, 0, w, h);
      const data = imgData.data;
      const copy = new Uint8ClampedArray(data);
      const stride = w * 4;
      const amt = Math.min(1.5, Math.max(0.05, amount));

      for (let y = 1; y < h - 1; y++) {
        const row = y * stride;
        for (let x = 1; x < w - 1; x++) {
          const i = row + (x * 4);
          for (let c = 0; c < 3; c++) {
            const blurred = (
              copy[i - stride - 4 + c] + 2 * copy[i - stride + c] + copy[i - stride + 4 + c] +
              2 * copy[i - 4 + c]      + 4 * copy[i + c]          + 2 * copy[i + 4 + c] +
              copy[i + stride - 4 + c] + 2 * copy[i + stride + c] + copy[i + stride + 4 + c]
            ) >> 4;
            const diff = copy[i + c] - blurred;
            if (Math.abs(diff) > 2) {
              const val = copy[i + c] + diff * amt;
              data[i + c] = val > 255 ? 255 : (val < 0 ? 0 : val);
            }
          }
        }
      }
      ctx.putImageData(imgData, 0, 0);
    }

    function processUpscale() {
      if (!currentImg) return;
      const t0 = performance.now();
      const origW = currentImg.naturalWidth || currentImg.width;
      const origH = currentImg.naturalHeight || currentImg.height;
      const targetW = Math.round(origW * currentScale);
      const targetH = Math.round(origH * currentScale);

      upscaledCanvas = document.createElement("canvas");
      upscaledCanvas.width = targetW;
      upscaledCanvas.height = targetH;
      const ctx = upscaledCanvas.getContext("2d", { willReadFrequently: true });

      if (currentEngine === "pixel") {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(currentImg, 0, 0, targetW, targetH);
      } else {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";

        if (currentScale > 2) {
          const s1 = document.createElement("canvas");
          s1.width = Math.round(origW * 2);
          s1.height = Math.round(origH * 2);
          const s1ctx = s1.getContext("2d", { willReadFrequently: true });
          s1ctx.imageSmoothingEnabled = true;
          s1ctx.imageSmoothingQuality = "high";
          s1ctx.drawImage(currentImg, 0, 0, s1.width, s1.height);
          if (currentEngine === "neural" && currentSharpen > 0) {
            applyAdaptiveSharpen(s1ctx, s1.width, s1.height, (currentSharpen / 100) * 0.25);
          }
          ctx.drawImage(s1, 0, 0, targetW, targetH);
        } else {
          ctx.drawImage(currentImg, 0, 0, targetW, targetH);
        }

        if (currentEngine === "neural" && currentSharpen > 0) {
          applyAdaptiveSharpen(ctx, targetW, targetH, (currentSharpen / 100) * 0.45);
        }
      }

      // Render to Viewport Canvases
      canvasAfter.width = targetW;
      canvasAfter.height = targetH;
      const afterCtx = canvasAfter.getContext("2d");
      afterCtx.drawImage(upscaledCanvas, 0, 0);

      canvasBefore.width = targetW;
      canvasBefore.height = targetH;
      const beforeCtx = canvasBefore.getContext("2d");
      beforeCtx.imageSmoothingEnabled = false; // Show authentic lower-res pixels when zoomed
      beforeCtx.drawImage(currentImg, 0, 0, targetW, targetH);

      const elapsed = (performance.now() - t0).toFixed(0);
      newDim.textContent = `${targetW} × ${targetH}`;
      scaleBadge.textContent = `${currentScale}×`;
      labelScale.textContent = `${currentScale}×`;
      processTime.textContent = `Reconstructed ${targetW}×${targetH} in ${elapsed}ms (100% Client-Side)`;
      updateSplit(splitPos);
    }

    function updateSplit(pct) {
      splitPos = Math.max(0, Math.min(100, pct));
      splitClip.style.width = splitPos + "%";
      splitHandle.style.left = splitPos + "%";
    }

    function handleSplitMove(e) {
      if (!isDraggingSplit) return;
      const rect = compareContainer.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const pct = ((clientX - rect.left) / rect.width) * 100;
      updateSplit(pct);
    }

    splitHandle.addEventListener("mousedown", () => { isDraggingSplit = true; });
    window.addEventListener("mouseup", () => { isDraggingSplit = false; });
    window.addEventListener("mousemove", handleSplitMove);

    splitHandle.addEventListener("touchstart", () => { isDraggingSplit = true; }, { passive: true });
    window.addEventListener("touchend", () => { isDraggingSplit = false; });
    window.addEventListener("touchmove", handleSplitMove, { passive: true });

    function loadFile(file) {
      if (!file || !file.type.startsWith("image/")) return;
      currentFileName = (file.name || "image").replace(/\.[^/.]+$/, "");

      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          currentImg = img;
          origDim.textContent = `${img.naturalWidth} × ${img.naturalHeight}`;
          origSize.textContent = `${(file.size / 1024).toFixed(1)} KB`;
          dropSection.classList.add("hidden");
          studioSection.classList.remove("hidden");
          processUpscale();
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }

    function createSampleImage() {
      const sample = document.createElement("canvas");
      sample.width = 320;
      sample.height = 240;
      const sctx = sample.getContext("2d");

      // Background gradient
      const grad = sctx.createLinearGradient(0, 0, 320, 240);
      grad.addColorStop(0, "#1b2640");
      grad.addColorStop(1, "#0f172a");
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 320, 240);

      // Geometric shapes with fine detail
      sctx.fillStyle = "#fbbb1f";
      sctx.beginPath();
      sctx.arc(80, 120, 48, 0, Math.PI * 2);
      sctx.fill();

      sctx.strokeStyle = "#ffffff";
      sctx.lineWidth = 3;
      sctx.beginPath();
      sctx.moveTo(160, 60);
      sctx.lineTo(240, 120);
      sctx.lineTo(160, 180);
      sctx.closePath();
      sctx.stroke();

      // Sharp text
      sctx.fillStyle = "#ffffff";
      sctx.font = "bold 20px sans-serif";
      sctx.fillText("Hivly Neural AI", 140, 95);
      sctx.font = "12px sans-serif";
      sctx.fillStyle = "#94a3b8";
      sctx.fillText("Low-res test badge (320x240)", 140, 125);
      sctx.fillText("Upscale 4x to 1280x960", 140, 145);

      sample.toBlob((blob) => {
        if (blob) {
          const fakeFile = new File([blob], "sample-test-badge.png", { type: "image/png" });
          loadFile(fakeFile);
        }
      }, "image/png");
    }

    dropzone.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", () => {
      if (fileInput.files && fileInput.files[0]) {
        loadFile(fileInput.files[0]);
      }
    });

    ["dragenter", "dragover"].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.style.borderColor = "var(--accent)";
        dropzone.style.background = "rgba(245, 158, 11, 0.08)";
      });
    });

    ["dragleave", "drop"].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.style.borderColor = "";
        dropzone.style.background = "";
      });
    });

    dropzone.addEventListener("drop", (e) => {
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        loadFile(e.dataTransfer.files[0]);
      }
    });

    sampleBtn.addEventListener("click", () => createSampleImage());
    resetBtn.addEventListener("click", () => {
      studioSection.classList.add("hidden");
      dropSection.classList.remove("hidden");
      fileInput.value = "";
    });

    scaleGroup.querySelectorAll(".up-scale-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        scaleGroup.querySelectorAll(".up-scale-btn").forEach((b) => {
          b.className = "up-scale-btn flex-1 rounded-md py-1.5 text-xs font-bold transition-all text-[var(--ink)] hover:bg-[var(--rule)]/20";
        });
        btn.className = "up-scale-btn flex-1 rounded-md py-1.5 text-xs font-bold transition-all bg-[var(--accent)] text-[var(--accent-ink)]";
        currentScale = parseInt(btn.dataset.scale, 10) || 2;
        processUpscale();
      });
    });

    engineSel.addEventListener("change", () => {
      currentEngine = engineSel.value;
      sharpenBox.style.display = currentEngine === "pixel" ? "none" : "block";
      processUpscale();
    });

    sharpenRange.addEventListener("input", () => {
      currentSharpen = parseInt(sharpenRange.value, 10) || 0;
      sharpenVal.textContent = currentSharpen + "%";
      processUpscale();
    });

    formatSel.addEventListener("change", () => {
      currentFormat = formatSel.value;
      dlExt.textContent = currentFormat.toUpperCase();
    });

    dlBtn.addEventListener("click", () => {
      if (!upscaledCanvas) return;
      let mime = "image/png";
      let ext = "png";
      let q = 1.0;
      if (currentFormat === "jpg") {
        mime = "image/jpeg";
        ext = "jpg";
        q = 0.92;
      } else if (currentFormat === "webp") {
        mime = "image/webp";
        ext = "webp";
        q = 0.92;
      }

      upscaledCanvas.toBlob((blob) => {
        if (!blob) return;
        downloadBlob(blob, `${currentFileName}-upscaled-${currentScale}x.${ext}`);
      }, mime, q);
    });

    return true;
  }



  // ============================================================
  // 1. ROTATE & FLIP TOOL STUDIO (/image/rotate-image/, /image/flip-image/)
  // ============================================================
  function setupRotateAndFlipTool(path) {
    if (!path.includes('rotate-image') && !path.includes('flip-image')) return false;

    const section = document.querySelector('section[aria-label*="Rotate"], section[aria-label*="Flip"], main');
    if (!section) return false;

    let rotationBase = 0;
    let rotationFine = 0;
    let flipH = 1;
    let flipV = 1;
    let currentImg = null;
    let currentFile = null;
    let currentFileName = 'image';

    // Hook existing SSR buttons
    const allButtons = Array.from(section.querySelectorAll('button'));
    const btnRotLeft = allButtons.find(b => b.textContent.includes('Rotate left'));
    const btnRotRight = allButtons.find(b => b.textContent.includes('Rotate right'));
    const btn180 = allButtons.find(b => b.textContent.includes('180°'));
    const btnFlipH = allButtons.find(b => b.textContent.includes('Flip horizontal'));
    const btnFlipV = allButtons.find(b => b.textContent.includes('Flip vertical'));
    const sliderFine = section.querySelector('#fine, input[type="range"]');
    const spanRotation = Array.from(section.querySelectorAll('span.font-mono')).find(s => s.textContent.includes('°'));
    const dropZone = section.querySelector('div.rounded-2xl.border-2.border-dashed');
    let fileInput = section.querySelector('input[type="file"]');

    if (!fileInput) {
      fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.className = 'sr-only';
      document.body.appendChild(fileInput);
    }

    // Add Try Sample Image button into dropZone if not present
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

    // Results container
    let resultsWrap = document.getElementById('rot-results-wrap');
    if (!resultsWrap) {
      resultsWrap = document.createElement('div');
      resultsWrap.id = 'rot-results-wrap';
      resultsWrap.className = 'mt-6 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-sm hidden';
      resultsWrap.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4 mb-4">
          <div>
            <h3 class="font-bold text-base text-[var(--ink)]">Live Preview & Export</h3>
            <p id="rot-dim-readout" class="text-xs text-[var(--muted)] font-mono">Original: -- | Rotated: --</p>
          </div>
          <button id="rot-download-btn" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm flex items-center gap-1.5">
            Download Transformed Image
          </button>
        </div>
        <div class="flex items-center justify-center bg-[var(--bg)] p-4 rounded-xl border border-[var(--rule)] overflow-hidden">
          <canvas id="rot-preview-canvas" class="max-w-full max-h-[420px] object-contain shadow-sm rounded-lg"></canvas>
        </div>
      `;
      if (dropZone && dropZone.parentElement) {
        dropZone.parentElement.appendChild(resultsWrap);
      } else {
        section.appendChild(resultsWrap);
      }
    }

    const previewCanvas = resultsWrap.querySelector('#rot-preview-canvas');
    const dimReadout = resultsWrap.querySelector('#rot-dim-readout');
    const dlBtn = resultsWrap.querySelector('#rot-download-btn');

    function updatePreview() {
      const totalAngle = (rotationBase + rotationFine) % 360;
      if (spanRotation) {
        spanRotation.textContent = totalAngle + '°';
      }
      if (sliderFine) {
        const parentLabel = sliderFine.closest('label');
        if (parentLabel) {
          const degSpan = parentLabel.querySelector('span.font-mono');
          if (degSpan) degSpan.textContent = rotationFine + '°';
        }
      }

      if (btnFlipH) {
        if (flipH < 0) {
          btnFlipH.classList.add('border-[var(--accent)]', 'bg-[var(--accent)]', 'text-[var(--accent-ink)]');
          btnFlipH.setAttribute('aria-pressed', 'true');
        } else {
          btnFlipH.classList.remove('border-[var(--accent)]', 'bg-[var(--accent)]', 'text-[var(--accent-ink)]');
          btnFlipH.setAttribute('aria-pressed', 'false');
        }
      }

      if (btnFlipV) {
        if (flipV < 0) {
          btnFlipV.classList.add('border-[var(--accent)]', 'bg-[var(--accent)]', 'text-[var(--accent-ink)]');
          btnFlipV.setAttribute('aria-pressed', 'true');
        } else {
          btnFlipV.classList.remove('border-[var(--accent)]', 'bg-[var(--accent)]', 'text-[var(--accent-ink)]');
          btnFlipV.setAttribute('aria-pressed', 'false');
        }
      }

      if (!currentImg) return;
      resultsWrap.classList.remove('hidden');

      const rad = (totalAngle * Math.PI) / 180;
      const absCos = Math.abs(Math.cos(rad));
      const absSin = Math.abs(Math.sin(rad));
      const outW = Math.max(1, Math.round(currentImg.width * absCos + currentImg.height * absSin));
      const outH = Math.max(1, Math.round(currentImg.width * absSin + currentImg.height * absCos));

      previewCanvas.width = outW;
      previewCanvas.height = outH;
      const ctx = previewCanvas.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, outW, outH);
      ctx.save();
      ctx.translate(outW / 2, outH / 2);
      ctx.rotate(rad);
      ctx.scale(flipH, flipV);
      ctx.drawImage(currentImg, -currentImg.width / 2, -currentImg.height / 2);
      ctx.restore();

      dimReadout.textContent = `Original: ${currentImg.width}×${currentImg.height} | Output: ${outW}×${outH} (${totalAngle}°, FlipH: ${flipH<0?'Yes':'No'}, FlipV: ${flipV<0?'Yes':'No'})`;
    }

    if (btnRotLeft) {
      btnRotLeft.onclick = (e) => { e.preventDefault(); rotationBase = (rotationBase - 90) % 360; updatePreview(); };
    }
    if (btnRotRight) {
      btnRotRight.onclick = (e) => { e.preventDefault(); rotationBase = (rotationBase + 90) % 360; updatePreview(); };
    }
    if (btn180) {
      btn180.onclick = (e) => { e.preventDefault(); rotationBase = (rotationBase + 180) % 360; updatePreview(); };
    }
    if (btnFlipH) {
      btnFlipH.onclick = (e) => { e.preventDefault(); flipH = flipH * -1; updatePreview(); };
    }
    if (btnFlipV) {
      btnFlipV.onclick = (e) => { e.preventDefault(); flipV = flipV * -1; updatePreview(); };
    }
    if (sliderFine) {
      sliderFine.oninput = (e) => { rotationFine = parseInt(e.target.value, 10) || 0; updatePreview(); };
    }

    function handleImageFile(file) {
      currentFile = file;
      currentFileName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          currentImg = img;
          updatePreview();
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }

    function loadSampleImage() {
      const c = document.createElement('canvas');
      c.width = 640;
      c.height = 400;
      const ctx = c.getContext('2d');
      // Gradient background
      const grad = ctx.createLinearGradient(0, 0, 640, 400);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(1, '#1e293b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 640, 400);

      // Grid pattern
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 0; x < 640; x += 40) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 400); ctx.stroke();
      }
      for (let y = 0; y < 400; y += 40) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(640, y); ctx.stroke();
      }

      // Compass / Direction Badge
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(320, 180, 80, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 36px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('▲ TOP', 320, 192);

      ctx.font = 'bold 18px monospace';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('HIVLY ROTATE & FLIP STUDIO (640 × 400)', 320, 320);

      const dataUrl = c.toDataURL('image/png');
      const img = new Image();
      img.onload = () => {
        currentImg = img;
        currentFileName = 'sample-orientation';
        updatePreview();
      };
      img.src = dataUrl;
    }

    if (dropZone) {
      dropZone.style.cursor = 'pointer';
      dropZone.onclick = (e) => {
        if (e.target.tagName === 'BUTTON') return;
        fileInput.click();
      };
      const chooseBtn = dropZone.querySelector('button:not(.try-sample-btn)');
      if (chooseBtn) {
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
          handleImageFile(e.dataTransfer.files[0]);
        }
      };
    }

    fileInput.onchange = () => {
      if (fileInput.files && fileInput.files.length) {
        handleImageFile(fileInput.files[0]);
      }
    };

    dlBtn.onclick = () => {
      previewCanvas.toBlob(blob => {
        if (!blob) return;
        const totalAngle = (rotationBase + rotationFine) % 360;
        downloadBlob(blob, `${currentFileName}-rot${totalAngle}${flipH<0?'-fliph':''}${flipV<0?'-flipv':''}.png`);
      }, 'image/png');
    };

    return true;
  }

  // ============================================================
  // 2. CONVERT IMAGE TOOL STUDIO (/image/convert-image/)
  // ============================================================
  function setupConvertImageTool(path) {
    if (!path.includes('convert-image') && !path.includes('heic-to-jpg')) return false;

    const section = document.querySelector('section[aria-label*="Converter"], main');
    if (!section) return false;

    let targetFormat = 'webp';
    let targetMime = 'image/webp';
    let quality = 0.88;
    let loadedItems = [];

    const allButtons = Array.from(section.querySelectorAll('button'));
    const fmtButtons = allButtons.filter(b => {
      const txt = b.textContent.toLowerCase();
      return txt.includes('webp') || txt.includes('jpg') || txt.includes('png') || txt.includes('avif');
    });

    const dropZone = section.querySelector('div.rounded-2xl.border-2.border-dashed');
    let fileInput = section.querySelector('input[type="file"]');
    if (fileInput) fileInput.multiple = true;

    // Quality slider
    let qSlider = section.querySelector('#quality, input[type="range"]');
    if (qSlider) {
      qSlider.oninput = (e) => {
        quality = (parseInt(e.target.value, 10) || 85) / 100;
        const qLabel = qSlider.closest('div')?.querySelector('span.font-mono');
        if (qLabel) qLabel.textContent = Math.round(quality * 100) + '%';
        reprocessConversions();
      };
    }

    // Add Try Sample button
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

    // Results container
    let resultsWrap = document.getElementById('conv-results-wrap');
    if (!resultsWrap) {
      resultsWrap = document.createElement('div');
      resultsWrap.id = 'conv-results-wrap';
      resultsWrap.className = 'mt-6 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-sm hidden space-y-4';
      if (dropZone && dropZone.parentElement) {
        dropZone.parentElement.appendChild(resultsWrap);
      } else {
        section.appendChild(resultsWrap);
      }
    }

    function selectFormat(fmt, clickedBtn) {
      targetFormat = fmt;
      if (fmt === 'webp') targetMime = 'image/webp';
      else if (fmt === 'jpg' || fmt === 'jpeg') targetMime = 'image/jpeg';
      else if (fmt === 'png') targetMime = 'image/png';
      else if (fmt === 'avif') targetMime = 'image/avif';

      fmtButtons.forEach(b => {
        b.classList.remove('border-[var(--accent)]', 'bg-[var(--accent)]', 'text-[var(--accent-ink)]');
        b.classList.add('border-[var(--rule)]');
        b.setAttribute('aria-pressed', 'false');
      });
      if (clickedBtn) {
        clickedBtn.classList.add('border-[var(--accent)]', 'bg-[var(--accent)]', 'text-[var(--accent-ink)]');
        clickedBtn.classList.remove('border-[var(--rule)]');
        clickedBtn.setAttribute('aria-pressed', 'true');
      }

      reprocessConversions();
    }

    fmtButtons.forEach(b => {
      const txt = b.textContent.toLowerCase();
      b.onclick = (e) => {
        e.preventDefault();
        if (txt.includes('webp')) selectFormat('webp', b);
        else if (txt.includes('jpg')) selectFormat('jpg', b);
        else if (txt.includes('png')) selectFormat('png', b);
        else if (txt.includes('avif')) selectFormat('avif', b);
      };
    });

    async function reprocessConversions() {
      if (!loadedItems.length) return;
      resultsWrap.classList.remove('hidden');
      resultsWrap.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
          <div>
            <h3 class="font-bold text-base text-[var(--ink)]">${loadedItems.length} Image${loadedItems.length > 1 ? 's' : ''} Ready</h3>
            <p class="text-xs text-[var(--muted)]">Target Format: <span class="font-bold text-[var(--accent-deep)] uppercase">${targetFormat}</span> ${targetFormat === 'png' ? '(Lossless)' : `(${Math.round(quality*100)}% Quality)`}</p>
          </div>
          ${loadedItems.length > 1 ? `
            <button id="conv-dl-all" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm">
              Download All as ZIP
            </button>
          ` : ''}
        </div>
        <div id="conv-list" class="space-y-3"></div>
      `;

      const list = resultsWrap.querySelector('#conv-list');
      const convertedBlobs = [];

      for (let i = 0; i < loadedItems.length; i++) {
        const item = loadedItems[i];
        const canvas = document.createElement('canvas');
        canvas.width = item.img.width;
        canvas.height = item.img.height;
        const ctx = canvas.getContext('2d');
        if (targetMime === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(item.img, 0, 0);

        const card = document.createElement('div');
        card.className = 'p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] space-y-3';
        card.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div class="flex items-center gap-3">
              <img class="conv-thumb w-14 h-14 object-cover rounded-lg border border-[var(--rule)]" alt="Converted preview">
              <div>
                <p class="font-bold text-sm text-[var(--ink)]">${escapeHtml(item.name)}</p>
                <p class="conv-meta text-xs text-[var(--muted)] font-mono">${(item.originalSize / 1024).toFixed(1)} KB ${item.originalType} ➔ <span class="text-[var(--ink)] font-bold uppercase">${targetFormat}</span></p>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <button id="cmp-item-${i}" type="button" class="px-3 py-2 rounded-lg border border-[var(--rule)] bg-[var(--card)] font-bold text-xs hover:border-[var(--accent)]">Compare</button>
              <button id="dl-item-${i}" type="button" class="px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs hover:opacity-90 shadow-sm">
                Download ${targetFormat.toUpperCase()}
              </button>
            </div>
          </div>
          <div id="conv-cmp-wrap-${i}" class="${i === 0 ? '' : 'hidden'}"></div>
        `;
        list.appendChild(card);

        canvas.toBlob(blob => {
          if (!blob) return;
          const outUrl = URL.createObjectURL(blob);
          const thumbEl = card.querySelector('.conv-thumb');
          if (thumbEl) thumbEl.src = outUrl;
          const origKb = (item.originalSize / 1024).toFixed(1);
          const outKb = (blob.size / 1024).toFixed(1);
          const diffPct = item.originalSize > 0 ? (((item.originalSize - blob.size) / item.originalSize) * 100) : 0;
          const badge = diffPct >= 0 ? `−${diffPct.toFixed(1)}%` : `+${Math.abs(diffPct).toFixed(1)}%`;
          const metaEl = card.querySelector('.conv-meta');
          if (metaEl) metaEl.innerHTML = `${origKb} KB → <strong class="text-[var(--ink)]">${outKb} KB</strong> <span class="font-bold uppercase">${targetFormat}</span> <span class="${diffPct >= 0 ? 'text-emerald-500' : 'text-amber-500'} font-bold">(${badge})</span>`;

          const cmpWrap = card.querySelector(`#conv-cmp-wrap-${i}`);
          const drawCmp = () => {
            if (typeof renderBeforeAfterCompare === 'function' && cmpWrap) {
              renderBeforeAfterCompare(cmpWrap, {
                beforeUrl: item.img.src,
                afterUrl: outUrl,
                beforeMeta: `${origKb} KB`,
                afterMeta: `${outKb} KB (${targetFormat.toUpperCase()})`,
                savingsText: badge,
                savingsPositive: diffPct >= 0
              });
            }
          };
          if (i === 0) drawCmp();
          const cmpBtn = card.querySelector(`#cmp-item-${i}`);
          if (cmpBtn && cmpWrap) {
            cmpBtn.onclick = () => {
              cmpWrap.classList.toggle('hidden');
              if (!cmpWrap.classList.contains('hidden') && !cmpWrap.innerHTML) drawCmp();
            };
          }

          convertedBlobs.push({ name: item.baseName + '.' + targetFormat, blob });
          const cardBtn = card.querySelector(`#dl-item-${i}`);
          if (cardBtn) {
            cardBtn.onclick = () => downloadBlob(blob, item.baseName + '.' + targetFormat);
          }
        }, targetMime, targetMime === 'image/png' ? undefined : quality);
      }

      const dlAllBtn = resultsWrap.querySelector('#conv-dl-all');
      if (dlAllBtn) {
        dlAllBtn.onclick = async () => {
          dlAllBtn.disabled = true;
          dlAllBtn.textContent = 'Generating ZIP...';
          try {
            const JSZip = await loadJsZip();
            const zip = new JSZip();
            convertedBlobs.forEach(b => zip.file(b.name, b.blob));
            const zipBlob = await zip.generateAsync({ type: 'blob' });
            downloadBlob(zipBlob, `converted-${targetFormat}-images.zip`);
            dlAllBtn.textContent = '✓ Downloaded!';
            setTimeout(() => { dlAllBtn.textContent = 'Download All as ZIP'; dlAllBtn.disabled = false; }, 2000);
          } catch(e) {
            alert('ZIP creation failed: ' + e.message);
            dlAllBtn.disabled = false;
          }
        };
      }
    }

    function addFiles(files) {
      Array.from(files).forEach(file => {
        const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            loadedItems.push({
              name: file.name,
              baseName,
              img,
              originalSize: file.size,
              originalType: file.type || 'image'
            });
            reprocessConversions();
          };
          img.onerror = () => {
            const out = document.getElementById('conv-results-wrap');
            if (out) {
              out.classList.remove('hidden');
              out.innerHTML = `<div class="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200"><strong>Cannot natively decode ${escapeHtml(file.name)}:</strong> Your current browser does not have a built-in decoder for this container (common with Apple HEIC on Linux/Chrome). Try Safari on macOS/iOS or upload PNG/JPG/WebP.</div>`;
            }
          };
          img.src = e.target.result;
        };
        reader.readAsDataURL(file);
      });
    }

    function loadSampleImage() {
      const c = document.createElement('canvas');
      c.width = 800;
      c.height = 500;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(0, 0, 800, 500);

      const radGrad = ctx.createRadialGradient(400, 250, 20, 400, 250, 350);
      radGrad.addColorStop(0, '#4338ca');
      radGrad.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = radGrad;
      ctx.fillRect(0, 0, 800, 500);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 32px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BULK FORMAT CONVERTER SAMPLE', 400, 230);

      ctx.font = 'bold 18px monospace';
      ctx.fillStyle = '#a5b4fc';
      ctx.fillText('WEBP · AVIF · JPG · PNG (800 × 500)', 400, 280);

      const dataUrl = c.toDataURL('image/png');
      const img = new Image();
      img.onload = () => {
        loadedItems = [{
          name: 'sample-image.png',
          baseName: 'sample-image',
          img,
          originalSize: 94200,
          originalType: 'image/png'
        }];
        reprocessConversions();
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
          addFiles(e.dataTransfer.files);
        }
      };
    }

    if (fileInput) {
      fileInput.onchange = () => {
        if (fileInput.files && fileInput.files.length) {
          addFiles(fileInput.files);
        }
      };
    }

    return true;
  }

  // ============================================================
  // 3. RESIZE IMAGE TOOL STUDIO (/image/resize-image/)
  // ============================================================
  function setupResizeImageTool(path) {
    if (!path.includes('resize-image')) return false;

    const section = document.querySelector('section[aria-label*="Resizer"], main');
    if (!section) return false;

    let mode = 'size';
    let lockRatio = true;
    let currentImg = null;
    let currentFileName = 'image';
    let origW = 1280;
    let origH = 720;
    let targetW = 1280;
    let targetH = 720;
    let percentVal = 100;

    const allButtons = Array.from(section.querySelectorAll('button'));
    const btnBySize = allButtons.find(b => b.textContent.includes('By size'));
    const btnByPercent = allButtons.find(b => b.textContent.includes('By percent'));
    const presetPills = allButtons.filter(b => b.textContent.match(/\d+px/));

    const numInputs = Array.from(section.querySelectorAll('input[type="number"]'));
    const inputW = numInputs[0] || section.querySelector('input[value="1280"]');
    const inputH = numInputs[1];
    const chkLock = section.querySelector('input[type="checkbox"]');

    const dropZone = section.querySelector('div.rounded-2xl.border-2.border-dashed');
    let fileInput = section.querySelector('input[type="file"]');

    // Add Try Sample Image button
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

    // Results container
    let resultsWrap = document.getElementById('resize-results-wrap');
    if (!resultsWrap) {
      resultsWrap = document.createElement('div');
      resultsWrap.id = 'resize-results-wrap';
      resultsWrap.className = 'mt-6 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-sm hidden space-y-4';
      resultsWrap.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
          <div>
            <h3 class="font-bold text-base text-[var(--ink)]">Resized Image Preview</h3>
            <p id="res-dim-info" class="text-xs text-[var(--muted)] font-mono">Original: -- ➔ Scaled: --</p>
          </div>
          <button id="res-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm">
            Download Resized Image
          </button>
        </div>
        <div class="flex items-center justify-center p-4 bg-[var(--bg)] rounded-xl border border-[var(--rule)] overflow-hidden">
          <canvas id="res-preview-canvas" class="max-w-full max-h-[380px] object-contain rounded-lg shadow-sm"></canvas>
        </div>
        <div id="res-compare-wrap"></div>
      `;
      if (dropZone && dropZone.parentElement) {
        dropZone.parentElement.appendChild(resultsWrap);
      } else {
        section.appendChild(resultsWrap);
      }
    }

    const previewCanvas = resultsWrap.querySelector('#res-preview-canvas');
    const dimInfo = resultsWrap.querySelector('#res-dim-info');
    const dlBtn = resultsWrap.querySelector('#res-dl-btn');

    function renderResizedCanvas() {
      if (!currentImg) return;
      resultsWrap.classList.remove('hidden');

      const tw = Math.max(1, Math.round(targetW));
      const th = Math.max(1, Math.round(targetH));

      previewCanvas.width = tw;
      previewCanvas.height = th;
      const ctx = previewCanvas.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(currentImg, 0, 0, tw, th);

      dimInfo.textContent = `Original: ${origW}×${origH} ➔ Resized: ${tw}×${th} (${Math.round((tw/origW)*100)}% scale)`;
      const resCmpWrap = resultsWrap.querySelector('#res-compare-wrap');
      if (resCmpWrap && typeof renderBeforeAfterCompare === 'function') {
        previewCanvas.toBlob((blob) => {
          if (!blob) return;
          const outUrl = URL.createObjectURL(blob);
          renderBeforeAfterCompare(resCmpWrap, {
            beforeUrl: currentImg.src,
            afterUrl: outUrl,
            beforeMeta: `${origW}×${origH}`,
            afterMeta: `${tw}×${th} (${(blob.size / 1024).toFixed(1)} KB)`,
            savingsText: `${Math.round((tw / origW) * 100)}% scale`,
            savingsPositive: true
          });
        }, 'image/png');
      }
    }

    if (btnBySize && btnByPercent) {
      btnBySize.onclick = (e) => {
        e.preventDefault();
        mode = 'size';
        btnBySize.classList.add('border-[var(--accent)]', 'bg-[var(--accent)]', 'text-[var(--accent-ink)]');
        btnBySize.classList.remove('border-[var(--rule)]');
        btnByPercent.classList.remove('border-[var(--accent)]', 'bg-[var(--accent)]', 'text-[var(--accent-ink)]');
        btnByPercent.classList.add('border-[var(--rule)]');
      };
      btnByPercent.onclick = (e) => {
        e.preventDefault();
        mode = 'percent';
        btnByPercent.classList.add('border-[var(--accent)]', 'bg-[var(--accent)]', 'text-[var(--accent-ink)]');
        btnByPercent.classList.remove('border-[var(--rule)]');
        btnBySize.classList.remove('border-[var(--accent)]', 'bg-[var(--accent)]', 'text-[var(--accent-ink)]');
        btnBySize.classList.add('border-[var(--rule)]');
      };
    }

    presetPills.forEach(pill => {
      const pxVal = parseInt(pill.textContent.replace(/[^0-9]/g, ''), 10);
      pill.onclick = (e) => {
        e.preventDefault();
        targetW = pxVal;
        if (inputW) inputW.value = targetW;
        if (lockRatio) {
          targetH = Math.round((origH * targetW) / origW);
          if (inputH) inputH.value = targetH;
        }
        renderResizedCanvas();
      };
    });

    if (inputW) {
      inputW.oninput = () => {
        targetW = parseInt(inputW.value, 10) || origW;
        if (lockRatio) {
          targetH = Math.round((origH * targetW) / origW);
          if (inputH) inputH.value = targetH;
        }
        renderResizedCanvas();
      };
    }

    if (inputH) {
      inputH.oninput = () => {
        targetH = parseInt(inputH.value, 10) || origH;
        if (lockRatio) {
          targetW = Math.round((origW * targetH) / origH);
          if (inputW) inputW.value = targetW;
        }
        renderResizedCanvas();
      };
    }

    if (chkLock) {
      chkLock.onchange = () => {
        lockRatio = chkLock.checked;
      };
    }

    function handleImageFile(file) {
      currentFileName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          currentImg = img;
          origW = img.width;
          origH = img.height;
          targetW = origW;
          targetH = origH;
          if (inputW) inputW.value = targetW;
          if (inputH) inputH.value = targetH;
          renderResizedCanvas();
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }

    function loadSampleImage() {
      const c = document.createElement('canvas');
      c.width = 1920;
      c.height = 1080;
      const ctx = c.getContext('2d');
      const grad = ctx.createLinearGradient(0, 0, 1920, 1080);
      grad.addColorStop(0, '#065f46');
      grad.addColorStop(1, '#022c22');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1920, 1080);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 64px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('1080P MASTER ASSET (1920 × 1080)', 960, 520);

      ctx.font = 'bold 36px monospace';
      ctx.fillStyle = '#a7f3d0';
      ctx.fillText('RESIZE TO 1280PX · 800PX · 400PX OR PERCENTAGE', 960, 600);

      const dataUrl = c.toDataURL('image/png');
      const img = new Image();
      img.onload = () => {
        currentImg = img;
        currentFileName = 'sample-1080p';
        origW = 1920;
        origH = 1080;
        targetW = 1280;
        targetH = 720;
        if (inputW) inputW.value = targetW;
        if (inputH) inputH.value = targetH;
        renderResizedCanvas();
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
          handleImageFile(e.dataTransfer.files[0]);
        }
      };
    }

    if (fileInput) {
      fileInput.onchange = () => {
        if (fileInput.files && fileInput.files.length) {
          handleImageFile(fileInput.files[0]);
        }
      };
    }

    dlBtn.onclick = () => {
      previewCanvas.toBlob(blob => {
        if (!blob) return;
        downloadBlob(blob, `${currentFileName}-${targetW}x${targetH}.png`);
      }, 'image/png');
    };

    return true;
  }

  // ============================================================
  // 4. INTERACTIVE CROPPER STUDIO (/image/crop-image/)
  // ============================================================
  function setupCropperStudio(path) {
    if (!path.includes('crop-image')) return false;

    const section = document.querySelector('section[aria-label*="Crop"], main');
    if (!section) return false;

    let currentImg = null;
    let currentFileName = 'cropped-image';
    let aspectPreset = 'free'; // 'free', '1:1', '16:9', '4:3', '9:16', '3:2'
    let cropRect = { x: 0.1, y: 0.1, w: 0.8, h: 0.8 }; // Normalized coordinates 0..1
    let isDragging = false;
    let dragMode = null; // 'move', 'nw', 'ne', 'sw', 'se'
    let dragStart = { x: 0, y: 0 };
    let initialCrop = null;

    const dropZone = section.querySelector('div.rounded-2xl.border-2.border-dashed');
    let fileInput = section.querySelector('input[type="file"]');
    if (!fileInput) {
      fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.className = 'sr-only';
      document.body.appendChild(fileInput);
    }

    // Add Try Sample Image button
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

    // Cropper Studio Container
    let studio = document.getElementById('crop-studio-container');
    if (!studio) {
      studio = document.createElement('div');
      studio.id = 'crop-studio-container';
      studio.className = 'mt-6 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-sm hidden space-y-6';
      studio.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
          <div>
            <h3 class="font-bold text-base text-[var(--ink)]">Interactive Image Cropper Studio</h3>
            <p id="crop-dim-badge" class="text-xs text-[var(--muted)] font-mono">Crop Area: -- × -- px</p>
          </div>
          <button id="crop-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm flex items-center gap-1.5">
            Download Cropped Image
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs font-bold uppercase text-[var(--muted)] mr-2">Aspect Ratio:</span>
          <button type="button" class="crop-ratio-btn px-3 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold" data-ratio="free">Freeform</button>
          <button type="button" class="crop-ratio-btn px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold" data-ratio="1:1">1:1 Square</button>
          <button type="button" class="crop-ratio-btn px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold" data-ratio="16:9">16:9 Landscape</button>
          <button type="button" class="crop-ratio-btn px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold" data-ratio="4:3">4:3 Standard</button>
          <button type="button" class="crop-ratio-btn px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold" data-ratio="9:16">9:16 Vertical</button>
          <button type="button" class="crop-ratio-btn px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold" data-ratio="3:2">3:2 Classic</button>
        </div>

        <div class="relative flex items-center justify-center p-4 bg-[var(--bg)] rounded-xl border border-[var(--rule)] select-none overflow-hidden">
          <canvas id="crop-canvas" class="block w-auto h-auto max-w-full max-h-[500px] shadow-md rounded cursor-crosshair touch-none" style="touch-action: none;"></canvas>
        </div>
      `;
      if (dropZone && dropZone.parentElement) {
        dropZone.parentElement.appendChild(studio);
      } else {
        section.appendChild(studio);
      }
    }

    const canvas = studio.querySelector('#crop-canvas');
    const ctx = canvas.getContext('2d');
    const dimBadge = studio.querySelector('#crop-dim-badge');
    const dlBtn = studio.querySelector('#crop-dl-btn');

    function drawCropper() {
      if (!currentImg) return;
      studio.classList.remove('hidden');

      canvas.width = currentImg.width;
      canvas.height = currentImg.height;

      // Draw base image
      ctx.drawImage(currentImg, 0, 0);

      // Dim overlay outside crop box
      const cx = Math.round(cropRect.x * canvas.width);
      const cy = Math.round(cropRect.y * canvas.height);
      const cw = Math.round(cropRect.w * canvas.width);
      const ch = Math.round(cropRect.h * canvas.height);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      // Top
      ctx.fillRect(0, 0, canvas.width, cy);
      // Bottom
      ctx.fillRect(0, cy + ch, canvas.width, canvas.height - (cy + ch));
      // Left
      ctx.fillRect(0, cy, cx, ch);
      // Right
      ctx.fillRect(cx + cw, cy, canvas.width - (cx + cw), ch);

      // Crop Bounding Box
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = Math.max(2, Math.round(canvas.width / 400));
      ctx.strokeRect(cx, cy, cw, ch);

      // Rule of thirds grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx + cw / 3, cy); ctx.lineTo(cx + cw / 3, cy + ch);
      ctx.moveTo(cx + (2 * cw) / 3, cy); ctx.lineTo(cx + (2 * cw) / 3, cy + ch);
      ctx.moveTo(cx, cy + ch / 3); ctx.lineTo(cx + cw, cy + ch / 3);
      ctx.moveTo(cx, cy + (2 * ch) / 3); ctx.lineTo(cx + cw, cy + (2 * ch) / 3);
      ctx.stroke();

      // Corner & edge handles (sized consistently in CSS pixels)
      const rect = canvas.getBoundingClientRect();
      const cssScale = rect.width > 0 ? canvas.width / rect.width : Math.max(1, canvas.width / 600);
      const handleSize = Math.max(8, Math.round(10 * cssScale));
      const edgeW = Math.max(12, Math.round(18 * cssScale));
      const edgeT = Math.max(4, Math.round(5 * cssScale));

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = Math.max(2, Math.round(2 * cssScale));
      [
        [cx, cy],
        [cx + cw, cy],
        [cx, cy + ch],
        [cx + cw, cy + ch]
      ].forEach(([hx, hy]) => {
        ctx.fillRect(hx - handleSize / 2, hy - handleSize / 2, handleSize, handleSize);
        ctx.strokeRect(hx - handleSize / 2, hy - handleSize / 2, handleSize, handleSize);
      });

      // Midpoint edge handles (N, S, W, E)
      [
        [cx + cw / 2 - edgeW / 2, cy - edgeT / 2, edgeW, edgeT],
        [cx + cw / 2 - edgeW / 2, cy + ch - edgeT / 2, edgeW, edgeT],
        [cx - edgeT / 2, cy + ch / 2 - edgeW / 2, edgeT, edgeW],
        [cx + cw - edgeT / 2, cy + ch / 2 - edgeW / 2, edgeT, edgeW]
      ].forEach(([ex, ey, ew, eh]) => {
        ctx.fillRect(ex, ey, ew, eh);
        ctx.strokeRect(ex, ey, ew, eh);
      });

      dimBadge.textContent = `Crop Area: ${cw} × ${ch} px (${aspectPreset.toUpperCase()}) | Total: ${canvas.width}×${canvas.height}`;
    }

    studio.querySelectorAll('.crop-ratio-btn').forEach(btn => {
      btn.onclick = () => {
        studio.querySelectorAll('.crop-ratio-btn').forEach(b => {
          b.className = 'crop-ratio-btn px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold';
        });
        btn.className = 'crop-ratio-btn px-3 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold';
        aspectPreset = btn.dataset.ratio;
        applyAspectPreset();
        drawCropper();
      };
    });

    function getPresetRatio() {
      if (aspectPreset === '1:1') return 1;
      if (aspectPreset === '16:9') return 16 / 9;
      if (aspectPreset === '4:3') return 4 / 3;
      if (aspectPreset === '9:16') return 9 / 16;
      if (aspectPreset === '3:2') return 3 / 2;
      return null;
    }

    function applyAspectPreset() {
      if (!currentImg) return;
      const ratio = getPresetRatio();
      if (!ratio) return;

      // Adjust height to match ratio on current image aspect
      const imgAspect = currentImg.width / currentImg.height;
      let targetW = 0.8;
      let targetH = (targetW * imgAspect) / ratio;
      if (targetH > 0.9) {
        targetH = 0.9;
        targetW = (targetH * ratio) / imgAspect;
      }
      cropRect.w = targetW;
      cropRect.h = targetH;
      cropRect.x = (1 - targetW) / 2;
      cropRect.y = (1 - targetH) / 2;
    }

    function getCanvasCoords(e) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = rect.width > 0 ? canvas.width / rect.width : 1;
      const scaleY = rect.height > 0 ? canvas.height / rect.height : 1;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
        scaleX
      };
    }

    function hitTestCrop(pos) {
      const cx = cropRect.x * canvas.width;
      const cy = cropRect.y * canvas.height;
      const cw = cropRect.w * canvas.width;
      const ch = cropRect.h * canvas.height;
      const hit = 18 * (pos.scaleX || 1);

      if (Math.hypot(pos.x - cx, pos.y - cy) <= hit) return 'nw';
      if (Math.hypot(pos.x - (cx + cw), pos.y - cy) <= hit) return 'ne';
      if (Math.hypot(pos.x - cx, pos.y - (cy + ch)) <= hit) return 'sw';
      if (Math.hypot(pos.x - (cx + cw), pos.y - (cy + ch)) <= hit) return 'se';

      if (Math.abs(pos.y - cy) <= hit && pos.x >= cx && pos.x <= cx + cw) return 'n';
      if (Math.abs(pos.y - (cy + ch)) <= hit && pos.x >= cx && pos.x <= cx + cw) return 's';
      if (Math.abs(pos.x - cx) <= hit && pos.y >= cy && pos.y <= cy + ch) return 'w';
      if (Math.abs(pos.x - (cx + cw)) <= hit && pos.y >= cy && pos.y <= cy + ch) return 'e';

      if (pos.x >= cx && pos.x <= cx + cw && pos.y >= cy && pos.y <= cy + ch) return 'move';
      return 'new';
    }

    const cursorMap = {
      nw: 'nwse-resize',
      se: 'nwse-resize',
      ne: 'nesw-resize',
      sw: 'nesw-resize',
      n: 'ns-resize',
      s: 'ns-resize',
      e: 'ew-resize',
      w: 'ew-resize',
      move: 'move',
      new: 'crosshair'
    };

    canvas.addEventListener('pointerdown', (e) => {
      if (!currentImg) return;
      e.preventDefault();
      const pos = getCanvasCoords(e);
      dragMode = hitTestCrop(pos);
      isDragging = true;
      dragStart = {
        x: Math.max(0, Math.min(canvas.width, pos.x)),
        y: Math.max(0, Math.min(canvas.height, pos.y))
      };
      initialCrop = { ...cropRect };
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
      canvas.style.cursor = cursorMap[dragMode] || 'crosshair';
    });

    window.addEventListener('pointermove', (e) => {
      if (!currentImg) return;
      const pos = getCanvasCoords(e);

      if (!isDragging || !dragMode) {
        if (e.target === canvas) {
          canvas.style.cursor = cursorMap[hitTestCrop(pos)] || 'crosshair';
        }
        return;
      }

      const clampedX = Math.max(0, Math.min(canvas.width, pos.x));
      const clampedY = Math.max(0, Math.min(canvas.height, pos.y));
      const dx = (clampedX - dragStart.x) / canvas.width;
      const dy = (clampedY - dragStart.y) / canvas.height;
      const minSize = 0.04;
      const presetRatio = getPresetRatio();
      const normRatio = presetRatio ? presetRatio / (canvas.width / canvas.height) : null;

      if (dragMode === 'move') {
        cropRect.x = Math.max(0, Math.min(1 - initialCrop.w, initialCrop.x + dx));
        cropRect.y = Math.max(0, Math.min(1 - initialCrop.h, initialCrop.y + dy));
      } else if (dragMode === 'new') {
        const sx = dragStart.x / canvas.width;
        const sy = dragStart.y / canvas.height;
        const ex = clampedX / canvas.width;
        const ey = clampedY / canvas.height;
        let x = Math.min(sx, ex);
        let y = Math.min(sy, ey);
        let w = Math.max(minSize, Math.abs(ex - sx));
        let h = Math.max(minSize, Math.abs(ey - sy));
        if (normRatio) {
          h = w / normRatio;
          if (y + h > 1) {
            h = 1 - y;
            w = h * normRatio;
          }
          if (x + w > 1) {
            w = 1 - x;
            h = w / normRatio;
          }
        }
        cropRect = { x, y, w, h };
      } else {
        let left = initialCrop.x;
        let top = initialCrop.y;
        let right = initialCrop.x + initialCrop.w;
        let bottom = initialCrop.y + initialCrop.h;

        if (dragMode.includes('w')) left = Math.max(0, Math.min(right - minSize, left + dx));
        if (dragMode.includes('e')) right = Math.min(1, Math.max(left + minSize, right + dx));
        if (dragMode.includes('n')) top = Math.max(0, Math.min(bottom - minSize, top + dy));
        if (dragMode.includes('s')) bottom = Math.min(1, Math.max(top + minSize, bottom + dy));

        let w = right - left;
        let h = bottom - top;

        if (normRatio) {
          if (dragMode === 'n' || dragMode === 's') {
            w = Math.min(1 - left, h * normRatio);
            h = w / normRatio;
            if (dragMode === 'n') top = bottom - h;
            else bottom = top + h;
          } else {
            h = w / normRatio;
            if (dragMode.includes('n')) {
              if (bottom - h < 0) {
                h = bottom;
                w = h * normRatio;
                if (dragMode.includes('w')) left = right - w;
              }
              top = bottom - h;
            } else {
              if (top + h > 1) {
                h = 1 - top;
                w = h * normRatio;
                if (dragMode.includes('w')) left = right - w;
              }
              bottom = top + h;
            }
          }
        }

        cropRect = { x: left, y: top, w: right - left, h: bottom - top };
      }

      drawCropper();
    });

    function endDrag() {
      isDragging = false;
      dragMode = null;
    }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    function handleImageFile(file) {
      currentFileName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          currentImg = img;
          cropRect = { x: 0.1, y: 0.1, w: 0.8, h: 0.8 };
          drawCropper();
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }

    function loadSampleImage() {
      const c = document.createElement('canvas');
      c.width = 1200;
      c.height = 800;
      const ctx = c.getContext('2d');
      const grad = ctx.createLinearGradient(0, 0, 1200, 800);
      grad.addColorStop(0, '#0c4a6e');
      grad.addColorStop(1, '#082f49');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1200, 800);

      // Target Graphic
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.arc(600, 400, 200, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(600, 400, 120, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(600, 400, 50, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = 'bold 36px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText('INTERACTIVE CROPPER TEST BENCH (1200 × 800)', 600, 120);

      const dataUrl = c.toDataURL('image/png');
      const img = new Image();
      img.onload = () => {
        currentImg = img;
        currentFileName = 'sample-cropper';
        cropRect = { x: 0.15, y: 0.15, w: 0.7, h: 0.7 };
        drawCropper();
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
          handleImageFile(e.dataTransfer.files[0]);
        }
      };
    }

    if (fileInput) {
      fileInput.onchange = () => {
        if (fileInput.files && fileInput.files.length) {
          handleImageFile(fileInput.files[0]);
        }
      };
    }

    dlBtn.onclick = () => {
      if (!currentImg) return;
      const cx = Math.round(cropRect.x * currentImg.width);
      const cy = Math.round(cropRect.y * currentImg.height);
      const cw = Math.max(1, Math.round(cropRect.w * currentImg.width));
      const ch = Math.max(1, Math.round(cropRect.h * currentImg.height));

      const outCan = document.createElement('canvas');
      outCan.width = cw;
      outCan.height = ch;
      const outCtx = outCan.getContext('2d');
      outCtx.imageSmoothingQuality = 'high';
      outCtx.drawImage(currentImg, cx, cy, cw, ch, 0, 0, cw, ch);

      outCan.toBlob(blob => {
        if (!blob) return;
        downloadBlob(blob, `${currentFileName}-cropped-${cw}x${ch}.png`);
      }, 'image/png');
    };

    return true;
  }



  // ============================================================
  // 5. IMAGE REDACTOR STUDIO (/image/image-redactor/)
  // ============================================================

  register('setupWatermarkTool', setupWatermarkTool);
  register('setupUpscaleTool', setupUpscaleTool);
  register('setupRotateAndFlipTool', setupRotateAndFlipTool);
  register('setupConvertImageTool', setupConvertImageTool);
  register('setupResizeImageTool', setupResizeImageTool);
  register('setupCropperStudio', setupCropperStudio);
})(typeof window !== 'undefined' ? window.__hivlyImageCore : null);
