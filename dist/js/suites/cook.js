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

  function setupCookSuite(ctx) {
    const isCook = ctx.category === 'cook' || ctx.path.includes('/cook/') || ctx.host.startsWith('cook.');
    if (!isCook) return;

    // Recipe scaler & cook tools handled cleanly by setupPhase4BSuites
  }

// ------------------------------------------
  // 8. TEST & BRAIN SUITE (100% Page-Spec Faithful)
  // ------------------------------------------
  function setupPhase4BCook(ctx) {
    const path = ctx.path;
    const cat = ctx.category;
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;
    const { renderIslandResults, wirePressedGroups, getPressedText } = phase4bHelpers(island);
    if (cat === 'cook' || path.includes('/cook/')) {
      const inps = Array.from(island.querySelectorAll('input, select, textarea:not([readonly])'));
      const DENSITIES = {
        'flour-ap': 120, 'flour-bread': 127, 'flour-cake': 114, 'flour-whole': 120, 'cornstarch': 128, 'cocoa': 85, 'almond-flour': 96,
        'sugar-granulated': 200, 'sugar-brown': 220, 'sugar-powdered': 120, 'honey': 340, 'maple-syrup': 315,
        'butter': 227, 'oil': 218, 'milk': 244, 'water': 236.6, 'oats': 90, 'rice': 185, 'salt': 288
      };
      const PANS = {
        '6-round': 28.27, '8-round': 50.27, '9-round': 63.62, '10-round': 78.54, '12-round': 113.1,
        '8-square': 64, '9-square': 81, '9x13': 117, '11x7': 77, 'loaf-9x5': 45, 'loaf-8x4': 38.25, 'bundt-10': 78
      };

      if (path.includes('meat-temperature-chart')) {
        const MEAT_DATA = {
          'beef-steak': { label: 'Beef steak & roast', rows: [['Rare', 125, 'Cool red centre'], ['Medium-rare', 135, 'Warm red centre'], ['Medium', 145, 'Warm pink centre', true], ['Medium-well', 150, 'Slightly pink'], ['Well done', 160, 'Little or no pink']] },
          'beef-ground': { label: 'Ground beef', rows: [['Safe minimum', 160, 'USDA safe minimum for ground meats', true]] },
          'lamb': { label: 'Lamb', rows: [['Medium-rare', 135, 'Warm red centre'], ['Medium (USDA min)', 145, 'Rest 3 minutes after cooking', true], ['Well done', 160, 'Fully cooked throughout']] },
          'pork': { label: 'Pork chops & roast', rows: [['Medium-rare / Medium', 145, 'USDA safe minimum + 3-min rest', true], ['Well done', 160, 'Firm, opaque throughout'], ['Pulled pork / shoulder', 195, 'Collagen breaks down for shredding']] },
          'chicken': { label: 'Chicken (breast or whole)', rows: [['USDA safe minimum', 165, 'Juicy, safe white meat', true]] },
          'chicken-thigh': { label: 'Chicken thighs & dark meat', rows: [['USDA safe minimum', 165, 'Safe to eat'], ['Tender dark meat', 175, 'Most tender texture for thighs & legs']] },
          'turkey': { label: 'Turkey', rows: [['Breast / whole (min)', 165, 'Measure thickest part away from bone', true], ['Thighs / stuffing', 175, 'Tender dark meat']] },
          'fish': { label: 'Fish & seafood', rows: [['Medium-rare (tuna)', 125, 'Translucent centre'], ['USDA safe minimum', 145, 'Flakes easily with a fork', true]] },
          'salmon': { label: 'Salmon', rows: [['Medium-rare', 125, 'Silky, moist flakes'], ['Medium', 135, 'Flaky and moist'], ['USDA safe minimum', 145, 'Opaque throughout', true]] }
        };
        const sel = island.querySelector('select');
        const unitBtns = Array.from(island.querySelectorAll('button')).filter(b => /°f|°c/i.test(b.textContent || ''));
        const heading = island.querySelector('h3');
        const tbody = island.querySelector('tbody');
        let unit = 'F';
        const renderMeat = () => {
          const key = sel?.value || 'beef-steak';
          const entry = MEAT_DATA[key] || MEAT_DATA['beef-steak'];
          if (heading) heading.textContent = `${entry.label} — internal temperatures`;
          if (tbody) {
            tbody.innerHTML = entry.rows.map(([doneness, fVal, note, safe]) => {
              const displayTemp = unit === 'C' ? `${Math.round((fVal - 32) * 5 / 9)}°C` : `${fVal}°F`;
              const rowCls = safe ? 'bg-[var(--tint-teal)]' : 'bg-[var(--bg)]';
              const badge = safe ? '<span class="ml-2 rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--accent-ink)]">Safe min</span>' : '';
              return `<tr class="${rowCls}"><td class="px-4 py-2.5 font-semibold text-[var(--ink)]">${escapeHtml(doneness)}${badge}</td><td class="px-4 py-2.5 font-[var(--font-mono)] font-bold text-[var(--accent-deep)]">${displayTemp}</td><td class="hidden px-4 py-2.5 text-[var(--muted)] sm:table-cell">${escapeHtml(note)}</td></tr>`;
            }).join('');
          }
        };
        if (sel) sel.addEventListener('change', renderMeat);
        unitBtns.forEach(b => {
          b.onclick = () => {
            unit = /c/i.test(b.textContent || '') ? 'C' : 'F';
            unitBtns.forEach(ub => {
              const active = ub === b;
              ub.setAttribute('aria-pressed', active ? 'true' : 'false');
              ub.className = active
                ? 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
            });
            renderMeat();
          };
        });
        renderMeat();
        return;
      }

      if (path.includes('ingredient-substitutions')) {
        const searchInp = island.querySelector('input[type="search"], input[type="text"], input');
        const sel = island.querySelector('select');
        const rows = Array.from(island.querySelectorAll('tbody tr, .grid > div, li')).filter(el => el.textContent.trim().length > 8 && !el.querySelector('input, select'));
        const filterItems = () => {
          const q = (searchInp?.value || '').trim().toLowerCase();
          const catVal = (sel?.value || '').toLowerCase();
          let shown = 0;
          rows.forEach(r => {
            const t = r.textContent.toLowerCase();
            const ok = (!q || t.includes(q)) && (!catVal || catVal === 'all' || t.includes(catVal.split('-')[0]));
            r.style.display = ok ? '' : 'none';
            if (ok) shown++;
          });
          renderIslandResults('Matching Entries', `${shown} item${shown === 1 ? '' : 's'}`, []);
        };
        inps.forEach(el => { el.addEventListener('input', filterItems); el.addEventListener('change', filterItems); });
        wirePressedGroups(filterItems);
        filterItems();
        return;
      }

      if (path.includes('recipe-scaler')) {
        const ta = island.querySelector('textarea');
        const outDiv = Array.from(island.querySelectorAll('div')).find(d => d.className.includes('whitespace-pre-wrap'));
        const origInp = island.querySelector('input[aria-label="Original servings"]');
        const targInp = island.querySelector('input[aria-label="Target servings"]');
        const servingsWrap = origInp?.parentElement;
        const multBadge = island.querySelector('span.rounded-full');
        const modeBtns = Array.from(island.querySelectorAll('button[aria-pressed]'));
        let mode = 'servings';
        let mult = 2;

        let multBar = island.querySelector('#rs-mult-bar');
        if (!multBar && servingsWrap && servingsWrap.parentElement) {
          multBar = document.createElement('div');
          multBar.id = 'rs-mult-bar';
          multBar.className = 'hidden flex items-center gap-1.5 text-sm';
          multBar.innerHTML = `
            <button data-rm="0.5" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-bold">×0.5</button>
            <button data-rm="1.5" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-bold">×1.5</button>
            <button data-rm="2" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-bold">×2</button>
            <button data-rm="3" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-bold">×3</button>
            <input id="rs-custom-mult" aria-label="Scale multiplier" inputmode="decimal" value="2" class="w-16 rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-sm font-semibold text-[var(--ink)]" />`;
          servingsWrap.parentElement.appendChild(multBar);
        }
        const customMultInp = island.querySelector('#rs-custom-mult');
        const fracMap = { '½': 0.5, '⅓': 1/3, '⅔': 2/3, '¼': 0.25, '¾': 0.75, '⅛': 0.125 };

        const scaleRecipe = () => {
          if (mode === 'servings' && origInp && targInp) {
            const orig = parseFloat(origInp.value) || 4;
            const targ = parseFloat(targInp.value) || 8;
            mult = orig > 0 ? (targ / orig) : 1;
          } else if (customMultInp) {
            mult = Math.max(0.05, parseFloat(customMultInp.value) || 1);
          }
          if (multBadge) multBadge.textContent = '×' + (Number.isInteger(mult) ? mult : mult.toFixed(2));
          const lines = (ta?.value || '').split(/\r?\n/).map(line => {
            let s = line;
            Object.entries(fracMap).forEach(([ch, val]) => { s = s.replace(new RegExp(ch, 'g'), ' ' + val); });
            const m = s.match(/^\s*(\d+(?:\s+\d+\/\d+|\/\d+|\.\d+)?)\s*(.*)$/);
            if (!m) return line;
            const rawQ = m[1].trim();
            let q = 0;
            if (rawQ.includes(' ') && rawQ.includes('/')) {
              const [w, f] = rawQ.split(/\s+/); const [n, d] = f.split('/'); q = (+w) + (+n) / (+d);
            } else if (rawQ.includes('/')) {
              const [n, d] = rawQ.split('/'); q = (+n) / (+d);
            } else q = parseFloat(rawQ) || 0;
            const scaled = Math.round(q * mult * 100) / 100;
            return `${scaled} ${m[2]}`;
          });
          if (outDiv) outDiv.textContent = lines.join('\n');
        };

        modeBtns.forEach(b => {
          b.onclick = () => {
            mode = /multiplier/i.test(b.textContent || '') ? 'multiplier' : 'servings';
            modeBtns.forEach(mb => {
              const on = mb === b;
              mb.setAttribute('aria-pressed', String(on));
              mb.className = on
                ? 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
            });
            if (servingsWrap) servingsWrap.style.display = mode === 'servings' ? '' : 'none';
            if (multBar) multBar.classList.toggle('hidden', mode !== 'multiplier');
            scaleRecipe();
          };
        });
        island.querySelectorAll('[data-rm]').forEach(b => {
          b.onclick = () => { if (customMultInp) customMultInp.value = b.dataset.rm; scaleRecipe(); };
        });
        const copyBtn = Array.from(island.querySelectorAll('button')).find(b => /copy/i.test(b.textContent || ''));
        if (copyBtn && outDiv) copyBtn.onclick = () => copyText(outDiv.textContent, copyBtn);
        if (ta) ta.addEventListener('input', scaleRecipe);
        [origInp, targInp, customMultInp].forEach(i => i && i.addEventListener('input', scaleRecipe));
        scaleRecipe();
        return;
      }

      const calcCook = () => {
        if (path.includes('air-fryer-converter')) {
          const temp = parseFloat(inps[0]?.value) || 400;
          const unit = inps[1]?.value || 'F';
          const mins = parseFloat(inps[2]?.value) || 30;
          const afTemp = unit === 'C' ? Math.round((temp - 15) / 5) * 5 : Math.round((temp - 25) / 5) * 5;
          const afMins = Math.max(1, Math.round(mins * 0.8));
          renderIslandResults('Air Fryer Setting', `${afTemp}°${unit} for ${afMins} min`, [
            ['Temperature', `${afTemp}°${unit} (${unit === 'C' ? '-15°C' : '-25°F'})`],
            ['Cook Time', `${afMins} min (-20%)`],
            ['Check / Shake At', `${Math.round(afMins / 2)} min`],
            ['Oven Original', `${temp}°${unit} · ${mins}m`]
          ]);
        } else if (path.includes('baking-pan-converter')) {
          const sels = island.querySelectorAll('select');
          const areaOf = (val) => {
            if (PANS[val]) return PANS[val];
            const nums = (val || '').match(/\d+(?:\.\d+)?/g)?.map(Number) || [8];
            return nums.length >= 2 ? nums[0] * nums[1] : Math.PI * Math.pow(nums[0] / 2, 2);
          };
          const a1 = areaOf(sels[0]?.value || '8-round');
          const a2 = areaOf(sels[1]?.value || '9x13');
          const ratio = a2 / (a1 || 1);
          renderIslandResults('Ingredient Multiplier', `${ratio.toFixed(2)}×`, [
            ['Original Pan Area', `${a1.toFixed(1)} in²`],
            ['Target Pan Area', `${a2.toFixed(1)} in²`],
            ['Scale Batter By', `${Math.round(ratio * 100)}%`],
            ['Bake Time Note', ratio > 1.15 ? 'Check 5–10m earlier if shallower' : 'Standard bake time']
          ]);
        } else if (path.includes('butter-converter')) {
          const amt = parseFloat(inps[0]?.value) || 1;
          const unit = (inps[1]?.value || 'sticks').toLowerCase();
          const toGrams = { stick: 113.4, sticks: 113.4, cup: 226.8, cups: 226.8, tbsp: 14.175, tsp: 4.725, gram: 1, grams: 1, g: 1, ounce: 28.35, ounces: 28.35, oz: 28.35 };
          const g = amt * (toGrams[unit] || 113.4);
          renderIslandResults('Butter Equivalents', `${(g / 113.4).toFixed(2)} sticks (${g.toFixed(1)} g)`, [
            ['US Sticks', (g / 113.4).toFixed(2)],
            ['US Cups', (g / 226.8).toFixed(2)],
            ['Tablespoons', (g / 14.175).toFixed(1)],
            ['Grams / Ounces', `${g.toFixed(1)} g · ${(g / 28.35).toFixed(2)} oz`]
          ]);
        } else if (path.includes('coffee-to-water-ratio')) {
          const selVal = island.querySelector('select')?.value || '16';
          const ratioNum = parseFloat((selVal.match(/\d+(?:\.\d+)?/) || ['16'])[0]) || 16;
          const numInps = island.querySelectorAll('input');
          const waterMl = parseFloat(numInps[0]?.value) || 500;
          const coffeeG = waterMl / ratioNum;
          renderIslandResults('Coffee Needed', `${coffeeG.toFixed(1)} g coffee`, [
            ['Ratio', `1 : ${ratioNum}`],
            ['Water', `${waterMl.toFixed(0)} mL (${(waterMl / 29.5735).toFixed(1)} fl oz)`],
            ['Tablespoons (~5g)', `${(coffeeG / 5).toFixed(1)} tbsp`],
            ['6-oz Cups', `${(waterMl / 177.4).toFixed(1)} cups`]
          ]);
        } else if (path.includes('cups-to-grams-converter')) {
          const sels = island.querySelectorAll('select');
          const ing = sels[0]?.value || 'flour-ap';
          const amt = parseFloat(island.querySelector('input')?.value) || 1;
          const fromU = (sels[1]?.value || 'cups').toLowerCase();
          const toU = (sels[2]?.value || 'grams').toLowerCase();
          const gPerCup = Object.entries(DENSITIES).find(([k]) => ing.includes(k))?.[1] || 140;
          const unitToCups = { cup: 1, cups: 1, tbsp: 1/16, tsp: 1/48, ml: 1/236.588, 'fl oz': 1/8, floz: 1/8, gram: 1/gPerCup, grams: 1/gPerCup, g: 1/gPerCup, ounce: 28.3495/gPerCup, ounces: 28.3495/gPerCup, oz: 28.3495/gPerCup };
          const cups = amt * (unitToCups[fromU] || 1);
          const grams = cups * gPerCup;
          const conv = toU.includes('gram') || toU === 'g' ? `${grams.toFixed(1)} g` : (toU.includes('oz') || toU.includes('ounce') ? `${(grams / 28.3495).toFixed(2)} oz` : `${(cups / (unitToCups[toU] || 1)).toFixed(2)} ${toU}`);
          renderIslandResults('Converted Weight / Volume', conv, [
            ['Grams', `${grams.toFixed(1)} g`],
            ['Ounces', `${(grams / 28.3495).toFixed(2)} oz`],
            ['US Cups', `${cups.toFixed(2)} cups`],
            ['Millilitres', `${(cups * 236.59).toFixed(0)} mL`]
          ]);
        } else if (path.includes('ml-to-cups')) {
          const cupMl = parseFloat((island.querySelector('select')?.value || '236.588').match(/\d+(?:\.\d+)?/)?.[0]) || 236.588;
          const numInps = island.querySelectorAll('input');
          const ml = parseFloat(numInps[0]?.value) || 250;
          const cups = ml / cupMl;
          renderIslandResults('Volume in Cups', `${cups.toFixed(3)} cups`, [
            ['US Legal Cups', (ml / 240).toFixed(2)],
            ['US Customary', (ml / 236.588).toFixed(2)],
            ['Fluid Ounces', `${(ml / 29.5735).toFixed(2)} fl oz`],
            ['Tablespoons', `${(ml / 14.7868).toFixed(1)} tbsp`]
          ]);
        } else if (path.includes('oven-temperature-converter')) {
          const val = parseFloat(island.querySelector('input')?.value) || 180;
          const unit = (island.querySelector('select')?.value || 'C').toUpperCase();
          let c = val;
          if (unit.includes('F')) c = (val - 32) * 5 / 9;
          else if (unit.includes('GAS')) c = val * 14 + 121;
          const f = c * 9 / 5 + 32;
          const fanC = c - 20;
          const gas = Math.max(1, Math.round((c - 121) / 14));
          renderIslandResults('Oven Equivalents', `${Math.round(f)}°F · ${Math.round(c)}°C`, [
            ['Conventional °C', `${Math.round(c)} °C`],
            ['Fan / Convection', `${Math.round(fanC)} °C`],
            ['Fahrenheit °F', `${Math.round(f)} °F`],
            ['UK Gas Mark', `Gas Mark ${gas}`]
          ]);
        } else if (path.includes('pizza-dough-calculator')) {
          const styleTxt = island.querySelector('select')?.selectedOptions?.[0]?.textContent || '62%';
          const hyd = (parseFloat((styleTxt.match(/(\d+)\s*%/) || [, '63'])[1]) || 63) / 100;
          const numInps = island.querySelectorAll('input');
          const balls = Math.max(1, parseFloat(numInps[0]?.value) || 4);
          const inches = parseFloat(numInps[1]?.value) || 12;
          const ballWeight = Math.round(inches * inches * 1.85);
          const totalWeight = balls * ballWeight;
          const flour = totalWeight / (1 + hyd + 0.028 + 0.004);
          const water = flour * hyd, salt = flour * 0.028, yeast = flour * 0.004;
          renderIslandResults('Bakers Formula', `${Math.round(flour)}g flour · ${Math.round(water)}g water`, [
            ['Flour (100%)', `${Math.round(flour)} g`],
            [`Water (${Math.round(hyd * 100)}%)`, `${Math.round(water)} g`],
            ['Fine Sea Salt (2.8%)', `${salt.toFixed(1)} g`],
            ['Instant Yeast (0.4%)', `${yeast.toFixed(1)} g (${balls}×${ballWeight}g)`]
          ]);
        } else if (path.includes('rice-to-water-ratio')) {
          const selTxt = island.querySelector('select')?.selectedOptions?.[0]?.textContent || '1:1.5';
          const ratio = parseFloat((selTxt.match(/1\s*:\s*(\d+(?:\.\d+)?)/) || [, '1.5'])[1]) || 1.5;
          const cups = parseFloat(island.querySelector('input')?.value) || 1;
          const water = cups * ratio;
          renderIslandResults('Water Required', `${water.toFixed(2)} cups water`, [
            ['Dry Rice', `${cups} cup${cups === 1 ? '' : 's'}`],
            ['Water', `${water.toFixed(2)} cups (${Math.round(water * 237)} mL)`],
            ['Cooked Yield', `~${(cups * 3).toFixed(1)} cups`],
            ['Simmer + Rest', ratio >= 2 ? '38 min + 10m rest' : '16 min + 10m rest']
          ]);
        } else if (path.includes('slow-cooker-converter')) {
          const hrs = parseFloat(island.querySelector('input')?.value) || 1;
          const mins = hrs * 60;
          const low = mins <= 30 ? '4–6 hours' : (mins <= 60 ? '6–8 hours' : '8–10 hours');
          const high = mins <= 30 ? '1.5–2.5 hours' : (mins <= 60 ? '3–4 hours' : '4–6 hours');
          renderIslandResults('Slow Cooker Time', `${low} on LOW`, [
            ['LOW Setting', low],
            ['HIGH Setting', high],
            ['Original Cook Time', `${hrs} hr (${Math.round(mins)} min)`],
            ['Liquid Tip', 'Reduce recipe liquid by ~25%']
          ]);
        } else if (path.includes('tablespoons-to-cups')) {
          const numInps = island.querySelectorAll('input');
          const tbsp = parseFloat(numInps[0]?.value) || 4;
          const cups = tbsp / 16;
          renderIslandResults('US Cups', `${cups.toFixed(3)} cups`, [
            ['Tablespoons', `${tbsp} tbsp`],
            ['Teaspoons', `${(tbsp * 3).toFixed(1)} tsp`],
            ['Fluid Ounces', `${(tbsp / 2).toFixed(2)} fl oz`],
            ['Millilitres', `${(tbsp * 14.787).toFixed(1)} mL`]
          ]);
        } else if (path.includes('turkey-cooking-time')) {
          const lbs = parseFloat(island.querySelector('input')?.value) || 14;
          const stuffed = getPressedText(0).toLowerCase().includes('stuffed') && !getPressedText(0).toLowerCase().includes('un');
          const minsPerLb = stuffed ? 15.5 : 13;
          const totMins = Math.round(lbs * minsPerLb);
          renderIslandResults('Roast Time at 325°F (165°C)', `${Math.floor(totMins / 60)}h ${totMins % 60}m`, [
            ['Target Temp', '165°F (74°C) thickest breast/thigh'],
            ['Fridge Thaw Time', `${Math.ceil(lbs / 4)} days`],
            ['Cold Water Thaw', `${(lbs * 0.5).toFixed(1)} hours`],
            ['Estimated Servings', `${Math.floor(lbs / 1.25)} guests`]
          ]);
        }
      };
      inps.forEach(el => { el.addEventListener('input', calcCook); el.addEventListener('change', calcCook); });
      wirePressedGroups(calcCook);
      calcCook();
      return;
    }

  }

  registerSuite('setupCookSuite', setupCookSuite);
  registerSuite('setupPhase4BCook', setupPhase4BCook);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
