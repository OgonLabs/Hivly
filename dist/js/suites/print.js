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

  function setupPhase4BPrint(ctx) {
    const path = ctx.path;
    const cat = ctx.category;
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;
    const { renderIslandResults, wirePressedGroups, getPressedText } = phase4bHelpers(island);
    if ((cat === 'print' || path.includes('/print/')) && !document.getElementById('tool-interactive-area')) {
      const grid = island.querySelector('.grid');
      const sidebar = grid?.children?.[0];
      const previewHost = grid?.children?.[1];
      if (sidebar && previewHost) {
        const renderPrintable = () => {
          const allText = Array.from(sidebar.querySelectorAll('input, select, textarea')).map(el => `${el.previousElementSibling?.textContent || ''}:${el.value}`);
          const pressed = Array.from(sidebar.querySelectorAll('button[aria-pressed="true"]')).map(b => b.textContent.trim());
          const isLandscape = pressed.some(p => /landscape/i.test(p)) || sidebar.querySelector('select')?.value === 'landscape';
          const isLetter = pressed.some(p => /letter/i.test(p));
          const W = isLandscape ? (isLetter ? 279 : 297) : (isLetter ? 216 : 210);
          const H = isLandscape ? (isLetter ? 216 : 210) : (isLetter ? 279 : 297);
          const numInps = Array.from(sidebar.querySelectorAll('input[type="number"]'));
          const txtInps = Array.from(sidebar.querySelectorAll('input[type="text"], input:not([type])'));
          const spacing = Math.max(2, Math.min(40, parseFloat(numInps[0]?.value) || 7));
          const strokeMap = { 'Light grey': '#cbd5e1', 'Grey': '#94a3b8', 'Blue': '#60a5fa', 'Dark': '#334155' };
          const stroke = Object.entries(strokeMap).find(([k]) => pressed.includes(k))?.[1] || '#94a3b8';
          const sw = pressed.includes('Bold') ? 0.45 : 0.22;
          let svgInner = '';

          if (path.includes('graph-paper') && !path.includes('isometric')) {
            const step = pressed.includes('inch') ? spacing * 6.35 : spacing;
            for (let x = 10; x <= W - 10; x += step) svgInner += `<line x1="${x.toFixed(1)}" y1="10" x2="${x.toFixed(1)}" y2="${H - 10}" stroke="${stroke}" stroke-width="${sw}"/>`;
            for (let y = 10; y <= H - 10; y += step) svgInner += `<line x1="10" y1="${y.toFixed(1)}" x2="${W - 10}" y2="${y.toFixed(1)}" stroke="${stroke}" stroke-width="${sw}"/>`;
          } else if (path.includes('isometric')) {
            const step = Math.max(4, spacing);
            for (let y = -H; y <= H * 2; y += step) {
              svgInner += `<line x1="10" y1="${y}" x2="${W - 10}" y2="${y + (W - 20) * 0.577}" stroke="${stroke}" stroke-width="${sw}"/>`;
              svgInner += `<line x1="10" y1="${y}" x2="${W - 10}" y2="${y - (W - 20) * 0.577}" stroke="${stroke}" stroke-width="${sw}"/>`;
            }
          } else if (path.includes('lined-paper') || path.includes('handwriting')) {
            const isDot = pressed.some(p => /dot/i.test(p));
            for (let y = 22; y <= H - 14; y += spacing) {
              if (isDot) {
                for (let x = 14; x <= W - 14; x += spacing) svgInner += `<circle cx="${x}" cy="${y}" r="0.45" fill="${stroke}"/>`;
              } else {
                svgInner += `<line x1="12" y1="${y}" x2="${W - 12}" y2="${y}" stroke="${stroke}" stroke-width="${sw}"/>`;
                if (path.includes('handwriting')) svgInner += `<line x1="12" y1="${(y - spacing / 2).toFixed(1)}" x2="${W - 12}" y2="${(y - spacing / 2).toFixed(1)}" stroke="${stroke}" stroke-dasharray="1.2,1.2" stroke-width="0.18"/>`;
              }
            }
            svgInner += `<line x1="30" y1="10" x2="30" y2="${H - 10}" stroke="#f87171" stroke-width="0.3"/>`;
          } else if (path.includes('music-staff')) {
            const staves = Math.max(2, Math.min(16, parseInt(numInps[0]?.value, 10) || 10));
            const gap = (H - 36) / staves;
            for (let s = 0; s < staves; s++) {
              const base = 20 + s * gap;
              for (let l = 0; l < 5; l++) svgInner += `<line x1="16" y1="${(base + l * 2.2).toFixed(1)}" x2="${W - 16}" y2="${(base + l * 2.2).toFixed(1)}" stroke="#1e293b" stroke-width="0.25"/>`;
            }
          } else if (path.includes('multiplication-chart')) {
            const n = Math.max(5, Math.min(20, parseInt(numInps[0]?.value, 10) || 12));
            const blank = pressed.some(p => /blank/i.test(p));
            const cw = (W - 24) / (n + 1), ch = Math.min(cw, (H - 36) / (n + 1));
            for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) {
              const x = 12 + c * cw, y = 22 + r * ch;
              const hdr = r === 0 || c === 0;
              const txt = r === 0 && c === 0 ? '×' : (r === 0 ? c : (c === 0 ? r : (blank ? '' : r * c)));
              svgInner += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" fill="${hdr ? '#f1f5f9' : '#ffffff'}" stroke="#94a3b8" stroke-width="0.25"/>`;
              svgInner += `<text x="${(x + cw / 2).toFixed(1)}" y="${(y + ch * 0.68).toFixed(1)}" font-size="${Math.min(4.2, ch * 0.45).toFixed(1)}" font-weight="${hdr ? '700' : '400'}" text-anchor="middle" fill="#0f172a">${txt}</text>`;
            }
          } else if (path.includes('printable-certificate')) {
            const title = txtInps[0]?.value || 'CERTIFICATE OF ACHIEVEMENT';
            const rec = txtInps[1]?.value || 'Jane Doe';
            const reason = txtInps[2]?.value || 'in recognition of outstanding effort and dedication';
            const dt = txtInps[3]?.value || '20 November 2026';
            const sig = txtInps[4]?.value || 'SIGNATURE';
            svgInner = `<rect x="12" y="12" width="${W - 24}" height="${H - 24}" fill="none" stroke="#1e3a8a" stroke-width="1.2"/><rect x="15" y="15" width="${W - 30}" height="${H - 30}" fill="none" stroke="#d97706" stroke-width="0.45"/>
              <text x="${W / 2}" y="52" font-size="9" font-weight="700" text-anchor="middle" fill="#0f172a">${escapeHtml(title)}</text>
              <text x="${W / 2}" y="74" font-size="3.8" text-anchor="middle" fill="#64748b">Proudly presented to</text>
              <text x="${W / 2}" y="104" font-size="13" font-weight="700" text-anchor="middle" fill="#1e3a8a">${escapeHtml(rec)}</text>
              <text x="${W / 2}" y="126" font-size="4.2" text-anchor="middle" fill="#334155">${escapeHtml(reason)}</text>
              <text x="${W * 0.28}" y="${H - 28}" font-size="3.5" text-anchor="middle" fill="#0f172a">${escapeHtml(dt)}</text>
              <text x="${W * 0.72}" y="${H - 22}" font-size="3" text-anchor="middle" fill="#64748b">${escapeHtml(sig)}</text>`;
          } else if (path.includes('dot-grid')) {
            const step = Math.max(3, spacing || 5);
            for (let y = 12; y <= H - 12; y += step) {
              for (let x = 12; x <= W - 12; x += step) {
                svgInner += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${pressed.includes('Bold') ? '0.6' : '0.38'}" fill="${stroke}"/>`;
              }
            }
          } else if (path.includes('cornell-notes')) {
            const heading = txtInps[0]?.value || 'CORNELL NOTES';
            const cueX = Math.round(W * 0.31);
            const sumY = Math.round(H - 46);
            svgInner += `<text x="14" y="18" font-size="5.5" font-weight="700" fill="#0f172a">${escapeHtml(heading)}</text>`;
            svgInner += `<text x="${W - 14}" y="18" font-size="3.2" text-anchor="end" fill="#64748b">Date: _______________</text>`;
            svgInner += `<line x1="12" y1="23" x2="${W - 12}" y2="23" stroke="#334155" stroke-width="0.45"/>`;
            svgInner += `<text x="14" y="29" font-size="2.8" font-weight="700" fill="#64748b">CUES / QUESTIONS</text>`;
            svgInner += `<text x="${cueX + 4}" y="29" font-size="2.8" font-weight="700" fill="#64748b">NOTES</text>`;
            for (let y = 35; y < sumY - 4; y += Math.max(5, spacing || 7)) {
              svgInner += `<line x1="${cueX}" y1="${y.toFixed(1)}" x2="${W - 12}" y2="${y.toFixed(1)}" stroke="${stroke}" stroke-width="0.22"/>`;
            }
            svgInner += `<line x1="${cueX}" y1="23" x2="${cueX}" y2="${sumY}" stroke="#475569" stroke-width="0.38"/>`;
            svgInner += `<line x1="12" y1="${sumY}" x2="${W - 12}" y2="${sumY}" stroke="#334155" stroke-width="0.45"/>`;
            svgInner += `<text x="14" y="${sumY + 6}" font-size="2.8" font-weight="700" fill="#64748b">SUMMARY</text>`;
          } else if (path.includes('weekly-planner')) {
            const heading = txtInps[0]?.value || 'Weekly Planner';
            const startSun = pressed.some(p => /^sunday$/i.test(p));
            const isTodoMode = pressed.some(p => /to-do|block/i.test(p));
            const days = startSun ? ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] : ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
            const startHr = Math.max(0, Math.min(22, parseInt(numInps[0]?.value, 10) || 8));
            const endHr = Math.max(startHr + 2, Math.min(24, parseInt(numInps[1]?.value, 10) || 20));
            const leftPad = isTodoMode ? 12 : 26;
            const colW = (W - leftPad - 12) / 7;
            svgInner += `<text x="${leftPad}" y="17" font-size="6.2" font-weight="700" fill="#0f172a">${escapeHtml(heading)}</text>`;
            svgInner += `<text x="${W - 12}" y="17" font-size="3.3" text-anchor="end" fill="#64748b">Week of _______________</text>`;
            days.forEach((d, idx) => {
              const cx = leftPad + idx * colW;
              svgInner += `<rect x="${cx.toFixed(1)}" y="22" width="${colW.toFixed(1)}" height="8" fill="#1e293b" stroke="#cbd5e1" stroke-width="0.25"/>`;
              svgInner += `<text x="${(cx + colW / 2).toFixed(1)}" y="27.3" font-size="3.1" font-weight="700" text-anchor="middle" fill="#ffffff">${d}</text>`;
            });
            const rowCount = isTodoMode ? 10 : (endHr - startHr + 1);
            const rowH = (H - 42) / rowCount;
            for (let r = 0; r < rowCount; r++) {
              const ry = 30 + r * rowH;
              if (!isTodoMode) {
                svgInner += `<text x="${(leftPad - 2).toFixed(1)}" y="${(ry + 3.5).toFixed(1)}" font-size="2.5" text-anchor="end" fill="#64748b">${startHr + r}:00</text>`;
              }
              for (let c = 0; c < 7; c++) {
                const cx = leftPad + c * colW;
                svgInner += `<rect x="${cx.toFixed(1)}" y="${ry.toFixed(1)}" width="${colW.toFixed(1)}" height="${rowH.toFixed(1)}" fill="none" stroke="#cbd5e1" stroke-width="0.25"/>`;
                if (isTodoMode) {
                  svgInner += `<rect x="${(cx + 2).toFixed(1)}" y="${(ry + rowH * 0.28).toFixed(1)}" width="2.8" height="2.8" fill="none" stroke="#64748b" stroke-width="0.25"/>`;
                }
              }
            }
          } else if (path.includes('daily-planner')) {
            const heading = txtInps[0]?.value || 'Daily Planner';
            const startHr = Math.max(5, Math.min(12, parseInt(numInps[0]?.value, 10) || 7));
            const endHr = Math.max(startHr + 4, Math.min(23, parseInt(numInps[1]?.value, 10) || 21));
            const midX = Math.round(W * 0.52);
            svgInner += `<text x="14" y="18" font-size="6.5" font-weight="700" fill="#0f172a">${escapeHtml(heading)}</text>`;
            svgInner += `<text x="${W - 14}" y="18" font-size="3.2" text-anchor="end" fill="#64748b">Date: _______________</text>`;
            svgInner += `<text x="14" y="27" font-size="3" font-weight="700" fill="#334155">SCHEDULE</text>`;
            const hrs = endHr - startHr + 1;
            const rh = (H - 42) / hrs;
            for (let i = 0; i < hrs; i++) {
              const y = 31 + i * rh;
              svgInner += `<text x="25" y="${(y + 3.5).toFixed(1)}" font-size="2.6" text-anchor="end" fill="#64748b">${startHr + i}:00</text>`;
              svgInner += `<line x1="28" y1="${(y + rh - 1).toFixed(1)}" x2="${midX - 6}" y2="${(y + rh - 1).toFixed(1)}" stroke="#cbd5e1" stroke-width="0.25"/>`;
            }
            svgInner += `<text x="${midX}" y="27" font-size="3" font-weight="700" fill="#334155">TOP PRIORITIES</text>`;
            for (let p = 0; p < 3; p++) {
              const py = 32 + p * 11;
              svgInner += `<rect x="${midX}" y="${py}" width="${W - midX - 14}" height="8.5" rx="1" fill="#f8fafc" stroke="#cbd5e1" stroke-width="0.25"/>`;
            }
            svgInner += `<text x="${midX}" y="72" font-size="3" font-weight="700" fill="#334155">TO-DO LIST</text>`;
            for (let t = 0; t < 10; t++) {
              const ty = 78 + t * 9.5;
              svgInner += `<rect x="${midX}" y="${ty}" width="3.2" height="3.2" fill="none" stroke="#64748b" stroke-width="0.28"/><line x1="${midX + 5.5}" y1="${ty + 3.2}" x2="${W - 14}" y2="${ty + 3.2}" stroke="#cbd5e1" stroke-width="0.25"/>`;
            }
            svgInner += `<text x="${midX}" y="180" font-size="3" font-weight="700" fill="#334155">NOTES</text>`;
            svgInner += `<rect x="${midX}" y="184" width="${W - midX - 14}" height="${Math.max(24, H - 198)}" rx="1.5" fill="none" stroke="#cbd5e1" stroke-width="0.3"/>`;
          } else if (path.includes('monthly-planner') || path.includes('calendar')) {
            const selects = sidebar.querySelectorAll('select');
            const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
            const mIdx = selects[0] ? Math.max(0, Math.min(11, parseInt(selects[0].value, 10) || selects[0].selectedIndex || 0)) : 10;
            const yr = parseInt(numInps[0]?.value, 10) || 2026;
            const startMon = pressed.some(p => /^monday$/i.test(p));
            const days = startMon ? ['MON','TUE','WED','THU','FRI','SAT','SUN'] : ['SUN','MON','TUE','WED','THU','FRI','SAT'];
            const firstDow = new Date(yr, mIdx, 1).getDay();
            const offset = startMon ? (firstDow + 6) % 7 : firstDow;
            const daysInMonth = new Date(yr, mIdx + 1, 0).getDate();
            const heading = txtInps[0]?.value || `${monthNames[mIdx]} ${yr}`;
            const cw = (W - 24) / 7, ch = (H - 42) / 6;
            svgInner += `<text x="12" y="18" font-size="6.8" font-weight="700" fill="#0f172a">${escapeHtml(heading)}</text>`;
            days.forEach((d, idx) => {
              const x = 12 + idx * cw;
              svgInner += `<rect x="${x.toFixed(1)}" y="23" width="${cw.toFixed(1)}" height="7" fill="#1e293b" stroke="#cbd5e1" stroke-width="0.25"/>`;
              svgInner += `<text x="${(x + cw / 2).toFixed(1)}" y="27.8" font-size="2.9" font-weight="700" text-anchor="middle" fill="#ffffff">${d}</text>`;
            });
            for (let slot = 0; slot < 42; slot++) {
              const r = Math.floor(slot / 7), c = slot % 7;
              const x = 12 + c * cw, y = 30 + r * ch;
              const dayNum = slot - offset + 1;
              svgInner += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" fill="${dayNum >= 1 && dayNum <= daysInMonth ? '#ffffff' : '#f8fafc'}" stroke="#cbd5e1" stroke-width="0.25"/>`;
              if (dayNum >= 1 && dayNum <= daysInMonth) {
                svgInner += `<text x="${(x + 2.5).toFixed(1)}" y="${(y + 4.8).toFixed(1)}" font-size="3.1" font-weight="700" fill="#0f172a">${dayNum}</text>`;
              }
            }
          } else if (path.includes('habit-tracker') || path.includes('chore-chart')) {
            const heading = txtInps[0]?.value || (path.includes('chore') ? 'WEEKLY CHORE CHART' : '31-DAY HABIT TRACKER');
            const isChore = path.includes('chore');
            const cols = isChore ? 7 : 31;
            const rows = Math.max(6, Math.min(20, parseInt(numInps[0]?.value, 10) || 12));
            const labelW = isChore ? 58 : 48;
            const cw = (W - 24 - labelW) / cols;
            const rh = Math.min(11, (H - 42) / (rows + 1));
            svgInner += `<text x="12" y="18" font-size="6.2" font-weight="700" fill="#0f172a">${escapeHtml(heading)}</text>`;
            svgInner += `<rect x="12" y="24" width="${labelW}" height="${rh.toFixed(1)}" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="0.25"/>`;
            svgInner += `<text x="15" y="${(24 + rh * 0.65).toFixed(1)}" font-size="2.8" font-weight="700" fill="#334155">${isChore ? 'CHORE / TASK' : 'HABIT'}</text>`;
            const colLabels = isChore ? ['M','T','W','T','F','S','S'] : Array.from({ length: 31 }, (_, i) => String(i + 1));
            colLabels.forEach((lbl, c) => {
              const cx = 12 + labelW + c * cw;
              svgInner += `<rect x="${cx.toFixed(1)}" y="24" width="${cw.toFixed(1)}" height="${rh.toFixed(1)}" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="0.22"/>`;
              svgInner += `<text x="${(cx + cw / 2).toFixed(1)}" y="${(24 + rh * 0.66).toFixed(1)}" font-size="2.3" font-weight="700" text-anchor="middle" fill="#334155">${lbl}</text>`;
            });
            for (let r = 0; r < rows; r++) {
              const ry = 24 + (r + 1) * rh;
              svgInner += `<rect x="12" y="${ry.toFixed(1)}" width="${labelW}" height="${rh.toFixed(1)}" fill="#ffffff" stroke="#cbd5e1" stroke-width="0.22"/>`;
              for (let c = 0; c < cols; c++) {
                const cx = 12 + labelW + c * cw;
                svgInner += `<rect x="${cx.toFixed(1)}" y="${ry.toFixed(1)}" width="${cw.toFixed(1)}" height="${rh.toFixed(1)}" fill="#ffffff" stroke="#cbd5e1" stroke-width="0.22"/>`;
              }
            }
          } else if (path.includes('flashcard')) {
            const ta = sidebar.querySelector('textarea');
            let cards = [];
            if (ta && ta.value.trim()) {
              cards = ta.value.split('\n').filter(Boolean).slice(0, 8);
            } else if (txtInps.length >= 2) {
              for (let k = 0; k < txtInps.length; k += 2) {
                const front = (txtInps[k]?.value || '').trim();
                const back = (txtInps[k + 1]?.value || '').trim();
                if (front || back) cards.push(`${front} — ${back}`);
              }
            }
            if (!cards.length) cards = ['Front 1 | Back 1', 'Front 2 | Back 2', 'Front 3 | Back 3', 'Front 4 | Back 4'];
            const cw = (W - 28) / 2, ch = (H - 32) / 4;
            for (let i = 0; i < 8; i++) {
              const r = Math.floor(i / 2), c = i % 2;
              const x = 12 + c * (cw + 4), y = 12 + r * (ch + 2.5);
              const txt = (cards[i] || `Card ${i + 1}`).split('|')[0].trim();
              svgInner += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" fill="#ffffff" stroke="#64748b" stroke-dasharray="2,1.5" stroke-width="0.3"/>`;
              svgInner += `<text x="${(x + cw / 2).toFixed(1)}" y="${(y + ch / 2 + 1.5).toFixed(1)}" font-size="4.2" font-weight="600" text-anchor="middle" fill="#0f172a">${escapeHtml(txt.slice(0, 32))}</text>`;
            }
          } else {
            // To-Do List, Packing List, Meal Planner, Workout Log, Reading Log, etc.
            const heading = txtInps[0]?.value || (ctx.tool || 'Planner').replace(/-/g, ' ').toUpperCase();
            const rows = Math.max(5, Math.min(31, parseInt(numInps[0]?.value, 10) || 18));
            svgInner += `<text x="14" y="20" font-size="6.5" font-weight="700" fill="#0f172a">${escapeHtml(heading)}</text>`;
            const rowH = (H - 38) / rows;
            for (let r = 0; r < rows; r++) {
              const y = 28 + r * rowH;
              svgInner += `<rect x="14" y="${(y + 1).toFixed(1)}" width="3.5" height="3.5" fill="none" stroke="#64748b" stroke-width="0.3"/><line x1="21" y1="${(y + 4.5).toFixed(1)}" x2="${W - 14}" y2="${(y + 4.5).toFixed(1)}" stroke="#cbd5e1" stroke-width="0.25"/>`;
            }
          }

          const specSummary = `${isLetter ? 'US Letter' : 'A4'} ${isLandscape ? 'Landscape' : 'Portrait'} (${W} × ${H} mm) · ${pressed.filter(Boolean).slice(0, 3).join(' · ') || 'Print-ready vector sheet'}`;
          previewHost.innerHTML = `
            <div class="mb-2 flex items-center justify-between text-xs text-[var(--muted)] font-mono">
              <span id="print-spec-badge">${escapeHtml(specSummary)}</span>
            </div>
            <div data-paper-sheet="true" class="mx-auto overflow-hidden rounded-xl border border-[var(--rule)] bg-white shadow-lg" style="max-width:${isLandscape ? '720px' : '520px'};background:#ffffff">
              <svg id="hivly-printable-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" class="w-full h-auto block bg-white"><rect width="${W}" height="${H}" fill="#ffffff"/>${svgInner}</svg>
            </div>`;
        };

        const exportPrintablePdf = async () => {
          const svg = previewHost.querySelector('svg');
          if (!svg) return printStyledDocument(previewHost.querySelector('[data-paper-sheet]') || previewHost, ctx.tool || 'Printable Document');
          try {
            if (!window.PDFLib) {
              await new Promise((res, rej) => {
                const s = document.createElement('script');
                s.src = '/js/pdf-lib.min.js';
                s.onload = res; s.onerror = rej;
                document.head.appendChild(s);
              });
            }
            const vb = (svg.getAttribute('viewBox') || '0 0 210 297').split(/\s+/).map(Number);
            const mmW = vb[2] || 210, mmH = vb[3] || 297;
            const ptW = mmW * 2.83465, ptH = mmH * 2.83465;
            const svgXml = new XMLSerializer().serializeToString(svg);
            const svgUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgXml);
            const img = await new Promise((res, rej) => {
              const im = new Image();
              im.onload = () => res(im);
              im.onerror = rej;
              im.src = svgUrl;
            });
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(ptW * 2.5);
            canvas.height = Math.round(ptH * 2.5);
            const cx = canvas.getContext('2d');
            cx.fillStyle = '#ffffff';
            cx.fillRect(0, 0, canvas.width, canvas.height);
            cx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const pngDataUrl = canvas.toDataURL('image/png');
            const pngBytes = Uint8Array.from(atob(pngDataUrl.split(',')[1]), c => c.charCodeAt(0));
            const doc = await window.PDFLib.PDFDocument.create();
            const page = doc.addPage([ptW, ptH]);
            const embedded = await doc.embedPng(pngBytes);
            page.drawImage(embedded, { x: 0, y: 0, width: ptW, height: ptH });
            const pdfBytes = await doc.save();
            const blob = new Blob([pdfBytes], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${ctx.tool || 'printable'}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 5000);
          } catch {
            printStyledDocument(previewHost.querySelector('[data-paper-sheet]') || previewHost, ctx.tool || 'Printable Document');
          }
        };

        sidebar.querySelectorAll('input, select, textarea').forEach(el => { el.addEventListener('input', renderPrintable); el.addEventListener('change', renderPrintable); });
        wirePressedGroups(renderPrintable);
        sidebar.querySelectorAll('button:not([aria-pressed])').forEach(btn => {
          const t = (btn.textContent || '').toLowerCase();
          if (t.includes('pdf')) btn.onclick = exportPrintablePdf;
          else if (t.includes('print')) btn.onclick = () => {
            const mount = previewHost.querySelector('[data-paper-sheet]') || previewHost;
            printStyledDocument(mount, ctx.tool || 'Printable Document');
          };
          else if (t.includes('svg') || t.includes('download')) btn.onclick = () => {
            const svg = previewHost.querySelector('svg');
            if (svg) downloadFile(svg.outerHTML, `${ctx.tool || 'printable'}.svg`, 'image/svg+xml');
          };
        });
        renderPrintable();
        return;
      }
    }
  }

  registerSuite('setupPhase4BPrint', setupPhase4BPrint);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
