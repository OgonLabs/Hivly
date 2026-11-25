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

  function setupPhase4BStudy(ctx) {
    const path = ctx.path;
    const cat = ctx.category;
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;
    const { renderIslandResults, wirePressedGroups, getPressedText } = phase4bHelpers(island);
    if ((cat === 'study' || path.includes('/study/')) && !document.getElementById('tool-interactive-area')) {
      const inps = Array.from(island.querySelectorAll('input, select, textarea:not([readonly])'));
      if (path.includes('annotated-bibliography') || path.includes('citation-generator') || path.includes('in-text-citation')) {
        const buildCite = () => {
          const vals = inps.map(i => (i.value || i.placeholder || '').trim());
          const style = (island.querySelector('select')?.value || getPressedText(0) || 'APA').toUpperCase();
          let out = '';
          if (path.includes('in-text-citation')) {
            const author = vals.find((v, idx) => inps[idx]?.type === 'text' && !/^\d{4}$/.test(v)) || 'Smith';
            const yr = vals.find(v => /^\d{4}$/.test(v)) || '2026';
            const pg = vals[vals.length - 1] && vals[vals.length - 1] !== yr ? vals[vals.length - 1] : '';
            out = style.includes('MLA') ? `(${author}${pg ? ' ' + pg : ''})` : `(${author}, ${yr}${pg ? ', p. ' + pg : ''})`;
          } else {
            const yr = vals.find(v => /^\d{4}$/.test(v)) || '2026';
            const textVals = inps.filter(i => i.tagName !== 'SELECT').map(i => (i.value || i.placeholder || '').trim());
            const author = textVals[0] || 'Author, A.';
            const title = textVals[1] || textVals[2] || 'Research Study Title';
            const pub = textVals[3] || 'Academic Press';
            const url = textVals.find(v => v.startsWith('http')) || '';
            const annot = island.querySelector('textarea')?.value || '';
            out = style.includes('MLA')
              ? `${author}. "${title}." ${pub}, ${yr}.${url ? ' ' + url : ''}`
              : `${author} (${yr}). ${title}. ${pub}.${url ? ' ' + url : ''}`;
            if (annot) out += `\n\nAnnotation: ${annot}`;
          }
          renderIslandResults(`Formatted Citation (${style})`, out, [], `<div class="flex justify-end"><button id="cite-copy" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Copy Citation</button></div>`);
          const cb = island.querySelector('#cite-copy');
          if (cb) cb.onclick = () => copyText(out, cb);
        };
        inps.forEach(el => { el.addEventListener('input', buildCite); el.addEventListener('change', buildCite); });
        wirePressedGroups(buildCite);
        buildCite();
        return;
      }

      if (path.includes('grade-converter')) {
        const SCALE = [
          [97, 100, 'A+', 4.0], [93, 96, 'A', 4.0], [90, 92, 'A-', 3.7],
          [87, 89, 'B+', 3.3], [83, 86, 'B', 3.0], [80, 82, 'B-', 2.7],
          [77, 79, 'C+', 2.3], [73, 76, 'C', 2.0], [70, 72, 'C-', 1.7],
          [67, 69, 'D+', 1.3], [63, 66, 'D', 1.0], [60, 62, 'D-', 0.7],
          [0, 59, 'F', 0.0]
        ];
        const modeBtns = Array.from(island.querySelectorAll('button[aria-pressed]'));
        const lblSpan = island.querySelector('label span');
        const suffixSpan = island.querySelector('label .flex > span');
        const inpEl = island.querySelector('input');
        const cardTitles = Array.from(island.querySelectorAll('.grid.gap-3 p.text-xs'));
        const cardVals = Array.from(island.querySelectorAll('.grid.gap-3 p.font-bold'));
        let mode = 'percent';

        const updateGrade = () => {
          const raw = (inpEl?.value || '').trim();
          let row;
          if (mode === 'letter') {
            const cleanL = raw.toUpperCase();
            row = SCALE.find(([, , l]) => l === cleanL) || SCALE[3];
          } else if (mode === 'gpa') {
            const gVal = parseFloat(raw);
            const target = isNaN(gVal) ? 3.3 : Math.max(0, Math.min(4.0, gVal));
            row = SCALE.reduce((best, cur) => Math.abs(cur[3] - target) < Math.abs(best[3] - target) ? cur : best, SCALE[0]);
          } else {
            const pct = isNaN(parseFloat(raw)) ? 88 : Math.max(0, Math.min(100, parseFloat(raw)));
            row = SCALE.find(([lo]) => pct >= lo) || SCALE[SCALE.length - 1];
          }
          const [lo, hi, letter, gpa] = row;
          if (cardVals.length >= 3) {
            cardTitles[0] && (cardTitles[0].textContent = mode === 'letter' ? 'Percentage' : 'Letter');
            cardVals[0].textContent = mode === 'letter' ? `${lo}–${hi}%` : `${letter} (${gpa.toFixed(1)} GPA)`;
            cardVals[1].textContent = mode === 'gpa' ? letter : gpa.toFixed(1);
            cardTitles[1] && (cardTitles[1].textContent = mode === 'gpa' ? 'Letter grade' : 'GPA points');
            cardVals[2].textContent = `${lo}–${hi}%`;
          }
        };

        modeBtns.forEach(b => {
          b.onclick = () => {
            const t = (b.textContent || '').toLowerCase();
            mode = t.includes('letter') ? 'letter' : (t.includes('gpa') ? 'gpa' : 'percent');
            modeBtns.forEach(mb => {
              const on = mb === b;
              mb.setAttribute('aria-pressed', String(on));
              mb.className = on
                ? 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
            });
            if (lblSpan) lblSpan.textContent = mode === 'letter' ? 'Letter grade' : (mode === 'gpa' ? 'GPA points (0–4.0)' : 'Percentage');
            if (suffixSpan) suffixSpan.style.display = mode === 'percent' ? '' : 'none';
            if (inpEl) {
              inpEl.value = mode === 'letter' ? 'B+' : (mode === 'gpa' ? '3.3' : '88');
              inpEl.inputMode = mode === 'letter' ? 'text' : 'decimal';
            }
            updateGrade();
          };
        });
        if (inpEl) inpEl.addEventListener('input', updateGrade);
        updateGrade();
        return;
      }

      if (path.includes('random-group-generator')) {
        const ta = island.querySelector('textarea');
        const gInp = island.querySelector('input[type="number"], input');
        const makeGroups = () => {
          const names = (ta?.value || 'Alice\nBob\nCharlie\nDiana\nEthan\nFiona').split(/[\r\n,]+/).map(s => s.trim()).filter(Boolean);
          const k = Math.max(1, Math.min(names.length || 1, parseInt(gInp?.value, 10) || 2));
          const groups = Array.from({ length: k }, () => []);
          names.forEach((n, idx) => groups[idx % k].push(n));
          renderIslandResults('Generated Teams', `${k} groups from ${names.length} members`,
            groups.map((g, idx) => [`Group ${idx + 1} (${g.length})`, g.join(', ') || '—']));
        };
        if (ta) ta.addEventListener('input', makeGroups);
        if (gInp) gInp.addEventListener('input', makeGroups);
        island.querySelectorAll('button').forEach(b => {
          if (/shuffle|generate|random/i.test(b.textContent || '') && ta) b.onclick = () => {
            const arr = ta.value.split(/[\r\n,]+/).map(s => s.trim()).filter(Boolean).sort(() => Math.random() - 0.5);
            ta.value = arr.join('\n'); makeGroups();
          };
        });
        makeGroups();
        return;
      }

      if (path.includes('reading-level-checker')) {
        const ta = island.querySelector('textarea');
        const countSyl = w => { w = w.toLowerCase().replace(/[^a-z]/g, ''); if (w.length <= 3) return 1; w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, ''); return Math.max(1, (w.match(/[aeiouy]{1,2}/g) || []).length); };
        const checkRL = () => {
          const txt = (ta?.value || '').trim();
          const words = txt ? txt.split(/\s+/).filter(Boolean) : [];
          const sents = Math.max(1, (txt.match(/[.!?]+/g) || []).length);
          const syls = words.reduce((s, w) => s + countSyl(w), 0);
          const wc = words.length || 1;
          const fkGrade = Math.max(0, 0.39 * (wc / sents) + 11.8 * (syls / wc) - 15.59);
          const fkEase = Math.max(0, Math.min(100, 206.835 - 1.015 * (wc / sents) - 84.6 * (syls / wc)));
          renderIslandResults('Flesch-Kincaid Grade Level', words.length ? `Grade ${fkGrade.toFixed(1)}` : 'Paste text above', [
            ['Reading Ease', words.length ? `${fkEase.toFixed(1)} / 100` : '—'],
            ['Words', String(words.length)], ['Sentences', String(words.length ? sents : 0)], ['Syllables', String(syls)]
          ]);
        };
        if (ta) ta.addEventListener('input', checkRL);
        checkRL();
        return;
      }

      if (path.includes('study-planner')) {
        const calcPlan = () => {
          const subj = inps[0]?.value || 'Organic Chemistry';
          const examD = new Date((inps[1]?.value || '2026-12-15') + 'T00:00:00');
          const prio = inps[2]?.value || 'High';
          const startD = new Date((inps[3]?.value || '2026-11-20') + 'T00:00:00');
          const sessPerDay = parseInt(inps[4]?.value, 10) || 2;
          const days = Math.max(1, Math.round((examD - startD) / 86400000));
          const totalSessions = days * sessPerDay;
          renderIslandResults(`Study Plan: ${subj}`, `${totalSessions} focus sessions over ${days} days`, [
            ['Priority', prio], ['Sessions / Day', `${sessPerDay} × 45 min`],
            ['Total Study Hours', `${(totalSessions * 0.75).toFixed(1)} hrs`], ['Spaced Review Days', `Day 1, 3, 7, ${Math.max(8, days - 2)}`]
          ]);
        };
        inps.forEach(el => { el.addEventListener('input', calcPlan); el.addEventListener('change', calcPlan); });
        calcPlan();
        return;
      }

      if (path.includes('study-timer')) {
        let timerId = null, remSec = (parseInt(inps[0]?.value, 10) || 25) * 60;
        const updTimer = () => {
          const foc = parseInt(inps[0]?.value, 10) || 25, sb = parseInt(inps[1]?.value, 10) || 5, lb = parseInt(inps[2]?.value, 10) || 15, rnd = parseInt(inps[3]?.value, 10) || 4;
          if (!timerId) remSec = foc * 60;
          const mm = String(Math.floor(remSec / 60)).padStart(2, '0'), ss = String(remSec % 60).padStart(2, '0');
          renderIslandResults('Pomodoro Focus Timer', `${mm}:${ss}`, [
            ['Focus Block', `${foc} min`], ['Short Break', `${sb} min`], ['Long Break', `${lb} min`], ['Full Cycle', `${foc * rnd + sb * (rnd - 1) + lb} min`]
          ]);
        };
        inps.forEach(i => i.addEventListener('input', updTimer));
        island.querySelectorAll('button').forEach(b => {
          const t = (b.textContent || '').toLowerCase();
          if (t.includes('start')) b.onclick = () => { if (timerId) { clearInterval(timerId); timerId = null; b.textContent = 'Start'; } else { b.textContent = 'Pause'; timerId = setInterval(() => { if (remSec > 0) remSec--; updTimer(); }, 1000); } };
          if (t.includes('reset')) b.onclick = () => { clearInterval(timerId); timerId = null; remSec = (parseInt(inps[0]?.value, 10) || 25) * 60; updTimer(); };
        });
        updTimer();
        return;
      }
    }

  }

  registerSuite('setupPhase4BStudy', setupPhase4BStudy);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
