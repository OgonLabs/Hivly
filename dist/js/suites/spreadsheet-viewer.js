/**
 * Standalone Hivly CSV, Excel & Sheet Viewer (/excel/spreadsheet-viewer/)
 * Kept separate from other suite files. Uses local /js/xlsx.full.min.js (SheetJS).
 */
(function (core) {
  'use strict';

  function loadXlsx() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    return new Promise((resolve, reject) => {
      const existing = document.querySelector('script[src="/js/xlsx.full.min.js"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(window.XLSX), { once: true });
        existing.addEventListener('error', () => reject(new Error('Failed to load SheetJS')), { once: true });
        return;
      }
      const s = document.createElement('script');
      s.src = '/js/xlsx.full.min.js';
      s.onload = () => (window.XLSX ? resolve(window.XLSX) : reject(new Error('XLSX missing')));
      s.onerror = () => reject(new Error('Failed to load SheetJS'));
      document.head.appendChild(s);
    });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1000);
  }

  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function initSpreadsheetViewer() {
    if (!location.pathname.toLowerCase().includes('spreadsheet-viewer')) return;
    const island = document.querySelector('astro-island') || document.querySelector('section[aria-label]') || document.querySelector('main');
    if (!island || island.dataset.sheetViewerMounted === '1') return;
    island.dataset.sheetViewerMounted = '1';

    island.innerHTML = `
      <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm overflow-hidden text-left">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] bg-[var(--bg)] px-4 py-3">
          <div class="flex flex-wrap items-center gap-2">
            <label class="cursor-pointer rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90">
              Open CSV / Excel / ODS / JSON
              <input id="sv-file-inp" type="file" accept=".csv,.tsv,.xlsx,.xls,.ods,.json,.txt" class="hidden" />
            </label>
            <button id="sv-paste-toggle" type="button" class="rounded-lg border border-[var(--rule)] px-3 py-2 text-xs font-semibold hover:bg-[var(--card)]">Paste Data / Google Sheet</button>
            <button id="sv-sample-btn" type="button" class="rounded-lg border border-[var(--rule)] px-3 py-2 text-xs font-semibold hover:bg-[var(--card)]">Load Sample Sheet</button>
          </div>
          <div id="sv-export-bar" class="flex flex-wrap items-center gap-2 hidden">
            <button id="sv-dl-xlsx" type="button" class="rounded-lg border border-[var(--rule)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--card)]">.xlsx</button>
            <button id="sv-dl-csv" type="button" class="rounded-lg border border-[var(--rule)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--card)]">.csv</button>
            <button id="sv-dl-json" type="button" class="rounded-lg border border-[var(--rule)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--card)]">.json</button>
            <button id="sv-copy-md" type="button" class="rounded-lg border border-[var(--rule)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--card)]">Copy Markdown</button>
          </div>
        </div>

        <div id="sv-paste-panel" class="hidden border-b border-[var(--rule)] bg-[var(--bg)]/60 p-4 space-y-3">
          <div class="flex flex-wrap gap-2 items-center">
            <input id="sv-gs-url" type="url" placeholder="Optional: Published Google Sheet URL (File -> Share -> Publish to web as CSV)" class="flex-1 min-w-[260px] rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]" />
            <button id="sv-gs-load" type="button" class="rounded-lg border border-[var(--rule)] px-3 py-2 text-xs font-semibold hover:bg-[var(--card)]">Fetch Sheet URL</button>
          </div>
          <textarea id="sv-paste-ta" rows="5" placeholder="Or paste rows directly from Google Sheets, Excel, TSV, CSV, or JSON array..." class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs outline-none focus:border-[var(--accent)]"></textarea>
          <div class="flex items-center justify-between">
            <span id="sv-paste-err" class="text-xs text-rose-400"></span>
            <button id="sv-paste-apply" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-bold text-[var(--accent-ink)]">View Pasted Sheet</button>
          </div>
        </div>

        <div id="sv-dropzone" class="p-10 text-center border-b border-[var(--rule)] border-dashed m-4 rounded-xl">
          <p class="text-base font-bold">Drop any spreadsheet here (.xlsx, .xls, .csv, .tsv, .ods, .json)</p>
          <p class="mt-1 text-xs text-[var(--muted)]">Multi-sheet tabs, sorting, filtering, inline editing & column stats — 100% locally in your browser.</p>
        </div>

        <div id="sv-workspace" class="hidden">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] px-4 py-2.5 bg-[var(--bg)]/40">
            <div id="sv-tabs" class="flex flex-wrap items-center gap-1.5"></div>
            <div class="flex flex-wrap items-center gap-2">
              <input id="sv-search" type="search" placeholder="Filter rows..." class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 text-xs outline-none focus:border-[var(--accent)]" />
              <button id="sv-add-row" type="button" class="rounded-lg border border-[var(--rule)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--card)]">+ Row</button>
            </div>
          </div>

          <div id="sv-stats" class="border-b border-[var(--rule)] px-4 py-2 text-xs font-mono text-[var(--muted)] flex flex-wrap gap-4 bg-[var(--card)]"></div>

          <div class="overflow-auto max-h-[560px]">
            <table id="sv-table" class="w-full border-collapse text-xs"></table>
          </div>
          <div id="sv-pagination" class="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] bg-[var(--bg)]/60 px-4 py-2.5 text-xs">
            <span id="sv-page-info" class="font-mono text-[var(--muted)]">Showing 0 rows</span>
            <div class="flex flex-wrap items-center gap-2">
              <label class="inline-flex items-center gap-1.5 text-[var(--muted)]">
                Rows/page:
                <select id="sv-page-size" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2 py-1 text-xs font-semibold text-[var(--ink)] outline-none focus:border-[var(--accent)]">
                  <option value="50">50</option>
                  <option value="100" selected>100</option>
                  <option value="250">250</option>
                  <option value="500">500</option>
                  <option value="all">All</option>
                </select>
              </label>
              <div class="inline-flex items-center gap-1">
                <button id="sv-first-pg" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2 py-1 font-semibold hover:bg-[var(--card)] disabled:opacity-40" title="First page">«</button>
                <button id="sv-prev-pg" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 font-semibold hover:bg-[var(--card)] disabled:opacity-40">‹ Prev</button>
                <span id="sv-page-num" class="px-2 font-mono font-semibold text-[var(--ink)]">1 / 1</span>
                <button id="sv-next-pg" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 font-semibold hover:bg-[var(--card)] disabled:opacity-40">Next ›</button>
                <button id="sv-last-pg" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2 py-1 font-semibold hover:bg-[var(--card)] disabled:opacity-40" title="Last page">»</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    const fileInp = island.querySelector('#sv-file-inp');
    const dropZone = island.querySelector('#sv-dropzone');
    const pastePanel = island.querySelector('#sv-paste-panel');
    const pasteTa = island.querySelector('#sv-paste-ta');
    const pasteErr = island.querySelector('#sv-paste-err');
    const gsUrlInp = island.querySelector('#sv-gs-url');
    const workspace = island.querySelector('#sv-workspace');
    const exportBar = island.querySelector('#sv-export-bar');
    const tabsEl = island.querySelector('#sv-tabs');
    const statsEl = island.querySelector('#sv-stats');
    const tableEl = island.querySelector('#sv-table');
    const searchInp = island.querySelector('#sv-search');
    const pageInfoEl = island.querySelector('#sv-page-info');
    const pageNumEl = island.querySelector('#sv-page-num');
    const pageSizeSel = island.querySelector('#sv-page-size');
    const firstPgBtn = island.querySelector('#sv-first-pg');
    const prevPgBtn = island.querySelector('#sv-prev-pg');
    const nextPgBtn = island.querySelector('#sv-next-pg');
    const lastPgBtn = island.querySelector('#sv-last-pg');

    const state = {
      filename: 'spreadsheet',
      sheets: {}, // name -> 2D array (row 0 = headers)
      sheetNames: [],
      activeSheet: '',
      filter: '',
      sortCol: -1,
      sortAsc: true,
      selectedCol: 0,
      page: 1,
      pageSize: 100 // number or 'all'
    };

    const loadWorkbookFromData = (sheetsObj, name) => {
      state.filename = (name || 'spreadsheet').replace(/\.[^.]+$/, '');
      state.sheets = sheetsObj;
      state.sheetNames = Object.keys(sheetsObj);
      state.activeSheet = state.sheetNames[0] || '';
      state.sortCol = -1;
      state.filter = '';
      state.page = 1;
      searchInp.value = '';
      dropZone.classList.add('hidden');
      pastePanel.classList.add('hidden');
      workspace.classList.remove('hidden');
      exportBar.classList.remove('hidden');
      renderTabs();
      renderTable();
    };

    const handleFile = async (file) => {
      if (!file) return;
      const XLSX = await loadXlsx();
      if (/\.json$/i.test(file.name)) {
        const parsed = JSON.parse(await file.text());
        const arr = Array.isArray(parsed) ? parsed : [parsed];
        const ws = XLSX.utils.json_to_sheet(arr);
        const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        loadWorkbookFromData({ Sheet1: aoa }, file.name);
        return;
      }
      const buf = new Uint8Array(await file.arrayBuffer());
      const wb = XLSX.read(buf, { type: 'array' });
      const out = {};
      wb.SheetNames.forEach((n) => {
        out[n] = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '' });
      });
      loadWorkbookFromData(out, file.name);
    };

    const parseTextInput = async (rawText, title = 'pasted-sheet') => {
      const txt = (rawText || '').trim();
      if (!txt) return;
      const XLSX = await loadXlsx();
      if (txt.startsWith('[') || txt.startsWith('{')) {
        try {
          const parsed = JSON.parse(txt);
          const arr = Array.isArray(parsed) ? parsed : [parsed];
          const ws = XLSX.utils.json_to_sheet(arr);
          loadWorkbookFromData({ Sheet1: XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }) }, title);
          return;
        } catch (_) {}
      }
      const wb = XLSX.read(txt, { type: 'string' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      loadWorkbookFromData({ Sheet1: XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }) }, title);
    };

    function renderTabs() {
      tabsEl.innerHTML = '';
      state.sheetNames.forEach((name) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = name;
        b.className = `px-3 py-1 rounded-lg text-xs font-semibold border ${name === state.activeSheet ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]' : 'border-[var(--rule)] bg-[var(--bg)] hover:bg-[var(--card)]'}`;
        b.onclick = () => { state.activeSheet = name; state.sortCol = -1; state.page = 1; renderTabs(); renderTable(); };
        tabsEl.appendChild(b);
      });
    }

    function renderStats(headers, rows) {
      const col = Math.max(0, Math.min(state.selectedCol, Math.max(0, headers.length - 1)));
      const colName = headers[col] || `Col ${col + 1}`;
      const vals = rows.map(r => r[col]).filter(v => v !== '' && v !== undefined && v !== null);
      const nums = vals.map(v => Number(String(v).replace(/[$,]/g, ''))).filter(n => Number.isFinite(n));
      let extra = `Unique: ${new Set(vals.map(String)).size}`;
      if (nums.length > 0) {
        const sum = nums.reduce((a, b) => a + b, 0);
        const avg = sum / nums.length;
        const min = Math.min(...nums);
        const max = Math.max(...nums);
        extra += ` · Sum: ${Number(sum.toFixed(2))} · Avg: ${Number(avg.toFixed(2))} · Min: ${min} · Max: ${max}`;
      }
      statsEl.innerHTML = `<span>Sheet: <b>${escapeHtml(state.activeSheet)}</b> (${rows.length} rows × ${headers.length} cols)</span><span>Selected Col [<b>${escapeHtml(colName)}</b>]: ${vals.length} filled · ${extra}</span>`;
    }

    function renderTable() {
      const aoa = state.sheets[state.activeSheet] || [[]];
      const headers = (aoa[0] && aoa[0].length) ? aoa[0] : ['Column 1'];
      const rawRows = aoa.slice(1).map((r, i) => ({ origIdx: i + 1, cells: headers.map((_, ci) => r[ci] ?? '') }));
      const q = state.filter.trim().toLowerCase();
      let rows = q ? rawRows.filter(r => r.cells.some(c => String(c).toLowerCase().includes(q))) : rawRows;

      if (state.sortCol >= 0) {
        rows = [...rows].sort((a, b) => {
          const av = a.cells[state.sortCol], bv = b.cells[state.sortCol];
          const an = Number(av), bn = Number(bv);
          if (av !== '' && bv !== '' && Number.isFinite(an) && Number.isFinite(bn)) {
            return state.sortAsc ? an - bn : bn - an;
          }
          return state.sortAsc ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
        });
      }

      renderStats(headers, rows.map(r => r.cells));

      const total = rows.length;
      const showAll = state.pageSize === 'all';
      const perPage = showAll ? Math.max(1, total) : Math.max(1, Number(state.pageSize) || 100);
      const totalPages = Math.max(1, Math.ceil(total / perPage));
      if (state.page > totalPages) state.page = totalPages;
      if (state.page < 1) state.page = 1;

      const startIdx = showAll ? 0 : (state.page - 1) * perPage;
      const endIdx = showAll ? total : Math.min(total, startIdx + perPage);
      const visibleRows = rows.slice(startIdx, endIdx);

      let html = `<thead class="sticky top-0 z-10 bg-[var(--bg)] border-b border-[var(--rule)]"><tr><th class="px-2.5 py-2 text-left text-[var(--muted)] border-r border-[var(--rule)] w-10">#</th>`;
      headers.forEach((h, ci) => {
        const mark = state.sortCol === ci ? (state.sortAsc ? ' ▲' : ' ▼') : '';
        html += `<th data-col="${ci}" class="sv-th px-3 py-2 text-left font-bold border-r border-[var(--rule)] cursor-pointer hover:bg-[var(--card)] whitespace-nowrap">${escapeHtml(h || `Col ${ci + 1}`)}${mark}</th>`;
      });
      html += `</tr></thead><tbody>`;

      for (let i = 0; i < visibleRows.length; i++) {
        const r = visibleRows[i];
        html += `<tr class="border-b border-[var(--rule)] hover:bg-[var(--bg)]/50"><td class="px-2.5 py-1.5 text-[var(--muted)] border-r border-[var(--rule)] font-mono">${r.origIdx}</td>`;
        r.cells.forEach((cell, ci) => {
          html += `<td contenteditable="true" data-r="${r.origIdx}" data-c="${ci}" class="sv-cell px-3 py-1.5 border-r border-[var(--rule)] outline-none focus:bg-[var(--accent)]/10 whitespace-nowrap max-w-[260px] overflow-hidden text-ellipsis">${escapeHtml(cell)}</td>`;
        });
        html += `</tr>`;
      }
      html += `</tbody>`;
      tableEl.innerHTML = html;

      if (pageInfoEl) {
        pageInfoEl.textContent = total === 0
          ? 'Showing 0 rows'
          : `Showing ${startIdx + 1}–${endIdx} of ${total.toLocaleString()} rows`;
      }
      if (pageNumEl) {
        pageNumEl.textContent = showAll ? 'All' : `Page ${state.page} / ${totalPages}`;
      }
      if (firstPgBtn) firstPgBtn.disabled = showAll || state.page <= 1;
      if (prevPgBtn) prevPgBtn.disabled = showAll || state.page <= 1;
      if (nextPgBtn) nextPgBtn.disabled = showAll || state.page >= totalPages;
      if (lastPgBtn) lastPgBtn.disabled = showAll || state.page >= totalPages;

      tableEl.querySelectorAll('.sv-th').forEach((th) => {
        th.onclick = () => {
          const c = parseInt(th.dataset.col, 10);
          state.selectedCol = c;
          if (state.sortCol === c) state.sortAsc = !state.sortAsc;
          else { state.sortCol = c; state.sortAsc = true; }
          state.page = 1;
          renderTable();
        };
      });

      tableEl.querySelectorAll('.sv-cell').forEach((td) => {
        td.onblur = () => {
          const r = parseInt(td.dataset.r, 10), c = parseInt(td.dataset.c, 10);
          if (aoa[r]) aoa[r][c] = td.textContent;
          state.selectedCol = c;
          renderStats(headers, aoa.slice(1));
        };
      });
    }

    fileInp.onchange = () => handleFile(fileInp.files && fileInp.files[0]);
    dropZone.ondragover = (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent)'; };
    dropZone.ondragleave = () => { dropZone.style.borderColor = ''; };
    dropZone.ondrop = (e) => {
      e.preventDefault();
      dropZone.style.borderColor = '';
      const f = e.dataTransfer?.files?.[0];
      if (f) handleFile(f);
    };

    island.querySelector('#sv-paste-toggle').onclick = () => pastePanel.classList.toggle('hidden');
    island.querySelector('#sv-paste-apply').onclick = () => parseTextInput(pasteTa.value, 'pasted-sheet');
    island.querySelector('#sv-gs-load').onclick = async () => {
      pasteErr.textContent = '';
      const rawUrl = (gsUrlInp.value || '').trim();
      if (!rawUrl) return;
      let fetchUrl = rawUrl;
      const m = rawUrl.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
      if (m && !rawUrl.includes('output=csv') && !rawUrl.includes('format=csv')) {
        fetchUrl = `https://docs.google.com/spreadsheets/d/${m[1]}/gviz/tq?tqx=out:csv`;
      }
      try {
        const res = await fetch(fetchUrl);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const csv = await res.text();
        pasteTa.value = csv;
        await parseTextInput(csv, 'google-sheet');
      } catch (err) {
        pasteErr.textContent = `Could not fetch directly (${err.message}). In Google Sheets, select cells -> Ctrl+C -> paste below!`;
      }
    };

    island.querySelector('#sv-sample-btn').onclick = () => {
      loadWorkbookFromData({
        Sales: [
          ['Order ID', 'Product', 'Region', 'Units', 'Revenue ($)', 'Status'],
          ['1001', 'Pro Widget', 'North America', 42, 4200, 'Shipped'],
          ['1002', 'Cloud Kit', 'Europe', 18, 2700, 'Delivered'],
          ['1003', 'Starter Pack', 'Asia', 65, 1950, 'Shipped'],
          ['1004', 'Enterprise Plan', 'North America', 9, 8100, 'Paid']
        ],
        Team: [
          ['Name', 'Role', 'Location', 'Projects'],
          ['Maya Lin', 'Lead Engineer', 'Remote', 7],
          ['Alex Rivera', 'Product Designer', 'New York', 5],
          ['Samir Patel', 'Data Analyst', 'London', 9]
        ]
      }, 'sample-workbook');
    };

    searchInp.oninput = () => { state.filter = searchInp.value; state.page = 1; renderTable(); };
    if (pageSizeSel) {
      pageSizeSel.onchange = () => {
        state.pageSize = pageSizeSel.value === 'all' ? 'all' : parseInt(pageSizeSel.value, 10);
        state.page = 1;
        renderTable();
      };
    }
    if (firstPgBtn) firstPgBtn.onclick = () => { state.page = 1; renderTable(); };
    if (prevPgBtn) prevPgBtn.onclick = () => { if (state.page > 1) { state.page--; renderTable(); } };
    if (nextPgBtn) nextPgBtn.onclick = () => { state.page++; renderTable(); };
    if (lastPgBtn) {
      lastPgBtn.onclick = () => {
        const aoa = state.sheets[state.activeSheet] || [[]];
        const q = state.filter.trim().toLowerCase();
        const rawLen = aoa.slice(1).filter(r => !q || r.some(c => String(c ?? '').toLowerCase().includes(q))).length;
        const perPage = state.pageSize === 'all' ? Math.max(1, rawLen) : Math.max(1, Number(state.pageSize) || 100);
        state.page = Math.max(1, Math.ceil(rawLen / perPage));
        renderTable();
      };
    }
    island.querySelector('#sv-add-row').onclick = () => {
      const aoa = state.sheets[state.activeSheet];
      if (!aoa || !aoa[0]) return;
      aoa.push(aoa[0].map(() => ''));
      if (state.pageSize !== 'all') {
        const perPage = Math.max(1, Number(state.pageSize) || 100);
        state.page = Math.max(1, Math.ceil((aoa.length - 1) / perPage));
      }
      renderTable();
    };

    island.querySelector('#sv-dl-xlsx').onclick = async () => {
      const XLSX = await loadXlsx();
      const wb = XLSX.utils.book_new();
      state.sheetNames.forEach((n) => {
        const ws = XLSX.utils.aoa_to_sheet(state.sheets[n]);
        XLSX.utils.book_append_sheet(wb, ws, n.slice(0, 31));
      });
      const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      downloadBlob(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${state.filename}.xlsx`);
    };

    island.querySelector('#sv-dl-csv').onclick = async () => {
      const XLSX = await loadXlsx();
      const ws = XLSX.utils.aoa_to_sheet(state.sheets[state.activeSheet] || [[]]);
      const csv = XLSX.utils.sheet_to_csv(ws);
      downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${state.filename}-${state.activeSheet}.csv`);
    };

    island.querySelector('#sv-dl-json').onclick = async () => {
      const XLSX = await loadXlsx();
      const ws = XLSX.utils.aoa_to_sheet(state.sheets[state.activeSheet] || [[]]);
      const json = XLSX.utils.sheet_to_json(ws);
      downloadBlob(new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' }), `${state.filename}-${state.activeSheet}.json`);
    };

    island.querySelector('#sv-copy-md').onclick = async (e) => {
      const aoa = state.sheets[state.activeSheet] || [[]];
      if (!aoa.length) return;
      const head = `| ${aoa[0].map(c => String(c ?? '')).join(' | ')} |`;
      const sep = `| ${aoa[0].map(() => '---').join(' | ')} |`;
      const body = aoa.slice(1).map(r => `| ${aoa[0].map((_, i) => String(r[i] ?? '')).join(' | ')} |`).join('\n');
      await navigator.clipboard.writeText(`${head}\n${sep}\n${body}`).catch(() => {});
      const btn = e.currentTarget;
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = 'Copy Markdown'; }, 1200);
    };
  }

  if (core && typeof core.registerSuite === 'function') {
    core.registerSuite('spreadsheet-viewer', initSpreadsheetViewer);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSpreadsheetViewer);
  } else {
    initSpreadsheetViewer();
  }
})(window.__hivlyCore);
