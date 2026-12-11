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
            <button id="tw-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm cursor-pointer flex items-center gap-1.5">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg> Download High-Res (PNG)
            </button>
          </div>
          <div class="p-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div class="space-y-4">
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Display Name</label>
                  <input id="tw-name" type="text" value="Sam Altman" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-sm font-semibold text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]">
                </div>
                <div>
                  <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Handle (@username)</label>
                  <input id="tw-handle" type="text" value="sama" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-sm font-mono text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]">
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Tweet Content</label>
                <textarea id="tw-text" rows="3" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2.5 text-sm leading-relaxed text-[var(--ink)] resize-none focus:outline-none focus:border-[var(--accent)]">agi will be achieved internally before 2029.</textarea>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label class="block text-[10px] font-semibold text-[var(--muted)] mb-1">Replies</label>
                  <input id="tw-replies" type="text" value="4.1K" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-mono text-[var(--ink)]">
                </div>
                <div>
                  <label class="block text-[10px] font-semibold text-[var(--muted)] mb-1">Reposts</label>
                  <input id="tw-retweets" type="text" value="12.4K" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-mono text-[var(--ink)]">
                </div>
                <div>
                  <label class="block text-[10px] font-semibold text-[var(--muted)] mb-1">Likes</label>
                  <input id="tw-likes" type="text" value="84.9K" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-mono text-[var(--ink)]">
                </div>
                <div>
                  <label class="block text-[10px] font-semibold text-[var(--muted)] mb-1">Views</label>
                  <input id="tw-views" type="text" value="2.4M" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-mono text-[var(--ink)]">
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Verified Badge</label>
                  <select id="tw-badge-type" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold text-[var(--ink)]">
                    <option value="blue" selected>Blue Checkmark</option>
                    <option value="gold">Gold Organization</option>
                    <option value="none">None</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Theme</label>
                  <select id="tw-theme" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold text-[var(--ink)]">
                    <option value="dark" selected>Lights Out (Dark)</option>
                    <option value="dim">Dim (Dark Navy)</option>
                    <option value="light">Light Mode</option>
                  </select>
                </div>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--rule)]">
                <label class="inline-flex items-center gap-2 text-xs font-semibold text-[var(--ink)] cursor-pointer">
                  <span class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--accent)]">📷 Upload Profile Photo</span>
                  <input id="tw-avatar-file" type="file" accept="image/*" class="hidden">
                </label>
                <button id="tw-avatar-reset" type="button" class="text-xs text-[var(--muted)] hover:underline">Reset Photo</button>
              </div>
            </div>

            <div class="flex flex-col items-center justify-center p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)]">
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-3">Pixel-Perfect Live Preview</span>
              
              <!-- Tweet Card Container -->
              <div id="tw-card" style="width: 100%; max-width: 480px; padding: 20px; border-radius: 16px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #000000; color: #ffffff; border: 1px solid #2f3336; box-shadow: 0 10px 30px -10px rgba(0,0,0,0.5); box-sizing: border-box;">
                
                <!-- Tweet Header -->
                <div style="display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 12px;">
                  <div style="display: flex; align-items: center; gap: 12px;">
                    <div style="position: relative; width: 44px; height: 44px; flex-shrink: 0;">
                      <img id="tw-avatar-img" src="" alt="" style="display: none; width: 100%; height: 100%; border-radius: 9999px; object-fit: cover;" />
                      <div id="tw-avatar-fallback" style="width: 100%; height: 100%; border-radius: 9999px; background: linear-gradient(135deg, #f59e0b, #ef4444); display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 1.1rem; color: #ffffff; text-transform: uppercase;">
                        S
                      </div>
                    </div>
                    <div>
                      <div style="display: flex; align-items: center; gap: 4px;">
                        <span id="tw-card-name" style="font-weight: 700; font-size: 0.95rem; line-height: 1.25; color: inherit;">Sam Altman</span>
                        <span id="tw-card-badge-wrap">
                          <svg viewBox="0 0 22 22" style="width: 18px; height: 18px; fill: #1d9bf0;"><g><path d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.776-1.044.908-1.681s.075-1.299-.165-1.903c.586-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816zM9.662 14.85l-3.429-3.428 1.293-1.302 2.136 2.136 5.432-5.432 1.293 1.302-6.725 6.724z"></path></g></svg>
                        </span>
                      </div>
                      <span id="tw-card-handle" style="font-size: 0.85rem; color: #71767b; font-family: monospace;">@sama</span>
                    </div>
                  </div>
                  <!-- X Logo -->
                  <svg style="width: 18px; height: 18px; fill: #71767b;" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 24.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"></path></svg>
                </div>

                <!-- Tweet Text -->
                <p id="tw-card-text" style="font-size: 1.05rem; line-height: 1.45; margin: 0 0 14px 0; word-break: break-word; white-space: pre-wrap; color: inherit;">agi will be achieved internally before 2029.</p>

                <!-- Metadata Row -->
                <div id="tw-card-meta" style="font-size: 0.85rem; color: #71767b; padding: 10px 0; border-top: 1px solid #2f3336; border-bottom: 1px solid #2f3336; margin-bottom: 12px; display: flex; flex-wrap: wrap; gap: 4px;">
                  <span id="tw-card-time">9:41 PM</span>
                  <span>·</span>
                  <span id="tw-card-date">Nov 20, 2026</span>
                  <span>·</span>
                  <span style="font-weight: 700; color: inherit;" id="tw-card-views">2.4M</span>
                  <span style="color: #71767b;">Views</span>
                </div>

                <!-- Interaction Counters Row (Exact X Vector SVGs) -->
                <div id="tw-card-actions" style="display: flex; align-items: center; justify-content: space-between; font-size: 0.82rem; color: #71767b; padding: 2px 4px;">
                  <div style="display: flex; align-items: center; gap: 6px;">
                    <svg style="width: 16px; height: 16px; fill: currentColor;" viewBox="0 0 24 24"><path d="M1.751 10c0-4.42 3.584-8 8.005-8h4.366c4.49 0 8.129 3.64 8.129 8.13 0 2.96-1.607 5.68-4.196 7.11l-1.187.65 1.163 2.87c.2.5-.23 1.04-.77.94l-4.47-.84c-1.01.24-2.07.34-3.14.34-4.421 0-8.005-3.58-8.005-8z"></path></svg>
                    <span id="tw-card-replies">4.1K</span>
                  </div>
                  <div style="display: flex; align-items: center; gap: 6px;">
                    <svg style="width: 16px; height: 16px; fill: currentColor;" viewBox="0 0 24 24"><path d="M4.5 3.88l4.432 4.14-1.364 1.46L5.5 7.55V16c0 1.1.896 2 2 2H13v2H7.5c-2.209 0-4-1.79-4-4V7.55L1.432 9.48.068 8.02 4.5 3.88zM16.5 20.12l-4.432-4.14 1.364-1.46 2.068 1.93V8c0-1.1-.896-2-2-2H11V4h5.5c2.209 0 4 1.79 4 4v8.45l2.068-1.93 1.364 1.46-4.432 4.14z"></path></svg>
                    <span id="tw-card-rt">12.4K</span>
                  </div>
                  <div style="display: flex; align-items: center; gap: 6px;">
                    <svg style="width: 16px; height: 16px; fill: currentColor;" viewBox="0 0 24 24"><path d="M16.697 5.5c-1.222-.06-2.679.51-3.89 2.16l-.805 1.09-.806-1.09C9.984 6.01 8.526 5.44 7.304 5.5c-2.427.13-4.555 2.14-4.555 4.96 0 2.45 1.737 4.96 4.354 7.6 2.194 2.22 4.316 3.73 4.404 3.79l.493.35.493-.35c.088-.06 2.21-1.57 4.404-3.79 2.617-2.64 4.354-5.15 4.354-7.6 0-2.82-2.128-4.83-4.554-4.96z"></path></svg>
                    <span id="tw-card-like">84.9K</span>
                  </div>
                  <div style="display: flex; align-items: center; gap: 6px;">
                    <svg style="width: 16px; height: 16px; fill: currentColor;" viewBox="0 0 24 24"><path d="M4 4.5C4 3.12 5.119 2 6.5 2h11C18.881 2 20 3.12 20 4.5v16.71c0 .49-.57.77-.95.46L12 16.27l-7.05 5.4c-.38.31-.95.03-.95-.46V4.5z"></path></svg>
                    <span>3.2K</span>
                  </div>
                  <div style="display: flex; align-items: center;">
                    <svg style="width: 16px; height: 16px; fill: currentColor;" viewBox="0 0 24 24"><path d="M12 2.59l5.7 5.7-1.41 1.42L13 6.41V16h-2V6.41L7.71 9.71 6.3 8.29 12 2.59zM21 15l-.02 3.51c0 1.38-1.12 2.49-2.5 2.49H5.5C4.11 21.09 3 19.98 3 18.6V15h2v3.5c0 .28.22.5.5.5h12.98c.28 0 .5-.22.5-.5L19 15h2z"></path></svg>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      let customAvatarDataUrl = null;

      function updateTweet() {
        const nameVal = document.getElementById('tw-name').value || 'User';
        const handleVal = (document.getElementById('tw-handle').value || 'username').replace(/^@/, '');
        
        document.getElementById('tw-card-name').textContent = nameVal;
        document.getElementById('tw-card-handle').textContent = '@' + handleVal;
        document.getElementById('tw-card-text').textContent = document.getElementById('tw-text').value;
        document.getElementById('tw-card-replies').textContent = document.getElementById('tw-replies').value || '0';
        document.getElementById('tw-card-rt').textContent = document.getElementById('tw-retweets').value || '0';
        document.getElementById('tw-card-like').textContent = document.getElementById('tw-likes').value || '0';
        document.getElementById('tw-card-views').textContent = document.getElementById('tw-views').value || '0';

        // Avatar
        const avatarImg = document.getElementById('tw-avatar-img');
        const avatarFallback = document.getElementById('tw-avatar-fallback');
        if (customAvatarDataUrl) {
          avatarImg.src = customAvatarDataUrl;
          avatarImg.style.display = 'block';
          avatarFallback.style.display = 'none';
        } else {
          avatarImg.style.display = 'none';
          avatarFallback.style.display = 'flex';
          avatarFallback.textContent = (nameVal[0] || 'U').toUpperCase();
        }

        // Badge
        const badgeType = document.getElementById('tw-badge-type').value;
        const badgeWrap = document.getElementById('tw-card-badge-wrap');
        if (badgeType === 'blue') {
          badgeWrap.innerHTML = '<svg viewBox="0 0 22 22" style="width: 18px; height: 18px; fill: #1d9bf0;"><g><path d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.776-1.044.908-1.681s.075-1.299-.165-1.903c.586-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816zM9.662 14.85l-3.429-3.428 1.293-1.302 2.136 2.136 5.432-5.432 1.293 1.302-6.725 6.724z"></path></g></svg>';
          badgeWrap.style.display = 'inline-flex';
        } else if (badgeType === 'gold') {
          badgeWrap.innerHTML = '<svg viewBox="0 0 22 22" style="width: 18px; height: 18px; fill: #e2b719;"><g><path d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.776-1.044.908-1.681s.075-1.299-.165-1.903c.586-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816zM9.662 14.85l-3.429-3.428 1.293-1.302 2.136 2.136 5.432-5.432 1.293 1.302-6.725 6.724z"></path></g></svg>';
          badgeWrap.style.display = 'inline-flex';
        } else {
          badgeWrap.innerHTML = '';
          badgeWrap.style.display = 'none';
        }

        // Theme
        const theme = document.getElementById('tw-theme').value;
        const card = document.getElementById('tw-card');
        const meta = document.getElementById('tw-card-meta');
        const actions = document.getElementById('tw-card-actions');

        if (theme === 'dim') {
          card.style.backgroundColor = '#15202b';
          card.style.color = '#ffffff';
          card.style.borderColor = '#38444d';
          meta.style.borderColor = '#38444d';
          meta.style.color = '#8b98a5';
          actions.style.color = '#8b98a5';
        } else if (theme === 'light') {
          card.style.backgroundColor = '#ffffff';
          card.style.color = '#0f1419';
          card.style.borderColor = '#cfd9de';
          meta.style.borderColor = '#eff3f4';
          meta.style.color = '#536471';
          actions.style.color = '#536471';
        } else {
          // Dark
          card.style.backgroundColor = '#000000';
          card.style.color = '#ffffff';
          card.style.borderColor = '#2f3336';
          meta.style.borderColor = '#2f3336';
          meta.style.color = '#71767b';
          actions.style.color = '#71767b';
        }
      }

      ['tw-name', 'tw-handle', 'tw-text', 'tw-replies', 'tw-retweets', 'tw-likes', 'tw-views'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.oninput = updateTweet;
      });
      ['tw-badge-type', 'tw-theme'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.onchange = updateTweet;
      });

      const fileInput = document.getElementById('tw-avatar-file');
      if (fileInput) {
        fileInput.onchange = () => {
          const file = fileInput.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = (e) => {
            customAvatarDataUrl = e.target.result;
            updateTweet();
          };
          reader.readAsDataURL(file);
        };
      }

      const resetAvatarBtn = document.getElementById('tw-avatar-reset');
      if (resetAvatarBtn) {
        resetAvatarBtn.onclick = () => {
          customAvatarDataUrl = null;
          if (fileInput) fileInput.value = '';
          updateTweet();
        };
      }

      function ensureHtml2Canvas() {
        if (window.html2canvas) return Promise.resolve(window.html2canvas);
        return new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = '/js/html2canvas.min.js';
          s.onload = () => resolve(window.html2canvas);
          s.onerror = reject;
          document.head.appendChild(s);
        });
      }

      const dlBtn = document.getElementById('tw-dl-btn');
      if (dlBtn) {
        dlBtn.onclick = async () => {
          const origHtml = dlBtn.innerHTML;
          dlBtn.innerHTML = 'Rendering High-Res PNG...';
          dlBtn.disabled = true;

          try {
            const h2c = await ensureHtml2Canvas();
            const card = document.getElementById('tw-card');
            const handle = (document.getElementById('tw-handle').value || 'tweet').replace(/^@/, '');
            
            const canvas = await h2c(card, {
              scale: 3,
              useCORS: true,
              allowTaint: true,
              backgroundColor: null,
              logging: false
            });

            canvas.toBlob(blob => {
              downloadBlob(blob, `tweet-${handle}.png`);
              dlBtn.innerHTML = origHtml;
              dlBtn.disabled = false;
            }, 'image/png');
          } catch (err) {
            console.error('Tweet download failed:', err);
            dlBtn.innerHTML = origHtml;
            dlBtn.disabled = false;
          }
        };
      }

      updateTweet();
      return true;
    }

    // D2. Base64 to Image & Format Converter (/image/base64-to-image/)
    if (path.includes('base64-to-image')) {
      island.innerHTML = `
        <div class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] bg-[var(--bg)] px-4 py-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Base64 to Image &amp; Format Converter</span>
            <div class="flex flex-wrap items-center gap-2">
              <button id="b64i-sample" type="button" class="rounded-lg border border-[var(--rule)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--card)]">Load Sample</button>
              <button id="b64i-clear" type="button" class="rounded-lg border border-[var(--rule)] px-3 py-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)]">Clear</button>
            </div>
          </div>
          <div class="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div class="space-y-3">
              <label class="block text-xs font-semibold text-[var(--muted)]">Paste Base64 String(s) or Data URL(s) — one per line for batch</label>
              <textarea id="b64i-input" rows="8" placeholder="Paste raw Base64 or data:image/png;base64,... (one per line for multiple images)" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs outline-none focus:border-[var(--accent)]"></textarea>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label class="text-xs font-semibold text-[var(--muted)] block">File Name:
                  <input id="b64i-name" type="text" value="hivly-decoded" placeholder="hivly-decoded" class="mt-1 w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-[var(--accent)]" />
                </label>
                <label class="text-xs font-semibold text-[var(--muted)] block">Output Format:
                  <select id="b64i-fmt" class="mt-1 w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold">
                    <option value="orig">Original Detected</option>
                    <option value="image/png">PNG (.png)</option>
                    <option value="image/jpeg">JPEG (.jpg)</option>
                    <option value="image/webp">WebP (.webp)</option>
                    <option value="image/bmp">BMP (.bmp)</option>
                  </select>
                </label>
              </div>
              <div class="flex flex-wrap items-center gap-3">
                <button id="b64i-dl" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 disabled:opacity-40" disabled>Download Image</button>
                <button id="b64i-copy" type="button" class="rounded-lg border border-[var(--rule)] px-3 py-2 text-xs font-semibold hover:bg-[var(--bg)] disabled:opacity-40" disabled>Copy Data URL</button>
              </div>
              <p id="b64i-status" class="text-xs text-[var(--muted)]">Waiting for Base64 input...</p>
            </div>
            <div id="b64i-preview-box" class="flex flex-col items-center justify-center rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 min-h-[260px] max-h-[380px] overflow-y-auto" style="background-image:linear-gradient(45deg,rgba(128,128,128,0.12) 25%,transparent 25%),linear-gradient(-45deg,rgba(128,128,128,0.12) 25%,transparent 25%),linear-gradient(45deg,transparent 75%,rgba(128,128,128,0.12) 75%),linear-gradient(-45deg,transparent 75%,rgba(128,128,128,0.12) 75%);background-size:16px 16px;background-position:0 0,0 8px,8px -8px,-8px 0;">
              <div id="b64i-grid" class="grid grid-cols-1 gap-3 w-full place-items-center hidden"></div>
              <span id="b64i-empty" class="text-xs text-[var(--muted)]">Decoded image preview(s) will appear here</span>
            </div>
          </div>
        </div>
      `;

      const inp = island.querySelector('#b64i-input');
      const nameInp = island.querySelector('#b64i-name');
      const fmtSel = island.querySelector('#b64i-fmt');
      const dlBtn = island.querySelector('#b64i-dl');
      const copyBtn = island.querySelector('#b64i-copy');
      const statusEl = island.querySelector('#b64i-status');
      const gridEl = island.querySelector('#b64i-grid');
      const emptyEl = island.querySelector('#b64i-empty');

      const detectMime = (raw) => {
        if (raw.startsWith('iVBORw0KGgo')) return 'image/png';
        if (raw.startsWith('/9j/')) return 'image/jpeg';
        if (raw.startsWith('R0lGOD')) return 'image/gif';
        if (raw.startsWith('UklGR')) return 'image/webp';
        if (raw.startsWith('Qk')) return 'image/bmp';
        if (raw.startsWith('PHN2Zy') || raw.startsWith('PD94bWw')) return 'image/svg+xml';
        return 'image/png';
      };

      let decodedItems = [];

      const loadImg = (src) => new Promise((resolve, reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = () => reject(new Error('Invalid Base64 image'));
        im.src = src;
      });

      const decode = async () => {
        const lines = (inp.value || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
        if (!lines.length) {
          decodedItems = [];
          gridEl.innerHTML = '';
          gridEl.classList.add('hidden');
          emptyEl.classList.remove('hidden');
          dlBtn.disabled = true;
          copyBtn.disabled = true;
          dlBtn.textContent = 'Download Image';
          statusEl.textContent = 'Waiting for Base64 input...';
          return;
        }
        const results = [];
        for (const line of lines) {
          const m = line.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);
          const mime = m ? m[1] : detectMime(line.replace(/\s+/g, ''));
          const b64 = (m ? m[2] : line).replace(/\s+/g, '');
          const dataUrl = `data:${mime};base64,${b64}`;
          try {
            const img = await loadImg(dataUrl);
            results.push({ img, dataUrl, mime, w: img.naturalWidth, h: img.naturalHeight });
          } catch (_) {}
        }
        decodedItems = results;
        if (!results.length) {
          gridEl.innerHTML = '';
          gridEl.classList.add('hidden');
          emptyEl.classList.remove('hidden');
          dlBtn.disabled = true;
          copyBtn.disabled = true;
          statusEl.textContent = 'Invalid Base64 image data.';
          return;
        }
        gridEl.innerHTML = '';
        results.forEach((item, idx) => {
          const card = document.createElement('div');
          card.className = 'flex flex-col items-center gap-1 p-2 rounded-lg bg-[var(--card)]/80 border border-[var(--rule)]';
          const im = document.createElement('img');
          im.src = item.dataUrl;
          im.alt = `Decoded ${idx + 1}`;
          im.className = 'max-h-56 max-w-full rounded shadow';
          const cap = document.createElement('span');
          cap.className = 'text-[11px] text-[var(--muted)]';
          cap.textContent = `#${idx + 1} · ${item.mime} · ${item.w}×${item.h}px`;
          card.appendChild(im);
          card.appendChild(cap);
          gridEl.appendChild(card);
        });
        gridEl.className = `grid ${results.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'} gap-3 w-full place-items-center`;
        emptyEl.classList.add('hidden');
        dlBtn.disabled = false;
        copyBtn.disabled = false;
        dlBtn.textContent = results.length > 1 ? `Download All (${results.length})` : 'Download Image';
        statusEl.textContent = `Decoded ${results.length} image${results.length > 1 ? 's' : ''} ready to download.`;
      };

      const renderToBlob = (item, targetFmt) => new Promise((resolve) => {
        const target = targetFmt === 'orig' ? item.mime : targetFmt;
        const ext = (target.split('/')[1] || 'png').replace('jpeg', 'jpg').replace('svg+xml', 'svg');
        if (targetFmt === 'orig' || target === 'image/svg+xml') {
          fetch(item.dataUrl).then(r => r.blob()).then(blob => resolve({ blob, ext }));
          return;
        }
        const cv = document.createElement('canvas');
        cv.width = item.w || 300;
        cv.height = item.h || 300;
        const ctx = cv.getContext('2d');
        if (target === 'image/jpeg' || target === 'image/bmp') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, cv.width, cv.height);
        }
        ctx.drawImage(item.img, 0, 0);
        cv.toBlob((blob) => resolve({ blob, ext }), target, 0.92);
      });

      const triggerDownload = (blob, filename) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1000);
      };

      inp.oninput = decode;
      island.querySelector('#b64i-clear').onclick = () => { inp.value = ''; decode(); };
      island.querySelector('#b64i-sample').onclick = () => {
        const makeSample = (label, bg) => {
          const c = document.createElement('canvas');
          c.width = 320; c.height = 160;
          const ctx = c.getContext('2d');
          ctx.fillStyle = bg; ctx.fillRect(0, 0, 320, 160);
          ctx.fillStyle = '#f59e0b'; ctx.font = 'bold 24px sans-serif'; ctx.fillText(label, 68, 88);
          return c.toDataURL('image/png');
        };
        inp.value = `${makeSample('Hivly Base64 #1', '#1c1917')}\n${makeSample('Hivly Base64 #2', '#0f172a')}`;
        decode();
      };
      copyBtn.onclick = async () => {
        if (!decodedItems.length) return;
        await navigator.clipboard.writeText(decodedItems.map(d => d.dataUrl).join('\n')).catch(() => {});
        copyBtn.textContent = 'Copied!';
        setTimeout(() => { copyBtn.textContent = 'Copy Data URL'; }, 1200);
      };
      dlBtn.onclick = async () => {
        if (!decodedItems.length) return;
        const baseName = (nameInp.value || 'hivly-decoded').trim().replace(/[^a-zA-Z0-9._-]+/g, '-') || 'hivly-decoded';
        const fmt = fmtSel.value;
        for (let i = 0; i < decodedItems.length; i++) {
          const { blob, ext } = await renderToBlob(decodedItems[i], fmt);
          if (!blob) continue;
          const fname = decodedItems.length > 1 ? `${baseName}-${i + 1}.${ext}` : `${baseName}.${ext}`;
          triggerDownload(blob, fname);
        }
      };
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

      const YTM_TPLS = [
        { id: 'cyber', name: 'Cyberpunk', c1: '#0f172a', c2: '#3b0764', badge: '#f59e0b', sub: '#38bdf8', txt: '#ffffff' },
        { id: 'sunset', name: 'Sunset', c1: '#450a0a', c2: '#be123c', badge: '#fde047', sub: '#fdba74', txt: '#ffffff' },
        { id: 'emerald', name: 'Emerald', c1: '#022c22', c2: '#065f46', badge: '#34d399', sub: '#a7f3d0', txt: '#ffffff' },
        { id: 'dark', name: 'Midnight', c1: '#09090b', c2: '#18181b', badge: '#f59e0b', sub: '#94a3b8', txt: '#ffffff' },
        { id: 'honeycomb', name: 'Honeycomb', c1: '#120f08', c2: '#78350f', badge: '#fbbb1f', sub: '#fde68a', txt: '#fffbeb' },
        { id: 'neonred', name: 'Breaking Red', c1: '#18181b', c2: '#991b1b', badge: '#ef4444', sub: '#fca5a5', txt: '#ffffff' },
        { id: 'electric', name: 'Electric Blue', c1: '#0c4a6e', c2: '#1d4ed8', badge: '#38bdf8', sub: '#bae6fd', txt: '#ffffff' },
        { id: 'boldyellow', name: 'Creator Gold', c1: '#111827', c2: '#1f2937', badge: '#facc15', sub: '#facc15', txt: '#ffffff' },
        { id: 'crimsonvs', name: 'VS Split', c1: '#7f1d1d', c2: '#1e3a8a', badge: '#ffffff', sub: '#fde047', txt: '#ffffff' },
        { id: 'ocean', name: 'Deep Ocean', c1: '#082f49', c2: '#0369a1', badge: '#22d3ee', sub: '#7dd3fc', txt: '#f0f9ff' },
        { id: 'forest', name: 'Forest', c1: '#052e16', c2: '#166534', badge: '#a3e635', sub: '#bef264', txt: '#f7fee7' },
        { id: 'light', name: 'Clean Light', c1: '#f8fafc', c2: '#e2e8f0', badge: '#0f172a', sub: '#2563eb', txt: '#0f172a' },
        { id: 'violet', name: 'Violet Storm', c1: '#2e1065', c2: '#6d28d9', badge: '#e879f9', sub: '#ddd6fe', txt: '#ffffff' },
        { id: 'synth', name: 'Retro Synth', c1: '#311042', c2: '#db2777', badge: '#22d3ee', sub: '#fde047', txt: '#ffffff' },
        { id: 'coral', name: 'Coral Pop', c1: '#881337', c2: '#f43f5e', badge: '#fff1f2', sub: '#fecdd3', txt: '#ffffff' },
        { id: 'obsidian', name: 'Obsidian Pro', c1: '#0a0a0a', c2: '#262626', badge: '#ffffff', sub: '#d4d4d8', txt: '#fafafa' }
      ];
      let activeTpl = YTM_TPLS[0];
      const ytmPos = {
        badge: { x: 80, y: 100 },
        title: { x: 80, y: 180 },
        sub: { x: 80, y: 275 }
      };
      let ytmBoxes = {};
      let ytmDrag = null;
      let ytmOff = { x: 0, y: 0 };

      const themeSel = document.getElementById('ytm-bg-theme');
      if (themeSel && !document.getElementById('ytm-tpl-grid')) {
        const wrap = document.createElement('div');
        wrap.id = 'ytm-tpl-grid';
        wrap.className = 'space-y-1.5';
        wrap.innerHTML = `
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-[var(--muted)]">Design Templates (${YTM_TPLS.length})</span>
            <span class="text-[10px] text-[var(--muted)]">Drag badge, title, or subtitle on preview</span>
          </div>
          <div class="grid grid-cols-4 gap-1.5 max-h-28 overflow-y-auto">
            ${YTM_TPLS.map((t) => `<button type="button" class="ytm-tpl-btn rounded-lg border border-[var(--rule)] px-2 py-1 text-[10px] font-bold truncate cursor-pointer" data-tpl="${t.id}" style="background:linear-gradient(135deg,${t.c1},${t.c2});color:${t.txt}">${t.name}</button>`).join('')}
          </div>
        `;
        themeSel.parentElement.parentElement.after(wrap);
        wrap.querySelectorAll('.ytm-tpl-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            activeTpl = YTM_TPLS.find((x) => x.id === btn.dataset.tpl) || YTM_TPLS[0];
            drawYtThumbnail();
          });
        });
      }

      function drawYtThumbnail() {
        const title = (document.getElementById('ytm-title').value || 'YOUR TITLE HERE').toUpperCase();
        const subtitle = (document.getElementById('ytm-sub').value || '').toUpperCase();
        const badge = (document.getElementById('ytm-badge').value || '').toUpperCase();
        const theme = document.getElementById('ytm-bg-theme').value;
        const tpl = YTM_TPLS.find((x) => x.id === theme) || activeTpl;
        ytmBoxes = {};

        if (bgImg) {
          ctx2d.drawImage(bgImg, 0, 0, 1280, 720);
          ctx2d.fillStyle = 'rgba(0, 0, 0, 0.45)';
          ctx2d.fillRect(0, 0, 1280, 720);
        } else {
          const grad = ctx2d.createLinearGradient(0, 0, 1280, 720);
          grad.addColorStop(0, tpl.c1);
          grad.addColorStop(1, tpl.c2);
          ctx2d.fillStyle = grad;
          ctx2d.fillRect(0, 0, 1280, 720);
        }

        if (badge) {
          ctx2d.font = 'bold 32px system-ui, sans-serif';
          const bW = ctx2d.measureText(badge).width + 36;
          ctx2d.fillStyle = tpl.badge;
          ctx2d.beginPath();
          ctx2d.roundRect(ytmPos.badge.x, ytmPos.badge.y, bW, 54, 12);
          ctx2d.fill();
          ctx2d.fillStyle = tpl.id === 'light' || tpl.id === 'obsidian' || tpl.id === 'crimsonvs' || tpl.id === 'coral' ? (tpl.id === 'light' ? '#ffffff' : '#000000') : '#000000';
          ctx2d.textBaseline = 'middle';
          ctx2d.fillText(badge, ytmPos.badge.x + 18, ytmPos.badge.y + 27);
          ytmBoxes.badge = { x: ytmPos.badge.x, y: ytmPos.badge.y, w: bW, h: 54 };
        }

        ctx2d.font = '900 76px system-ui, sans-serif';
        ctx2d.fillStyle = tpl.txt;
        ctx2d.shadowColor = 'rgba(0,0,0,0.65)';
        ctx2d.shadowBlur = 16;
        ctx2d.shadowOffsetY = 4;
        ctx2d.textBaseline = 'top';
        ctx2d.fillText(title, ytmPos.title.x, ytmPos.title.y);
        ytmBoxes.title = { x: ytmPos.title.x, y: ytmPos.title.y, w: Math.max(180, ctx2d.measureText(title).width), h: 82 };

        if (subtitle) {
          ctx2d.font = '800 48px system-ui, sans-serif';
          ctx2d.fillStyle = tpl.sub;
          ctx2d.fillText(subtitle, ytmPos.sub.x, ytmPos.sub.y);
          ytmBoxes.sub = { x: ytmPos.sub.x, y: ytmPos.sub.y, w: Math.max(140, ctx2d.measureText(subtitle).width), h: 54 };
        }
        ctx2d.shadowColor = 'transparent';
      }

      canvas.style.touchAction = 'none';
      canvas.style.cursor = 'move';
      const getYtmPt = (e) => {
        const r = canvas.getBoundingClientRect();
        return { x: ((e.clientX - r.left) / Math.max(1, r.width)) * 1280, y: ((e.clientY - r.top) / Math.max(1, r.height)) * 720 };
      };
      canvas.addEventListener('pointerdown', (e) => {
        const pt = getYtmPt(e);
        for (const k of ['badge', 'title', 'sub']) {
          const b = ytmBoxes[k];
          if (b && pt.x >= b.x - 16 && pt.x <= b.x + b.w + 16 && pt.y >= b.y - 16 && pt.y <= b.y + b.h + 16) {
            ytmDrag = k;
            ytmOff = { x: pt.x - ytmPos[k].x, y: pt.y - ytmPos[k].y };
            try { canvas.setPointerCapture(e.pointerId); } catch {}
            e.preventDefault();
            break;
          }
        }
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!ytmDrag) return;
        const pt = getYtmPt(e);
        ytmPos[ytmDrag] = { x: Math.max(20, Math.min(1200, pt.x - ytmOff.x)), y: Math.max(20, Math.min(680, pt.y - ytmOff.y)) };
        drawYtThumbnail();
      });
      const endYtm = () => { ytmDrag = null; };
      canvas.addEventListener('pointerup', endYtm);
      canvas.addEventListener('pointercancel', endYtm);

      ['ytm-title', 'ytm-sub', 'ytm-badge'].forEach(id => document.getElementById(id).oninput = drawYtThumbnail);
      if (themeSel) themeSel.onchange = () => {
        activeTpl = YTM_TPLS.find((x) => x.id === themeSel.value) || activeTpl;
        drawYtThumbnail();
      };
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
      const dropZone = island.querySelector('div.border-dashed');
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
      const userPassInp = island.querySelector('input[placeholder*="open the PDF"], input[type="password"]');
      const ownerPassInp = island.querySelector('input[placeholder*="full control"]') || island.querySelectorAll('input[type="password"]')[1];
      const actionBtn = Array.from(island.querySelectorAll('button')).find(b => b.textContent.includes('Protect'));
      let selectedFiles = [];

      function updateBtn() {
        const hasPass = (userPassInp && userPassInp.value.trim()) || (ownerPassInp && ownerPassInp.value.trim());
        if (actionBtn) actionBtn.disabled = !(selectedFiles.length > 0 && hasPass);
      }

      const handleProtectSelection = (files) => {
        selectedFiles = Array.from(files);
        const dropText = island.querySelector('p.text-lg') || island.querySelector('p');
        if (dropText) dropText.textContent = `Selected ${selectedFiles.length} PDF: ${selectedFiles.map(f => f.name).join(', ')}`;
        syncProtectStatus();
      };

      if (dropZone && !dropZone.dataset.boundProtect) {
        dropZone.dataset.boundProtect = 'true';
        dropZone.style.cursor = 'pointer';
        dropZone.onclick = (e) => { if (e.target !== fileInput && (!chooseBtn || !chooseBtn.contains(e.target))) fileInput.click(); };
        dropZone.ondragover = (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent)'; };
        dropZone.ondragleave = () => { dropZone.style.borderColor = ''; };
        dropZone.ondrop = (e) => { e.preventDefault(); dropZone.style.borderColor = ''; if (e.dataTransfer?.files?.length) handleProtectSelection(e.dataTransfer.files); };
      }
      if (chooseBtn && chooseBtn !== actionBtn) {
        chooseBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); fileInput.click(); };
      }
      fileInput.onchange = () => { if (fileInput.files && fileInput.files.length) handleProtectSelection(fileInput.files); };

      if (userPassInp) userPassInp.oninput = updateBtn;
      let protectStatusEl = document.getElementById('protect-pdf-status');
      if (!protectStatusEl) {
        protectStatusEl = document.createElement('p');
        protectStatusEl.id = 'protect-pdf-status';
        protectStatusEl.className = 'mt-3 text-xs font-semibold text-[var(--muted)]';
        island.appendChild(protectStatusEl);
      }

      function syncProtectStatus() {
        updateBtn();
        const pVal = (userPassInp && userPassInp.value.trim()) || (ownerPassInp && ownerPassInp.value.trim()) || '';
        const strength = pVal.length >= 12 ? 'Strong (12+ chars)' : (pVal.length >= 6 ? 'Moderate' : (pVal.length > 0 ? 'Short' : 'None entered'));
        protectStatusEl.textContent = selectedFiles.length
          ? `Ready to encrypt ${selectedFiles.length} PDF(s) · AES-256-GCM · Password: ${strength}`
          : (pVal ? `Password strength: ${strength} · AES-256-GCM ready — select a PDF above to encrypt.` : '');
      }

      if (userPassInp) userPassInp.addEventListener('input', syncProtectStatus);
      if (ownerPassInp) ownerPassInp.addEventListener('input', syncProtectStatus);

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
            protectStatusEl.textContent = `✅ Encrypted & downloaded ${selectedFiles.length} protected PDF(s).`;
            actionBtn.textContent = '✅ Protected & Downloaded!';
            setTimeout(() => { actionBtn.textContent = 'Protect and Download'; updateBtn(); }, 2500);
          } catch (err) {
            protectStatusEl.textContent = '❌ Encryption failed: ' + err.message;
            actionBtn.textContent = 'Protect and Download';
            updateBtn();
          }
        };
      }
      return true;
    }

    // AI & Image Metadata Stripper (/files/ai-metadata-remover/ or /files/metadata-remover/)
    if (path.includes('metadata-remover') || path.includes('ai-metadata')) {
      const interactiveArea = document.getElementById('tool-interactive-area');
      if (interactiveArea) {
        interactiveArea.innerHTML = `
          <div class="rounded-xl border-2 border-dashed border-[var(--rule)] bg-[var(--bg)] p-8 text-center transition-colors hover:border-[var(--accent)] cursor-pointer" id="aim-dropzone">
            <input id="aim-file-input" type="file" accept="image/png,image/jpeg,image/webp,image/*" multiple class="sr-only" />
            <p class="text-sm font-bold text-[var(--ink)]">Drop AI-generated or camera photos here</p>
            <p class="mt-1 text-xs text-[var(--muted)]">Scans PNG ComfyUI / A1111 prompt chunks & JPEG EXIF/GPS, then re-encodes clean files locally.</p>
            <button id="aim-choose-btn" type="button" class="mt-4 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Choose Photos</button>
          </div>
          <div id="aim-results" class="space-y-3"></div>`;
      }
      const dropZone = island.querySelector('div.border-dashed') || document.getElementById('aim-dropzone') || island;
      let fileInput = island.querySelector('input[type="file"]');
      if (!fileInput) {
        fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = 'image/*,.pdf';
        fileInput.multiple = true;
        fileInput.className = 'sr-only';
        dropZone.appendChild(fileInput);
      }
      const topClearBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'clear');
      const topRemoveAllBtn = Array.from(island.querySelectorAll('button')).find(b => /remove metadata from all/i.test(b.textContent || ''));
      let resultsEl = document.getElementById('aim-results');
      if (!resultsEl) {
        resultsEl = document.createElement('div');
        resultsEl.id = 'aim-results';
        resultsEl.className = 'mt-4 space-y-3 px-4 pb-4';
        island.appendChild(resultsEl);
      }
      let queuedFiles = [];

      function inspectAiChunks(u8) {
        const findings = [];
        const txt = (s, l) => Array.from(u8.slice(s, s + l)).map(c => c >= 32 && c < 127 ? String.fromCharCode(c) : ' ').join('');
        if (u8[0] === 0x89 && u8[1] === 0x50) {
          const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
          let off = 8;
          while (off + 12 <= u8.length) {
            const len = dv.getUint32(off);
            const t = txt(off + 4, 4);
            if (t === 'tEXt' || t === 'iTXt' || t === 'zTXt' || t === 'eXIf') {
              findings.push(`PNG ${t} chunk (${len} bytes): ${txt(off + 8, Math.min(len, 60)).trim()}`);
            }
            if (t === 'IEND') break;
            off += 12 + len;
          }
        } else if (u8[0] === 0xFF && u8[1] === 0xD8) {
          const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
          let p = 2;
          while (p + 4 < u8.length && u8[p] === 0xFF) {
            const m = u8[p + 1], l = dv.getUint16(p + 2);
            if (m === 0xE1) findings.push(`JPEG EXIF / XMP APP1 segment (${l} bytes)`);
            else if (m === 0xFE) findings.push(`JPEG COM comment segment (${l} bytes)`);
            p += 2 + l;
          }
        }
        return findings;
      }

      async function sanitizeFiles(files) {
        queuedFiles = Array.from(files);
        if (topClearBtn) topClearBtn.disabled = !queuedFiles.length;
        if (topRemoveAllBtn) topRemoveAllBtn.disabled = !queuedFiles.length;
        resultsEl.innerHTML = '';
        for (const file of queuedFiles) {
          const baseName = file.name.replace(/\.[^/.]+$/, '');
          if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
            try {
              const PDFLib = await loadPdfLib();
              const doc = await PDFLib.PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
              doc.setTitle(''); doc.setAuthor(''); doc.setSubject(''); doc.setKeywords([]); doc.setProducer(''); doc.setCreator('');
              const outBytes = await doc.save();
              const cleanBlob = new Blob([outBytes], { type: 'application/pdf' });
              const card = document.createElement('div');
              card.className = 'flex items-center justify-between gap-3 rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3 text-xs';
              card.innerHTML = `<span><strong>${escapeHtml(file.name)}</strong> — PDF document metadata cleared</span><button type="button" class="rounded-lg bg-[var(--accent)] px-3 py-1.5 font-bold text-[var(--accent-ink)]">Download Clean PDF</button>`;
              card.querySelector('button').onclick = () => downloadBlob(cleanBlob, `${baseName}.clean.pdf`);
              resultsEl.appendChild(card);
            } catch {}
            continue;
          }
          const u8 = new Uint8Array(await file.arrayBuffer());
          const findings = inspectAiChunks(u8);
          const url = URL.createObjectURL(file);
          await new Promise(resolve => {
            const img = new Image();
            img.onload = () => {
              const canvas = document.createElement('canvas');
              canvas.width = img.width;
              canvas.height = img.height;
              canvas.getContext('2d').drawImage(img, 0, 0);
              canvas.toBlob(blob => {
                URL.revokeObjectURL(url);
                if (blob) {
                  const card = document.createElement('div');
                  card.className = 'flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3 text-xs';
                  card.innerHTML = `
                    <div>
                      <p class="font-bold text-[var(--ink)]">✅ ${escapeHtml(file.name)} (${img.width}×${img.height})</p>
                      <p class="text-[var(--muted)]">${findings.length ? 'Stripped: ' + escapeHtml(findings.join(' · ')) : 'Sanitized cleanly via fresh pixel re-encode (0 EXIF/prompt chunks remain).'}</p>
                    </div>
                    <button type="button" class="rounded-lg bg-[var(--accent)] px-3 py-1.5 font-bold text-[var(--accent-ink)]">Download Clean PNG</button>`;
                  card.querySelector('button').onclick = () => downloadBlob(blob, `${baseName}.clean.png`);
                  resultsEl.appendChild(card);
                  downloadBlob(blob, `${baseName}.clean.png`);
                }
                resolve();
              }, 'image/png');
            };
            img.onerror = () => { URL.revokeObjectURL(url); resolve(); };
            img.src = url;
          });
        }
      }

      if (dropZone && !dropZone.dataset.boundMeta) {
        dropZone.dataset.boundMeta = 'true';
        dropZone.style.cursor = 'pointer';
        dropZone.onclick = (e) => { if (e.target !== fileInput) fileInput.click(); };
        dropZone.ondragover = (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent)'; };
        dropZone.ondragleave = () => { dropZone.style.borderColor = ''; };
        dropZone.ondrop = (e) => { e.preventDefault(); dropZone.style.borderColor = ''; if (e.dataTransfer?.files?.length) sanitizeFiles(e.dataTransfer.files); };
      }
      const chooseBtn = dropZone.querySelector('#aim-choose-btn') || dropZone.querySelector('button');
      if (chooseBtn) chooseBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); fileInput.click(); };
      fileInput.onchange = () => { if (fileInput.files && fileInput.files.length) sanitizeFiles(fileInput.files); };
      if (topClearBtn) topClearBtn.onclick = () => { queuedFiles = []; resultsEl.innerHTML = ''; topClearBtn.disabled = true; if (topRemoveAllBtn) topRemoveAllBtn.disabled = true; };
      if (topRemoveAllBtn) topRemoveAllBtn.onclick = () => { if (queuedFiles.length) sanitizeFiles(queuedFiles); };
      return true;
    }

    // Unlock PDF (/pdf/unlock-pdf/)
    if (path.includes('unlock-pdf')) {
      const dropZone = island.querySelector('div.border-dashed');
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

      const handleUnlockSelect = (file) => {
        selectedFile = file;
        statusEl.textContent = `Selected PDF: ${selectedFile.name} (${(selectedFile.size / 1024).toFixed(1)} KB)`;
        syncState();
      };
      if (dropZone && !dropZone.dataset.boundUnlock) {
        dropZone.dataset.boundUnlock = 'true';
        dropZone.style.cursor = 'pointer';
        dropZone.onclick = (e) => { if (e.target !== fileInput && (!chooseBtn || !chooseBtn.contains(e.target))) fileInput.click(); };
        dropZone.ondragover = (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent)'; };
        dropZone.ondragleave = () => { dropZone.style.borderColor = ''; };
        dropZone.ondrop = (e) => { e.preventDefault(); dropZone.style.borderColor = ''; if (e.dataTransfer?.files?.[0]) handleUnlockSelect(e.dataTransfer.files[0]); };
      }
      if (chooseBtn && chooseBtn !== actionBtn) {
        chooseBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); fileInput.click(); };
      }
      fileInput.onchange = () => { if (fileInput.files && fileInput.files.length) handleUnlockSelect(fileInput.files[0]); };
      if (passInp) passInp.oninput = () => {
        syncState();
        if (!selectedFile) {
          const pv = (passInp.value || '').trim();
          statusEl.textContent = pv ? `Decryption password entered (${pv.length} chars) — select your protected PDF above to unlock.` : '';
        }
      };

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

    // Mobile Wallpaper Generator (/image/mobile-wallpaper-generator/)
    if (path.includes('mobile-wallpaper-generator')) {
      const canvas = island.querySelector('canvas');
      if (canvas) {
        const deviceSel = island.querySelector('select');
        const modeBtns = Array.from(island.querySelectorAll('button')).filter(b => /^(solid|gradient)$/i.test((b.textContent || '').trim()));
        const colorInps = island.querySelectorAll('input[type="color"]');
        const angleInp = island.querySelector('input[type="range"]');
        const angleBadge = angleInp?.parentElement?.querySelector('.font-mono');
        const textInp = island.querySelector('textarea, input[type="text"]');
        const dlBtn = Array.from(island.querySelectorAll('button')).find(b => /download/i.test(b.textContent || ''));

        const deviceDims = {
          'iPhone 15 Pro Max': [1290, 2796],
          'iPhone 15 / 14': [1179, 2556],
          'iPhone SE': [750, 1334],
          'Pixel 8': [1080, 2400],
          'Galaxy S24': [1080, 2340],
          'Android FHD+': [1080, 1920],
          'iPad Pro 12.9': [2048, 2732]
        };
        let bgMode = 'gradient';
        let textPos = { x: 0.5, y: 0.5 };
        let isDraggingText = false;

        const WALL_TPLS = [
          { name: 'Honeycomb', c1: '#120f08', c2: '#fbbb1f', deg: 145 },
          { name: 'Sunset', c1: '#7c2d12', c2: '#be185d', deg: 135 },
          { name: 'Ocean', c1: '#082f49', c2: '#0284c7', deg: 160 },
          { name: 'Aurora', c1: '#064e3b', c2: '#6d28d9', deg: 125 },
          { name: 'Cyber', c1: '#020617', c2: '#22d3ee', deg: 150 },
          { name: 'Mint', c1: '#065f46', c2: '#34d399', deg: 140 },
          { name: 'Obsidian', c1: '#09090b', c2: '#27272a', deg: 180 },
          { name: 'Warm Sand', c1: '#f5efe0', c2: '#d97706', deg: 135 },
          { name: 'Rose Gold', c1: '#4c0519', c2: '#fb7185', deg: 145 },
          { name: 'Forest', c1: '#052e16', c2: '#65a30d', deg: 155 },
          { name: 'Midnight', c1: '#0f172a', c2: '#312e81', deg: 145 },
          { name: 'Lavender', c1: '#2e1065', c2: '#c084fc', deg: 130 },
          { name: 'Coral', c1: '#9f1239', c2: '#fb923c', deg: 140 },
          { name: 'Slate', c1: '#1e293b', c2: '#64748b', deg: 165 },
          { name: 'Amber', c1: '#451a03', c2: '#f59e0b', deg: 145 },
          { name: 'Mono', c1: '#18181b', c2: '#71717a', deg: 180 }
        ];

        if (!island.querySelector('#wall-tpl-grid') && textInp?.parentElement) {
          const wWrap = document.createElement('div');
          wWrap.id = 'wall-tpl-grid';
          wWrap.className = 'space-y-1.5 pt-2';
          wWrap.innerHTML = `
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-[var(--muted)]">Wallpaper Templates (${WALL_TPLS.length})</span>
              <span class="text-[10px] text-[var(--muted)]">Drag text on preview to move</span>
            </div>
            <div class="grid grid-cols-4 gap-1.5">
              ${WALL_TPLS.map((t, idx) => `<button type="button" class="wall-tpl-btn rounded-lg border border-[var(--rule)] px-2 py-1 text-[10px] font-bold text-white truncate cursor-pointer" data-idx="${idx}" style="background:linear-gradient(${t.deg}deg,${t.c1},${t.c2})">${t.name}</button>`).join('')}
            </div>
          `;
          textInp.parentElement.after(wWrap);
          wWrap.querySelectorAll('.wall-tpl-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
              const t = WALL_TPLS[Number(btn.dataset.idx)];
              if (!t) return;
              bgMode = 'gradient';
              if (colorInps[0]) colorInps[0].value = t.c1;
              if (colorInps[1]) colorInps[1].value = t.c2;
              if (angleInp) angleInp.value = String(t.deg);
              syncModeBtns();
              renderWallpaper();
            });
          });
        }

        const syncModeBtns = () => {
          modeBtns.forEach(b => {
            const active = (b.textContent || '').trim().toLowerCase() === bgMode;
            b.className = active
              ? 'flex-1 rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
              : 'flex-1 rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors border-[var(--rule)] text-[var(--ink)] hover:bg-[var(--bg)]';
          });
        };

        const renderWallpaper = () => {
          const [w, h] = deviceDims[deviceSel?.value] || [1290, 2796];
          canvas.width = w;
          canvas.height = h;
          canvas.style.aspectRatio = `${w} / ${h}`;
          const ctx = canvas.getContext('2d');
          const c1 = colorInps[0]?.value || '#1b2640';
          const c2 = colorInps[1]?.value || '#e3974b';
          const deg = parseFloat(angleInp?.value) || 145;
          if (angleBadge) angleBadge.textContent = `${Math.round(deg)}°`;

          if (bgMode === 'solid') {
            ctx.fillStyle = c1;
            ctx.fillRect(0, 0, w, h);
          } else {
            const rad = ((deg - 90) * Math.PI) / 180;
            const cx = w / 2, cy = h / 2;
            const len = Math.hypot(w, h) / 2;
            const g = ctx.createLinearGradient(
              cx - Math.cos(rad) * len, cy - Math.sin(rad) * len,
              cx + Math.cos(rad) * len, cy + Math.sin(rad) * len
            );
            g.addColorStop(0, c1);
            g.addColorStop(1, c2);
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);
          }

          const txt = (textInp?.value || '').trim();
          if (txt) {
            ctx.save();
            ctx.fillStyle = '#ffffff';
            ctx.shadowColor = 'rgba(0,0,0,0.35)';
            ctx.shadowBlur = Math.round(w * 0.025);
            const fs = Math.round(w * (txt.length <= 4 ? 0.18 : (txt.length <= 16 ? 0.085 : 0.055)));
            ctx.font = `700 ${fs}px system-ui, -apple-system, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const lines = txt.split('\n');
            const lh = fs * 1.25;
            const startY = h * textPos.y - ((lines.length - 1) * lh) / 2;
            lines.forEach((ln, idx) => ctx.fillText(ln, w * textPos.x, startY + idx * lh, w * 0.86));
            ctx.restore();
          }
        };

        canvas.style.touchAction = 'none';
        canvas.style.cursor = 'move';
        canvas.addEventListener('pointerdown', (e) => {
          isDraggingText = true;
          const r = canvas.getBoundingClientRect();
          textPos = { x: Math.max(0.1, Math.min(0.9, (e.clientX - r.left) / Math.max(1, r.width))), y: Math.max(0.1, Math.min(0.9, (e.clientY - r.top) / Math.max(1, r.height))) };
          try { canvas.setPointerCapture(e.pointerId); } catch {}
          renderWallpaper();
        });
        canvas.addEventListener('pointermove', (e) => {
          if (!isDraggingText) return;
          const r = canvas.getBoundingClientRect();
          textPos = { x: Math.max(0.1, Math.min(0.9, (e.clientX - r.left) / Math.max(1, r.width))), y: Math.max(0.1, Math.min(0.9, (e.clientY - r.top) / Math.max(1, r.height))) };
          renderWallpaper();
        });
        const endWall = () => { isDraggingText = false; };
        canvas.addEventListener('pointerup', endWall);
        canvas.addEventListener('pointercancel', endWall);

        modeBtns.forEach(b => {
          b.onclick = () => {
            bgMode = (b.textContent || '').trim().toLowerCase();
            syncModeBtns();
            renderWallpaper();
          };
        });
        island.addEventListener('input', renderWallpaper);
        island.addEventListener('change', renderWallpaper);
        if (dlBtn) {
          dlBtn.onclick = () => {
            canvas.toBlob(blob => {
              if (blob) downloadBlob(blob, `wallpaper-${canvas.width}x${canvas.height}.png`);
            }, 'image/png');
          };
        }
        syncModeBtns();
        renderWallpaper();
        return true;
      }
    }

    // Fake Instagram Post Generator (/image/fake-instagram-post-generator/)
    if (path.includes('fake-instagram-post-generator')) {
      const cols = island.querySelector('.grid.gap-6');
      const formCol = cols?.children?.[0];
      const previewCol = cols?.children?.[1];
      const card = previewCol?.querySelector('.max-w-\\[470px\\]') || previewCol?.querySelector('div > div');
      if (formCol && card) {
        const textInps = formCol.querySelectorAll('input:not([type="file"]):not([type="number"]):not([type="checkbox"])');
        const fileInps = formCol.querySelectorAll('input[type="file"]');
        const numInps = formCol.querySelectorAll('input[type="number"]');
        const checks = formCol.querySelectorAll('input[type="checkbox"]');
        const captionTa = formCol.querySelector('textarea');
        const dlBtn = formCol.querySelector('button');
        let avatarUrl = '', postUrl = '';

        const renderIg = () => {
          const username = textInps[0]?.value || 'janedoe';
          const location = textInps[1]?.value || '';
          const commentUser = textInps[2]?.value || 'alex.p';
          const topComment = textInps[3]?.value || '';
          const timestamp = textInps[4]?.value || '2 HOURS AGO';
          const caption = captionTa?.value || '';
          const likes = Number(numInps[0]?.value || 0).toLocaleString('en-US');
          const commentsCnt = Number(numInps[1]?.value || 0).toLocaleString('en-US');
          const verified = !!checks[0]?.checked;
          const dark = !!checks[1]?.checked;

          if (dark) card.removeAttribute('data-paper-sheet');
          else card.setAttribute('data-paper-sheet', 'true');

          const bg = dark ? '#000000' : '#ffffff';
          const fg = dark ? '#f5f5f5' : '#000000';
          const muted = dark ? '#a8a8a8' : '#737373';
          const border = dark ? '#262626' : '#dbdbdb';
          card.style.cssText = `background:${bg};border-color:${border};color:${fg};`;

          card.innerHTML = `
            <div class="flex items-center gap-2.5 px-3.5 py-2.5">
              ${avatarUrl
                ? `<img src="${avatarUrl}" alt="" class="h-8 w-8 shrink-0 rounded-full object-cover"/>`
                : `<span class="grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold" style="background:#334155;color:#ffffff">${escapeHtml((username[0] || 'J').toUpperCase())}</span>`}
              <div class="min-w-0 flex-1 leading-tight">
                <div class="flex items-center gap-1">
                  <span class="text-sm font-semibold" style="color:${fg}">${escapeHtml(username)}</span>
                  ${verified ? `<svg aria-label="Verified" class="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24"><circle cx="12" cy="12" fill="#3897f0" r="10"/><path d="M9 12.5l2 2 4-4.5" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg>` : ''}
                </div>
                ${location ? `<span class="block truncate text-xs" style="color:${muted}">${escapeHtml(location)}</span>` : ''}
              </div>
              <span class="text-lg leading-none" style="color:${fg}">⋯</span>
            </div>
            <div class="aspect-square w-full overflow-hidden">
              ${postUrl
                ? `<img src="${postUrl}" alt="" class="h-full w-full object-cover"/>`
                : `<div class="h-full w-full" style="background:linear-gradient(135deg,#f9ce34,#ee2a7b 50%,#6228d7)"></div>`}
            </div>
            <div class="flex items-center gap-4 px-3.5 pb-1 pt-3" style="color:${fg}">
              <svg aria-hidden="true" class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.49 4.04 3 5.5l7 7Z"/></svg>
              <svg aria-hidden="true" class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
              <svg aria-hidden="true" class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
              <span class="flex-1"></span>
              <svg aria-hidden="true" class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
            </div>
            <div class="px-3.5 pb-3.5 pt-1" style="color:${fg}">
              <p class="text-sm font-semibold">${likes} likes</p>
              ${caption ? `<p class="mt-1 text-sm leading-snug"><span class="font-semibold">${escapeHtml(username)}</span> ${escapeHtml(caption)}</p>` : ''}
              ${topComment ? `<p class="mt-1 text-sm leading-snug"><span class="font-semibold">${escapeHtml(commentUser)}</span> ${escapeHtml(topComment)}</p>` : ''}
              <p class="mt-1 text-sm" style="color:${muted}">View all ${commentsCnt} comments</p>
              <p class="mt-1 text-[11px] uppercase tracking-wide" style="color:${muted}">${escapeHtml(timestamp)}</p>
            </div>`;
        };

        if (fileInps[0]) fileInps[0].onchange = () => {
          const f = fileInps[0].files?.[0];
          if (f) { const r = new FileReader(); r.onload = () => { avatarUrl = String(r.result || ''); renderIg(); }; r.readAsDataURL(f); }
        };
        if (fileInps[1]) fileInps[1].onchange = () => {
          const f = fileInps[1].files?.[0];
          if (f) { const r = new FileReader(); r.onload = () => { postUrl = String(r.result || ''); renderIg(); }; r.readAsDataURL(f); }
        };
        formCol.addEventListener('input', renderIg);
        formCol.addEventListener('change', renderIg);
        if (dlBtn) {
          dlBtn.onclick = async () => {
            const username = textInps[0]?.value || 'janedoe';
            const location = textInps[1]?.value || '';
            const commentUser = textInps[2]?.value || 'alex.p';
            const topComment = textInps[3]?.value || '';
            const timestamp = textInps[4]?.value || '2 HOURS AGO';
            const caption = captionTa?.value || '';
            const likesCount = Number(numInps[0]?.value || 0).toLocaleString('en-US');
            const commentsCnt = Number(numInps[1]?.value || 0).toLocaleString('en-US');
            const verified = !!checks[0]?.checked;
            const dark = !!checks[1]?.checked;

            const width = 1080;
            const c = document.createElement('canvas');
            c.width = width;
            const cx = c.getContext('2d');

            const bg = dark ? '#000000' : '#ffffff';
            const fg = dark ? '#f5f5f5' : '#000000';
            const muted = dark ? '#a8a8a8' : '#737373';

            const wrapWords = (str, maxW, font) => {
              cx.font = font;
              const words = str.split(/\s+/).filter(Boolean);
              const lines = [];
              let cur = '';
              for (const w of words) {
                const test = cur ? cur + ' ' + w : w;
                if (cx.measureText(test).width > maxW && cur) {
                  lines.push(cur);
                  cur = w;
                } else {
                  cur = test;
                }
              }
              if (cur) lines.push(cur);
              return lines;
            };

            const maxTextW = width - 80;
            const captionLines = caption ? wrapWords(`${username} ${caption}`, maxTextW, '400 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif') : [];
            const commentLines = topComment ? wrapWords(`${commentUser} ${topComment}`, maxTextW, '400 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif') : [];

            let totalH = 140 + 1080 + 90 + 45;
            if (captionLines.length) totalH += captionLines.length * 40 + 10;
            if (commentLines.length) totalH += commentLines.length * 40 + 10;
            totalH += 40 + 45 + 50;
            c.height = totalH;

            cx.fillStyle = bg;
            cx.fillRect(0, 0, width, c.height);

            const loadImg = src => new Promise(res => {
              if (!src) return res(null);
              const img = new Image();
              img.crossOrigin = 'anonymous';
              img.onload = () => res(img);
              img.onerror = () => res(null);
              img.src = src;
            });

            const [avatarImg, postImg] = await Promise.all([loadImg(avatarUrl), loadImg(postUrl)]);

            const avX = 75, avY = 70, avR = 40;
            if (avatarImg) {
              cx.save();
              cx.beginPath();
              cx.arc(avX, avY, avR, 0, Math.PI * 2);
              cx.clip();
              cx.drawImage(avatarImg, avX - avR, avY - avR, avR * 2, avR * 2);
              cx.restore();
            } else {
              cx.beginPath();
              cx.arc(avX, avY, avR, 0, Math.PI * 2);
              cx.fillStyle = '#334155';
              cx.fill();
              cx.fillStyle = '#ffffff';
              cx.font = 'bold 36px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
              cx.textAlign = 'center';
              cx.textBaseline = 'middle';
              cx.fillText((username[0] || 'J').toUpperCase(), avX, avY);
              cx.textAlign = 'left';
              cx.textBaseline = 'alphabetic';
            }

            cx.fillStyle = fg;
            cx.font = '700 32px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
            cx.fillText(username, 140, location ? 62 : 80);
            const uW = cx.measureText(username).width;

            if (verified) {
              const bX = 140 + uW + 18, bY = location ? 52 : 70, bR = 14;
              cx.beginPath();
              cx.arc(bX, bY, bR, 0, Math.PI * 2);
              cx.fillStyle = '#3897f0';
              cx.fill();
              cx.strokeStyle = '#ffffff';
              cx.lineWidth = 3;
              cx.lineCap = 'round';
              cx.lineJoin = 'round';
              cx.beginPath();
              cx.moveTo(bX - 6, bY);
              cx.lineTo(bX - 1, bY + 5);
              cx.lineTo(bX + 6, bY - 5);
              cx.stroke();
            }

            if (location) {
              cx.fillStyle = muted;
              cx.font = '400 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
              cx.fillText(location, 140, 96);
            }

            cx.fillStyle = fg;
            cx.font = '700 36px sans-serif';
            cx.fillText('⋯', width - 80, 80);

            const pY = 140;
            if (postImg) {
              const scale = Math.max(width / postImg.width, 1080 / postImg.height);
              const sw = width / scale, sh = 1080 / scale;
              const sx = (postImg.width - sw) / 2, sy = (postImg.height - sh) / 2;
              cx.drawImage(postImg, sx, sy, sw, sh, 0, pY, width, 1080);
            } else {
              const g = cx.createLinearGradient(0, pY, width, pY + 1080);
              g.addColorStop(0, '#f9ce34');
              g.addColorStop(0.5, '#ee2a7b');
              g.addColorStop(1, '#6228d7');
              cx.fillStyle = g;
              cx.fillRect(0, pY, width, 1080);
            }

            let curY = pY + 1080 + 55;
            cx.strokeStyle = fg;
            cx.lineWidth = 3.5;
            cx.lineCap = 'round';
            cx.lineJoin = 'round';

            const heart = new Path2D('M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z');
            cx.save(); cx.translate(40, curY - 26); cx.scale(1.8, 1.8); cx.stroke(heart); cx.restore();

            const bubble = new Path2D('M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z');
            cx.save(); cx.translate(115, curY - 26); cx.scale(1.8, 1.8); cx.stroke(bubble); cx.restore();

            const plane = new Path2D('M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z');
            cx.save(); cx.translate(190, curY - 26); cx.scale(1.8, 1.8); cx.stroke(plane); cx.restore();

            const mark = new Path2D('M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z');
            cx.save(); cx.translate(width - 80, curY - 26); cx.scale(1.8, 1.8); cx.stroke(mark); cx.restore();

            curY += 55;
            cx.fillStyle = fg;
            cx.font = '700 30px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
            cx.fillText(`${likesCount} likes`, 40, curY);

            if (captionLines.length) {
              curY += 45;
              cx.font = '400 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
              captionLines.forEach((ln, idx) => {
                if (idx === 0) {
                  cx.font = '700 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                  cx.fillText(username, 40, curY);
                  const nameW = cx.measureText(username + ' ').width;
                  cx.font = '400 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                  cx.fillText(ln.slice(username.length).trim(), 40 + nameW, curY);
                } else {
                  cx.font = '400 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                  cx.fillText(ln, 40, curY);
                }
                curY += 38;
              });
            }

            if (commentLines.length) {
              curY += 12;
              commentLines.forEach((ln, idx) => {
                if (idx === 0) {
                  cx.font = '700 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                  cx.fillText(commentUser, 40, curY);
                  const nameW = cx.measureText(commentUser + ' ').width;
                  cx.font = '400 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                  cx.fillText(ln.slice(commentUser.length).trim(), 40 + nameW, curY);
                } else {
                  cx.font = '400 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                  cx.fillText(ln, 40, curY);
                }
                curY += 38;
              });
            }

            curY += 12;
            cx.fillStyle = muted;
            cx.font = '400 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
            cx.fillText(`View all ${commentsCnt} comments`, 40, curY);

            curY += 42;
            cx.fillStyle = muted;
            cx.font = '400 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
            cx.fillText(timestamp, 40, curY);

            const outName = `instagram-post-${username.replace(/[^a-z0-9_-]/gi, '') || 'mockup'}.png`;
            c.toBlob(blob => {
              if (blob) downloadBlob(blob, outName);
            }, 'image/png');
          };
        }
        renderIg();
        return true;
      }
    }

    // Fake Facebook Post Generator (/image/fake-facebook-post-generator/)
    if (path.includes('fake-facebook-post-generator')) {
      const cols = island.querySelector('.grid.gap-6');
      const formCol = cols?.children?.[0];
      const previewCol = cols?.children?.[1];
      const card = previewCol?.querySelector('.max-w-\\[500px\\]') || previewCol?.querySelector('div > div');
      if (formCol && card) {
        const textInps = formCol.querySelectorAll('input:not([type="file"]):not([type="number"]):not([type="checkbox"])');
        const fileInps = formCol.querySelectorAll('input[type="file"]');
        const numInps = formCol.querySelectorAll('input[type="number"]');
        const checks = formCol.querySelectorAll('input[type="checkbox"]');
        const audienceSel = formCol.querySelector('select');
        const postTa = formCol.querySelector('textarea');
        const dlBtn = formCol.querySelector('button');
        let avatarUrl = '', postUrl = '';

        const fmtShort = n => n >= 1000000 ? (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M' : (n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K' : String(n));

        const renderFb = () => {
          const name = textInps[0]?.value || 'Jane Doe';
          const timeStr = textInps[1]?.value || '2h';
          const body = postTa?.value || '';
          const aud = audienceSel?.value || 'Public';
          const likeOn = !!checks[0]?.checked, loveOn = !!checks[1]?.checked, hahaOn = !!checks[2]?.checked;
          const verified = !!checks[3]?.checked;
          const dark = !!checks[4]?.checked;
          const reacts = fmtShort(Number(numInps[0]?.value || 0));
          const comments = fmtShort(Number(numInps[1]?.value || 0));
          const shares = fmtShort(Number(numInps[2]?.value || 0));

          if (dark) card.removeAttribute('data-paper-sheet');
          else card.setAttribute('data-paper-sheet', 'true');

          const bg = dark ? '#242526' : '#ffffff';
          const fg = dark ? '#e4e6eb' : '#050505';
          const muted = dark ? '#b0b3b8' : '#65676b';
          const border = dark ? '#3a3b3c' : '#ced0d4';
          card.style.cssText = `background:${bg};border-color:${border};color:${fg};`;

          const emojis = [likeOn ? '👍' : '', loveOn ? '❤️' : '', hahaOn ? '😆' : ''].filter(Boolean);
          card.innerHTML = `
            <div class="flex items-center gap-2.5 px-4 pt-3.5">
              ${avatarUrl
                ? `<img src="${avatarUrl}" alt="" class="h-10 w-10 shrink-0 rounded-full object-cover"/>`
                : `<span class="grid h-10 w-10 shrink-0 place-items-center rounded-full text-lg font-bold" style="background:#334155;color:#ffffff">${escapeHtml((name[0] || 'J').toUpperCase())}</span>`}
              <div class="min-w-0 leading-tight">
                <div class="flex items-center gap-1">
                  <span class="text-[15px] font-bold" style="color:${fg}">${escapeHtml(name)}</span>
                  ${verified ? `<svg aria-label="Verified" class="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24"><circle cx="12" cy="12" fill="#1877f2" r="10"/><path d="M9 12.5l2 2 4-4.5" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg>` : ''}
                </div>
                <div class="flex items-center gap-1 text-[13px]" style="color:${muted}">
                  <span>${escapeHtml(timeStr)}</span><span>·</span><span>${aud === 'Friends' ? '👥' : '🌐'}</span>
                </div>
              </div>
            </div>
            <p class="whitespace-pre-wrap px-4 pt-2.5 text-[15px] leading-snug" style="color:${fg}">${escapeHtml(body)}</p>
            ${postUrl ? `<div class="mt-2.5 w-full overflow-hidden"><img src="${postUrl}" alt="" class="w-full max-h-[360px] object-cover"/></div>` : ''}
            <div class="flex items-center justify-between px-4 py-2.5 text-[14px]" style="color:${muted}">
              <span class="flex items-center gap-1.5">
                <span class="flex -space-x-1">${emojis.map(e => `<span class="grid h-[18px] w-[18px] place-items-center rounded-full text-[11px]" style="background:${bg}">${e}</span>`).join('')}</span>
                <span>${reacts}</span>
              </span>
              <span>${comments} comments · ${shares} shares</span>
            </div>
            <div class="mx-4 flex border-t py-1" style="border-color:${border};color:${muted}">
              <span class="flex flex-1 items-center justify-center gap-2 py-1.5 text-[14px] font-semibold">👍 Like</span>
              <span class="flex flex-1 items-center justify-center gap-2 py-1.5 text-[14px] font-semibold">💬 Comment</span>
              <span class="flex flex-1 items-center justify-center gap-2 py-1.5 text-[14px] font-semibold">↗ Share</span>
            </div>`;
        };

        if (fileInps[0]) fileInps[0].onchange = () => {
          const f = fileInps[0].files?.[0];
          if (f) { const r = new FileReader(); r.onload = () => { avatarUrl = String(r.result || ''); renderFb(); }; r.readAsDataURL(f); }
        };
        if (fileInps[1]) fileInps[1].onchange = () => {
          const f = fileInps[1].files?.[0];
          if (f) { const r = new FileReader(); r.onload = () => { postUrl = String(r.result || ''); renderFb(); }; r.readAsDataURL(f); }
        };
        formCol.addEventListener('input', renderFb);
        formCol.addEventListener('change', renderFb);
        if (dlBtn) {
          dlBtn.onclick = () => {
            const name = textInps[0]?.value || 'Jane Doe';
            const timeStr = textInps[1]?.value || '2h';
            const body = postTa?.value || '';
            const aud = audienceSel?.value || 'Public';
            const likeOn = !!checks[0]?.checked, loveOn = !!checks[1]?.checked, hahaOn = !!checks[2]?.checked;
            const verified = !!checks[3]?.checked;
            const dark = !!checks[4]?.checked;
            const reacts = fmtShort(Number(numInps[0]?.value || 0));
            const comments = fmtShort(Number(numInps[1]?.value || 0));
            const shares = fmtShort(Number(numInps[2]?.value || 0));

            const bg = dark ? '#242526' : '#ffffff';
            const fg = dark ? '#e4e6eb' : '#050505';
            const muted = dark ? '#b0b3b8' : '#65676b';
            const border = dark ? '#3a3b3c' : '#ced0d4';

            // Wrap text lines
            const cTest = document.createElement('canvas');
            const cxTest = cTest.getContext('2d');
            cxTest.font = '400 30px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
            const maxTextWidth = 1000;
            const bodyLines = [];
            if (body) {
              body.split('\n').forEach(paragraph => {
                if (!paragraph) { bodyLines.push(''); return; }
                const words = paragraph.split(' ');
                let currentLine = words[0] || '';
                for (let i = 1; i < words.length; i++) {
                  const testLine = currentLine + ' ' + words[i];
                  if (cxTest.measureText(testLine).width <= maxTextWidth) {
                    currentLine = testLine;
                  } else {
                    bodyLines.push(currentLine);
                    currentLine = words[i];
                  }
                }
                bodyLines.push(currentLine);
              });
            }

            const c = document.createElement('canvas');
            const W = 1080;
            c.width = W;

            const headerHeight = 130;
            const textHeight = bodyLines.length ? (bodyLines.length * 42 + 20) : 0;
            const metricsHeight = 60;
            const actionsHeight = 80;
            const basePostImgHeight = postUrl ? 600 : 0;
            c.height = headerHeight + textHeight + basePostImgHeight + metricsHeight + actionsHeight + 40;

            const cx = c.getContext('2d');
            cx.fillStyle = bg;
            cx.fillRect(0, 0, c.width, c.height);

            const drawRest = (avatarImg, postImg) => {
              if (postImg && postImg.width) {
                const imgH = Math.min(800, Math.round(W * (postImg.height / postImg.width)));
                c.height = headerHeight + textHeight + imgH + metricsHeight + actionsHeight + 40;
                cx.fillStyle = bg;
                cx.fillRect(0, 0, c.width, c.height);
              }

              // 1. Avatar
              cx.save();
              cx.beginPath();
              cx.arc(80, 75, 40, 0, Math.PI * 2);
              cx.closePath();
              cx.clip();
              if (avatarImg && avatarImg.width) {
                cx.drawImage(avatarImg, 40, 35, 80, 80);
              } else {
                cx.fillStyle = '#334155';
                cx.fill();
                cx.fillStyle = '#ffffff';
                cx.font = '700 36px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                cx.textAlign = 'center';
                cx.textBaseline = 'middle';
                cx.fillText((name[0] || 'J').toUpperCase(), 80, 77);
              }
              cx.restore();

              // 2. Name & Verified Badge
              cx.textAlign = 'left';
              cx.textBaseline = 'alphabetic';
              cx.fillStyle = fg;
              cx.font = '700 32px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
              cx.fillText(name, 140, 68);
              const nameWidth = cx.measureText(name).width;

              if (verified) {
                const badgeX = 140 + nameWidth + 14;
                const badgeY = 57;
                cx.fillStyle = '#1877f2';
                cx.beginPath();
                cx.arc(badgeX, badgeY, 13, 0, Math.PI * 2);
                cx.fill();
                cx.strokeStyle = '#ffffff';
                cx.lineWidth = 3;
                cx.lineCap = 'round';
                cx.lineJoin = 'round';
                cx.beginPath();
                cx.moveTo(badgeX - 5, badgeY);
                cx.lineTo(badgeX - 1, badgeY + 4);
                cx.lineTo(badgeX + 6, badgeY - 4);
                cx.stroke();
              }

              // 3. Time & Audience
              cx.fillStyle = muted;
              cx.font = '400 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
              const audIcon = aud === 'Friends' ? '👥 Friends' : '🌐 Public';
              cx.fillText(`${timeStr} · ${audIcon}`, 140, 104);

              // 4. More Options (···)
              cx.fillStyle = muted;
              cx.font = '700 36px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
              cx.textAlign = 'right';
              cx.fillText('···', 1040, 65);
              cx.textAlign = 'left';

              // 5. Post Text Body
              let curY = headerHeight;
              if (bodyLines.length) {
                cx.fillStyle = fg;
                cx.font = '400 30px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                bodyLines.forEach(ln => {
                  cx.fillText(ln, 40, curY);
                  curY += 42;
                });
                curY += 16;
              }

              // 6. Post Image
              if (postImg && postImg.width) {
                const imgH = Math.min(800, Math.round(W * (postImg.height / postImg.width)));
                cx.drawImage(postImg, 0, curY, W, imgH);
                curY += imgH + 20;
              }

              // 7. Reactions & Counts
              const reactionEmojis = [likeOn ? '👍' : '', loveOn ? '❤️' : '', hahaOn ? '😆' : ''].filter(Boolean);
              if (reactionEmojis.length || reacts !== '0') {
                let rx = 40;
                reactionEmojis.forEach((emo) => {
                  cx.font = '24px -apple-system, BlinkMacSystemFont, sans-serif';
                  cx.fillText(emo, rx, curY + 22);
                  rx += 32;
                });
                cx.fillStyle = muted;
                cx.font = '400 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
                cx.fillText(reacts, rx + 6, curY + 22);
              }

              const countStr = `${comments} comments · ${shares} shares`;
              cx.fillStyle = muted;
              cx.font = '400 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
              cx.textAlign = 'right';
              cx.fillText(countStr, 1040, curY + 22);
              cx.textAlign = 'left';

              curY += 40;

              // 8. Divider Line
              cx.strokeStyle = border;
              cx.lineWidth = 1.5;
              cx.beginPath();
              cx.moveTo(40, curY);
              cx.lineTo(1040, curY);
              cx.stroke();

              curY += 44;

              // 9. Actions Bar
              cx.fillStyle = muted;
              cx.font = '600 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
              cx.textAlign = 'center';
              cx.fillText('👍 Like', 200, curY);
              cx.fillText('💬 Comment', 540, curY);
              cx.fillText('↗ Share', 880, curY);

              const outName = `facebook-post-${name.replace(/[^a-z0-9_-]/gi, '') || 'mockup'}.png`;
              c.toBlob(blob => {
                if (blob) downloadBlob(blob, outName);
              }, 'image/png');
            };

            const loadImg = (url, cb) => {
              if (!url) return cb(null);
              const img = new Image();
              img.crossOrigin = 'anonymous';
              img.onload = () => cb(img);
              img.onerror = () => cb(null);
              img.src = url;
            };

            loadImg(avatarUrl, (avImg) => {
              loadImg(postUrl, (pImg) => {
                drawRest(avImg, pImg);
              });
            });
          };
        }
        renderFb();
        return true;
      }
    }

    return false;
  }

  // ============================================================
  // UPLOAD-BASED TOOLS (Multi-Tool Processing Engine)
  // ============================================================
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

  register('setupNonUploadTools', setupNonUploadTools);
  register('setupQRGenerator', setupQRGenerator);
})(typeof window !== 'undefined' ? window.__hivlyImageCore : null);
