(function (core) {
  'use strict';

  function findBytes(haystack, needle, from = 0) {
    outer: for (let i = from; i <= haystack.length - needle.length; i++) {
      for (let j = 0; j < needle.length; j++) {
        if (haystack[i + j] !== needle[j]) continue outer;
      }
      return i;
    }
    return -1;
  }

  function extractJpegs(bytes) {
    const startSig = [0xff, 0xd8, 0xff];
    const endSig = [0xff, 0xd9];
    const found = [];
    let pos = 0;
    while (pos < bytes.length && found.length < 30) {
      const s = findBytes(bytes, startSig, pos);
      if (s < 0) break;
      const e = findBytes(bytes, endSig, s + 3);
      if (e < 0) break;
      if (e - s > 256) found.push(bytes.slice(s, e + 2));
      pos = e + 2;
    }
    return found;
  }

  function formatBytes(n) {
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  }

  function readU32BE(b, off) {
    return ((b[off] << 24) | (b[off + 1] << 16) | (b[off + 2] << 8) | b[off + 3]) >>> 0;
  }

  function writeU32LE(b, off, val) {
    b[off] = val & 0xff;
    b[off + 1] = (val >>> 8) & 0xff;
    b[off + 2] = (val >>> 16) & 0xff;
    b[off + 3] = (val >>> 24) & 0xff;
  }

  function writeU32BE(b, off, val) {
    b[off] = (val >>> 24) & 0xff;
    b[off + 1] = (val >>> 16) & 0xff;
    b[off + 2] = (val >>> 8) & 0xff;
    b[off + 3] = val & 0xff;
  }

  function asciiAt(b, off, len) {
    let s = '';
    for (let i = 0; i < len && off + i < b.length; i++) {
      const c = b[off + i];
      s += c >= 32 && c <= 126 ? String.fromCharCode(c) : '.';
    }
    return s;
  }

  function loadJsZip() {
    if (window.JSZip) return Promise.resolve(window.JSZip);
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = '/js/jszip.min.js';
      s.onload = () => resolve(window.JSZip);
      s.onerror = () => reject(new Error('Failed to load JSZip'));
      document.head.appendChild(s);
    });
  }

  function openPreviewModal(item) {
    const existing = document.getElementById('rec-preview-modal');
    if (existing) existing.remove();
    const modal = document.createElement('div');
    modal.id = 'rec-preview-modal';
    modal.className = 'fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm';
    let bodyHtml = '';
    if (item.cat === 'Image') {
      bodyHtml = `<img src="${item.url}" class="max-h-[70vh] max-w-full rounded-lg object-contain mx-auto" />`;
    } else if (item.cat === 'Video') {
      bodyHtml = `<video src="${item.url}" controls autoplay playsinline class="max-h-[70vh] w-full rounded-lg bg-black"></video>`;
    } else if (item.cat === 'Audio') {
      bodyHtml = `<div class="p-6 text-center space-y-3"><p class="text-sm font-semibold text-[var(--ink)]">${item.name}</p><audio src="${item.url}" controls autoplay class="w-full"></audio></div>`;
    } else {
      bodyHtml = `<pre class="max-h-[60vh] overflow-auto rounded-lg bg-[var(--bg)] p-4 font-mono text-xs text-[var(--muted)] whitespace-pre-wrap">${item.hexPreview || 'Binary file ready for download.'}</pre>`;
    }
    modal.innerHTML = `
      <div class="w-full max-w-3xl rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-4 shadow-2xl">
        <div class="flex items-center justify-between gap-3 border-b border-[var(--rule)] pb-3">
          <div>
            <p class="text-sm font-bold text-[var(--ink)]">${item.name}</p>
            <p class="text-xs text-[var(--muted)]">${item.cat} · ${item.ext.toUpperCase()} · ${formatBytes(item.size)}${item.offset !== undefined ? ` · Offset 0x${item.offset.toString(16)}` : ''}</p>
          </div>
          <div class="flex items-center gap-2">
            <a href="${item.url}" download="${item.name}" class="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-bold text-[var(--on-accent)] hover:opacity-90">Download</a>
            <button type="button" id="rec-modal-close" class="rounded-lg border border-[var(--rule)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-white/10">Close</button>
          </div>
        </div>
        <div>${bodyHtml}</div>
      </div>
    `;
    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.id === 'rec-modal-close') modal.remove();
    });
    document.body.appendChild(modal);
  }

  function setupVideoRecoverer(island) {
    island.innerHTML = `
      <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold text-[var(--ink)]">Corrupt Video Recoverer</h2>
            <p class="text-xs text-[var(--muted)]">100% local MP4 / MOV / MKV / WebM / AVI container repair &amp; preview. Zero files uploaded.</p>
          </div>
          <label class="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--on-accent)] cursor-pointer hover:opacity-90">
            <span>Choose Corrupt Video</span>
            <input id="rec-file" type="file" accept="video/*,.mp4,.mov,.m4v,.mkv,.webm,.avi,.3gp" class="hidden" />
          </label>
        </div>
        <div id="rec-log" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 font-mono text-xs text-[var(--muted)] min-h-[110px] whitespace-pre-wrap">Select a damaged or truncated video file (.mp4, .mov, .mkv, .webm, .avi) to inspect atoms, strip corrupt bytes, and preview.</div>
        <div id="rec-actions" class="flex flex-wrap items-center gap-3"></div>
        <div id="rec-preview" class="space-y-3"></div>
      </div>
    `;
    const fileInp = island.querySelector('#rec-file');
    const logEl = island.querySelector('#rec-log');
    const actEl = island.querySelector('#rec-actions');
    const prevEl = island.querySelector('#rec-preview');
    const log = (m) => { logEl.textContent += `\n${m}`; };

    fileInp.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      actEl.innerHTML = '';
      prevEl.innerHTML = '';
      logEl.textContent = `Analyzing ${file.name} (${formatBytes(file.size)})...`;
      const bytes = new Uint8Array(await file.arrayBuffer());

      let outBytes = null;
      let mime = 'video/mp4';
      let ext = 'mp4';

      // 1. ISO BMFF (MP4 / MOV / M4V / 3GP)
      const ftypIdx = findBytes(bytes, [0x66, 0x74, 0x79, 0x70]); // 'ftyp'
      if (ftypIdx >= 4) {
        const start = ftypIdx - 4;
        if (start > 0) log(`Stripped ${start} leading corrupt byte(s) before ftyp box.`);
        const sliced = bytes.slice(start);
        const atoms = [];
        let pos = 0;
        let lastValidEnd = 0;
        while (pos + 8 <= sliced.length) {
          let size = readU32BE(sliced, pos);
          const type = asciiAt(sliced, pos + 4, 4);
          if (!/^[a-zA-Z0-9 _-]{4}$/.test(type)) break;
          if (size === 0) {
            size = sliced.length - pos;
          } else if (size < 8) {
            break;
          }
          if (pos + size > sliced.length) {
            log(`Truncated '${type}' atom at offset ${pos} (declared ${size} B, available ${sliced.length - pos} B) — clamping box size.`);
            writeU32BE(sliced, pos, sliced.length - pos);
            atoms.push(`${type} (repaired)`);
            lastValidEnd = sliced.length;
            break;
          }
          atoms.push(`${type} (${formatBytes(size)})`);
          pos += size;
          lastValidEnd = pos;
        }
        outBytes = lastValidEnd > 0 ? sliced.slice(0, lastValidEnd) : sliced;
        const brand = asciiAt(outBytes, 8, 4).trim();
        if (brand === 'qt') { mime = 'video/quicktime'; ext = 'mov'; }
        log(`Detected ISO BMFF (${brand || 'mp4'}) with ${atoms.length} atom(s): ${atoms.join(', ')}`);
      } else {
        // 2. WebM / MKV (EBML)
        const ebmlIdx = findBytes(bytes, [0x1a, 0x45, 0xdf, 0xa3]);
        if (ebmlIdx >= 0) {
          if (ebmlIdx > 0) log(`Stripped ${ebmlIdx} leading corrupt byte(s) before EBML header.`);
          outBytes = bytes.slice(ebmlIdx);
          const isWebm = findBytes(outBytes.subarray(0, 128), [0x77, 0x65, 0x62, 0x6d]) >= 0;
          mime = isWebm ? 'video/webm' : 'video/x-matroska';
          ext = isWebm ? 'webm' : 'mkv';
          log(`Detected ${isWebm ? 'WebM' : 'Matroska (MKV)'} EBML container.`);
        } else {
          // 3. AVI (RIFF....AVI )
          const riffIdx = findBytes(bytes, [0x52, 0x49, 0x46, 0x46]);
          if (riffIdx >= 0 && asciiAt(bytes, riffIdx + 8, 4) === 'AVI ') {
            outBytes = bytes.slice(riffIdx);
            writeU32LE(outBytes, 4, outBytes.length - 8);
            mime = 'video/x-msvideo';
            ext = 'avi';
            log(`Detected AVI RIFF container. Recalculated RIFF size to ${formatBytes(outBytes.length - 8)}.`);
          }
        }
      }

      if (!outBytes) {
        log('No recognized MP4, MOV, WebM, MKV, or AVI container signature found. Try the Universal File Carver for raw stream extraction.');
        return;
      }

      const blob = new Blob([outBytes], { type: mime });
      const url = URL.createObjectURL(blob);
      const outName = file.name.replace(/\.[^.]+$/, '') + `-recovered.${ext}`;

      const dl = document.createElement('a');
      dl.href = url;
      dl.download = outName;
      dl.className = 'rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--on-accent)] hover:opacity-90';
      dl.textContent = `Download ${outName} (${formatBytes(blob.size)})`;
      actEl.appendChild(dl);

      prevEl.innerHTML = `
        <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 space-y-2">
          <p class="text-xs font-semibold text-[var(--ink)]">Recovered Video Preview</p>
          <video src="${url}" controls playsinline class="w-full max-h-[380px] rounded-lg bg-black"></video>
        </div>
      `;
    });
    return true;
  }

  function setupAudioRecoverer(island) {
    island.innerHTML = `
      <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold text-[var(--ink)]">Corrupt Audio Recoverer</h2>
            <p class="text-xs text-[var(--muted)]">100% local WAV / MP3 / FLAC / OGG repair &amp; playback preview. Zero files uploaded.</p>
          </div>
          <label class="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--on-accent)] cursor-pointer hover:opacity-90">
            <span>Choose Corrupt Audio</span>
            <input id="rec-file" type="file" accept="audio/*,.mp3,.wav,.flac,.ogg,.opus" class="hidden" />
          </label>
        </div>
        <div id="rec-log" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 font-mono text-xs text-[var(--muted)] min-h-[110px] whitespace-pre-wrap">Select a damaged WAV, MP3, FLAC, or OGG file to repair headers, resync frames, and preview playback.</div>
        <div id="rec-actions" class="flex flex-wrap items-center gap-3"></div>
        <div id="rec-preview" class="space-y-3"></div>
      </div>
    `;
    const fileInp = island.querySelector('#rec-file');
    const logEl = island.querySelector('#rec-log');
    const actEl = island.querySelector('#rec-actions');
    const prevEl = island.querySelector('#rec-preview');
    const log = (m) => { logEl.textContent += `\n${m}`; };

    fileInp.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      actEl.innerHTML = '';
      prevEl.innerHTML = '';
      logEl.textContent = `Scanning ${file.name} (${formatBytes(file.size)})...`;
      const bytes = new Uint8Array(await file.arrayBuffer());

      let outBytes = null;
      let mime = 'audio/mpeg';
      let ext = 'mp3';

      const riffIdx = findBytes(bytes, [0x52, 0x49, 0x46, 0x46]);
      if (riffIdx >= 0 && asciiAt(bytes, riffIdx + 8, 4) === 'WAVE') {
        outBytes = bytes.slice(riffIdx);
        writeU32LE(outBytes, 4, outBytes.length - 8);
        const dataIdx = findBytes(outBytes, [0x64, 0x61, 0x74, 0x61]);
        if (dataIdx >= 0 && dataIdx + 8 <= outBytes.length) {
          writeU32LE(outBytes, dataIdx + 4, outBytes.length - (dataIdx + 8));
        }
        mime = 'audio/wav';
        ext = 'wav';
        log(`Repaired WAV RIFF & data chunk sizes (${formatBytes(outBytes.length)}).`);
      } else if (findBytes(bytes, [0x66, 0x4c, 0x61, 0x43]) >= 0) {
        const idx = findBytes(bytes, [0x66, 0x4c, 0x61, 0x43]);
        outBytes = bytes.slice(idx);
        mime = 'audio/flac';
        ext = 'flac';
        log(`Found FLAC stream at offset ${idx}.`);
      } else if (findBytes(bytes, [0x4f, 0x67, 0x67, 0x53]) >= 0) {
        const idx = findBytes(bytes, [0x4f, 0x67, 0x67, 0x53]);
        outBytes = bytes.slice(idx);
        mime = 'audio/ogg';
        ext = 'ogg';
        log(`Found OggS stream at offset ${idx}.`);
      } else {
        const id3Idx = findBytes(bytes, [0x49, 0x44, 0x33]);
        const mp3Sync = findBytes(bytes, [0xff, 0xfb]);
        const start = id3Idx >= 0 ? id3Idx : mp3Sync;
        if (start >= 0) {
          outBytes = bytes.slice(start);
          mime = 'audio/mpeg';
          ext = 'mp3';
          log(`Resynced MP3 stream at offset ${start} (${formatBytes(outBytes.length)}).`);
        }
      }

      if (!outBytes) {
        log('No recognized WAV, MP3, FLAC, or OGG audio signature found.');
        return;
      }

      const blob = new Blob([outBytes], { type: mime });
      const url = URL.createObjectURL(blob);
      const outName = file.name.replace(/\.[^.]+$/, '') + `-recovered.${ext}`;

      const dl = document.createElement('a');
      dl.href = url;
      dl.download = outName;
      dl.className = 'rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--on-accent)] hover:opacity-90';
      dl.textContent = `Download ${outName}`;
      actEl.appendChild(dl);

      prevEl.innerHTML = `
        <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 space-y-2">
          <p class="text-xs font-semibold text-[var(--ink)]">Recovered Audio Preview</p>
          <audio src="${url}" controls class="w-full"></audio>
        </div>
      `;
    });
    return true;
  }

  function setupFileCarver(island) {
    island.innerHTML = `
      <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold text-[var(--ink)]">Universal File Carver &amp; Recoverer</h2>
            <p class="text-xs text-[var(--muted)]">Scan raw disk images (.img, .dd, .raw, .iso) or any corrupt binary for 20+ file types with inline previews.</p>
          </div>
          <label class="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--on-accent)] cursor-pointer hover:opacity-90">
            <span>Select Disk Image / File</span>
            <input id="rec-file" type="file" class="hidden" />
          </label>
        </div>
        <div id="rec-progress-wrap" class="hidden space-y-1.5">
          <div class="flex justify-between text-xs text-[var(--muted)]"><span id="rec-progress-label">Scanning...</span><span id="rec-progress-pct">0%</span></div>
          <div class="h-2 w-full overflow-hidden rounded-full bg-[var(--bg)] border border-[var(--rule)]"><div id="rec-progress-bar" class="h-full bg-[var(--accent)] transition-all" style="width:0%"></div></div>
        </div>
        <div id="rec-log" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 font-mono text-xs text-[var(--muted)] min-h-[90px] whitespace-pre-wrap">Drop any .img, .dd, .raw, .iso, or damaged file to carve Video, Audio, Images, PDFs, and Archives locally.</div>
        <div id="rec-filters" class="hidden flex-wrap items-center gap-2"></div>
        <div id="rec-actions" class="flex flex-wrap items-center gap-3"></div>
        <div id="rec-preview" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"></div>
      </div>
    `;

    const fileInp = island.querySelector('#rec-file');
    const logEl = island.querySelector('#rec-log');
    const actEl = island.querySelector('#rec-actions');
    const prevEl = island.querySelector('#rec-preview');
    const filterEl = island.querySelector('#rec-filters');
    const progWrap = island.querySelector('#rec-progress-wrap');
    const progBar = island.querySelector('#rec-progress-bar');
    const progPct = island.querySelector('#rec-progress-pct');

    const SIGNATURES = [
      { ext: 'jpg', cat: 'Image', mime: 'image/jpeg', sig: [0xff, 0xd8, 0xff], end: [0xff, 0xd9], endOffset: 2, max: 12 * 1024 * 1024 },
      { ext: 'png', cat: 'Image', mime: 'image/png', sig: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], end: [0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82], endOffset: 8, max: 15 * 1024 * 1024 },
      { ext: 'gif', cat: 'Image', mime: 'image/gif', sig: [0x47, 0x49, 0x46, 0x38, 0x39, 0x61], end: [0x00, 0x3b], endOffset: 2, max: 10 * 1024 * 1024 },
      { ext: 'bmp', cat: 'Image', mime: 'image/bmp', sig: [0x42, 0x4d], max: 8 * 1024 * 1024, min: 1024 },
      { ext: 'mp4', cat: 'Video', mime: 'video/mp4', sig: [0x66, 0x74, 0x79, 0x70], back: 4, max: 50 * 1024 * 1024 },
      { ext: 'webm', cat: 'Video', mime: 'video/webm', sig: [0x1a, 0x45, 0xdf, 0xa3], max: 50 * 1024 * 1024 },
      { ext: 'avi', cat: 'Video', mime: 'video/x-msvideo', sig: [0x52, 0x49, 0x46, 0x46], check: (b, i) => asciiAt(b, i + 8, 4) === 'AVI ', max: 50 * 1024 * 1024 },
      { ext: 'webp', cat: 'Image', mime: 'image/webp', sig: [0x52, 0x49, 0x46, 0x46], check: (b, i) => asciiAt(b, i + 8, 4) === 'WEBP', max: 10 * 1024 * 1024 },
      { ext: 'wav', cat: 'Audio', mime: 'audio/wav', sig: [0x52, 0x49, 0x46, 0x46], check: (b, i) => asciiAt(b, i + 8, 4) === 'WAVE', max: 30 * 1024 * 1024 },
      { ext: 'mp3', cat: 'Audio', mime: 'audio/mpeg', sig: [0x49, 0x44, 0x33], max: 20 * 1024 * 1024 },
      { ext: 'flac', cat: 'Audio', mime: 'audio/flac', sig: [0x66, 0x4c, 0x61, 0x43], max: 30 * 1024 * 1024 },
      { ext: 'ogg', cat: 'Audio', mime: 'audio/ogg', sig: [0x4f, 0x67, 0x67, 0x53], max: 20 * 1024 * 1024 },
      { ext: 'pdf', cat: 'Document', mime: 'application/pdf', sig: [0x25, 0x50, 0x44, 0x46, 0x2d], end: [0x25, 0x25, 0x45, 0x4f, 0x46], endOffset: 5, max: 25 * 1024 * 1024 },
      { ext: 'zip', cat: 'Archive', mime: 'application/zip', sig: [0x50, 0x4b, 0x03, 0x04], max: 30 * 1024 * 1024 },
      { ext: 'gz', cat: 'Archive', mime: 'application/gzip', sig: [0x1f, 0x8b, 0x08], max: 20 * 1024 * 1024 },
      { ext: '7z', cat: 'Archive', mime: 'application/x-7z-compressed', sig: [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c], max: 30 * 1024 * 1024 },
      { ext: 'rar', cat: 'Archive', mime: 'application/vnd.rar', sig: [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07], max: 30 * 1024 * 1024 }
    ];

    fileInp.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      actEl.innerHTML = '';
      prevEl.innerHTML = '';
      filterEl.innerHTML = '';
      filterEl.classList.add('hidden');
      progWrap.classList.remove('hidden');
      logEl.textContent = `Carving ${file.name} (${formatBytes(file.size)})...`;

      const CHUNK = 2 * 1024 * 1024;
      const recovered = [];
      let offset = 0;

      while (offset < file.size && recovered.length < 80) {
        const end = Math.min(file.size, offset + CHUNK);
        const buf = new Uint8Array(await file.slice(offset, end).arrayBuffer());
        for (const s of SIGNATURES) {
          let pos = 0;
          while (pos < buf.length && recovered.length < 80) {
            const idx = findBytes(buf, s.sig, pos);
            if (idx < 0) break;
            if (s.check && !s.check(buf, idx)) { pos = idx + 1; continue; }
            const startAbs = offset + idx - (s.back || 0);
            if (startAbs < 0) { pos = idx + 1; continue; }

            let sliceEnd = Math.min(file.size, startAbs + s.max);
            if (s.end) {
              const eIdx = findBytes(buf, s.end, idx + s.sig.length);
              if (eIdx >= 0) sliceEnd = offset + eIdx + s.endOffset;
            } else {
              sliceEnd = Math.min(file.size, startAbs + Math.min(s.max, end - (offset + idx)));
            }
            const size = sliceEnd - startAbs;
            if (size >= (s.min || 128)) {
              const blob = file.slice(startAbs, sliceEnd, s.mime);
              const url = URL.createObjectURL(blob);
              const name = `carved-${recovered.length + 1}.${s.ext}`;
              recovered.push({ name, ext: s.ext, cat: s.cat, mime: s.mime, size, offset: startAbs, blob, url });
              pos = idx + Math.max(s.sig.length, Math.min(size, buf.length - idx));
            } else {
              pos = idx + s.sig.length;
            }
          }
        }
        offset += CHUNK;
        const pct = Math.min(100, Math.round((offset / file.size) * 100));
        progBar.style.width = `${pct}%`;
        progPct.textContent = `${pct}%`;
        await new Promise((r) => setTimeout(r, 0));
      }

      if (!recovered.length) {
        logEl.textContent += '\nNo known file signatures found.';
        return;
      }

      logEl.textContent += `\nRecovered ${recovered.length} file(s) across ${new Set(recovered.map((r) => r.cat)).size} categories.`;

      const cats = ['All', ...new Set(recovered.map((r) => r.cat))];
      let activeCat = 'All';
      const renderCards = () => {
        prevEl.innerHTML = '';
        const list = activeCat === 'All' ? recovered : recovered.filter((r) => r.cat === activeCat);
        list.forEach((item) => {
          const card = document.createElement('div');
          card.className = 'rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 flex flex-col justify-between gap-2';
          let media = `<div class="h-28 rounded-lg bg-[var(--card)] flex items-center justify-center text-xs font-mono text-[var(--muted)]">${item.ext.toUpperCase()} · ${formatBytes(item.size)}</div>`;
          if (item.cat === 'Image') media = `<img src="${item.url}" class="w-full h-28 object-contain rounded-lg bg-black/20" />`;
          else if (item.cat === 'Video') media = `<video src="${item.url}" controls playsinline class="w-full h-28 rounded-lg bg-black"></video>`;
          else if (item.cat === 'Audio') media = `<div class="h-28 rounded-lg bg-[var(--card)] flex items-center justify-center px-2"><audio src="${item.url}" controls class="w-full"></audio></div>`;

          card.innerHTML = `
            ${media}
            <div class="flex items-center justify-between gap-2 text-xs">
              <div class="min-w-0">
                <p class="font-semibold text-[var(--ink)] truncate">${item.name}</p>
                <p class="text-[10px] text-[var(--muted)]">${item.cat} · 0x${item.offset.toString(16)}</p>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <button type="button" class="rec-prev-btn rounded-lg border border-[var(--rule)] px-2 py-1 text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--accent)]">Preview</button>
                <a href="${item.url}" download="${item.name}" class="rounded-lg bg-[var(--accent)] px-2 py-1 text-[11px] font-bold text-[var(--on-accent)]">Save</a>
              </div>
            </div>
          `;
          card.querySelector('.rec-prev-btn').addEventListener('click', () => openPreviewModal(item));
          prevEl.appendChild(card);
        });
      };

      filterEl.classList.remove('hidden');
      filterEl.classList.add('flex');
      cats.forEach((c) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = `${c} (${c === 'All' ? recovered.length : recovered.filter((r) => r.cat === c).length})`;
        btn.className = `rounded-lg px-3 py-1 text-xs font-semibold border ${c === activeCat ? 'bg-[var(--accent)] text-[var(--on-accent)] border-[var(--accent)]' : 'border-[var(--rule)] text-[var(--muted)]'}`;
        btn.addEventListener('click', () => {
          activeCat = c;
          filterEl.querySelectorAll('button').forEach((b) => {
            const on = b.textContent.startsWith(c + ' ');
            b.className = `rounded-lg px-3 py-1 text-xs font-semibold border ${on ? 'bg-[var(--accent)] text-[var(--on-accent)] border-[var(--accent)]' : 'border-[var(--rule)] text-[var(--muted)]'}`;
          });
          renderCards();
        });
        filterEl.appendChild(btn);
      });

      const zipBtn = document.createElement('button');
      zipBtn.type = 'button';
      zipBtn.className = 'rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--on-accent)] hover:opacity-90';
      zipBtn.textContent = `Download All (${recovered.length}) as ZIP`;
      zipBtn.addEventListener('click', async () => {
        zipBtn.disabled = true;
        zipBtn.textContent = 'Building ZIP...';
        const JSZip = await loadJsZip();
        const zip = new JSZip();
        recovered.forEach((r) => zip.file(r.name, r.blob));
        const out = await zip.generateAsync({ type: 'blob' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(out);
        a.download = `${file.name.replace(/\.[^.]+$/, '')}-recovered.zip`;
        a.click();
        zipBtn.disabled = false;
        zipBtn.textContent = `Download All (${recovered.length}) as ZIP`;
      });
      actEl.appendChild(zipBtn);

      renderCards();
    });
    return true;
  }

  function initRecovery(ctx) {
    const island = ctx.island || document.querySelector('#tool-app') || document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return false;
    const path = ctx.path || location.pathname;
    if (!path.includes('/recovery/')) return false;

    if (path.includes('corrupt-video-recoverer')) return setupVideoRecoverer(island);
    if (path.includes('corrupt-audio-recoverer')) return setupAudioRecoverer(island);
    if (path.includes('file-carver-recoverer')) return setupFileCarver(island);

    const isImg = path.includes('corrupt-image-recoverer');
    island.innerHTML = `
      <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold text-[var(--ink)]">${isImg ? 'Corrupt Image Recoverer' : 'Corrupt PDF Recoverer'}</h2>
            <p class="text-xs text-[var(--muted)]">100% local byte-level recovery in your browser. Zero files uploaded.</p>
          </div>
          <label class="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--on-accent)] cursor-pointer hover:opacity-90">
            <span>Choose ${isImg ? 'Image' : 'Corrupt PDF'}</span>
            <input id="rec-file" type="file" accept="${isImg ? 'image/*,.jpg,.jpeg,.png' : '.pdf,application/pdf'}" class="hidden" />
          </label>
        </div>
        <div id="rec-log" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 font-mono text-xs text-[var(--muted)] min-h-[110px] whitespace-pre-wrap">Drop or select a damaged ${isImg ? 'JPEG / PNG image' : 'PDF file'} to scan and repair.</div>
        <div id="rec-actions" class="flex flex-wrap items-center gap-3"></div>
        <div id="rec-preview" class="grid grid-cols-2 sm:grid-cols-4 gap-3"></div>
      </div>
    `;

    const fileInp = island.querySelector('#rec-file');
    const logEl = island.querySelector('#rec-log');
    const actEl = island.querySelector('#rec-actions');
    const prevEl = island.querySelector('#rec-preview');

    const log = (msg) => { logEl.textContent += `\n${msg}`; };

    fileInp.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      actEl.innerHTML = '';
      prevEl.innerHTML = '';
      logEl.textContent = `Scanning ${file.name} (${(file.size / 1024).toFixed(1)} KB)...`;

      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);

      if (isImg) {
        const jpegs = extractJpegs(bytes);
        const pngStart = findBytes(bytes, [0x89, 0x50, 0x4e, 0x47]);
        const pngEnd = pngStart >= 0 ? findBytes(bytes, [0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82], pngStart) : -1;
        const candidates = [];
        jpegs.forEach((j, idx) => candidates.push({ blob: new Blob([j], { type: 'image/jpeg' }), name: `recovered-${idx + 1}.jpg` }));
        if (pngStart >= 0) {
          const slice = pngEnd >= 0 ? bytes.slice(pngStart, pngEnd + 8) : bytes.slice(pngStart);
          candidates.push({ blob: new Blob([slice], { type: 'image/png' }), name: 'recovered.png' });
        }
        if (!candidates.length) {
          log('No valid JPEG or PNG header/stream signatures found.');
          return;
        }
        log(`Found ${candidates.length} recoverable image stream(s).`);
        candidates.forEach((c) => {
          const url = URL.createObjectURL(c.blob);
          const card = document.createElement('a');
          card.href = url;
          card.download = c.name;
          card.className = 'block rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-2 text-center hover:border-[var(--accent)]';
          card.innerHTML = `<img src="${url}" class="w-full h-28 object-contain rounded mb-1" /><span class="text-[11px] font-semibold text-[var(--ink)]">Download ${c.name}</span>`;
          prevEl.appendChild(card);
        });
        return;
      }

      // PDF Recovery
      const pdfHeader = findBytes(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
      if (pdfHeader < 0) {
        log('No %PDF- header found. Scanning for embedded images...');
      } else {
        log(`Found %PDF- header at byte offset ${pdfHeader}.`);
      }

      let cleaned = pdfHeader > 0 ? bytes.slice(pdfHeader) : bytes;
      const eofIdx = findBytes(cleaned, [0x25, 0x25, 0x45, 0x4f, 0x46]); // %%EOF
      if (eofIdx < 0) {
        log('Missing %%EOF marker — appending clean %%EOF trailer.');
        const tail = new TextEncoder().encode('\n%%EOF\n');
        const merged = new Uint8Array(cleaned.length + tail.length);
        merged.set(cleaned);
        merged.set(tail, cleaned.length);
        cleaned = merged;
      }

      const repairedBlob = new Blob([cleaned], { type: 'application/pdf' });
      const pdfUrl = URL.createObjectURL(repairedBlob);
      const dlBtn = document.createElement('a');
      dlBtn.href = pdfUrl;
      dlBtn.download = file.name.replace(/\.pdf$/i, '') + '-recovered.pdf';
      dlBtn.className = 'rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--on-accent)] hover:opacity-90';
      dlBtn.textContent = 'Download Repaired PDF';
      actEl.appendChild(dlBtn);

      const pdfFrame = document.createElement('div');
      pdfFrame.className = 'col-span-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 space-y-2';
      pdfFrame.innerHTML = `<p class="text-xs font-semibold text-[var(--ink)]">Repaired PDF Preview</p><iframe src="${pdfUrl}" class="w-full h-[420px] rounded-lg bg-white border border-[var(--rule)]"></iframe>`;
      prevEl.appendChild(pdfFrame);

      const jpegs = extractJpegs(bytes);
      if (jpegs.length) {
        log(`Salvaged ${jpegs.length} embedded JPEG image(s) from raw PDF streams.`);
        jpegs.forEach((j, idx) => {
          const url = URL.createObjectURL(new Blob([j], { type: 'image/jpeg' }));
          const card = document.createElement('a');
          card.href = url;
          card.download = `salvaged-${idx + 1}.jpg`;
          card.className = 'block rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-2 text-center hover:border-[var(--accent)]';
          card.innerHTML = `<img src="${url}" class="w-full h-24 object-contain rounded mb-1" /><span class="text-[11px] font-semibold text-[var(--ink)]">Image ${idx + 1}</span>`;
          prevEl.appendChild(card);
        });
      }
      log('Recovery pass complete.');
    });

    return true;
  }

  if (core && core.registerSuite) {
    core.registerSuite('recovery', initRecovery);
  }
})(window.__hivlyCore);
