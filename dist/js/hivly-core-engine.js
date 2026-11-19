/**
 * Hivly Universal Client Engine
 * 100% private, client-side, zero-upload in-browser utilities.
 */
(function () {
  'use strict';

  // 1. Neutralize Astro hydration bundle errors
  if (typeof window !== 'undefined') {
    window.Astro = window.Astro || {};
    window.Astro.load = function () { return Promise.resolve(); };
  }

  function getToolContext() {
    const host = window.location.hostname.toLowerCase();
    const path = window.location.pathname.toLowerCase();
    let category = '';
    if (host.includes('.')) {
      const sub = host.split('.')[0];
      if (sub !== 'www' && sub !== 'hivly') category = sub;
    }
    if (!category) {
      const parts = path.split('/').filter(Boolean);
      if (parts.length > 0) category = parts[0];
    }
    return { host, path, category };
  }

  function init() {
    setupCodeMirrorFallbacks();
    setupGlobalUtilities();
    const ctx = getToolContext();

    setupTextSuite(ctx);
    setupFontSuite(ctx);
    setupDevSuite(ctx);
    setupColorSuite(ctx);
    setupTimeSuite(ctx);
    setupMathConvertersSuite(ctx);
    setupDateSuite(ctx);
    setupFinanceHealthSuite(ctx);
    setupQrSuite(ctx);
  }

  // Inject native textarea into empty CodeMirror containers
  function setupCodeMirrorFallbacks() {
    const cms = document.querySelectorAll('.cm-brand');
    cms.forEach((cm, idx) => {
      if (!cm.querySelector('textarea')) {
        const ta = document.createElement('textarea');
        ta.className = 'w-full h-full min-h-[300px] p-4 font-mono text-sm bg-transparent outline-none resize-y text-[var(--ink)] placeholder:text-[var(--muted)]';
        ta.placeholder = idx === 0 ? 'Paste or type content here...' : 'Output will appear here...';
        ta.spellcheck = false;
        cm.appendChild(ta);
      }
    });
  }

  // ------------------------------------------
  // Global Utilities
  // ------------------------------------------
  function setupGlobalUtilities() {
    document.addEventListener('click', function (e) {
      const btn = e.target.closest('button');
      if (!btn) return;
      const txt = (btn.textContent || '').trim();
      if (txt.includes('Bookmark this page')) {
        e.preventDefault();
        alert('Press ' + (navigator.userAgent.includes('Mac') ? 'Cmd + D' : 'Ctrl + D') + ' to bookmark this tool in your browser!');
      }
    });
  }

  function copyText(str, btn) {
    if (!navigator.clipboard) {
      const ta = document.createElement('textarea');
      ta.value = str;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } else {
      navigator.clipboard.writeText(str);
    }
    if (btn) {
      const orig = btn.innerHTML;
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.innerHTML = orig; }, 1500);
    }
  }

  function downloadFile(content, filename, type) {
    const blob = new Blob([content], { type: type || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // ------------------------------------------
  // 1. TEXT SUITE
  // ------------------------------------------
  function setupTextSuite(ctx) {
    const isText = ctx.category === 'text' || ctx.path.includes('/text/') || ctx.host.startsWith('text.');
    if (!isText) return;

    // Word Counter & Character Counter
    if (ctx.path.includes('word-counter') || ctx.path.includes('character-counter')) {
      const wcInput = document.getElementById('wc-input') || document.querySelector('textarea');
      if (wcInput) {
        const statBoxes = document.querySelectorAll('.sm\\:grid-cols-5 > div, .grid-cols-5 > div, .grid-cols-4 > div');
        const clearBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'clear');
        const sampleBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Try a sample') || (b.textContent || '').includes('Sample'));

        function updateCounts() {
          const text = wcInput.value || '';
          const words = text.trim() ? text.trim().split(/\s+/).length : 0;
          const chars = text.length;
          const charsNoSpace = text.replace(/\s+/g, '').length;
          const sents = text.trim() ? text.split(/[.!?]+/).filter(s => s.trim().length).length : 0;
          const paras = text.trim() ? text.split(/\n+/).filter(p => p.trim().length).length : 0;
          const readMins = Math.ceil(words / 200);

          if (statBoxes.length >= 5) {
            const wEl = statBoxes[0].querySelector('.font-bold');
            const cEl = statBoxes[1].querySelector('.font-bold');
            const sEl = statBoxes[2].querySelector('.font-bold');
            const pEl = statBoxes[3].querySelector('.font-bold');
            const rEl = statBoxes[4].querySelector('.font-bold');

            if (wEl) wEl.textContent = words.toLocaleString();
            if (cEl) cEl.textContent = chars.toLocaleString();
            if (sEl) sEl.textContent = sents.toLocaleString();
            if (pEl) pEl.textContent = paras.toLocaleString();
            if (rEl) rEl.textContent = (words ? readMins + ' min' : '0 min');
          } else if (statBoxes.length >= 4) {
            const cEl = statBoxes[0].querySelector('.font-bold');
            const cnEl = statBoxes[1].querySelector('.font-bold');
            const wEl = statBoxes[2].querySelector('.font-bold');
            const pEl = statBoxes[3].querySelector('.font-bold');

            if (cEl) cEl.textContent = chars.toLocaleString();
            if (cnEl) cnEl.textContent = charsNoSpace.toLocaleString();
            if (wEl) wEl.textContent = words.toLocaleString();
            if (pEl) pEl.textContent = paras.toLocaleString();
          }

          if (clearBtn) {
            clearBtn.disabled = text.length === 0;
          }
        }

        wcInput.addEventListener('input', updateCounts);
        updateCounts();

        if (sampleBtn) {
          sampleBtn.addEventListener('click', () => {
            wcInput.value = 'In-browser tools protect your digital privacy because everything is computed on your local CPU. When software runs entirely in client-side WebAssembly and JavaScript, private files, confidential notes, and sensitive data never cross a network wire or touch a remote third-party server.';
            updateCounts();
          });
        }

        if (clearBtn) {
          clearBtn.addEventListener('click', () => {
            wcInput.value = '';
            updateCounts();
          });
        }
      }
    }

    // Case Converter & Text Transforms
    if (ctx.path.includes('case-converter') || ctx.path.includes('slugify') || ctx.path.includes('reverse-text')) {
      const inArea = document.getElementById('case-in') || document.querySelector('textarea');
      if (inArea) {
        const copyBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'copy');
        const clearBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'clear');

        document.querySelectorAll('button').forEach(btn => {
          const label = (btn.textContent || '').trim().toLowerCase();
          btn.addEventListener('click', () => {
            const val = inArea.value;
            if (label === 'upper') inArea.value = val.toUpperCase();
            else if (label === 'lower') inArea.value = val.toLowerCase();
            else if (label === 'title') {
              inArea.value = val.replace(/\w\S*/g, w => w.charAt(0).toUpperCase() + w.substr(1).toLowerCase());
            } else if (label === 'sentence') {
              inArea.value = val.toLowerCase().replace(/(^\s*\w|[\.\!\?]\s*\w)/g, c => c.toUpperCase());
            } else if (label === 'camelcase') {
              inArea.value = val.replace(/[^a-zA-Z0-9]+(.)/g, (m, chr) => chr.toUpperCase()).replace(/^[A-Z]/, c => c.toLowerCase());
            } else if (label === 'snake_case') {
              inArea.value = val.trim().toLowerCase().replace(/[\s\W-]+/g, '_');
            } else if (label === 'kebab-case' || label === 'slug') {
              inArea.value = val.trim().toLowerCase().replace(/[\s\W-]+/g, '-');
            } else if (label.includes('reverse')) {
              inArea.value = val.split('').reverse().join('');
            }
          });
        });

        if (clearBtn) {
          clearBtn.addEventListener('click', () => { inArea.value = ''; });
        }
        if (copyBtn) {
          copyBtn.addEventListener('click', () => copyText(inArea.value, copyBtn));
        }
      }
    }

    // Binary Translator
    if (ctx.path.includes('binary-translator')) {
      const textareas = document.querySelectorAll('textarea');
      if (textareas.length >= 2) {
        textareas[0].addEventListener('input', () => {
          const str = textareas[0].value;
          textareas[1].value = str.split('').map(c => c.charCodeAt(0).toString(2).padStart(8, '0')).join(' ');
        });
        textareas[1].addEventListener('input', () => {
          const bin = textareas[1].value.trim();
          try {
            textareas[0].value = bin.split(/\s+/).map(b => String.fromCharCode(parseInt(b, 2))).join('');
          } catch (e) {}
        });
      }
    }
  }

  // ------------------------------------------
  // 2. FONT SUITE
  // ------------------------------------------
  function setupFontSuite(ctx) {
    const isFont = ctx.category === 'font' || ctx.path.includes('/font/') || ctx.host.startsWith('font.');
    if (!isFont) return;

    const inputArea = document.querySelector('textarea, input[type="text"]');
    if (!inputArea) return;

    const styles = {
      bold: str => str.replace(/[a-zA-Z]/g, c => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 120211 : 120205))),
      italic: str => str.replace(/[a-zA-Z]/g, c => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 120263 : 120257))),
      boldSans: str => str.replace(/[a-zA-Z]/g, c => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 120419 : 120413))),
      italicSans: str => str.replace(/[a-zA-Z]/g, c => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 120471 : 120465))),
      script: str => str.replace(/[a-zA-Z]/g, c => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 120315 : 120309))),
      fraktur: str => str.replace(/[a-zA-Z]/g, c => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 120367 : 120361))),
      double: str => str.replace(/[a-zA-Z]/g, c => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 120159 : 120153))),
      bubble: str => str.replace(/[a-zA-Z]/g, c => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 9333 : 9327))),
      smallCaps: str => {
        const map = { a:'ᴀ', b:'ʙ', c:'ᴄ', d:'ᴅ', e:'ᴇ', f:'ꜰ', g:'ɢ', h:'ʜ', i:'ɪ', j:'ᴊ', k:'ᴋ', l:'ʟ', m:'ᴍ', n:'ɴ', o:'ᴏ', p:'ᴘ', q:'ǫ', r:'ʀ', s:'s', t:'ᴛ', u:'ᴜ', v:'ᴠ', w:'ᴡ', x:'x', y:'ʏ', z:'ᴢ' };
        return str.toLowerCase().split('').map(c => map[c] || c).join('');
      },
      strikethrough: str => str.split('').map(c => c + '\u0336').join('')
    };

    const styleButtons = document.querySelectorAll('button.group, .divide-y > button');
    function updateStyles() {
      const text = inputArea.value || 'Type something fancy';
      styleButtons.forEach((btn, idx) => {
        const previewEl = btn.querySelector('.font-bold, .text-base, .truncate') || btn;
        let transformed = text;
        if (idx === 0) transformed = styles.bold(text);
        else if (idx === 1) transformed = styles.boldSans(text);
        else if (idx === 2) transformed = styles.italic(text);
        else if (idx === 3) transformed = styles.italicSans(text);
        else if (idx === 4) transformed = styles.script(text);
        else if (idx === 5) transformed = styles.fraktur(text);
        else if (idx === 6) transformed = styles.double(text);
        else if (idx === 7) transformed = styles.bubble(text);
        else transformed = styles.smallCaps(text);

        if (previewEl && previewEl !== btn) previewEl.textContent = transformed;
        btn.onclick = () => copyText(transformed, btn);
      });
    }

    inputArea.addEventListener('input', updateStyles);
    updateStyles();

    const clearBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'clear');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        inputArea.value = '';
        updateStyles();
      });
    }
  }

  // ------------------------------------------
  // 3. DEV SUITE
  // ------------------------------------------
  function setupDevSuite(ctx) {
    const isDev = ctx.category === 'dev' || ctx.path.includes('/dev/') || ctx.host.startsWith('dev.');
    if (!isDev) return;

    // Base64 Encode / Decode
    if (ctx.path.includes('base64')) {
      const textareas = document.querySelectorAll('textarea');
      let mode = 'encode';

      const encodeBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Encode');
      const decodeBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Decode');
      const copyBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Copy');
      const downloadBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Download');

      function setMode(newMode) {
        mode = newMode;
        if (encodeBtn && decodeBtn) {
          if (mode === 'encode') {
            encodeBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
            decodeBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          } else {
            decodeBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
            encodeBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          }
        }
        processBase64();
      }

      if (encodeBtn) encodeBtn.addEventListener('click', () => setMode('encode'));
      if (decodeBtn) decodeBtn.addEventListener('click', () => setMode('decode'));

      function processBase64() {
        if (!textareas.length) return;
        const input = textareas[0].value;
        const output = textareas.length > 1 ? textareas[1] : null;
        if (!output) return;

        try {
          if (mode === 'encode') {
            output.value = btoa(unescape(encodeURIComponent(input)));
          } else {
            output.value = decodeURIComponent(escape(atob(input.trim())));
          }
        } catch (e) {
          output.value = mode === 'decode' ? 'Error: Invalid Base64 string' : '';
        }
      }

      if (textareas[0]) textareas[0].addEventListener('input', processBase64);
      if (copyBtn && textareas[1]) {
        copyBtn.addEventListener('click', () => copyText(textareas[1].value, copyBtn));
      }
      if (downloadBtn && textareas[1]) {
        downloadBtn.addEventListener('click', () => {
          downloadFile(textareas[1].value, mode === 'encode' ? 'encoded.txt' : 'decoded.txt');
        });
      }

      // File -> Base64
      const fileInput = document.querySelector('input[type="file"]');
      const fileBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('File → Base64'));
      if (fileBtn && fileInput) {
        fileBtn.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', () => {
          if (fileInput.files && fileInput.files[0]) {
            const reader = new FileReader();
            reader.onload = () => {
              if (textareas[0]) textareas[0].value = reader.result;
              processBase64();
            };
            reader.readAsDataURL(fileInput.files[0]);
          }
        });
      }
    }

    // JSON Formatter
    if (ctx.path.includes('json') || ctx.path.includes('code-formatter')) {
      const textareas = document.querySelectorAll('textarea');
      if (textareas.length) {
        const btnFormat = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').toLowerCase().includes('format'));
        const btnMinify = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').toLowerCase().includes('minify'));
        const btnCopy = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'copy');
        const btnDl = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'download');
        const indentSel = document.querySelector('select');

        function formatJSON(minify) {
          try {
            const parsed = JSON.parse(textareas[0].value);
            const indent = minify ? null : (indentSel && indentSel.value.includes('4') ? 4 : 2);
            const res = JSON.stringify(parsed, null, indent);
            const out = textareas.length > 1 ? textareas[1] : textareas[0];
            out.value = res;
          } catch (err) {
            alert('Invalid JSON: ' + err.message);
          }
        }

        if (btnFormat) btnFormat.addEventListener('click', () => formatJSON(false));
        if (btnMinify) btnMinify.addEventListener('click', () => formatJSON(true));
        if (btnCopy) {
          btnCopy.addEventListener('click', () => {
            const out = textareas.length > 1 ? textareas[1] : textareas[0];
            copyText(out.value, btnCopy);
          });
        }
        if (btnDl) {
          btnDl.addEventListener('click', () => {
            const out = textareas.length > 1 ? textareas[1] : textareas[0];
            downloadFile(out.value, 'data.json', 'application/json');
          });
        }
      }
    }

    // Hash Generator
    if (ctx.path.includes('hash-generator')) {
      const input = document.querySelector('input:not([type="color"]):not([type="file"]):not([type="checkbox"]), textarea');

      async function updateHashes() {
        if (!input) return;
        const val = input.value || '';
        const enc = new TextEncoder().encode(val);

        const sha256Buf = await crypto.subtle.digest('SHA-256', enc);
        const sha256Hex = Array.from(new Uint8Array(sha256Buf)).map(b => b.toString(16).padStart(2, '0')).join('');

        const sha512Buf = await crypto.subtle.digest('SHA-512', enc);
        const sha512Hex = Array.from(new Uint8Array(sha512Buf)).map(b => b.toString(16).padStart(2, '0')).join('');

        const sha1Buf = await crypto.subtle.digest('SHA-1', enc);
        const sha1Hex = Array.from(new Uint8Array(sha1Buf)).map(b => b.toString(16).padStart(2, '0')).join('');

        document.querySelectorAll('input[readonly], div.font-mono').forEach(el => {
          const t = el.value || el.textContent || '';
          if (t.length === 64 || (el.id && el.id.includes('256'))) {
            if (el.tagName === 'INPUT') el.value = sha256Hex; else el.textContent = sha256Hex;
          } else if (t.length === 128 || (el.id && el.id.includes('512'))) {
            if (el.tagName === 'INPUT') el.value = sha512Hex; else el.textContent = sha512Hex;
          } else if (t.length === 40 || (el.id && el.id.includes('1'))) {
            if (el.tagName === 'INPUT') el.value = sha1Hex; else el.textContent = sha1Hex;
          }
        });
      }

      if (input) input.addEventListener('input', updateHashes);
      document.querySelectorAll('button').forEach(btn => {
        if ((btn.textContent || '').trim().toLowerCase() === 'copy') {
          btn.addEventListener('click', () => {
            const parent = btn.closest('div');
            const target = parent ? parent.querySelector('input[readonly], .font-mono') : null;
            if (target) copyText(target.value || target.textContent, btn);
          });
        }
      });
    }

    // UUID Generator
    if (ctx.path.includes('uuid-generator')) {
      const countInput = document.querySelector('input[type="number"]');
      const regenBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Regenerate') || (b.textContent || '').includes('Generate'));
      const copyAllBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Copy all') || (b.textContent || '').includes('Copy'));
      const listContainer = document.querySelector('.divide-y, textarea');

      function generateUUIDs() {
        const count = countInput ? Math.min(Math.max(parseInt(countInput.value, 10) || 1, 1), 100) : 5;
        const uuids = Array.from({ length: count }, () => crypto.randomUUID());

        if (listContainer) {
          if (listContainer.tagName === 'TEXTAREA') {
            listContainer.value = uuids.join('\n');
          } else {
            listContainer.innerHTML = uuids.map(u => `
              <div class="flex items-center justify-between p-3 font-mono text-sm border-b border-[var(--rule)]">
                <span>${u}</span>
                <button type="button" class="text-xs font-semibold text-[var(--accent)] hover:underline" onclick="navigator.clipboard.writeText('${u}')">Copy</button>
              </div>
            `).join('');
          }
        }
      }

      if (regenBtn) regenBtn.addEventListener('click', generateUUIDs);
      if (copyAllBtn && listContainer) {
        copyAllBtn.addEventListener('click', () => {
          const text = listContainer.tagName === 'TEXTAREA' ? listContainer.value : Array.from(listContainer.querySelectorAll('span')).map(s => s.textContent).join('\n');
          copyText(text, copyAllBtn);
        });
      }
      generateUUIDs();
    }
  }

  // ------------------------------------------
  // 4. COLOR SUITE
  // ------------------------------------------
  function setupColorSuite(ctx) {
    const isColor = ctx.category === 'color' || ctx.path.includes('/color/') || ctx.host.startsWith('color.');
    if (!isColor) return;

    const colorInput = document.querySelector('input[type="color"]');
    const hexInput = document.querySelector('input:not([type="color"]):not([type="file"]):not([type="checkbox"])');
    const formatBtns = document.querySelectorAll('button[type="button"]');
    const previewBox = document.querySelector('.aspect-square.rounded-xl, .h-24.w-24.rounded-xl, .h-40');

    function hexToRgb(hex) {
      hex = hex.replace('#', '');
      if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
      const num = parseInt(hex, 16);
      return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
    }

    function rgbToHsl(r, g, b) {
      r /= 255; g /= 255; b /= 255;
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      let h = 0, s = 0, l = (max + min) / 2;
      if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
          case r: h = (g - b) / d + (g < b ? 6 : 0); break;
          case g: h = (b - r) / d + 2; break;
          case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
      }
      return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
    }

    function syncColor(hex) {
      if (!hex.startsWith('#')) hex = '#' + hex;
      if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) return;

      if (colorInput && colorInput.value !== hex) colorInput.value = hex;
      if (hexInput && hexInput.value !== hex) hexInput.value = hex;
      if (previewBox) previewBox.style.backgroundColor = hex;

      const rgb = hexToRgb(hex);
      const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);

      formatBtns.forEach(btn => {
        const t = (btn.textContent || '').trim();
        if (t.startsWith('#')) btn.textContent = hex;
        else if (t.startsWith('rgb(')) btn.textContent = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
        else if (t.startsWith('hsl(')) btn.textContent = `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
        else if (/^\d+,\s*\d+,\s*\d+$/.test(t)) btn.textContent = `${rgb.r}, ${rgb.g}, ${rgb.b}`;
      });
    }

    if (colorInput) colorInput.addEventListener('input', e => syncColor(e.target.value));
    if (hexInput) hexInput.addEventListener('input', e => syncColor(e.target.value));

    formatBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const val = (btn.textContent || '').trim();
        if (val) copyText(val, btn);
      });
    });
  }

  // ------------------------------------------
  // 5. TIME SUITE
  // ------------------------------------------
  function setupTimeSuite(ctx) {
    const isTime = ctx.category === 'time' || ctx.path.includes('/time/') || ctx.host.startsWith('time.');
    if (!isTime) return;

    // Stopwatch
    if (ctx.path.includes('stopwatch')) {
      let timer = null;
      let startTime = 0;
      let elapsed = 0;
      const display = document.querySelector('.tnum.font-bold, .tabular-nums.font-bold, [class*="tnum"]') || document.querySelector('.text-5xl, .text-6xl');
      const startBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Start') || (b.textContent || '').includes('Pause'));
      const lapBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Lap'));
      const resetBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Reset'));

      function formatTime(ms) {
        const totalSecs = Math.floor(ms / 1000);
        const mins = Math.floor(totalSecs / 60);
        const secs = totalSecs % 60;
        const centis = Math.floor((ms % 1000) / 10);
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
      }

      function updateDisplay() {
        if (display) display.textContent = formatTime(elapsed);
      }

      if (startBtn) {
        startBtn.addEventListener('click', () => {
          if (!timer) {
            startTime = Date.now() - elapsed;
            timer = setInterval(() => {
              elapsed = Date.now() - startTime;
              updateDisplay();
            }, 10);
            startBtn.textContent = 'Pause';
            if (resetBtn) resetBtn.disabled = false;
            if (lapBtn) lapBtn.disabled = false;
          } else {
            clearInterval(timer);
            timer = null;
            startBtn.textContent = 'Start';
          }
        });
      }

      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (timer) clearInterval(timer);
          timer = null;
          elapsed = 0;
          updateDisplay();
          if (startBtn) startBtn.textContent = 'Start';
          resetBtn.disabled = true;
          if (lapBtn) lapBtn.disabled = true;
        });
      }
    }

    // Timer / Countdown
    if (ctx.path.includes('timer')) {
      const inputs = document.querySelectorAll('input[type="number"]');
      const startBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Start') || (b.textContent || '').includes('Pause'));
      const resetBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Reset'));
      const presetBtns = Array.from(document.querySelectorAll('button')).filter(b => (b.textContent || '').includes('min'));

      let countdownTimer = null;
      let remainingSecs = 0;

      function updateTimerInputs() {
        if (inputs.length >= 3) {
          const h = Math.floor(remainingSecs / 3600);
          const m = Math.floor((remainingSecs % 3600) / 60);
          const s = remainingSecs % 60;
          inputs[0].value = h;
          inputs[1].value = m;
          inputs[2].value = s;
        }
      }

      presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const mins = parseInt(btn.textContent, 10) || 5;
          remainingSecs = mins * 60;
          updateTimerInputs();
        });
      });

      if (startBtn) {
        startBtn.addEventListener('click', () => {
          if (!countdownTimer) {
            if (inputs.length >= 3) {
              const h = parseInt(inputs[0].value, 10) || 0;
              const m = parseInt(inputs[1].value, 10) || 0;
              const s = parseInt(inputs[2].value, 10) || 0;
              remainingSecs = h * 3600 + m * 60 + s;
            }
            if (remainingSecs <= 0) return;

            countdownTimer = setInterval(() => {
              remainingSecs--;
              updateTimerInputs();
              if (remainingSecs <= 0) {
                clearInterval(countdownTimer);
                countdownTimer = null;
                startBtn.textContent = 'Start';
                alert('Timer finished!');
              }
            }, 1000);
            startBtn.textContent = 'Pause';
          } else {
            clearInterval(countdownTimer);
            countdownTimer = null;
            startBtn.textContent = 'Start';
          }
        });
      }

      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (countdownTimer) clearInterval(countdownTimer);
          countdownTimer = null;
          remainingSecs = 0;
          updateTimerInputs();
          if (startBtn) startBtn.textContent = 'Start';
        });
      }
    }
  }

  // ------------------------------------------
  // 6. MATH & CONVERTERS SUITE
  // ------------------------------------------
  function setupMathConvertersSuite(ctx) {
    const isMath = ctx.category === 'math' || ctx.path.includes('/math/') || ctx.host.startsWith('math.');
    const isConvert = ctx.category === 'convert' || ctx.path.includes('/convert/') || ctx.host.startsWith('convert.');
    if (!isMath && !isConvert) return;

    if (ctx.path.includes('percentage')) {
      const inputs = document.querySelectorAll('input:not([type="checkbox"]):not([type="radio"])');
      const resDisplay = document.querySelector('.text-3xl.font-bold, .text-4xl.font-bold');

      if (inputs.length >= 2 && resDisplay) {
        function calc() {
          const v1 = parseFloat(inputs[0].value) || 0;
          const v2 = parseFloat(inputs[1].value) || 0;
          const res = (v1 / 100) * v2;
          resDisplay.textContent = res.toLocaleString();
        }
        inputs[0].addEventListener('input', calc);
        inputs[1].addEventListener('input', calc);
      }
    }

    if (isConvert) {
      const inputs = document.querySelectorAll('input:not([type="checkbox"]):not([type="radio"])');
      if (inputs.length >= 2) {
        inputs[0].addEventListener('input', () => {
          const val = parseFloat(inputs[0].value);
          if (isNaN(val)) { inputs[1].value = ''; return; }
          if (ctx.path.includes('temp')) {
            inputs[1].value = ((val * 9 / 5) + 32).toFixed(2);
          } else {
            inputs[1].value = (val * 1.60934).toFixed(2);
          }
        });
      }
    }
  }

  // ------------------------------------------
  // 7. DATE SUITE
  // ------------------------------------------
  function setupDateSuite(ctx) {
    const isDate = ctx.category === 'date' || ctx.path.includes('/date/') || ctx.host.startsWith('date.');
    if (!isDate) return;

    if (ctx.path.includes('age-calculator')) {
      const dateInputs = document.querySelectorAll('input[type="date"]');
      const calcBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Calculate'));
      const resDisplay = document.querySelector('.text-3xl.font-bold, .text-4xl.font-bold');

      function computeAge() {
        if (!dateInputs.length || !resDisplay) return;
        const birth = new Date(dateInputs[0].value);
        if (isNaN(birth.getTime())) return;
        const now = new Date();
        let age = now.getFullYear() - birth.getFullYear();
        const m = now.getMonth() - birth.getMonth();
        if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
        resDisplay.textContent = age + ' years old';
      }

      if (calcBtn) calcBtn.addEventListener('click', computeAge);
      if (dateInputs.length) dateInputs[0].addEventListener('change', computeAge);
    }
  }

  // ------------------------------------------
  // 8. FINANCE & HEALTH SUITE
  // ------------------------------------------
  function setupFinanceHealthSuite(ctx) {
    const isHealth = ctx.category === 'health' || ctx.path.includes('/health/') || ctx.host.startsWith('health.');
    const isFinance = ctx.category === 'finance' || ctx.path.includes('/finance/') || ctx.host.startsWith('finance.');
    if (!isHealth && !isFinance) return;

    if (isHealth && ctx.path.includes('bmi')) {
      const inputs = document.querySelectorAll('input:not([type="checkbox"]):not([type="radio"])');
      const resDisplay = document.querySelector('.text-3xl.font-bold, .text-4xl.font-bold');
      if (inputs.length >= 2 && resDisplay) {
        function calcBmi() {
          const h = parseFloat(inputs[0].value) / 100;
          const w = parseFloat(inputs[1].value);
          if (h > 0 && w > 0) {
            const bmi = (w / (h * h)).toFixed(1);
            let cat = 'Normal weight';
            if (bmi < 18.5) cat = 'Underweight';
            else if (bmi >= 25 && bmi < 30) cat = 'Overweight';
            else if (bmi >= 30) cat = 'Obese';
            resDisplay.textContent = `${bmi} (${cat})`;
          }
        }
        inputs[0].addEventListener('input', calcBmi);
        inputs[1].addEventListener('input', calcBmi);
      }
    }

    if (isFinance && (ctx.path.includes('loan') || ctx.path.includes('mortgage'))) {
      const inputs = document.querySelectorAll('input:not([type="checkbox"]):not([type="radio"])');
      const resDisplay = document.querySelector('.text-3xl.font-bold, .text-4xl.font-bold, .tabular-nums');
      if (inputs.length >= 3 && resDisplay) {
        function calcLoan() {
          const p = parseFloat(inputs[0].value) || 0;
          const r = (parseFloat(inputs[1].value) || 0) / 100 / 12;
          const n = (parseFloat(inputs[2].value) || 0) * 12;
          if (p > 0 && r > 0 && n > 0) {
            const monthly = (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
            resDisplay.textContent = '$' + monthly.toFixed(2);
          }
        }
        inputs.forEach(i => i.addEventListener('input', calcLoan));
      }
    }
  }

  // ------------------------------------------
  // 9. QR SUITE & CLIENT-ONLY FALLBACK
  // ------------------------------------------
  function setupQrSuite(ctx) {
    const isQr = ctx.category === 'qr' || ctx.path.includes('/qr/') || ctx.host.startsWith('qr.');
    if (!isQr) return;

    const island = document.querySelector('astro-island');
    if (!island || island.children.length > 0) return;

    island.innerHTML = `
      <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4 shadow-sm">
        <div>
          <label class="block text-sm font-semibold mb-1">Link or text</label>
          <input id="hivly-qr-input" type="text" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm" value="https://hivly.live" placeholder="https://example.com">
        </div>
        <div class="flex flex-col items-center gap-4 pt-4 border-t border-[var(--rule)]">
          <canvas id="hivly-qr-canvas" class="rounded-lg border border-[var(--rule)] bg-white p-2"></canvas>
          <button id="hivly-qr-dl" type="button" class="rounded-lg bg-[var(--accent)] px-5 py-2 font-semibold text-[var(--accent-ink)] hover:opacity-90">
            Download QR Code (PNG)
          </button>
        </div>
      </div>
    `;

    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrious/4.0.2/qrious.min.js';
    s.onload = () => {
      const input = document.getElementById('hivly-qr-input');
      const canvas = document.getElementById('hivly-qr-canvas');
      const dlBtn = document.getElementById('hivly-qr-dl');
      if (!window.QRious || !canvas) return;

      const qr = new window.QRious({
        element: canvas,
        value: input.value,
        size: 260
      });

      input.addEventListener('input', () => {
        qr.set({ value: input.value || 'https://example.com', size: 260 });
      });

      dlBtn.addEventListener('click', () => {
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = 'qrcode.png';
        a.click();
      });
    };
    document.head.appendChild(s);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
