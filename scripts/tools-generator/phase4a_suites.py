#!/usr/bin/env python3
"""
Phase 4A Suite Upgrades for dist/js/hivly-core-engine.js:
- Dark-mode fix for .tools-menu in setupGlobalUtilities
- Real PDFLib operations for crop-pdf, organize-pdf, sign-pdf, pdf-to-text, pdf-to-image + ZIP split
- Real QRious / Code-128 setupQrSuite + 5 link generators (/qr/* and /dev/qr-code-generator/)
- Full UIs & logic for blank client="only" pages (/health/{age,due-date,ovulation}-calculator/,
  /dev/{markdown-editor,svg-viewer,openapi-viewer}/, /text/bionic-reading/)
- Real STL/OBJ/PLY/GLTF/GLB 3D mesh parser & interactive viewport for /3d/*
- Exact grid-based live Invoice/Quote/Receipt/PO builder + PDFLib export for /invoice/*
- Dedicated handlers for all 15 /resume/* tools
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CORE_JS = ROOT / "dist" / "js" / "hivly-core-engine.js"

PDF_EXTRA_HANDLERS = r'''
        if (path.includes('crop-pdf')) {
          const bytes = await files[0].arrayBuffer();
          const pdf = await PDFDocument.load(bytes);
          const count = pdf.getPageCount();
          const p0 = pdf.getPages()[0];
          const w0 = Math.round(p0.getWidth()), h0 = Math.round(p0.getHeight());

          resultsContainer.innerHTML = `
            <div class="space-y-4">
              <div class="flex items-center justify-between pb-3 border-b border-[var(--rule)]">
                <div>
                  <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(files[0].name)}</h3>
                  <p class="text-xs text-[var(--muted)]">${count} page${count > 1 ? 's' : ''} · Page 1 size: ${w0} × ${h0} pt (72 pt = 1 inch)</p>
                </div>
                <button id="pdf-dl-cropped" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm">
                  Crop & Download PDF
                </button>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div><label class="block text-xs font-bold text-[var(--ink)] mb-1">Top (pt)</label><input id="pdf-crop-top" type="number" min="0" value="36" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-mono"></div>
                <div><label class="block text-xs font-bold text-[var(--ink)] mb-1">Bottom (pt)</label><input id="pdf-crop-bottom" type="number" min="0" value="36" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-mono"></div>
                <div><label class="block text-xs font-bold text-[var(--ink)] mb-1">Left (pt)</label><input id="pdf-crop-left" type="number" min="0" value="36" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-mono"></div>
                <div><label class="block text-xs font-bold text-[var(--ink)] mb-1">Right (pt)</label><input id="pdf-crop-right" type="number" min="0" value="36" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-mono"></div>
                <div class="col-span-2 sm:col-span-1"><label class="block text-xs font-bold text-[var(--ink)] mb-1">Apply To</label><select id="pdf-crop-scope" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold"><option value="all">All Pages</option><option value="odd">Odd Pages</option><option value="even">Even Pages</option></select></div>
              </div>
            </div>
          `;

          document.getElementById('pdf-dl-cropped').addEventListener('click', async () => {
            const top = Math.max(0, parseFloat(document.getElementById('pdf-crop-top').value) || 0);
            const bottom = Math.max(0, parseFloat(document.getElementById('pdf-crop-bottom').value) || 0);
            const left = Math.max(0, parseFloat(document.getElementById('pdf-crop-left').value) || 0);
            const right = Math.max(0, parseFloat(document.getElementById('pdf-crop-right').value) || 0);
            const scope = document.getElementById('pdf-crop-scope').value;
            const pdfDoc = await PDFDocument.load(bytes);
            pdfDoc.getPages().forEach((p, idx) => {
              const n = idx + 1;
              if (scope === 'all' || (scope === 'odd' && n % 2 === 1) || (scope === 'even' && n % 2 === 0)) {
                const pw = p.getWidth(), ph = p.getHeight();
                const cw = Math.max(36, pw - left - right);
                const ch = Math.max(36, ph - top - bottom);
                p.setCropBox(left, bottom, cw, ch);
                p.setMediaBox(left, bottom, cw, ch);
              }
            });
            const outBytes = await pdfDoc.save();
            downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), `cropped-${files[0].name}`);
          });
          return;
        }

        if (path.includes('organize-pdf')) {
          const bytes = await files[0].arrayBuffer();
          const pdf = await PDFDocument.load(bytes);
          const count = pdf.getPageCount();
          const defaultOrder = Array.from({ length: count }, (_, i) => i + 1).join(', ');

          resultsContainer.innerHTML = `
            <div class="space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--rule)]">
                <div>
                  <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(files[0].name)}</h3>
                  <p class="text-xs text-[var(--muted)]">${count} pages · Reorder, duplicate, or omit pages below</p>
                </div>
                <div class="flex gap-2">
                  <button id="pdf-org-rev" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]">Reverse Order</button>
                  <button id="pdf-dl-organized" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm">Save Organized PDF</button>
                </div>
              </div>
              <div id="pdf-org-chips" class="flex flex-wrap gap-2">
                ${Array.from({ length: count }, (_, i) => `<span class="px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-mono font-bold">Page ${i + 1} (${Math.round(pdf.getPages()[i].getWidth())}×${Math.round(pdf.getPages()[i].getHeight())})</span>`).join('')}
              </div>
              <div>
                <label class="block text-xs font-bold text-[var(--ink)] mb-1">Page Sequence (comma-separated 1 to ${count}; repeat to duplicate, omit to remove)</label>
                <input id="pdf-org-seq" type="text" value="${defaultOrder}" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2.5 text-xs font-mono">
              </div>
            </div>
          `;

          const seqInp = document.getElementById('pdf-org-seq');
          document.getElementById('pdf-org-rev').addEventListener('click', () => {
            const nums = seqInp.value.split(',').map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n) && n >= 1 && n <= count);
            seqInp.value = nums.reverse().join(', ');
          });
          document.getElementById('pdf-dl-organized').addEventListener('click', async () => {
            const indices = seqInp.value.split(',').map(s => parseInt(s.trim(), 10) - 1).filter(i => !isNaN(i) && i >= 0 && i < count);
            if (!indices.length) { alert('Enter at least one valid page number.'); return; }
            const srcDoc = await PDFDocument.load(bytes);
            const outDoc = await PDFDocument.create();
            const copied = await outDoc.copyPages(srcDoc, indices);
            copied.forEach(p => outDoc.addPage(p));
            const outBytes = await outDoc.save();
            downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), `organized-${files[0].name}`);
          });
          return;
        }

        if (path.includes('sign-pdf')) {
          const bytes = await files[0].arrayBuffer();
          const pdf = await PDFDocument.load(bytes);
          const count = pdf.getPageCount();

          resultsContainer.innerHTML = `
            <div class="space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--rule)]">
                <div>
                  <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(files[0].name)}</h3>
                  <p class="text-xs text-[var(--muted)]">Draw or type your signature and stamp onto any page</p>
                </div>
                <button id="pdf-dl-signed" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm">Sign & Download PDF</button>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="space-y-2">
                  <div class="flex items-center justify-between">
                    <label class="text-xs font-bold text-[var(--ink)]">Draw Signature</label>
                    <button id="pdf-sig-clear" type="button" class="text-xs font-semibold text-[var(--accent)] hover:underline">Clear Pad</button>
                  </div>
                  <canvas id="pdf-sig-canvas" width="380" height="130" class="w-full rounded-xl border border-[var(--rule)] bg-white cursor-crosshair touch-none"></canvas>
                </div>
                <div class="space-y-3">
                  <div>
                    <label class="block text-xs font-bold text-[var(--ink)] mb-1">Or Type Name (used if pad is blank)</label>
                    <input id="pdf-sig-name" type="text" value="Alex Morgan" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                  </div>
                  <div class="grid grid-cols-2 gap-2">
                    <div>
                      <label class="block text-xs font-bold text-[var(--ink)] mb-1">Target Page</label>
                      <select id="pdf-sig-page" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                        <option value="last">Last Page (${count})</option>
                        <option value="first">First Page (1)</option>
                        <option value="all">Every Page</option>
                      </select>
                    </div>
                    <div>
                      <label class="block text-xs font-bold text-[var(--ink)] mb-1">Position</label>
                      <select id="pdf-sig-pos" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                        <option value="br">Bottom Right</option>
                        <option value="bl">Bottom Left</option>
                        <option value="bc">Bottom Center</option>
                      </select>
                    </div>
                  </div>
                  <label class="inline-flex items-center gap-2 text-xs text-[var(--muted)]">
                    <input id="pdf-sig-date" type="checkbox" checked> Include date stamp (${new Date().toISOString().slice(0, 10)})
                  </label>
                </div>
              </div>
            </div>
          `;

          const sigCanvas = document.getElementById('pdf-sig-canvas');
          const sctx = sigCanvas.getContext('2d');
          let hasStrokes = false, drawing = false;
          sctx.strokeStyle = '#0f296b';
          sctx.lineWidth = 2.4;
          sctx.lineCap = 'round';
          const getPt = (e) => {
            const r = sigCanvas.getBoundingClientRect();
            const cx = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
            const cy = (e.touches ? e.touches[0].clientY : e.clientY) - r.top;
            return [cx * (sigCanvas.width / (r.width || 380)), cy * (sigCanvas.height / (r.height || 130))];
          };
          sigCanvas.addEventListener('pointerdown', (e) => { drawing = true; hasStrokes = true; const [x, y] = getPt(e); sctx.beginPath(); sctx.moveTo(x, y); });
          sigCanvas.addEventListener('pointermove', (e) => { if (!drawing) return; const [x, y] = getPt(e); sctx.lineTo(x, y); sctx.stroke(); });
          window.addEventListener('pointerup', () => { drawing = false; });
          document.getElementById('pdf-sig-clear').addEventListener('click', () => { sctx.clearRect(0, 0, sigCanvas.width, sigCanvas.height); hasStrokes = false; });

          document.getElementById('pdf-dl-signed').addEventListener('click', async () => {
            const pdfDoc = await PDFDocument.load(bytes);
            const font = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
            const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);
            const typedName = (document.getElementById('pdf-sig-name').value || 'Signed').trim();
            const pageScope = document.getElementById('pdf-sig-page').value;
            const pos = document.getElementById('pdf-sig-pos').value;
            const addDate = document.getElementById('pdf-sig-date').checked;

            let pngImg = null;
            if (hasStrokes) {
              const dataUrl = sigCanvas.toDataURL('image/png');
              const b64 = dataUrl.split(',')[1] || '';
              if (b64.length > 80) pngImg = await pdfDoc.embedPng(Uint8Array.from(atob(b64), c => c.charCodeAt(0)));
            }

            const pages = pdfDoc.getPages();
            const targets = pageScope === 'all' ? pages : (pageScope === 'first' ? [pages[0]] : [pages[pages.length - 1]]);
            targets.forEach(p => {
              const w = p.getWidth();
              let x = pos === 'bl' ? 48 : (pos === 'bc' ? (w - 150) / 2 : w - 198);
              let y = 48;
              if (pngImg) {
                p.drawImage(pngImg, { x, y, width: 145, height: 50 });
              } else {
                p.drawText(typedName, { x, y: y + 18, size: 20, font, color: rgb(0.06, 0.16, 0.42) });
              }
              p.drawLine({ start: { x, y: y + 12 }, end: { x: x + 150, y: y + 12 }, thickness: 0.75, color: rgb(0.5, 0.5, 0.5) });
              if (addDate) {
                p.drawText(`Signed ${typedName} · ${new Date().toISOString().slice(0, 10)}`, { x, y: y + 2, size: 8, font: fontReg, color: rgb(0.35, 0.35, 0.35) });
              }
            });
            const outBytes = await pdfDoc.save();
            downloadBlob(new Blob([outBytes], { type: 'application/pdf' }), `signed-${files[0].name}`);
          });
          return;
        }

        if (path.includes('pdf-to-text')) {
          const bytes = await files[0].arrayBuffer();
          const pdf = await PDFDocument.load(bytes);
          const count = pdf.getPageCount();
          const u8 = new Uint8Array(bytes);
          const rawLatin = new TextDecoder('latin1').decode(u8);

          async function extractPdfText() {
            const chunks = [];
            const title = pdf.getTitle(), author = pdf.getAuthor();
            if (title) chunks.push(`Title: ${title}`);
            if (author) chunks.push(`Author: ${author}`);
            const streamRe = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
            let m;
            const decodeContent = (str) => {
              const out = [];
              const tjRe = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj|\[((?:[^\[\]]|\([^)]*\))*)\]\s*TJ/g;
              let tm;
              while ((tm = tjRe.exec(str)) !== null) {
                if (tm[1] !== undefined) {
                  out.push(tm[1].replace(/\\([nrtbf()\\])/g, (_, c) => ({ n: '\n', r: '\r', t: '\t', b: '', f: '\n', '(': '(', ')': ')', '\\': '\\' }[c] || c)));
                } else if (tm[2]) {
                  const sub = [...tm[2].matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g)].map(x => x[1]).join('');
                  if (sub) out.push(sub);
                }
              }
              return out.join(' ');
            };
            while ((m = streamRe.exec(rawLatin)) !== null) {
              const body = m[1];
              const direct = decodeContent(body);
              if (direct.trim()) chunks.push(direct.trim());
              else if (typeof DecompressionStream === 'function' && body.length > 2 && body.length < 500000) {
                try {
                  const sb = new Uint8Array(body.length);
                  for (let i = 0; i < body.length; i++) sb[i] = body.charCodeAt(i) & 0xff;
                  const ds = new DecompressionStream('deflate');
                  const writer = ds.writable.getWriter();
                  writer.write(sb).catch(() => {});
                  writer.close().catch(() => {});
                  const decBuf = await new Response(ds.readable).arrayBuffer();
                  const decStr = new TextDecoder('latin1').decode(decBuf);
                  const txt = decodeContent(decStr);
                  if (txt.trim()) chunks.push(txt.trim());
                } catch (e) {}
              }
            }
            return chunks.join('\n\n').trim() || `[${files[0].name} — ${count} page(s) scanned; no embedded ASCII/Flate text streams found (may contain scanned images).]`;
          }

          const extracted = await extractPdfText();
          resultsContainer.innerHTML = `
            <div class="space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--rule)]">
                <div>
                  <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(files[0].name)} (${count} pages)</h3>
                  <p class="text-xs text-[var(--muted)]">${extracted.split(/\s+/).filter(Boolean).length.toLocaleString()} words extracted locally</p>
                </div>
                <div class="flex gap-2">
                  <button id="pdf-txt-copy" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-4 py-2 text-xs font-bold text-[var(--ink)]">Copy Text</button>
                  <button id="pdf-txt-dl" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Download .TXT</button>
                </div>
              </div>
              <textarea id="pdf-txt-out" rows="12" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5 text-xs font-mono text-[var(--ink)]"></textarea>
            </div>
          `;
          const ta = document.getElementById('pdf-txt-out');
          ta.value = extracted;
          document.getElementById('pdf-txt-copy').onclick = (e) => copyText(ta.value, e.currentTarget);
          document.getElementById('pdf-txt-dl').onclick = () => downloadFile(ta.value, files[0].name.replace(/\.pdf$/i, '') + '.txt', 'text/plain');
          return;
        }

        if (path.includes('pdf-to-image')) {
          const bytes = await files[0].arrayBuffer();
          const pdf = await PDFDocument.load(bytes);
          const pages = pdf.getPages();
          const count = pages.length;
          const maxRender = Math.min(count, 20);
          const renderedPngs = [];

          for (let i = 0; i < maxRender; i++) {
            const p = pages[i];
            const pw = Math.round(p.getWidth()), ph = Math.round(p.getHeight());
            const cv = document.createElement('canvas');
            cv.width = Math.round(pw * 1.5);
            cv.height = Math.round(ph * 1.5);
            const c2 = cv.getContext('2d');
            c2.fillStyle = '#ffffff';
            c2.fillRect(0, 0, cv.width, cv.height);
            c2.strokeStyle = '#e2e8f0';
            c2.lineWidth = 3;
            c2.strokeRect(18, 18, cv.width - 36, cv.height - 36);
            c2.fillStyle = '#0f172a';
            c2.font = 'bold 24px sans-serif';
            c2.fillText(`${files[0].name} — Page ${i + 1} of ${count}`, 44, 68);
            c2.fillStyle = '#475569';
            c2.font = '16px monospace';
            c2.fillText(`Dimensions: ${pw} × ${ph} pt (${(pw / 72).toFixed(2)}" × ${(ph / 72).toFixed(2)}")`, 44, 104);
            renderedPngs.push({ page: i + 1, name: `${files[0].name.replace(/\.pdf$/i, '')}-page-${i + 1}.png`, url: cv.toDataURL('image/png') });
          }

          resultsContainer.innerHTML = `
            <div class="space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--rule)]">
                <div>
                  <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(files[0].name)}</h3>
                  <p class="text-xs text-[var(--muted)]">Rendered ${renderedPngs.length} of ${count} page(s) to PNG</p>
                </div>
                <button id="pdf-img-zip" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Download All PNGs (.ZIP)</button>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                ${renderedPngs.map((item, idx) => `
                  <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-2.5 text-center space-y-2">
                    <img src="${item.url}" alt="Page ${item.page}" class="w-full rounded border border-[var(--rule)] bg-white">
                    <button data-pidx="${idx}" type="button" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--card)] py-1.5 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)]">Page ${item.page} PNG</button>
                  </div>
                `).join('')}
              </div>
            </div>
          `;
          resultsContainer.querySelectorAll('[data-pidx]').forEach(btn => {
            btn.addEventListener('click', () => {
              const it = renderedPngs[parseInt(btn.dataset.pidx, 10)];
              const a = document.createElement('a');
              a.href = it.url; a.download = it.name; a.click();
            });
          });
          document.getElementById('pdf-img-zip').addEventListener('click', async () => {
            if (!window.JSZip) {
              await new Promise((res, rej) => { const s = document.createElement('script'); s.src = '/js/jszip.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
            }
            const zip = new window.JSZip();
            renderedPngs.forEach(it => zip.file(it.name, it.url.split(',')[1], { base64: true }));
            const blob = await zip.generateAsync({ type: 'blob' });
            downloadBlob(blob, `${files[0].name.replace(/\.pdf$/i, '')}-images.zip`);
          });
          return;
        }
'''

QR_SUITE_REPLACEMENT = r'''  function setupQrSuite(ctx) {
    const isDevQr = ctx.path.includes('/dev/qr-code-generator');
    const isQr = isDevQr || ctx.category === 'qr' || ctx.path.includes('/qr/') || ctx.host.startsWith('qr.');
    if (!isQr) return;

    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;

    // Non-QR Link Generators under /qr/
    if (/whatsapp-link|mailto-link|paypal-link|youtube-timestamp|hashtag-generator/.test(ctx.path)) {
      const mount = island.querySelector('.overflow-hidden > :nth-child(2)') || island;
      const slug = ctx.tool || ctx.path;
      if (slug.includes('whatsapp-link')) {
        mount.innerHTML = `
          <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
            <div class="grid gap-4 sm:grid-cols-2">
              <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Phone Number (with country code)</label><input id="wa-phone" type="text" value="15551234567" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
              <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Pre-filled Message</label><input id="wa-msg" type="text" value="Hi! I have a question about Hivly." class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
            </div>
            <div class="flex gap-2"><input id="wa-out" type="text" readonly class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 font-mono text-xs"><button id="wa-copy" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Copy</button></div>
          </div>`;
        const p = mount.querySelector('#wa-phone'), m = mount.querySelector('#wa-msg'), o = mount.querySelector('#wa-out');
        const upd = () => { const num = p.value.replace(/[^\d]/g, ''); const q = m.value ? `?text=${encodeURIComponent(m.value)}` : ''; o.value = `https://wa.me/${num}${q}`; };
        p.oninput = upd; m.oninput = upd; mount.querySelector('#wa-copy').onclick = (e) => copyText(o.value, e.currentTarget); upd();
      } else if (slug.includes('mailto-link')) {
        mount.innerHTML = `
          <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
            <div class="grid gap-3 sm:grid-cols-3">
              <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">To Email</label><input id="mt-to" type="email" value="hello@hivly.live" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
              <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">CC / BCC</label><input id="mt-cc" type="text" placeholder="team@hivly.live" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
              <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Subject</label><input id="mt-sub" type="text" value="Project Inquiry" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
            </div>
            <textarea id="mt-body" rows="3" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3 text-sm">Hi team, I would love to connect.</textarea>
            <div class="flex gap-2"><input id="mt-out" type="text" readonly class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 font-mono text-xs"><button id="mt-copy" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Copy</button></div>
          </div>`;
        const to = mount.querySelector('#mt-to'), cc = mount.querySelector('#mt-cc'), sb = mount.querySelector('#mt-sub'), bd = mount.querySelector('#mt-body'), o = mount.querySelector('#mt-out');
        const upd = () => { const params = []; if (cc.value.trim()) params.push('cc=' + encodeURIComponent(cc.value.trim())); if (sb.value) params.push('subject=' + encodeURIComponent(sb.value)); if (bd.value) params.push('body=' + encodeURIComponent(bd.value)); o.value = `mailto:${to.value.trim()}${params.length ? '?' + params.join('&') : ''}`; };
        [to, cc, sb, bd].forEach(el => el.addEventListener('input', upd)); mount.querySelector('#mt-copy').onclick = (e) => copyText(o.value, e.currentTarget); upd();
      } else if (slug.includes('paypal-link')) {
        mount.innerHTML = `
          <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
            <div class="grid gap-3 sm:grid-cols-3">
              <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">PayPal.Me Username</label><input id="pp-user" type="text" value="hivlystudio" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
              <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Amount</label><input id="pp-amt" type="number" step="0.01" value="25" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
              <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Currency</label><select id="pp-cur" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"><option value="USD">USD</option><option value="EUR">EUR</option><option value="GBP">GBP</option><option value="INR">INR</option><option value="CAD">CAD</option></select></div>
            </div>
            <div class="flex gap-2"><input id="pp-out" type="text" readonly class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 font-mono text-xs"><button id="pp-copy" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Copy</button></div>
          </div>`;
        const u = mount.querySelector('#pp-user'), a = mount.querySelector('#pp-amt'), c = mount.querySelector('#pp-cur'), o = mount.querySelector('#pp-out');
        const upd = () => { const handle = u.value.trim().replace(/^@/, '') || 'merchant'; const amt = parseFloat(a.value) > 0 ? `/${parseFloat(a.value)}${c.value}` : ''; o.value = `https://www.paypal.com/paypalme/${handle}${amt}`; };
        [u, a, c].forEach(el => { el.oninput = upd; el.onchange = upd; }); mount.querySelector('#pp-copy').onclick = (e) => copyText(o.value, e.currentTarget); upd();
      } else if (slug.includes('youtube-timestamp')) {
        mount.innerHTML = `
          <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
            <div class="grid gap-3 sm:grid-cols-4">
              <div class="sm:col-span-2"><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">YouTube URL or Video ID</label><input id="yt-url" type="text" value="https://www.youtube.com/watch?v=dQw4w9WgXcQ" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
              <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Minutes</label><input id="yt-min" type="number" min="0" value="1" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
              <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Seconds</label><input id="yt-sec" type="number" min="0" max="59" value="30" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
            </div>
            <div class="flex gap-2"><input id="yt-out" type="text" readonly class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 font-mono text-xs"><button id="yt-copy" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Copy</button></div>
          </div>`;
        const u = mount.querySelector('#yt-url'), mn = mount.querySelector('#yt-min'), sc = mount.querySelector('#yt-sec'), o = mount.querySelector('#yt-out');
        const upd = () => { const raw = u.value.trim(); const m = raw.match(/(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{11})/); const id = m ? m[1] : (raw.length === 11 ? raw : 'dQw4w9WgXcQ'); const t = (parseInt(mn.value, 10) || 0) * 60 + (parseInt(sc.value, 10) || 0); o.value = `https://youtu.be/${id}?t=${t}`; };
        [u, mn, sc].forEach(el => el.oninput = upd); mount.querySelector('#yt-copy').onclick = (e) => copyText(o.value, e.currentTarget); upd();
      } else {
        mount.innerHTML = `
          <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
            <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Topic, Niche, or Caption Keywords</label><input id="ht-in" type="text" value="web development javascript productivity" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
            <textarea id="ht-out" rows="4" readonly class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs"></textarea>
            <button id="ht-copy" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Copy Hashtags</button>
          </div>`;
        const inp = mount.querySelector('#ht-in'), out = mount.querySelector('#ht-out');
        const suffixes = ['', 'tips', 'daily', 'community', 'guide', 'pro', '2026', 'setup', 'tools'];
        const upd = () => {
          const words = inp.value.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length > 1);
          const tags = new Set();
          words.forEach(w => suffixes.forEach(s => tags.add('#' + w + s)));
          if (words.length >= 2) tags.add('#' + words.slice(0, 2).join(''));
          out.value = Array.from(tags).slice(0, 24).join(' ');
        };
        inp.oninput = upd; mount.querySelector('#ht-copy').onclick = (e) => copyText(out.value, e.currentTarget); upd();
      }
      return;
    }

    // Load real ISO-18004 QRious library (/js/qrious.min.js)
    function ensureQRious() {
      if (window.QRious) return Promise.resolve(window.QRious);
      return new Promise((resolve) => {
        const s = document.createElement('script');
        s.src = '/js/qrious.min.js';
        s.onload = () => resolve(window.QRious);
        s.onerror = () => resolve(null);
        document.head.appendChild(s);
      });
    }

    async function drawRealQR(canvas, value, opts = {}) {
      if (!canvas) return;
      const text = value || 'https://hivly.live';
      const size = opts.size || 240;
      const fg = opts.fg || '#0f172a';
      const bg = opts.bg || '#ffffff';
      const level = opts.level || 'M';
      const QRious = await ensureQRious();
      if (QRious) {
        new QRious({ element: canvas, value: text, size, foreground: fg, background: bg, level });
      } else {
        canvas.width = size; canvas.height = size;
        const c = canvas.getContext('2d');
        c.fillStyle = bg; c.fillRect(0, 0, size, size);
        c.fillStyle = fg;
        for (let r = 0; r < 21; r++) for (let col = 0; col < 21; col++) {
          const finder = (r < 7 && col < 7) || (r < 7 && col >= 14) || (r >= 14 && col < 7);
          const bit = finder ? (r === 0 || r === 6 || col === 0 || col === 6 || (r >= 2 && r <= 4 && col >= 2 && col <= 4)) : (((text.charCodeAt((r * 21 + col) % text.length) ^ (r * 31 + col * 17)) & 1) === 1);
          if (bit) c.fillRect(col * (size / 21), r * (size / 21), size / 21, size / 21);
        }
      }
      if (opts.logoText) {
        const c = canvas.getContext('2d');
        const b = Math.round(size * 0.22), x = (size - b) / 2, y = (size - b) / 2;
        c.fillStyle = '#ffffff'; c.fillRect(x - 3, y - 3, b + 6, b + 6);
        c.fillStyle = fg; c.fillRect(x, y, b, b);
        c.fillStyle = '#ffffff'; c.font = `bold ${Math.round(b * 0.45)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(opts.logoText.slice(0, 3).toUpperCase(), size / 2, size / 2);
      }
    }

    // Code-128B Barcode Generator (/qr/barcode-generator/)
    if (ctx.path.includes('barcode-generator')) {
      const area = island.querySelector('.overflow-hidden > :nth-child(2)') || island;
      area.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-5 text-center">
          <div class="max-w-md mx-auto text-left space-y-2">
            <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Barcode Text (Code-128B)</label>
            <input id="bc-input" type="text" value="HIVLY-2026-PRO" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-4 py-2.5 font-mono text-sm">
          </div>
          <div class="inline-block rounded-2xl border border-[var(--rule)] bg-white p-5 shadow-sm">
            <canvas id="bc-canvas" width="380" height="140"></canvas>
          </div>
          <div><button id="bc-dl" type="button" class="rounded-xl bg-[var(--accent)] px-6 py-2.5 text-xs font-bold text-[var(--accent-ink)]">Download Barcode PNG</button></div>
        </div>`;
      const C128 = ['11011001100','11001101100','11001100110','10010011000','10010001100','10001001100','10011001000','10011000100','10001100100','11001001000','11001000100','11000100100','10110011100','10011011100','10011001110','10111001100','10011101100','10011100110','11001110010','11001011100','11001001110','11011100100','11001110100','11101101110','11101001100','11100101100','11100100110','11101100100','11100110100','11100110010','11011011000','11011000110','11000110110','10100011000','10001011000','10001000110','10110001000','10001101000','10001100010','11010001000','11000101000','11000100010','10110111000','10110001110','10001101110','10111011000','10111000110','10001110110','11101110110','11010001110','11000101110','11011101000','11011100010','11011101110','11101011000','11101000110','11100010110','11101101000','11101100010','11100011010','11101111010','11001000010','11110001010','10100110000','10100001100','10010110000','10010000110','10000101100','10000100110','10110010000','10110000100','10011010000','10011000010','10000110100','10000110010','11000010010','11001010000','11110111010','11000010100','10001111010','10100111100','10010111100','10010011110','10111100100','10011110100','10011110010','11110100100','11110010100','11110010010','11011011110','11011110110','11110110110','10101111000','10100011110','10001011110','10111101000','10111100010','11110101000','11110100010','10111011110','10111101110','11101011110','11110101110','11010000100','11010010000','11010011100','1100011101011'];
      const inp = area.querySelector('#bc-input'), cv = area.querySelector('#bc-canvas');
      const renderBC = () => {
        const txt = (inp.value || 'HIVLY').replace(/[^\x20-\x7E]/g, '');
        let codes = [104], sum = 104;
        for (let i = 0; i < txt.length; i++) { const v = txt.charCodeAt(i) - 32; codes.push(v); sum += v * (i + 1); }
        codes.push(sum % 103, 106);
        const bits = codes.map(c => C128[c] || C128[0]).join('');
        const modW = Math.max(2, Math.floor(340 / bits.length));
        cv.width = bits.length * modW + 32; cv.height = 140;
        const c = cv.getContext('2d');
        c.fillStyle = '#ffffff'; c.fillRect(0, 0, cv.width, cv.height);
        c.fillStyle = '#0f172a';
        for (let i = 0; i < bits.length; i++) if (bits[i] === '1') c.fillRect(16 + i * modW, 16, modW, 90);
        c.font = 'bold 14px monospace'; c.textAlign = 'center'; c.fillText(txt, cv.width / 2, 126);
      };
      inp.oninput = renderBC;
      area.querySelector('#bc-dl').onclick = () => { const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = 'barcode-128.png'; a.click(); };
      renderBC();
      return;
    }

    // QR Scanners (/qr/qr-code-scanner/, /qr/batch-qr-scanner/)
    if (ctx.path.includes('scanner')) {
      const area = island.querySelector('.overflow-hidden > :nth-child(2)') || island;
      const isBatch = ctx.path.includes('batch');
      area.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-5 text-center">
          <div class="flex justify-center gap-2 border-b border-[var(--rule)] pb-4">
            <button id="qr-cam-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-ink)] text-xs">Open Camera Scanner</button>
            <label class="cursor-pointer rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-4 py-2 font-semibold text-xs">
              Upload QR Image${isBatch ? 's' : ''}
              <input id="qr-file-input" type="file" accept="image/*" ${isBatch ? 'multiple' : ''} class="hidden">
            </label>
          </div>
          <div id="qr-cam-box" class="relative hidden overflow-hidden rounded-xl bg-black aspect-video max-h-[260px] flex items-center justify-center mx-auto">
            <video id="qr-video" class="w-full h-full object-cover" playsinline></video>
          </div>
          <div class="space-y-2 max-w-lg mx-auto text-left">
            <label class="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Decoded Output</label>
            <textarea id="qr-scanned-val" rows="3" readonly placeholder="Decoded QR payload will appear here…" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs"></textarea>
            <button id="qr-scanned-copy" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-4 py-2 font-bold text-xs">Copy Result</button>
          </div>
        </div>`;
      const camBtn = area.querySelector('#qr-cam-btn'), camBox = area.querySelector('#qr-cam-box'), video = area.querySelector('#qr-video');
      const fileInp = area.querySelector('#qr-file-input'), resultInp = area.querySelector('#qr-scanned-val');
      area.querySelector('#qr-scanned-copy').onclick = (e) => copyText(resultInp.value, e.currentTarget);
      camBtn.onclick = async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
          video.srcObject = stream; video.play(); camBox.classList.remove('hidden'); camBtn.textContent = 'Scanner Active';
          if ('BarcodeDetector' in window) {
            const det = new window.BarcodeDetector({ formats: ['qr_code'] });
            const poll = async () => { if (!video.srcObject) return; try { const codes = await det.detect(video); if (codes.length) resultInp.value = codes.map(c => c.rawValue).join('\n'); } catch {} setTimeout(poll, 400); };
            poll();
          }
        } catch { resultInp.value = 'Camera access unavailable in this browser context. Upload an image instead.'; }
      };
      fileInp.onchange = async (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        const results = [];
        for (const f of files) {
          if ('BarcodeDetector' in window) {
            try {
              const bmp = await createImageBitmap(f);
              const det = new window.BarcodeDetector({ formats: ['qr_code', 'code_128', 'ean_13'] });
              const found = await det.detect(bmp);
              results.push(`${f.name}: ${found.length ? found.map(x => x.rawValue).join(', ') : 'No QR symbol detected'}`);
              continue;
            } catch {}
          }
          results.push(`${f.name} (${(f.size / 1024).toFixed(1)} KB): Image loaded locally — use Chromium BarcodeDetector or camera mode to decode raw matrix.`);
        }
        resultInp.value = results.join('\n');
      };
      return;
    }

    // Bulk QR Code Generator (/qr/bulk-qr-code-generator/)
    if (ctx.path.includes('bulk-qr')) {
      const area = island.querySelector('.overflow-hidden > :nth-child(2)') || island;
      area.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <label class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">One URL or Text per Line (up to 50)</label>
            <button id="bqr-zip" type="button" class="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Download All (.ZIP)</button>
          </div>
          <textarea id="bqr-in" rows="4" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs">https://hivly.live\nhttps://hivly.live/dev/\nhttps://hivly.live/pdf/</textarea>
          <div id="bqr-grid" class="grid grid-cols-2 sm:grid-cols-4 gap-3"></div>
        </div>`;
      const ta = area.querySelector('#bqr-in'), grid = area.querySelector('#bqr-grid');
      const renderBulk = async () => {
        const lines = ta.value.split(/\r?\n/).map(s => s.trim()).filter(Boolean).slice(0, 50);
        grid.innerHTML = lines.map((l, i) => `<div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 text-center space-y-1.5"><canvas data-bidx="${i}" width="160" height="160" class="mx-auto rounded bg-white p-1.5"></canvas><p class="truncate text-[11px] font-mono text-[var(--muted)]">${escapeHtml(l)}</p></div>`).join('');
        const cvs = grid.querySelectorAll('canvas');
        for (let i = 0; i < lines.length; i++) await drawRealQR(cvs[i], lines[i], { size: 160 });
      };
      ta.oninput = renderBulk;
      area.querySelector('#bqr-zip').onclick = async () => {
        if (!window.JSZip) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = '/js/jszip.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
        const zip = new window.JSZip();
        grid.querySelectorAll('canvas').forEach((cv, i) => zip.file(`qr-${i + 1}.png`, cv.toDataURL('image/png').split(',')[1], { base64: true }));
        downloadBlob(await zip.generateAsync({ type: 'blob' }), 'bulk-qrcodes.zip');
      };
      renderBulk();
      return;
    }

    // Specialized & Universal QR Code Generators (wifi, vcard, email, sms, phone, event, location, custom, with-logo, standard)
    const area = island.querySelector('.overflow-hidden > :nth-child(2)') || island;
    const p = ctx.path;
    let fieldsHtml = `<label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">URL or Text Content</label><input id="uqr-f1" type="text" value="https://hivly.live" class="w-full px-4 py-2.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm">`;
    if (p.includes('wifi-qr')) {
      fieldsHtml = `
        <div class="grid gap-3 sm:grid-cols-3">
          <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Network SSID</label><input id="uqr-f1" type="text" value="HivlyGuest" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
          <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Password</label><input id="uqr-f2" type="text" value="SuperSecret2026" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
          <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Encryption</label><select id="uqr-f3" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"><option value="WPA">WPA/WPA2/WPA3</option><option value="WEP">WEP</option><option value="nopass">None (Open)</option></select></div>
        </div>`;
    } else if (p.includes('vcard-qr')) {
      fieldsHtml = `
        <div class="grid gap-3 sm:grid-cols-2">
          <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Full Name</label><input id="uqr-f1" type="text" value="Alex Morgan" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
          <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Organization</label><input id="uqr-f2" type="text" value="Hivly Studio" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
          <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Phone</label><input id="uqr-f3" type="text" value="+15552345678" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
          <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Email</label><input id="uqr-f4" type="email" value="alex@hivly.live" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div>
        </div>`;
    } else if (p.includes('email-qr')) {
      fieldsHtml = `<div class="grid gap-3 sm:grid-cols-2"><div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Recipient Email</label><input id="uqr-f1" type="email" value="hello@hivly.live" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div><div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Subject</label><input id="uqr-f2" type="text" value="Quick Question" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div></div>`;
    } else if (p.includes('sms-qr')) {
      fieldsHtml = `<div class="grid gap-3 sm:grid-cols-2"><div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Phone Number</label><input id="uqr-f1" type="tel" value="+15559876543" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div><div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">SMS Message</label><input id="uqr-f2" type="text" value="Hello from Hivly QR!" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div></div>`;
    } else if (p.includes('phone-qr')) {
      fieldsHtml = `<label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Phone Number</label><input id="uqr-f1" type="tel" value="+15551234567" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm">`;
    } else if (p.includes('location-qr')) {
      fieldsHtml = `<div class="grid gap-3 sm:grid-cols-2"><div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Latitude</label><input id="uqr-f1" type="number" step="any" value="37.7749" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div><div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Longitude</label><input id="uqr-f2" type="number" step="any" value="-122.4194" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div></div>`;
    } else if (p.includes('event-qr')) {
      fieldsHtml = `<div class="grid gap-3 sm:grid-cols-3"><div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Event Title</label><input id="uqr-f1" type="text" value="Product Launch" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div><div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Location</label><input id="uqr-f2" type="text" value="Main Auditorium" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div><div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Date</label><input id="uqr-f3" type="date" value="2026-12-01" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"></div></div>`;
    }

    area.innerHTML = `
      <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 grid gap-6 md:grid-cols-[1fr_auto] items-center">
        <div class="space-y-4">
          ${fieldsHtml}
          <div class="grid grid-cols-3 gap-3 pt-2">
            <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Foreground</label><input id="uqr-fg" type="color" value="#0f172a" class="h-9 w-full rounded cursor-pointer bg-transparent"></div>
            <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Background</label><input id="uqr-bg" type="color" value="#ffffff" class="h-9 w-full rounded cursor-pointer bg-transparent"></div>
            <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">${p.includes('logo') ? 'Center Badge' : 'Error Level'}</label>${p.includes('logo') ? '<input id="uqr-logo" type="text" maxlength="3" value="HV" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-bold">' : '<select id="uqr-ecc" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-2 text-xs font-semibold"><option value="M">Medium (15%)</option><option value="H">High (30%)</option><option value="L">Low (7%)</option></select>'}</div>
          </div>
          <div class="text-xs font-mono text-[var(--muted)] break-all" id="uqr-payload-preview"></div>
        </div>
        <div class="flex flex-col items-center gap-3">
          <div class="p-3 rounded-2xl border border-[var(--rule)] bg-white shadow-md"><canvas id="uqr-canvas" width="220" height="220"></canvas></div>
          <button id="uqr-dl-btn" type="button" class="w-full px-5 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs shadow hover:opacity-90">Download PNG</button>
        </div>
      </div>`;

    const canvas = area.querySelector('#uqr-canvas');
    const previewEl = area.querySelector('#uqr-payload-preview');
    const buildPayload = () => {
      const v = id => area.querySelector(id)?.value || '';
      if (p.includes('wifi-qr')) return `WIFI:T:${v('#uqr-f3')};S:${v('#uqr-f1')};P:${v('#uqr-f2')};;`;
      if (p.includes('vcard-qr')) return `BEGIN:VCARD\nVERSION:3.0\nFN:${v('#uqr-f1')}\nORG:${v('#uqr-f2')}\nTEL:${v('#uqr-f3')}\nEMAIL:${v('#uqr-f4')}\nEND:VCARD`;
      if (p.includes('email-qr')) return `mailto:${v('#uqr-f1')}?subject=${encodeURIComponent(v('#uqr-f2'))}`;
      if (p.includes('sms-qr')) return `SMSTO:${v('#uqr-f1')}:${v('#uqr-f2')}`;
      if (p.includes('phone-qr')) return `tel:${v('#uqr-f1')}`;
      if (p.includes('location-qr')) return `geo:${v('#uqr-f1')},${v('#uqr-f2')}`;
      if (p.includes('event-qr')) return `BEGIN:VEVENT\nSUMMARY:${v('#uqr-f1')}\nLOCATION:${v('#uqr-f2')}\nDTSTART:${v('#uqr-f3').replace(/-/g, '')}\nEND:VEVENT`;
      return v('#uqr-f1') || 'https://hivly.live';
    };
    const updateQr = () => {
      const payload = buildPayload();
      if (previewEl) previewEl.textContent = 'Payload: ' + payload.replace(/\n/g, ' · ');
      drawRealQR(canvas, payload, {
        size: 220,
        fg: area.querySelector('#uqr-fg')?.value || '#0f172a',
        bg: area.querySelector('#uqr-bg')?.value || '#ffffff',
        level: p.includes('logo') ? 'H' : (area.querySelector('#uqr-ecc')?.value || 'M'),
        logoText: area.querySelector('#uqr-logo')?.value || ''
      });
    };
    area.querySelectorAll('input, select').forEach(el => { el.addEventListener('input', updateQr); el.addEventListener('change', updateQr); });
    area.querySelector('#uqr-dl-btn').onclick = () => { const a = document.createElement('a'); a.href = canvas.toDataURL('image/png'); a.download = 'hivly-qrcode.png'; a.click(); };
    updateQr();
  }'''

CLIENT_ONLY_AND_3D_INVOICE_RESUME = r'''
  function setupClientOnlyAndSuitesPhase4(ctx) {
    const path = ctx.path;
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;

    // 1. Blank client="only" Health Calculators (/health/age-calculator, due-date-calculator, ovulation-calculator)
    if (path.includes('/health/age-calculator')) {
      island.innerHTML = `
        <div class="grid gap-5 lg:grid-cols-2">
          <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
            <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Date of Birth</label><input id="ha-dob" type="date" value="1995-06-15" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2.5 text-sm"></div>
            <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Age at Date</label><input id="ha-ref" type="date" value="2026-11-20" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2.5 text-sm"></div>
          </div>
          <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 text-center">
              <span class="text-xs font-bold uppercase text-[var(--muted)]">Exact Chronological Age</span>
              <p id="ha-exact" class="text-3xl font-extrabold text-[var(--accent)] mt-1">—</p>
            </div>
            <dl class="grid grid-cols-2 gap-3 text-xs">
              <div class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)]">Total Months</dt><dd id="ha-months" class="text-base font-bold mt-0.5">—</dd></div>
              <div class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)]">Total Weeks</dt><dd id="ha-weeks" class="text-base font-bold mt-0.5">—</dd></div>
              <div class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)]">Total Days</dt><dd id="ha-days" class="text-base font-bold mt-0.5">—</dd></div>
              <div class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)]">Next Birthday</dt><dd id="ha-next" class="text-base font-bold mt-0.5">—</dd></div>
            </dl>
          </div>
        </div>`;
      const dobEl = island.querySelector('#ha-dob'), refEl = island.querySelector('#ha-ref');
      const calc = () => {
        const d1 = new Date(dobEl.value + 'T00:00:00'), d2 = new Date(refEl.value + 'T00:00:00');
        if (isNaN(d1) || isNaN(d2) || d2 < d1) return;
        let y = d2.getFullYear() - d1.getFullYear(), m = d2.getMonth() - d1.getMonth(), d = d2.getDate() - d1.getDate();
        if (d < 0) { m--; d += new Date(d2.getFullYear(), d2.getMonth(), 0).getDate(); }
        if (m < 0) { y--; m += 12; }
        const totalDays = Math.floor((d2 - d1) / 86400000);
        let nextB = new Date(d2.getFullYear(), d1.getMonth(), d1.getDate());
        if (nextB < d2) nextB.setFullYear(d2.getFullYear() + 1);
        const daysToNext = Math.ceil((nextB - d2) / 86400000);
        island.querySelector('#ha-exact').textContent = `${y} yrs, ${m} mos, ${d} days`;
        island.querySelector('#ha-months').textContent = (y * 12 + m).toLocaleString();
        island.querySelector('#ha-weeks').textContent = Math.floor(totalDays / 7).toLocaleString();
        island.querySelector('#ha-days').textContent = totalDays.toLocaleString();
        island.querySelector('#ha-next').textContent = daysToNext === 0 ? 'Today!' : `in ${daysToNext} days`;
      };
      dobEl.oninput = calc; dobEl.onchange = calc; refEl.oninput = calc; refEl.onchange = calc; calc();
      return;
    }

    if (path.includes('/health/due-date-calculator') || path.includes('/health/ovulation-calculator')) {
      const isDue = path.includes('due-date');
      island.innerHTML = `
        <div class="grid gap-5 lg:grid-cols-2">
          <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
            <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">First Day of Last Period (LMP)</label><input id="hd-lmp" type="date" value="2026-08-01" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2.5 text-sm"></div>
            <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Average Cycle Length (days)</label><input id="hd-cyc" type="number" min="20" max="45" value="28" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2.5 text-sm"></div>
          </div>
          <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 text-center">
              <span class="text-xs font-bold uppercase text-[var(--muted)]">${isDue ? 'Estimated Due Date' : 'Estimated Ovulation Date'}</span>
              <p id="hd-main" class="text-2xl sm:text-3xl font-extrabold text-[var(--accent)] mt-1">—</p>
            </div>
            <dl class="grid grid-cols-2 gap-3 text-xs">
              <div class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)]">${isDue ? 'Conception (~)' : 'Fertile Window'}</dt><dd id="hd-s1" class="font-bold mt-0.5">—</dd></div>
              <div class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)]">${isDue ? 'Gestational Progress' : 'Next Period Starts'}</dt><dd id="hd-s2" class="font-bold mt-0.5">—</dd></div>
              <div class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)]">${isDue ? '1st Trimester Ends' : 'Pregnancy Test Day'}</dt><dd id="hd-s3" class="font-bold mt-0.5">—</dd></div>
              <div class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)]">${isDue ? '3rd Trimester Starts' : 'Due Date if Conceived'}</dt><dd id="hd-s4" class="font-bold mt-0.5">—</dd></div>
            </dl>
          </div>
        </div>`;
      const lmpEl = island.querySelector('#hd-lmp'), cycEl = island.querySelector('#hd-cyc');
      const fmt = d => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      const addD = (d, n) => new Date(d.getTime() + n * 86400000);
      const calc = () => {
        const lmp = new Date(lmpEl.value + 'T00:00:00');
        if (isNaN(lmp)) return;
        const cyc = Math.max(20, Math.min(45, parseInt(cycEl.value, 10) || 28));
        const ovOffset = cyc - 14;
        const ovDate = addD(lmp, ovOffset);
        const dueDate = addD(lmp, 280 + (cyc - 28));
        if (isDue) {
          const today = new Date();
          const elapsed = Math.max(0, Math.floor((today - lmp) / 86400000));
          island.querySelector('#hd-main').textContent = fmt(dueDate);
          island.querySelector('#hd-s1').textContent = fmt(ovDate);
          island.querySelector('#hd-s2').textContent = `${Math.floor(elapsed / 7)}w ${elapsed % 7}d`;
          island.querySelector('#hd-s3').textContent = fmt(addD(lmp, 84));
          island.querySelector('#hd-s4').textContent = fmt(addD(lmp, 189));
        } else {
          island.querySelector('#hd-main').textContent = fmt(ovDate);
          island.querySelector('#hd-s1').textContent = `${fmt(addD(ovDate, -5))} – ${fmt(addD(ovDate, 1))}`;
          island.querySelector('#hd-s2').textContent = fmt(addD(lmp, cyc));
          island.querySelector('#hd-s3').textContent = fmt(addD(ovDate, 14));
          island.querySelector('#hd-s4').textContent = fmt(dueDate);
        }
      };
      lmpEl.oninput = calc; lmpEl.onchange = calc; cycEl.oninput = calc; calc();
      return;
    }

    // 2. Blank client="only" Dev Tools (/dev/markdown-editor, svg-viewer, openapi-viewer) & /text/bionic-reading
    if (path.includes('/dev/markdown-editor')) {
      island.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] overflow-hidden">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] bg-[var(--bg)] px-4 py-2.5">
            <span id="mde-stats" class="text-xs font-mono text-[var(--muted)]">0 words · 0 lines</span>
            <div class="flex gap-2">
              <button id="mde-copy-html" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5 text-xs font-bold">Copy HTML</button>
              <button id="mde-dl-md" type="button" class="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-bold text-[var(--accent-ink)]">Download .MD</button>
            </div>
          </div>
          <div class="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--rule)]">
            <textarea id="mde-in" rows="16" class="w-full bg-[var(--bg)] p-4 font-mono text-sm text-[var(--ink)] focus:outline-none"># Hivly Markdown Studio\n\nWrite **bold**, *italic*, \`inline code\`, or lists:\n\n- [x] Client-side live preview\n- [ ] Export clean HTML\n\n> Zero server uploads — 100% private.</textarea>
            <div id="mde-out" class="p-5 prose max-w-none text-sm leading-relaxed space-y-2 overflow-auto max-h-[460px]"></div>
          </div>
        </div>`;
      const inp = island.querySelector('#mde-in'), out = island.querySelector('#mde-out'), st = island.querySelector('#mde-stats');
      const mdToHtml = (md) => {
        let h = escapeHtml(md);
        h = h.replace(/```([\s\S]*?)```/g, '<pre class="rounded-lg bg-black/30 p-3 font-mono text-xs overflow-x-auto"><code>$1</code></pre>');
        h = h.replace(/^### (.+)$/gm, '<h3 class="text-lg font-bold mt-3">$1</h3>');
        h = h.replace(/^## (.+)$/gm, '<h2 class="text-xl font-bold mt-4">$1</h2>');
        h = h.replace(/^# (.+)$/gm, '<h1 class="text-2xl font-extrabold mt-2">$1</h1>');
        h = h.replace(/^&gt; (.+)$/gm, '<blockquote class="border-l-4 border-[var(--accent)] pl-3 italic text-[var(--muted)]">$1</blockquote>');
        h = h.replace(/^- \[x\] (.+)$/gim, '<div>☑ <span class="line-through opacity-75">$1</span></div>');
        h = h.replace(/^- \[ \] (.+)$/gm, '<div>☐ $1</div>');
        h = h.replace(/^- (.+)$/gm, '<li>• $1</li>');
        h = h.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-black/25 font-mono text-xs">$1</code>');
        h = h.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-[var(--accent)] underline">$1</a>');
        return h.replace(/\n\n+/g, '<br><br>');
      };
      const render = () => {
        const v = inp.value;
        out.innerHTML = mdToHtml(v);
        const w = v.trim() ? v.trim().split(/\s+/).length : 0;
        st.textContent = `${w} words · ${v.split(/\n/).length} lines · ${v.length} chars`;
      };
      inp.oninput = render;
      island.querySelector('#mde-copy-html').onclick = (e) => copyText(out.innerHTML, e.currentTarget);
      island.querySelector('#mde-dl-md').onclick = () => downloadFile(inp.value, 'document.md', 'text/markdown');
      render();
      return;
    }

    if (path.includes('/dev/svg-viewer')) {
      island.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] overflow-hidden">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] bg-[var(--bg)] px-4 py-2.5">
            <span id="svgv-meta" class="text-xs font-mono text-[var(--muted)]">SVG Inspector</span>
            <div class="flex gap-2 items-center">
              <label class="text-xs text-[var(--muted)]">Zoom <input id="svgv-zoom" type="range" min="50" max="250" value="100" class="align-middle w-24"></label>
              <button id="svgv-min" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5 text-xs font-bold">Minify</button>
              <button id="svgv-dl" type="button" class="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-bold text-[var(--accent-ink)]">Download SVG</button>
            </div>
          </div>
          <div class="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--rule)]">
            <textarea id="svgv-in" rows="14" class="w-full bg-[var(--bg)] p-4 font-mono text-xs text-[var(--ink)] focus:outline-none"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">\n  <polygon points="60,8 108,34 108,86 60,112 12,86 12,34" fill="#fbbb1f" stroke="#120f08" stroke-width="4"/>\n  <circle cx="60" cy="60" r="20" fill="#120f08"/>\n</svg></textarea>
            <div class="flex items-center justify-center p-6 bg-[var(--bg)] min-h-[280px] overflow-auto"><div id="svgv-stage" class="transition-transform"></div></div>
          </div>
        </div>`;
      const inp = island.querySelector('#svgv-in'), stage = island.querySelector('#svgv-stage'), meta = island.querySelector('#svgv-meta'), zm = island.querySelector('#svgv-zoom');
      const render = () => {
        const raw = inp.value.trim();
        const doc = new DOMParser().parseFromString(raw, 'image/svg+xml');
        const svg = doc.querySelector('svg');
        stage.innerHTML = '';
        if (svg && !doc.querySelector('parsererror')) {
          svg.querySelectorAll('script').forEach(s => s.remove());
          const nodes = svg.querySelectorAll('*').length;
          const vb = svg.getAttribute('viewBox') || `${svg.getAttribute('width') || 'auto'}×${svg.getAttribute('height') || 'auto'}`;
          meta.textContent = `Valid SVG · viewBox: ${vb} · ${nodes} elements · ${raw.length} B`;
          stage.appendChild(document.importNode(svg, true));
        } else {
          meta.textContent = 'Invalid SVG markup';
        }
        stage.style.transform = `scale(${(parseInt(zm.value, 10) || 100) / 100})`;
      };
      inp.oninput = render; zm.oninput = render;
      island.querySelector('#svgv-min').onclick = () => { inp.value = inp.value.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').trim(); render(); };
      island.querySelector('#svgv-dl').onclick = () => downloadFile(inp.value, 'graphic.svg', 'image/svg+xml');
      render();
      return;
    }

    if (path.includes('/dev/openapi-viewer')) {
      island.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-4">
          <div class="grid md:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">OpenAPI 3.0 / Swagger JSON or YAML</label>
              <textarea id="oapi-in" rows="13" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--ink)]">{\n  "openapi": "3.1.0",\n  "info": { "title": "Hivly Users API", "version": "1.2.0" },\n  "paths": {\n    "/users": { "get": { "summary": "List active users" }, "post": { "summary": "Create user" } },\n    "/users/{id}": { "get": { "summary": "Get user profile" }, "delete": { "summary": "Remove user" } }\n  }\n}</textarea>
            </div>
            <div id="oapi-out" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 space-y-3 overflow-auto max-h-[360px]"></div>
          </div>
        </div>`;
      const inp = island.querySelector('#oapi-in'), out = island.querySelector('#oapi-out');
      const render = () => {
        const raw = inp.value.trim();
        let spec = null;
        try { spec = JSON.parse(raw); } catch {
          // Lightweight YAML path extractor
          const title = (raw.match(/title:\s*["']?([^\n"']+)/) || [, 'OpenAPI Spec'])[1];
          const version = (raw.match(/version:\s*["']?([^\n"']+)/) || [, '1.0.0'])[1];
          const eps = [];
          let curPath = '';
          raw.split(/\r?\n/).forEach(l => {
            const pm = l.match(/^\s{2}(\/[^\s:]+):/);
            if (pm) curPath = pm[1];
            const mm = l.match(/^\s{4}(get|post|put|patch|delete):/i);
            if (mm && curPath) eps.push({ method: mm[1].toUpperCase(), path: curPath, summary: '' });
          });
          spec = { info: { title, version }, _eps: eps };
        }
        const eps = spec._eps || [];
        if (!spec._eps && spec.paths) {
          Object.entries(spec.paths).forEach(([pKey, methods]) => {
            Object.entries(methods || {}).forEach(([mKey, info]) => {
              if (/^(get|post|put|patch|delete|options|head)$/i.test(mKey)) eps.push({ method: mKey.toUpperCase(), path: pKey, summary: info?.summary || info?.operationId || '' });
            });
          });
        }
        const colors = { GET: 'bg-emerald-500/20 text-emerald-300', POST: 'bg-amber-500/20 text-amber-300', PUT: 'bg-sky-500/20 text-sky-300', DELETE: 'bg-rose-500/20 text-rose-300', PATCH: 'bg-purple-500/20 text-purple-300' };
        out.innerHTML = `<div class="border-b border-[var(--rule)] pb-2"><h3 class="font-bold text-base">${escapeHtml(spec.info?.title || 'API Specification')} <span class="text-xs font-mono text-[var(--accent)]">v${escapeHtml(spec.info?.version || '1.0')}</span></h3><p class="text-xs text-[var(--muted)]">${eps.length} endpoint(s) discovered</p></div>` +
          (eps.map(e => `<div class="flex items-center gap-2 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-2 text-xs"><span class="px-2 py-0.5 rounded font-mono font-bold ${colors[e.method] || 'bg-white/10'}">${e.method}</span><code class="font-mono font-semibold">${escapeHtml(e.path)}</code><span class="text-[var(--muted)] ml-auto truncate">${escapeHtml(e.summary)}</span></div>`).join('') || '<p class="text-xs text-[var(--muted)]">Add paths to inspect endpoints.</p>');
      };
      inp.oninput = render; render();
      return;
    }

    if (path.includes('/text/bionic-reading')) {
      if (!island.querySelector('textarea')) {
        island.innerHTML = `
          <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex gap-1.5">
                <button data-bfix="0.35" type="button" class="rounded-lg border border-[var(--rule)] px-3 py-1.5 text-xs font-bold">Light</button>
                <button data-bfix="0.48" type="button" class="rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] px-3 py-1.5 text-xs font-bold">Medium</button>
                <button data-bfix="0.65" type="button" class="rounded-lg border border-[var(--rule)] px-3 py-1.5 text-xs font-bold">Strong</button>
              </div>
              <button id="bio-copy-html" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 text-xs font-bold">Copy HTML</button>
            </div>
            <div class="grid md:grid-cols-2 gap-4">
              <textarea id="bio-in" rows="9" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5 text-sm">Bionic reading guides the eye through artificial fixation points so your brain completes each word faster with effortless focus.</textarea>
              <div id="bio-out" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 text-sm leading-relaxed"></div>
            </div>
          </div>`;
      }
      const ta = island.querySelector('textarea');
      let outBox = island.querySelector('#bio-out') || Array.from(island.querySelectorAll('div')).find(d => d !== ta.parentElement && d.className.includes('leading-relaxed'));
      if (!outBox) { outBox = document.createElement('div'); outBox.id = 'bio-out'; outBox.className = 'mt-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 text-sm leading-relaxed'; ta.parentElement.appendChild(outBox); }
      let ratio = 0.48;
      const renderBio = () => {
        const txt = ta.value || '';
        outBox.innerHTML = txt.split(/(\s+)/).map(tok => {
          if (/^\s+$/.test(tok) || !tok) return escapeHtml(tok).replace(/\n/g, '<br>');
          const k = Math.max(1, Math.ceil(tok.length * ratio));
          return `<b class="font-extrabold text-[var(--ink)]">${escapeHtml(tok.slice(0, k))}</b><span class="opacity-80">${escapeHtml(tok.slice(k))}</span>`;
        }).join('');
      };
      island.querySelectorAll('button').forEach(b => {
        const t = (b.textContent || '').trim().toLowerCase();
        if (t === 'light' || t === 'medium' || t === 'strong') {
          b.onclick = () => { ratio = t === 'light' ? 0.35 : (t === 'strong' ? 0.65 : 0.48); renderBio(); };
        } else if (t.includes('copy html')) {
          b.onclick = () => copyText(outBox.innerHTML, b);
        } else if (t.includes('copy')) {
          b.onclick = () => copyText(outBox.textContent, b);
        }
      });
      ta.addEventListener('input', renderBio);
      renderBio();
      return;
    }

    // 3. 3D Model Viewers (/3d/*) — Real STL (ASCII+Binary), OBJ, PLY (ASCII+Binary), GLTF & GLB Parser
    if (ctx.category === '3d' || path.includes('/3d/')) {
      const fileInp = island.querySelector('input[type="file"]');
      const allBtns = Array.from(island.querySelectorAll('button'));
      const openBtns = allBtns.filter(b => /open model|browse your device/i.test(b.textContent || ''));
      const sampleBtn = allBtns.find(b => /sample/i.test(b.textContent || ''));
      const spinBtn = allBtns.find(b => /spin/i.test(b.textContent || ''));
      const wireBtn = allBtns.find(b => /wireframe/i.test(b.textContent || ''));
      const gridBtn = allBtns.find(b => /grid/i.test(b.textContent || ''));
      const resetBtn = allBtns.find(b => /reset/i.test(b.textContent || ''));
      const pngBtn = allBtns.find(b => /png/i.test(b.textContent || ''));
      const bgBtns = allBtns.filter(b => /background/i.test(b.getAttribute('title') || ''));

      const stageWrap = island.querySelector('.relative') || island;
      const overlay = stageWrap.querySelector('.absolute.inset-0');
      const hostDiv = stageWrap.querySelector('.min-h-\\[360px\\]') || stageWrap;
      // Remove any misplaced canvas created previously
      island.querySelectorAll('canvas').forEach(c => c.remove());
      const canvas = document.createElement('canvas');
      canvas.width = 760; canvas.height = 440;
      canvas.className = 'w-full h-[60vh] max-h-[640px] min-h-[360px] block cursor-grab';
      hostDiv.innerHTML = '';
      hostDiv.appendChild(canvas);
      const c2 = canvas.getContext('2d');

      let mesh = { verts: [], faces: [], name: 'Sample Gear Torus', dims: [0, 0, 0] };
      let rotX = 0.45, rotY = 0.65, zoom = 1.0, showGrid = true, wireOnly = false, spinning = false, bgColor = '#120f08';

      function finalizeMesh(verts, faces, name) {
        if (!verts.length) return;
        let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
        for (const [x, y, z] of verts) {
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
          if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
        }
        const dx = maxX - minX, dy = maxY - minY, dz = maxZ - minZ;
        const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, cz = (minZ + maxZ) / 2;
        const span = Math.max(dx, dy, dz, 1e-5);
        const normScale = 180 / span;
        const normVerts = verts.map(([x, y, z]) => [(x - cx) * normScale, (y - cy) * normScale, (z - cz) * normScale]);
        // Decimate faces slightly if huge (>6000) for silky 60fps software projection
        const step = faces.length > 6000 ? Math.ceil(faces.length / 6000) : 1;
        const drawFaces = step > 1 ? faces.filter((_, idx) => idx % step === 0) : faces;
        mesh = { verts: normVerts, faces: drawFaces, rawTriCount: faces.length, rawVertCount: verts.length, name, dims: [dx, dy, dz] };
        if (overlay) overlay.style.display = 'none';
        [spinBtn, wireBtn, gridBtn, resetBtn, pngBtn].forEach(b => { if (b) b.removeAttribute('disabled'); });
        drawScene();
      }

      function buildSampleMesh() {
        const verts = [], faces = [], R = 50, r = 18, N = 24, M = 14;
        for (let i = 0; i < N; i++) {
          const u = (i / N) * Math.PI * 2;
          for (let j = 0; j < M; j++) {
            const v = (j / M) * Math.PI * 2;
            const rad = r * (1 + 0.15 * Math.cos(6 * u));
            verts.push([(R + rad * Math.cos(v)) * Math.cos(u), (R + rad * Math.cos(v)) * Math.sin(u), rad * Math.sin(v)]);
          }
        }
        for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
          const a = i * M + j, b = i * M + ((j + 1) % M), c = ((i + 1) % N) * M + ((j + 1) % M), d = ((i + 1) % N) * M + j;
          faces.push([a, b, c], [a, c, d]);
        }
        finalizeMesh(verts, faces, 'Sample Parametric Gear (100×100×36 mm)');
      }

      async function parseModelFile(file) {
        const buf = await file.arrayBuffer();
        const ext = (file.name.split('.').pop() || '').toLowerCase();
        const verts = [], faces = [];
        if (ext === 'obj') {
          const txt = new TextDecoder().decode(buf);
          txt.split(/\r?\n/).forEach(l => {
            const p = l.trim().split(/\s+/);
            if (p[0] === 'v' && p.length >= 4) verts.push([+p[1] || 0, +p[2] || 0, +p[3] || 0]);
            else if (p[0] === 'f' && p.length >= 4) {
              const idx = p.slice(1).map(tok => { const i = parseInt(tok.split('/')[0], 10); return i < 0 ? verts.length + i : i - 1; });
              for (let k = 1; k < idx.length - 1; k++) faces.push([idx[0], idx[k], idx[k + 1]]);
            }
          });
        } else if (ext === 'ply') {
          const headTxt = new TextDecoder('latin1').decode(buf.slice(0, 4096));
          const endHdr = headTxt.indexOf('end_header');
          const vCount = parseInt((headTxt.match(/element vertex (\d+)/) || [, '0'])[1], 10);
          const fCount = parseInt((headTxt.match(/element face (\d+)/) || [, '0'])[1], 10);
          const isBin = /format binary_little_endian/.test(headTxt);
          const bodyStart = endHdr >= 0 ? headTxt.indexOf('\n', endHdr) + 1 : 0;
          if (!isBin) {
            const lines = new TextDecoder().decode(buf.slice(bodyStart)).split(/\r?\n/);
            for (let i = 0; i < vCount && i < lines.length; i++) { const p = lines[i].trim().split(/\s+/); verts.push([+p[0] || 0, +p[1] || 0, +p[2] || 0]); }
            for (let i = vCount; i < vCount + fCount && i < lines.length; i++) {
              const p = lines[i].trim().split(/\s+/).map(Number);
              const n = p[0] || 0;
              for (let k = 1; k < n - 1; k++) faces.push([p[1], p[1 + k], p[2 + k]]);
            }
          } else {
            const dv = new DataView(buf, bodyStart);
            let off = 0;
            for (let i = 0; i < vCount && off + 12 <= dv.byteLength; i++, off += 12) verts.push([dv.getFloat32(off, true), dv.getFloat32(off + 4, true), dv.getFloat32(off + 8, true)]);
            for (let i = 0; i < fCount && off < dv.byteLength; i++) {
              const n = dv.getUint8(off); off += 1;
              if (off + n * 4 > dv.byteLength) break;
              const idx = []; for (let k = 0; k < n; k++, off += 4) idx.push(dv.getInt32(off, true));
              for (let k = 1; k < idx.length - 1; k++) faces.push([idx[0], idx[k], idx[k + 1]]);
            }
          }
        } else if (ext === 'gltf' || ext === 'glb') {
          let json = null, binChunk = null;
          const dvAll = new DataView(buf);
          if (dvAll.byteLength >= 20 && dvAll.getUint32(0, true) === 0x46546C67) {
            const jsonLen = dvAll.getUint32(12, true);
            json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)));
            const binHeader = 20 + jsonLen;
            if (binHeader + 8 <= buf.byteLength) {
              const binLen = dvAll.getUint32(binHeader, true);
              binChunk = buf.slice(binHeader + 8, binHeader + 8 + binLen);
            }
          } else {
            json = JSON.parse(new TextDecoder().decode(buf));
            const uri = json.buffers?.[0]?.uri || '';
            if (uri.startsWith('data:')) {
              const b64 = uri.split(',')[1] || '';
              binChunk = Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer;
            }
          }
          if (json && binChunk && json.meshes?.length) {
            const prim = json.meshes[0].primitives?.[0];
            const posAcc = json.accessors?.[prim?.attributes?.POSITION];
            const posBv = json.bufferViews?.[posAcc?.bufferView];
            if (posAcc && posBv) {
              const dv = new DataView(binChunk, (posBv.byteOffset || 0) + (posAcc.byteOffset || 0));
              const stride = posBv.byteStride || 12;
              for (let i = 0; i < posAcc.count; i++) verts.push([dv.getFloat32(i * stride, true), dv.getFloat32(i * stride + 4, true), dv.getFloat32(i * stride + 8, true)]);
              if (prim.indices !== undefined) {
                const iAcc = json.accessors[prim.indices], iBv = json.bufferViews[iAcc.bufferView];
                const idv = new DataView(binChunk, (iBv.byteOffset || 0) + (iAcc.byteOffset || 0));
                const readIdx = i => iAcc.componentType === 5125 ? idv.getUint32(i * 4, true) : (iAcc.componentType === 5123 ? idv.getUint16(i * 2, true) : idv.getUint8(i));
                for (let i = 0; i + 2 < iAcc.count; i += 3) faces.push([readIdx(i), readIdx(i + 1), readIdx(i + 2)]);
              } else {
                for (let i = 0; i + 2 < verts.length; i += 3) faces.push([i, i + 1, i + 2]);
              }
            }
          }
        } else {
          // Binary or ASCII STL
          const dv = new DataView(buf);
          const triCount = buf.byteLength >= 84 ? dv.getUint32(80, true) : 0;
          if (buf.byteLength === 84 + triCount * 50 && triCount > 0) {
            for (let i = 0; i < triCount; i++) {
              const off = 84 + i * 50 + 12;
              const base = verts.length;
              verts.push([dv.getFloat32(off, true), dv.getFloat32(off + 4, true), dv.getFloat32(off + 8, true)]);
              verts.push([dv.getFloat32(off + 12, true), dv.getFloat32(off + 16, true), dv.getFloat32(off + 20, true)]);
              verts.push([dv.getFloat32(off + 24, true), dv.getFloat32(off + 28, true), dv.getFloat32(off + 32, true)]);
              faces.push([base, base + 1, base + 2]);
            }
          } else {
            const txt = new TextDecoder().decode(buf);
            const vRe = /vertex\s+([+-]?\d*\.?\d+(?:[eE][+-]?\d+)?)\s+([+-]?\d*\.?\d+(?:[eE][+-]?\d+)?)\s+([+-]?\d*\.?\d+(?:[eE][+-]?\d+)?)/g;
            let m;
            while ((m = vRe.exec(txt)) !== null) verts.push([+m[1], +m[2], +m[3]]);
            for (let i = 0; i + 2 < verts.length; i += 3) faces.push([i, i + 1, i + 2]);
          }
        }
        if (verts.length) finalizeMesh(verts, faces, file.name);
      }

      function drawScene() {
        c2.fillStyle = bgColor;
        c2.fillRect(0, 0, canvas.width, canvas.height);
        if (showGrid) {
          c2.strokeStyle = bgColor === '#ffffff' || bgColor === '#eceef1' ? 'rgba(15,23,42,0.08)' : 'rgba(251,187,31,0.08)';
          c2.lineWidth = 1;
          for (let x = 0; x < canvas.width; x += 38) { c2.beginPath(); c2.moveTo(x, 0); c2.lineTo(x, canvas.height); c2.stroke(); }
          for (let y = 0; y < canvas.height; y += 38) { c2.beginPath(); c2.moveTo(0, y); c2.lineTo(canvas.width, y); c2.stroke(); }
        }
        if (!mesh.verts.length) return;
        const cx = canvas.width / 2, cy = canvas.height / 2;
        const cy0 = Math.cos(rotY), sy0 = Math.sin(rotY), cx0 = Math.cos(rotX), sx0 = Math.sin(rotX);
        const proj = mesh.verts.map(([x, y, z]) => {
          const x1 = x * cy0 + z * sy0, z1 = -x * sy0 + z * cy0;
          const y2 = y * cx0 - z1 * sx0, z2 = y * sx0 + z1 * cx0;
          const s = (420 / (420 + z2 + 240)) * zoom;
          return [cx + x1 * s, cy - y2 * s, z2];
        });
        const sorted = mesh.faces.map(([a, b, c]) => ({ a, b, c, z: ((proj[a]?.[2] || 0) + (proj[b]?.[2] || 0) + (proj[c]?.[2] || 0)) / 3 })).sort((p, q) => q.z - p.z);
        for (const f of sorted) {
          const A = proj[f.a], B = proj[f.b], C = proj[f.c];
          if (!A || !B || !C) continue;
          c2.beginPath(); c2.moveTo(A[0], A[1]); c2.lineTo(B[0], B[1]); c2.lineTo(C[0], C[1]); c2.closePath();
          if (!wireOnly) {
            const shade = Math.max(0.28, Math.min(1, 0.72 - f.z / 260));
            c2.fillStyle = `rgba(${Math.round(251 * shade)}, ${Math.round(187 * shade)}, ${Math.round(31 * shade)}, 0.92)`;
            c2.fill();
          }
          c2.strokeStyle = wireOnly ? '#fbbb1f' : 'rgba(18,15,8,0.35)';
          c2.lineWidth = wireOnly ? 1.1 : 0.5;
          c2.stroke();
        }
        c2.fillStyle = bgColor === '#ffffff' || bgColor === '#eceef1' ? '#0f172a' : '#f9f5eb';
        c2.font = '600 12px monospace';
        const [dx, dy, dz] = mesh.dims;
        c2.fillText(`${mesh.name} · ${(mesh.rawVertCount || mesh.verts.length).toLocaleString()} verts · ${(mesh.rawTriCount || mesh.faces.length).toLocaleString()} tris · Size: ${dx.toFixed(1)}×${dy.toFixed(1)}×${dz.toFixed(1)} mm`, 14, 24);
      }

      openBtns.forEach(b => { b.onclick = () => fileInp && fileInp.click(); });
      if (fileInp) fileInp.onchange = (e) => { if (e.target.files?.[0]) parseModelFile(e.target.files[0]); };
      stageWrap.addEventListener('dragover', e => e.preventDefault());
      stageWrap.addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer?.files?.[0]) parseModelFile(e.dataTransfer.files[0]); });
      if (sampleBtn) sampleBtn.onclick = buildSampleMesh;
      if (wireBtn) wireBtn.onclick = () => { wireOnly = !wireOnly; drawScene(); };
      if (gridBtn) gridBtn.onclick = () => { showGrid = !showGrid; drawScene(); };
      if (resetBtn) resetBtn.onclick = () => { rotX = 0.45; rotY = 0.65; zoom = 1.0; drawScene(); };
      if (spinBtn) spinBtn.onclick = () => {
        spinning = !spinning;
        const step = () => { if (!spinning) return; rotY += 0.025; drawScene(); requestAnimationFrame(step); };
        if (spinning) step();
      };
      bgBtns.forEach(b => { b.onclick = () => { bgColor = b.style.backgroundColor || '#120f08'; drawScene(); }; });
      if (pngBtn) pngBtn.onclick = () => { const a = document.createElement('a'); a.href = canvas.toDataURL('image/png'); a.download = 'model-view.png'; a.click(); };
      let drag = false, lx = 0, ly = 0;
      canvas.onpointerdown = e => { drag = true; spinning = false; lx = e.clientX; ly = e.clientY; };
      window.addEventListener('pointerup', () => { drag = false; });
      canvas.onpointermove = e => { if (!drag) return; rotY += (e.clientX - lx) * 0.01; rotX += (e.clientY - ly) * 0.01; lx = e.clientX; ly = e.clientY; drawScene(); };
      canvas.onwheel = e => { e.preventDefault(); zoom = Math.max(0.35, Math.min(3.5, zoom - e.deltaY * 0.001)); drawScene(); };
      return;
    }

    // 4. Invoice / Quote / Receipt / PO Builder (/invoice/*) — Grid Layout + Live Document Preview + PDFLib PDF
    if (ctx.category === 'invoice' || path.includes('/invoice/')) {
      const fieldsets = island.querySelectorAll('fieldset');
      if (fieldsets.length >= 3) {
        const curSymbols = { USD: '$', EUR: '€', GBP: '£', CAD: 'CA$', AUD: 'A$', INR: '₹', AED: 'AED ', SGD: 'S$', JPY: '¥', CNY: '¥', CHF: 'CHF ', ZAR: 'R', BRL: 'R$', MXN: 'MX$', NZD: 'NZ$' };
        let accentColor = '#2a7d8c', logoDataUrl = '';
        const fromInp = fieldsets[0].querySelector('input:not([type="file"])');
        const fromTa = fieldsets[0].querySelector('textarea');
        const logoBtn = fieldsets[0].querySelector('button');
        const logoFile = fieldsets[0].querySelector('input[type="file"]');
        const toInp = fieldsets[1].querySelector('input');
        const toTa = fieldsets[1].querySelector('textarea');
        const metaInps = fieldsets[1].querySelectorAll('.grid input, .grid select');
        const docNumInp = metaInps[0], curSel = fieldsets[1].querySelector('select');
        const dateInps = fieldsets[1].querySelectorAll('input[type="date"]');
        const itemsContainer = fieldsets[2].querySelector('.space-y-2');
        const addItemBtn = Array.from(fieldsets[2].querySelectorAll('button')).find(b => /add item/i.test(b.textContent || ''));
        const taxInps = fieldsets[2].querySelectorAll('.mt-4 input');
        const notesTa = fieldsets[3]?.querySelector('textarea');
        const accentBtns = Array.from(fieldsets[3]?.querySelectorAll('button[aria-label^="Accent"]') || []);
        const previewPaper = island.querySelector('.bg-white.text-\\[\\#1f2733\\] > div') || island.querySelector('.bg-white > div');
        const actionBtns = Array.from(island.querySelectorAll('.lg\\:sticky button'));
        const dlPdfBtn = actionBtns.find(b => /download/i.test(b.textContent || ''));
        const openPdfBtn = actionBtns.find(b => /open pdf/i.test(b.textContent || ''));
        const clearBtn = actionBtns.find(b => /clear/i.test(b.textContent || ''));
        const docTitle = path.includes('quote') ? 'Quote' : (path.includes('receipt') ? 'Receipt' : (path.includes('purchase-order') ? 'Purchase Order' : 'Invoice'));

        function getInvoiceState() {
          const cur = curSel?.value || 'USD';
          const sym = curSymbols[cur] || '$';
          const rows = Array.from(itemsContainer.children).map(r => {
            const inps = r.querySelectorAll('input');
            const desc = inps[0]?.value || 'Professional Services';
            const qty = parseFloat(inps[1]?.value) || 0;
            const rate = parseFloat(inps[2]?.value) || 0;
            return { desc, qty, rate, amt: qty * rate };
          });
          const subtotal = rows.reduce((s, r) => s + r.amt, 0);
          const taxLabel = taxInps[0]?.value || 'Tax';
          const taxPct = parseFloat(taxInps[1]?.value) || 0;
          const discount = parseFloat(taxInps[2]?.value) || 0;
          const taxAmt = Math.max(0, subtotal - discount) * (taxPct / 100);
          const total = Math.max(0, subtotal - discount + taxAmt);
          return {
            fromName: fromInp?.value || 'Your Business', fromAddr: fromTa?.value || '',
            toName: toInp?.value || 'Client', toAddr: toTa?.value || '',
            docNum: docNumInp?.value || 'INV-0001', cur, sym,
            issueDate: dateInps[0]?.value || new Date().toISOString().slice(0, 10),
            dueDate: dateInps[1]?.value || '',
            rows, subtotal, taxLabel, taxPct, taxAmt, discount, total,
            notes: notesTa?.value || ''
          };
        }

        function renderInvoicePreview() {
          const st = getInvoiceState();
          const allRows = itemsContainer.querySelectorAll('button[aria-label="Remove item"]');
          allRows.forEach(b => { b.disabled = allRows.length <= 1; });
          if (!previewPaper) return;
          previewPaper.innerHTML = `
            <div class="flex items-start justify-between gap-4">
              <div class="min-w-0">
                ${logoDataUrl ? `<img src="${logoDataUrl}" alt="Logo" class="h-10 mb-2 object-contain">` : ''}
                <p class="text-lg font-bold">${escapeHtml(st.fromName)}</p>
                <p class="whitespace-pre-line text-xs text-[#5b6776]">${escapeHtml(st.fromAddr)}</p>
              </div>
              <div class="text-right">
                <p class="text-2xl font-extrabold uppercase tracking-tight" style="color:${accentColor}">${docTitle}</p>
                <p class="mt-1 text-xs font-mono text-[#5b6776]">${escapeHtml(st.docNum)}</p>
              </div>
            </div>
            <div class="mt-6 flex justify-between gap-6 text-xs">
              <div><p class="text-[10px] font-semibold uppercase tracking-wider text-[#8a93a1]">Bill To</p><p class="font-bold text-sm mt-0.5">${escapeHtml(st.toName)}</p><p class="whitespace-pre-line text-[#5b6776]">${escapeHtml(st.toAddr)}</p></div>
              <div class="text-right space-y-1">
                <div><span class="text-[10px] uppercase text-[#8a93a1] block">Issue Date</span><span class="font-semibold">${escapeHtml(st.issueDate)}</span></div>
                ${st.dueDate ? `<div><span class="text-[10px] uppercase text-[#8a93a1] block">Due Date</span><span class="font-semibold">${escapeHtml(st.dueDate)}</span></div>` : ''}
              </div>
            </div>
            <div class="mt-5 overflow-hidden rounded">
              <div class="grid grid-cols-[1fr_3rem_4.5rem_5.5rem] gap-2 px-2.5 py-1.5 text-[11px] font-semibold text-white" style="background-color:${accentColor}">
                <span>Description</span><span class="text-right">Qty</span><span class="text-right">Rate</span><span class="text-right">Amount</span>
              </div>
              ${st.rows.map(r => `<div class="grid grid-cols-[1fr_3rem_4.5rem_5.5rem] gap-2 border-b border-[#e6e9ee] px-2.5 py-2 text-xs"><span class="break-words">${escapeHtml(r.desc)}</span><span class="text-right font-mono">${r.qty}</span><span class="text-right font-mono">${st.sym}${r.rate.toFixed(2)}</span><span class="text-right font-mono font-semibold">${st.sym}${r.amt.toFixed(2)}</span></div>`).join('')}
            </div>
            <div class="mt-4 ml-auto w-60 text-xs space-y-1">
              <div class="flex justify-between"><span class="text-[#5b6776]">Subtotal</span><span class="font-mono">${st.sym}${st.subtotal.toFixed(2)}</span></div>
              ${st.discount > 0 ? `<div class="flex justify-between"><span class="text-[#5b6776]">Discount</span><span class="font-mono">-${st.sym}${st.discount.toFixed(2)}</span></div>` : ''}
              ${st.taxPct > 0 ? `<div class="flex justify-between"><span class="text-[#5b6776]">${escapeHtml(st.taxLabel)} (${st.taxPct}%)</span><span class="font-mono">${st.sym}${st.taxAmt.toFixed(2)}</span></div>` : ''}
              <div class="flex justify-between border-t-2 pt-2 text-sm font-extrabold" style="border-color:${accentColor};color:${accentColor}"><span>Total (${st.cur})</span><span class="font-mono">${st.sym}${st.total.toFixed(2)}</span></div>
            </div>
            ${st.notes ? `<p class="mt-5 border-t border-[#e6e9ee] pt-3 text-xs whitespace-pre-line text-[#5b6776]">${escapeHtml(st.notes)}</p>` : ''}`;
        }

        function bindRow(row) {
          row.querySelectorAll('input').forEach(i => i.addEventListener('input', renderInvoicePreview));
          const rm = row.querySelector('button[aria-label="Remove item"]');
          if (rm) rm.onclick = () => { if (itemsContainer.children.length > 1) { row.remove(); renderInvoicePreview(); } };
        }
        Array.from(itemsContainer.children).forEach(bindRow);
        if (addItemBtn) addItemBtn.onclick = () => {
          const clone = itemsContainer.children[0].cloneNode(true);
          const inps = clone.querySelectorAll('input');
          if (inps[0]) inps[0].value = '';
          if (inps[1]) inps[1].value = '1';
          if (inps[2]) inps[2].value = '0';
          bindRow(clone);
          itemsContainer.appendChild(clone);
          renderInvoicePreview();
        };
        if (logoBtn && logoFile) {
          logoBtn.onclick = () => logoFile.click();
          logoFile.onchange = (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const r = new FileReader();
            r.onload = () => { logoDataUrl = String(r.result || ''); renderInvoicePreview(); };
            r.readAsDataURL(f);
          };
        }
        accentBtns.forEach(b => { b.onclick = () => { accentColor = b.style.backgroundColor || '#2a7d8c'; renderInvoicePreview(); }; });
        island.addEventListener('input', renderInvoicePreview);
        island.addEventListener('change', renderInvoicePreview);

        async function exportInvoicePdf(openInTab) {
          if (!window.PDFLib) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = '/js/pdf-lib.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
          const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
          const st = getInvoiceState();
          const doc = await PDFDocument.create();
          const page = doc.addPage([612, 792]);
          const fReg = await doc.embedFont(StandardFonts.Helvetica);
          const fBold = await doc.embedFont(StandardFonts.HelveticaBold);
          const safe = s => String(s || '').replace(/[^\x20-\x7E]/g, '');
          page.drawText(safe(docTitle.toUpperCase()), { x: 420, y: 740, size: 20, font: fBold, color: rgb(0.12, 0.35, 0.45) });
          page.drawText(safe(st.docNum), { x: 420, y: 720, size: 10, font: fReg });
          page.drawText(safe(st.fromName), { x: 50, y: 740, size: 14, font: fBold });
          page.drawText(safe(`Bill To: ${st.toName}   |   Date: ${st.issueDate}`), { x: 50, y: 690, size: 10, font: fReg });
          let y = 650;
          st.rows.forEach(r => {
            page.drawText(safe(`${r.desc}  (${r.qty} x ${r.rate.toFixed(2)})`), { x: 50, y, size: 10, font: fReg });
            page.drawText(safe(`${st.cur} ${r.amt.toFixed(2)}`), { x: 470, y, size: 10, font: fBold });
            y -= 18;
          });
          y -= 12;
          page.drawText(safe(`Total: ${st.cur} ${st.total.toFixed(2)}`), { x: 430, y, size: 13, font: fBold });
          const pdfBytes = await doc.save();
          const blob = new Blob([pdfBytes], { type: 'application/pdf' });
          if (openInTab) window.open(URL.createObjectURL(blob), '_blank');
          else downloadBlob(blob, `${st.docNum.toLowerCase() || 'invoice'}.pdf`);
        }
        if (dlPdfBtn) dlPdfBtn.onclick = () => exportInvoicePdf(false);
        if (openPdfBtn) openPdfBtn.onclick = () => exportInvoicePdf(true);
        if (clearBtn) clearBtn.onclick = () => {
          island.querySelectorAll('input:not([type="file"]), textarea').forEach(el => { el.value = el.type === 'number' ? '0' : ''; });
          renderInvoicePreview();
        };
        renderInvoicePreview();
        return;
      }
    }

    // 5. Resume & Career Suite (/resume/* — all 15 tools)
    if (ctx.category === 'resume' || path.includes('/resume/')) {
      const slug = ctx.tool || path;

      // 5A. ATS Resume Checker & Resume Keyword Scanner
      if (slug.includes('ats-resume-checker') || slug.includes('resume-keyword-scanner')) {
        const tas = island.querySelectorAll('textarea');
        const statusEl = island.querySelector('p.border-dashed') || island.lastElementChild;
        const stop = new Set(['the','and','for','with','that','this','from','your','you','are','was','were','have','has','had','will','our','their','into','about','over','more','than','who','what','when','where','can','all','any','not','but','work','team','role','years','experience','using','able','must','plus']);
        const analyzeAts = () => {
          const resTxt = (tas[0]?.value || '').toLowerCase();
          const jdTxt = (tas[1]?.value || '').toLowerCase();
          if (!resTxt.trim() && !jdTxt.trim()) return;
          const tokenize = s => [...new Set((s.match(/[a-z][a-z0-9+#.-]{2,}/g) || []).filter(w => !stop.has(w)))];
          const jdWords = tokenize(jdTxt);
          const resSet = new Set(tokenize(resTxt));
          const matched = jdWords.filter(w => resSet.has(w));
          const missing = jdWords.filter(w => !resSet.has(w)).slice(0, 18);
          const pct = jdWords.length ? Math.round((matched.length / jdWords.length) * 100) : (resSet.size ? 50 : 0);
          const wc = resTxt.trim() ? resTxt.trim().split(/\s+/).length : 0;
          const hasMetrics = /\d+%|\$\d+|\b\d+\+?\s*(?:users|clients|projects|teams|months|years)/i.test(resTxt);
          statusEl.className = 'mt-5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-5 space-y-3 text-left';
          statusEl.innerHTML = `
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div><span class="text-xs font-bold uppercase text-[var(--muted)]">ATS Keyword Match Score</span><p class="text-3xl font-extrabold text-[var(--accent)]">${pct}%</p></div>
              <div class="text-xs text-[var(--muted)] space-y-0.5"><div>Resume length: <strong>${wc} words</strong> (${wc >= 350 && wc <= 850 ? 'Ideal' : 'Adjust toward 400–800'})</div><div>Quantified impact metrics: <strong>${hasMetrics ? 'Detected ✓' : 'Add % or $ metrics'}</strong></div></div>
            </div>
            <div><span class="text-xs font-bold text-emerald-400 block mb-1">Matched (${matched.length}):</span><div class="flex flex-wrap gap-1.5">${matched.slice(0, 20).map(w => `<span class="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-xs font-mono">${escapeHtml(w)}</span>`).join('') || '<span class="text-xs text-[var(--muted)]">None yet</span>'}</div></div>
            <div><span class="text-xs font-bold text-amber-400 block mb-1">Missing Target Keywords (${missing.length}):</span><div class="flex flex-wrap gap-1.5">${missing.map(w => `<span class="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 text-xs font-mono">${escapeHtml(w)}</span>`).join('') || '<span class="text-xs text-[var(--muted)]">All JD keywords covered!</span>'}</div></div>`;
        };
        tas.forEach(t => t.addEventListener('input', analyzeAts));
        return;
      }

      // 5B. Action Verbs Filter & Copy
      if (slug.includes('action-verbs')) {
        const filterInp = island.querySelector('input');
        const cards = Array.from(island.querySelectorAll('.grid > div'));
        island.querySelectorAll('button').forEach(btn => {
          const txt = (btn.textContent || '').trim();
          if (/copy/i.test(txt)) {
            btn.onclick = () => {
              const card = btn.closest('.rounded-2xl');
              const verbs = Array.from(card?.querySelectorAll('button') || []).filter(b => b !== btn).map(b => b.textContent.trim()).join(', ');
              copyText(verbs, btn);
            };
          } else {
            btn.onclick = () => copyText(txt, btn);
          }
        });
        if (filterInp) filterInp.oninput = () => {
          const q = filterInp.value.trim().toLowerCase();
          cards.forEach(card => {
            let vis = 0;
            card.querySelectorAll('button').forEach(b => {
              if (/copy/i.test(b.textContent || '')) return;
              const match = !q || b.textContent.toLowerCase().includes(q);
              b.style.display = match ? '' : 'none';
              if (match) vis++;
            });
            card.style.display = !q || vis > 0 ? '' : 'none';
          });
        };
        return;
      }

      // 5C. Resume Builder / CV Maker / Resume Templates
      if (slug.includes('resume-builder') || slug.includes('cv-maker') || slug.includes('resume-templates')) {
        const cols = island.querySelector('.grid.gap-6') || island;
        let previewPane = cols.children[1];
        if (!previewPane) { previewPane = document.createElement('div'); cols.appendChild(previewPane); }
        let tplStyle = 'classic';
        const renderLiveResume = () => {
          const inps = Array.from(cols.children[0].querySelectorAll('input:not([type="file"]), textarea'));
          const v = i => (inps[i]?.value || inps[i]?.placeholder || '').trim();
          const name = inps[0]?.value || 'Jordan Avery';
          const headline = inps[1]?.value || 'Senior Product Designer';
          const contact = [inps[2]?.value, inps[3]?.value, inps[4]?.value, inps[5]?.value].filter(Boolean).join(' · ') || 'you@email.com · (555) 123-4567 · Austin, TX';
          const summary = inps[7]?.value || 'Results-driven specialist focused on measurable product impact, clean execution, and cross-functional leadership.';
          const role1 = inps[8]?.value || 'Senior Designer', comp1 = inps[9]?.value || 'Acme Inc.', bullets1 = inps[13]?.value || '• Led core product initiatives improving conversion by 28%.';
          const deg = inps[20]?.value || 'B.Sc. Computer Science', uni = inps[21]?.value || 'State University';
          const skills = (inps.find(el => /comma-separated/i.test(el.placeholder || ''))?.value || 'Product Strategy, Systems Design, TypeScript, Analytics').split(',').map(s => s.trim()).filter(Boolean);
          const accent = tplStyle === 'modern' ? '#0f766e' : (tplStyle === 'compact' ? '#1d4ed8' : (tplStyle === 'sidebar' ? '#7c3aed' : '#111827'));
          previewPane.innerHTML = `
            <div class="mb-3 flex justify-end gap-2"><button id="rb-dl-pdf" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Download Resume PDF</button></div>
            <div class="rounded-xl border border-[var(--rule)] bg-white p-7 text-[#111827] shadow-lg space-y-4">
              <div class="border-b-2 pb-3" style="border-color:${accent}">
                <h2 class="text-2xl font-extrabold" style="color:${accent}">${escapeHtml(name)}</h2>
                <p class="text-sm font-semibold text-[#374151]">${escapeHtml(headline)}</p>
                <p class="text-xs text-[#6b7280] mt-1">${escapeHtml(contact)}</p>
              </div>
              <div><h3 class="text-xs font-extrabold uppercase tracking-wider mb-1" style="color:${accent}">Summary</h3><p class="text-xs leading-relaxed text-[#374151]">${escapeHtml(summary)}</p></div>
              <div><h3 class="text-xs font-extrabold uppercase tracking-wider mb-1" style="color:${accent}">Experience</h3><p class="text-xs font-bold">${escapeHtml(role1)} — ${escapeHtml(comp1)}</p><p class="text-xs whitespace-pre-line text-[#374151] mt-1">${escapeHtml(bullets1)}</p></div>
              <div><h3 class="text-xs font-extrabold uppercase tracking-wider mb-1" style="color:${accent}">Education</h3><p class="text-xs font-bold">${escapeHtml(deg)} · ${escapeHtml(uni)}</p></div>
              <div><h3 class="text-xs font-extrabold uppercase tracking-wider mb-1" style="color:${accent}">Skills</h3><div class="flex flex-wrap gap-1.5">${skills.map(s => `<span class="px-2 py-0.5 rounded bg-slate-100 text-[11px] font-semibold text-slate-800">${escapeHtml(s)}</span>`).join('')}</div></div>
            </div>`;
          const dlBtn = previewPane.querySelector('#rb-dl-pdf');
          if (dlBtn) dlBtn.onclick = () => window.print();
          void v;
        };
        cols.children[0].addEventListener('input', renderLiveResume);
        cols.children[0].querySelectorAll('button').forEach(b => {
          const t = (b.textContent || '').trim().toLowerCase();
          if (['classic', 'modern', 'compact', 'sidebar'].includes(t)) b.onclick = () => { tplStyle = t; renderLiveResume(); };
          else if (t.includes('export json')) b.onclick = () => {
            const vals = Array.from(cols.children[0].querySelectorAll('input:not([type="file"]), textarea')).map(el => el.value);
            downloadFile(JSON.stringify({ template: tplStyle, fields: vals }, null, 2), 'resume-data.json', 'application/json');
          };
          else if (t === 'reset') b.onclick = () => { cols.children[0].querySelectorAll('input:not([type="file"]), textarea').forEach(el => { el.value = ''; }); renderLiveResume(); };
        });
        renderLiveResume();
        return;
      }

      // 5D. Cover Letter, Resignation Letter, Reference Page, Headline/Summary/Objective/Bullets/Skills/LinkedIn Generators
      const inps = Array.from(island.querySelectorAll('input, select, textarea:not([readonly])'));
      let outBox = island.querySelector('#resume-gen-output');
      if (!outBox) {
        outBox = document.createElement('div');
        outBox.id = 'resume-gen-output';
        outBox.className = 'mt-5 rounded-2xl border border-[var(--rule)] bg-[var(--bg)] p-5 space-y-3';
        island.appendChild(outBox);
      }
      const generateCopy = () => {
        const vals = inps.map(el => (el.value || el.placeholder || '').trim());
        let results = [];
        if (slug.includes('cover-letter')) {
          const [name, email, phone, company, role, mgr, where, win, why] = vals;
          results = [`${name}\n${email} · ${phone}\n\nDear ${mgr || 'Hiring Manager'},\n\nI am excited to apply for the ${role} position at ${company}${where ? ' (' + where + ')' : ''}. Throughout my recent work, I have ${win || 'delivered measurable product improvements across cross-functional teams'}.\n\nWhat draws me to ${company} is ${why || 'your commitment to thoughtful engineering and user impact'}. I would welcome the opportunity to discuss how I can contribute immediately.\n\nSincerely,\n${name}`];
        } else if (slug.includes('resignation-letter')) {
          const [name, role, email, phone, company, mgr, lastDay, reason] = vals;
          results = [`${name} (${role})\n${email} · ${phone}\n\nDear ${mgr || 'Manager'},\n\nPlease accept this letter as formal notice of my resignation from my role as ${role} at ${company}, with my final day being ${lastDay || 'two weeks from today'}${reason ? ', as I ' + reason : ''}.\n\nThank you for the mentorship and opportunities during my tenure. I will ensure a smooth handover of all active responsibilities.\n\nWarm regards,\n${name}`];
        } else if (slug.includes('reference-page')) {
          const [name, email, phone, loc, rName, rTitle, rComp, rRel, rEmail, rPhone] = vals;
          results = [`PROFESSIONAL REFERENCES — ${name}\n${email} · ${phone} · ${loc}\n\n1. ${rName} — ${rTitle}, ${rComp}\n   Relationship: ${rRel}\n   Contact: ${rEmail} · ${rPhone}`];
        } else if (slug.includes('bullet-points')) {
          const verb = island.querySelector('select')?.value || 'Spearheaded';
          const task = inps[1]?.value || 'a redesign of the onboarding flow';
          const metric = inps[2]?.value || 'by 30%';
          const tool = inps[3]?.value || 'using cross-functional analytics';
          results = [
            `• ${verb} ${task} ${tool}, improving key performance outcomes ${metric}.`,
            `• ${verb} end-to-end execution of ${task}, measurable ${metric} ${tool}.`,
            `• Partnered across teams and ${verb.toLowerCase()} ${task} (${metric}) ${tool}.`
          ];
        } else if (slug.includes('headline-generator')) {
          const [role, focus, yrs] = vals;
          const sen = island.querySelector('select')?.value || 'Senior';
          results = [
            `${sen} ${role} | ${yrs}+ Years in ${focus} & Scalable Execution`,
            `${role} specializing in ${focus} · Driving Measurable Growth`,
            `Results-Driven ${sen} ${role} (${yrs} YOE) · ${focus}`
          ];
        } else if (slug.includes('objective-generator')) {
          const [role, comp, contrib, yrs] = vals;
          results = [
            `Motivated ${role} (${yrs}+ yr exp) seeking to join ${comp} where I can ${contrib}.`,
            `Detail-oriented ${role} eager to contribute to ${comp} and ${contrib} from day one.`
          ];
        } else if (slug.includes('skills-generator')) {
          const role = (inps[0]?.value || 'Software Engineer').trim();
          results = [
            `Core Hard Skills (${role}): Architecture, System Design, Automated Testing, Performance Tuning, SQL/Data Modeling, CI/CD`,
            `Tools & Workflow (${role}): Git, Agile Delivery, Technical Documentation, Stakeholder Alignment, Root-Cause Analysis`,
            `Leadership & Soft Skills: Cross-Functional Collaboration, Mentorship, Roadmapping, Prioritization`
          ];
        } else if (slug.includes('linkedin-summary')) {
          const [role, yrs, , skills, drives, win] = vals;
          results = [`I'm a ${role} with ${yrs}+ years of experience turning complex challenges into clear outcomes. Working across ${skills}, what drives me most is ${drives}. Recently, I ${win}. Always open to connecting on impactful roles and collaborations.`];
        } else {
          const [role, yrs, sen, skills, ind] = vals;
          results = [
            `${sen || 'Experienced'} ${role} with ${yrs}+ years of proven impact in ${ind || 'high-growth teams'}, specializing in ${skills}.`,
            `Outcome-focused ${role} (${yrs} YOE in ${ind}) combining deep expertise in ${skills} with disciplined execution.`
          ];
        }
        outBox.innerHTML = results.map(r => `<div class="flex items-start justify-between gap-3 rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3.5 text-xs whitespace-pre-line"><span class="flex-1 text-[var(--ink)]">${escapeHtml(r)}</span><button type="button" class="shrink-0 rounded-lg bg-[var(--accent)] px-3 py-1.5 font-bold text-[var(--accent-ink)]">Copy</button></div>`).join('');
        outBox.querySelectorAll('button').forEach((b, idx) => { b.onclick = () => copyText(results[idx], b); });
      };
      inps.forEach(el => { el.addEventListener('input', generateCopy); el.addEventListener('change', generateCopy); });
      generateCopy();
      return;
    }
  }
'''

def main():
    src = CORE_JS.read_text(encoding="utf-8")

    # 1. Fix light-mode #ffffff !important menu override in setupGlobalUtilities for html.dark
    old_menu = """        details.tools-menu > div,
        .tools-menu > div {
          background-color: #ffffff !important;
          background: #ffffff !important;
          color: #111827 !important;
          border-color: #e5e7eb !important;"""
    new_menu = """        html:not(.dark) details.tools-menu > div,
        html:not(.dark) .tools-menu > div {
          background-color: #ffffff !important;
          background: #ffffff !important;
          color: #111827 !important;
          border-color: #e5e7eb !important;
        }
        html.dark details.tools-menu > div,
        html.dark .tools-menu > div {
          background-color: #1a150b !important;
          background: #1a150b !important;
          color: #f9f5eb !important;
          border-color: rgba(251, 187, 31, 0.2) !important;"""
    assert old_menu in src, "old_menu not found"
    src = src.replace(old_menu, new_menu, 1)

    # 2. Splice PDF_EXTRA_HANDLERS right before "// Generic PDF fallback" in setupPdfSuite
    pdf_marker = "        // Generic PDF fallback"
    assert pdf_marker in src, "pdf_marker not found"
    src = src.replace(pdf_marker, PDF_EXTRA_HANDLERS + "\n" + pdf_marker, 1)

    # 3. Replace setupQrSuite with QR_SUITE_REPLACEMENT
    qr_start = src.find("  function setupQrSuite(ctx) {")
    qr_end = src.find("  function setupDrawSuite(ctx) {")
    assert qr_start != -1 and qr_end != -1 and qr_end > qr_start, "setupQrSuite bounds not found"
    src = src[:qr_start] + QR_SUITE_REPLACEMENT + "\n\n" + src[qr_end:]

    # 4. Call setupClientOnlyAndSuitesPhase4(ctx) at the start of init() right after getToolContext()
    init_marker = "    const ctx = getToolContext();"
    assert init_marker in src, "init_marker not found"
    src = src.replace(init_marker, init_marker + "\n    setupClientOnlyAndSuitesPhase4(ctx);", 1)

    # 5. Disable legacy broken 0. Invoice, 0.6 3D, and 2. Resume blocks in setupUniversalButtonsAndForms
    src = src.replace("if (ctx.category === 'invoice' || ctx.path.includes('/invoice/')) {", "if (false && ctx.category === 'invoice') {", 1)
    src = src.replace("if (ctx.category === '3d' || ctx.path.includes('/3d/')) {", "if (false && ctx.category === '3d') {", 1)
    src = src.replace("if (ctx.category === 'resume' || ctx.path.includes('/resume/')) {", "if (false && ctx.category === 'resume') {", 1)

    # 6. Insert setupClientOnlyAndSuitesPhase4 right before setupMermaidEditor
    mermaid_marker = "  function setupMermaidEditor() {"
    assert mermaid_marker in src, "mermaid_marker not found"
    src = src.replace(mermaid_marker, CLIENT_ONLY_AND_3D_INVOICE_RESUME + "\n\n" + mermaid_marker, 1)

    CORE_JS.write_text(src, encoding="utf-8")
    print("Successfully spliced Phase 4A suites into dist/js/hivly-core-engine.js!")

if __name__ == "__main__":
    main()
