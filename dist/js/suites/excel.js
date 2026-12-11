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

  function setupExcelSuite(ctx) {
    const isExcel = ctx.category === 'excel' || ctx.path.includes('/excel/') || ctx.host.startsWith('excel.');
    if (!isExcel || ctx.path.includes('spreadsheet-viewer')) return;

    const island = document.querySelector('astro-island') || document.querySelector('main') || document.body;
    const dropZone = island.querySelector('div.border-dashed:not(a), div[class*="border-dashed"]:not(a)') || island.querySelector('.border-dashed');

    // 1. Formula Translator (/excel/excel-formula-translator/)
    if (ctx.path.includes('formula-translator')) {
      const formulas = {
        'SUM': { es: 'SUMA', fr: 'SOMME', de: 'SUMME', desc: 'Adds all numbers in a range of cells.' },
        'AVERAGE': { es: 'PROMEDIO', fr: 'MOYENNE', de: 'MITTELWERT', desc: 'Calculates the average of numbers.' },
        'COUNT': { es: 'CONTAR', fr: 'NB', de: 'ANZAHL', desc: 'Counts the number of cells containing numbers.' },
        'MAX': { es: 'MAX', fr: 'MAX', de: 'MAX', desc: 'Returns the largest value in a set of values.' },
        'MIN': { es: 'MIN', fr: 'MIN', de: 'MIN', desc: 'Returns the smallest value in a set of values.' },
        'IF': { es: 'SI', fr: 'SI', de: 'WENN', desc: 'Checks whether a condition is met, returning different values.' },
        'VLOOKUP': { es: 'BUSCARV', fr: 'RECHERCHEV', de: 'SVERWEIS', desc: 'Looks for a value in the leftmost column of a table.' },
        'HLOOKUP': { es: 'BUSCARH', fr: 'RECHERCHEH', de: 'WVERWEIS', desc: 'Looks for a value in the top row of a table.' },
        'INDEX': { es: 'INDICE', fr: 'INDEX', de: 'INDEX', desc: 'Returns a value at row and column intersection.' },
        'MATCH': { es: 'COINCIDIR', fr: 'EQUIV', de: 'VERGLEICH', desc: 'Returns relative position of an item.' },
        'CONCATENATE': { es: 'CONCATENAR', fr: 'CONCATENER', de: 'VERKETTEN', desc: 'Joins several text strings together.' },
        'COUNTIF': { es: 'CONTAR.SI', fr: 'NB.SI', de: 'ZÄHLENWENN', desc: 'Counts cells that meet a criterion.' },
        'SUMIF': { es: 'SUMAR.SI', fr: 'SOMME.SI', de: 'SUMMEWENN', desc: 'Sums cells that meet a criterion.' },
        'IFERROR': { es: 'SI.ERROR', fr: 'SIERREUR', de: 'WENNFEHLER', desc: 'Returns value if error, else formula result.' },
        'XLOOKUP': { es: 'BUSCARX', fr: 'RECHERCHEX', de: 'XVERWEIS', desc: 'Modern search and return function.' },
        'FILTER': { es: 'FILTRAR', fr: 'FILTRE', de: 'FILTER', desc: 'Filters range based on criteria.' },
        'UNIQUE': { es: 'UNICOS', fr: 'UNIQUE', de: 'EINDEUTIG', desc: 'Returns list of unique values.' },
        'SORT': { es: 'ORDENAR', fr: 'TRIER', de: 'SORTIEREN', desc: 'Sorts contents of a range or array.' },
        'TODAY': { es: 'HOY', fr: 'AUJOURDHUI', de: 'HEUTE', desc: 'Returns current date.' },
        'NOW': { es: 'AHORA', fr: 'MAINTENANT', de: 'JETZT', desc: 'Returns current date and time.' }
      };

      const input = island.querySelector('textarea, input[type="text"]');
      const langSelects = island.querySelectorAll('select');
      const swapBtn = Array.from(island.querySelectorAll('button')).find(b => b.textContent.includes('Swap'));
      const clearBtn = Array.from(island.querySelectorAll('button')).find(b => b.textContent.includes('Clear'));
      const sampleBtns = Array.from(island.querySelectorAll('button')).filter(b => b.textContent.includes('='));

      function translateFormula(text, fromLang, toLang) {
        let res = text;
        Object.keys(formulas).forEach(fn => {
          let fromName = fn;
          if (fromLang !== 'en') fromName = formulas[fn][fromLang] || fn;
          let toName = fn;
          if (toLang !== 'en') toName = formulas[fn][toLang] || fn;

          const regex = new RegExp(`\\b${fromName}\\b`, 'gi');
          res = res.replace(regex, toName);
        });
        return res;
      }

      function update() {
        if (!input) return;
        const val = input.value || '=SUM(A1:A10)';
        const fromLang = langSelects[0]?.value || 'en';
        const toLang = langSelects[1]?.value || 'fr';
        const translated = translateFormula(val, fromLang, toLang);
        
        const outEl = island.querySelector('input[readonly], textarea[readonly], p.font-mono');
        if (outEl) {
          if ('value' in outEl) outEl.value = translated;
          else outEl.textContent = translated;
        }
      }

      if (input) input.addEventListener('input', update);
      langSelects.forEach(s => s.addEventListener('change', update));
      sampleBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          if (input) {
            input.value = btn.textContent.trim();
            update();
          }
        });
      });
      if (clearBtn && input) {
        clearBtn.addEventListener('click', () => {
          input.value = '';
          update();
        });
      }
      if (swapBtn && langSelects.length >= 2) {
        swapBtn.addEventListener('click', () => {
          const tmp = langSelects[0].value;
          langSelects[0].value = langSelects[1].value;
          langSelects[1].value = tmp;
          update();
        });
      }
      update();
      return;
    }

    // 2. Excel & CSV Processing Suite
    let xlsxPromise = null;
    function parseCsvFallback(str) {
      const rows = [];
      let row = [], cur = '', inQ = false;
      for (let i = 0; i < str.length; i++) {
        const ch = str[i];
        if (inQ) {
          if (ch === '"' && str[i + 1] === '"') { cur += '"'; i++; }
          else if (ch === '"') inQ = false;
          else cur += ch;
        } else {
          if (ch === '"') inQ = true;
          else if (ch === ',' || ch === '\t') { row.push(cur); cur = ''; }
          else if (ch === '\n' || ch === '\r') {
            if (ch === '\r' && str[i + 1] === '\n') i++;
            row.push(cur); rows.push(row); row = []; cur = '';
          } else cur += ch;
        }
      }
      if (cur.length || row.length) { row.push(cur); rows.push(row); }
      return rows.filter(r => r.some(c => String(c).trim() !== ''));
    }
    function makeFallbackXlsx() {
      return {
        read(data) {
          const aoa = typeof data === 'string' ? parseCsvFallback(data) : [['Data']];
          return { SheetNames: ['Sheet1'], Sheets: { Sheet1: { __aoa: aoa } } };
        },
        utils: {
          aoa_to_sheet(aoa) { return { __aoa: aoa }; },
          json_to_sheet(arr) {
            if (!arr.length) return { __aoa: [] };
            const keys = Array.from(new Set(arr.flatMap(o => Object.keys(o || {}))));
            return { __aoa: [keys, ...arr.map(o => keys.map(k => o && o[k] !== undefined ? o[k] : ''))] };
          },
          sheet_to_json(ws, opts) {
            const aoa = ws && ws.__aoa ? ws.__aoa : [];
            if (opts && opts.header === 1) return aoa;
            const [hdr = [], ...rest] = aoa;
            return rest.map(r => Object.fromEntries(hdr.map((h, i) => [h || ('col_' + i), r[i] ?? ''])));
          },
          sheet_to_csv(ws) {
            const aoa = ws && ws.__aoa ? ws.__aoa : [];
            return aoa.map(r => r.map(c => {
              const s = String(c ?? '');
              return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
            }).join(',')).join('\n');
          },
          sheet_to_html(ws) {
            const aoa = ws && ws.__aoa ? ws.__aoa : [];
            return '<table>' + aoa.map((r, idx) => '<tr>' + r.map(c => idx === 0 ? '<th>' + escapeHtml(String(c ?? '')) + '</th>' : '<td>' + escapeHtml(String(c ?? '')) + '</td>').join('') + '</tr>').join('') + '</table>';
          }
        }
      };
    }
    function loadXlsxLib() {
      if (window.XLSX && window.XLSX.read) return Promise.resolve(window.XLSX);
      if (xlsxPromise) return xlsxPromise;
      xlsxPromise = new Promise((resolve) => {
        const s = document.createElement('script');
        s.src = '/js/xlsx.full.min.js';
        s.onload = () => resolve((window.XLSX && window.XLSX.read) ? window.XLSX : makeFallbackXlsx());
        s.onerror = () => resolve(makeFallbackXlsx());
        document.head.appendChild(s);
      });
      return xlsxPromise;
    }

    let fileInps = Array.from(island.querySelectorAll('input[type="file"]'));
    if (!fileInps.length) {
      const created = document.createElement('input');
      created.type = 'file';
      created.accept = '.csv,.xlsx,.xls,.tsv,.json,.txt';
      created.style.display = 'none';
      document.body.appendChild(created);
      fileInps = [created];
    } else {
      fileInps.forEach(inp => { inp.accept = '.csv,.xlsx,.xls,.tsv,.json,.txt'; });
    }
    const isMultiExcelTool = ctx.path.includes('merge-csv') || ctx.path.includes('merge-excel');
    const isCompareTool = ctx.path.includes('compare-spreadsheets');
    if (isMultiExcelTool) fileInps.forEach(inp => { inp.multiple = true; });
    const fileInp = fileInps[0];
    const allDropZones = Array.from(island.querySelectorAll('div.border-dashed:not(a), div[class*="border-dashed"]:not(a)'));

    const buttons = Array.from(island.querySelectorAll('button')).filter(b => !b.closest('.tools-menu'));
    const browseBtns = buttons.filter(b => {
      const t = (b.textContent || '').toLowerCase();
      return t.includes('browse') || t.includes('choose') || t.includes('upload') || t.includes('select');
    });

    browseBtns.forEach((btn, idx) => {
      if (!btn.dataset.bound) {
        btn.dataset.bound = 'true';
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const targetInp = fileInps[Math.min(idx, fileInps.length - 1)] || fileInp;
          targetInp.click();
        });
      }
    });

    const sampleBtns = buttons.filter(b => (b.textContent || '').toLowerCase().includes('sample'));
    sampleBtns.forEach(btn => {
      if (!btn.dataset.bound) {
        btn.dataset.bound = 'true';
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          const sampleData = [
            ['Name', 'Department', 'Salary', 'Location'],
            ['Alice Smith', 'Engineering', '115000', 'San Francisco'],
            ['Bob Jones', 'Marketing', '92000', 'New York'],
            ['Charlie Brown', 'Design', '88000', 'Chicago'],
            ['Dana White', 'Engineering', '125000', 'Austin'],
            ['Evan Wright', 'Finance', '95000', 'Boston']
          ];
          processSpreadsheetAoa(sampleData, 'sample_dataset.csv');
        });
      }
    });

    const mergedSheets = [];
    const compareSlots = [null, null];

    async function readSingleSpreadsheet(file) {
      const XLSX = await loadXlsxLib();
      let aoa = [];
      let sheetName = file.name.replace(/\.[^/.]+$/, '').slice(0, 31) || 'Sheet1';
      if (file.name.toLowerCase().endsWith('.json')) {
        const json = JSON.parse(await file.text());
        const arr = Array.isArray(json) ? json : [json];
        const ws = XLSX.utils.json_to_sheet(arr);
        aoa = XLSX.utils.sheet_to_json(ws, { header: 1 });
      } else if (/\.(xlsx|xls)$/i.test(file.name)) {
        const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
        sheetName = wb.SheetNames[0] || sheetName;
        const sheet = wb.Sheets[sheetName];
        aoa = XLSX.utils.sheet_to_json(sheet, { header: 1 });
      } else {
        const wb = XLSX.read(await file.text(), { type: 'string' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        aoa = XLSX.utils.sheet_to_json(sheet, { header: 1 });
      }
      return { name: file.name, sheetName, aoa };
    }

    function getOrCreateResultsBox() {
      let c = document.getElementById('excel-results-container');
      if (!c) {
        c = document.createElement('div');
        c.id = 'excel-results-container';
        c.className = 'mt-6 overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-sm';
        island.appendChild(c);
      }
      return c;
    }

    function wirePressedModeButtons(onSwitch) {
      const pBtns = Array.from(island.querySelectorAll('button[aria-pressed]'));
      pBtns.forEach(b => {
        if (!b.dataset.excelModeBound) {
          b.dataset.excelModeBound = 'true';
          b.addEventListener('click', () => {
            pBtns.forEach(other => {
              const active = other === b;
              other.setAttribute('aria-pressed', active ? 'true' : 'false');
              other.className = active
                ? 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
            });
            onSwitch(b.textContent.trim().toLowerCase());
          });
        }
      });
      const active = pBtns.find(b => b.getAttribute('aria-pressed') === 'true');
      return active ? active.textContent.trim().toLowerCase() : '';
    }

    async function renderCompareView() {
      const c = getOrCreateResultsBox();
      const left = compareSlots[0], right = compareSlots[1];
      if (!left || !right) {
        const loaded = left || right;
        c.innerHTML = `<div class="text-sm font-semibold text-[var(--ink)]">Loaded <strong>${escapeHtml(loaded?.name || '')}</strong> (${Math.max(0, (loaded?.aoa?.length || 1) - 1)} rows). Upload the second spreadsheet to compare side-by-side.</div>`;
        return;
      }
      const XLSX = (window.XLSX && window.XLSX.read) ? window.XLSX : makeFallbackXlsx();
      const maxRows = Math.max(left.aoa.length, right.aoa.length);
      const maxCols = Math.max(
        left.aoa.reduce((m, r) => Math.max(m, r.length), 0),
        right.aoa.reduce((m, r) => Math.max(m, r.length), 0)
      );
      let sameRows = 0, changedRows = 0, addedRows = 0, removedRows = 0;
      const diffRowsHtml = [];
      const diffAoa = [['Row', 'Status', 'Left Columns', 'Right Columns']];
      for (let r = 0; r < maxRows; r++) {
        const lRow = left.aoa[r] || null;
        const rRow = right.aoa[r] || null;
        if (!lRow && rRow) {
          addedRows++;
          diffAoa.push([r + 1, 'ADDED', '', rRow.join(' | ')]);
          if (diffRowsHtml.length < 100) diffRowsHtml.push(`<tr class="bg-emerald-500/10"><td class="px-3 py-1.5 font-mono">${r + 1}</td><td class="px-3 py-1.5 font-bold text-emerald-700">Added</td><td class="px-3 py-1.5 text-[var(--muted)]">—</td><td class="px-3 py-1.5 font-mono">${escapeHtml(rRow.join(' | '))}</td></tr>`);
        } else if (lRow && !rRow) {
          removedRows++;
          diffAoa.push([r + 1, 'REMOVED', lRow.join(' | '), '']);
          if (diffRowsHtml.length < 100) diffRowsHtml.push(`<tr class="bg-rose-500/10"><td class="px-3 py-1.5 font-mono">${r + 1}</td><td class="px-3 py-1.5 font-bold text-rose-700">Removed</td><td class="px-3 py-1.5 font-mono">${escapeHtml(lRow.join(' | '))}</td><td class="px-3 py-1.5 text-[var(--muted)]">—</td></tr>`);
        } else {
          let diffs = 0;
          for (let col = 0; col < maxCols; col++) {
            if (String(lRow[col] ?? '') !== String(rRow[col] ?? '')) diffs++;
          }
          if (diffs > 0) {
            changedRows++;
            diffAoa.push([r + 1, 'CHANGED', lRow.join(' | '), rRow.join(' | ')]);
            if (diffRowsHtml.length < 100) diffRowsHtml.push(`<tr class="bg-amber-500/10"><td class="px-3 py-1.5 font-mono">${r + 1}</td><td class="px-3 py-1.5 font-bold text-amber-700">Changed (${diffs} cell${diffs > 1 ? 's' : ''})</td><td class="px-3 py-1.5 font-mono">${escapeHtml(lRow.join(' | '))}</td><td class="px-3 py-1.5 font-mono">${escapeHtml(rRow.join(' | '))}</td></tr>`);
          } else {
            sameRows++;
          }
        }
      }
      const diffCsv = XLSX.utils.sheet_to_csv(XLSX.utils.aoa_to_sheet(diffAoa));
      c.innerHTML = `
        <div class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-3">
            <div>
              <h3 class="font-bold text-base text-[var(--ink)]">${escapeHtml(left.name)} vs ${escapeHtml(right.name)}</h3>
              <p class="text-xs text-[var(--muted)] mt-0.5">${sameRows} identical · ${changedRows} modified · ${addedRows} added · ${removedRows} removed rows</p>
            </div>
            <div class="flex gap-2">
              <button id="cmp-dl-csv" type="button" class="rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-ink)]">Download Diff CSV</button>
              <button id="cmp-copy-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3.5 py-2 text-xs font-semibold">Copy Summary</button>
            </div>
          </div>
          <div class="overflow-x-auto rounded-lg border border-[var(--rule)] bg-[var(--bg)]">
            <table class="w-full text-left text-xs border-collapse">
              <thead><tr class="bg-[var(--card)] border-b border-[var(--rule)]"><th class="px-3 py-2">Row</th><th class="px-3 py-2">Status</th><th class="px-3 py-2">Original</th><th class="px-3 py-2">Compared</th></tr></thead>
              <tbody class="divide-y divide-[var(--rule)]">${diffRowsHtml.join('') || '<tr><td colspan="4" class="px-3 py-4 text-center font-semibold text-emerald-600">Both spreadsheets match identically!</td></tr>'}</tbody>
            </table>
          </div>
        </div>`;
      c.querySelector('#cmp-dl-csv').onclick = () => downloadBlob(new Blob([diffCsv], { type: 'text/csv;charset=utf-8' }), 'spreadsheet-diff.csv');
      const cp = c.querySelector('#cmp-copy-btn');
      cp.onclick = () => copyText(diffCsv, cp);
    }

    async function renderMergedView(modeOverride) {
      if (!mergedSheets.length) return;
      const XLSX = (window.XLSX && window.XLSX.read) ? window.XLSX : makeFallbackXlsx();
      const mode = modeOverride || wirePressedModeButtons((m) => renderMergedView(m));
      const c = getOrCreateResultsBox();
      let combinedAoa = [];
      if (ctx.path.includes('merge-excel') && !mode.includes('stack')) {
        // One sheet per uploaded file: preview first sheet & export multi-sheet workbook
        combinedAoa = mergedSheets[0].aoa;
      } else if (mode.includes('first') && mergedSheets.length) {
        const hdr = mergedSheets[0].aoa[0] || [];
        combinedAoa.push(hdr);
        mergedSheets.forEach(s => {
          const sHdr = s.aoa[0] || [];
          const colIdx = hdr.map(h => sHdr.indexOf(h));
          s.aoa.slice(1).forEach(r => combinedAoa.push(colIdx.map(ci => ci >= 0 ? (r[ci] ?? '') : '')));
        });
      } else if (mode.includes('position')) {
        const hdr = mergedSheets[0].aoa[0] || [];
        combinedAoa.push(hdr);
        mergedSheets.forEach(s => s.aoa.slice(1).forEach(r => combinedAoa.push(r)));
      } else {
        // Keep union of all columns cleanly across all files
        const allHeaders = [];
        mergedSheets.forEach(s => (s.aoa[0] || []).forEach(h => { if (!allHeaders.includes(h)) allHeaders.push(h); }));
        combinedAoa.push(allHeaders);
        mergedSheets.forEach(s => {
          const sHdr = s.aoa[0] || [];
          const idxMap = new Map(sHdr.map((h, i) => [h, i]));
          s.aoa.slice(1).forEach(r => {
            combinedAoa.push(allHeaders.map(h => idxMap.has(h) ? (r[idxMap.get(h)] ?? '') : ''));
          });
        });
      }
      const ws = XLSX.utils.aoa_to_sheet(combinedAoa);
      const csvText = XLSX.utils.sheet_to_csv(ws);
      c.innerHTML = `
        <div class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-3">
            <div>
              <h3 class="font-bold text-base text-[var(--ink)]">Merged ${mergedSheets.length} File${mergedSheets.length > 1 ? 's' : ''}: ${mergedSheets.map(s => escapeHtml(s.name)).join(' + ')}</h3>
              <p class="text-xs text-[var(--muted)] mt-0.5">${Math.max(0, combinedAoa.length - 1)} total data rows · ${(combinedAoa[0] || []).length} columns</p>
            </div>
            <div class="flex flex-wrap gap-2">
              <button id="mrg-dl-xlsx" type="button" class="rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-ink)]">Download Merged XLSX</button>
              <button id="mrg-dl-csv" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3.5 py-2 text-xs font-semibold">Download Merged CSV</button>
              <button id="mrg-clr-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-rose-600">Clear Files</button>
            </div>
          </div>
          <div class="overflow-x-auto rounded-lg border border-[var(--rule)] bg-[var(--bg)]">
            <table class="w-full text-left text-xs border-collapse">
              <thead><tr class="bg-[var(--card)] border-b border-[var(--rule)]">${(combinedAoa[0] || []).map(h => `<th class="px-3 py-2 font-bold">${escapeHtml(String(h))}</th>`).join('')}</tr></thead>
              <tbody class="divide-y divide-[var(--rule)]">${combinedAoa.slice(1, 9).map(r => `<tr>${(combinedAoa[0] || []).map((_, i) => `<td class="px-3 py-1.5">${escapeHtml(String(r[i] ?? ''))}</td>`).join('')}</tr>`).join('')}</tbody>
            </table>
          </div>
        </div>`;
      c.querySelector('#mrg-dl-xlsx').onclick = () => {
        const wb = XLSX.utils.book_new();
        if (ctx.path.includes('merge-excel') && !mode.includes('stack')) {
          mergedSheets.forEach((s, idx) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(s.aoa), (s.sheetName || `Sheet${idx + 1}`).slice(0, 31)));
        } else {
          XLSX.utils.book_append_sheet(wb, ws, 'Merged');
        }
        XLSX.writeFile(wb, 'merged-spreadsheets.xlsx');
      };
      c.querySelector('#mrg-dl-csv').onclick = () => downloadBlob(new Blob([csvText], { type: 'text/csv;charset=utf-8' }), 'merged-spreadsheets.csv');
      c.querySelector('#mrg-clr-btn').onclick = () => { mergedSheets.length = 0; c.innerHTML = ''; };
    }

    allDropZones.forEach((dz, dzIdx) => {
      if (!dz.dataset.bound) {
        dz.dataset.bound = 'true';
        ['dragenter', 'dragover'].forEach(name => {
          dz.addEventListener(name, (e) => {
            e.preventDefault();
            dz.style.borderColor = 'var(--accent, #f59e0b)';
            dz.style.background = 'rgba(245, 158, 11, 0.05)';
          });
        });
        ['dragleave', 'drop'].forEach(name => {
          dz.addEventListener(name, (e) => {
            e.preventDefault();
            dz.style.borderColor = '';
            dz.style.background = '';
          });
        });
        dz.addEventListener('drop', (e) => {
          const dt = e.dataTransfer;
          if (dt && dt.files && dt.files.length) {
            handleIncomingFiles(Array.from(dt.files), dzIdx);
          }
        });
      }
    });

    fileInps.forEach((inpEl, inpIdx) => {
      if (!inpEl.dataset.bound) {
        inpEl.dataset.bound = 'true';
        inpEl.addEventListener('change', () => {
          if (inpEl.files && inpEl.files.length) {
            handleIncomingFiles(Array.from(inpEl.files), inpIdx);
          }
        });
      }
    });

    const ta = island.querySelector('textarea');
    const runExcelFromInputs = () => {
      const val = (ta?.value || '').trim();
      if (!val) return;
      if (val.startsWith('[') || val.startsWith('{')) {
        try {
          const parsed = JSON.parse(val);
          const arr = Array.isArray(parsed) ? parsed : [parsed];
          const fb = makeFallbackXlsx();
          const ws = fb.utils.json_to_sheet(arr);
          processSpreadsheetAoa(fb.utils.sheet_to_json(ws, { header: 1 }), 'pasted_data.json');
        } catch {}
      } else {
        processSpreadsheetAoa(parseCsvFallback(val), 'pasted_data.csv');
      }
    };

    if (ta && !ta.dataset.bound) {
      ta.dataset.bound = 'true';
      if (!ta.value.trim()) {
        ta.value = ctx.path.includes('json-to-excel')
          ? '[\n  {"Name": "Ada Lovelace", "Department": "Engineering", "Score": 98},\n  {"Name": "Alan Turing", "Department": "Research", "Score": 95}\n]'
          : 'Name,Department,Salary\nAda Lovelace,Engineering,125000\nAlan Turing,Research,118000\nAda Lovelace,Engineering,125000';
      }
      island.addEventListener('input', (e) => {
        if (e.target && e.target.type === 'file') return;
        runExcelFromInputs();
      });
      island.addEventListener('change', (e) => {
        if (e.target && e.target.type === 'file') return;
        runExcelFromInputs();
      });
      setTimeout(runExcelFromInputs, 0);
    }

    async function handleIncomingFiles(files, slotIdx = 0) {
      if (!files.length) return;
      if (isCompareTool) {
        const parsed = await readSingleSpreadsheet(files[0]);
        compareSlots[slotIdx >= 1 ? 1 : 0] = parsed;
        if (files[1] && slotIdx === 0) compareSlots[1] = await readSingleSpreadsheet(files[1]);
        return renderCompareView();
      }
      if (isMultiExcelTool) {
        for (const f of files) {
          mergedSheets.push(await readSingleSpreadsheet(f));
        }
        return renderMergedView();
      }
      const first = await readSingleSpreadsheet(files[0]);
      processSpreadsheetAoa(first.aoa, first.name, files);
    }

    async function processSpreadsheetAoa(aoa, filename, allFiles) {
      if (!aoa || !aoa.length) return;
      const XLSX = (window.XLSX && window.XLSX.read) ? window.XLSX : makeFallbackXlsx();
      const path = ctx.path;

      let resultsContainer = document.getElementById('excel-results-container');
      if (!resultsContainer) {
        resultsContainer = document.createElement('div');
        resultsContainer.id = 'excel-results-container';
        resultsContainer.className = 'mt-6 overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-sm';
        island.appendChild(resultsContainer);
      }

      let transformedAoa = aoa;
      let extraInfo = '';

      if (path.includes('remove-duplicate-rows')) {
        const seen = new Set();
        const unique = [];
        let dupCount = 0;
        aoa.forEach((row, idx) => {
          if (idx === 0) { unique.push(row); return; }
          const key = JSON.stringify(row);
          if (seen.has(key)) {
            dupCount++;
          } else {
            seen.add(key);
            unique.push(row);
          }
        });
        transformedAoa = unique;
        extraInfo = `<span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-amber-100 text-amber-800">Removed ${dupCount} duplicate rows</span>`;
      } else if (path.includes('transpose-data')) {
        const maxCols = Math.max(...aoa.map(r => r.length));
        transformedAoa = Array.from({ length: maxCols }, (_, colIdx) =>
          aoa.map(row => (row[colIdx] !== undefined ? row[colIdx] : ''))
        );
        extraInfo = `<span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-800">Transposed: ${aoa.length} rows × ${maxCols} cols → ${transformedAoa.length} rows × ${transformedAoa[0].length} cols</span>`;
      }

      const headers = transformedAoa[0] || [];
      const dataRows = transformedAoa.slice(1);
      const totalRows = dataRows.length;
      const totalCols = headers.length;

      const ws = XLSX.utils.aoa_to_sheet(transformedAoa);
      const csvOutput = XLSX.utils.sheet_to_csv(ws);
      const jsonObjects = XLSX.utils.sheet_to_json(ws);
      const jsonOutput = JSON.stringify(jsonObjects, null, 2);

      let sqlOutput = '';
      if (path.includes('csv-to-sql') || path.includes('sql')) {
        const tblInp = island.querySelector('input[type="text"], input:not([type="file"]):not([type="checkbox"])');
        const tableName = (tblInp?.value || filename.replace(/\.[^/.]+$/, '')).replace(/[^a-zA-Z0-9_]/g, '_') || 'imported_data';
        const cols = headers.map(h => `\`${String(h).trim().replace(/`/g, '')}\``).join(', ');
        const inserts = dataRows.map(row => {
          const vals = headers.map((_, i) => {
            const val = row[i];
            if (val === undefined || val === null || val === '') return 'NULL';
            if (typeof val === 'number') return val;
            return `'${String(val).replace(/'/g, "''")}'`;
          }).join(', ');
          return `INSERT INTO \`${tableName}\` (${cols}) VALUES (${vals});`;
        }).join('\n');
        sqlOutput = `-- Generated by Hivly Excel Engine\n${inserts}`;
      }

      let xmlOutput = '';
      if (path.includes('csv-to-xml') || path.includes('xml')) {
        const records = dataRows.map(row => {
          const fields = headers.map((h, i) => {
            const tag = String(h).trim().replace(/[^a-zA-Z0-9_]/g, '_') || `col_${i}`;
            const val = row[i] !== undefined && row[i] !== null ? String(row[i]).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') : '';
            return `    <${tag}>${val}</${tag}>`;
          }).join('\n');
          return `  <record>\n${fields}\n  </record>`;
        }).join('\n');
        xmlOutput = `<?xml version="1.0" encoding="UTF-8"?>\n<data>\n${records}\n</data>`;
      }

      let htmlTableOutput = '';
      if (path.includes('excel-to-html') || path.includes('html')) {
        htmlTableOutput = XLSX.utils.sheet_to_html(ws);
      }

      let previewPage = 1;
      let previewPageSize = 25;
      const renderPreviewBlock = () => {
        const showAll = previewPageSize === 'all';
        const per = showAll ? Math.max(1, totalRows) : Math.max(1, Number(previewPageSize) || 25);
        const totalPg = Math.max(1, Math.ceil(totalRows / per));
        if (previewPage > totalPg) previewPage = totalPg;
        if (previewPage < 1) previewPage = 1;
        const start = showAll ? 0 : (previewPage - 1) * per;
        const end = showAll ? totalRows : Math.min(totalRows, start + per);
        const sliceRows = dataRows.slice(start, end);
        const wrap = resultsContainer.querySelector('#excel-preview-wrap');
        if (!wrap) return;
        wrap.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[var(--muted)] uppercase tracking-wider mb-1.5">
            <span>Data Preview (${totalRows === 0 ? '0' : `${start + 1}–${end}`} of ${totalRows.toLocaleString()} rows)</span>
            <div class="flex items-center gap-2 normal-case font-normal">
              <select id="excel-pv-size" class="rounded border border-[var(--rule)] bg-[var(--bg)] px-2 py-0.5 text-xs font-semibold text-[var(--ink)]">
                <option value="25" ${previewPageSize === 25 ? 'selected' : ''}>25 / page</option>
                <option value="100" ${previewPageSize === 100 ? 'selected' : ''}>100 / page</option>
                <option value="500" ${previewPageSize === 500 ? 'selected' : ''}>500 / page</option>
                <option value="all" ${previewPageSize === 'all' ? 'selected' : ''}>All (${totalRows})</option>
              </select>
              ${totalPg > 1 && !showAll ? `
                <button id="excel-pv-prev" type="button" ${previewPage <= 1 ? 'disabled' : ''} class="rounded border border-[var(--rule)] bg-[var(--bg)] px-2 py-0.5 text-xs font-semibold text-[var(--ink)] disabled:opacity-40">‹ Prev</button>
                <span class="font-mono text-[11px] text-[var(--ink)]">${previewPage}/${totalPg}</span>
                <button id="excel-pv-next" type="button" ${previewPage >= totalPg ? 'disabled' : ''} class="rounded border border-[var(--rule)] bg-[var(--bg)] px-2 py-0.5 text-xs font-semibold text-[var(--ink)] disabled:opacity-40">Next ›</button>
              ` : ''}
            </div>
          </div>
          <div class="overflow-x-auto max-h-[420px] rounded-lg border border-[var(--rule)] bg-[var(--bg)]">
            <table class="w-full text-left text-xs border-collapse">
              <thead class="sticky top-0 bg-[var(--card)]">
                <tr class="border-b border-[var(--rule)]">
                  <th class="px-2.5 py-2 text-[var(--muted)] font-mono border-r border-[var(--rule)]">#</th>
                  ${headers.map(h => `<th class="px-3 py-2 font-bold text-[var(--ink)] whitespace-nowrap">${escapeHtml(String(h))}</th>`).join('')}
                </tr>
              </thead>
              <tbody class="divide-y divide-[var(--rule)]">
                ${sliceRows.map((r, ri) => `
                  <tr class="hover:bg-black/5">
                    <td class="px-2.5 py-2 text-[var(--muted)] font-mono border-r border-[var(--rule)]">${start + ri + 1}</td>
                    ${headers.map((_, i) => `<td class="px-3 py-2 text-[var(--ink)] whitespace-nowrap">${escapeHtml(String(r[i] !== undefined ? r[i] : ''))}</td>`).join('')}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `;
        const sizeSel = wrap.querySelector('#excel-pv-size');
        if (sizeSel) sizeSel.onchange = () => {
          previewPageSize = sizeSel.value === 'all' ? 'all' : parseInt(sizeSel.value, 10);
          previewPage = 1;
          renderPreviewBlock();
        };
        const pBtn = wrap.querySelector('#excel-pv-prev');
        const nBtn = wrap.querySelector('#excel-pv-next');
        if (pBtn) pBtn.onclick = () => { if (previewPage > 1) { previewPage--; renderPreviewBlock(); } };
        if (nBtn) nBtn.onclick = () => { if (previewPage < totalPg) { previewPage++; renderPreviewBlock(); } };
      };

      if (path.includes('extract-column')) {
        const topCopy = Array.from(island.querySelectorAll('button')).find(b => /copy csv/i.test(b.textContent || ''));
        const topDl = Array.from(island.querySelectorAll('button')).find(b => /download csv/i.test(b.textContent || ''));
        const selectedCols = new Set(headers.map((_, idx) => idx));
        const renderExtract = () => {
          const keepIndices = headers.map((_, i) => i).filter(i => selectedCols.has(i));
          const subAoa = aoa.map(row => keepIndices.map(i => row[i] ?? ''));
          const subCsv = XLSX.utils.sheet_to_csv(XLSX.utils.aoa_to_sheet(subAoa));
          if (topCopy) { topCopy.disabled = !keepIndices.length; topCopy.onclick = () => copyText(subCsv, topCopy); }
          if (topDl) { topDl.disabled = !keepIndices.length; topDl.onclick = () => downloadBlob(new Blob([subCsv], { type: 'text/csv;charset=utf-8' }), 'extracted-columns.csv'); }
          const previewEl = resultsContainer.querySelector('#ec-preview');
          if (previewEl) previewEl.value = subCsv;
        };
        resultsContainer.innerHTML = `
          <div class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-3">
              <h3 class="font-bold text-base text-[var(--ink)]">Select Columns to Keep (${headers.length} columns · ${totalRows} rows)</h3>
              <button id="ec-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Download CSV</button>
            </div>
            <div class="flex flex-wrap gap-2">${headers.map((h, idx) => `<label class="inline-flex items-center gap-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold cursor-pointer"><input type="checkbox" class="ec-col-cb accent-[var(--accent)]" data-cidx="${idx}" checked /> ${escapeHtml(String(h || ('Column ' + (idx + 1))))}</label>`).join('')}</div>
            <textarea id="ec-preview" readonly rows="8" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs"></textarea>
          </div>`;
        resultsContainer.querySelectorAll('.ec-col-cb').forEach(cb => {
          cb.onchange = () => {
            const ci = parseInt(cb.dataset.cidx, 10);
            if (cb.checked) selectedCols.add(ci); else selectedCols.delete(ci);
            renderExtract();
          };
        });
        resultsContainer.querySelector('#ec-dl-btn').onclick = () => {
          const csvVal = resultsContainer.querySelector('#ec-preview')?.value || '';
          downloadBlob(new Blob([csvVal], { type: 'text/csv;charset=utf-8' }), 'extracted-columns.csv');
        };
        renderExtract();
        return;
      }

      if (path.includes('split-csv')) {
        const rowsInp = island.querySelector('input[inputmode="numeric"], input:not([type="file"])');
        let splitPage = 1;
        let splitShowAll = false;
        const renderSplit = (modeOverride) => {
          const mode = modeOverride || wirePressedModeButtons((m) => { splitPage = 1; renderSplit(m); });
          const byColumn = mode.includes('column');
          const chunkSize = Math.max(1, parseInt(rowsInp?.value, 10) || 100);
          const colSel = resultsContainer.querySelector('#sc-col-sel');
          const splitColIdx = colSel ? parseInt(colSel.value, 10) || 0 : 0;
          const parts = [];
          if (byColumn && headers.length) {
            const groups = new Map();
            dataRows.forEach(r => {
              const key = String(r[splitColIdx] ?? 'blank').trim() || 'blank';
              if (!groups.has(key)) groups.set(key, []);
              groups.get(key).push(r);
            });
            groups.forEach((rowsList, key) => parts.push({ name: `split-${key.replace(/[^a-z0-9_-]+/gi, '_')}.csv`, aoa: [headers, ...rowsList] }));
          } else {
            for (let i = 0; i < dataRows.length; i += chunkSize) {
              parts.push({ name: `part-${parts.length + 1}.csv`, aoa: [headers, ...dataRows.slice(i, i + chunkSize)] });
            }
          }
          const perPage = 12;
          const totalPg = Math.max(1, Math.ceil(parts.length / perPage));
          if (splitPage > totalPg) splitPage = totalPg;
          const startIdx = splitShowAll ? 0 : (splitPage - 1) * perPage;
          const endIdx = splitShowAll ? parts.length : Math.min(parts.length, startIdx + perPage);
          const visibleParts = parts.slice(startIdx, endIdx);
          resultsContainer.innerHTML = `
            <div class="space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-3">
                <div>
                  <h3 class="font-bold text-base text-[var(--ink)]">Split Preview — ${parts.length} Output File${parts.length === 1 ? '' : 's'}</h3>
                  <p class="text-xs text-[var(--muted)]">${totalRows} data rows ready to download locally</p>
                </div>
                ${byColumn ? `<select id="sc-col-sel" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold">${headers.map((h, i) => `<option value="${i}" ${i === splitColIdx ? 'selected' : ''}>Column: ${escapeHtml(String(h))}</option>`).join('')}</select>` : ''}
                <button id="sc-zip-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Download All (ZIP)</button>
              </div>
              <div class="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                ${visibleParts.map((p, idx) => `
                  <div class="flex items-center justify-between rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-xs">
                    <span class="font-mono font-semibold truncate">${escapeHtml(p.name)} (${p.aoa.length - 1} rows)</span>
                    <button data-pidx="${startIdx + idx}" type="button" class="sc-part-dl ml-2 rounded border border-[var(--rule)] px-2 py-1 font-bold hover:border-[var(--accent)]">DL</button>
                  </div>`).join('')}
              </div>
              ${parts.length > perPage ? `
                <div class="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-[var(--muted)]">
                  <span>Showing ${startIdx + 1}–${endIdx} of ${parts.length} files</span>
                  <div class="flex items-center gap-1.5">
                    ${!splitShowAll ? `<button id="sc-prev-pg" type="button" ${splitPage <= 1 ? 'disabled' : ''} class="rounded border border-[var(--rule)] bg-[var(--bg)] px-2 py-1 font-semibold text-[var(--ink)] disabled:opacity-40">‹ Prev</button><span class="font-mono px-1">${splitPage}/${totalPg}</span><button id="sc-next-pg" type="button" ${splitPage >= totalPg ? 'disabled' : ''} class="rounded border border-[var(--rule)] bg-[var(--bg)] px-2 py-1 font-semibold text-[var(--ink)] disabled:opacity-40">Next ›</button>` : ''}
                    <button id="sc-toggle-all" type="button" class="rounded border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 font-semibold text-[var(--ink)]">${splitShowAll ? 'Paginate (12)' : `Show All (${parts.length})`}</button>
                  </div>
                </div>` : ''}
            </div>`;
          const scPrev = resultsContainer.querySelector('#sc-prev-pg');
          const scNext = resultsContainer.querySelector('#sc-next-pg');
          const scAll = resultsContainer.querySelector('#sc-toggle-all');
          if (scPrev) scPrev.onclick = () => { if (splitPage > 1) { splitPage--; renderSplit(mode); } };
          if (scNext) scNext.onclick = () => { if (splitPage < totalPg) { splitPage++; renderSplit(mode); } };
          if (scAll) scAll.onclick = () => { splitShowAll = !splitShowAll; splitPage = 1; renderSplit(mode); };
          const newColSel = resultsContainer.querySelector('#sc-col-sel');
          if (newColSel) newColSel.onchange = () => { splitPage = 1; renderSplit('by a column'); };
          resultsContainer.querySelectorAll('.sc-part-dl').forEach(b => {
            b.onclick = () => {
              const p = parts[parseInt(b.dataset.pidx, 10)];
              if (!p) return;
              const csvStr = XLSX.utils.sheet_to_csv(XLSX.utils.aoa_to_sheet(p.aoa));
              downloadBlob(new Blob([csvStr], { type: 'text/csv;charset=utf-8' }), p.name);
            };
          });
          resultsContainer.querySelector('#sc-zip-btn').onclick = async () => {
            const JSZip = await new Promise((resolve, reject) => {
              if (window.JSZip) return resolve(window.JSZip);
              const s = document.createElement('script'); s.src = '/js/jszip.min.js';
              s.onload = () => resolve(window.JSZip); s.onerror = reject; document.head.appendChild(s);
            });
            const zip = new JSZip();
            parts.forEach(p => zip.file(p.name, XLSX.utils.sheet_to_csv(XLSX.utils.aoa_to_sheet(p.aoa))));
            const zipBlob = await zip.generateAsync({ type: 'blob' });
            downloadBlob(zipBlob, 'split-csv-files.zip');
          };
        };
        if (rowsInp && !rowsInp.dataset.splitBound) { rowsInp.dataset.splitBound = 'true'; rowsInp.addEventListener('input', () => { splitPage = 1; renderSplit(); }); }
        renderSplit();
        return;
      }

      let outputText = csvOutput;
      let outputMode = 'CSV';
      let downloadExt = 'csv';
      let downloadMime = 'text/csv';

      if (path.includes('json')) {
        outputText = jsonOutput;
        outputMode = 'JSON';
        downloadExt = 'json';
        downloadMime = 'application/json';
      } else if (path.includes('sql')) {
        outputText = sqlOutput;
        outputMode = 'SQL';
        downloadExt = 'sql';
        downloadMime = 'application/sql';
      } else if (path.includes('xml')) {
        outputText = xmlOutput;
        outputMode = 'XML';
        downloadExt = 'xml';
        downloadMime = 'application/xml';
      } else if (path.includes('html')) {
        outputText = htmlTableOutput;
        outputMode = 'HTML';
        downloadExt = 'html';
        downloadMime = 'text/html';
      }

      resultsContainer.innerHTML = `
        <div class="space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
            <div>
              <div class="flex items-center gap-2">
                <h3 class="font-bold text-base text-[var(--ink)]">${filename}</h3>
                <span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">${totalRows} rows × ${totalCols} columns</span>
                ${extraInfo}
              </div>
              <p class="text-xs text-[var(--muted)] mt-1">Processed locally on your device with SheetJS</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button id="excel-dl-xlsx" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 flex items-center gap-1.5 shadow-sm">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                Download XLSX
              </button>
              <button id="excel-dl-csv" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)] flex items-center gap-1.5">
                Download CSV
              </button>
              <button id="excel-copy-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]">
                Copy ${outputMode}
              </button>
            </div>
          </div>

          <div id="excel-preview-wrap"></div>

          <div>
            <div class="flex items-center justify-between text-xs font-bold text-[var(--muted)] uppercase tracking-wider mb-1.5">
              <span>${outputMode} Output</span>
              <span class="font-mono text-[11px] lowercase text-[var(--muted)]">${outputText.length.toLocaleString()} characters</span>
            </div>
            <textarea id="excel-output-textarea" class="w-full h-44 p-3 font-mono text-xs rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] resize-y outline-none leading-relaxed">${escapeHtml(outputText)}</textarea>
          </div>
        </div>
      `;

      renderPreviewBlock();

      document.getElementById('excel-dl-xlsx').addEventListener('click', () => {
        const outWb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(outWb, ws, 'Sheet1');
        const baseName = filename.replace(/\.[^/.]+$/, '');
        XLSX.writeFile(outWb, `${baseName}-converted.xlsx`);
      });

      document.getElementById('excel-dl-csv').addEventListener('click', () => {
        const blob = new Blob([csvOutput], { type: 'text/csv;charset=utf-8' });
        const baseName = filename.replace(/\.[^/.]+$/, '');
        downloadBlob(blob, `${baseName}-converted.csv`);
      });

      const copyBtn = document.getElementById('excel-copy-btn');
      copyBtn.addEventListener('click', () => copyText(outputText, copyBtn));
    }
  }

  // ------------------------------------------
  // 19. FILES PROCESSING SUITE (100% Client-Side via Local JSZip & Native APIs)
  // ------------------------------------------

  registerSuite('setupExcelSuite', setupExcelSuite);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
