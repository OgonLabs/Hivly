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

  function setupConvertSuite(ctx) {
    const isConvert = ctx.category === 'convert' || ctx.path.includes('/convert/') || ctx.host.startsWith('convert.') || /converter|roman-numeral|number-base/i.test(ctx.path);
    if (!isConvert) return;

    // 1. Number base converter
    if (ctx.path.includes('number-base-converter')) {
      const island = document.querySelector('astro-island[component-url*="NumberBaseConverter"], astro-island[opts*="NumberBaseConverter"]') ||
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
      const island = document.querySelector('astro-island[component-url*="RomanNumeralConverter"], astro-island[opts*="RomanNumeralConverter"]') ||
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

    const island = document.querySelector('astro-island[component-url*="UnitConverter"], astro-island[opts*="UnitConverter"]') ||
                   document.querySelector('[aria-label$="Converter"]') ||
                   document.querySelector('main');
    if (!island) return;

    const inputVal = island.querySelector('input[type="number"], input:not([type="checkbox"])');
    const selects = island.querySelectorAll('select');
    if (!inputVal || selects.length < 2) return;

    const fromSel = selects[0];
    const toSel = selects[1];
    inputVal.setAttribute('aria-label', 'Value to convert');
    fromSel.setAttribute('aria-label', 'From unit');
    toSel.setAttribute('aria-label', 'To unit');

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

  registerSuite('setupConvertSuite', setupConvertSuite);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
