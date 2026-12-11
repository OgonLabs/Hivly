// Universal Client-Side Engine Bootstrap for Hivly Image & Video Tools
// 100% In-Browser Execution via Local JSZip, PDFLib, Canvas, Web Audio & MediaRecorder
(function () {
  if (window._hivlyImageEngineLoaded) return;
  window._hivlyImageEngineLoaded = true;

  const SUITE_CACHE_BUSTER = '20261125-img-v1';
  const suites = Object.create(null);
  const loadedBundles = new Map();
  let readyResolve = null;

  window.__hivlyImageLoadedBundles = [];
  window.__hivlyImageReady = new Promise((resolve) => {
    readyResolve = resolve;
  });

  function register(name, fn) {
    if (name && typeof fn === 'function') suites[name] = fn;
  }

  function run(name, ...args) {
    const fn = suites[name];
    if (typeof fn === 'function') return fn(...args);
    return undefined;
  }

  function loadBundle(name) {
    if (!name) return Promise.resolve();
    if (loadedBundles.has(name)) return loadedBundles.get(name);
    const p = new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = '/js/image-suites/' + name + '.js?v=' + SUITE_CACHE_BUSTER;
      s.async = false;
      s.onload = () => resolve();
      s.onerror = (err) => {
        console.warn('[hivly] Image suite bundle failed to load:', name, err);
        resolve();
      };
      document.head.appendChild(s);
    });
    loadedBundles.set(name, p);
    return p;
  }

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

  function getBundlesForPath(path) {
    const bundles = [];
    const add = (b) => { if (b && !bundles.includes(b)) bundles.push(b); };

    if (path.startsWith('/pdf/')) {
      if (path.includes('protect-pdf') || path.includes('unlock-pdf')) add('non-upload');
      return bundles;
    }

    if (path.startsWith('/video/')) {
      add('upload-pipeline');
      add('video');
      return bundles;
    }

    const isNonUpload =
      path.includes('aspect-ratio-calculator') ||
      path.includes('placeholder-image-generator') ||
      path.includes('youtube-thumbnail') ||
      path.includes('fake-tweet') ||
      path.includes('base64-to-image') ||
      path.includes('protect-pdf') ||
      path.includes('unlock-pdf') ||
      path.includes('metadata-remover') ||
      path.includes('ai-metadata') ||
      path.includes('mobile-wallpaper-generator') ||
      path.includes('fake-instagram-post-generator') ||
      path.includes('fake-facebook-post-generator');

    const isEditStudio =
      path.includes('watermark-image') ||
      path.includes('add-text-to-photo') ||
      path.includes('upscale-image') ||
      path.includes('rotate-image') ||
      path.includes('flip-image') ||
      path.includes('convert-image') ||
      path.includes('heic-to-jpg') ||
      path.includes('resize-image') ||
      path.includes('crop-image');

    const isCreativeStudio =
      path.includes('image-redactor') ||
      path.includes('blur-face') ||
      path.includes('social-image-resizer') ||
      path.includes('social-media-safe-zone-checker') ||
      path.includes('change-dpi') ||
      path.includes('emoji-optimizer') ||
      path.includes('image-to-ascii') ||
      path.includes('remove-background') ||
      path.includes('remove-gif-background') ||
      path.includes('apng-maker') ||
      path.includes('animated-webp-maker') ||
      path.includes('gif-maker') ||
      path.includes('measure-in-photo') ||
      path.includes('image-to-text') ||
      path.includes('watermark-finder');

    if (isNonUpload) add('non-upload');
    if (isEditStudio) add('studios-edit');
    if (isCreativeStudio) add('studios-creative');
    if (!bundles.length) add('upload-pipeline');
    return bundles;
  }

  /**
   * Shared interactive Before / After image comparison widget (Split Slider + Side-by-Side).
   */
  function renderBeforeAfterCompare(mountEl, opts = {}) {
    if (!mountEl) return;
    const {
      beforeUrl = '',
      afterUrl = '',
      beforeMeta = 'Original',
      afterMeta = 'Processed',
      savingsText = '',
      savingsPositive = true
    } = opts;
    if (!beforeUrl || !afterUrl) return;

    let mode = mountEl.dataset.compareMode || 'split';
    let splitPct = Number(mountEl.dataset.comparePct || 50);

    mountEl.innerHTML = `
      <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-3 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-2.5 text-xs">
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-bold text-[var(--ink)]">Visual Result &amp; Comparison</span>
            <span class="font-mono text-[var(--muted)]">${escapeHtml(beforeMeta)} → <strong class="text-[var(--ink)]">${escapeHtml(afterMeta)}</strong></span>
            ${savingsText ? `<span class="px-2 py-0.5 rounded-full font-bold ${savingsPositive ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'}">${escapeHtml(savingsText)}</span>` : ''}
          </div>
          <div class="flex items-center gap-1.5">
            <button type="button" data-cmp-mode="split" class="px-2.5 py-1 rounded-lg border font-bold ${mode === 'split' ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]' : 'border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)]'}">◧ Split Slider</button>
            <button type="button" data-cmp-mode="side" class="px-2.5 py-1 rounded-lg border font-bold ${mode === 'side' ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]' : 'border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)]'}">◫ Side-by-Side</button>
          </div>
        </div>
        <div data-cmp-stage class="relative overflow-hidden rounded-xl border border-[var(--rule)] bg-[#0f172a]/5"></div>
      </div>
    `;

    const stage = mountEl.querySelector('[data-cmp-stage]');
    const renderStage = () => {
      if (mode === 'side') {
        stage.innerHTML = `
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3 p-3">
            <div class="space-y-1.5 text-center">
              <div class="flex justify-between items-center text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]"><span>Before (Original)</span><span class="font-mono">${escapeHtml(beforeMeta)}</span></div>
              <img src="${beforeUrl}" alt="Original" class="w-full max-h-[380px] object-contain rounded-lg border border-[var(--rule)] bg-white mx-auto">
            </div>
            <div class="space-y-1.5 text-center">
              <div class="flex justify-between items-center text-[11px] font-bold uppercase tracking-wider text-emerald-500"><span>After (Result)</span><span class="font-mono">${escapeHtml(afterMeta)}</span></div>
              <img src="${afterUrl}" alt="Result" class="w-full max-h-[380px] object-contain rounded-lg border border-[var(--rule)] bg-white mx-auto">
            </div>
          </div>
        `;
      } else {
        stage.innerHTML = `
          <div class="relative flex items-center justify-center p-3 select-none">
            <div data-cmp-box class="relative inline-block max-w-full overflow-hidden rounded-lg border border-[var(--rule)] shadow-sm">
              <img src="${afterUrl}" alt="After" class="block max-w-full max-h-[400px] w-auto h-auto select-none pointer-events-none">
              <div data-cmp-before-wrap class="absolute inset-0 overflow-hidden pointer-events-none" style="clip-path: inset(0 ${100 - splitPct}% 0 0);">
                <img src="${beforeUrl}" alt="Before" class="block max-w-full max-h-[400px] w-full h-full object-contain select-none">
              </div>
              <div data-cmp-divider class="absolute top-0 bottom-0 w-0.5 bg-[var(--accent)] pointer-events-none" style="left: ${splitPct}%;">
                <div class="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-black flex items-center justify-center shadow-md border border-black/20">↔</div>
              </div>
              <span class="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/70 text-white text-[10px] font-bold pointer-events-none">BEFORE · ${escapeHtml(beforeMeta)}</span>
              <span class="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/70 text-emerald-300 text-[10px] font-bold pointer-events-none">AFTER · ${escapeHtml(afterMeta)}</span>
              <input data-cmp-range type="range" min="0" max="100" value="${splitPct}" aria-label="Comparison split slider" class="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize m-0">
            </div>
          </div>
        `;
        const rng = stage.querySelector('[data-cmp-range]');
        const bWrap = stage.querySelector('[data-cmp-before-wrap]');
        const divEl = stage.querySelector('[data-cmp-divider]');
        if (rng) {
          rng.oninput = () => {
            splitPct = Number(rng.value);
            mountEl.dataset.comparePct = String(splitPct);
            if (bWrap) bWrap.style.clipPath = `inset(0 ${100 - splitPct}% 0 0)`;
            if (divEl) divEl.style.left = `${splitPct}%`;
          };
        }
      }
    };

    mountEl.querySelectorAll('[data-cmp-mode]').forEach((btn) => {
      btn.onclick = () => {
        mode = btn.dataset.cmpMode;
        mountEl.dataset.compareMode = mode;
        mountEl.querySelectorAll('[data-cmp-mode]').forEach((b) => {
          b.className = b === btn
            ? 'px-2.5 py-1 rounded-lg border font-bold border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
            : 'px-2.5 py-1 rounded-lg border font-bold border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)]';
        });
        renderStage();
      };
    });
    renderStage();
  }

  window.__hivlyImageCore = {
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
    suites,
    register,
    run
  };

  async function init() {
    const path = window.location.pathname.toLowerCase();
    const bundles = getBundlesForPath(path);

    if (path.startsWith('/pdf/') && !bundles.length) {
      if (readyResolve) readyResolve([]);
      return;
    }

    await Promise.all(bundles.map(loadBundle));
    window.__hivlyImageLoadedBundles = bundles.slice();

    if (run('setupNonUploadTools', path)) {
      if (readyResolve) readyResolve(bundles);
      return;
    }

    if (path.startsWith('/pdf/')) {
      if (readyResolve) readyResolve(bundles);
      return;
    }

    const studioNames = [
      'setupWatermarkTool',
      'setupUpscaleTool',
      'setupRotateAndFlipTool',
      'setupConvertImageTool',
      'setupResizeImageTool',
      'setupCropperStudio',
      'setupRedactorStudio',
      'setupBlurFaceStudio',
      'setupSocialResizerStudio',
      'setupSafeZoneStudio',
      'setupChangeDpiTool',
      'setupEmojiOptimizerTool',
      'setupAsciiArtStudio',
      'setupRemoveBgStudio',
      'setupAnimatedMakerStudio',
      'setupPhotoMeasureAndOcrTools',
      'setupWatermarkFinderStudio'
    ];

    for (const sName of studioNames) {
      if (run(sName, path)) {
        if (readyResolve) readyResolve(bundles);
        return;
      }
    }

    // Fallback: ensure upload-pipeline is loaded even if a studio match returned false
    if (!bundles.includes('upload-pipeline')) {
      await loadBundle('upload-pipeline');
      bundles.push('upload-pipeline');
      window.__hivlyImageLoadedBundles = bundles.slice();
    }

    run('setupSliders');
    run('setupDropZones');
    if (path.includes('qr-code-generator')) run('setupQRGenerator');

    if (readyResolve) readyResolve(bundles);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
