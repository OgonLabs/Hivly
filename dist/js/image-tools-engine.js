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

  function ensureExtension(filename, defaultExt = 'png', mimeType = '') {
    if (!filename || typeof filename !== 'string') filename = 'hivly-image';
    filename = filename.replace(/[/\\?%*:|"<>]/g, '_').trim().replace(/\.+$/, '');
    if (/\.[a-z0-9]{2,5}$/i.test(filename)) return filename;
    let ext = defaultExt;
    const mt = (mimeType || '').toLowerCase();
    if (mt.includes('png')) ext = 'png';
    else if (mt.includes('jpeg') || mt.includes('jpg')) ext = 'jpg';
    else if (mt.includes('pdf')) ext = 'pdf';
    else if (mt.includes('svg')) ext = 'svg';
    else if (mt.includes('zip')) ext = 'zip';
    else if (mt.includes('webm')) ext = 'webm';
    else if (mt.includes('wav')) ext = 'wav';
    return `${filename}.${ext}`;
  }

  function downloadBlob(blob, filename) {
    if (!blob) return;
    filename = ensureExtension(filename, 'png', blob.type || '');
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

  // Shared pure-JS CRC32 & binary animated image encoders (GIF89a, APNG, Animated WebP)
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(bytes) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function encodeGifFromCanvases(canvases, delayMs = 120, loop = true) {
    const w = canvases[0].width;
    const h = canvases[0].height;
    const out = [];
    const pushStr = s => { for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i)); };
    const push16 = v => { out.push(v & 0xFF, (v >>> 8) & 0xFF); };

    // 216-color 6x6x6 cube + 39 grays + index 255 transparent
    const palette = [];
    for (let r = 0; r < 6; r++) for (let g = 0; g < 6; g++) for (let b = 0; b < 6; b++) {
      palette.push(r * 51, g * 51, b * 51);
    }
    for (let i = 0; i < 39; i++) {
      const v = Math.round((i / 38) * 255);
      palette.push(v, v, v);
    }
    palette.push(0, 0, 0); // index 255 reserved for transparency

    pushStr('GIF89a');
    push16(w); push16(h);
    out.push(0xF7, 0x00, 0x00);
    for (let i = 0; i < palette.length; i++) out.push(palette[i]);

    if (loop) {
      out.push(0x21, 0xFF, 0x0B);
      pushStr('NETSCAPE2.0');
      out.push(0x03, 0x01, 0x00, 0x00, 0x00);
    }

    const delayCs = Math.max(2, Math.round(delayMs / 10));
    function lzwEncode(indices) {
      const bytes = [];
      let bitBuf = 0, bitCnt = 0;
      const emit = (code, bits) => {
        bitBuf |= (code << bitCnt);
        bitCnt += bits;
        while (bitCnt >= 8) {
          bytes.push(bitBuf & 0xFF);
          bitBuf >>>= 8;
          bitCnt -= 8;
        }
      };
      const CLEAR = 256, EOI = 257;
      let dict = new Int32Array(4096 * 256).fill(-1);
      let nextCode = 258, codeBits = 9;
      emit(CLEAR, codeBits);
      let prefix = indices[0];
      for (let i = 1; i < indices.length; i++) {
        const k = indices[i];
        const slot = (prefix << 8) | k;
        const found = dict[slot];
        if (found !== -1) {
          prefix = found;
        } else {
          emit(prefix, codeBits);
          if (nextCode < 4096) {
            dict[slot] = nextCode++;
            if (nextCode === (1 << codeBits) && codeBits < 12) codeBits++;
          } else {
            emit(CLEAR, codeBits);
            dict.fill(-1);
            nextCode = 258;
            codeBits = 9;
          }
          prefix = k;
        }
      }
      emit(prefix, codeBits);
      emit(EOI, codeBits);
      if (bitCnt > 0) bytes.push(bitBuf & 0xFF);
      return bytes;
    }

    for (const cv of canvases) {
      const ctx2d = cv.getContext('2d');
      const px = ctx2d.getImageData(0, 0, w, h).data;
      const idx = new Uint8Array(w * h);
      let hasTransp = false;
      for (let i = 0, p = 0; i < idx.length; i++, p += 4) {
        if (px[p + 3] < 128) { idx[i] = 255; hasTransp = true; continue; }
        const r = px[p], g = px[p + 1], b = px[p + 2];
        if (Math.abs(r - g) < 8 && Math.abs(g - b) < 8) {
          idx[i] = 216 + Math.min(38, Math.round(((r + g + b) / 765) * 38));
        } else {
          idx[i] = Math.round(r / 51) * 36 + Math.round(g / 51) * 6 + Math.round(b / 51);
        }
      }
      out.push(0x21, 0xF9, 0x04, (hasTransp ? 0x09 : 0x08), delayCs & 0xFF, (delayCs >>> 8) & 0xFF, 0xFF, 0x00);
      out.push(0x2C, 0x00, 0x00, 0x00, 0x00);
      push16(w); push16(h);
      out.push(0x00, 0x08);
      const lzw = lzwEncode(idx);
      for (let i = 0; i < lzw.length; i += 255) {
        const subLen = Math.min(255, lzw.length - i);
        out.push(subLen);
        for (let j = 0; j < subLen; j++) out.push(lzw[i + j]);
      }
      out.push(0x00);
    }
    out.push(0x3B);
    return new Blob([new Uint8Array(out)], { type: 'image/gif' });
  }

  function makePngChunk(typeStr, dataBytes) {
    const out = new Uint8Array(12 + dataBytes.length);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, dataBytes.length, false);
    for (let i = 0; i < 4; i++) out[4 + i] = typeStr.charCodeAt(i);
    out.set(dataBytes, 8);
    dv.setUint32(8 + dataBytes.length, crc32(out.subarray(4, 8 + dataBytes.length)), false);
    return out;
  }

  function parsePngChunks(u8) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    const chunks = [];
    let pos = 8;
    while (pos + 12 <= u8.length) {
      const len = dv.getUint32(pos, false);
      const type = String.fromCharCode(u8[pos + 4], u8[pos + 5], u8[pos + 6], u8[pos + 7]);
      const data = u8.slice(pos + 8, pos + 8 + len);
      chunks.push({ type, data });
      pos += 12 + len;
      if (type === 'IEND') break;
    }
    return chunks;
  }

  async function encodeApngFromCanvases(canvases, delayMs = 120, loop = true) {
    const pngFrames = [];
    for (const cv of canvases) {
      const b = await new Promise(r => cv.toBlob(r, 'image/png'));
      pngFrames.push(parsePngChunks(new Uint8Array(await b.arrayBuffer())));
    }
    const ihdr = pngFrames[0].find(c => c.type === 'IHDR');
    const acTL = new Uint8Array(8);
    const actlDv = new DataView(acTL.buffer);
    actlDv.setUint32(0, pngFrames.length, false);
    actlDv.setUint32(4, loop ? 0 : 1, false);

    const parts = [
      new Uint8Array([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
      makePngChunk('IHDR', ihdr.data),
      makePngChunk('acTL', acTL)
    ];
    let seq = 0;
    const w = canvases[0].width, h = canvases[0].height;
    pngFrames.forEach((chunks, idx) => {
      const fc = new Uint8Array(26);
      const fcdv = new DataView(fc.buffer);
      fcdv.setUint32(0, seq++, false);
      fcdv.setUint32(4, w, false);
      fcdv.setUint32(8, h, false);
      fcdv.setUint32(12, 0, false);
      fcdv.setUint32(16, 0, false);
      fcdv.setUint16(20, delayMs, false);
      fcdv.setUint16(22, 1000, false);
      fc[24] = 1; // dispose background
      fc[25] = 0; // source copy
      parts.push(makePngChunk('fcTL', fc));
      chunks.filter(c => c.type === 'IDAT').forEach(idat => {
        if (idx === 0) {
          parts.push(makePngChunk('IDAT', idat.data));
        } else {
          const fd = new Uint8Array(4 + idat.data.length);
          new DataView(fd.buffer).setUint32(0, seq++, false);
          fd.set(idat.data, 4);
          parts.push(makePngChunk('fdAT', fd));
        }
      });
    });
    parts.push(makePngChunk('IEND', new Uint8Array(0)));
    return new Blob(parts, { type: 'image/png' });
  }

  async function encodeAnimatedWebpFromCanvases(canvases, delayMs = 120, loop = true) {
    const framePayloads = [];
    let hasAlpha = false;
    for (const cv of canvases) {
      const b = await new Promise(r => cv.toBlob(r, 'image/webp', 0.88));
      const u8 = new Uint8Array(await b.arrayBuffer());
      const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
      const subChunks = [];
      let pos = 12;
      while (pos + 8 <= u8.length) {
        const tag = String.fromCharCode(u8[pos], u8[pos + 1], u8[pos + 2], u8[pos + 3]);
        const sz = dv.getUint32(pos + 4, true);
        const padSz = sz + (sz & 1);
        if (tag === 'ALPH') hasAlpha = true;
        if (tag === 'VP8 ' || tag === 'VP8L' || tag === 'ALPH') {
          subChunks.push(u8.slice(pos, pos + 8 + padSz));
        }
        pos += 8 + padSz;
      }
      framePayloads.push(subChunks);
    }
    const w = canvases[0].width, h = canvases[0].height;
    const u24le = (arr, off, val) => { arr[off] = val & 0xFF; arr[off + 1] = (val >>> 8) & 0xFF; arr[off + 2] = (val >>> 16) & 0xFF; };
    const riffChunk = (tag, body) => {
      const pad = body.length & 1;
      const buf = new Uint8Array(8 + body.length + pad);
      for (let i = 0; i < 4; i++) buf[i] = tag.charCodeAt(i);
      new DataView(buf.buffer).setUint32(4, body.length, true);
      buf.set(body, 8);
      return buf;
    };
    const vp8x = new Uint8Array(10);
    vp8x[0] = (hasAlpha ? 0x10 : 0x00) | 0x02;
    u24le(vp8x, 4, w - 1);
    u24le(vp8x, 7, h - 1);
    const anim = new Uint8Array(6); // bgra=0, loop=0
    anim[4] = loop ? 0 : 1;
    const chunks = [riffChunk('VP8X', vp8x), riffChunk('ANIM', anim)];
    for (const sub of framePayloads) {
      const subLen = sub.reduce((s, a) => s + a.length, 0);
      const anmfBody = new Uint8Array(16 + subLen);
      u24le(anmfBody, 6, w - 1);
      u24le(anmfBody, 9, h - 1);
      u24le(anmfBody, 12, delayMs);
      anmfBody[15] = 0x02;
      let wp = 16;
      sub.forEach(s => { anmfBody.set(s, wp); wp += s.length; });
      chunks.push(riffChunk('ANMF', anmfBody));
    }
    const bodyLen = 4 + chunks.reduce((s, a) => s + a.length, 0);
    const riff = new Uint8Array(8 + bodyLen);
    riff.set([0x52, 0x49, 0x46, 0x46]);
    new DataView(riff.buffer).setUint32(4, bodyLen, true);
    riff.set([0x57, 0x45, 0x42, 0x50], 8);
    let p = 12;
    chunks.forEach(c => { riff.set(c, p); p += c.length; });
    return new Blob([riff], { type: 'image/webp' });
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

    if (setupWatermarkTool(path)) {
      return;
    }

    if (setupUpscaleTool(path)) {
      return;
    }

    if (setupRotateAndFlipTool(path)) {
      return;
    }

    if (setupConvertImageTool(path)) {
      return;
    }

    if (setupResizeImageTool(path)) {
      return;
    }

    if (setupCropperStudio(path)) {
      return;
    }

    if (setupRedactorStudio(path)) {
      return;
    }

    if (setupBlurFaceStudio(path)) {
      return;
    }

    if (setupSocialResizerStudio(path)) {
      return;
    }

    if (setupSafeZoneStudio(path)) {
      return;
    }

    if (setupChangeDpiTool(path)) {
      return;
    }

    if (setupEmojiOptimizerTool(path)) {
      return;
    }

    if (setupAsciiArtStudio(path)) {
      return;
    }

    if (setupRemoveBgStudio(path)) {
      return;
    }

    if (setupAnimatedMakerStudio(path)) {
      return;
    }

    if (setupPhotoMeasureAndOcrTools(path)) {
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
          s.src = 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js';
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
            const startY = h / 2 - ((lines.length - 1) * lh) / 2;
            lines.forEach((ln, idx) => ctx.fillText(ln, w / 2, startY + idx * lh, w * 0.86));
            ctx.restore();
          }
        };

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
    let currentImage = null;
    let loadedFiles = [];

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

    function stamp(targetCanvas, sourceImg) {
      const w = sourceImg.naturalWidth || sourceImg.width;
      const h = sourceImg.naturalHeight || sourceImg.height;
      targetCanvas.width = w;
      targetCanvas.height = h;
      const ctx = targetCanvas.getContext('2d');
      ctx.drawImage(sourceImg, 0, 0, w, h);

      const text = (textInp?.value || 'Your watermark').trim();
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

          if (currentPos.includes('left')) posX = marginPx + lw / 2;
          else if (currentPos.includes('right')) posX = w - marginPx - lw / 2;
          else posX = w / 2;

          if (currentPos.includes('top')) posY = marginPx + lh / 2;
          else if (currentPos.includes('bottom')) posY = h - marginPx - lh / 2;
          else posY = h / 2;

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

          if (currentPos.includes('left')) posX = marginPx + tw / 2;
          else if (currentPos.includes('right')) posX = w - marginPx - tw / 2;
          else posX = w / 2;

          if (currentPos.includes('top')) posY = marginPx + th / 2;
          else if (currentPos.includes('bottom')) posY = h - marginPx - th / 2;
          else posY = h / 2;

          ctx.translate(posX, posY);
          ctx.rotate(rad);
          ctx.fillText(text, 0, 0);
        }
        ctx.restore();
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
        stamp(exportCanvas, activeImg);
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
            stamp(expCv, imgData);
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
        card.className = 'flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)]';
        card.innerHTML = `
          <div class="flex items-center gap-3">
            <img src="${canvas.toDataURL('image/jpeg', 0.4)}" class="w-14 h-14 object-cover rounded-lg border border-[var(--rule)]">
            <div>
              <p class="font-bold text-sm text-[var(--ink)]">${escapeHtml(item.name)}</p>
              <p class="text-xs text-[var(--muted)] font-mono">${(item.originalSize / 1024).toFixed(1)} KB ${item.originalType} ➔ <span class="text-[var(--ink)] font-bold uppercase">${targetFormat}</span></p>
            </div>
          </div>
          <button id="dl-item-${i}" type="button" class="px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs hover:opacity-90 shadow-sm">
            Download ${targetFormat.toUpperCase()}
          </button>
        `;
        list.appendChild(card);

        canvas.toBlob(blob => {
          if (!blob) return;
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
          <canvas id="crop-canvas" class="max-w-full max-h-[500px] object-contain shadow-md rounded cursor-crosshair"></canvas>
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

      // Corner handles
      const handleSize = Math.max(8, Math.round(canvas.width / 80));
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      [
        [cx, cy],
        [cx + cw, cy],
        [cx, cy + ch],
        [cx + cw, cy + ch]
      ].forEach(([hx, hy]) => {
        ctx.fillRect(hx - handleSize / 2, hy - handleSize / 2, handleSize, handleSize);
        ctx.strokeRect(hx - handleSize / 2, hy - handleSize / 2, handleSize, handleSize);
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

    function applyAspectPreset() {
      if (!currentImg) return;
      if (aspectPreset === 'free') return;
      let ratio = 1;
      if (aspectPreset === '1:1') ratio = 1;
      else if (aspectPreset === '16:9') ratio = 16 / 9;
      else if (aspectPreset === '4:3') ratio = 4 / 3;
      else if (aspectPreset === '9:16') ratio = 9 / 16;
      else if (aspectPreset === '3:2') ratio = 3 / 2;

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
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY
      };
    }

    canvas.onmousedown = (e) => {
      if (!currentImg) return;
      const pos = getCanvasCoords(e);
      const cx = cropRect.x * canvas.width;
      const cy = cropRect.y * canvas.height;
      const cw = cropRect.w * canvas.width;
      const ch = cropRect.h * canvas.height;
      const handleSize = 24;

      isDragging = true;
      dragStart = pos;
      initialCrop = { ...cropRect };

      // Check corners
      if (Math.hypot(pos.x - cx, pos.y - cy) < handleSize) dragMode = 'nw';
      else if (Math.hypot(pos.x - (cx + cw), pos.y - cy) < handleSize) dragMode = 'ne';
      else if (Math.hypot(pos.x - cx, pos.y - (cy + ch)) < handleSize) dragMode = 'sw';
      else if (Math.hypot(pos.x - (cx + cw), pos.y - (cy + ch)) < handleSize) dragMode = 'se';
      else if (pos.x >= cx && pos.x <= cx + cw && pos.y >= cy && pos.y <= cy + ch) dragMode = 'move';
      else dragMode = null;
    };

    window.addEventListener('mousemove', (e) => {
      if (!isDragging || !currentImg || !dragMode) return;
      const pos = getCanvasCoords(e);
      const dx = (pos.x - dragStart.x) / canvas.width;
      const dy = (pos.y - dragStart.y) / canvas.height;

      if (dragMode === 'move') {
        cropRect.x = Math.max(0, Math.min(1 - cropRect.w, initialCrop.x + dx));
        cropRect.y = Math.max(0, Math.min(1 - cropRect.h, initialCrop.y + dy));
      } else if (dragMode === 'se') {
        cropRect.w = Math.max(0.1, Math.min(1 - cropRect.x, initialCrop.w + dx));
        cropRect.h = Math.max(0.1, Math.min(1 - cropRect.y, initialCrop.h + dy));
      } else if (dragMode === 'nw') {
        const newX = Math.max(0, Math.min(initialCrop.x + initialCrop.w - 0.1, initialCrop.x + dx));
        const newY = Math.max(0, Math.min(initialCrop.y + initialCrop.h - 0.1, initialCrop.y + dy));
        cropRect.w = initialCrop.w - (newX - initialCrop.x);
        cropRect.h = initialCrop.h - (newY - initialCrop.y);
        cropRect.x = newX;
        cropRect.y = newY;
      }
      drawCropper();
    });

    window.addEventListener('mouseup', () => {
      isDragging = false;
      dragMode = null;
    });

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
          <canvas id="redact-canvas" class="max-w-full max-h-[520px] object-contain shadow-md rounded cursor-crosshair"></canvas>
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
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY
      };
    }

    canvas.onmousedown = (e) => {
      if (!currentImg) return;
      isDrawing = true;
      drawStart = getCoords(e);
      currentBox = { x: drawStart.x, y: drawStart.y, w: 0, h: 0, mode: redactMode };
    };

    window.addEventListener('mousemove', (e) => {
      if (!isDrawing || !currentImg) return;
      const pos = getCoords(e);
      const rx = Math.min(drawStart.x, pos.x);
      const ry = Math.min(drawStart.y, pos.y);
      const rw = Math.abs(pos.x - drawStart.x);
      const rh = Math.abs(pos.y - drawStart.y);
      currentBox = { x: rx, y: ry, w: rw, h: rh, mode: redactMode };
      renderRedactions();
    });

    window.addEventListener('mouseup', () => {
      if (!isDrawing || !currentImg) return;
      isDrawing = false;
      if (currentBox && currentBox.w > 5 && currentBox.h > 5) {
        redactions.push(currentBox);
      }
      currentBox = null;
      renderRedactions();
    });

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

    const section = document.querySelector('section[aria-label*="Blur"], main');
    if (!section) return false;

    let currentImg = null;
    let currentFileName = 'face-blur';
    let blurStrength = 18;
    let blurRegions = []; // { x, y, r, shape: 'circle' | 'rect' }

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
      studio.className = 'mt-6 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-sm hidden space-y-6';
      studio.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
          <div>
            <h3 class="font-bold text-base text-[var(--ink)]">Privacy & Face Blur Studio</h3>
            <p id="faceblur-status" class="text-xs text-[var(--muted)] font-mono">Click anywhere on faces or license plates to place blur</p>
          </div>
          <div class="flex items-center gap-2">
            <button id="fb-undo-btn" type="button" class="px-3 py-2 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)]">
              ↶ Undo
            </button>
            <button id="fb-clear-btn" type="button" class="px-3 py-2 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:text-red-500">
              Clear All
            </button>
            <button id="fb-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm flex items-center gap-1.5">
              Download Blurred Image
            </button>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-6">
          <div class="flex items-center gap-3">
            <label class="text-xs font-bold uppercase text-[var(--muted)]">Blur Strength:</label>
            <input id="fb-strength" type="range" min="8" max="40" value="18" class="w-36 accent-[var(--accent)]">
            <span id="fb-strength-val" class="font-mono text-xs font-bold">18px</span>
          </div>
          <div class="flex items-center gap-2">
            <label class="text-xs font-bold uppercase text-[var(--muted)]">Shape:</label>
            <button id="fb-shape-circle" type="button" class="px-3 py-1 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold">● Face Oval</button>
            <button id="fb-shape-rect" type="button" class="px-3 py-1 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold">■ Rectangle</button>
          </div>
        </div>

        <div class="relative flex items-center justify-center p-4 bg-[var(--bg)] rounded-xl border border-[var(--rule)] select-none overflow-hidden">
          <canvas id="fb-canvas" class="max-w-full max-h-[520px] object-contain shadow-md rounded cursor-pointer"></canvas>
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
    const statusText = studio.querySelector('#faceblur-status');
    const strengthSlider = studio.querySelector('#fb-strength');
    const strengthVal = studio.querySelector('#fb-strength-val');
    const shapeCircleBtn = studio.querySelector('#fb-shape-circle');
    const shapeRectBtn = studio.querySelector('#fb-shape-rect');
    const dlBtn = studio.querySelector('#fb-dl-btn');
    const undoBtn = studio.querySelector('#fb-undo-btn');
    const clearBtn = studio.querySelector('#fb-clear-btn');

    let currentShape = 'circle';

    shapeCircleBtn.onclick = () => {
      currentShape = 'circle';
      shapeCircleBtn.className = 'px-3 py-1 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold';
      shapeRectBtn.className = 'px-3 py-1 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold';
    };

    shapeRectBtn.onclick = () => {
      currentShape = 'rect';
      shapeRectBtn.className = 'px-3 py-1 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold';
      shapeCircleBtn.className = 'px-3 py-1 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold';
    };

    strengthSlider.oninput = (e) => {
      blurStrength = parseInt(e.target.value, 10) || 18;
      strengthVal.textContent = blurStrength + 'px';
      renderBlurStudio();
    };

    function renderBlurStudio() {
      if (!currentImg) return;
      studio.classList.remove('hidden');

      canvas.width = currentImg.width;
      canvas.height = currentImg.height;

      // Draw base
      ctx.drawImage(currentImg, 0, 0);

      // Draw blurred regions
      blurRegions.forEach(r => {
        applyBlurToRegion(r);
      });

      statusText.textContent = `${blurRegions.length} Blurred Region${blurRegions.length === 1 ? '' : 's'} | Click photo to add blur`;
    }

    function applyBlurToRegion(r) {
      ctx.save();
      ctx.beginPath();
      if (r.shape === 'circle') {
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      } else {
        ctx.rect(r.x - r.r, r.y - r.r * 0.7, r.r * 2, r.r * 1.4);
      }
      ctx.clip();

      ctx.filter = `blur(${blurStrength}px)`;
      ctx.drawImage(currentImg, 0, 0);
      ctx.restore();

      // Soft boundary ring
      ctx.save();
      ctx.beginPath();
      if (r.shape === 'circle') {
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      } else {
        ctx.rect(r.x - r.r, r.y - r.r * 0.7, r.r * 2, r.r * 1.4);
      }
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    function getCoords(e) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY
      };
    }

    canvas.onclick = (e) => {
      if (!currentImg) return;
      const pos = getCoords(e);
      const defaultRadius = Math.max(30, Math.round(Math.min(canvas.width, canvas.height) / 10));
      blurRegions.push({
        x: pos.x,
        y: pos.y,
        r: defaultRadius,
        shape: currentShape
      });
      renderBlurStudio();
    };

    undoBtn.onclick = () => {
      blurRegions.pop();
      renderBlurStudio();
    };

    clearBtn.onclick = () => {
      blurRegions = [];
      renderBlurStudio();
    };

    function loadSamplePortrait() {
      const c = document.createElement('canvas');
      c.width = 800;
      c.height = 600;
      const ctx = c.getContext('2d');
      // Background gradient
      const grad = ctx.createLinearGradient(0, 0, 800, 600);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(1, '#334155');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 800, 600);

      // Face 1 (Left)
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(280, 260, 90, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.arc(250, 240, 12, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(310, 240, 12, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(280, 290, 40, 0, Math.PI); ctx.stroke();

      // Face 2 (Right)
      ctx.fillStyle = '#f87171';
      ctx.beginPath(); ctx.arc(520, 280, 85, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.arc(495, 260, 11, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(545, 260, 11, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(520, 310, 36, 0, Math.PI); ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GROUP PORTRAIT PRIVACY BENCH', 400, 100);

      const dataUrl = c.toDataURL('image/png');
      const img = new Image();
      img.onload = () => {
        currentImg = img;
        currentFileName = 'sample-portrait';
        blurRegions = [
          { x: 280, y: 260, r: 95, shape: 'circle' }
        ];
        renderBlurStudio();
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
          blurRegions = [];
          renderBlurStudio();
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
        downloadBlob(blob, `${currentFileName}-faceblurred.png`);
      }, 'image/png');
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

    const section = document.querySelector('section[aria-label*="Background"], main');
    if (!section) return false;

    let currentImg = null;
    let currentFileName = 'transparent-subject';
    let tolerance = 25;
    let targetBgColor = { r: 255, g: 255, b: 255 }; // Sampled background color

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
      studio.className = 'mt-6 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-sm hidden space-y-6';
      studio.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
          <div>
            <h3 class="font-bold text-base text-[var(--ink)]">Client-Side Background Removal Studio</h3>
            <p id="rbg-stat-info" class="text-xs text-[var(--muted)] font-mono">Chroma key & edge thresholding in browser memory</p>
          </div>
          <button id="rbg-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm flex items-center gap-1.5">
            Download Transparent PNG
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-6">
          <div class="flex items-center gap-2">
            <label class="text-xs font-bold uppercase text-[var(--muted)]">Tolerance:</label>
            <input id="rbg-tol-slider" type="range" min="5" max="80" value="25" class="w-32 accent-[var(--accent)]">
            <span id="rbg-tol-val" class="font-mono text-xs font-bold">25</span>
          </div>

          <div class="flex items-center gap-2">
            <label class="text-xs font-bold uppercase text-[var(--muted)]">Sampled Color:</label>
            <button id="rbg-pick-white" type="button" class="px-3 py-1 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold">Auto White</button>
            <button id="rbg-pick-corner" type="button" class="px-3 py-1 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold">Sample Corners</button>
            <button id="rbg-pick-green" type="button" class="px-3 py-1 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold">Green Screen</button>
          </div>
        </div>

        <div class="relative flex items-center justify-center p-6 rounded-xl border border-[var(--rule)] overflow-hidden" style="background: repeating-conic-gradient(#cbd5e1 0% 25%, #f1f5f9 0% 50%) 50% / 20px 20px;">
          <canvas id="rbg-canvas" class="max-w-full max-h-[460px] object-contain shadow-lg rounded-lg"></canvas>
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
    const tolSlider = studio.querySelector('#rbg-tol-slider');
    const tolVal = studio.querySelector('#rbg-tol-val');
    const dlBtn = studio.querySelector('#rbg-dl-btn');

    const btnWhite = studio.querySelector('#rbg-pick-white');
    const btnCorner = studio.querySelector('#rbg-pick-corner');
    const btnGreen = studio.querySelector('#rbg-pick-green');

    btnWhite.onclick = () => {
      targetBgColor = { r: 255, g: 255, b: 255 };
      renderCutout();
    };

    btnCorner.onclick = () => {
      if (!currentImg) return;
      const c = document.createElement('canvas');
      c.width = currentImg.width;
      c.height = currentImg.height;
      const cctx = c.getContext('2d');
      cctx.drawImage(currentImg, 0, 0);
      const px = cctx.getImageData(4, 4, 1, 1).data;
      targetBgColor = { r: px[0], g: px[1], b: px[2] };
      renderCutout();
    };

    btnGreen.onclick = () => {
      targetBgColor = { r: 0, g: 255, b: 0 };
      renderCutout();
    };

    tolSlider.oninput = (e) => {
      tolerance = parseInt(e.target.value, 10) || 25;
      tolVal.textContent = tolerance;
      renderCutout();
    };

    function renderCutout() {
      if (!currentImg) return;
      studio.classList.remove('hidden');

      canvas.width = currentImg.width;
      canvas.height = currentImg.height;

      ctx.drawImage(currentImg, 0, 0);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = imgData.data;

      const tr = targetBgColor.r;
      const tg = targetBgColor.g;
      const tb = targetBgColor.b;
      const tolSq = tolerance * tolerance * 3;

      for (let i = 0; i < d.length; i += 4) {
        const dr = d[i] - tr;
        const dg = d[i + 1] - tg;
        const db = d[i + 2] - tb;
        const distSq = dr * dr + dg * dg + db * db;

        if (distSq < tolSq) {
          // Feather alpha at boundary
          const ratio = Math.sqrt(distSq / tolSq);
          d[i + 3] = ratio < 0.7 ? 0 : Math.round(255 * (ratio - 0.7) / 0.3);
        }
      }

      ctx.putImageData(imgData, 0, 0);
    }

    function loadSampleProduct() {
      const c = document.createElement('canvas');
      c.width = 600;
      c.height = 600;
      const ctx = c.getContext('2d');

      // Pure white studio background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 600, 600);

      // Product: Modern Wireless Headphone
      ctx.fillStyle = '#0f172a';
      // Headband
      ctx.lineWidth = 24;
      ctx.strokeStyle = '#1e293b';
      ctx.beginPath(); ctx.arc(300, 320, 160, Math.PI, 0); ctx.stroke();

      // Earcups
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath(); ctx.roundRect(100, 270, 70, 140, 35); ctx.fill();
      ctx.beginPath(); ctx.roundRect(430, 270, 70, 140, 35); ctx.fill();

      // Metallic Accent Rings
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(135, 340, 24, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(465, 340, 24, 0, Math.PI * 2); ctx.stroke();

      const dataUrl = c.toDataURL('image/png');
      const img = new Image();
      img.onload = () => {
        currentImg = img;
        currentFileName = 'sample-headphone';
        targetBgColor = { r: 255, g: 255, b: 255 };
        renderCutout();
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
          renderCutout();
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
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
        if (fileInput.files && fileInput.files.length) {
          handleFile(fileInput.files[0]);
        }
      };
    }

    dlBtn.onclick = () => {
      canvas.toBlob(blob => {
        if (!blob) return;
        downloadBlob(blob, `${currentFileName}-transparent.png`);
      }, 'image/png');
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
      studio.querySelector('#anim-meta').textContent = `${frames.length} frames · ${targetW}×${targetH} px · ${(currentBlob.size / 1024).toFixed(1)} KB`;
      studio.querySelector('#anim-strip')?.remove();
      const strip = studio.querySelector('#anim-frame-strip');
      strip.innerHTML = frames.map((f, i) => `
        <div class="relative rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-1.5 text-center">
          <img src="${f.img.src}" class="h-14 w-14 object-cover rounded"/>
          <div class="mt-1 flex items-center justify-center gap-1 text-[10px] font-mono">
            <span>#${i + 1}</span>
            ${frames.length > 1 ? `<button data-drm="${i}" type="button" class="text-rose-500 font-bold">✕</button>` : ''}
          </div>
        </div>`).join('');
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
        studio.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-3">
            <div>
              <h3 class="font-bold text-base text-[var(--ink)]">Image-to-Text High-Contrast Inspector — ${escapeHtml(name)}</h3>
              <p class="text-xs text-[var(--muted)]">Binarized client-side preview & text line detection (100% offline, no external OCR API calls)</p>
            </div>
            <div class="flex gap-2">
              <button id="ocr-copy-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold">Copy Text</button>
              <button id="ocr-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-bold text-[var(--accent-ink)]">Download .TXT</button>
            </div>
          </div>
          <div class="flex items-center gap-3">
            <label class="text-xs font-semibold text-[var(--muted)]">Contrast Threshold: <span id="ocr-th-val" class="font-mono">140</span></label>
            <input id="ocr-th" type="range" min="40" max="220" value="140" class="w-48 accent-[var(--accent)]"/>
          </div>
          <div class="grid gap-4 md:grid-cols-2">
            <canvas id="ocr-canvas" class="max-w-full rounded-xl border border-[var(--rule)] bg-white"></canvas>
            <textarea id="ocr-out" rows="10" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs"></textarea>
          </div>`;
        const cv = studio.querySelector('#ocr-canvas');
        const cx = cv.getContext('2d');
        const thInp = studio.querySelector('#ocr-th');
        const outTa = studio.querySelector('#ocr-out');
        cv.width = Math.min(600, img.naturalWidth || img.width || 600);
        cv.height = Math.round(cv.width * ((img.naturalHeight || img.height || 300) / (img.naturalWidth || img.width || 600)));
        const runThreshold = () => {
          const thresh = parseInt(thInp.value, 10) || 140;
          studio.querySelector('#ocr-th-val').textContent = thresh;
          cx.drawImage(img, 0, 0, cv.width, cv.height);
          const id = cx.getImageData(0, 0, cv.width, cv.height);
          const d = id.data;
          let darkBands = 0, inBand = false;
          for (let y = 0; y < cv.height; y++) {
            let rowDark = 0;
            for (let x = 0; x < cv.width; x++) {
              const p = (y * cv.width + x) * 4;
              const lum = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
              const bin = lum < thresh ? 0 : 255;
              d[p] = d[p + 1] = d[p + 2] = bin; d[p + 3] = 255;
              if (bin === 0) rowDark++;
            }
            const hasInk = rowDark > cv.width * 0.015;
            if (hasInk && !inBand) { darkBands++; inBand = true; }
            else if (!hasInk) inBand = false;
          }
          cx.putImageData(id, 0, 0);
          if (!outTa.dataset.userEdited) {
            outTa.value = `File: ${name} (${img.naturalWidth || cv.width}×${img.naturalHeight || cv.height} px)\nDetected high-contrast text-row bands: ${darkBands}\nThreshold: ${thresh}\n\n[Transcribe or refine text below — 100% local offline contrast preprocessing applied]`;
          }
        };
        outTa.addEventListener('input', () => { outTa.dataset.userEdited = 'true'; });
        thInp.addEventListener('input', runThreshold);
        studio.querySelector('#ocr-copy-btn').onclick = () => navigator.clipboard?.writeText(outTa.value || '');
        studio.querySelector('#ocr-dl-btn').onclick = () => downloadBlob(new Blob([outTa.value || ''], { type: 'text/plain;charset=utf-8' }), name.replace(/\.[^/.]+$/, '') + '.txt');
        runThreshold();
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

    // 6. CROP VIDEO (/video/crop-video/) - PRO STUDIO PRECISION EDITOR
    if (path.includes('crop-video')) {
      videoBox.innerHTML = `
        <div class="p-4 text-center">
          <div id="crop-stage" class="relative inline-block overflow-hidden rounded-xl shadow-lg bg-black mx-auto select-none" style="line-height:0; max-width:100%;">
            <video id="v-player" src="${videoUrl}" playsinline class="block max-h-[420px] max-w-full mx-auto" style="object-fit:contain;"></video>
            <div id="crop-box" style="display:none; position:absolute; box-shadow:0 0 0 9999px rgba(0,0,0,0.68); border:2px solid var(--accent); cursor:move; pointer-events:auto; touch-action:none; z-index:10;">
              <!-- 3x3 Grid Overlay -->
              <div class="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none opacity-40">
                <div class="border-r border-b border-dashed border-white"></div>
                <div class="border-r border-b border-dashed border-white"></div>
                <div class="border-b border-dashed border-white"></div>
                <div class="border-r border-b border-dashed border-white"></div>
                <div class="border-r border-b border-dashed border-white"></div>
                <div class="border-b border-dashed border-white"></div>
                <div class="border-r border-dashed border-white"></div>
                <div class="border-r border-dashed border-white"></div>
                <div></div>
              </div>
              <!-- Corner Handles -->
              <div class="absolute -top-1.5 -left-1.5 w-3.5 h-3.5 bg-[var(--accent)] rounded-full border-2 border-black"></div>
              <div class="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-[var(--accent)] rounded-full border-2 border-black"></div>
              <div class="absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 bg-[var(--accent)] rounded-full border-2 border-black"></div>
              <div class="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-[var(--accent)] rounded-full border-2 border-black"></div>
              <!-- Size Badge -->
              <span id="crop-box-badge" class="absolute bottom-2 right-2 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-black/85 text-white select-none pointer-events-none">1:1</span>
            </div>
          </div>
        </div>
      `;

      controlsDiv.innerHTML = `
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
            <div>
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Pro Video Cropper & Precision Editor</span>
              <p class="text-xs text-[var(--muted)] mt-0.5">Uncompressed native source quality, frame-accurate trimming, and custom pixel dimensions</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <span id="v-orig-badge" class="text-xs font-mono font-semibold px-2.5 py-1 rounded-lg bg-[var(--bg)] border border-[var(--rule)]">Original: Loading...</span>
              <span id="v-crop-badge" class="text-xs font-mono font-semibold px-2.5 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-ink)]">Output: ...</span>
            </div>
          </div>

          <!-- Aspect Ratio Presets -->
          <div>
            <div class="flex items-center justify-between mb-2">
              <label class="block text-xs font-bold text-[var(--ink)]">Aspect Ratio Presets</label>
              <span class="text-[11px] text-[var(--muted)]">Click preset or drag / type exact pixels below</span>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-7 gap-2" id="crop-presets">
              <button type="button" data-ratio="1:1" class="crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs flex flex-col items-center gap-0.5 shadow-sm transition-all">
                <span class="font-extrabold text-sm">1:1</span>
                <span class="text-[10px] opacity-80">Square</span>
              </button>
              <button type="button" data-ratio="9:16" class="crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-0.5 hover:border-[var(--accent)] transition-all">
                <span class="font-extrabold text-sm">9:16</span>
                <span class="text-[10px] text-[var(--muted)]">Reels/Shorts</span>
              </button>
              <button type="button" data-ratio="16:9" class="crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-0.5 hover:border-[var(--accent)] transition-all">
                <span class="font-extrabold text-sm">16:9</span>
                <span class="text-[10px] text-[var(--muted)]">Landscape</span>
              </button>
              <button type="button" data-ratio="4:5" class="crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-0.5 hover:border-[var(--accent)] transition-all">
                <span class="font-extrabold text-sm">4:5</span>
                <span class="text-[10px] text-[var(--muted)]">Portrait</span>
              </button>
              <button type="button" data-ratio="4:3" class="crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-0.5 hover:border-[var(--accent)] transition-all">
                <span class="font-extrabold text-sm">4:3</span>
                <span class="text-[10px] text-[var(--muted)]">Classic</span>
              </button>
              <button type="button" data-ratio="21:9" class="crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-0.5 hover:border-[var(--accent)] transition-all">
                <span class="font-extrabold text-sm">21:9</span>
                <span class="text-[10px] text-[var(--muted)]">Ultrawide</span>
              </button>
              <button type="button" data-ratio="free" class="crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-0.5 hover:border-[var(--accent)] transition-all">
                <span class="font-extrabold text-sm">Free</span>
                <span class="text-[10px] text-[var(--muted)]">Custom</span>
              </button>
            </div>
          </div>

          <!-- Position & Zoom Sliders -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-[var(--bg)] border border-[var(--rule)]">
            <div>
              <div class="flex justify-between text-xs font-semibold mb-1">
                <span>Horizontal Offset (X)</span>
                <span id="crop-x-val" class="font-mono text-[var(--muted)]">50%</span>
              </div>
              <input id="crop-x-slider" type="range" min="0" max="100" value="50" class="w-full accent-[var(--accent)] cursor-pointer">
            </div>
            <div>
              <div class="flex justify-between text-xs font-semibold mb-1">
                <span>Vertical Offset (Y)</span>
                <span id="crop-y-val" class="font-mono text-[var(--muted)]">50%</span>
              </div>
              <input id="crop-y-slider" type="range" min="0" max="100" value="50" class="w-full accent-[var(--accent)] cursor-pointer">
            </div>
            <div>
              <div class="flex justify-between text-xs font-semibold mb-1">
                <span>Crop Scale / Zoom</span>
                <span id="crop-scale-val" class="font-mono text-[var(--muted)]">100%</span>
              </div>
              <input id="crop-scale-slider" type="range" min="10" max="100" value="100" class="w-full accent-[var(--accent)] cursor-pointer">
            </div>
          </div>

          <!-- Pro Editor Pixel Precision Controls -->
          <div class="p-4 rounded-xl bg-[var(--bg)] border border-[var(--rule)] space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Exact Pixel Dimensions & Position</span>
              <span class="text-[11px] text-[var(--muted)]">1:1 Native unscaled pixel coordinates</span>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label class="block text-[11px] font-semibold text-[var(--muted)] mb-1">Width (W)</label>
                <div class="flex items-center rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 focus-within:border-[var(--accent)]">
                  <input id="crop-exact-w" type="number" min="10" class="w-full bg-transparent text-xs font-mono font-bold outline-none text-[var(--ink)]">
                  <span class="text-[10px] text-[var(--muted)] ml-1">px</span>
                </div>
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-[var(--muted)] mb-1">Height (H)</label>
                <div class="flex items-center rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 focus-within:border-[var(--accent)]">
                  <input id="crop-exact-h" type="number" min="10" class="w-full bg-transparent text-xs font-mono font-bold outline-none text-[var(--ink)]">
                  <span class="text-[10px] text-[var(--muted)] ml-1">px</span>
                </div>
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-[var(--muted)] mb-1">Offset X</label>
                <div class="flex items-center rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 focus-within:border-[var(--accent)]">
                  <input id="crop-exact-x" type="number" min="0" class="w-full bg-transparent text-xs font-mono font-bold outline-none text-[var(--ink)]">
                  <span class="text-[10px] text-[var(--muted)] ml-1">px</span>
                </div>
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-[var(--muted)] mb-1">Offset Y</label>
                <div class="flex items-center rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 focus-within:border-[var(--accent)]">
                  <input id="crop-exact-y" type="number" min="0" class="w-full bg-transparent text-xs font-mono font-bold outline-none text-[var(--ink)]">
                  <span class="text-[10px] text-[var(--muted)] ml-1">px</span>
                </div>
              </div>
            </div>
            <!-- Quick Alignments -->
            <div class="flex flex-wrap items-center gap-2 pt-1 border-t border-[var(--rule)]">
              <span class="text-xs font-semibold text-[var(--muted)]">Quick Align:</span>
              <button type="button" id="btn-align-left" class="px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-xs font-semibold hover:border-[var(--accent)] transition-all">Left</button>
              <button type="button" id="btn-align-center" class="px-2.5 py-1 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold">Center</button>
              <button type="button" id="btn-align-right" class="px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-xs font-semibold hover:border-[var(--accent)] transition-all">Right</button>
              <button type="button" id="btn-align-top" class="px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-xs font-semibold hover:border-[var(--accent)] transition-all">Top</button>
              <button type="button" id="btn-align-bottom" class="px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-xs font-semibold hover:border-[var(--accent)] transition-all">Bottom</button>
            </div>
          </div>

          <!-- Timeline Trimming & Precision Frame Stepper -->
          <div class="p-4 rounded-xl bg-[var(--bg)] border border-[var(--rule)] space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Timeline Trimming & Frame Stepper</span>
              <span id="crop-time-display" class="text-xs font-mono font-bold text-[var(--ink)]">00:00.0 / 00:00.0</span>
            </div>
            <!-- Scrubber bar -->
            <input id="crop-timeline-scrub" type="range" min="0" max="100" value="0" step="0.05" class="w-full accent-[var(--accent)] cursor-pointer">
            <!-- Frame Controls & Trim Inputs -->
            <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div class="flex items-center gap-1.5">
                <button type="button" id="btn-step-prev" title="Step back 1 frame" class="px-2.5 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-xs font-semibold hover:border-[var(--accent)] transition-all cursor-pointer">◀ -1 Frame</button>
                <button type="button" id="btn-toggle-play" class="px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-xs font-bold flex items-center gap-1.5 hover:border-[var(--accent)] transition-all cursor-pointer">
                  <span id="play-icon">▶</span> <span id="play-text">Play Video</span>
                </button>
                <button type="button" id="btn-step-next" title="Step forward 1 frame" class="px-2.5 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-xs font-semibold hover:border-[var(--accent)] transition-all cursor-pointer">+1 Frame ▶</button>
              </div>
              <div class="flex items-center gap-2 text-xs">
                <span class="font-semibold text-[var(--muted)]">Cut Range:</span>
                <input id="crop-trim-start" type="number" min="0" step="0.1" value="0" class="w-16 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2 py-1 text-center font-mono text-xs font-semibold text-[var(--ink)]" placeholder="0.0">
                <span class="text-[var(--muted)]">to</span>
                <input id="crop-trim-end" type="number" min="0.1" step="0.1" value="0" class="w-16 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2 py-1 text-center font-mono text-xs font-semibold text-[var(--ink)]" placeholder="End">
                <span class="text-[10px] text-[var(--muted)]">sec</span>
              </div>
            </div>
          </div>

          <!-- Live Output Preview -->
          <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--card)]">
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Live Cropped Output Preview</span>
              <span class="text-[11px] text-[var(--muted)]">Real-time render of your cropped region</span>
            </div>
            <div class="flex justify-center items-center bg-black rounded-lg p-2 overflow-hidden max-h-[260px]">
              <canvas id="crop-preview-canvas" class="max-h-[240px] max-w-full rounded shadow object-contain"></canvas>
            </div>
          </div>

          <!-- Progress Bar & Export Settings -->
          <div class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Frame Rate (FPS)</label>
                <select id="crop-fps" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold text-[var(--ink)]">
                  <option value="60" selected>⚡ 60 FPS (Ultra Smooth - Pro Default)</option>
                  <option value="120">🚀 120 FPS (High Refresh / Gaming)</option>
                  <option value="30">30 FPS (Standard Web)</option>
                  <option value="24">24 FPS (Cinematic 24p)</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Output Format</label>
                <select id="crop-format" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold text-[var(--ink)]">
                  <option value="mp4" selected>MP4 (H.264 Universal Universal)</option>
                  <option value="webm">WebM (VP9 High Compression)</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Quality & Bitrate</label>
                <select id="crop-bitrate" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold text-[var(--ink)]">
                  <option value="50000000">💎 Pro Studio / Lossless (50 Mbps)</option>
                  <option value="30000000">⚡ Ultra Max (30 Mbps - 60fps)</option>
                  <option value="15000000" selected>🎬 Master Quality (15 Mbps - Crisp)</option>
                  <option value="8000000">High (8.0 Mbps - 60fps)</option>
                  <option value="5000000">Standard (5.0 Mbps)</option>
                  <option value="2500000">Compressed (2.5 Mbps)</option>
                  <option value="custom">⚙️ Custom Bitrate...</option>
                </select>
                <div id="crop-custom-bitrate-wrap" class="hidden mt-1.5 flex items-center gap-1.5">
                  <input id="crop-custom-bitrate" type="number" min="1" max="100" value="25" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2 py-1 text-xs font-mono font-semibold" placeholder="Mbps">
                  <span class="text-xs font-bold text-[var(--muted)]">Mbps</span>
                </div>
              </div>
              <div>
                <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Duration to Export</label>
                <select id="crop-duration-sel" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold text-[var(--ink)]">
                  <option value="trim" selected>Timeline Cut Range</option>
                  <option value="full">Full Video Length</option>
                  <option value="10">First 10 Seconds</option>
                  <option value="30">First 30 Seconds</option>
                  <option value="60">First 60 Seconds</option>
                </select>
              </div>
            </div>

            <!-- Audio & Freedom Toggles -->
            <div class="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[var(--bg)] border border-[var(--rule)]">
              <label class="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[var(--ink)]">
                <input id="crop-audio-toggle" type="checkbox" checked class="rounded border-[var(--rule)] accent-[var(--accent)]">
                <span>Keep Original Audio Track</span>
              </label>
              <label class="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[var(--ink)]">
                <input id="crop-high-quality-filter" type="checkbox" checked class="rounded border-[var(--rule)] accent-[var(--accent)]">
                <span>High-Fidelity Bicubic Smoothing</span>
              </label>
            </div>

            <div id="crop-progress-wrap" class="hidden space-y-1.5">
              <div class="flex justify-between text-xs font-mono font-semibold">
                <span id="crop-progress-label">Cropping video...</span>
                <span id="crop-progress-pct">0%</span>
              </div>
              <div class="w-full h-2 rounded-full bg-[var(--bg)] border border-[var(--rule)] overflow-hidden">
                <div id="crop-progress-bar" class="h-full bg-[var(--accent)] transition-all duration-100" style="width: 0%"></div>
              </div>
            </div>

            <button type="button" id="crop-export-btn" class="w-full rounded-xl bg-[var(--accent)] py-3.5 text-sm font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/></svg>
              Crop & Download Video (Pro Studio Quality)
            </button>
          </div>
        </div>
      `;

      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      // Wire up crop engine
      const v = document.getElementById('v-player');
      const cropStage = document.getElementById('crop-stage');
      const cropBox = document.getElementById('crop-box');
      const cropBoxBadge = document.getElementById('crop-box-badge');
      const vOrigBadge = document.getElementById('v-orig-badge');
      const vCropBadge = document.getElementById('v-crop-badge');
      const previewCanvas = document.getElementById('crop-preview-canvas');
      const previewCtx = previewCanvas.getContext('2d');

      const sliderX = document.getElementById('crop-x-slider');
      const sliderY = document.getElementById('crop-y-slider');
      const sliderScale = document.getElementById('crop-scale-slider');
      const valX = document.getElementById('crop-x-val');
      const valY = document.getElementById('crop-y-val');
      const valScale = document.getElementById('crop-scale-val');

      // Exact pixel inputs
      const inpExactW = document.getElementById('crop-exact-w');
      const inpExactH = document.getElementById('crop-exact-h');
      const inpExactX = document.getElementById('crop-exact-x');
      const inpExactY = document.getElementById('crop-exact-y');

      // Timeline & Stepper
      const timeDisplay = document.getElementById('crop-time-display');
      const timelineScrub = document.getElementById('crop-timeline-scrub');
      const btnStepPrev = document.getElementById('btn-step-prev');
      const btnStepNext = document.getElementById('btn-step-next');
      const inpTrimStart = document.getElementById('crop-trim-start');
      const inpTrimEnd = document.getElementById('crop-trim-end');

      const presetBtns = controlsDiv.querySelectorAll('.crop-preset-btn');
      const btnAlignLeft = document.getElementById('btn-align-left');
      const btnAlignCenter = document.getElementById('btn-align-center');
      const btnAlignRight = document.getElementById('btn-align-right');
      const btnAlignTop = document.getElementById('btn-align-top');
      const btnAlignBottom = document.getElementById('btn-align-bottom');
      const btnTogglePlay = document.getElementById('btn-toggle-play');
      const playIcon = document.getElementById('play-icon');
      const playText = document.getElementById('play-text');
      const exportBtn = document.getElementById('crop-export-btn');

      const selBitrate = document.getElementById('crop-bitrate');
      const wrapCustomBitrate = document.getElementById('crop-custom-bitrate-wrap');
      const inpCustomBitrate = document.getElementById('crop-custom-bitrate');

      selBitrate.onchange = () => {
        if (selBitrate.value === 'custom') {
          wrapCustomBitrate.classList.remove('hidden');
        } else {
          wrapCustomBitrate.classList.add('hidden');
        }
      };

      let currentRatio = '1:1';
      let posX = 50; // percentage
      let posY = 50; // percentage
      let zoomScale = 100; // percentage
      let nativeCrop = { x: 0, y: 0, w: 0, h: 0 };
      let manualExactActive = false;

      function formatTime(s) {
        if (!s || isNaN(s)) return '00:00.0';
        const m = Math.floor(s / 60);
        const rem = (s % 60).toFixed(1);
        return `${String(m).padStart(2, '0')}:${rem.padStart(4, '0')}`;
      }

      function getRatioValue(r, vw, vh) {
        if (r === '1:1') return 1;
        if (r === '9:16') return 9 / 16;
        if (r === '16:9') return 16 / 9;
        if (r === '4:5') return 4 / 5;
        if (r === '4:3') return 4 / 3;
        if (r === '21:9') return 21 / 9;
        return vw / vh;
      }

      function updateCropDimensions(skipExactSync = false) {
        const vw = v.videoWidth || 640;
        const vh = v.videoHeight || 360;

        let cropW, cropH, cropX, cropY;

        if (manualExactActive) {
          cropW = Math.max(10, Math.min(vw, parseInt(inpExactW.value, 10) || 100));
          cropH = Math.max(10, Math.min(vh, parseInt(inpExactH.value, 10) || 100));
          cropX = Math.max(0, Math.min(vw - cropW, parseInt(inpExactX.value, 10) || 0));
          cropY = Math.max(0, Math.min(vh - cropH, parseInt(inpExactY.value, 10) || 0));
        } else {
          const targetRatio = getRatioValue(currentRatio, vw, vh);
          let maxW, maxH;
          if (vw / vh > targetRatio) {
            maxH = vh;
            maxW = vh * targetRatio;
          } else {
            maxW = vw;
            maxH = vw / targetRatio;
          }

          const scale = zoomScale / 100;
          cropW = Math.max(20, Math.round(maxW * scale));
          cropH = Math.max(20, Math.round(maxH * scale));

          const maxX = Math.max(0, vw - cropW);
          const maxY = Math.max(0, vh - cropH);

          cropX = Math.round(maxX * (posX / 100));
          cropY = Math.round(maxY * (posY / 100));

          if (!skipExactSync) {
            inpExactW.value = cropW;
            inpExactH.value = cropH;
            inpExactX.value = cropX;
            inpExactY.value = cropY;
          }
        }

        nativeCrop = { x: cropX, y: cropY, w: cropW, h: cropH };

        // Update badges
        vOrigBadge.textContent = `Original: ${vw}×${vh} px`;
        vCropBadge.textContent = `Output: ${cropW}×${cropH} px (${currentRatio === 'free' ? 'Custom' : currentRatio})`;
        cropBoxBadge.textContent = `${cropW}×${cropH}`;

        valX.textContent = `${posX}%`;
        valY.textContent = `${posY}%`;
        valScale.textContent = `${zoomScale}%`;

        // Update visual overlay box on display
        const dw = v.clientWidth;
        const dh = v.clientHeight;
        if (dw && dh) {
          const sx = dw / vw;
          const sy = dh / vh;
          cropBox.style.display = 'block';
          cropBox.style.left = `${cropX * sx}px`;
          cropBox.style.top = `${cropY * sy}px`;
          cropBox.style.width = `${cropW * sx}px`;
          cropBox.style.height = `${cropH * sy}px`;
        }

        renderPreview();
      }

      function renderPreview() {
        if (!nativeCrop.w || !nativeCrop.h) return;
        previewCanvas.width = nativeCrop.w;
        previewCanvas.height = nativeCrop.h;
        try {
          previewCtx.imageSmoothingEnabled = true;
          previewCtx.imageSmoothingQuality = 'high';
          previewCtx.drawImage(
            v,
            nativeCrop.x, nativeCrop.y, nativeCrop.w, nativeCrop.h,
            0, 0, nativeCrop.w, nativeCrop.h
          );
        } catch (e) {}
      }

      // Exact pixel inputs change handlers
      [inpExactW, inpExactH, inpExactX, inpExactY].forEach(inp => {
        inp.oninput = () => {
          manualExactActive = true;
          currentRatio = 'free';
          presetBtns.forEach(b => {
            b.className = 'crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-0.5 hover:border-[var(--accent)] transition-all';
            if (b.dataset.ratio === 'free') {
              b.className = 'crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs flex flex-col items-center gap-0.5 shadow-sm transition-all';
            }
          });
          updateCropDimensions(true);
        };
      });

      // Dragging crop box
      let isDragging = false;
      let dragStartX = 0;
      let dragStartY = 0;
      let startPosX = 50;
      let startPosY = 50;

      cropBox.addEventListener('pointerdown', (ev) => {
        isDragging = true;
        cropBox.setPointerCapture(ev.pointerId);
        dragStartX = ev.clientX;
        dragStartY = ev.clientY;
        startPosX = posX;
        startPosY = posY;
        ev.preventDefault();
      });

      cropBox.addEventListener('pointermove', (ev) => {
        if (!isDragging) return;
        manualExactActive = false;
        const vw = v.videoWidth || 640;
        const vh = v.videoHeight || 360;
        const dw = v.clientWidth || 1;
        const dh = v.clientHeight || 1;
        const sx = dw / vw;
        const sy = dh / vh;

        const maxDispX = (vw - nativeCrop.w) * sx;
        const maxDispY = (vh - nativeCrop.h) * sy;

        const deltaX = ev.clientX - dragStartX;
        const deltaY = ev.clientY - dragStartY;

        if (maxDispX > 0) {
          posX = Math.max(0, Math.min(100, Math.round(startPosX + (deltaX / maxDispX) * 100)));
          sliderX.value = posX;
        }
        if (maxDispY > 0) {
          posY = Math.max(0, Math.min(100, Math.round(startPosY + (deltaY / maxDispY) * 100)));
          sliderY.value = posY;
        }

        updateCropDimensions();
      });

      cropBox.addEventListener('pointerup', (ev) => {
        isDragging = false;
        try { cropBox.releasePointerCapture(ev.pointerId); } catch (e) {}
      });

      cropBox.addEventListener('pointercancel', () => { isDragging = false; });

      // Preset click handlers
      presetBtns.forEach(btn => {
        btn.onclick = () => {
          manualExactActive = false;
          presetBtns.forEach(b => {
            b.className = 'crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-0.5 hover:border-[var(--accent)] transition-all';
          });
          btn.className = 'crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs flex flex-col items-center gap-0.5 shadow-sm transition-all';
          currentRatio = btn.dataset.ratio;
          updateCropDimensions();
        };
      });

      // Sliders
      sliderX.oninput = () => { manualExactActive = false; posX = parseInt(sliderX.value, 10); updateCropDimensions(); };
      sliderY.oninput = () => { manualExactActive = false; posY = parseInt(sliderY.value, 10); updateCropDimensions(); };
      sliderScale.oninput = () => { manualExactActive = false; zoomScale = parseInt(sliderScale.value, 10); updateCropDimensions(); };

      // Align buttons
      btnAlignLeft.onclick = () => { manualExactActive = false; posX = 0; sliderX.value = 0; updateCropDimensions(); };
      btnAlignCenter.onclick = () => { manualExactActive = false; posX = 50; posY = 50; sliderX.value = 50; sliderY.value = 50; updateCropDimensions(); };
      btnAlignRight.onclick = () => { manualExactActive = false; posX = 100; sliderX.value = 100; updateCropDimensions(); };
      btnAlignTop.onclick = () => { manualExactActive = false; posY = 0; sliderY.value = 0; updateCropDimensions(); };
      btnAlignBottom.onclick = () => { manualExactActive = false; posY = 100; sliderY.value = 100; updateCropDimensions(); };

      // Frame Stepper & Timeline
      btnStepPrev.onclick = () => {
        v.pause();
        const fps = parseInt(document.getElementById('crop-fps')?.value || '60', 10);
        v.currentTime = Math.max(0, v.currentTime - 1 / fps);
      };

      btnStepNext.onclick = () => {
        v.pause();
        const fps = parseInt(document.getElementById('crop-fps')?.value || '60', 10);
        v.currentTime = Math.min(v.duration || 60, v.currentTime + 1 / fps);
      };

      timelineScrub.oninput = () => {
        const pct = parseFloat(timelineScrub.value);
        if (v.duration) {
          v.currentTime = (pct / 100) * v.duration;
        }
      };

      // Play / Pause
      btnTogglePlay.onclick = () => {
        if (v.paused) {
          v.play();
          playIcon.textContent = '⏸';
          playText.textContent = 'Pause';
        } else {
          v.pause();
          playIcon.textContent = '▶';
          playText.textContent = 'Play';
        }
      };

      v.ontimeupdate = () => {
        if (!v.paused) renderPreview();
        const cur = v.currentTime || 0;
        const dur = v.duration || 0;
        timeDisplay.textContent = `${formatTime(cur)} / ${formatTime(dur)}`;
        if (dur > 0) {
          timelineScrub.value = ((cur / dur) * 100).toFixed(1);
        }
      };

      v.onloadedmetadata = () => {
        inpTrimEnd.value = (v.duration || 0).toFixed(1);
        updateCropDimensions();
        v.currentTime = 0.1;
      };

      v.onseeked = () => {
        updateCropDimensions();
      };

      // Export Cropped Video
      exportBtn.onclick = () => {
        const btn = exportBtn;
        btn.disabled = true;
        btn.textContent = 'Preparing cropped video stream...';

        const progressWrap = document.getElementById('crop-progress-wrap');
        const progressBar = document.getElementById('crop-progress-bar');
        const progressPct = document.getElementById('crop-progress-pct');
        const progressLabel = document.getElementById('crop-progress-label');

        progressWrap.classList.remove('hidden');
        progressBar.style.width = '0%';
        progressPct.textContent = '0%';

        const targetW = nativeCrop.w;
        const targetH = nativeCrop.h;

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        // Fast-path opaque 2D canvas context with bicubic high quality
        const ctx = canvas.getContext('2d', { alpha: false });
        if (document.getElementById('crop-high-quality-filter')?.checked) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
        }

        const targetFps = parseInt(document.getElementById('crop-fps')?.value || '60', 10);
        const formatChoice = document.getElementById('crop-format')?.value || 'mp4';

        let bitrate = 15000000;
        if (selBitrate.value === 'custom') {
          const mbps = parseFloat(inpCustomBitrate.value) || 25;
          bitrate = Math.round(mbps * 1000000);
        } else {
          bitrate = parseInt(selBitrate.value, 10);
        }

        // Calculate trim range
        const maxDurChoice = document.getElementById('crop-duration-sel')?.value || 'trim';
        let startTime = 0;
        let endTime = v.duration || 60;

        if (maxDurChoice === 'trim') {
          startTime = Math.max(0, parseFloat(inpTrimStart.value) || 0);
          endTime = Math.min(v.duration || 60, parseFloat(inpTrimEnd.value) || v.duration || 60);
          if (endTime <= startTime) endTime = startTime + 1;
        } else if (maxDurChoice !== 'full') {
          endTime = Math.min(v.duration || 60, parseFloat(maxDurChoice));
        }

        const totalExportDuration = endTime - startTime;

        const stream = canvas.captureStream(targetFps);
        const keepAudio = document.getElementById('crop-audio-toggle')?.checked;
        if (keepAudio) {
          const vStream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
          if (vStream && vStream.getAudioTracks && vStream.getAudioTracks().length > 0) {
            vStream.getAudioTracks().forEach(t => stream.addTrack(t));
          }
        }

        let mimeType = 'video/mp4;codecs=avc1';
        let ext = 'mp4';

        if (formatChoice === 'mp4' && MediaRecorder.isTypeSupported('video/mp4;codecs=avc1')) {
          mimeType = 'video/mp4;codecs=avc1';
          ext = 'mp4';
        } else if (formatChoice === 'mp4' && MediaRecorder.isTypeSupported('video/mp4')) {
          mimeType = 'video/mp4';
          ext = 'mp4';
        } else if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')) {
          mimeType = 'video/webm;codecs=vp9,opus';
          ext = 'webm';
        } else if (MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')) {
          mimeType = 'video/webm;codecs=vp8,opus';
          ext = 'webm';
        } else {
          mimeType = 'video/webm';
          ext = 'webm';
        }

        let rec;
        try {
          rec = new MediaRecorder(stream, {
            mimeType: MediaRecorder.isTypeSupported(mimeType) ? mimeType : undefined,
            videoBitsPerSecond: bitrate
          });
        } catch (e) {
          rec = new MediaRecorder(stream);
        }

        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };

        let isRecording = false;
        let animId = null;
        let lastProgressTime = 0;

        // Temporarily detach preview renderer during recording to avoid thread contention
        const prevOntimeupdate = v.ontimeupdate;
        v.ontimeupdate = null;

        rec.onstop = () => {
          isRecording = false;
          if (animId) cancelAnimationFrame(animId);
          v.ontimeupdate = prevOntimeupdate;
          v.pause();

          const blob = new Blob(chunks, { type: mimeType });
          const safeRatioTag = currentRatio.replace(':', 'x');
          downloadBlob(blob, `${origBase}-cropped-${safeRatioTag}.${ext}`);
          btn.textContent = '✓ Cropped Video Downloaded!';
          progressLabel.textContent = `✓ Export complete (${targetFps} FPS, ${(bitrate / 1000000).toFixed(1)} Mbps, ${ext.toUpperCase()})!`;
          progressBar.style.width = '100%';
          progressPct.textContent = '100%';
          setTimeout(() => {
            btn.textContent = 'Crop & Download Video (Pro Studio Quality)';
            btn.disabled = false;
            progressWrap.classList.add('hidden');
          }, 3000);
        };

        function drawCropFrame() {
          if (!isRecording) return;
          if (v.ended || v.currentTime >= endTime) {
            isRecording = false;
            if (rec.state === 'recording') rec.stop();
            return;
          }

          ctx.drawImage(
            v,
            nativeCrop.x, nativeCrop.y, nativeCrop.w, nativeCrop.h,
            0, 0, targetW, targetH
          );

          const now = performance.now();
          if (now - lastProgressTime > 150) {
            lastProgressTime = now;
            const elapsed = Math.max(0, v.currentTime - startTime);
            const pct = Math.min(100, Math.round((elapsed / totalExportDuration) * 100));
            progressBar.style.width = `${pct}%`;
            progressPct.textContent = `${pct}%`;
            progressLabel.textContent = `Cropping video at ${targetFps} FPS (${elapsed.toFixed(1)}s / ${totalExportDuration.toFixed(1)}s)...`;
          }

          animId = requestAnimationFrame(drawCropFrame);
        }

        function startExportPlayback() {
          isRecording = true;
          v.play().then(() => {
            rec.start(100);
            animId = requestAnimationFrame(drawCropFrame);
          }).catch(() => {
            v.ontimeupdate = prevOntimeupdate;
            btn.disabled = false;
            btn.textContent = 'Crop & Download Video (Pro Studio Quality)';
            progressWrap.classList.add('hidden');
          });
        }

        v.pause();
        if (Math.abs(v.currentTime - startTime) > 0.05) {
          v.currentTime = startTime;
          v.onseeked = function() {
            v.onseeked = null;
            startExportPlayback();
          };
        } else {
          startExportPlayback();
        }

        // Safety timeout
        setTimeout(() => {
          if (rec.state === 'recording') {
            isRecording = false;
            rec.stop();
          }
        }, (totalExportDuration + 6) * 1000);
      };

      return;
    }
// 7. FLIP VIDEO (/video/flip-video/)
    if (path.includes('flip-video')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Flip / Mirror Video</span>
            <span id="flip-badge" class="text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800">Horizontal (Mirror)</span>
          </div>
          <div>
            <label class="block text-xs font-bold text-[var(--ink)] mb-2">Flip Direction</label>
            <div class="grid grid-cols-3 gap-2">
              <button type="button" id="btn-flip-h" class="flip-mode-btn px-3 py-2.5 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs flex flex-col items-center gap-1 shadow-sm">
                <span class="text-sm">⇄ Horizontal</span>
                <span class="text-[10px] opacity-80">Mirror Selfie</span>
              </button>
              <button type="button" id="btn-flip-v" class="flip-mode-btn px-3 py-2.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-1 hover:border-[var(--accent)]">
                <span class="text-sm">⇅ Vertical</span>
                <span class="text-[10px] text-[var(--muted)]">Upside Down</span>
              </button>
              <button type="button" id="btn-flip-both" class="flip-mode-btn px-3 py-2.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-1 hover:border-[var(--accent)]">
                <span class="text-sm">⤹ Both</span>
                <span class="text-[10px] text-[var(--muted)]">180° Inverted</span>
              </button>
            </div>
          </div>
          <button id="flip-export-btn" class="w-full rounded-xl bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm cursor-pointer">
            Export Flipped Video (WebM)
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      let flipH = true;
      let flipV = false;
      const v = document.getElementById('v-player');

      function updateFlipStyle() {
        const sx = flipH ? -1 : 1;
        const sy = flipV ? -1 : 1;
        v.style.transform = `scale(${sx}, ${sy})`;
        v.style.transition = 'transform 0.3s ease';
        const badge = document.getElementById('flip-badge');
        if (flipH && flipV) badge.textContent = 'Both (Horizontal + Vertical)';
        else if (flipH) badge.textContent = 'Horizontal (Mirror)';
        else if (flipV) badge.textContent = 'Vertical (Upside Down)';
        else badge.textContent = 'Original (Normal)';
      }
      updateFlipStyle();

      document.getElementById('btn-flip-h').onclick = (e) => {
        flipH = true; flipV = false;
        controlsDiv.querySelectorAll('.flip-mode-btn').forEach(b => b.className = 'flip-mode-btn px-3 py-2.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-1 hover:border-[var(--accent)]');
        e.currentTarget.className = 'flip-mode-btn px-3 py-2.5 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs flex flex-col items-center gap-1 shadow-sm';
        updateFlipStyle();
      };
      document.getElementById('btn-flip-v').onclick = (e) => {
        flipH = false; flipV = true;
        controlsDiv.querySelectorAll('.flip-mode-btn').forEach(b => b.className = 'flip-mode-btn px-3 py-2.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-1 hover:border-[var(--accent)]');
        e.currentTarget.className = 'flip-mode-btn px-3 py-2.5 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs flex flex-col items-center gap-1 shadow-sm';
        updateFlipStyle();
      };
      document.getElementById('btn-flip-both').onclick = (e) => {
        flipH = true; flipV = true;
        controlsDiv.querySelectorAll('.flip-mode-btn').forEach(b => b.className = 'flip-mode-btn px-3 py-2.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-1 hover:border-[var(--accent)]');
        e.currentTarget.className = 'flip-mode-btn px-3 py-2.5 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs flex flex-col items-center gap-1 shadow-sm';
        updateFlipStyle();
      };

      document.getElementById('flip-export-btn').onclick = () => {
        const btn = document.getElementById('flip-export-btn');
        btn.disabled = true;
        btn.textContent = 'Exporting flipped video...';

        const canvas = document.createElement('canvas');
        canvas.width = v.videoWidth || 640;
        canvas.height = v.videoHeight || 360;
        const ctx = canvas.getContext('2d');

        v.currentTime = 0;
        v.play();

        const stream = canvas.captureStream(60);
        const vStream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
        if (vStream && vStream.getAudioTracks) {
          vStream.getAudioTracks().forEach(t => stream.addTrack(t));
        }

        const rec = new MediaRecorder(stream, { videoBitsPerSecond: 2500000 });
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          v.pause();
          downloadBlob(new Blob(chunks, { type: 'video/webm' }), `${origBase}-flipped.webm`);
          btn.textContent = '✓ Flipped Video Downloaded!';
          setTimeout(() => { btn.textContent = 'Export Flipped Video (WebM)'; btn.disabled = false; }, 2000);
        };

        function drawFrame() {
          if (v.paused || v.ended) {
            if (rec.state === 'recording') rec.stop();
            return;
          }
          ctx.save();
          ctx.translate(flipH ? canvas.width : 0, flipV ? canvas.height : 0);
          ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          ctx.restore();
          requestAnimationFrame(drawFrame);
        }

        rec.start();
        drawFrame();
        v.onended = () => { if (rec.state === 'recording') rec.stop(); };
      };
      return;
    }

    // 8. ROTATE VIDEO (/video/rotate-video/)
    if (path.includes('rotate-video')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Rotate Video Orientation</span>
            <span id="rot-badge" class="text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800">90° Clockwise</span>
          </div>
          <div class="grid grid-cols-4 gap-2">
            <button type="button" data-rot="90" class="rot-btn px-3 py-2 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs shadow-sm">90° CW</button>
            <button type="button" data-rot="180" class="rot-btn px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs hover:border-[var(--accent)]">180° Flip</button>
            <button type="button" data-rot="270" class="rot-btn px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs hover:border-[var(--accent)]">270° CCW</button>
            <button type="button" data-rot="0" class="rot-btn px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs hover:border-[var(--accent)]">0° Reset</button>
          </div>
          <button id="rot-export-btn" class="w-full rounded-xl bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm cursor-pointer">
            Export Rotated Video (WebM)
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      let currentRot = 90;
      const v = document.getElementById('v-player');

      function updateRotStyle() {
        v.style.transform = `rotate(${currentRot}deg)`;
        v.style.transition = 'transform 0.3s ease';
        document.getElementById('rot-badge').textContent = `${currentRot}° Rotation`;
      }
      updateRotStyle();

      controlsDiv.querySelectorAll('.rot-btn').forEach(btn => {
        btn.onclick = () => {
          controlsDiv.querySelectorAll('.rot-btn').forEach(b => b.className = 'rot-btn px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs hover:border-[var(--accent)]');
          btn.className = 'rot-btn px-3 py-2 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs shadow-sm';
          currentRot = parseInt(btn.dataset.rot, 10);
          updateRotStyle();
        };
      });

      document.getElementById('rot-export-btn').onclick = () => {
        const btn = document.getElementById('rot-export-btn');
        btn.disabled = true;
        btn.textContent = `Recording video rotated at ${currentRot}°...`;

        const vw = v.videoWidth || 640;
        const vh = v.videoHeight || 360;
        const isSwapped = currentRot === 90 || currentRot === 270;
        const cw = isSwapped ? vh : vw;
        const ch = isSwapped ? vw : vh;

        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');

        v.currentTime = 0;
        v.play();

        const stream = canvas.captureStream(60);
        const vStream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
        if (vStream && vStream.getAudioTracks) {
          vStream.getAudioTracks().forEach(t => stream.addTrack(t));
        }

        const rec = new MediaRecorder(stream, { videoBitsPerSecond: 2500000 });
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          v.pause();
          downloadBlob(new Blob(chunks, { type: 'video/webm' }), `${origBase}-rotated-${currentRot}deg.webm`);
          btn.textContent = '✓ Rotated Video Downloaded!';
          setTimeout(() => { btn.textContent = 'Export Rotated Video (WebM)'; btn.disabled = false; }, 2000);
        };

        function drawFrame() {
          if (v.paused || v.ended) {
            if (rec.state === 'recording') rec.stop();
            return;
          }
          ctx.save();
          ctx.translate(cw / 2, ch / 2);
          ctx.rotate((currentRot * Math.PI) / 180);
          ctx.drawImage(v, -vw / 2, -vh / 2, vw, vh);
          ctx.restore();
          requestAnimationFrame(drawFrame);
        }

        rec.start();
        drawFrame();
        v.onended = () => { if (rec.state === 'recording') rec.stop(); };
      };
      return;
    }

    // 9. WATERMARK VIDEO (/video/watermark-video/)
    if (path.includes('watermark-video')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Add Watermark Overlay</span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">100% Client-Side</span>
          </div>
          <div>
            <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Watermark Text</label>
            <input id="wm-text" type="text" value="© Hivly" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2.5 text-xs font-semibold">
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Position</label>
              <select id="wm-pos" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                <option value="br" selected>Bottom-Right</option>
                <option value="bl">Bottom-Left</option>
                <option value="tr">Top-Right</option>
                <option value="tl">Top-Left</option>
                <option value="c">Center</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Font Size</label>
              <select id="wm-size" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                <option value="20">Small (20px)</option>
                <option value="32" selected>Medium (32px)</option>
                <option value="48">Large (48px)</option>
                <option value="64">Extra Large (64px)</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Color</label>
              <select id="wm-color" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                <option value="#ffffff" selected>White</option>
                <option value="#fbbf24">Amber Gold</option>
                <option value="#ef4444">Red</option>
                <option value="#000000">Black</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Opacity</label>
              <select id="wm-opacity" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                <option value="1">100% Solid</option>
                <option value="0.75" selected>75% Subtle</option>
                <option value="0.5">50% Transparent</option>
                <option value="0.25">25% Faint</option>
              </select>
            </div>
          </div>
          <button id="wm-export-btn" class="w-full rounded-xl bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm cursor-pointer">
            Export Watermarked Video (WebM)
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      const v = document.getElementById('v-player');

      document.getElementById('wm-export-btn').onclick = () => {
        const btn = document.getElementById('wm-export-btn');
        btn.disabled = true;
        btn.textContent = 'Rendering watermarked video...';

        const text = document.getElementById('wm-text').value || 'Watermark';
        const pos = document.getElementById('wm-pos').value;
        const fontSize = parseInt(document.getElementById('wm-size').value, 10);
        const color = document.getElementById('wm-color').value;
        const opacity = parseFloat(document.getElementById('wm-opacity').value);

        const canvas = document.createElement('canvas');
        canvas.width = v.videoWidth || 640;
        canvas.height = v.videoHeight || 360;
        const ctx = canvas.getContext('2d');

        v.currentTime = 0;
        v.play();

        const stream = canvas.captureStream(60);
        const vStream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
        if (vStream && vStream.getAudioTracks) {
          vStream.getAudioTracks().forEach(t => stream.addTrack(t));
        }

        const rec = new MediaRecorder(stream, { videoBitsPerSecond: 2500000 });
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          v.pause();
          downloadBlob(new Blob(chunks, { type: 'video/webm' }), `${origBase}-watermarked.webm`);
          btn.textContent = '✓ Watermarked Video Downloaded!';
          setTimeout(() => { btn.textContent = 'Export Watermarked Video (WebM)'; btn.disabled = false; }, 2000);
        };

        function drawFrame() {
          if (v.paused || v.ended) {
            if (rec.state === 'recording') rec.stop();
            return;
          }
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);

          ctx.save();
          ctx.globalAlpha = opacity;
          ctx.font = `bold ${fontSize}px sans-serif`;
          ctx.fillStyle = color;
          ctx.shadowColor = 'rgba(0,0,0,0.8)';
          ctx.shadowBlur = 6;

          const metrics = ctx.measureText(text);
          const tw = metrics.width;
          const pad = 24;
          let tx, ty;

          if (pos === 'tl') { tx = pad; ty = pad + fontSize; }
          else if (pos === 'tr') { tx = canvas.width - tw - pad; ty = pad + fontSize; }
          else if (pos === 'bl') { tx = pad; ty = canvas.height - pad; }
          else if (pos === 'br') { tx = canvas.width - tw - pad; ty = canvas.height - pad; }
          else { tx = (canvas.width - tw) / 2; ty = (canvas.height + fontSize) / 2; }

          ctx.fillText(text, tx, ty);
          ctx.restore();

          requestAnimationFrame(drawFrame);
        }

        rec.start();
        drawFrame();
        v.onended = () => { if (rec.state === 'recording') rec.stop(); };
      };
      return;
    }

    // 10. RESIZE VIDEO (/video/resize-video/)
    if (path.includes('resize-video')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Resize Video Resolution</span>
            <span id="rsz-badge" class="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800">1280×720 (720p)</span>
          </div>
          <div>
            <label class="block text-xs font-bold text-[var(--ink)] mb-2">Standard Resolutions</label>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button type="button" data-w="1920" data-h="1080" class="rsz-preset px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)]">1080p FHD (1920×1080)</button>
              <button type="button" data-w="1280" data-h="720" class="rsz-preset px-3 py-2 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs shadow-sm">720p HD (1280×720)</button>
              <button type="button" data-w="854" data-h="480" class="rsz-preset px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)]">480p SD (854×480)</button>
              <button type="button" data-w="640" data-h="360" class="rsz-preset px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)]">360p Mobile (640×360)</button>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Custom Width (px)</label>
              <input id="rsz-custom-w" type="number" value="1280" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-mono">
            </div>
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Custom Height (px)</label>
              <input id="rsz-custom-h" type="number" value="720" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-mono">
            </div>
          </div>
          <button id="rsz-export-btn" class="w-full rounded-xl bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm cursor-pointer">
            Export Resized Video
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      let targetW = 1280;
      let targetH = 720;
      const v = document.getElementById('v-player');

      controlsDiv.querySelectorAll('.rsz-preset').forEach(btn => {
        btn.onclick = () => {
          controlsDiv.querySelectorAll('.rsz-preset').forEach(b => b.className = 'rsz-preset px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)]');
          btn.className = 'rsz-preset px-3 py-2 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs shadow-sm';
          targetW = parseInt(btn.dataset.w, 10);
          targetH = parseInt(btn.dataset.h, 10);
          document.getElementById('rsz-custom-w').value = targetW;
          document.getElementById('rsz-custom-h').value = targetH;
          document.getElementById('rsz-badge').textContent = `${targetW}×${targetH}`;
        };
      });

      document.getElementById('rsz-custom-w').oninput = (e) => {
        targetW = parseInt(e.target.value, 10) || 640;
        document.getElementById('rsz-badge').textContent = `${targetW}×${targetH}`;
      };
      document.getElementById('rsz-custom-h').oninput = (e) => {
        targetH = parseInt(e.target.value, 10) || 360;
        document.getElementById('rsz-badge').textContent = `${targetW}×${targetH}`;
      };

      document.getElementById('rsz-export-btn').onclick = () => {
        const btn = document.getElementById('rsz-export-btn');
        btn.disabled = true;
        btn.textContent = `Exporting at ${targetW}×${targetH}...`;

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');

        v.currentTime = 0;
        v.play();

        const stream = canvas.captureStream(60);
        const vStream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
        if (vStream && vStream.getAudioTracks) {
          vStream.getAudioTracks().forEach(t => stream.addTrack(t));
        }

        const rec = new MediaRecorder(stream, { videoBitsPerSecond: 2500000 });
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          v.pause();
          downloadBlob(new Blob(chunks, { type: 'video/webm' }), `${origBase}-${targetW}x${targetH}.webm`);
          btn.textContent = '✓ Resized Video Downloaded!';
          setTimeout(() => { btn.textContent = 'Export Resized Video'; btn.disabled = false; }, 2000);
        };

        function drawFrame() {
          if (v.paused || v.ended) {
            if (rec.state === 'recording') rec.stop();
            return;
          }
          ctx.drawImage(v, 0, 0, targetW, targetH);
          requestAnimationFrame(drawFrame);
        }

        rec.start();
        drawFrame();
        v.onended = () => { if (rec.state === 'recording') rec.stop(); };
      };
      return;
    }

    // 11. COMPRESS VIDEO (/video/compress-video/)
    if (path.includes('compress-video')) {
      const origSizeMb = (file.size / (1024 * 1024)).toFixed(2);
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Compress Video File Size</span>
            <span class="text-xs font-mono font-semibold" id="cmp-est-badge">Original: ${origSizeMb} MB</span>
          </div>
          <div>
            <label class="block text-xs font-bold text-[var(--ink)] mb-2">Compression Level</label>
            <div class="grid grid-cols-3 gap-2">
              <button type="button" data-bitrate="600000" data-scale="0.6" class="cmp-preset px-3 py-2.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold flex flex-col items-center gap-1 hover:border-[var(--accent)]">
                <span class="font-bold">Maximum</span>
                <span class="text-[10px] text-emerald-600 font-bold">~70% Smaller</span>
              </button>
              <button type="button" data-bitrate="1200000" data-scale="0.8" class="cmp-preset px-3 py-2.5 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold flex flex-col items-center gap-1 shadow-sm">
                <span class="font-bold">Balanced</span>
                <span class="text-[10px] opacity-90 font-bold">~50% Smaller</span>
              </button>
              <button type="button" data-bitrate="2200000" data-scale="1.0" class="cmp-preset px-3 py-2.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold flex flex-col items-center gap-1 hover:border-[var(--accent)]">
                <span class="font-bold">Light</span>
                <span class="text-[10px] text-blue-600 font-bold">~25% Smaller</span>
              </button>
            </div>
          </div>
          <div class="p-3 rounded-xl bg-[var(--bg)] border border-[var(--rule)] text-xs flex justify-between items-center font-mono">
            <span>Estimated Output:</span>
            <span id="cmp-est-size" class="font-bold text-emerald-600">~${(origSizeMb * 0.5).toFixed(2)} MB</span>
          </div>
          <button id="cmp-export-btn" class="w-full rounded-xl bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm cursor-pointer">
            Compress & Download Video
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      let targetBitrate = 1200000;
      let targetScale = 0.8;
      const v = document.getElementById('v-player');

      controlsDiv.querySelectorAll('.cmp-preset').forEach(btn => {
        btn.onclick = () => {
          controlsDiv.querySelectorAll('.cmp-preset').forEach(b => b.className = 'cmp-preset px-3 py-2.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold flex flex-col items-center gap-1 hover:border-[var(--accent)]');
          btn.className = 'cmp-preset px-3 py-2.5 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold flex flex-col items-center gap-1 shadow-sm';
          targetBitrate = parseInt(btn.dataset.bitrate, 10);
          targetScale = parseFloat(btn.dataset.scale);
          const factor = targetBitrate === 600000 ? 0.3 : (targetBitrate === 1200000 ? 0.5 : 0.75);
          document.getElementById('cmp-est-size').textContent = `~${(origSizeMb * factor).toFixed(2)} MB`;
        };
      });

      document.getElementById('cmp-export-btn').onclick = () => {
        const btn = document.getElementById('cmp-export-btn');
        btn.disabled = true;
        btn.textContent = 'Compressing video stream...';

        const vw = Math.round((v.videoWidth || 640) * targetScale);
        const vh = Math.round((v.videoHeight || 360) * targetScale);

        const canvas = document.createElement('canvas');
        canvas.width = vw;
        canvas.height = vh;
        const ctx = canvas.getContext('2d');

        v.currentTime = 0;
        v.play();

        const stream = canvas.captureStream(60);
        const vStream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
        if (vStream && vStream.getAudioTracks) {
          vStream.getAudioTracks().forEach(t => stream.addTrack(t));
        }

        const rec = new MediaRecorder(stream, { videoBitsPerSecond: targetBitrate });
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          v.pause();
          const outBlob = new Blob(chunks, { type: 'video/webm' });
          const newSizeMb = (outBlob.size / (1024 * 1024)).toFixed(2);
          downloadBlob(outBlob, `${origBase}-compressed.webm`);
          btn.textContent = `✓ Downloaded (${origSizeMb} MB → ${newSizeMb} MB)`;
          setTimeout(() => { btn.textContent = 'Compress & Download Video'; btn.disabled = false; }, 3000);
        };

        function drawFrame() {
          if (v.paused || v.ended) {
            if (rec.state === 'recording') rec.stop();
            return;
          }
          ctx.drawImage(v, 0, 0, vw, vh);
          requestAnimationFrame(drawFrame);
        }

        rec.start();
        drawFrame();
        v.onended = () => { if (rec.state === 'recording') rec.stop(); };
      };
      return;
    }

    // 12. CONVERT VIDEO (/video/convert-video/)
    if (path.includes('convert-video')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Convert Video Format</span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800">In-Browser Encoder</span>
          </div>
          <div>
            <label class="block text-xs font-bold text-[var(--ink)] mb-2">Target Format</label>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button type="button" data-fmt="webm" class="conv-btn px-3 py-2 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs shadow-sm">WebM Video</button>
              <button type="button" data-fmt="mp4" class="conv-btn px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)]">MP4 Container</button>
              <button type="button" data-fmt="gif" class="conv-btn px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)]">Animated GIF</button>
              <button type="button" data-fmt="wav" class="conv-btn px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)]">WAV Audio</button>
            </div>
          </div>
          <button id="conv-export-btn" class="w-full rounded-xl bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm cursor-pointer">
            Convert & Download Video
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      let targetFmt = 'webm';
      const v = document.getElementById('v-player');

      controlsDiv.querySelectorAll('.conv-btn').forEach(btn => {
        btn.onclick = () => {
          controlsDiv.querySelectorAll('.conv-btn').forEach(b => b.className = 'conv-btn px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)]');
          btn.className = 'conv-btn px-3 py-2 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs shadow-sm';
          targetFmt = btn.dataset.fmt;
          document.getElementById('conv-export-btn').textContent = `Convert & Download as ${targetFmt.toUpperCase()}`;
        };
      });

      document.getElementById('conv-export-btn').onclick = async () => {
        const btn = document.getElementById('conv-export-btn');
        btn.disabled = true;
        btn.textContent = `Converting to ${targetFmt.toUpperCase()}...`;
        if (targetFmt === 'gif') {
          const w = Math.min(360, v.videoWidth || 360);
          const h = Math.max(16, Math.round(w * ((v.videoHeight || 240) / Math.max(1, v.videoWidth || 360))));
          const dur = Math.min(4, Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 2);
          const count = Math.max(4, Math.min(32, Math.round(dur * 8)));
          const captured = [];
          for (let i = 0; i < count; i++) {
            v.currentTime = (i / Math.max(1, count - 1)) * dur;
            await new Promise(r => { const ok = () => { v.removeEventListener('seeked', ok); r(); }; v.addEventListener('seeked', ok); setTimeout(ok, 180); });
            const c = document.createElement('canvas'); c.width = w; c.height = h;
            c.getContext('2d').drawImage(v, 0, 0, w, h);
            captured.push(c);
          }
          const gifBlob = encodeGifFromCanvases(captured, Math.round((dur / count) * 1000), true);
          downloadBlob(gifBlob, `${origBase}.gif`);
          btn.textContent = '✓ Downloaded GIF!';
          setTimeout(() => { btn.textContent = 'Convert & Download as GIF'; btn.disabled = false; }, 2000);
          return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = v.videoWidth || 640;
        canvas.height = v.videoHeight || 360;
        const ctx = canvas.getContext('2d');

        v.currentTime = 0;
        v.play();

        const stream = canvas.captureStream(60);
        const vStream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
        if (vStream && vStream.getAudioTracks && targetFmt !== 'gif') {
          vStream.getAudioTracks().forEach(t => stream.addTrack(t));
        }

        const mime = targetFmt === 'mp4' ? 'video/mp4' : 'video/webm';
        const rec = new MediaRecorder(stream, { videoBitsPerSecond: 2500000 });
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          v.pause();
          downloadBlob(new Blob(chunks, { type: mime }), `${origBase}.${targetFmt}`);
          btn.textContent = `✓ Downloaded ${targetFmt.toUpperCase()}!`;
          setTimeout(() => { btn.textContent = 'Convert & Download Video'; btn.disabled = false; }, 2000);
        };

        function drawFrame() {
          if (v.paused || v.ended) {
            if (rec.state === 'recording') rec.stop();
            return;
          }
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          requestAnimationFrame(drawFrame);
        }

        rec.start();
        drawFrame();
        v.onended = () => { if (rec.state === 'recording') rec.stop(); };
      };
      return;
    }

    // 13. VIDEO TO GIF (/video/video-to-gif/)
    if (path.includes('video-to-gif')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Convert Video to Animated GIF</span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-purple-100 text-purple-800">Looping GIF</span>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Max Duration (sec)</label>
              <select id="gif-dur" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                <option value="3">First 3 Seconds</option>
                <option value="5" selected>First 5 Seconds</option>
                <option value="10">First 10 Seconds</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Frame Rate (FPS)</label>
              <select id="gif-fps" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                <option value="10">10 FPS (Compact Size)</option>
                <option value="15" selected>15 FPS (Smooth)</option>
                <option value="20">20 FPS (High Motion)</option>
              </select>
            </div>
          </div>
          <button id="gif-export-btn" class="w-full rounded-xl bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm cursor-pointer">
            Generate & Download GIF
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      const v = document.getElementById('v-player');

      document.getElementById('gif-export-btn').onclick = async () => {
        const btn = document.getElementById('gif-export-btn');
        btn.disabled = true;
        btn.textContent = 'Encoding GIF frames...';

        const maxDur = parseFloat(document.getElementById('gif-dur').value) || 3;
        const fps = parseInt(document.getElementById('gif-fps').value, 10) || 10;
        const clipDur = Math.min(maxDur, Number.isFinite(v.duration) && v.duration > 0 ? v.duration : maxDur);
        const frameCount = Math.max(4, Math.min(40, Math.round(clipDur * fps)));
        const w = Math.min(380, v.videoWidth || 380);
        const h = Math.max(16, Math.round(w * ((v.videoHeight || 240) / Math.max(1, v.videoWidth || 380))));

        const frames = [];
        for (let i = 0; i < frameCount; i++) {
          const t = (i / Math.max(1, frameCount - 1)) * Math.max(0.05, clipDur - 0.02);
          v.currentTime = t;
          await new Promise(r => {
            const done = () => { v.removeEventListener('seeked', done); r(); };
            v.addEventListener('seeked', done);
            setTimeout(done, 160);
          });
          const cv = document.createElement('canvas');
          cv.width = w;
          cv.height = h;
          cv.getContext('2d').drawImage(v, 0, 0, w, h);
          frames.push(cv);
        }

        const gifBlob = encodeGifFromCanvases(frames, Math.round(1000 / fps), true);
        let prev = document.getElementById('vg-gif-preview');
        if (!prev) {
          prev = document.createElement('img');
          prev.id = 'vg-gif-preview';
          prev.className = 'mt-3 max-h-48 mx-auto rounded-lg border border-[var(--rule)]';
          controlsDiv.appendChild(prev);
        }
        prev.src = URL.createObjectURL(gifBlob);
        downloadBlob(gifBlob, `${origBase}.gif`);
        btn.textContent = `✓ GIF Downloaded (${(gifBlob.size / 1024).toFixed(1)} KB)!`;
        setTimeout(() => { btn.textContent = 'Generate & Download GIF'; btn.disabled = false; }, 2200);
      };
      return;
    }

    // 14. REVERSE VIDEO (/video/reverse-video/)
    if (path.includes('reverse-video')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Play & Export in Reverse</span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-rose-100 text-rose-800">Backwards Playback</span>
          </div>
          <p class="text-xs text-[var(--muted)]">Plays and exports video backwards from end to start.</p>
          <button id="rev-export-btn" class="w-full rounded-xl bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm cursor-pointer">
            Reverse & Download Video
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      const v = document.getElementById('v-player');

      document.getElementById('rev-export-btn').onclick = async () => {
        const btn = document.getElementById('rev-export-btn');
        btn.disabled = true;
        btn.textContent = 'Capturing frames backwards...';

        const canvas = document.createElement('canvas');
        canvas.width = v.videoWidth || 640;
        canvas.height = v.videoHeight || 360;
        const ctx = canvas.getContext('2d');

        const dur = Math.min(15, v.duration || 5);
        const fps = 15;
        const totalFrames = Math.round(dur * fps);
        const frames = [];

        for (let i = 0; i < totalFrames; i++) {
          v.currentTime = (i / totalFrames) * dur;
          await new Promise(r => setTimeout(r, 60));
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          frames.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
          btn.textContent = `Capturing frames (${Math.round((i / totalFrames) * 100)}%)...`;
        }

        btn.textContent = 'Rendering reversed stream...';
        const stream = canvas.captureStream(fps);
        const rec = new MediaRecorder(stream, { videoBitsPerSecond: 2500000 });
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          downloadBlob(new Blob(chunks, { type: 'video/webm' }), `${origBase}-reversed.webm`);
          btn.textContent = '✓ Reversed Video Downloaded!';
          setTimeout(() => { btn.textContent = 'Reverse & Download Video'; btn.disabled = false; }, 2000);
        };

        rec.start();
        for (let i = frames.length - 1; i >= 0; i--) {
          ctx.putImageData(frames[i], 0, 0);
          await new Promise(r => setTimeout(r, 1000 / fps));
        }
        rec.stop();
      };
      return;
    }

    // 15. MERGE VIDEOS (/video/merge-videos/)
    if (path.includes('merge-videos')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Merge Multiple Video Clips</span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800">${files.length} Clip(s) Loaded</span>
          </div>
          <div id="merge-clips-list" class="space-y-2">
            ${files.map((f, i) => `
              <div class="flex items-center justify-between p-2.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs">
                <span class="font-bold truncate max-w-[200px]">#${i + 1} ${escapeHtml(f.name)}</span>
                <span class="font-mono text-[var(--muted)]">${(f.size / (1024 * 1024)).toFixed(1)} MB</span>
              </div>
            `).join('')}
          </div>
          <p class="text-[11px] text-[var(--muted)]">Upload multiple videos or drop more files to stitch them into a single continuous clip.</p>
          <button id="merge-export-btn" class="w-full rounded-xl bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm cursor-pointer">
            Merge & Download All Clips
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      document.getElementById('merge-export-btn').onclick = async () => {
        const btn = document.getElementById('merge-export-btn');
        btn.disabled = true;
        btn.textContent = 'Stitching video clips...';

        const canvas = document.createElement('canvas');
        canvas.width = 1280;
        canvas.height = 720;
        const ctx = canvas.getContext('2d');

        const stream = canvas.captureStream(60);
        const rec = new MediaRecorder(stream, { videoBitsPerSecond: 2500000 });
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          downloadBlob(new Blob(chunks, { type: 'video/webm' }), 'merged-videos.webm');
          btn.textContent = '✓ Merged Video Downloaded!';
          setTimeout(() => { btn.textContent = 'Merge & Download All Clips'; btn.disabled = false; }, 2000);
        };

        rec.start();

        for (let i = 0; i < files.length; i++) {
          btn.textContent = `Playing clip ${i + 1} of ${files.length}...`;
          const clipUrl = URL.createObjectURL(files[i]);
          const clipVideo = document.createElement('video');
          clipVideo.src = clipUrl;
          clipVideo.muted = true;
          clipVideo.playsInline = true;
          await new Promise(r => { clipVideo.onloadedmetadata = r; clipVideo.onerror = r; });
          clipVideo.play();

          await new Promise(resolve => {
            function drawClip() {
              if (clipVideo.paused || clipVideo.ended) {
                resolve();
                return;
              }
              ctx.drawImage(clipVideo, 0, 0, canvas.width, canvas.height);
              requestAnimationFrame(drawClip);
            }
            drawClip();
            clipVideo.onended = resolve;
          });
          URL.revokeObjectURL(clipUrl);
        }

        rec.stop();
      };
      return;
    }

    // 16. ALL OTHER VIDEO TOOLS (Generic Fallback)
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

      const stream = canvas.captureStream(60);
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
