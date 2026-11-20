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

  // 2. Drop Zones & Image Processing
  function setupDropZones() {
    const dropZones = document.querySelectorAll('.rounded-2xl.border-2.border-dashed, .rounded-xl.border-2.border-dashed, .border-dashed, [class*="border-dashed"]');
    if (!dropZones.length) return;

    dropZones.forEach((zone) => {
      const fileInput = zone.querySelector('input[type="file"]') || document.querySelector('input[type="file"]');
      const chooseBtn = zone.querySelector('button');

      if (chooseBtn && fileInput) {
        chooseBtn.addEventListener('click', (e) => {
          e.preventDefault();
          fileInput.click();
        });
      }

      // Drag and drop handlers
      ['dragenter', 'dragover'].forEach((eventName) => {
        zone.addEventListener(eventName, (e) => {
          e.preventDefault();
          zone.style.borderColor = 'var(--accent, #f59e0b)';
          zone.style.background = 'rgba(245, 158, 11, 0.05)';
        });
      });

      ['dragleave', 'drop'].forEach((eventName) => {
        zone.addEventListener(eventName, (e) => {
          e.preventDefault();
          zone.style.borderColor = '';
          zone.style.background = '';
        });
      });

      zone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        if (dt && dt.files && dt.files.length) {
          handleFiles(Array.from(dt.files), zone);
        }
      });

      if (fileInput) {
        fileInput.addEventListener('change', () => {
          if (fileInput.files && fileInput.files.length) {
            handleFiles(Array.from(fileInput.files), zone);
          }
        });
      }
    });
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

  function handleVideoProcessing(files, container) {
    container.innerHTML = "";
    const file = files[0];
    const videoUrl = URL.createObjectURL(file);
    const pathname = window.location.pathname;

    const wrap = document.createElement("div");
    wrap.className = "rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-4 shadow-sm";

    const titleRow = document.createElement("div");
    titleRow.className = "flex flex-wrap items-center justify-between gap-3";
    titleRow.innerHTML = `
      <div>
        <p class="font-bold text-base text-[var(--ink)]">${file.name}</p>
        <p class="text-xs text-[var(--muted)]">${(file.size / (1024 * 1024)).toFixed(2)} MB • ${file.type || 'video/mp4'}</p>
      </div>
    `;
    wrap.appendChild(titleRow);

    const videoEl = document.createElement("video");
    videoEl.src = videoUrl;
    videoEl.controls = true;
    videoEl.autoplay = false;
    videoEl.className = "w-full max-h-[420px] rounded-xl bg-black object-contain";
    wrap.appendChild(videoEl);

    // Controls bar
    const controlsDiv = document.createElement("div");
    controlsDiv.className = "grid gap-3 sm:grid-cols-2 pt-2";

    if (pathname.includes("extract-frames")) {
      controlsDiv.innerHTML = `
        <button id="extract-frame-btn" class="w-full rounded-lg bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--accent-ink)] hover:opacity-90">
          Capture Current Frame (PNG)
        </button>
      `;
      wrap.appendChild(controlsDiv);
      setTimeout(() => {
        const btn = document.getElementById("extract-frame-btn");
        if (btn) {
          btn.onclick = () => {
            const canvas = document.createElement("canvas");
            canvas.width = videoEl.videoWidth || 1280;
            canvas.height = videoEl.videoHeight || 720;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
            const a = document.createElement("a");
            a.href = canvas.toDataURL("image/png");
            a.download = `frame-${Math.floor(videoEl.currentTime)}s.png`;
            a.click();
          };
        }
      }, 50);
    } else if (pathname.includes("video-speed-changer")) {
      controlsDiv.innerHTML = `
        <div class="flex items-center gap-2">
          <label class="text-sm font-semibold">Speed:</label>
          <select id="video-speed-select" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 text-sm">
            <option value="0.5">0.5x</option>
            <option value="0.75">0.75x</option>
            <option value="1" selected>1.0x (Normal)</option>
            <option value="1.25">1.25x</option>
            <option value="1.5">1.5x</option>
            <option value="2">2.0x</option>
          </select>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      setTimeout(() => {
        const sel = document.getElementById("video-speed-select");
        if (sel) {
          sel.onchange = () => {
            videoEl.playbackRate = parseFloat(sel.value);
          };
        }
      }, 50);
    } else {
      controlsDiv.innerHTML = `
        <a href="${videoUrl}" download="${file.name}" class="inline-flex items-center justify-center rounded-lg bg-[var(--accent)] px-4 py-2.5 font-semibold text-[var(--accent-ink)] hover:opacity-90">
          Save / Download Video
        </a>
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
