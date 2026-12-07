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

  function initRecovery(ctx) {
    const island = ctx.island || document.querySelector('#tool-app') || document.querySelector('main');
    if (!island) return false;
    const path = ctx.path || location.pathname;
    if (!path.includes('/recovery/')) return false;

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
      const dlBtn = document.createElement('a');
      dlBtn.href = URL.createObjectURL(repairedBlob);
      dlBtn.download = file.name.replace(/\.pdf$/i, '') + '-recovered.pdf';
      dlBtn.className = 'rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--on-accent)] hover:opacity-90';
      dlBtn.textContent = 'Download Repaired PDF';
      actEl.appendChild(dlBtn);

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
