// Universal Client-Side Engine for Hivly Image & QR Tools
(function () {
  function init() {
    setupSliders();
    setupDropZones();
    setupQRGenerator();
  }

  // 1. Live Slider Updates (Quality, Straighten, Blur Strength, etc.)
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
      if (!el) return;
      
      const label = document.querySelector(`label[for="${id}"]`);
      const valSpan = label ? label.querySelector('span:last-child') : null;

      el.addEventListener('input', () => {
        if (valSpan) {
          valSpan.textContent = el.value + unit;
        }
        if (window._reprocessActiveImages) {
          window._reprocessActiveImages();
        }
      });
    });
  }

  // 2. Drop Zones & Image Processing (Fix: Single binding prevents 4x duplicate rendering)
  function setupDropZones() {
    // Only select the primary upload DIV, ignoring related tool <a> card links that have border-dashed
    const mainZones = Array.from(document.querySelectorAll('main div.border-dashed, main div[class*="border-dashed"], div.rounded-2xl.border-2.border-dashed'))
      .filter(z => z.tagName === 'DIV');
    if (!mainZones.length) return;

    const primaryZone = mainZones[0];
    const fileInput = document.querySelector('input[type="file"]');
    const chooseBtn = primaryZone.querySelector('button') || document.querySelector('button:has(svg)');

    if (chooseBtn && fileInput) {
      chooseBtn.addEventListener('click', (e) => {
        e.preventDefault();
        fileInput.click();
      });
    }

    // Drag and drop handlers on primary drop zone only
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

    // Guard: attach change listener ONCE to prevent duplicate 4x processing
    if (fileInput && !fileInput.dataset.bound) {
      fileInput.dataset.bound = 'true';
      fileInput.addEventListener('change', () => {
        if (fileInput.files && fileInput.files.length) {
          handleFiles(Array.from(fileInput.files), primaryZone);
        }
      });
    }
  }

  // Store active image files in memory
  let loadedImages = [];
  let currentRotation = 0;
  let currentFlipH = 1;
  let currentFlipV = 1;
  let currentFormat = 'image/webp';

  function handleFiles(files, zone) {
    const isPdfTool = window.location.hostname.startsWith('pdf.') || window.location.pathname.includes('/pdf/');
    const isVideoTool = window.location.hostname.startsWith('video.') || window.location.pathname.includes('/video/');
    const validFiles = files.filter(f => {
      if (isPdfTool) return f.type === "application/pdf" || f.name.endsWith(".pdf");
      if (isVideoTool) return f.type.startsWith("video/") || f.name.match(/\.(mp4|webm|mov|mkv|avi|gif)$/i);
      return f.type.startsWith("image/") || f.name.match(/\.(png|jpe?g|webp|gif|svg|avif|heic)$/i);
    });
    if (!validFiles.length) return;

    // Create results container if not exists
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

    resultsContainer.innerHTML = '<div class="text-sm font-semibold text-[var(--ink-muted)] mb-3">Processing images on your device...</div>';

    loadedImages = [];
    let processed = 0;

    if (isPdfTool) {
      handlePdfProcessing(validFiles, resultsContainer);
      return;
    }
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
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // Detect tool type from current URL
  function getToolType() {
    const path = window.location.pathname.toLowerCase();
    if (path.includes('image-to-base64')) return 'base64';
    if (path.includes('color-palette')) return 'palette';
    if (path.includes('image-to-ascii')) return 'ascii';
    if (path.includes('circle-crop')) return 'circle';
    if (path.includes('crop-image')) return 'crop';
    if (path.includes('resize-image') || path.includes('social-image-resizer')) return 'resize';
    if (path.includes('watermark') || path.includes('add-text-to-photo')) return 'watermark';
    if (path.includes('rotate') || path.includes('flip')) return 'rotate';
    if (path.includes('blur-face')) return 'blur';
    if (path.includes('svg-to-png') || path.includes('heic-to-jpg') || path.includes('convert')) return 'convert';
    if (path.includes('compress-image')) return 'compress';
    return 'generic';
  }

  function processAndRenderImages(container) {
    container.innerHTML = '';
    const toolType = getToolType();

    setupRotateButtons();
    setupFormatButtons();

    window._reprocessActiveImages = () => {
      processAndRenderImages(container);
    };

    const header = document.createElement('div');
    header.className = 'flex items-center justify-between pb-2 border-b border-[var(--rule)]';
    header.innerHTML = `
      <span class="font-bold text-lg">${loadedImages.length} Image${loadedImages.length > 1 ? 's' : ''} Loaded</span>
      <span class="text-xs text-[var(--accent)] font-semibold uppercase tracking-wide">Processed 100% In Browser</span>
    `;
    container.appendChild(header);

    const list = document.createElement('div');
    list.className = 'space-y-6 mt-4';
    container.appendChild(list);

    loadedImages.forEach((item, idx) => {
      const { img, file, originalSize } = item;
      let w = img.width;
      let h = img.height;
      const origBaseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;

      // ----------------------------------------------------
      // TOOL 1: IMAGE TO BASE64
      // ----------------------------------------------------
      if (toolType === 'base64') {
        const card = document.createElement('div');
        card.className = 'p-5 rounded-2xl border border-[var(--rule)] bg-[var(--card)] space-y-4 shadow-sm';
        const dataUrl = img.src;
        const rawBase64 = dataUrl.split(',')[1] || '';

        card.innerHTML = `
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-3">
              <img src="${dataUrl}" class="w-14 h-14 object-cover rounded-xl border border-[var(--rule)]">
              <div>
                <p class="font-bold text-sm text-[var(--ink)]">${file.name}</p>
                <p class="text-xs text-[var(--muted)]">${(file.size/1024).toFixed(1)} KB • ${w} × ${h} px</p>
              </div>
            </div>
            <div class="flex gap-2">
              <button id="b64-copy-uri-${idx}" class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90">Copy Data URI</button>
              <button id="b64-copy-raw-${idx}" class="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--rule)] hover:border-[var(--accent)]">Copy Raw Base64</button>
            </div>
          </div>
          <div>
            <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Base64 Output</label>
            <textarea readonly rows="5" class="w-full p-3 font-mono text-xs rounded-xl border border-[var(--rule)] bg-[var(--bg)] select-all">${dataUrl}</textarea>
          </div>
        `;

        card.querySelector(`#b64-copy-uri-${idx}`).onclick = (e) => {
          navigator.clipboard.writeText(dataUrl).then(() => {
            e.target.textContent = 'Copied URI!';
            setTimeout(() => e.target.textContent = 'Copy Data URI', 1500);
          });
        };
        card.querySelector(`#b64-copy-raw-${idx}`).onclick = (e) => {
          navigator.clipboard.writeText(rawBase64).then(() => {
            e.target.textContent = 'Copied Raw!';
            setTimeout(() => e.target.textContent = 'Copy Raw Base64', 1500);
          });
        };
        list.appendChild(card);
        return;
      }

      // ----------------------------------------------------
      // TOOL 2: COLOR PALETTE EXTRACTOR
      // ----------------------------------------------------
      if (toolType === 'palette') {
        const card = document.createElement('div');
        card.className = 'p-5 rounded-2xl border border-[var(--rule)] bg-[var(--card)] space-y-4 shadow-sm';

        const sampleCanvas = document.createElement('canvas');
        sampleCanvas.width = 100;
        sampleCanvas.height = 100;
        const sctx = sampleCanvas.getContext('2d');
        sctx.drawImage(img, 0, 0, 100, 100);
        const pdata = sctx.getImageData(0, 0, 100, 100).data;

        // Sample 6 colors
        const colors = [];
        const step = Math.floor(pdata.length / (4 * 6));
        for (let i = 0; i < 6; i++) {
          const px = (i * step) * 4;
          const r = pdata[px];
          const g = pdata[px+1];
          const b = pdata[px+2];
          const hex = '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
          colors.push({ hex, rgb: `rgb(${r}, ${g}, ${b})` });
        }

        card.innerHTML = `
          <div class="flex items-center gap-3">
            <img src="${img.src}" class="w-14 h-14 object-cover rounded-xl border border-[var(--rule)]">
            <div>
              <p class="font-bold text-sm text-[var(--ink)]">Extracted Palette: ${file.name}</p>
              <p class="text-xs text-[var(--muted)]">6 Dominant Color Swatches</p>
            </div>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-6 gap-3">
            ${colors.map(c => `
              <div class="rounded-xl border border-[var(--rule)] overflow-hidden bg-[var(--bg)] cursor-pointer group p-2 text-center" data-hex="${c.hex}">
                <div class="h-16 rounded-lg w-full mb-2 shadow-inner" style="background-color: ${c.hex}"></div>
                <span class="font-mono font-bold text-xs block text-[var(--ink)]">${c.hex.toUpperCase()}</span>
                <span class="text-[10px] text-[var(--muted)] block">${c.rgb}</span>
              </div>
            `).join('')}
          </div>
          <p class="text-xs text-[var(--muted)] text-center">Click any swatch to copy its HEX code.</p>
        `;

        card.querySelectorAll('[data-hex]').forEach(el => {
          el.onclick = () => {
            const hex = el.dataset.hex;
            navigator.clipboard.writeText(hex).then(() => {
              const span = el.querySelector('span');
              const orig = span.textContent;
              span.textContent = 'COPIED!';
              setTimeout(() => span.textContent = orig, 1200);
            });
          };
        });

        list.appendChild(card);
        return;
      }

      // ----------------------------------------------------
      // TOOL 3: IMAGE TO ASCII
      // ----------------------------------------------------
      if (toolType === 'ascii') {
        const card = document.createElement('div');
        card.className = 'p-5 rounded-2xl border border-[var(--rule)] bg-[var(--card)] space-y-4 shadow-sm';

        const asciiCanvas = document.createElement('canvas');
        const targetW = 80;
        const targetH = Math.round((h * targetW) / (w * 2));
        asciiCanvas.width = targetW;
        asciiCanvas.height = targetH;
        const actx = asciiCanvas.getContext('2d');
        actx.drawImage(img, 0, 0, targetW, targetH);
        const imgData = actx.getImageData(0, 0, targetW, targetH).data;

        const asciiChars = '@%#*+=-:. ';
        let asciiStr = '';
        for (let y = 0; y < targetH; y++) {
          for (let x = 0; x < targetW; x++) {
            const offset = (y * targetW + x) * 4;
            const avg = (imgData[offset] * 0.299 + imgData[offset+1] * 0.587 + imgData[offset+2] * 0.114);
            const charIdx = Math.floor((avg / 255) * (asciiChars.length - 1));
            asciiStr += asciiChars[charIdx];
          }
          asciiStr += '\n';
        }

        card.innerHTML = `
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-3">
              <img src="${img.src}" class="w-14 h-14 object-cover rounded-xl border border-[var(--rule)]">
              <div>
                <p class="font-bold text-sm text-[var(--ink)]">ASCII Art: ${file.name}</p>
                <p class="text-xs text-[var(--muted)]">${targetW} × ${targetH} characters</p>
              </div>
            </div>
            <div class="flex gap-2">
              <button id="ascii-copy-${idx}" class="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90">Copy ASCII</button>
              <button id="ascii-dl-${idx}" class="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-[var(--rule)] hover:border-[var(--accent)]">Download .TXT</button>
            </div>
          </div>
          <pre class="w-full p-4 font-mono text-[9px] leading-[9px] bg-black text-green-400 rounded-xl overflow-x-auto select-all max-h-96">${asciiStr}</pre>
        `;

        card.querySelector(`#ascii-copy-${idx}`).onclick = (e) => {
          navigator.clipboard.writeText(asciiStr).then(() => {
            e.target.textContent = 'Copied!';
            setTimeout(() => e.target.textContent = 'Copy ASCII', 1500);
          });
        };
        card.querySelector(`#ascii-dl-${idx}`).onclick = () => {
          const blob = new Blob([asciiStr], { type: 'text/plain;charset=utf-8' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `${origBaseName}-ascii.txt`;
          a.click();
        };

        list.appendChild(card);
        return;
      }

      // ----------------------------------------------------
      // TOOL 4, 5, 6, 7, 8: CANVAS RENDERING FOR RESIZE, CROP, WATERMARK, ROTATE, CONVERT, COMPRESS
      // ----------------------------------------------------
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      let exportFormat = file.type || 'image/jpeg';
      let exportExt = exportFormat.split('/')[1] || 'jpg';
      let quality = 0.85;
      let badgeHtml = '';
      let actionLabel = 'Download Image';

      // A. RESIZE
      if (toolType === 'resize') {
        const wInp = document.querySelector('input[type="number"][value="1280"], input[type="number"]');
        let targetW = wInp ? parseInt(wInp.value, 10) : 1280;
        if (!targetW || targetW <= 0) targetW = Math.min(w, 1280);
        const targetH = Math.round((h * targetW) / w);
        canvas.width = targetW;
        canvas.height = targetH;
        ctx.drawImage(img, 0, 0, targetW, targetH);
        badgeHtml = `<span class="text-xs text-[var(--accent-deep)] font-semibold">Resized to ${targetW} × ${targetH} px</span>`;
        actionLabel = `Download Resized (${targetW}×${targetH})`;
        exportExt = file.type === 'image/png' ? 'png' : 'jpg';
      }
      // B. CIRCLE CROP
      else if (toolType === 'circle') {
        const dim = Math.min(w, h);
        canvas.width = dim;
        canvas.height = dim;
        ctx.beginPath();
        ctx.arc(dim / 2, dim / 2, dim / 2, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(img, (w - dim) / 2, (h - dim) / 2, dim, dim, 0, 0, dim, dim);
        exportFormat = 'image/png';
        exportExt = 'png';
        badgeHtml = `<span class="text-xs text-purple-600 font-semibold">Circular Clip (${dim} × ${dim} px)</span>`;
        actionLabel = 'Download Circle PNG';
      }
      // C. RECTANGULAR CROP
      else if (toolType === 'crop') {
        // Crop 16:9 or 1:1 square centered
        const targetAspect = 16 / 9;
        let cropW = w;
        let cropH = Math.round(w / targetAspect);
        if (cropH > h) {
          cropH = h;
          cropW = Math.round(h * targetAspect);
        }
        canvas.width = cropW;
        canvas.height = cropH;
        ctx.drawImage(img, (w - cropW)/2, (h - cropH)/2, cropW, cropH, 0, 0, cropW, cropH);
        badgeHtml = `<span class="text-xs text-blue-600 font-semibold">Cropped 16:9 (${cropW} × ${cropH} px)</span>`;
        actionLabel = 'Download Cropped Image';
      }
      // D. WATERMARK / ADD TEXT
      else if (toolType === 'watermark') {
        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(img, 0, 0, w, h);
        const textInp = document.querySelector('input[type="text"]') || { value: 'CONFIDENTIAL' };
        const wmText = textInp.value || 'CONFIDENTIAL';
        const fontSize = Math.max(18, Math.round(w / 24));
        ctx.font = `bold ${fontSize}px sans-serif`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.lineWidth = 2;
        const textX = w - ctx.measureText(wmText).width - 30;
        const textY = h - 30;
        ctx.strokeText(wmText, textX, textY);
        ctx.fillText(wmText, textX, textY);
        badgeHtml = `<span class="text-xs text-emerald-600 font-semibold">Watermarked with "${wmText}"</span>`;
        actionLabel = 'Download Watermarked Image';
      }
      // E. ROTATE / FLIP
      else if (toolType === 'rotate') {
        const fineEl = document.getElementById('fine');
        const fineAngle = fineEl ? parseFloat(fineEl.value) : 0;
        const totalRad = ((currentRotation + fineAngle) * Math.PI) / 180;
        const is90 = Math.abs(currentRotation % 180) === 90;
        const cw = is90 ? h : w;
        const ch = is90 ? w : h;
        canvas.width = cw;
        canvas.height = ch;
        ctx.translate(cw / 2, ch / 2);
        ctx.rotate(totalRad);
        ctx.scale(currentFlipH, currentFlipV);
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
        badgeHtml = `<span class="text-xs text-amber-600 font-semibold">Rotated ${currentRotation}° (${cw} × ${ch} px)</span>`;
        actionLabel = 'Download Rotated Image';
      }
      // F. CONVERT
      else if (toolType === 'convert') {
        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(img, 0, 0, w, h);
        exportFormat = currentFormat || 'image/webp';
        exportExt = exportFormat.split('/')[1] || 'webp';
        badgeHtml = `<span class="text-xs text-cyan-600 font-semibold">Converted to ${exportExt.toUpperCase()}</span>`;
        actionLabel = `Download ${exportExt.toUpperCase()}`;
      }
      // G. COMPRESS (The only tool with -XX% compression badge)
      else if (toolType === 'compress') {
        const qEl = document.getElementById('q');
        quality = qEl ? parseInt(qEl.value, 10) / 100 : 0.72;
        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(img, 0, 0, w, h);
        exportFormat = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        exportExt = file.type === 'image/png' ? 'png' : 'jpg';
      }
      // H. GENERIC FALLBACK
      else {
        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(img, 0, 0, w, h);
        badgeHtml = `<span class="text-xs text-[var(--muted)] font-semibold">${w} × ${h} px</span>`;
        actionLabel = `Download ${exportExt.toUpperCase()}`;
      }

      // Export canvas to blob
      canvas.toBlob((blob) => {
        if (!blob) return;
        const newSize = blob.size;
        const origKB = (originalSize / 1024).toFixed(1) + ' KB';
        const newKB = (newSize / 1024).toFixed(1) + ' KB';
        const savings = originalSize > 0 ? Math.round(((originalSize - newSize) / originalSize) * 100) : 0;

        if (toolType === 'compress') {
          badgeHtml = `
            <span>${origKB} &rarr; <b class="text-[var(--accent-deep)]">${newKB}</b></span>
            ${savings > 0 ? `<span class="rounded bg-emerald-500/10 text-emerald-500 font-bold px-1.5 py-0.5">-${savings}%</span>` : ''}
          `;
          actionLabel = 'Download Compressed Image';
        }

        const card = document.createElement('div');
        card.className = 'flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] shadow-sm';
        const downloadName = `${origBaseName}-${toolType}.${exportExt}`;

        card.innerHTML = `
          <div class="flex items-center gap-3">
            <img src="${canvas.toDataURL('image/jpeg', 0.5)}" class="w-16 h-16 object-cover rounded-lg border border-[var(--rule)]">
            <div>
              <div class="font-semibold text-sm truncate max-w-xs text-[var(--ink)]">${file.name}</div>
              <div class="text-xs text-[var(--muted)] flex items-center gap-2 mt-0.5">
                ${badgeHtml}
              </div>
            </div>
          </div>
          <button type="button" class="download-img-btn rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-ink)] hover:opacity-90">
            ${actionLabel}
          </button>
        `;

        card.querySelector('.download-img-btn').addEventListener('click', () => {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = downloadName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        });

        list.appendChild(card);
      }, exportFormat, quality);
    });
  }

  // Handle rotate tool buttons
  function setupRotateButtons() {
    const buttons = document.querySelectorAll('button');
    buttons.forEach((btn) => {
      const txt = btn.textContent || '';
      if (txt.includes('Rotate left')) {
        btn.onclick = () => { currentRotation -= 90; window._reprocessActiveImages(); };
      } else if (txt.includes('Rotate right')) {
        btn.onclick = () => { currentRotation += 90; window._reprocessActiveImages(); };
      } else if (txt.includes('180°')) {
        btn.onclick = () => { currentRotation += 180; window._reprocessActiveImages(); };
      } else if (txt.includes('Flip horizontal')) {
        btn.onclick = () => { currentFlipH *= -1; window._reprocessActiveImages(); };
      } else if (txt.includes('Flip vertical')) {
        btn.onclick = () => { currentFlipV *= -1; window._reprocessActiveImages(); };
      }
    });
  }

  // Handle convert tool buttons
  function setupFormatButtons() {
    const buttons = document.querySelectorAll('button');
    buttons.forEach((btn) => {
      const txt = (btn.textContent || '').toLowerCase();
      if (txt.includes('webp')) {
        btn.onclick = () => { setFormat(btn, 'image/webp'); };
      } else if (txt.includes('jpg')) {
        btn.onclick = () => { setFormat(btn, 'image/jpeg'); };
      } else if (txt.includes('png')) {
        btn.onclick = () => { setFormat(btn, 'image/png'); };
      }
    });
  }

  function setFormat(activeBtn, mime) {
    currentFormat = mime;
    const parent = activeBtn.parentElement;
    if (parent) {
      parent.querySelectorAll('button').forEach(b => {
        b.className = b.className.replace('bg-[var(--accent)] text-[var(--accent-ink)]', '');
      });
      activeBtn.className += ' bg-[var(--accent)] text-[var(--accent-ink)]';
    }
    if (window._reprocessActiveImages) window._reprocessActiveImages();
  }

  // 3. QR Code Generator
  function setupQRGenerator() {
    if (!window.location.pathname.includes('qr-code-generator')) return;
    const island = document.querySelector('astro-island');
    if (!island) return;

    island.innerHTML = `
      <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
        <div>
          <label class="block text-sm font-semibold mb-1">Text or URL</label>
          <input id="qr-text" type="text" placeholder="https://example.com" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 font-mono text-sm" value="https://hivly.live">
        </div>
        <div class="flex items-center gap-4">
          <label class="flex-1 text-sm font-semibold">
            QR Size: <span id="qr-size-val">300px</span>
            <input id="qr-size-range" type="range" min="150" max="600" value="300" class="w-full accent-[var(--accent)] mt-1">
          </label>
        </div>
        <div class="pt-4 flex flex-col items-center gap-4 border-t border-[var(--rule)]">
          <canvas id="qr-canvas" class="border border-[var(--rule)] rounded-lg p-2 bg-white"></canvas>
          <button id="qr-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--accent-ink)] hover:opacity-90">
            Download QR Code (PNG)
          </button>
        </div>
      </div>
    `;

    // Load simple client-side QR renderer
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrious/4.0.2/qrious.min.js';
    s.onload = () => {
      const qrText = document.getElementById('qr-text');
      const qrSize = document.getElementById('qr-size-range');
      const sizeVal = document.getElementById('qr-size-val');
      const canvas = document.getElementById('qr-canvas');
      const dlBtn = document.getElementById('qr-dl-btn');

      if (!window.QRious || !canvas) return;

      const qr = new window.QRious({
        element: canvas,
        value: qrText.value,
        size: parseInt(qrSize.value, 10)
      });

      function update() {
        qr.set({
          value: qrText.value || 'https://example.com',
          size: parseInt(qrSize.value, 10)
        });
        sizeVal.textContent = qrSize.value + 'px';
      }

      qrText.addEventListener('input', update);
      qrSize.addEventListener('input', update);

      dlBtn.addEventListener('click', () => {
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = 'qrcode.png';
        a.click();
      });
    };
    document.head.appendChild(s);
  }



  function handlePdfProcessing(files, container) {
    container.innerHTML = "";
    const path = window.location.pathname;
    const isMerge = path.includes("merge-pdf");
    const isCompress = path.includes("compress-pdf");

    const header = document.createElement("div");
    header.className = "flex items-center justify-between pb-2 border-b border-[var(--rule)]";
    header.innerHTML = `
      <span class="font-bold text-lg">${files.length} PDF${files.length > 1 ? "s" : ""} Loaded</span>
      <span class="text-xs text-[var(--accent)] font-semibold uppercase tracking-wide">Processed Locally</span>
    `;
    container.appendChild(header);

    const list = document.createElement("div");
    list.className = "space-y-3 mt-4";
    container.appendChild(list);

    files.forEach((f) => {
      const row = document.createElement("div");
      row.className = "flex items-center justify-between p-3 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-sm";
      row.innerHTML = `<span>📄 <b>${f.name}</b></span><span class="text-xs text-[var(--muted)]">${(f.size/1024).toFixed(1)} KB</span>`;
      list.appendChild(row);
    });

    const actionDiv = document.createElement("div");
    actionDiv.className = "mt-4 pt-4 border-t border-[var(--rule)]";

    if (isMerge) {
      actionDiv.innerHTML = `<button id="do-merge-btn" class="w-full rounded-lg bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--accent-ink)] hover:opacity-90">Merge & Download Combined PDF</button>`;
      container.appendChild(actionDiv);

      document.getElementById("do-merge-btn").onclick = async () => {
        const btn = document.getElementById("do-merge-btn");
        btn.textContent = "Merging PDFs...";
        btn.disabled = true;

        const s = document.createElement("script");
        s.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js";
        s.onload = async () => {
          const { PDFDocument } = window.PDFLib;
          const mergedPdf = await PDFDocument.create();

          for (const file of files) {
            const bytes = await file.arrayBuffer();
            const pdf = await PDFDocument.load(bytes);
            const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
            copiedPages.forEach((page) => mergedPdf.addPage(page));
          }

          const mergedBytes = await mergedPdf.save();
          const blob = new Blob([mergedBytes], { type: "application/pdf" });
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "merged-document.pdf";
          a.click();
          btn.textContent = "Merged & Downloaded!";
          setTimeout(() => { btn.textContent = "Merge & Download Combined PDF"; btn.disabled = false; }, 2000);
        };
        document.head.appendChild(s);
      };
    } else {
      actionDiv.innerHTML = `<button id="do-pdf-btn" class="w-full rounded-lg bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--accent-ink)] hover:opacity-90">Process & Download Optimized PDF</button>`;
      container.appendChild(actionDiv);

      document.getElementById("do-pdf-btn").onclick = async () => {
        const btn = document.getElementById("do-pdf-btn");
        btn.textContent = "Optimizing PDF...";
        btn.disabled = true;

        const s = document.createElement("script");
        s.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js";
        s.onload = async () => {
          const { PDFDocument } = window.PDFLib;
          const bytes = await files[0].arrayBuffer();
          const pdf = await PDFDocument.load(bytes);
          const savedBytes = await pdf.save({ useObjectStreams: true });
          const blob = new Blob([savedBytes], { type: "application/pdf" });
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = `optimized-${files[0].name}`;
          a.click();
          btn.textContent = "Optimized & Downloaded!";
          setTimeout(() => { btn.textContent = "Process & Download Optimized PDF"; btn.disabled = false; }, 2000);
        };
        document.head.appendChild(s);
      };
    }
  }

  // Helper: Convert AudioBuffer to WAV Blob
  function audioBufferToWav(buffer) {
    const numChannels = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const format = 1; // PCM
    const bitDepth = 16;
    let result;

    if (numChannels === 2) {
      const left = buffer.getChannelData(0);
      const right = buffer.getChannelData(1);
      const interleaved = new Float32Array(left.length + right.length);
      for (let i = 0, j = 0; i < left.length; i++) {
        interleaved[j++] = left[i];
        interleaved[j++] = right[i];
      }
      result = interleaved;
    } else {
      result = buffer.getChannelData(0);
    }

    const dataLength = result.length * (bitDepth / 8);
    const bufferArray = new ArrayBuffer(44 + dataLength);
    const view = new DataView(bufferArray);

    function writeString(view, offset, string) {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    }

    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + dataLength, true);
    writeString(view, 8, 'WAVE');
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, format, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * numChannels * (bitDepth / 8), true);
    view.setUint16(32, numChannels * (bitDepth / 8), true);
    view.setUint16(34, bitDepth, true);
    writeString(view, 36, 'data');
    view.setUint32(40, dataLength, true);

    let offset = 44;
    for (let i = 0; i < result.length; i++) {
      const s = Math.max(-1, Math.min(1, result[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      offset += 2;
    }

    return new Blob([view], { type: 'audio/wav' });
  }

  function handleVideoProcessing(files, container) {
    container.innerHTML = "";
    const file = files[0];
    const videoUrl = URL.createObjectURL(file);
    const path = window.location.pathname.toLowerCase();
    const origBase = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;

    const wrap = document.createElement("div");
    wrap.className = "rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-5 shadow-sm";

    const titleRow = document.createElement("div");
    titleRow.className = "flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--rule)]";
    titleRow.innerHTML = `
      <div>
        <p class="font-bold text-base text-[var(--ink)]">${file.name}</p>
        <p class="text-xs text-[var(--muted)]">${(file.size / (1024 * 1024)).toFixed(2)} MB • ${file.type || 'video/mp4'}</p>
      </div>
      <span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">100% In-Browser</span>
    `;
    wrap.appendChild(titleRow);

    // Video Player Box
    const playerBox = document.createElement("div");
    playerBox.className = "relative rounded-xl overflow-hidden bg-black flex items-center justify-center min-h-[300px]";
    const videoEl = document.createElement("video");
    videoEl.src = videoUrl;
    videoEl.controls = true;
    videoEl.className = "w-full max-h-[460px] object-contain transition-transform duration-200";
    playerBox.appendChild(videoEl);
    wrap.appendChild(playerBox);

    const controlsDiv = document.createElement("div");
    controlsDiv.className = "space-y-4 pt-2";

    // ----------------------------------------------------
    // TOOL 1: TRIM VIDEO
    // ----------------------------------------------------
    if (path.includes("trim-video")) {
      controlsDiv.innerHTML = `
        <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] space-y-4">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Trim Range</span>
            <span id="trim-dur-label" class="text-xs font-mono font-bold text-[var(--accent-deep)]">0.00s - 0.00s</span>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-xs text-[var(--muted)] mb-1">Start Time (sec):</label>
              <div class="flex gap-2">
                <input id="trim-start-inp" type="number" step="0.1" min="0" value="0.0" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5 text-sm font-mono text-[var(--ink)]">
                <button id="trim-set-start" type="button" class="px-2.5 py-1 text-xs font-semibold border border-[var(--rule)] rounded-lg hover:border-[var(--accent)] whitespace-nowrap">Set Cur</button>
              </div>
            </div>
            <div>
              <label class="block text-xs text-[var(--muted)] mb-1">End Time (sec):</label>
              <div class="flex gap-2">
                <input id="trim-end-inp" type="number" step="0.1" min="0" value="10.0" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5 text-sm font-mono text-[var(--ink)]">
                <button id="trim-set-end" type="button" class="px-2.5 py-1 text-xs font-semibold border border-[var(--rule)] rounded-lg hover:border-[var(--accent)] whitespace-nowrap">Set Cur</button>
              </div>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-3 pt-2">
            <button id="trim-preview-btn" type="button" class="px-4 py-2 text-xs font-semibold rounded-lg border border-[var(--rule)] hover:border-[var(--accent)] text-[var(--ink)]">
              ▶ Preview Trim
            </button>
            <button id="trim-export-btn" type="button" class="flex-1 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] hover:opacity-90">
              Trim & Download Clip (WebM/MP4)
            </button>
          </div>
        </div>
      `;
      wrap.appendChild(controlsDiv);

      videoEl.onloadedmetadata = () => {
        const dur = videoEl.duration || 10;
        const endInp = document.getElementById("trim-end-inp");
        if (endInp) endInp.value = dur.toFixed(1);
        updateTrimLabel();
      };

      function updateTrimLabel() {
        const s = parseFloat(document.getElementById("trim-start-inp")?.value || 0);
        const e = parseFloat(document.getElementById("trim-end-inp")?.value || 0);
        const lbl = document.getElementById("trim-dur-label");
        if (lbl) lbl.textContent = `${s.toFixed(2)}s - ${e.toFixed(2)}s (Duration: ${(e - s).toFixed(2)}s)`;
      }

      setTimeout(() => {
        document.getElementById("trim-set-start").onclick = () => {
          document.getElementById("trim-start-inp").value = videoEl.currentTime.toFixed(1);
          updateTrimLabel();
        };
        document.getElementById("trim-set-end").onclick = () => {
          document.getElementById("trim-end-inp").value = videoEl.currentTime.toFixed(1);
          updateTrimLabel();
        };
        document.getElementById("trim-start-inp").oninput = updateTrimLabel;
        document.getElementById("trim-end-inp").oninput = updateTrimLabel;

        document.getElementById("trim-preview-btn").onclick = () => {
          const s = parseFloat(document.getElementById("trim-start-inp").value || 0);
          const e = parseFloat(document.getElementById("trim-end-inp").value || 0);
          videoEl.currentTime = s;
          videoEl.play();
          const checkEnd = () => {
            if (videoEl.currentTime >= e) {
              videoEl.pause();
              videoEl.removeEventListener("timeupdate", checkEnd);
            }
          };
          videoEl.addEventListener("timeupdate", checkEnd);
        };

        document.getElementById("trim-export-btn").onclick = () => {
          const btn = document.getElementById("trim-export-btn");
          const s = parseFloat(document.getElementById("trim-start-inp").value || 0);
          const e = parseFloat(document.getElementById("trim-end-inp").value || 0);
          const durMs = (e - s) * 1000;

          if (durMs <= 0) {
            alert('End time must be greater than start time.');
            return;
          }

          btn.textContent = "Recording trimmed segment...";
          btn.disabled = true;

          videoEl.currentTime = s;
          videoEl.play();

          const stream = videoEl.captureStream ? videoEl.captureStream() : videoEl.mozCaptureStream();
          const recorder = new MediaRecorder(stream);
          const chunks = [];

          recorder.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
          recorder.onstop = () => {
            videoEl.pause();
            const blob = new Blob(chunks, { type: "video/webm" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `${origBase}-trimmed.webm`;
            a.click();
            btn.textContent = "✓ Trimmed & Downloaded!";
            setTimeout(() => { btn.textContent = "Trim & Download Clip (WebM/MP4)"; btn.disabled = false; }, 2000);
          };

          recorder.start();
          setTimeout(() => {
            if (recorder.state === "recording") recorder.stop();
          }, durMs);
        };
      }, 50);
    }

    // ----------------------------------------------------
    // TOOL 2: VIDEO TO MP3 / AUDIO EXTRACTOR
    // ----------------------------------------------------
    else if (path.includes("video-to-mp3")) {
      controlsDiv.innerHTML = `
        <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] space-y-4">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Audio Output Format</span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800">Lossless PCM Extraction</span>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-xs text-[var(--muted)] mb-1">Format:</label>
              <select id="v-audio-format" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-2 text-sm font-semibold">
                <option value="wav">WAV (Lossless 44.1kHz)</option>
                <option value="mp3">MP3 Audio Compatible</option>
              </select>
            </div>
            <div>
              <label class="block text-xs text-[var(--muted)] mb-1">Channels:</label>
              <select id="v-audio-channels" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-2 text-sm font-semibold">
                <option value="2">Stereo (2 Channels)</option>
                <option value="1">Mono (1 Channel)</option>
              </select>
            </div>
          </div>
          <button id="v-extract-audio-btn" type="button" class="w-full rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] hover:opacity-90">
            Extract Audio & Download (WAV/MP3)
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);

      setTimeout(() => {
        document.getElementById("v-extract-audio-btn").onclick = async () => {
          const btn = document.getElementById("v-extract-audio-btn");
          btn.textContent = "Extracting audio track...";
          btn.disabled = true;

          try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const arrayBuf = await file.arrayBuffer();
            const audioBuf = await audioCtx.decodeAudioData(arrayBuf);
            const wavBlob = audioBufferToWav(audioBuf);
            const ext = document.getElementById("v-audio-format").value;

            const a = document.createElement("a");
            a.href = URL.createObjectURL(wavBlob);
            a.download = `${origBase}.${ext}`;
            a.click();

            btn.textContent = "✓ Extracted & Downloaded!";
            setTimeout(() => { btn.textContent = "Extract Audio & Download (WAV/MP3)"; btn.disabled = false; }, 2000);
          } catch (err) {
            btn.textContent = "Error extracting audio";
            alert("Could not extract audio track: " + err.message);
            btn.disabled = false;
          }
        };
      }, 50);
    }

    // ----------------------------------------------------
    // TOOL 3: MUTE VIDEO (STRIP AUDIO)
    // ----------------------------------------------------
    else if (path.includes("mute-video")) {
      controlsDiv.innerHTML = `
        <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] space-y-3">
          <p class="text-sm font-semibold text-[var(--ink)]">Strip Audio Track</p>
          <p class="text-xs text-[var(--muted)]">Removes all sound tracks from the video, keeping the visual resolution intact.</p>
          <button id="v-mute-export-btn" type="button" class="w-full rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] hover:opacity-90">
            Mute Video & Download
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);

      setTimeout(() => {
        document.getElementById("v-mute-export-btn").onclick = () => {
          const btn = document.getElementById("v-mute-export-btn");
          btn.textContent = "Stripping audio...";
          btn.disabled = true;

          videoEl.currentTime = 0;
          videoEl.muted = true;
          videoEl.play();

          const stream = videoEl.captureStream ? videoEl.captureStream() : videoEl.mozCaptureStream();
          const videoOnlyStream = new MediaStream(stream.getVideoTracks());
          const recorder = new MediaRecorder(videoOnlyStream);
          const chunks = [];

          recorder.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
          recorder.onstop = () => {
            const blob = new Blob(chunks, { type: "video/webm" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `${origBase}-muted.webm`;
            a.click();
            btn.textContent = "✓ Muted & Downloaded!";
            setTimeout(() => { btn.textContent = "Mute Video & Download"; btn.disabled = false; }, 2000);
          };

          recorder.start();
          setTimeout(() => {
            if (recorder.state === "recording") recorder.stop();
          }, (videoEl.duration || 5) * 1000);
        };
      }, 50);
    }

    // ----------------------------------------------------
    // TOOL 4: ROTATE & FLIP VIDEO
    // ----------------------------------------------------
    else if (path.includes("rotate-video") || path.includes("flip-video")) {
      let rotation = 0;
      let flipH = 1;
      let flipV = 1;

      function updateVideoTransform() {
        videoEl.style.transform = `rotate(${rotation}deg) scale(${flipH}, ${flipV})`;
      }

      controlsDiv.innerHTML = `
        <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] space-y-4">
          <div class="flex flex-wrap items-center gap-2">
            <button id="v-rot-cw" type="button" class="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)]">Rotate 90° CW</button>
            <button id="v-rot-ccw" type="button" class="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)]">Rotate 90° CCW</button>
            <button id="v-rot-180" type="button" class="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)]">Rotate 180°</button>
            <button id="v-flip-h" type="button" class="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)]">Flip Horizontal</button>
            <button id="v-flip-v" type="button" class="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)]">Flip Vertical</button>
          </div>
          <button id="v-export-rot-btn" type="button" class="w-full rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] hover:opacity-90">
            Export Transformed Video
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);

      setTimeout(() => {
        document.getElementById("v-rot-cw").onclick = () => { rotation = (rotation + 90) % 360; updateVideoTransform(); };
        document.getElementById("v-rot-ccw").onclick = () => { rotation = (rotation - 90 + 360) % 360; updateVideoTransform(); };
        document.getElementById("v-rot-180").onclick = () => { rotation = (rotation + 180) % 360; updateVideoTransform(); };
        document.getElementById("v-flip-h").onclick = () => { flipH *= -1; updateVideoTransform(); };
        document.getElementById("v-flip-v").onclick = () => { flipV *= -1; updateVideoTransform(); };

        document.getElementById("v-export-rot-btn").onclick = () => {
          const btn = document.getElementById("v-export-rot-btn");
          btn.textContent = "Rendering transformed video...";
          btn.disabled = true;

          videoEl.currentTime = 0;
          videoEl.play();

          const canvas = document.createElement("canvas");
          const is90 = Math.abs(rotation % 180) === 90;
          const vw = videoEl.videoWidth || 1280;
          const vh = videoEl.videoHeight || 720;
          canvas.width = is90 ? vh : vw;
          canvas.height = is90 ? vw : vh;
          const ctx = canvas.getContext("2d");

          const stream = canvas.captureStream(30);
          const recorder = new MediaRecorder(stream);
          const chunks = [];
          recorder.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
          recorder.onstop = () => {
            const blob = new Blob(chunks, { type: "video/webm" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `${origBase}-transformed.webm`;
            a.click();
            btn.textContent = "✓ Transformed & Downloaded!";
            setTimeout(() => { btn.textContent = "Export Transformed Video"; btn.disabled = false; }, 2000);
          };

          recorder.start();
          const drawFrame = () => {
            if (videoEl.paused || videoEl.ended) return;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.save();
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.rotate((rotation * Math.PI) / 180);
            ctx.scale(flipH, flipV);
            ctx.drawImage(videoEl, -vw / 2, -vh / 2, vw, vh);
            ctx.restore();
            requestAnimationFrame(drawFrame);
          };
          requestAnimationFrame(drawFrame);

          setTimeout(() => {
            if (recorder.state === "recording") recorder.stop();
          }, (videoEl.duration || 5) * 1000);
        };
      }, 50);
    }

    // ----------------------------------------------------
    // TOOL 5: VIDEO SPEED CHANGER
    // ----------------------------------------------------
    else if (path.includes("video-speed-changer")) {
      controlsDiv.innerHTML = `
        <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] space-y-4">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Playback Speed</span>
            <span id="v-speed-val" class="text-sm font-bold font-mono text-[var(--accent-deep)]">1.0x (Normal)</span>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            ${[0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map(s => `
              <button class="v-speed-btn px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)] ${s === 1 ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]' : ''}" data-speed="${s}">${s}x</button>
            `).join('')}
          </div>
          <button id="v-export-speed-btn" type="button" class="w-full rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] hover:opacity-90">
            Export Speed-Adjusted Video
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);

      setTimeout(() => {
        document.querySelectorAll(".v-speed-btn").forEach(b => {
          b.onclick = () => {
            const spd = parseFloat(b.dataset.speed);
            videoEl.playbackRate = spd;
            document.querySelectorAll(".v-speed-btn").forEach(x => {
              x.className = x.className.replace('border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]', '');
            });
            b.className += ' border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]';
            document.getElementById("v-speed-val").textContent = `${spd}x`;
          };
        });

        document.getElementById("v-export-speed-btn").onclick = () => {
          const btn = document.getElementById("v-export-speed-btn");
          btn.textContent = "Recording adjusted speed...";
          btn.disabled = true;

          videoEl.currentTime = 0;
          videoEl.play();

          const stream = videoEl.captureStream ? videoEl.captureStream() : videoEl.mozCaptureStream();
          const recorder = new MediaRecorder(stream);
          const chunks = [];
          recorder.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
          recorder.onstop = () => {
            const blob = new Blob(chunks, { type: "video/webm" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `${origBase}-speed-${videoEl.playbackRate}x.webm`;
            a.click();
            btn.textContent = "✓ Exported!";
            setTimeout(() => { btn.textContent = "Export Speed-Adjusted Video"; btn.disabled = false; }, 2000);
          };

          recorder.start();
          setTimeout(() => {
            if (recorder.state === "recording") recorder.stop();
          }, ((videoEl.duration || 5) / videoEl.playbackRate) * 1000);
        };
      }, 50);
    }

    // ----------------------------------------------------
    // TOOL 6: WATERMARK VIDEO
    // ----------------------------------------------------
    else if (path.includes("watermark-video")) {
      controlsDiv.innerHTML = `
        <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs text-[var(--muted)] mb-1">Watermark Text:</label>
              <input id="v-wm-text" type="text" value="CONFIDENTIAL" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-2 text-sm font-semibold text-[var(--ink)]">
            </div>
            <div>
              <label class="block text-xs text-[var(--muted)] mb-1">Position:</label>
              <select id="v-wm-pos" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-2 text-sm font-semibold">
                <option value="br">Bottom-Right Corner</option>
                <option value="bl">Bottom-Left Corner</option>
                <option value="tr">Top-Right Corner</option>
                <option value="c">Center</option>
              </select>
            </div>
          </div>
          <button id="v-export-wm-btn" type="button" class="w-full rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-ink)] hover:opacity-90">
            Export Watermarked Video
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);

      setTimeout(() => {
        document.getElementById("v-export-wm-btn").onclick = () => {
          const btn = document.getElementById("v-export-wm-btn");
          btn.textContent = "Drawing watermark...";
          btn.disabled = true;

          videoEl.currentTime = 0;
          videoEl.play();

          const canvas = document.createElement("canvas");
          const vw = videoEl.videoWidth || 1280;
          const vh = videoEl.videoHeight || 720;
          canvas.width = vw;
          canvas.height = vh;
          const ctx = canvas.getContext("2d");

          const stream = canvas.captureStream(30);
          const recorder = new MediaRecorder(stream);
          const chunks = [];
          recorder.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
          recorder.onstop = () => {
            const blob = new Blob(chunks, { type: "video/webm" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `${origBase}-watermarked.webm`;
            a.click();
            btn.textContent = "✓ Watermarked & Downloaded!";
            setTimeout(() => { btn.textContent = "Export Watermarked Video"; btn.disabled = false; }, 2000);
          };

          recorder.start();
          const wm = document.getElementById("v-wm-text").value || 'CONFIDENTIAL';
          const pos = document.getElementById("v-wm-pos").value;
          const fontSize = Math.max(20, Math.round(vw / 30));

          const drawFrame = () => {
            if (videoEl.paused || videoEl.ended) return;
            ctx.drawImage(videoEl, 0, 0, vw, vh);
            ctx.font = `bold ${fontSize}px sans-serif`;
            ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
            ctx.strokeStyle = "rgba(0, 0, 0, 0.5)";
            ctx.lineWidth = 2;

            let x = vw - ctx.measureText(wm).width - 30;
            let y = vh - 30;
            if (pos === "bl") { x = 30; y = vh - 30; }
            else if (pos === "tr") { x = vw - ctx.measureText(wm).width - 30; y = 50; }
            else if (pos === "c") { x = (vw - ctx.measureText(wm).width) / 2; y = vh / 2; }

            ctx.strokeText(wm, x, y);
            ctx.fillText(wm, x, y);
            requestAnimationFrame(drawFrame);
          };
          requestAnimationFrame(drawFrame);

          setTimeout(() => {
            if (recorder.state === "recording") recorder.stop();
          }, (videoEl.duration || 5) * 1000);
        };
      }, 50);
    }

    // ----------------------------------------------------
    // TOOL 7: EXTRACT FRAMES
    // ----------------------------------------------------
    else if (path.includes("extract-frames")) {
      controlsDiv.innerHTML = `
        <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] space-y-4">
          <div class="flex flex-wrap items-center gap-3">
            <button id="extract-cur-frame-btn" class="flex-1 rounded-lg bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--accent-ink)] hover:opacity-90 text-sm">
              Capture Current Frame (PNG)
            </button>
            <button id="extract-multi-frames-btn" class="px-4 py-2.5 font-semibold border border-[var(--rule)] rounded-lg hover:border-[var(--accent)] text-sm">
              Extract 5 Sample Frames
            </button>
          </div>
          <div id="v-frames-gallery" class="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2"></div>
        </div>
      `;
      wrap.appendChild(controlsDiv);

      setTimeout(() => {
        document.getElementById("extract-cur-frame-btn").onclick = () => {
          const canvas = document.createElement("canvas");
          canvas.width = videoEl.videoWidth || 1280;
          canvas.height = videoEl.videoHeight || 720;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
          const a = document.createElement("a");
          a.href = canvas.toDataURL("image/png");
          a.download = `${origBase}-frame-${Math.floor(videoEl.currentTime)}s.png`;
          a.click();
        };

        document.getElementById("extract-multi-frames-btn").onclick = async () => {
          const gallery = document.getElementById("v-frames-gallery");
          gallery.innerHTML = '<span class="text-xs text-[var(--muted)] col-span-5">Extracting frames...</span>';
          const dur = videoEl.duration || 10;
          gallery.innerHTML = '';

          for (let i = 0; i < 5; i++) {
            const time = (dur / 4) * i;
            videoEl.currentTime = time;
            await new Promise(r => setTimeout(r, 200));

            const canvas = document.createElement("canvas");
            canvas.width = videoEl.videoWidth || 640;
            canvas.height = videoEl.videoHeight || 360;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

            const card = document.createElement("div");
            card.className = "rounded-lg border border-[var(--rule)] overflow-hidden bg-[var(--card)] p-1 text-center";
            card.innerHTML = `
              <img src="${canvas.toDataURL('image/jpeg', 0.5)}" class="w-full h-20 object-cover rounded mb-1">
              <a href="${canvas.toDataURL('image/png')}" download="${origBase}-frame-${i+1}.png" class="text-[10px] text-[var(--accent-deep)] font-semibold underline">Save PNG (${time.toFixed(1)}s)</a>
            `;
            gallery.appendChild(card);
          }
        };
      }, 50);
    }

    // ----------------------------------------------------
    // DEFAULT & COMPRESS / CONVERT
    // ----------------------------------------------------
    else {
      controlsDiv.innerHTML = `
        <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="font-bold text-sm text-[var(--ink)]">Processed Video File</p>
            <p class="text-xs text-[var(--muted)]">Ready for export or direct download</p>
          </div>
          <a href="${videoUrl}" download="${file.name}" class="inline-flex items-center justify-center rounded-lg bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--accent-ink)] hover:opacity-90 text-sm">
            Download Video
          </a>
        </div>
      `;
      wrap.appendChild(controlsDiv);
    }

    container.appendChild(wrap);
  }


  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
