/**
 * Standalone Hivly Log File Viewer & Parser (/files/log-viewer/)
 * Reads .log, .txt, .out, .err, .jsonl locally with level/status detection, pagination, and export.
 */
(function (core) {
  'use strict';

  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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

  function detectLevel(line, jsonObj) {
    if (jsonObj && jsonObj.level) {
      const lv = String(jsonObj.level).toUpperCase();
      if (/FATAL|CRIT|ERR|PANIC/.test(lv)) return 'ERROR';
      if (/WARN/.test(lv)) return 'WARN';
      if (/DEBUG|TRACE/.test(lv)) return 'DEBUG';
      return 'INFO';
    }
    const u = line.toUpperCase();
    if (/\b(FATAL|CRITICAL|ERROR|ERR|EXCEPTION|TRACEBACK|PANIC)\b|\s5\d{2}\s/.test(u)) return 'ERROR';
    if (/\b(WARN|WARNING|DEPRECATED)\b|\s4\d{2}\s/.test(u)) return 'WARN';
    if (/\b(DEBUG|TRACE|VERBOSE)\b/.test(u)) return 'DEBUG';
    if (/\bINFO\b|\s[23]\d{2}\s/.test(u)) return 'INFO';
    return 'OTHER';
  }

  function detectTimestamp(line, jsonObj) {
    if (jsonObj && (jsonObj.timestamp || jsonObj.time || jsonObj.ts || jsonObj.date)) {
      return String(jsonObj.timestamp || jsonObj.time || jsonObj.ts || jsonObj.date);
    }
    const iso = line.match(/\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?/);
    if (iso) return iso[0];
    const clf = line.match(/\[(\d{2}\/[A-Za-z]{3}\/\d{4}:\d{2}:\d{2}:\d{2}[^\]]*)\]/);
    if (clf) return clf[1];
    const sys = line.match(/^[A-Za-z]{3}\s+\d{1,2}\s+\d{2}:\d{2}:\d{2}/);
    if (sys) return sys[0];
    return '';
  }

  function parseLogText(rawText) {
    const lines = String(rawText || '').replace(/\r\n?/g, '\n').split('\n');
    const entries = [];
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i];
      if (!raw && i === lines.length - 1) continue;
      let jsonObj = null;
      const trimmed = raw.trim();
      if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
        try { jsonObj = JSON.parse(trimmed); } catch (_) {}
      }
      const level = detectLevel(raw, jsonObj);
      const ts = detectTimestamp(raw, jsonObj);
      const msg = jsonObj && (jsonObj.msg || jsonObj.message || jsonObj.error) ? String(jsonObj.msg || jsonObj.message || jsonObj.error) : raw;
      entries.push({ lineNo: i + 1, level, ts, msg, raw, jsonObj });
    }
    return entries;
  }

  const SAMPLE_LOG = `2026-12-11T10:14:01.102Z INFO Server booted on port 8080 (worker=4, env=prod)
2026-12-11T10:14:02.410Z DEBUG Loaded configuration from /etc/hivly/app.conf
2026-12-11T10:14:09.844Z WARN Cache miss spike detected on upstream=kv-edge (hit_rate=61.2%)
2026-12-11T10:14:15.203Z ERROR Failed to connect to upstream replica 192.0.2.1:5432 (ETIMEDOUT after 3000ms)
{"timestamp":"2026-12-11T10:14:16.004Z","level":"error","service":"worker","status":502,"msg":"Upstream gateway timeout on POST /api/export","durationMs":3012}
{"timestamp":"2026-12-11T10:14:18.510Z","level":"info","service":"auth","status":200,"msg":"Session token refreshed","durationMs":14}
Dec 11 10:14:21 web-01 nginx: 192.0.2.1 - - [11/Dec/2026:10:14:21 +0000] "GET /sitemap.xml HTTP/2.0" 200 18432
Dec 11 10:14:23 web-01 nginx: 192.0.2.1 - - [11/Dec/2026:10:14:23 +0000] "GET /missing-route HTTP/2.0" 404 512
2026-12-11T10:14:25.991Z INFO Background compaction finished in 412ms`;

  function initLogViewer() {
    if (!location.pathname.toLowerCase().includes('log-viewer')) return;
    const island = document.querySelector('astro-island') || document.querySelector('section[aria-label]') || document.querySelector('main');
    if (!island || island.dataset.logViewerMounted === '1') return;
    island.dataset.logViewerMounted = '1';

    island.innerHTML = `
      <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm overflow-hidden text-left">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] bg-[var(--bg)] px-4 py-3">
          <div class="flex flex-wrap items-center gap-2">
            <label class="cursor-pointer rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90">
              Open .log / .txt / .jsonl
              <input id="lv-file" type="file" accept=".log,.txt,.out,.err,.jsonl,.json,.csv" class="hidden" />
            </label>
            <button id="lv-paste-btn" type="button" class="rounded-lg border border-[var(--rule)] px-3 py-2 text-xs font-semibold hover:bg-[var(--card)]">Paste Logs</button>
            <button id="lv-sample-btn" type="button" class="rounded-lg border border-[var(--rule)] px-3 py-2 text-xs font-semibold hover:bg-[var(--card)]">Load Sample Log</button>
          </div>
          <div id="lv-export-bar" class="hidden flex flex-wrap items-center gap-2">
            <button id="lv-dl-log" type="button" class="rounded-lg border border-[var(--rule)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--card)]">Download Filtered .log</button>
            <button id="lv-dl-csv" type="button" class="rounded-lg border border-[var(--rule)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--card)]">.csv</button>
            <button id="lv-dl-json" type="button" class="rounded-lg border border-[var(--rule)] px-2.5 py-1.5 text-xs font-semibold hover:bg-[var(--card)]">.json</button>
          </div>
        </div>

        <div id="lv-paste-panel" class="hidden border-b border-[var(--rule)] bg-[var(--bg)]/60 p-4 space-y-3">
          <textarea id="lv-paste-ta" rows="6" placeholder="Paste raw server logs, stack traces, Nginx/Apache logs, or JSONL lines..." class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs outline-none focus:border-[var(--accent)]"></textarea>
          <div class="flex justify-end">
            <button id="lv-paste-apply" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-bold text-[var(--accent-ink)]">Parse Pasted Logs</button>
          </div>
        </div>

        <div id="lv-dropzone" class="p-10 text-center border-b border-[var(--rule)] border-dashed m-4 rounded-xl">
          <p class="text-base font-bold">Drop any .log, .txt, .out, .err, or .jsonl file here</p>
          <p class="mt-1 text-xs text-[var(--muted)]">Detects ERROR / WARN / INFO / DEBUG levels, timestamps, HTTP statuses, and JSON log objects 100% locally.</p>
        </div>

        <div id="lv-workspace" class="hidden">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] px-4 py-2.5 bg-[var(--bg)]/40">
            <div id="lv-levels" class="flex flex-wrap items-center gap-1.5"></div>
            <div class="flex flex-wrap items-center gap-2">
              <input id="lv-search" type="search" placeholder="Search logs or /regex/..." class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 text-xs outline-none focus:border-[var(--accent)] min-w-[200px]" />
              <label class="inline-flex items-center gap-1 text-xs text-[var(--muted)] cursor-pointer">
                <input id="lv-regex-cb" type="checkbox" class="rounded" /> Regex
              </label>
            </div>
          </div>

          <div id="lv-stats" class="border-b border-[var(--rule)] px-4 py-2 text-xs font-mono text-[var(--muted)] flex flex-wrap justify-between gap-2 bg-[var(--card)]"></div>

          <div class="overflow-auto max-h-[560px]">
            <table id="lv-table" class="w-full border-collapse text-xs font-mono"></table>
          </div>

          <div id="lv-detail" class="hidden border-t border-[var(--rule)] bg-[var(--bg)] p-4 text-xs space-y-2"></div>

          <div id="lv-pager" class="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] bg-[var(--bg)]/60 px-4 py-2.5 text-xs">
            <span id="lv-page-info" class="font-mono text-[var(--muted)]">0 lines</span>
            <div class="flex flex-wrap items-center gap-2">
              <label class="inline-flex items-center gap-1.5 text-[var(--muted)]">
                Lines/page:
                <select id="lv-psize" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2 py-1 text-xs font-semibold text-[var(--ink)]">
                  <option value="100" selected>100</option>
                  <option value="250">250</option>
                  <option value="500">500</option>
                  <option value="all">All</option>
                </select>
              </label>
              <button id="lv-prev" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 font-semibold hover:bg-[var(--card)] disabled:opacity-40">‹ Prev</button>
              <span id="lv-pnum" class="font-mono font-semibold">1 / 1</span>
              <button id="lv-next" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 font-semibold hover:bg-[var(--card)] disabled:opacity-40">Next ›</button>
            </div>
          </div>
        </div>
      </div>
    `;

    const fileInp = island.querySelector('#lv-file');
    const dropZone = island.querySelector('#lv-dropzone');
    const pastePanel = island.querySelector('#lv-paste-panel');
    const pasteTa = island.querySelector('#lv-paste-ta');
    const workspace = island.querySelector('#lv-workspace');
    const exportBar = island.querySelector('#lv-export-bar');
    const levelsEl = island.querySelector('#lv-levels');
    const statsEl = island.querySelector('#lv-stats');
    const tableEl = island.querySelector('#lv-table');
    const detailEl = island.querySelector('#lv-detail');
    const searchInp = island.querySelector('#lv-search');
    const regexCb = island.querySelector('#lv-regex-cb');
    const pageInfo = island.querySelector('#lv-page-info');
    const pnumEl = island.querySelector('#lv-pnum');
    const psizeSel = island.querySelector('#lv-psize');
    const prevBtn = island.querySelector('#lv-prev');
    const nextBtn = island.querySelector('#lv-next');

    const state = {
      filename: 'logfile',
      entries: [],
      level: 'ALL',
      query: '',
      useRegex: false,
      page: 1,
      pageSize: 100
    };

    const badgeStyle = (lvl) => {
      if (lvl === 'ERROR') return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
      if (lvl === 'WARN') return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      if (lvl === 'INFO') return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
      if (lvl === 'DEBUG') return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
      return 'bg-white/5 text-[var(--muted)] border-[var(--rule)]';
    };

    const getFiltered = () => {
      let rows = state.entries;
      if (state.level !== 'ALL') rows = rows.filter(e => e.level === state.level);
      const q = state.query.trim();
      if (q) {
        if (state.useRegex) {
          try {
            const re = new RegExp(q, 'i');
            rows = rows.filter(e => re.test(e.raw));
          } catch (_) {}
        } else {
          const ql = q.toLowerCase();
          rows = rows.filter(e => e.raw.toLowerCase().includes(ql));
        }
      }
      return rows;
    };

    const renderLevels = () => {
      const counts = { ALL: state.entries.length, ERROR: 0, WARN: 0, INFO: 0, DEBUG: 0, OTHER: 0 };
      state.entries.forEach(e => { counts[e.level] = (counts[e.level] || 0) + 1; });
      const tabs = ['ALL', 'ERROR', 'WARN', 'INFO', 'DEBUG', 'OTHER'].filter(k => k === 'ALL' || counts[k] > 0);
      levelsEl.innerHTML = tabs.map(k => `
        <button type="button" data-lvl="${k}" class="lv-lvl-btn px-2.5 py-1 rounded-lg text-xs font-semibold border ${state.level === k ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]' : 'border-[var(--rule)] bg-[var(--bg)] hover:bg-[var(--card)]'}">${k} (${counts[k]})</button>
      `).join('');
      levelsEl.querySelectorAll('.lv-lvl-btn').forEach(b => {
        b.onclick = () => { state.level = b.dataset.lvl; state.page = 1; renderLevels(); renderRows(); };
      });
    };

    const renderRows = () => {
      const filtered = getFiltered();
      const total = filtered.length;
      const showAll = state.pageSize === 'all';
      const per = showAll ? Math.max(1, total) : Math.max(1, Number(state.pageSize) || 100);
      const totalPg = Math.max(1, Math.ceil(total / per));
      if (state.page > totalPg) state.page = totalPg;
      if (state.page < 1) state.page = 1;
      const start = showAll ? 0 : (state.page - 1) * per;
      const end = showAll ? total : Math.min(total, start + per);
      const visible = filtered.slice(start, end);

      statsEl.innerHTML = `<span>File: <b>${escapeHtml(state.filename)}</b> · ${state.entries.length.toLocaleString()} total lines</span><span>Matching filter: <b>${total.toLocaleString()}</b></span>`;

      let html = `<thead class="sticky top-0 bg-[var(--bg)] border-b border-[var(--rule)] text-[var(--muted)]"><tr><th class="px-2.5 py-2 text-left border-r border-[var(--rule)] w-12">Line</th><th class="px-2.5 py-2 text-left border-r border-[var(--rule)] w-20">Level</th><th class="px-2.5 py-2 text-left border-r border-[var(--rule)] w-44">Timestamp</th><th class="px-3 py-2 text-left">Message</th></tr></thead><tbody>`;
      visible.forEach((e, idx) => {
        html += `<tr data-vidx="${start + idx}" class="lv-row cursor-pointer border-b border-[var(--rule)] hover:bg-[var(--bg)]/60">
          <td class="px-2.5 py-1.5 text-[var(--muted)] border-r border-[var(--rule)]">${e.lineNo}</td>
          <td class="px-2.5 py-1.5 border-r border-[var(--rule)]"><span class="inline-block rounded border px-1.5 py-0.5 text-[10px] font-bold ${badgeStyle(e.level)}">${e.level}</span></td>
          <td class="px-2.5 py-1.5 text-[var(--muted)] border-r border-[var(--rule)] whitespace-nowrap">${escapeHtml(e.ts || '—')}</td>
          <td class="px-3 py-1.5 text-[var(--ink)] break-all">${escapeHtml(e.msg)}</td>
        </tr>`;
      });
      html += `</tbody>`;
      tableEl.innerHTML = html;

      pageInfo.textContent = total === 0 ? '0 lines' : `Showing ${start + 1}–${end} of ${total.toLocaleString()} lines`;
      pnumEl.textContent = showAll ? 'All' : `${state.page} / ${totalPg}`;
      prevBtn.disabled = showAll || state.page <= 1;
      nextBtn.disabled = showAll || state.page >= totalPg;

      tableEl.querySelectorAll('.lv-row').forEach(tr => {
        tr.onclick = () => {
          const item = filtered[parseInt(tr.dataset.vidx, 10)];
          if (!item) return;
          detailEl.classList.remove('hidden');
          const pretty = item.jsonObj ? JSON.stringify(item.jsonObj, null, 2) : item.raw;
          detailEl.innerHTML = `
            <div class="flex items-center justify-between">
              <span class="font-bold text-[var(--ink)]">Line ${item.lineNo} (${item.level})</span>
              <button id="lv-detail-close" type="button" class="text-[var(--muted)] hover:text-[var(--ink)]">Close ✕</button>
            </div>
            <pre class="overflow-x-auto rounded-lg border border-[var(--rule)] bg-[var(--card)] p-3 font-mono text-xs whitespace-pre-wrap">${escapeHtml(pretty)}</pre>
          `;
          detailEl.querySelector('#lv-detail-close').onclick = () => detailEl.classList.add('hidden');
        };
      });
    };

    const loadLog = (rawText, name) => {
      state.filename = name || 'logfile';
      state.entries = parseLogText(rawText);
      state.level = 'ALL';
      state.query = '';
      state.page = 1;
      searchInp.value = '';
      detailEl.classList.add('hidden');
      dropZone.classList.add('hidden');
      pastePanel.classList.add('hidden');
      workspace.classList.remove('hidden');
      exportBar.classList.remove('hidden');
      renderLevels();
      renderRows();
    };

    fileInp.onchange = async () => {
      const f = fileInp.files && fileInp.files[0];
      if (!f) return;
      loadLog(await f.text(), f.name);
    };
    dropZone.ondragover = (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent)'; };
    dropZone.ondragleave = () => { dropZone.style.borderColor = ''; };
    dropZone.ondrop = async (e) => {
      e.preventDefault();
      dropZone.style.borderColor = '';
      const f = e.dataTransfer?.files?.[0];
      if (f) loadLog(await f.text(), f.name);
    };

    island.querySelector('#lv-paste-btn').onclick = () => pastePanel.classList.toggle('hidden');
    island.querySelector('#lv-paste-apply').onclick = () => loadLog(pasteTa.value, 'pasted.log');
    island.querySelector('#lv-sample-btn').onclick = () => loadLog(SAMPLE_LOG, 'sample-server.log');
    searchInp.oninput = () => { state.query = searchInp.value; state.page = 1; renderRows(); };
    regexCb.onchange = () => { state.useRegex = regexCb.checked; state.page = 1; renderRows(); };
    psizeSel.onchange = () => { state.pageSize = psizeSel.value === 'all' ? 'all' : parseInt(psizeSel.value, 10); state.page = 1; renderRows(); };
    prevBtn.onclick = () => { if (state.page > 1) { state.page--; renderRows(); } };
    nextBtn.onclick = () => { state.page++; renderRows(); };

    island.querySelector('#lv-dl-log').onclick = () => {
      const txt = getFiltered().map(e => e.raw).join('\n');
      downloadBlob(new Blob([txt], { type: 'text/plain;charset=utf-8' }), `${state.filename}-filtered.log`);
    };
    island.querySelector('#lv-dl-csv').onclick = () => {
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const csv = ['Line,Level,Timestamp,Message', ...getFiltered().map(e => [e.lineNo, e.level, e.ts, e.msg].map(esc).join(','))].join('\n');
      downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${state.filename}-filtered.csv`);
    };
    island.querySelector('#lv-dl-json').onclick = () => {
      const data = getFiltered().map(e => e.jsonObj || { line: e.lineNo, level: e.level, timestamp: e.ts, message: e.msg });
      downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `${state.filename}-filtered.json`);
    };
  }

  if (core && typeof core.registerSuite === 'function') core.registerSuite('log-viewer', initLogViewer);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initLogViewer);
  else initLogViewer();
})(window.__hivlyCore);
