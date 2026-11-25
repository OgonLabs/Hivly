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
  // 5A. NET WORTH CALCULATOR & PERSONAL BALANCE SHEET
  // ------------------------------------------
  function setupPhase4BDate(ctx) {
    const path = ctx.path;
    const cat = ctx.category;
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;
    const { renderIslandResults, wirePressedGroups, getPressedText } = phase4bHelpers(island);
    if (cat === 'date' || path.includes('/date/')) {
      const inps = Array.from(island.querySelectorAll('input, select'));
      if (!inps.length) return;
      const calcDate = () => {
        const today = new Date('2026-11-20T00:00:00');
        if (path.includes('age-calculator')) {
          const d1 = new Date((inps[0]?.value || '1995-06-15') + 'T00:00:00');
          const d2 = new Date((inps[1]?.value || '2026-11-20') + 'T00:00:00');
          if (isNaN(d1) || isNaN(d2)) return;
          let y = d2.getFullYear() - d1.getFullYear(), m = d2.getMonth() - d1.getMonth(), d = d2.getDate() - d1.getDate();
          if (d < 0) { m--; d += new Date(d2.getFullYear(), d2.getMonth(), 0).getDate(); }
          if (m < 0) { y--; m += 12; }
          const days = Math.max(0, Math.floor((d2 - d1) / 86400000));
          renderIslandResults('Exact Age', `${y} years, ${m} months, ${d} days`, [
            ['Total Months', (y * 12 + m).toLocaleString()],
            ['Total Weeks', Math.floor(days / 7).toLocaleString()],
            ['Total Days', days.toLocaleString()],
            ['Total Hours', (days * 24).toLocaleString()]
          ]);
        } else if (path.includes('birthday-countdown')) {
          const dob = new Date((inps[0]?.value || '1998-05-14') + 'T00:00:00');
          if (isNaN(dob)) return;
          let next = new Date(today.getFullYear(), dob.getMonth(), dob.getDate());
          if (next < today) next.setFullYear(today.getFullYear() + 1);
          const diff = Math.round((next - today) / 86400000);
          const turning = next.getFullYear() - dob.getFullYear();
          renderIslandResults('Days Until Next Birthday', diff === 0 ? 'Happy Birthday Today!' : `${diff} days`, [
            ['Next Birthday', next.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })],
            ['Turning Age', `${turning} years old`],
            ['Weeks Away', `${(diff / 7).toFixed(1)} weeks`],
            ['Hours Away', `${(diff * 24).toLocaleString()} hrs`]
          ]);
        } else if (path.includes('business-days-calculator')) {
          const d1 = new Date((inps[0]?.value || '2026-11-01') + 'T00:00:00');
          const d2 = new Date((inps[1]?.value || '2026-11-30') + 'T00:00:00');
          const incEnd = !!island.querySelector('input[type="checkbox"]')?.checked;
          if (isNaN(d1) || isNaN(d2)) return;
          const start = d1 <= d2 ? d1 : d2, end = d1 <= d2 ? d2 : d1;
          let biz = 0, wknd = 0;
          for (let cur = new Date(start); incEnd ? cur <= end : cur < end; cur.setDate(cur.getDate() + 1)) {
            const dow = cur.getDay();
            if (dow === 0 || dow === 6) wknd++; else biz++;
          }
          renderIslandResults('Business Days (Mon–Fri)', `${biz} working days`, [
            ['Calendar Days', `${biz + wknd} days`],
            ['Weekend Days', `${wknd} days`],
            ['Work Hours (8h)', `${biz * 8} hours`],
            ['Work Weeks', `${(biz / 5).toFixed(1)} weeks`]
          ]);
        } else if (path.includes('chinese-zodiac')) {
          const yr = parseInt(inps[0]?.value, 10) || 2026;
          const animals = ['Monkey','Rooster','Dog','Pig','Rat','Ox','Tiger','Rabbit','Dragon','Snake','Horse','Goat'];
          const emojis = ['🐒','🐓','🐕','🐖','🐀','🐂','🐅','🐇','🐉','🐍','🐎','🐐'];
          const stems = ['Metal','Metal','Water','Water','Wood','Wood','Fire','Fire','Earth','Earth'];
          const idx = ((yr % 12) + 12) % 12;
          const sIdx = ((yr % 10) + 10) % 10;
          const yy = yr % 2 === 0 ? 'Yang' : 'Yin';
          renderIslandResults('Chinese Zodiac Sign', `${emojis[idx]} ${yy} ${stems[sIdx]} ${animals[idx]}`, [
            ['Animal', animals[idx]],
            ['Element', stems[sIdx]],
            ['Polarity', yy],
            ['Cycle Years', `${yr - 12}, ${yr}, ${yr + 12}`]
          ]);
        } else if (path.includes('day-of-week-calculator') || path.includes('day-of-year') || path.includes('week-number-calculator')) {
          const d = new Date((inps[0]?.value || '2026-11-20') + 'T00:00:00');
          if (isNaN(d)) return;
          const startYr = new Date(d.getFullYear(), 0, 1);
          const doy = Math.floor((d - startYr) / 86400000) + 1;
          const isLeap = (y => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0))(d.getFullYear());
          const totYr = isLeap ? 366 : 365;
          const tmp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
          tmp.setUTCDate(tmp.getUTCDate() + 4 - (tmp.getUTCDay() || 7));
          const isoWeek = Math.ceil((((tmp - new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1))) / 86400000) + 1) / 7);
          const wd = d.toLocaleDateString('en-US', { weekday: 'long' });
          const hero = path.includes('week-number') ? `ISO Week ${isoWeek} (${tmp.getUTCFullYear()}-W${String(isoWeek).padStart(2, '0')})` : (path.includes('day-of-year') ? `Day ${doy} of ${totYr}` : wd);
          renderIslandResults('Calendar Breakdown', hero, [
            ['Day of Week', wd],
            ['Day of Year', `${doy} / ${totYr}`],
            ['Days Remaining', `${totYr - doy}`],
            ['ISO Week / Quarter', `W${String(isoWeek).padStart(2, '0')} · Q${Math.floor(d.getMonth() / 3) + 1}`]
          ]);
        } else if (path.includes('days-in-month')) {
          const m = parseInt(inps[0]?.value, 10);
          const yr = parseInt(inps[1]?.value, 10) || 2026;
          const mIdx = isNaN(m) ? 1 : (m >= 1 && m <= 12 ? m - 1 : m);
          const days = new Date(yr, mIdx + 1, 0).getDate();
          const isLeap = yr % 4 === 0 && (yr % 100 !== 0 || yr % 400 === 0);
          renderIslandResults('Days in Month', `${days} days`, [
            ['Hours', `${days * 24} hrs`],
            ['Minutes', `${(days * 1440).toLocaleString()} min`],
            ['Year Type', isLeap ? `${yr} is a Leap Year` : `${yr} is a Common Year`],
            ['Weeks', `${(days / 7).toFixed(2)} weeks`]
          ]);
        } else if (path.includes('days-until-calculator')) {
          const targ = new Date((inps[0]?.value || '2026-12-31') + 'T00:00:00');
          if (isNaN(targ)) return;
          const diff = Math.round((targ - today) / 86400000);
          renderIslandResults('Countdown', `${diff} days`, [
            ['Weeks + Days', `${Math.floor(Math.abs(diff) / 7)}w ${Math.abs(diff) % 7}d`],
            ['Approx. Workdays', `${Math.round(Math.abs(diff) * 5 / 7)} days`],
            ['Hours', `${(Math.abs(diff) * 24).toLocaleString()} hrs`],
            ['Target Weekday', targ.toLocaleDateString('en-US', { weekday: 'long' })]
          ]);
        } else if (path.includes('leap-year-calculator')) {
          const yr = parseInt(inps[0]?.value, 10) || 2026;
          const isLeap = yr % 4 === 0 && (yr % 100 !== 0 || yr % 400 === 0);
          let next = yr + 1;
          while (!(next % 4 === 0 && (next % 100 !== 0 || next % 400 === 0))) next++;
          renderIslandResults('Leap Year Check', isLeap ? `${yr} IS a Leap Year (366 days)` : `${yr} is NOT a Leap Year (365 days)`, [
            ['February Length', isLeap ? '29 days' : '28 days'],
            ['Divisible by 4', yr % 4 === 0 ? 'Yes' : 'No'],
            ['Century Rule', yr % 100 === 0 ? (yr % 400 === 0 ? 'Divisible by 400 ✓' : 'Skipped century') : 'N/A'],
            ['Next Leap Year', String(next)]
          ]);
        } else if (path.includes('moon-phase-calculator')) {
          const d = new Date((inps[0]?.value || '2026-11-20') + 'T12:00:00Z');
          if (isNaN(d)) return;
          const jd = d.getTime() / 86400000 + 2440587.5;
          const synodic = 29.530588853;
          const age = (((jd - 2451550.1) % synodic) + synodic) % synodic;
          const frac = age / synodic;
          const illum = Math.round((1 - Math.cos(frac * 2 * Math.PI)) * 50);
          const names = [[0.03,'🌑 New Moon'],[0.22,'🌒 Waxing Crescent'],[0.28,'🌓 First Quarter'],[0.47,'🌔 Waxing Gibbous'],[0.53,'🌕 Full Moon'],[0.72,'🌖 Waning Gibbous'],[0.78,'🌗 Last Quarter'],[0.97,'🌘 Waning Crescent'],[1.01,'🌑 New Moon']];
          const phase = names.find(([lim]) => frac <= lim)?.[1] || '🌕 Full Moon';
          renderIslandResults('Lunar Phase', phase, [
            ['Illumination', `${illum}%`],
            ['Lunar Age', `${age.toFixed(1)} days`],
            ['Cycle Progress', `${Math.round(frac * 100)}%`],
            ['Days to Full Moon', `${(((0.5 - frac + 1) % 1) * synodic).toFixed(1)} days`]
          ]);
        } else if (path.includes('time-duration-calculator')) {
          const [h1, m1] = (inps[0]?.value || '09:00').split(':').map(Number);
          const [h2, m2] = (inps[1]?.value || '17:30').split(':').map(Number);
          let mins = (h2 * 60 + (m2 || 0)) - (h1 * 60 + (m1 || 0));
          if (mins < 0) mins += 1440;
          renderIslandResults('Elapsed Duration', `${Math.floor(mins / 60)}h ${mins % 60}m`, [
            ['Decimal Hours', `${(mins / 60).toFixed(2)} hrs`],
            ['Total Minutes', `${mins.toLocaleString()} min`],
            ['Total Seconds', `${(mins * 60).toLocaleString()} sec`],
            ['Share of 24h Day', `${((mins / 1440) * 100).toFixed(1)}%`]
          ]);
        } else if (path.includes('zodiac-sign-calculator')) {
          const d = new Date((inps[0]?.value || '1996-08-04') + 'T00:00:00');
          if (isNaN(d)) return;
          const m = d.getMonth() + 1, day = d.getDate();
          const signs = [
            [1,19,'♑ Capricorn','Earth','Saturn'],[2,18,'♒ Aquarius','Air','Uranus'],[3,20,'♓ Pisces','Water','Neptune'],
            [4,19,'♈ Aries','Fire','Mars'],[5,20,'♉ Taurus','Earth','Venus'],[6,20,'♊ Gemini','Air','Mercury'],
            [7,22,'♋ Cancer','Water','Moon'],[8,22,'♌ Leo','Fire','Sun'],[9,22,'♍ Virgo','Earth','Mercury'],
            [10,22,'♎ Libra','Air','Venus'],[11,21,'♏ Scorpio','Water','Pluto'],[12,21,'♐ Sagittarius','Fire','Jupiter'],[12,31,'♑ Capricorn','Earth','Saturn']
          ];
          const hit = signs.find(([sm, sd]) => m < sm || (m === sm && day <= sd)) || signs[0];
          renderIslandResults('Western Zodiac Sign', hit[2], [
            ['Element', hit[3]],
            ['Ruling Planet', hit[4]],
            ['Birth Date', d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })],
            ['Season', m <= 3 ? 'Winter' : (m <= 6 ? 'Spring' : (m <= 9 ? 'Summer' : 'Autumn'))]
          ]);
        }
      };
      inps.forEach(el => { el.addEventListener('input', calcDate); el.addEventListener('change', calcDate); });
      calcDate();
      return;
    }

  }

  registerSuite('setupDateSuite', setupDateSuite);
  registerSuite('setupPhase4BDate', setupPhase4BDate);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
