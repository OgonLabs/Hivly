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

  function setupCareerAnd3dSuites(ctx) {
    const path = ctx.path;
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;
    // 3. 3D Model Viewers (/3d/*) — Real STL (ASCII+Binary), OBJ, PLY (ASCII+Binary), GLTF & GLB Parser
    if ((ctx.category === '3d' || path.includes('/3d/')) && !path.includes('stl-filament-calculator')) {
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
        let accentColor = '#1d6370', logoDataUrl = '';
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
          if (previewPaper.parentElement) {
            previewPaper.parentElement.setAttribute('data-paper-sheet', 'true');
            previewPaper.parentElement.style.backgroundColor = '#ffffff';
            previewPaper.parentElement.style.color = '#1f2733';
          }
          previewPaper.setAttribute('data-paper-sheet', 'true');
          previewPaper.innerHTML = `
            <div class="flex items-start justify-between gap-4">
              <div class="min-w-0">
                ${logoDataUrl ? `<img src="${logoDataUrl}" alt="Logo" class="h-10 mb-2 object-contain">` : ''}
                <p class="text-lg font-bold" style="color:#111827">${escapeHtml(st.fromName)}</p>
                <p class="whitespace-pre-line text-xs" style="color:#4b5563">${escapeHtml(st.fromAddr)}</p>
              </div>
              <div class="text-right">
                <p class="text-2xl font-extrabold uppercase tracking-tight" style="color:${accentColor}">${docTitle}</p>
                <p class="mt-1 text-xs font-mono" style="color:#4b5563">${escapeHtml(st.docNum)}</p>
              </div>
            </div>
            <div class="mt-6 flex justify-between gap-6 text-xs">
              <div><p class="text-[10px] font-semibold uppercase tracking-wider" style="color:#6b7280">Bill To</p><p class="font-bold text-sm mt-0.5" style="color:#111827">${escapeHtml(st.toName)}</p><p class="whitespace-pre-line" style="color:#4b5563">${escapeHtml(st.toAddr)}</p></div>
              <div class="text-right space-y-1">
                <div><span class="text-[10px] uppercase block" style="color:#6b7280">Issue Date</span><span class="font-semibold" style="color:#111827">${escapeHtml(st.issueDate)}</span></div>
                ${st.dueDate ? `<div><span class="text-[10px] uppercase block" style="color:#6b7280">Due Date</span><span class="font-semibold" style="color:#111827">${escapeHtml(st.dueDate)}</span></div>` : ''}
              </div>
            </div>
            <div class="mt-5 overflow-hidden rounded" style="border:1px solid #e5e7eb">
              <div class="px-2.5 py-1.5 text-[11px] font-semibold" style="display:grid;grid-template-columns:minmax(0,1fr) 3.5rem 5rem 6rem;gap:0.5rem;align-items:center;background-color:${accentColor};color:#ffffff">
                <span style="color:#ffffff">Description</span><span class="text-right" style="color:#ffffff">Qty</span><span class="text-right" style="color:#ffffff">Rate</span><span class="text-right" style="color:#ffffff">Amount</span>
              </div>
              ${st.rows.map(r => `<div class="px-2.5 py-2 text-xs" style="display:grid;grid-template-columns:minmax(0,1fr) 3.5rem 5rem 6rem;gap:0.5rem;align-items:center;border-bottom:1px solid #e5e7eb;color:#111827"><span class="break-words">${escapeHtml(r.desc)}</span><span class="text-right font-mono">${r.qty}</span><span class="text-right font-mono">${st.sym}${r.rate.toFixed(2)}</span><span class="text-right font-mono font-semibold">${st.sym}${r.amt.toFixed(2)}</span></div>`).join('')}
            </div>
            <div class="mt-4 ml-auto w-60 text-xs space-y-1">
              <div class="flex justify-between"><span style="color:#4b5563">Subtotal</span><span class="font-mono" style="color:#111827">${st.sym}${st.subtotal.toFixed(2)}</span></div>
              ${st.discount > 0 ? `<div class="flex justify-between"><span style="color:#4b5563">Discount</span><span class="font-mono" style="color:#111827">-${st.sym}${st.discount.toFixed(2)}</span></div>` : ''}
              ${st.taxPct > 0 ? `<div class="flex justify-between"><span style="color:#4b5563">${escapeHtml(st.taxLabel)} (${st.taxPct}%)</span><span class="font-mono" style="color:#111827">${st.sym}${st.taxAmt.toFixed(2)}</span></div>` : ''}
              <div class="flex justify-between border-t-2 pt-2 text-sm font-extrabold" style="border-color:${accentColor};color:${accentColor}"><span>Total (${st.cur})</span><span class="font-mono">${st.sym}${st.total.toFixed(2)}</span></div>
            </div>
            ${st.notes ? `<p class="mt-5 border-t pt-3 text-xs whitespace-pre-line" style="border-color:#e5e7eb;color:#4b5563">${escapeHtml(st.notes)}</p>` : ''}`;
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
          const sheet = island.querySelector('#invoice-preview-mount') || island.querySelector('[data-paper-sheet]');
          if (sheet) {
            const st = getInvoiceState();
            const fname = `${(st.docNum || 'invoice').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`;
            return exportExactElementPdf(sheet, fname, docTitle);
          }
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

    // 5. Resume & Career Suite (/resume/* — all 15 tools, Flagship Native-DOM Edition)
    if ((ctx.category === 'resume' || path.includes('/resume/')) && path !== '/resume/' && path !== '/resume') {
      const slug = ctx.tool || path;

      // Pure client-side selectable-text A4 PDF generator (zero external dependencies, zero watermarks)
      
      // Helper to dynamically load local PDFLib
      async function ensurePdfLib() {
        if (window.PDFLib) return window.PDFLib;
        return new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = '/js/pdf-lib.min.js';
          s.onload = () => resolve(window.PDFLib);
          s.onerror = reject;
          document.head.appendChild(s);
        });
      }

      // Vector print helper using isolated hidden iframe
      function printStyledDocument(sheetEl, title = 'Document') {
        const iframe = document.createElement('iframe');
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        document.body.appendChild(iframe);
        const doc = iframe.contentWindow.document;
        doc.open();
        doc.write(`<!DOCTYPE html><html><head><title>${escapeHtml(title)}</title>
        <style>
          @page { size: A4; margin: 0; }
          body { margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: #ffffff; color: #0f172a; }
          * { box-sizing: border-box; }
        </style></head><body>${sheetEl.innerHTML}</body></html>`);
        doc.close();
        setTimeout(() => {
          iframe.contentWindow.focus();
          iframe.contentWindow.print();
          setTimeout(() => iframe.remove(), 1200);
        }, 300);
      }

      // Styled High-Fidelity Resume PDF Generator matching chosen template
      async function exportStyledResumePdf(d, tplStyle, filename) {
        await ensurePdfLib();
        const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
        const doc = await PDFDocument.create();
        const page = doc.addPage([595.28, 841.89]); // A4
        const fReg = await doc.embedFont(StandardFonts.Helvetica);
        const fBold = await doc.embedFont(StandardFonts.HelveticaBold);

        const safe = s => String(s || '')
          .replace(/[\u2018\u2019]/g, "'")
          .replace(/[\u201C\u201D]/g, '"')
          .replace(/[\u2013\u2014]/g, '-')
          .replace(/\u2022/g, '*')
          .replace(/\u00b7/g, '|')
          .replace(/[^\x20-\x7E]/g, ' ');

        const contactParts = [d.email, d.phone, d.location, d.website, d.linkedin].filter(Boolean);

        if (tplStyle === 'sidebar') {
          // ------------------------------------
          // SIDEBAR TEMPLATE (Two-column layout)
          // ------------------------------------
          const sidebarWidth = 195;
          page.drawRectangle({
            x: 0,
            y: 0,
            width: sidebarWidth,
            height: 841.89,
            color: rgb(0.972, 0.980, 0.988) // #f8fafc
          });
          page.drawLine({
            start: { x: sidebarWidth, y: 0 },
            end: { x: sidebarWidth, y: 841.89 },
            thickness: 1,
            color: rgb(0.886, 0.910, 0.941) // #e2e8f0
          });

          // Left Sidebar Content (x: 20, max width 160)
          let leftY = 800;
          page.drawText(safe(d.name || 'Your Name'), { x: 20, y: leftY, size: 15, font: fBold, color: rgb(0.06, 0.09, 0.16) });
          leftY -= 17;
          page.drawText(safe(d.headline || 'Professional Title'), { x: 20, y: leftY, size: 9, font: fBold, color: rgb(0.06, 0.46, 0.43) });
          leftY -= 26;

          // Contact
          if (contactParts.length) {
            page.drawText('CONTACT', { x: 20, y: leftY, size: 8.5, font: fBold, color: rgb(0.06, 0.09, 0.16) });
            leftY -= 14;
            for (const c of contactParts) {
              page.drawText(safe(c), { x: 20, y: leftY, size: 7.5, font: fReg, color: rgb(0.2, 0.25, 0.33) });
              leftY -= 13;
            }
            leftY -= 14;
          }

          // Skills
          if (d.skills && d.skills.length) {
            page.drawText('SKILLS', { x: 20, y: leftY, size: 8.5, font: fBold, color: rgb(0.06, 0.09, 0.16) });
            leftY -= 16;
            let pillX = 20;
            for (const s of d.skills) {
              const textW = fBold.widthOfTextAtSize(safe(s), 7);
              const pillW = textW + 10;
              if (pillX + pillW > sidebarWidth - 15) {
                pillX = 20;
                leftY -= 17;
              }
              page.drawRectangle({
                x: pillX,
                y: leftY - 2,
                width: pillW,
                height: 13,
                color: rgb(0.886, 0.910, 0.941)
              });
              page.drawText(safe(s), { x: pillX + 5, y: leftY + 1.5, size: 7, font: fBold, color: rgb(0.06, 0.09, 0.16) });
              pillX += pillW + 5;
            }
            leftY -= 22;
          }

          // Education (in sidebar)
          if (d.edus && d.edus.length) {
            page.drawText('EDUCATION', { x: 20, y: leftY, size: 8.5, font: fBold, color: rgb(0.06, 0.09, 0.16) });
            leftY -= 15;
            for (const ed of d.edus) {
              page.drawText(safe(ed.degree || 'Degree'), { x: 20, y: leftY, size: 8, font: fBold, color: rgb(0.06, 0.09, 0.16) });
              leftY -= 11;
              if (ed.school) { page.drawText(safe(ed.school), { x: 20, y: leftY, size: 7.5, font: fReg, color: rgb(0.2, 0.25, 0.33) }); leftY -= 11; }
              const dates = [ed.start, ed.end].filter(Boolean).join(' - ');
              if (dates) { page.drawText(safe(dates), { x: 20, y: leftY, size: 7, font: fReg, color: rgb(0.4, 0.45, 0.55) }); leftY -= 11; }
              leftY -= 4;
            }
          }

          // Right Column Content (x: 215, width: 355)
          let rightY = 800;
          const rightX = 215;
          const rightW = 355;

          if (d.summary) {
            page.drawText('SUMMARY', { x: rightX, y: rightY, size: 9, font: fBold, color: rgb(0.06, 0.46, 0.43) });
            page.drawLine({ start: { x: rightX, y: rightY - 3 }, end: { x: rightX + rightW, y: rightY - 3 }, thickness: 0.5, color: rgb(0.886, 0.910, 0.941) });
            rightY -= 15;
            const words = safe(d.summary).split(/\s+/);
            let line = '';
            for (const w of words) {
              if (fReg.widthOfTextAtSize((line + ' ' + w).trim(), 8.5) > rightW && line) {
                page.drawText(line, { x: rightX, y: rightY, size: 8.5, font: fReg, color: rgb(0.12, 0.16, 0.22) });
                rightY -= 12;
                line = w;
              } else { line = (line + ' ' + w).trim(); }
            }
            if (line) { page.drawText(line, { x: rightX, y: rightY, size: 8.5, font: fReg, color: rgb(0.12, 0.16, 0.22) }); rightY -= 12; }
            rightY -= 12;
          }

          if (d.exps && d.exps.length) {
            page.drawText('EXPERIENCE', { x: rightX, y: rightY, size: 9, font: fBold, color: rgb(0.06, 0.46, 0.43) });
            page.drawLine({ start: { x: rightX, y: rightY - 3 }, end: { x: rightX + rightW, y: rightY - 3 }, thickness: 0.5, color: rgb(0.886, 0.910, 0.941) });
            rightY -= 15;

            for (const ex of d.exps) {
              const roleTitle = [ex.role, ex.company].filter(Boolean).join(' - ') || 'Role';
              page.drawText(safe(roleTitle), { x: rightX, y: rightY, size: 9.5, font: fBold, color: rgb(0.06, 0.09, 0.16) });
              const dateLoc = [ex.location, [ex.start, ex.end].filter(Boolean).join(' - ')].filter(Boolean).join(' | ');
              if (dateLoc) {
                const dateW = fReg.widthOfTextAtSize(safe(dateLoc), 7.5);
                page.drawText(safe(dateLoc), { x: Math.max(rightX + 180, rightX + rightW - dateW), y: rightY, size: 7.5, font: fReg, color: rgb(0.4, 0.45, 0.55) });
              }
              rightY -= 13;

              const bullets = (ex.achievements || ex.description || '').split('\n').map(l => l.trim()).filter(Boolean);
              for (const b of bullets) {
                const cleanB = b.replace(/^[•\-*]\s*/, '');
                const bWords = cleanB.split(/\s+/);
                let bLine = '';
                let first = true;
                for (const bw of bWords) {
                  if (fReg.widthOfTextAtSize((bLine + ' ' + bw).trim(), 8) > rightW - 14 && bLine) {
                    page.drawText((first ? '* ' : '  ') + bLine, { x: rightX + 6, y: rightY, size: 8, font: fReg, color: rgb(0.12, 0.16, 0.22) });
                    rightY -= 11.5;
                    bLine = bw;
                    first = false;
                  } else { bLine = (bLine + ' ' + bw).trim(); }
                }
                if (bLine) {
                  page.drawText((first ? '* ' : '  ') + bLine, { x: rightX + 6, y: rightY, size: 8, font: fReg, color: rgb(0.12, 0.16, 0.22) });
                  rightY -= 11.5;
                }
              }
              rightY -= 6;
            }
          }

          if (d.projs && d.projs.length) {
            page.drawText('PROJECTS', { x: rightX, y: rightY, size: 9, font: fBold, color: rgb(0.06, 0.46, 0.43) });
            page.drawLine({ start: { x: rightX, y: rightY - 3 }, end: { x: rightX + rightW, y: rightY - 3 }, thickness: 0.5, color: rgb(0.886, 0.910, 0.941) });
            rightY -= 15;
            for (const pr of d.projs) {
              page.drawText(safe(pr.name || 'Project'), { x: rightX, y: rightY, size: 8.5, font: fBold, color: rgb(0.06, 0.09, 0.16) });
              if (pr.link) page.drawText(safe(' | ' + pr.link), { x: rightX + fBold.widthOfTextAtSize(safe(pr.name || 'Project'), 8.5) + 4, y: rightY, size: 7.5, font: fReg, color: rgb(0.4, 0.45, 0.55) });
              rightY -= 12;
              if (pr.description) {
                page.drawText(safe(pr.description), { x: rightX + 6, y: rightY, size: 8, font: fReg, color: rgb(0.2, 0.25, 0.33) });
                rightY -= 12;
              }
            }
          }

        } else if (tplStyle === 'modern') {
          // ------------------------------------
          // MODERN TEMPLATE (Dark Top Banner)
          // ------------------------------------
          const bannerHeight = 90;
          page.drawRectangle({
            x: 0,
            y: 841.89 - bannerHeight,
            width: 595.28,
            height: bannerHeight,
            color: rgb(0.06, 0.09, 0.16) // #0f172a
          });

          page.drawText(safe(d.name || 'Your Name'), { x: 36, y: 805, size: 18, font: fBold, color: rgb(1, 1, 1) });
          page.drawText(safe(d.headline || 'Professional Title'), { x: 36, y: 787, size: 10, font: fBold, color: rgb(0.984, 0.749, 0.141) }); // #fbbf24
          page.drawText(safe(contactParts.join('  |  ')), { x: 36, y: 765, size: 8, font: fReg, color: rgb(0.796, 0.835, 0.882) });

          let y = 725;
          const startX = 36;
          const contentW = 523;
          const teal = rgb(0.06, 0.46, 0.43);

          if (d.summary) {
            page.drawText('SUMMARY', { x: startX, y, size: 9.5, font: fBold, color: teal });
            page.drawLine({ start: { x: startX, y: y - 3 }, end: { x: startX + contentW, y: y - 3 }, thickness: 0.8, color: teal });
            y -= 16;
            const words = safe(d.summary).split(/\s+/);
            let line = '';
            for (const w of words) {
              if (fReg.widthOfTextAtSize((line + ' ' + w).trim(), 9) > contentW && line) {
                page.drawText(line, { x: startX, y, size: 9, font: fReg, color: rgb(0.12, 0.16, 0.22) });
                y -= 13;
                line = w;
              } else { line = (line + ' ' + w).trim(); }
            }
            if (line) { page.drawText(line, { x: startX, y, size: 9, font: fReg, color: rgb(0.12, 0.16, 0.22) }); y -= 13; }
            y -= 12;
          }

          if (d.exps && d.exps.length) {
            page.drawText('EXPERIENCE', { x: startX, y, size: 9.5, font: fBold, color: teal });
            page.drawLine({ start: { x: startX, y: y - 3 }, end: { x: startX + contentW, y: y - 3 }, thickness: 0.8, color: teal });
            y -= 16;
            for (const ex of d.exps) {
              const roleTitle = [ex.role, ex.company].filter(Boolean).join(' - ') || 'Role';
              page.drawText(safe(roleTitle), { x: startX, y, size: 9.5, font: fBold, color: rgb(0.06, 0.09, 0.16) });
              const dateLoc = [ex.location, [ex.start, ex.end].filter(Boolean).join(' - ')].filter(Boolean).join(' | ');
              if (dateLoc) {
                const dateW = fReg.widthOfTextAtSize(safe(dateLoc), 8);
                page.drawText(safe(dateLoc), { x: startX + contentW - dateW, y, size: 8, font: fReg, color: rgb(0.4, 0.45, 0.55) });
              }
              y -= 14;
              const bullets = (ex.achievements || ex.description || '').split('\n').map(l => l.trim()).filter(Boolean);
              for (const b of bullets) {
                page.drawText('* ' + safe(b.replace(/^[•\-*]\s*/, '')), { x: startX + 8, y, size: 8.5, font: fReg, color: rgb(0.12, 0.16, 0.22) });
                y -= 12;
              }
              y -= 6;
            }
          }

          if (d.edus && d.edus.length) {
            page.drawText('EDUCATION', { x: startX, y, size: 9.5, font: fBold, color: teal });
            page.drawLine({ start: { x: startX, y: y - 3 }, end: { x: startX + contentW, y: y - 3 }, thickness: 0.8, color: teal });
            y -= 16;
            for (const ed of d.edus) {
              page.drawText(safe(ed.degree || 'Degree') + (ed.school ? ' - ' + safe(ed.school) : ''), { x: startX, y, size: 9, font: fBold, color: rgb(0.06, 0.09, 0.16) });
              const dStr = [ed.location, [ed.start, ed.end].filter(Boolean).join(' - ')].filter(Boolean).join(' | ');
              if (dStr) {
                const dW = fReg.widthOfTextAtSize(safe(dStr), 8);
                page.drawText(safe(dStr), { x: startX + contentW - dW, y, size: 8, font: fReg, color: rgb(0.4, 0.45, 0.55) });
              }
              y -= 15;
            }
          }

          if (d.skills && d.skills.length) {
            page.drawText('SKILLS', { x: startX, y, size: 9.5, font: fBold, color: teal });
            page.drawLine({ start: { x: startX, y: y - 3 }, end: { x: startX + contentW, y: y - 3 }, thickness: 0.8, color: teal });
            y -= 16;
            page.drawText(safe(d.skills.join('  |  ')), { x: startX, y, size: 8.5, font: fReg, color: rgb(0.12, 0.16, 0.22) });
          }

        } else {
          // ------------------------------------
          // CLASSIC / COMPACT TEMPLATES
          // ------------------------------------
          const isCompact = tplStyle === 'compact';
          const accentColor = isCompact ? rgb(0.114, 0.306, 0.847) : rgb(0.067, 0.094, 0.153);
          const startX = 40;
          const contentW = 515;
          let y = 800;

          page.drawText(safe(d.name || 'Your Name'), { x: startX, y, size: isCompact ? 15 : 18, font: fBold, color: rgb(0.06, 0.09, 0.16) });
          y -= isCompact ? 15 : 18;
          page.drawText(safe(d.headline || 'Professional Title'), { x: startX, y, size: isCompact ? 8.5 : 9.5, font: fBold, color: accentColor });
          y -= 14;
          page.drawText(safe(contactParts.join('  |  ')), { x: startX, y, size: 8, font: fReg, color: rgb(0.3, 0.35, 0.45) });
          y -= 10;
          page.drawLine({ start: { x: startX, y }, end: { x: startX + contentW, y }, thickness: isCompact ? 1.5 : 1, color: accentColor });
          y -= 16;

          const renderSection = (title, itemsCallback) => {
            page.drawText(title, { x: startX, y, size: 9, font: fBold, color: accentColor });
            page.drawLine({ start: { x: startX, y: y - 2 }, end: { x: startX + contentW, y: y - 2 }, thickness: 0.5, color: rgb(0.85, 0.88, 0.92) });
            y -= 14;
            itemsCallback();
            y -= isCompact ? 8 : 12;
          };

          if (d.summary) {
            renderSection('SUMMARY', () => {
              const words = safe(d.summary).split(/\s+/);
              let line = '';
              for (const w of words) {
                if (fReg.widthOfTextAtSize((line + ' ' + w).trim(), 8.5) > contentW && line) {
                  page.drawText(line, { x: startX, y, size: 8.5, font: fReg, color: rgb(0.12, 0.16, 0.22) });
                  y -= 12;
                  line = w;
                } else { line = (line + ' ' + w).trim(); }
              }
              if (line) { page.drawText(line, { x: startX, y, size: 8.5, font: fReg, color: rgb(0.12, 0.16, 0.22) }); y -= 12; }
            });
          }

          if (d.exps && d.exps.length) {
            renderSection('EXPERIENCE', () => {
              for (const ex of d.exps) {
                const roleTitle = [ex.role, ex.company].filter(Boolean).join(' - ') || 'Role';
                page.drawText(safe(roleTitle), { x: startX, y, size: 9, font: fBold, color: rgb(0.06, 0.09, 0.16) });
                const dateLoc = [ex.location, [ex.start, ex.end].filter(Boolean).join(' - ')].filter(Boolean).join(' | ');
                if (dateLoc) {
                  const dateW = fReg.widthOfTextAtSize(safe(dateLoc), 7.5);
                  page.drawText(safe(dateLoc), { x: startX + contentW - dateW, y, size: 7.5, font: fReg, color: rgb(0.4, 0.45, 0.55) });
                }
                y -= 12;
                const bullets = (ex.achievements || ex.description || '').split('\n').map(l => l.trim()).filter(Boolean);
                for (const b of bullets) {
                  page.drawText('* ' + safe(b.replace(/^[•\-*]\s*/, '')), { x: startX + 6, y, size: 8, font: fReg, color: rgb(0.12, 0.16, 0.22) });
                  y -= 11;
                }
                y -= 4;
              }
            });
          }

          if (d.edus && d.edus.length) {
            renderSection('EDUCATION', () => {
              for (const ed of d.edus) {
                page.drawText(safe(ed.degree || 'Degree') + (ed.school ? ' - ' + safe(ed.school) : ''), { x: startX, y, size: 8.5, font: fBold, color: rgb(0.06, 0.09, 0.16) });
                const dStr = [ed.location, [ed.start, ed.end].filter(Boolean).join(' - ')].filter(Boolean).join(' | ');
                if (dStr) {
                  const dW = fReg.widthOfTextAtSize(safe(dStr), 7.5);
                  page.drawText(safe(dStr), { x: startX + contentW - dW, y, size: 7.5, font: fReg, color: rgb(0.4, 0.45, 0.55) });
                }
                y -= 13;
              }
            });
          }

          if (d.skills && d.skills.length) {
            renderSection('SKILLS', () => {
              page.drawText(safe(d.skills.join('  |  ')), { x: startX, y, size: 8, font: fReg, color: rgb(0.12, 0.16, 0.22) });
              y -= 11;
            });
          }
        }

        const pdfBytes = await doc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), filename || 'resume.pdf');
      }

      function downloadCleanPdf(docTitle, lines, filename) {
        const sanitizePdf = s => String(s || '')
          .replace(/[\u2018\u2019]/g, "'")
          .replace(/[\u201C\u201D]/g, '"')
          .replace(/[\u2013\u2014]/g, '-')
          .replace(/\u2022/g, '*')
          .replace(/\u00b7/g, '|')
          .replace(/[^\x20-\x7E]/g, ' ')
          .replace(/\\/g, '\\\\')
          .replace(/\(/g, '\\(')
          .replace(/\)/g, '\\)');

        // Word-wrap lines to ~88 chars
        const wrapped = [];
        lines.forEach(rawLine => {
          const str = String(rawLine ?? '');
          if (!str.trim()) { wrapped.push({ text: '', bold: false, size: 10 }); return; }
          const isH1 = str.startsWith('# ');
          const isH2 = str.startsWith('## ');
          const clean = isH1 ? str.slice(2) : (isH2 ? str.slice(3) : str);
          const maxLen = isH1 ? 58 : (isH2 ? 72 : 88);
          const words = clean.split(/\s+/);
          let cur = '';
          words.forEach(w => {
            if ((cur + ' ' + w).trim().length > maxLen && cur) {
              wrapped.push({ text: cur, bold: isH1 || isH2, size: isH1 ? 16 : (isH2 ? 11.5 : 10) });
              cur = w;
            } else {
              cur = (cur + ' ' + w).trim();
            }
          });
          if (cur) wrapped.push({ text: cur, bold: isH1 || isH2, size: isH1 ? 16 : (isH2 ? 11.5 : 10) });
        });

        // Paginate (~48 lines per A4 page)
        const pages = [];
        let curPage = [];
        let y = 785;
        wrapped.forEach(item => {
          const step = item.size >= 15 ? 22 : (item.size >= 11 ? 18 : 14);
          if (y - step < 52 && curPage.length) {
            pages.push(curPage);
            curPage = [];
            y = 785;
          }
          curPage.push({ ...item, y });
          y -= step;
        });
        if (!curPage.length) curPage.push({ text: docTitle || 'Document', bold: true, size: 14, y: 785 });
        pages.push(curPage);

        // Assemble valid PDF 1.4 objects
        const objs = [];
        // 1: Catalog, 2: Pages, 3: Font Regular, 4: Font Bold
        objs.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj');
        const pageObjIds = pages.map((_, idx) => 5 + idx * 2);
        objs.push(`2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map(id => id + ' 0 R').join(' ')}] /Count ${pages.length} >>\nendobj`);
        objs.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj');
        objs.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj');

        pages.forEach((pItems, idx) => {
          const pageId = 5 + idx * 2;
          const streamId = pageId + 1;
          const cmds = ['BT'];
          pItems.forEach(it => {
            if (!it.text) return;
            cmds.push(`/${it.bold ? 'F2' : 'F1'} ${it.size} Tf`);
            cmds.push(`1 0 0 1 54 ${it.y} Tm`);
            cmds.push(`(${sanitizePdf(it.text)}) Tj`);
          });
          cmds.push('ET');
          const streamBody = cmds.join('\n');
          objs.push(`${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${streamId} 0 R >>\nendobj`);
          objs.push(`${streamId} 0 obj\n<< /Length ${streamBody.length} >>\nstream\n${streamBody}\nendstream\nendobj`);
        });

        let pdf = '%PDF-1.4\n';
        const offsets = [0];
        objs.forEach(o => {
          offsets.push(pdf.length);
          pdf += o + '\n';
        });
        const xrefStart = pdf.length;
        pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
        for (let i = 1; i < offsets.length; i++) {
          pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
        }
        pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
        downloadFile(pdf, filename || 'document.pdf', 'application/pdf');
      }

      // Helper to read labeled field inside a form column
      function fieldByLabel(root, regex, fallback = '') {
        for (const lbl of root.querySelectorAll('label')) {
          const span = lbl.querySelector('span');
          const inp = lbl.querySelector('input, textarea, select');
          if (span && inp && regex.test(span.textContent || '')) {
            return (inp.value || '').trim() || fallback;
          }
        }
        return fallback;
      }

      // 5A. ATS Resume Checker & Resume Keyword Scanner
      if (slug.includes('ats-resume-checker') || slug.includes('resume-keyword-scanner')) {
        const tas = island.querySelectorAll('textarea');
        let statusEl = island.querySelector('#ats-live-panel') || island.querySelector('p.border-dashed');
        if (!statusEl) {
          statusEl = document.createElement('div');
          island.appendChild(statusEl);
        }
        statusEl.id = 'ats-live-panel';
        const stop = new Set(['the','and','for','with','that','this','from','your','you','are','was','were','have','has','had','will','our','their','into','about','over','more','than','who','what','when','where','can','all','any','not','but','work','team','role','years','experience','using','able','must','plus']);
        const analyzeAts = () => {
          const resRaw = tas[0]?.value || '';
          const jdRaw = tas[1]?.value || '';
          const resTxt = resRaw.toLowerCase();
          const jdTxt = jdRaw.toLowerCase();
          const tokenize = s => [...new Set((s.match(/[a-z][a-z0-9+#.-]{2,}/g) || []).filter(w => !stop.has(w)))];
          const jdWords = tokenize(jdTxt);
          const resSet = new Set(tokenize(resTxt));
          const matched = jdWords.filter(w => resSet.has(w));
          const missing = jdWords.filter(w => !resSet.has(w)).slice(0, 20);
          const pct = jdWords.length ? Math.round((matched.length / jdWords.length) * 100) : (resSet.size ? 65 : 0);
          const wc = resTxt.trim() ? resTxt.trim().split(/\s+/).length : 0;
          const hasMetrics = /\d+%|\$\d+|\b\d+\+?\s*(?:users|clients|customers|projects|teams|months|years|revenue)/i.test(resRaw);
          const sections = ['summary', 'experience', 'education', 'skills'].map(sec => ({
            sec,
            ok: new RegExp('\\b' + sec + '\\b', 'i').test(resRaw)
          }));
          statusEl.className = 'mt-5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-5 space-y-4 text-left';
          statusEl.innerHTML = `
            <div class="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">ATS Keyword Match Score</span>
                <p class="text-3xl font-extrabold text-[var(--accent)]">${pct}%</p>
              </div>
              <div class="text-xs text-[var(--muted)] space-y-1">
                <div>Resume length: <strong class="text-[var(--ink)]">${wc} words</strong> (${wc >= 350 && wc <= 850 ? 'Ideal 400–800 range ✓' : 'Aim for 400–800 words'})</div>
                <div>Quantified impact: <strong class="text-[var(--ink)]">${hasMetrics ? 'Detected (%, $, numbers) ✓' : 'Add measurable % or $ results'}</strong></div>
                <div>Sections detected: ${sections.map(s => `<span class="inline-block mr-1.5 font-semibold ${s.ok ? 'text-[var(--accent)]' : 'opacity-60'}">${s.ok ? '✓' : '○'} ${s.sec}</span>`).join('')}</div>
              </div>
            </div>
            <div>
              <span class="text-xs font-bold text-[var(--ink)] block mb-1.5">Matched JD Keywords (${matched.length}):</span>
              <div class="flex flex-wrap gap-1.5">${matched.slice(0, 24).map(w => `<span class="px-2.5 py-0.5 rounded-md border border-[var(--rule)] bg-[var(--card)] text-[var(--accent)] text-xs font-mono font-semibold">${escapeHtml(w)}</span>`).join('') || '<span class="text-xs text-[var(--muted)]">Paste both your resume and a job description above to compare keywords live.</span>'}</div>
            </div>
            <div>
              <span class="text-xs font-bold text-[var(--ink)] block mb-1.5">Missing Target Keywords (${missing.length}):</span>
              <div class="flex flex-wrap gap-1.5">${missing.map(w => `<span class="px-2.5 py-0.5 rounded-md border border-[var(--rule)] bg-[var(--paper-2)] text-[var(--ink)] text-xs font-mono">${escapeHtml(w)}</span>`).join('') || `<span class="text-xs text-[var(--muted)]">${jdWords.length ? 'All target keywords covered!' : 'Waiting for job description…'}</span>`}</div>
            </div>`;
        };
        tas.forEach(t => t.addEventListener('input', analyzeAts));
        analyzeAts();
        return;
      }

      // 5B. Action Verbs Filter & Copy
      if (slug.includes('action-verbs')) {
        const filterInp = island.querySelector('input');
        const cards = Array.from(island.querySelectorAll('.grid > div'));
        let statusLine = island.querySelector('#av-count-line');
        if (!statusLine && filterInp) {
          statusLine = document.createElement('p');
          statusLine.id = 'av-count-line';
          statusLine.className = 'mt-2 text-xs text-[var(--muted)]';
          filterInp.parentElement.appendChild(statusLine);
        }
        island.querySelectorAll('button').forEach(btn => {
          const txt = (btn.textContent || '').trim();
          if (/copy/i.test(txt)) {
            btn.onclick = () => {
              const card = btn.closest('.rounded-2xl');
              const verbs = Array.from(card?.querySelectorAll('button') || []).filter(b => b !== btn && b.style.display !== 'none').map(b => b.textContent.trim()).join(', ');
              copyText(verbs, btn);
            };
          } else {
            btn.onclick = () => copyText(txt, btn);
          }
        });
        const updateVerbs = () => {
          const q = (filterInp?.value || '').trim().toLowerCase();
          let totalVis = 0;
          cards.forEach(card => {
            let vis = 0;
            card.querySelectorAll('button').forEach(b => {
              if (/copy/i.test(b.textContent || '')) return;
              const match = !q || b.textContent.toLowerCase().includes(q);
              b.style.display = match ? '' : 'none';
              if (match) { vis++; totalVis++; }
            });
            card.style.display = !q || vis > 0 ? '' : 'none';
          });
          if (statusLine) statusLine.textContent = q ? `Showing ${totalVis} action verbs matching "${filterInp.value}" — click any verb to copy.` : `Showing all ${totalVis} power action verbs — click any verb to copy.`;
        };
        if (filterInp) filterInp.addEventListener('input', updateVerbs);
        updateVerbs();
        return;
      }

      // 5C. Resignation Letter ("Leave Company") & Cover Letter Generators — Native Column 2 Live Paper Sheet
      if (slug.includes('resignation-letter') || slug.includes('cover-letter')) {
        const isResign = slug.includes('resignation-letter');
        const cols = island.querySelector('.grid.gap-6') || island.firstElementChild;
        const formCol = cols?.children[0];
        const previewCol = cols?.children[1];
        if (!formCol || !previewCol) return;

        // Remove any old duplicate output box if present
        island.querySelector('#resume-gen-output')?.remove();

        const bodyHeader = Array.from(formCol.querySelectorAll('h3')).find(h => /letter body/i.test(h.textContent || ''));
        const allTas = Array.from(formCol.querySelectorAll('textarea'));
        const bodyTa = bodyHeader ? (allTas[allTas.length - 1] || null) : null;
        let userEditedBody = false;

        // Track manual edits when an explicit Letter body textarea exists (resignation-letter)
        if (bodyTa) {
          bodyTa.addEventListener('input', () => {
            userEditedBody = true;
            renderLetter(false);
          });
        }

        // Add subtle "Reset to auto-draft" button right next to Letter body heading
        if (bodyHeader && !formCol.querySelector('#redraft-btn')) {
          const wrap = document.createElement('div');
          wrap.className = 'mb-2 flex items-center justify-between gap-2';
          bodyHeader.parentNode.insertBefore(wrap, bodyHeader);
          wrap.appendChild(bodyHeader);
          bodyHeader.className = 'text-sm font-bold';
          const rdBtn = document.createElement('button');
          rdBtn.id = 'redraft-btn';
          rdBtn.type = 'button';
          rdBtn.className = 'text-xs font-semibold text-[var(--accent)] hover:underline';
          rdBtn.textContent = '↻ Re-draft from fields';
          rdBtn.onclick = () => {
            userEditedBody = false;
            renderLetter(true);
          };
          wrap.appendChild(rdBtn);
        }

        function buildAutoBody() {
          if (isResign) {
            const role = fieldByLabel(formCol, /job title/i, 'Product Designer');
            const company = fieldByLabel(formCol, /company/i, 'Northwind Software');
            const lastDay = fieldByLabel(formCol, /last working day/i, '');
            const reason = fieldByLabel(formCol, /reason/i, '');
            const p1 = `Please accept this letter as formal notice of my resignation from my position as ${role} at ${company}${lastDay ? ', with my final working day being ' + lastDay : ''}. I will gladly honour the notice period set out in my agreement${reason ? ' as I ' + reason.replace(/^to\s+/i, 'prepare to ') : ''}.`;
            const p2 = `Thank you sincerely for the mentorship, trust, and opportunities for growth during my time at ${company}. I have genuinely valued working alongside the team and am proud of what we accomplished together.`;
            const p3 = `Over the remainder of my notice period, I am committed to ensuring a smooth, thorough handover—documenting active projects, wrapping up deliverables, and supporting whoever steps into my responsibilities.`;
            return `${p1}\n\n${p2}\n\n${p3}`;
          } else {
            const role = fieldByLabel(formCol, /role|job title|position/i, 'Product Designer');
            const company = fieldByLabel(formCol, /company/i, 'Northwind Software');
            const where = fieldByLabel(formCol, /where|found|board/i, '');
            const win = fieldByLabel(formCol, /achievement|highlight|proud|experience|strength/i, '');
            const why = fieldByLabel(formCol, /why|drawn|interest/i, '');
            const p1 = `I am writing to apply for the ${role} role at ${company}${where ? ', which I saw posted on ' + where : ''}. With hands-on experience delivering thoughtful, high-impact work across cross-functional teams, I would love to bring that same execution to ${company}.`;
            const p2 = win
              ? `In my recent work, I have ${win.replace(/^(?:in my recent work,?\s*)?(?:i\s+have\s+|i've\s+)?/i, '').replace(/\.+$/, '')}. I focus on measurable outcomes, clear communication, and shipping reliable solutions that make a tangible difference for users and teammates.`
              : `In my recent roles, I have led projects from initial discovery to shipped production results—balancing speed, quality, and measurable impact across product and engineering stakeholders.`;
            const p3 = why
              ? `What draws me to ${company} is ${why.replace(/^(?:what\s+(?:draws|excites)\s+me\s+(?:to|about)\s+[^ ]+\s+is\s+)/i, '').replace(/\.+$/, '')}. Thank you for your time and consideration—I would welcome the chance to discuss how I can contribute to your team.`
              : `Thank you for considering my application. I admire ${company}'s focus on craft and customer value, and I would welcome the opportunity to discuss how my background aligns with your goals.`;
            return `${p1}\n\n${p2}\n\n${p3}`;
          }
        }

        // Build stable toolbar ONCE so blur/change never recreates buttons mid-click!
        previewCol.innerHTML = `
          <div class="space-y-3 lg:sticky lg:top-20">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Live Preview</span>
                <span id="ltr-wc-badge" class="ml-2 text-xs font-mono text-[var(--muted)]"></span>
              </div>
              <div class="flex items-center gap-2">
                <button type="button" id="ltr-copy-btn" class="inline-flex items-center gap-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3.5 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)]">Copy Letter</button>
                <button type="button" id="ltr-pdf-btn" class="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Download PDF</button>
              </div>
            </div>
            <div id="ltr-paper-mount" data-paper-sheet="true" class="rounded-xl p-6 sm:p-8 space-y-4"></div>
            <p class="text-center text-xs text-[var(--muted)]">Built privately in your browser · Zero watermark · Ready to send</p>
          </div>`;

        let latestPlainText = '';
        let latestPdfLines = [];
        previewCol.querySelector('#ltr-copy-btn').onclick = e => copyText(latestPlainText, e.currentTarget);
        
        previewCol.querySelector('#ltr-pdf-btn').onclick = () => {
          const mount = previewCol.querySelector('#ltr-paper-mount');
          if (mount) {
            exportExactElementPdf(mount, isResign ? 'resignation-letter.pdf' : 'cover-letter.pdf', isResign ? 'Resignation Letter' : 'Cover Letter');
          }
        };
        const ltrPrintBtn = previewCol.querySelector('#ltr-print-btn');
        if (ltrPrintBtn) {
          ltrPrintBtn.onclick = () => {
            const mount = previewCol.querySelector('#ltr-paper-mount');
            if (mount) printStyledDocument(mount, isResign ? 'Resignation Letter' : 'Cover Letter');
          };
        }


        function renderLetter(syncBody = true) {
          const name = fieldByLabel(formCol, /your name|full name/i, 'Jordan Avery');
          const role = fieldByLabel(formCol, /job title|role|position/i, 'Product Designer');
          const email = fieldByLabel(formCol, /email/i, 'jordan.avery@email.com');
          const phone = fieldByLabel(formCol, /phone/i, '(555) 123-4567');
          const company = fieldByLabel(formCol, /company/i, 'Northwind Software');
          const mgr = fieldByLabel(formCol, /manager|recipient|hiring/i, isResign ? 'Ms. Lee' : 'Hiring Manager');
          const todayStr = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

          if (bodyTa && syncBody && !userEditedBody) {
            bodyTa.value = buildAutoBody();
          }
          const bodyText = (bodyTa?.value || buildAutoBody()).trim();
          const paragraphs = bodyText.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
          const signOff = isResign ? 'Warm regards,' : 'Sincerely,';
          latestPlainText = `${name}${role ? ' — ' + role : ''}\n${[email, phone].filter(Boolean).join(' · ')}\n\n${todayStr}\n\nDear ${mgr},\n\n${paragraphs.join('\n\n')}\n\n${signOff}\n${name}`;
          latestPdfLines = [
            '# ' + name,
            [role, email, phone].filter(Boolean).join('  |  '),
            '',
            todayStr,
            `To: ${mgr}${company ? ', ' + company : ''}`,
            '',
            `Dear ${mgr},`,
            '',
            ...paragraphs.flatMap(p => [p, '']),
            signOff,
            name
          ];
          const wordCount = bodyText.split(/\s+/).filter(Boolean).length;
          const wcEl = previewCol.querySelector('#ltr-wc-badge');
          if (wcEl) wcEl.textContent = `${wordCount} words`;

          const mount = previewCol.querySelector('#ltr-paper-mount');
          if (mount) {
            mount.innerHTML = `
              <div style="border-bottom: 2px solid #e5e7eb; padding-bottom: 12px;">
                <h2 style="font-size: 1.35rem; font-weight: 800; margin: 0; color: #0f172a;">${escapeHtml(name)}</h2>
                <p class="paper-muted" style="font-size: 0.8rem; margin-top: 2px;">${escapeHtml([role, email, phone].filter(Boolean).join(' · '))}</p>
              </div>
              <div class="paper-muted" style="font-size: 0.8rem;">
                <div>${escapeHtml(todayStr)}</div>
                <div style="margin-top: 2px; font-weight: 600; color: #1f2937;">To: ${escapeHtml(mgr)}${company ? ', ' + escapeHtml(company) : ''}</div>
              </div>
              <p style="font-size: 0.875rem; font-weight: 600; color: #111827;">Dear ${escapeHtml(mgr)},</p>
              <div style="font-size: 0.85rem; line-height: 1.65; color: #1f2937;" class="space-y-3">
                ${paragraphs.map(p => `<p style="color:#1f2937; white-space: pre-line;">${escapeHtml(p)}</p>`).join('')}
              </div>
              <div style="padding-top: 10px; font-size: 0.85rem; color: #111827;">
                <p style="color:#374151;">${signOff}</p>
                <p style="font-weight: 700; margin-top: 6px; color:#0f172a;">${escapeHtml(name)}</p>
              </div>`;
          }
        }

        formCol.querySelectorAll('input, select, textarea').forEach(inp => {
          if (inp === bodyTa) return;
          inp.addEventListener('input', () => renderLetter(true));
          inp.addEventListener('change', () => renderLetter(true));
        });
        renderLetter(true);
        return;
      }

      // 5D. Reference Page Maker — Native Column 2 Live Paper Sheet + "+ Add another reference"
      if (slug.includes('reference-page')) {
        const cols = island.querySelector('.grid.gap-6') || island.firstElementChild;
        const formCol = cols?.children[0];
        const previewCol = cols?.children[1];
        if (!formCol || !previewCol) return;
        island.querySelector('#resume-gen-output')?.remove();

        const addRefBtn = Array.from(formCol.querySelectorAll('button')).find(b => /add another reference/i.test(b.textContent || ''));

        previewCol.innerHTML = `
          <div class="space-y-3 lg:sticky lg:top-20">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span id="ref-count-badge" class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Live Reference Sheet</span>
              <div class="flex items-center gap-2">
                <button type="button" id="ref-copy-btn" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3.5 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)]">Copy</button>
                <button type="button" id="ref-pdf-btn" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Download PDF</button>
              </div>
            </div>
            <div id="ref-sheet-mount" data-paper-sheet="true" class="rounded-xl p-6 sm:p-8 space-y-5"></div>
          </div>`;

        let latestRefPlain = '';
        let latestRefPdf = [];
        previewCol.querySelector('#ref-copy-btn').onclick = e => copyText(latestRefPlain, e.currentTarget);
        
        previewCol.querySelector('#ref-pdf-btn').onclick = () => {
          const mount = previewCol.querySelector('#ref-sheet-mount');
          if (mount) {
            exportExactElementPdf(mount, 'professional-references.pdf', 'Professional References');
          }
        };
        const refPrintBtn = previewCol.querySelector('#ref-print-btn');
        if (refPrintBtn) {
          refPrintBtn.onclick = () => {
            const mount = previewCol.querySelector('#ref-sheet-mount');
            if (mount) printStyledDocument(mount, 'Professional References');
          };
        }


        function renderRefs() {
          const topLabels = Array.from(formCol.querySelectorAll('label')).slice(0, 4);
          const getLblVal = (lbl, fb) => {
            const inp = lbl?.querySelector('input');
            return (inp?.value || inp?.placeholder || fb).trim();
          };
          const candName = getLblVal(topLabels[0], 'Jordan Avery');
          const candEmail = getLblVal(topLabels[1], 'jordan.avery@email.com');
          const candPhone = getLblVal(topLabels[2], '(555) 123-4567');
          const candLoc = getLblVal(topLabels[3], 'Austin, TX');

          // Collect reference cards (each sub-card with 6 inputs)
          const refInputs = Array.from(formCol.querySelectorAll('input')).slice(4);
          const refs = [];
          for (let i = 0; i < refInputs.length; i += 6) {
            const chunk = refInputs.slice(i, i + 6);
            if (!chunk.length) break;
            const rName = (chunk[0]?.value || chunk[0]?.placeholder || `Reference ${refs.length + 1}`).trim();
            const rTitle = (chunk[1]?.value || chunk[1]?.placeholder || 'Engineering Manager').trim();
            const rComp = (chunk[2]?.value || chunk[2]?.placeholder || 'Northwind Software').trim();
            const rRel = (chunk[3]?.value || chunk[3]?.placeholder || 'Direct Manager').trim();
            const rEmail = (chunk[4]?.value || chunk[4]?.placeholder || 'manager@company.com').trim();
            const rPhone = (chunk[5]?.value || chunk[5]?.placeholder || '(555) 987-6543').trim();
            refs.push({ rName, rTitle, rComp, rRel, rEmail, rPhone });
          }

          latestRefPlain = [
            `${candName} — Professional References`,
            [candEmail, candPhone, candLoc].filter(Boolean).join(' · '),
            '',
            ...refs.map((r, idx) => `${idx + 1}. ${r.rName}\n   ${r.rTitle}, ${r.rComp} (${r.rRel})\n   ${[r.rEmail, r.rPhone].filter(Boolean).join(' · ')}`)
          ].join('\n');
          latestRefPdf = [
            '# ' + candName,
            [candEmail, candPhone, candLoc].filter(Boolean).join('  |  '),
            '',
            '## PROFESSIONAL REFERENCES',
            '',
            ...refs.flatMap((r, idx) => [
              `## ${idx + 1}. ${r.rName} - ${r.rTitle}, ${r.rComp}`,
              `Relationship: ${r.rRel}`,
              `Contact: ${[r.rEmail, r.rPhone].filter(Boolean).join('  |  ')}`,
              ''
            ])
          ];
          const bEl = previewCol.querySelector('#ref-count-badge');
          if (bEl) bEl.textContent = `Live Reference Sheet (${refs.length})`;
          const mount = previewCol.querySelector('#ref-sheet-mount');
          if (mount) {
            mount.innerHTML = `
              <div style="border-bottom: 2px solid #0f172a; padding-bottom: 12px;">
                <h2 style="font-size: 1.35rem; font-weight: 800; color: #0f172a; margin: 0;">${escapeHtml(candName)}</h2>
                <p class="paper-muted" style="font-size: 0.8rem; margin-top: 3px;">${escapeHtml([candEmail, candPhone, candLoc].filter(Boolean).join(' · '))}</p>
              </div>
              <p style="font-size: 0.72rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #b45309;">Professional References</p>
              <div class="space-y-4">
                ${refs.map(r => `
                  <div style="border-left: 3px solid #fbbb1f; padding-left: 12px;">
                    <p style="font-size: 0.92rem; font-weight: 700; color: #0f172a;">${escapeHtml(r.rName)}</p>
                    <p style="font-size: 0.8rem; font-weight: 600; color: #334155;">${escapeHtml(r.rTitle)}${r.rComp ? ' · ' + escapeHtml(r.rComp) : ''}</p>
                    ${r.rRel ? `<p class="paper-muted" style="font-size: 0.76rem;">Relationship: ${escapeHtml(r.rRel)}</p>` : ''}
                    <p class="paper-muted" style="font-size: 0.78rem; margin-top: 2px;">${escapeHtml([r.rEmail, r.rPhone].filter(Boolean).join('  |  '))}</p>
                  </div>`).join('')}
              </div>`;
          }
        }

        if (addRefBtn) {
          addRefBtn.onclick = () => {
            const block = document.createElement('div');
            block.className = 'mt-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5 space-y-3';
            block.innerHTML = `
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-[var(--ink)]">Additional Reference</span>
                <button type="button" class="text-xs text-rose-400 hover:underline" data-rm-ref="1">Remove</button>
              </div>
              <div class="grid gap-3 sm:grid-cols-2">
                <label class="block"><span class="mb-1 block text-xs font-semibold text-[var(--muted)]">Reference name</span><input class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]" placeholder="Alex Rivera"/></label>
                <label class="block"><span class="mb-1 block text-xs font-semibold text-[var(--muted)]">Job title</span><input class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]" placeholder="Director of Product"/></label>
                <label class="block"><span class="mb-1 block text-xs font-semibold text-[var(--muted)]">Company</span><input class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]" placeholder="Acme Corp"/></label>
                <label class="block"><span class="mb-1 block text-xs font-semibold text-[var(--muted)]">Relationship</span><input class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]" placeholder="Former Team Lead"/></label>
                <label class="block"><span class="mb-1 block text-xs font-semibold text-[var(--muted)]">Email</span><input class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]" placeholder="alex@acme.com"/></label>
                <label class="block"><span class="mb-1 block text-xs font-semibold text-[var(--muted)]">Phone</span><input class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]" placeholder="(555) 234-5678"/></label>
              </div>`;
            addRefBtn.parentNode.insertBefore(block, addRefBtn);
            block.querySelector('[data-rm-ref]').onclick = () => { block.remove(); renderRefs(); };
            block.querySelectorAll('input').forEach(inp => inp.addEventListener('input', renderRefs));
            renderRefs();
          };
        }

        formCol.addEventListener('input', renderRefs);
        renderRefs();
        return;
      }

      // 5E. Resume Builder / CV Maker / Resume Templates — Full Dynamic Sections + 4 Distinct Templates + Real PDF
      if (slug.includes('resume-builder') || slug.includes('cv-maker') || slug.includes('resume-templates')) {
        const cols = island.querySelector('.grid.gap-6') || island.firstElementChild;
        const formCol = cols?.children[0];
        let previewPane = cols?.children[1];
        if (!formCol) return;
        if (!previewPane) { previewPane = document.createElement('div'); cols.appendChild(previewPane); }

        let tplStyle = 'classic';
        const storageKey = 'hivly_resume_' + slug.replace(/[^a-z0-9]/gi, '_');

        // Read all repeatable cards inside a section identified by heading text
        function getSectionContainer(headingRegex) {
          const h3 = Array.from(formCol.querySelectorAll('h3')).find(h => headingRegex.test((h.textContent || '').trim()));
          return h3 ? (h3.closest('.border-t, section, div.space-y-3') || h3.parentElement?.parentElement) : null;
        }

        function readCardsByLabels(secEl) {
          if (!secEl) return [];
          const cards = Array.from(secEl.querySelectorAll('.rounded-xl.border'));
          return cards.map(card => {
            const obj = {};
            card.querySelectorAll('label').forEach(lbl => {
              const k = (lbl.querySelector('span')?.textContent || '').trim().toLowerCase();
              const inp = lbl.querySelector('input, textarea');
              if (k && inp) obj[k] = (inp.value || '').trim();
            });
            return obj;
          }).filter(o => Object.values(o).some(Boolean));
        }

        function wireCardControls(secEl) {
          if (!secEl) return;
          // Wire "+ Add" button in section header
          const addBtn = Array.from(secEl.querySelectorAll('button')).find(b => /\badd\b/i.test(b.textContent || ''));
          if (addBtn && !addBtn.dataset.wiredAdd) {
            addBtn.dataset.wiredAdd = '1';
            addBtn.onclick = () => {
              const existingCard = secEl.querySelector('.rounded-xl.border');
              if (!existingCard) return;
              const clone = existingCard.cloneNode(true);
              clone.querySelectorAll('input, textarea').forEach(el => { el.value = ''; });
              existingCard.parentElement.appendChild(clone);
              wireInnerCardButtons(secEl);
              renderLiveResume();
            };
          }
          wireInnerCardButtons(secEl);
        }

        function wireInnerCardButtons(secEl) {
          const cards = Array.from(secEl.querySelectorAll('.rounded-xl.border'));
          cards.forEach((card, idx) => {
            const hdrSpan = card.querySelector('span');
            if (hdrSpan && /^(Experience|Education|Projects?|Links?|Publications?)\s*\d*$/i.test(hdrSpan.textContent.trim())) {
              hdrSpan.textContent = hdrSpan.textContent.trim().replace(/\d+$/, '') + ' ' + (idx + 1);
            }
            const btns = Array.from(card.querySelectorAll('button'));
            btns.forEach(btn => {
              const title = (btn.getAttribute('title') || btn.getAttribute('aria-label') || '').toLowerCase();
              const svgHtml = btn.innerHTML;
              if (title.includes('remove') || title.includes('delete') || svgHtml.includes('M3 6h18') || svgHtml.includes('trash')) {
                btn.disabled = cards.length <= 1;
                btn.onclick = () => { if (cards.length > 1) { card.remove(); wireInnerCardButtons(secEl); renderLiveResume(); } };
              } else if (title.includes('up') || svgHtml.includes('m18 15-6-6-6 6')) {
                btn.disabled = idx === 0;
                btn.onclick = () => { if (card.previousElementSibling) { card.parentNode.insertBefore(card, card.previousElementSibling); wireInnerCardButtons(secEl); renderLiveResume(); } };
              } else if (title.includes('down') || svgHtml.includes('m6 9 6 6 6-6')) {
                btn.disabled = idx === cards.length - 1;
                btn.onclick = () => { if (card.nextElementSibling) { card.parentNode.insertBefore(card.nextElementSibling, card); wireInnerCardButtons(secEl); renderLiveResume(); } };
              }
            });
          });
        }

        const expSec = getSectionContainer(/^experience$/i);
        const eduSec = getSectionContainer(/^education$/i);
        const projSec = getSectionContainer(/^projects$/i);
        const linkSec = getSectionContainer(/^links$/i);
        [expSec, eduSec, projSec, linkSec].forEach(wireCardControls);

        function collectResumeData() {
          const name = fieldByLabel(formCol, /^full name$/i, 'Jordan Avery');
          const headline = fieldByLabel(formCol, /^headline$/i, 'Senior Product Designer');
          const email = fieldByLabel(formCol, /^email$/i, '');
          const phone = fieldByLabel(formCol, /^phone$/i, '');
          const location = fieldByLabel(formCol, /^location$/i, '');
          const website = fieldByLabel(formCol, /website|portfolio/i, '');
          const linkedin = fieldByLabel(formCol, /linkedin/i, '');

          // Summary & Skills textareas (match by section heading h3!)
          const summarySec = getSectionContainer(/^summary$/i);
          const skillsSec = getSectionContainer(/^skills$/i);
          const summaryTa = summarySec?.querySelector('textarea') || formCol.querySelector('textarea');
          const skillsTa = skillsSec?.querySelector('textarea, input');
          const summary = (summaryTa?.value || '').trim();
          const skills = (skillsTa?.value || '').split(/[,\n]/).map(s => s.trim()).filter(Boolean);

          const exps = readCardsByLabels(expSec);
          const edus = readCardsByLabels(eduSec);
          const projs = readCardsByLabels(projSec);
          const links = readCardsByLabels(linkSec);

          return { name, headline, email, phone, location, website, linkedin, summary, skills, exps, edus, projs, links };
        }

        function updateTemplateButtons() {
          formCol.querySelectorAll('button').forEach(b => {
            const t = (b.textContent || '').trim().toLowerCase();
            if (['classic', 'modern', 'compact', 'sidebar'].includes(t)) {
              const active = t === tplStyle;
              b.style.setProperty('border-color', active ? '#fbbb1f' : 'var(--rule)', 'important');
              b.style.setProperty('background-color', active ? '#fbbb1f' : 'var(--bg)', 'important');
              b.style.setProperty('color', active ? '#120f08' : 'var(--ink)', 'important');
              b.setAttribute('aria-pressed', String(active));
            }
          });
        }

        previewPane.innerHTML = `
          <div class="space-y-3 lg:sticky lg:top-20">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span id="rb-tpl-badge" class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Template: CLASSIC</span>
              <div class="flex items-center gap-2">
                <button id="rb-print-btn" type="button" class="inline-flex items-center gap-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)] cursor-pointer">
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg> Print
                </button>
                <button id="rb-dl-pdf" type="button" class="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 cursor-pointer">
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg> Download Resume PDF
                </button>
              </div>
            </div>
            <div id="rb-sheet-mount" data-paper-sheet="true" class="overflow-hidden rounded-xl shadow-lg border border-[var(--rule)] bg-white"></div>
          </div>`;

        let latestResumeData = null;
        previewPane.querySelector('#rb-dl-pdf').onclick = () => {
          const mount = previewPane.querySelector('#rb-sheet-mount');
          const d = latestResumeData || collectResumeData();
          const fname = (d.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'resume') + '.pdf';
          exportExactElementPdf(mount, fname, (d.name || 'Resume') + ' - Hivly');
        };
        const printBtn = previewPane.querySelector('#rb-print-btn');
        if (printBtn) {
          printBtn.onclick = () => {
            const mount = previewPane.querySelector('#rb-sheet-mount');
            if (mount) printStyledDocument(mount, (latestResumeData?.name || 'Resume') + ' - Hivly');
          };
        }

        function renderLiveResume() {
          updateTemplateButtons();
          const d = collectResumeData();
          latestResumeData = d;

          const renderContactSidebar = () => {
            const items = [];
            if (d.email) items.push(`<div><a href="mailto:${escapeHtml(d.email)}" style="color:#0f766e; text-decoration:none; display:flex; align-items:center; gap:5px; word-break:break-all;"><span>✉️</span> <span style="text-decoration:underline;">${escapeHtml(d.email)}</span></a></div>`);
            if (d.phone) items.push(`<div><a href="tel:${escapeHtml(d.phone.replace(/[^0-9+]/g, ''))}" style="color:#334155; text-decoration:none; display:flex; align-items:center; gap:5px;"><span>📞</span> <span>${escapeHtml(d.phone)}</span></a></div>`);
            if (d.location) items.push(`<div style="color:#475569; display:flex; align-items:center; gap:5px;"><span>📍</span> <span>${escapeHtml(d.location)}</span></div>`);
            if (d.website) items.push(`<div><a href="${escapeHtml(formatUrl(d.website))}" target="_blank" rel="noopener" style="color:#0f766e; text-decoration:none; display:flex; align-items:center; gap:5px; word-break:break-all;"><span>🌐</span> <span style="text-decoration:underline;">${escapeHtml(d.website.replace(/^https?:\/\//i, ''))}</span></a></div>`);
            if (d.linkedin) items.push(`<div><a href="${escapeHtml(formatUrl(d.linkedin))}" target="_blank" rel="noopener" style="color:#0f766e; text-decoration:none; display:flex; align-items:center; gap:5px; word-break:break-all;"><span>💼</span> <span style="text-decoration:underline;">${escapeHtml(d.linkedin.replace(/^https?:\/\//i, ''))}</span></a></div>`);
            
            (d.links || []).forEach(l => {
              const url = l.url || l.link || '';
              if (!url && !l.label) return;
              const formatted = formatUrl(url);
              items.push(`<div><a href="${escapeHtml(formatted)}" target="_blank" rel="noopener" style="color:#0f766e; text-decoration:none; display:flex; align-items:center; gap:5px; word-break:break-all;"><span>🔗</span> <span><strong>${escapeHtml(l.label || 'Link')}:</strong> <span style="text-decoration:underline;">${escapeHtml(url.replace(/^https?:\/\/(www\.)?/i, ''))}</span></span></a></div>`);
            });
            
            if (!items.length) return '';
            return `
              <div style="font-size:0.72rem; line-height:1.6; color:#334155;">
                <p style="font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#0f172a; margin-bottom:4px;">Contact & Links</p>
                <div class="space-y-1.5">${items.join('')}</div>
              </div>`;
          };

          const renderContactHeader = (textColor = '#334155', linkColor = '#0f766e') => {
            const items = [];
            if (d.email) items.push(`<a href="mailto:${escapeHtml(d.email)}" style="color:${linkColor}; text-decoration:none; display:inline-flex; align-items:center; gap:3px;"><span>✉️</span> <span style="text-decoration:underline;">${escapeHtml(d.email)}</span></a>`);
            if (d.phone) items.push(`<a href="tel:${escapeHtml(d.phone.replace(/[^0-9+]/g, ''))}" style="color:${textColor}; text-decoration:none; display:inline-flex; align-items:center; gap:3px;"><span>📞</span> <span>${escapeHtml(d.phone)}</span></a>`);
            if (d.location) items.push(`<span style="color:${textColor}; display:inline-flex; align-items:center; gap:3px;"><span>📍</span> <span>${escapeHtml(d.location)}</span></span>`);
            if (d.website) items.push(`<a href="${escapeHtml(formatUrl(d.website))}" target="_blank" rel="noopener" style="color:${linkColor}; text-decoration:none; display:inline-flex; align-items:center; gap:3px;"><span>🌐</span> <span style="text-decoration:underline;">${escapeHtml(d.website.replace(/^https?:\/\//i, ''))}</span></a>`);
            if (d.linkedin) items.push(`<a href="${escapeHtml(formatUrl(d.linkedin))}" target="_blank" rel="noopener" style="color:${linkColor}; text-decoration:none; display:inline-flex; align-items:center; gap:3px;"><span>💼</span> <span style="text-decoration:underline;">${escapeHtml(d.linkedin.replace(/^https?:\/\//i, ''))}</span></a>`);
            
            (d.links || []).forEach(l => {
              const url = l.url || l.link || '';
              if (!url && !l.label) return;
              const formatted = formatUrl(url);
              items.push(`<a href="${escapeHtml(formatted)}" target="_blank" rel="noopener" style="color:${linkColor}; text-decoration:none; display:inline-flex; align-items:center; gap:3px;"><span>🔗</span> <span><strong>${escapeHtml(l.label || 'Link')}:</strong> <span style="text-decoration:underline;">${escapeHtml(url.replace(/^https?:\/\//i, ''))}</span></span></a>`);
            });
            
            if (!items.length) return '';
            return `<div style="display:flex; flex-wrap:wrap; gap:6px 14px; font-size:0.73rem; margin-top:4px; align-items:center;">${items.join('')}</div>`;
          };

          const renderExpHtml = (accentHex, compact = false) => d.exps.map(e => {
            const bullets = (e.achievements || e.description || '').split('\n').map(l => l.trim()).filter(Boolean);
            const dates = [e.start, e.end].filter(Boolean).join(' – ');
            return `
              <div style="margin-bottom:${compact ? '8px' : '12px'};">
                <div style="display:flex; justify-content:space-between; align-items:baseline; gap:8px; flex-wrap:wrap;">
                  <strong style="font-size:${compact ? '0.78rem' : '0.84rem'}; color:#0f172a;">${escapeHtml(e.role || 'Role')}${e.company ? ' — ' + escapeHtml(e.company) : ''}</strong>
                  <span class="paper-muted" style="font-size:0.72rem;">${escapeHtml([e.location, dates].filter(Boolean).join(' · '))}</span>
                </div>
                ${bullets.length ? `<ul style="margin:4px 0 0 16px; list-style:disc; font-size:${compact ? '0.74rem' : '0.79rem'}; line-height:1.5; color:#1f2937;">${bullets.map(b => `<li style="color:#1f2937;">${escapeHtml(b.replace(/^[•\-*]\s*/, ''))}</li>`).join('')}</ul>` : ''}
              </div>`;
          }).join('');

          const renderEduHtml = () => d.edus.map(e => {
            const dates = [e.start, e.end].filter(Boolean).join(' – ');
            return `
              <div style="margin-bottom:6px;">
                <div style="display:flex; justify-content:space-between; align-items:baseline; gap:8px; flex-wrap:wrap;">
                  <strong style="font-size:0.8rem; color:#0f172a;">${escapeHtml(e.degree || 'Degree')}${e.school ? ' · ' + escapeHtml(e.school) : ''}</strong>
                  <span class="paper-muted" style="font-size:0.72rem;">${escapeHtml([e.location, dates].filter(Boolean).join(' · '))}</span>
                </div>
                ${e.detail ? `<p class="paper-muted" style="font-size:0.74rem; margin-top:1px;">${escapeHtml(e.detail)}</p>` : ''}
              </div>`;
          }).join('');

          const renderProjHtml = (accentColor = '#0f766e') => d.projs.map(p => `
            <div style="margin-bottom:8px;">
              <div style="display:flex; align-items:baseline; gap:6px; flex-wrap:wrap;">
                <strong style="font-size:0.8rem; color:#0f172a;">${escapeHtml(p.name || 'Project')}</strong>
                ${p.link ? `<a href="${escapeHtml(formatUrl(p.link))}" target="_blank" rel="noopener" style="font-size:0.72rem; color:${accentColor}; text-decoration:underline;">🔗 ${escapeHtml(p.link.replace(/^https?:\/\//i, ''))}</a>` : ''}
              </div>
              ${p.description ? `<p style="font-size:0.76rem; color:#1f2937; margin-top:1px; line-height:1.45;">${escapeHtml(p.description)}</p>` : ''}
            </div>`).join('');

          let sheetInner = '';
          if (tplStyle === 'sidebar') {
            sheetInner = `
              <div style="display:grid; grid-template-columns: 34% 66%; min-height: 540px;">
                <div style="background:#f8fafc; border-right:1px solid #e2e8f0; padding:22px 18px;" class="space-y-4">
                  <div>
                    <h2 style="font-size:1.25rem; font-weight:800; color:#0f172a; line-height:1.2;">${escapeHtml(d.name)}</h2>
                    <p style="font-size:0.78rem; font-weight:600; color:#0f766e; margin-top:3px;">${escapeHtml(d.headline)}</p>
                  </div>
                  ${renderContactSidebar()}
                  ${d.skills.length ? `<div style="break-inside:avoid; page-break-inside:avoid;"><p style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#0f172a; margin-bottom:5px;">Skills</p><div style="display:flex; flex-wrap:wrap; gap:4px; align-items:center;">${d.skills.map(s => `<span style="display:inline-flex; align-items:center; white-space:nowrap; max-width:100%; background:#e2e8f0; color:#0f172a; padding:2.5px 6.5px; border-radius:4px; font-size:0.68rem; font-weight:600; line-height:1.2; break-inside:avoid;">${escapeHtml(s)}</span>`).join('')}</div></div>` : ''}
                  ${d.edus.length ? `<div><p style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#0f172a; margin-bottom:4px;">Education</p>${renderEduHtml()}</div>` : ''}
                </div>
                <div style="padding:22px 22px;" class="space-y-4">
                  ${d.summary ? `<div><h3 style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.08em; color:#0f766e; margin-bottom:4px;">Summary</h3><p style="font-size:0.79rem; line-height:1.55; color:#1f2937;">${escapeHtml(d.summary)}</p></div>` : ''}
                  ${d.exps.length ? `<div><h3 style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.08em; color:#0f766e; margin-bottom:6px;">Experience</h3>${renderExpHtml('#0f766e')}</div>` : ''}
                  ${d.projs.length ? `<div><h3 style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.08em; color:#0f766e; margin-bottom:6px;">Projects</h3>${renderProjHtml('#0f766e')}</div>` : ''}
                </div>
              </div>`;
          } else {
            const accent = tplStyle === 'modern' ? '#0f766e' : (tplStyle === 'compact' ? '#1d4ed8' : '#111827');
            const compact = tplStyle === 'compact';
            const headerHtml = tplStyle === 'modern'
              ? `<div style="background:#0f172a; color:#ffffff; padding:20px 24px; border-radius:8px 8px 0 0; margin:-24px -24px 16px -24px;">
                   <h2 style="font-size:1.45rem; font-weight:800; color:#ffffff !important; margin:0;">${escapeHtml(d.name)}</h2>
                   <p style="font-size:0.86rem; font-weight:600; color:#fbbf24 !important; margin-top:2px;">${escapeHtml(d.headline)}</p>
                   ${renderContactHeader('#cbd5e1', '#38bdf8')}
                 </div>`
              : `<div style="border-bottom:2px solid ${accent}; padding-bottom:${compact ? '8px' : '12px'}; margin-bottom:${compact ? '10px' : '14px'};">
                   <h2 style="font-size:${compact ? '1.25rem' : '1.5rem'}; font-weight:800; color:#0f172a; margin:0;">${escapeHtml(d.name)}</h2>
                   <p style="font-size:0.85rem; font-weight:600; color:#334155; margin-top:2px;">${escapeHtml(d.headline)}</p>
                   ${renderContactHeader('#475569', '#0f766e')}
                 </div>`;

            sheetInner = `
              <div style="padding:${compact ? '18px 20px' : '24px'};" class="space-y-3.5">
                ${headerHtml}
                ${d.summary ? `<div><h3 style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.08em; color:${accent}; margin-bottom:3px;">Summary</h3><p style="font-size:${compact ? '0.75rem' : '0.8rem'}; line-height:1.55; color:#1f2937;">${escapeHtml(d.summary)}</p></div>` : ''}
                ${d.exps.length ? `<div><h3 style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.08em; color:${accent}; margin-bottom:5px;">Experience</h3>${renderExpHtml(accent, compact)}</div>` : ''}
                ${d.edus.length ? `<div><h3 style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.08em; color:${accent}; margin-bottom:4px;">Education</h3>${renderEduHtml()}</div>` : ''}
                ${d.projs.length ? `<div><h3 style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.08em; color:${accent}; margin-bottom:4px;">Projects</h3>${renderProjHtml(accent)}</div>` : ''}
                ${d.skills.length ? `<div style="break-inside:avoid; page-break-inside:avoid;"><h3 style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.08em; color:${accent}; margin-bottom:6px;">Skills</h3><div style="display:flex; flex-wrap:wrap; gap:5px; align-items:center;">${d.skills.map(s => `<span style="display:inline-flex; align-items:center; white-space:nowrap; max-width:100%; background:#f1f5f9; border:1px solid #cbd5e1; color:#0f172a; padding:3px 9px; border-radius:5px; font-size:0.7rem; font-weight:600; line-height:1.2; break-inside:avoid;">${escapeHtml(s)}</span>`).join('')}</div></div>` : ''}
              </div>`;
          }

          const badge = previewPane.querySelector('#rb-tpl-badge');
          if (badge) badge.textContent = `Template: ${tplStyle.toUpperCase()}`;
          const mount = previewPane.querySelector('#rb-sheet-mount');
          if (mount) mount.innerHTML = sheetInner;

          try {
            const rawVals = Array.from(formCol.querySelectorAll('input:not([type="file"]), textarea')).map(el => el.value);
            localStorage.setItem(storageKey, JSON.stringify({ tplStyle, rawVals }));
          } catch {}
        }

        // Hidden file input for Import JSON
        const importInput = document.createElement('input');
        importInput.type = 'file';
        importInput.accept = '.json,application/json';
        importInput.className = 'hidden';
        formCol.appendChild(importInput);
        importInput.onchange = () => {
          const f = importInput.files?.[0];
          if (!f) return;
          f.text().then(txt => {
            const parsed = JSON.parse(txt);
            if (parsed.template || parsed.tplStyle) tplStyle = parsed.template || parsed.tplStyle;
            const arr = parsed.fields || parsed.rawVals;
            if (Array.isArray(arr)) {
              const els = Array.from(formCol.querySelectorAll('input:not([type="file"]), textarea'));
              arr.forEach((v, idx) => { if (els[idx]) els[idx].value = v; });
            }
            renderLiveResume();
          }).catch(() => {});
        };

        formCol.addEventListener('input', renderLiveResume);
        formCol.querySelectorAll('button').forEach(b => {
          const t = (b.textContent || '').trim().toLowerCase();
          if (['classic', 'modern', 'compact', 'sidebar'].includes(t)) {
            b.onclick = () => { tplStyle = t; renderLiveResume(); };
          } else if (t.includes('export json')) {
            b.onclick = () => {
              const fields = Array.from(formCol.querySelectorAll('input:not([type="file"]), textarea')).map(el => el.value);
              downloadFile(JSON.stringify({ template: tplStyle, fields }, null, 2), 'resume-data.json', 'application/json');
            };
          } else if (t === 'import') {
            b.onclick = () => importInput.click();
          } else if (t === 'reset') {
            b.onclick = () => {
              formCol.querySelectorAll('input:not([type="file"]), textarea').forEach(el => { el.value = ''; });
              try { localStorage.removeItem(storageKey); } catch {}
              renderLiveResume();
            };
          }
        });

        renderLiveResume();
        return;
      }

      // 5F. Resume Summary, Bullet Points, Skills, Headline, Objective & LinkedIn Generators — Render Directly into Native Column 2!
      const cols = island.querySelector('.grid.gap-6') || island.firstElementChild;
      const formCol = cols?.children[0] || island;
      let targetPanel = cols?.children[1];
      if (!targetPanel) {
        targetPanel = document.createElement('div');
        (cols || island).appendChild(targetPanel);
      }
      island.querySelector('#resume-gen-output')?.remove();

      const inps = Array.from(formCol.querySelectorAll('input, select, textarea:not([readonly])'));
      const generateSuggestions = () => {
        const vals = inps.map(el => (el.value || el.placeholder || '').trim());
        let titleLabel = 'Tailored Suggestions';
        let results = [];

        if (slug.includes('bullet-points')) {
          titleLabel = 'Impact Resume Bullets';
          const verb = formCol.querySelector('select')?.value || 'Led';
          const task = vals[1] || 'a complete redesign of the customer onboarding workflow';
          const metric = vals[2] || 'lifting activation by 32%';
          const how = vals[3] || 'through rapid A/B testing and funnel analytics';
          results = [
            `• ${verb} ${task} ${how}, ${metric}.`,
            `• ${verb} cross-functional delivery of ${task}, ${metric} (${how}).`,
            `• Achieved measurable gains (${metric}) as I ${verb.toLowerCase()} ${task} ${how}.`,
            `• ${verb} end-to-end execution for ${task}—${metric} while streamlining team handoffs.`
          ];
        } else if (slug.includes('headline-generator')) {
          titleLabel = 'Resume Headlines';
          const role = vals[0] || 'Data Analyst';
          const focus = vals[1] || 'Forecasting & BI';
          const yrs = vals[2] || '5';
          const sen = formCol.querySelector('select')?.value || 'Senior';
          results = [
            `${sen} ${role} | ${yrs}+ Years in ${focus} & Data-Driven Execution`,
            `${role} Specializing in ${focus} · Turning Complex Data into Clear Decisions`,
            `Results-Driven ${sen} ${role} (${yrs}+ YOE) · ${focus}`,
            `${sen} ${role} — Scalable ${focus} & Cross-Functional Impact`
          ];
        } else if (slug.includes('objective-generator')) {
          titleLabel = 'Resume Objectives';
          const role = vals[0] || 'Junior Developer';
          const comp = vals[1] || 'Northwind Software';
          const contrib = vals[2] || 'ship reliable user-facing features';
          const strength = vals[3] || 'TypeScript, React, and problem-solving';
          results = [
            `Motivated ${role} with strong foundations in ${strength}, seeking to join ${comp} and ${contrib}.`,
            `Detail-oriented ${role} eager to contribute ${strength} at ${comp} to help ${contrib} from day one.`,
            `Fast-learning ${role} bringing hands-on project experience in ${strength} to ${comp} with a focus on helping ${contrib}.`
          ];
        } else if (slug.includes('skills-generator')) {
          titleLabel = 'Curated Skills by Category';
          const role = (inps[0]?.value || inps[0]?.placeholder || 'Software Engineer').trim();
          const rLow = role.toLowerCase();
          if (/design|ux|ui|product/i.test(rLow)) {
            results = [
              `Hard Skills (${role}): Interaction Design, Design Systems, Wireframing, Prototyping, User Research, Information Architecture, WCAG Accessibility`,
              `Tools & Stack: Figma, FigJam, Storybook, HTML/CSS, Analytics (Amplitude / Mixpanel), Jira, Linear`,
              `Core Competencies: Usability Testing, Cross-Functional Discovery, Design Critiques, Stakeholder Alignment`
            ];
          } else if (/market|growth|seo|content/i.test(rLow)) {
            results = [
              `Hard Skills (${role}): Demand Generation, Lifecycle Marketing, Conversion Rate Optimization (CRO), SEO/SEM, Paid Acquisition, Cohort Analysis`,
              `Tools & Stack: GA4, HubSpot, Looker Studio, Ahrefs, Search Console, Klaviyo, Meta/Google Ads`,
              `Core Competencies: Go-To-Market Strategy, Copywriting, A/B Experimentation, Revenue Attribution`
            ];
          } else if (/nurse|medical|clinical|health/i.test(rLow)) {
            results = [
              `Clinical Skills (${role}): Patient Assessment, Triage & Acute Care, Medication Administration, IV Therapy, Care Plan Execution, Infection Control`,
              `Systems & Certifications: Epic / Cerner EHR, HIPAA Compliance, BLS / ACLS Certified, Vital Signs Telemetry`,
              `Core Competencies: Multidisciplinary Communication, Patient Advocacy, Calm Crisis Response`
            ];
          } else {
            results = [
              `Technical Skills (${role}): System Architecture, API Design, Automated Testing, SQL & Data Modeling, Performance Optimization, Cloud CI/CD`,
              `Tools & Workflow: Git, Docker, TypeScript / Python, Observability, Agile Delivery, Technical Documentation`,
              `Leadership & Soft Skills: Root-Cause Problem Solving, Code Review, Cross-Team Collaboration, Mentorship`
            ];
          }
        } else if (slug.includes('linkedin-summary')) {
          titleLabel = 'LinkedIn "About" Drafts';
          const role = vals[0] || 'Product Marketer';
          const yrs = vals[1] || '6';
          const skills = vals[3] || 'positioning, launches, and customer storytelling';
          const drives = vals[4] || 'translating complex products into clear value';
          const win = vals[5] || 'grew self-serve pipeline by 45% across two flagship launches';
          results = [
            `I'm a ${role} with ${yrs}+ years of experience focused on ${skills}.\n\nWhat drives my work is ${drives}. Recently, I ${win}.\n\nI enjoy partnering closely across product, engineering, and go-to-market teams to ship work that truly resonates with customers. Always happy to connect!`,
            `${role} (${yrs}+ years) specializing in ${skills}. Throughout my career, I've focused on ${drives}—most recently having ${win}. Open to conversations around impactful roles, advisory projects, and industry ideas.`
          ];
        } else {
          titleLabel = 'Professional Resume Summaries';
          const role = vals[0] || 'Marketing Manager';
          const yrs = vals[1] || '5';
          const sen = formCol.querySelector('select')?.value || 'Experienced';
          const skills = vals[3] || 'campaign strategy, analytics, and team execution';
          const ind = vals[4] || 'B2B SaaS';
          results = [
            `${sen} ${role} with ${yrs}+ years of measurable impact in ${ind}, specializing in ${skills}. Proven track record of aligning cross-functional teams to deliver consistent growth and operational excellence.`,
            `Outcome-focused ${role} (${yrs}+ years in ${ind}) combining deep hands-on expertise in ${skills} with data-informed decision-making and reliable execution.`,
            `Versatile ${sen} ${role} recognized for turning ambiguous goals in ${ind} into clear roadmaps through ${skills}.`
          ];
        }

        targetPanel.innerHTML = `
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">${escapeHtml(titleLabel)} (${results.length})</span>
              <span class="text-xs text-[var(--muted)]">Updates live as you type</span>
            </div>
            ${results.map(r => {
              const wc = r.trim().split(/\s+/).length;
              return `<div class="flex items-start justify-between gap-3 rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 text-sm leading-relaxed whitespace-pre-line"><div class="flex-1 space-y-1.5"><span class="block text-[var(--ink)]">${escapeHtml(r)}</span><span class="block font-mono text-[11px] text-[var(--muted)]">${wc} words · ${r.length} chars</span></div><button type="button" class="shrink-0 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-ink)]">Copy</button></div>`;
            }).join('')}
          </div>`;
        targetPanel.querySelectorAll('button').forEach((b, idx) => { b.onclick = () => copyText(results[idx], b); });
      };

      inps.forEach(el => {
        el.addEventListener('input', generateSuggestions);
        el.addEventListener('change', generateSuggestions);
      });
      generateSuggestions();
      return;
    }
  }

  registerSuite('setupCareerAnd3dSuites', setupCareerAnd3dSuites);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
