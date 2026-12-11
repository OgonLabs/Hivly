/**
 * Standalone Hivly Charger Speed & Wattage Tester (/test/charger-tester/)
 * Combines live Battery Status API telemetry (where exposed) with USB-PD/adapter wattage & charge-time calculation.
 */
(function (core) {
  'use strict';

  function formatDur(sec) {
    if (!Number.isFinite(sec) || sec <= 0 || sec === Infinity) return '—';
    const hrs = Math.floor(sec / 3600);
    const mins = Math.round((sec % 3600) / 60);
    return hrs > 0 ? `${hrs}h ${mins}m` : `${mins} min`;
  }

  function initChargerTester() {
    if (!location.pathname.toLowerCase().includes('charger-tester')) return;
    const island = document.querySelector('astro-island') || document.querySelector('section[aria-label]') || document.querySelector('main');
    if (!island || island.dataset.chargerMounted === '1') return;
    island.dataset.chargerMounted = '1';

    island.innerHTML = `
      <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 sm:p-6 shadow-sm space-y-6 text-left">
        <div class="grid gap-4 sm:grid-cols-4">
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4">
            <span class="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Power Source</span>
            <p id="ct-status" class="mt-1 text-lg font-bold">Checking...</p>
          </div>
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4">
            <span class="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Battery Level</span>
            <p id="ct-level" class="mt-1 text-lg font-bold font-mono">—</p>
          </div>
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4">
            <span class="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">OS Time to Full</span>
            <p id="ct-time" class="mt-1 text-lg font-bold font-mono">—</p>
          </div>
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4">
            <span class="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Measured Rate</span>
            <p id="ct-rate" class="mt-1 text-lg font-bold font-mono">Waiting tick...</p>
          </div>
        </div>

        <p id="ct-api-note" class="text-xs text-[var(--muted)]"></p>

        <div class="border-t border-[var(--rule)] pt-5 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-base font-bold">Charger Wattage &amp; Charge-Time Estimator</h2>
              <p class="text-xs text-[var(--muted)]">Compare your adapter rating (W / V × A) against real charge time for your phone, tablet, or laptop.</p>
            </div>
            <div class="flex flex-wrap gap-1.5" id="ct-presets">
              <button type="button" data-v="5" data-a="2" class="ct-pre rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold hover:border-[var(--accent)]">10W USB-A</button>
              <button type="button" data-v="9" data-a="2.22" class="ct-pre rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold hover:border-[var(--accent)]">20W USB-PD</button>
              <button type="button" data-v="15" data-a="3" class="ct-pre rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold hover:border-[var(--accent)]">45W Fast PD</button>
              <button type="button" data-v="20" data-a="3.25" class="ct-pre rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold hover:border-[var(--accent)]">65W Laptop</button>
              <button type="button" data-v="20" data-a="5" class="ct-pre rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold hover:border-[var(--accent)]">100W PD</button>
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-5">
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Battery (mAh)</label>
              <input id="ct-mah" type="number" min="200" step="100" value="4500" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm font-mono" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Charger Volts (V)</label>
              <input id="ct-volts" type="number" min="1" step="0.1" value="9" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm font-mono" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Charger Amps (A)</label>
              <input id="ct-amps" type="number" min="0.1" step="0.1" value="2.22" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm font-mono" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Start %</label>
              <input id="ct-start" type="number" min="0" max="99" value="20" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm font-mono" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Target %</label>
              <input id="ct-end" type="number" min="1" max="100" value="100" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm font-mono" />
            </div>
          </div>

          <div id="ct-calc-out" class="grid gap-3 sm:grid-cols-4 pt-1"></div>
        </div>
      </div>
    `;

    const statusEl = island.querySelector('#ct-status');
    const levelEl = island.querySelector('#ct-level');
    const timeEl = island.querySelector('#ct-time');
    const rateEl = island.querySelector('#ct-rate');
    const noteEl = island.querySelector('#ct-api-note');
    const mahInp = island.querySelector('#ct-mah');
    const vInp = island.querySelector('#ct-volts');
    const aInp = island.querySelector('#ct-amps');
    const sInp = island.querySelector('#ct-start');
    const eInp = island.querySelector('#ct-end');
    const calcOut = island.querySelector('#ct-calc-out');

    const updateCalc = () => {
      const mah = Math.max(100, Number(mahInp.value) || 4500);
      const v = Math.max(1, Number(vInp.value) || 5);
      const a = Math.max(0.1, Number(aInp.value) || 1);
      const startPct = Math.max(0, Math.min(99, Number(sInp.value) || 0));
      const endPct = Math.max(startPct + 1, Math.min(100, Number(eInp.value) || 100));

      const ratedW = v * a;
      const effW = ratedW * 0.84; // conversion & thermal loss (~84%)
      const batteryWh = (mah * 3.85) / 1000;
      const neededWh = batteryWh * ((endPct - startPct) / 100);
      // Account for CV trickle slowdown above 80%
      const fastFraction = Math.max(0, Math.min(80, endPct) - startPct) / Math.max(1, endPct - startPct);
      const trickleFraction = 1 - fastFraction;
      const effectiveHours = (neededWh * fastFraction) / effW + (neededWh * trickleFraction) / (effW * 0.45);
      const minsTotal = Math.round(effectiveHours * 60);
      const chargeSpeedPerHr = ((effW / batteryWh) * 100);
      const eqMa = Math.round((effW / 3.85) * 1000);

      calcOut.innerHTML = `
        <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5">
          <span class="text-[11px] font-semibold uppercase text-[var(--muted)]">Adapter Output</span>
          <p class="mt-1 text-lg font-bold font-mono text-[var(--accent-deep)]">${ratedW.toFixed(1)} W</p>
          <span class="text-[11px] text-[var(--muted)]">~${effW.toFixed(1)} W net into cell</span>
        </div>
        <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5">
          <span class="text-[11px] font-semibold uppercase text-[var(--muted)]">Battery Energy</span>
          <p class="mt-1 text-lg font-bold font-mono">${batteryWh.toFixed(1)} Wh</p>
          <span class="text-[11px] text-[var(--muted)]">${neededWh.toFixed(1)} Wh for ${startPct}%→${endPct}%</span>
        </div>
        <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5">
          <span class="text-[11px] font-semibold uppercase text-[var(--muted)]">Charge Rate</span>
          <p class="mt-1 text-lg font-bold font-mono">${Math.round(chargeSpeedPerHr)}% / hr</p>
          <span class="text-[11px] text-[var(--muted)]">~${eqMa.toLocaleString()} mA @ 3.85V</span>
        </div>
        <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5">
          <span class="text-[11px] font-semibold uppercase text-[var(--muted)]">Est. Charge Time</span>
          <p class="mt-1 text-lg font-bold font-mono text-emerald-400">${minsTotal >= 60 ? `${Math.floor(minsTotal / 60)}h ${minsTotal % 60}m` : `${minsTotal} min`}</p>
          <span class="text-[11px] text-[var(--muted)]">Includes 80%→100% taper</span>
        </div>
      `;
    };

    island.querySelectorAll('.ct-pre').forEach(btn => {
      btn.onclick = () => {
        vInp.value = btn.dataset.v;
        aInp.value = btn.dataset.a;
        updateCalc();
      };
    });
    [mahInp, vInp, aInp, sInp, eInp].forEach(el => el.addEventListener('input', updateCalc));
    updateCalc();

    if (navigator.getBattery) {
      navigator.getBattery().then((bat) => {
        let initialLvl = bat.level;
        let initialTime = Date.now();
        const refresh = () => {
          const pct = Math.round(bat.level * 100);
          statusEl.textContent = bat.charging ? 'Charging (Plugged In)' : 'On Battery';
          statusEl.className = `mt-1 text-lg font-bold ${bat.charging ? 'text-emerald-400' : 'text-amber-300'}`;
          levelEl.textContent = `${pct}%`;
          if (bat.charging && Number.isFinite(bat.chargingTime) && bat.chargingTime > 0 && bat.chargingTime < Infinity) {
            timeEl.textContent = formatDur(bat.chargingTime);
          } else if (!bat.charging && Number.isFinite(bat.dischargingTime) && bat.dischargingTime > 0 && bat.dischargingTime < Infinity) {
            timeEl.textContent = formatDur(bat.dischargingTime);
          } else {
            timeEl.textContent = bat.charging && pct === 100 ? 'Full (100%)' : 'Calculating...';
          }
          const minsElapsed = (Date.now() - initialTime) / 60000;
          const pctDelta = (bat.level - initialLvl) * 100;
          if (minsElapsed >= 0.25 && Math.abs(pctDelta) >= 1) {
            const perHr = (pctDelta / minsElapsed) * 60;
            rateEl.textContent = `${perHr >= 0 ? '+' : ''}${perHr.toFixed(1)}% / hr`;
          } else if (bat.charging && Number.isFinite(bat.chargingTime) && bat.chargingTime > 0 && bat.chargingTime < Infinity && pct < 100) {
            const perHr = ((100 - pct) / bat.chargingTime) * 3600;
            rateEl.textContent = `~${perHr.toFixed(0)}% / hr`;
          } else {
            rateEl.textContent = bat.charging ? 'Monitoring...' : 'Plug in to measure';
          }
        };
        bat.addEventListener('chargingchange', () => { initialLvl = bat.level; initialTime = Date.now(); refresh(); });
        bat.addEventListener('levelchange', refresh);
        bat.addEventListener('chargingtimechange', refresh);
        bat.addEventListener('dischargingtimechange', refresh);
        refresh();
        noteEl.textContent = 'Live readings above come directly from your browser Battery API. Browsers do not expose raw USB voltage/amps directly—use the estimator below with your measured charge rate.';
      }).catch(() => {
        statusEl.textContent = 'Restricted';
        noteEl.textContent = 'Your browser blocked live battery telemetry. Use the Charger Wattage & Time Estimator below to calculate exact adapter speeds.';
      });
    } else {
      statusEl.textContent = 'API Unavailable';
      noteEl.textContent = 'Your browser (e.g. Safari/Firefox) does not expose live battery status for privacy. Use the Charger Wattage & Time Estimator below.';
    }
  }

  if (core && typeof core.registerSuite === 'function') core.registerSuite('charger-tester', initChargerTester);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initChargerTester);
  else initChargerTester();
})(window.__hivlyCore);
