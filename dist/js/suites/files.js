/**
 * Hivly Category Suite Module (loaded lazily by /js/hivly-core-engine.js)
 */
(function (core) {
  'use strict';
  if (!core) return;
  const {
    getToolContext,
    copyText,
    ensureExtension,
    downloadBlob,
    escapeHtml,
    downloadFile,
    printStyledDocument,
    formatUrl,
    ensureHtml2Canvas,
    ensurePdfLib,
    exportExactElementPdf,
    setSafeText,
    safeNum,
    safeInt,
    formatMoney,
    formatMoneyRound,
    formatPct,
    phase4bHelpers,
    registerSuite,
    runSuite,
    init
  } = core;

  function setupFilesSuite(ctx) {
    const isFiles = ctx.category === 'files' || ctx.path.includes('/files/') || ctx.host.startsWith('files.');
    if (!isFiles) return;

    const island = document.querySelector('astro-island') || document;
    const dropZone = island.querySelector('div.border-dashed:not(a), div[class*="border-dashed"]:not(a)') || island.querySelector('.border-dashed');
    let fileInp = island.querySelector('input[type="file"]');

    function loadJsZip() {
      if (window.JSZip) return Promise.resolve(window.JSZip);
      return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = '/js/jszip.min.js';
        s.onload = () => resolve(window.JSZip);
        s.onerror = () => reject(new Error('Failed to load local JSZip library'));
        document.head.appendChild(s);
      });
    }

    const MIME_BY_EXT = {
      mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', mkv: 'video/x-matroska', avi: 'video/x-msvideo', ogv: 'video/ogg',
      mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', flac: 'audio/flac', m4a: 'audio/mp4', aac: 'audio/aac', opus: 'audio/opus',
      png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', bmp: 'image/bmp', avif: 'image/avif', ico: 'image/x-icon',
      pdf: 'application/pdf'
    };
    const TEXT_EXTS = new Set(['txt','md','json','csv','tsv','xml','html','htm','css','js','mjs','ts','tsx','jsx','py','log','yml','yaml','ini','env','sql','sh','toml','conf']);
    let activePreviewUrl = null;

    function clearStage(stageEl) {
      if (activePreviewUrl) { URL.revokeObjectURL(activePreviewUrl); activePreviewUrl = null; }
      if (stageEl) { stageEl.innerHTML = ''; stageEl.classList.add('hidden'); }
    }

    async function renderFilePreview(stageEl, rawBlob, displayName, mimeHint) {
      if (!stageEl || !rawBlob) return;
      const cleanName = String(displayName || 'file').split('/').pop() || 'file';
      const ext = (cleanName.split('.').pop() || '').toLowerCase();
      const mime = mimeHint || MIME_BY_EXT[ext] || rawBlob.type || 'application/octet-stream';
      const blob = rawBlob.type === mime ? rawBlob : new Blob([rawBlob], { type: mime });

      if (activePreviewUrl) { URL.revokeObjectURL(activePreviewUrl); activePreviewUrl = null; }
      const url = URL.createObjectURL(blob);
      activePreviewUrl = url;

      let bodyHtml = '';
      if (mime.startsWith('video/')) {
        bodyHtml = `<video src="${url}" controls autoplay playsinline class="w-full max-h-[460px] rounded-lg bg-black"></video>`;
      } else if (mime.startsWith('audio/')) {
        bodyHtml = `<audio src="${url}" controls autoplay class="w-full"></audio>`;
      } else if (mime.startsWith('image/')) {
        bodyHtml = `<img src="${url}" alt="${escapeHtml(cleanName)}" class="max-h-[460px] max-w-full rounded-lg object-contain mx-auto bg-black/10" />`;
      } else if (mime === 'application/pdf') {
        bodyHtml = `<iframe src="${url}" title="${escapeHtml(cleanName)}" class="w-full h-[460px] rounded-lg border border-[var(--rule)] bg-white"></iframe>`;
      } else if (TEXT_EXTS.has(ext) || mime.startsWith('text/')) {
        const text = await blob.slice(0, 200 * 1024).text();
        const truncated = blob.size > 200 * 1024 ? '\n\n... (preview truncated at 200 KB)' : '';
        bodyHtml = `<pre class="max-h-[380px] overflow-auto rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--ink)] whitespace-pre-wrap break-words">${escapeHtml(text + truncated)}</pre>`;
      } else {
        const head = new Uint8Array(await blob.slice(0, 1024).arrayBuffer());
        const hexLines = [];
        for (let o = 0; o < head.length; o += 16) {
          const row = Array.from(head.subarray(o, o + 16));
          const hex = row.map(b => b.toString(16).padStart(2, '0')).join(' ').padEnd(47, ' ');
          const asc = row.map(b => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.')).join('');
          hexLines.push(`${o.toString(16).padStart(4, '0')}  ${hex}  ${asc}`);
        }
        bodyHtml = `<pre class="max-h-[320px] overflow-auto rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-[11px] text-[var(--muted)]">${escapeHtml(hexLines.join('\n') || 'Empty file (0 bytes)')}</pre>`;
      }

      stageEl.classList.remove('hidden');
      stageEl.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-2.5">
          <div class="min-w-0">
            <p class="text-xs font-bold text-[var(--ink)] truncate">${escapeHtml(displayName)}</p>
            <p class="text-[11px] text-[var(--muted)]">${escapeHtml(mime)} · ${(blob.size / 1024).toFixed(1)} KB</p>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button data-prev-dl type="button" class="rounded-lg bg-[var(--accent)] px-3 py-1 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90">Download</button>
            <button data-prev-close type="button" class="rounded-lg border border-[var(--rule)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]">Close</button>
          </div>
        </div>
        <div>${bodyHtml}</div>
      `;
      stageEl.querySelector('[data-prev-dl]').addEventListener('click', () => downloadBlob(blob, cleanName));
      stageEl.querySelector('[data-prev-close]').addEventListener('click', () => clearStage(stageEl));
      stageEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function getResultsContainer() {
      let c = document.getElementById('files-results-container');
      if (!c) {
        c = document.createElement('div');
        c.id = 'files-results-container';
        c.className = 'mt-8 overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-sm';
        const mountPoint = dropZone ? (dropZone.closest('.overflow-hidden.rounded-2xl') || dropZone) : island;
        mountPoint.parentNode.insertBefore(c, mountPoint.nextSibling);
      }
      return c;
    }

    // 1. Unzip / ZIP Extractor (/files/zip-extractor/)
    if (ctx.path.includes('zip-extractor') || ctx.path.includes('unzip')) {
      if (!fileInp) {
        fileInp = document.createElement('input');
        fileInp.type = 'file';
        fileInp.style.display = 'none';
        document.body.appendChild(fileInp);
      }
      fileInp.accept = '.zip,application/zip,application/x-zip-compressed';

      if (dropZone && !dropZone.dataset.bound) {
        dropZone.dataset.bound = 'true';
        dropZone.style.cursor = 'pointer';
        dropZone.addEventListener('click', (e) => { if (e.target === fileInp || (e.target && e.target.closest && e.target.closest('input,button'))) return; e.preventDefault(); fileInp.click(); });
        ['dragenter', 'dragover'].forEach(name => {
          dropZone.addEventListener(name, (e) => {
            e.preventDefault();
            dropZone.style.borderColor = 'var(--accent, #f59e0b)';
            dropZone.style.background = 'rgba(245, 158, 11, 0.05)';
          });
        });
        ['dragleave', 'drop'].forEach(name => {
          dropZone.addEventListener(name, (e) => {
            e.preventDefault();
            dropZone.style.borderColor = '';
            dropZone.style.background = '';
          });
        });
        dropZone.addEventListener('drop', (e) => {
          const dt = e.dataTransfer;
          if (dt && dt.files && dt.files.length) {
            handleZipFile(dt.files[0]);
          }
        });
      }

      if (fileInp && !fileInp.dataset.bound) {
        fileInp.dataset.bound = 'true';
        fileInp.addEventListener('change', () => {
          if (fileInp.files && fileInp.files.length) {
            handleZipFile(fileInp.files[0]);
          }
        });
      }

      async function handleZipFile(file) {
        if (!file) return;
        const c = getResultsContainer();
        c.innerHTML = `
          <div class="flex items-center justify-center py-10">
            <div class="h-8 w-8 animate-spin rounded-full border-4 border-[var(--accent)] border-t-transparent"></div>
            <span class="ml-3 font-semibold text-sm text-[var(--ink)]">Unpacking ${escapeHtml(file.name)} in browser memory...</span>
          </div>
        `;

        try {
          const JSZip = await loadJsZip();
          const zip = await JSZip.loadAsync(file);

          const entries = [];
          zip.forEach((relPath, entry) => {
            entries.push({
              path: relPath,
              isDir: entry.dir,
              date: entry.date,
              fileRef: entry
            });
          });

          entries.sort((a, b) => {
            if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
            return a.path.localeCompare(b.path);
          });

          const fileEntries = entries.filter(e => !e.isDir);

          c.innerHTML = `
            <div class="space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
                <div>
                  <div class="flex items-center gap-2">
                    <h3 class="font-bold text-base text-[var(--ink)]">📦 ${escapeHtml(file.name)}</h3>
                    <span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                      ${fileEntries.length} file${fileEntries.length === 1 ? '' : 's'} (${(file.size / 1024).toFixed(1)} KB)
                    </span>
                  </div>
                  <p class="text-xs text-[var(--muted)] mt-1">Extracted locally with zero server uploads</p>
                </div>
                <div class="flex items-center gap-2">
                  <button id="unzip-dl-all" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 flex items-center gap-1.5 shadow-sm">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                    Download All Files
                  </button>
                </div>
              </div>

              <div id="unzip-preview-stage" class="hidden rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-3"></div>

              <div class="overflow-x-auto rounded-lg border border-[var(--rule)] bg-[var(--bg)]">
                <style>#unzip-table-body tr { transition: background-color 140ms ease; } #unzip-table-body tr:hover { background-color: var(--tint-amber, rgba(245, 158, 11, 0.14)); }</style>
                <table class="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr class="bg-[var(--card)] border-b border-[var(--rule)] text-[var(--muted)] font-semibold uppercase tracking-wider">
                      <th class="px-3 py-2.5">Name</th>
                      <th class="px-3 py-2.5">Type</th>
                      <th class="px-3 py-2.5">Date Modified</th>
                      <th class="px-3 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[var(--rule)]" id="unzip-table-body">
                    ${entries.map((entry, idx) => {
                      const ext = entry.isDir ? 'DIR' : (entry.path.split('.').pop() || 'FILE').toUpperCase();
                      const icon = entry.isDir ? '📁' : (/^(MP4|WEBM|MOV|M4V|MKV|AVI|OGV)$/i.test(ext) ? '🎬' : (/^(PNG|JPG|JPEG|GIF|WEBP|SVG|BMP|AVIF)$/i.test(ext) ? '🖼️' : (/^(MP3|WAV|OGG|FLAC|M4A|AAC|OPUS)$/i.test(ext) ? '🎵' : '📄')));
                      const dateStr = entry.date ? entry.date.toLocaleDateString() : '—';
                      return `
                        <tr class="hover:bg-black/5 transition-colors">
                          <td class="px-3 py-2 font-mono text-[var(--ink)] flex items-center gap-2">
                            <span>${icon}</span>
                            <span class="${entry.isDir ? 'font-bold' : ''}">${escapeHtml(entry.path)}</span>
                          </td>
                          <td class="px-3 py-2">
                            <span class="px-1.5 py-0.5 rounded text-[10px] font-mono ${entry.isDir ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-700'}">${ext}</span>
                          </td>
                          <td class="px-3 py-2 text-[var(--muted)]">${dateStr}</td>
                          <td class="px-3 py-2 text-right">
                            ${entry.isDir ? '' : `
                              <div class="inline-flex items-center gap-1.5">
                                <button data-idx="${idx}" type="button" class="unzip-single-prev px-2.5 py-1 rounded border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)] font-semibold text-xs text-[var(--ink)]">
                                  Preview
                                </button>
                                <button data-idx="${idx}" type="button" class="unzip-single-dl px-2.5 py-1 rounded border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)] font-semibold text-xs text-[var(--ink)]">
                                  Download
                                </button>
                              </div>
                            `}
                          </td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          `;

          const stageEl = c.querySelector('#unzip-preview-stage');
          const openEntryPreview = async (idx) => {
            const entry = entries[idx];
            if (!entry || entry.isDir) return;
            stageEl.classList.remove('hidden');
            stageEl.innerHTML = `<p class="text-xs text-[var(--muted)]">Extracting preview for ${escapeHtml(entry.path)}...</p>`;
            try {
              const rawBlob = await entry.fileRef.async('blob');
              await renderFilePreview(stageEl, rawBlob, entry.path);
            } catch (err) {
              stageEl.innerHTML = `<p class="text-xs text-red-500">Preview failed: ${escapeHtml(err.message)}</p>`;
            }
          };

          c.querySelectorAll('.unzip-single-prev').forEach(btn => {
            btn.addEventListener('click', () => openEntryPreview(parseInt(btn.dataset.idx, 10)));
          });

          c.querySelectorAll('.unzip-single-dl').forEach(btn => {
            btn.addEventListener('click', async () => {
              const idx = parseInt(btn.dataset.idx, 10);
              const entry = entries[idx];
              if (!entry || entry.isDir) return;
              btn.textContent = 'Extracting...';
              btn.disabled = true;
              try {
                const blob = await entry.fileRef.async('blob');
                const cleanName = entry.path.split('/').pop() || 'extracted-file';
                downloadBlob(blob, cleanName);
                btn.textContent = '✓ Saved';
                setTimeout(() => { btn.textContent = 'Download'; btn.disabled = false; }, 2000);
              } catch(err) {
                alert('Error extracting file: ' + err.message);
                btn.textContent = 'Download';
                btn.disabled = false;
              }
            });
          });

          document.getElementById('unzip-dl-all').addEventListener('click', async () => {
            const btn = document.getElementById('unzip-dl-all');
            btn.textContent = 'Downloading files...';
            btn.disabled = true;
            for (const entry of fileEntries) {
              const blob = await entry.fileRef.async('blob');
              const cleanName = entry.path.split('/').pop() || 'extracted-file';
              downloadBlob(blob, cleanName);
              await new Promise(r => setTimeout(r, 200));
            }
            btn.textContent = '✓ All Downloaded!';
            setTimeout(() => { btn.textContent = 'Download All Files'; btn.disabled = false; }, 2500);
          });

        } catch(err) {
          c.innerHTML = `
            <div class="p-4 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs">
              <p class="font-bold">Failed to unzip archive:</p>
              <p class="mt-1">${escapeHtml(err.message)}</p>
              <p class="mt-1 text-[var(--muted)]">Please ensure the file is a valid, uncorrupted ZIP archive.</p>
            </div>
          `;
        }
      }
      return;
    }

    // 2. ZIP Creator (/files/zip-creator/)
    if (ctx.path.includes('zip-creator')) {
      if (!fileInp) {
        fileInp = document.createElement('input');
        fileInp.type = 'file';
        fileInp.style.display = 'none';
        document.body.appendChild(fileInp);
      }
      fileInp.multiple = true;
      fileInp.removeAttribute('accept');

      let folderInp = island.querySelector('input[webkitdirectory]');
      if (!folderInp) {
        folderInp = document.createElement('input');
        folderInp.type = 'file';
        folderInp.webkitdirectory = true;
        folderInp.directory = true;
        folderInp.style.display = 'none';
        document.body.appendChild(folderInp);
      }

      const folderBtn = Array.from(island.querySelectorAll('button')).find(b => b.textContent.includes('folder'));
      if (folderBtn && !folderBtn.dataset.bound) {
        folderBtn.dataset.bound = 'true';
        folderBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          folderInp.click();
        });
      }

      if (dropZone && !dropZone.dataset.bound) {
        dropZone.dataset.bound = 'true';
        dropZone.style.cursor = 'pointer';
        dropZone.addEventListener('click', (e) => { if (e.target === fileInp || (e.target && e.target.closest && e.target.closest('input,button'))) return; e.preventDefault(); fileInp.click(); });
        ['dragenter', 'dragover'].forEach(name => {
          dropZone.addEventListener(name, (e) => {
            e.preventDefault();
            dropZone.style.borderColor = 'var(--accent, #f59e0b)';
            dropZone.style.background = 'rgba(245, 158, 11, 0.05)';
          });
        });
        ['dragleave', 'drop'].forEach(name => {
          dropZone.addEventListener(name, (e) => {
            e.preventDefault();
            dropZone.style.borderColor = '';
            dropZone.style.background = '';
          });
        });
        dropZone.addEventListener('drop', (e) => {
          const dt = e.dataTransfer;
          if (dt && dt.files && dt.files.length) {
            addStagedFiles(Array.from(dt.files));
          }
        });
      }

      if (fileInp && !fileInp.dataset.bound) {
        fileInp.dataset.bound = 'true';
        fileInp.addEventListener('change', () => {
          if (fileInp.files && fileInp.files.length) {
            addStagedFiles(Array.from(fileInp.files));
          }
        });
      }

      if (folderInp && !folderInp.dataset.bound) {
        folderInp.dataset.bound = 'true';
        folderInp.addEventListener('change', () => {
          if (folderInp.files && folderInp.files.length) {
            addStagedFiles(Array.from(folderInp.files));
          }
        });
      }

      let stagedFiles = [];

      function addStagedFiles(newFiles) {
        stagedFiles = stagedFiles.concat(newFiles);
        renderStagedFiles();
      }

      function renderStagedFiles() {
        if (!stagedFiles.length) return;
        const c = getResultsContainer();
        const totalBytes = stagedFiles.reduce((acc, f) => acc + f.size, 0);

        c.innerHTML = `
          <div class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
              <div>
                <h3 class="font-bold text-base text-[var(--ink)]">${stagedFiles.length} file${stagedFiles.length === 1 ? '' : 's'} added</h3>
                <p class="text-xs text-[var(--muted)] mt-0.5">Total uncompressed size: ${(totalBytes / 1024).toFixed(1)} KB</p>
              </div>
              <div class="flex items-center gap-2">
                <button id="zip-clear-all" type="button" class="rounded-lg border border-red-200 text-red-600 px-3 py-2 text-xs font-semibold hover:bg-red-50">
                  Clear All
                </button>
                <button id="zip-create-btn" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm flex items-center gap-1.5">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                  Create & Download ZIP
                </button>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold text-[var(--ink)] mb-1">ZIP Archive Name</label>
                <input id="zip-out-name" type="text" value="archive.zip" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
              </div>
              <div>
                <label class="block text-xs font-bold text-[var(--ink)] mb-1">Compression Method</label>
                <select id="zip-compression" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                  <option value="DEFLATE" selected>Deflate (Standard Compression)</option>
                  <option value="STORE">Store Only (Fastest, No Compression)</option>
                </select>
              </div>
            </div>

            <div id="zip-create-preview" class="hidden rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 space-y-3"></div>

            <style>.zip-staged-row { transition: background-color 140ms ease; } .zip-staged-row:hover { background-color: var(--tint-amber, rgba(245, 158, 11, 0.14)); }</style>
            <div class="max-h-60 overflow-y-auto rounded-lg border border-[var(--rule)] bg-[var(--bg)] divide-y divide-[var(--rule)]">
              ${stagedFiles.map((f, i) => `
                <div class="zip-staged-row flex items-center justify-between p-2.5 text-xs">
                  <span class="font-mono text-[var(--ink)] truncate max-w-sm">📄 ${escapeHtml(f.webkitRelativePath || f.name)}</span>
                  <div class="flex items-center gap-2.5">
                    <span class="text-[var(--muted)] font-mono">${(f.size / 1024).toFixed(1)} KB</span>
                    <button data-preview="${i}" type="button" class="px-2 py-0.5 rounded border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)] font-semibold text-[11px] text-[var(--ink)]">Preview</button>
                    <button data-remove="${i}" type="button" class="text-red-500 hover:text-red-700 font-bold px-1">✕</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `;

        const zipPrevStage = c.querySelector('#zip-create-preview');
        c.querySelectorAll('button[data-preview]').forEach(btn => {
          btn.addEventListener('click', () => {
            const f = stagedFiles[parseInt(btn.dataset.preview, 10)];
            if (f) renderFilePreview(zipPrevStage, f, f.webkitRelativePath || f.name);
          });
        });

        c.querySelectorAll('button[data-remove]').forEach(btn => {
          btn.onclick = () => {
            const idx = parseInt(btn.dataset.remove, 10);
            stagedFiles.splice(idx, 1);
            renderStagedFiles();
          };
        });

        document.getElementById('zip-clear-all').onclick = () => {
          stagedFiles = [];
          c.remove();
        };

        document.getElementById('zip-create-btn').onclick = async () => {
          const btn = document.getElementById('zip-create-btn');
          btn.disabled = true;
          btn.textContent = 'Compressing into ZIP...';
          try {
            const JSZip = await loadJsZip();
            const zip = new JSZip();
            const comp = document.getElementById('zip-compression').value;
            let name = (document.getElementById('zip-out-name').value || 'archive.zip').trim();
            if (!name.endsWith('.zip')) name += '.zip';

            for (const f of stagedFiles) {
              zip.file(f.webkitRelativePath || f.name, f);
            }

            const blob = await zip.generateAsync({ type: 'blob', compression: comp });
            downloadBlob(blob, name);
            btn.textContent = '✓ Downloaded!';
            setTimeout(() => { btn.textContent = 'Create & Download ZIP'; btn.disabled = false; }, 2000);
          } catch(err) {
            alert('Error creating ZIP: ' + err.message);
            btn.disabled = false;
            btn.textContent = 'Create & Download ZIP';
          }
        };
      }
      return;
    }

    // 3. Dummy File Generator (/files/dummy-file-generator/)
    if (ctx.path.includes('dummy-file')) {
      const sizeInp = island.querySelector('input[aria-label="File size amount"], input[type="number"]');
      const unitSelect = island.querySelector('select');
      const nameInp = island.querySelector('input[aria-label="File name"]');
      const extInp = island.querySelector('input[aria-label="File extension"]');
      const dlBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Generate') || (b.textContent || '').includes('Download'));
      
      const contentBtns = Array.from(island.querySelectorAll('button')).filter(b => ['Blank', 'Random', 'Text'].includes(b.textContent.trim()));
      const descPara = Array.from(island.querySelectorAll('p')).find(p => p.textContent.includes('Zero-filled') || p.textContent.includes('Compresses') || p.textContent.includes('Incompressible') || p.textContent.includes('Repeating'));

      let selectedType = 'blank';
      const descriptions = {
        blank: 'Zero-filled. Compresses down to almost nothing in a ZIP.',
        random: 'Incompressible random bytes. Perfect for testing transfer speeds or disk usage without compression.',
        text: 'Repeating printable UTF-8 text lines. Perfect for testing text processing or log analyzers.'
      };

      function updateSummary() {
        const sz = parseFloat(sizeInp?.value || '10');
        const unit = (unitSelect?.value || 'MB').toUpperCase();
        const fname = (nameInp?.value || 'test-file').trim();
        const fext = (extInp?.value || (selectedType === 'text' ? 'txt' : 'bin')).trim().replace(/^\./, '');
        
        const summarySpan = island.querySelector('div.flex.flex-wrap.items-center.gap-3 > span.text-sm');
        if (summarySpan) {
          summarySpan.innerHTML = `Creates <span class="font-semibold text-[var(--ink)]">${fname}.${fext}</span> at exactly ${sz.toFixed(2)} ${unit}.`;
        }
      }

      contentBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          selectedType = btn.textContent.trim().toLowerCase();
          contentBtns.forEach(b => {
            const isCur = b === btn;
            b.setAttribute('aria-pressed', isCur ? 'true' : 'false');
            if (isCur) {
              b.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
            } else {
              b.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
            }
          });

          if (descPara && descriptions[selectedType]) {
            descPara.textContent = descriptions[selectedType];
          }

          if (extInp) {
            if (selectedType === 'text' && (extInp.value === 'bin' || !extInp.value)) {
              extInp.value = 'txt';
            } else if (selectedType !== 'text' && (extInp.value === 'txt' || !extInp.value)) {
              extInp.value = 'bin';
            }
          }

          updateSummary();
        });
      });

      if (sizeInp) sizeInp.addEventListener('input', updateSummary);
      if (unitSelect) unitSelect.addEventListener('change', updateSummary);
      if (nameInp) nameInp.addEventListener('input', updateSummary);
      if (extInp) extInp.addEventListener('input', updateSummary);
      updateSummary();

      if (dlBtn) {
        dlBtn.addEventListener('click', () => {
          const sz = Math.max(0.001, parseFloat(sizeInp?.value || '10'));
          const unit = (unitSelect?.value || 'MB').toUpperCase();
          const fname = (nameInp?.value || 'test-file').trim();
          const fext = (extInp?.value || (selectedType === 'text' ? 'txt' : 'bin')).trim().replace(/^\./, '');
          
          let bytes = 0;
          if (unit === 'KB') bytes = Math.round(sz * 1024);
          else if (unit === 'GB') bytes = Math.round(sz * 1024 * 1024 * 1024);
          else bytes = Math.round(sz * 1024 * 1024);

          const maxAllowed = 50 * 1024 * 1024;
          if (bytes > maxAllowed) {
            alert('Notice: Browser memory limits in-browser generation to 50 MB. Generating 50 MB file.');
            bytes = maxAllowed;
          }

          const originalBtnHtml = dlBtn.innerHTML;
          dlBtn.disabled = true;
          dlBtn.innerHTML = 'Generating bytes...';

          setTimeout(() => {
            let blob;
            if (selectedType === 'blank') {
              const buffer = new Uint8Array(bytes);
              blob = new Blob([buffer], { type: 'application/octet-stream' });
            } else if (selectedType === 'random') {
              const buffer = new Uint8Array(bytes);
              const chunkSize = 65536;
              for (let i = 0; i < bytes; i += chunkSize) {
                const sub = buffer.subarray(i, Math.min(bytes, i + chunkSize));
                crypto.getRandomValues(sub);
              }
              blob = new Blob([buffer], { type: 'application/octet-stream' });
            } else {
              const line = "Hivly dummy test file line: The quick brown fox jumps over the lazy dog.\n";
              const lineBytes = new TextEncoder().encode(line);
              const buffer = new Uint8Array(bytes);
              let offset = 0;
              while (offset < bytes) {
                const toCopy = Math.min(lineBytes.length, bytes - offset);
                buffer.set(lineBytes.subarray(0, toCopy), offset);
                offset += toCopy;
              }
              blob = new Blob([buffer], { type: 'text/plain;charset=utf-8' });
            }

            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${fname}.${fext}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 2000);

            dlBtn.disabled = false;
            dlBtn.innerHTML = '✓ Downloaded!';
            setTimeout(() => { dlBtn.innerHTML = originalBtnHtml; }, 2000);
          }, 50);
        });
      }
      return;
    }

    // 4. File Checksum / Hash (/files/file-hash-checksum/)
    if (ctx.path.includes('checksum') || ctx.path.includes('file-hash')) {
      const chooseBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Choose file') || (b.textContent || '').includes('Upload'));
      const cInp = fileInp || document.createElement('input');
      cInp.type = 'file';

      if (chooseBtn && !chooseBtn.dataset.bound) {
        chooseBtn.dataset.bound = 'true';
        chooseBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); cInp.click(); };
      }

      if (dropZone && !dropZone.dataset.bound) {
        dropZone.dataset.bound = 'true';
        dropZone.style.cursor = 'pointer';
        cInp.addEventListener('click', e => e.stopPropagation()); dropZone.onclick = (e) => { if (e.target === cInp) return; cInp.click(); };
        dropZone.ondrop = (e) => { e.preventDefault(); if (e.dataTransfer?.files?.[0]) hashFile(e.dataTransfer.files[0]); };
        dropZone.ondragover = (e) => e.preventDefault();
      }

      async function hashFile(file) {
        const buf = await file.arrayBuffer();
        const sha256Buf = await crypto.subtle.digest('SHA-256', buf);
        const sha256Hex = Array.from(new Uint8Array(sha256Buf)).map(b => b.toString(16).padStart(2, '0')).join('');
        const sha1Buf = await crypto.subtle.digest('SHA-1', buf);
        const sha1Hex = Array.from(new Uint8Array(sha1Buf)).map(b => b.toString(16).padStart(2, '0')).join('');

        if (dropZone) {
          dropZone.innerHTML = `
            <div class="w-full text-left space-y-3 font-mono text-xs">
              <p class="font-bold text-sm text-[var(--ink)]">📄 ${escapeHtml(file.name)} (${file.size.toLocaleString()} bytes)</p>
              <div>
                <span class="text-[var(--muted)] block">SHA-256:</span>
                <div class="p-2.5 rounded bg-[var(--bg)] border border-[var(--rule)] select-all break-all">${sha256Hex}</div>
              </div>
              <div>
                <span class="text-[var(--muted)] block">SHA-1:</span>
                <div class="p-2.5 rounded bg-[var(--bg)] border border-[var(--rule)] select-all break-all">${sha1Hex}</div>
              </div>
            </div>
          `;
        }
      }

      cInp.onchange = () => { if (cInp.files?.[0]) hashFile(cInp.files[0]); };

      // Also provide live text/checksum verification input + expected hash comparison
      const verifyInp = island.querySelector('input[type="text"], input:not([type="file"])');
      let liveHashPanel = island.querySelector('#file-hash-live-panel');
      if (!liveHashPanel) {
        liveHashPanel = document.createElement('div');
        liveHashPanel.id = 'file-hash-live-panel';
        liveHashPanel.className = 'mt-3 rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3 text-xs font-mono space-y-2';
        liveHashPanel.innerHTML = `
          <label class="block font-sans text-xs font-semibold text-[var(--muted)]">Or compute live SHA-256 / SHA-1 from text</label>
          <input id="fh-quick-text" type="text" placeholder="Type or paste any string to hash instantly..." class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-xs font-mono text-[var(--ink)]">
          <div id="fh-quick-out" class="text-[var(--muted)] break-all"></div>`;
        (dropZone?.parentElement || island).appendChild(liveHashPanel);
      }
      const quickTxt = liveHashPanel.querySelector('#fh-quick-text');
      const quickOut = liveHashPanel.querySelector('#fh-quick-out');
      const runTextHash = async (val) => {
        if (!val) { quickOut.textContent = ''; return; }
        const bytes = new TextEncoder().encode(val);
        const s256 = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).map(b => b.toString(16).padStart(2, '0')).join('');
        const s1 = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1', bytes))).map(b => b.toString(16).padStart(2, '0')).join('');
        quickOut.innerHTML = `<div><span class="text-[var(--muted)]">SHA-256:</span> <strong class="text-[var(--ink)] select-all">${s256}</strong></div><div><span class="text-[var(--muted)]">SHA-1:</span> <span class="text-[var(--ink)] select-all">${s1}</span></div>`;
      };
      if (quickTxt) quickTxt.addEventListener('input', () => runTextHash(quickTxt.value));
      if (verifyInp && verifyInp !== quickTxt) verifyInp.addEventListener('input', () => runTextHash(verifyInp.value));
      return;
    }

    // 5. File Type Detector (/files/file-type-detector/)
    if (ctx.path.includes('file-type')) {
      const cInp = fileInp || document.createElement('input');
      cInp.type = 'file';
      if (dropZone && !dropZone.dataset.bound) {
        dropZone.dataset.bound = 'true';
        dropZone.style.cursor = 'pointer';
        cInp.addEventListener('click', e => e.stopPropagation()); dropZone.onclick = (e) => { if (e.target === cInp) return; cInp.click(); };
        dropZone.ondrop = (e) => { e.preventDefault(); if (e.dataTransfer?.files?.[0]) detectFileType(e.dataTransfer.files[0]); };
        dropZone.ondragover = (e) => e.preventDefault();
      }
      cInp.onchange = () => { if (cInp.files?.[0]) detectFileType(cInp.files[0]); };

      async function detectFileType(file) {
        const c = getResultsContainer();
        const buf = await file.slice(0, 64).arrayBuffer();
        const bytes = new Uint8Array(buf);
        const hex = Array.from(bytes.slice(0, 16)).map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');

        let detected = { name: 'Unknown Binary Data', mime: 'application/octet-stream', ext: 'bin' };
        if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) {
          detected = { name: 'PNG Image', mime: 'image/png', ext: 'png' };
        } else if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) {
          detected = { name: 'JPEG Image', mime: 'image/jpeg', ext: 'jpg' };
        } else if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) {
          detected = { name: 'GIF Animation', mime: 'image/gif', ext: 'gif' };
        } else if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
          detected = { name: 'PDF Document', mime: 'application/pdf', ext: 'pdf' };
        } else if (bytes[0] === 0x50 && bytes[1] === 0x4B && bytes[2] === 0x03 && bytes[3] === 0x04) {
          detected = { name: 'ZIP Compressed Archive / Office Open XML', mime: 'application/zip', ext: 'zip' };
        } else if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) {
          const type = String.fromCharCode(...bytes.slice(8, 12));
          if (type === 'WEBP') detected = { name: 'WebP Image', mime: 'image/webp', ext: 'webp' };
          else if (type === 'WAVE') detected = { name: 'WAV Audio', mime: 'audio/wav', ext: 'wav' };
          else if (type === 'AVI ') detected = { name: 'AVI Video', mime: 'video/x-msvideo', ext: 'avi' };
        } else if (bytes[0] === 0x1F && bytes[1] === 0x8B) {
          detected = { name: 'GZIP Compressed Archive', mime: 'application/gzip', ext: 'gz' };
        } else if (bytes[0] === 0x37 && bytes[1] === 0x7A && bytes[2] === 0xBC && bytes[3] === 0xAF) {
          detected = { name: '7-Zip Compressed Archive', mime: 'application/x-7z-compressed', ext: '7z' };
        } else if (bytes[0] === 0x52 && bytes[1] === 0x61 && bytes[2] === 0x72 && bytes[3] === 0x21) {
          detected = { name: 'RAR Archive', mime: 'application/vnd.rar', ext: 'rar' };
        } else if (bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
          detected = { name: 'MP4 / QuickTime Video', mime: 'video/mp4', ext: 'mp4' };
        } else if (bytes[0] === 0x1A && bytes[1] === 0x45 && bytes[2] === 0xDF && bytes[3] === 0xA3) {
          detected = { name: 'Matroska MKV / WebM Video', mime: 'video/webm', ext: 'webm' };
        }

        c.innerHTML = `
          <div class="space-y-4">
            <div class="flex items-center justify-between pb-3 border-b border-[var(--rule)]">
              <div>
                <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(file.name)}</h3>
                <p class="text-xs text-[var(--muted)]">${(file.size / 1024).toFixed(1)} KB (${file.size.toLocaleString()} bytes)</p>
              </div>
              <span class="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 font-mono">
                .${detected.ext}
              </span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)]">
                <span class="text-xs text-[var(--muted)] font-bold uppercase tracking-wider block">Detected Format</span>
                <p class="text-lg font-bold text-[var(--ink)] mt-1">${detected.name}</p>
                <span class="text-xs font-mono text-[var(--accent-deep)] mt-1 block">${detected.mime}</span>
              </div>
              <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)]">
                <span class="text-xs text-[var(--muted)] font-bold uppercase tracking-wider block">Header Magic Bytes</span>
                <p class="text-xs font-mono font-bold text-[var(--ink)] mt-1 break-all bg-[var(--card)] p-2 rounded border border-[var(--rule)]">${hex}</p>
              </div>
            </div>
            <div id="ft-preview-stage" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 space-y-3"></div>
          </div>
        `;
        renderFilePreview(c.querySelector('#ft-preview-stage'), file, file.name, detected.mime);
      }
      return;
    }

    // 6. File Splitter (/files/file-splitter/)
    if (ctx.path.includes('file-splitter')) {
      const cInp = fileInp || document.createElement('input');
      cInp.type = 'file';
      if (dropZone && !dropZone.dataset.bound) {
        dropZone.dataset.bound = 'true';
        dropZone.style.cursor = 'pointer';
        cInp.addEventListener('click', e => e.stopPropagation()); dropZone.onclick = (e) => { if (e.target === cInp) return; cInp.click(); };
        dropZone.ondrop = (e) => { e.preventDefault(); if (e.dataTransfer?.files?.[0]) setupSplitterUI(e.dataTransfer.files[0]); };
        dropZone.ondragover = (e) => e.preventDefault();
      }
      cInp.onchange = () => { if (cInp.files?.[0]) setupSplitterUI(cInp.files[0]); };

      function setupSplitterUI(file) {
        const c = getResultsContainer();
        c.innerHTML = `
          <div class="space-y-4">
            <div class="flex items-center justify-between pb-3 border-b border-[var(--rule)]">
              <div>
                <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(file.name)}</h3>
                <p class="text-xs text-[var(--muted)]">Size: ${(file.size / 1024 / 1024).toFixed(2)} MB (${file.size.toLocaleString()} bytes)</p>
              </div>
              <button id="do-split-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm">
                Split File
              </button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold text-[var(--ink)] mb-1">Split Method</label>
                <select id="split-mode" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                  <option value="parts">Split by Number of Parts</option>
                  <option value="size">Split by Chunk Size</option>
                </select>
              </div>
              <div id="split-val-container">
                <label class="block text-xs font-bold text-[var(--ink)] mb-1">Number of Equal Parts</label>
                <input id="split-val" type="number" min="2" max="50" value="4" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
              </div>
            </div>
            <div id="split-results-list" class="space-y-2"></div>
          </div>
        `;

        const modeSel = document.getElementById('split-mode');
        const valContainer = document.getElementById('split-val-container');
        modeSel.onchange = () => {
          if (modeSel.value === 'parts') {
            valContainer.innerHTML = `
              <label class="block text-xs font-bold text-[var(--ink)] mb-1">Number of Equal Parts</label>
              <input id="split-val" type="number" min="2" max="50" value="4" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
            `;
          } else {
            valContainer.innerHTML = `
              <label class="block text-xs font-bold text-[var(--ink)] mb-1">Chunk Size (MB)</label>
              <input id="split-val" type="number" min="0.1" step="0.5" value="1" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
            `;
          }
        };

        document.getElementById('do-split-btn').onclick = () => {
          const mode = modeSel.value;
          const val = parseFloat(document.getElementById('split-val').value) || 2;
          let chunkSize = 0;
          let numParts = 0;

          if (mode === 'parts') {
            numParts = Math.max(2, Math.round(val));
            chunkSize = Math.ceil(file.size / numParts);
          } else {
            chunkSize = Math.max(1024, Math.round(val * 1024 * 1024));
            numParts = Math.ceil(file.size / chunkSize);
          }

          const parts = [];
          for (let i = 0; i < numParts; i++) {
            const start = i * chunkSize;
            const end = Math.min(file.size, start + chunkSize);
            const blob = file.slice(start, end);
            parts.push({ index: i + 1, blob, size: blob.size, name: `${file.name}.part${i + 1}` });
          }

          const list = document.getElementById('split-results-list');
          list.innerHTML = `
            <div class="p-3 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold text-[var(--ink)] flex items-center justify-between">
              <span>Split into ${parts.length} chunks</span>
              <button id="dl-all-chunks" class="px-3 py-1 rounded bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs">Download All</button>
            </div>
            ${parts.map((p, idx) => `
              <div class="flex items-center justify-between p-2.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-xs">
                <span class="font-mono text-[var(--ink)]">📄 ${escapeHtml(p.name)}</span>
                <div class="flex items-center gap-3">
                  <span class="text-[var(--muted)] font-mono">${(p.size / 1024).toFixed(1)} KB</span>
                  <button data-part="${idx}" class="dl-part-btn px-2 py-0.5 rounded border border-[var(--rule)] hover:border-[var(--accent)] font-semibold text-[var(--ink)]">Download</button>
                </div>
              </div>
            `).join('')}
          `;

          list.querySelectorAll('.dl-part-btn').forEach(b => {
            b.onclick = () => {
              const idx = parseInt(b.dataset.part, 10);
              downloadBlob(parts[idx].blob, parts[idx].name);
            };
          });

          document.getElementById('dl-all-chunks').onclick = async () => {
            for (const p of parts) {
              downloadBlob(p.blob, p.name);
              await new Promise(r => setTimeout(r, 200));
            }
          };
        };
      }
      return;
    }

    // 7. Base64 File Encoder (/files/base64-file-encoder/)
    if (ctx.path.includes('base64-file-encoder')) {
      const cInp = fileInp || document.createElement('input');
      cInp.type = 'file';
      if (dropZone && !dropZone.dataset.bound) {
        dropZone.dataset.bound = 'true';
        dropZone.style.cursor = 'pointer';
        cInp.addEventListener('click', e => e.stopPropagation()); dropZone.onclick = (e) => { if (e.target === cInp) return; cInp.click(); };
        dropZone.ondrop = (e) => { e.preventDefault(); if (e.dataTransfer?.files?.[0]) encodeFileToBase64(e.dataTransfer.files[0]); };
        dropZone.ondragover = (e) => e.preventDefault();
      }
      cInp.onchange = () => { if (cInp.files?.[0]) encodeFileToBase64(cInp.files[0]); };

      function encodeFileToBase64(file) {
        const c = getResultsContainer();
        const reader = new FileReader();
        reader.onload = () => {
          const dataUri = reader.result;
          const rawBase64 = dataUri.split(',')[1] || dataUri;
          c.innerHTML = `
            <div class="space-y-4">
              <div class="flex items-center justify-between pb-3 border-b border-[var(--rule)]">
                <div>
                  <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(file.name)}</h3>
                  <p class="text-xs text-[var(--muted)]">${(file.size / 1024).toFixed(1)} KB (Base64: ${(rawBase64.length / 1024).toFixed(1)} KB)</p>
                </div>
                <div class="flex items-center gap-2">
                  <button id="copy-data-uri" class="px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs">Copy Data URI</button>
                  <button id="copy-raw-b64" class="px-3 py-1.5 rounded-lg border border-[var(--rule)] text-[var(--ink)] font-semibold text-xs hover:border-[var(--accent)]">Copy Raw Base64</button>
                  <button id="dl-b64-txt" class="px-3 py-1.5 rounded-lg border border-[var(--rule)] text-[var(--ink)] font-semibold text-xs hover:border-[var(--accent)]">Download .txt</button>
                </div>
              </div>
              <div>
                <label class="block text-xs font-bold text-[var(--muted)] uppercase tracking-wider mb-1">Base64 Output</label>
                <textarea class="w-full h-44 p-3 font-mono text-xs rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] resize-y outline-none select-all">${dataUri}</textarea>
              </div>
            </div>
          `;
          document.getElementById('copy-data-uri').onclick = () => copyText(dataUri, document.getElementById('copy-data-uri'));
          document.getElementById('copy-raw-b64').onclick = () => copyText(rawBase64, document.getElementById('copy-raw-b64'));
          document.getElementById('dl-b64-txt').onclick = () => downloadFile(dataUri, `${file.name}.base64.txt`);
        };
        reader.readAsDataURL(file);
      }
      return;
    }

    // 8. Line Ending Converter (/files/line-ending-converter/)
    if (ctx.path.includes('line-ending')) {
      const cInp = fileInp || document.createElement('input');
      cInp.type = 'file';
      if (dropZone && !dropZone.dataset.bound) {
        dropZone.dataset.bound = 'true';
        dropZone.style.cursor = 'pointer';
        cInp.addEventListener('click', e => e.stopPropagation()); dropZone.onclick = (e) => { if (e.target === cInp) return; cInp.click(); };
        dropZone.ondrop = (e) => { e.preventDefault(); if (e.dataTransfer?.files?.[0]) handleLineEndings(e.dataTransfer.files[0]); };
        dropZone.ondragover = (e) => e.preventDefault();
      }
      cInp.onchange = () => { if (cInp.files?.[0]) handleLineEndings(cInp.files[0]); };

      async function handleLineEndings(file) {
        const text = await file.text();
        const c = getResultsContainer();
        const crlfCount = (text.match(/\r\n/g) || []).length;
        const lfCount = (text.replace(/\r\n/g, '').match(/\n/g) || []).length;
        const crCount = (text.replace(/\r\n/g, '').match(/\r/g) || []).length;

        c.innerHTML = `
          <div class="space-y-4">
            <div class="flex items-center justify-between pb-3 border-b border-[var(--rule)]">
              <div>
                <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(file.name)}</h3>
                <p class="text-xs text-[var(--muted)]">Detected: ${crlfCount} CRLF (Windows), ${lfCount} LF (Unix), ${crCount} CR (Mac)</p>
              </div>
              <button id="dl-line-ending" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm">
                Convert & Download
              </button>
            </div>
            <div>
              <label class="block text-xs font-bold text-[var(--ink)] mb-1">Target Format</label>
              <select id="target-ending" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2.5 text-xs font-semibold">
                <option value="lf" selected>Unix / Linux / macOS (LF — \n)</option>
                <option value="crlf">Windows (CRLF — \r\n)</option>
                <option value="cr">Classic Mac (CR — \r)</option>
              </select>
            </div>
          </div>
        `;

        document.getElementById('dl-line-ending').onclick = () => {
          const target = document.getElementById('target-ending').value;
          let converted = text.replace(/\r\n|\r|\n/g, target === 'crlf' ? '\r\n' : target === 'cr' ? '\r' : '\n');
          downloadFile(converted, file.name);
        };
      }

      // Also support direct text paste & live line-ending analysis
      let pasteWrap = island.querySelector('#le-paste-wrap');
      if (!pasteWrap) {
        pasteWrap = document.createElement('div');
        pasteWrap.id = 'le-paste-wrap';
        pasteWrap.className = 'mt-3 rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3 space-y-2';
        pasteWrap.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs font-semibold text-[var(--ink)]">Or paste text to inspect &amp; convert line endings</span>
            <select id="le-quick-target" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)]">
              <option value="lf">Target: LF (\\n — Unix/macOS)</option>
              <option value="crlf">Target: CRLF (\\r\\n — Windows)</option>
              <option value="cr">Target: CR (\\r — Classic Mac)</option>
            </select>
          </div>
          <textarea id="le-quick-ta" rows="3" placeholder="Paste multi-line text or script here..." class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2.5 font-mono text-xs text-[var(--ink)]"></textarea>
          <div class="flex items-center justify-between gap-2 text-xs">
            <span id="le-quick-stats" class="font-mono text-[var(--muted)]">0 lines · 0 LF · 0 CRLF</span>
            <button id="le-quick-dl" type="button" class="rounded-lg bg-[var(--accent)] px-3 py-1 font-semibold text-[var(--accent-ink)]">Download Converted</button>
          </div>`;
        (dropZone?.parentElement || island).appendChild(pasteWrap);
      }
      const leTa = pasteWrap.querySelector('#le-quick-ta');
      const leSel = pasteWrap.querySelector('#le-quick-target');
      const leStats = pasteWrap.querySelector('#le-quick-stats');
      const leDl = pasteWrap.querySelector('#le-quick-dl');
      const syncLe = () => {
        const raw = leTa?.value || '';
        const crlf = (raw.match(/\r\n/g) || []).length;
        const lf = (raw.replace(/\r\n/g, '').match(/\n/g) || []).length;
        const lines = raw ? raw.split(/\r\n|\r|\n/).length : 0;
        if (leStats) leStats.textContent = `${lines} line(s) · ${lf} LF · ${crlf} CRLF → ready as ${(leSel?.value || 'lf').toUpperCase()}`;
      };
      if (leTa) leTa.addEventListener('input', syncLe);
      if (leSel) leSel.addEventListener('change', syncLe);
      if (leDl) leDl.onclick = () => {
        const raw = leTa?.value || '';
        const tgt = leSel?.value === 'crlf' ? '\r\n' : (leSel?.value === 'cr' ? '\r' : '\n');
        downloadFile(raw.replace(/\r\n|\r|\n/g, tgt), 'converted.txt', 'text/plain');
      };
      return;
    }

    // 9. Metadata & AI Metadata Remover (/files/metadata-remover/ or /files/ai-metadata-remover/)
    if (ctx.path.includes('metadata-remover')) {
      const cInp = fileInp || document.createElement('input');
      cInp.type = 'file';
      cInp.accept = 'image/*';
      if (dropZone && !dropZone.dataset.bound) {
        dropZone.dataset.bound = 'true';
        dropZone.style.cursor = 'pointer';
        cInp.addEventListener('click', e => e.stopPropagation()); dropZone.onclick = (e) => { if (e.target === cInp) return; cInp.click(); };
        dropZone.ondrop = (e) => { e.preventDefault(); if (e.dataTransfer?.files?.[0]) stripMetadata(e.dataTransfer.files[0]); };
        dropZone.ondragover = (e) => e.preventDefault();
      }
      cInp.onchange = () => { if (cInp.files?.[0]) stripMetadata(cInp.files[0]); };

      function stripMetadata(file) {
        const c = getResultsContainer();
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx2d = canvas.getContext('2d');
          ctx2d.drawImage(img, 0, 0);

          canvas.toBlob((blob) => {
            c.innerHTML = `
              <div class="space-y-4">
                <div class="flex items-center justify-between pb-3 border-b border-[var(--rule)]">
                  <div>
                    <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(file.name)}</h3>
                    <p class="text-xs text-[var(--muted)]">Original: ${(file.size / 1024).toFixed(1)} KB · Cleaned: ${(blob.size / 1024).toFixed(1)} KB</p>
                  </div>
                  <button id="dl-clean-img" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm">
                    Download Cleaned File
                  </button>
                </div>
                <div class="p-3 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs">
                  ✓ All EXIF, IPTC, XMP, GPS location, and AI prompt metadata have been completely stripped.
                </div>
              </div>
            `;
            document.getElementById('dl-clean-img').onclick = () => {
              downloadBlob(blob, `clean-${file.name}`);
            };
          }, file.type || 'image/jpeg', 0.92);
        };
        img.src = URL.createObjectURL(file);
      }
      return;
    }

    // 10. Favicon Generator (/files/favicon-generator/)
    if (ctx.path.includes('favicon-generator')) {
      const cInp = fileInp || document.createElement('input');
      cInp.type = 'file';
      cInp.accept = 'image/*';
      if (dropZone && !dropZone.dataset.bound) {
        dropZone.dataset.bound = 'true';
        dropZone.style.cursor = 'pointer';
        cInp.addEventListener('click', e => e.stopPropagation()); dropZone.onclick = (e) => { if (e.target === cInp) return; cInp.click(); };
        dropZone.ondrop = (e) => { e.preventDefault(); if (e.dataTransfer?.files?.[0]) generateFavicons(e.dataTransfer.files[0]); };
        dropZone.ondragover = (e) => e.preventDefault();
      }
      cInp.onchange = () => { if (cInp.files?.[0]) generateFavicons(cInp.files[0]); };

      async function generateFavicons(file) {
        const c = getResultsContainer();
        const img = new Image();
        img.onload = async () => {
          const sizes = [16, 32, 48, 180, 192, 512];
          const blobs = {};

          for (const s of sizes) {
            const canvas = document.createElement('canvas');
            canvas.width = s;
            canvas.height = s;
            const ctx2d = canvas.getContext('2d');
            ctx2d.drawImage(img, 0, 0, s, s);
            const b = await new Promise(r => canvas.toBlob(r, 'image/png'));
            blobs[s] = b;
          }

          c.innerHTML = `
            <div class="space-y-4">
              <div class="flex items-center justify-between pb-3 border-b border-[var(--rule)]">
                <div>
                  <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(file.name)}</h3>
                  <p class="text-xs text-[var(--muted)]">Generated 6 favicon sizes + ready-to-use HTML tags</p>
                </div>
                <button id="dl-favicon-zip" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm">
                  Download All (ZIP)
                </button>
              </div>
              <div class="grid grid-cols-3 sm:grid-cols-6 gap-3 text-center">
                ${sizes.map(s => `
                  <div class="p-3 rounded-lg border border-[var(--rule)] bg-[var(--bg)] flex flex-col items-center gap-2">
                    <img src="${URL.createObjectURL(blobs[s])}" class="w-8 h-8 object-contain">
                    <span class="text-[10px] font-mono text-[var(--muted)]">${s}x${s}</span>
                  </div>
                `).join('')}
              </div>
              <div>
                <label class="block text-xs font-bold text-[var(--muted)] uppercase tracking-wider mb-1">HTML Code</label>
                <textarea class="w-full h-28 p-3 font-mono text-xs rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] resize-none" readonly>&lt;link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png"&gt;\n&lt;link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png"&gt;\n&lt;link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"&gt;</textarea>
              </div>
            </div>
          `;

          document.getElementById('dl-favicon-zip').onclick = async () => {
            const btn = document.getElementById('dl-favicon-zip');
            btn.disabled = true;
            btn.textContent = 'Packing ZIP...';
            const JSZip = await loadJsZip();
            const zip = new JSZip();
            zip.file('favicon-16x16.png', blobs[16]);
            zip.file('favicon-32x32.png', blobs[32]);
            zip.file('favicon-48x48.png', blobs[48]);
            zip.file('apple-touch-icon.png', blobs[180]);
            zip.file('android-chrome-192x192.png', blobs[192]);
            zip.file('android-chrome-512x512.png', blobs[512]);
            const zipBlob = await zip.generateAsync({ type: 'blob' });
            downloadBlob(zipBlob, 'favicons.zip');
            btn.textContent = '✓ Downloaded!';
            setTimeout(() => { btn.textContent = 'Download All (ZIP)'; btn.disabled = false; }, 2000);
          };
        };
        img.src = URL.createObjectURL(file);
      }
      return;
    }

    // 11. Filename Sanitizer (/files/filename-sanitizer/)
    if (ctx.path.includes('filename-sanitizer')) {
      const modeBtns = Array.from(island.querySelectorAll('button[aria-pressed]'));
      const clearBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Clear');
      const selects = island.querySelectorAll('select');
      const checkboxes = island.querySelectorAll('input[type="checkbox"]');
      const findReplaceInps = island.querySelectorAll('input[placeholder]');
      const findInp = findReplaceInps[0], replaceInp = findReplaceInps[1];
      const previewArea = Array.from(island.querySelectorAll('.border-dashed')).pop();
      let sourceNames = [
        'My Final Report (2026) - v2!.pdf',
        'IMG_4829 Copy (1).JPG',
        'Résumé — Client Proposal & Scope.docx'
      ];

      let listTa = island.querySelector('#fs-list-ta');
      if (!listTa && dropZone) {
        listTa = document.createElement('textarea');
        listTa.id = 'fs-list-ta';
        listTa.rows = 4;
        listTa.className = 'w-full rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3 font-mono text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none';
        listTa.placeholder = 'Enter one filename per line...';
        listTa.value = sourceNames.join('\n');
        dropZone.insertAdjacentElement('afterend', listTa);
      }

      const cleanOne = (raw, idx) => {
        const trim = raw.trim();
        if (!trim) return '';
        const dotIdx = trim.lastIndexOf('.');
        let stem = dotIdx > 0 ? trim.slice(0, dotIdx) : trim;
        let ext = dotIdx > 0 ? trim.slice(dotIdx) : '';

        if (findInp && findInp.value) {
          stem = stem.split(findInp.value).join(replaceInp?.value || '');
        }
        if (checkboxes[1]?.checked) {
          stem = stem.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
          ext = ext.toLowerCase();
        } else {
          if (checkboxes[0]?.checked !== false) {
            stem = stem.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[<>:"/\\|?*!@#$%^&()+=[\]{};',~`—–]+/g, '');
          }
          const spaceMode = selects[0]?.value || 'keep';
          if (spaceMode === 'dash') stem = stem.trim().replace(/\s+/g, '-');
          else if (spaceMode === 'underscore') stem = stem.trim().replace(/\s+/g, '_');

          const caseMode = selects[1]?.value || 'keep';
          if (caseMode === 'lower') { stem = stem.toLowerCase(); ext = ext.toLowerCase(); }
          else if (caseMode === 'upper') { stem = stem.toUpperCase(); ext = ext.toUpperCase(); }
          else if (caseMode === 'title') { stem = stem.replace(/\b\w/g, c => c.toUpperCase()); }
        }
        if (checkboxes[2]?.checked) {
          stem = `${String(idx + 1).padStart(2, '0')}-${stem}`;
        }
        return (stem || 'file') + ext;
      };

      const renderSanitized = () => {
        const lines = (listTa ? listTa.value.split(/\r?\n/) : sourceNames).map(s => s.trim()).filter(Boolean);
        if (clearBtn) clearBtn.disabled = lines.length === 0;
        if (!previewArea) return;
        if (!lines.length) {
          previewArea.innerHTML = '<p class="text-sm text-[var(--muted)]">Enter filenames above or drop files to preview sanitized names.</p>';
          return;
        }
        const pairs = lines.map((orig, i) => ({ orig, clean: cleanOne(orig, i) }));
        previewArea.className = 'rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 text-left space-y-3';
        previewArea.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Cleaned Filenames (${pairs.length})</span>
            <div class="flex gap-2">
              <button id="fs-copy-btn" type="button" class="rounded-lg bg-[var(--accent)] px-3 py-1 text-xs font-semibold text-[var(--accent-ink)]">Copy Names</button>
              <button id="fs-sh-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1 text-xs font-semibold text-[var(--ink)]">Download .sh Rename Script</button>
            </div>
          </div>
          <div class="divide-y divide-[var(--rule)] font-mono text-xs">
            ${pairs.map(p => `<div class="flex flex-wrap items-center justify-between gap-2 py-2"><span class="text-[var(--muted)] truncate">${escapeHtml(p.orig)}</span><span class="font-bold text-[var(--ink)]">→ ${escapeHtml(p.clean)}</span></div>`).join('')}
          </div>`;
        const cpBtn = previewArea.querySelector('#fs-copy-btn');
        const shBtn = previewArea.querySelector('#fs-sh-btn');
        if (cpBtn) cpBtn.onclick = () => copyText(pairs.map(p => p.clean).join('\n'), cpBtn);
        if (shBtn) shBtn.onclick = () => {
          const script = '#!/usr/bin/env bash\n' + pairs.map(p => `mv -- "${p.orig.replace(/"/g, '\\"')}" "${p.clean.replace(/"/g, '\\"')}"`).join('\n') + '\n';
          downloadFile(script, 'rename-files.sh', 'text/x-shellscript');
        };
      };

      modeBtns.forEach(b => {
        b.onclick = () => {
          const isList = /list/i.test(b.textContent || '');
          modeBtns.forEach(mb => {
            const on = mb === b;
            mb.setAttribute('aria-pressed', String(on));
            mb.className = on
              ? 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]'
              : 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          });
          if (dropZone) dropZone.style.display = isList ? 'none' : '';
          if (listTa) listTa.focus();
        };
      });
      if (dropZone && fileInp) {
        dropZone.onclick = (e) => { if (e.target !== fileInp) fileInp.click(); };
        fileInp.onchange = () => {
          if (fileInp.files?.length && listTa) {
            listTa.value = Array.from(fileInp.files).map(f => f.name).join('\n');
            renderSanitized();
          }
        };
      }
      if (clearBtn) clearBtn.onclick = () => { if (listTa) listTa.value = ''; renderSanitized(); };
      island.addEventListener('input', renderSanitized);
      island.addEventListener('change', renderSanitized);
      renderSanitized();
      return;
    }

    // 12. Duplicate File Finder (/files/duplicate-file-finder/)
    if (ctx.path.includes('duplicate-file-finder')) {
      const inputs = Array.from(island.querySelectorAll('input[type="file"]'));
      const chooseBtns = Array.from(island.querySelectorAll('button')).filter(b => /choose files|choose folder/i.test(b.textContent || ''));
      const clearBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'clear');
      let scanned = [];

      chooseBtns.forEach((btn, idx) => {
        if (!btn.dataset.bound) {
          btn.dataset.bound = 'true';
          btn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); (inputs[idx] || inputs[0])?.click(); };
        }
      });
      if (dropZone && !dropZone.dataset.bound) {
        dropZone.dataset.bound = 'true';
        ['dragenter', 'dragover'].forEach(n => dropZone.addEventListener(n, e => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent, #f59e0b)'; }));
        ['dragleave', 'drop'].forEach(n => dropZone.addEventListener(n, e => { e.preventDefault(); dropZone.style.borderColor = ''; }));
        dropZone.addEventListener('drop', e => { if (e.dataTransfer?.files?.length) scanFiles(Array.from(e.dataTransfer.files)); });
      }
      inputs.forEach(inp => {
        if (!inp.dataset.bound) {
          inp.dataset.bound = 'true';
          inp.addEventListener('change', () => { if (inp.files?.length) scanFiles(Array.from(inp.files)); });
        }
      });
      if (clearBtn) {
        clearBtn.onclick = () => {
          scanned = [];
          clearBtn.disabled = true;
          const res = document.getElementById('files-results-container');
          if (res) res.innerHTML = '';
        };
      }

      async function scanFiles(fileList) {
        const c = getResultsContainer();
        c.innerHTML = '<div class="py-6 text-center text-sm font-semibold text-[var(--muted)]">Hashing ' + fileList.length + ' files locally with SHA-256...</div>';
        for (const f of fileList) {
          const buf = await f.arrayBuffer();
          const hashBuf = await crypto.subtle.digest('SHA-256', buf);
          const hex = Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, '0')).join('');
          scanned.push({ name: f.webkitRelativePath || f.name, size: f.size, hash: hex, file: f });
        }
        if (clearBtn) clearBtn.disabled = false;
        const groups = new Map();
        scanned.forEach(item => {
          const key = item.hash;
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key).push(item);
        });
        const dupGroups = Array.from(groups.values()).filter(g => g.length > 1);
        const wastedBytes = dupGroups.reduce((sum, g) => sum + g[0].size * (g.length - 1), 0);
        c.innerHTML = `
          <div class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-3">
              <div>
                <h3 class="font-bold text-base text-[var(--ink)]">Scanned ${scanned.length} Files — ${dupGroups.length} Duplicate Group${dupGroups.length === 1 ? '' : 's'}</h3>
                <p class="text-xs text-[var(--muted)]">Reclaimable duplicate space: ${(wastedBytes / 1024).toFixed(1)} KB</p>
              </div>
              <button id="dff-export-btn" type="button" class="rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-ink)]">Export CSV Report</button>
            </div>
            <div id="dff-preview-stage" class="hidden rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 space-y-3"></div>
            <style>.dff-dup-row { transition: background-color 140ms ease; } .dff-dup-row:hover { background-color: var(--tint-amber, rgba(245, 158, 11, 0.14)); }</style>
            ${dupGroups.length ? dupGroups.map((g, gi) => `
              <div class="rounded-xl border border-amber-500/40 bg-amber-500/5 p-3 space-y-1.5">
                <div class="flex justify-between text-xs font-bold text-[var(--ink)]">
                  <span>Duplicate Group #${gi + 1} (${g.length} copies · ${(g[0].size / 1024).toFixed(1)} KB each)</span>
                  <span class="font-mono text-[11px] text-[var(--muted)]">SHA-256: ${g[0].hash.slice(0, 16)}…</span>
                </div>
                ${g.map((f, fi) => `<div class="dff-dup-row flex items-center justify-between rounded px-2 py-1 text-xs font-mono text-[var(--muted)]"><span>• ${escapeHtml(f.name)}</span><button type="button" data-dff-group="${gi}" data-dff-idx="${fi}" class="px-2 py-0.5 rounded border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)] font-sans font-semibold text-[11px] text-[var(--ink)]">Preview</button></div>`).join('')}
              </div>`).join('') : '<p class="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-xs font-semibold text-emerald-700">No identical duplicates found across ' + scanned.length + ' files — every file has a unique SHA-256 hash.</p>'}
          </div>`;
        const dffStage = c.querySelector('#dff-preview-stage');
        c.querySelectorAll('button[data-dff-group]').forEach(btn => {
          btn.addEventListener('click', () => {
            const item = dupGroups[parseInt(btn.dataset.dffGroup, 10)]?.[parseInt(btn.dataset.dffIdx, 10)];
            if (item?.file) renderFilePreview(dffStage, item.file, item.name);
          });
        });
        c.querySelector('#dff-export-btn').onclick = () => {
          const csv = 'Group,Filename,Bytes,SHA256\n' + scanned.map(s => {
            const gCount = groups.get(s.hash).length;
            return `"${gCount > 1 ? 'DUPLICATE' : 'UNIQUE'}","${s.name.replace(/"/g, '""')}",${s.size},${s.hash}`;
          }).join('\n');
          downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'duplicate-report.csv');
        };
      }
      return;
    }

    // 13. EXIF Viewer & Stripper (/files/exif-viewer/)
    if (ctx.path.includes('exif-viewer')) {
      const inp = fileInp || document.createElement('input');
      if (!fileInp) { inp.type = 'file'; inp.accept = 'image/*'; inp.style.display = 'none'; document.body.appendChild(inp); }
      if (dropZone && !dropZone.dataset.bound) {
        dropZone.dataset.bound = 'true';
        dropZone.onclick = (e) => { if (e.target !== inp) inp.click(); };
        dropZone.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } };
        dropZone.ondragover = (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent)'; };
        dropZone.ondragleave = () => { dropZone.style.borderColor = ''; };
        dropZone.ondrop = (e) => { e.preventDefault(); dropZone.style.borderColor = ''; if (e.dataTransfer?.files?.[0]) inspectExifFile(e.dataTransfer.files[0]); };
      }
      if (!inp.dataset.bound) {
        inp.dataset.bound = 'true';
        inp.addEventListener('change', () => { if (inp.files?.[0]) inspectExifFile(inp.files[0]); });
      }

      function parseImageMetadata(u8, file) {
        const meta = { File: file.name, 'File Size': (file.size / 1024).toFixed(2) + ' KB', 'MIME Type': file.type || 'Unknown' };
        const view = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
        const ascii = (start, len) => Array.from(u8.slice(start, start + len)).map(c => (c >= 32 && c < 127) ? String.fromCharCode(c) : '').join('').trim();
        // PNG header & chunks
        if (u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4E && u8[3] === 0x47) {
          meta.Container = 'PNG';
          let off = 8;
          while (off + 8 < u8.length) {
            const len = view.getUint32(off);
            const type = ascii(off + 4, 4);
            if (type === 'IHDR' && off + 16 < u8.length) {
              meta.Dimensions = `${view.getUint32(off + 8)} × ${view.getUint32(off + 12)} px`;
              meta['Bit Depth'] = u8[off + 16] + ' bits/channel';
            } else if (type === 'pHYs' && off + 17 < u8.length) {
              const ppu = view.getUint32(off + 8);
              if (u8[off + 16] === 1) meta['DPI Density'] = Math.round(ppu * 0.0254) + ' DPI';
            } else if ((type === 'tEXt' || type === 'iTXt') && len > 0 && len < 4096) {
              const chunkTxt = ascii(off + 8, Math.min(len, 240));
              const nul = chunkTxt.indexOf('\0');
              if (nul > 0) meta['PNG Text: ' + chunkTxt.slice(0, nul)] = chunkTxt.slice(nul + 1);
            }
            if (type === 'IEND') break;
            off += 12 + len;
          }
        }
        // JPEG EXIF APP1 IFD parser
        if (u8[0] === 0xFF && u8[1] === 0xD8) {
          meta.Container = 'JPEG';
          const EXIF_TAGS = {
            0x010F: 'Camera Make', 0x0110: 'Camera Model', 0x0112: 'Orientation',
            0x0131: 'Software', 0x0132: 'ModifyDate', 0x829A: 'Exposure Time',
            0x829D: 'F-Number', 0x8827: 'ISO', 0x9003: 'DateTimeOriginal',
            0x920A: 'Focal Length', 0xA434: 'Lens Model', 0x8825: 'GPS IFD Offset'
          };
          let pos = 2;
          while (pos + 4 < u8.length) {
            if (u8[pos] !== 0xFF) break;
            const marker = u8[pos + 1];
            const segLen = view.getUint16(pos + 2);
            if (marker === 0xC0 || marker === 0xC2) {
              meta.Dimensions = `${view.getUint16(pos + 7)} × ${view.getUint16(pos + 5)} px`;
            } else if (marker === 0xE1 && ascii(pos + 4, 4) === 'Exif') {
              const tiff = pos + 10;
              const le = u8[tiff] === 0x49 && u8[tiff + 1] === 0x49;
              const u16 = o => view.getUint16(tiff + o, le);
              const u32 = o => view.getUint32(tiff + o, le);
              const readIfd = (ifdOff) => {
                if (!ifdOff || tiff + ifdOff + 2 >= u8.length) return;
                const count = u16(ifdOff);
                for (let i = 0; i < count; i++) {
                  const ent = ifdOff + 2 + i * 12;
                  if (tiff + ent + 12 > u8.length) break;
                  const tag = u16(ent), fmt = u16(ent + 2), cnt = u32(ent + 4), valOff = ent + 8;
                  if (tag === 0x8769) { readIfd(u32(valOff)); continue; }
                  const label = EXIF_TAGS[tag];
                  if (!label) continue;
                  if (fmt === 2) {
                    const strPos = cnt > 4 ? tiff + u32(valOff) : tiff + valOff;
                    meta[label] = ascii(strPos, Math.min(cnt, 80));
                  } else if (fmt === 3) meta[label] = u16(valOff);
                  else if (fmt === 4) meta[label] = u32(valOff);
                  else if (fmt === 5 && tiff + u32(valOff) + 8 <= u8.length) {
                    const ro = u32(valOff);
                    const den = u32(ro + 4) || 1;
                    meta[label] = (u32(ro) / den).toFixed(2);
                  }
                }
              };
              if (u16(2) === 42) readIfd(u32(4));
            }
            pos += 2 + segLen;
          }
        }
        return meta;
      }

      async function inspectExifFile(file) {
        const c = getResultsContainer();
        const u8 = new Uint8Array(await file.arrayBuffer());
        const meta = parseImageMetadata(u8, file);
        const previewUrl = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
          if (!meta.Dimensions && img.naturalWidth) meta.Dimensions = `${img.naturalWidth} × ${img.naturalHeight} px`;
          const rows = Object.entries(meta);
          c.innerHTML = `
            <div class="space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-3">
                <div class="flex items-center gap-3">
                  <img src="${previewUrl}" class="w-12 h-12 rounded-lg object-cover border border-[var(--rule)]" />
                  <div>
                    <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(file.name)}</h3>
                    <p class="text-xs text-[var(--muted)]">${rows.length} metadata fields extracted locally</p>
                  </div>
                </div>
                <div class="flex gap-2">
                  <button id="exif-copy-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3.5 py-2 text-xs font-semibold">Copy JSON</button>
                  <button id="exif-strip-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Download Clean Stripped PNG</button>
                </div>
              </div>
              <div class="overflow-x-auto rounded-lg border border-[var(--rule)] bg-[var(--bg)]">
                <style>#unzip-table-body tr { transition: background-color 140ms ease; } #unzip-table-body tr:hover { background-color: var(--tint-amber, rgba(245, 158, 11, 0.14)); }</style>
                <table class="w-full text-left text-xs border-collapse">
                  <tbody class="divide-y divide-[var(--rule)]">
                    ${rows.map(([k, v]) => `<tr><th class="w-44 px-3 py-2 font-bold text-[var(--muted)]">${escapeHtml(k)}</th><td class="px-3 py-2 font-mono text-[var(--ink)]">${escapeHtml(String(v))}</td></tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </div>`;
          const cpBtn = c.querySelector('#exif-copy-btn');
          cpBtn.onclick = () => copyText(JSON.stringify(meta, null, 2), cpBtn);
          c.querySelector('#exif-strip-btn').onclick = () => {
            const cv = document.createElement('canvas');
            cv.width = img.naturalWidth || 1; cv.height = img.naturalHeight || 1;
            cv.getContext('2d').drawImage(img, 0, 0);
            cv.toBlob(b => { if (b) downloadBlob(b, file.name.replace(/\.[^/.]+$/, '') + '-clean.png'); }, 'image/png');
          };
        };
        img.onerror = () => {
          c.innerHTML = `<pre class="text-xs font-mono p-4 bg-[var(--bg)] rounded-lg border border-[var(--rule)]">${escapeHtml(JSON.stringify(meta, null, 2))}</pre>`;
        };
        img.src = previewUrl;
      }
      return;
    }

    // 14. Media Info Viewer (/files/media-info-viewer/)
    if (ctx.path.includes('media-info-viewer')) {
      const inp = island.querySelector('input[type="file"]') || fileInp;
      const pickBtn = Array.from(island.querySelectorAll('button')).find(b => /drop an audio|choose an audio/i.test(b.textContent || b.getAttribute('aria-label') || ''));
      const copyBtn = Array.from(island.querySelectorAll('button')).find(b => /copy report/i.test(b.textContent || ''));
      const clearBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'clear');
      let lastReportText = '';

      if (pickBtn && inp && !pickBtn.dataset.bound) {
        pickBtn.dataset.bound = 'true';
        pickBtn.onclick = () => inp.click();
        pickBtn.ondragover = (e) => { e.preventDefault(); pickBtn.style.borderColor = 'var(--accent)'; };
        pickBtn.ondragleave = () => { pickBtn.style.borderColor = ''; };
        pickBtn.ondrop = (e) => { e.preventDefault(); pickBtn.style.borderColor = ''; if (e.dataTransfer?.files?.[0]) inspectMedia(e.dataTransfer.files[0]); };
      }
      if (inp && !inp.dataset.bound) {
        inp.dataset.bound = 'true';
        inp.addEventListener('change', () => { if (inp.files?.[0]) inspectMedia(inp.files[0]); });
      }
      if (clearBtn) {
        clearBtn.onclick = () => {
          lastReportText = '';
          if (copyBtn) copyBtn.disabled = true;
          clearBtn.disabled = true;
          const res = document.getElementById('files-results-container');
          if (res) res.innerHTML = '';
        };
      }

      async function inspectMedia(file) {
        const u8 = new Uint8Array(await file.arrayBuffer());
        const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
        const fourcc = (i) => String.fromCharCode(u8[i] || 0, u8[i + 1] || 0, u8[i + 2] || 0, u8[i + 3] || 0);
        const info = {
          'File Name': file.name,
          'Size': `${(file.size / 1024).toFixed(2)} KB (${file.size.toLocaleString()} bytes)`,
          'MIME Type': file.type || 'Unknown'
        };
        if (u8.length >= 44 && fourcc(0) === 'RIFF' && fourcc(8) === 'WAVE') {
          info.Container = 'WAV / RIFF PCM';
          info.Channels = dv.getUint16(22, true);
          info['Sample Rate'] = dv.getUint32(24, true) + ' Hz';
          info['Bit Depth'] = dv.getUint16(34, true) + '-bit';
        } else if (u8.length >= 12 && fourcc(4) === 'ftyp') {
          info.Container = 'MP4 / ISOBMFF (' + fourcc(8).trim() + ')';
        } else if (u8.length >= 4 && u8[0] === 0x1A && u8[1] === 0x45 && u8[2] === 0xDF && u8[3] === 0xA3) {
          info.Container = 'WebM / Matroska (EBML)';
        } else if (u8.length >= 4 && fourcc(0) === 'OggS') {
          info.Container = 'Ogg (Opus / Vorbis)';
        } else if (u8.length >= 4 && (fourcc(0).startsWith('ID3') || (u8[0] === 0xFF && (u8[1] & 0xE0) === 0xE0))) {
          info.Container = 'MP3 / MPEG Audio';
        }

        const isVid = file.type.startsWith('video/') || /\.(mp4|webm|mov|mkv)$/i.test(file.name);
        const url = URL.createObjectURL(file);
        const mediaEl = document.createElement(isVid ? 'video' : 'audio');
        mediaEl.preload = 'metadata';
        mediaEl.src = url;
        await new Promise(res => {
          mediaEl.onloadedmetadata = res;
          mediaEl.onerror = res;
          setTimeout(res, 1500);
        });
        if (Number.isFinite(mediaEl.duration) && mediaEl.duration > 0) {
          info.Duration = mediaEl.duration.toFixed(2) + ' sec';
          info['Est. Avg Bitrate'] = Math.round((file.size * 8) / mediaEl.duration / 1000) + ' kbps';
        }
        if (mediaEl.videoWidth) info.Resolution = `${mediaEl.videoWidth} × ${mediaEl.videoHeight} px`;
        URL.revokeObjectURL(url);

        lastReportText = Object.entries(info).map(([k, v]) => `${k}: ${v}`).join('\n');
        if (copyBtn) { copyBtn.disabled = false; copyBtn.onclick = () => copyText(lastReportText, copyBtn); }
        if (clearBtn) clearBtn.disabled = false;
        const c = getResultsContainer();
        c.innerHTML = `
          <div class="space-y-3">
            <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(file.name)} — Container & Stream Info</h3>
            <div id="mi-preview-stage" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 space-y-2"></div>
            <div class="overflow-x-auto rounded-lg border border-[var(--rule)] bg-[var(--bg)]">
              <table class="w-full text-left text-xs border-collapse">
                <tbody class="divide-y divide-[var(--rule)]">
                  ${Object.entries(info).map(([k, v]) => `<tr><th class="w-44 px-3 py-2 font-bold text-[var(--muted)]">${escapeHtml(k)}</th><td class="px-3 py-2 font-mono text-[var(--ink)]">${escapeHtml(String(v))}</td></tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>`;
        renderFilePreview(c.querySelector('#mi-preview-stage'), file, file.name);
      }
      return;
    }
  }

  // ------------------------------------------
  // 19. PDF PROCESSING SUITE (100% Client-Side via Local PDFLib)
  // ------------------------------------------
  function setupPhase4BFiles(ctx) {
    const path = ctx.path;
    const cat = ctx.category;
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;
    const { renderIslandResults, wirePressedGroups, getPressedText } = phase4bHelpers(island);
    if ((cat === 'files' || path.includes('/files/')) && !document.getElementById('tool-interactive-area')) {
      const tas = island.querySelectorAll('textarea');
      if (path.includes('filename-sanitizer') && tas.length) {
        const inps = Array.from(island.querySelectorAll('input, select'));
        const sanitize = () => {
          const lines = (tas[0].value || '').split(/\r?\n/).filter(Boolean);
          const out = lines.map((name, idx) => {
            let s = name.trim().replace(/[<>:"/\\|?*\x00-\x1F]/g, '-');
            s = s.replace(/\s+/g, '-');
            if (island.querySelector('select')?.value === 'lower') s = s.toLowerCase();
            return s || `file-${idx + 1}`;
          });
          if (tas[1]) tas[1].value = out.join('\n');
          else renderIslandResults('Sanitized Filenames', out[0] || 'Ready', out.slice(0, 4).map((v, i) => [`File ${i + 1}`, v]));
        };
        tas[0].addEventListener('input', sanitize);
        inps.forEach(el => { el.addEventListener('input', sanitize); el.addEventListener('change', sanitize); });
        sanitize();
        return;
      }
      if (path.includes('subtitle-editor')) {
        const fileInp = island.querySelector('input[type="file"]');
        const openBtn = Array.from(island.querySelectorAll('button')).find(b => /open/i.test(b.textContent || ''));
        const srtBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'SRT');
        const vttBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'VTT');
        const shiftInp = island.querySelector('input[type="number"]');
        const minus1Btn = Array.from(island.querySelectorAll('button')).find(b => /-1s/i.test(b.textContent || ''));
        const plus1Btn = Array.from(island.querySelectorAll('button')).find(b => /\+1s/i.test(b.textContent || ''));

        const panes = island.querySelectorAll('.grid > div');
        const inPane = panes[0];
        const outPane = panes[1];
        const inBox = inPane?.querySelector('.min-h-0') || inPane;
        const outBox = outPane?.querySelector('.min-h-0') || outPane;

        let inTa = inBox?.querySelector('textarea');
        if (!inTa && inBox) {
          inBox.innerHTML = '';
          inTa = document.createElement('textarea');
          inTa.className = 'w-full h-full min-h-[420px] p-4 bg-[var(--bg)] font-mono text-xs text-[var(--ink)] resize-none border-0 outline-none';
          inTa.placeholder = 'Paste SRT or VTT subtitles here, or click Open file above...';
          inTa.value = `1\n00:00:01,000 --> 00:00:04,500\nWelcome to Hivly — 100% private in-browser tools.\n\n2\n00:00:05,000 --> 00:00:08,200\nEasily shift subtitle timing and convert formats.`;
          inBox.appendChild(inTa);
        }

        let outTa = outBox?.querySelector('textarea');
        if (!outTa && outBox) {
          outBox.innerHTML = '';
          outTa = document.createElement('textarea');
          outTa.className = 'w-full h-full min-h-[420px] p-4 bg-[var(--bg)] font-mono text-xs text-[var(--ink)] resize-none border-0 outline-none';
          outTa.readOnly = true;
          outBox.appendChild(outTa);
        }

        const copyBtn = Array.from(island.querySelectorAll('button')).find(b => /copy/i.test(b.textContent || ''));
        const dlBtn = Array.from(island.querySelectorAll('button')).find(b => /download/i.test(b.textContent || ''));

        let targetFmt = 'srt';

        const shiftTs = (ts, deltaSec) => {
          const m = ts.match(/(\d+):(\d+):(\d+)[,.](\d+)/);
          if (!m) return ts;
          const ms = Math.max(0, (+m[1] * 3600 + +m[2] * 60 + +m[3]) * 1000 + +m[4] + Math.round(deltaSec * 1000));
          const hh = String(Math.floor(ms / 3600000)).padStart(2, '0');
          const mm = String(Math.floor((ms % 3600000) / 60000)).padStart(2, '0');
          const ss = String(Math.floor((ms % 60000) / 1000)).padStart(2, '0');
          const mmm = String(ms % 1000).padStart(3, '0');
          const sep = targetFmt === 'vtt' ? '.' : ',';
          return `${hh}:${mm}:${ss}${sep}${mmm}`;
        };

        const updSub = () => {
          const sec = parseFloat(shiftInp?.value) || 0;
          let raw = inTa?.value || '';
          if (!raw.trim()) {
            if (outTa) outTa.value = '';
            if (copyBtn) copyBtn.disabled = true;
            if (dlBtn) dlBtn.disabled = true;
            return;
          }

          let shifted = raw.replace(/\d{2}:\d{2}:\d{2}[,.]\d{3}/g, m => shiftTs(m, sec));

          if (targetFmt === 'vtt') {
            shifted = shifted.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
            if (!shifted.startsWith('WEBVTT')) {
              shifted = 'WEBVTT\n\n' + shifted.replace(/^\s*WEBVTT\s*\n*/i, '');
            }
          } else {
            shifted = shifted.replace(/(\d{2}:\d{2}:\d{2})\.(\d{3})/g, '$1,$2');
            shifted = shifted.replace(/^\s*WEBVTT\s*\n*/i, '').trim();
          }

          if (outTa) outTa.value = shifted;
          if (copyBtn) copyBtn.disabled = false;
          if (dlBtn) dlBtn.disabled = false;
        };

        if (srtBtn) {
          srtBtn.onclick = () => {
            targetFmt = 'srt';
            srtBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
            if (vttBtn) vttBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
            updSub();
          };
        }
        if (vttBtn) {
          vttBtn.onclick = () => {
            targetFmt = 'vtt';
            vttBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
            if (srtBtn) srtBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
            updSub();
          };
        }

        if (minus1Btn) {
          minus1Btn.onclick = () => {
            if (shiftInp) { shiftInp.value = (parseFloat(shiftInp.value || '0') - 1).toFixed(1); updSub(); }
          };
        }
        if (plus1Btn) {
          plus1Btn.onclick = () => {
            if (shiftInp) { shiftInp.value = (parseFloat(shiftInp.value || '0') + 1).toFixed(1); updSub(); }
          };
        }

        if (openBtn && fileInp) {
          openBtn.onclick = () => fileInp.click();
          fileInp.onchange = () => {
            const f = fileInp.files?.[0];
            if (f) {
              const r = new FileReader();
              r.onload = () => {
                if (inTa) inTa.value = String(r.result || '');
                if (f.name.endsWith('.vtt') && vttBtn) vttBtn.click();
                else updSub();
              };
              r.readAsText(f);
            }
          };
        }

        if (copyBtn) {
          copyBtn.onclick = () => {
            if (outTa?.value) copyText(outTa.value, copyBtn);
          };
        }

        if (dlBtn) {
          dlBtn.onclick = () => {
            if (outTa?.value) {
              downloadFile(outTa.value, `subtitles.${targetFmt}`, targetFmt === 'vtt' ? 'text/vtt' : 'text/plain;charset=utf-8');
            }
          };
        }

        if (shiftInp) shiftInp.addEventListener('input', updSub);
        if (inTa) inTa.addEventListener('input', updSub);
        updSub();
        return;
      }
      if (path.includes('dummy-file-generator')) {
        const numInp = island.querySelector('input[type="number"], input');
        const sel = island.querySelector('select');
        const updDummy = () => {
          const sz = Math.max(1, parseFloat(numInp?.value) || 10);
          const u = (sel?.value || 'KB').toUpperCase();
          const bytes = sz * (u === 'GB' ? 1073741824 : (u === 'MB' ? 1048576 : 1024));
          renderIslandResults('Target Test File', `${sz} ${u} (${bytes.toLocaleString()} bytes)`, [
            ['Size (Bytes)', bytes.toLocaleString()], ['Transfer @ 100 Mbps', `${(bytes * 8 / 1e8).toFixed(2)} sec`]
          ]);
        };
        if (numInp) numInp.addEventListener('input', updDummy);
        if (sel) sel.addEventListener('change', updDummy);
        island.querySelectorAll('button').forEach(b => {
          if (/generate|download|create/i.test(b.textContent || '')) b.onclick = () => {
            const sz = Math.min(50 * 1048576, Math.max(1, (parseFloat(numInp?.value) || 10) * ((sel?.value || 'KB').toUpperCase() === 'MB' ? 1048576 : 1024)));
            downloadBlob(new Blob([new Uint8Array(sz)], { type: 'application/octet-stream' }), `dummy-${sz}B.bin`);
          };
        });
        updDummy();
        return;
      }
    }
  }

  registerSuite('setupFilesSuite', setupFilesSuite);
  registerSuite('setupPhase4BFiles', setupPhase4BFiles);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
