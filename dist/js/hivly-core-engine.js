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

  // Global Utilities (Copy, Download, Bookmarking)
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

    if (ctx.path.includes('word-counter') || ctx.path.includes('character-counter')) {
      const wcInput = document.getElementById('wc-input') || document.querySelector('textarea');
      if (wcInput) {
        const statBoxes = document.querySelectorAll('.sm\\:grid-cols-5 > div, .grid-cols-5 > div, .grid-cols-4 > div');
        const clearBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'clear');
        const sampleBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('sample') || (b.textContent || '').includes('Sample'));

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

          if (clearBtn) clearBtn.disabled = text.length === 0;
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

    if (ctx.path.includes('case-converter') || ctx.path.includes('slugify') || ctx.path.includes('reverse-text')) {
      const inArea = document.querySelector('textarea');
      if (inArea) {
        const copyBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'copy');
        const clearBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim().toLowerCase() === 'clear');

        document.querySelectorAll('button').forEach(btn => {
          const label = (btn.textContent || '').trim().toLowerCase();
          btn.addEventListener('click', () => {
            const val = inArea.value;
            if (label === 'upper') inArea.value = val.toUpperCase();
            else if (label === 'lower') inArea.value = val.toLowerCase();
            else if (label === 'title') inArea.value = val.replace(/\w\S*/g, w => w.charAt(0).toUpperCase() + w.substr(1).toLowerCase());
            else if (label === 'sentence') inArea.value = val.toLowerCase().replace(/(^\s*\w|[\.\!\?]\s*\w)/g, c => c.toUpperCase());
            else if (label === 'camelcase') inArea.value = val.replace(/[^a-zA-Z0-9]+(.)/g, (m, chr) => chr.toUpperCase()).replace(/^[A-Z]/, c => c.toLowerCase());
            else if (label === 'snake_case') inArea.value = val.trim().toLowerCase().replace(/[\s\W-]+/g, '_');
            else if (label === 'kebab-case' || label === 'slug') inArea.value = val.trim().toLowerCase().replace(/[\s\W-]+/g, '-');
            else if (label.includes('reverse')) inArea.value = val.split('').reverse().join('');
          });
        });

        if (clearBtn) clearBtn.addEventListener('click', () => { inArea.value = ''; });
        if (copyBtn) copyBtn.addEventListener('click', () => copyText(inArea.value, copyBtn));
      }
    }
  }

  // ------------------------------------------
  // 2. CONVERT SUITE (Universal Unit Converters)
  // ------------------------------------------
  function setupConvertSuite(ctx) {
    const isConvert = ctx.category === 'convert' || ctx.path.includes('/convert/') || ctx.host.startsWith('convert.');
    if (!isConvert) return;

    // Unit Converter Tables
    const UNITS = {
      length: {
        'millimetre (mm)': 0.001, 'centimetre (cm)': 0.01, 'metre (m)': 1, 'kilometre (km)': 1000,
        'inch (in)': 0.0254, 'foot (ft)': 0.3048, 'yard (yd)': 0.9144, 'mile (mi)': 1609.344,
        'nautical mile (nmi)': 1852, 'micrometre (µm)': 1e-6, 'nanometre (nm)': 1e-9
      },
      weight: {
        'milligram (mg)': 0.000001, 'gram (g)': 0.001, 'kilogram (kg)': 1, 'tonne (t)': 1000,
        'ounce (oz)': 0.0283495, 'pound (lb)': 0.453592, 'stone (st)': 6.35029
      },
      area: {
        'square millimetre (mm²)': 1e-6, 'square centimetre (cm²)': 0.0001, 'square metre (m²)': 1,
        'hectare (ha)': 10000, 'square kilometre (km²)': 1e6, 'square inch (in²)': 0.00064516,
        'square foot (ft²)': 0.092903, 'square yard (yd²)': 0.836127, 'acre (ac)': 4046.86, 'square mile (mi²)': 2589988
      },
      volume: {
        'millilitre (ml)': 0.001, 'litre (l)': 1, 'cubic metre (m³)': 1000, 'teaspoon (us) (tsp)': 0.00492892,
        'tablespoon (us) (tbsp)': 0.0147868, 'fluid ounce (us) (fl oz)': 0.0295735, 'cup (us)': 0.236588,
        'pint (us) (pt)': 0.473176, 'quart (us) (qt)': 0.946353, 'gallon (us) (gal)': 3.78541
      },
      speed: {
        'metre per second (m/s)': 1, 'kilometre per hour (km/h)': 0.277778, 'mile per hour (mph)': 0.44704,
        'knot (kn)': 0.514444, 'foot per second (ft/s)': 0.3048
      },
      pressure: {
        'pascal (pa)': 1, 'kilopascal (kpa)': 1000, 'bar (bar)': 100000, 'pound per sq inch (psi)': 6894.76,
        'atmosphere (atm)': 101325, 'torr (mmhg)': 133.322
      },
      energy: {
        'joule (j)': 1, 'kilojoule (kj)': 1000, 'calorie (cal)': 4.184, 'kilocalorie (kcal)': 4184,
        'watt-hour (wh)': 3600, 'kilowatt-hour (kwh)': 3600000, 'british thermal unit (btu)': 1055.06
      },
      power: {
        'watt (w)': 1, 'kilowatt (kw)': 1000, 'megawatt (mw)': 1e6, 'horsepower (mech) (hp)': 745.7, 'btu/hour': 0.293071
      },
      'data-storage': {
        'bit (b)': 0.125, 'byte (b)': 1, 'kilobyte (kb)': 1000, 'megabyte (mb)': 1e6, 'gigabyte (gb)': 1e9,
        'terabyte (tb)': 1e12, 'petabyte (pb)': 1e15, 'kibibyte (kib)': 1024, 'mebibyte (mib)': 1048576, 'gibibyte (gib)': 1073741824
      },
      time: {
        'millisecond (ms)': 0.001, 'second (s)': 1, 'minute (min)': 60, 'hour (h)': 3600,
        'day (d)': 86400, 'week (wk)': 604800, 'month (avg)': 2629800, 'year (yr)': 31557600
      },
      angle: {
        'degree (°)': 1, 'radian (rad)': 57.2958, 'gradian (grad)': 0.9, 'turn (turn)': 360
      }
    };

    function convertTemp(val, from, to) {
      let c = val;
      if (from.includes('fahrenheit') || from.includes('°f')) c = (val - 32) * (5 / 9);
      else if (from.includes('kelvin') || from.includes('k')) c = val - 273.15;

      if (to.includes('fahrenheit') || to.includes('°f')) return (c * 9 / 5) + 32;
      if (to.includes('kelvin') || to.includes('k')) return c + 273.15;
      return c;
    }

    const inputVal = document.querySelector('input[type="number"], input:not([type="checkbox"]):not([type="radio"])');
    const selects = document.querySelectorAll('select');
    const swapBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Swap'));
    const copyBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Copy'));
    const resultBox = document.querySelector('.text-3xl.font-bold, .text-4xl.font-bold, .text-2xl.font-bold, .tabular-nums');

    function runConversion() {
      if (!inputVal || selects.length < 2) return;
      const val = parseFloat(inputVal.value);
      if (isNaN(val)) {
        if (resultBox) resultBox.textContent = '0';
        return;
      }
      const fromU = (selects[0].value || selects[0].options[selects[0].selectedIndex]?.text || '').trim().toLowerCase();
      const toU = (selects[1].value || selects[1].options[selects[1].selectedIndex]?.text || '').trim().toLowerCase();

      let res = val;
      if (ctx.path.includes('temperature') || fromU.includes('celsius') || fromU.includes('fahrenheit')) {
        res = convertTemp(val, fromU, toU);
      } else {
        let categoryMap = null;
        for (const cat in UNITS) {
          if (ctx.path.includes(cat) || Object.keys(UNITS[cat]).some(k => fromU.includes(k.split(' ')[0]))) {
            categoryMap = UNITS[cat];
            break;
          }
        }
        if (categoryMap) {
          const fromFactor = Object.entries(categoryMap).find(([k]) => fromU.includes(k) || k.includes(fromU))?.[1] || 1;
          const toFactor = Object.entries(categoryMap).find(([k]) => toU.includes(k) || k.includes(toU))?.[1] || 1;
          res = (val * fromFactor) / toFactor;
        }
      }

      const formatted = Math.abs(res) < 0.0001 || Math.abs(res) > 1e9 ? res.toExponential(6) : Number(res.toFixed(8)).toString();
      if (resultBox) resultBox.textContent = formatted;
    }

    if (inputVal) inputVal.addEventListener('input', runConversion);
    selects.forEach(s => s.addEventListener('change', runConversion));

    if (swapBtn && selects.length >= 2) {
      swapBtn.addEventListener('click', () => {
        const tmp = selects[0].selectedIndex;
        selects[0].selectedIndex = selects[1].selectedIndex;
        selects[1].selectedIndex = tmp;
        runConversion();
      });
    }

    if (copyBtn && resultBox) {
      copyBtn.addEventListener('click', () => copyText(resultBox.textContent, copyBtn));
    }
    runConversion();

    // Number base converter
    if (ctx.path.includes('number-base-converter')) {
      const inputs = document.querySelectorAll('input:not([type="checkbox"])');
      if (inputs.length >= 4) {
        const [decIn, hexIn, binIn, octIn] = inputs;
        function updateBases(source, base) {
          try {
            const raw = source.value.trim();
            if (!raw) { decIn.value = hexIn.value = binIn.value = octIn.value = ''; return; }
            const n = BigInt(base === 16 ? '0x' + raw : base === 2 ? '0b' + raw : base === 8 ? '0o' + raw : raw);
            if (source !== decIn) decIn.value = n.toString(10);
            if (source !== hexIn) hexIn.value = n.toString(16).toUpperCase();
            if (source !== binIn) binIn.value = n.toString(2);
            if (source !== octIn) octIn.value = n.toString(8);
          } catch (e) {}
        }
        decIn.addEventListener('input', () => updateBases(decIn, 10));
        hexIn.addEventListener('input', () => updateBases(hexIn, 16));
        binIn.addEventListener('input', () => updateBases(binIn, 2));
        octIn.addEventListener('input', () => updateBases(octIn, 8));
      }
    }

    // Roman Numeral Converter
    if (ctx.path.includes('roman-numeral-converter')) {
      const input = document.querySelector('input');
      const out = document.querySelector('.text-3xl.font-bold, .text-4xl.font-bold, .tabular-nums');
      if (input && out) {
        const romanMap = [
          [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'],
          [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
        ];
        function toRoman(num) {
          if (num <= 0 || num > 3999) return 'Out of range (1–3999)';
          let res = '';
          for (const [val, sym] of romanMap) {
            while (num >= val) { res += sym; num -= val; }
          }
          return res;
        }
        function fromRoman(str) {
          const vals = { M:1000, D:500, C:100, L:50, X:10, V:5, I:1 };
          let res = 0, prev = 0;
          for (let i = str.length - 1; i >= 0; i--) {
            const cur = vals[str[i].toUpperCase()] || 0;
            if (cur < prev) res -= cur; else { res += cur; prev = cur; }
          }
          return res || 'Invalid';
        }
        input.addEventListener('input', () => {
          const raw = input.value.trim();
          if (!raw) { out.textContent = '—'; return; }
          if (/^\d+$/.test(raw)) {
            out.textContent = toRoman(parseInt(raw, 10));
          } else {
            out.textContent = fromRoman(raw);
          }
        });
      }
    }
  }

  // ------------------------------------------
  // 3. MATH SUITE
  // ------------------------------------------
  function setupMathSuite(ctx) {
    const isMath = ctx.category === 'math' || ctx.path.includes('/math/') || ctx.host.startsWith('math.');
    if (!isMath) return;

    // Percentage Calculator
    if (ctx.path.includes('percentage')) {
      const modeBtns = Array.from(document.querySelectorAll('button')).filter(b => (b.textContent || '').includes('%'));
      const inputs = document.querySelectorAll('input:not([type="checkbox"]):not([type="radio"])');
      const resDisplay = document.querySelector('.text-3xl.font-bold, .text-4xl.font-bold, .tabular-nums');
      const formulaDisplay = document.querySelector('.text-xs.text-\\[var\\(--muted\\)\\], p.text-sm');
      let mode = 0; // 0: X% of Y, 1: What % is X of Y, 2: % change from X to Y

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
        resDisplay.textContent = Number(res.toFixed(4)).toString();
        if (formulaDisplay) formulaDisplay.textContent = formula;
      }

      inputs.forEach(i => i.addEventListener('input', calcPercentage));
      calcPercentage();
    }

    // Fraction Calculator
    if (ctx.path.includes('fraction')) {
      const inputs = document.querySelectorAll('input[type="number"]');
      const opBtns = Array.from(document.querySelectorAll('button')).filter(b => ['+', '−', '×', '÷', '-', '*', '/'].includes((b.textContent || '').trim()));
      const resDisplay = document.querySelector('.text-3xl.font-bold, .text-4xl.font-bold, .tabular-nums');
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

        if (den === 0) { resDisplay.textContent = 'Undefined'; return; }
        const g = Math.abs(gcd(num, den));
        num /= g; den /= g;
        if (den < 0) { num = -num; den = -den; }

        resDisplay.textContent = den === 1 ? `${num}` : `${num}/${den} (${(num / den).toFixed(3)})`;
      }

      inputs.forEach(i => i.addEventListener('input', calcFraction));
      calcFraction();
    }

    // Quadratic Formula
    if (ctx.path.includes('quadratic')) {
      const inputs = document.querySelectorAll('input[type="number"]');
      const resDisplay = document.querySelector('.text-2xl.font-bold, .text-3xl.font-bold, .tabular-nums');
      if (inputs.length >= 3 && resDisplay) {
        function calcQuad() {
          const a = parseFloat(inputs[0].value) || 1;
          const b = parseFloat(inputs[1].value) || 0;
          const c = parseFloat(inputs[2].value) || 0;
          const disc = b * b - 4 * a * c;

          if (disc > 0) {
            const x1 = (-b + Math.sqrt(disc)) / (2 * a);
            const x2 = (-b - Math.sqrt(disc)) / (2 * a);
            resDisplay.textContent = `x₁ = ${x1.toFixed(3)}, x₂ = ${x2.toFixed(3)}`;
          } else if (disc === 0) {
            const x = -b / (2 * a);
            resDisplay.textContent = `x = ${x.toFixed(3)} (one real root)`;
          } else {
            const real = (-b / (2 * a)).toFixed(3);
            const imag = (Math.sqrt(-disc) / (2 * a)).toFixed(3);
            resDisplay.textContent = `${real} ± ${imag}i (complex roots)`;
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

    // Date Difference Calculator
    if (ctx.path.includes('date-difference')) {
      const dateInputs = document.querySelectorAll('input[type="date"]');
      const endCheck = document.querySelector('input[type="checkbox"]');
      const cards = document.querySelectorAll('.text-2xl.font-bold, .text-3xl.font-bold, .font-bold.tabular-nums');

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
          cards[0].textContent = `${months} months, ${daysInMonthRem} days`;
          cards[1].textContent = totalDays.toLocaleString();
          cards[2].textContent = `${weeks} w ${remDays} d`;
          cards[3].textContent = bDays.toLocaleString();
        }
      }

      dateInputs.forEach(i => i.addEventListener('change', calcDiff));
      if (endCheck) endCheck.addEventListener('change', calcDiff);
      calcDiff();
    }

    // Add / Subtract Days
    if (ctx.path.includes('add-subtract-days')) {
      const dateIn = document.querySelector('input[type="date"]');
      const numInputs = document.querySelectorAll('input[type="number"]');
      const addBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Add');
      const subBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Subtract');
      const resultDate = document.querySelector('.text-2xl.font-bold, .text-3xl.font-bold, p.font-bold');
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

        resultDate.textContent = d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      }

      if (dateIn) dateIn.addEventListener('change', calcDate);
      numInputs.forEach(i => i.addEventListener('input', calcDate));
      calcDate();
    }
  }

  // ------------------------------------------
  // 5. FINANCE SUITE
  // ------------------------------------------
  function setupFinanceSuite(ctx) {
    const isFinance = ctx.category === 'finance' || ctx.path.includes('/finance/') || ctx.host.startsWith('finance.');
    if (!isFinance) return;

    // Compound Interest
    if (ctx.path.includes('compound-interest')) {
      const inputs = document.querySelectorAll('input[type="number"], input.tnum');
      const freqSelect = document.querySelector('select');
      const cards = document.querySelectorAll('.text-2xl.font-bold, .text-3xl.font-bold, .tabular-nums.font-bold');

      function calcCompound() {
        if (inputs.length < 4 || cards.length < 3) return;
        const P = parseFloat(inputs[0].value) || 0;
        const PMT = parseFloat(inputs[1].value) || 0;
        const r = (parseFloat(inputs[2].value) || 0) / 100;
        const t = parseFloat(inputs[3].value) || 0;
        const n = freqSelect ? (freqSelect.value.includes('quarter') ? 4 : freqSelect.value.includes('annu') ? 1 : 12) : 12;

        const ratePerPeriod = r / n;
        const totalPeriods = n * t;
        const compoundFactor = Math.pow(1 + ratePerPeriod, totalPeriods);

        const fvInitial = P * compoundFactor;
        const fvAnnuity = ratePerPeriod > 0 ? (PMT * (n / 12) * (compoundFactor - 1)) / ratePerPeriod : (PMT * 12 * t);
        const totalFV = fvInitial + fvAnnuity;
        const totalContrib = P + (PMT * 12 * t);
        const totalInterest = Math.max(0, totalFV - totalContrib);

        cards[0].textContent = '$' + Math.round(totalFV).toLocaleString();
        cards[1].textContent = '$' + Math.round(totalContrib).toLocaleString();
        cards[2].textContent = '$' + Math.round(totalInterest).toLocaleString();
      }

      inputs.forEach(i => i.addEventListener('input', calcCompound));
      if (freqSelect) freqSelect.addEventListener('change', calcCompound);
      calcCompound();
    }

    // Mortgage / Loan Calculator
    if (ctx.path.includes('mortgage') || ctx.path.includes('loan-calculator') || ctx.path.includes('auto-loan')) {
      const inputs = document.querySelectorAll('input[type="number"], input.tnum');
      const cards = document.querySelectorAll('.text-2xl.font-bold, .text-3xl.font-bold, .tabular-nums.font-bold');

      function calcMortgage() {
        if (inputs.length < 3 || !cards.length) return;
        const price = parseFloat(inputs[0].value) || 0;
        const down = inputs.length > 3 ? (parseFloat(inputs[1].value) || 0) : 0;
        const rate = (parseFloat(inputs[inputs.length > 3 ? 2 : 1].value) || 0) / 100 / 12;
        const years = parseFloat(inputs[inputs.length > 3 ? 3 : 2].value) || 30;
        const n = years * 12;
        const P = Math.max(0, price - down);

        let monthlyPI = 0;
        if (rate > 0 && n > 0) {
          monthlyPI = (P * rate * Math.pow(1 + rate, n)) / (Math.pow(1 + rate, n) - 1);
        } else if (n > 0) {
          monthlyPI = P / n;
        }

        const propTax = inputs.length > 4 ? ((parseFloat(inputs[4].value) || 0) / 12) : 0;
        const insurance = inputs.length > 5 ? ((parseFloat(inputs[5].value) || 0) / 12) : 0;
        const totalMonthly = monthlyPI + propTax + insurance;
        const totalCost = (monthlyPI * n) + down;

        cards[0].textContent = '$' + totalMonthly.toFixed(2);
        if (cards.length > 1) cards[1].textContent = '$' + monthlyPI.toFixed(2);
        if (cards.length > 3) cards[3].textContent = '$' + Math.round(totalCost - price).toLocaleString();
        if (cards.length > 4) cards[4].textContent = '$' + Math.round(totalCost).toLocaleString();
      }

      inputs.forEach(i => i.addEventListener('input', calcMortgage));
      calcMortgage();
    }
  }

  // ------------------------------------------
  // 6. HEALTH SUITE
  // ------------------------------------------
  function setupHealthSuite(ctx) {
    const isHealth = ctx.category === 'health' || ctx.path.includes('/health/') || ctx.host.startsWith('health.');
    if (!isHealth) return;

    // Calorie & TDEE Calculator
    if (ctx.path.includes('calorie') || ctx.path.includes('tdee') || ctx.path.includes('bmr')) {
      const inputs = document.querySelectorAll('input[type="number"], input.tnum');
      const actSelect = document.querySelector('select');
      const maleBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Male');
      const femaleBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Female');
      const cards = document.querySelectorAll('.text-2xl.font-bold, .text-3xl.font-bold, .tabular-nums.font-bold');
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
        if (inputs.length < 3 || !cards.length) return;
        const age = parseFloat(inputs[0].value) || 30;
        const weight = parseFloat(inputs[1].value) || 70;
        const height = parseFloat(inputs[2].value) || 175;

        const bmr = 10 * weight + 6.25 * height - 5 * age + (gender === 'male' ? 5 : -161);
        const actFactor = actSelect ? (actSelect.value.includes('sedentary') ? 1.2 : actSelect.value.includes('light') ? 1.375 : actSelect.value.includes('mod') ? 1.55 : actSelect.value.includes('very') ? 1.725 : 1.375) : 1.375;
        const tdee = Math.round(bmr * actFactor);

        cards[0].textContent = tdee.toLocaleString() + ' cal';
        if (cards.length >= 5) {
          cards[1].textContent = Math.round(tdee - 500).toLocaleString() + ' cal';
          cards[2].textContent = Math.round(tdee - 250).toLocaleString() + ' cal';
          cards[3].textContent = Math.round(tdee + 250).toLocaleString() + ' cal';
          cards[4].textContent = Math.round(tdee + 500).toLocaleString() + ' cal';
        }
      }

      inputs.forEach(i => i.addEventListener('input', calcCalories));
      if (actSelect) actSelect.addEventListener('change', calcCalories);
      calcCalories();
    }

    // BMI Calculator
    if (ctx.path.includes('bmi')) {
      const inputs = document.querySelectorAll('input[type="number"], input.tnum');
      const cards = document.querySelectorAll('.text-2xl.font-bold, .text-3xl.font-bold, .tabular-nums.font-bold');
      if (inputs.length >= 2 && cards.length >= 2) {
        function calcBmi() {
          const w = parseFloat(inputs[0].value) || 0;
          const h = (parseFloat(inputs[1].value) || 0) / 100;
          if (w > 0 && h > 0) {
            const bmi = w / (h * h);
            cards[0].textContent = bmi.toFixed(1);
            let cat = 'Normal';
            if (bmi < 18.5) cat = 'Underweight';
            else if (bmi >= 25 && bmi < 30) cat = 'Overweight';
            else if (bmi >= 30) cat = 'Obese';
            cards[1].textContent = cat;
          }
        }
        inputs.forEach(i => i.addEventListener('input', calcBmi));
        calcBmi();
      }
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

        if (multBadge) multBadge.textContent = '×' + (Number.isInteger(factor) ? factor : factor.toFixed(2));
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
          cards[0].textContent = lCount;
          cards[1].textContent = rCount;
          cards[2].textContent = mCount;
          cards[3].textContent = wCount;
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
            if (cards.length > 0) cards[0].textContent = reaction + ' ms';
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

        cards[0].textContent = bags50.toLocaleString();
        if (cards.length > 1) cards[1].textContent = bags60.toLocaleString();
        if (cards.length > 2) cards[2].textContent = bags80.toLocaleString();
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
          if (!txt) { scoreCard.textContent = '—'; return; }
          const words = txt.split(/\s+/).length;
          let score = Math.min(100, Math.max(30, words * 12));
          if (/how|why|what|best|secret|guide|free|simple|easy/i.test(txt)) score = Math.min(100, score + 18);
          scoreCard.textContent = score + '/100';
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
      }
    };

    const styleButtons = document.querySelectorAll('button.group, .divide-y > button, button[data-font]');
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
  // 12. DEV SUITE
  // ------------------------------------------
  function setupDevSuite(ctx) {
    const isDev = ctx.category === 'dev' || ctx.path.includes('/dev/') || ctx.host.startsWith('dev.');
    if (!isDev) return;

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
              if (display) display.textContent = formatTime(elapsed);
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
          if (display) display.textContent = formatTime(0);
          if (startBtn) startBtn.textContent = 'Start';
          resetBtn.disabled = true;
        });
      }
    }
  }

  // ------------------------------------------
  // 15. QR SUITE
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

  // Self-execute on DOM load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
