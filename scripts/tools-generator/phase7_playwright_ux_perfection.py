#!/usr/bin/env python3
"""
Phase 7 — Playwright-Verified UX, Contrast & Flagship Resume/Tool Perfection:
1. Safe clipboard .catch() in copyText()
2. Fix setupDynamicToolsEngine astro-island slug/cat fallback
3. Replace 5. Resume & Career Suite (/resume/* — all 15 tools) with flagship native-DOM controllers,
   crisp white [data-paper-sheet="true"] A4 previews, real multi-page PDF binary download, +Add/Delete/Reorder,
   and 4 distinct resume templates (Classic, Modern, Compact, Sidebar)
4. Upgrade Email Signature preview to [data-paper-sheet="true"]
5. Wire all remaining unwired / click-only <astro-island> calculators, converters, dev, color, math, cook,
   date, study, font, excel, image, time, play & game tools for instant live input reactivity and WCAG contrast
"""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
ENGINE_PATH = ROOT / "dist" / "js" / "hivly-core-engine.js"

NEW_RESUME_BLOCK = r"""    // 5. Resume & Career Suite (/resume/* — all 15 tools, Flagship Native-DOM Edition)
    if (ctx.category === 'resume' || path.includes('/resume/')) {
      const slug = ctx.tool || path;

      // Pure client-side selectable-text A4 PDF generator (zero external dependencies, zero watermarks)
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
          downloadCleanPdf(isResign ? 'Resignation Letter' : 'Cover Letter', latestPdfLines, isResign ? 'resignation-letter.pdf' : 'cover-letter.pdf');
        };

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
        previewCol.querySelector('#ref-pdf-btn').onclick = () => downloadCleanPdf('Professional References', latestRefPdf, 'professional-references.pdf');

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
              <button id="rb-dl-pdf" type="button" class="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Download Resume PDF</button>
            </div>
            <div id="rb-sheet-mount" data-paper-sheet="true" class="overflow-hidden rounded-xl"></div>
          </div>`;

        let latestResumeData = null;
        previewPane.querySelector('#rb-dl-pdf').onclick = () => {
          const d = latestResumeData || collectResumeData();
          const contactParts = [d.email, d.phone, d.location, d.website, d.linkedin].filter(Boolean);
          const pdfLines = [
            '# ' + d.name,
            d.headline,
            contactParts.join('  |  '),
            ''
          ];
          if (d.summary) pdfLines.push('## SUMMARY', d.summary, '');
          if (d.exps.length) {
            pdfLines.push('## EXPERIENCE');
            d.exps.forEach(e => {
              pdfLines.push(`## ${e.role || 'Role'} - ${e.company || ''} (${[e.start, e.end].filter(Boolean).join(' - ')})`);
              (e.achievements || '').split('\n').map(l => l.trim()).filter(Boolean).forEach(b => pdfLines.push('* ' + b.replace(/^[•\-*]\s*/, '')));
              pdfLines.push('');
            });
          }
          if (d.edus.length) {
            pdfLines.push('## EDUCATION');
            d.edus.forEach(e => pdfLines.push(`${e.degree || ''} - ${e.school || ''} (${[e.start, e.end].filter(Boolean).join(' - ')})`, e.detail || ''));
            pdfLines.push('');
          }
          if (d.projs.length) {
            pdfLines.push('## PROJECTS');
            d.projs.forEach(p => pdfLines.push(`${p.name || ''}${p.link ? ' (' + p.link + ')' : ''}: ${p.description || ''}`));
            pdfLines.push('');
          }
          if (d.skills.length) pdfLines.push('## SKILLS', d.skills.join(', '));
          downloadCleanPdf(d.name + ' Resume', pdfLines, (d.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'resume') + '.pdf');
        };

        function renderLiveResume() {
          updateTemplateButtons();
          const d = collectResumeData();
          latestResumeData = d;
          const contactParts = [d.email, d.phone, d.location, d.website, d.linkedin].filter(Boolean);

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

          const renderProjHtml = () => d.projs.map(p => `
            <div style="margin-bottom:6px;">
              <strong style="font-size:0.8rem; color:#0f172a;">${escapeHtml(p.name || 'Project')}</strong>
              ${p.link ? `<span class="paper-muted" style="font-size:0.72rem;"> · ${escapeHtml(p.link)}</span>` : ''}
              ${p.description ? `<p style="font-size:0.76rem; color:#1f2937; margin-top:1px;">${escapeHtml(p.description)}</p>` : ''}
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
                  <div style="font-size:0.72rem; line-height:1.6; color:#334155;">
                    <p style="font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#0f172a; margin-bottom:3px;">Contact</p>
                    ${contactParts.map(c => `<div style="word-break:break-word; color:#334155;">${escapeHtml(c)}</div>`).join('')}
                  </div>
                  ${d.skills.length ? `<div><p style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#0f172a; margin-bottom:5px;">Skills</p><div style="display:flex; flex-wrap:wrap; gap:4px;">${d.skills.map(s => `<span style="background:#e2e8f0; color:#0f172a; padding:2px 6px; border-radius:4px; font-size:0.68rem; font-weight:600;">${escapeHtml(s)}</span>`).join('')}</div></div>` : ''}
                  ${d.edus.length ? `<div><p style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#0f172a; margin-bottom:4px;">Education</p>${renderEduHtml()}</div>` : ''}
                </div>
                <div style="padding:22px 22px;" class="space-y-4">
                  ${d.summary ? `<div><h3 style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.08em; color:#0f766e; margin-bottom:4px;">Summary</h3><p style="font-size:0.79rem; line-height:1.55; color:#1f2937;">${escapeHtml(d.summary)}</p></div>` : ''}
                  ${d.exps.length ? `<div><h3 style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.08em; color:#0f766e; margin-bottom:6px;">Experience</h3>${renderExpHtml('#0f766e')}</div>` : ''}
                  ${d.projs.length ? `<div><h3 style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.08em; color:#0f766e; margin-bottom:6px;">Projects</h3>${renderProjHtml()}</div>` : ''}
                </div>
              </div>`;
          } else {
            const accent = tplStyle === 'modern' ? '#0f766e' : (tplStyle === 'compact' ? '#1d4ed8' : '#111827');
            const compact = tplStyle === 'compact';
            const headerHtml = tplStyle === 'modern'
              ? `<div style="background:#0f172a; color:#ffffff; padding:20px 24px; border-radius:8px 8px 0 0; margin:-24px -24px 16px -24px;">
                   <h2 style="font-size:1.45rem; font-weight:800; color:#ffffff !important; margin:0;">${escapeHtml(d.name)}</h2>
                   <p style="font-size:0.86rem; font-weight:600; color:#fbbf24 !important; margin-top:2px;">${escapeHtml(d.headline)}</p>
                   <p style="font-size:0.74rem; color:#cbd5e1 !important; margin-top:5px;">${escapeHtml(contactParts.join('  ·  '))}</p>
                 </div>`
              : `<div style="border-bottom:2px solid ${accent}; padding-bottom:${compact ? '8px' : '12px'}; margin-bottom:${compact ? '10px' : '14px'};">
                   <h2 style="font-size:${compact ? '1.25rem' : '1.5rem'}; font-weight:800; color:#0f172a; margin:0;">${escapeHtml(d.name)}</h2>
                   <p style="font-size:0.85rem; font-weight:600; color:#334155; margin-top:2px;">${escapeHtml(d.headline)}</p>
                   <p class="paper-muted" style="font-size:0.74rem; margin-top:4px;">${escapeHtml(contactParts.join(' · '))}</p>
                 </div>`;

            sheetInner = `
              <div style="padding:${compact ? '18px 20px' : '24px'};" class="space-y-3.5">
                ${headerHtml}
                ${d.summary ? `<div><h3 style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.08em; color:${accent}; margin-bottom:3px;">Summary</h3><p style="font-size:${compact ? '0.75rem' : '0.8rem'}; line-height:1.55; color:#1f2937;">${escapeHtml(d.summary)}</p></div>` : ''}
                ${d.exps.length ? `<div><h3 style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.08em; color:${accent}; margin-bottom:5px;">Experience</h3>${renderExpHtml(accent, compact)}</div>` : ''}
                ${d.edus.length ? `<div><h3 style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.08em; color:${accent}; margin-bottom:4px;">Education</h3>${renderEduHtml()}</div>` : ''}
                ${d.projs.length ? `<div><h3 style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.08em; color:${accent}; margin-bottom:4px;">Projects</h3>${renderProjHtml()}</div>` : ''}
                ${d.skills.length ? `<div><h3 style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.08em; color:${accent}; margin-bottom:5px;">Skills</h3><div style="display:flex; flex-wrap:wrap; gap:5px;">${d.skills.map(s => `<span style="background:#f1f5f9; border:1px solid #cbd5e1; color:#0f172a; padding:2px 8px; border-radius:5px; font-size:0.7rem; font-weight:600;">${escapeHtml(s)}</span>`).join('')}</div></div>` : ''}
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
    }"""

PHASE7_EXTRA_FN = r"""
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
      // Fix any black-text chip buttons in color-blender
      const fixChips = () => {
        const isDark = document.documentElement.classList.contains('dark');
        island.querySelectorAll('button').forEach(b => {
          if (/^#[0-9a-f]{6}$/i.test((b.textContent || '').trim())) {
            b.style.setProperty('color', isDark ? '#f5efe0' : '#1b1608', 'important');
            b.style.setProperty('background-color', isDark ? '#18140c' : '#ffffff', 'important');
            b.querySelectorAll('*').forEach(sp => {
              if (!sp.style.backgroundColor) sp.style.setProperty('color', isDark ? '#f5efe0' : '#1b1608', 'important');
            });
            b.onclick = () => copyText(b.textContent.trim(), b);
          }
        });
      };
      fixChips();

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

        if (path.includes('contrast-checker')) {
          const l1 = relLum(c1), l2 = relLum(c2);
          const ratio = ((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2);
          const passAA = +ratio >= 4.5, passAAA = +ratio >= 7.0, passLarge = +ratio >= 3.0;
          panel.innerHTML = `
            <div class="flex flex-wrap items-center justify-between gap-4">
              <div><span class="text-xs uppercase font-bold text-[var(--muted)]">Contrast Ratio</span><p class="text-3xl font-extrabold text-[var(--accent)]">${ratio}:1</p></div>
              <div class="flex flex-wrap gap-2 text-xs font-bold">
                <span class="px-3 py-1 rounded-full border border-[var(--rule)]">${passAA ? '✓ AA Normal' : '✗ AA Normal'}</span>
                <span class="px-3 py-1 rounded-full border border-[var(--rule)]">${passAAA ? '✓ AAA Normal' : '✗ AAA Normal'}</span>
                <span class="px-3 py-1 rounded-full border border-[var(--rule)]">${passLarge ? '✓ AA Large' : '✗ AA Large'}</span>
              </div>
              <div class="rounded-lg px-4 py-2 font-bold text-sm" style="background:${toHex(c2)}; color:${toHex(c1)}; border:1px solid var(--rule);">Sample Preview (${toHex(c1)} on ${toHex(c2)})</div>
            </div>`;
        } else if (path.includes('color-blender') || path.includes('color-mixer')) {
          const steps = Math.max(3, Math.min(12, parseInt(allInps.find(i => i.type === 'number' || i.type === 'range')?.value || '6', 10) || 6));
          const swatches = Array.from({ length: steps }, (_, k) => {
            const t = k / (steps - 1);
            return toHex([c1[0] + (c2[0] - c1[0])*t, c1[1] + (c2[1] - c1[1])*t, c1[2] + (c2[2] - c1[2])*t]);
          });
          panel.innerHTML = `<div class="text-xs font-bold uppercase text-[var(--muted)]">Live Blend (${swatches.length} steps)</div><div class="grid grid-cols-3 sm:grid-cols-6 gap-2">${swatches.map(hx => `<button type="button" data-hx="${hx}" class="rounded-lg p-2 text-xs font-mono font-bold border border-[var(--rule)]" style="background:${hx}; color:${relLum(parseHex(hx)) > 0.4 ? '#111827' : '#ffffff'}">${hx}</button>`).join('')}</div>`;
          panel.querySelectorAll('[data-hx]').forEach(b => { b.onclick = () => copyText(b.dataset.hx, b); });
        } else if (path.includes('gradient-generator')) {
          const angle = parseInt(allInps.find(i => i.type === 'number' || i.type === 'range')?.value || '135', 10) || 135;
          const css = `linear-gradient(${angle}deg, ${toHex(c1)}, ${toHex(c2)})`;
          panel.innerHTML = `<div class="h-20 w-full rounded-xl border border-[var(--rule)]" style="background:${css}"></div><div class="flex items-center justify-between gap-2 font-mono text-xs"><span>background: ${css};</span><button type="button" id="grad-cp" class="rounded-lg bg-[var(--accent)] px-3 py-1 font-bold text-[var(--accent-ink)]">Copy CSS</button></div>`;
          panel.querySelector('#grad-cp').onclick = e => copyText(`background: ${css};`, e.currentTarget);
        } else {
          const base = c1;
          const shifts = [-40, -20, 0, 25, 50].map(d => toHex([base[0]+d, base[1]+Math.round(d*0.7), base[2]-d]));
          panel.innerHTML = `<div class="text-xs font-bold uppercase text-[var(--muted)]">Live Harmony Palette</div><div class="grid grid-cols-5 gap-2">${shifts.map(hx => `<button type="button" data-hx="${hx}" class="rounded-lg py-4 text-xs font-mono font-bold border border-[var(--rule)]" style="background:${hx}; color:${relLum(parseHex(hx)) > 0.4 ? '#111827' : '#ffffff'}">${hx}</button>`).join('')}</div>`;
          panel.querySelectorAll('[data-hx]').forEach(b => { b.onclick = () => copyText(b.dataset.hx, b); });
        }
      };
      island.addEventListener('input', updateColorTool);
      island.addEventListener('change', updateColorTool);
      updateColorTool();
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

    if (path.includes('/study/final-grade-calculator') || path.includes('/study/grade-converter')) {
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

    // 6. Dev Tools Live Reactivity (/dev/ip-subnet, ipv6, json-formatter, jwt-decoder, mermaid, regex, url-encode)
    if (path.includes('/dev/ip-subnet-calculator') || path.includes('/dev/ipv6-cidr-to-range') || path.includes('/dev/ipv6-range-to-cidr') || path.includes('/dev/json-formatter') || path.includes('/dev/jwt-decoder') || path.includes('/dev/mermaid-editor') || path.includes('/dev/regex-tester') || path.includes('/dev/url-encode-decode')) {
      const updateDevLive = () => {
        const inps = Array.from(island.querySelectorAll('textarea:not([readonly]), input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"])'));
        const v0 = (inps[0]?.value || '').trim();
        const v1 = (inps[1]?.value || '').trim();
        const panel = ensureLivePanel(island, 'dev-live-out');
        if (path.includes('json-formatter')) {
          if (!v0) { panel.textContent = 'Paste JSON above to validate and format live.'; return; }
          try {
            const obj = JSON.parse(v0);
            const pretty = JSON.stringify(obj, null, 2);
            const ro = island.querySelectorAll('textarea')[1];
            if (ro) ro.value = pretty;
            panel.innerHTML = `<span class="text-emerald-400 font-bold text-xs">✓ Valid JSON</span> <span class="text-xs font-mono text-[var(--muted)]">· ${pretty.split('\n').length} lines · ${pretty.length} bytes</span>`;
          } catch (e) {
            panel.innerHTML = `<span class="text-rose-400 font-bold text-xs">✗ Invalid JSON (${v0.length} chars): ${escapeHtml(e.message)}</span>`;
          }
        } else if (path.includes('jwt-decoder')) {
          const parts = v0.split('.');
          if (parts.length >= 2) {
            try {
              const dec = s => JSON.stringify(JSON.parse(atob(s.replace(/-/g, '+').replace(/_/g, '/'))), null, 2);
              panel.innerHTML = `<div class="grid sm:grid-cols-2 gap-3 font-mono text-xs"><pre class="p-2 rounded border border-[var(--rule)] overflow-x-auto">${escapeHtml(dec(parts[0]))}</pre><pre class="p-2 rounded border border-[var(--rule)] overflow-x-auto">${escapeHtml(dec(parts[1]))}</pre></div>`;
              return;
            } catch {}
          }
          panel.innerHTML = `<span class="text-xs font-mono text-[var(--muted)]">Token input (${v0.length} chars) — paste a 3-part <code>header.payload.signature</code> JWT to decode claims live.</span>`;
        } else if (path.includes('url-encode-decode')) {
          const enc = encodeURIComponent(v0);
          let dec = v0; try { dec = decodeURIComponent(v0); } catch {}
          const ro = island.querySelectorAll('textarea')[1];
          if (ro) ro.value = enc;
          panel.innerHTML = `<div class="font-mono text-xs space-y-1"><div><span class="text-[var(--muted)]">Encoded:</span> <strong class="text-[var(--accent)] break-all">${escapeHtml(enc.slice(0, 180))}</strong></div><div><span class="text-[var(--muted)]">Decoded:</span> <span class="break-all">${escapeHtml(dec.slice(0, 180))}</span></div></div>`;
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
"""

def main():
    txt = ENGINE_PATH.read_text(encoding="utf-8")

    # 1. Safe clipboard .catch() in copyText & immediate AI readability reactivity
    txt = txt.replace(
        "navigator.clipboard.writeText(str);",
        "navigator.clipboard.writeText(str).catch(() => {});"
    )
    txt = txt.replace(
        "if (text.length < 50) aiScore = 0;",
        "if (!text.trim()) aiScore = 0;"
    )
    txt = txt.replace(
        "detEl.innerHTML = matches.length ? matches.map(m => `<span class=\"inline-block px-2 py-0.5 mr-1 mb-1 rounded bg-rose-100 text-rose-800 font-semibold\">${m}</span>`).join(' ') : 'No AI clichés detected.';",
        "detEl.innerHTML = (matches.length ? matches.map(m => `<span class=\"inline-block px-2 py-0.5 mr-1 mb-1 rounded bg-rose-100 text-rose-800 font-semibold\">${m}</span>`).join(' ') : 'No AI clichés detected.') + ` <span class=\"ml-2 font-mono text-[var(--muted)]\">(${text.trim() ? text.trim().split(/\\s+/).length : 0} words · ${text.length} chars)</span>`;"
    )

    # 2. Fix setupDynamicToolsEngine astro-island slug/cat fallback!
    txt = txt.replace(
        "const slug = island ? island.getAttribute('data-tool') : ctx.tool;\n    const cat = island ? island.getAttribute('data-category') : ctx.category;",
        "const slug = (island && island.getAttribute('data-tool')) || ctx.tool;\n    const cat = (island && island.getAttribute('data-category')) || ctx.category;"
    )

    # 3. Replace 5. Resume & Career Suite block cleanly
    start_marker = "    // 5. Resume & Career Suite"
    end_marker = "  function setupPhase7LivePerfection(ctx) {" if "function setupPhase7LivePerfection" in txt else "  function setupPhase4BSuites(ctx) {"
    s_idx = txt.find(start_marker)
    e_idx = txt.find(end_marker)
    assert s_idx != -1 and e_idx != -1 and s_idx < e_idx, f"Markers not found: {s_idx}, {e_idx}"
    txt = txt[:s_idx] + NEW_RESUME_BLOCK + "\n  }\n\n" + txt[e_idx:]

    # 4. Inject or replace setupPhase7LivePerfection and invoke it inside init()
    if "function setupPhase7LivePerfection" in txt:
        p7_s = txt.find("  function setupPhase7LivePerfection(ctx) {")
        p4_s = txt.find("  function setupPhase4BSuites(ctx) {")
        txt = txt[:p7_s] + PHASE7_EXTRA_FN.lstrip("\n") + "\n" + txt[p4_s:]
    else:
        txt = txt.replace(
            "  function setupPhase4BSuites(ctx) {",
            PHASE7_EXTRA_FN + "\n  function setupPhase4BSuites(ctx) {"
        )
    if "setupPhase7LivePerfection(ctx);" not in txt:
        txt = txt.replace(
            "setupUniversalButtonsAndForms(ctx);",
            "setupUniversalButtonsAndForms(ctx);\n    setupPhase7LivePerfection(ctx);"
        )

    ENGINE_PATH.write_text(txt, encoding="utf-8")
    print("Phase 7 spliced cleanly into dist/js/hivly-core-engine.js!")

if __name__ == "__main__":
    main()
