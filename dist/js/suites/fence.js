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
  function setupPhase4BFence(ctx) {
    const path = ctx.path;
    const cat = ctx.category;
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;
    const { renderIslandResults, wirePressedGroups, getPressedText } = phase4bHelpers(island);
    if ((cat === 'fence' || path.includes('/fence/')) && !document.getElementById('tool-interactive-area')) {
      const inps = Array.from(island.querySelectorAll('input, select'));
      if (!inps.length) return;
      const num = (i, def) => { const v = parseFloat(inps[i]?.value); return isNaN(v) ? def : v; };
      const calcFence = () => {
        if (path.includes('gravel-calculator')) {
          const L = num(0, 20), W = num(1, 10), D = num(2, 3), dens = num(3, 1.4);
          const area = L * W, cuFt = area * (D / 12), cuYd = cuFt / 27, tons = cuYd * dens;
          renderIslandResults('Cubic Yards Needed', `${cuYd.toFixed(2)} yd³ (${tons.toFixed(2)} tons)`, [
            ['Tons (by weight)', `${tons.toFixed(2)} t`], ['Cubic feet', `${cuFt.toFixed(1)} ft³`], ['Area', `${area.toFixed(0)} ft²`], ['Depth', `${D} in`]
          ]);
        } else if (path.includes('mulch-calculator')) {
          const L = num(0, 20), W = num(1, 6), D = num(2, 3);
          const bagCuFt = parseFloat((island.querySelector('select')?.value || '2').match(/\d+(?:\.\d+)?/)?.[0]) || 2;
          const area = L * W, cuFt = area * (D / 12), cuYd = cuFt / 27, bags = Math.ceil(cuFt / bagCuFt);
          renderIslandResults('Bags Needed', `${bags} bags`, [
            ['Cubic yards (bulk)', `${cuYd.toFixed(2)} yd³`], ['Cubic feet', `${cuFt.toFixed(1)} ft³`], ['Area', `${area.toFixed(0)} ft²`], ['Depth', `${D} in`]
          ]);
        } else if (path.includes('deck-board-calculator')) {
          const W = num(0, 16), D = num(1, 12), bW = num(2, 5.5), gap = num(3, 0.125), bLen = num(4, 16), waste = num(5, 10);
          const rows = Math.ceil((D * 12) / (bW + gap));
          const linFt = rows * W;
          const withWaste = linFt * (1 + waste / 100);
          const boards = Math.ceil(withWaste / Math.max(1, bLen));
          renderIslandResults('Deck Boards Needed', `${boards} boards (${bLen} ft)`, [
            ['Rows of boards', String(rows)], ['Deck area', `${(W * D).toFixed(0)} ft²`], ['Linear feet (no waste)', `${linFt.toFixed(0)} ft`], ['Linear feet (+10% waste)', `${Math.ceil(withWaste)} ft`]
          ]);
        } else if (path.includes('fence-stain-calculator')) {
          const L = num(0, 100), H = num(1, 6), coats = num(2, 2), cov = Math.max(50, num(3, 200));
          const sides = getPressedText(0).includes('Both') || island.textContent.includes('Both sides') ? 2 : 1;
          const face = L * H, totalArea = face * sides * coats, gals = totalArea / cov;
          renderIslandResults('Stain / Sealer Needed', `${Math.ceil(gals)} gal (${gals.toFixed(1)} gal exact)`, [
            ['Face area (one side)', `${face.toFixed(0)} ft²`], ['Total area to cover', `${totalArea.toFixed(0)} ft²`]
          ]);
        } else if (path.includes('fence-post-spacing-calculator')) {
          const run = num(0, 100), maxSp = Math.max(1, num(1, 8));
          const sections = Math.max(1, Math.ceil(run / maxSp));
          const even = run / sections;
          renderIslandResults('Posts Required', `${sections + 1} posts`, [
            ['Sections', String(sections)], ['Even spacing', `${even.toFixed(2)} ft (${(even * 12).toFixed(1)} in)`]
          ]);
        } else if (path.includes('picket-spacing-calculator')) {
          const runFt = num(0, 8), pW = Math.max(0.5, num(1, 3.5)), gap = Math.max(0, num(2, 1.75));
          const runIn = runFt * 12;
          const pickets = Math.max(1, Math.floor((runIn - gap) / (pW + gap)));
          const evenGap = (runIn - pickets * pW) / (pickets + 1);
          renderIslandResults('Pickets Needed', `${pickets} pickets`, [
            ['Even gap to use', `${evenGap.toFixed(2)} in`], ['Picket width', `${pW} in`]
          ]);
        } else if (path.includes('concrete-per-post')) {
          const postW = num(0, 3.5), diam = num(1, 10), depthFt = num(2, 2.5), count = Math.max(1, num(3, 10));
          const bagVol = parseFloat((island.querySelector('select')?.value || '0.60').match(/0\.\d+/)?.[0]) || 0.60;
          const holeVol = Math.PI * Math.pow(diam / 24, 2) * depthFt - Math.pow(postW / 12, 2) * depthFt;
          const totVol = Math.max(0.1, holeVol * count);
          const bags = Math.ceil(totVol / bagVol);
          renderIslandResults('Concrete Bags', `${bags} bags`, [
            ['Bags for all posts', String(bags)], ['Total concrete', `${totVol.toFixed(2)} ft³`]
          ]);
        } else if (path.includes('fence-cost-estimator')) {
          const nums = Array.from(island.querySelectorAll('input')).map(i => parseFloat(i.value) || 0);
          const [len = 120, h = 6, gates = 1, postP = 18, railP = 11, pickP = 3.5, bagP = 6.5, gateP = 65] = nums;
          const sections = Math.ceil(Math.max(1, len - gates * 4) / 8);
          const posts = sections + 1 + gates;
          const rails = sections * (h > 5 ? 3 : 2);
          const pickets = Math.ceil(((len - gates * 4) * 12) / 5.5);
          const bags = posts * 2;
          const total = posts * postP + rails * railP + pickets * pickP + bags * bagP + gates * gateP;
          renderIslandResults('Estimated Material Cost', `$${total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, [
            ['Posts (' + posts + ')', `$${(posts * postP).toFixed(0)}`], ['Rails (' + rails + ')', `$${(rails * railP).toFixed(0)}`],
            ['Pickets (' + pickets + ')', `$${(pickets * pickP).toFixed(0)}`], ['Concrete + Gates', `$${(bags * bagP + gates * gateP).toFixed(0)}`]
          ]);
        } else {
          // wood-fence, privacy-fence, vinyl-fence, aluminum-fence, chain-link-fence, fence-material
          const nums = Array.from(island.querySelectorAll('input')).map(i => parseFloat(i.value));
          const len = nums[0] || 100, h = nums[1] || 6, sp = nums[2] || 8;
          const gates = nums[nums.length - 2] >= 0 && nums.length >= 5 ? nums[nums.length - 2] : 1;
          const gateW = nums[nums.length - 1] || 4;
          const netLen = Math.max(0, len - gates * gateW);
          const panels = Math.ceil(netLen / Math.max(1, sp));
          const posts = panels + 1;
          const rails = panels * (h >= 6 ? 3 : 2);
          const pW = nums[3] && nums[3] > 1 ? nums[3] : 5.5;
          const pGap = path.includes('wood-fence') && nums[4] >= 0 ? nums[4] : 0;
          const pickets = Math.ceil((netLen * 12) / Math.max(1, pW + pGap));
          const bags = posts * 2;
          renderIslandResults('Total Posts & Sections', `${posts} posts · ${panels} sections`, [
            ['Posts', String(posts)], ['Panels', String(panels)], ['Rails', String(rails)],
            ['Pickets', String(pickets)], ['Mesh', `${Math.ceil(netLen)} ft`], ['Top rail', `${Math.ceil(netLen)} ft`],
            ['Concrete (80 lb bags)', String(bags)]
          ]);
        }
      };
      inps.forEach(el => { el.addEventListener('input', calcFence); el.addEventListener('change', calcFence); });
      wirePressedGroups(calcFence);
      calcFence();
      return;
    }

  }

  registerSuite('setupFenceSuite', setupFenceSuite);
  registerSuite('setupPhase4BFence', setupPhase4BFence);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
