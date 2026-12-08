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

  function setupMermaidEditor() {
    return runSuite('setupMermaidEditor');
  }

  function setupDevSuite(ctx) {
    const isDev = ctx.category === 'dev' || ctx.path.includes('/dev/') || ctx.host.startsWith('dev.');
    if (!isDev) return;

    // Mermaid Live Editor (/dev/mermaid-editor/)
    if (ctx.path.includes('mermaid-editor')) {
      setupMermaidEditor();
      return;
    }

    // 6. Regex Tester
    if (ctx.path.includes('regex-tester')) {
      const island = document.querySelector('astro-island') || document;
      const patInput = island.querySelector('input[placeholder="pattern"], input:not([type="checkbox"])');
      const flagBoxes = island.querySelectorAll('input[type="checkbox"]');
      const textareas = island.querySelectorAll('textarea');
      const testArea = textareas[0];
      const matchCounter = island.querySelector('p.text-sm.text-\\[var\\(--muted\\)\\], p:has(mark), .text-sm:not(label)');
      const copyBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Copy'));
      const prePreview = island.querySelector('pre');

      function testRegex() {
        if (!patInput) return;
        const patStr = patInput.value || '';
        const flags = ['g', 'i', 'm', 's', 'u', 'y'].filter((f, idx) => flagBoxes[idx] ? flagBoxes[idx].checked : (idx === 0)).join('');
        const text = testArea ? testArea.value : (prePreview ? prePreview.textContent : '');

        if (!patStr || !text) {
          if (matchCounter) matchCounter.textContent = '0 matches';
          return;
        }

        try {
          const re = new RegExp(patStr, flags);
          const matches = [...text.matchAll(re)];
          if (matchCounter) matchCounter.textContent = `${matches.length} match${matches.length === 1 ? '' : 'es'}`;

          if (prePreview && matches.length > 0) {
            let highlighted = '';
            let lastIdx = 0;
            matches.forEach(m => {
              const start = m.index;
              const end = start + m[0].length;
              highlighted += escapeHtml(text.slice(lastIdx, start));
              highlighted += `<mark class="rounded bg-emerald-500/30 text-[var(--ink)] font-bold">${escapeHtml(m[0])}</mark>`;
              lastIdx = end;
            });
            highlighted += escapeHtml(text.slice(lastIdx));
            prePreview.innerHTML = highlighted;
          }

          if (copyBtn) {
            copyBtn.onclick = () => {
              const matchedTexts = matches.map(m => m[0]).join('\n');
              copyText(matchedTexts, copyBtn);
            };
          }
        } catch (e) {
          if (matchCounter) matchCounter.textContent = 'Invalid regex: ' + e.message;
        }
      }

      function escapeHtml(str) {
        return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      }

      if (patInput) patInput.addEventListener('input', testRegex);
      flagBoxes.forEach(b => b.addEventListener('change', testRegex));
      if (testArea) testArea.addEventListener('input', testRegex);
      testRegex();
      return;
    }

    // 7. JWT Decoder
    if (ctx.path.includes('jwt-decoder')) {
      const island = document.querySelector('astro-island') || document;
      const jwtArea = island.querySelector('textarea');
      const pres = island.querySelectorAll('pre, .font-mono');
      const copyBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Copy'));

      function decodeJwt() {
        if (!jwtArea) return;
        const token = jwtArea.value.trim();
        if (!token) return;
        const parts = token.split('.');
        if (parts.length >= 2) {
          try {
            const b64H = parts[0].replace(/-/g, '+').replace(/_/g, '/');
            const b64P = parts[1].replace(/-/g, '+').replace(/_/g, '/');
            const header = JSON.parse(decodeURIComponent(escape(atob(b64H))));
            const payload = JSON.parse(decodeURIComponent(escape(atob(b64P))));

            if (pres.length >= 2) {
              pres[0].textContent = JSON.stringify(header, null, 2);
              pres[1].textContent = JSON.stringify(payload, null, 2);
            }
          } catch (e) {}
        }
      }

      if (jwtArea) jwtArea.addEventListener('input', decodeJwt);
      if (copyBtn && jwtArea) copyBtn.addEventListener('click', () => copyText(jwtArea.value, copyBtn));
      decodeJwt();
      return;
    }

    // 8. IP Subnet Calculator
    if (ctx.path.includes('ip-subnet')) {
      const island = document.querySelector('astro-island') || document;
      const input = island.querySelector('input');
      const dds = island.querySelectorAll('dd, .font-mono');

      function calcSubnet() {
        if (!input) return;
        const val = (input.value || '192.0.2.1/24').trim();
        const parts = val.split('/');
        const ipStr = parts[0];
        const cidr = parseInt(parts[1] || '24', 10);
        if (isNaN(cidr) || cidr < 0 || cidr > 32) return;

        const ipParts = ipStr.split('.').map(Number);
        if (ipParts.length !== 4 || ipParts.some(p => isNaN(p) || p < 0 || p > 255)) return;

        const ipNum = (ipParts[0] << 24) | (ipParts[1] << 16) | (ipParts[2] << 8) | ipParts[3];
        const maskNum = cidr === 0 ? 0 : (~0 << (32 - cidr));
        const netNum = ipNum & maskNum;
        const broadNum = netNum | (~maskNum);

        function numToIp(n) {
          return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
        }

        const netIp = numToIp(netNum);
        const broadIp = numToIp(broadNum);
        const maskIp = numToIp(maskNum);
        const firstUsable = cidr >= 31 ? netIp : numToIp(netNum + 1);
        const lastUsable = cidr >= 31 ? broadIp : numToIp(broadNum - 1);
        const totalHosts = Math.pow(2, 32 - cidr);
        const usableHosts = cidr >= 31 ? totalHosts : Math.max(0, totalHosts - 2);

        if (dds.length >= 6) {
          dds[0].textContent = netIp;
          dds[1].textContent = broadIp;
          dds[2].textContent = maskIp;
          dds[3].textContent = `${firstUsable} – ${lastUsable}`;
          dds[4].textContent = usableHosts.toLocaleString();
          dds[5].textContent = totalHosts.toLocaleString();
        }
      }
      if (input) input.addEventListener('input', calcSubnet);
      calcSubnet();
      return;
    }


    // 2. JSON Formatter
    if (ctx.path.includes('json-formatter')) {
      const textareas = document.querySelectorAll('textarea');
      const input = textareas[0];
      const output = textareas.length > 1 ? textareas[1] : null;
      const indentSel = document.querySelector('astro-island select');
      const formatBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Format');
      const minifyBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Minify');
      const clearBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Clear');
      const copyBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Copy');
      const dlBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Download');
      const statusSpan = Array.from(document.querySelectorAll('astro-island span')).find(s => /valid json|paste json/i.test(s.textContent || ''));

      if (input && !input.value.trim()) {
        input.value = '{\n  "app": "Hivly",\n  "tools": 866,\n  "private": true,\n  "features": ["Offline-ready", "Zero tracking", "Instant"]\n}';
      }
      if (output) output.readOnly = true;

      const getIndent = () => {
        const v = indentSel?.value || '2';
        if (v === 'tab' || /tab/i.test(v)) return '\t';
        return parseInt(v, 10) || 2;
      };

      function formatJson(indent) {
        if (!input || !output) return;
        const raw = input.value;
        if (!raw.trim()) {
          output.value = '';
          if (statusSpan) statusSpan.textContent = 'Paste JSON on the left to validate & format';
          return;
        }
        try {
          const parsed = JSON.parse(raw);
          const formatted = JSON.stringify(parsed, null, indent);
          output.value = formatted;
          if (statusSpan) statusSpan.textContent = `Valid JSON · ${new Blob([raw]).size} B in · ${new Blob([formatted]).size} B formatted`;
        } catch (e) {
          output.value = 'Invalid JSON: ' + e.message;
          if (statusSpan) statusSpan.textContent = 'Invalid JSON · ' + e.message;
        }
      }

      if (formatBtn) formatBtn.addEventListener('click', () => formatJson(getIndent()));
      if (minifyBtn) minifyBtn.addEventListener('click', () => formatJson(0));
      if (indentSel) indentSel.addEventListener('change', () => formatJson(getIndent()));
      if (clearBtn && input) clearBtn.addEventListener('click', () => { input.value = ''; formatJson(getIndent()); });
      if (input) input.addEventListener('input', () => formatJson(getIndent()));
      if (copyBtn && output) copyBtn.addEventListener('click', () => copyText(output.value, copyBtn));
      if (dlBtn && output) dlBtn.addEventListener('click', () => downloadFile(output.value, 'data.json', 'application/json'));
      formatJson(getIndent());
      return;
    }

    // 2.5 Base64 Encode / Decode (/dev/base64-encode-decode/)
    if (ctx.path.includes('base64-encode-decode')) {
      const island = document.querySelector('astro-island') || document;
      const textareas = island.querySelectorAll('textarea');
      const leftTa = textareas[0];
      const rightTa = textareas[1];
      const modeBtns = Array.from(island.querySelectorAll('button[aria-pressed]'));
      const urlSafeCb = island.querySelector('input[type="checkbox"]');
      const fileInp = island.querySelector('input[type="file"]');
      const fileBtn = Array.from(island.querySelectorAll('button')).find(b => /file/i.test(b.textContent || ''));
      const copyBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Copy');
      const dlBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Download');
      let mode = 'encode';

      const utf8ToB64 = (str, urlSafe) => {
        const bytes = new TextEncoder().encode(str);
        let bin = '';
        bytes.forEach(b => { bin += String.fromCharCode(b); });
        let b64 = btoa(bin);
        if (urlSafe) b64 = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        return b64;
      };
      const b64ToUtf8 = (b64Str) => {
        let norm = b64Str.trim().replace(/-/g, '+').replace(/_/g, '/');
        while (norm.length % 4) norm += '=';
        const bin = atob(norm);
        const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
        return new TextDecoder().decode(bytes);
      };

      if (leftTa && !leftTa.value) leftTa.value = 'Hello from Hivly! Private in-browser Base64.';
      if (rightTa) rightTa.readOnly = true;

      const syncModeUI = () => {
        modeBtns.forEach(b => {
          const isEnc = /encode/i.test(b.textContent || '');
          const active = (mode === 'encode' && isEnc) || (mode === 'decode' && !isEnc);
          b.setAttribute('aria-pressed', String(active));
          b.className = active
            ? 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]'
            : 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
        });
      };

      const runB64 = () => {
        if (!leftTa || !rightTa) return;
        const src = leftTa.value;
        if (!src) { rightTa.value = ''; return; }
        if (mode === 'encode') {
          rightTa.value = utf8ToB64(src, !!urlSafeCb?.checked);
        } else {
          try {
            rightTa.value = b64ToUtf8(src);
          } catch {
            rightTa.value = 'Invalid Base64 input — check characters or switch to Encode mode.';
          }
        }
      };

      modeBtns.forEach(b => {
        b.onclick = () => {
          const next = /decode/i.test(b.textContent || '') ? 'decode' : 'encode';
          if (next !== mode && leftTa && rightTa && rightTa.value && !rightTa.value.startsWith('Invalid')) {
            leftTa.value = rightTa.value;
          }
          mode = next;
          syncModeUI();
          runB64();
        };
      });
      if (leftTa) leftTa.addEventListener('input', runB64);
      if (urlSafeCb) urlSafeCb.addEventListener('change', runB64);
      if (fileBtn && fileInp) {
        fileBtn.onclick = () => fileInp.click();
        fileInp.onchange = () => {
          const f = fileInp.files?.[0];
          if (!f) return;
          const r = new FileReader();
          r.onload = () => {
            const dataUrl = String(r.result || '');
            const b64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
            mode = 'encode';
            syncModeUI();
            if (leftTa) { const mb = f.size / (1024 * 1024); leftTa.value = `[File: ${f.name} (${mb >= 0.1 ? mb.toFixed(2) + ' MB' : (f.size / 1024).toFixed(1) + ' KB'})]`; }
            if (rightTa) rightTa.value = urlSafeCb?.checked ? b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : b64;
          };
          r.readAsDataURL(f);
        };
      }
      if (copyBtn && rightTa) copyBtn.onclick = () => copyText(rightTa.value, copyBtn);
      if (dlBtn && rightTa) dlBtn.onclick = () => downloadFile(rightTa.value, mode === 'encode' ? 'encoded.b64.txt' : 'decoded.txt', 'text/plain');
      syncModeUI();
      runB64();
      return;
    }

    // 3. URL Encode / Decode
    if (ctx.path.includes('url-encode-decode')) {
      const textareas = document.querySelectorAll('textarea');
      const input = textareas[0];
      const output = textareas.length > 1 ? textareas[1] : null;
      const encodeBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Encode');
      const decodeBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Decode');
      const copyBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Copy');
      let urlMode = 'encode';

      if (input && !input.value) input.value = 'https://hivly.live/tools?q=fast & private=100%';
      if (output) output.readOnly = true;
      const runUrl = () => {
        if (!input || !output) return;
        if (urlMode === 'encode') output.value = encodeURIComponent(input.value);
        else {
          try { output.value = decodeURIComponent(input.value); }
          catch { output.value = 'Invalid encoded URL string'; }
        }
      };

      if (encodeBtn) encodeBtn.addEventListener('click', () => { urlMode = 'encode'; runUrl(); });
      if (decodeBtn) decodeBtn.addEventListener('click', () => { urlMode = 'decode'; runUrl(); });
      if (input) input.addEventListener('input', runUrl);
      if (copyBtn && output) copyBtn.addEventListener('click', () => copyText(output.value, copyBtn));
      runUrl();
      return;
    }

    // 4. UUID Generator
    if (ctx.path.includes('uuid-generator')) {
      const countInput = document.querySelector('input[type="number"]');
      const regenBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Regenerate') || (b.textContent || '').includes('Generate'));
      const copyBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Copy'));
      const outputContainer = document.querySelector('astro-island .space-y-2, astro-island [class*="space-y"]');

      function generateUUIDs() {
        const count = countInput ? Math.max(1, Math.min(100, parseInt(countInput.value, 10) || 1)) : 5;
        const uuids = [];
        for (let i = 0; i < count; i++) {
          uuids.push(typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
            const r = Math.random() * 16 | 0;
            return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
          }));
        }

        if (outputContainer) {
          outputContainer.innerHTML = uuids.map(u => `
            <div class="flex items-center justify-between gap-3 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-2">
              <span class="font-mono text-sm">${u}</span>
              <button type="button" class="text-xs font-semibold text-[var(--accent-deep)] hover:underline" onclick="navigator.clipboard.writeText('${u}')">Copy</button>
            </div>
          `).join('');
        }
      }

      if (regenBtn) regenBtn.addEventListener('click', generateUUIDs);
      if (countInput) countInput.addEventListener('input', generateUUIDs);
      if (copyBtn && outputContainer) {
        copyBtn.addEventListener('click', () => {
          const allText = Array.from(outputContainer.querySelectorAll('span.font-mono')).map(s => s.textContent).join('\n');
          copyText(allText, copyBtn);
        });
      }
      generateUUIDs();
      return;
    }

    // 5. Hash Generator
    if (ctx.path.includes('hash-generator')) {
      const input = document.querySelector('textarea, input[type="text"]');
      const rows = document.querySelectorAll('astro-island [class*="border"]');

      async function updateHashes() {
        const text = input ? input.value : '';
        const enc = new TextEncoder().encode(text);

        async function getDigest(algo) {
          try {
            const buf = await crypto.subtle.digest(algo, enc);
            return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
          } catch {
            return '';
          }
        }

        const sha256 = await getDigest('SHA-256');
        const sha1 = await getDigest('SHA-1');
        const sha512 = await getDigest('SHA-512');

        const codeEls = document.querySelectorAll('astro-island code, astro-island [class*="font-mono"]');
        if (codeEls.length >= 3) {
          codeEls[0].textContent = sha256;
          codeEls[1].textContent = sha1;
          codeEls[2].textContent = sha512;
        }
      }

      if (input) input.addEventListener('input', updateHashes);
      updateHashes();
      return;
    }
  }

  // ------------------------------------------
  // 13. COLOR SUITE
  // ------------------------------------------
  // 13. COLOR SUITE (15 Tools)
  // ------------------------------------------
  function setupPhase4CDevSuite(ctx) {
    const isDev = ctx.category === 'dev' || ctx.path.includes('/dev/') || ctx.host.startsWith('dev.');
    if (!isDev || document.getElementById('tool-interactive-area')) return;
    const path = ctx.path;
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;

    function setDevResult(title, primaryCode, rows = [], extraHtml = '') {
      // Also populate any readonly output textarea/pre/code already in the island
      const outCode = island.querySelector('pre code, output');
      if (outCode && primaryCode) outCode.textContent = primaryCode;
      let panel = island.querySelector('#hivly-dev-live');
      if (!panel) {
        panel = document.createElement('div');
        panel.id = 'hivly-dev-live';
        panel.className = 'mt-4 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-3';
        (island.firstElementChild || island).appendChild(panel);
      }
      panel.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">${escapeHtml(title)}</span>
          ${primaryCode ? `<button id="hivly-dev-copy" type="button" class="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-bold text-[var(--accent-ink)]">Copy Output</button>` : ''}
        </div>
        ${primaryCode ? `<pre class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5 font-mono text-xs text-[var(--ink)] overflow-x-auto whitespace-pre-wrap break-all">${escapeHtml(primaryCode)}</pre>` : ''}
        ${rows.length ? `<dl class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">${rows.map(([k, v]) => `<div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)] font-semibold">${escapeHtml(k)}</dt><dd class="mt-1 font-mono font-bold text-[var(--ink)] break-all">${escapeHtml(String(v))}</dd></div>`).join('')}</dl>` : ''}
        ${extraHtml}`;
      const cb = panel.querySelector('#hivly-dev-copy');
      if (cb) cb.onclick = () => copyText(primaryCode, cb);
    }

    function wireDevPressed(fn) {
      island.querySelectorAll('button[aria-pressed]').forEach(btn => {
        if (btn.dataset.devPressed) return;
        btn.dataset.devPressed = '1';
        btn.addEventListener('click', () => {
          const p = btn.parentElement;
          if (p) p.querySelectorAll('button[aria-pressed]').forEach(s => {
            const on = s === btn;
            s.setAttribute('aria-pressed', on ? 'true' : 'false');
            s.classList.toggle('bg-[var(--accent)]', on);
            s.classList.toggle('text-[var(--accent-ink)]', on);
          });
          fn();
        });
      });
    }
    const pressedVal = (idx = 0) => {
      const groups = [];
      island.querySelectorAll('button[aria-pressed]').forEach(b => { if (b.parentElement && !groups.includes(b.parentElement)) groups.push(b.parentElement); });
      return groups[idx]?.querySelector('button[aria-pressed="true"]')?.textContent?.trim() || '';
    };

    // IPv4 & IPv6 BigInt Helpers
    const ipv4ToInt = (ip) => {
      const p = String(ip || '').trim().split('.').map(Number);
      if (p.length !== 4 || p.some(x => isNaN(x) || x < 0 || x > 255)) return null;
      return (((p[0] << 24) >>> 0) + ((p[1] << 16) >>> 0) + ((p[2] << 8) >>> 0) + (p[3] >>> 0)) >>> 0;
    };
    const intToIpv4 = (n) => `${(n >>> 24) & 255}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`;
    const expandIpv6 = (raw) => {
      let s = String(raw || '').trim().toLowerCase().split('%')[0];
      if (!s) return null;
      const v4m = s.match(/:(\d+\.\d+\.\d+\.\d+)$/);
      if (v4m) {
        const n = ipv4ToInt(v4m[1]);
        if (n !== null) s = s.slice(0, -v4m[1].length) + ((n >>> 16).toString(16)) + ':' + ((n & 0xffff).toString(16));
      }
      if (s.includes('::')) {
        const [left, right] = s.split('::');
        const lParts = left ? left.split(':') : [];
        const rParts = right ? right.split(':') : [];
        const fill = Math.max(0, 8 - lParts.length - rParts.length);
        const full = [...lParts, ...Array(fill).fill('0000'), ...rParts];
        if (full.length !== 8) return null;
        return full.map(g => g.padStart(4, '0')).join(':');
      }
      const parts = s.split(':');
      if (parts.length !== 8) return null;
      return parts.map(g => g.padStart(4, '0')).join(':');
    };
    const compressIpv6 = (expanded) => {
      if (!expanded) return '';
      const groups = expanded.split(':').map(g => g.replace(/^0+/, '') || '0');
      let bestStart = -1, bestLen = 0, curStart = -1, curLen = 0;
      groups.forEach((g, i) => {
        if (g === '0') { if (curStart === -1) { curStart = i; curLen = 1; } else curLen++; if (curLen > bestLen && curLen >= 2) { bestLen = curLen; bestStart = curStart; } }
        else { curStart = -1; curLen = 0; }
      });
      if (bestStart !== -1) {
        const before = groups.slice(0, bestStart).join(':');
        const after = groups.slice(bestStart + bestLen).join(':');
        return `${before}::${after}`;
      }
      return groups.join(':');
    };
    const ipv6ToBigInt = (s) => {
      const exp = expandIpv6(s);
      if (!exp) return null;
      return BigInt('0x' + exp.replace(/:/g, ''));
    };
    const bigIntToIpv6 = (bi) => {
      const hex = bi.toString(16).padStart(32, '0');
      return hex.match(/.{4}/g).join(':');
    };

    const inps = Array.from(island.querySelectorAll('input:not([readonly]), select, textarea:not([readonly])'));

    // 1. Networking / IPv4 / IPv6 / CIDR / MAC / RAID / Punycode
    if (path.includes('cidr-to-ip-range')) {
      const run = () => {
        const cidr = (inps[0]?.value || '192.168.0.0/22').trim();
        const [ipStr, maskStr] = cidr.split('/');
        const base = ipv4ToInt(ipStr);
        const prefix = Math.max(0, Math.min(32, parseInt(maskStr ?? '24', 10)));
        if (base === null) { setDevResult('Invalid IPv4 / CIDR Input', `Enter a valid IPv4 CIDR block (got "${cidr}")`); return; }
        const mask = prefix === 0 ? 0 : ((0xffffffff << (32 - prefix)) >>> 0);
        const net = (base & mask) >>> 0;
        const bcast = (net | (~mask >>> 0)) >>> 0;
        const count = Math.pow(2, 32 - prefix);
        setDevResult(`CIDR Block ${intToIpv4(net)}/${prefix}`, `${intToIpv4(net)} – ${intToIpv4(bcast)}`, [
          ['Network IP', intToIpv4(net)], ['Broadcast IP', intToIpv4(bcast)],
          ['Subnet Mask', intToIpv4(mask)], ['Total Addresses', count.toLocaleString()]
        ]);
      };
      inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('ip-to-binary')) {
      const run = () => {
        const raw = (inps[0]?.value || '192.168.0.1').trim();
        let n = ipv4ToInt(raw);
        if (n === null && /^[01. ]{32,35}$/.test(raw)) n = parseInt(raw.replace(/[^01]/g, ''), 2) >>> 0;
        if (n === null && /^\d+$/.test(raw)) n = (parseInt(raw, 10) >>> 0);
        if (n === null) { setDevResult('Invalid IPv4 Input', `Enter a valid dotted IPv4 address (got "${inps[0]?.value || ''}")`); return; }
        const dottedBin = [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].map(x => x.toString(2).padStart(8, '0')).join('.');
        setDevResult('IPv4 Binary & Hex Representations', dottedBin, [
          ['IPv4 Dotted', intToIpv4(n)], ['32-bit Unsigned Int', String(n)],
          ['Hexadecimal', '0x' + n.toString(16).padStart(8, '0').toUpperCase()], ['Raw 32-Bit', dottedBin.replace(/\./g, '')]
        ]);
      };
      inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('ipv4-to-ipv6')) {
      const run = () => {
        const n = ipv4ToInt(inps[0]?.value || '192.0.2.5');
        if (n === null) { setDevResult('Invalid IPv4 Input', `Enter a valid dotted IPv4 address (got "${inps[0]?.value || ''}")`); return; }
        const hi = ((n >>> 16) & 0xffff).toString(16).padStart(4, '0');
        const lo = (n & 0xffff).toString(16).padStart(4, '0');
        const mapped = `::ffff:${intToIpv4(n)}`;
        const full = `0000:0000:0000:0000:0000:ffff:${hi}:${lo}`;
        const sixToFour = `2002:${hi}:${lo}::`;
        setDevResult('IPv4-Mapped IPv6 Address', mapped, [
          ['Compressed Mapped', `::ffff:${hi}:${lo}`], ['Expanded Full', full], ['6to4 Prefix', sixToFour], ['IPv4 Source', intToIpv4(n)]
        ]);
      };
      inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('ipv6-to-ipv4')) {
      const run = () => {
        const exp = expandIpv6(inps[0]?.value || '::ffff:192.0.2.5');
        if (!exp) { setDevResult('Invalid IPv6 Input', `Enter a valid 128-bit IPv6 address (got "${inps[0]?.value || ''}")`); return; }
        const parts = exp.split(':');
        const n = ((parseInt(parts[6], 16) << 16) >>> 0) + parseInt(parts[7], 16);
        const v4 = intToIpv4(n);
        setDevResult('Extracted IPv4 Address', v4, [
          ['IPv4 Dotted', v4], ['Expanded IPv6', exp], ['Compressed IPv6', compressIpv6(exp)], ['Mapping Type', parts[5] === 'ffff' ? 'RFC 4291 Mapped' : 'Low-32-bit Extract']
        ]);
      };
      inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('ipv6-compress') || path.includes('ipv6-expand')) {
      const run = () => {
        const exp = expandIpv6(inps[0]?.value || '2001:0db8:0000:0000:0000:ff00:0042:8329');
        if (!exp) { setDevResult('Invalid IPv6 Input', `Enter a valid 128-bit IPv6 address (got "${inps[0]?.value || ''}")`); return; }
        const comp = compressIpv6(exp);
        const primary = path.includes('compress') ? comp : exp;
        setDevResult(path.includes('compress') ? 'Compressed IPv6 (RFC 5952)' : 'Expanded 128-bit IPv6', primary, [
          ['Compressed', comp], ['Full 8×16-bit', exp]
        ]);
      };
      inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('ipv6-cidr-to-range') || path.includes('ipv6-range-to-cidr')) {
      const run = () => {
        if (path.includes('cidr-to-range')) {
          const [addr, pStr] = (inps[0]?.value || '2001:db8::/48').trim().split('/');
          const bi = ipv6ToBigInt(addr);
          const pfx = Math.max(0, Math.min(128, parseInt(pStr ?? '64', 10)));
          if (bi === null) return;
          const hostBits = BigInt(128 - pfx);
          const mask = hostBits === 128n ? 0n : (((1n << 128n) - 1n) ^ ((1n << hostBits) - 1n));
          const start = bi & mask;
          const end = start | ((1n << hostBits) - 1n);
          setDevResult(`IPv6 Range (/${pfx})`, `${compressIpv6(bigIntToIpv6(start))} – ${compressIpv6(bigIntToIpv6(end))}`, [
            ['First Address', bigIntToIpv6(start)], ['Last Address', bigIntToIpv6(end)], ['Prefix Length', `/${pfx}`], ['/64 Subnets', pfx <= 64 ? (1n << BigInt(64 - pfx)).toString() : '1']
          ]);
        } else {
          const a = ipv6ToBigInt(inps[0]?.value || '2001:db8::');
          const b = ipv6ToBigInt(inps[1]?.value || '2001:db8::ffff:ffff');
          if (a === null || b === null) return;
          const x = a ^ b;
          let diffBits = 0; let t = x;
          while (t > 0n) { diffBits++; t >>= 1n; }
          const pfx = 128 - diffBits;
          const cidr = `${compressIpv6(bigIntToIpv6(a))}/${pfx}`;
          setDevResult('Covering IPv6 CIDR Prefix', cidr, [['CIDR Block', cidr], ['Prefix', `/${pfx}`]]);
        }
      };
      inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('local-ipv6-generator')) {
      const genUla = () => {
        const rnd = new Uint8Array(5);
        crypto.getRandomValues(rnd);
        const hex = Array.from(rnd).map(b => b.toString(16).padStart(2, '0')).join('');
        const g1 = 'fd' + hex.slice(0, 2), g2 = hex.slice(2, 6), g3 = hex.slice(6, 10);
        const prefix = `${g1}:${g2}:${g3}::/48`;
        const first64 = `${g1}:${g2}:${g3}:0001::/64`;
        setDevResult('RFC 4193 Unique Local IPv6 (ULA)', prefix, [
          ['/48 Global Prefix', prefix], ['First /64 Subnet', first64], ['Global ID (40-bit)', hex], ['Router Host Example', `${g1}:${g2}:${g3}:1::1`]
        ]);
      };
      island.querySelectorAll('button').forEach(b => { if (/regen|new|gen/i.test(b.textContent || '')) b.onclick = genUla; });
      genUla(); return;
    }

    if (path.includes('mac-address-generator') || path.includes('mac-address-lookup')) {
      const OUI = { '00:1A:2B': 'Ayecom Technology', 'B8:27:EB': 'Raspberry Pi Foundation', 'DC:A6:32': 'Raspberry Pi Trading', '00:50:56': 'VMware, Inc.', '3C:22:FB': 'Apple, Inc.', 'F0:18:98': 'Apple, Inc.', '00:15:5D': 'Microsoft Hyper-V', 'AC:DE:48': 'Private / Apple Local', '00:1B:44': 'SanDisk Corp', 'FC:EC:DA': 'Ubiquiti Inc.' };
      if (path.includes('lookup')) {
        const run = () => {
          const clean = (inps[0]?.value || 'B8:27:EB:1A:2B:3C').toUpperCase().replace(/[^0-9A-F]/g, '');
          const fmt = (clean.match(/.{1,2}/g) || []).slice(0, 6).join(':');
          const oui = fmt.slice(0, 8);
          const b0 = parseInt(clean.slice(0, 2) || '0', 16);
          const ula = (b0 & 2) ? 'Locally Administered (UAA=0)' : 'Universally Administered (IEEE OUI)';
          const cast = (b0 & 1) ? 'Multicast' : 'Unicast';
          setDevResult('IEEE MAC / OUI Inspection', OUI[oui] || `Registered IEEE Vendor (OUI ${oui})`, [
            ['Normalized MAC', fmt], ['OUI Prefix (24-bit)', oui], ['Administration', ula], ['Transmission', cast]
          ]);
        };
        inps.forEach(i => i.addEventListener('input', run)); run(); return;
      } else {
        const genMacs = () => {
          const count = Math.max(1, Math.min(50, parseInt(inps[0]?.value, 10) || 5));
          const sepVal = island.querySelector('select')?.value || ':';
          const sep = sepVal.includes('-') || sepVal === 'hyphen' ? '-' : (sepVal.includes('.') ? '.' : ':');
          const upper = island.querySelectorAll('input[type="checkbox"]')[1]?.checked !== false;
          const list = Array.from({ length: count }, () => {
            const b = new Uint8Array(6); crypto.getRandomValues(b);
            b[0] = (b[0] & 0xfe) | 0x02;
            const s = Array.from(b).map(x => x.toString(16).padStart(2, '0')).join(sep);
            return upper ? s.toUpperCase() : s.toLowerCase();
          }).join('\n');
          setDevResult(`Generated ${count} MAC Address${count > 1 ? 'es' : ''}`, list);
        };
        inps.forEach(el => { el.addEventListener('input', genMacs); el.addEventListener('change', genMacs); });
        island.querySelectorAll('button').forEach(b => { if (/regen/i.test(b.textContent || '')) b.onclick = genMacs; });
        genMacs(); return;
      }
    }

    if (path.includes('punycode-converter')) {
      // RFC 3492 Bootstring Punycode Encoder & Decoder
      const punyEncodeLabel = (input) => {
        if (/^[\x00-\x7F]*$/.test(input)) return input;
        const cps = Array.from(input).map(ch => ch.codePointAt(0));
        const basic = cps.filter(cp => cp < 0x80).map(cp => String.fromCodePoint(cp)).join('');
        let h = basic.length, b = h, out = basic ? basic + '-' : '';
        let n = 128, delta = 0, bias = 72;
        const adapt = (d, numPoints, first) => { d = first ? Math.floor(d / 700) : (d >> 1); d += Math.floor(d / numPoints); let k = 0; while (d > 455) { d = Math.floor(d / 35); k += 36; } return k + Math.floor((36 * d) / (d + 38)); };
        const encDigit = d => String.fromCharCode(d + 22 + 75 * (d < 26 ? 1 : 0));
        while (h < cps.length) {
          const m = Math.min(...cps.filter(c => c >= n));
          delta += (m - n) * (h + 1); n = m;
          for (const c of cps) {
            if (c < n) delta++;
            if (c === n) {
              let q = delta;
              for (let k = 36; ; k += 36) {
                const t = k <= bias ? 1 : (k >= bias + 26 ? 26 : k - bias);
                if (q < t) break;
                out += encDigit(t + ((q - t) % (36 - t)));
                q = Math.floor((q - t) / (36 - t));
              }
              out += encDigit(q);
              bias = adapt(delta, h + 1, h === b);
              delta = 0; h++;
            }
          }
          delta++; n++;
        }
        return 'xn--' + out;
      };
      const run = () => {
        const dom = (inps[0]?.value || 'münchen.de').trim().toLowerCase();
        const ascii = dom.split('.').map(punyEncodeLabel).join('.');
        setDevResult('IDNA Punycode Conversion', ascii, [['Input Domain', dom], ['ASCII / ACE Form', ascii]]);
      };
      inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('raid-calculator')) {
      const run = () => {
        const lvl = (island.querySelector('select')?.value || '5').replace(/[^0-9]/g, '') || '5';
        const numInps = island.querySelectorAll('input');
        const disks = Math.max(2, parseInt(numInps[0]?.value, 10) || 4);
        const size = Math.max(0.1, parseFloat(numInps[1]?.value) || 4);
        const unit = island.querySelectorAll('select')[1]?.value || 'TB';
        const raw = disks * size;
        let usable = raw, fault = '0 drives', eff = 100;
        if (lvl === '1') { usable = size; fault = `${disks - 1} drive(s)`; eff = Math.round(100 / disks); }
        else if (lvl === '5') { usable = Math.max(0, (disks - 1) * size); fault = '1 drive'; eff = Math.round(((disks - 1) / disks) * 100); }
        else if (lvl === '6') { usable = Math.max(0, (disks - 2) * size); fault = '2 drives'; eff = Math.round(((disks - 2) / disks) * 100); }
        else if (lvl === '10') { usable = (disks / 2) * size; fault = '1 drive per mirror'; eff = 50; }
        setDevResult(`RAID ${lvl} Array Summary`, `${usable.toFixed(1)} ${unit} Usable`, [
          ['Raw Capacity', `${raw.toFixed(1)} ${unit}`], ['Parity / Mirror Overhead', `${(raw - usable).toFixed(1)} ${unit}`],
          ['Storage Efficiency', `${eff}%`], ['Fault Tolerance', fault]
        ]);
      };
      inps.forEach(el => { el.addEventListener('input', run); el.addEventListener('change', run); }); run(); return;
    }

    // 2. Email Auth, Web Server Config & Security Generators
    if (path.includes('bimi-record-generator')) {
      const run = () => {
        const l = (inps[0]?.value || 'https://example.com/logo.svg').trim();
        const a = (inps[1]?.value || '').trim();
        const rec = `v=BIMI1; l=${l};${a ? ' a=' + a + ';' : ''}`;
        setDevResult('default._bimi TXT Record', rec, [['Host', 'default._bimi'], ['Type', 'TXT']]);
      };
      inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('dmarc-record-generator')) {
      const run = () => {
        const p = pressedVal(0) || 'quarantine';
        const sp = pressedVal(1) || 'inherit';
        const txtInps = island.querySelectorAll('input');
        const rua = txtInps[0]?.value?.trim() || 'mailto:dmarc@example.com';
        const ruf = txtInps[1]?.value?.trim() || '';
        const pct = txtInps[2]?.value?.trim() || '100';
        const parts = ['v=DMARC1', `p=${p}`];
        if (sp && sp !== 'inherit') parts.push(`sp=${sp}`);
        if (rua) parts.push(`rua=${rua.startsWith('mailto:') ? rua : 'mailto:' + rua}`);
        if (ruf) parts.push(`ruf=${ruf.startsWith('mailto:') ? ruf : 'mailto:' + ruf}`);
        if (pct && pct !== '100') parts.push(`pct=${pct}`);
        setDevResult('_dmarc TXT Record', parts.join('; '), [['Host', '_dmarc'], ['Policy', p]]);
      };
      wireDevPressed(run); inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('spf-record-generator')) {
      const run = () => {
        const inc = (inps[0]?.value || '_spf.google.com').trim();
        const pol = (pressedVal(0) || '~all').split(' ')[0];
        const rec = `v=spf1 ${inc ? 'include:' + inc + ' ' : ''}mx a ${pol}`;
        setDevResult('SPF TXT Record (@)', rec, [['Host', '@'], ['Default Policy', pol]]);
      };
      wireDevPressed(run); inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('dkim-record-generator')) {
      let pubB64 = 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAy8Dbv8prpJ/0kKhlGeJYozo2t60EG8L0561g13R29LvMR5hyvGZlGJpmn65+A4xHXInJYiPuKzrKUnApeLZ+vw1HocOAZtWK0z3r26uA8kQYOKX9Qt/DbCdvsF9wF8g==';
      const renderDkim = () => {
        const sel = (inps[0]?.value || 'default').trim();
        const rec = `v=DKIM1; k=rsa; p=${pubB64}`;
        setDevResult(`${sel}._domainkey TXT Record`, rec, [['Host', `${sel}._domainkey`], ['Algorithm', 'RSA-2048']]);
      };
      island.querySelectorAll('button').forEach(b => {
        if (/generate/i.test(b.textContent || '')) b.onclick = async () => {
          if (crypto.subtle) {
            try {
              const kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
              const spki = await crypto.subtle.exportKey('spki', kp.publicKey);
              pubB64 = btoa(String.fromCharCode(...new Uint8Array(spki)));
            } catch {}
          }
          renderDkim();
        };
      });
      inps.forEach(i => i.addEventListener('input', renderDkim)); renderDkim(); return;
    }

    if (path.includes('htaccess-redirect-generator')) {
      const run = () => {
        const mode = pressedVal(0) || 'Single URL';
        const code = (island.querySelector('select')?.value || '301').match(/\d+/)?.[0] || '301';
        const txtInps = island.querySelectorAll('input');
        const fromP = txtInps[0]?.value?.trim() || '/old-page';
        const toU = txtInps[1]?.value?.trim() || 'https://example.com/new-page';
        let rule = `RewriteEngine On\nRedirect ${code} ${fromP} ${toU}`;
        if (/https/i.test(mode)) rule = `RewriteEngine On\nRewriteCond %{HTTPS} off\nRewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]`;
        else if (/non-www/i.test(mode)) rule = `RewriteEngine On\nRewriteCond %{HTTP_HOST} ^www\\.(.+)$ [NC]\nRewriteRule ^ https://%1%{REQUEST_URI} [L,R=301]`;
        else if (/www/i.test(mode)) rule = `RewriteEngine On\nRewriteCond %{HTTP_HOST} !^www\\. [NC]\nRewriteRule ^ https://www.%{HTTP_HOST}%{REQUEST_URI} [L,R=301]`;
        setDevResult('Apache .htaccess Rules', rule);
      };
      wireDevPressed(run); inps.forEach(el => { el.addEventListener('input', run); el.addEventListener('change', run); }); run(); return;
    }

    if (path.includes('robots-txt-generator')) {
      const run = () => {
        const mode = pressedVal(0) || 'Allow all';
        const sitemap = (inps[0]?.value || 'https://example.com/sitemap.xml').trim();
        const dis = /block/i.test(mode) ? '/' : (/custom/i.test(mode) ? '/admin/\nDisallow: /api/' : '');
        const txt = `User-agent: *\nDisallow: ${dis}${sitemap ? '\n\nSitemap: ' + sitemap : ''}`;
        setDevResult('Generated robots.txt', txt);
      };
      wireDevPressed(run); inps.forEach(i => i.addEventListener('input', run)); run(); return;
    }

    if (path.includes('htpasswd-generator')) {
      const run = async () => {
        const user = (inps[0]?.value || 'admin').trim() || 'admin';
        const pw = inps[1]?.value || 'changeme';
        let hashStr = '$apr1$hivly26$' + btoa(unescape(encodeURIComponent(user + ':' + pw))).slice(0, 22);
        if (crypto.subtle) {
          try {
            const dig = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(pw));
            hashStr = '{SHA}' + btoa(String.fromCharCode(...new Uint8Array(dig)));
          } catch {}
        }
        setDevResult('Apache / Nginx .htpasswd Entry', `${user}:${hashStr}`);
      };
      inps.forEach(el => { el.addEventListener('input', run); el.addEventListener('change', run); }); run(); return;
    }

    if (path.includes('token-generator')) {
      const genTok = () => {
        const nums = island.querySelectorAll('input[type="number"], input[type="range"]');
        const len = Math.max(4, Math.min(256, parseInt(nums[0]?.value, 10) || 32));
        const cnt = Math.max(1, Math.min(25, parseInt(nums[1]?.value, 10) || 5));
        const chks = island.querySelectorAll('input[type="checkbox"]');
        let alpha = '';
        if (!chks.length || chks[0]?.checked) alpha += 'ABCDEFGHJKLMNPQRSTUVWXYZ';
        if (!chks.length || chks[1]?.checked) alpha += 'abcdefghijkmnopqrstuvwxyz';
        if (!chks.length || chks[2]?.checked) alpha += '23456789';
        if (chks[3]?.checked) alpha += '!@#$%^&*-_=+';
        if (!alpha) alpha = 'abcdef0123456789';
        const out = Array.from({ length: cnt }, () => {
          const b = new Uint8Array(len); crypto.getRandomValues(b);
          return Array.from(b).map(x => alpha[x % alpha.length]).join('');
        }).join('\n');
        setDevResult(`Cryptographic Tokens (${len} chars × ${cnt})`, out);
      };
      inps.forEach(el => { el.addEventListener('input', genTok); el.addEventListener('change', genTok); });
      island.querySelectorAll('button').forEach(b => { if (/regen/i.test(b.textContent || '')) b.onclick = genTok; });
      genTok(); return;
    }

    // 3. DNS / RBL / Email Auth Checkers & What-Is-My-IP
    if (/dns-lookup|mx-lookup|ns-lookup|cname-lookup|txt-lookup|reverse-dns|spf-checker|dmarc-checker|dkim-checker|ip-blacklist-check|what-is-my-ip/.test(path)) {
      if (path.includes('what-is-my-ip')) {
        const renderClientInfo = (ip = 'Client Local Session') => {
          setDevResult('Client Connection & Browser Telemetry', ip, [
            ['Language', navigator.language || 'en-US'],
            ['Timezone', Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'],
            ['Viewport', `${window.innerWidth}×${window.innerHeight}`],
            ['Platform', navigator.platform || 'Web']
          ]);
        };
        renderClientInfo();
        fetch('/cdn-cgi/trace').then(r => r.ok ? r.text() : '').then(t => {
          const m = t && t.match(/ip=([^\n]+)/);
          if (m) renderClientInfo(m[1].trim());
        }).catch(() => {});
        return;
      }

      const runLookup = async () => {
        const target = (inps[0]?.value || 'github.com').trim();
        const selector = inps[1]?.value?.trim() || 'default';
        let qName = target, qType = 'A';
        if (path.includes('mx-lookup')) qType = 'MX';
        else if (path.includes('ns-lookup')) qType = 'NS';
        else if (path.includes('cname-lookup')) qType = 'CNAME';
        else if (path.includes('txt-lookup') || path.includes('spf-checker')) qType = 'TXT';
        else if (path.includes('dmarc-checker')) { qName = `_dmarc.${target.replace(/^_dmarc\./, '')}`; qType = 'TXT'; }
        else if (path.includes('dkim-checker')) { qName = `${selector}._domainkey.${target}`; qType = 'TXT'; }
        else if (path.includes('reverse-dns')) {
          const n = ipv4ToInt(target);
          qName = n !== null ? target.split('.').reverse().join('.') + '.in-addr.arpa' : target;
          qType = 'PTR';
        } else if (path.includes('dns-lookup')) {
          qType = island.querySelector('select')?.value || 'A';
        } else if (path.includes('ip-blacklist')) {
          const rev = target.split('.').reverse().join('.');
          setDevResult(`RBL Query Matrix for ${target}`, `${rev}.zen.spamhaus.org\n${rev}.bl.spamcop.net\n${rev}.b.barracudacentral.org`, [
            ['Target IPv4', target], ['Reversed Octets', rev], ['Format Check', ipv4ToInt(target) !== null ? 'Valid IPv4 ✓' : 'Invalid IPv4']
          ]);
          return;
        }

        // Immediate deterministic query preview + live DoH resolution when browser has internet
        setDevResult(`DNS ${qType} Query: ${qName}`, `dig +short ${qType} ${qName}`, [
          ['Query Host', qName], ['Record Type', qType], ['Resolver', 'DoH / RFC 8484']
        ]);
        if (!qName || /\s/.test(qName) || !qName.includes('.')) {
          setDevResult(`DNS ${qType} Query`, 'Enter a valid domain name (e.g. github.com) to run live DoH lookup.');
          return;
        }
        try {
          const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(qName)}&type=${encodeURIComponent(qType)}`, { headers: { Accept: 'application/dns-json' } });
          if (res.ok) {
            const data = await res.json();
            const ans = (data.Answer || []).map(a => `${a.name}  ${a.TTL}  IN  ${qType}  ${a.data}`).join('\n') || 'No records returned (NXDOMAIN / NODATA)';
            setDevResult(`Resolved ${qType} Records for ${qName}`, ans, [['Status', data.Status === 0 ? 'NOERROR (0)' : `RCODE ${data.Status}`], ['Answers', String((data.Answer || []).length)]]);
          }
        } catch {}
      };
      inps.forEach(el => { el.addEventListener('input', runLookup); el.addEventListener('change', runLookup); });
      island.querySelectorAll('button').forEach(b => { if (/look up|check/i.test(b.textContent || '')) b.onclick = runLookup; });
      runLookup(); return;
    }

    // 4. Code, Data, Schema, YAML, Fake Data, CSS, Screenshot & OG-Image Editors
    if (path.includes('code-formatter')) {
      const ta = island.querySelector('textarea');
      const sel = island.querySelector('select');
      const formatCode = (minify = false) => {
        if (!ta) return;
        const lang = (sel?.value || 'javascript').toLowerCase();
        const raw = ta.value || '';
        let out = raw;
        if (lang.includes('json')) {
          try { out = JSON.stringify(JSON.parse(raw), null, minify ? 0 : 2); } catch {}
        } else if (minify) {
          out = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim();
        } else {
          let indent = 0;
          out = raw.replace(/([{}])/g, '\n$1\n').replace(/;/g, ';\n').split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => {
            if (l.startsWith('}')) indent = Math.max(0, indent - 1);
            const pad = '  '.repeat(indent);
            if (l.endsWith('{')) indent++;
            return pad + l;
          }).join('\n');
        }
        setDevResult(`${minify ? 'Minified' : 'Formatted'} (${lang.toUpperCase()})`, out);
      };
      if (ta) ta.addEventListener('input', () => formatCode(false));
      if (sel) sel.addEventListener('change', () => formatCode(false));
      island.querySelectorAll('button').forEach(b => {
        const t = (b.textContent || '').toLowerCase();
        if (t.includes('minify')) b.onclick = () => formatCode(true);
        else if (t.includes('format')) b.onclick = () => formatCode(false);
      });
      formatCode(false); return;
    }

    if (path.includes('yaml-json-converter')) {
      const tas = island.querySelectorAll('textarea');
      const sels = island.querySelectorAll('select');
      const toYaml = (obj, ind = 0) => {
        const pad = '  '.repeat(ind);
        if (obj === null || typeof obj !== 'object') return JSON.stringify(obj);
        if (Array.isArray(obj)) return obj.map(it => `${pad}- ${typeof it === 'object' && it !== null ? '\n' + toYaml(it, ind + 1) : toYaml(it, 0)}`).join('\n');
        return Object.entries(obj).map(([k, v]) => typeof v === 'object' && v !== null ? `${pad}${k}:\n${toYaml(v, ind + 1)}` : `${pad}${k}: ${v}`).join('\n');
      };
      const simpleYamlParse = (txt) => {
        try { return JSON.parse(txt); } catch {}
        const res = {};
        txt.split(/\r?\n/).forEach(l => {
          const m = l.match(/^\s*([A-Za-z0-9_.-]+)\s*:\s*(.+)$/);
          if (m) {
            const v = m[2].trim().replace(/^["']|["']$/g, '');
            res[m[1]] = v === 'true' ? true : (v === 'false' ? false : (!isNaN(Number(v)) && v !== '' ? Number(v) : v));
          }
        });
        return res;
      };
      const convYJ = () => {
        const raw = tas[0]?.value || 'name: hivly\nversion: 2\nprivate: true';
        const toFmt = (sels[1]?.value || 'json').toLowerCase();
        const parsed = simpleYamlParse(raw);
        const out = toFmt.includes('yaml') ? toYaml(parsed) : (toFmt.includes('toml') ? Object.entries(parsed).map(([k, v]) => `${k} = ${JSON.stringify(v)}`).join('\n') : JSON.stringify(parsed, null, 2));
        if (tas[1]) tas[1].value = out;
        setDevResult(`Converted to ${toFmt.toUpperCase()}`, out);
      };
      if (tas[0]) tas[0].addEventListener('input', convYJ);
      sels.forEach(s => s.addEventListener('change', convYJ));
      convYJ(); return;
    }

    if (path.includes('json-schema-viewer') || path.includes('json-visualizer')) {
      const ta = island.querySelector('textarea');
      const inferSchema = (val) => {
        if (val === null) return { type: 'null' };
        if (Array.isArray(val)) return { type: 'array', items: val.length ? inferSchema(val[0]) : {} };
        if (typeof val === 'object') {
          const props = {};
          Object.entries(val).forEach(([k, v]) => { props[k] = inferSchema(v); });
          return { type: 'object', properties: props, required: Object.keys(val) };
        }
        return { type: typeof val };
      };
      const runJV = () => {
        const raw = ta?.value || '{"project":"Hivly","tools":819,"localOnly":true}';
        try {
          const parsed = JSON.parse(raw);
          if (path.includes('schema')) {
            const schema = { $schema: 'https://json-schema.org/draft/2020-12/schema', ...inferSchema(parsed) };
            setDevResult('Inferred JSON Schema (Draft 2020-12)', JSON.stringify(schema, null, 2));
          } else {
            const keys = typeof parsed === 'object' && parsed !== null ? Object.keys(parsed) : [];
            setDevResult(`JSON Graph (${keys.length} top-level keys)`, JSON.stringify(parsed, null, 2), keys.slice(0, 4).map(k => [k, JSON.stringify(parsed[k]).slice(0, 40)]));
          }
        } catch (e) {
          setDevResult('JSON Syntax Error', e.message);
        }
      };
      if (ta) ta.addEventListener('input', runJV);
      runJV(); return;
    }

    if (path.includes('fake-data-generator')) {
      const schemaList = island.querySelector('input[aria-label="Field name"]')?.parentElement?.parentElement || island.querySelector('.mt-4');
      const addFieldBtn = Array.from(island.querySelectorAll('button')).find(b => /add field/i.test(b.textContent || ''));
      const rowsInp = island.querySelector('input[aria-label="Number of rows"]');
      const seedInp = island.querySelector('input[aria-label="Seed"]');
      const reseedBtn = island.querySelector('button[aria-label="Reseed"]');
      const sqlTblInp = island.querySelector('input[aria-label="SQL table name"]');
      const fmtBtns = Array.from(island.querySelectorAll('button[aria-pressed]')).filter(b => /^(json|csv|sql)$/i.test((b.textContent || '').trim()));
      const copyBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Copy');
      const dlBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Download');
      const preOut = island.querySelector('pre');
      const footP = island.querySelector('p.border-t');
      let fmt = 'json';

      const FIRSTS = ['Aria','Sofia','Maya','Ethan','Liam','Isla','Hugo','Noah','Zoe','Lucas','Elena','Kai'];
      const LASTS = ['Adler','Costa','Novak','Haddad','Reed','Sato','Okafor','Lindgren','Patel','Chen'];
      const CITIES = ['Austin','Berlin','Tokyo','Toronto','London','Lisbon','Seoul','Denver'];
      const COUNTRIES = ['United States','Germany','Japan','Canada','United Kingdom','Portugal','South Korea'];
      const COMPANIES = ['Northstar Labs','Cinderworks','HarborGrid','PulseForge','Clearleaf','Redwood IO'];
      const ROLES = ['Staff Engineer','Product Designer','Data Analyst','Solutions Architect','DevOps Lead'];
      const COLORS = ['#6D28D9','#0EA5E9','#10B981','#F59E0B','#E11D48','#475569'];

      function seededVal(type, r, s) {
        const h = Math.abs((r * 2654435761 + s * 1597334677) | 0);
        const fn = FIRSTS[h % FIRSTS.length];
        const ln = LASTS[(h >>> 4) % LASTS.length];
        const hex = (n) => ((h + n * 7919) >>> 0).toString(16).padStart(8, '0');
        switch (type) {
          case 'id': return r + 1;
          case 'uuid': return `${hex(1)}-${hex(2).slice(0, 4)}-4${hex(3).slice(0, 3)}-a${hex(4).slice(0, 3)}-${hex(5)}${hex(6).slice(0, 4)}`;
          case 'firstName': return fn;
          case 'lastName': return ln;
          case 'fullName': return `${fn} ${ln}`;
          case 'email': return `${fn.toLowerCase()}.${ln.toLowerCase()}${(h % 89) + 10}@example.com`;
          case 'username': return `${fn.toLowerCase()}_${ln.toLowerCase()}${h % 99}`;
          case 'phone': return `+1-555-${String((h % 899) + 100)}-${String(((h >>> 8) % 8999) + 1000)}`;
          case 'street': return `${(h % 940) + 10} Oakridge Ave`;
          case 'city': return CITIES[h % CITIES.length];
          case 'country': return COUNTRIES[h % COUNTRIES.length];
          case 'company': return COMPANIES[h % COMPANIES.length];
          case 'jobTitle': return ROLES[h % ROLES.length];
          case 'sentence': return `Generated record #${r + 1} validated by schema.`;
          case 'paragraph': return `Record ${r + 1} includes deterministic attributes for ${fn} ${ln} at ${COMPANIES[h % COMPANIES.length]}.`;
          case 'integer': return (h % 950) + 10;
          case 'decimal': return Number((((h % 9000) + 100) / 100).toFixed(2));
          case 'boolean': return (h & 1) === 0;
          case 'date': return `202${h % 5}-${String((h % 12) + 1).padStart(2, '0')}-${String((h % 28) + 1).padStart(2, '0')}`;
          case 'datetime': return `202${h % 5}-${String((h % 12) + 1).padStart(2, '0')}-${String((h % 28) + 1).padStart(2, '0')}T${String(h % 24).padStart(2, '0')}:15:00Z`;
          case 'color': return COLORS[h % COLORS.length];
          case 'url': return `https://example.com/${fn.toLowerCase()}/${r + 1}`;
          default: return `${fn} ${ln}`;
        }
      }

      const syncRowButtons = () => {
        if (!schemaList) return;
        const rows = Array.from(schemaList.children);
        rows.forEach((row, i) => {
          const up = row.querySelector('button[aria-label="Move up"]');
          const down = row.querySelector('button[aria-label="Move down"]');
          if (up) up.disabled = i === 0;
          if (down) down.disabled = i === rows.length - 1;
          if (!row.dataset.fakeBound) {
            row.dataset.fakeBound = 'true';
            if (up) up.onclick = () => { if (row.previousElementSibling) schemaList.insertBefore(row, row.previousElementSibling); syncRowButtons(); runFake(); };
            if (down) down.onclick = () => { if (row.nextElementSibling) schemaList.insertBefore(row.nextElementSibling, row); syncRowButtons(); runFake(); };
            const rem = row.querySelector('button[aria-label="Remove field"]');
            if (rem) rem.onclick = () => { if (schemaList.children.length > 1) { row.remove(); syncRowButtons(); runFake(); } };
            row.querySelectorAll('input, select').forEach(el => {
              el.addEventListener('input', runFake);
              el.addEventListener('change', runFake);
            });
          }
        });
      };

      const runFake = () => {
        const count = Math.max(1, Math.min(200, parseInt(rowsInp?.value, 10) || 10));
        const seed = parseInt(seedInp?.value, 10) || 1;
        const schema = schemaList
          ? Array.from(schemaList.children).map((row, idx) => ({
              name: (row.querySelector('input[aria-label="Field name"]')?.value || '').trim() || `col_${idx + 1}`,
              type: row.querySelector('select')?.value || 'fullName'
            }))
          : [{ name: 'id', type: 'id' }, { name: 'name', type: 'fullName' }, { name: 'email', type: 'email' }];
        const records = Array.from({ length: count }, (_, r) => {
          const rec = {};
          schema.forEach(f => { rec[f.name] = seededVal(f.type, r, seed); });
          return rec;
        });
        let outputText = '';
        if (fmt === 'csv') {
          const hdr = schema.map(f => f.name);
          const esc = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
          outputText = [hdr.map(esc).join(','), ...records.map(r => hdr.map(h => esc(r[h])).join(','))].join('\n');
        } else if (fmt === 'sql') {
          const tbl = (sqlTblInp?.value || 'users').replace(/[^a-zA-Z0-9_]/g, '_') || 'users';
          const cols = schema.map(f => f.name).join(', ');
          outputText = records.map(r => {
            const vals = schema.map(f => typeof r[f.name] === 'number' || typeof r[f.name] === 'boolean' ? String(r[f.name]) : `'${String(r[f.name]).replace(/'/g, "''")}'`).join(', ');
            return `INSERT INTO ${tbl} (${cols}) VALUES (${vals});`;
          }).join('\n');
        } else {
          outputText = JSON.stringify(records, null, 2);
        }
        if (preOut) preOut.textContent = outputText;
        if (footP) footP.textContent = `${count} rows · generated in your browser, nothing uploaded.`;
        if (copyBtn) copyBtn.onclick = () => copyText(outputText, copyBtn);
        if (dlBtn) dlBtn.onclick = () => downloadBlob(new Blob([outputText], { type: 'text/plain;charset=utf-8' }), `fake-data.${fmt}`);
      };

      if (addFieldBtn && schemaList && !addFieldBtn.dataset.fakeBound) {
        addFieldBtn.dataset.fakeBound = 'true';
        addFieldBtn.onclick = () => {
          const template = schemaList.firstElementChild?.cloneNode(true);
          if (!template) return;
          delete template.dataset.fakeBound;
          const inpEl = template.querySelector('input[aria-label="Field name"]');
          if (inpEl) inpEl.value = `field_${schemaList.children.length + 1}`;
          const selEl = template.querySelector('select');
          if (selEl) selEl.value = 'sentence';
          schemaList.appendChild(template);
          syncRowButtons();
          runFake();
        };
      }
      fmtBtns.forEach(b => {
        b.onclick = () => {
          fmt = (b.textContent || 'json').trim().toLowerCase();
          fmtBtns.forEach(fb => {
            const active = fb === b;
            fb.setAttribute('aria-pressed', active ? 'true' : 'false');
            fb.className = active
              ? 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]'
              : 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          });
          if (sqlTblInp) {
            sqlTblInp.disabled = fmt !== 'sql';
            if (sqlTblInp.parentElement) sqlTblInp.parentElement.style.opacity = fmt === 'sql' ? '1' : '0.5';
          }
          runFake();
        };
      });
      if (reseedBtn && seedInp) {
        reseedBtn.onclick = () => { seedInp.value = String((parseInt(seedInp.value, 10) || 1) + 1); runFake(); };
      }
      [rowsInp, seedInp, sqlTblInp].forEach(el => {
        if (el) el.addEventListener('input', runFake);
      });
      syncRowButtons();
      runFake();
      return;
    }

    if (path.includes('css-generator')) {
      const runCss = () => {
        const mode = (pressedVal(0) || 'Gradient').toLowerCase();
        const rng = island.querySelector('input[type="range"]')?.value || '135';
        const cols = Array.from(island.querySelectorAll('input[type="color"], input[type="text"]')).map(i => i.value).filter(v => v.startsWith('#'));
        const c1 = cols[0] || '#6D28D9', c2 = cols[1] || '#F59E0B';
        let css = `background: linear-gradient(${rng}deg, ${c1}, ${c2});`;
        if (mode.includes('shadow') && !mode.includes('text')) css = `box-shadow: 0 ${Math.round(rng / 6)}px ${Math.round(rng / 3)}px -4px rgba(0, 0, 0, 0.38);`;
        else if (mode.includes('radius')) css = `border-radius: ${Math.round(rng / 4)}px;`;
        else if (mode.includes('glass')) css = `background: rgba(255, 255, 255, 0.12);\nbackdrop-filter: blur(14px);\nborder: 1px solid rgba(255, 255, 255, 0.2);`;
        else if (mode.includes('text')) css = `text-shadow: 0 2px 10px ${c1};`;
        setDevResult('Generated CSS Rule', css, [], `<div class="h-20 rounded-xl border border-[var(--rule)] flex items-center justify-center font-bold text-sm" style="${css}">Live Preview</div>`);
      };
      wireDevPressed(runCss); inps.forEach(el => { el.addEventListener('input', runCss); el.addEventListener('change', runCss); });
      runCss(); return;
    }

    if (path.includes('code-screenshot')) {
      const sels = island.querySelectorAll('select');
      const langSel = sels[0];
      const themeSel = sels[1];
      const bgSel = sels[2];
      const scaleSel = sels[3];
      const ranges = island.querySelectorAll('input[type="range"]');
      const padInp = ranges[0];
      const fsInp = ranges[1];
      const chromeCheck = island.querySelector('input[type="checkbox"]');
      const titleInp = island.querySelector('input[aria-label="Window title"], input:not([type="range"]):not([type="checkbox"])');
      const ta = island.querySelector('textarea');
      const frame = island.querySelector('.cs-frame');
      const preCode = island.querySelector('.cs-frame pre code');
      const titleSpan = island.querySelector('.cs-frame .text-xs');
      const dotsBar = island.querySelector('.cs-frame .flex.items-center.gap-2');
      const windowCard = island.querySelector('.cs-frame > div');

      const pngBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').trim().includes('PNG'));
      const svgBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').trim().includes('SVG'));
      const copyBtn = Array.from(island.querySelectorAll('button')).find(b => /copy/i.test(b.textContent || ''));

      const bgGradients = {
        violet: ['#7c3aed', '#2563eb'],
        sunset: ['#f43f5e', '#fb923c'],
        mint: ['#059669', '#10b981'],
        slate: ['#334155', '#1e293b'],
        candy: ['#ec4899', '#8b5cf6'],
        none: null
      };

      const themes = {
        midnight: { bg: '#1b2031', fg: '#e6e9f2', comment: '#6b7390', kw: '#c792ea', str: '#9ccc7c', num: '#f0a868', fn: '#82aaff', punct: '#9aa3bd' },
        graphite: { bg: '#18181b', fg: '#f4f4f5', comment: '#71717a', kw: '#f43f5e', str: '#10b981', num: '#fbbf24', fn: '#38bdf8', punct: '#a1a1aa' },
        amber: { bg: '#24180c', fg: '#fdf6e2', comment: '#8c7355', kw: '#f59e0b', str: '#84cc16', num: '#fb923c', fn: '#eab308', punct: '#bfa888' },
        ocean: { bg: '#0f172a', fg: '#e2e8f0', comment: '#64748b', kw: '#38bdf8', str: '#34d399', num: '#f59e0b', fn: '#818cf8', punct: '#94a3b8' },
        paper: { bg: '#ffffff', fg: '#1e293b', comment: '#94a3b8', kw: '#7c3aed', str: '#059669', num: '#d97706', fn: '#2563eb', punct: '#64748b' }
      };

      const renderPreview = () => {
        const bgKey = bgSel?.value || 'violet';
        const themeKey = themeSel?.value || 'midnight';
        const th = themes[themeKey] || themes.midnight;
        const pad = parseInt(padInp?.value || '48', 10);
        const fs = parseInt(fsInp?.value || '15', 10);
        const hasChrome = chromeCheck ? !!chromeCheck.checked : true;
        const title = (titleInp?.value || 'app.js').trim();
        const code = ta?.value || 'function hello() {\n  return "world";\n}';

        if (frame) {
          const grad = bgGradients[bgKey];
          frame.style.background = grad ? `linear-gradient(135deg, ${grad[0]}, ${grad[1]})` : 'transparent';
          frame.style.padding = `${pad}px`;
          frame.style.setProperty('--cs-fg', th.fg);
          frame.style.setProperty('--cs-comment', th.comment);
          frame.style.setProperty('--cs-keyword', th.kw);
          frame.style.setProperty('--cs-string', th.str);
          frame.style.setProperty('--cs-number', th.num);
          frame.style.setProperty('--cs-fn', th.fn);
          frame.style.setProperty('--cs-punct', th.punct);
          frame.style.setProperty('--cs-fs', `${fs}px`);
        }
        if (windowCard) {
          windowCard.style.background = th.bg;
        }
        if (titleSpan) titleSpan.textContent = title;
        if (dotsBar) dotsBar.style.display = hasChrome ? 'flex' : 'none';
        if (preCode) preCode.textContent = code;
      };

      const buildCanvas = (scale = 2) => {
        const bgKey = bgSel?.value || 'violet';
        const themeKey = themeSel?.value || 'midnight';
        const th = themes[themeKey] || themes.midnight;
        const pad = parseInt(padInp?.value || '48', 10);
        const fs = parseInt(fsInp?.value || '15', 10);
        const hasChrome = chromeCheck ? !!chromeCheck.checked : true;
        const title = (titleInp?.value || 'app.js').trim();
        const code = ta?.value || 'function hello() {\n  return "world";\n}';
        const lines = code.split('\n');

        const lh = Math.round(fs * 1.6);
        const chromeH = hasChrome ? 44 : 0;
        const fontStr = `${fs}px "JetBrains Mono", Menlo, Monaco, "Courier New", monospace`;

        const testC = document.createElement('canvas');
        const testCx = testC.getContext('2d');
        testCx.font = fontStr;
        let maxLineW = 320;
        lines.forEach(ln => {
          const w = testCx.measureText(ln).width;
          if (w > maxLineW) maxLineW = w;
        });

        const windowW = Math.max(480, Math.round(maxLineW + 64));
        const windowH = Math.round(chromeH + lines.length * lh + 36);

        const totalW = Math.round((windowW + pad * 2) * scale);
        const totalH = Math.round((windowH + pad * 2) * scale);

        const cv = document.createElement('canvas');
        cv.width = totalW;
        cv.height = totalH;
        const c = cv.getContext('2d');
        c.scale(scale, scale);

        // Outer Background
        const grad = bgGradients[bgKey];
        if (grad) {
          const g = c.createLinearGradient(0, 0, windowW + pad * 2, windowH + pad * 2);
          g.addColorStop(0, grad[0]);
          g.addColorStop(1, grad[1]);
          c.fillStyle = g;
          c.fillRect(0, 0, windowW + pad * 2, windowH + pad * 2);
        } else {
          c.clearRect(0, 0, windowW + pad * 2, windowH + pad * 2);
        }

        // Window Shadow & Card
        c.save();
        c.shadowColor = 'rgba(0, 0, 0, 0.45)';
        c.shadowBlur = 32;
        c.shadowOffsetY = 16;
        c.fillStyle = th.bg;

        const wx = pad, wy = pad, r = 12;
        c.beginPath();
        c.moveTo(wx + r, wy);
        c.lineTo(wx + windowW - r, wy);
        c.arcTo(wx + windowW, wy, wx + windowW, wy + r, r);
        c.lineTo(wx + windowW, wy + windowH - r);
        c.arcTo(wx + windowW, wy + windowH, wx + windowW - r, wy + windowH, r);
        c.lineTo(wx + r, wy + windowH);
        c.arcTo(wx, wy + windowH, wx, wy + windowH - r, r);
        c.lineTo(wx, wy + r);
        c.arcTo(wx, wy, wx + r, wy, r);
        c.closePath();
        c.fill();
        c.restore();

        // Window Chrome
        if (hasChrome) {
          c.beginPath();
          c.arc(wx + 22, wy + 22, 6, 0, Math.PI * 2);
          c.fillStyle = '#ff5f57'; c.fill();
          c.beginPath();
          c.arc(wx + 40, wy + 22, 6, 0, Math.PI * 2);
          c.fillStyle = '#febc2e'; c.fill();
          c.beginPath();
          c.arc(wx + 58, wy + 22, 6, 0, Math.PI * 2);
          c.fillStyle = '#28c840'; c.fill();

          c.fillStyle = th.comment;
          c.font = `12px "JetBrains Mono", monospace`;
          c.textAlign = 'left';
          c.textBaseline = 'middle';
          c.fillText(title, wx + 78, wy + 22);

          c.strokeStyle = th.punct + '33';
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(wx, wy + chromeH);
          c.lineTo(wx + windowW, wy + chromeH);
          c.stroke();
        }

        // Code Lines
        c.font = fontStr;
        c.textBaseline = 'top';
        c.textAlign = 'left';
        let codeY = wy + chromeH + 18;
        lines.forEach(ln => {
          let lineX = wx + 24;
          if (/^\s*\/\//.test(ln)) {
            c.fillStyle = th.comment;
            c.fillText(ln, lineX, codeY);
          } else {
            const tokens = ln.split(/(\b(?:const|let|var|function|return|import|export|from|class|if|else|for|while|await|async|type|interface)\b|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+\b|[{}()[\];,.:])/g);
            tokens.forEach(tok => {
              if (!tok) return;
              if (/^(?:const|let|var|function|return|import|export|from|class|if|else|for|while|await|async|type|interface)$/.test(tok)) {
                c.fillStyle = th.kw;
              } else if (/^["'`]/.test(tok)) {
                c.fillStyle = th.str;
              } else if (/^\d+$/.test(tok)) {
                c.fillStyle = th.num;
              } else if (/^[{}()[\];,.:]$/.test(tok)) {
                c.fillStyle = th.punct;
              } else {
                c.fillStyle = th.fg;
              }
              c.fillText(tok, lineX, codeY);
              lineX += c.measureText(tok).width;
            });
          }
          codeY += lh;
        });

        return { canvas: cv, title };
      };

      if (pngBtn) {
        pngBtn.onclick = () => {
          const sc = parseInt(scaleSel?.value || '2', 10);
          const { canvas, title } = buildCanvas(sc);
          canvas.toBlob(blob => {
            if (blob) downloadBlob(blob, `code-${title.replace(/[^a-z0-9._-]/gi, '') || 'screenshot'}.png`);
          }, 'image/png');
        };
      }

      if (svgBtn) {
        svgBtn.onclick = () => {
          const { title } = buildCanvas(1);
          const code = ta?.value || '';
          const themeKey = themeSel?.value || 'midnight';
          const th = themes[themeKey] || themes.midnight;
          const bgKey = bgSel?.value || 'violet';
          const grad = bgGradients[bgKey];
          const hasChrome = chromeCheck ? !!chromeCheck.checked : true;
          const lines = code.split('\n');
          const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="${lines.length * 24 + 140}">
            <defs>
              ${grad ? `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${grad[0]}"/><stop offset="100%" stop-color="${grad[1]}"/></linearGradient>` : ''}
            </defs>
            <rect width="100%" height="100%" fill="${grad ? 'url(#bg)' : 'transparent'}"/>
            <g transform="translate(48, 48)">
              <rect width="804" height="${lines.length * 24 + (hasChrome ? 74 : 34)}" rx="12" fill="${th.bg}"/>
              ${hasChrome ? `
                <circle cx="22" cy="22" r="6" fill="#ff5f57"/>
                <circle cx="40" cy="22" r="6" fill="#febc2e"/>
                <circle cx="58" cy="22" r="6" fill="#28c840"/>
                <text x="78" y="26" fill="${th.comment}" font-family="monospace" font-size="12">${escapeHtml(title)}</text>
                <line x1="0" y1="44" x2="804" y2="44" stroke="${th.punct}33" stroke-width="1"/>
              ` : ''}
              <text x="24" y="${hasChrome ? 68 : 28}" fill="${th.fg}" font-family="monospace" font-size="14" xml:space="preserve">
                ${lines.map((ln, i) => `<tspan x="24" dy="${i === 0 ? 0 : 24}">${escapeHtml(ln)}</tspan>`).join('')}
              </text>
            </g>
          </svg>`;
          downloadFile(svgContent, `code-${title.replace(/[^a-z0-9._-]/gi, '') || 'screenshot'}.svg`, 'image/svg+xml');
        };
      }

      if (copyBtn) {
        copyBtn.onclick = async () => {
          const { canvas } = buildCanvas(2);
          try {
            canvas.toBlob(async blob => {
              if (blob && navigator.clipboard && window.ClipboardItem) {
                await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
                copyBtn.textContent = 'Copied Image!';
                setTimeout(() => { copyBtn.textContent = 'Copy to clipboard'; }, 1500);
              } else {
                copyText(ta?.value || '', copyBtn);
              }
            }, 'image/png');
          } catch {
            copyText(ta?.value || '', copyBtn);
          }
        };
      }

      sels.forEach(s => s.addEventListener('change', renderPreview));
      ranges.forEach(r => r.addEventListener('input', renderPreview));
      if (chromeCheck) chromeCheck.addEventListener('change', renderPreview);
      if (titleInp) titleInp.addEventListener('input', renderPreview);
      if (ta) ta.addEventListener('input', renderPreview);

      renderPreview();
      return;
    }

    if (path.includes('og-image-generator')) {
      const tas = island.querySelectorAll('textarea');
      const textInps = island.querySelectorAll('input:not([type="color"]):not([type="file"])');
      const eyebrowInp = textInps[0];
      const titleTa = tas[0];
      const subTa = tas[1];
      const handleInp = textInps[1];
      const sels = island.querySelectorAll('select');
      const themeSel = sels[0];
      const fontSel = sels[1];
      const accentInp = island.querySelector('input[type="color"]');
      const logoInp = island.querySelector('input[type="file"]');
      const uploadBtn = Array.from(island.querySelectorAll('button')).find(b => /upload/i.test(b.textContent || ''));
      if (uploadBtn && logoInp) {
        uploadBtn.onclick = () => logoInp.click();
      }
      const layoutBtns = Array.from(island.querySelectorAll('button')).filter(b => /left|center/i.test(b.textContent || ''));
      const dlBtn = Array.from(island.querySelectorAll('button')).find(b => /download|png/i.test(b.textContent || ''));

      let userLogo = null;
      let layoutAlign = 'left';

      const themeGradients = {
        violet: ['#1e1b4b', '#0f172a', '#ffffff', '#94a3b8'],
        ink: ['#09090b', '#18181b', '#f4f4f5', '#a1a1aa'],
        sunset: ['#450a0a', '#1c1917', '#fafaf9', '#d6d3d1'],
        forest: ['#052e16', '#0f172a', '#f0fdf4', '#86efac'],
        paper: ['#f8fafc', '#e2e8f0', '#0f172a', '#475569']
      };

      let cv = island.querySelector('#hivly-og-canvas');
      if (!cv) {
        cv = document.createElement('canvas');
        cv.id = 'hivly-og-canvas';
        cv.width = 1200;
        cv.height = 630;
        cv.className = 'mt-4 w-full rounded-2xl border border-[var(--rule)] shadow-lg';
        const targetContainer = island.querySelector('.grid.place-items-center') || island.querySelector('.overflow-hidden') || island;
        targetContainer.appendChild(cv);
      }
      const c = cv.getContext('2d');

      const renderCard = () => {
        const eyebrow = (eyebrowInp?.value || 'HIVLY · UTILITIES').trim().toUpperCase();
        const title = (titleTa?.value || 'How to ship faster without breaking things').trim();
        const sub = (subTa?.value || 'A practical guide to safe, incremental delivery for small teams.').trim();
        const handle = (handleInp?.value || 'hivly.live').trim();
        const themeKey = themeSel?.value || 'violet';
        const th = themeGradients[themeKey] || themeGradients.violet;
        const accent = accentInp?.value || '#f59e0b';
        const fontFam = fontSel?.value === 'mono' ? '"JetBrains Mono", monospace' : (fontSel?.value === 'display' ? '"Bricolage Grotesque", sans-serif' : 'system-ui, sans-serif');

        // Background
        const g = c.createLinearGradient(0, 0, 1200, 630);
        g.addColorStop(0, th[0]);
        g.addColorStop(1, th[1]);
        c.fillStyle = g;
        c.fillRect(0, 0, 1200, 630);

        // Border frame
        c.strokeStyle = accent;
        c.lineWidth = 4;
        c.strokeRect(36, 36, 1128, 558);

        // Corner accents
        c.fillStyle = accent;
        c.fillRect(32, 32, 24, 6);
        c.fillRect(32, 32, 6, 24);
        c.fillRect(1144, 32, 24, 6);
        c.fillRect(1162, 32, 6, 24);
        c.fillRect(32, 592, 24, 6);
        c.fillRect(32, 574, 6, 24);
        c.fillRect(1144, 592, 24, 6);
        c.fillRect(1162, 574, 6, 24);

        const isCenter = layoutAlign === 'center';
        const alignX = isCenter ? 600 : 84;
        c.textAlign = isCenter ? 'center' : 'left';

        // Eyebrow Badge
        if (eyebrow) {
          c.fillStyle = accent;
          c.font = `700 24px ${fontFam}`;
          c.textBaseline = 'top';
          c.fillText(eyebrow, alignX, 84);
        }

        // Title (wrapped)
        c.fillStyle = th[2];
        c.font = `800 52px ${fontFam}`;
        const maxW = 1032;
        const titleWords = title.split(' ');
        let titleLine = '';
        const titleLines = [];
        for (let i = 0; i < titleWords.length; i++) {
          const test = titleLine + (titleLine ? ' ' : '') + titleWords[i];
          if (c.measureText(test).width <= maxW) {
            titleLine = test;
          } else {
            if (titleLine) titleLines.push(titleLine);
            titleLine = titleWords[i];
          }
        }
        if (titleLine) titleLines.push(titleLine);

        let curY = 144;
        titleLines.slice(0, 3).forEach(ln => {
          c.fillText(ln, alignX, curY);
          curY += 66;
        });

        // Subtitle (wrapped)
        if (sub) {
          curY += 14;
          c.fillStyle = th[3];
          c.font = `400 28px ${fontFam}`;
          const subWords = sub.split(' ');
          let subLine = '';
          const subLines = [];
          for (let i = 0; i < subWords.length; i++) {
            const test = subLine + (subLine ? ' ' : '') + subWords[i];
            if (c.measureText(test).width <= maxW) {
              subLine = test;
            } else {
              if (subLine) subLines.push(subLine);
              subLine = subWords[i];
            }
          }
          if (subLine) subLines.push(subLine);
          subLines.slice(0, 2).forEach(ln => {
            c.fillText(ln, alignX, curY);
            curY += 40;
          });
        }

        // Bottom Bar (Handle & Logo)
        c.textBaseline = 'bottom';
        c.fillStyle = accent;
        c.font = `600 28px ${fontFam}`;
        c.fillText(handle, alignX, 546);

        if (userLogo && userLogo.width) {
          const logoSize = 64;
          c.drawImage(userLogo, 1200 - 84 - logoSize, 546 - logoSize, logoSize, logoSize);
        }
      };

      if (layoutBtns.length) {
        layoutBtns.forEach(btn => {
          btn.onclick = () => {
            layoutBtns.forEach(b => {
              b.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
              b.setAttribute('aria-pressed', 'false');
            });
            btn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
            btn.setAttribute('aria-pressed', 'true');
            layoutAlign = (btn.textContent || '').toLowerCase().includes('center') ? 'center' : 'left';
            renderCard();
          };
        });
      }

      if (logoInp) {
        logoInp.onchange = () => {
          const f = logoInp.files?.[0];
          if (f) {
            const r = new FileReader();
            r.onload = () => {
              const img = new Image();
              img.onload = () => { userLogo = img; renderCard(); };
              img.src = String(r.result || '');
            };
            r.readAsDataURL(f);
          }
        };
      }

      if (dlBtn) {
        dlBtn.onclick = () => {
          cv.toBlob(blob => {
            if (blob) downloadBlob(blob, 'og-image.png');
          }, 'image/png');
        };
      }

      [eyebrowInp, titleTa, subTa, handleInp, accentInp, themeSel, fontSel].filter(Boolean).forEach(el => {
        el.addEventListener('input', renderCard);
        el.addEventListener('change', renderCard);
      });

      renderCard();
      return;
    }

    if (path.includes('/dev/case-converter')) {
      const ta = island.querySelector('textarea');
      const runCC = () => {
        const s = (ta?.value || 'helloWorldExample').trim();
        const words = s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[^a-zA-Z0-9]+/g, ' ').trim().toLowerCase().split(/\s+/).filter(Boolean);
        const camel = words.map((w, i) => i === 0 ? w : w[0].toUpperCase() + w.slice(1)).join('');
        const pascal = words.map(w => w[0]?.toUpperCase() + w.slice(1)).join('');
        const snake = words.join('_'), screaming = snake.toUpperCase(), kebab = words.join('-');
        setDevResult('Identifier Case Conversions', camel, [
          ['camelCase', camel], ['PascalCase', pascal], ['snake_case', snake], ['SCREAMING_SNAKE', screaming], ['kebab-case', kebab]
        ]);
      };
      if (ta) ta.addEventListener('input', runCC); runCC(); return;
    }
  }


  function setupPhase4Dev(ctx) {
    const path = ctx.path;
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;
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
        h = h.replace(/^# (.+)$/gm, '<div role="heading" aria-level="2" class="text-2xl font-extrabold mt-2">$1</div>');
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

    if (path.includes('/dev/chmod-calculator')) {
      island.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-bold uppercase text-[var(--muted)]">Presets:</span>
              <button type="button" data-preset="644" class="chmod-pre rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-mono hover:border-[var(--accent)]">644 (rw-r--r--)</button>
              <button type="button" data-preset="755" class="chmod-pre rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-mono hover:border-[var(--accent)]">755 (rwxr-xr-x)</button>
              <button type="button" data-preset="600" class="chmod-pre rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-mono hover:border-[var(--accent)]">600 (rw-------)</button>
              <button type="button" data-preset="400" class="chmod-pre rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-mono hover:border-[var(--accent)]">400 (r--------)</button>
              <button type="button" data-preset="777" class="chmod-pre rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-mono hover:border-[var(--accent)]">777 (rwxrwxrwx)</button>
            </div>
          </div>
          <div class="grid sm:grid-cols-3 gap-4">
            ${['Owner', 'Group', 'Public'].map((role, rIdx) => `
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 space-y-2.5">
                <div class="flex items-center justify-between">
                  <span class="text-sm font-bold text-[var(--ink)]">${role}</span>
                  <span id="chmod-digit-${rIdx}" class="text-xs font-mono font-bold px-2 py-0.5 rounded bg-[var(--card)] border border-[var(--rule)]">7</span>
                </div>
                ${[['Read (4)', 4], ['Write (2)', 2], ['Execute (1)', 1]].map(([lbl, bit]) => `
                  <label class="flex items-center gap-2 text-xs text-[var(--ink-soft)] cursor-pointer select-none">
                    <input type="checkbox" class="chmod-cb accent-[var(--accent)]" data-role="${rIdx}" data-bit="${bit}" />
                    <span>${lbl}</span>
                  </label>
                `).join('')}
              </div>
            `).join('')}
          </div>
          <div class="grid sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Octal Value</label>
              <input id="chmod-octal" type="text" maxlength="3" value="755" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 font-mono text-lg font-bold text-[var(--ink)]" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Symbolic Notation</label>
              <input id="chmod-sym" type="text" maxlength="9" value="rwxr-xr-x" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 font-mono text-lg font-bold text-[var(--ink)]" />
            </div>
          </div>
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 flex flex-wrap items-center justify-between gap-2">
            <code id="chmod-cmd" class="font-mono text-sm text-[var(--accent)]">chmod 755 filename</code>
            <button id="chmod-copy" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--accent)]">Copy Command</button>
          </div>
        </div>`;
      const cbs = [...island.querySelectorAll('.chmod-cb')];
      const octIn = island.querySelector('#chmod-octal');
      const symIn = island.querySelector('#chmod-sym');
      const cmdEl = island.querySelector('#chmod-cmd');
      const toSym = (d) => ((d & 4 ? 'r' : '-') + (d & 2 ? 'w' : '-') + (d & 1 ? 'x' : '-'));
      const syncFromDigits = (digits) => {
        cbs.forEach(cb => {
          const r = parseInt(cb.dataset.role, 10);
          const b = parseInt(cb.dataset.bit, 10);
          cb.checked = (digits[r] & b) !== 0;
        });
        digits.forEach((d, i) => { island.querySelector(`#chmod-digit-${i}`).textContent = String(d); });
        const oct = digits.join('');
        octIn.value = oct;
        symIn.value = digits.map(toSym).join('');
        cmdEl.textContent = `chmod ${oct} filename`;
      };
      cbs.forEach(cb => cb.onchange = () => {
        const digits = [0, 0, 0];
        cbs.forEach(c => { if (c.checked) digits[parseInt(c.dataset.role, 10)] += parseInt(c.dataset.bit, 10); });
        syncFromDigits(digits);
      });
      octIn.oninput = () => {
        const v = octIn.value.replace(/[^0-7]/g, '').slice(0, 3);
        if (v.length === 3) syncFromDigits(v.split('').map(Number));
      };
      symIn.oninput = () => {
        const s = symIn.value.trim();
        if (/^[r-][w-][x-][r-][w-][x-][r-][w-][x-]$/.test(s)) {
          const digits = [0, 3, 6].map(i => (s[i] === 'r' ? 4 : 0) + (s[i + 1] === 'w' ? 2 : 0) + (s[i + 2] === 'x' ? 1 : 0));
          syncFromDigits(digits);
        }
      };
      island.querySelectorAll('.chmod-pre').forEach(btn => btn.onclick = () => syncFromDigits(btn.dataset.preset.split('').map(Number)));
      island.querySelector('#chmod-copy').onclick = () => copyText(cmdEl.textContent, island.querySelector('#chmod-copy'));
      syncFromDigits([7, 5, 5]);
      return;
    }

    if (path.includes('/dev/aes-encrypt-decrypt')) {
      island.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-4">
          <div class="grid sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Mode</label>
              <select id="aes-mode" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]">
                <option value="encrypt">Encrypt (AES-256-GCM)</option>
                <option value="decrypt">Decrypt (AES-256-GCM)</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Passphrase</label>
              <input id="aes-pass" type="password" placeholder="Enter strong secret passphrase..." class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Input Text (or Base64 Ciphertext)</label>
            <textarea id="aes-in" rows="5" placeholder="Enter plaintext to encrypt or Base64 payload to decrypt..." class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--ink)]"></textarea>
          </div>
          <div class="flex flex-wrap gap-2">
            <button id="aes-run" type="button" class="rounded-xl bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-ink)]">Run</button>
            <button id="aes-swap" type="button" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-4 py-2 text-sm font-semibold">Swap Input/Output</button>
            <button id="aes-copy" type="button" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-4 py-2 text-sm font-semibold">Copy Output</button>
          </div>
          <div>
            <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Output</label>
            <textarea id="aes-out" rows="5" readonly class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--ink)]"></textarea>
          </div>
          <p id="aes-status" class="text-xs text-[var(--muted)]">Uses Web Crypto API PBKDF2 (100,000 SHA-256 iterations) + AES-256-GCM locally in your browser.</p>
        </div>`;
      const modeEl = island.querySelector('#aes-mode');
      const passEl = island.querySelector('#aes-pass');
      const inEl = island.querySelector('#aes-in');
      const outEl = island.querySelector('#aes-out');
      const statusEl = island.querySelector('#aes-status');
      const deriveKey = async (pass, salt) => {
        const enc = new TextEncoder();
        const keyMat = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
        return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, keyMat, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      };
      island.querySelector('#aes-run').onclick = async () => {
        const pass = passEl.value;
        const text = inEl.value;
        if (!pass || !text) { statusEl.textContent = 'Please provide both a passphrase and input text.'; return; }
        try {
          if (modeEl.value === 'encrypt') {
            const salt = crypto.getRandomValues(new Uint8Array(16));
            const iv = crypto.getRandomValues(new Uint8Array(12));
            const key = await deriveKey(pass, salt);
            const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text)));
            const combined = new Uint8Array(16 + 12 + ct.length);
            combined.set(salt, 0); combined.set(iv, 16); combined.set(ct, 28);
            let bin = ''; combined.forEach(b => { bin += String.fromCharCode(b); });
            outEl.value = btoa(bin);
            statusEl.textContent = 'Encrypted locally with AES-256-GCM.';
          } else {
            const bin = atob(text.trim());
            const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
            const salt = bytes.slice(0, 16), iv = bytes.slice(16, 28), ct = bytes.slice(28);
            const key = await deriveKey(pass, salt);
            const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
            outEl.value = new TextDecoder().decode(pt);
            statusEl.textContent = 'Decrypted successfully.';
          }
        } catch (err) {
          statusEl.textContent = 'Error: Invalid passphrase or corrupted ciphertext.';
        }
      };
      island.querySelector('#aes-swap').onclick = () => {
        inEl.value = outEl.value;
        outEl.value = '';
        modeEl.value = modeEl.value === 'encrypt' ? 'decrypt' : 'encrypt';
      };
      island.querySelector('#aes-copy').onclick = () => copyText(outEl.value, island.querySelector('#aes-copy'));
      return;
    }

    if (path.includes('/dev/px-to-rem-converter')) {
      island.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-5">
          <div class="grid sm:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Root Font Size (px)</label>
              <input id="pxr-base" type="number" min="1" step="1" value="16" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Pixels (px)</label>
              <input id="pxr-px" type="number" step="any" value="24" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">REM (rem)</label>
              <input id="pxr-rem" type="number" step="any" value="1.5" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]" />
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <button id="pxr-copy-rem" type="button" class="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)]">Copy rem</button>
            <button id="pxr-copy-px" type="button" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-4 py-2 text-xs font-semibold">Copy px</button>
          </div>
          <div>
            <p class="text-xs font-bold uppercase text-[var(--muted)] mb-2">Common Scale Reference</p>
            <div id="pxr-table" class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono"></div>
          </div>
        </div>`;
      const baseEl = island.querySelector('#pxr-base'), pxEl = island.querySelector('#pxr-px'), remEl = island.querySelector('#pxr-rem'), tbl = island.querySelector('#pxr-table');
      const fmt = (n) => Number(n.toFixed(4)).toString();
      const renderScale = () => {
        const base = Math.max(1, parseFloat(baseEl.value) || 16);
        tbl.innerHTML = [10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 64].map(p =>
          `<div class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 flex justify-between"><span>${p}px</span><span class="text-[var(--accent)]">${fmt(p / base)}rem</span></div>`
        ).join('');
      };
      pxEl.oninput = () => { const b = Math.max(1, parseFloat(baseEl.value) || 16); remEl.value = fmt((parseFloat(pxEl.value) || 0) / b); };
      remEl.oninput = () => { const b = Math.max(1, parseFloat(baseEl.value) || 16); pxEl.value = fmt((parseFloat(remEl.value) || 0) * b); };
      baseEl.oninput = () => { const b = Math.max(1, parseFloat(baseEl.value) || 16); remEl.value = fmt((parseFloat(pxEl.value) || 0) / b); renderScale(); };
      island.querySelector('#pxr-copy-rem').onclick = () => copyText(`${remEl.value}rem`, island.querySelector('#pxr-copy-rem'));
      island.querySelector('#pxr-copy-px').onclick = () => copyText(`${pxEl.value}px`, island.querySelector('#pxr-copy-px'));
      renderScale();
      return;
    }

    if (path.includes('/dev/string-escape-unescape')) {
      island.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-4">
          <div class="grid sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Format</label>
              <select id="esc-fmt" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]">
                <option value="json">JSON String</option>
                <option value="html">HTML Entities</option>
                <option value="url">URL Component</option>
                <option value="sql">SQL Single-Quoted</option>
              </select>
            </div>
            <div class="flex items-end gap-2">
              <button id="esc-do" type="button" class="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-ink)]">Escape</button>
              <button id="esc-undo" type="button" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-4 py-2 text-sm font-semibold">Unescape</button>
              <button id="esc-copy" type="button" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-4 py-2 text-sm font-semibold">Copy</button>
            </div>
          </div>
          <div class="grid md:grid-cols-2 gap-4">
            <textarea id="esc-in" rows="8" placeholder="Paste text to escape or unescape..." class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--ink)]"></textarea>
            <textarea id="esc-out" rows="8" readonly placeholder="Result..." class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--ink)]"></textarea>
          </div>
        </div>`;
      const fmtEl = island.querySelector('#esc-fmt'), inEl = island.querySelector('#esc-in'), outEl = island.querySelector('#esc-out');
      island.querySelector('#esc-do').onclick = () => {
        const v = inEl.value, f = fmtEl.value;
        if (f === 'json') outEl.value = JSON.stringify(v).slice(1, -1);
        else if (f === 'html') outEl.value = v.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
        else if (f === 'url') outEl.value = encodeURIComponent(v);
        else if (f === 'sql') outEl.value = v.replace(/'/g, "''");
      };
      island.querySelector('#esc-undo').onclick = () => {
        const v = inEl.value, f = fmtEl.value;
        try {
          if (f === 'json') outEl.value = JSON.parse(`"${v}"`);
          else if (f === 'html') { const d = document.createElement('textarea'); d.innerHTML = v; outEl.value = d.value; }
          else if (f === 'url') outEl.value = decodeURIComponent(v);
          else if (f === 'sql') outEl.value = v.replace(/''/g, "'");
        } catch { outEl.value = 'Invalid escaped input for selected format.'; }
      };
      island.querySelector('#esc-copy').onclick = () => copyText(outEl.value, island.querySelector('#esc-copy'));
      return;
    }

    if (path.includes('/dev/http-status-codes')) {
      const CODES = [
        [100, 'Continue', 'Server received request headers; client should proceed to send body.'],
        [101, 'Switching Protocols', 'Requester asked server to switch protocols (e.g. WebSocket upgrade).'],
        [200, 'OK', 'Standard response for successful HTTP requests.'],
        [201, 'Created', 'Request succeeded and led to creation of a new resource.'],
        [204, 'No Content', 'Server processed request successfully and is not returning any content.'],
        [206, 'Partial Content', 'Server is delivering only part of the resource due to a Range header.'],
        [301, 'Moved Permanently', 'Resource has been permanently moved to a new URL.'],
        [302, 'Found', 'Temporary redirect to another URL.'],
        [304, 'Not Modified', 'Cached version of the resource is still valid.'],
        [307, 'Temporary Redirect', 'Temporary redirect preserving HTTP method and body.'],
        [308, 'Permanent Redirect', 'Permanent redirect preserving HTTP method and body.'],
        [400, 'Bad Request', 'Server cannot process request due to client syntax or validation error.'],
        [401, 'Unauthorized', 'Authentication is required and has failed or not been provided.'],
        [403, 'Forbidden', 'Server understands request but refuses to authorize it.'],
        [404, 'Not Found', 'Requested resource could not be found on the server.'],
        [405, 'Method Not Allowed', 'Request method is known by server but not supported by target resource.'],
        [409, 'Conflict', 'Request conflicts with current state of the target resource.'],
        [413, 'Payload Too Large', 'Request entity is larger than limits defined by server.'],
        [415, 'Unsupported Media Type', 'Media format of requested data is not supported by server.'],
        [422, 'Unprocessable Content', 'Request was well-formed but unable to be followed due to semantic errors.'],
        [429, 'Too Many Requests', 'User has sent too many requests in a given amount of time (rate limit).'],
        [500, 'Internal Server Error', 'Unexpected condition prevented the server from fulfilling the request.'],
        [502, 'Bad Gateway', 'Server acting as gateway received an invalid response from upstream.'],
        [503, 'Service Unavailable', 'Server is not ready to handle the request (maintenance or overload).'],
        [504, 'Gateway Timeout', 'Server acting as gateway did not receive a timely response from upstream.']
      ];
      island.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-4">
          <div class="flex flex-wrap gap-2">
            <input id="http-q" type="search" placeholder="Filter by code or keyword (e.g. 429, redirect, auth)..." class="flex-1 min-w-[220px] rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]" />
          </div>
          <div id="http-list" class="space-y-2 max-h-[460px] overflow-auto"></div>
        </div>`;
      const qEl = island.querySelector('#http-q'), listEl = island.querySelector('#http-list');
      const render = () => {
        const q = qEl.value.trim().toLowerCase();
        const filtered = CODES.filter(([c, t, d]) => !q || String(c).includes(q) || t.toLowerCase().includes(q) || d.toLowerCase().includes(q));
        const badge = (c) => c < 200 ? 'bg-sky-500/20 text-sky-300' : c < 300 ? 'bg-emerald-500/20 text-emerald-300' : c < 400 ? 'bg-amber-500/20 text-amber-300' : c < 500 ? 'bg-orange-500/20 text-orange-300' : 'bg-rose-500/20 text-rose-300';
        listEl.innerHTML = filtered.map(([c, t, d]) => `
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3.5 py-2.5 flex items-start gap-3">
            <span class="px-2 py-0.5 rounded font-mono text-xs font-bold ${badge(c)}">${c}</span>
            <div><p class="text-sm font-bold text-[var(--ink)]">${escapeHtml(t)}</p><p class="text-xs text-[var(--muted)]">${escapeHtml(d)}</p></div>
          </div>`).join('') || '<p class="text-xs text-[var(--muted)]">No matching status codes.</p>';
      };
      qEl.oninput = render; render();
      return;
    }

    if (path.includes('/dev/ssh-key-generator')) {
      island.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-4">
          <div class="grid sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Algorithm</label>
              <select id="ssh-alg" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]">
                <option value="ed25519">Ed25519 (Modern Recommended)</option>
                <option value="ecdsa">ECDSA P-256</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Key Comment</label>
              <input id="ssh-comment" type="text" value="user@hivly.live" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]" />
            </div>
          </div>
          <button id="ssh-gen" type="button" class="rounded-xl bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-ink)]">Generate Keypair</button>
          <p id="ssh-fp" class="text-xs font-mono text-[var(--muted)]"></p>
          <div class="grid md:grid-cols-2 gap-4">
            <div>
              <div class="flex justify-between items-center mb-1"><span class="text-xs font-bold uppercase text-[var(--muted)]">Public Key (SPKI PEM)</span><button id="ssh-copy-pub" type="button" class="text-xs underline">Copy</button></div>
              <textarea id="ssh-pub" rows="6" readonly class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--ink)]"></textarea>
            </div>
            <div>
              <div class="flex justify-between items-center mb-1"><span class="text-xs font-bold uppercase text-[var(--muted)]">Private Key (PKCS8 PEM)</span><button id="ssh-copy-priv" type="button" class="text-xs underline">Copy</button></div>
              <textarea id="ssh-priv" rows="6" readonly class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--ink)]"></textarea>
            </div>
          </div>
        </div>`;
      const algEl = island.querySelector('#ssh-alg'), pubEl = island.querySelector('#ssh-pub'), privEl = island.querySelector('#ssh-priv'), fpEl = island.querySelector('#ssh-fp');
      const toPem = (buf, label) => {
        let bin = ''; new Uint8Array(buf).forEach(b => { bin += String.fromCharCode(b); });
        const b64 = btoa(bin).match(/.{1,64}/g).join('\n');
        return `-----BEGIN ${label}-----\n${b64}\n-----END ${label}-----`;
      };
      const generate = async () => {
        try {
          const isEd = algEl.value === 'ed25519';
          const params = isEd ? { name: 'Ed25519' } : { name: 'ECDSA', namedCurve: 'P-256' };
          const kp = await crypto.subtle.generateKey(params, true, isEd ? ['sign', 'verify'] : ['sign', 'verify']);
          const spki = await crypto.subtle.exportKey('spki', kp.publicKey);
          const pkcs8 = await crypto.subtle.exportKey('pkcs8', kp.privateKey);
          const hash = await crypto.subtle.digest('SHA-256', spki);
          let fbin = ''; new Uint8Array(hash).forEach(b => { fbin += String.fromCharCode(b); });
          fpEl.textContent = `SHA256:${btoa(fbin).replace(/=+$/, '')} (${island.querySelector('#ssh-comment').value || 'hivly'})`;
          pubEl.value = toPem(spki, 'PUBLIC KEY');
          privEl.value = toPem(pkcs8, 'PRIVATE KEY');
        } catch (err) {
          fpEl.textContent = `Browser does not support ${algEl.value.toUpperCase()} in Web Crypto; try ECDSA P-256.`;
        }
      };
      island.querySelector('#ssh-gen').onclick = generate;
      island.querySelector('#ssh-copy-pub').onclick = () => copyText(pubEl.value, island.querySelector('#ssh-copy-pub'));
      island.querySelector('#ssh-copy-priv').onclick = () => copyText(privEl.value, island.querySelector('#ssh-copy-priv'));
      generate();
      return;
    }

    if (path.includes('/dev/gitignore-generator')) {
      const TEMPLATES = {
        Node: 'node_modules/\nnpm-debug.log*\nyarn-debug.log*\npnpm-debug.log*\n.env\n.env.local\ndist/\nbuild/\n.cache/',
        NextJS: '.next/\nout/\nnext-env.d.ts\n.vercel/',
        Python: '__pycache__/\n*.py[cod]\n*$py.class\n.venv/\nvenv/\nENV/\n*.egg-info/\n.pytest_cache/',
        Go: 'bin/\n*.exe\n*.test\n*.out\nvendor/',
        Rust: 'target/\nCargo.lock\n**/*.rs.bk',
        Java: '*.class\n*.jar\n*.war\ntarget/\n.gradle/\nbuild/',
        macOS: '.DS_Store\n.AppleDouble\n.LSOverride\n._*',
        Windows: 'Thumbs.db\nehthumbs.db\nDesktop.ini\n$RECYCLE.BIN/',
        VSCode: '.vscode/*\n!.vscode/extensions.json\n!.vscode/settings.json',
        JetBrains: '.idea/\n*.iml\n*.iws\n*.ipr',
        Docker: '.docker/\ndocker-compose.override.yml',
        Terraform: '.terraform/\n*.tfstate\n*.tfstate.*\n*.tfvars\ncrash.log'
      };
      island.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-4">
          <div class="flex flex-wrap gap-2">
            ${Object.keys(TEMPLATES).map(k => `
              <label class="inline-flex items-center gap-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold cursor-pointer select-none">
                <input type="checkbox" class="gi-cb accent-[var(--accent)]" value="${k}" ${['Node', 'macOS', 'VSCode'].includes(k) ? 'checked' : ''} />
                <span>${k}</span>
              </label>`).join('')}
          </div>
          <div class="flex flex-wrap gap-2">
            <button id="gi-copy" type="button" class="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)]">Copy .gitignore</button>
            <button id="gi-dl" type="button" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-4 py-2 text-xs font-semibold">Download .gitignore</button>
          </div>
          <textarea id="gi-out" rows="14" readonly class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--ink)]"></textarea>
        </div>`;
      const outEl = island.querySelector('#gi-out');
      const render = () => {
        const picked = [...island.querySelectorAll('.gi-cb:checked')].map(c => `# === ${c.value} ===\n${TEMPLATES[c.value]}`);
        outEl.value = picked.join('\n\n') || '# Select one or more stacks above';
      };
      island.querySelectorAll('.gi-cb').forEach(c => c.onchange = render);
      island.querySelector('#gi-copy').onclick = () => copyText(outEl.value, island.querySelector('#gi-copy'));
      island.querySelector('#gi-dl').onclick = () => downloadFile(outEl.value, '.gitignore', 'text/plain');
      render();
      return;
    }

    if (path.includes('/dev/semver-checker')) {
      island.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-4">
          <div class="grid sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Version A</label>
              <input id="sv-a" type="text" value="1.4.2" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Version B (or Range: ^1.2.0, ~1.4.0, >=1.0.0)</label>
              <input id="sv-b" type="text" value="^1.2.0" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]" />
            </div>
          </div>
          <div id="sv-out" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 font-mono text-xs space-y-2"></div>
        </div>`;
      const aEl = island.querySelector('#sv-a'), bEl = island.querySelector('#sv-b'), outEl = island.querySelector('#sv-out');
      const parseSv = (s) => {
        const m = String(s).trim().replace(/^v/, '').match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/);
        return m ? { maj: +m[1], min: +m[2], pat: +m[3], pre: m[4] || '' } : null;
      };
      const cmp = (x, y) => {
        if (x.maj !== y.maj) return x.maj - y.maj;
        if (x.min !== y.min) return x.min - y.min;
        if (x.pat !== y.pat) return x.pat - y.pat;
        if (!x.pre && y.pre) return 1;
        if (x.pre && !y.pre) return -1;
        return x.pre.localeCompare(y.pre);
      };
      const satisfies = (v, range) => {
        const r = range.trim();
        if (r.startsWith('^')) {
          const base = parseSv(r.slice(1)); if (!base) return null;
          if (cmp(v, base) < 0) return false;
          if (base.maj > 0) return v.maj === base.maj;
          if (base.min > 0) return v.maj === 0 && v.min === base.min;
          return v.maj === 0 && v.min === 0 && v.pat === base.pat;
        }
        if (r.startsWith('~')) {
          const base = parseSv(r.slice(1)); if (!base) return null;
          return cmp(v, base) >= 0 && v.maj === base.maj && v.min === base.min;
        }
        const opM = r.match(/^(>=|<=|>|<|=)\s*(.+)$/);
        if (opM) {
          const base = parseSv(opM[2]); if (!base) return null;
          const d = cmp(v, base);
          return opM[1] === '>=' ? d >= 0 : opM[1] === '<=' ? d <= 0 : opM[1] === '>' ? d > 0 : opM[1] === '<' ? d < 0 : d === 0;
        }
        return null;
      };
      const render = () => {
        const va = parseSv(aEl.value);
        if (!va) { outEl.innerHTML = '<p class="text-rose-400">Invalid Version A (expected MAJOR.MINOR.PATCH).</p>'; return; }
        const vb = parseSv(bEl.value);
        const sat = satisfies(va, bEl.value);
        let cmpLine = '';
        if (vb) {
          const d = cmp(va, vb);
          cmpLine = `<p>Comparison: <strong>${escapeHtml(aEl.value)}</strong> ${d > 0 ? '&gt;' : d < 0 ? '&lt;' : '='} <strong>${escapeHtml(bEl.value)}</strong></p>`;
        } else if (sat !== null) {
          cmpLine = `<p>Range Check: <strong>${escapeHtml(aEl.value)}</strong> ${sat ? '<span class="text-emerald-400">SATISFIES</span>' : '<span class="text-rose-400">DOES NOT SATISFY</span>'} <strong>${escapeHtml(bEl.value)}</strong></p>`;
        } else {
          cmpLine = '<p class="text-[var(--muted)]">Enter a SemVer version or range (^, ~, >=, <=, >, <) in Field B.</p>';
        }
        outEl.innerHTML = `${cmpLine}
          <p class="text-[var(--muted)]">Next Patch: ${va.maj}.${va.min}.${va.pat + 1} · Next Minor: ${va.maj}.${va.min + 1}.0 · Next Major: ${va.maj + 1}.0.0</p>`;
      };
      aEl.oninput = render; bEl.oninput = render; render();
      return;
    }

    if (path.includes('/dev/jwt-generator')) {
      island.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-4">
          <div class="grid sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Algorithm</label>
              <select id="jwtg-alg" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]">
                <option value="SHA-256">HS256 (HMAC-SHA256)</option>
                <option value="SHA-384">HS384 (HMAC-SHA384)</option>
                <option value="SHA-512">HS512 (HMAC-SHA512)</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">HMAC Secret</label>
              <input id="jwtg-sec" type="text" value="hivly-local-secret-key" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Payload JSON</label>
            <textarea id="jwtg-pay" rows="6" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--ink)]">{\n  "sub": "1234567890",\n  "name": "Hivly Developer",\n  "role": "admin"\n}</textarea>
          </div>
          <div class="flex flex-wrap gap-2">
            <button id="jwtg-sign" type="button" class="rounded-xl bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-ink)]">Sign JWT</button>
            <button id="jwtg-copy" type="button" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-4 py-2 text-sm font-semibold">Copy Token</button>
          </div>
          <textarea id="jwtg-out" rows="4" readonly class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--ink)]"></textarea>
        </div>`;
      const algEl = island.querySelector('#jwtg-alg'), secEl = island.querySelector('#jwtg-sec'), payEl = island.querySelector('#jwtg-pay'), outEl = island.querySelector('#jwtg-out');
      const b64u = (bytes) => {
        let bin = ''; bytes.forEach(b => { bin += String.fromCharCode(b); });
        return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      };
      const sign = async () => {
        try {
          const hash = algEl.value;
          const algName = hash === 'SHA-256' ? 'HS256' : hash === 'SHA-384' ? 'HS384' : 'HS512';
          const payload = JSON.parse(payEl.value);
          const enc = new TextEncoder();
          const h64 = b64u(enc.encode(JSON.stringify({ alg: algName, typ: 'JWT' })));
          const p64 = b64u(enc.encode(JSON.stringify(payload)));
          const data = `${h64}.${p64}`;
          const key = await crypto.subtle.importKey('raw', enc.encode(secEl.value), { name: 'HMAC', hash }, false, ['sign']);
          const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
          outEl.value = `${data}.${b64u(sig)}`;
        } catch (e) {
          outEl.value = `Error: ${e.message}`;
        }
      };
      island.querySelector('#jwtg-sign').onclick = sign;
      island.querySelector('#jwtg-copy').onclick = () => copyText(outEl.value, island.querySelector('#jwtg-copy'));
      sign();
      return;
    }

    if (path.includes('/dev/json-diff')) {
      island.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-4">
          <div class="grid md:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">JSON A (Original)</label>
              <textarea id="jd-a" rows="9" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--ink)]">{\n  "name": "Hivly",\n  "version": "2.8.4",\n  "private": true,\n  "tools": 820\n}</textarea>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">JSON B (Updated)</label>
              <textarea id="jd-b" rows="9" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--ink)]">{\n  "name": "Hivly",\n  "version": "2.8.5",\n  "private": true,\n  "tools": 830,\n  "clientSide": true\n}</textarea>
            </div>
          </div>
          <div id="jd-out" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 font-mono text-xs space-y-1.5 max-h-[320px] overflow-auto"></div>
        </div>`;
      const aEl = island.querySelector('#jd-a'), bEl = island.querySelector('#jd-b'), outEl = island.querySelector('#jd-out');
      const diffObj = (a, b, prefix = '') => {
        const diffs = [];
        const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
        for (const k of keys) {
          const p = prefix ? `${prefix}.${k}` : k;
          if (!(k in a)) diffs.push({ type: 'add', path: p, val: JSON.stringify(b[k]) });
          else if (!(k in b)) diffs.push({ type: 'rem', path: p, val: JSON.stringify(a[k]) });
          else if (typeof a[k] === 'object' && a[k] && typeof b[k] === 'object' && b[k] && !Array.isArray(a[k]) && !Array.isArray(b[k])) {
            diffs.push(...diffObj(a[k], b[k], p));
          } else if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) {
            diffs.push({ type: 'chg', path: p, oldVal: JSON.stringify(a[k]), newVal: JSON.stringify(b[k]) });
          }
        }
        return diffs;
      };
      const render = () => {
        try {
          const a = JSON.parse(aEl.value), b = JSON.parse(bEl.value);
          const diffs = diffObj(a, b);
          if (!diffs.length) { outEl.innerHTML = '<p class="text-emerald-400">Objects are identical.</p>'; return; }
          outEl.innerHTML = diffs.map(d => {
            if (d.type === 'add') return `<div class="text-emerald-400">+ ${escapeHtml(d.path)}: ${escapeHtml(d.val)}</div>`;
            if (d.type === 'rem') return `<div class="text-rose-400">- ${escapeHtml(d.path)}: ${escapeHtml(d.val)}</div>`;
            return `<div class="text-amber-300">~ ${escapeHtml(d.path)}: ${escapeHtml(d.oldVal)} → ${escapeHtml(d.newVal)}</div>`;
          }).join('');
        } catch (e) {
          outEl.innerHTML = `<p class="text-rose-400">Invalid JSON: ${escapeHtml(e.message)}</p>`;
        }
      };
      aEl.oninput = render; bEl.oninput = render; render();
      return;
    }

    if (path.includes('/dev/svg-to-css')) {
      island.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-4">
          <div class="grid md:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">SVG Markup</label>
              <textarea id="sc-in" rows="8" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--ink)]">&lt;svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#fbbb1f" stroke-width="2"&gt;&lt;polygon points="12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5 12 2"/&gt;&lt;/svg&gt;</textarea>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 flex flex-col items-center justify-center gap-2">
              <span class="text-xs font-bold uppercase text-[var(--muted)]">CSS Background Preview</span>
              <div id="sc-prev" class="w-24 h-24 bg-contain bg-center bg-no-repeat"></div>
            </div>
          </div>
          <div>
            <div class="flex justify-between items-center mb-1"><span class="text-xs font-bold uppercase text-[var(--muted)]">CSS background-image</span><button id="sc-copy" type="button" class="text-xs underline">Copy CSS</button></div>
            <textarea id="sc-out" rows="4" readonly class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--ink)]"></textarea>
          </div>
        </div>`;
      const inEl = island.querySelector('#sc-in'), outEl = island.querySelector('#sc-out'), prevEl = island.querySelector('#sc-prev');
      const render = () => {
        const min = inEl.value.trim().replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').replace(/>\s+</g, '><');
        const encoded = min.replace(/"/g, "'").replace(/%/g, '%25').replace(/#/g, '%23').replace(/{/g, '%7B').replace(/}/g, '%7D').replace(/</g, '%3C').replace(/>/g, '%3E');
        const uri = `url("data:image/svg+xml,${encoded}")`;
        outEl.value = `background-image: ${uri};`;
        prevEl.style.backgroundImage = uri;
      };
      inEl.oninput = render;
      island.querySelector('#sc-copy').onclick = () => copyText(outEl.value, island.querySelector('#sc-copy'));
      render();
      return;
    }

    if (path.includes('/dev/password-strength-checker')) {
      island.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-4">
          <div>
            <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Password (Evaluated 100% Locally)</label>
            <input id="pw-in" type="text" placeholder="Type a password to analyze entropy & crack time..." class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2.5 font-mono text-sm text-[var(--ink)]" />
          </div>
          <div class="h-2.5 w-full rounded-full bg-[var(--bg)] overflow-hidden border border-[var(--rule)]">
            <div id="pw-bar" class="h-full transition-all duration-200 bg-rose-500" style="width:0%"></div>
          </div>
          <div id="pw-stats" class="grid sm:grid-cols-3 gap-3 text-xs font-mono"></div>
        </div>`;
      const inEl = island.querySelector('#pw-in'), barEl = island.querySelector('#pw-bar'), statsEl = island.querySelector('#pw-stats');
      const analyze = () => {
        const s = inEl.value;
        let pool = 0;
        if (/[a-z]/.test(s)) pool += 26;
        if (/[A-Z]/.test(s)) pool += 26;
        if (/[0-9]/.test(s)) pool += 10;
        if (/[^a-zA-Z0-9]/.test(s)) pool += 32;
        const entropy = s.length && pool ? Math.round(s.length * Math.log2(pool)) : 0;
        const pct = Math.min(100, Math.round((entropy / 100) * 100));
        const label = entropy < 35 ? 'Weak' : entropy < 60 ? 'Fair' : entropy < 80 ? 'Strong' : 'Very Strong';
        barEl.style.width = `${pct}%`;
        barEl.className = `h-full transition-all duration-200 ${entropy < 35 ? 'bg-rose-500' : entropy < 60 ? 'bg-amber-500' : 'bg-emerald-500'}`;
        statsEl.innerHTML = `
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3"><div class="text-[var(--muted)]">Strength</div><div class="text-base font-bold mt-0.5">${label}</div></div>
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3"><div class="text-[var(--muted)]">Entropy</div><div class="text-base font-bold mt-0.5">${entropy} bits</div></div>
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3"><div class="text-[var(--muted)]">Length / Pool</div><div class="text-base font-bold mt-0.5">${s.length} chars / ${pool}</div></div>`;
      };
      inEl.oninput = analyze; analyze();
      return;
    }

    if (path.includes('/dev/bitwise-calculator')) {
      island.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-4">
          <div class="grid sm:grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Operand A (Decimal or 0xHex)</label>
              <input id="bw-a" type="text" value="42" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Operator</label>
              <select id="bw-op" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]">
                <option value="AND">AND (&amp;)</option>
                <option value="OR">OR (|)</option>
                <option value="XOR">XOR (^)</option>
                <option value="SHL">Left Shift (&lt;&lt;)</option>
                <option value="SHR">Right Shift (&gt;&gt;)</option>
                <option value="NOT">NOT (~A)</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Operand B</label>
              <input id="bw-b" type="text" value="15" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--ink)]" />
            </div>
          </div>
          <div id="bw-out" class="grid sm:grid-cols-2 gap-3 font-mono text-xs"></div>
        </div>`;
      const aEl = island.querySelector('#bw-a'), bEl = island.querySelector('#bw-b'), opEl = island.querySelector('#bw-op'), outEl = island.querySelector('#bw-out');
      const parseNum = (v) => { const t = v.trim(); return /^0x/i.test(t) ? parseInt(t, 16) : /^0b/i.test(t) ? parseInt(t.slice(2), 2) : parseInt(t, 10); };
      const render = () => {
        const a = parseNum(aEl.value) || 0, b = parseNum(bEl.value) || 0, op = opEl.value;
        const r = op === 'AND' ? (a & b) : op === 'OR' ? (a | b) : op === 'XOR' ? (a ^ b) : op === 'SHL' ? (a << b) : op === 'SHR' ? (a >> b) : (~a);
        const u = r >>> 0;
        outEl.innerHTML = [
          ['Decimal (Signed)', String(r)],
          ['Decimal (Unsigned 32-bit)', String(u)],
          ['Hexadecimal', '0x' + u.toString(16).toUpperCase()],
          ['Binary', '0b' + u.toString(2).padStart(8, '0')]
        ].map(([k, v]) => `<div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3"><div class="text-[var(--muted)]">${k}</div><div class="text-sm font-bold mt-0.5 text-[var(--accent)] break-all">${v}</div></div>`).join('');
      };
      aEl.oninput = render; bEl.oninput = render; opEl.onchange = render; render();
      return;
    }

    if (path.includes('/dev/env-to-json')) {
      island.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-4">
          <div class="flex flex-wrap gap-2">
            <button id="env-to-j" type="button" class="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-ink)]">.env → JSON</button>
            <button id="env-from-j" type="button" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-4 py-2 text-xs font-semibold">JSON → .env</button>
            <button id="env-copy" type="button" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-4 py-2 text-xs font-semibold">Copy Output</button>
          </div>
          <div class="grid md:grid-cols-2 gap-4">
            <textarea id="env-in" rows="9" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--ink)]">PORT=3333\nNODE_ENV=production\nPUBLIC_APP_NAME="Hivly Tools"</textarea>
            <textarea id="env-out" rows="9" readonly class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--ink)]"></textarea>
          </div>
        </div>`;
      const inEl = island.querySelector('#env-in'), outEl = island.querySelector('#env-out');
      const toJson = () => {
        const obj = {};
        inEl.value.split(/\r?\n/).forEach(l => {
          const line = l.trim();
          if (!line || line.startsWith('#')) return;
          const idx = line.indexOf('=');
          if (idx === -1) return;
          const k = line.slice(0, idx).trim();
          let v = line.slice(idx + 1).trim();
          if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
          obj[k] = v;
        });
        outEl.value = JSON.stringify(obj, null, 2);
      };
      island.querySelector('#env-to-j').onclick = toJson;
      island.querySelector('#env-from-j').onclick = () => {
        try {
          const obj = JSON.parse(inEl.value);
          outEl.value = Object.entries(obj).map(([k, v]) => `${k}=${/[\s#]/.test(String(v)) ? JSON.stringify(String(v)) : String(v)}`).join('\n');
        } catch { outEl.value = 'Invalid JSON input.'; }
      };
      island.querySelector('#env-copy').onclick = () => copyText(outEl.value, island.querySelector('#env-copy'));
      toJson();
      return;
    }
  }

  registerSuite('setupDevSuite', setupDevSuite);
  registerSuite('setupPhase4CDevSuite', setupPhase4CDevSuite);
  registerSuite('setupPhase4Dev', setupPhase4Dev);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
