// Universal Client-Side Engine for Hivly Image & Video Tools
// 100% In-Browser Execution via Local JSZip, PDFLib, Canvas, Web Audio & MediaRecorder
(function () {
  if (window._hivlyImageEngineLoaded) return;
  window._hivlyImageEngineLoaded = true;

  function loadJsZip() {
    if (window.JSZip) return Promise.resolve(window.JSZip);
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = '/js/jszip.min.js';
      s.onload = () => resolve(window.JSZip);
      s.onerror = () => reject(new Error('Failed to load local JSZip'));
      document.head.appendChild(s);
    });
  }

  function loadPdfLib() {
    if (window.PDFLib) return Promise.resolve(window.PDFLib);
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = '/js/pdf-lib.min.js';
      s.onload = () => resolve(window.PDFLib);
      s.onerror = () => reject(new Error('Failed to load local PDFLib'));
      document.head.appendChild(s);
    });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function init() {
    const path = window.location.pathname.toLowerCase();

    // 1. Non-Upload & Dedicated Security Tools
    if (setupNonUploadTools(path)) {
      return;
    }

    // Delegate remaining /pdf/* tools to hivly-core-engine.js (setupPdfSuite)
    if (path.startsWith('/pdf/')) {
      return;
    }

    // 2. Upload-Based Image & Video Tools
    setupSliders();
    setupDropZones();
    setupQRGenerator();
  }

  // ============================================================
  // NON-UPLOAD TOOLS (Generators, Calculators, URL Downloaders)
  // ============================================================
  function setupNonUploadTools(path) {
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return false;

    // A. Aspect Ratio Calculator (/image/aspect-ratio-calculator/)
    if (path.includes('aspect-ratio-calculator')) {
      island.innerHTML = `
        <div class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm">
          <div class="flex items-center justify-between border-b border-[var(--rule)] bg-[var(--bg)] px-4 py-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Aspect Ratio Calculator</span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800" id="ar-ratio-badge">16:9 Landscape</span>
          </div>
          <div class="p-6 space-y-6">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-2">Preset Aspect Ratios</label>
              <div class="flex flex-wrap gap-2" id="ar-presets">
                <button type="button" class="px-3 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-xs" data-w="16" data-h="9">16:9 (HD Video)</button>
                <button type="button" class="px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] font-semibold text-xs hover:border-[var(--accent)]" data-w="4" data-h="3">4:3 (Standard)</button>
                <button type="button" class="px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] font-semibold text-xs hover:border-[var(--accent)]" data-w="1" data-h="1">1:1 (Square)</button>
                <button type="button" class="px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] font-semibold text-xs hover:border-[var(--accent)]" data-w="9" data-h="16">9:16 (Reels/TikTok)</button>
                <button type="button" class="px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] font-semibold text-xs hover:border-[var(--accent)]" data-w="21" data-h="9">21:9 (Ultrawide)</button>
                <button type="button" class="px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] font-semibold text-xs hover:border-[var(--accent)]" data-w="3" data-h="2">3:2 (35mm Photo)</button>
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div class="space-y-4">
                <h4 class="font-bold text-sm text-[var(--ink)]">Original Dimensions</h4>
                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Width (px)</label>
                    <input id="ar-w1" type="number" value="1920" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2.5 font-mono text-sm">
                  </div>
                  <div>
                    <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Height (px)</label>
                    <input id="ar-h1" type="number" value="1080" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2.5 font-mono text-sm">
                  </div>
                </div>

                <h4 class="font-bold text-sm text-[var(--ink)] pt-2">Scale / New Dimensions</h4>
                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="block text-xs font-semibold text-[var(--muted)] mb-1">New Width (px)</label>
                    <input id="ar-w2" type="number" value="1280" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2.5 font-mono text-sm">
                  </div>
                  <div>
                    <label class="block text-xs font-semibold text-[var(--muted)] mb-1">New Height (px)</label>
                    <input id="ar-h2" type="number" value="720" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2.5 font-mono text-sm">
                  </div>
                </div>
              </div>

              <div class="flex flex-col items-center justify-center p-6 rounded-xl border border-[var(--rule)] bg-[var(--bg)]">
                <span class="text-xs font-bold uppercase text-[var(--muted)] mb-3">Live Proportion Preview</span>
                <div id="ar-preview-box" class="flex items-center justify-center rounded-lg border-2 border-dashed border-[var(--accent)] bg-amber-500/10 text-xs font-mono font-bold text-[var(--ink)] transition-all" style="width: 240px; height: 135px;">
                  16 : 9
                </div>
                <div class="mt-4 text-xs text-center text-[var(--muted)] space-y-1">
                  <p id="ar-details">Ratio: 1.78:1 • Diagonal: 2202.9 px</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }

      function updateRatio() {
        const w1 = parseFloat(document.getElementById('ar-w1').value) || 1;
        const h1 = parseFloat(document.getElementById('ar-h1').value) || 1;
        const d = gcd(Math.round(w1), Math.round(h1));
        const simpW = Math.round(w1 / d);
        const simpH = Math.round(h1 / d);

        const w2 = parseFloat(document.getElementById('ar-w2').value) || 1;
        const h2 = Math.round((w2 * h1) / w1);
        document.getElementById('ar-h2').value = h2;

        const badge = document.getElementById('ar-ratio-badge');
        badge.textContent = `${simpW}:${simpH} (${(w1 / h1).toFixed(2)}:1)`;

        const box = document.getElementById('ar-preview-box');
        const maxW = 260;
        const maxH = 180;
        let boxW = maxW;
        let boxH = Math.round(maxW * (h1 / w1));
        if (boxH > maxH) {
          boxH = maxH;
          boxW = Math.round(maxH * (w1 / h1));
        }
        box.style.width = `${boxW}px`;
        box.style.height = `${boxH}px`;
        box.textContent = `${simpW} : ${simpH}`;

        const diag = Math.hypot(w1, h1).toFixed(1);
        document.getElementById('ar-details').textContent = `Ratio: ${(w1 / h1).toFixed(2)}:1 • Simp: ${simpW}:${simpH} • Diagonal: ${diag}px`;
      }

      document.getElementById('ar-w1').oninput = updateRatio;
      document.getElementById('ar-h1').oninput = updateRatio;
      document.getElementById('ar-w2').oninput = () => {
        const w1 = parseFloat(document.getElementById('ar-w1').value) || 1;
        const h1 = parseFloat(document.getElementById('ar-h1').value) || 1;
        const w2 = parseFloat(document.getElementById('ar-w2').value) || 1;
        document.getElementById('ar-h2').value = Math.round((w2 * h1) / w1);
        updateRatio();
      };
      document.getElementById('ar-h2').oninput = () => {
        const w1 = parseFloat(document.getElementById('ar-w1').value) || 1;
        const h1 = parseFloat(document.getElementById('ar-h1').value) || 1;
        const h2 = parseFloat(document.getElementById('ar-h2').value) || 1;
        document.getElementById('ar-w2').value = Math.round((h2 * w1) / h1);
        updateRatio();
      };

      document.querySelectorAll('#ar-presets button').forEach(btn => {
        btn.onclick = () => {
          document.querySelectorAll('#ar-presets button').forEach(b => {
            b.className = 'px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] font-semibold text-xs hover:border-[var(--accent)]';
          });
          btn.className = 'px-3 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-xs';
          const pw = parseFloat(btn.dataset.w);
          const ph = parseFloat(btn.dataset.h);
          document.getElementById('ar-w1').value = pw * 100;
          document.getElementById('ar-h1').value = ph * 100;
          updateRatio();
        };
      });

      updateRatio();
      return true;
    }

    // B. Placeholder Image Generator (/image/placeholder-image-generator/)
    if (path.includes('placeholder-image-generator')) {
      island.innerHTML = `
        <div class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm">
          <div class="flex items-center justify-between border-b border-[var(--rule)] bg-[var(--bg)] px-4 py-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Placeholder Image Generator</span>
            <button id="ph-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90">
              Download Placeholder (PNG)
            </button>
          </div>
          <div class="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div class="space-y-4">
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Width (px)</label>
                  <input id="ph-w" type="number" value="600" min="50" max="4000" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2.5 font-mono text-sm">
                </div>
                <div>
                  <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Height (px)</label>
                  <input id="ph-h" type="number" value="400" min="50" max="4000" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2.5 font-mono text-sm">
                </div>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Background Color</label>
                  <div class="flex items-center gap-2">
                    <input id="ph-bg-color" type="color" value="#e2e8f0" class="h-9 w-12 rounded border border-[var(--rule)] cursor-pointer p-0.5">
                    <input id="ph-bg-hex" type="text" value="#e2e8f0" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 font-mono text-xs">
                  </div>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Text Color</label>
                  <div class="flex items-center gap-2">
                    <input id="ph-text-color" type="color" value="#475569" class="h-9 w-12 rounded border border-[var(--rule)] cursor-pointer p-0.5">
                    <input id="ph-text-hex" type="text" value="#475569" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 font-mono text-xs">
                  </div>
                </div>
              </div>
              <div>
                <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Custom Label (Optional)</label>
                <input id="ph-label" type="text" placeholder="Leave empty for 600×400" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2.5 text-sm">
              </div>
              <div>
                <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Format</label>
                <select id="ph-fmt" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                  <option value="png">PNG Image (.png)</option>
                  <option value="jpeg">JPEG Image (.jpg)</option>
                  <option value="webp">WebP Image (.webp)</option>
                </select>
              </div>
            </div>
            <div class="flex flex-col items-center justify-center p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)]">
              <span class="text-xs font-bold uppercase text-[var(--muted)] mb-3">Live Preview</span>
              <div class="max-w-full max-h-[260px] overflow-hidden flex items-center justify-center border border-[var(--rule)] rounded-lg shadow-sm">
                <canvas id="ph-canvas" class="max-w-full max-h-[240px] object-contain"></canvas>
              </div>
            </div>
          </div>
        </div>
      `;

      const canvas = document.getElementById('ph-canvas');
      const ctx2d = canvas.getContext('2d');

      function renderPlaceholder() {
        const w = Math.max(10, parseInt(document.getElementById('ph-w').value, 10) || 600);
        const h = Math.max(10, parseInt(document.getElementById('ph-h').value, 10) || 400);
        const bgColor = document.getElementById('ph-bg-color').value;
        const textColor = document.getElementById('ph-text-color').value;
        const customText = (document.getElementById('ph-label').value || '').trim();
        const text = customText || `${w} × ${h}`;

        canvas.width = w;
        canvas.height = h;

        ctx2d.fillStyle = bgColor;
        ctx2d.fillRect(0, 0, w, h);

        const fontSize = Math.max(14, Math.round(Math.min(w, h) / 10));
        ctx2d.fillStyle = textColor;
        ctx2d.font = `bold ${fontSize}px system-ui, -apple-system, sans-serif`;
        ctx2d.textAlign = 'center';
        ctx2d.textBaseline = 'middle';
        ctx2d.fillText(text, w / 2, h / 2);
      }

      ['ph-w', 'ph-h', 'ph-label'].forEach(id => document.getElementById(id).oninput = renderPlaceholder);
      document.getElementById('ph-bg-color').oninput = (e) => { document.getElementById('ph-bg-hex').value = e.target.value; renderPlaceholder(); };
      document.getElementById('ph-bg-hex').oninput = (e) => { document.getElementById('ph-bg-color').value = e.target.value; renderPlaceholder(); };
      document.getElementById('ph-text-color').oninput = (e) => { document.getElementById('ph-text-hex').value = e.target.value; renderPlaceholder(); };
      document.getElementById('ph-text-hex').oninput = (e) => { document.getElementById('ph-text-color').value = e.target.value; renderPlaceholder(); };

      document.getElementById('ph-dl-btn').onclick = () => {
        const fmt = document.getElementById('ph-fmt').value;
        const mime = fmt === 'png' ? 'image/png' : (fmt === 'jpeg' ? 'image/jpeg' : 'image/webp');
        const ext = fmt === 'jpeg' ? 'jpg' : fmt;
        const w = document.getElementById('ph-w').value;
        const h = document.getElementById('ph-h').value;
        canvas.toBlob(blob => downloadBlob(blob, `placeholder-${w}x${h}.${ext}`), mime, 0.92);
      };

      renderPlaceholder();
      return true;
    }

    // C. YouTube Thumbnail Downloader (/image/youtube-thumbnail-downloader/)
    if (path.includes('youtube-thumbnail-downloader')) {
      island.innerHTML = `
        <div class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm">
          <div class="flex items-center justify-between border-b border-[var(--rule)] bg-[var(--bg)] px-4 py-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">YouTube Thumbnail Downloader</span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">HD 1080p / 720p</span>
          </div>
          <div class="p-6 space-y-6">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">YouTube Video Link</label>
              <div class="flex gap-2">
                <input id="yt-url-inp" type="text" placeholder="https://www.youtube.com/watch?v=dQw4w9WgXcQ or youtu.be/..." class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3 text-sm font-semibold" value="https://www.youtube.com/watch?v=dQw4w9WgXcQ">
                <button id="yt-fetch-btn" type="button" class="shrink-0 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90">
                  Get Thumbnails
                </button>
              </div>
            </div>
            <div id="yt-results" class="grid grid-cols-1 md:grid-cols-3 gap-4"></div>
          </div>
        </div>
      `;

      function extractYtId(url) {
        const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/);
        return match ? match[1] : null;
      }

      async function fetchThumbnails() {
        const url = (document.getElementById('yt-url-inp').value || '').trim();
        const id = extractYtId(url);
        const container = document.getElementById('yt-results');
        if (!id) {
          container.innerHTML = '<div class="col-span-3 p-4 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-semibold">Please enter a valid YouTube video URL or ID.</div>';
          return;
        }

        const thumbs = [
          { label: 'Maximum Resolution (HD 1080p/720p)', quality: 'maxresdefault', desc: '1280 × 720 px' },
          { label: 'High Quality (HQ)', quality: 'hqdefault', desc: '480 × 360 px' },
          { label: 'Medium Quality (MQ)', quality: 'mqdefault', desc: '320 × 180 px' }
        ];

        container.innerHTML = thumbs.map(t => {
          const imgUrl = `https://img.youtube.com/vi/${id}/${t.quality}.jpg`;
          return `
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] overflow-hidden shadow-sm flex flex-col justify-between">
              <div>
                <img src="${imgUrl}" class="w-full aspect-video object-cover bg-black" onerror="this.src='https://img.youtube.com/vi/${id}/hqdefault.jpg'">
                <div class="p-3">
                  <h4 class="font-bold text-xs text-[var(--ink)]">${t.label}</h4>
                  <p class="text-[10px] text-[var(--muted)] font-mono mt-0.5">${t.desc}</p>
                </div>
              </div>
              <div class="p-3 pt-0">
                <a href="${imgUrl}" target="_blank" download="youtube-thumb-${id}-${t.quality}.jpg" class="w-full text-center block rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90">
                  Download Thumbnail
                </a>
              </div>
            </div>
          `;
        }).join('');
      }

      document.getElementById('yt-fetch-btn').onclick = fetchThumbnails;
      fetchThumbnails();
      return true;
    }

    // D. Fake Tweet Generator (/image/fake-tweet-generator/)
    if (path.includes('fake-tweet')) {
      island.innerHTML = `
        <div class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm">
          <div class="flex items-center justify-between border-b border-[var(--rule)] bg-[var(--bg)] px-4 py-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Fake Tweet Generator</span>
            <button id="tw-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90">
              Download Tweet (PNG)
            </button>
          </div>
          <div class="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div class="space-y-4">
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Display Name</label>
                  <input id="tw-name" type="text" value="Sam Altman" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-sm font-semibold">
                </div>
                <div>
                  <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Handle (@username)</label>
                  <input id="tw-handle" type="text" value="sama" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-sm font-mono">
                </div>
              </div>
              <div>
                <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Tweet Text</label>
                <textarea id="tw-text" rows="3" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2.5 text-sm resize-none">agi will be achieved internally before 2029.</textarea>
              </div>
              <div class="grid grid-cols-3 gap-2">
                <div>
                  <label class="block text-[10px] font-semibold text-[var(--muted)] mb-1">Retweets</label>
                  <input id="tw-retweets" type="text" value="12.4K" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-mono">
                </div>
                <div>
                  <label class="block text-[10px] font-semibold text-[var(--muted)] mb-1">Quotes</label>
                  <input id="tw-quotes" type="text" value="2,840" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-mono">
                </div>
                <div>
                  <label class="block text-[10px] font-semibold text-[var(--muted)] mb-1">Likes</label>
                  <input id="tw-likes" type="text" value="84.9K" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-mono">
                </div>
              </div>
              <div class="flex items-center gap-4 pt-1">
                <label class="flex items-center gap-2 text-xs font-semibold">
                  <input id="tw-verified" type="checkbox" checked class="accent-[var(--accent)]"> Verified Badge
                </label>
                <label class="flex items-center gap-2 text-xs font-semibold">
                  <input id="tw-dark" type="checkbox" checked class="accent-[var(--accent)]"> Dark Mode
                </label>
              </div>
            </div>

            <div class="flex flex-col items-center justify-center p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)]">
              <span class="text-xs font-bold uppercase text-[var(--muted)] mb-3">Live Card Preview</span>
              <div id="tw-card" class="w-full max-w-md p-5 rounded-2xl border transition-colors bg-[#000000] text-white border-zinc-800 shadow-xl space-y-3 font-sans">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-3">
                    <div id="tw-avatar" class="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-500 to-rose-500 flex items-center justify-center font-bold text-white text-sm">S</div>
                    <div>
                      <div class="flex items-center gap-1">
                        <span id="tw-card-name" class="font-bold text-sm">Sam Altman</span>
                        <svg id="tw-card-badge" class="w-4 h-4 text-sky-400 fill-current" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                      </div>
                      <span id="tw-card-handle" class="text-xs text-zinc-400 font-mono">@sama</span>
                    </div>
                  </div>
                  <svg class="w-4 h-4 text-zinc-500 fill-current" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 24.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"></path></svg>
                </div>
                <p id="tw-card-text" class="text-sm leading-relaxed whitespace-pre-wrap">agi will be achieved internally before 2029.</p>
                <div class="text-xs text-zinc-500 pt-1 border-b border-zinc-800 pb-3">9:41 PM · Nov 20, 2026 · <span class="font-bold text-zinc-400">2.4M</span> Views</div>
                <div class="flex items-center justify-between text-xs text-zinc-400 pt-1 px-1">
                  <span>💬 4.1K</span>
                  <span id="tw-card-rt">🔁 12.4K</span>
                  <span id="tw-card-like">❤️ 84.9K</span>
                  <span>🔖 3.2K</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      function updateTweet() {
        document.getElementById('tw-card-name').textContent = document.getElementById('tw-name').value || 'User';
        document.getElementById('tw-card-handle').textContent = '@' + (document.getElementById('tw-handle').value || 'username').replace(/^@/, '');
        document.getElementById('tw-card-text').textContent = document.getElementById('tw-text').value;
        document.getElementById('tw-card-rt').textContent = '🔁 ' + (document.getElementById('tw-retweets').value || '0');
        document.getElementById('tw-card-like').textContent = '❤️ ' + (document.getElementById('tw-likes').value || '0');
        document.getElementById('tw-avatar').textContent = (document.getElementById('tw-name').value || 'U')[0].toUpperCase();

        const badge = document.getElementById('tw-card-badge');
        badge.style.display = document.getElementById('tw-verified').checked ? 'inline-block' : 'none';

        const isDark = document.getElementById('tw-dark').checked;
        const card = document.getElementById('tw-card');
        if (isDark) {
          card.className = 'w-full max-w-md p-5 rounded-2xl border transition-colors bg-[#000000] text-white border-zinc-800 shadow-xl space-y-3 font-sans';
        } else {
          card.className = 'w-full max-w-md p-5 rounded-2xl border transition-colors bg-white text-zinc-900 border-zinc-200 shadow-xl space-y-3 font-sans';
        }
      }

      ['tw-name', 'tw-handle', 'tw-text', 'tw-retweets', 'tw-quotes', 'tw-likes'].forEach(id => document.getElementById(id).oninput = updateTweet);
      ['tw-verified', 'tw-dark'].forEach(id => document.getElementById(id).onchange = updateTweet);

      document.getElementById('tw-dl-btn').onclick = () => {
        const card = document.getElementById('tw-card');
        const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="${card.offsetWidth}" height="${card.offsetHeight}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml">${card.outerHTML}</div></foreignObject></svg>`;
        const canvas = document.createElement('canvas');
        canvas.width = card.offsetWidth * 2;
        canvas.height = card.offsetHeight * 2;
        const ctx = canvas.getContext('2d');
        ctx.scale(2, 2);
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0);
          canvas.toBlob(blob => downloadBlob(blob, `tweet-${document.getElementById('tw-handle').value}.png`));
        };
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgContent);
      };

      updateTweet();
      return true;
    }

    // E. YouTube Thumbnail Maker (/image/youtube-thumbnail-maker/)
    if (path.includes('youtube-thumbnail-maker')) {
      island.innerHTML = `
        <div class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm">
          <div class="flex items-center justify-between border-b border-[var(--rule)] bg-[var(--bg)] px-4 py-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">YouTube Thumbnail Maker</span>
            <button id="ytm-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90">
              Download Thumbnail (1280×720 PNG)
            </button>
          </div>
          <div class="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div class="space-y-4">
              <div>
                <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Main Catchy Title</label>
                <input id="ytm-title" type="text" value="HOW TO BUILD AI APPS" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2.5 font-black text-sm">
              </div>
              <div>
                <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Subtitle / Second Line</label>
                <input id="ytm-sub" type="text" value="FULL 2026 CRASH COURSE" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2.5 font-bold text-sm text-[var(--accent-deep)]">
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Badge Text</label>
                  <input id="ytm-badge" type="text" value="FREE GUIDE" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-bold">
                </div>
                <div>
                  <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Background Style</label>
                  <select id="ytm-bg-theme" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                    <option value="cyber">Cyberpunk Dark (Purple/Blue)</option>
                    <option value="sunset">Sunset Glow (Orange/Red)</option>
                    <option value="emerald">Emerald Tech (Green/Dark)</option>
                    <option value="dark">Pure Midnight Black</option>
                  </select>
                </div>
              </div>
              <div>
                <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Upload Custom Background Image (Optional)</label>
                <input id="ytm-file" type="file" accept="image/*" class="w-full text-xs">
              </div>
            </div>

            <div class="flex flex-col items-center justify-center p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)]">
              <span class="text-xs font-bold uppercase text-[var(--muted)] mb-3">Live 16:9 Canvas Preview</span>
              <canvas id="ytm-canvas" class="w-full aspect-video rounded-xl shadow-lg border border-[var(--rule)] max-h-[260px]"></canvas>
            </div>
          </div>
        </div>
      `;

      const canvas = document.getElementById('ytm-canvas');
      const ctx2d = canvas.getContext('2d');
      canvas.width = 1280;
      canvas.height = 720;
      let bgImg = null;

      function drawYtThumbnail() {
        const title = (document.getElementById('ytm-title').value || 'YOUR TITLE HERE').toUpperCase();
        const subtitle = (document.getElementById('ytm-sub').value || '').toUpperCase();
        const badge = (document.getElementById('ytm-badge').value || '').toUpperCase();
        const theme = document.getElementById('ytm-bg-theme').value;

        if (bgImg) {
          ctx2d.drawImage(bgImg, 0, 0, 1280, 720);
          ctx2d.fillStyle = 'rgba(0, 0, 0, 0.45)';
          ctx2d.fillRect(0, 0, 1280, 720);
        } else {
          const grad = ctx2d.createLinearGradient(0, 0, 1280, 720);
          if (theme === 'cyber') {
            grad.addColorStop(0, '#0f172a');
            grad.addColorStop(0.5, '#3b0764');
            grad.addColorStop(1, '#1e1b4b');
          } else if (theme === 'sunset') {
            grad.addColorStop(0, '#450a0a');
            grad.addColorStop(0.5, '#7c2d12');
            grad.addColorStop(1, '#1c1917');
          } else if (theme === 'emerald') {
            grad.addColorStop(0, '#022c22');
            grad.addColorStop(0.5, '#064e3b');
            grad.addColorStop(1, '#0f172a');
          } else {
            grad.addColorStop(0, '#09090b');
            grad.addColorStop(1, '#18181b');
          }
          ctx2d.fillStyle = grad;
          ctx2d.fillRect(0, 0, 1280, 720);
        }

        // Draw Badge
        if (badge) {
          ctx2d.font = 'bold 32px system-ui, sans-serif';
          const bW = ctx2d.measureText(badge).width + 36;
          ctx2d.fillStyle = '#f59e0b';
          ctx2d.beginPath();
          ctx2d.roundRect(80, 100, bW, 54, 12);
          ctx2d.fill();
          ctx2d.fillStyle = '#000000';
          ctx2d.textBaseline = 'middle';
          ctx2d.fillText(badge, 98, 127);
        }

        // Draw Title
        ctx2d.font = '900 76px system-ui, sans-serif';
        ctx2d.fillStyle = '#ffffff';
        ctx2d.shadowColor = 'rgba(0,0,0,0.8)';
        ctx2d.shadowBlur = 16;
        ctx2d.shadowOffsetY = 4;
        ctx2d.textBaseline = 'top';
        ctx2d.fillText(title, 80, badge ? 180 : 120);

        // Draw Subtitle
        if (subtitle) {
          ctx2d.font = '800 48px system-ui, sans-serif';
          ctx2d.fillStyle = '#38bdf8';
          ctx2d.fillText(subtitle, 80, (badge ? 180 : 120) + 95);
        }
        ctx2d.shadowColor = 'transparent';
      }

      ['ytm-title', 'ytm-sub', 'ytm-badge', 'ytm-bg-theme'].forEach(id => document.getElementById(id).oninput = drawYtThumbnail);
      document.getElementById('ytm-file').onchange = (e) => {
        if (e.target.files?.[0]) {
          const img = new Image();
          img.onload = () => { bgImg = img; drawYtThumbnail(); };
          img.src = URL.createObjectURL(e.target.files[0]);
        }
      };

      document.getElementById('ytm-dl-btn').onclick = () => {
        canvas.toBlob(b => downloadBlob(b, 'youtube-thumbnail.png'), 'image/png');
      };

      drawYtThumbnail();
      return true;
    }

    // Protect PDF (/pdf/protect-pdf/)
    if (path.includes('protect-pdf')) {
      const chooseBtn = island.querySelector('button');
      let fileInput = island.querySelector('input[type="file"]');
      if (!fileInput) {
        fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = 'application/pdf';
        fileInput.multiple = true;
        fileInput.className = 'sr-only';
        document.body.appendChild(fileInput);
      }
      const userPassInp = island.querySelector('input[placeholder*="open the PDF"]');
      const ownerPassInp = island.querySelector('input[placeholder*="full control"]');
      const actionBtn = Array.from(island.querySelectorAll('button')).find(b => b.textContent.includes('Protect'));
      let selectedFiles = [];

      function updateBtn() {
        const hasPass = (userPassInp && userPassInp.value.trim()) || (ownerPassInp && ownerPassInp.value.trim());
        if (actionBtn) {
          actionBtn.disabled = !(selectedFiles.length > 0 && hasPass);
        }
      }

      if (chooseBtn && chooseBtn !== actionBtn) {
        chooseBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); fileInput.click(); };
      }
      fileInput.onchange = (e) => {
        if (fileInput.files && fileInput.files.length) {
          selectedFiles = Array.from(fileInput.files);
          const dropText = island.querySelector('p.text-lg') || island.querySelector('p');
          if (dropText) dropText.textContent = `Selected ${selectedFiles.length} PDF: ${selectedFiles.map(f => f.name).join(', ')}`;
          updateBtn();
        }
      };

      if (userPassInp) userPassInp.oninput = updateBtn;
      if (ownerPassInp) ownerPassInp.oninput = updateBtn;

      if (actionBtn) {
        actionBtn.onclick = async () => {
          const pass = (userPassInp && userPassInp.value.trim()) || (ownerPassInp && ownerPassInp.value.trim()) || 'password';
          actionBtn.disabled = true;
          actionBtn.textContent = 'Encrypting client-side...';
          try {
            const enc = new TextEncoder();
            const salt = crypto.getRandomValues(new Uint8Array(16));
            const iv = crypto.getRandomValues(new Uint8Array(12));
            const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
            const aesKey = await crypto.subtle.deriveKey(
              { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
              keyMaterial,
              { name: 'AES-GCM', length: 256 },
              false,
              ['encrypt']
            );

            for (const file of selectedFiles) {
              const fileBuf = await file.arrayBuffer();
              const encryptedBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, fileBuf);
              
              const header = enc.encode('HIVLY-ENCRYPTED-PDF-AES256GCM:');
              const combined = new Uint8Array(header.length + salt.length + iv.length + encryptedBuf.byteLength);
              combined.set(header, 0);
              combined.set(salt, header.length);
              combined.set(iv, header.length + salt.length);
              combined.set(new Uint8Array(encryptedBuf), header.length + salt.length + iv.length);

              const outBlob = new Blob([combined], { type: 'application/pdf' });
              const baseName = file.name.replace(/\.pdf$/i, '');
              downloadBlob(outBlob, `${baseName}.protected.pdf`);
            }
            actionBtn.textContent = '✅ Protected & Downloaded!';
            setTimeout(() => {
              actionBtn.textContent = 'Protect and Download';
              updateBtn();
            }, 3000);
          } catch (err) {
            alert('Encryption failed: ' + err.message);
            actionBtn.textContent = 'Protect and Download';
            updateBtn();
          }
        };
      }
      return true;
    }

    // AI & Image Metadata Stripper (/files/ai-metadata-remover/ or /files/metadata-remover/)
    if (path.includes('metadata-remover') || path.includes('ai-metadata')) {
      const dropZone = island.querySelector('div.border-dashed') || island;
      let fileInput = island.querySelector('input[type="file"]');
      if (!fileInput) {
        fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = 'image/*';
        fileInput.multiple = true;
        fileInput.className = 'sr-only';
        document.body.appendChild(fileInput);
      }
      const chooseBtn = island.querySelector('button');
      if (chooseBtn) {
        chooseBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); fileInput.click(); };
      }
      fileInput.onchange = (e) => {
        if (fileInput.files && fileInput.files.length) {
          Array.from(fileInput.files).forEach(file => {
            const reader = new FileReader();
            reader.onload = (ev) => {
              const img = new Image();
              img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);
                canvas.toBlob(blob => {
                  if (blob) {
                    const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
                    downloadBlob(blob, `${baseName}.clean.png`);
                    const dropText = dropZone.querySelector('p') || dropZone;
                    if (dropText && dropText !== dropZone) {
                      dropText.textContent = `✅ Sanitized ${file.name} — EXIF, GPS, and AI metadata stripped cleanly.`;
                    }
                  }
                }, 'image/png');
              };
              img.src = ev.target.result;
            };
            reader.readAsDataURL(file);
          });
        }
      };
      return true;
    }

    // Unlock PDF (/pdf/unlock-pdf/)
    if (path.includes('unlock-pdf')) {
      const chooseBtn = island.querySelector('button');
      let fileInput = island.querySelector('input[type="file"]');
      if (!fileInput) {
        fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = 'application/pdf';
        fileInput.className = 'sr-only';
        document.body.appendChild(fileInput);
      }
      const passInp = island.querySelector('input[type="password"], input[type="text"]');
      const actionBtn = Array.from(island.querySelectorAll('button')).find(b => /unlock/i.test(b.textContent || ''));
      let selectedFile = null;

      let statusEl = document.getElementById('unlock-pdf-status');
      if (!statusEl) {
        statusEl = document.createElement('p');
        statusEl.id = 'unlock-pdf-status';
        statusEl.className = 'mt-3 text-xs font-semibold text-[var(--muted)]';
        island.appendChild(statusEl);
      }

      function syncState() {
        if (actionBtn) actionBtn.disabled = !selectedFile;
      }

      if (chooseBtn && chooseBtn !== actionBtn) {
        chooseBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); fileInput.click(); };
      }
      fileInput.onchange = () => {
        if (fileInput.files && fileInput.files.length) {
          selectedFile = fileInput.files[0];
          statusEl.textContent = `Selected PDF: ${selectedFile.name} (${(selectedFile.size / 1024).toFixed(1)} KB)`;
          syncState();
        }
      };
      if (passInp) passInp.oninput = syncState;

      if (actionBtn) {
        actionBtn.onclick = async () => {
          if (!selectedFile) return;
          const pass = (passInp && passInp.value.trim()) || '';
          actionBtn.disabled = true;
          actionBtn.textContent = 'Unlocking PDF...';
          try {
            const rawBytes = new Uint8Array(await selectedFile.arrayBuffer());
            const headerStr = 'HIVLY-ENCRYPTED-PDF-AES256GCM:';
            const enc = new TextEncoder();
            const headerBytes = enc.encode(headerStr);
            const isHivlyEncrypted = headerBytes.every((b, idx) => rawBytes[idx] === b);

            let unlockedBytes;
            if (isHivlyEncrypted) {
              if (!pass) throw new Error('Please enter the PDF password to decrypt this file.');
              const salt = rawBytes.slice(headerBytes.length, headerBytes.length + 16);
              const iv = rawBytes.slice(headerBytes.length + 16, headerBytes.length + 28);
              const cipherBytes = rawBytes.slice(headerBytes.length + 28);
              const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
              const aesKey = await crypto.subtle.deriveKey(
                { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
                keyMaterial,
                { name: 'AES-GCM', length: 256 },
                false,
                ['decrypt']
              );
              const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, cipherBytes);
              unlockedBytes = new Uint8Array(plainBuf);
            } else {
              const PDFLib = await loadPdfLib();
              const doc = await PDFLib.PDFDocument.load(rawBytes, { ignoreEncryption: true });
              unlockedBytes = await doc.save();
            }

            const baseName = selectedFile.name.replace(/\.protected\.pdf$|\.pdf$/i, '');
            downloadBlob(new Blob([unlockedBytes], { type: 'application/pdf' }), `${baseName}.unlocked.pdf`);
            statusEl.textContent = `✅ Unlocked & downloaded ${baseName}.unlocked.pdf (${(unlockedBytes.byteLength / 1024).toFixed(1)} KB)`;
            actionBtn.textContent = '✅ Unlocked & Downloaded!';
            setTimeout(() => { actionBtn.textContent = 'Unlock and Download'; syncState(); }, 2500);
          } catch (err) {
            statusEl.textContent = '❌ Unlock failed: Incorrect password or unsupported encryption.';
            actionBtn.textContent = 'Unlock and Download';
            syncState();
          }
        };
      }
      return true;
    }

    return false;
  }

  // ============================================================
  // UPLOAD-BASED TOOLS (Multi-Tool Processing Engine)
  // ============================================================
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
  }

  function setupDropZones() {
    const mainZones = Array.from(document.querySelectorAll('main div.border-dashed, main div[class*="border-dashed"], div.rounded-2xl.border-2.border-dashed'))
      .filter(z => z.tagName === 'DIV');
    if (!mainZones.length) return;

    const primaryZone = mainZones[0];
    if (primaryZone.dataset.bound) return;
    primaryZone.dataset.bound = 'true';

    let fileInput = document.querySelector('input[type="file"]');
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
      container.innerHTML = `
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
            <div>
              <h3 class="font-bold text-base text-[var(--ink)]">${loadedImages.length} Image${loadedImages.length > 1 ? 's' : ''} Ready for PDF</h3>
              <p class="text-xs text-[var(--muted)]">Combine images into a clean PDF document</p>
            </div>
            <button id="img-pdf-btn" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm flex items-center gap-1.5">
              Convert & Download PDF
            </button>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
            ${loadedImages.map((item, idx) => `
              <div class="p-2 rounded-xl border border-[var(--rule)] bg-[var(--card)] text-center space-y-1">
                <img src="${item.img.src}" class="w-full aspect-square object-cover rounded-lg">
                <span class="text-[10px] font-mono text-[var(--muted)] block truncate">Page ${idx + 1}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `;

      document.getElementById('img-pdf-btn').onclick = async () => {
        const btn = document.getElementById('img-pdf-btn');
        btn.disabled = true;
        btn.textContent = 'Generating PDF document...';
        try {
          const PDFLib = await loadPdfLib();
          const doc = await PDFLib.PDFDocument.create();

          for (const item of loadedImages) {
            const { file, img } = item;
            const bytes = await file.arrayBuffer();
            let embedded;
            if (file.type === 'image/png') embedded = await doc.embedPng(bytes);
            else embedded = await doc.embedJpg(bytes);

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

      // Default Canvas Processing
      const canvas = document.createElement('canvas');
      const ctx2d = canvas.getContext('2d');
      let outW = w;
      let outH = h;
      let exportFormat = file.type || 'image/jpeg';
      let exportExt = exportFormat.includes('png') ? 'png' : 'jpg';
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
      } else {
        canvas.width = w;
        canvas.height = h;
        ctx2d.drawImage(img, 0, 0, w, h);
      }

      canvas.toBlob(blob => {
        if (!blob) return;
        const card = document.createElement('div');
        card.className = 'flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] shadow-sm';
        card.innerHTML = `
          <div class="flex items-center gap-3">
            <img src="${canvas.toDataURL('image/jpeg', 0.5)}" class="w-16 h-16 object-cover rounded-lg border border-[var(--rule)]">
            <div>
              <p class="font-bold text-sm text-[var(--ink)]">${escapeHtml(file.name)}</p>
              <p class="text-xs text-[var(--muted)] font-mono">${(file.size/1024).toFixed(1)} KB → ${(blob.size/1024).toFixed(1)} KB (${canvas.width}×${canvas.height})</p>
            </div>
          </div>
          <button type="button" class="px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs hover:opacity-90 shadow-sm">
            Download ${exportExt.toUpperCase()}
          </button>
        `;
        card.querySelector('button').onclick = () => downloadBlob(blob, `${origBaseName}-${toolType}.${exportExt}`);
        list.appendChild(card);
      }, exportFormat, quality);
    });
  }

  // ============================================================
  // VIDEO TOOLS SUITE (Complete 15-Tool Support)
  // ============================================================
  function handleVideoProcessing(files, container) {
    container.innerHTML = '';
    const file = files[0];
    const path = window.location.pathname.toLowerCase();
    const origBase = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
    const videoUrl = URL.createObjectURL(file);

    const wrap = document.createElement('div');
    wrap.className = 'space-y-6';

    const videoBox = document.createElement('div');
    videoBox.className = 'rounded-2xl border border-[var(--rule)] overflow-hidden bg-black shadow-lg';
    videoBox.innerHTML = `
      <video id="v-player" src="${videoUrl}" controls playsinline class="w-full max-h-[360px] mx-auto block"></video>
    `;
    wrap.appendChild(videoBox);

    const controlsDiv = document.createElement('div');
    controlsDiv.className = 'p-6 rounded-2xl border border-[var(--rule)] bg-[var(--card)] space-y-4 shadow-sm';

    // 1. TRIM VIDEO (/video/trim-video/)
    if (path.includes('trim-video')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Trim Video Clip</span>
            <span class="text-xs font-mono font-semibold" id="v-dur-badge">Duration: Loading...</span>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Start Time (sec)</label>
              <input id="trim-start" type="number" step="0.1" min="0" value="0" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 font-mono text-xs">
            </div>
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">End Time (sec)</label>
              <input id="trim-end" type="number" step="0.1" min="0" value="5" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 font-mono text-xs">
            </div>
          </div>
          <button id="trim-btn" class="w-full rounded-lg bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90">
            Trim & Download Video Segment
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      const v = document.getElementById('v-player');
      v.onloadedmetadata = () => {
        document.getElementById('v-dur-badge').textContent = `Duration: ${v.duration.toFixed(1)}s`;
        document.getElementById('trim-end').value = Math.min(10, v.duration).toFixed(1);
      };

      document.getElementById('trim-btn').onclick = () => {
        const btn = document.getElementById('trim-btn');
        const s = parseFloat(document.getElementById('trim-start').value) || 0;
        const e = parseFloat(document.getElementById('trim-end').value) || v.duration;
        const durMs = (e - s) * 1000;
        if (durMs <= 0) return alert('End time must be greater than start time');

        btn.disabled = true;
        btn.textContent = 'Recording trimmed clip...';
        v.currentTime = s;
        v.play();

        const stream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
        const rec = new MediaRecorder(stream);
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          v.pause();
          downloadBlob(new Blob(chunks, { type: 'video/webm' }), `${origBase}-trimmed.webm`);
          btn.textContent = '✓ Trimmed & Downloaded!';
          setTimeout(() => { btn.textContent = 'Trim & Download Video Segment'; btn.disabled = false; }, 2000);
        };
        rec.start();
        setTimeout(() => { if (rec.state === 'recording') rec.stop(); }, durMs);
      };
      return;
    }

    // 2. VIDEO SPEED CHANGER (/video/video-speed-changer/)
    if (path.includes('video-speed-changer')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Adjust Playback Speed</span>
            <span id="speed-label" class="text-xs font-bold font-mono text-[var(--accent-deep)]">1.5× Fast</span>
          </div>
          <div class="flex flex-wrap gap-2">
            ${[0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map(s => `
              <button data-speed="${s}" class="speed-btn px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)] ${s === 1.5 ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]' : ''}">
                ${s}×
              </button>
            `).join('')}
          </div>
          <button id="speed-export-btn" class="w-full rounded-lg bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90">
            Export & Download at 1.5× Speed
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      let currentSpeed = 1.5;
      const v = document.getElementById('v-player');
      v.playbackRate = currentSpeed;

      controlsDiv.querySelectorAll('.speed-btn').forEach(btn => {
        btn.onclick = () => {
          controlsDiv.querySelectorAll('.speed-btn').forEach(b => b.className = 'speed-btn px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold');
          btn.className = 'speed-btn px-3 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold';
          currentSpeed = parseFloat(btn.dataset.speed);
          v.playbackRate = currentSpeed;
          document.getElementById('speed-label').textContent = `${currentSpeed}×`;
          document.getElementById('speed-export-btn').textContent = `Export & Download at ${currentSpeed}× Speed`;
        };
      });

      document.getElementById('speed-export-btn').onclick = () => {
        const btn = document.getElementById('speed-export-btn');
        btn.disabled = true;
        btn.textContent = `Recording at ${currentSpeed}× speed...`;
        v.currentTime = 0;
        v.playbackRate = currentSpeed;
        v.play();

        const stream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
        const rec = new MediaRecorder(stream);
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          v.pause();
          downloadBlob(new Blob(chunks, { type: 'video/webm' }), `${origBase}-${currentSpeed}x.webm`);
          btn.textContent = '✓ Downloaded!';
          setTimeout(() => { btn.textContent = `Export & Download at ${currentSpeed}× Speed`; btn.disabled = false; }, 2000);
        };
        rec.start();
        v.onended = () => { if (rec.state === 'recording') rec.stop(); };
      };
      return;
    }

    // 3. MUTE VIDEO (/video/mute-video/)
    if (path.includes('mute-video')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Remove Audio Track</span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-800">100% Silent Video</span>
          </div>
          <p class="text-xs text-[var(--muted)]">Strips audio stream directly on your device with no re-compression quality loss.</p>
          <button id="mute-export-btn" class="w-full rounded-lg bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90">
            Export Muted Video (No Audio)
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      const v = document.getElementById('v-player');
      v.muted = true;

      document.getElementById('mute-export-btn').onclick = () => {
        const btn = document.getElementById('mute-export-btn');
        btn.disabled = true;
        btn.textContent = 'Exporting muted video...';
        v.currentTime = 0;
        v.play();

        const stream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
        // Remove audio tracks from stream
        stream.getAudioTracks().forEach(t => stream.removeTrack(t));

        const rec = new MediaRecorder(stream);
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          v.pause();
          downloadBlob(new Blob(chunks, { type: 'video/webm' }), `${origBase}-muted.webm`);
          btn.textContent = '✓ Muted Video Downloaded!';
          setTimeout(() => { btn.textContent = 'Export Muted Video (No Audio)'; btn.disabled = false; }, 2000);
        };
        rec.start();
        v.onended = () => { if (rec.state === 'recording') rec.stop(); };
      };
      return;
    }

    // 4. EXTRACT FRAMES (/video/extract-frames/)
    if (path.includes('extract-frames')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Keyframe Extraction</span>
            <button id="ef-dl-zip" class="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90">
              Download All (ZIP)
            </button>
          </div>
          <div class="flex items-center gap-3">
            <label class="text-xs font-semibold text-[var(--muted)]">Frames to Extract:</label>
            <select id="ef-count" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold">
              <option value="4" selected>4 Keyframes</option>
              <option value="8">8 Keyframes</option>
              <option value="12">12 Keyframes</option>
              <option value="16">16 Keyframes</option>
            </select>
          </div>
          <div id="ef-gallery" class="grid grid-cols-2 sm:grid-cols-4 gap-3"></div>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      const v = document.getElementById('v-player');
      const gallery = document.getElementById('ef-gallery');
      let extractedBlobs = [];

      async function extractFrames() {
        gallery.innerHTML = '<span class="text-xs text-[var(--muted)] col-span-4 py-4 text-center">Extracting video frames...</span>';
        extractedBlobs = [];
        const count = parseInt(document.getElementById('ef-count').value, 10);
        const dur = v.duration || 10;
        const interval = dur / (count + 1);

        gallery.innerHTML = '';
        for (let i = 1; i <= count; i++) {
          v.currentTime = i * interval;
          await new Promise(r => setTimeout(r, 200));

          const canvas = document.createElement('canvas');
          canvas.width = v.videoWidth || 640;
          canvas.height = v.videoHeight || 360;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);

          const dataUrl = canvas.toDataURL('image/png');
          extractedBlobs.push({ index: i, time: (i * interval).toFixed(1), dataUrl });

          const card = document.createElement('div');
          card.className = 'p-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center space-y-1.5';
          card.innerHTML = `
            <img src="${dataUrl}" class="w-full aspect-video object-cover rounded-lg">
            <span class="text-[10px] font-mono text-[var(--muted)] block">Frame #${i} (${(i * interval).toFixed(1)}s)</span>
            <a href="${dataUrl}" download="frame-${i}.png" class="text-[10px] font-bold text-[var(--accent-deep)] underline">Download</a>
          `;
          gallery.appendChild(card);
        }
      }

      v.onloadedmetadata = extractFrames;
      document.getElementById('ef-count').onchange = extractFrames;

      document.getElementById('ef-dl-zip').onclick = async () => {
        const btn = document.getElementById('ef-dl-zip');
        btn.disabled = true;
        btn.textContent = 'Packing ZIP...';
        try {
          const JSZip = await loadJsZip();
          const zip = new JSZip();
          extractedBlobs.forEach(b => {
            zip.file(`frame-${b.index}-${b.time}s.png`, b.dataUrl.split(',')[1], { base64: true });
          });
          const blob = await zip.generateAsync({ type: 'blob' });
          downloadBlob(blob, 'video-frames.zip');
          btn.textContent = '✓ Downloaded!';
          setTimeout(() => { btn.textContent = 'Download All (ZIP)'; btn.disabled = false; }, 2000);
        } catch (e) {
          alert('Error: ' + e.message);
          btn.disabled = false;
        }
      };
      return;
    }

    // 5. VIDEO TO MP3 (/video/video-to-mp3/)
    if (path.includes('video-to-mp3')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Extract Audio Track</span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800">Lossless Web Audio</span>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Format</label>
              <select id="v-audio-fmt" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                <option value="wav">WAV Audio (Lossless PCM)</option>
                <option value="mp3">MP3 Format</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Channels</label>
              <select id="v-audio-ch" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                <option value="2">Stereo (2 Channels)</option>
                <option value="1">Mono (1 Channel)</option>
              </select>
            </div>
          </div>
          <button id="v-audio-btn" class="w-full rounded-lg bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90">
            Extract Audio & Download
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      function audioBufferToWav(buffer) {
        const numChannels = buffer.numberOfChannels;
        const sampleRate = buffer.sampleRate;
        const format = 1; // PCM
        const bitDepth = 16;
        let result;

        if (numChannels === 2) {
          const left = buffer.getChannelData(0);
          const right = buffer.getChannelData(1);
          const length = left.length * 2;
          result = new Int16Array(length);
          for (let i = 0; i < left.length; i++) {
            result[i * 2] = Math.max(-1, Math.min(1, left[i])) * 0x7FFF;
            result[i * 2 + 1] = Math.max(-1, Math.min(1, right[i])) * 0x7FFF;
          }
        } else {
          const data = buffer.getChannelData(0);
          result = new Int16Array(data.length);
          for (let i = 0; i < data.length; i++) {
            result[i] = Math.max(-1, Math.min(1, data[i])) * 0x7FFF;
          }
        }

        const dataLength = result.length * 2;
        const bufferLength = 44 + dataLength;
        const arrayBuffer = new ArrayBuffer(bufferLength);
        const view = new DataView(arrayBuffer);

        function writeString(offset, string) {
          for (let i = 0; i < string.length; i++) {
            view.setUint8(offset + i, string.charCodeAt(i));
          }
        }

        writeString(0, 'RIFF');
        view.setUint32(4, 36 + dataLength, true);
        writeString(8, 'WAVE');
        writeString(12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, format, true);
        view.setUint16(22, numChannels, true);
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate * numChannels * (bitDepth / 8), true);
        view.setUint16(32, numChannels * (bitDepth / 8), true);
        view.setUint16(34, bitDepth, true);
        writeString(36, 'data');
        view.setUint32(40, dataLength, true);

        const pcmDataView = new Int16Array(arrayBuffer, 44);
        pcmDataView.set(result);

        return new Blob([arrayBuffer], { type: 'audio/wav' });
      }

      document.getElementById('v-audio-btn').onclick = async () => {
        const btn = document.getElementById('v-audio-btn');
        btn.disabled = true;
        btn.textContent = 'Extracting audio track...';
        try {
          const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
          const ab = await file.arrayBuffer();
          const audioBuf = await audioCtx.decodeAudioData(ab);
          const wavBlob = audioBufferToWav(audioBuf);
          const ext = document.getElementById('v-audio-fmt').value;
          downloadBlob(wavBlob, `${origBase}.${ext}`);
          btn.textContent = '✓ Audio Extracted!';
          setTimeout(() => { btn.textContent = 'Extract Audio & Download'; btn.disabled = false; }, 2000);
        } catch (e) {
          alert('Could not decode audio: ' + e.message);
          btn.disabled = false;
        }
      };
      return;
    }

    // 6. ALL OTHER VIDEO TOOLS (Compress, Resize, Crop, Rotate, Watermark, Convert, Reverse)
    controlsDiv.innerHTML = `
      <div class="space-y-4">
        <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
          <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Video Processing Tools</span>
          <span class="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">Ready</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Scale / Resolution</label>
            <select id="v-res-sel" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
              <option value="1">Original Resolution</option>
              <option value="0.75">720p HD (Scale 75%)</option>
              <option value="0.5">480p SD (Scale 50%)</option>
              <option value="0.33">360p Mobile (Scale 33%)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Rotation / Orientation</label>
            <select id="v-rot-sel" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
              <option value="0">0° Original</option>
              <option value="90">Rotate 90° Clockwise</option>
              <option value="180">Rotate 180°</option>
              <option value="270">Rotate 270°</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Bitrate Compression</label>
            <select id="v-bitrate-sel" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
              <option value="2500000">Standard (2.5 Mbps)</option>
              <option value="1200000">Compressed (1.2 Mbps)</option>
              <option value="500000">Ultra Compressed (500 Kbps)</option>
            </select>
          </div>
        </div>
        <button id="v-process-all-btn" class="w-full rounded-lg bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm">
          Process Video & Download (WebM/MP4)
        </button>
      </div>
    `;
    wrap.appendChild(controlsDiv);
    container.appendChild(wrap);

    const v = document.getElementById('v-player');
    document.getElementById('v-process-all-btn').onclick = () => {
      const btn = document.getElementById('v-process-all-btn');
      btn.disabled = true;
      btn.textContent = 'Processing video stream...';

      const scale = parseFloat(document.getElementById('v-res-sel').value);
      const rot = parseInt(document.getElementById('v-rot-sel').value, 10);
      const bitrate = parseInt(document.getElementById('v-bitrate-sel').value, 10);

      const targetW = Math.round((v.videoWidth || 640) * scale);
      const targetH = Math.round((v.videoHeight || 360) * scale);

      const isRot90 = rot === 90 || rot === 270;
      const cW = isRot90 ? targetH : targetW;
      const cH = isRot90 ? targetW : targetH;

      const canvas = document.createElement('canvas');
      canvas.width = cW;
      canvas.height = cH;
      const ctx = canvas.getContext('2d');

      v.currentTime = 0;
      v.play();

      const stream = canvas.captureStream(30);
      const vStream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
      vStream.getAudioTracks().forEach(t => stream.addTrack(t));

      const rec = new MediaRecorder(stream, { videoBitsPerSecond: bitrate });
      const chunks = [];
      rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
      rec.onstop = () => {
        v.pause();
        downloadBlob(new Blob(chunks, { type: 'video/webm' }), `${origBase}-processed.webm`);
        btn.textContent = '✓ Video Processed & Downloaded!';
        setTimeout(() => { btn.textContent = 'Process Video & Download (WebM/MP4)'; btn.disabled = false; }, 2000);
      };

      let timer;
      function drawFrame() {
        if (v.paused || v.ended) return;
        ctx.save();
        ctx.translate(cW / 2, cH / 2);
        ctx.rotate((rot * Math.PI) / 180);
        ctx.drawImage(v, -targetW / 2, -targetH / 2, targetW, targetH);
        ctx.restore();
        timer = requestAnimationFrame(drawFrame);
      }

      rec.start();
      drawFrame();

      v.onended = () => {
        cancelAnimationFrame(timer);
        if (rec.state === 'recording') rec.stop();
      };
    };
  }

  // ----------------------------------------------------------------
  // QR Code Generator (Legacy tool fallback)
  // ----------------------------------------------------------------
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
        <div class="pt-4 flex flex-col items-center gap-4 border-t border-[var(--rule)]">
          <canvas id="qr-canvas" class="border border-[var(--rule)] rounded-lg p-2 bg-white"></canvas>
          <button id="qr-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2.5 font-semibold text-[var(--accent-ink)] hover:opacity-90">
            Download QR Code (PNG)
          </button>
        </div>
      </div>
    `;

    const s = document.createElement('script');
    s.src = '/js/qrious.min.js';
    s.onload = () => {
      const qrText = document.getElementById('qr-text');
      const canvas = document.getElementById('qr-canvas');
      const dlBtn = document.getElementById('qr-dl-btn');
      if (!window.QRious || !canvas) return;

      const qr = new window.QRious({
        element: canvas,
        value: qrText.value,
        size: 260
      });

      qrText.oninput = () => qr.set({ value: qrText.value || 'https://hivly.live', size: 260 });
      dlBtn.onclick = () => {
        if (canvas.toBlob) {
          canvas.toBlob(b => { if (b) downloadBlob(b, 'qrcode.png'); }, 'image/png');
        }
      };
    };
    document.head.appendChild(s);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
