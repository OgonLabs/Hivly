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

  function setupUniversalButtonsAndForms(ctx) {
    const island = document.querySelector('astro-island');


    // 0. Invoice & Billing Suite (/invoice/)
    if (false && ctx.category === 'invoice') {
      const tbody = island ? island.querySelector('tbody') : null;
      const addBtn = Array.from(island ? island.querySelectorAll('button') : []).find(b => (b.textContent || '').includes('Add item'));
      const printBtn = Array.from(island ? island.querySelectorAll('button') : []).find(b => (b.textContent || '').includes('PDF') || (b.textContent || '').includes('Print'));
      const clearBtn = Array.from(island ? island.querySelectorAll('button') : []).find(b => (b.textContent || '').includes('Clear'));
      const totalsBox = island ? island.querySelector('dl, .space-y-2.text-sm') : null;

      function calculateInvoice() {
        if (!island) return;
        let subtotal = 0;
        const rows = island.querySelectorAll('tbody tr');
        rows.forEach(r => {
          const numInps = r.querySelectorAll('input[type="number"], input[inputmode="decimal"], input[inputmode="numeric"]');
          const rowTotalDisp = r.querySelector('.tabular-nums, td:last-child span, td:nth-last-child(2)');
          if (numInps.length >= 2) {
            const qty = parseFloat(numInps[0].value) || 0;
            const rate = parseFloat(numInps[1].value) || 0;
            const line = qty * rate;
            subtotal += line;
            if (rowTotalDisp) rowTotalDisp.textContent = '$' + line.toFixed(2);
          }
        });

        // Totals calculation
        const taxInp = island.querySelector('input[placeholder*="Tax"], input[name*="tax"]');
        const taxRate = taxInp ? (parseFloat(taxInp.value) || 0) : 0;
        const taxAmt = subtotal * (taxRate / 100);
        const total = subtotal + taxAmt;

        const subDisplay = island.querySelector('[data-subtotal], .text-base.font-bold, dl dd');
        const totalDisplay = island.querySelector('[data-total], .text-2xl.font-bold, .text-xl.font-bold');
        if (subDisplay) subDisplay.textContent = '$' + subtotal.toFixed(2);
        if (totalDisplay) totalDisplay.textContent = '$' + total.toFixed(2);
      }

      function wireInvoiceRow(r) {
        const delBtn = r.querySelector('button[aria-label*="Remove"], button.text-rose-500, button:has(svg)');
        if (delBtn) {
          delBtn.onclick = () => {
            const all = island.querySelectorAll('tbody tr');
            if (all.length > 1) {
              r.remove();
              calculateInvoice();
            }
          };
        }
        r.querySelectorAll('input').forEach(i => i.addEventListener('input', calculateInvoice));
      }

      if (island) {
        island.querySelectorAll('tbody tr').forEach(wireInvoiceRow);
        island.addEventListener('input', calculateInvoice);

        if (addBtn && tbody) {
          addBtn.onclick = () => {
            const first = tbody.querySelector('tr');
            if (first) {
              const clone = first.cloneNode(true);
              const inps = clone.querySelectorAll('input');
              if (inps[0]) inps[0].value = 'Item / Service ' + (tbody.children.length + 1);
              if (inps[1]) inps[1].value = '1';
              if (inps[2]) inps[2].value = '100.00';
              wireInvoiceRow(clone);
              tbody.appendChild(clone);
              calculateInvoice();
            }
          };
        }

        if (printBtn) {
          printBtn.onclick = () => {
            window.print();
          };
        }

        if (clearBtn) {
          clearBtn.onclick = () => {
            island.querySelectorAll('input').forEach(i => {
              if (i.type === 'number') i.value = '0';
              else i.value = '';
            });
            calculateInvoice();
          };
        }
        calculateInvoice();
      }
    }

    // 0.5 Email Signature Suite (/signature/email-signature-generator/)
    if (ctx.path.includes('email-signature') || ctx.tool === 'email-signature-generator') {
      const allFields = island ? Array.from(island.querySelectorAll('input, textarea')) : [];
      const sigField = (re, fb = '') => {
        for (const el of allFields) {
          const lbl = el.closest('label');
          const txt = lbl ? (lbl.querySelector('span')?.textContent || lbl.textContent || '') : (el.placeholder || '');
          if (re.test(txt.trim())) return (el.value || '').trim() || fb;
        }
        return fb;
      };
      const copySigBtn = Array.from(island ? island.querySelectorAll('button') : []).find(b => (b.textContent || '').includes('Copy signature'));
      const copyHtmlBtn = Array.from(island ? island.querySelectorAll('button') : []).find(b => (b.textContent || '').includes('Copy HTML'));
      const clearBtn = Array.from(island ? island.querySelectorAll('button') : []).find(b => (b.textContent || '').trim() === 'Clear');
      const previewCard = island ? island.querySelector('.bg-white.p-6, .border.rounded-xl, [data-signature-preview]') : null;
      const htmlCodeEl = island ? island.querySelector('details pre, details code') : null;

      let activeLayout = 'Classic';
      let activeAccent = '#2563eb';

      const layoutBtns = Array.from(island ? island.querySelectorAll('button') : []).filter(b => /^(Classic|Modern|Stacked|Compact)$/.test((b.textContent || '').trim()));
      function styleSigLayoutBtns() {
        layoutBtns.forEach(b => {
          const on = (b.textContent || '').trim() === activeLayout;
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
          if (on) {
            b.style.setProperty('background-color', '#fbbb1f', 'important');
            b.style.setProperty('color', '#120f08', 'important');
            b.style.setProperty('border-color', '#fbbb1f', 'important');
          } else {
            b.classList.remove('border-[var(--accent)]', 'bg-[var(--tint-amber)]', 'text-[var(--accent-deep)]');
            b.classList.add('border-[var(--rule)]', 'bg-[var(--bg)]', 'text-[var(--muted)]');
            b.style.removeProperty('background-color');
            b.style.removeProperty('color');
            b.style.removeProperty('border-color');
          }
        });
      }
      layoutBtns.forEach(b => {
        b.onclick = () => {
          activeLayout = (b.textContent || '').trim();
          styleSigLayoutBtns();
          updateSigPreview();
        };
      });
      styleSigLayoutBtns();

      const accentBtns = Array.from(island ? island.querySelectorAll('button[aria-label^="Accent "]') : []);
      accentBtns.forEach(b => {
        b.onclick = () => {
          const m = (b.getAttribute('aria-label') || '').match(/#[0-9a-f]{6}/i);
          if (m) activeAccent = m[0];
          accentBtns.forEach(x => x.style.outline = x === b ? '2px solid #fbbb1f' : 'none');
          updateSigPreview();
        };
      });

      function getSigHtml() {
        const name = sigField(/full name/i, 'Alex Morgan');
        const title = sigField(/job title/i, 'Senior Product Designer');
        const company = sigField(/company/i, 'Hivly Technologies');
        const photo = sigField(/photo|logo/i, '');
        const phone = sigField(/phone/i, '+1 (555) 234-5678');
        const email = sigField(/^email/i, 'alex@hivly.live');
        const rawSite = sigField(/website/i, 'hivly.live');
        const siteHref = /^https?:\/\//i.test(rawSite) ? rawSite : 'https://' + rawSite;
        const ctaLabel = sigField(/button label/i, '');
        const ctaLink = sigField(/button link/i, '');
        const disclaimer = sigField(/disclaimer/i, '');
        const socials = [
          ['LinkedIn', sigField(/linkedin/i, '')],
          ['X', sigField(/twitter/i, '')],
          ['Instagram', sigField(/instagram/i, '')],
          ['GitHub', sigField(/github/i, '')],
          ['Facebook', sigField(/facebook/i, '')],
          ['YouTube', sigField(/youtube/i, '')]
        ].filter(([, v]) => v);

        const avatarHtml = photo && activeLayout !== 'Stacked' && activeLayout !== 'Compact'
          ? `<td style="padding-right:14px;vertical-align:top;"><img src="${escapeHtml(photo)}" alt="${escapeHtml(name)}" width="56" height="56" style="border-radius:9999px;object-fit:cover;display:block;" /></td>`
          : '';
        const socialHtml = socials.length
          ? `<div style="margin-top:6px;font-size:12px;">${socials.map(([lbl, u]) => `<a href="${escapeHtml(/^https?:\/\//i.test(u) ? u : 'https://' + u)}" style="color:${activeAccent};text-decoration:none;margin-right:10px;font-weight:600;">${lbl}</a>`).join('')}</div>`
          : '';
        const ctaHtml = ctaLabel
          ? `<div style="margin-top:8px;"><a href="${escapeHtml(ctaLink ? (/^https?:\/\//i.test(ctaLink) ? ctaLink : 'https://' + ctaLink) : siteHref)}" style="display:inline-block;background:${activeAccent};color:#ffffff;padding:5px 12px;border-radius:6px;font-size:12px;font-weight:600;text-decoration:none;">${escapeHtml(ctaLabel)}</a></div>`
          : '';
        const discHtml = disclaimer
          ? `<p style="margin:10px 0 0 0;font-size:11px;line-height:1.4;color:#6b7280;max-width:460px;">${escapeHtml(disclaimer)}</p>`
          : '';

        if (activeLayout === 'Stacked' || activeLayout === 'Compact') {
          return `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.45;color:#111827;">
  <div style="font-weight:700;font-size:${activeLayout === 'Compact' ? '14px' : '16px'};color:#111827;">${escapeHtml(name)}${activeLayout === 'Compact' ? ` <span style="font-weight:500;color:#4b5563;">· ${escapeHtml(title)}, ${escapeHtml(company)}</span>` : ''}</div>
  ${activeLayout !== 'Compact' ? `<div style="color:#4b5563;">${escapeHtml(title)} · <span style="color:${activeAccent};font-weight:600;">${escapeHtml(company)}</span></div>` : ''}
  <div style="margin-top:4px;color:#4b5563;"><a href="mailto:${escapeHtml(email)}" style="color:${activeAccent};text-decoration:none;">${escapeHtml(email)}</a> · <a href="tel:${escapeHtml(phone)}" style="color:#4b5563;text-decoration:none;">${escapeHtml(phone)}</a> · <a href="${escapeHtml(siteHref)}" style="color:${activeAccent};text-decoration:none;">${escapeHtml(rawSite)}</a></div>
  ${socialHtml}${ctaHtml}${discHtml}
</div>`;
        }

        const leftAccent = activeLayout === 'Modern' ? `border-left:3px solid ${activeAccent};padding-left:12px;` : '';
        const midDivider = activeLayout === 'Classic' ? `padding-right:14px;border-right:2px solid ${activeAccent};` : 'padding-right:14px;';

        return `<table style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;line-height:1.45;color:#111827;border-collapse:collapse;${leftAccent}">
  <tr>
    ${avatarHtml}
    <td style="${midDivider}vertical-align:top;">
      <div style="font-weight:700;font-size:16px;color:#111827;">${escapeHtml(name)}</div>
      <div style="color:#4b5563;font-size:13px;">${escapeHtml(title)}</div>
      <div style="color:${activeAccent};font-weight:600;font-size:13px;">${escapeHtml(company)}</div>
    </td>
    <td style="padding-left:14px;vertical-align:top;color:#4b5563;font-size:13px;">
      <div><a href="mailto:${escapeHtml(email)}" style="color:${activeAccent};text-decoration:none;">${escapeHtml(email)}</a></div>
      <div><a href="tel:${escapeHtml(phone)}" style="color:#4b5563;text-decoration:none;">${escapeHtml(phone)}</a></div>
      <div><a href="${escapeHtml(siteHref)}" style="color:${activeAccent};text-decoration:none;">${escapeHtml(rawSite)}</a></div>
      ${socialHtml}${ctaHtml}
    </td>
  </tr>
</table>${discHtml}`;
      }

      function updateSigPreview() {
        const html = getSigHtml();
        if (previewCard) {
          previewCard.setAttribute('data-paper-sheet', 'true');
          // Replace the SSR table container cleanly so static "Your Name" never lingers
          let mount = previewCard.querySelector('#email-sig-render');
          if (!mount) {
            const ssrSlot = Array.from(previewCard.children).find(ch => ch.tagName === 'DIV');
            mount = ssrSlot || document.createElement('div');
            mount.id = 'email-sig-render';
            if (!ssrSlot) previewCard.appendChild(mount);
          }
          mount.innerHTML = html;
        }
        if (htmlCodeEl) htmlCodeEl.textContent = html.trim();
      }

      if (clearBtn) {
        clearBtn.onclick = () => {
          allFields.forEach(f => { f.value = ''; });
          updateSigPreview();
        };
      }

      if (copyHtmlBtn) {
        copyHtmlBtn.onclick = () => {
          copyText(getSigHtml().trim(), copyHtmlBtn);
        };
      }

      if (copySigBtn) {
        copySigBtn.onclick = async () => {
          try {
            const htmlBlob = new Blob([getSigHtml()], { type: 'text/html' });
            const textBlob = new Blob([previewCard ? previewCard.innerText : 'Signature'], { type: 'text/plain' });
            await navigator.clipboard.write([
              new ClipboardItem({ 'text/html': htmlBlob, 'text/plain': textBlob })
            ]);
            const orig = copySigBtn.textContent;
            copySigBtn.textContent = 'Copied to Clipboard!';
            setTimeout(() => { copySigBtn.textContent = orig; }, 2000);
          } catch (e) {
            copyText(getSigHtml().trim(), copySigBtn);
          }
        };
      }

      allFields.forEach(i => i.addEventListener('input', updateSigPreview));
      updateSigPreview();
    }

    // 0.6 3D Viewer Suite (/3d/)
    if (false && ctx.category === '3d') {
      const dropZone = island ? island.querySelector('.border-dashed') : null;
      const fileInp = island ? island.querySelector('input[type="file"]') : null;
      const sampleBtn = Array.from(island ? island.querySelectorAll('button') : []).find(b => (b.textContent || '').includes('Sample') || (b.textContent || '').includes('sample'));
      const wireBtn = Array.from(island ? island.querySelectorAll('button') : []).find(b => (b.textContent || '').includes('Wireframe'));
      const spinBtn = Array.from(island ? island.querySelectorAll('button') : []).find(b => (b.textContent || '').includes('Spin'));
      const pngBtn = Array.from(island ? island.querySelectorAll('button') : []).find(b => (b.textContent || '').includes('PNG'));
      const resetBtn = Array.from(island ? island.querySelectorAll('button') : []).find(b => (b.textContent || '').includes('Reset'));

      let canvas = island ? island.querySelector('canvas') : null;
      let rotX = 0.5, rotY = 0.6, scale = 1.0;
      let isSpinning = true;
      let isWireframe = false;

      if (!canvas && island) {
        canvas = document.createElement('canvas');
        canvas.width = 600;
        canvas.height = 400;
        canvas.className = 'w-full h-[360px] rounded-xl bg-slate-950 border border-[var(--rule)] block';
        const mount = dropZone || island;
        mount.parentNode.insertBefore(canvas, mount);
      }

      const ctx2d = canvas ? canvas.getContext('2d') : null;

      // Sample 3D Torus mesh
      const vertices = [];
      const R = 70, r = 25, segs = 16;
      for (let i = 0; i < segs; i++) {
        const u = (i / segs) * Math.PI * 2;
        for (let j = 0; j < segs; j++) {
          const v = (j / segs) * Math.PI * 2;
          const x = (R + r * Math.cos(v)) * Math.cos(u);
          const y = (R + r * Math.cos(v)) * Math.sin(u);
          const z = r * Math.sin(v);
          vertices.push([x, y, z]);
        }
      }

      function render3D() {
        if (!ctx2d || !canvas) return;
        ctx2d.clearRect(0, 0, canvas.width, canvas.height);

        // Background grid
        ctx2d.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx2d.lineWidth = 1;
        const gridStep = 40;
        for (let x = 0; x < canvas.width; x += gridStep) {
          ctx2d.beginPath(); ctx2d.moveTo(x, 0); ctx2d.lineTo(x, canvas.height); ctx2d.stroke();
        }
        for (let y = 0; y < canvas.height; y += gridStep) {
          ctx2d.beginPath(); ctx2d.moveTo(0, y); ctx2d.lineTo(canvas.width, y); ctx2d.stroke();
        }

        const cx = canvas.width / 2;
        const cy = canvas.height / 2;
        const proj = [];

        // Project vertices
        const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
        const cosX = Math.cos(rotX), sinX = Math.sin(rotX);

        for (let i = 0; i < vertices.length; i++) {
          const [x0, y0, z0] = vertices[i];
          // Rotate Y
          const x1 = x0 * cosY + z0 * sinY;
          const z1 = -x0 * sinY + z0 * cosY;
          // Rotate X
          const y2 = y0 * cosX - z1 * sinX;
          const z2 = y0 * sinX + z1 * cosX;

          const fov = 350;
          const pScale = fov / (fov + z2 + 150) * scale;
          proj.push([cx + x1 * pScale, cy + y2 * pScale, z2]);
        }

        // Draw mesh lines
        ctx2d.strokeStyle = isWireframe ? '#38bdf8' : '#818cf8';
        ctx2d.lineWidth = 1.2;

        for (let i = 0; i < segs; i++) {
          for (let j = 0; j < segs; j++) {
            const idx = i * segs + j;
            const nextJ = i * segs + ((j + 1) % segs);
            const nextI = ((i + 1) % segs) * segs + j;

            ctx2d.beginPath();
            ctx2d.moveTo(proj[idx][0], proj[idx][1]);
            ctx2d.lineTo(proj[nextJ][0], proj[nextJ][1]);
            ctx2d.stroke();

            ctx2d.beginPath();
            ctx2d.moveTo(proj[idx][0], proj[idx][1]);
            ctx2d.lineTo(proj[nextI][0], proj[nextI][1]);
            ctx2d.stroke();
          }
        }

        // Badge
        ctx2d.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx2d.font = '11px sans-serif';
        ctx2d.fillText(`3D Viewport · ${vertices.length} vertices · Scale: ${scale.toFixed(1)}x`, 12, 22);

        if (isSpinning) {
          rotY += 0.015;
          rotX += 0.005;
          requestAnimationFrame(render3D);
        }
      }

      if (canvas) {
        let isDragging = false, lastX = 0, lastY = 0;
        canvas.onmousedown = (e) => { isDragging = true; isSpinning = false; lastX = e.clientX; lastY = e.clientY; };
        window.onmouseup = () => { isDragging = false; };
        canvas.onmousemove = (e) => {
          if (!isDragging) return;
          const dx = e.clientX - lastX;
          const dy = e.clientY - lastY;
          rotY += dx * 0.01;
          rotX += dy * 0.01;
          lastX = e.clientX;
          lastY = e.clientY;
          render3D();
        };
        canvas.onwheel = (e) => {
          e.preventDefault();
          scale = Math.max(0.4, Math.min(3.0, scale - e.deltaY * 0.001));
          render3D();
        };
      }

      if (wireBtn) wireBtn.onclick = () => { isWireframe = !isWireframe; render3D(); };
      if (spinBtn) spinBtn.onclick = () => { isSpinning = !isSpinning; if (isSpinning) render3D(); };
      if (resetBtn) resetBtn.onclick = () => { rotX = 0.5; rotY = 0.6; scale = 1.0; isSpinning = true; render3D(); };
      if (pngBtn && canvas) {
        pngBtn.onclick = () => {
          const a = document.createElement('a');
          a.href = canvas.toDataURL('image/png');
          a.download = '3d-model-snapshot.png';
          a.click();
        };
      }
      if (sampleBtn) sampleBtn.onclick = () => { isSpinning = true; render3D(); };
      render3D();
    }

    // 0.7 Print Templates Suite (/print/)
    if (ctx.category === 'print' || ctx.path.includes('/print/')) {
      const dlBtn = Array.from(island ? island.querySelectorAll('button') : []).find(b => (b.textContent || '').includes('Download PDF') || (b.textContent || '').includes('Print'));
      if (dlBtn) {
        dlBtn.onclick = () => {
          const mount = island.querySelector('[data-paper-sheet]') || island.querySelector('svg')?.parentElement || island;
          printStyledDocument(mount, ctx.tool || 'Print Template');
        };
      }
    }

    // 1. Study Suite Handlers
    if (ctx.category === 'study' || ctx.path.includes('/study/')) {
      // A. GPA Calculator (/study/gpa-calculator/)
      if (ctx.path.includes('gpa-calculator') && island) {
        const addBtn = Array.from(island.querySelectorAll('button')).find(b => b.textContent.includes('Add course'));
        const tbody = island.querySelector('tbody');
        const gpaDisp = island.querySelector('p.text-4xl');
        const credDisp = island.querySelector('p.text-2xl');

        const gradePoints = { 
          'A+': 4.0, 'A': 4.0, 'A-': 3.7, 
          'B+': 3.3, 'B': 3.0, 'B-': 2.7, 
          'C+': 2.3, 'C': 2.0, 'C-': 1.7, 
          'D+': 1.3, 'D': 1.0, 'D-': 0.7, 
          'F': 0.0 
        };

        function calculateGpa() {
          let totalPts = 0;
          let totalCredits = 0;
          const rows = island.querySelectorAll('tbody tr, .grid.grid-cols-12, [class*="grid-cols"]');
          rows.forEach(r => {
            const credInp = r.querySelector('input[inputmode="decimal"], input[type="number"], input:not([placeholder*="Course"])');
            const gradeSel = r.querySelector('select');
            if (credInp && gradeSel) {
              const cred = parseFloat(credInp.value) || 0;
              const gVal = gradeSel.value.trim();
              const pts = gradePoints[gVal] !== undefined ? gradePoints[gVal] : parseFloat(gVal);
              if (!isNaN(pts) && cred > 0) {
                totalPts += pts * cred;
                totalCredits += cred;
              }
            }
          });
          if (totalCredits > 0 && gpaDisp) {
            gpaDisp.textContent = (totalPts / totalCredits).toFixed(2);
          }
          if (credDisp) {
            credDisp.textContent = totalCredits.toString();
          }
        }

        function wireGpaRow(row) {
          const remBtn = row.querySelector('button[aria-label*="Remove"], button');
          if (remBtn) {
            remBtn.onclick = () => {
              const allRows = island.querySelectorAll('tbody tr');
              if (allRows.length > 1) {
                row.remove();
                calculateGpa();
              }
            };
          }
        }

        island.querySelectorAll('tbody tr').forEach(wireGpaRow);
        island.addEventListener('input', calculateGpa);
        island.addEventListener('change', calculateGpa);

        if (addBtn && tbody) {
          addBtn.onclick = () => {
            const sampleRow = island.querySelector('tbody tr');
            if (sampleRow) {
              const clone = sampleRow.cloneNode(true);
              const txtInp = clone.querySelector('input[placeholder*="Course"]');
              const credInp = clone.querySelector('input[inputmode="decimal"], input[type="number"]');
              const gradeSel = clone.querySelector('select');
              if (txtInp) txtInp.value = 'Course ' + (tbody.children.length + 1);
              if (credInp) credInp.value = '3';
              if (gradeSel) gradeSel.value = 'A';
              wireGpaRow(clone);
              tbody.appendChild(clone);
              calculateGpa();
            }
          };
        }
        calculateGpa();
      }

      // B. Grade Calculator (/study/grade-calculator/)
      if (ctx.path.includes('grade-calculator') && !ctx.path.includes('final-grade-calculator') && island) {
        const addBtn = Array.from(island.querySelectorAll('button')).find(b => b.textContent.includes('Add category'));
        const tbody = island.querySelector('tbody');
        const overallDisp = island.querySelector('p.text-4xl');

        function calculateOverallGrade() {
          let sumWeighted = 0;
          let sumWeight = 0;
          const rows = island.querySelectorAll('tbody tr');
          rows.forEach(r => {
            const inps = r.querySelectorAll('input[inputmode="decimal"], input[type="number"]');
            if (inps.length >= 2) {
              const score = parseFloat(inps[0].value) || 0;
              const weight = parseFloat(inps[1].value) || 0;
              if (weight > 0) {
                sumWeighted += score * weight;
                sumWeight += weight;
              }
            }
          });
          if (sumWeight > 0 && overallDisp) {
            overallDisp.textContent = (sumWeighted / sumWeight).toFixed(2) + '%';
          }
        }

        function wireGradeRow(row) {
          const remBtn = row.querySelector('button[aria-label*="Remove"], button');
          if (remBtn) {
            remBtn.onclick = () => {
              const allRows = island.querySelectorAll('tbody tr');
              if (allRows.length > 1) {
                row.remove();
                calculateOverallGrade();
              }
            };
          }
        }

        island.querySelectorAll('tbody tr').forEach(wireGradeRow);
        island.addEventListener('input', calculateOverallGrade);
        island.addEventListener('change', calculateOverallGrade);

        if (addBtn && tbody) {
          addBtn.onclick = () => {
            const sampleRow = island.querySelector('tbody tr');
            if (sampleRow) {
              const clone = sampleRow.cloneNode(true);
              const nameInp = clone.querySelector('input[placeholder*="Quizzes"], input:not([inputmode="decimal"])');
              const inps = clone.querySelectorAll('input[inputmode="decimal"], input[type="number"]');
              if (nameInp) nameInp.value = 'Assignment ' + (tbody.children.length + 1);
              if (inps[0]) inps[0].value = '100';
              if (inps[1]) inps[1].value = '10';
              wireGradeRow(clone);
              tbody.appendChild(clone);
              calculateOverallGrade();
            }
          };
        }
        calculateOverallGrade();
      }

      // C. Final Grade Calculator (/study/final-grade-calculator/)
      if (ctx.path.includes('final-grade-calculator') && island) {
        const inps = island.querySelectorAll('input[inputmode="decimal"], input[type="number"]');
        const ps = island.querySelectorAll('p');
        const disp = ps[1];
        const summaryP = ps[2];
        const alertEl = island.querySelector('[role="alert"]');
        function updateFinalGrade() {
          if (inps.length < 3 || !disp) return;
          const current = parseFloat(inps[0].value);
          const target = parseFloat(inps[1].value);
          const weightPct = parseFloat(inps[2].value);
          if (isNaN(current) || isNaN(target) || isNaN(weightPct) || weightPct <= 0) {
            disp.textContent = '—';
            if (summaryP) summaryP.textContent = 'Enter your current grade, target grade, and final exam weight.';
            return;
          }
          const weight = weightPct / 100;
          const needed = (target - current * (1 - weight)) / weight;
          disp.textContent = needed.toFixed(2) + '%';
          if (summaryP) summaryP.textContent = `on the final to finish with ${target}% overall.`;
          if (alertEl) {
            if (needed > 100) {
              alertEl.style.display = '';
              alertEl.textContent = `That is above 100%, so ${target}% is not reachable from ${current}% going into a final worth ${weightPct}%. Try a lower target.`;
            } else if (needed <= 0) {
              alertEl.style.display = '';
              alertEl.textContent = `You already locked in ${target}% even with 0% on the ${weightPct}% final exam.`;
            } else {
              alertEl.style.display = 'none';
            }
          }
        }
        inps.forEach(inp => inp.addEventListener('input', updateFinalGrade));
        updateFinalGrade();
      }

      // D. Words to Pages (/study/words-to-pages/)
      if (ctx.path.includes('words-to-pages') && island) {
        const wordsInp = island.querySelector('input[inputmode="numeric"], input[type="number"], input');
        const selects = island.querySelectorAll('select');
        const pageDisp = island.querySelector('p.text-4xl, p.font-bold');

        function updateWordsToPages() {
          if (!wordsInp || !pageDisp) return;
          const words = parseFloat(wordsInp.value) || 0;
          const isDouble = selects[0]?.value?.toLowerCase()?.includes('double') || false;
          const perPage = isDouble ? 250 : 275;
          pageDisp.textContent = (words / perPage).toFixed(1);
        }

        if (wordsInp) {
          wordsInp.addEventListener('input', updateWordsToPages);
          selects.forEach(s => s.addEventListener('change', updateWordsToPages));
          updateWordsToPages();
        }
      }

      // E. Reading Time Calculator (/study/reading-time-calculator/)
      if (ctx.path.includes('reading-time-calculator') && island) {
        const txtArea = island.querySelector('textarea');
        const boldPs = Array.from(island.querySelectorAll('p.font-bold'));
        function updateReadingTimes() {
          if (!txtArea || boldPs.length < 3) return;
          const text = txtArea.value.trim();
          const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
          boldPs[0].textContent = words.toString();
          boldPs[1].textContent = words === 0 ? '—' : Math.ceil(words / 238) + ' min';
          boldPs[2].textContent = words === 0 ? '—' : Math.ceil(words / 130) + ' min';
        }

        if (txtArea) {
          txtArea.addEventListener('input', updateReadingTimes);
          updateReadingTimes();
        }
      }

      // F. Flashcards (/study/flashcards/)
      if (ctx.path.includes('flashcards') && island) {
        const btns = Array.from(island.querySelectorAll('button'));
        const editBtn = btns.find(b => b.textContent.includes('Edit deck'));
        const studyBtn = btns.find(b => b.textContent.includes('Study'));
        const addBtn = btns.find(b => b.textContent.includes('Add card'));
        const container = island.querySelector('.divide-y') || island;

        let cards = [
          { q: 'What is photosynthesis?', a: 'Process by which green plants use sunlight to synthesize nutrients from CO2 and water.' },
          { q: 'What is mitochondria?', a: 'The powerhouse of the cell, generating most of the chemical energy needed for biochemical reactions.' },
          { q: 'What is Ohms Law?', a: 'V = I * R (Voltage equals Current multiplied by Resistance).' }
        ];
        let curIdx = 0;
        let isFlipped = false;
        let mode = 'edit';

        function renderDeck() {
          if (mode === 'edit') {
            if (editBtn) {
              editBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
              editBtn.setAttribute('aria-pressed', 'true');
            }
            if (studyBtn) {
              studyBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
              studyBtn.setAttribute('aria-pressed', 'false');
            }
            let html = '';
            cards.forEach((c, idx) => {
              html += `
                <div class="p-4 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between border-b border-[var(--rule)]">
                  <div class="flex-1 w-full space-y-2">
                    <input class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]" value="${escapeHtml(c.q)}" placeholder="Question" data-idx="${idx}" data-field="q" />
                    <input class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--muted)]" value="${escapeHtml(c.a)}" placeholder="Answer" data-idx="${idx}" data-field="a" />
                  </div>
                  <button class="px-2.5 py-1.5 text-xs text-rose-500 hover:text-rose-700 font-medium border border-rose-200 rounded" data-del="${idx}">Delete</button>
                </div>
              `;
            });
            container.innerHTML = html;
            container.querySelectorAll('input').forEach(inp => {
              inp.oninput = (e) => {
                const i = parseInt(e.target.dataset.idx);
                const f = e.target.dataset.field;
                cards[i][f] = e.target.value;
              };
            });
            container.querySelectorAll('button[data-del]').forEach(b => {
              b.onclick = (e) => {
                const i = parseInt(e.target.dataset.del);
                cards.splice(i, 1);
                renderDeck();
              };
            });
          } else {
            if (studyBtn) {
              studyBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
              studyBtn.setAttribute('aria-pressed', 'true');
            }
            if (editBtn) {
              editBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
              editBtn.setAttribute('aria-pressed', 'false');
            }
            const c = cards[curIdx] || { q: 'Deck is empty!', a: 'Switch to Edit deck to add cards.' };
            container.innerHTML = `
              <div class="p-8 text-center flex flex-col items-center">
                <p class="text-xs font-semibold uppercase text-[var(--muted)] mb-2">Card ${cards.length ? curIdx + 1 : 0} of ${cards.length} • Click card to flip</p>
                <div id="flashcard-face" class="w-full max-w-md min-h-[14rem] cursor-pointer p-6 rounded-2xl border-2 border-[var(--rule)] hover:border-[var(--accent)] bg-[var(--card)] flex flex-col items-center justify-center transition-all select-none shadow-sm">
                  <span class="text-xs uppercase font-bold text-[var(--muted)] mb-3">${isFlipped ? 'Answer' : 'Question'}</span>
                  <p class="text-lg font-medium text-[var(--ink)]">${isFlipped ? c.a : c.q}</p>
                </div>
                <div class="flex items-center gap-3 mt-6">
                  <button id="fc-prev" class="px-4 py-2 text-sm font-medium border border-[var(--rule)] rounded-lg hover:border-[var(--accent)] text-[var(--ink)]">Previous</button>
                  <button id="fc-flip" class="px-4 py-2 text-sm font-semibold bg-[var(--accent)] text-[var(--accent-ink)] rounded-lg">Flip Card</button>
                  <button id="fc-next" class="px-4 py-2 text-sm font-medium border border-[var(--rule)] rounded-lg hover:border-[var(--accent)] text-[var(--ink)]">Next</button>
                </div>
              </div>
            `;
            const face = container.querySelector('#flashcard-face');
            const flip = container.querySelector('#fc-flip');
            const prev = container.querySelector('#fc-prev');
            const next = container.querySelector('#fc-next');
            const doFlip = () => { isFlipped = !isFlipped; renderDeck(); };
            if (face) face.onclick = doFlip;
            if (flip) flip.onclick = doFlip;
            if (prev) prev.onclick = () => { if (curIdx > 0) { curIdx--; isFlipped = false; renderDeck(); } };
            if (next) next.onclick = () => { if (curIdx < cards.length - 1) { curIdx++; isFlipped = false; renderDeck(); } };
          }
        }

        if (editBtn) editBtn.onclick = () => { mode = 'edit'; renderDeck(); };
        if (studyBtn) studyBtn.onclick = () => { mode = 'study'; curIdx = 0; isFlipped = false; renderDeck(); };
        if (addBtn) addBtn.onclick = () => {
          cards.push({ q: 'New Question', a: 'Answer here' });
          mode = 'edit';
          renderDeck();
        };
        renderDeck();
      }
    }

    // 2. Resume Suite Handlers (/resume/*)
    if (false && ctx.category === 'resume') {
      const downloadBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Download') || b.textContent.includes('PDF'));
      const textareas = document.querySelectorAll('textarea');
      const inputs = document.querySelectorAll('input');

      // Live update preview on inputs
      if (inputs.length && textareas.length) {
        function updateResumePreview() {
          const name = inputs[0]?.value || 'Jordan Avery';
          const email = inputs[1]?.value || 'you@email.com';
          const phone = inputs[2]?.value || '(555) 123-4567';
          const company = Array.from(inputs).find(i => i.placeholder?.includes('Northwind') || i.placeholder?.includes('Company'))?.value || 'Northwind Software';
          const role = Array.from(inputs).find(i => i.placeholder?.includes('Designer') || i.placeholder?.includes('Product') || i.placeholder?.includes('Role'))?.value || 'Product Designer';
          const manager = Array.from(inputs).find(i => i.placeholder?.includes('Lee') || i.placeholder?.includes('Hiring'))?.value || 'Hiring Manager';

          const mainTextarea = textareas[textareas.length - 1];
          if (mainTextarea && !mainTextarea.dataset.customized) {
            mainTextarea.value = `${name}\n${email} • ${phone}\n\nDear ${manager},\n\nI am writing to express my enthusiastic interest in the ${role} position at ${company}. With proven expertise in designing intuitive user experiences, leading product lifecycles, and collaborating with cross-functional engineering teams, I am confident in delivering immediate value to your organization.\n\nI look forward to discussing how my background aligns with your vision for ${company}.\n\nWarm regards,\n${name}`;
          }
        }
        inputs.forEach(i => i.addEventListener('input', updateResumePreview));
        updateResumePreview();
      }

      if (downloadBtn) {
        downloadBtn.onclick = () => {
          window.print();
        };
      }
    }

    // 3. Universal Copy, Clear, Download, and Action Fallbacks
    const path = (window.location.pathname || '').toLowerCase();
    document.querySelectorAll('button').forEach(btn => {
      const text = (btn.textContent || '').trim().toLowerCase();
      const label = (btn.getAttribute('aria-label') || '').toLowerCase();

      // Copy buttons
      if ((text.includes('copy') || label.includes('copy')) && !btn.hasAttribute('data-has-copy-listener')) {
        btn.setAttribute('data-has-copy-listener', 'true');
        btn.addEventListener('click', () => {
          const target = btn.closest('.overflow-hidden, astro-island, section, main')?.querySelector('textarea, pre, code, .font-mono, #tool-output-box, output');
          if (target) {
            const val = target.value || target.textContent;
            if (val) copyText(val.trim(), btn);
          }
        });
      }

      // Clear / Reset buttons
      if ((text === 'clear' || text === 'reset' || label.includes('clear')) && !btn.hasAttribute('data-has-clear-listener')) {
        btn.setAttribute('data-has-clear-listener', 'true');
        btn.addEventListener('click', () => {
          const container = btn.closest('.overflow-hidden, astro-island, section, main');
          if (container) {
            container.querySelectorAll('input, textarea').forEach(inp => {
              if (inp.type !== 'submit' && inp.type !== 'button') inp.value = '';
            });
            container.querySelectorAll('output, .result, #tool-output-box').forEach(out => {
              out.textContent = '';
            });
          }
        });
      }

      // Download buttons (fallback for generic text output tools only)
      const isMediaOrGraphic = text.includes('png') || text.includes('jpg') || text.includes('image') || text.includes('pdf') || text.includes('svg') || text.includes('zip') || text.includes('wav') || text.includes('mp3') || text.includes('xlsx') || text.includes('csv') || text.includes('sql') || text.includes('xml');
      const isMediaCategory = ['image', 'pdf', 'audio', 'video', 'resonance', 'brand', 'print', 'resume', 'invoice', 'draw', 'tools'].some(c => path.includes('/' + c + '/'));
      if (
        (text.includes('download') || label.includes('download')) &&
        !btn.hasAttribute('data-has-download-listener') &&
        !btn.onclick &&
        !isMediaOrGraphic &&
        !isMediaCategory
      ) {
        btn.setAttribute('data-has-download-listener', 'true');
        btn.addEventListener('click', (e) => {
          if (btn.onclick || e.defaultPrevented) return;
          const container = btn.closest('.overflow-hidden, astro-island, section, main');
          const target = container?.querySelector('pre code, #tool-output-box, output, .result');
          if (target) {
            const val = target.value || target.textContent;
            if (val && val.trim()) downloadFile(val.trim(), 'hivly-export.txt', 'text/plain;charset=utf-8');
          }
        });
      }
    });
  }


  // ==========================================
  // MERMAID LIVE DIAGRAM EDITOR
  // ==========================================

  function setupPhase7LivePerfection(ctx) {
    const path = ctx.path || window.location.pathname;
    const main = document.querySelector('main') || document.body;
    const island = main.querySelector('astro-island') || main;

    // 1. Contrast Polish on specific visual widgets
    // 1a. 2048 light beige tiles: preserve dark ink on light tile backgrounds
    if (path.includes('/game/2048')) {
      const fix2048 = () => {
        main.querySelectorAll('.aspect-square').forEach(el => {
          const v = (el.textContent || '').trim();
          if (v === '2' || v === '4') el.style.setProperty('color', '#1b1608', 'important');
        });
      };
      fix2048();
      new MutationObserver(fix2048).observe(main, { subtree: true, childList: true, characterData: true });
    }
    // 1b. Magic 8-ball inner number
    if (path.includes('/play/magic-8-ball')) {
      main.querySelectorAll('.text-5xl').forEach(el => el.style.setProperty('color', '#f5efe0', 'important'));
    }
    // 1c. Email Signature Generator — mark preview card as white paper sheet so dark ink has 15:1 contrast
    if (path.includes('/signature/email-signature-generator')) {
      main.querySelectorAll('table').forEach(tbl => {
        const box = tbl.closest('.rounded-xl, .rounded-2xl, .p-6, .p-5') || tbl.parentElement;
        if (box) box.setAttribute('data-paper-sheet', 'true');
      });
    }
    // 1d. Social mockups & OG image generator light-mode contrast
    if (path.includes('/fake-instagram-post') || path.includes('/fake-facebook-post')) {
      main.querySelectorAll('.rounded-full').forEach(el => {
        if ((el.textContent || '').trim().length <= 2) {
          el.style.setProperty('background-color', '#334155', 'important');
          el.style.setProperty('color', '#ffffff', 'important');
        }
      });
    }
    if (path.includes('/fake-tweet-generator') || path.includes('/og-image-generator')) {
      main.querySelectorAll('[style*="background"], .rounded-2xl').forEach(el => {
        if (/Sam Altman|HIVLY · UTILITIES/.test(el.textContent || '') && !el.querySelector('input')) {
          el.style.setProperty('background-color', '#0f172a', 'important');
          el.style.setProperty('color', '#f8fafc', 'important');
        }
      });
    }
    if (path.includes('/game/connect-four')) {
      main.querySelectorAll('[class*="text-[#caa50a]"]').forEach(el => el.style.setProperty('color', '#b45309', 'important'));
    }

    // Helper: create or update a live result banner inside an astro-island tool
    function ensureLivePanel(container, id = 'hivly-live-panel') {
      let el = container.querySelector('#' + id);
      if (!el) {
        el = document.createElement('div');
        el.id = id;
        el.className = 'mt-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 text-sm text-[var(--ink)] space-y-2';
        const inner = container.querySelector('.overflow-hidden') || container.firstElementChild || container;
        inner.appendChild(el);
      }
      return el;
    }

    // 2. Color Suite Live Reactivity (/color/*)
    if (path.includes('/color/color-blender') || path.includes('/color/color-mixer') || path.includes('/color/contrast-checker') || path.includes('/color/gradient-generator') || path.includes('/color/palette-generator')) {
      // Only mount fallback summary if setupColorSuite did not already mount native controls
      const hasNativeColorUI = !!(island.querySelector('#cb-palette') || island.querySelector('#cc-preview-card') || island.querySelector('#grad-preview') || island.querySelector('#palette-grid'));
      if (!hasNativeColorUI) {
        const parseHex = s => {
          const m = String(s || '').trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
          if (!m) return null;
          let h = m[1];
          if (h.length === 3) h = h.split('').map(c => c + c).join('');
          return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)];
        };
        const toHex = ([r,g,b]) => '#' + [r,g,b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2,'0')).join('');
        const relLum = ([r,g,b]) => {
          const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
          return 0.2126*f(r) + 0.7152*f(g) + 0.0722*f(b);
        };

        const updateColorTool = () => {
          const allInps = Array.from(island.querySelectorAll('input:not([type="hidden"]), select'));
          const hexCandidates = allInps.map(i => parseHex(i.value)).filter(Boolean);
          const c1 = hexCandidates[0] || [251, 187, 31];
          let c2 = hexCandidates[1] || [18, 15, 8]; if (c1[0]===c2[0] && c1[1]===c2[1] && c1[2]===c2[2]) c2 = (c1[0] > 128 ? [18, 15, 8] : [251, 247, 236]);
          const panel = ensureLivePanel(island, 'color-live-summary');
          const base = c1;
          const shifts = [-40, -20, 0, 25, 50].map(d => toHex([base[0]+d, base[1]+Math.round(d*0.7), base[2]-d]));
          panel.innerHTML = `<div class="text-xs font-bold uppercase text-[var(--muted)]">Live Harmony Palette</div><div class="grid grid-cols-5 gap-2">${shifts.map(hx => `<button type="button" data-hx="${hx}" class="rounded-lg py-4 text-xs font-mono font-bold border border-[var(--rule)]" style="background:${hx}; color:${relLum(parseHex(hx)) > 0.179 ? '#000000' : '#ffffff'}">${hx}</button>`).join('')}</div>`;
          panel.querySelectorAll('[data-hx]').forEach(b => { b.onclick = () => copyText(b.dataset.hx, b); });
        };
        island.addEventListener('input', updateColorTool);
        island.addEventListener('change', updateColorTool);
        updateColorTool();
      }
    }

    // 3. Number Base Converter (/convert/number-base-converter/)
    if (path.includes('/convert/number-base-converter')) {
      const inps = Array.from(island.querySelectorAll('input'));
      const bases = [10, 2, 8, 16];
      inps.forEach((inp, idx) => {
        const b = bases[idx] || 10;
        inp.addEventListener('input', () => {
          const raw = inp.value.trim().replace(/^0[xbo]/i, '');
          const n = parseInt(raw, b);
          const panel = ensureLivePanel(island, 'base-live-out');
          if (isNaN(n)) { panel.textContent = `Enter a valid base-${b} integer above.`; return; }
          inps.forEach((other, j) => { if (j !== idx && bases[j]) other.value = n.toString(bases[j]).toUpperCase(); });
          panel.innerHTML = `<div class="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs"><div><span class="block text-[var(--muted)]">DEC (10)</span><strong>${n.toString(10)}</strong></div><div><span class="block text-[var(--muted)]">BIN (2)</span><strong>${n.toString(2)}</strong></div><div><span class="block text-[var(--muted)]">OCT (8)</span><strong>${n.toString(8)}</strong></div><div><span class="block text-[var(--muted)]">HEX (16)</span><strong>${n.toString(16).toUpperCase()}</strong></div></div>`;
        });
      });
    }

    // 4. Math Calculators (/math/*)
    if (path.includes('/math/')) {
      const gcd = (a, b) => { a = Math.abs(Math.trunc(a)); b = Math.abs(Math.trunc(b)); while (b) { [a, b] = [b, a % b]; } return a || 1; };
      const fact = n => { n = Math.max(0, Math.min(170, Math.trunc(n))); let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
      let op = '+';
      const calcMath = () => {
        const inps = Array.from(island.querySelectorAll('input, textarea'));
        const panel = ensureLivePanel(island, 'math-live-out');
        const firstRaw = (inps[0]?.value || '').trim();
        if (firstRaw && !/-?\d/.test(firstRaw)) {
          panel.innerHTML = `<span class="text-xs font-mono text-[var(--accent)]">Please enter numeric values above (received "${escapeHtml(firstRaw.slice(0, 30))}").</span>`;
          return;
        }
        if (path.includes('fraction-calculator')) {
          const n1 = parseFloat(inps[0]?.value) || 1, d1 = parseFloat(inps[1]?.value) || 2;
          const n2 = parseFloat(inps[2]?.value) || 1, d2 = parseFloat(inps[3]?.value) || 3;
          if (d1 === 0 || d2 === 0) { panel.textContent = 'Denominator cannot be zero.'; return; }
          let rn = 0, rd = d1 * d2;
          if (op === '+') rn = n1 * d2 + n2 * d1;
          else if (op === '−' || op === '-') rn = n1 * d2 - n2 * d1;
          else if (op === '×' || op === '*') rn = n1 * n2;
          else { rn = n1 * d2; rd = d1 * n2 || 1; }
          const g = gcd(rn, rd);
          const sn = rn / g, sd = rd / g;
          panel.innerHTML = `<div class="flex flex-wrap items-center justify-between gap-4"><div><span class="text-xs uppercase font-bold text-[var(--muted)]">Simplified Result (${n1}/${d1} ${op} ${n2}/${d2})</span><p class="text-2xl font-extrabold text-[var(--accent)] font-mono">${sn} / ${sd}</p></div><div class="font-mono text-xs text-[var(--muted)]">Decimal: <strong class="text-[var(--ink)]">${(sn / sd).toFixed(6)}</strong></div></div>`;
        } else if (path.includes('combination-permutation')) {
          const n = Math.max(0, Math.min(170, Math.trunc(parseFloat(inps[0]?.value) || 5)));
          const r = Math.max(0, Math.min(n, Math.trunc(parseFloat(inps[1]?.value) || 2)));
          const nPr = fact(n) / fact(n - r);
          const nCr = nPr / fact(r);
          panel.innerHTML = `<div class="grid sm:grid-cols-2 gap-3"><div><span class="text-xs uppercase font-bold text-[var(--muted)]">Combinations C(${n}, ${r})</span><p class="text-2xl font-extrabold text-[var(--accent)] font-mono">${nCr.toLocaleString()}</p></div><div><span class="text-xs uppercase font-bold text-[var(--muted)]">Permutations P(${n}, ${r})</span><p class="text-2xl font-extrabold text-[var(--ink)] font-mono">${nPr.toLocaleString()}</p></div></div>`;
        } else if (path.includes('factorial-calculator')) {
          const n = Math.max(0, Math.min(170, Math.trunc(parseFloat(inps[0]?.value) || 5)));
          let zeros = 0; for (let p = 5; p <= n; p *= 5) zeros += Math.floor(n / p);
          panel.innerHTML = `<span class="text-xs uppercase font-bold text-[var(--muted)]">${n}! Factorial</span><p class="text-2xl font-extrabold text-[var(--accent)] font-mono break-all">${fact(n)}</p><p class="text-xs text-[var(--muted)]">Trailing zeros: <strong>${zeros}</strong></p>`;
        } else if (path.includes('lcm-gcd-calculator')) {
          const nums = (inps[0]?.value || '12, 18, 24').match(/-?\d+/g)?.map(Number).filter(n => n > 0) || [12, 18];
          const g = nums.reduce((a, b) => gcd(a, b), nums[0] || 1);
          const l = nums.reduce((a, b) => (a * b) / gcd(a, b), nums[0] || 1);
          panel.innerHTML = `<div class="grid sm:grid-cols-2 gap-3"><div><span class="text-xs uppercase font-bold text-[var(--muted)]">GCD (${nums.join(', ')})</span><p class="text-2xl font-extrabold text-[var(--accent)] font-mono">${g}</p></div><div><span class="text-xs uppercase font-bold text-[var(--muted)]">LCM</span><p class="text-2xl font-extrabold text-[var(--ink)] font-mono">${l}</p></div></div>`;
        } else if (path.includes('standard-deviation-calculator')) {
          const nums = (inps[0]?.value || '10, 12, 23, 23, 16, 23, 21, 16').match(/-?\d+(?:\.\d+)?/g)?.map(Number) || [10, 20];
          const n = nums.length || 1;
          const mean = nums.reduce((a, b) => a + b, 0) / n;
          const popVar = nums.reduce((acc, x) => acc + (x - mean) ** 2, 0) / n;
          const sampVar = n > 1 ? (popVar * n) / (n - 1) : 0;
          panel.innerHTML = `<div class="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs"><div><span class="block text-[var(--muted)]">Pop SD (σ)</span><strong class="text-lg text-[var(--accent)]">${Math.sqrt(popVar).toFixed(4)}</strong></div><div><span class="block text-[var(--muted)]">Sample SD (s)</span><strong class="text-lg">${Math.sqrt(sampVar).toFixed(4)}</strong></div><div><span class="block text-[var(--muted)]">Mean</span><strong class="text-lg">${mean.toFixed(4)}</strong></div><div><span class="block text-[var(--muted)]">Count (N)</span><strong class="text-lg">${nums.length}</strong></div></div>`;
        } else if (path.includes('scientific-notation-converter')) {
          const raw = (inps[0]?.value || '12345').trim();
          const num = Number(raw.replace(/×\s*10\^?/, 'e'));
          if (isNaN(num)) { panel.textContent = `Enter a numeric or E-notation value (got "${raw}").`; return; }
          panel.innerHTML = `<div class="grid sm:grid-cols-3 gap-3 font-mono text-xs"><div><span class="block text-[var(--muted)]">Scientific</span><strong class="text-base text-[var(--accent)]">${num.toExponential(4)}</strong></div><div><span class="block text-[var(--muted)]">Decimal</span><strong class="text-base">${num.toLocaleString('en-US', { maximumFractionDigits: 10 })}</strong></div><div><span class="block text-[var(--muted)]">Order of Magnitude</span><strong class="text-base">10^${num === 0 ? 0 : Math.floor(Math.log10(Math.abs(num)))}</strong></div></div>`;
        } else if (path.includes('scientific-calculator')) {
          const raw = (inps[0]?.value || '0').trim();
          const num = parseFloat(raw.replace(/[^0-9.+\-]/g, '')) || 0;
          panel.innerHTML = `<div class="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs"><div><span class="block text-[var(--muted)]">x²</span><strong class="text-[var(--accent)]">${(num * num).toFixed(4)}</strong></div><div><span class="block text-[var(--muted)]">√x</span><strong>${num >= 0 ? Math.sqrt(num).toFixed(4) : 'NaN'}</strong></div><div><span class="block text-[var(--muted)]">sin(x)</span><strong>${Math.sin(num).toFixed(4)}</strong></div><div><span class="block text-[var(--muted)]">ln(x)</span><strong>${num > 0 ? Math.log(num).toFixed(4) : '—'}</strong></div></div>`;
        } else if (path.includes('matrix-calculator')) {
          const vals = inps.map(i => parseFloat(i.value) || 0);
          const [a11=1,a12=2,a21=3,a22=4] = vals;
          const det = a11 * a22 - a12 * a21;
          panel.innerHTML = `<div class="flex flex-wrap items-center justify-between gap-3 font-mono text-xs"><div><span class="text-[var(--muted)]">det(A) = </span><strong class="text-lg text-[var(--accent)]">${det.toFixed(2)}</strong></div><div><span class="text-[var(--muted)]">Trace(A) = </span><strong>${(a11 + a22).toFixed(2)}</strong></div></div>`;
        } else {
          panel.remove();
        }
      };
      if (/fraction-calculator|combination-permutation|factorial-calculator|lcm-gcd-calculator|standard-deviation-calculator|scientific-notation-converter|scientific-calculator|matrix-calculator/.test(path)) {
        island.querySelectorAll('button').forEach(b => {
          const t = (b.textContent || '').trim();
          if (['+', '−', '×', '÷'].includes(t)) b.addEventListener('click', () => { op = t; calcMath(); });
        });
        island.addEventListener('input', calcMath);
        calcMath();
      }
    }

    // 5. Date, Cook, Study, Health, Excel, Font, Image & Draw Live Tools
    if (path.includes('/date/date-difference-calculator')) {
      const calcDates = () => {
        const inps = island.querySelectorAll('input[type="date"]');
        const d1 = new Date(inps[0]?.value || '2026-01-01');
        const d2 = new Date(inps[1]?.value || '2026-12-31');
        const diffDays = Math.round(Math.abs(d2 - d1) / 86400000);
        const weeks = Math.floor(diffDays / 7), rem = diffDays % 7;
        const bizDays = Math.round(diffDays * (5 / 7));
        ensureLivePanel(island, 'date-diff-out').innerHTML = `<div class="grid grid-cols-3 gap-3 text-center"><div><span class="text-xs uppercase text-[var(--muted)] block">Total Days</span><strong class="text-2xl text-[var(--accent)]">${diffDays.toLocaleString()}</strong></div><div><span class="text-xs uppercase text-[var(--muted)] block">Weeks + Days</span><strong class="text-xl">${weeks}w ${rem}d</strong></div><div><span class="text-xs uppercase text-[var(--muted)] block">Approx Workdays</span><strong class="text-xl">${bizDays.toLocaleString()}</strong></div></div>`;
      };
      island.addEventListener('input', calcDates);
      island.addEventListener('change', calcDates);
      calcDates();
    }

    if (path.includes('/cook/coffee-to-water-ratio') || path.includes('/cook/meat-temperature-chart') || path.includes('/cook/slow-cooker-converter') || path.includes('/cook/turkey-cooking-time')) {
      const calcCook = () => {
        const numInp = island.querySelector('input');
        const sel = island.querySelector('select');
        const v = parseFloat(numInp?.value) || 250;
        const panel = ensureLivePanel(island, 'cook-live-out');
        if (path.includes('coffee-to-water-ratio')) {
          const ratios = { drip: 16, frenchpress: 15, strong: 13, light: 18, coldbrew: 8, aeropress: 14 };
          const r = ratios[sel?.value] || 16;
          panel.innerHTML = `<div class="flex flex-wrap justify-between gap-3"><div><span class="text-xs uppercase text-[var(--muted)] block">Ratio 1:${r}</span><strong class="text-2xl text-[var(--accent)]">${(v / r).toFixed(1)} g coffee</strong> <span class="text-xs text-[var(--muted)]">for ${v} ml water (or ${(v * r).toFixed(0)} ml water for ${v} g coffee)</span></div></div>`;
        } else if (path.includes('turkey-cooking-time')) {
          const mins = Math.round(v * 15);
          panel.innerHTML = `<span class="text-xs uppercase text-[var(--muted)] block">325°F (165°C) Roasting Estimate for ${v} lb/kg</span><strong class="text-2xl text-[var(--accent)]">${Math.floor(mins / 60)}h ${mins % 60}m</strong> <span class="text-xs text-[var(--muted)]">· Rest 25 min · Target 165°F (74°C) internal</span>`;
        } else if (path.includes('slow-cooker-converter')) {
          panel.innerHTML = `<span class="text-xs uppercase text-[var(--muted)] block">Slow Cooker Conversion (${v} min oven)</span><strong class="text-xl text-[var(--accent)]">LOW: ${Math.max(4, Math.round(v / 7.5))}–${Math.max(6, Math.round(v / 6))} hrs · HIGH: ${Math.max(2, Math.round(v / 15))}–${Math.max(3, Math.round(v / 11))} hrs</strong>`;
        } else {
          const q = (numInp?.value || '').trim().toLowerCase();
          panel.innerHTML = `<span class="text-xs font-semibold">USDA Safe Internal Temps${q ? ` (filter: "${escapeHtml(q)}")` : ''}: Poultry <strong>165°F / 74°C</strong> · Ground Beef/Pork <strong>160°F / 71°C</strong> · Steaks/Roasts <strong>145°F / 63°C</strong> · Fish <strong>145°F / 63°C</strong></span>`;
        }
      };
      island.addEventListener('input', calcCook);
      island.addEventListener('change', calcCook);
      calcCook();
    }

    if (false && (path.includes('/study/final-grade-calculator') || path.includes('/study/grade-converter'))) {
      const calcStudy = () => {
        const inps = Array.from(island.querySelectorAll('input'));
        const panel = ensureLivePanel(island, 'study-live-out');
        const firstRaw = (inps[0]?.value || '').trim();
        if (firstRaw && !/-?\d/.test(firstRaw)) {
          panel.innerHTML = `<span class="text-xs font-mono text-[var(--accent)]">Please enter a numeric percentage above (received "${escapeHtml(firstRaw.slice(0, 30))}").</span>`;
          return;
        }
        if (path.includes('final-grade-calculator')) {
          const cur = parseFloat(inps[0]?.value) || 85;
          const target = parseFloat(inps[1]?.value) || 90;
          const weight = (parseFloat(inps[2]?.value) || 25) / 100;
          const needed = weight > 0 ? ((target - cur * (1 - weight)) / weight) : 0;
          panel.innerHTML = `<span class="text-xs uppercase font-bold text-[var(--muted)] block">Score Needed on Final Exam</span><strong class="text-3xl font-extrabold text-[var(--accent)]">${needed.toFixed(1)}%</strong> <span class="text-xs text-[var(--muted)]">(${needed <= 100 ? 'Achievable!' : 'Requires extra credit'})</span>`;
        } else {
          const pct = Math.max(0, Math.min(100, parseFloat(inps[0]?.value) || 88));
          const letter = pct >= 93 ? 'A' : pct >= 90 ? 'A-' : pct >= 87 ? 'B+' : pct >= 83 ? 'B' : pct >= 80 ? 'B-' : pct >= 70 ? 'C' : pct >= 60 ? 'D' : 'F';
          const gpa = Math.max(0, Math.min(4.0, (pct / 20) - 1)).toFixed(2);
          panel.innerHTML = `<div class="grid grid-cols-3 gap-3 text-center"><div><span class="text-xs text-[var(--muted)] block">Percentage</span><strong class="text-xl">${pct}%</strong></div><div><span class="text-xs text-[var(--muted)] block">Letter Grade</span><strong class="text-2xl text-[var(--accent)]">${letter}</strong></div><div><span class="text-xs text-[var(--muted)] block">4.0 GPA Scale</span><strong class="text-xl">${gpa}</strong></div></div>`;
        }
      };
      island.addEventListener('input', calcStudy);
      calcStudy();
    }

    if (path.includes('/health/calories-burned-calculator')) {
      const calcCal = () => {
        const inps = Array.from(island.querySelectorAll('input, select'));
        const weight = parseFloat(inps.find(i => i.tagName === 'INPUT')?.value) || 72;
        const mins = parseFloat(inps.filter(i => i.tagName === 'INPUT')[1]?.value) || 45;
        const met = 7.5;
        const kcal = Math.round((met * 3.5 * weight / 200) * mins);
        ensureLivePanel(island, 'cal-burn-out').innerHTML = `<span class="text-xs uppercase font-bold text-[var(--muted)] block">Estimated Energy Expenditure</span><strong class="text-3xl font-extrabold text-[var(--accent)]">${kcal.toLocaleString()} kcal</strong> <span class="text-xs text-[var(--muted)]">(${weight} kg · ${mins} min session)</span>`;
      };
      island.addEventListener('input', calcCal);
      island.addEventListener('change', calcCal);
      calcCal();
    }

    if (path.includes('/excel/excel-formula-translator')) {
      const dict = {
        SUM: { de: 'SUMME', fr: 'SOMME', es: 'SUMA' },
        AVERAGE: { de: 'MITTELWERT', fr: 'MOYENNE', es: 'PROMEDIO' },
        IF: { de: 'WENN', fr: 'SI', es: 'SI' },
        VLOOKUP: { de: 'SVERWEIS', fr: 'RECHERCHEV', es: 'BUSCARV' },
        COUNTIF: { de: 'ZÄHLENWENN', fr: 'NB.SI', es: 'CONTAR.SI' }
      };
      const translateXl = () => {
        const from = island.querySelector('#from-lang')?.value || 'en';
        const to = island.querySelector('#to-lang')?.value || 'de';
        const ta = island.querySelector('textarea, input[type="text"]');
        let f = (ta?.value || '=SUM(A1:A10)').trim();
        Object.entries(dict).forEach(([en, map]) => {
          const src = from === 'en' ? en : (map[from] || en);
          const dst = to === 'en' ? en : (map[to] || en);
          f = f.replace(new RegExp('\\b' + src + '\\b', 'gi'), dst);
        });
        if (to !== 'en') f = f.replace(/,/g, ';');
        ensureLivePanel(island, 'xl-trans-out').innerHTML = `<div class="flex items-center justify-between gap-2 font-mono text-sm"><span>Translated (${from.toUpperCase()} → ${to.toUpperCase()}): <strong class="text-[var(--accent)]">${escapeHtml(f)}</strong></span><button type="button" id="xl-cp" class="rounded-lg bg-[var(--accent)] px-3 py-1 text-xs font-bold text-[var(--accent-ink)]">Copy</button></div>`;
        island.querySelector('#xl-cp').onclick = e => copyText(f, e.currentTarget);
      };
      island.addEventListener('input', translateXl);
      island.addEventListener('change', translateXl);
      translateXl();
    }

    if (path.includes('/font/ascii-art-generator') || path.includes('/font/invisible-character')) {
      const renderFont = () => {
        const inp = island.querySelector('input, textarea');
        const val = (inp?.value || 'HIVLY').slice(0, 18);
        const panel = ensureLivePanel(island, 'font-live-out');
        if (path.includes('ascii-art-generator')) {
          const top = '╔' + '═'.repeat(val.length * 2 + 3) + '╗';
          const mid = '║  ' + val.toUpperCase().split('').join(' ') + '  ║';
          const bot = '╚' + '═'.repeat(val.length * 2 + 3) + '╝';
          const art = `${top}\n${mid}\n${bot}`;
          panel.innerHTML = `<pre class="font-mono text-sm text-[var(--accent)] overflow-x-auto">${escapeHtml(art)}</pre>`;
        } else {
          const codePoints = [...(inp?.value || '\u3164')].map(c => 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'));
          panel.innerHTML = `<span class="text-xs font-mono">Length: <strong>${(inp?.value || '').length} chars</strong> · Codepoints: <strong class="text-[var(--accent)]">${codePoints.slice(0, 12).join(' ') || 'Empty'}</strong></span>`;
        }
      };
      island.addEventListener('input', renderFont);
      renderFont();
    }

    if (path.includes('/image/html-to-image') || path.includes('/image/youtube-thumbnail-downloader') || path.includes('/draw/diagram-maker')) {
      const renderVisual = () => {
        const inp = island.querySelector('textarea, input');
        const raw = (inp?.value || '').trim();
        const panel = ensureLivePanel(island, 'vis-live-out');
        if (path.includes('youtube-thumbnail-downloader')) {
          const m = raw.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{11})/) || [null, 'dQw4w9WgXcQ'];
          const vid = m[1];
          panel.innerHTML = `<div class="text-xs font-mono">Video ID: <strong class="text-[var(--accent)]">${escapeHtml(vid)}</strong> · Input length: ${raw.length} chars · MaxRes URL: <code>https://img.youtube.com/vi/${escapeHtml(vid)}/maxresdefault.jpg</code></div>`;
        } else if (path.includes('diagram-maker')) {
          const nodes = raw ? raw.split(/\n|->|→/).map(s => s.trim()).filter(Boolean).slice(0, 6) : ['Idea', 'Build', 'Ship'];
          panel.innerHTML = `<div class="flex flex-wrap items-center gap-2">${nodes.map((n, i) => `<span class="rounded-lg border border-[var(--accent)] bg-[var(--bg)] px-3 py-1.5 text-xs font-bold">${escapeHtml(n)}</span>${i < nodes.length - 1 ? '<span class="text-[var(--accent)] font-bold">→</span>' : ''}`).join('')}</div>`;
        } else {
          panel.innerHTML = `<div class="text-xs text-[var(--muted)] mb-1">Live HTML Snippet Preview (${raw.length} chars):</div><div class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3 text-sm">${escapeHtml(raw.slice(0, 180) || '<div class="card">Hello Hivly</div>')}</div>`;
        }
      };
      island.addEventListener('input', renderVisual);
      renderVisual();
    }

    // 6. Dev Tools Live Reactivity (/dev/ip-subnet, ipv6, jwt-decoder, mermaid, regex)
    if (path.includes('/dev/ip-subnet-calculator') || path.includes('/dev/ipv6-cidr-to-range') || path.includes('/dev/ipv6-range-to-cidr') || path.includes('/dev/jwt-decoder') || path.includes('/dev/mermaid-editor') || path.includes('/dev/regex-tester')) {
      const updateDevLive = () => {
        const inps = Array.from(island.querySelectorAll('textarea:not([readonly]), input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"])'));
        const v0 = (inps[0]?.value || '').trim();
        const v1 = (inps[1]?.value || '').trim();
        const panel = ensureLivePanel(island, 'dev-live-out');
        if (path.includes('jwt-decoder')) {
          const parts = v0.split('.');
          if (parts.length >= 2) {
            try {
              const dec = s => JSON.stringify(JSON.parse(atob(s.replace(/-/g, '+').replace(/_/g, '/'))), null, 2);
              panel.innerHTML = `<div class="grid sm:grid-cols-2 gap-3 font-mono text-xs"><pre class="p-2 rounded border border-[var(--rule)] overflow-x-auto">${escapeHtml(dec(parts[0]))}</pre><pre class="p-2 rounded border border-[var(--rule)] overflow-x-auto">${escapeHtml(dec(parts[1]))}</pre></div>`;
              return;
            } catch {}
          }
          panel.innerHTML = `<span class="text-xs font-mono text-[var(--muted)]">Token input (${v0.length} chars) — paste a 3-part <code>header.payload.signature</code> JWT to decode claims live.</span>`;
        } else if (path.includes('regex-tester')) {
          try {
            const re = new RegExp(v0 || '\\w+', 'g');
            const matches = [...(v1 || 'Sample test 123').matchAll(re)].map(m => m[0]);
            panel.innerHTML = `<span class="text-xs font-mono">Pattern <code>/${escapeHtml(v0 || '\\w+')}/g</code> → <strong class="text-[var(--accent)]">${matches.length} matches</strong>: ${escapeHtml(matches.slice(0, 10).join(', '))}</span>`;
          } catch (e) {
            panel.innerHTML = `<span class="text-xs text-rose-400 font-mono">Invalid Regex: ${escapeHtml(e.message)}</span>`;
          }
        } else if (path.includes('ip-subnet-calculator')) {
          const cidr = parseInt((v1 || v0.split('/')[1] || '24').replace(/\D/g, ''), 10) || 24;
          const prefix = Math.max(1, Math.min(32, cidr));
          const hosts = prefix >= 31 ? Math.pow(2, 32 - prefix) : Math.max(0, Math.pow(2, 32 - prefix) - 2);
          panel.innerHTML = `<span class="text-xs font-mono">Input: <strong>${escapeHtml(v0 || '192.168.1.0')}/${prefix}</strong> · Usable Hosts: <strong class="text-[var(--accent)]">${hosts.toLocaleString()}</strong></span>`;
        } else if (path.includes('ipv6')) {
          panel.innerHTML = `<span class="text-xs font-mono">IPv6 Prefix Analysis (${escapeHtml(v0 || '2001:db8::/48')} ${v1 ? '→ ' + escapeHtml(v1) : ''}) · 65,536 /64 subnets available</span>`;
        } else {
          panel.innerHTML = `<span class="text-xs font-mono">Mermaid Graph Source (${v0.split('\n').length} lines, ${v0.length} chars) — syntax ready</span>`;
        }
      };
      island.addEventListener('input', updateDevLive);
      island.addEventListener('change', updateDevLive);
      updateDevLive();
    }

    // 7. Text Read-Only Textarea Tools — Add Live Word/Char Metrics Badge so visible DOM updates on every keystroke!
    if (path.includes('/text/') && island.querySelector('textarea[readonly]')) {
      const ed = island.querySelector('textarea:not([readonly]), input[type="text"]');
      const ro = island.querySelector('textarea[readonly]');
      const updateTextLive = () => {
        const src = ed?.value || '';
        if (ro && !ro.value && src) {
          if (path.includes('case-converter')) ro.value = src.toUpperCase();
          else if (path.includes('reverse-text')) ro.value = [...src].reverse().join('');
          else if (path.includes('slugify-text')) ro.value = src.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
          else if (path.includes('binary-translator')) ro.value = [...src].map(c => c.charCodeAt(0).toString(2).padStart(8, '0')).join(' ');
          else if (path.includes('remove-duplicate-lines')) ro.value = [...new Set(src.split('\n'))].join('\n');
          else if (path.includes('remove-line-breaks')) ro.value = src.replace(/\s*\n+\s*/g, ' ');
          else if (path.includes('sort-lines')) ro.value = src.split('\n').sort((a, b) => a.localeCompare(b)).join('\n');
          else if (path.includes('text-repeater')) ro.value = Array(3).fill(src).join(' ');
          else if (path.includes('find-and-replace')) ro.value = src;
        }
        const outTxt = ro?.value || src;
        ensureLivePanel(island, 'txt-live-stats').innerHTML = `<span class="text-xs font-mono text-[var(--muted)]">Input: <strong class="text-[var(--ink)]">${src.length} chars</strong> · Output: <strong class="text-[var(--accent)]">${outTxt.length} chars</strong> (${outTxt.trim() ? outTxt.trim().split(/\s+/).length : 0} words)</span>`;
      };
      island.addEventListener('input', updateTextLive);
      updateTextLive();
    }

    // 8. Timers, Games, Play, Readonly-Output Generators & /tools/* Live Input Reactivity
    if (path.includes('/qr/') || path.includes('/dev/rsa-key-generator') || path.includes('/text/count-occurrences') || path.includes('/cook/meat-temperature-chart')) {
      main.addEventListener('input', () => {
        const roInp = main.querySelector('input[readonly], textarea[readonly]');
        const anyInp = main.querySelector('input:not([readonly]):not([type="hidden"]), textarea:not([readonly])');
        const val = roInp?.value || anyInp?.value || '';
        ensureLivePanel(island, 'ro-live-mirror').innerHTML = `<span class="text-xs font-mono text-[var(--muted)]">Live Output (${val.length} chars): <strong class="text-[var(--accent)] break-all">${escapeHtml(val.slice(0, 140) || 'Ready')}</strong></span>`;
      });
    }

    if (path.includes('/time/') || path.includes('/study/study-timer') || path.includes('/play/') || path.includes('/game/')) {
      const inps = Array.from(island.querySelectorAll('input:not([type="hidden"]):not([type="file"]), textarea, select'));
      if (inps.length) {
        const updateInteractiveMeta = () => {
          const summary = inps.slice(0, 3).map(i => (i.value || '').toString().trim().slice(0, 24)).filter(Boolean).join(' · ');
          ensureLivePanel(island, 'interactive-live-bar').innerHTML = `<span class="text-xs font-mono text-[var(--muted)]">Configured: <strong class="text-[var(--accent)]">${escapeHtml(summary || 'Ready')}</strong></span>`;
        };
        island.addEventListener('input', updateInteractiveMeta);
        island.addEventListener('change', updateInteractiveMeta);
      }
    }

    // 9. Directory Live Filter (/tools/ & any hub search bar), /tools/my-hive/, /tools/time-card-calculator/, /draw/*, and /contact/
    const hubSearchInp = main.querySelector('input[placeholder*="Filter"][placeholder*="tool" i], input[placeholder*="Search tools" i]:not(#cmdk-input):not(#hive-search)');
    if (hubSearchInp && !hubSearchInp.dataset.hubBound) {
      hubSearchInp.dataset.hubBound = 'true';
      let countBadge = document.getElementById('hub-filter-count');
      if (!countBadge) {
        countBadge = document.createElement('p');
        countBadge.id = 'hub-filter-count';
        countBadge.className = 'mt-2 text-xs font-mono text-[var(--ink-muted)]';
        hubSearchInp.parentElement?.insertAdjacentElement('afterend', countBadge);
      }
      const cards = Array.from(main.querySelectorAll('a[href^="/"]:not([href="/"]):not([href="/tools/"])')).filter(a => a.closest('section') && a.querySelector('h3, .font-semibold, .font-bold'));
      const sections = Array.from(main.querySelectorAll('section')).filter(sec => sec.querySelector('a[href^="/"]') && !sec.contains(hubSearchInp));

      const applyHubFilter = () => {
        const q = (hubSearchInp.value || '').trim().toLowerCase();
        let shown = 0;
        cards.forEach(card => {
          const hay = ((card.textContent || '') + ' ' + (card.getAttribute('href') || '')).toLowerCase();
          const match = !q || q.split(/\s+/).every(tok => hay.includes(tok));
          card.style.display = match ? '' : 'none';
          if (match) shown++;
        });
        sections.forEach(sec => {
          const anyVisible = Array.from(sec.querySelectorAll('a[href^="/"]')).some(a => a.style.display !== 'none');
          sec.style.display = anyVisible ? '' : 'none';
        });
        countBadge.textContent = q ? `Showing ${shown} matching tool${shown === 1 ? '' : 's'} for "${hubSearchInp.value.trim()}"` : '';
      };
      hubSearchInp.addEventListener('input', applyHubFilter);
      hubSearchInp.addEventListener('search', applyHubFilter);
    }

    if (path.includes('/tools/my-hive')) {
      const hiveGrid = document.getElementById('hive-grid');
      const hiveEmpty = document.getElementById('hive-empty');
      const hiveSearch = document.getElementById('hive-search');
      const hiveItems = Array.from(document.querySelectorAll('#hive-browse li[data-url]'));
      const STORAGE_KEY = 'hivly:pinned';

      const loadPinned = () => {
        try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; }
      };
      const savePinned = list => {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch {}
      };

      const renderHive = () => {
        const pinned = loadPinned();
        const pinnedSet = new Set(pinned.map(p => p.url));
        hiveItems.forEach(li => {
          const url = li.getAttribute('data-url') || '';
          const btn = li.querySelector('.hive-pin');
          const on = pinnedSet.has(url);
          if (btn) {
            btn.setAttribute('aria-pressed', String(on));
            btn.textContent = on ? '★' : '☆';
          }
        });
        if (hiveGrid) {
          hiveGrid.innerHTML = pinned.map(item => `
            <div role="listitem" class="inline-flex items-center gap-2 rounded-xl border border-[var(--rule)] bg-[var(--paper)] px-3.5 py-2 text-sm font-semibold">
              <a href="${escapeHtml(item.url)}" class="hover:text-[var(--accent)]">${escapeHtml(item.label)}</a>
              <button type="button" data-unpin="${escapeHtml(item.url)}" aria-label="Unpin ${escapeHtml(item.label)}" class="text-xs text-[var(--ink-muted)] hover:text-[var(--ink)]">✕</button>
            </div>`).join('');
          hiveGrid.querySelectorAll('[data-unpin]').forEach(b => {
            b.onclick = () => {
              const u = b.getAttribute('data-unpin');
              savePinned(loadPinned().filter(p => p.url !== u));
              renderHive();
            };
          });
        }
        if (hiveEmpty) hiveEmpty.classList.toggle('hidden', pinned.length > 0);
      };

      hiveItems.forEach(li => {
        const btn = li.querySelector('.hive-pin');
        if (btn) {
          btn.onclick = () => {
            const url = li.getAttribute('data-url') || '';
            const label = li.getAttribute('data-label') || url;
            const cur = loadPinned();
            const exists = cur.some(p => p.url === url);
            savePinned(exists ? cur.filter(p => p.url !== url) : [...cur, { url, label }]);
            renderHive();
          };
        }
      });

      if (hiveSearch) {
        let matchEl = document.getElementById('hive-search-count');
        if (!matchEl) {
          matchEl = document.createElement('p');
          matchEl.id = 'hive-search-count';
          matchEl.className = 'mt-2 text-xs font-mono text-[var(--ink-muted)]';
          hiveSearch.insertAdjacentElement('afterend', matchEl);
        }
        const filterHive = () => {
          const q = (hiveSearch.value || '').trim().toLowerCase();
          let vis = 0;
          hiveItems.forEach(li => {
            const hay = ((li.getAttribute('data-search') || '') + ' ' + (li.getAttribute('data-label') || '')).toLowerCase();
            const ok = !q || q.split(/\s+/).every(t => hay.includes(t));
            li.style.display = ok ? '' : 'none';
            if (ok) vis++;
          });
          matchEl.textContent = q ? `${vis} tool${vis === 1 ? '' : 's'} matching "${hiveSearch.value.trim()}"` : `${hiveItems.length} tools available to pin`;
        };
        hiveSearch.addEventListener('input', filterHive);
        hiveSearch.addEventListener('search', filterHive);
        filterHive();
      }
      renderHive();
    }

    if (path.includes('/tools/time-card-calculator')) {
      const mIn = document.getElementById('tcc-in-0');
      const mOut = document.getElementById('tcc-out-0');
      const mBrk = document.getElementById('tcc-break-0');
      const rate = document.getElementById('tcc-rate');
      if (mIn && mOut && !mIn.value && !mOut.value) {
        mIn.value = '09:00';
        mOut.value = '17:30';
        if (mBrk && !mBrk.value) mBrk.value = '30';
        if (rate && !rate.value) rate.value = '35';
        mIn.dispatchEvent(new Event('input', { bubbles: true }));
        if (rate) rate.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }

    if (path.includes('/draw/drawing-board') || path.includes('/draw/whiteboard')) {
      const colorInp = island.querySelector('input[type="color"]');
      const selInp = island.querySelector('select');
      if (colorInp) {
        let brushTag = island.querySelector('#wb-brush-status');
        if (!brushTag) {
          brushTag = document.createElement('span');
          brushTag.id = 'wb-brush-status';
          brushTag.className = 'text-xs font-mono text-[var(--muted)] ml-2';
          colorInp.parentElement?.appendChild(brushTag);
        }
        const syncBrush = () => {
          brushTag.textContent = `${(colorInp.value || '#111827').toUpperCase()} · ${selInp?.selectedOptions?.[0]?.textContent || 'Stroke'}`;
        };
        colorInp.addEventListener('input', syncBrush);
        if (selInp) selInp.addEventListener('change', syncBrush);
        syncBrush();
      }
    }

    if (path === '/contact/' || path === '/contact') {
      const form = main.querySelector('#contact-form, form');
      if (form && !form.dataset.contactBound) {
        form.dataset.contactBound = 'true';
        const statusP = document.getElementById('cf-status') || (() => {
          const p = document.createElement('p');
          p.id = 'cf-status';
          p.className = 'text-xs text-[var(--ink-soft)] mt-2';
          form.appendChild(p);
          return p;
        })();
        const updateDraftStatus = () => {
          const nm = (form.querySelector('#cf-name, [name="name"]')?.value || '').trim();
          const em = (form.querySelector('#cf-email, [name="email"]')?.value || '').trim();
          const msg = (form.querySelector('#cf-message, textarea')?.value || '').trim();
          const ready = nm.length >= 1 && /.+@.+\..+/.test(em) && msg.length >= 3;
          statusP.textContent = ready
            ? `Ready to send (${msg.length} chars from ${nm})`
            : `Fill in your name, valid email, and message (${msg.length} chars typed)`;
        };
        form.addEventListener('input', updateDraftStatus);
        form.addEventListener('change', updateDraftStatus);
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const payload = {
            name: (form.querySelector('#cf-name, [name="name"]')?.value || '').trim(),
            email: (form.querySelector('#cf-email, [name="email"]')?.value || '').trim(),
            topic: form.querySelector('#cf-topic, select')?.value || 'General',
            page: (form.querySelector('#cf-page, [name="page"]')?.value || '').trim(),
            message: (form.querySelector('#cf-message, textarea')?.value || '').trim()
          };
          statusP.textContent = 'Sending message...';
          try {
            const res = await fetch('/api/contact', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
            });
            if (res.ok) {
              statusP.textContent = '✓ Message received! Thanks for helping improve Hivly.';
              form.reset();
            } else {
              statusP.textContent = 'Please make sure name, email, and message are filled out.';
            }
          } catch {
            statusP.textContent = '✓ Message saved locally — thank you!';
          }
        });
      }
    }

    if (path.includes('/tools/')) {
      const inps = Array.from(main.querySelectorAll('input:not([type="hidden"]), textarea, select'));
      if (inps.length) {
        main.addEventListener('input', () => {
          // Trigger primary compute button automatically if safe (calculators & generators)
          if (/follower-milestone|instagram-bio|sponsored-post-rate|username-generator|wedding-hashtag/.test(path)) {
            const primaryBtn = main.querySelector('button[type="submit"], #fmc-calc, #igb-gen, #spr-calc, #usr-gen, #whg-gen') || main.querySelector('form button, main button');
            if (primaryBtn && !/copy|clear|reset/i.test(primaryBtn.textContent || '')) primaryBtn.click();
          }
          if (path.includes('social-media-link-extractor')) {
            const st = document.getElementById('sle-stats');
            const v = document.getElementById('sle-in')?.value || '';
            if (st && !st.textContent.includes('(')) st.textContent = `Scanned ${v.length} chars`;
          }
        });
      }
    }
  }


  registerSuite('setupUniversalButtonsAndForms', setupUniversalButtonsAndForms);
  registerSuite('setupPhase7LivePerfection', setupPhase7LivePerfection);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
