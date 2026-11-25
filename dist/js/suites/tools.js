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

  registerSuite('setupToolsSuite', setupToolsSuite);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
