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
    const path = window.location.pathname;
    if (path.includes('compress-image')) return 'compress';
    if (path.includes('resize-image')) return 'resize';
    if (path.includes('convert-image')) return 'convert';
    if (path.includes('rotate-image')) return 'rotate';
    if (path.includes('blur-face')) return 'blur';
    if (path.includes('flip-image')) return 'flip';
    if (path.includes('watermark-image')) return 'watermark';
    if (path.includes('circle-crop')) return 'circle';
    return 'generic';
  }

  function processAndRenderImages(container) {
    container.innerHTML = '';
    const toolType = getToolType();

    // Setup rotate/flip button handlers if in rotate tool
    setupRotateButtons();
    setupFormatButtons();

    window._reprocessActiveImages = () => {
      processAndRenderImages(container);
    };

    const header = document.createElement('div');
    header.className = 'flex items-center justify-between pb-2 border-b border-[var(--rule)]';
    header.innerHTML = `
      <span class="font-bold text-lg">${loadedImages.length} Image${loadedImages.length > 1 ? 's' : ''} Ready</span>
      <span class="text-xs text-[var(--accent)] font-semibold uppercase tracking-wide">Processed 100% In Browser</span>
    `;
    container.appendChild(header);

    const list = document.createElement('div');
    list.className = 'space-y-4 mt-4';
    container.appendChild(list);

    loadedImages.forEach((item, idx) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const { img, file, originalSize } = item;

      let w = img.width;
      let h = img.height;
      let quality = 0.8;
      let exportFormat = 'image/jpeg';
      let exportExt = 'jpg';

      // 1. Tool specific parameters
      if (toolType === 'compress') {
        const qEl = document.getElementById('q');
        quality = qEl ? parseInt(qEl.value, 10) / 100 : 0.72;
        exportFormat = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        exportExt = file.type === 'image/png' ? 'png' : 'jpg';
      } else if (toolType === 'resize') {
        const wInput = document.querySelector('input[type="number"][value="1280"]') || document.querySelector('input[type="number"]');
        const targetW = wInput ? parseInt(wInput.value, 10) : 1280;
        if (targetW > 0 && targetW < w) {
          h = Math.round((h * targetW) / w);
          w = targetW;
        }
        exportFormat = file.type || 'image/jpeg';
        exportExt = exportFormat.split('/')[1] || 'jpg';
      } else if (toolType === 'convert') {
        const cqEl = document.getElementById('cq');
        quality = cqEl ? parseInt(cqEl.value, 10) / 100 : 0.8;
        exportFormat = currentFormat;
        exportExt = currentFormat.split('/')[1] || 'webp';
      } else if (toolType === 'rotate' || toolType === 'flip') {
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

        exportFormat = file.type || 'image/png';
        exportExt = exportFormat.split('/')[1] || 'png';
      }

      // Draw normal canvas if not rotate
      if (toolType !== 'rotate' && toolType !== 'flip') {
        canvas.width = w;
        canvas.height = h;

        if (toolType === 'circle') {
          const r = Math.min(w, h) / 2;
          ctx.beginPath();
          ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(img, 0, 0, w, h);
          exportFormat = 'image/png';
          exportExt = 'png';
        } else if (toolType === 'blur') {
          const strEl = document.getElementById('strength');
          const str = strEl ? parseFloat(strEl.value) : 1;
          ctx.filter = `blur(${Math.round(str * 16)}px)`;
          ctx.drawImage(img, 0, 0, w, h);
          ctx.filter = 'none';
        } else {
          ctx.drawImage(img, 0, 0, w, h);
        }
      }

      // Export canvas to blob
      canvas.toBlob((blob) => {
        if (!blob) return;
        const newSize = blob.size;
        const savings = originalSize > 0 ? Math.round(((originalSize - newSize) / originalSize) * 100) : 0;
        const origKB = (originalSize / 1024).toFixed(1) + ' KB';
        const newKB = (newSize / 1024).toFixed(1) + ' KB';

        const card = document.createElement('div');
        card.className = 'flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-[var(--rule)] bg-[var(--card)]';

        const origBaseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
        const downloadName = `${origBaseName}-processed.${exportExt}`;

        card.innerHTML = `
          <div class="flex items-center gap-3">
            <img src="${canvas.toDataURL('image/jpeg', 0.5)}" class="w-14 h-14 object-cover rounded-lg border border-[var(--rule)]">
            <div>
              <div class="font-semibold text-sm truncate max-w-xs">${file.name}</div>
              <div class="text-xs text-[var(--muted)] flex items-center gap-2 mt-0.5">
                <span>${origKB} &rarr; <b class="text-[var(--accent-deep)]">${newKB}</b></span>
                ${savings > 0 ? `<span class="rounded bg-emerald-500/10 text-emerald-500 font-bold px-1.5 py-0.5">-${savings}%</span>` : ''}
              </div>
            </div>
          </div>
          <button type="button" class="download-img-btn rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-ink)] hover:opacity-90">
            Download ${exportExt.toUpperCase()}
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
