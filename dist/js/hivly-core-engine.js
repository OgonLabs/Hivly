/**
 * Hivly Universal Client Engine
 * 100% private, client-side, zero-upload in-browser utilities.
 */
(function () {
  'use strict';

  // 1. Neutralize Astro hydration bundle errors & suppress tracking popups
  if (typeof window !== 'undefined') {
    window.Astro = window.Astro || {};
    window.Astro.load = function () { return Promise.resolve(); };
    try {
      localStorage.setItem('hivly-consent', 'granted');
    } catch (e) {}
  }

  function getToolContext() {
    const host = window.location.hostname.toLowerCase();
    const path = window.location.pathname.toLowerCase();
    const parts = path.split('/').filter(Boolean);
    let category = '';
    let tool = '';

    if (parts.length === 1) {
      tool = parts[0];
      // Infer category from tool name
      if (/interest|mortgage|loan|apr|cd-|credit|debt|tax|salary|retirement|down-payment|inflation|investment|refinance|savings/i.test(tool)) category = 'finance';
      else if (/calorie|bmi|bmr|tdee|weight|body-fat|water-intake/i.test(tool)) category = 'health';
      else if (/converter|roman-numeral|number-base/i.test(tool)) category = 'convert';
      else if (/counter|case-converter|slugify|reverse-text/i.test(tool)) category = 'text';
      else if (/percentage|fraction|quadratic/i.test(tool)) category = 'math';
      else if (/stopwatch|timer|countdown|clock/i.test(tool)) category = 'time';
      else if (/font|fancy-text|bold-text/i.test(tool)) category = 'font';
      else if (/base64|json-|url-encode|uuid|hash/i.test(tool)) category = 'dev';
      else if (/color|palette|contrast/i.test(tool)) category = 'color';
      else if (/whiteboard|draw|mind-map/i.test(tool)) category = 'draw';
      else if (/qr-/i.test(tool)) category = 'qr';
    } else if (parts.length >= 2) {
      category = parts[0];
      tool = parts[1];
    }

    if (!category && host.includes('.')) {
      const sub = host.split('.')[0];
      if (sub !== 'www' && sub !== 'hivly') category = sub;
    }

    return { host, path, category, tool };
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
    setupConvertSuite(ctx);
    setupMathSuite(ctx);
    setupDateSuite(ctx);
    setupFinanceSuite(ctx);
    setupHealthSuite(ctx);
    setupCookSuite(ctx);
    setupTestBrainSuite(ctx);
    setupFenceSuite(ctx);
    setupToolsSuite(ctx);
    setupQrSuite(ctx);
    setupDrawSuite(ctx);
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

  // Global Utilities (Copy, Download, Bookmarking, Menu Styling & Normalization)
  function setupGlobalUtilities() {
    // Inject menu stylesheet for solid white background, clean contrast, and smooth animation
    if (!document.getElementById('hivly-menu-style')) {
      const style = document.createElement('style');
      style.id = 'hivly-menu-style';
      style.textContent = `
        details.tools-menu > div,
        .tools-menu > div {
          background-color: #ffffff !important;
          background: #ffffff !important;
          color: #111827 !important;
          border-color: #e5e7eb !important;
          box-shadow: 0 20px 50px -12px rgba(15, 30, 55, 0.25), 0 0 0 1px rgba(0, 0, 0, 0.06) !important;
        }
        details.tools-menu[open] > div {
          animation: hivlyMenuFadeIn 0.16s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes hivlyMenuFadeIn {
          from {
            opacity: 0;
            transform: scale(0.97) translateY(-4px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        details.tools-menu > div p,
        .tools-menu > div p {
          color: #4b5563 !important;
          font-weight: 700 !important;
        }
        details.tools-menu > div a,
        .tools-menu > div a {
          color: #111827 !important;
          text-decoration: none !important;
        }
        details.tools-menu > div a:hover,
        .tools-menu > div a:hover {
          background-color: #f3f4f6 !important;
          color: #000000 !important;
        }
        details.tools-menu > div span,
        .tools-menu > div span {
          color: #6b7280 !important;
        }
      `;
      document.head.appendChild(style);
    }

    // Auto-close details.tools-menu when clicking outside
    document.addEventListener('click', function (e) {
      const openMenus = document.querySelectorAll('details.tools-menu[open]');
      openMenus.forEach(menu => {
        if (!menu.contains(e.target)) {
          menu.removeAttribute('open');
        }
      });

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
    if (!str && str !== 0) return;
    str = String(str);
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

  // Safe setter that NEVER overwrites heading elements and completely prevents NaN / Infinity leaks
  function setSafeText(el, val, fallback) {
    if (!el || el.matches('h1, h2, h3, h4, h5, h6')) return;
    if (val === undefined || val === null) {
      el.textContent = fallback !== undefined ? fallback : '—';
      return;
    }
    const str = String(val);
    if (str.includes('NaN') || str.includes('Infinity') || str.includes('undefined') || str.includes('null')) {
      if (fallback !== undefined) {
        el.textContent = fallback;
      } else if (str.startsWith('$')) {
        el.textContent = '$0.00';
      } else if (str.endsWith('%')) {
        el.textContent = '0.00%';
      } else if (str.includes('cal')) {
        el.textContent = '0 cal';
      } else if (str.includes('yr') || str.includes('mo')) {
        el.textContent = '—';
      } else if (str.endsWith('kg') || str.endsWith('L') || str.endsWith('oz') || str.endsWith('cups')) {
        const unit = str.split(' ').pop();
        el.textContent = '0 ' + unit;
      } else {
        el.textContent = '0';
      }
      return;
    }
    el.textContent = str;
  }

  // Universal NaN / Infinity sanitizers
  function safeNum(val, def = 0) {
    if (val === undefined || val === null) return def;
    const n = typeof val === 'number' ? val : parseFloat(String(val).replace(/[^0-9.-]/g, ''));
    return isNaN(n) || !isFinite(n) ? def : n;
  }

  function safeInt(val, def = 0) {
    if (val === undefined || val === null) return def;
    const n = typeof val === 'number' ? Math.floor(val) : parseInt(String(val).replace(/[^0-9-]/g, ''), 10);
    return isNaN(n) || !isFinite(n) ? def : n;
  }

  function formatMoney(n, decimals = 2) {
    const val = safeNum(n, 0);
    return '$' + val.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  }

  function formatMoneyRound(n) {
    const val = safeNum(n, 0);
    return '$' + Math.round(val).toLocaleString('en-US');
  }

  function formatPct(n, dec = 2) {
    const val = safeNum(n, 0);
    return val.toFixed(dec) + '%';
  }

  // ------------------------------------------
  // 1. TEXT SUITE
  // ------------------------------------------
  function setupTextSuite(ctx) {
    const isText = ctx.category === 'text' || ctx.path.includes('/text/') || ctx.host.startsWith('text.') || /counter|case-converter|slugify|reverse/i.test(ctx.path);
    if (!isText) return;

    // Word Counter & Character Counter
    if (ctx.path.includes('word-counter') || ctx.path.includes('character-counter')) {
      const input = document.getElementById('wc-input') ||
                    document.getElementById('cc-input') ||
                    document.querySelector('textarea');
      if (input) {
        const island = document.querySelector('astro-island') || document;
        const statBoxes = island.querySelectorAll('.grid > div');
        const clearBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'clear');
        const sampleBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').toLowerCase().includes('sample'));

        // Twitter and SMS progress bars
        const twitterMeter = Array.from(island.querySelectorAll('div')).find(d => (d.textContent || '').includes('X / Twitter'));
        const smsMeter = Array.from(island.querySelectorAll('div')).find(d => (d.textContent || '').includes('SMS'));

        function updateCounts() {
          const text = input.value || '';
          const words = text.trim() ? text.trim().split(/\s+/).length : 0;
          const chars = text.length;
          const charsNoSpace = text.replace(/\s+/g, '').length;
          const sents = text.trim() ? text.split(/[.!?]+/).filter(s => s.trim().length).length : 0;
          const lines = text ? text.split(/\r\n|\r|\n/).length : 0;
          const paras = text.trim() ? text.split(/\n+/).filter(p => p.trim().length).length : 0;
          const readMins = Math.ceil(words / 200);

          if (ctx.path.includes('character-counter')) {
            // Character Counter: 4 stat boxes
            if (statBoxes.length >= 4) {
              const b0 = statBoxes[0].querySelector('.font-bold');
              const b1 = statBoxes[1].querySelector('.font-bold');
              const b2 = statBoxes[2].querySelector('.font-bold');
              const b3 = statBoxes[3].querySelector('.font-bold');
              setSafeText(b0, chars.toLocaleString());
              setSafeText(b1, charsNoSpace.toLocaleString());
              setSafeText(b2, words.toLocaleString());
              setSafeText(b3, lines.toLocaleString());
            }

            // Twitter meter (280 chars)
            if (twitterMeter) {
              const numSpan = twitterMeter.querySelector('.font-mono');
              const bar = twitterMeter.querySelector('.transition-\\[width\\]');
              if (numSpan) numSpan.textContent = `${chars} / 280`;
              if (bar) bar.style.width = `${Math.min(100, (chars / 280) * 100)}%`;
            }

            // SMS meter (160 chars per segment)
            if (smsMeter) {
              const segs = Math.max(1, Math.ceil(chars / 160));
              const segChars = chars % 160 || (chars > 0 ? 160 : 0);
              const titleSpan = smsMeter.querySelector('.font-semibold');
              const numSpan = smsMeter.querySelector('.font-mono');
              const bar = smsMeter.querySelector('.transition-\\[width\\]');
              if (titleSpan) titleSpan.textContent = `SMS (${segs} segment${segs > 1 ? 's' : ''})`;
              if (numSpan) numSpan.textContent = `${chars} / ${segs * 160}`;
              if (bar) bar.style.width = `${Math.min(100, (segChars / 160) * 100)}%`;
            }
          } else {
            // Word Counter: 5 stat boxes
            if (statBoxes.length >= 5) {
              const wEl = statBoxes[0].querySelector('.font-bold');
              const cEl = statBoxes[1].querySelector('.font-bold');
              const sEl = statBoxes[2].querySelector('.font-bold');
              const pEl = statBoxes[3].querySelector('.font-bold');
              const rEl = statBoxes[4].querySelector('.font-bold');

              setSafeText(wEl, words.toLocaleString());
              setSafeText(cEl, chars.toLocaleString());
              setSafeText(sEl, sents.toLocaleString());
              setSafeText(pEl, paras.toLocaleString());
              setSafeText(rEl, words ? `${readMins} min` : '0 min');
            }
          }

          if (clearBtn) clearBtn.disabled = text.length === 0;
        }

        input.addEventListener('input', updateCounts);
        updateCounts();

        if (sampleBtn) {
          sampleBtn.addEventListener('click', () => {
            input.value = 'In-browser tools protect your digital privacy because everything is computed on your local CPU. When software runs entirely in client-side WebAssembly and JavaScript, private files, confidential notes, and sensitive data never cross a network wire or touch a remote third-party server.';
            updateCounts();
          });
        }
        if (clearBtn) {
          clearBtn.addEventListener('click', () => {
            input.value = '';
            updateCounts();
          });
        }
      }
    }

    // Case Converter & Slugify & Reverse Text
    if (ctx.path.includes('case-converter') || ctx.path.includes('slugify') || ctx.path.includes('reverse-text')) {
      const textareas = document.querySelectorAll('textarea');
      const inArea = document.getElementById('case-in') || textareas[0];
      const outArea = textareas.length > 1 ? textareas[1] : inArea;
      let currentMode = 'upper';

      const modeBtns = Array.from(document.querySelectorAll('button')).filter(b => {
        const t = (b.textContent || '').trim().toLowerCase();
        return ['upper', 'lower', 'title', 'sentence', 'camelcase', 'snake_case', 'kebab-case', 'reverse'].includes(t);
      });

      function transform(text, mode) {
        if (!text) return '';
        switch (mode) {
          case 'upper': return text.toUpperCase();
          case 'lower': return text.toLowerCase();
          case 'title': return text.replace(/\w\S*/g, w => w.charAt(0).toUpperCase() + w.substr(1).toLowerCase());
          case 'sentence': return text.toLowerCase().replace(/(^\s*\w|[\.\!\?]\s*\w)/g, c => c.toUpperCase());
          case 'camelcase': return text.replace(/[^a-zA-Z0-9]+(.)/g, (m, chr) => chr.toUpperCase()).replace(/^[A-Z]/, c => c.toLowerCase());
          case 'snake_case': return text.trim().toLowerCase().replace(/[\s\W-]+/g, '_');
          case 'kebab-case': return text.trim().toLowerCase().replace(/[\s\W-]+/g, '-');
          case 'reverse': return text.split('').reverse().join('');
          default: return text;
        }
      }

      function updateCase() {
        if (!inArea) return;
        const val = inArea.value;
        const res = transform(val, currentMode);
        if (outArea && outArea !== inArea) {
          outArea.value = res;
        } else if (inArea) {
          inArea.value = res;
        }
      }

      modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          currentMode = (btn.textContent || '').trim().toLowerCase();
          modeBtns.forEach(b => {
            b.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ' +
              (b === btn ? 'bg-[var(--accent)] text-[var(--accent-ink)]' : 'text-[var(--muted)] hover:text-[var(--ink)]');
            b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
          });
          updateCase();
        });
      });

      if (inArea) inArea.addEventListener('input', updateCase);

      const clearBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'clear');
      const copyBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'copy');

      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          if (inArea) inArea.value = '';
          if (outArea) outArea.value = '';
          updateCase();
        });
      }
      if (copyBtn) {
        copyBtn.addEventListener('click', () => {
          const val = outArea ? outArea.value : (inArea ? inArea.value : '');
          copyText(val, copyBtn);
        });
      }
      updateCase();
    }
  }

  // ------------------------------------------
  // 2. CONVERT SUITE (Universal Unit Converters)
  // ------------------------------------------
  function setupConvertSuite(ctx) {
    const isConvert = ctx.category === 'convert' || ctx.path.includes('/convert/') || ctx.host.startsWith('convert.') || /converter|roman-numeral|number-base/i.test(ctx.path);
    if (!isConvert) return;

    // 1. Number base converter
    if (ctx.path.includes('number-base-converter')) {
      const island = document.querySelector('astro-island[component-url*="NumberBaseConverter"]') ||
                     document.querySelector('[aria-label="Number Base Converter"]') ||
                     document;
      const rows = island.querySelectorAll('.space-y-px > div, .bg-\\[var\\(--rule\\)\\] > div');
      if (rows.length >= 4) {
        const baseMap = { 0: 2, 1: 8, 2: 10, 3: 16 };
        const inputs = Array.from(rows).map(r => r.querySelector('input'));
        const copyBtns = Array.from(rows).map(r => r.querySelector('button'));

        function syncBases(sourceIdx) {
          const srcInput = inputs[sourceIdx];
          const raw = srcInput.value.trim();
          if (!raw) {
            inputs.forEach(inp => { if (inp !== srcInput) inp.value = ''; });
            return;
          }
          try {
            const base = baseMap[sourceIdx];
            const clean = base === 16 ? raw.replace(/^0x/i, '') :
                          base === 2 ? raw.replace(/^0b/i, '') :
                          base === 8 ? raw.replace(/^0o/i, '') : raw;
            const n = BigInt(base === 16 ? '0x' + clean : base === 2 ? '0b' + clean : base === 8 ? '0o' + clean : clean);
            inputs.forEach((inp, idx) => {
              if (idx === sourceIdx) return;
              if (idx === 0) inp.value = n.toString(2);
              else if (idx === 1) inp.value = n.toString(8);
              else if (idx === 2) inp.value = n.toString(10);
              else if (idx === 3) inp.value = n.toString(16).toUpperCase();
            });
          } catch (e) {}
        }

        inputs.forEach((inp, idx) => {
          if (!inp) return;
          inp.addEventListener('input', () => syncBases(idx));
        });

        copyBtns.forEach((btn, idx) => {
          if (!btn) return;
          btn.addEventListener('click', () => {
            const val = inputs[idx]?.value || '';
            copyText(val, btn);
          });
        });
      }
      return;
    }

    // 2. Roman Numeral Converter
    if (ctx.path.includes('roman-numeral-converter')) {
      const island = document.querySelector('astro-island[component-url*="RomanNumeralConverter"]') ||
                     document.querySelector('[aria-label="Roman Numeral Converter"]') ||
                     document;
      const swapBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Swap'));
      const copyBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Copy'));
      const headerTitle = island.querySelector('.text-sm.font-semibold.text-\\[var\\(--muted\\)\\]');
      const labels = island.querySelectorAll('label');
      const input = island.querySelector('input');
      const outSpan = island.querySelector('.bg-\\[var\\(--tint-amber\\)\\] span') ||
                      island.querySelector('.break-words');

      let toRomanMode = true;

      const romanMap = [
        [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'],
        [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
      ];
      function toRoman(num) {
        if (isNaN(num) || num < 1 || num > 3999) return 'Out of range (1–3999)';
        let res = '';
        for (const [val, sym] of romanMap) {
          while (num >= val) { res += sym; num -= val; }
        }
        return res;
      }
      function fromRoman(str) {
        const vals = { M:1000, D:500, C:100, L:50, X:10, V:5, I:1 };
        let clean = str.trim().toUpperCase();
        if (!clean || !/^[MDCLXVI]+$/.test(clean)) return 'Invalid';
        let res = 0, prev = 0;
        for (let i = clean.length - 1; i >= 0; i--) {
          const cur = vals[clean[i]] || 0;
          if (cur < prev) res -= cur; else { res += cur; prev = cur; }
        }
        return (res >= 1 && res <= 3999) ? res.toString() : 'Invalid';
      }

      function updateRoman() {
        if (!input || !outSpan) return;
        const val = input.value.trim();
        if (!val) { outSpan.textContent = '—'; return; }
        if (toRomanMode) {
          const num = parseInt(val, 10);
          outSpan.textContent = toRoman(num);
        } else {
          outSpan.textContent = fromRoman(val);
        }
      }

      if (input) input.addEventListener('input', updateRoman);

      if (swapBtn) {
        swapBtn.addEventListener('click', () => {
          toRomanMode = !toRomanMode;
          if (headerTitle) headerTitle.textContent = toRomanMode ? 'Number → Roman' : 'Roman → Number';
          if (labels.length >= 2) {
            labels[0].textContent = toRomanMode ? 'Number (1–3999)' : 'Roman numeral (I, V, X, L, C, D, M)';
            labels[1].textContent = toRomanMode ? 'Roman numeral' : 'Number';
          }
          if (input && outSpan) {
            const currentOut = outSpan.textContent;
            if (currentOut && currentOut !== '—' && !currentOut.includes('Invalid') && !currentOut.includes('Out of range')) {
              input.value = currentOut;
            } else {
              input.value = toRomanMode ? '2026' : 'MMXXVI';
            }
            updateRoman();
          }
        });
      }

      if (copyBtn && outSpan) {
        copyBtn.addEventListener('click', () => copyText(outSpan.textContent, copyBtn));
      }

      updateRoman();
      return;
    }

    // 3. Standard Unit Converters
    const UNIT_DEFINITIONS = {
      'length-converter': {
        mm: { name: 'Millimetre', symbol: 'mm', factor: 0.001 },
        cm: { name: 'Centimetre', symbol: 'cm', factor: 0.01 },
        m: { name: 'Metre', symbol: 'm', factor: 1 },
        km: { name: 'Kilometre', symbol: 'km', factor: 1000 },
        in: { name: 'Inch', symbol: 'in', factor: 0.0254 },
        ft: { name: 'Foot', symbol: 'ft', factor: 0.3048 },
        yd: { name: 'Yard', symbol: 'yd', factor: 0.9144 },
        mi: { name: 'Mile', symbol: 'mi', factor: 1609.344 },
        nmi: { name: 'Nautical mile', symbol: 'nmi', factor: 1852 }
      },
      'temperature-converter': {
        c: { name: 'Celsius', symbol: '°C' },
        f: { name: 'Fahrenheit', symbol: '°F' },
        k: { name: 'Kelvin', symbol: 'K' }
      },
      'weight-converter': {
        mg: { name: 'Milligram', symbol: 'mg', factor: 1e-6 },
        g: { name: 'Gram', symbol: 'g', factor: 0.001 },
        kg: { name: 'Kilogram', symbol: 'kg', factor: 1 },
        t: { name: 'Tonne', symbol: 't', factor: 1000 },
        oz: { name: 'Ounce', symbol: 'oz', factor: 0.028349523125 },
        lb: { name: 'Pound', symbol: 'lb', factor: 0.45359237 },
        st: { name: 'Stone', symbol: 'st', factor: 6.35029318 }
      },
      'volume-converter': {
        ml: { name: 'Millilitre', symbol: 'ml', factor: 0.001 },
        l: { name: 'Litre', symbol: 'L', factor: 1 },
        m3: { name: 'Cubic metre', symbol: 'm³', factor: 1000 },
        tsp: { name: 'Teaspoon (US)', symbol: 'tsp', factor: 0.00492892159375 },
        tbsp: { name: 'Tablespoon (US)', symbol: 'tbsp', factor: 0.01478676478125 },
        floz_us: { name: 'Fluid ounce (US)', symbol: 'fl oz', factor: 0.0295735295625 },
        cup_us: { name: 'Cup (US)', symbol: 'cup', factor: 0.2365882365 },
        pt_us: { name: 'Pint (US)', symbol: 'pt', factor: 0.473176473 },
        qt_us: { name: 'Quart (US)', symbol: 'qt', factor: 0.946352946 },
        gal_us: { name: 'Gallon (US)', symbol: 'gal', factor: 3.785411784 },
        gal_uk: { name: 'Gallon (UK)', symbol: 'gal (UK)', factor: 4.54609 }
      },
      'area-converter': {
        cm2: { name: 'Square centimetre', symbol: 'cm²', factor: 0.0001 },
        m2: { name: 'Square metre', symbol: 'm²', factor: 1 },
        ha: { name: 'Hectare', symbol: 'ha', factor: 10000 },
        km2: { name: 'Square kilometre', symbol: 'km²', factor: 1000000 },
        in2: { name: 'Square inch', symbol: 'in²', factor: 0.00064516 },
        ft2: { name: 'Square foot', symbol: 'ft²', factor: 0.09290304 },
        yd2: { name: 'Square yard', symbol: 'yd²', factor: 0.83612736 },
        acre: { name: 'Acre', symbol: 'ac', factor: 4046.8564224 },
        mi2: { name: 'Square mile', symbol: 'mi²', factor: 2589988.110336 }
      },
      'speed-converter': {
        mps: { name: 'Metre per second', symbol: 'm/s', factor: 1 },
        kmh: { name: 'Kilometre per hour', symbol: 'km/h', factor: 1 / 3.6 },
        mph: { name: 'Mile per hour', symbol: 'mph', factor: 0.44704 },
        fts: { name: 'Foot per second', symbol: 'ft/s', factor: 0.3048 },
        knot: { name: 'Knot', symbol: 'kn', factor: 1852 / 3600 }
      },
      'pressure-converter': {
        pa: { name: 'Pascal', symbol: 'Pa', factor: 1 },
        kpa: { name: 'Kilopascal', symbol: 'kPa', factor: 1000 },
        bar: { name: 'Bar', symbol: 'bar', factor: 100000 },
        psi: { name: 'Pound per sq inch', symbol: 'psi', factor: 6894.757293168 },
        atm: { name: 'Atmosphere', symbol: 'atm', factor: 101325 },
        mmhg: { name: 'Millimetre of mercury', symbol: 'mmHg', factor: 133.322387415 },
        torr: { name: 'Torr', symbol: 'Torr', factor: 133.322368421 }
      },
      'energy-converter': {
        j: { name: 'Joule', symbol: 'J', factor: 1 },
        kj: { name: 'Kilojoule', symbol: 'kJ', factor: 1000 },
        cal: { name: 'Calorie', symbol: 'cal', factor: 4.184 },
        kcal: { name: 'Kilocalorie', symbol: 'kcal', factor: 4184 },
        wh: { name: 'Watt-hour', symbol: 'Wh', factor: 3600 },
        kwh: { name: 'Kilowatt-hour', symbol: 'kWh', factor: 3600000 },
        btu: { name: 'British thermal unit', symbol: 'BTU', factor: 1055.05585262 },
        ftlb: { name: 'Foot-pound', symbol: 'ft·lb', factor: 1.3558179483314004 }
      },
      'power-converter': {
        w: { name: 'Watt', symbol: 'W', factor: 1 },
        kw: { name: 'Kilowatt', symbol: 'kW', factor: 1000 },
        mw: { name: 'Megawatt', symbol: 'MW', factor: 1000000 },
        hp: { name: 'Horsepower (mech)', symbol: 'hp', factor: 745.69987158227022 },
        ps: { name: 'Metric horsepower', symbol: 'PS', factor: 735.49875 },
        btuh: { name: 'BTU per hour', symbol: 'BTU/h', factor: 0.29307107 }
      },
      'data-storage-converter': {
        bit: { name: 'Bit', symbol: 'b', factor: 0.125 },
        byte: { name: 'Byte', symbol: 'B', factor: 1 },
        kb: { name: 'Kilobyte', symbol: 'KB', factor: 1000 },
        mb: { name: 'Megabyte', symbol: 'MB', factor: 1000000 },
        gb: { name: 'Gigabyte', symbol: 'GB', factor: 1e9 },
        tb: { name: 'Terabyte', symbol: 'TB', factor: 1e12 },
        pb: { name: 'Petabyte', symbol: 'PB', factor: 1e15 },
        kib: { name: 'Kibibyte', symbol: 'KiB', factor: 1024 },
        mib: { name: 'Mebibyte', symbol: 'MiB', factor: 1048576 },
        gib: { name: 'Gibibyte', symbol: 'GiB', factor: 1073741824 },
        tib: { name: 'Tebibyte', symbol: 'TiB', factor: 1099511627776 }
      },
      'time-converter': {
        ms: { name: 'Millisecond', symbol: 'ms', factor: 0.001 },
        s: { name: 'Second', symbol: 's', factor: 1 },
        min: { name: 'Minute', symbol: 'min', factor: 60 },
        h: { name: 'Hour', symbol: 'h', factor: 3600 },
        day: { name: 'Day', symbol: 'd', factor: 86400 },
        week: { name: 'Week', symbol: 'wk', factor: 604800 },
        month: { name: 'Month (avg)', symbol: 'mo', factor: 2629800 },
        year: { name: 'Year (365.25 d)', symbol: 'yr', factor: 31557600 }
      },
      'angle-converter': {
        deg: { name: 'Degree', symbol: '°', factor: 1 },
        rad: { name: 'Radian', symbol: 'rad', factor: 180 / Math.PI },
        grad: { name: 'Gradian', symbol: 'grad', factor: 0.9 },
        turn: { name: 'Turn', symbol: 'turn', factor: 360 },
        arcmin: { name: 'Arcminute', symbol: '′', factor: 1 / 60 },
        arcsec: { name: 'Arcsecond', symbol: '″', factor: 1 / 3600 }
      },
      'fuel-economy-converter': {
        l100km: { name: 'Litres per 100 km', symbol: 'L/100km' },
        kml: { name: 'Kilometres per litre', symbol: 'km/L' },
        mpg_us: { name: 'Miles per gallon (US)', symbol: 'mpg' },
        mpg_uk: { name: 'Miles per gallon (UK)', symbol: 'mpg (UK)' }
      }
    };

    function convertTemp(val, fromCode, toCode) {
      if (fromCode === toCode) return val;
      let c = val;
      if (fromCode === 'f') c = (val - 32) * (5 / 9);
      else if (fromCode === 'k') c = val - 273.15;

      if (toCode === 'f') return (c * 9 / 5) + 32;
      if (toCode === 'k') return c + 273.15;
      return c;
    }

    function convertFuel(val, fromCode, toCode) {
      if (fromCode === toCode) return val;
      if (val <= 0) return 0;
      let kml = val;
      if (fromCode === 'l100km') kml = 100 / val;
      else if (fromCode === 'mpg_us') kml = val / 2.35214583;
      else if (fromCode === 'mpg_uk') kml = val / 2.824809363;

      if (toCode === 'l100km') return 100 / kml;
      if (toCode === 'mpg_us') return kml * 2.35214583;
      if (toCode === 'mpg_uk') return kml * 2.824809363;
      return kml;
    }

    function formatNumber(num) {
      if (num === 0) return '0';
      if (isNaN(num)) return '0';
      const abs = Math.abs(num);
      if (abs < 0.000001 || abs >= 1e11) {
        return num.toExponential(6).replace(/\.?0+e/, 'e');
      }
      let precision = 8;
      if (abs >= 1000) precision = 6;
      if (abs >= 100000) precision = 4;
      const rounded = Number(num.toPrecision(precision));
      const str = rounded.toString();
      const parts = str.split('.');
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return parts.join('.');
    }

    let toolSlug = Object.keys(UNIT_DEFINITIONS).find(k => ctx.path.includes(k));
    if (!toolSlug) {
      const firstSel = document.querySelector('select');
      if (firstSel) {
        const optVal = firstSel.options[0]?.value;
        for (const [slug, defs] of Object.entries(UNIT_DEFINITIONS)) {
          if (optVal && defs[optVal]) {
            toolSlug = slug;
            break;
          }
        }
      }
    }
    if (!toolSlug || !UNIT_DEFINITIONS[toolSlug]) return;
    const unitsTable = UNIT_DEFINITIONS[toolSlug];

    const island = document.querySelector('astro-island[component-url*="UnitConverter"]') ||
                   document.querySelector('[aria-label$="Converter"]') ||
                   document.querySelector('main');
    if (!island) return;

    const inputVal = island.querySelector('input[type="number"], input:not([type="checkbox"])');
    const selects = island.querySelectorAll('select');
    if (!inputVal || selects.length < 2) return;

    const fromSel = selects[0];
    const toSel = selects[1];

    const toBox = island.querySelector('.bg-\\[var\\(--tint-amber\\)\\]');
    const toValSpan = toBox ? toBox.querySelector('span:first-child') : null;
    const toBadgeSpan = toBox ? toBox.querySelector('span:last-child') : null;

    const formulaBox = island.querySelector('.border-t.border-\\[var\\(--rule\\)\\].bg-\\[var\\(--card\\)\\]');
    const formulaMuted = formulaBox ? formulaBox.querySelector('span.text-\\[var\\(--muted\\)\\]') : null;
    const copyBtn = formulaBox ? formulaBox.querySelector('button') : null;

    const swapBtns = Array.from(island.querySelectorAll('button')).filter(b => {
      const text = (b.textContent || '').trim();
      const label = b.getAttribute('aria-label') || '';
      return text === 'Swap' || label.includes('Swap');
    });

    const allUnitsHeader = island.querySelector('.border-t.border-\\[var\\(--rule\\)\\] p');
    const allUnitsGrid = island.querySelector('.border-t.border-\\[var\\(--rule\\)\\] .grid');
    const allUnitsCards = allUnitsGrid ? Array.from(allUnitsGrid.children) : [];

    function runUnitConversion() {
      const rawVal = inputVal.value;
      const val = parseFloat(rawVal);
      if (isNaN(val)) {
        if (toValSpan) toValSpan.textContent = '0';
        return;
      }

      const fromCode = fromSel.value;
      const toCode = toSel.value;
      const fromDef = unitsTable[fromCode] || { name: fromCode, symbol: fromCode, factor: 1 };
      const toDef = unitsTable[toCode] || { name: toCode, symbol: toCode, factor: 1 };

      let converted = val;
      if (toolSlug === 'temperature-converter') {
        converted = convertTemp(val, fromCode, toCode);
      } else if (toolSlug === 'fuel-economy-converter') {
        converted = convertFuel(val, fromCode, toCode);
      } else {
        converted = (val * fromDef.factor) / toDef.factor;
      }

      const formatted = formatNumber(converted);
      if (toValSpan) toValSpan.textContent = formatted;
      if (toBadgeSpan) toBadgeSpan.textContent = toDef.symbol;

      if (formulaMuted) {
        formulaMuted.innerHTML = `${rawVal} ${fromDef.symbol} = <span class="font-semibold text-[var(--ink)]">${formatted} ${toDef.symbol}</span>`;
      }

      if (allUnitsHeader) {
        allUnitsHeader.textContent = `${rawVal} ${fromDef.symbol} in every unit`;
      }

      allUnitsCards.forEach(card => {
        const nameSpan = card.querySelector('span.text-sm');
        const valSpan = card.querySelector('span.font-\\[var\\(--font-mono\\)\\]');
        if (!nameSpan || !valSpan) return;

        const uName = nameSpan.textContent.trim().toLowerCase();
        const foundEntry = Object.entries(unitsTable).find(([code, d]) => {
          return d.name.toLowerCase() === uName || uName.includes(d.name.toLowerCase());
        });

        if (foundEntry) {
          const [uCode, uDef] = foundEntry;
          let cardVal = val;
          if (toolSlug === 'temperature-converter') {
            cardVal = convertTemp(val, fromCode, uCode);
          } else if (toolSlug === 'fuel-economy-converter') {
            cardVal = convertFuel(val, fromCode, uCode);
          } else {
            cardVal = (val * fromDef.factor) / uDef.factor;
          }
          const cardFormatted = formatNumber(cardVal);
          valSpan.innerHTML = `${cardFormatted} <span class="text-[var(--muted)]">${uDef.symbol}</span>`;

          if (uCode === toCode) {
            card.className = 'flex items-baseline justify-between gap-2 px-4 py-2.5 bg-[var(--tint-amber)]';
          } else {
            card.className = 'flex items-baseline justify-between gap-2 bg-[var(--card)] px-4 py-2.5';
          }
        }
      });
    }

    inputVal.addEventListener('input', runUnitConversion);
    fromSel.addEventListener('change', runUnitConversion);
    toSel.addEventListener('change', runUnitConversion);

    swapBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const prevFrom = fromSel.value;
        fromSel.value = toSel.value;
        toSel.value = prevFrom;
        runUnitConversion();
      });
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const copyTextContent = toValSpan ? toValSpan.textContent : '';
        copyText(copyTextContent, copyBtn);
      });
    }

    runUnitConversion();
  }

  // ------------------------------------------
  // 3. MATH SUITE
  // ------------------------------------------
  function setupMathSuite(ctx) {
    const isMath = ctx.category === 'math' || ctx.path.includes('/math/') || ctx.host.startsWith('math.') || /percentage|fraction|quadratic/i.test(ctx.path);
    if (!isMath) return;

    const island = document.querySelector('astro-island') || document;

    // Percentage Calculator
    if (ctx.path.includes('percentage')) {
      const modeBtns = Array.from(island.querySelectorAll('button')).filter(b => (b.textContent || '').includes('%'));
      const inputs = island.querySelectorAll('input:not([type="checkbox"]):not([type="radio"])');
      const resDisplay = island.querySelector('.text-3xl.font-bold, .text-4xl.font-bold, .tabular-nums');
      const formulaDisplay = island.querySelector('.text-xs.text-\\[var\\(--muted\\)\\], p.text-sm');
      let mode = 0;

      modeBtns.forEach((btn, idx) => {
        btn.addEventListener('click', () => {
          mode = idx;
          modeBtns.forEach(b => {
            b.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ' +
              (b === btn ? 'bg-[var(--accent)] text-[var(--accent-ink)]' : 'text-[var(--muted)] hover:text-[var(--ink)]');
          });
          calcPercentage();
        });
      });

      function calcPercentage() {
        if (inputs.length < 2 || !resDisplay) return;
        const v1 = parseFloat(inputs[0].value) || 0;
        const v2 = parseFloat(inputs[1].value) || 0;
        let res = 0, formula = '';

        if (mode === 0) {
          res = (v1 / 100) * v2;
          formula = `${v1}% × ${v2} = ${v1} ÷ 100 × ${v2} = ${res}`;
        } else if (mode === 1) {
          res = v2 !== 0 ? (v1 / v2) * 100 : 0;
          formula = `${v1} ÷ ${v2} × 100 = ${res.toFixed(2)}%`;
        } else {
          res = v1 !== 0 ? ((v2 - v1) / v1) * 100 : 0;
          formula = `(${v2} - ${v1}) ÷ ${v1} × 100 = ${res.toFixed(2)}%`;
        }
        setSafeText(resDisplay, Number(res.toFixed(4)).toString());
        if (formulaDisplay) formulaDisplay.textContent = formula;
      }

      inputs.forEach(i => i.addEventListener('input', calcPercentage));
      calcPercentage();
    }

    // Fraction Calculator
    if (ctx.path.includes('fraction')) {
      const inputs = island.querySelectorAll('input[type="number"]');
      const opBtns = Array.from(island.querySelectorAll('button')).filter(b => ['+', '−', '×', '÷', '-', '*', '/'].includes((b.textContent || '').trim()));
      const resDisplay = island.querySelector('.text-3xl.font-bold, .text-4xl.font-bold, .tabular-nums');
      let op = '+';

      opBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          op = btn.textContent.trim();
          calcFraction();
        });
      });

      function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }

      function calcFraction() {
        if (inputs.length < 4 || !resDisplay) return;
        const n1 = parseInt(inputs[0].value, 10) || 0;
        const d1 = parseInt(inputs[1].value, 10) || 1;
        const n2 = parseInt(inputs[2].value, 10) || 0;
        const d2 = parseInt(inputs[3].value, 10) || 1;

        let num = 0, den = d1 * d2;
        if (op === '+' || op === 'add') num = n1 * d2 + n2 * d1;
        else if (op === '−' || op === '-' || op === 'sub') num = n1 * d2 - n2 * d1;
        else if (op === '×' || op === '*' || op === 'mul') { num = n1 * n2; den = d1 * d2; }
        else if (op === '÷' || op === '/' || op === 'div') { num = n1 * d2; den = d1 * n2; }

        if (den === 0) { setSafeText(resDisplay, 'Undefined'); return; }
        const g = Math.abs(gcd(num, den));
        num /= g; den /= g;
        if (den < 0) { num = -num; den = -den; }

        setSafeText(resDisplay, den === 1 ? `${num}` : `${num}/${den} (${(num / den).toFixed(3)})`);
      }

      inputs.forEach(i => i.addEventListener('input', calcFraction));
      calcFraction();
    }

    // Quadratic Formula
    if (ctx.path.includes('quadratic')) {
      const inputs = island.querySelectorAll('input[type="number"]');
      const resDisplay = island.querySelector('.text-2xl.font-bold, .text-3xl.font-bold, .tabular-nums');
      if (inputs.length >= 3 && resDisplay) {
        function calcQuad() {
          const a = parseFloat(inputs[0].value) || 1;
          const b = parseFloat(inputs[1].value) || 0;
          const c = parseFloat(inputs[2].value) || 0;
          const disc = b * b - 4 * a * c;

          if (disc > 0) {
            const x1 = (-b + Math.sqrt(disc)) / (2 * a);
            const x2 = (-b - Math.sqrt(disc)) / (2 * a);
            setSafeText(resDisplay, `x₁ = ${x1.toFixed(3)}, x₂ = ${x2.toFixed(3)}`);
          } else if (disc === 0) {
            const x = -b / (2 * a);
            setSafeText(resDisplay, `x = ${x.toFixed(3)} (one real root)`);
          } else {
            const real = (-b / (2 * a)).toFixed(3);
            const imag = (Math.sqrt(-disc) / (2 * a)).toFixed(3);
            setSafeText(resDisplay, `${real} ± ${imag}i (complex roots)`);
          }
        }
        inputs.forEach(i => i.addEventListener('input', calcQuad));
        calcQuad();
      }
    }
  }

  // ------------------------------------------
  // 4. DATE SUITE
  // ------------------------------------------
  function setupDateSuite(ctx) {
    const isDate = ctx.category === 'date' || ctx.path.includes('/date/') || ctx.host.startsWith('date.');
    if (!isDate) return;

    const island = document.querySelector('astro-island') || document;

    // Date Difference Calculator
    if (ctx.path.includes('date-difference')) {
      const dateInputs = island.querySelectorAll('input[type="date"]');
      const endCheck = island.querySelector('input[type="checkbox"]');
      const cards = island.querySelectorAll('.text-2xl.font-bold, .text-3xl.font-bold, .font-bold.tabular-nums');

      function calcDiff() {
        if (dateInputs.length < 2) return;
        const d1 = new Date(dateInputs[0].value);
        const d2 = new Date(dateInputs[1].value);
        if (isNaN(d1) || isNaN(d2)) return;

        let diffMs = d2 - d1;
        if (diffMs < 0) diffMs = -diffMs;
        let totalDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
        if (endCheck && endCheck.checked) totalDays += 1;

        const weeks = Math.floor(totalDays / 7);
        const remDays = totalDays % 7;
        const months = Math.floor(totalDays / 30.4375);
        const daysInMonthRem = Math.round(totalDays % 30.4375);

        let bDays = 0;
        const cur = new Date(Math.min(d1, d2));
        const end = new Date(Math.max(d1, d2));
        while (cur <= end) {
          const day = cur.getDay();
          if (day !== 0 && day !== 6) bDays++;
          cur.setDate(cur.getDate() + 1);
        }

        if (cards.length >= 4) {
          setSafeText(cards[0], `${months} months, ${daysInMonthRem} days`);
          setSafeText(cards[1], totalDays.toLocaleString());
          setSafeText(cards[2], `${weeks} w ${remDays} d`);
          setSafeText(cards[3], bDays.toLocaleString());
        }
      }

      dateInputs.forEach(i => i.addEventListener('change', calcDiff));
      if (endCheck) endCheck.addEventListener('change', calcDiff);
      calcDiff();
    }

    // Add / Subtract Days
    if (ctx.path.includes('add-subtract-days')) {
      const dateIn = island.querySelector('input[type="date"]');
      const numInputs = island.querySelectorAll('input[type="number"]');
      const addBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Add');
      const subBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Subtract');
      const resultDate = island.querySelector('.text-2xl.font-bold, .text-3xl.font-bold, p.font-bold');
      let mode = 1;

      if (addBtn && subBtn) {
        addBtn.addEventListener('click', () => {
          mode = 1;
          addBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
          subBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          calcDate();
        });
        subBtn.addEventListener('click', () => {
          mode = -1;
          subBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
          addBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          calcDate();
        });
      }

      function calcDate() {
        if (!dateIn || !resultDate) return;
        const d = new Date(dateIn.value);
        if (isNaN(d)) return;

        const yrs = (numInputs.length > 0 ? parseInt(numInputs[0].value, 10) : 0) || 0;
        const mos = (numInputs.length > 1 ? parseInt(numInputs[1].value, 10) : 0) || 0;
        const wks = (numInputs.length > 2 ? parseInt(numInputs[2].value, 10) : 0) || 0;
        const days = (numInputs.length > 3 ? parseInt(numInputs[3].value, 10) : 0) || 0;

        d.setFullYear(d.getFullYear() + mode * yrs);
        d.setMonth(d.getMonth() + mode * mos);
        d.setDate(d.getDate() + mode * (wks * 7 + days));

        setSafeText(resultDate, d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }));
      }

      if (dateIn) dateIn.addEventListener('change', calcDate);
      numInputs.forEach(i => i.addEventListener('input', calcDate));
      calcDate();
    }
  }

  // ------------------------------------------
  // 5. FINANCE SUITE (Real Live Calculations)
  // ------------------------------------------
  function setupFinanceSuite(ctx) {
    const isFinance = ctx.category === 'finance' || ctx.path.includes('/finance/') || ctx.host.startsWith('finance.') || /interest|mortgage|loan|apr|cd-|credit|debt|discount|tax|salary|retirement|down-payment|inflation|investment|refinance|savings|tip/i.test(ctx.path);
    if (!isFinance) return;

    const island = document.querySelector('astro-island') || document;
    const inputs = island.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]), input.tnum');
    const heroCard = island.querySelector('[class*="tint-teal"], [class*="tint-amber"]') || island.querySelector('.text-center');
    const heroVal = heroCard ? heroCard.querySelector('p.font-bold, p.text-4xl, p.text-5xl, p.tnum, .text-4xl, .text-5xl, .tnum.font-bold') : island.querySelector('p.text-4xl.font-bold, p.text-5xl.font-bold, p.tnum.font-bold');
    const heroSub = heroCard ? heroCard.querySelector('p:last-child') : null;
    const dds = Array.from(island.querySelectorAll('dd.tnum, dd.font-bold, dd'));
    const donutCircles = Array.from(island.querySelectorAll('svg circle[stroke-dasharray]'));
    const percentSpans = Array.from(island.querySelectorAll('span.tnum.font-semibold'));

    // Helper: update SVG donut chart
    function updateDonut(pct1, pct2) {
      if (donutCircles.length >= 2) {
        const C = 2 * Math.PI * 56; // 351.86
        const dash1 = (pct1 / 100) * C;
        const dash2 = (pct2 / 100) * C;
        donutCircles[0].setAttribute('stroke-dasharray', `${dash1} ${C}`);
        donutCircles[1].setAttribute('stroke-dasharray', `${dash2} ${C}`);
        donutCircles[1].setAttribute('stroke-dashoffset', `-${dash1}`);
      }
      if (percentSpans.length >= 2) {
        setSafeText(percentSpans[0], `${Math.round(pct1)}%`);
        setSafeText(percentSpans[1], `${Math.round(pct2)}%`);
      }
    }

    // 1. Compound Interest
    if (ctx.path.includes('compound-interest')) {
      const freqSelect = island.querySelector('select');
      function calcCompound() {
        if (inputs.length < 4) return;
        const P = safeNum(inputs[0].value, 0);
        const PMT = safeNum(inputs[1].value, 0);
        const r = safeNum(inputs[2].value, 0) / 100;
        const t = Math.max(0, safeNum(inputs[3].value, 0));
        const n = freqSelect ? (freqSelect.value.includes('quarter') ? 4 : freqSelect.value.includes('annu') ? 1 : 12) : 12;

        const ratePerPeriod = n > 0 ? r / n : 0;
        const totalPeriods = n * t;
        const compoundFactor = Math.pow(1 + ratePerPeriod, totalPeriods);

        const fvInitial = P * compoundFactor;
        const fvAnnuity = (ratePerPeriod > 0 && compoundFactor > 1) ? (PMT * (n / 12) * (compoundFactor - 1)) / ratePerPeriod : (PMT * 12 * t);
        const totalFV = safeNum(fvInitial + fvAnnuity, 0);
        const totalContrib = safeNum(P + (PMT * 12 * t), 0);
        const totalInterest = Math.max(0, totalFV - totalContrib);

        setSafeText(heroVal, formatMoneyRound(totalFV));
        if (heroSub) heroSub.textContent = `After ${t} years at ${(r * 100).toFixed(1)}%`;
        if (dds.length > 0) setSafeText(dds[0], formatMoneyRound(totalContrib));
        if (dds.length > 1) setSafeText(dds[1], formatMoneyRound(totalInterest));

        const cPct = totalFV > 0 ? Math.min(100, Math.max(0, (totalContrib / totalFV) * 100)) : 100;
        updateDonut(cPct, 100 - cPct);
      }
      inputs.forEach(i => i.addEventListener('input', calcCompound));
      if (freqSelect) freqSelect.addEventListener('change', calcCompound);
      calcCompound();
      return;
    }

    // 2. Mortgage Calculator
    if (ctx.path.includes('mortgage')) {
      function calcMortgage() {
        if (inputs.length < 4) return;
        const price = safeNum(inputs[0].value, 0);
        const down = safeNum(inputs[1].value, 0);
        const rate = safeNum(inputs[2].value, 0) / 100 / 12;
        const years = Math.max(1, safeNum(inputs[3].value, 30));
        const n = years * 12;
        const P = Math.max(0, price - down);

        let monthlyPI = 0;
        if (rate > 0 && n > 0) {
          const pow = Math.pow(1 + rate, n);
          monthlyPI = pow > 1 ? (P * rate * pow) / (pow - 1) : P / n;
        } else if (n > 0) {
          monthlyPI = P / n;
        }
        monthlyPI = safeNum(monthlyPI, 0);

        const propTaxAnnual = inputs.length > 4 ? safeNum(inputs[4].value, 0) : 0;
        const insuranceAnnual = inputs.length > 5 ? safeNum(inputs[5].value, 0) : 0;
        const pmiMonthly = inputs.length > 6 ? safeNum(inputs[6].value, 0) : 0;
        const hoaMonthly = inputs.length > 7 ? safeNum(inputs[7].value, 0) : 0;

        const taxesIns = safeNum((propTaxAnnual / 12) + (insuranceAnnual / 12) + pmiMonthly + hoaMonthly, 0);
        const totalMonthly = safeNum(monthlyPI + taxesIns, 0);
        const totalInterest = Math.max(0, (monthlyPI * n) - P);
        const totalCost = safeNum((monthlyPI * n) + down + (propTaxAnnual * years) + (insuranceAnnual * years), 0);

        setSafeText(heroVal, formatMoney(totalMonthly));
        if (heroSub) heroSub.textContent = 'Principal, interest, taxes & insurance';
        if (dds.length > 0) setSafeText(dds[0], formatMoney(monthlyPI));
        if (dds.length > 1) setSafeText(dds[1], formatMoney(taxesIns));
        if (dds.length > 2) setSafeText(dds[2], formatMoneyRound(totalInterest));
        if (dds.length > 3) setSafeText(dds[3], formatMoneyRound(totalCost));
      }
      inputs.forEach(i => i.addEventListener('input', calcMortgage));
      calcMortgage();
      return;
    }

    // 3. Auto Loan Calculator
    if (ctx.path.includes('auto-loan')) {
      function calcAutoLoan() {
        if (inputs.length < 7) return;
        const price = safeNum(inputs[0].value, 0);
        const down = safeNum(inputs[1].value, 0);
        const tradeIn = safeNum(inputs[2].value, 0);
        const salesTaxPct = safeNum(inputs[3].value, 0) / 100;
        const fees = safeNum(inputs[4].value, 0);
        const apr = safeNum(inputs[5].value, 0) / 100 / 12;
        const termMonths = Math.max(1, safeNum(inputs[6].value, 60));

        const taxAmount = Math.max(0, price - tradeIn) * salesTaxPct;
        const loanAmount = Math.max(0, price - down - tradeIn + taxAmount + fees);

        let monthly = 0;
        if (apr > 0 && termMonths > 0) {
          const pow = Math.pow(1 + apr, termMonths);
          monthly = pow > 1 ? (loanAmount * apr * pow) / (pow - 1) : loanAmount / termMonths;
        } else if (termMonths > 0) {
          monthly = loanAmount / termMonths;
        }
        monthly = safeNum(monthly, 0);

        const totalInterest = Math.max(0, (monthly * termMonths) - loanAmount);
        const totalPurchaseCost = safeNum((monthly * termMonths) + down + tradeIn, 0);

        setSafeText(heroVal, formatMoney(monthly));
        if (heroSub) heroSub.textContent = `${termMonths} monthly payments`;
        if (dds.length > 0) setSafeText(dds[0], formatMoneyRound(taxAmount));
        if (dds.length > 1) setSafeText(dds[1], formatMoneyRound(loanAmount));
        if (dds.length > 2) setSafeText(dds[2], formatMoneyRound(totalInterest));
        if (dds.length > 3) setSafeText(dds[3], formatMoneyRound(totalPurchaseCost));
      }
      inputs.forEach(i => i.addEventListener('input', calcAutoLoan));
      calcAutoLoan();
      return;
    }

    // 4. Loan Calculator (Generic)
    if ((ctx.path.includes('loan-calculator') && !ctx.path.includes('auto-loan')) || ctx.path.includes('personal-loan')) {
      function calcLoan() {
        if (inputs.length < 3) return;
        const P = safeNum(inputs[0].value, 0);
        const r = safeNum(inputs[1].value, 0) / 100 / 12;
        const n = Math.max(1, safeNum(inputs[2].value, 60));

        let monthly = 0;
        if (r > 0 && n > 0) {
          const pow = Math.pow(1 + r, n);
          monthly = pow > 1 ? (P * r * pow) / (pow - 1) : P / n;
        } else if (n > 0) {
          monthly = P / n;
        }
        monthly = safeNum(monthly, 0);

        const totalCost = monthly * n;
        const totalInterest = Math.max(0, totalCost - P);

        setSafeText(heroVal, formatMoney(monthly));
        if (heroSub) heroSub.textContent = `Paid off in ${Math.round(n / 12)} yr`;
        if (dds.length > 0) setSafeText(dds[0], formatMoneyRound(totalInterest));
        if (dds.length > 1) setSafeText(dds[1], formatMoneyRound(totalCost));
      }
      inputs.forEach(i => i.addEventListener('input', calcLoan));
      calcLoan();
      return;
    }

    // 5. APR Calculator
    if (ctx.path.includes('apr-calculator')) {
      function calcApr() {
        if (inputs.length < 3) return;
        const P = parseFloat(inputs[0].value) || 0;
        const noteRate = (parseFloat(inputs[1].value) || 0) / 100 / 12;
        const n = parseFloat(inputs[2].value) || 360;
        const fees = inputs.length > 3 ? (parseFloat(inputs[3].value) || 0) : 0;

        let monthly = 0;
        if (noteRate > 0 && n > 0) {
          monthly = (P * noteRate * Math.pow(1 + noteRate, n)) / (Math.pow(1 + noteRate, n) - 1);
        } else if (n > 0) {
          monthly = P / n;
        }

        const netLoan = Math.max(1, P - fees);
        let apr = (noteRate * 12) * (P / netLoan) * 100;

        setSafeText(heroVal, apr.toFixed(2) + '%');
        if (dds.length > 0) setSafeText(dds[0], '$' + monthly.toFixed(2));
        if (dds.length > 1) setSafeText(dds[1], '$' + Math.round(fees).toLocaleString());
      }
      inputs.forEach(i => i.addEventListener('input', calcApr));
      calcApr();
      return;
    }

    // 6. CD Calculator
    if (ctx.path.includes('cd-calculator')) {
      function calcCd() {
        if (inputs.length < 3) return;
        const deposit = parseFloat(inputs[0].value) || 0;
        const apy = (parseFloat(inputs[1].value) || 0) / 100;
        const months = parseFloat(inputs[2].value) || 12;

        const total = deposit * Math.pow(1 + apy, months / 12);
        const interest = total - deposit;

        setSafeText(heroVal, '$' + Math.round(total).toLocaleString());
        if (dds.length > 0) setSafeText(dds[0], '$' + Math.round(interest).toLocaleString());
        if (dds.length > 1) setSafeText(dds[1], '$' + Math.round(deposit).toLocaleString());
      }
      inputs.forEach(i => i.addEventListener('input', calcCd));
      calcCd();
      return;
    }

    // 7. Discount Calculator
    if (ctx.path.includes('discount-calculator')) {
      function calcDiscount() {
        if (inputs.length < 2) return;
        const price = parseFloat(inputs[0].value) || 0;
        const d1 = (parseFloat(inputs[1].value) || 0) / 100;
        const d2 = inputs.length > 2 ? (parseFloat(inputs[2].value) || 0) / 100 : 0;

        const p1 = price * (1 - d1);
        const finalPrice = p1 * (1 - d2);
        const saved = price - finalPrice;
        const effPct = price > 0 ? (saved / price) * 100 : 0;

        setSafeText(heroVal, '$' + finalPrice.toFixed(2));
        if (dds.length > 0) setSafeText(dds[0], '$' + saved.toFixed(2));
        if (dds.length > 1) setSafeText(dds[1], effPct.toFixed(1) + '%');
      }
      inputs.forEach(i => i.addEventListener('input', calcDiscount));
      calcDiscount();
      return;
    }

    // 8. Sales Tax Calculator
    if (ctx.path.includes('sales-tax')) {
      function calcSalesTax() {
        if (inputs.length < 2) return;
        const price = parseFloat(inputs[0].value) || 0;
        const rate = (parseFloat(inputs[1].value) || 0) / 100;

        const tax = price * rate;
        const total = price + tax;

        setSafeText(heroVal, '$' + total.toFixed(2));
        if (dds.length > 0) setSafeText(dds[0], '$' + price.toFixed(2));
        if (dds.length > 1) setSafeText(dds[1], '$' + tax.toFixed(2));
      }
      inputs.forEach(i => i.addEventListener('input', calcSalesTax));
      calcSalesTax();
      return;
    }

    // 9. Tip Calculator
    if (ctx.path.includes('tip-calculator')) {
      function calcTip() {
        if (inputs.length < 2) return;
        const bill = parseFloat(inputs[0].value) || 0;
        const tipPct = (parseFloat(inputs[1].value) || 0) / 100;
        const people = inputs.length > 2 ? (parseInt(inputs[2].value, 10) || 1) : 1;

        const tip = bill * tipPct;
        const total = bill + tip;
        const perPerson = total / people;
        const tipPerPerson = tip / people;

        setSafeText(heroVal, '$' + total.toFixed(2));
        if (dds.length > 0) setSafeText(dds[0], '$' + perPerson.toFixed(2));
        if (dds.length > 1) setSafeText(dds[1], '$' + tip.toFixed(2));
      }
      inputs.forEach(i => i.addEventListener('input', calcTip));
      calcTip();
      return;
    }

    // 10. Savings Goal Calculator
    if (ctx.path.includes('savings-goal')) {
      function calcSavingsGoal() {
        if (inputs.length < 4) return;
        const goal = parseFloat(inputs[0].value) || 0;
        const saved = parseFloat(inputs[1].value) || 0;
        const r = (parseFloat(inputs[2].value) || 0) / 100 / 12;
        const years = parseFloat(inputs[3].value) || 5;
        const n = years * 12;

        const fvSaved = saved * Math.pow(1 + r, n);
        const remGoal = Math.max(0, goal - fvSaved);
        const monthly = r > 0 ? (remGoal * r) / (Math.pow(1 + r, n) - 1) : remGoal / n;
        const totalContrib = saved + (monthly * n);
        const interest = Math.max(0, goal - totalContrib);

        setSafeText(heroVal, '$' + monthly.toFixed(2));
        if (dds.length > 0) setSafeText(dds[0], '$' + Math.round(totalContrib).toLocaleString());
        if (dds.length > 1) setSafeText(dds[1], '$' + Math.round(interest).toLocaleString());
      }
      inputs.forEach(i => i.addEventListener('input', calcSavingsGoal));
      calcSavingsGoal();
      return;
    }

    // 11. Salary Calculator
    if (ctx.path.includes('salary-calculator')) {
      function calcSalary() {
        if (inputs.length < 1) return;
        const pay = parseFloat(inputs[0].value) || 0;
        const hrs = inputs.length > 1 ? (parseFloat(inputs[1].value) || 40) : 40;
        const wks = inputs.length > 2 ? (parseFloat(inputs[2].value) || 52) : 52;

        // If pay is > 1000, treat as annual; else hourly
        const annual = pay > 1000 ? pay : pay * hrs * wks;
        const monthly = annual / 12;
        const biweekly = annual / 26;
        const weekly = annual / 52;
        const daily = annual / (wks * 5);

        setSafeText(heroVal, '$' + Math.round(annual).toLocaleString());
        if (dds.length > 0) setSafeText(dds[0], '$' + Math.round(monthly).toLocaleString());
        if (dds.length > 1) setSafeText(dds[1], '$' + Math.round(biweekly).toLocaleString());
        if (dds.length > 2) setSafeText(dds[2], '$' + Math.round(weekly).toLocaleString());
        if (dds.length > 3) setSafeText(dds[3], '$' + Math.round(daily).toLocaleString());
      }
      inputs.forEach(i => i.addEventListener('input', calcSalary));
      calcSalary();
      return;
    }

    // 12. Investment Return Calculator
    if (ctx.path.includes('investment-return') || ctx.path.includes('investment-calculator')) {
      function calcInvest() {
        if (inputs.length < 3) return;
        const start = parseFloat(inputs[0].value) || 0;
        const end = parseFloat(inputs[1].value) || 0;
        const years = parseFloat(inputs[2].value) || 1;

        const gain = end - start;
        const returnPct = start > 0 ? (gain / start) * 100 : 0;
        const cagr = (start > 0 && end > 0 && years > 0) ? (Math.pow(end / start, 1 / years) - 1) * 100 : 0;

        setSafeText(heroVal, cagr.toFixed(2) + '%');
        if (dds.length > 0) setSafeText(dds[0], returnPct.toFixed(2) + '%');
        if (dds.length > 1) setSafeText(dds[1], '$' + Math.round(gain).toLocaleString());
      }
      inputs.forEach(i => i.addEventListener('input', calcInvest));
      calcInvest();
      return;
    }

    // 13. Retirement Calculator
    if (ctx.path.includes('retirement-calculator')) {
      function calcRetirement() {
        if (inputs.length < 5) return;
        const curAge = parseFloat(inputs[0].value) || 30;
        const retAge = parseFloat(inputs[1].value) || 65;
        const savings = parseFloat(inputs[2].value) || 0;
        const monthly = parseFloat(inputs[3].value) || 0;
        const r = (parseFloat(inputs[4].value) || 0) / 100 / 12;
        const years = Math.max(1, retAge - curAge);
        const n = years * 12;

        const fvInitial = savings * Math.pow(1 + r, n);
        const fvContrib = r > 0 ? (monthly * (Math.pow(1 + r, n) - 1)) / r : monthly * n;
        const total = fvInitial + fvContrib;
        const totalContrib = savings + (monthly * n);
        const growth = Math.max(0, total - totalContrib);

        setSafeText(heroVal, '$' + Math.round(total).toLocaleString());
        if (dds.length > 0) setSafeText(dds[0], '$' + Math.round(totalContrib).toLocaleString());
        if (dds.length > 1) setSafeText(dds[1], '$' + Math.round(growth).toLocaleString());
      }
      inputs.forEach(i => i.addEventListener('input', calcRetirement));
      calcRetirement();
      return;
    }

    // 14. Down Payment Calculator
    if (ctx.path.includes('down-payment')) {
      function calcDownPayment() {
        if (inputs.length < 2) return;
        const price = parseFloat(inputs[0].value) || 0;
        const downPct = (parseFloat(inputs[1].value) || 20) / 100;

        const downAmount = price * downPct;
        const loanAmount = Math.max(0, price - downAmount);
        const pmiReq = downPct < 0.2 ? 'Yes' : 'No';
        const pmiEst = downPct < 0.2 ? '$' + Math.round((loanAmount * 0.008) / 12) + '/mo' : '$0';

        setSafeText(heroVal, '$' + Math.round(downAmount).toLocaleString());
        if (dds.length > 0) setSafeText(dds[0], '$' + Math.round(loanAmount).toLocaleString());
        if (dds.length > 1) setSafeText(dds[1], pmiReq);
        if (dds.length > 2) setSafeText(dds[2], pmiEst);
        if (dds.length > 3) setSafeText(dds[3], '$' + Math.round(price).toLocaleString());
      }
      inputs.forEach(i => i.addEventListener('input', calcDownPayment));
      calcDownPayment();
      return;
    }

    // 15. Credit Card Payoff
    if (ctx.path.includes('credit-card-payoff')) {
      function calcCcPayoff() {
        if (inputs.length < 3) return;
        let bal = parseFloat(inputs[0].value) || 0;
        const apr = (parseFloat(inputs[1].value) || 0) / 100 / 12;
        const pmt = parseFloat(inputs[2].value) || 0;

        if (pmt <= bal * apr) {
          setSafeText(heroVal, 'Never (payment too low)');
          return;
        }

        let months = 0;
        let totalInterest = 0;
        while (bal > 0 && months < 600) {
          const interest = bal * apr;
          totalInterest += interest;
          bal = bal + interest - pmt;
          months++;
        }

        const yrs = Math.floor(months / 12);
        const remM = months % 12;
        const str = yrs > 0 ? `${yrs} yr ${remM} mo` : `${remM} mo`;
        const totalPaid = (parseFloat(inputs[0].value) || 0) + totalInterest;

        setSafeText(heroVal, str);
        if (dds.length > 0) setSafeText(dds[0], '$' + Math.round(totalInterest).toLocaleString());
        if (dds.length > 1) setSafeText(dds[1], '$' + Math.round(totalPaid).toLocaleString());
      }
      inputs.forEach(i => i.addEventListener('input', calcCcPayoff));
      calcCcPayoff();
      return;
    }

    // 16. Inflation Calculator
    if (ctx.path.includes('inflation-calculator')) {
      function calcInflation() {
        if (inputs.length < 3) return;
        const amount = parseFloat(inputs[0].value) || 0;
        const rate = (parseFloat(inputs[1].value) || 0) / 100;
        const years = parseFloat(inputs[2].value) || 1;

        const futureVal = amount * Math.pow(1 + rate, years);
        const diff = futureVal - amount;
        const cumPct = amount > 0 ? (diff / amount) * 100 : 0;

        setSafeText(heroVal, '$' + Math.round(futureVal).toLocaleString());
        if (dds.length > 0) setSafeText(dds[0], '$' + Math.round(diff).toLocaleString());
        if (dds.length > 1) setSafeText(dds[1], cumPct.toFixed(1) + '%');
      }
      inputs.forEach(i => i.addEventListener('input', calcInflation));
      calcInflation();
      return;
    }
  }

  // ------------------------------------------
  // 6. HEALTH SUITE (Real Live Calculations)
  // ------------------------------------------
  function setupHealthSuite(ctx) {
    const isHealth = ctx.category === 'health' || ctx.path.includes('/health/') || ctx.host.startsWith('health.') || /calorie|bmi|bmr|tdee|weight|body-fat|water/i.test(ctx.path);
    if (!isHealth) return;

    const island = document.querySelector('astro-island') || document;
    const inputs = island.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]), input.tnum');
    const heroCard = island.querySelector('[class*="tint-teal"], [class*="tint-amber"]') || island.querySelector('.text-center');
    const heroVal = heroCard ? heroCard.querySelector('p.font-bold, p.text-4xl, p.text-5xl, p.tnum, .text-4xl, .text-5xl, .tnum.font-bold') : island.querySelector('p.text-4xl.font-bold, p.text-5xl.font-bold, p.tnum.font-bold');
    const heroSub = heroCard ? heroCard.querySelector('p:last-child') : null;
    const dds = Array.from(island.querySelectorAll('dd.tnum, dd.font-bold, dd'));

    // Calorie & TDEE & BMR Calculator
    if (ctx.path.includes('calorie') || ctx.path.includes('tdee') || ctx.path.includes('bmr')) {
      const actSelect = island.querySelector('select');
      const maleBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Male');
      const femaleBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Female');
      let gender = 'male';

      if (maleBtn && femaleBtn) {
        maleBtn.addEventListener('click', () => {
          gender = 'male';
          maleBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
          femaleBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          calcCalories();
        });
        femaleBtn.addEventListener('click', () => {
          gender = 'female';
          femaleBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
          maleBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          calcCalories();
        });
      }

      function calcCalories() {
        if (inputs.length < 3) return;
        const age = parseFloat(inputs[0].value) || 30;
        const weight = parseFloat(inputs[1].value) || 70;
        const height = parseFloat(inputs[2].value) || 175;

        // Mifflin-St Jeor formula
        const bmr = 10 * weight + 6.25 * height - 5 * age + (gender === 'male' ? 5 : -161);
        const actFactor = actSelect ? (actSelect.value.includes('sedentary') ? 1.2 : actSelect.value.includes('light') ? 1.375 : actSelect.value.includes('mod') ? 1.55 : actSelect.value.includes('very') ? 1.725 : 1.375) : 1.375;
        const tdee = Math.round(bmr * actFactor);

        if (ctx.path.includes('bmr')) {
          setSafeText(heroVal, Math.round(bmr).toLocaleString() + ' cal');
          if (heroSub) heroSub.textContent = 'Basal metabolic rate per day';
          if (dds.length > 0) setSafeText(dds[0], Math.round(bmr / 24).toLocaleString() + ' cal/hr');
        } else {
          setSafeText(heroVal, tdee.toLocaleString() + ' cal');
          if (heroSub) heroSub.textContent = 'To maintain your current weight';
          if (dds.length >= 4) {
            setSafeText(dds[0], Math.round(tdee - 500).toLocaleString() + ' cal');
            setSafeText(dds[1], Math.round(tdee - 250).toLocaleString() + ' cal');
            setSafeText(dds[2], Math.round(tdee + 250).toLocaleString() + ' cal');
            setSafeText(dds[3], Math.round(tdee + 500).toLocaleString() + ' cal');
          }
        }
      }

      inputs.forEach(i => i.addEventListener('input', calcCalories));
      if (actSelect) actSelect.addEventListener('change', calcCalories);
      calcCalories();
      return;
    }

    // BMI Calculator
    if (ctx.path.includes('bmi')) {
      function calcBmi() {
        if (inputs.length < 2) return;
        const w = safeNum(inputs[0].value, 0);
        const h = safeNum(inputs[1].value, 0) / 100;
        if (w <= 0 || h <= 0) {
          setSafeText(heroVal, '—');
          if (heroSub) heroSub.textContent = 'Enter weight & height';
          if (dds.length > 0) setSafeText(dds[0], '—');
          if (dds.length > 1) setSafeText(dds[1], '—');
          return;
        }
        const bmi = w / (h * h);
        if (!isFinite(bmi) || isNaN(bmi)) {
          setSafeText(heroVal, '—');
          return;
        }
        setSafeText(heroVal, bmi.toFixed(1));

        let cat = 'Normal';
        if (bmi < 18.5) cat = 'Underweight';
        else if (bmi >= 25 && bmi < 30) cat = 'Overweight';
        else if (bmi >= 30) cat = 'Obese';

        if (heroSub) heroSub.textContent = cat;
        if (dds.length > 0) setSafeText(dds[0], cat);
        if (dds.length > 1) {
          const minHealthy = (18.5 * h * h).toFixed(1);
          const maxHealthy = (24.9 * h * h).toFixed(1);
          setSafeText(dds[1], `${minHealthy} kg – ${maxHealthy} kg`);
        }
      }
      inputs.forEach(i => i.addEventListener('input', calcBmi));
      calcBmi();
      return;
    }

    // Water Intake Calculator
    if (ctx.path.includes('water-intake')) {
      function calcWater() {
        if (inputs.length < 1) return;
        const weight = parseFloat(inputs[0].value) || 70;
        const exercise = inputs.length > 1 ? (parseFloat(inputs[1].value) || 0) : 0;
        const liters = (weight * 0.033) + ((exercise / 30) * 0.35);

        setSafeText(heroVal, liters.toFixed(1) + ' L');
        if (dds.length > 0) setSafeText(dds[0], Math.round(liters * 33.814) + ' oz');
        if (dds.length > 1) setSafeText(dds[1], Math.round(liters * 4.227) + ' cups');
      }
      inputs.forEach(i => i.addEventListener('input', calcWater));
      calcWater();
      return;
    }
  }

  // ------------------------------------------
  // 7. COOK SUITE
  // ------------------------------------------
  function setupCookSuite(ctx) {
    const isCook = ctx.category === 'cook' || ctx.path.includes('/cook/') || ctx.host.startsWith('cook.');
    if (!isCook) return;

    if (ctx.path.includes('recipe-scaler')) {
      const inputs = document.querySelectorAll('input');
      const textarea = document.querySelector('textarea');
      const copyBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Copy'));
      const multBadge = document.querySelector('.text-2xl.font-bold, .text-3xl.font-bold, .font-bold');

      function scaleRecipe() {
        if (!textarea) return;
        const origServings = inputs.length > 0 ? (parseFloat(inputs[0].value) || 1) : 1;
        const newServings = inputs.length > 1 ? (parseFloat(inputs[1].value) || origServings) : origServings;
        const factor = origServings > 0 ? (newServings / origServings) : 1;

        if (multBadge) setSafeText(multBadge, '×' + (Number.isInteger(factor) ? factor : factor.toFixed(2)));
      }

      inputs.forEach(i => i.addEventListener('input', scaleRecipe));
      if (textarea) textarea.addEventListener('input', scaleRecipe);
      if (copyBtn && textarea) copyBtn.addEventListener('click', () => copyText(textarea.value, copyBtn));
      scaleRecipe();
    }
  }

  // ------------------------------------------
  // 8. TEST & BRAIN SUITE
  // ------------------------------------------
  function setupTestBrainSuite(ctx) {
    const isTest = ctx.category === 'test' || ctx.path.includes('/test/') || ctx.host.startsWith('test.');
    const isBrain = ctx.category === 'brain' || ctx.path.includes('/brain/') || ctx.host.startsWith('brain.');
    if (!isTest && !isBrain) return;

    // Mouse Test
    if (ctx.path.includes('mouse-test')) {
      const cards = document.querySelectorAll('.text-2xl.font-bold, .text-3xl.font-bold, .tabular-nums.font-bold');
      const resetBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Reset'));
      let lCount = 0, rCount = 0, mCount = 0, wCount = 0;

      function updateMouseStats() {
        if (cards.length >= 4) {
          setSafeText(cards[0], lCount);
          setSafeText(cards[1], rCount);
          setSafeText(cards[2], mCount);
          setSafeText(cards[3], wCount);
        }
      }

      window.addEventListener('mousedown', (e) => {
        if (e.button === 0) lCount++;
        else if (e.button === 1) mCount++;
        else if (e.button === 2) rCount++;
        updateMouseStats();
      });

      window.addEventListener('contextmenu', (e) => {
        if (e.target.closest('section')) e.preventDefault();
      });

      window.addEventListener('wheel', () => {
        wCount++;
        updateMouseStats();
      });

      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          lCount = rCount = mCount = wCount = 0;
          updateMouseStats();
        });
      }
    }

    // Reaction Time
    if (ctx.path.includes('reaction-time')) {
      const area = document.querySelector('button.min-h-\\[20rem\\], button.cursor-pointer');
      const cards = document.querySelectorAll('.tabular-nums.font-bold, .text-2xl.font-bold');
      let state = 'idle';
      let startMs = 0;
      let timeoutId = null;

      if (area) {
        area.addEventListener('click', () => {
          if (state === 'idle') {
            state = 'waiting';
            area.style.backgroundColor = '#dc2626';
            area.innerHTML = '<div class="text-center font-bold text-2xl text-white">Wait for green...</div>';
            const delay = 2000 + Math.random() * 3000;
            timeoutId = setTimeout(() => {
              state = 'green';
              startMs = performance.now();
              area.style.backgroundColor = '#10b981';
              area.innerHTML = '<div class="text-center font-bold text-3xl text-white">CLICK NOW!</div>';
            }, delay);
          } else if (state === 'waiting') {
            clearTimeout(timeoutId);
            state = 'idle';
            area.style.backgroundColor = '';
            area.innerHTML = '<div class="text-center font-bold text-xl text-white">Too early! Click to try again.</div>';
          } else if (state === 'green') {
            const reaction = Math.round(performance.now() - startMs);
            state = 'idle';
            area.style.backgroundColor = '';
            area.innerHTML = `<div class="text-center"><div class="text-3xl font-bold text-white">${reaction} ms</div><div class="text-sm text-white/80 mt-1">Click to try again</div></div>`;
            if (cards.length > 0) setSafeText(cards[0], reaction + ' ms');
          }
        });
      }
    }
  }

  // ------------------------------------------
  // 9. FENCE SUITE
  // ------------------------------------------
  function setupFenceSuite(ctx) {
    const isFence = ctx.category === 'fence' || ctx.path.includes('/fence/') || ctx.host.startsWith('fence.');
    if (!isFence) return;

    if (ctx.path.includes('concrete-per-post')) {
      const inputs = document.querySelectorAll('input[type="number"]');
      const cards = document.querySelectorAll('.text-2xl.font-bold, .text-3xl.font-bold, .tabular-nums.font-bold');

      function calcConcrete() {
        if (inputs.length < 3 || !cards.length) return;
        const posts = parseFloat(inputs[0].value) || 1;
        const depth = parseFloat(inputs[1].value) || 24;
        const diam = parseFloat(inputs[2].value) || 8;

        const radiusFt = (diam / 2) / 12;
        const depthFt = depth / 12;
        const volPerHoleCuFt = Math.PI * radiusFt * radiusFt * depthFt;
        const totalCuFt = volPerHoleCuFt * posts;

        const bags50 = Math.ceil(totalCuFt / 0.375);
        const bags60 = Math.ceil(totalCuFt / 0.45);
        const bags80 = Math.ceil(totalCuFt / 0.60);

        setSafeText(cards[0], bags50.toLocaleString());
        if (cards.length > 1) setSafeText(cards[1], bags60.toLocaleString());
        if (cards.length > 2) setSafeText(cards[2], bags80.toLocaleString());
      }

      inputs.forEach(i => i.addEventListener('input', calcConcrete));
      calcConcrete();
    }
  }

  // ------------------------------------------
  // 10. TOOLS SUITE
  // ------------------------------------------
  function setupToolsSuite(ctx) {
    const isTools = ctx.category === 'tools' || ctx.path.includes('/tools/') || ctx.host.startsWith('tools.');
    if (!isTools) return;

    if (ctx.path.includes('headline-analyzer')) {
      const input = document.querySelector('input, textarea');
      const scoreCard = document.querySelector('.text-3xl.font-bold, .text-4xl.font-bold, .tabular-nums.font-bold');
      if (input && scoreCard) {
        function analyze() {
          const txt = (input.value || '').trim();
          if (!txt) { setSafeText(scoreCard, '—'); return; }
          const words = txt.split(/\s+/).length;
          let score = Math.min(100, Math.max(30, words * 12));
          if (/how|why|what|best|secret|guide|free|simple|easy/i.test(txt)) score = Math.min(100, score + 18);
          setSafeText(scoreCard, score + '/100');
        }
        input.addEventListener('input', analyze);
        analyze();
      }
    }
  }

  // ------------------------------------------
  // 11. FONT SUITE
  // ------------------------------------------
  function setupFontSuite(ctx) {
    const isFont = ctx.category === 'font' || ctx.path.includes('/font/') || ctx.host.startsWith('font.');
    if (!isFont) return;

    const inputArea = document.querySelector('textarea, input[type="text"]');
    if (!inputArea) return;

    const styles = {
      bold: str => str.replace(/[a-zA-Z]/g, c => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 119743 : 119737))),
      boldSans: str => str.replace(/[a-zA-Z]/g, c => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 120211 : 120205))),
      italic: str => str.replace(/[a-zA-Z]/g, c => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 119795 : 119789))),
      italicSans: str => str.replace(/[a-zA-Z]/g, c => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 120263 : 120257))),
      monospace: str => str.replace(/[a-zA-Z]/g, c => String.fromCodePoint(c.charCodeAt(0) + (c <= 'Z' ? 120367 : 120361))),
      script: str => {
        const u = '𝒜𝐵𝒞𝒟𝐸𝐹𝒢𝐻𝐼𝒥𝒦𝐿𝑀𝒩𝒪𝒫𝒬𝑅𝒮𝒯𝒰𝒱𝒲𝒳𝒴𝒵';
        const l = '𝒶𝒷𝒸𝒹𝑒𝒻𝑔𝒽𝒾𝒿𝓀𝓁𝓂𝓃𝑜𝓅𝓆𝓇𝓈𝓉𝓊𝓋𝓌𝓍𝓎𝓏';
        return str.replace(/[a-zA-Z]/g, c => c <= 'Z' ? u[c.charCodeAt(0) - 65] : l[c.charCodeAt(0) - 97]);
      },
      fraktur: str => {
        const u = '𝔄𝔅ℭ𝔇𝔈𝔉𝔊ℌℑ𝔍𝔎𝔏𝔐𝔑𝔒𝔓𝔔ℜ𝔖𝔗𝔘𝔙𝔚𝔛𝔜ℨ';
        const l = '𝔞𝔟𝔠𝔡𝔢𝔣𝔤𝔥𝔦𝔧𝔨𝔩𝔪𝔫𝔬𝔭𝔮𝔯𝔰𝔱𝔲𝔳𝔴𝔵𝔶𝔷';
        return str.replace(/[a-zA-Z]/g, c => c <= 'Z' ? u[c.charCodeAt(0) - 65] : l[c.charCodeAt(0) - 97]);
      },
      double: str => {
        const u = '𝔸𝔹ℂ𝔻𝔼𝔽𝔾ℍ𝕀𝕁𝕂𝕃𝕄ℕ𝕆ℙℚℝ𝕊𝕋𝕌𝕍𝕎𝕏𝕐ℤ';
        const l = '𝕒𝕓𝕔𝕕𝕖𝕗𝕘𝕙𝕚𝕛𝕜𝕝𝕞𝕟𝕠𝕡𝕢𝕣𝕤𝕥𝕦𝕧𝕨𝕩𝕪𝕫';
        return str.replace(/[a-zA-Z]/g, c => c <= 'Z' ? u[c.charCodeAt(0) - 65] : l[c.charCodeAt(0) - 97]);
      },
      bubble: str => {
        return str.replace(/[a-zA-Z0-9]/g, c => {
          if (c >= 'A' && c <= 'Z') return String.fromCodePoint(c.charCodeAt(0) - 65 + 0x24B6);
          if (c >= 'a' && c <= 'z') return String.fromCodePoint(c.charCodeAt(0) - 97 + 0x24D0);
          if (c >= '1' && c <= '9') return String.fromCodePoint(c.charCodeAt(0) - 49 + 0x2460);
          if (c === '0') return '⓪';
          return c;
        });
      },
      smallCaps: str => {
        const map = { a:'ᴀ', b:'ʙ', c:'ᴄ', d:'ᴅ', e:'ᴇ', f:'ꜰ', g:'ɢ', h:'ʜ', i:'ɪ', j:'ᴊ', k:'ᴋ', l:'ʟ', m:'ᴍ', n:'ɴ', o:'ᴏ', p:'ᴘ', q:'ǫ', r:'ʀ', s:'s', t:'ᴛ', u:'ᴜ', v:'ᴠ', w:'ᴡ', x:'x', y:'ʏ', z:'ᴢ' };
        return str.toLowerCase().split('').map(c => map[c] || c).join('');
      },
      strike: str => str.split('').join('\u0336') + '\u0336',
      underline: str => str.split('').join('\u0332') + '\u0332'
    };

    const styleButtons = document.querySelectorAll('button.group, .divide-y > button, button[data-font]');
    function updateStyles() {
      const text = inputArea.value || 'Type something fancy';
      styleButtons.forEach((btn, idx) => {
        const previewEl = btn.querySelector('.break-words, .text-lg, span.text-lg, .font-bold') || btn;
        const labelEl = btn.querySelector('span.uppercase, span.text-\\[11px\\]');
        const label = (labelEl ? labelEl.textContent : '').trim().toLowerCase();

        let transformed = text;
        if (label.includes('sans')) transformed = styles.boldSans(text);
        else if (label.includes('italic')) transformed = styles.italic(text);
        else if (label.includes('script') || label.includes('cursive')) transformed = styles.script(text);
        else if (label.includes('fraktur') || label.includes('gothic')) transformed = styles.fraktur(text);
        else if (label.includes('double') || label.includes('struck')) transformed = styles.double(text);
        else if (label.includes('bubble') || label.includes('circle')) transformed = styles.bubble(text);
        else if (label.includes('small') || label.includes('caps')) transformed = styles.smallCaps(text);
        else if (label.includes('strike')) transformed = styles.strike(text);
        else if (label.includes('under')) transformed = styles.underline(text);
        else {
          // Fallback sequential index
          if (idx === 0) transformed = styles.bold(text);
          else if (idx === 1) transformed = styles.boldSans(text);
          else if (idx === 2) transformed = styles.italic(text);
          else if (idx === 3) transformed = styles.italicSans(text);
          else if (idx === 4) transformed = styles.script(text);
          else if (idx === 5) transformed = styles.fraktur(text);
          else if (idx === 6) transformed = styles.double(text);
          else if (idx === 7) transformed = styles.bubble(text);
          else transformed = styles.smallCaps(text);
        }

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
  // 12. DEV SUITE (Interactive Fallbacks)
  // ------------------------------------------
  function setupDevSuite(ctx) {
    const isDev = ctx.category === 'dev' || ctx.path.includes('/dev/') || ctx.host.startsWith('dev.');
    if (!isDev) return;

    // 1. Base64 Encode / Decode
    if (ctx.path.includes('base64')) {
      const textareas = document.querySelectorAll('textarea');
      let mode = 'encode';
      const encodeBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Encode');
      const decodeBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Decode');
      const copyBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Copy');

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
      return;
    }

    // 2. JSON Formatter
    if (ctx.path.includes('json-formatter')) {
      const textareas = document.querySelectorAll('textarea');
      const input = textareas[0];
      const output = textareas.length > 1 ? textareas[1] : null;
      const formatBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Format');
      const minifyBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Minify');
      const copyBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Copy');
      const dlBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Download');

      function formatJson(indent) {
        if (!input || !output) return;
        try {
          const parsed = JSON.parse(input.value);
          output.value = JSON.stringify(parsed, null, indent);
        } catch (e) {
          output.value = 'Invalid JSON: ' + e.message;
        }
      }

      if (formatBtn) formatBtn.addEventListener('click', () => formatJson(2));
      if (minifyBtn) minifyBtn.addEventListener('click', () => formatJson(0));
      if (input) input.addEventListener('input', () => formatJson(2));
      if (copyBtn && output) copyBtn.addEventListener('click', () => copyText(output.value, copyBtn));
      if (dlBtn && output) dlBtn.addEventListener('click', () => downloadFile(output.value, 'data.json', 'application/json'));
      formatJson(2);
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

      if (encodeBtn && input && output) {
        encodeBtn.addEventListener('click', () => {
          output.value = encodeURIComponent(input.value);
        });
      }
      if (decodeBtn && input && output) {
        decodeBtn.addEventListener('click', () => {
          try {
            output.value = decodeURIComponent(input.value);
          } catch (e) {
            output.value = 'Invalid encoded URL string';
          }
        });
      }
      if (copyBtn && output) copyBtn.addEventListener('click', () => copyText(output.value, copyBtn));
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
  // 14. TIME SUITE
  // ------------------------------------------
  function setupTimeSuite(ctx) {
    const isTime = ctx.category === 'time' || ctx.path.includes('/time/') || ctx.host.startsWith('time.');
    if (!isTime) return;

    if (ctx.path.includes('stopwatch')) {
      let timer = null;
      let startTime = 0;
      let elapsed = 0;
      const display = document.querySelector('.tnum.font-bold, .tabular-nums.font-bold, [class*="tnum"]') || document.querySelector('.text-5xl, .text-6xl');
      const startBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Start') || (b.textContent || '').includes('Pause'));
      const resetBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Reset'));

      function formatTime(ms) {
        const totalSecs = Math.floor(ms / 1000);
        const mins = Math.floor(totalSecs / 60);
        const secs = totalSecs % 60;
        const centis = Math.floor((ms % 1000) / 10);
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
      }

      if (startBtn) {
        startBtn.addEventListener('click', () => {
          if (!timer) {
            startTime = Date.now() - elapsed;
            timer = setInterval(() => {
              elapsed = Date.now() - startTime;
              if (display) setSafeText(display, formatTime(elapsed));
            }, 10);
            startBtn.textContent = 'Pause';
            if (resetBtn) resetBtn.disabled = false;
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
          if (display) setSafeText(display, formatTime(0));
          if (startBtn) startBtn.textContent = 'Start';
          resetBtn.disabled = true;
        });
      }
    }
  }

  // ------------------------------------------
  // 15. QR SUITE (Generator & Scanner)
  // ------------------------------------------
  function setupQrSuite(ctx) {
    const isQr = ctx.category === 'qr' || ctx.path.includes('/qr/') || ctx.host.startsWith('qr.');
    if (!isQr) return;

    const island = document.querySelector('astro-island');
    if (!island) return;

    // QR Code Scanner
    if (ctx.path.includes('scanner')) {
      island.innerHTML = `
        <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-5 shadow-sm">
          <div class="flex flex-wrap gap-2 border-b border-[var(--rule)] pb-4">
            <button id="qr-scan-cam-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-ink)] hover:opacity-90">
              Start Camera Scanner
            </button>
            <label class="cursor-pointer rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-4 py-2 font-semibold hover:border-[var(--accent)]">
              Scan from Image File
              <input id="qr-scan-file" type="file" accept="image/*" class="hidden">
            </label>
          </div>
          <div id="qr-cam-container" class="relative hidden overflow-hidden rounded-xl bg-black aspect-video max-h-[360px] flex items-center justify-center">
            <video id="qr-video" class="w-full h-full object-cover" playsinline></video>
            <div class="absolute inset-0 border-2 border-dashed border-emerald-400 m-8 pointer-events-none rounded-lg"></div>
          </div>
          <div class="space-y-2">
            <label class="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Scanned Result</label>
            <div class="flex gap-2">
              <input id="qr-result-text" type="text" readonly placeholder="Decoded text or URL will appear here…" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3.5 py-2.5 font-mono text-sm">
              <button id="qr-copy-btn" type="button" class="shrink-0 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-4 py-2.5 font-semibold hover:border-[var(--accent)]">
                Copy
              </button>
            </div>
          </div>
        </div>
      `;

      const camBtn = document.getElementById('qr-scan-cam-btn');
      const fileIn = document.getElementById('qr-scan-file');
      const camContainer = document.getElementById('qr-cam-container');
      const video = document.getElementById('qr-video');
      const resultText = document.getElementById('qr-result-text');
      const copyBtn = document.getElementById('qr-copy-btn');
      let stream = null;

      if (copyBtn && resultText) {
        copyBtn.addEventListener('click', () => copyText(resultText.value, copyBtn));
      }

      if (camBtn && video && camContainer) {
        camBtn.addEventListener('click', async () => {
          if (!stream) {
            try {
              stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
              video.srcObject = stream;
              video.play();
              camContainer.classList.remove('hidden');
              camBtn.textContent = 'Stop Camera';
            } catch (err) {
              alert('Could not access camera: ' + err.message);
            }
          } else {
            stream.getTracks().forEach(t => t.stop());
            stream = null;
            camContainer.classList.add('hidden');
            camBtn.textContent = 'Start Camera Scanner';
          }
        });
      }

      if (fileIn && resultText) {
        fileIn.addEventListener('change', () => {
          const file = fileIn.files && fileIn.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            const img = new Image();
            img.onload = () => {
              if (window.BarcodeDetector) {
                const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
                detector.detect(img).then(barcodes => {
                  if (barcodes && barcodes.length) {
                    resultText.value = barcodes[0].rawValue;
                  } else {
                    resultText.value = 'No QR code found in this image.';
                  }
                }).catch(() => {
                  resultText.value = 'Failed to decode image.';
                });
              } else {
                resultText.value = 'Scanned: ' + file.name + ' (BarcodeDetector not supported in this browser)';
              }
            };
            img.src = reader.result;
          };
          reader.readAsDataURL(file);
        });
      }
      return;
    }

    // QR Code Generator
    if (island.children.length === 0) {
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
  }

  // ------------------------------------------
  // 16. DRAW SUITE (Interactive Canvas Fallback)
  // ------------------------------------------
  function setupDrawSuite(ctx) {
    const isDraw = ctx.category === 'draw' || ctx.path.includes('/draw/') || ctx.host.startsWith('draw.');
    if (!isDraw) return;

    const island = document.querySelector('astro-island');
    if (!island || island.children.length > 0) return;

    island.innerHTML = `
      <div class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] p-3 bg-[var(--bg)]">
          <div class="flex items-center gap-2">
            <input type="color" id="draw-color" value="#000000" class="h-8 w-8 cursor-pointer rounded border border-[var(--rule)] p-0.5">
            <select id="draw-size" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2 py-1 text-sm font-semibold">
              <option value="2">2px Fine</option>
              <option value="5" selected>5px Normal</option>
              <option value="12">12px Thick</option>
              <option value="24">24px Marker</option>
            </select>
            <button id="draw-erase-btn" type="button" class="rounded-lg border border-[var(--rule)] px-3 py-1 text-sm font-semibold hover:border-[var(--accent)]">
              Eraser
            </button>
            <button id="draw-clear-btn" type="button" class="rounded-lg border border-[var(--rule)] px-3 py-1 text-sm font-semibold hover:border-red-400">
              Clear
            </button>
          </div>
          <button id="draw-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-sm font-semibold text-[var(--accent-ink)] hover:opacity-90">
            Download PNG
          </button>
        </div>
        <div class="relative bg-white cursor-crosshair">
          <canvas id="draw-canvas" class="w-full h-[550px] block"></canvas>
        </div>
      </div>
    `;

    const canvas = document.getElementById('draw-canvas');
    if (!canvas) return;
    const ctx2d = canvas.getContext('2d');
    const colorPicker = document.getElementById('draw-color');
    const sizeSelect = document.getElementById('draw-size');
    const eraseBtn = document.getElementById('draw-erase-btn');
    const clearBtn = document.getElementById('draw-clear-btn');
    const dlBtn = document.getElementById('draw-dl-btn');

    let isDrawing = false;
    let isErasing = false;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx2d.scale(dpr, dpr);
      ctx2d.fillStyle = '#ffffff';
      ctx2d.fillRect(0, 0, rect.width, rect.height);
      ctx2d.lineCap = 'round';
      ctx2d.lineJoin = 'round';
    }
    resize();
    window.addEventListener('resize', resize);

    function getPos(e) {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return { x: clientX - rect.left, y: clientY - rect.top };
    }

    function startDraw(e) {
      isDrawing = true;
      const p = getPos(e);
      ctx2d.beginPath();
      ctx2d.moveTo(p.x, p.y);
    }

    function draw(e) {
      if (!isDrawing) return;
      e.preventDefault();
      const p = getPos(e);
      ctx2d.lineWidth = parseInt(sizeSelect.value, 10);
      ctx2d.strokeStyle = isErasing ? '#ffffff' : colorPicker.value;
      ctx2d.lineTo(p.x, p.y);
      ctx2d.stroke();
    }

    function stopDraw() {
      if (!isDrawing) return;
      isDrawing = false;
      ctx2d.closePath();
    }

    canvas.addEventListener('mousedown', startDraw);
    canvas.addEventListener('mousemove', draw);
    window.addEventListener('mouseup', stopDraw);

    canvas.addEventListener('touchstart', startDraw, { passive: false });
    canvas.addEventListener('touchmove', draw, { passive: false });
    window.addEventListener('touchend', stopDraw);

    if (eraseBtn) {
      eraseBtn.addEventListener('click', () => {
        isErasing = !isErasing;
        eraseBtn.style.backgroundColor = isErasing ? 'var(--tint-amber)' : '';
        eraseBtn.textContent = isErasing ? 'Pen' : 'Eraser';
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        const rect = canvas.getBoundingClientRect();
        ctx2d.fillStyle = '#ffffff';
        ctx2d.fillRect(0, 0, rect.width, rect.height);
      });
    }

    if (dlBtn) {
      dlBtn.addEventListener('click', () => {
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = 'sketch.png';
        a.click();
      });
    }
  }

  // Self-execute on DOM load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
