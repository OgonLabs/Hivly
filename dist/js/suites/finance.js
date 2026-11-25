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

  function setupNetWorthCalculator(ctx) {
    const area = document.getElementById('tool-interactive-area');
    if (!area) return;

    area.innerHTML = `
      <div class="space-y-6" id="net-worth-app">
        <!-- Top Controls: Currency & Presets -->
        <div class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--rule)]">
          <div class="flex items-center gap-2">
            <label for="nw-currency" class="text-xs font-semibold text-[var(--muted)]">Currency:</label>
            <select id="nw-currency" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none cursor-pointer">
              <option value="$" selected>USD ($)</option>
              <option value="€">EUR (€)</option>
              <option value="£">GBP (£)</option>
              <option value="₹">INR (₹)</option>
              <option value="C$">CAD (C$)</option>
              <option value="A$">AUD (A$)</option>
              <option value="¥">JPY (¥)</option>
            </select>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-xs text-[var(--muted)] mr-1 hidden sm:inline">Presets:</span>
            <button type="button" data-preset="early" class="nw-preset-btn rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer">Early Career</button>
            <button type="button" data-preset="homeowner" class="nw-preset-btn rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer">Homeowner</button>
            <button type="button" data-preset="debtfree" class="nw-preset-btn rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer">Debt-Free</button>
            <button type="button" data-preset="reset" class="nw-preset-btn rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1 text-xs font-medium text-[var(--muted)] hover:text-rose-500 hover:border-rose-300 transition-colors cursor-pointer">Clear</button>
          </div>
        </div>

        <!-- Hero Net Worth Card -->
        <div class="rounded-2xl border border-[var(--rule)] bg-gradient-to-br from-[var(--bg)] via-[var(--card)] to-[var(--bg)] p-6 text-center shadow-sm relative overflow-hidden">
          <p class="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">Total Estimated Net Worth</p>
          <div id="nw-hero-display" class="text-4xl sm:text-5xl font-extrabold tracking-tight text-emerald-600 dark:text-emerald-400 py-1 font-mono">
            $163,000
          </div>
          <p id="nw-hero-badge" class="mt-1 text-xs font-medium text-[var(--ink-soft)]">
            Healthy Solvency: 1.70x Assets to Debt
          </p>

          <!-- Equity Ratio Bar -->
          <div class="mt-5 max-w-md mx-auto">
            <div class="flex justify-between text-xs text-[var(--muted)] mb-1 font-medium">
              <span id="nw-bar-equity-pct">Equity: 41%</span>
              <span id="nw-bar-debt-pct">Liabilities: 59%</span>
            </div>
            <div class="w-full h-2.5 rounded-full bg-rose-500/20 overflow-hidden flex">
              <div id="nw-bar-equity-fill" class="h-full bg-emerald-500 transition-all duration-300" style="width: 41%"></div>
              <div id="nw-bar-debt-fill" class="h-full bg-rose-500 transition-all duration-300" style="width: 59%"></div>
            </div>
          </div>

          <!-- Quick Stats Grid -->
          <div class="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
              <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Total Assets</span>
              <span id="nw-stat-assets" class="text-sm font-bold text-emerald-600 dark:text-emerald-400 font-mono">$395,000</span>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
              <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Total Liabilities</span>
              <span id="nw-stat-liabilities" class="text-sm font-bold text-rose-600 dark:text-rose-400 font-mono">$232,000</span>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
              <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Solvency Ratio</span>
              <span id="nw-stat-solvency" class="text-sm font-bold text-[var(--ink)] font-mono">1.70x</span>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
              <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Debt-to-Asset</span>
              <span id="nw-stat-dta" class="text-sm font-bold text-[var(--ink)] font-mono">58.7%</span>
            </div>
          </div>
        </div>

        <!-- 2-Column Balance Sheet Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <!-- Assets Column -->
          <div class="rounded-xl border border-emerald-500/30 bg-[var(--card)] p-4 sm:p-5 space-y-4">
            <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
              <div class="flex items-center gap-2">
                <span class="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-500/15 text-emerald-600 text-xs font-bold">▲</span>
                <h3 class="text-sm font-bold uppercase tracking-wider text-[var(--ink)]">Assets (What You Own)</h3>
              </div>
              <span id="nw-col-assets-total" class="text-xs font-bold font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">$395,000</span>
            </div>

            <div class="space-y-3">
              <div>
                <label for="nw-inp-cash" class="flex justify-between text-xs font-medium text-[var(--ink)] mb-1">
                  <span>Cash &amp; Checking / Savings</span>
                  <span class="text-[11px] text-[var(--muted)]">Bank accounts, emergency cash</span>
                </label>
                <div class="relative">
                  <span class="nw-sym-prefix absolute left-3 top-2.5 text-xs font-bold text-[var(--muted)]">$</span>
                  <input type="number" id="nw-inp-cash" value="15000" min="0" step="100" class="nw-asset-inp w-full pl-7 pr-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-emerald-500 focus:outline-none" />
                </div>
              </div>

              <div>
                <label for="nw-inp-investments" class="flex justify-between text-xs font-medium text-[var(--ink)] mb-1">
                  <span>Investments &amp; Stocks</span>
                  <span class="text-[11px] text-[var(--muted)]">Brokerage, ETFs, crypto</span>
                </label>
                <div class="relative">
                  <span class="nw-sym-prefix absolute left-3 top-2.5 text-xs font-bold text-[var(--muted)]">$</span>
                  <input type="number" id="nw-inp-investments" value="35000" min="0" step="500" class="nw-asset-inp w-full pl-7 pr-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-emerald-500 focus:outline-none" />
                </div>
              </div>

              <div>
                <label for="nw-inp-retirement" class="flex justify-between text-xs font-medium text-[var(--ink)] mb-1">
                  <span>Retirement Accounts</span>
                  <span class="text-[11px] text-[var(--muted)]">401(k), IRA, pension, super</span>
                </label>
                <div class="relative">
                  <span class="nw-sym-prefix absolute left-3 top-2.5 text-xs font-bold text-[var(--muted)]">$</span>
                  <input type="number" id="nw-inp-retirement" value="45000" min="0" step="500" class="nw-asset-inp w-full pl-7 pr-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-emerald-500 focus:outline-none" />
                </div>
              </div>

              <div>
                <label for="nw-inp-realestate" class="flex justify-between text-xs font-medium text-[var(--ink)] mb-1">
                  <span>Real Estate &amp; Primary Home</span>
                  <span class="text-[11px] text-[var(--muted)]">Market property value</span>
                </label>
                <div class="relative">
                  <span class="nw-sym-prefix absolute left-3 top-2.5 text-xs font-bold text-[var(--muted)]">$</span>
                  <input type="number" id="nw-inp-realestate" value="280000" min="0" step="1000" class="nw-asset-inp w-full pl-7 pr-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-emerald-500 focus:outline-none" />
                </div>
              </div>

              <div>
                <label for="nw-inp-vehicles" class="flex justify-between text-xs font-medium text-[var(--ink)] mb-1">
                  <span>Vehicles &amp; Automobiles</span>
                  <span class="text-[11px] text-[var(--muted)]">Current estimated resale</span>
                </label>
                <div class="relative">
                  <span class="nw-sym-prefix absolute left-3 top-2.5 text-xs font-bold text-[var(--muted)]">$</span>
                  <input type="number" id="nw-inp-vehicles" value="15000" min="0" step="500" class="nw-asset-inp w-full pl-7 pr-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-emerald-500 focus:outline-none" />
                </div>
              </div>

              <div>
                <label for="nw-inp-otherassets" class="flex justify-between text-xs font-medium text-[var(--ink)] mb-1">
                  <span>Other Personal Assets</span>
                  <span class="text-[11px] text-[var(--muted)]">Jewelry, art, collectibles, tech</span>
                </label>
                <div class="relative">
                  <span class="nw-sym-prefix absolute left-3 top-2.5 text-xs font-bold text-[var(--muted)]">$</span>
                  <input type="number" id="nw-inp-otherassets" value="5000" min="0" step="250" class="nw-asset-inp w-full pl-7 pr-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-emerald-500 focus:outline-none" />
                </div>
              </div>
            </div>
          </div>

          <!-- Liabilities Column -->
          <div class="rounded-xl border border-rose-500/30 bg-[var(--card)] p-4 sm:p-5 space-y-4">
            <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
              <div class="flex items-center gap-2">
                <span class="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-rose-500/15 text-rose-600 text-xs font-bold">▼</span>
                <h3 class="text-sm font-bold uppercase tracking-wider text-[var(--ink)]">Liabilities (What You Owe)</h3>
              </div>
              <span id="nw-col-liabilities-total" class="text-xs font-bold font-mono text-rose-600 dark:text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full">$232,000</span>
            </div>

            <div class="space-y-3">
              <div>
                <label for="nw-inp-mortgage" class="flex justify-between text-xs font-medium text-[var(--ink)] mb-1">
                  <span>Mortgages &amp; Property Loans</span>
                  <span class="text-[11px] text-[var(--muted)]">Remaining principal</span>
                </label>
                <div class="relative">
                  <span class="nw-sym-prefix absolute left-3 top-2.5 text-xs font-bold text-[var(--muted)]">$</span>
                  <input type="number" id="nw-inp-mortgage" value="210000" min="0" step="1000" class="nw-liability-inp w-full pl-7 pr-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-rose-500 focus:outline-none" />
                </div>
              </div>

              <div>
                <label for="nw-inp-autoloan" class="flex justify-between text-xs font-medium text-[var(--ink)] mb-1">
                  <span>Auto Loans</span>
                  <span class="text-[11px] text-[var(--muted)]">Vehicle financing balance</span>
                </label>
                <div class="relative">
                  <span class="nw-sym-prefix absolute left-3 top-2.5 text-xs font-bold text-[var(--muted)]">$</span>
                  <input type="number" id="nw-inp-autoloan" value="8000" min="0" step="250" class="nw-liability-inp w-full pl-7 pr-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-rose-500 focus:outline-none" />
                </div>
              </div>

              <div>
                <label for="nw-inp-studentloan" class="flex justify-between text-xs font-medium text-[var(--ink)] mb-1">
                  <span>Student &amp; Education Debt</span>
                  <span class="text-[11px] text-[var(--muted)]">Federal &amp; private loans</span>
                </label>
                <div class="relative">
                  <span class="nw-sym-prefix absolute left-3 top-2.5 text-xs font-bold text-[var(--muted)]">$</span>
                  <input type="number" id="nw-inp-studentloan" value="12000" min="0" step="250" class="nw-liability-inp w-full pl-7 pr-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-rose-500 focus:outline-none" />
                </div>
              </div>

              <div>
                <label for="nw-inp-creditcards" class="flex justify-between text-xs font-medium text-[var(--ink)] mb-1">
                  <span>Credit Card Balances</span>
                  <span class="text-[11px] text-[var(--muted)]">Revolving consumer debt</span>
                </label>
                <div class="relative">
                  <span class="nw-sym-prefix absolute left-3 top-2.5 text-xs font-bold text-[var(--muted)]">$</span>
                  <input type="number" id="nw-inp-creditcards" value="2000" min="0" step="100" class="nw-liability-inp w-full pl-7 pr-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-rose-500 focus:outline-none" />
                </div>
              </div>

              <div>
                <label for="nw-inp-otherdebt" class="flex justify-between text-xs font-medium text-[var(--ink)] mb-1">
                  <span>Personal Loans &amp; Other Debt</span>
                  <span class="text-[11px] text-[var(--muted)]">Medical, tax, promissory notes</span>
                </label>
                <div class="relative">
                  <span class="nw-sym-prefix absolute left-3 top-2.5 text-xs font-bold text-[var(--muted)]">$</span>
                  <input type="number" id="nw-inp-otherdebt" value="0" min="0" step="100" class="nw-liability-inp w-full pl-7 pr-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-rose-500 focus:outline-none" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Action Panel -->
        <div class="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--rule)]">
          <div class="flex flex-wrap items-center gap-3">
            <button type="button" id="nw-copy-btn" class="rounded-xl px-5 py-2.5 text-sm font-semibold bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 shadow-sm transition-all active:scale-95 cursor-pointer flex items-center gap-2">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2"></path></svg>
              <span>Copy Balance Sheet</span>
            </button>
            <button type="button" id="nw-download-btn" class="rounded-xl px-4 py-2.5 text-sm font-semibold border border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] hover:border-[var(--accent)] transition-all cursor-pointer flex items-center gap-2">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
              <span>Download Statement (.txt)</span>
            </button>
          </div>
          <button type="button" id="nw-reset-btn" class="rounded-xl px-4 py-2 text-xs font-semibold text-[var(--muted)] hover:text-rose-500 transition-colors cursor-pointer">
            Reset to Defaults
          </button>
        </div>
      </div>
    `;

    // Elements & State
    let currentSym = '$';
    const currencySelect = document.getElementById('nw-currency');
    const heroDisplay = document.getElementById('nw-hero-display');
    const heroBadge = document.getElementById('nw-hero-badge');
    const statAssets = document.getElementById('nw-stat-assets');
    const statLiabilities = document.getElementById('nw-stat-liabilities');
    const statSolvency = document.getElementById('nw-stat-solvency');
    const statDta = document.getElementById('nw-stat-dta');
    const colAssetsTotal = document.getElementById('nw-col-assets-total');
    const colLiabilitiesTotal = document.getElementById('nw-col-liabilities-total');
    const barEquityPct = document.getElementById('nw-bar-equity-pct');
    const barDebtPct = document.getElementById('nw-bar-debt-pct');
    const barEquityFill = document.getElementById('nw-bar-equity-fill');
    const barDebtFill = document.getElementById('nw-bar-debt-fill');

    const assetInps = Array.from(area.querySelectorAll('.nw-asset-inp'));
    const liabilityInps = Array.from(area.querySelectorAll('.nw-liability-inp'));
    const allInps = [...assetInps, ...liabilityInps];

    function fmtMoney(num) {
      const rounded = Math.round(num);
      if (rounded < 0) {
        return `-${currentSym}${Math.abs(rounded).toLocaleString()}`;
      }
      return `${currentSym}${rounded.toLocaleString()}`;
    }

    function calculate() {
      let totalAssets = 0;
      assetInps.forEach(i => {
        totalAssets += Math.max(0, parseFloat(i.value) || 0);
      });

      let totalLiabilities = 0;
      liabilityInps.forEach(i => {
        totalLiabilities += Math.max(0, parseFloat(i.value) || 0);
      });

      const netWorth = totalAssets - totalLiabilities;

      if (heroDisplay) {
        heroDisplay.textContent = fmtMoney(netWorth);
        heroDisplay.classList.remove('text-emerald-600', 'dark:text-emerald-400', 'text-rose-600', 'dark:text-rose-400', 'text-[var(--ink)]');
        if (netWorth > 0) {
          heroDisplay.classList.add('text-emerald-600', 'dark:text-emerald-400');
        } else if (netWorth < 0) {
          heroDisplay.classList.add('text-rose-600', 'dark:text-rose-400');
        } else {
          heroDisplay.classList.add('text-[var(--ink)]');
        }
      }

      if (statAssets) statAssets.textContent = fmtMoney(totalAssets);
      if (statLiabilities) statLiabilities.textContent = fmtMoney(totalLiabilities);
      if (colAssetsTotal) colAssetsTotal.textContent = fmtMoney(totalAssets);
      if (colLiabilitiesTotal) colLiabilitiesTotal.textContent = fmtMoney(totalLiabilities);

      const solvency = totalLiabilities > 0 ? (totalAssets / totalLiabilities).toFixed(2) + 'x' : 'Debt Free';
      const dta = totalAssets > 0 ? ((totalLiabilities / totalAssets) * 100).toFixed(1) + '%' : (totalLiabilities > 0 ? '100%' : '0.0%');
      const equityPct = totalAssets > 0 ? Math.max(0, Math.min(100, Math.round(((totalAssets - totalLiabilities) / totalAssets) * 100))) : 0;
      const debtPct = totalAssets > 0 ? Math.min(100, Math.round((totalLiabilities / totalAssets) * 100)) : (totalLiabilities > 0 ? 100 : 0);

      if (statSolvency) statSolvency.textContent = solvency;
      if (statDta) statDta.textContent = dta;

      if (heroBadge) {
        if (totalLiabilities === 0 && totalAssets > 0) {
          heroBadge.textContent = '🌟 Debt-Free! 100% of your assets are pure equity.';
        } else if (netWorth > 0) {
          heroBadge.textContent = `Healthy Solvency: ${solvency} Assets to Debt (${equityPct}% Equity)`;
        } else if (netWorth < 0) {
          heroBadge.textContent = `⚠️ Negative Net Worth (Liabilities exceed assets by ${fmtMoney(Math.abs(netWorth))})`;
        } else {
          heroBadge.textContent = 'Breakeven Balance Sheet ($0 Net Worth)';
        }
      }

      if (barEquityPct) barEquityPct.textContent = `Equity: ${equityPct}%`;
      if (barDebtPct) barDebtPct.textContent = `Liabilities: ${debtPct}%`;
      if (barEquityFill) barEquityFill.style.width = `${equityPct}%`;
      if (barDebtFill) barDebtFill.style.width = `${debtPct}%`;
    }

    // Currency Switcher
    if (currencySelect) {
      currencySelect.addEventListener('change', () => {
        currentSym = currencySelect.value;
        area.querySelectorAll('.nw-sym-prefix').forEach(p => {
          p.textContent = currentSym;
        });
        calculate();
      });
    }

    // Input listeners
    allInps.forEach(i => {
      i.addEventListener('input', calculate);
    });

    // Preset configurations
    const presets = {
      early: {
        cash: 8000,
        investments: 15000,
        retirement: 12000,
        realestate: 0,
        vehicles: 9000,
        otherassets: 2000,
        mortgage: 0,
        autoloan: 6000,
        studentloan: 24000,
        creditcards: 1500,
        otherdebt: 0
      },
      homeowner: {
        cash: 35000,
        investments: 85000,
        retirement: 140000,
        realestate: 480000,
        vehicles: 28000,
        otherassets: 10000,
        mortgage: 340000,
        autoloan: 14000,
        studentloan: 0,
        creditcards: 2500,
        otherdebt: 0
      },
      debtfree: {
        cash: 65000,
        investments: 420000,
        retirement: 380000,
        realestate: 550000,
        vehicles: 35000,
        otherassets: 25000,
        mortgage: 0,
        autoloan: 0,
        studentloan: 0,
        creditcards: 0,
        otherdebt: 0
      },
      reset: {
        cash: 0,
        investments: 0,
        retirement: 0,
        realestate: 0,
        vehicles: 0,
        otherassets: 0,
        mortgage: 0,
        autoloan: 0,
        studentloan: 0,
        creditcards: 0,
        otherdebt: 0
      }
    };

    function applyPreset(presetKey) {
      const p = presets[presetKey];
      if (!p) return;
      document.getElementById('nw-inp-cash').value = p.cash;
      document.getElementById('nw-inp-investments').value = p.investments;
      document.getElementById('nw-inp-retirement').value = p.retirement;
      document.getElementById('nw-inp-realestate').value = p.realestate;
      document.getElementById('nw-inp-vehicles').value = p.vehicles;
      document.getElementById('nw-inp-otherassets').value = p.otherassets;

      document.getElementById('nw-inp-mortgage').value = p.mortgage;
      document.getElementById('nw-inp-autoloan').value = p.autoloan;
      document.getElementById('nw-inp-studentloan').value = p.studentloan;
      document.getElementById('nw-inp-creditcards').value = p.creditcards;
      document.getElementById('nw-inp-otherdebt').value = p.otherdebt;
      calculate();
    }

    area.querySelectorAll('.nw-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const pKey = btn.getAttribute('data-preset');
        applyPreset(pKey);
      });
    });

    const resetBtn = document.getElementById('nw-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        applyPreset('reset');
      });
    }

    function generateStatementText() {
      const getVal = id => {
        const el = document.getElementById(id);
        return el ? (parseFloat(el.value) || 0) : 0;
      };

      const cash = getVal('nw-inp-cash');
      const inv = getVal('nw-inp-investments');
      const ret = getVal('nw-inp-retirement');
      const re = getVal('nw-inp-realestate');
      const veh = getVal('nw-inp-vehicles');
      const othA = getVal('nw-inp-otherassets');
      const totalA = cash + inv + ret + re + veh + othA;

      const mort = getVal('nw-inp-mortgage');
      const auto = getVal('nw-inp-autoloan');
      const stud = getVal('nw-inp-studentloan');
      const cc = getVal('nw-inp-creditcards');
      const othD = getVal('nw-inp-otherdebt');
      const totalL = mort + auto + stud + cc + othD;

      const nw = totalA - totalL;
      const solvency = totalL > 0 ? (totalA / totalL).toFixed(2) + 'x' : 'Debt Free';
      const dta = totalA > 0 ? ((totalL / totalA) * 100).toFixed(1) + '%' : '0.0%';

      return [
        '====================================================',
        '       PERSONAL BALANCE SHEET & NET WORTH           ',
        '   Generated via Hivly (https://hivly.live)          ',
        '====================================================',
        '',
        'ASSETS (WHAT YOU OWN):',
        `  • Cash & Savings:             ${fmtMoney(cash)}`,
        `  • Investments & Stocks:       ${fmtMoney(inv)}`,
        `  • Retirement Accounts:        ${fmtMoney(ret)}`,
        `  • Real Estate / Home:         ${fmtMoney(re)}`,
        `  • Vehicles:                   ${fmtMoney(veh)}`,
        `  • Other Personal Assets:      ${fmtMoney(othA)}`,
        '----------------------------------------------------',
        `  TOTAL ASSETS:                 ${fmtMoney(totalA)}`,
        '',
        'LIABILITIES (WHAT YOU OWE):',
        `  • Mortgages & Property Loans: ${fmtMoney(mort)}`,
        `  • Auto Loans:                 ${fmtMoney(auto)}`,
        `  • Student / Education Debt:   ${fmtMoney(stud)}`,
        `  • Credit Card Balances:       ${fmtMoney(cc)}`,
        `  • Personal & Other Loans:     ${fmtMoney(othD)}`,
        '----------------------------------------------------',
        `  TOTAL LIABILITIES:            ${fmtMoney(totalL)}`,
        '',
        '====================================================',
        `  💎 NET WORTH:                 ${fmtMoney(nw)}`,
        `  Solvency Ratio:               ${solvency}`,
        `  Debt-to-Asset Ratio:          ${dta}`,
        '===================================================='
      ].join('\\n');
    }

    const copyBtn = document.getElementById('nw-copy-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const text = generateStatementText();
        copyText(text, copyBtn);
      });
    }

    const downloadBtn = document.getElementById('nw-download-btn');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        const text = generateStatementText();
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'personal-balance-sheet.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      });
    }

    // Initial calculation
    calculate();
  }


  // ------------------------------------------
  // 5B. FINANCE SUITE DEDICATED OVERHAULS (16 Tools)
  // Replaces generic fallback textareas with rich interactive calculators
  // ------------------------------------------
  
  // ==========================================
  // VISUAL PREVIEW & GENERATOR SUITES (23 Tools)
  // Replaces generic textareas with domain-tailored interactive controls & live visual previews
  // ==========================================
  // ==========================================
  // LYRIC VIDEO & REEL STUDIO (/video/lyric-video-generator/)
  // 100% Client-Side In-Browser Video + Audio + Text Animation & MediaRecorder Export
  // ==========================================
  function setupFinanceGenericOverhauls(ctx) {
    const area = document.getElementById('tool-interactive-area');
    if (!area) return false;

    const island = area.closest('astro-island');
    const slug = (island && island.getAttribute('data-tool')) || ctx.tool || '';
    const path = ctx.path || '';

    const fmt = (v, s = '$') => {
      const r = Math.round(v);
      return r < 0 ? `-${s}${Math.abs(r).toLocaleString()}` : `${s}${r.toLocaleString()}`;
    };
    const fmtDec = (v, s = '$', d = 2) => {
      const isNeg = v < 0;
      const str = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
      return isNeg ? `-${s}${str}` : `${s}${str}`;
    };

    // 1. Bill Splitter
    if (slug === 'bill-splitter' || path.includes('bill-splitter')) {
      area.innerHTML = `
        <div class="space-y-6">
          <div class="rounded-2xl border border-[var(--rule)] bg-gradient-to-br from-[var(--bg)] via-[var(--card)] to-[var(--bg)] p-6 text-center shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">Total Per Person</p>
            <div id="bs-hero" class="text-4xl sm:text-5xl font-extrabold text-emerald-600 dark:text-emerald-400 py-1 font-mono">$35.40</div>
            <p id="bs-sub" class="text-xs text-[var(--ink-soft)] mt-1">Includes $5.40 tip each (18% tip on $120.00)</p>
            <div class="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Bill Per Person</span>
                <span id="bs-bill-per-person" class="text-sm font-bold text-[var(--ink)] font-mono">$30.00</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Tip Per Person</span>
                <span id="bs-tip-per-person" class="text-sm font-bold text-amber-500 font-mono">$5.40</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Total Tip</span>
                <span id="bs-total-tip" class="text-sm font-bold text-[var(--ink)] font-mono">$21.60</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Total Bill + Tip</span>
                <span id="bs-total-bill" class="text-sm font-bold text-[var(--ink)] font-mono">$141.60</span>
              </div>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-3">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Bill Amount ($)</label>
              <input type="number" id="bs-amount" value="120" min="0" step="1" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-2">Tip Percentage</label>
                <div class="flex flex-wrap gap-1.5" id="bs-tip-btns">
                  <button type="button" data-tip="0" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] cursor-pointer">0%</button>
                  <button type="button" data-tip="10" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] cursor-pointer">10%</button>
                  <button type="button" data-tip="15" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] cursor-pointer">15%</button>
                  <button type="button" data-tip="18" class="rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] px-2.5 py-1 text-xs font-semibold cursor-pointer">18%</button>
                  <button type="button" data-tip="20" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] cursor-pointer">20%</button>
                  <button type="button" data-tip="25" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] cursor-pointer">25%</button>
                </div>
                <div class="mt-2 flex items-center gap-2">
                  <span class="text-xs text-[var(--muted)]">Custom Tip %:</span>
                  <input type="number" id="bs-tip" value="18" min="0" max="100" class="w-20 px-2 py-1 text-xs rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:outline-none" />
                </div>
              </div>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-3">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Number of People</label>
              <div class="flex items-center gap-2">
                <button type="button" id="bs-dec" class="w-9 h-9 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-sm font-bold text-[var(--ink)] hover:border-[var(--accent)] cursor-pointer">-</button>
                <input type="number" id="bs-people" value="4" min="1" max="100" class="w-24 text-center py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono font-bold focus:outline-none" />
                <button type="button" id="bs-inc" class="w-9 h-9 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-sm font-bold text-[var(--ink)] hover:border-[var(--accent)] cursor-pointer">+</button>
              </div>
              <div class="pt-2">
                <label class="flex items-center gap-2 cursor-pointer text-xs text-[var(--ink)]">
                  <input type="checkbox" id="bs-round" class="rounded border-[var(--rule)] cursor-pointer" />
                  <span>Round up per person to nearest dollar</span>
                </label>
              </div>
              <div class="pt-3">
                <button type="button" id="bs-copy" class="rounded-xl px-4 py-2 text-xs font-semibold bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 shadow-sm transition-all active:scale-95 cursor-pointer">
                  Copy Bill Summary
                </button>
              </div>
            </div>
          </div>
        </div>
      `;

      const amtInp = document.getElementById('bs-amount');
      const tipInp = document.getElementById('bs-tip');
      const pplInp = document.getElementById('bs-people');
      const roundCb = document.getElementById('bs-round');

      function calc() {
        const amt = Math.max(0, parseFloat(amtInp.value) || 0);
        const tipPct = Math.max(0, parseFloat(tipInp.value) || 0);
        const ppl = Math.max(1, parseInt(pplInp.value, 10) || 1);
        const round = roundCb.checked;

        const tipTotal = amt * (tipPct / 100);
        const billTotal = amt + tipTotal;
        let perPerson = billTotal / ppl;
        if (round) perPerson = Math.ceil(perPerson);

        const billPerPerson = amt / ppl;
        const tipPerPerson = tipTotal / ppl;

        document.getElementById('bs-hero').textContent = fmtDec(perPerson);
        document.getElementById('bs-sub').textContent = `Includes ${fmtDec(tipPerPerson)} tip each (${tipPct}% tip on ${fmtDec(amt)})`;
        document.getElementById('bs-bill-per-person').textContent = fmtDec(billPerPerson);
        document.getElementById('bs-tip-per-person').textContent = fmtDec(tipPerPerson);
        document.getElementById('bs-total-tip').textContent = fmtDec(tipTotal);
        document.getElementById('bs-total-bill').textContent = fmtDec(billTotal);
      }

      [amtInp, tipInp, pplInp, roundCb].forEach(el => {
        el.addEventListener('input', calc);
        el.addEventListener('change', calc);
      });

      document.querySelectorAll('#bs-tip-btns button').forEach(btn => {
        btn.addEventListener('click', () => {
          tipInp.value = btn.getAttribute('data-tip');
          document.querySelectorAll('#bs-tip-btns button').forEach(b => {
            b.className = b === btn
              ? 'rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] px-2.5 py-1 text-xs font-semibold cursor-pointer'
              : 'rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] cursor-pointer';
          });
          calc();
        });
      });

      document.getElementById('bs-dec').addEventListener('click', () => {
        pplInp.value = Math.max(1, (parseInt(pplInp.value, 10) || 1) - 1);
        calc();
      });
      document.getElementById('bs-inc').addEventListener('click', () => {
        pplInp.value = (parseInt(pplInp.value, 10) || 1) + 1;
        calc();
      });

      document.getElementById('bs-copy').addEventListener('click', () => {
        const t = `=== BILL SPLIT SUMMARY ===\nBill: ${document.getElementById('bs-total-bill').textContent}\nTip: ${document.getElementById('bs-total-tip').textContent}\nPeople: ${pplInp.value}\nTotal Per Person: ${document.getElementById('bs-hero').textContent}`;
        copyText(t, document.getElementById('bs-copy'));
      });

      calc();
      return true;
    }

    // 2. Break-Even Calculator
    if (slug === 'break-even-calculator' || path.includes('break-even')) {
      area.innerHTML = `
        <div class="space-y-6">
          <div class="rounded-2xl border border-[var(--rule)] bg-gradient-to-br from-[var(--bg)] via-[var(--card)] to-[var(--bg)] p-6 text-center shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">Break-Even Units Required</p>
            <div id="be-hero" class="text-4xl sm:text-5xl font-extrabold text-emerald-600 dark:text-emerald-400 py-1 font-mono">500 Units</div>
            <p id="be-sub" class="text-xs text-[var(--ink-soft)] mt-1">Requires $25,000 in sales revenue to cover all costs</p>
            <div class="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Break-Even Revenue</span>
                <span id="be-revenue" class="text-sm font-bold text-[var(--ink)] font-mono">$25,000</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Contribution / Unit</span>
                <span id="be-contrib-unit" class="text-sm font-bold text-emerald-600 font-mono">$30.00</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Contribution Ratio</span>
                <span id="be-contrib-ratio" class="text-sm font-bold text-[var(--ink)] font-mono">60.0%</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Variable Cost Ratio</span>
                <span id="be-var-ratio" class="text-sm font-bold text-[var(--ink)] font-mono">40.0%</span>
              </div>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Total Fixed Costs ($)</label>
              <input type="number" id="be-fixed" value="15000" min="0" step="500" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
              <span class="text-[11px] text-[var(--muted)] block">Rent, salaries, software, overhead</span>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Price Per Unit ($)</label>
              <input type="number" id="be-price" value="50" min="0.01" step="1" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
              <span class="text-[11px] text-[var(--muted)] block">Selling price to customer</span>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Variable Cost Per Unit ($)</label>
              <input type="number" id="be-varcost" value="20" min="0" step="1" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
              <span class="text-[11px] text-[var(--muted)] block">Materials, shipping, direct labor</span>
            </div>
          </div>
        </div>
      `;

      const fInp = document.getElementById('be-fixed');
      const pInp = document.getElementById('be-price');
      const vInp = document.getElementById('be-varcost');

      function calcBE() {
        const fixed = Math.max(0, parseFloat(fInp.value) || 0);
        const price = Math.max(0.01, parseFloat(pInp.value) || 0.01);
        const vcost = Math.max(0, parseFloat(vInp.value) || 0);

        const cm = price - vcost;
        if (cm <= 0) {
          document.getElementById('be-hero').textContent = 'Cannot Break Even';
          document.getElementById('be-sub').textContent = 'Variable cost per unit meets or exceeds selling price';
          return;
        }

        const units = Math.ceil(fixed / cm);
        const revenue = units * price;
        const cmRatio = (cm / price) * 100;
        const vcRatio = (vcost / price) * 100;

        document.getElementById('be-hero').textContent = `${units.toLocaleString()} Units`;
        document.getElementById('be-sub').textContent = `Requires ${fmt(revenue)} in sales revenue to cover all costs`;
        document.getElementById('be-revenue').textContent = fmt(revenue);
        document.getElementById('be-contrib-unit').textContent = fmtDec(cm);
        document.getElementById('be-contrib-ratio').textContent = `${cmRatio.toFixed(1)}%`;
        document.getElementById('be-var-ratio').textContent = `${vcRatio.toFixed(1)}%`;
      }

      [fInp, pInp, vInp].forEach(i => i.addEventListener('input', calcBE));
      calcBE();
      return true;
    }

    // 3. ROI Calculator
    if (slug === 'roi-calculator' || path.includes('roi-calculator')) {
      area.innerHTML = `
        <div class="space-y-6">
          <div class="rounded-2xl border border-[var(--rule)] bg-gradient-to-br from-[var(--bg)] via-[var(--card)] to-[var(--bg)] p-6 text-center shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">Total Return on Investment (ROI)</p>
            <div id="roi-hero" class="text-4xl sm:text-5xl font-extrabold text-emerald-600 dark:text-emerald-400 py-1 font-mono">+65.0%</div>
            <p id="roi-sub" class="text-xs text-[var(--ink-soft)] mt-1">Annualized CAGR: 18.2% per year over 3 years</p>
            <div class="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Net Profit</span>
                <span id="roi-profit" class="text-sm font-bold text-emerald-600 font-mono">+$6,500</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Annualized Return</span>
                <span id="roi-cagr" class="text-sm font-bold text-[var(--ink)] font-mono">18.2% / yr</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Multiple</span>
                <span id="roi-mult" class="text-sm font-bold text-[var(--ink)] font-mono">1.65x</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Final Value</span>
                <span id="roi-final" class="text-sm font-bold text-[var(--ink)] font-mono">$16,500</span>
              </div>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Initial Investment ($)</label>
              <input type="number" id="roi-inp-init" value="10000" min="0" step="500" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Final Value / Returned ($)</label>
              <input type="number" id="roi-inp-end" value="16500" min="0" step="500" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Investment Length (Years)</label>
              <input type="number" id="roi-inp-years" value="3" min="0.1" step="0.5" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
            </div>
          </div>
        </div>
      `;

      const initInp = document.getElementById('roi-inp-init');
      const endInp = document.getElementById('roi-inp-end');
      const yrInp = document.getElementById('roi-inp-years');

      function calcROI() {
        const init = Math.max(0.01, parseFloat(initInp.value) || 0.01);
        const end = Math.max(0, parseFloat(endInp.value) || 0);
        const yrs = Math.max(0.01, parseFloat(yrInp.value) || 1);

        const profit = end - init;
        const roi = (profit / init) * 100;
        const mult = end / init;
        const cagr = (Math.pow(mult, 1 / yrs) - 1) * 100;

        document.getElementById('roi-hero').textContent = `${roi >= 0 ? '+' : ''}${roi.toFixed(1)}%`;
        document.getElementById('roi-hero').className = roi >= 0
          ? 'text-4xl sm:text-5xl font-extrabold text-emerald-600 dark:text-emerald-400 py-1 font-mono'
          : 'text-4xl sm:text-5xl font-extrabold text-rose-600 dark:text-rose-400 py-1 font-mono';

        document.getElementById('roi-sub').textContent = `Annualized CAGR: ${cagr.toFixed(1)}% per year over ${yrs} years`;
        document.getElementById('roi-profit').textContent = `${profit >= 0 ? '+' : ''}${fmt(profit)}`;
        document.getElementById('roi-cagr').textContent = `${cagr.toFixed(1)}% / yr`;
        document.getElementById('roi-mult').textContent = `${mult.toFixed(2)}x`;
        document.getElementById('roi-final').textContent = fmt(end);
      }

      [initInp, endInp, yrInp].forEach(i => i.addEventListener('input', calcROI));
      calcROI();
      return true;
    }

    // 4. Rule of 72 Calculator
    if (slug === 'rule-of-72-calculator' || path.includes('rule-of-72')) {
      area.innerHTML = `
        <div class="space-y-6">
          <div class="rounded-2xl border border-[var(--rule)] bg-gradient-to-br from-[var(--bg)] via-[var(--card)] to-[var(--bg)] p-6 text-center shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">Time to Double Your Money</p>
            <div id="r72-hero" class="text-4xl sm:text-5xl font-extrabold text-emerald-600 dark:text-emerald-400 py-1 font-mono">9.0 Years</div>
            <p id="r72-sub" class="text-xs text-[var(--ink-soft)] mt-1">At 8.0% annual compound return, $10,000 doubles to $20,000</p>
            <div class="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Rule of 72 Estimate</span>
                <span id="r72-est" class="text-sm font-bold text-[var(--ink)] font-mono">9.0 yrs</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Exact Compound Time</span>
                <span id="r72-exact" class="text-sm font-bold text-emerald-600 font-mono">9.01 yrs</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Quadruple (4x) Time</span>
                <span id="r72-4x" class="text-sm font-bold text-[var(--ink)] font-mono">18.0 yrs</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">8x Growth Time</span>
                <span id="r72-8x" class="text-sm font-bold text-[var(--ink)] font-mono">27.0 yrs</span>
              </div>
            </div>
          </div>
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-3">
            <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Annual Interest Rate (%)</label>
            <input type="number" id="r72-rate" value="8" min="0.1" max="100" step="0.5" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
            <div class="flex flex-wrap gap-1.5 pt-2">
              <span class="text-xs text-[var(--muted)] mr-1">Common benchmarks:</span>
              <button type="button" data-rate="4" class="r72-quick rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2 py-0.5 text-xs text-[var(--ink)] cursor-pointer">4% (Bonds)</button>
              <button type="button" data-rate="7" class="r72-quick rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2 py-0.5 text-xs text-[var(--ink)] cursor-pointer">7% (Real Stocks)</button>
              <button type="button" data-rate="10" class="r72-quick rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2 py-0.5 text-xs text-[var(--ink)] cursor-pointer">10% (S&P 500)</button>
              <button type="button" data-rate="15" class="r72-quick rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2 py-0.5 text-xs text-[var(--ink)] cursor-pointer">15% (Growth)</button>
            </div>
          </div>
        </div>
      `;

      const rateInp = document.getElementById('r72-rate');
      function calcR72() {
        const rate = Math.max(0.1, parseFloat(rateInp.value) || 0.1);
        const yrs72 = 72 / rate;
        const exactYrs = Math.log(2) / Math.log(1 + rate / 100);

        document.getElementById('r72-hero').textContent = `${yrs72.toFixed(1)} Years`;
        document.getElementById('r72-sub').textContent = `At ${rate.toFixed(1)}% annual compound return, $10,000 doubles to $20,000`;
        document.getElementById('r72-est').textContent = `${yrs72.toFixed(1)} yrs`;
        document.getElementById('r72-exact').textContent = `${exactYrs.toFixed(2)} yrs`;
        document.getElementById('r72-4x').textContent = `${(yrs72 * 2).toFixed(1)} yrs`;
        document.getElementById('r72-8x').textContent = `${(yrs72 * 3).toFixed(1)} yrs`;
      }

      rateInp.addEventListener('input', calcR72);
      document.querySelectorAll('.r72-quick').forEach(btn => {
        btn.addEventListener('click', () => {
          rateInp.value = btn.getAttribute('data-rate');
          calcR72();
        });
      });
      calcR72();
      return true;
    }

    // 5. VAT & GST Calculator
    if (slug === 'vat-calculator' || slug === 'gst-calculator' || path.includes('vat-calculator') || path.includes('gst-calculator')) {
      const isGST = slug.includes('gst') || path.includes('gst');
      const taxName = isGST ? 'GST' : 'VAT';
      const defRate = isGST ? 18 : 20;

      area.innerHTML = `
        <div class="space-y-6">
          <div class="rounded-2xl border border-[var(--rule)] bg-gradient-to-br from-[var(--bg)] via-[var(--card)] to-[var(--bg)] p-6 text-center shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">Final Amount (Gross)</p>
            <div id="tax-hero" class="text-4xl sm:text-5xl font-extrabold text-emerald-600 dark:text-emerald-400 py-1 font-mono">$120.00</div>
            <p id="tax-sub" class="text-xs text-[var(--ink-soft)] mt-1">Includes $20.00 ${taxName} at ${defRate}%</p>
            <div class="mt-4 grid grid-cols-3 gap-3 text-left">
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Net (Excl. Tax)</span>
                <span id="tax-net" class="text-sm font-bold text-[var(--ink)] font-mono">$100.00</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">${taxName} Amount</span>
                <span id="tax-amt" class="text-sm font-bold text-amber-500 font-mono">$20.00</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Gross (Total)</span>
                <span id="tax-gross" class="text-sm font-bold text-emerald-600 font-mono">$120.00</span>
              </div>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-3">
              <div class="flex items-center justify-between">
                <label class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Operation Mode</label>
                <div class="inline-flex rounded-lg border border-[var(--rule)] p-0.5 bg-[var(--bg)]">
                  <button type="button" id="tax-mode-add" class="rounded-md px-3 py-1 text-xs font-semibold bg-[var(--accent)] text-[var(--accent-ink)] cursor-pointer">Add ${taxName}</button>
                  <button type="button" id="tax-mode-sub" class="rounded-md px-3 py-1 text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer">Remove ${taxName}</button>
                </div>
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">Base Amount ($)</label>
                <input type="number" id="tax-inp-amount" value="100" min="0" step="1" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
              </div>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-3">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">${taxName} Rate (%)</label>
              <div class="flex flex-wrap gap-1.5" id="tax-quick-rates">
                <button type="button" data-rate="5" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] cursor-pointer">5%</button>
                <button type="button" data-rate="12" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] cursor-pointer">12%</button>
                <button type="button" data-rate="${defRate}" class="rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] px-2.5 py-1 text-xs font-semibold cursor-pointer">${defRate}%</button>
                <button type="button" data-rate="25" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] cursor-pointer">25%</button>
              </div>
              <input type="number" id="tax-inp-rate" value="${defRate}" min="0" max="100" step="0.5" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:outline-none" />
            </div>
          </div>
        </div>
      `;

      let isAdd = true;
      const amtInp = document.getElementById('tax-inp-amount');
      const rateInp = document.getElementById('tax-inp-rate');
      const addBtn = document.getElementById('tax-mode-add');
      const subBtn = document.getElementById('tax-mode-sub');

      function calcTax() {
        const amt = Math.max(0, parseFloat(amtInp.value) || 0);
        const rate = Math.max(0, parseFloat(rateInp.value) || 0);

        let net = 0, taxAmt = 0, gross = 0;
        if (isAdd) {
          net = amt;
          taxAmt = amt * (rate / 100);
          gross = net + taxAmt;
        } else {
          gross = amt;
          net = gross / (1 + rate / 100);
          taxAmt = gross - net;
        }

        document.getElementById('tax-hero').textContent = fmtDec(isAdd ? gross : net);
        document.getElementById('tax-sub').textContent = `${isAdd ? 'Gross Total' : 'Net Total'} (${fmtDec(taxAmt)} ${taxName} at ${rate}%)`;
        document.getElementById('tax-net').textContent = fmtDec(net);
        document.getElementById('tax-amt').textContent = fmtDec(taxAmt);
        document.getElementById('tax-gross').textContent = fmtDec(gross);
      }

      addBtn.onclick = () => {
        isAdd = true;
        addBtn.className = 'rounded-md px-3 py-1 text-xs font-semibold bg-[var(--accent)] text-[var(--accent-ink)] cursor-pointer';
        subBtn.className = 'rounded-md px-3 py-1 text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer';
        calcTax();
      };
      subBtn.onclick = () => {
        isAdd = false;
        subBtn.className = 'rounded-md px-3 py-1 text-xs font-semibold bg-[var(--accent)] text-[var(--accent-ink)] cursor-pointer';
        addBtn.className = 'rounded-md px-3 py-1 text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer';
        calcTax();
      };

      document.querySelectorAll('#tax-quick-rates button').forEach(b => {
        b.onclick = () => {
          rateInp.value = b.getAttribute('data-rate');
          document.querySelectorAll('#tax-quick-rates button').forEach(x => {
            x.className = x === b
              ? 'rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] px-2.5 py-1 text-xs font-semibold cursor-pointer'
              : 'rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] cursor-pointer';
          });
          calcTax();
        };
      });

      amtInp.addEventListener('input', calcTax);
      rateInp.addEventListener('input', calcTax);
      calcTax();
      return true;
    }

    // 6. Margin & Markup Calculator
    if (slug === 'margin-calculator' || slug === 'markup-calculator' || path.includes('margin-calculator') || path.includes('markup-calculator')) {
      area.innerHTML = `
        <div class="space-y-6">
          <div class="rounded-2xl border border-[var(--rule)] bg-gradient-to-br from-[var(--bg)] via-[var(--card)] to-[var(--bg)] p-6 text-center shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">Gross Profit Margin</p>
            <div id="mm-hero" class="text-4xl sm:text-5xl font-extrabold text-emerald-600 dark:text-emerald-400 py-1 font-mono">40.0%</div>
            <p id="mm-sub" class="text-xs text-[var(--ink-soft)] mt-1">Markup is 66.7% on cost ($40.00 profit)</p>
            <div class="mt-4 grid grid-cols-3 gap-3 text-left">
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Gross Profit</span>
                <span id="mm-profit" class="text-sm font-bold text-emerald-600 font-mono">$40.00</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Markup Percentage</span>
                <span id="mm-markup" class="text-sm font-bold text-amber-500 font-mono">66.7%</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Revenue</span>
                <span id="mm-revenue" class="text-sm font-bold text-[var(--ink)] font-mono">$100.00</span>
              </div>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Cost of Goods ($)</label>
              <input type="number" id="mm-cost" value="60" min="0" step="1" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Selling Price / Revenue ($)</label>
              <input type="number" id="mm-price" value="100" min="0.01" step="1" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
            </div>
          </div>
        </div>
      `;

      const cInp = document.getElementById('mm-cost');
      const pInp = document.getElementById('mm-price');

      function calcMM() {
        const cost = Math.max(0, parseFloat(cInp.value) || 0);
        const price = Math.max(0.01, parseFloat(pInp.value) || 0.01);

        const profit = price - cost;
        const margin = (profit / price) * 100;
        const markup = cost > 0 ? (profit / cost) * 100 : 100;

        document.getElementById('mm-hero').textContent = `${margin.toFixed(1)}%`;
        document.getElementById('mm-sub').textContent = `Markup is ${markup.toFixed(1)}% on cost (${fmtDec(profit)} profit)`;
        document.getElementById('mm-profit').textContent = fmtDec(profit);
        document.getElementById('mm-markup').textContent = `${markup.toFixed(1)}%`;
        document.getElementById('mm-revenue').textContent = fmtDec(price);
      }

      [cInp, pInp].forEach(i => i.addEventListener('input', calcMM));
      calcMM();
      return true;
    }

    // 7. Commission Calculator
    if (slug === 'commission-calculator' || path.includes('commission-calculator')) {
      area.innerHTML = `
        <div class="space-y-6">
          <div class="rounded-2xl border border-[var(--rule)] bg-gradient-to-br from-[var(--bg)] via-[var(--card)] to-[var(--bg)] p-6 text-center shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">Total Gross Earnings</p>
            <div id="comm-hero" class="text-4xl sm:text-5xl font-extrabold text-emerald-600 dark:text-emerald-400 py-1 font-mono">$9,000</div>
            <p id="comm-sub" class="text-xs text-[var(--ink-soft)] mt-1">Includes $6,000 commission (8% on $75,000 sales) + $3,000 base</p>
            <div class="mt-4 grid grid-cols-3 gap-3 text-left">
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Commission</span>
                <span id="comm-amt" class="text-sm font-bold text-emerald-600 font-mono">$6,000</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Base Salary</span>
                <span id="comm-base-disp" class="text-sm font-bold text-[var(--ink)] font-mono">$3,000</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Total Sales</span>
                <span id="comm-sales-disp" class="text-sm font-bold text-[var(--ink)] font-mono">$75,000</span>
              </div>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Total Sales Volume ($)</label>
              <input type="number" id="comm-sales" value="75000" min="0" step="1000" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Commission Rate (%)</label>
              <input type="number" id="comm-rate" value="8" min="0" max="100" step="0.5" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Base Salary ($)</label>
              <input type="number" id="comm-base" value="3000" min="0" step="250" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
            </div>
          </div>
        </div>
      `;

      const sInp = document.getElementById('comm-sales');
      const rInp = document.getElementById('comm-rate');
      const bInp = document.getElementById('comm-base');

      function calcComm() {
        const sales = Math.max(0, parseFloat(sInp.value) || 0);
        const rate = Math.max(0, parseFloat(rInp.value) || 0);
        const base = Math.max(0, parseFloat(bInp.value) || 0);

        const comm = sales * (rate / 100);
        const total = base + comm;

        document.getElementById('comm-hero').textContent = fmt(total);
        document.getElementById('comm-sub').textContent = `Includes ${fmt(comm)} commission (${rate}% on ${fmt(sales)}) + ${fmt(base)} base`;
        document.getElementById('comm-amt').textContent = fmt(comm);
        document.getElementById('comm-base-disp').textContent = fmt(base);
        document.getElementById('comm-sales-disp').textContent = fmt(sales);
      }

      [sInp, rInp, bInp].forEach(i => i.addEventListener('input', calcComm));
      calcComm();
      return true;
    }

    // 8. EV Charging Cost Calculator
    if (slug === 'ev-charging-cost-calculator' || path.includes('ev-charging')) {
      area.innerHTML = `
        <div class="space-y-6">
          <div class="rounded-2xl border border-[var(--rule)] bg-gradient-to-br from-[var(--bg)] via-[var(--card)] to-[var(--bg)] p-6 text-center shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">Charging Session Cost</p>
            <div id="ev-hero" class="text-4xl sm:text-5xl font-extrabold text-emerald-600 dark:text-emerald-400 py-1 font-mono">$7.20</div>
            <p id="ev-sub" class="text-xs text-[var(--ink-soft)] mt-1">45.0 kWh added (20% → 80% on 75 kWh battery)</p>
            <div class="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Energy Added</span>
                <span id="ev-energy" class="text-sm font-bold text-[var(--ink)] font-mono">45.0 kWh</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Cost / 100 Miles</span>
                <span id="ev-per100" class="text-sm font-bold text-emerald-600 font-mono">$4.57</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Gas Equivalent Cost</span>
                <span id="ev-gas-cost" class="text-sm font-bold text-rose-500 font-mono">$19.69</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Savings This Session</span>
                <span id="ev-savings" class="text-sm font-bold text-emerald-600 font-mono">$12.49</span>
              </div>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-3">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Battery Capacity (kWh)</label>
              <input type="number" id="ev-battery" value="75" min="10" max="250" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)] pt-2">Electricity Rate ($/kWh)</label>
              <input type="number" id="ev-rate" value="0.16" min="0.01" step="0.01" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-3">
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Start Level (%)</label>
                  <input type="number" id="ev-start" value="20" min="0" max="100" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:outline-none" />
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Target Level (%)</label>
                  <input type="number" id="ev-target" value="80" min="0" max="100" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:outline-none" />
                </div>
              </div>
              <div class="pt-2 text-xs text-[var(--muted)]">
                Assumes standard 3.5 miles/kWh efficiency and $3.50/gal gasoline benchmark at 28 MPG.
              </div>
            </div>
          </div>
        </div>
      `;

      const bInp = document.getElementById('ev-battery');
      const rInp = document.getElementById('ev-rate');
      const sInp = document.getElementById('ev-start');
      const tInp = document.getElementById('ev-target');

      function calcEV() {
        const bat = Math.max(1, parseFloat(bInp.value) || 75);
        const rate = Math.max(0.01, parseFloat(rInp.value) || 0.16);
        const start = Math.min(100, Math.max(0, parseFloat(sInp.value) || 0));
        const target = Math.min(100, Math.max(start, parseFloat(tInp.value) || 80));

        const pctDiff = (target - start) / 100;
        const energy = bat * pctDiff;
        const cost = energy * rate;
        const milesAdded = energy * 3.5;
        const per100 = (100 / 3.5) * rate;
        const gasCost = (milesAdded / 28) * 3.50;
        const savings = Math.max(0, gasCost - cost);

        document.getElementById('ev-hero').textContent = fmtDec(cost);
        document.getElementById('ev-sub').textContent = `${energy.toFixed(1)} kWh added (${start}% → ${target}% on ${bat} kWh battery)`;
        document.getElementById('ev-energy').textContent = `${energy.toFixed(1)} kWh`;
        document.getElementById('ev-per100').textContent = fmtDec(per100);
        document.getElementById('ev-gas-cost').textContent = fmtDec(gasCost);
        document.getElementById('ev-savings').textContent = fmtDec(savings);
      }

      [bInp, rInp, sInp, tInp].forEach(i => i.addEventListener('input', calcEV));
      calcEV();
      return true;
    }

    // 9. Freelance Rate Calculator
    if (slug === 'freelance-rate-calculator' || path.includes('freelance-rate')) {
      area.innerHTML = `
        <div class="space-y-6">
          <div class="rounded-2xl border border-[var(--rule)] bg-gradient-to-br from-[var(--bg)] via-[var(--card)] to-[var(--bg)] p-6 text-center shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">Required Hourly Rate</p>
            <div id="fl-hero" class="text-4xl sm:text-5xl font-extrabold text-emerald-600 dark:text-emerald-400 py-1 font-mono">$95.83 / hr</div>
            <p id="fl-sub" class="text-xs text-[var(--ink-soft)] mt-1">Based on 1,200 billable hours/yr to net $90,000 take-home</p>
            <div class="mt-4 grid grid-cols-3 gap-3 text-left">
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Day Rate (8 Hours)</span>
                <span id="fl-day" class="text-sm font-bold text-emerald-600 font-mono">$766.67</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Monthly Target</span>
                <span id="fl-mo" class="text-sm font-bold text-[var(--ink)] font-mono">$9,583</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Gross Annual Target</span>
                <span id="fl-gross" class="text-sm font-bold text-[var(--ink)] font-mono">$115,000</span>
              </div>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-3">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Target Annual Take-Home ($)</label>
              <input type="number" id="fl-income" value="90000" min="0" step="5000" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)] pt-2">Annual Business Expenses & Taxes ($)</label>
              <input type="number" id="fl-expenses" value="25000" min="0" step="1000" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-3">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Billable Hours / Week</label>
              <input type="number" id="fl-hours" value="25" min="1" max="60" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)] pt-2">Weeks Vacation / Off Per Year</label>
              <input type="number" id="fl-vacation" value="4" min="0" max="25" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
            </div>
          </div>
        </div>
      `;

      const incInp = document.getElementById('fl-income');
      const expInp = document.getElementById('fl-expenses');
      const hrsInp = document.getElementById('fl-hours');
      const vacInp = document.getElementById('fl-vacation');

      function calcFL() {
        const income = Math.max(0, parseFloat(incInp.value) || 0);
        const expenses = Math.max(0, parseFloat(expInp.value) || 0);
        const hrsWeek = Math.max(1, parseFloat(hrsInp.value) || 1);
        const vacWeeks = Math.min(50, Math.max(0, parseFloat(vacInp.value) || 0));

        const workingWeeks = Math.max(1, 52 - vacWeeks);
        const totalBillableHours = workingWeeks * hrsWeek;
        const targetGross = income + expenses;
        const hourlyRate = targetGross / totalBillableHours;
        const dayRate = hourlyRate * 8;
        const monthlyTarget = targetGross / 12;

        document.getElementById('fl-hero').textContent = `${fmtDec(hourlyRate)} / hr`;
        document.getElementById('fl-sub').textContent = `Based on ${totalBillableHours.toLocaleString()} billable hours/yr to net ${fmt(income)} take-home`;
        document.getElementById('fl-day').textContent = fmtDec(dayRate);
        document.getElementById('fl-mo').textContent = fmt(monthlyTarget);
        document.getElementById('fl-gross').textContent = fmt(targetGross);
      }

      [incInp, expInp, hrsInp, vacInp].forEach(i => i.addEventListener('input', calcFL));
      calcFL();
      return true;
    }

    // 10. Pay Raise Calculator
    if (slug === 'pay-raise-calculator' || path.includes('pay-raise')) {
      area.innerHTML = `
        <div class="space-y-6">
          <div class="rounded-2xl border border-[var(--rule)] bg-gradient-to-br from-[var(--bg)] via-[var(--card)] to-[var(--bg)] p-6 text-center shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">New Annual Salary</p>
            <div id="pr-hero" class="text-4xl sm:text-5xl font-extrabold text-emerald-600 dark:text-emerald-400 py-1 font-mono">$70,200 / yr</div>
            <p id="pr-sub" class="text-xs text-[var(--ink-soft)] mt-1">+$5,200 / year (+8.0% raise)</p>
            <div class="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Annual Increase</span>
                <span id="pr-diff-annual" class="text-sm font-bold text-emerald-600 font-mono">+$5,200</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Monthly Increase</span>
                <span id="pr-diff-monthly" class="text-sm font-bold text-emerald-600 font-mono">+$433.33</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Bi-Weekly Increase</span>
                <span id="pr-diff-biweekly" class="text-sm font-bold text-emerald-600 font-mono">+$200.00</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Hourly Difference</span>
                <span id="pr-diff-hourly" class="text-sm font-bold text-emerald-600 font-mono">+$2.50 / hr</span>
              </div>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-3">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Current Annual Salary ($)</label>
              <input type="number" id="pr-current" value="65000" min="0" step="1000" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-3">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Raise Percentage (%)</label>
              <input type="number" id="pr-raise" value="8" min="0" max="100" step="0.5" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
            </div>
          </div>
        </div>
      `;

      const curInp = document.getElementById('pr-current');
      const raiseInp = document.getElementById('pr-raise');

      function calcPR() {
        const cur = Math.max(0, parseFloat(curInp.value) || 0);
        const pct = Math.max(0, parseFloat(raiseInp.value) || 0);

        const diffAnnual = cur * (pct / 100);
        const newAnnual = cur + diffAnnual;
        const diffMo = diffAnnual / 12;
        const diffBi = diffAnnual / 26;
        const diffHr = diffAnnual / 2080;

        document.getElementById('pr-hero').textContent = `${fmt(newAnnual)} / yr`;
        document.getElementById('pr-sub').textContent = `+${fmt(diffAnnual)} / year (+${pct.toFixed(1)}% raise)`;
        document.getElementById('pr-diff-annual').textContent = `+${fmt(diffAnnual)}`;
        document.getElementById('pr-diff-monthly').textContent = `+${fmtDec(diffMo)}`;
        document.getElementById('pr-diff-biweekly').textContent = `+${fmtDec(diffBi)}`;
        document.getElementById('pr-diff-hourly').textContent = `+${fmtDec(diffHr)} / hr`;
      }

      [curInp, raiseInp].forEach(i => i.addEventListener('input', calcPR));
      calcPR();
      return true;
    }

    // 11. Depreciation Calculator
    if (slug === 'depreciation-calculator' || path.includes('depreciation-calculator')) {
      area.innerHTML = `
        <div class="space-y-6">
          <div class="rounded-2xl border border-[var(--rule)] bg-gradient-to-br from-[var(--bg)] via-[var(--card)] to-[var(--bg)] p-6 text-center shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">Annual Depreciation Expense</p>
            <div id="dep-hero" class="text-4xl sm:text-5xl font-extrabold text-emerald-600 dark:text-emerald-400 py-1 font-mono">$4,400 / yr</div>
            <p id="dep-sub" class="text-xs text-[var(--ink-soft)] mt-1">Straight-line over 5 years ($22,000 depreciable base)</p>
            <div class="mt-4 grid grid-cols-3 gap-3 text-left">
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Monthly Depreciation</span>
                <span id="dep-mo" class="text-sm font-bold text-[var(--ink)] font-mono">$366.67 / mo</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Depreciable Base</span>
                <span id="dep-base" class="text-sm font-bold text-[var(--ink)] font-mono">$22,000</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Salvage Value</span>
                <span id="dep-salvage-disp" class="text-sm font-bold text-amber-500 font-mono">$3,000</span>
              </div>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Initial Cost ($)</label>
              <input type="number" id="dep-cost" value="25000" min="0" step="1000" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Salvage Value ($)</label>
              <input type="number" id="dep-salvage" value="3000" min="0" step="500" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Useful Life (Years)</label>
              <input type="number" id="dep-life" value="5" min="1" max="50" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
            </div>
          </div>
        </div>
      `;

      const cInp = document.getElementById('dep-cost');
      const sInp = document.getElementById('dep-salvage');
      const lInp = document.getElementById('dep-life');

      function calcDep() {
        const cost = Math.max(0, parseFloat(cInp.value) || 0);
        const salvage = Math.max(0, parseFloat(sInp.value) || 0);
        const life = Math.max(1, parseInt(lInp.value, 10) || 1);

        const base = Math.max(0, cost - salvage);
        const annual = base / life;
        const monthly = annual / 12;

        document.getElementById('dep-hero').textContent = `${fmt(annual)} / yr`;
        document.getElementById('dep-sub').textContent = `Straight-line over ${life} years (${fmt(base)} depreciable base)`;
        document.getElementById('dep-mo').textContent = `${fmtDec(monthly)} / mo`;
        document.getElementById('dep-base').textContent = fmt(base);
        document.getElementById('dep-salvage-disp').textContent = fmt(salvage);
      }

      [cInp, sInp, lInp].forEach(i => i.addEventListener('input', calcDep));
      calcDep();
      return true;
    }

    // 12. 401(k) Calculator
    if (slug === '401k-calculator' || path.includes('401k')) {
      area.innerHTML = `
        <div class="space-y-6">
          <div class="rounded-2xl border border-[var(--rule)] bg-gradient-to-br from-[var(--bg)] via-[var(--card)] to-[var(--bg)] p-6 text-center shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">Projected 401(k) Balance at Retirement</p>
            <div id="k401-hero" class="text-4xl sm:text-5xl font-extrabold text-emerald-600 dark:text-emerald-400 py-1 font-mono">$1,429,850</div>
            <p id="k401-sub" class="text-xs text-[var(--ink-soft)] mt-1">Based on retiring at age 65 (35 years of compounding growth)</p>
            <div class="mt-4 grid grid-cols-3 gap-3 text-left">
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Your Contributions</span>
                <span id="k401-employee" class="text-sm font-bold text-[var(--ink)] font-mono">$238,000</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Employer Match</span>
                <span id="k401-employer" class="text-sm font-bold text-amber-500 font-mono">$89,250</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Investment Growth</span>
                <span id="k401-growth" class="text-sm font-bold text-emerald-600 font-mono">$1,062,600</span>
              </div>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Current Age</label>
              <input type="number" id="k401-age" value="30" min="18" max="75" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:outline-none" />
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Retirement Age</label>
              <input type="number" id="k401-retire-age" value="65" min="40" max="85" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:outline-none" />
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Annual Salary ($)</label>
              <input type="number" id="k401-salary" value="85000" min="0" step="5000" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:outline-none" />
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Current 401(k) Balance ($)</label>
              <input type="number" id="k401-current" value="40000" min="0" step="5000" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:outline-none" />
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Your Contribution (%)</label>
              <input type="number" id="k401-contrib" value="8" min="0" max="100" step="0.5" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:outline-none" />
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Employer Match (%)</label>
              <input type="number" id="k401-match" value="3" min="0" max="50" step="0.5" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:outline-none" />
            </div>
          </div>
        </div>
      `;

      const ageInp = document.getElementById('k401-age');
      const retInp = document.getElementById('k401-retire-age');
      const salInp = document.getElementById('k401-salary');
      const curInp = document.getElementById('k401-current');
      const conInp = document.getElementById('k401-contrib');
      const matInp = document.getElementById('k401-match');

      function calc401k() {
        const age = parseInt(ageInp.value, 10) || 30;
        const retAge = Math.max(age + 1, parseInt(retInp.value, 10) || 65);
        const salary = Math.max(0, parseFloat(salInp.value) || 0);
        let balance = Math.max(0, parseFloat(curInp.value) || 0);
        const contribPct = Math.max(0, parseFloat(conInp.value) || 0) / 100;
        const matchPct = Math.max(0, parseFloat(matInp.value) || 0) / 100;

        const years = retAge - age;
        const r = 0.07; // 7% standard real return
        let totalEmployee = 0;
        let totalEmployer = 0;

        for (let y = 0; y < years; y++) {
          const empContrib = salary * contribPct;
          const matchContrib = salary * matchPct;
          totalEmployee += empContrib;
          totalEmployer += matchContrib;
          balance = (balance + empContrib + matchContrib) * (1 + r);
        }

        const growth = Math.max(0, balance - totalEmployee - totalEmployer - (parseFloat(curInp.value) || 0));

        document.getElementById('k401-hero').textContent = fmt(balance);
        document.getElementById('k401-sub').textContent = `Based on retiring at age ${retAge} (${years} years of compounding growth)`;
        document.getElementById('k401-employee').textContent = fmt(totalEmployee);
        document.getElementById('k401-employer').textContent = fmt(totalEmployer);
        document.getElementById('k401-growth').textContent = fmt(growth);
      }

      [ageInp, retInp, salInp, curInp, conInp, matInp].forEach(i => i.addEventListener('input', calc401k));
      calc401k();
      return true;
    }

    // 13. 100-Envelope Challenge
    if (slug === '100-envelope-challenge' || path.includes('100-envelope')) {
      const STORAGE_KEY = 'hivly:envelope-100';
      let state = {};
      try { state = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch(e){}

      area.innerHTML = `
        <div class="space-y-6">
          <div class="rounded-2xl border border-[var(--rule)] bg-gradient-to-br from-[var(--bg)] via-[var(--card)] to-[var(--bg)] p-6 text-center shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">100 Envelope Savings Challenge</p>
            <div id="env-hero" class="text-4xl sm:text-5xl font-extrabold text-emerald-600 dark:text-emerald-400 py-1 font-mono">$0 / $5,050</div>
            <div class="mt-4 max-w-md mx-auto">
              <div class="flex justify-between text-xs text-[var(--muted)] mb-1 font-medium">
                <span id="env-pct">0% Completed</span>
                <span id="env-count">0 of 100 Envelopes</span>
              </div>
              <div class="w-full h-2.5 rounded-full bg-[var(--rule)] overflow-hidden">
                <div id="env-fill" class="h-full bg-emerald-500 transition-all duration-300" style="width: 0%"></div>
              </div>
            </div>
            <div class="mt-4 flex items-center justify-center gap-3">
              <button type="button" id="env-pick-next" class="rounded-xl px-4 py-2 text-xs font-semibold bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 shadow-sm transition-all cursor-pointer">
                Save Next Envelope
              </button>
              <button type="button" id="env-reset" class="rounded-xl px-4 py-2 text-xs font-semibold text-[var(--muted)] hover:text-rose-500 transition-colors cursor-pointer">
                Reset Challenge
              </button>
            </div>
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-3">Click an envelope to toggle it saved:</label>
            <div id="env-grid" class="grid grid-cols-5 sm:grid-cols-10 gap-2 max-h-[380px] overflow-y-auto p-1"></div>
          </div>
        </div>
      `;

      const grid = document.getElementById('env-grid');

      function updateChallenge() {
        let totalSaved = 0;
        let count = 0;
        for (let i = 1; i <= 100; i++) {
          if (state[i]) {
            totalSaved += i;
            count++;
          }
        }
        const pct = ((totalSaved / 5050) * 100).toFixed(1);
        document.getElementById('env-hero').textContent = `${fmt(totalSaved)} / $5,050`;
        document.getElementById('env-pct').textContent = `${pct}% Completed`;
        document.getElementById('env-count').textContent = `${count} of 100 Envelopes`;
        document.getElementById('env-fill').style.width = `${pct}%`;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }

      for (let i = 1; i <= 100; i++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('data-envelope', i);
        btn.className = state[i]
          ? 'h-10 rounded-lg border border-emerald-500 bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-mono text-xs font-bold transition-all cursor-pointer'
          : 'h-10 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] font-mono text-xs font-semibold hover:border-[var(--accent)] transition-all cursor-pointer';
        btn.textContent = `$${i}`;
        btn.addEventListener('click', () => {
          state[i] = !state[i];
          btn.className = state[i]
            ? 'h-10 rounded-lg border border-emerald-500 bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-mono text-xs font-bold transition-all cursor-pointer'
            : 'h-10 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] font-mono text-xs font-semibold hover:border-[var(--accent)] transition-all cursor-pointer';
          updateChallenge();
        });
        grid.appendChild(btn);
      }

      document.getElementById('env-pick-next').addEventListener('click', () => {
        for (let i = 1; i <= 100; i++) {
          if (!state[i]) {
            state[i] = true;
            const b = grid.querySelector(`[data-envelope="${i}"]`);
            if (b) b.className = 'h-10 rounded-lg border border-emerald-500 bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-mono text-xs font-bold transition-all cursor-pointer';
            updateChallenge();
            break;
          }
        }
      });

      document.getElementById('env-reset').addEventListener('click', () => {
        state = {};
        grid.querySelectorAll('button').forEach(b => {
          b.className = 'h-10 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] font-mono text-xs font-semibold hover:border-[var(--accent)] transition-all cursor-pointer';
        });
        updateChallenge();
      });

      updateChallenge();
      return true;
    }

    // 14. Overtime Pay Calculator
    if (slug === 'overtime-pay-calculator' || path.includes('overtime-pay')) {
      area.innerHTML = `
        <div class="space-y-6">
          <div class="rounded-2xl border border-[var(--rule)] bg-gradient-to-br from-[var(--bg)] via-[var(--card)] to-[var(--bg)] p-6 text-center shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">Total Gross Pay</p>
            <div id="ot-hero" class="text-4xl sm:text-5xl font-extrabold text-emerald-600 dark:text-emerald-400 py-1 font-mono">$1,645.00</div>
            <p id="ot-sub" class="text-xs text-[var(--ink-soft)] mt-1">Includes $525.00 overtime pay (12.5 hrs at $42.00/hr)</p>
            <div class="mt-4 grid grid-cols-3 gap-3 text-left">
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Regular Pay</span>
                <span id="ot-reg" class="text-sm font-bold text-[var(--ink)] font-mono">$1,120.00</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Overtime Pay</span>
                <span id="ot-pay" class="text-sm font-bold text-amber-500 font-mono">$525.00</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Effective Hourly Rate</span>
                <span id="ot-eff" class="text-sm font-bold text-[var(--ink)] font-mono">$31.33 / hr</span>
              </div>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Regular Hourly Rate ($/hr)</label>
              <input type="number" id="ot-rate" value="28" min="0" step="0.5" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Regular Hours</label>
              <input type="number" id="ot-reghours" value="40" min="0" max="60" step="0.5" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-2">
              <label class="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Overtime Hours</label>
              <input type="number" id="ot-othours" value="12.5" min="0" max="80" step="0.5" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:border-[var(--accent)] focus:outline-none" />
            </div>
          </div>
        </div>
      `;

      const rInp = document.getElementById('ot-rate');
      const rhInp = document.getElementById('ot-reghours');
      const ohInp = document.getElementById('ot-othours');

      function calcOT() {
        const rate = Math.max(0, parseFloat(rInp.value) || 0);
        const regH = Math.max(0, parseFloat(rhInp.value) || 0);
        const otH = Math.max(0, parseFloat(ohInp.value) || 0);

        const regPay = regH * rate;
        const otRate = rate * 1.5;
        const otPay = otH * otRate;
        const total = regPay + otPay;
        const totalHours = regH + otH;
        const eff = totalHours > 0 ? total / totalHours : 0;

        document.getElementById('ot-hero').textContent = fmtDec(total);
        document.getElementById('ot-sub').textContent = `Includes ${fmtDec(otPay)} overtime pay (${otH} hrs at ${fmtDec(otRate)}/hr)`;
        document.getElementById('ot-reg').textContent = fmtDec(regPay);
        document.getElementById('ot-pay').textContent = fmtDec(otPay);
        document.getElementById('ot-eff').textContent = `${fmtDec(eff)} / hr`;
      }

      [rInp, rhInp, ohInp].forEach(i => i.addEventListener('input', calcOT));
      calcOT();
      return true;
    }

    // 15. Unit Price Calculator
    if (slug === 'unit-price-calculator' || path.includes('unit-price')) {
      area.innerHTML = `
        <div class="space-y-6">
          <div class="rounded-2xl border border-[var(--rule)] bg-gradient-to-br from-[var(--bg)] via-[var(--card)] to-[var(--bg)] p-6 text-center shadow-sm">
            <div id="up-badge" class="inline-block px-3 py-1 text-xs font-bold rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 mb-2">🏆 Option B is the Best Value</div>
            <div id="up-hero" class="text-3xl sm:text-4xl font-extrabold text-[var(--ink)] py-1 font-mono">Option B is 15.7% Cheaper</div>
            <p id="up-sub" class="text-xs text-[var(--ink-soft)] mt-1">$0.234 / unit vs $0.277 / unit</p>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-3">
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Option A</span>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-[11px] text-[var(--muted)] mb-1">Price ($)</label>
                  <input type="number" id="up-p1" value="4.99" min="0.01" step="0.1" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:outline-none" />
                </div>
                <div>
                  <label class="block text-[11px] text-[var(--muted)] mb-1">Quantity</label>
                  <input type="number" id="up-q1" value="18" min="0.1" step="1" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:outline-none" />
                </div>
              </div>
              <div class="text-xs font-bold font-mono text-[var(--ink)] pt-1" id="up-u1">$0.277 / unit</div>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-3">
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Option B</span>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-[11px] text-[var(--muted)] mb-1">Price ($)</label>
                  <input type="number" id="up-p2" value="7.49" min="0.01" step="0.1" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:outline-none" />
                </div>
                <div>
                  <label class="block text-[11px] text-[var(--muted)] mb-1">Quantity</label>
                  <input type="number" id="up-q2" value="32" min="0.1" step="1" class="w-full px-3 py-2 text-sm rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:outline-none" />
                </div>
              </div>
              <div class="text-xs font-bold font-mono text-[var(--ink)] pt-1" id="up-u2">$0.234 / unit</div>
            </div>
          </div>
        </div>
      `;

      const p1Inp = document.getElementById('up-p1');
      const q1Inp = document.getElementById('up-q1');
      const p2Inp = document.getElementById('up-p2');
      const q2Inp = document.getElementById('up-q2');

      function calcUP() {
        const p1 = Math.max(0.01, parseFloat(p1Inp.value) || 0.01);
        const q1 = Math.max(0.01, parseFloat(q1Inp.value) || 0.01);
        const p2 = Math.max(0.01, parseFloat(p2Inp.value) || 0.01);
        const q2 = Math.max(0.01, parseFloat(q2Inp.value) || 0.01);

        const u1 = p1 / q1;
        const u2 = p2 / q2;

        document.getElementById('up-u1').textContent = `$${u1.toFixed(3)} / unit`;
        document.getElementById('up-u2').textContent = `$${u2.toFixed(3)} / unit`;

        if (Math.abs(u1 - u2) < 0.0001) {
          document.getElementById('up-badge').textContent = 'Equal Value';
          document.getElementById('up-hero').textContent = 'Both options have identical unit price';
          document.getElementById('up-sub').textContent = `$${u1.toFixed(3)} / unit`;
        } else if (u1 < u2) {
          const diff = ((u2 - u1) / u2) * 100;
          document.getElementById('up-badge').textContent = '🏆 Option A is the Best Value';
          document.getElementById('up-hero').textContent = `Option A is ${diff.toFixed(1)}% Cheaper`;
          document.getElementById('up-sub').textContent = `$${u1.toFixed(3)} / unit vs $${u2.toFixed(3)} / unit`;
        } else {
          const diff = ((u1 - u2) / u1) * 100;
          document.getElementById('up-badge').textContent = '🏆 Option B is the Best Value';
          document.getElementById('up-hero').textContent = `Option B is ${diff.toFixed(1)}% Cheaper`;
          document.getElementById('up-sub').textContent = `$${u2.toFixed(3)} / unit vs $${u1.toFixed(3)} / unit`;
        }
      }

      [p1Inp, q1Inp, p2Inp, q2Inp].forEach(i => i.addEventListener('input', calcUP));
      calcUP();
      return true;
    }

    // 16. Subscription Cost Calculator
    if (slug === 'subscription-cost-calculator' || path.includes('subscription-cost')) {
      let subs = [
        { name: 'Netflix Premium', cost: 15.49 },
        { name: 'Spotify Music', cost: 11.99 },
        { name: 'Gym Membership', cost: 45.00 },
        { name: 'Cloud Storage', cost: 2.99 },
        { name: 'Amazon Prime', cost: 14.99 }
      ];

      area.innerHTML = `
        <div class="space-y-6">
          <div class="rounded-2xl border border-[var(--rule)] bg-gradient-to-br from-[var(--bg)] via-[var(--card)] to-[var(--bg)] p-6 text-center shadow-sm">
            <p class="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">Monthly Subscription Outflow</p>
            <div id="sub-hero" class="text-4xl sm:text-5xl font-extrabold text-rose-600 dark:text-rose-400 py-1 font-mono">$90.46 / mo</div>
            <p id="sub-sub" class="text-xs text-[var(--ink-soft)] mt-1">Total annual expenditure: $1,085.52 / year</p>
            <div class="mt-4 grid grid-cols-3 gap-3 text-left">
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">Annual Outflow</span>
                <span id="sub-annual" class="text-sm font-bold text-[var(--ink)] font-mono">$1,085.52</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">5-Year Outflow</span>
                <span id="sub-5yr" class="text-sm font-bold text-[var(--ink)] font-mono">$5,427.60</span>
              </div>
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3">
                <span class="text-[10px] uppercase font-bold text-[var(--muted)] block">10-Yr Invested (8%)</span>
                <span id="sub-opp" class="text-sm font-bold text-amber-500 font-mono">$15,690</span>
              </div>
            </div>
          </div>
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Active Subscriptions</span>
              <button type="button" id="sub-add-btn" class="rounded-lg px-2.5 py-1 text-xs font-semibold bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 cursor-pointer">+ Add Service</button>
            </div>
            <div id="sub-list" class="space-y-2"></div>
          </div>
        </div>
      `;

      function renderSubs() {
        const list = document.getElementById('sub-list');
        list.innerHTML = '';
        let totalMonthly = 0;

        subs.forEach((s, idx) => {
          totalMonthly += s.cost;
          const row = document.createElement('div');
          row.className = 'flex items-center gap-2 border-b border-[var(--rule)] pb-2';
          row.innerHTML = `
            <input type="text" value="${s.name}" class="sub-name flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] focus:outline-none" />
            <div class="relative w-28">
              <span class="absolute left-2.5 top-1.5 text-xs font-bold text-[var(--muted)]">$</span>
              <input type="number" value="${s.cost.toFixed(2)}" min="0" step="0.5" class="sub-cost w-full pl-6 pr-2 py-1.5 text-xs rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-mono focus:outline-none" />
            </div>
            <button type="button" class="sub-del text-xs text-[var(--muted)] hover:text-rose-500 px-2 py-1 cursor-pointer">✕</button>
          `;

          row.querySelector('.sub-name').addEventListener('input', (e) => {
            s.name = e.target.value;
          });
          row.querySelector('.sub-cost').addEventListener('input', (e) => {
            s.cost = Math.max(0, parseFloat(e.target.value) || 0);
            updateTotals();
          });
          row.querySelector('.sub-del').addEventListener('click', () => {
            subs.splice(idx, 1);
            renderSubs();
          });

          list.appendChild(row);
        });

        updateTotals();
      }

      function updateTotals() {
        const totalMonthly = subs.reduce((acc, s) => acc + s.cost, 0);
        const annual = totalMonthly * 12;
        const fiveYear = annual * 5;
        const tenYearOpp = totalMonthly * 12 * ((Math.pow(1.08, 10) - 1) / 0.08);

        document.getElementById('sub-hero').textContent = `${fmtDec(totalMonthly)} / mo`;
        document.getElementById('sub-sub').textContent = `Total annual expenditure: ${fmtDec(annual)} / year`;
        document.getElementById('sub-annual').textContent = fmtDec(annual);
        document.getElementById('sub-5yr').textContent = fmtDec(fiveYear);
        document.getElementById('sub-opp').textContent = fmt(tenYearOpp);
      }

      document.getElementById('sub-add-btn').addEventListener('click', () => {
        subs.push({ name: 'New Subscription', cost: 9.99 });
        renderSubs();
      });

      renderSubs();
      return true;
    }

    return false;
  }

  // ------------------------------------------
  // 5. FINANCE SUITE (Real Live Calculations)
  // ------------------------------------------
  function setupFinanceSuite(ctx) {
    const isFinance = ctx.category === 'finance' || ctx.path.includes('/finance/') || ctx.host.startsWith('finance.') || /interest|mortgage|loan|apr|cd-|credit|debt|discount|tax|salary|retirement|down-payment|inflation|investment|refinance|savings|tip|net-worth/i.test(ctx.path);
    if (!isFinance) return;

    if (ctx.path.includes('net-worth') || (ctx.tool && ctx.tool.includes('net-worth'))) {
      setupNetWorthCalculator(ctx);
      return;
    }

    if (setupFinanceGenericOverhauls(ctx)) return;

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
        const n = freqSelect ? (parseInt(freqSelect.value, 10) || (freqSelect.value.includes('quarter') ? 4 : freqSelect.value.includes('annu') ? 1 : freqSelect.value.includes('day') ? 365 : 12)) : 12;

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

        // Update down payment percentage subtext under down payment input
        const downPct = price > 0 ? ((down / price) * 100).toFixed(1) : '0.0';
        const downLabel = inputs[1] ? inputs[1].closest('label') : null;
        if (downLabel) {
          const pctSpan = downLabel.querySelector('span.text-xs, span[class*="text-xs"]');
          if (pctSpan && pctSpan.textContent.includes('price')) {
            pctSpan.textContent = `${downPct}% of the price`;
          }
        }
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

    // 17. Debt-to-Income (DTI) Calculator
    if (ctx.path.includes('debt-to-income') || ctx.path.includes('dti')) {
      function calcDTI() {
        if (inputs.length < 2) return;
        const income = safeNum(inputs[0].value, 0);
        const housing = safeNum(inputs[1].value, 0);
        const auto = inputs.length > 2 ? safeNum(inputs[2].value, 0) : 0;
        const student = inputs.length > 3 ? safeNum(inputs[3].value, 0) : 0;
        const cards = inputs.length > 4 ? safeNum(inputs[4].value, 0) : 0;
        const other = inputs.length > 5 ? safeNum(inputs[5].value, 0) : 0;

        const totalDebt = safeNum(housing + auto + student + cards + other, 0);
        const frontDTI = income > 0 ? (housing / income) * 100 : 0;
        const backDTI = income > 0 ? (totalDebt / income) * 100 : 0;
        const max36 = safeNum(income * 0.36, 0);
        const max43 = safeNum(income * 0.43, 0);

        setSafeText(heroVal, `${backDTI.toFixed(1)}%`);
        if (heroSub) {
          if (backDTI <= 36) {
            heroSub.textContent = 'Healthy (Below 36% ideal threshold)';
          } else if (backDTI <= 43) {
            heroSub.textContent = 'Manageable (Below 43% conventional limit)';
          } else if (backDTI <= 50) {
            heroSub.textContent = 'High Debt (Above 43% - may need FHA/VA)';
          } else {
            heroSub.textContent = 'Critical (Above 50% - high lender risk)';
          }
        }

        if (dds.length > 0) setSafeText(dds[0], `${frontDTI.toFixed(1)}%`);
        if (dds.length > 1) setSafeText(dds[1], formatMoneyRound(totalDebt));
        if (dds.length > 2) setSafeText(dds[2], formatMoneyRound(max36));
        if (dds.length > 3) setSafeText(dds[3], formatMoneyRound(max43));
      }
      inputs.forEach(i => i.addEventListener('input', calcDTI));
      calcDTI();
      return;
    }

    // 18. Debt Payoff Calculator
    if (ctx.path.includes('debt-payoff') && !ctx.path.includes('credit-card')) {
      function calcDebtPayoff() {
        const numInputs = Array.from(inputs).filter(i => i.type === 'number');
        if (numInputs.length < 3) return;
        let totalBal = 0;
        let totalMin = 0;
        const extraPmt = numInputs.length >= 7 ? safeNum(numInputs[numInputs.length - 1].value, 0) : 0;

        let weightedAprSum = 0;
        let debtCount = 0;
        for (let idx = 0; idx + 2 < numInputs.length - 1; idx += 3) {
          const bal = safeNum(numInputs[idx].value, 0);
          const apr = safeNum(numInputs[idx + 1].value, 0);
          const minPmt = safeNum(numInputs[idx + 2].value, 0);
          totalBal += bal;
          totalMin += minPmt;
          weightedAprSum += bal * apr;
          debtCount++;
        }
        if (debtCount === 0) {
          totalBal = safeNum(numInputs[0].value, 0);
          totalMin = numInputs.length > 2 ? safeNum(numInputs[2].value, 0) : 100;
          weightedAprSum = totalBal * 15;
        }

        const avgApr = totalBal > 0 ? (weightedAprSum / totalBal) / 100 / 12 : 0.01;
        const totalMonthlyPayment = totalMin + extraPmt;

        if (totalMonthlyPayment <= totalBal * avgApr) {
          setSafeText(heroVal, 'Never (payment too low)');
          if (heroSub) heroSub.textContent = 'Increase payment to cover interest';
          return;
        }

        let curBal = totalBal;
        let months = 0;
        let totalInterest = 0;
        while (curBal > 0 && months < 600) {
          const interest = curBal * avgApr;
          totalInterest += interest;
          curBal = curBal + interest - totalMonthlyPayment;
          months++;
        }

        const yrs = Math.floor(months / 12);
        const remM = months % 12;
        const durationStr = yrs > 0 ? `${yrs} yr ${remM} mo` : `${remM} mo`;
        const totalPaid = totalBal + totalInterest;

        setSafeText(heroVal, durationStr);
        if (heroSub) heroSub.textContent = extraPmt > 0 ? `Paying $${extraPmt.toLocaleString()} extra each month` : 'Paying minimum amounts';
        if (dds.length > 0) setSafeText(dds[0], formatMoneyRound(totalInterest));
        if (dds.length > 1) setSafeText(dds[1], formatMoneyRound(totalPaid));
      }
      inputs.forEach(i => i.addEventListener('input', calcDebtPayoff));
      calcDebtPayoff();
      return;
    }

    // 19. Income Tax Calculator
    if (ctx.path.includes('income-tax')) {
      const statusSelect = island.querySelector('select');
      function calcIncomeTax() {
        const gross = safeNum(inputs[0]?.value, 0);
        const status = statusSelect ? statusSelect.value : 'single';
        const deductions = { single: 14600, married: 29200, head: 21900 };
        const standardDeduction = deductions[status] || 14600;
        const taxable = Math.max(0, gross - standardDeduction);

        const brackets = {
          single: [
            [11600, 0.10], [47150, 0.12], [100525, 0.22], [191950, 0.24],
            [243725, 0.32], [609350, 0.35], [Infinity, 0.37]
          ],
          married: [
            [23200, 0.10], [94300, 0.12], [201050, 0.22], [383900, 0.24],
            [487450, 0.32], [731200, 0.35], [Infinity, 0.37]
          ],
          head: [
            [16550, 0.10], [63100, 0.12], [100500, 0.22], [191950, 0.24],
            [243700, 0.32], [609350, 0.35], [Infinity, 0.37]
          ]
        };

        const activeBrackets = brackets[status] || brackets.single;
        let tax = 0;
        let prev = 0;
        let marginalRate = 10;
        for (const [cap, rate] of activeBrackets) {
          if (taxable > prev) {
            const chunk = Math.min(taxable - prev, cap - prev);
            tax += chunk * rate;
            marginalRate = Math.round(rate * 100);
            prev = cap;
          } else {
            break;
          }
        }
        tax = Math.round(tax);
        const afterTax = Math.max(0, gross - tax);
        const effRate = gross > 0 ? ((tax / gross) * 100).toFixed(2) : '0.00';

        setSafeText(heroVal, formatMoneyRound(tax));
        if (heroSub) heroSub.textContent = `${effRate}% effective · ${marginalRate}% marginal`;
        if (dds.length > 0) setSafeText(dds[0], formatMoneyRound(taxable));
        if (dds.length > 1) setSafeText(dds[1], formatMoneyRound(afterTax));

        const takeHomePct = gross > 0 ? Math.round((afterTax / gross) * 100) : 100;
        updateDonut(takeHomePct, 100 - takeHomePct);
      }
      if (inputs[0]) inputs[0].addEventListener('input', calcIncomeTax);
      if (statusSelect) statusSelect.addEventListener('change', calcIncomeTax);
      calcIncomeTax();
      return;
    }

    // 20. Validate IBAN
    if (ctx.path.includes('validate-iban')) {
      const input = island.querySelector('input');
      const statusBanner = island.querySelector('.border-t, .space-y-4 > div');
      const detailDl = island.querySelector('dl');

      function validateIBAN() {
        if (!input) return;
        const raw = (input.value || '').replace(/\s+/g, '').toUpperCase();
        if (!raw) return;

        const country = raw.slice(0, 2);
        const checkDigits = raw.slice(2, 4);
        const bban = raw.slice(4);

        const lengths = { DE: 22, FR: 27, GB: 22, IT: 27, ES: 24, NL: 18, CH: 21, AT: 20, BE: 16, PL: 28, PT: 25, SE: 24, NO: 15, DK: 18, FI: 18, IE: 22 };
        const expectedLen = lengths[country] || 22;
        const validLen = raw.length === expectedLen;
        const validCountry = /^[A-Z]{2}$/.test(country);

        let validDigits = false;
        try {
          const rearranged = raw.slice(4) + raw.slice(0, 4);
          let numStr = '';
          for (let i = 0; i < rearranged.length; i++) {
            const ch = rearranged.charCodeAt(i);
            if (ch >= 65 && ch <= 90) {
              numStr += (ch - 55).toString();
            } else if (ch >= 48 && ch <= 57) {
              numStr += rearranged[i];
            }
          }
          validDigits = (BigInt(numStr) % 97n) === 1n;
        } catch (e) {
          validDigits = false;
        }

        const isValid = validCountry && validLen && validDigits;
        if (statusBanner) {
          statusBanner.innerHTML = isValid
            ? `<div class="flex items-start gap-2 rounded-lg border px-3 py-2 text-sm border-emerald-400/40 bg-emerald-500/10 text-emerald-800"><span class="font-semibold">This is a valid IBAN.</span></div>`
            : `<div class="flex items-start gap-2 rounded-lg border px-3 py-2 text-sm border-rose-400/40 bg-rose-500/10 text-rose-800"><span class="font-semibold">Invalid IBAN (${!validDigits ? 'Incorrect check digits' : 'Invalid length'}).</span></div>`;
        }

        if (detailDl) {
          const ddsList = detailDl.querySelectorAll('dd');
          const formatted = raw.match(/.{1,4}/g)?.join(' ') || raw;
          if (ddsList.length > 0) ddsList[0].textContent = formatted;
          if (ddsList.length > 1) ddsList[1].textContent = country;
          if (ddsList.length > 2) ddsList[2].textContent = checkDigits;
          if (ddsList.length > 3) ddsList[3].textContent = bban;
        }
      }
      if (input) input.addEventListener('input', validateIBAN);
      validateIBAN();
      return;
    }

    // 21. Calculate IBAN
    if (ctx.path.includes('calculate-iban')) {
      const countrySelect = island.querySelector('select');
      const textInputs = island.querySelectorAll('input');
      const copyBtn = island.querySelector('button');

      function computeIBAN() {
        const country = (countrySelect?.value || 'DE').toUpperCase();
        const bankCode = (textInputs[0]?.value || '').trim();
        const accountNum = (textInputs[1]?.value || '').trim();
        if (!bankCode || !accountNum) return;

        const paddedAcct = accountNum.padStart(10, '0');
        const bban = bankCode + paddedAcct;

        let numStr = '';
        const rearranged = bban + country + '00';
        for (let i = 0; i < rearranged.length; i++) {
          const ch = rearranged.charCodeAt(i);
          if (ch >= 65 && ch <= 90) numStr += (ch - 55).toString();
          else numStr += rearranged[i];
        }

        let checkDigits = '00';
        try {
          const remainder = Number(BigInt(numStr) % 97n);
          const checkVal = 98 - remainder;
          checkDigits = checkVal.toString().padStart(2, '0');
        } catch (e) {}

        const fullIBAN = country + checkDigits + bban;
        const formatted = fullIBAN.match(/.{1,4}/g)?.join(' ') || fullIBAN;
        setSafeText(heroVal, formatted);

        if (copyBtn) {
          copyBtn.onclick = () => copyText(fullIBAN, copyBtn);
        }
      }
      if (countrySelect) countrySelect.addEventListener('change', computeIBAN);
      textInputs.forEach(i => i.addEventListener('input', computeIBAN));
      computeIBAN();
      return;
    }

    // 22. Check German Account Number & Find BIC
    if (ctx.path.includes('check-account') || ctx.path.includes('find-bic')) {
      const textInputs = island.querySelectorAll('input');
      function updateAccountChecker() {
        const blz = (textInputs[0]?.value || '').trim();
        const knt = (textInputs[1]?.value || '').trim();
        const statusEl = island.querySelector('.shadow-\\[0_18px_40px_-26px_rgba\\(20\\,50\\,35\\,0\\.4\\)\\] > div') || island.querySelector('.rounded-2xl.border.border-\\[var\\(--rule\\)\\].bg-\\[var\\(--bg\\)\\] > div');
        if (blz && knt && statusEl) {
          const isValidBlz = /^\d{8}$/.test(blz);
          const isValidKnt = /^\d{1,10}$/.test(knt);
          statusEl.innerHTML = (isValidBlz && isValidKnt)
            ? `<div class="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-4 text-center text-emerald-800 font-semibold">Valid German Account Structure</div>`
            : `<div class="rounded-xl border border-rose-400/40 bg-rose-500/10 p-4 text-center text-rose-800 font-semibold">Invalid bank code or account number</div>`;
        }
      }
      textInputs.forEach(i => i.addEventListener('input', updateAccountChecker));
      updateAccountChecker();
      return;
    }

  }

  // ------------------------------------------
  // 6. HEALTH SUITE (Real Live Calculations)
  // ------------------------------------------
  function setupPhase4BFinance(ctx) {
    const path = ctx.path;
    const cat = ctx.category;
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;
    const { renderIslandResults, wirePressedGroups, getPressedText } = phase4bHelpers(island);
    if (cat === 'finance' || path.includes('/finance/') || path.includes('/study/percentage-calculator')) {
      const inps = Array.from(island.querySelectorAll('input, select'));
      if (path.includes('percentage-calculator') && inps.length >= 2) {
        const calcPct = () => {
          const p = parseFloat(inps[0]?.value) || 0, v = parseFloat(inps[1]?.value) || 0;
          const res = (p / 100) * v;
          renderIslandResults(`${p}% of ${v}`, res.toLocaleString('en-US', { maximumFractionDigits: 4 }), [
            ['Value + ' + p + '%', (v + res).toFixed(2)], ['Value - ' + p + '%', (v - res).toFixed(2)],
            ['As Ratio', v ? `${((p / v) * 100).toFixed(2)}%` : '—'], ['Decimal Multiplier', (p / 100).toFixed(4)]
          ]);
        };
        inps.forEach(i => i.addEventListener('input', calcPct)); calcPct();
        return;
      }
      if (path.includes('refinance-calculator') && inps.length >= 5) {
        const pmt = (bal, annualRate, n) => { const r = annualRate / 1200; return r === 0 ? bal / Math.max(1, n) : (bal * r) / (1 - Math.pow(1 + r, -Math.max(1, n))); };
        const calcRefi = () => {
          const bal = parseFloat(inps[0]?.value) || 250000, r1 = parseFloat(inps[1]?.value) || 7.0, n1 = parseFloat(inps[2]?.value) || 300;
          const r2 = parseFloat(inps[3]?.value) || 5.75, n2 = parseFloat(inps[4]?.value) || 360, fees = parseFloat(inps[5]?.value) || 4000;
          const m1 = pmt(bal, r1, n1), m2 = pmt(bal, r2, n2);
          const saveMo = m1 - m2;
          const lifeSaved = (m1 * n1) - (m2 * n2 + fees);
          renderIslandResults('Monthly Payment Change', `${saveMo >= 0 ? 'Save ' : '+'}$${Math.abs(saveMo).toFixed(2)}/mo`, [
            ['Current payment', `$${m1.toFixed(2)}`], ['New payment', `$${m2.toFixed(2)}`],
            ['Lifetime interest saved', `${lifeSaved >= 0 ? '$' : '-$'}${Math.abs(Math.round(lifeSaved)).toLocaleString()}`],
            ['Break-even', saveMo > 0 ? `${Math.ceil(fees / saveMo)} months` : 'N/A']
          ]);
        };
        inps.forEach(i => i.addEventListener('input', calcRefi)); calcRefi();
        return;
      }
      if (path.includes('calculate-iban') || path.includes('validate-iban') || path.includes('check-account-number') || path.includes('find-bic')) {
        const mod97 = (str) => {
          let rem = 0;
          for (const ch of str) rem = (rem * 10 + parseInt(ch, 10)) % 97;
          return rem;
        };
        const calcBank = () => {
          if (path.includes('calculate-iban')) {
            const cc = (island.querySelector('select')?.value || 'DE').toUpperCase();
            const bank = (inps[1]?.value || '37040044').replace(/\W/g, '').toUpperCase();
            const acct = (inps[2]?.value || '0532013000').replace(/\W/g, '').toUpperCase();
            const bban = bank + acct.padStart(10, '0');
            const numStr = (bban + cc + '00').replace(/[A-Z]/g, c => String(c.charCodeAt(0) - 55));
            const chk = String(98 - mod97(numStr)).padStart(2, '0');
            const iban = `${cc}${chk}${bban}`.replace(/(.{4})/g, '$1 ').trim();
            renderIslandResults('Calculated IBAN', iban, [['Country', cc], ['Check Digits', chk], ['Bank Code', bank], ['Account', acct]]);
          } else {
            const raw = (inps[0]?.value || 'DE89370400440532013000').replace(/\s+/g, '').toUpperCase();
            const rearranged = (raw.slice(4) + raw.slice(0, 4)).replace(/[A-Z]/g, c => String(c.charCodeAt(0) - 55));
            const valid = raw.length >= 14 && /^\d+$/.test(rearranged) && mod97(rearranged) === 1;
            renderIslandResults('IBAN / Account Check', valid ? `✓ Valid (${raw.slice(0, 2)})` : `Check Input (${raw || 'Enter value'})`, [
              ['IBAN', raw || '—'], ['Bank code', raw.slice(4, 12) || '—'], ['Account number', raw.slice(12) || '—'], ['MOD-97 Checksum', valid ? 'Passed (rem 1)' : 'Invalid / Incomplete']
            ]);
          }
        };
        inps.forEach(el => { el.addEventListener('input', calcBank); el.addEventListener('change', calcBank); });
        calcBank();
        return;
      }
    }
  }

  registerSuite('setupFinanceSuite', setupFinanceSuite);
  registerSuite('setupPhase4BFinance', setupPhase4BFinance);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
