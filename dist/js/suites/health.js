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

    // 4. Calorie Deficit Calculator
    if (ctx.path.includes('calorie-deficit')) {
      function calcDeficit() {
        if (inputs.length < 3) return;
        const w = safeNum(inputs[0].value, 70);
        const h = safeNum(inputs[1].value, 175);
        const age = safeNum(inputs[2].value, 30);
        const def = inputs.length > 3 ? safeNum(inputs[3].value, 500) : 500;

        const bmr = 10 * w + 6.25 * h - 5 * age + 5;
        const tdee = Math.round(bmr * 1.4);
        const target = Math.max(1200, tdee - def);
        const weeklyLossKg = (def * 7) / 7700;

        setSafeText(heroVal, target.toLocaleString() + ' cal');
        if (heroSub) heroSub.textContent = `~${weeklyLossKg.toFixed(2)} kg / week loss`;
        if (dds.length > 0) setSafeText(dds[0], tdee.toLocaleString() + ' cal (Maintenance)');
        if (dds.length > 1) setSafeText(dds[1], def.toLocaleString() + ' cal/day deficit');
      }
      inputs.forEach(i => i.addEventListener('input', calcDeficit));
      calcDeficit();
      return;
    }

    // 5. Calories Burned Calculator
    if (ctx.path.includes('calories-burned')) {
      const actSelect = island.querySelector('select');
      function calcBurned() {
        const w = safeNum(inputs[0]?.value, 70);
        const dur = safeNum(inputs[1]?.value, 30);
        const metMap = { run: 9.8, cycle: 7.5, swim: 8.0, walk: 3.5, hiit: 8.5, weight: 5.0 };
        const actVal = (actSelect?.value || 'run').toLowerCase();
        let met = 7.0;
        for (const [k, v] of Object.entries(metMap)) {
          if (actVal.includes(k)) { met = v; break; }
        }
        const burned = Math.round(dur * (met * 3.5 * w / 200));
        setSafeText(heroVal, burned.toLocaleString() + ' cal');
        if (heroSub) heroSub.textContent = `MET ${met} · ${dur} min workout`;
        if (dds.length > 0) setSafeText(dds[0], Math.round((burned / dur) * 60).toLocaleString() + ' cal/hr');
        if (dds.length > 1) setSafeText(dds[1], met.toString());
      }
      inputs.forEach(i => i.addEventListener('input', calcBurned));
      if (actSelect) actSelect.addEventListener('change', calcBurned);
      calcBurned();
      return;
    }

    // 6. Ideal Weight Calculator
    if (ctx.path.includes('ideal-weight')) {
      function calcIdeal() {
        const hCm = safeNum(inputs[0]?.value, 175);
        const hM = hCm / 100;
        if (hM <= 0) return;
        const minW = (18.5 * hM * hM).toFixed(1);
        const maxW = (24.9 * hM * hM).toFixed(1);
        const devine = (50 + 2.3 * ((hCm / 2.54) - 60)).toFixed(1);

        setSafeText(heroVal, `${minW} kg – ${maxW} kg`);
        if (heroSub) heroSub.textContent = 'Healthy BMI range (18.5 – 24.9)';
        if (dds.length > 0) setSafeText(dds[0], `${devine} kg (Devine Formula)`);
        if (dds.length > 1) setSafeText(dds[1], `BMI 22.0 (Midpoint): ${(22.0 * hM * hM).toFixed(1)} kg`);
      }
      if (inputs[0]) inputs[0].addEventListener('input', calcIdeal);
      calcIdeal();
      return;
    }

    // 7. Lean Body Mass Calculator
    if (ctx.path.includes('lean-body-mass')) {
      function calcLBM() {
        const w = safeNum(inputs[0]?.value, 75);
        const fatPct = safeNum(inputs[1]?.value, 18);
        const lbm = w * (1 - (fatPct / 100));
        const fatKg = w - lbm;

        setSafeText(heroVal, `${lbm.toFixed(1)} kg`);
        if (heroSub) heroSub.textContent = `${(100 - fatPct).toFixed(1)}% lean muscle & bone`;
        if (dds.length > 0) setSafeText(dds[0], `${fatKg.toFixed(1)} kg (Fat mass)`);
        if (dds.length > 1) setSafeText(dds[1], `${fatPct.toFixed(1)}% body fat`);
      }
      inputs.forEach(i => i.addEventListener('input', calcLBM));
      calcLBM();
      return;
    }

    // 8. Macro Calculator
    if (ctx.path.includes('macro')) {
      function calcMacro() {
        const cal = safeNum(inputs[0]?.value, 2000);
        const pG = Math.round((cal * 0.30) / 4);
        const cG = Math.round((cal * 0.40) / 4);
        const fG = Math.round((cal * 0.30) / 9);

        setSafeText(heroVal, `${cal.toLocaleString()} cal`);
        if (heroSub) heroSub.textContent = 'Balanced Split (30% P / 40% C / 30% F)';
        if (dds.length > 0) setSafeText(dds[0], `${pG} g (${Math.round(pG * 4)} cal)`);
        if (dds.length > 1) setSafeText(dds[1], `${cG} g (${Math.round(cG * 4)} cal)`);
        if (dds.length > 2) setSafeText(dds[2], `${fG} g (${Math.round(fG * 9)} cal)`);
      }
      if (inputs[0]) inputs[0].addEventListener('input', calcMacro);
      calcMacro();
      return;
    }

    // 9. One Rep Max (1RM) Calculator
    if (ctx.path.includes('one-rep-max')) {
      function calc1RM() {
        const w = safeNum(inputs[0]?.value, 100);
        const reps = Math.min(30, Math.max(1, safeNum(inputs[1]?.value, 5)));
        const oneRM = reps === 1 ? w : w * (36 / (37 - reps));

        setSafeText(heroVal, `${oneRM.toFixed(1)} kg`);
        if (heroSub) heroSub.textContent = `Brzycki Formula (${reps} reps @ ${w} kg)`;
        if (dds.length > 0) setSafeText(dds[0], `${(oneRM * 0.90).toFixed(1)} kg (90%)`);
        if (dds.length > 1) setSafeText(dds[1], `${(oneRM * 0.80).toFixed(1)} kg (80%)`);
        if (dds.length > 2) setSafeText(dds[2], `${(oneRM * 0.70).toFixed(1)} kg (70%)`);
      }
      inputs.forEach(i => i.addEventListener('input', calc1RM));
      calc1RM();
      return;
    }

    // 10. Protein Intake Calculator
    if (ctx.path.includes('protein-intake')) {
      const actSelect = island.querySelector('select');
      function calcProtein() {
        const w = safeNum(inputs[0]?.value, 75);
        const goal = (actSelect?.value || 'mod').toLowerCase();
        const factor = goal.includes('athlete') || goal.includes('muscle') ? [1.6, 2.2] :
                       goal.includes('active') ? [1.2, 1.6] : [0.8, 1.2];
        const minP = Math.round(w * factor[0]);
        const maxP = Math.round(w * factor[1]);

        setSafeText(heroVal, `${minP}–${maxP} g`);
        if (heroSub) heroSub.textContent = `${factor[0]}–${factor[1]} g per kg body weight`;
        if (dds.length > 0) setSafeText(dds[0], `${minP * 4}–${maxP * 4} cal from protein`);
        if (dds.length > 1) setSafeText(dds[1], `${(w * 2.20462).toFixed(0)} lbs body weight`);
      }
      if (inputs[0]) inputs[0].addEventListener('input', calcProtein);
      if (actSelect) actSelect.addEventListener('change', calcProtein);
      calcProtein();
      return;
    }

    // 11. Target Heart Rate Calculator
    if (ctx.path.includes('target-heart-rate')) {
      function calcTHR() {
        const age = safeNum(inputs[0]?.value, 30);
        const maxHR = Math.max(100, 220 - age);
        const modMin = Math.round(maxHR * 0.50);
        const modMax = Math.round(maxHR * 0.70);
        const vigMin = Math.round(maxHR * 0.70);
        const vigMax = Math.round(maxHR * 0.85);

        setSafeText(heroVal, `${maxHR} bpm`);
        if (heroSub) heroSub.textContent = `Max Heart Rate (Age ${age})`;
        if (dds.length > 0) setSafeText(dds[0], `${modMin}–${modMax} bpm (50%–70%)`);
        if (dds.length > 1) setSafeText(dds[1], `${vigMin}–${vigMax} bpm (70%–85%)`);
      }
      if (inputs[0]) inputs[0].addEventListener('input', calcTHR);
      calcTHR();
      return;
    }

    // 12. Waist to Hip Ratio Calculator
    if (ctx.path.includes('waist-to-hip')) {
      function calcWHR() {
        const waist = safeNum(inputs[0]?.value, 80);
        const hip = safeNum(inputs[1]?.value, 95);
        if (hip <= 0) return;
        const whr = waist / hip;
        const risk = whr <= 0.80 ? 'Low risk' : whr <= 0.85 ? 'Moderate risk' : 'High health risk';

        setSafeText(heroVal, whr.toFixed(2));
        if (heroSub) heroSub.textContent = risk;
        if (dds.length > 0) setSafeText(dds[0], `${waist} cm waist`);
        if (dds.length > 1) setSafeText(dds[1], `${hip} cm hip`);
      }
      inputs.forEach(i => i.addEventListener('input', calcWHR));
      calcWHR();
      return;
    }

    // 13. Due Date Calculator & Ovulation Calculator
    if (ctx.path.includes('due-date') || ctx.path.includes('ovulation')) {
      const dateInp = island.querySelector('input[type="date"], input');
      function calcDates() {
        if (!dateInp) return;
        const dVal = dateInp.value ? new Date(dateInp.value) : new Date();
        if (isNaN(dVal.getTime())) return;

        if (ctx.path.includes('due-date')) {
          const due = new Date(dVal.getTime() + (280 * 86400000));
          const dueStr = due.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
          const diffDays = Math.max(0, Math.floor((Date.now() - dVal.getTime()) / 86400000));
          const weeks = Math.floor(diffDays / 7);
          const remDays = diffDays % 7;

          setSafeText(heroVal, dueStr);
          if (heroSub) heroSub.textContent = `Estimated Due Date (40 weeks)`;
          if (dds.length > 0) setSafeText(dds[0], `${weeks} weeks, ${remDays} days`);
          if (dds.length > 1) setSafeText(dds[1], weeks < 13 ? 'First Trimester' : weeks < 27 ? 'Second Trimester' : 'Third Trimester');
        } else {
          // Ovulation
          const ovDate = new Date(dVal.getTime() + (14 * 86400000));
          const ovStr = ovDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          const fertileStart = new Date(ovDate.getTime() - (5 * 86400000)).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

          setSafeText(heroVal, `${fertileStart} – ${ovStr}`);
          if (heroSub) heroSub.textContent = 'Most Fertile Window';
          if (dds.length > 0) setSafeText(dds[0], ovStr + ' (Estimated Ovulation)');
          if (dds.length > 1) setSafeText(dds[1], '28-day cycle average');
        }
      }
      if (dateInp) dateInp.addEventListener('input', calcDates);
      calcDates();
      return;
    }

  }

  // ------------------------------------------
  // 7. COOK SUITE
  // ------------------------------------------
  function setupPhase4Health(ctx) {
    const path = ctx.path;
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;
    if (path.includes('/health/age-calculator')) {
      island.innerHTML = `
        <div class="grid gap-5 lg:grid-cols-2">
          <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
            <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Date of Birth</label><input id="ha-dob" type="date" value="1995-06-15" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2.5 text-sm"></div>
            <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Age at Date</label><input id="ha-ref" type="date" value="2026-11-20" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2.5 text-sm"></div>
          </div>
          <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 text-center">
              <span class="text-xs font-bold uppercase text-[var(--muted)]">Exact Chronological Age</span>
              <p id="ha-exact" class="text-3xl font-extrabold text-[var(--accent)] mt-1">—</p>
            </div>
            <dl class="grid grid-cols-2 gap-3 text-xs">
              <div class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)]">Total Months</dt><dd id="ha-months" class="text-base font-bold mt-0.5">—</dd></div>
              <div class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)]">Total Weeks</dt><dd id="ha-weeks" class="text-base font-bold mt-0.5">—</dd></div>
              <div class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)]">Total Days</dt><dd id="ha-days" class="text-base font-bold mt-0.5">—</dd></div>
              <div class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)]">Next Birthday</dt><dd id="ha-next" class="text-base font-bold mt-0.5">—</dd></div>
            </dl>
          </div>
        </div>`;
      const dobEl = island.querySelector('#ha-dob'), refEl = island.querySelector('#ha-ref');
      const calc = () => {
        const d1 = new Date(dobEl.value + 'T00:00:00'), d2 = new Date(refEl.value + 'T00:00:00');
        if (isNaN(d1) || isNaN(d2) || d2 < d1) return;
        let y = d2.getFullYear() - d1.getFullYear(), m = d2.getMonth() - d1.getMonth(), d = d2.getDate() - d1.getDate();
        if (d < 0) { m--; d += new Date(d2.getFullYear(), d2.getMonth(), 0).getDate(); }
        if (m < 0) { y--; m += 12; }
        const totalDays = Math.floor((d2 - d1) / 86400000);
        let nextB = new Date(d2.getFullYear(), d1.getMonth(), d1.getDate());
        if (nextB < d2) nextB.setFullYear(d2.getFullYear() + 1);
        const daysToNext = Math.ceil((nextB - d2) / 86400000);
        island.querySelector('#ha-exact').textContent = `${y} yrs, ${m} mos, ${d} days`;
        island.querySelector('#ha-months').textContent = (y * 12 + m).toLocaleString();
        island.querySelector('#ha-weeks').textContent = Math.floor(totalDays / 7).toLocaleString();
        island.querySelector('#ha-days').textContent = totalDays.toLocaleString();
        island.querySelector('#ha-next').textContent = daysToNext === 0 ? 'Today!' : `in ${daysToNext} days`;
      };
      dobEl.oninput = calc; dobEl.onchange = calc; refEl.oninput = calc; refEl.onchange = calc; calc();
      return;
    }

    if (path.includes('/health/due-date-calculator') || path.includes('/health/ovulation-calculator')) {
      const isDue = path.includes('due-date');
      island.innerHTML = `
        <div class="grid gap-5 lg:grid-cols-2">
          <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
            <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">First Day of Last Period (LMP)</label><input id="hd-lmp" type="date" value="2026-08-01" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2.5 text-sm"></div>
            <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Average Cycle Length (days)</label><input id="hd-cyc" type="number" min="20" max="45" value="28" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2.5 text-sm"></div>
          </div>
          <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 text-center">
              <span class="text-xs font-bold uppercase text-[var(--muted)]">${isDue ? 'Estimated Due Date' : 'Estimated Ovulation Date'}</span>
              <p id="hd-main" class="text-2xl sm:text-3xl font-extrabold text-[var(--accent)] mt-1">—</p>
            </div>
            <dl class="grid grid-cols-2 gap-3 text-xs">
              <div class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)]">${isDue ? 'Conception (~)' : 'Fertile Window'}</dt><dd id="hd-s1" class="font-bold mt-0.5">—</dd></div>
              <div class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)]">${isDue ? 'Gestational Progress' : 'Next Period Starts'}</dt><dd id="hd-s2" class="font-bold mt-0.5">—</dd></div>
              <div class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)]">${isDue ? '1st Trimester Ends' : 'Pregnancy Test Day'}</dt><dd id="hd-s3" class="font-bold mt-0.5">—</dd></div>
              <div class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)]">${isDue ? '3rd Trimester Starts' : 'Due Date if Conceived'}</dt><dd id="hd-s4" class="font-bold mt-0.5">—</dd></div>
            </dl>
          </div>
        </div>`;
      const lmpEl = island.querySelector('#hd-lmp'), cycEl = island.querySelector('#hd-cyc');
      const fmt = d => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      const addD = (d, n) => new Date(d.getTime() + n * 86400000);
      const calc = () => {
        const lmp = new Date(lmpEl.value + 'T00:00:00');
        if (isNaN(lmp)) return;
        const cyc = Math.max(20, Math.min(45, parseInt(cycEl.value, 10) || 28));
        const ovOffset = cyc - 14;
        const ovDate = addD(lmp, ovOffset);
        const dueDate = addD(lmp, 280 + (cyc - 28));
        if (isDue) {
          const today = new Date();
          const elapsed = Math.max(0, Math.floor((today - lmp) / 86400000));
          island.querySelector('#hd-main').textContent = fmt(dueDate);
          island.querySelector('#hd-s1').textContent = fmt(ovDate);
          island.querySelector('#hd-s2').textContent = `${Math.floor(elapsed / 7)}w ${elapsed % 7}d`;
          island.querySelector('#hd-s3').textContent = fmt(addD(lmp, 84));
          island.querySelector('#hd-s4').textContent = fmt(addD(lmp, 189));
        } else {
          island.querySelector('#hd-main').textContent = fmt(ovDate);
          island.querySelector('#hd-s1').textContent = `${fmt(addD(ovDate, -5))} – ${fmt(addD(ovDate, 1))}`;
          island.querySelector('#hd-s2').textContent = fmt(addD(lmp, cyc));
          island.querySelector('#hd-s3').textContent = fmt(addD(ovDate, 14));
          island.querySelector('#hd-s4').textContent = fmt(dueDate);
        }
      };
      lmpEl.oninput = calc; lmpEl.onchange = calc; cycEl.oninput = calc; calc();
      return;
    }
  }
  function setupPhase4BHealth(ctx) {
    const path = ctx.path;
    const cat = ctx.category;
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;
    const { renderIslandResults, wirePressedGroups, getPressedText } = phase4bHelpers(island);
    if (cat === 'health' || path.includes('/health/')) {
      const inps = Array.from(island.querySelectorAll('input, select'));
      if (path.includes('body-fat-calculator') && inps.length >= 4) {
        const calcBF = () => {
          const wt = parseFloat(inps[0]?.value) || 75, ht = parseFloat(inps[1]?.value) || 178, neck = parseFloat(inps[2]?.value) || 38, waist = parseFloat(inps[3]?.value) || 84;
          const hip = parseFloat(inps[4]?.value) || 96;
          const isFem = getPressedText(0).toLowerCase().includes('female');
          const bf = isFem
            ? 495 / (1.29579 - 0.35004 * Math.log10(Math.max(10, waist + hip - neck)) + 0.22100 * Math.log10(Math.max(100, ht))) - 450
            : 495 / (1.0324 - 0.19077 * Math.log10(Math.max(5, waist - neck)) + 0.15456 * Math.log10(Math.max(100, ht))) - 450;
          const clamped = Math.max(3, Math.min(55, bf));
          const fatKg = wt * (clamped / 100);
          renderIslandResults('US Navy Body Fat', `${clamped.toFixed(1)}%`, [
            ['Fat mass', `${fatKg.toFixed(1)} kg`], ['Lean mass', `${(wt - fatKg).toFixed(1)} kg`]
          ]);
        };
        inps.forEach(i => i.addEventListener('input', calcBF)); wirePressedGroups(calcBF); calcBF();
        return;
      }
      if (path.includes('pace-calculator') && inps.length >= 4) {
        const calcPace = () => {
          const dist = Math.max(0.1, parseFloat(inps[0]?.value) || 5);
          const sec = (parseFloat(inps[1]?.value) || 0) * 3600 + (parseFloat(inps[2]?.value) || 25) * 60 + (parseFloat(inps[3]?.value) || 0);
          const spk = sec / dist;
          const pm = Math.floor(spk / 60), ps = Math.round(spk % 60);
          const kmh = (dist / Math.max(1, sec)) * 3600;
          renderIslandResults('Running Pace', `${pm}:${String(ps).padStart(2, '0')} /km`, [
            ['Speed', `${kmh.toFixed(2)} km/h`], ['Mile Pace', `${Math.floor((spk * 1.60934) / 60)}:${String(Math.round((spk * 1.60934) % 60)).padStart(2, '0')} /mi`]
          ]);
        };
        inps.forEach(i => i.addEventListener('input', calcPace)); calcPace();
        return;
      }
      if (path.includes('pregnancy-weight-gain-calculator') && inps.length >= 3) {
        const calcPWG = () => {
          const wt = parseFloat(inps[0]?.value) || 62, ht = parseFloat(inps[1]?.value) || 165, wk = Math.max(1, Math.min(42, parseFloat(inps[2]?.value) || 20));
          const bmi = wt / Math.pow(ht / 100, 2);
          const [catName, totRange, rate] = bmi < 18.5 ? ['Underweight', '12.5–18 kg', 0.51] : (bmi < 25 ? ['Normal BMI', '11.5–16 kg', 0.42] : (bmi < 30 ? ['Overweight', '7–11.5 kg', 0.28] : ['Obese', '5–9 kg', 0.22]));
          const byWk = wk <= 13 ? (wk / 13) * 1.5 : 1.5 + (wk - 13) * rate;
          renderIslandResults('Recommended Total Gain', totRange, [
            [`Expected by week ${wk}`, `+${byWk.toFixed(1)} kg (target ~${(wt + byWk).toFixed(1)} kg)`], ['BMI category', `${catName} (${bmi.toFixed(1)})`]
          ]);
        };
        inps.forEach(i => i.addEventListener('input', calcPWG)); calcPWG();
        return;
      }
    }
  }

  registerSuite('setupHealthSuite', setupHealthSuite);
  registerSuite('setupPhase4Health', setupPhase4Health);
  registerSuite('setupPhase4BHealth', setupPhase4BHealth);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
