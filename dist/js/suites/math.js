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

  function setupMathSuite(ctx) {
    const isMath = ctx.category === 'math' || ctx.path.includes('/math/') || ctx.host.startsWith('math.') || /percentage|fraction|quadratic/i.test(ctx.path);
    if (!isMath) return;

    const island = document.querySelector('astro-island') || document;

    // Percentage Calculator
    if (ctx.path.includes('percentage')) {
      const modeBtns = Array.from(island.querySelectorAll('button')).filter(b => (b.textContent || '').includes('%'));
      const inputs = island.querySelectorAll('input:not([type="checkbox"]):not([type="radio"])');
      const resDisplay = island.querySelector('.text-3xl.font-bold, .text-4xl.font-bold, .tabular-nums');
      const resultLabel = resDisplay?.previousElementSibling;
      const formulaDisplay = resDisplay?.querySelector('.text-sm');
      const labels = [['Percent (%)', 'of value'], ['Part', 'Whole'], ['Original value', 'New value']];
      resDisplay?.setAttribute('aria-live', 'polite');
      let mode = 0;

      modeBtns.forEach((btn, idx) => {
        btn.addEventListener('click', () => {
          mode = idx;
          inputs.forEach((input, i) => {
            const label = input.closest('label')?.querySelector('span');
            if (label) label.textContent = labels[mode][i];
          });
          modeBtns.forEach(b => {
            b.setAttribute('aria-pressed', String(b === btn));
            b.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ' +
              (b === btn ? 'bg-[var(--accent)] text-[var(--accent-ink)]' : 'text-[var(--muted)] hover:text-[var(--ink)]');
          });
          calcPercentage();
        });
      });

      function calcPercentage() {
        if (inputs.length < 2 || !resDisplay) return;
        const [v1, v2] = Array.from(inputs, input => input.value.trim() ? Number(input.value) : NaN);
        const valid = Number.isFinite(v1) && Number.isFinite(v2);
        const questions = [`${v1}% of ${v2}`, `${v1} as a percentage of ${v2}`, `Change from ${v1} to ${v2}`];
        if (resultLabel) resultLabel.textContent = valid ? questions[mode] : 'Enter two numbers';

        const zeroBase = (mode === 1 && v2 === 0) || (mode === 2 && v1 === 0);
        if (!valid || zeroBase) {
          resDisplay.textContent = zeroBase ? 'Cannot divide by zero' : '—';
          return;
        }

        let result, formula;
        if (mode === 0) {
          result = (v1 / 100) * v2;
          formula = `${v1} ÷ 100 × ${v2}`;
        } else if (mode === 1) {
          result = (v1 / v2) * 100;
          formula = `${v1} ÷ ${v2} × 100`;
        } else {
          result = ((v2 - v1) / v1) * 100;
          formula = `(${v2} − ${v1}) ÷ ${v1} × 100`;
        }
        if (!Number.isFinite(result)) {
          resDisplay.textContent = 'Result outside supported range';
          return;
        }
        const answer = Number(result.toFixed(4)) + (mode === 0 ? '' : '%');
        resDisplay.textContent = answer;
        if (formulaDisplay) {
          formulaDisplay.textContent = `${formula} = ${answer}`;
          resDisplay.append(formulaDisplay);
        }
      }

      inputs.forEach(i => i.addEventListener('input', calcPercentage));
      calcPercentage();
    }

    // 3. Average Calculator
    if (ctx.path.includes('average')) {
      const textarea = island.querySelector('textarea');
      const hero = island.querySelector('.text-3xl.font-bold, .text-4xl.font-bold, .tabular-nums, .text-center .font-bold');
      const statCards = island.querySelectorAll('.grid > div');

      function calcAverage() {
        if (!textarea || !hero) return;
        const nums = (textarea.value || '').trim().split(/[,\s\n]+/).map(Number).filter(n => !isNaN(n));
        if (nums.length === 0) {
          hero.textContent = '—';
          return;
        }
        const sum = nums.reduce((a, b) => a + b, 0);
        const mean = sum / nums.length;
        const sorted = [...nums].sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        const median = sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;

        const counts = {};
        let maxCount = 0;
        let mode = sorted[0];
        nums.forEach(n => {
          counts[n] = (counts[n] || 0) + 1;
          if (counts[n] > maxCount) { maxCount = counts[n]; mode = n; }
        });
        const range = sorted[sorted.length - 1] - sorted[0];

        hero.textContent = Number(mean.toFixed(4)).toString();
        if (statCards.length >= 4) {
          const mEl = statCards[0].querySelector('.font-bold');
          const modEl = statCards[1].querySelector('.font-bold');
          const rEl = statCards[2].querySelector('.font-bold');
          const sEl = statCards[3].querySelector('.font-bold');
          if (mEl) mEl.textContent = median.toString();
          if (modEl) modEl.textContent = mode.toString();
          if (rEl) rEl.textContent = range.toString();
          if (sEl) sEl.textContent = sum.toLocaleString();
        }
      }
      if (textarea) textarea.addEventListener('input', calcAverage);
      calcAverage();
      return;
    }

    // 4. Factorial Calculator
    if (ctx.path.includes('factorial')) {
      const inp = island.querySelector('input');
      const hero = island.querySelector('.text-3xl.font-bold, .text-4xl.font-bold, .text-2xl.sm\\:text-3xl, .tabular-nums');
      const formulaP = island.querySelector('.text-sm.text-\\[var\\(--muted\\)\\], p.text-sm');

      function calcFact() {
        const n = Math.min(170, Math.max(0, parseInt(inp?.value || '0', 10)));
        if (isNaN(n)) return;
        let res = 1;
        for (let i = 2; i <= n; i++) res *= i;
        if (hero) hero.textContent = res.toLocaleString();
        if (formulaP) formulaP.textContent = n <= 10 ? `${n}! = ${Array.from({length: n}, (_, i) => i + 1).reverse().join(' × ')}` : `${n}! (${res.toExponential(4)})`;
      }
      if (inp) inp.addEventListener('input', calcFact);
      calcFact();
      return;
    }

    // 5. Exponent Calculator
    if (ctx.path.includes('exponent')) {
      const inps = island.querySelectorAll('input');
      const hero = island.querySelector('.text-3xl.font-bold, .text-4xl.font-bold, .tabular-nums');
      const sub = island.querySelector('.mt-2.text-sm, p.text-sm');

      function calcExp() {
        const b = safeNum(inps[0]?.value, 2);
        const e = safeNum(inps[1]?.value, 10);
        const res = Math.pow(b, e);
        if (hero) hero.textContent = isFinite(res) ? res.toLocaleString() : 'Infinity';
        if (sub) sub.textContent = `${b}^${e} = ${isFinite(res) ? res.toLocaleString() : 'Infinity'}`;
      }
      inps.forEach(i => i.addEventListener('input', calcExp));
      calcExp();
      return;
    }

    // 6. LCM & GCD Calculator
    if (ctx.path.includes('lcm-gcd')) {
      const inp = island.querySelector('input');
      const hero = island.querySelector('.text-3xl.font-bold, .text-4xl.font-bold, .tabular-nums');
      const gcdCard = Array.from(island.querySelectorAll('div, dl div')).find(d => (d.textContent || '').includes('GCD') || (d.textContent || '').includes('GCF'));

      function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }
      function lcm(a, b) { return (a * b) / gcd(a, b); }

      function calcLcmGcd() {
        const nums = (inp?.value || '12, 18').split(/[,\s]+/).map(n => parseInt(n.trim(), 10)).filter(n => !isNaN(n) && n > 0);
        if (nums.length < 2) return;
        const curGcd = nums.reduce((a, b) => gcd(a, b));
        const curLcm = nums.reduce((a, b) => lcm(a, b));
        if (hero) hero.textContent = curLcm.toLocaleString();
        if (gcdCard) {
          const valEl = gcdCard.querySelector('.font-bold, dd');
          if (valEl) valEl.textContent = curGcd.toLocaleString();
        }
      }
      if (inp) inp.addEventListener('input', calcLcmGcd);
      calcLcmGcd();
      return;
    }

    // 7. Prime Factorization
    if (ctx.path.includes('prime-factor')) {
      const inp = island.querySelector('input');
      const heroCard = island.querySelector('[class*="border-[var(--accent)]"], .rounded-2xl.border.p-6, .text-center');
      const heroTitle = heroCard?.firstElementChild;
      const heroVal = heroCard?.querySelector('.text-3xl, .text-4xl') || heroCard?.children[1];
      const treeOl = island.querySelector('ol');

      function calcPrimes() {
        let n = parseInt(inp?.value || '60', 10);
        if (isNaN(n) || n < 2) {
          if (heroTitle) heroTitle.textContent = 'Prime factorization';
          if (heroVal) heroVal.innerHTML = 'Enter an integer ≥ 2<div class="mt-2 text-sm text-[var(--muted)]">Please enter a whole number 2 or greater</div>';
          if (treeOl) treeOl.innerHTML = '<li class="text-[var(--muted)] text-xs">Enter a number 2 or greater to see factor tree</li>';
          return;
        }
        const original = n;
        const factors = {};
        const steps = [];
        let curr = n;
        for (let d = 2; d * d <= curr; d++) {
          while (curr % d === 0) {
            factors[d] = (factors[d] || 0) + 1;
            steps.push({ num: curr, factor: d, rem: curr / d });
            curr = curr / d;
          }
        }
        if (curr > 1) {
          factors[curr] = (factors[curr] || 0) + 1;
          steps.push({ num: curr, factor: curr, rem: 1 });
        }

        const isPrime = Object.keys(factors).length === 1 && factors[original] === 1;
        const supMap = { '0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹' };
        const expr = Object.entries(factors).map(([p, cnt]) => cnt > 1 ? `${p}${cnt.toString().split('').map(c => supMap[c] || c).join('')}` : p).join(' × ');
        const flatList = Object.entries(factors).flatMap(([p, cnt]) => Array(cnt).fill(p)).join(' × ');

        if (heroTitle) {
          heroTitle.textContent = `Prime factorization of ${original}${isPrime ? ' (Prime number)' : ''}`;
        }
        if (heroVal) {
          heroVal.innerHTML = `${expr}<div class="mt-2 text-sm text-[var(--muted)]">${original} = ${flatList}</div>`;
        }

        if (treeOl) {
          treeOl.innerHTML = steps.map((s, idx) => `
            <li class="flex items-center gap-2" style="padding-left:${idx * 1.25}rem">
              <span class="text-[var(--muted)]">${s.num}</span>
              <span class="text-[var(--muted)]">=</span>
              <span class="font-bold text-[var(--accent-deep)]">${s.factor}</span>
              <span class="text-[var(--muted)]">×</span>
              <span class="text-[var(--ink)]">${s.rem}</span>
            </li>
          `).join('');
        }
      }
      if (inp) inp.addEventListener('input', calcPrimes);
      calcPrimes();
      return;
    }

    // 8. Quadratic Formula
    if (ctx.path.includes('quadratic')) {
      const inps = island.querySelectorAll('input');
      const heroCard = island.querySelector('[class*="border-[var(--accent)]"], .rounded-2xl.border.p-6, .text-center');
      const heroTitle = heroCard?.firstElementChild;
      const heroVal = heroCard?.querySelector('.text-3xl, .text-4xl') || heroCard?.children[1];
      const statCards = Array.from(island.querySelectorAll('.grid.grid-cols-2 > div, .grid.sm\\:grid-cols-3 > div'));
      const bottomNote = island.querySelector('p.text-sm:last-child');
      let graphWrap = island.querySelector('#qf-graph-wrap');
      if (!graphWrap && heroCard && heroCard.parentNode) {
        graphWrap = document.createElement('div');
        graphWrap.id = 'qf-graph-wrap';
        graphWrap.className = 'mt-5 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-4';
        graphWrap.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs">
            <span class="font-bold uppercase tracking-wider text-[var(--muted)]">Parabola Graph · y = ax² + bx + c</span>
            <div class="flex flex-wrap items-center gap-3 text-[11px] text-[var(--muted)]">
              <span class="inline-flex items-center gap-1"><span style="width:10px;height:3px;background:#f59e0b;display:inline-block;border-radius:2px;"></span>Curve</span>
              <span class="inline-flex items-center gap-1"><span style="width:8px;height:8px;background:#10b981;display:inline-block;border-radius:50%;"></span>Real Roots</span>
              <span class="inline-flex items-center gap-1"><span style="width:8px;height:8px;background:#38bdf8;display:inline-block;border-radius:50%;"></span>Vertex</span>
            </div>
          </div>
          <canvas id="qf-graph-canvas" width="640" height="320" class="w-full h-auto rounded-xl bg-black/25 border border-[var(--rule)] block"></canvas>
          <p id="qf-graph-coords" class="mt-2 text-[11px] font-mono text-[var(--muted)]"></p>
        `;
        heroCard.parentNode.insertBefore(graphWrap, heroCard.nextSibling);
      }
      const graphCv = graphWrap?.querySelector('#qf-graph-canvas');
      const graphCoords = graphWrap?.querySelector('#qf-graph-coords');

      function drawParabola(a, b, c, roots) {
        if (!graphCv) return;
        const ctx = graphCv.getContext('2d');
        const W = graphCv.width, H = graphCv.height;
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#0c0a09';
        ctx.fillRect(0, 0, W, H);

        const h = a !== 0 ? -b / (2 * a) : 0;
        const k = a * h * h + b * h + c;
        const spanX = Math.max(6, Math.max(Math.abs(h), ...roots.map(Math.abs), 2) * 1.8);
        const minX = h - spanX, maxX = h + spanX;

        const ys = [0, k, c];
        for (let i = 0; i <= 40; i++) {
          const xv = minX + (i / 40) * (maxX - minX);
          ys.push(a * xv * xv + b * xv + c);
        }
        let minY = Math.min(...ys), maxY = Math.max(...ys);
        const padY = Math.max(2, (maxY - minY) * 0.15);
        minY -= padY; maxY += padY;

        const toPx = (x, y) => ({
          px: ((x - minX) / (maxX - minX)) * W,
          py: H - ((y - minY) / (maxY - minY)) * H
        });

        // Grid & axes
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        const stepX = Math.pow(10, Math.floor(Math.log10((maxX - minX) / 6)));
        for (let gx = Math.ceil(minX / stepX) * stepX; gx <= maxX; gx += stepX) {
          const p = toPx(gx, 0);
          ctx.beginPath(); ctx.moveTo(p.px, 0); ctx.lineTo(p.px, H); ctx.stroke();
        }
        const stepY = Math.pow(10, Math.floor(Math.log10((maxY - minY) / 5)));
        for (let gy = Math.ceil(minY / stepY) * stepY; gy <= maxY; gy += stepY) {
          const p = toPx(0, gy);
          ctx.beginPath(); ctx.moveTo(0, p.py); ctx.lineTo(W, p.py); ctx.stroke();
        }

        const origin = toPx(0, 0);
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 1.5;
        if (origin.px >= 0 && origin.px <= W) {
          ctx.beginPath(); ctx.moveTo(origin.px, 0); ctx.lineTo(origin.px, H); ctx.stroke();
        }
        if (origin.py >= 0 && origin.py <= H) {
          ctx.beginPath(); ctx.moveTo(0, origin.py); ctx.lineTo(W, origin.py); ctx.stroke();
        }

        // Axis of symmetry
        if (a !== 0) {
          const axP = toPx(h, 0);
          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = 'rgba(56,189,248,0.45)';
          ctx.beginPath(); ctx.moveTo(axP.px, 0); ctx.lineTo(axP.px, H); ctx.stroke();
          ctx.restore();
        }

        // Curve
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let px = 0; px <= W; px += 2) {
          const xv = minX + (px / W) * (maxX - minX);
          const yv = a * xv * xv + b * xv + c;
          const p = toPx(xv, yv);
          if (px === 0) ctx.moveTo(p.px, p.py); else ctx.lineTo(p.px, p.py);
        }
        ctx.stroke();

        // Vertex dot
        if (a !== 0) {
          const vp = toPx(h, k);
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath(); ctx.arc(vp.px, vp.py, 5, 0, Math.PI * 2); ctx.fill();
        }

        // Root dots
        ctx.fillStyle = '#10b981';
        roots.forEach((rx) => {
          const rp = toPx(rx, 0);
          ctx.beginPath(); ctx.arc(rp.px, rp.py, 5.5, 0, Math.PI * 2); ctx.fill();
        });

        if (graphCoords) {
          graphCoords.textContent = a !== 0
            ? `Vertex: (${Number(h.toFixed(2))}, ${Number(k.toFixed(2))}) · Y-intercept: (0, ${c})${roots.length ? ` · X-intercepts: ${roots.map(r => `(${Number(r.toFixed(2))}, 0)`).join(', ')}` : ''}`
            : `Linear Y-intercept: (0, ${c})${roots.length ? ` · Root: (${Number(roots[0].toFixed(2))}, 0)` : ''}`;
        }
      }

      function calcQuadFormula() {
        if (inps.length < 3) return;
        const a = safeNum(inps[0].value, 1);
        const b = safeNum(inps[1].value, -5);
        const c = safeNum(inps[2].value, 6);

        const bStr = b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`;
        const cStr = c >= 0 ? `+ ${c}` : `- ${Math.abs(c)}`;
        if (heroTitle) {
          heroTitle.textContent = `Roots of ${a}x² ${bStr}x ${cStr} = 0`;
        }

        if (a === 0) {
          if (heroVal) heroVal.innerHTML = '<span class="break-words text-rose-500">a cannot be 0 (linear equation)</span><div class="mt-2 text-sm text-[var(--muted)]">Linear root: x = ' + (b !== 0 ? (-c / b).toFixed(3) : 'Undefined') + '</div>';
          if (statCards[0]) statCards[0].querySelector('.font-mono').textContent = '—';
          if (statCards[1]) statCards[1].querySelector('.font-mono').textContent = 'Linear';
          if (statCards[2]) statCards[2].querySelector('.font-mono').textContent = '—';
          if (bottomNote) bottomNote.textContent = 'Quadratic coefficient a cannot be zero.';
          drawParabola(0, b, c, b !== 0 ? [-c / b] : []);
          return;
        }

        const D = (b * b) - (4 * a * c);
        const axis = (-b / (2 * a));

        if (statCards[0]) {
          const el = statCards[0].querySelector('.font-mono');
          if (el) el.textContent = Number(D.toFixed(3)).toString();
        }
        if (statCards[1]) {
          const el = statCards[1].querySelector('.font-mono');
          if (el) el.textContent = D > 0 ? 'Two real' : D === 0 ? 'One real' : 'Two complex';
        }
        if (statCards[2]) {
          const el = statCards[2].querySelector('.font-mono');
          if (el) el.textContent = Number(axis.toFixed(3)).toString();
        }

        if (D > 0) {
          const x1 = (-b + Math.sqrt(D)) / (2 * a);
          const x2 = (-b - Math.sqrt(D)) / (2 * a);
          if (heroVal) {
            heroVal.innerHTML = `<span class="break-words">x = ${Number(x1.toFixed(3))},  ${Number(x2.toFixed(3))}</span><div class="mt-2 text-sm text-[var(--muted)]">x = (−b ± √(b² − 4ac)) ÷ 2a = (−(${b}) ± √(${Number(D.toFixed(3))})) ÷ ${2 * a}</div>`;
          }
          if (bottomNote) bottomNote.textContent = 'Two distinct real roots.';
          drawParabola(a, b, c, [x1, x2]);
        } else if (D === 0) {
          const x = -b / (2 * a);
          if (heroVal) {
            heroVal.innerHTML = `<span class="break-words">x = ${Number(x.toFixed(3))}</span><div class="mt-2 text-sm text-[var(--muted)]">x = −b ÷ 2a = −(${b}) ÷ ${2 * a}</div>`;
          }
          if (bottomNote) bottomNote.textContent = 'One repeated real root.';
          drawParabola(a, b, c, [x]);
        } else {
          const real = (-b / (2 * a)).toFixed(3);
          const imag = (Math.sqrt(-D) / (2 * a)).toFixed(3);
          if (heroVal) {
            heroVal.innerHTML = `<span class="break-words">x = ${Number(real)} ± ${Number(imag)}i</span><div class="mt-2 text-sm text-[var(--muted)]">x = (−b ± i√(4ac − b²)) ÷ 2a = (−(${b}) ± i√(${Number((-D).toFixed(3))})) ÷ ${2 * a}</div>`;
          }
          if (bottomNote) bottomNote.textContent = 'Two complex conjugate roots (parabola does not cross x-axis).';
          drawParabola(a, b, c, []);
        }
      }
      inps.forEach(i => i.addEventListener('input', calcQuadFormula));
      calcQuadFormula();
      return;
    }

    // 9. Standard Deviation Calculator
    if (ctx.path.includes('standard-deviation')) {
      const textarea = island.querySelector('textarea');
      const hero = island.querySelector('.text-3xl.font-bold, .text-4xl.font-bold, .tabular-nums');
      const cards = island.querySelectorAll('.grid > div');

      function calcSD() {
        if (!textarea || !hero) return;
        const nums = (textarea.value || '').trim().split(/[,\s\n]+/).map(Number).filter(n => !isNaN(n));
        if (nums.length < 2) return;

        const n = nums.length;
        const mean = nums.reduce((a, b) => a + b, 0) / n;
        const sumSq = nums.reduce((acc, x) => acc + Math.pow(x - mean, 2), 0);
        const sampleVar = sumSq / (n - 1);
        const sampleSD = Math.sqrt(sampleVar);
        const popVar = sumSq / n;
        const popSD = Math.sqrt(popVar);

        hero.textContent = Number(sampleSD.toFixed(5)).toString();
        if (cards.length >= 3) {
          const pSD = cards[0].querySelector('.font-bold');
          const sV = cards[1].querySelector('.font-bold');
          const mE = cards[2].querySelector('.font-bold');
          if (pSD) pSD.textContent = Number(popSD.toFixed(5)).toString();
          if (sV) sV.textContent = Number(sampleVar.toFixed(5)).toString();
          if (mE) mE.textContent = Number(mean.toFixed(5)).toString();
        }
      }
      if (textarea) textarea.addEventListener('input', calcSD);
      calcSD();
      return;
    }

    // 10. Combination & Permutation
    if (ctx.path.includes('combination') || ctx.path.includes('permutation')) {
      const inps = island.querySelectorAll('input');
      const heroCard = island.querySelector('[class*="border-[var(--accent)]"], .rounded-2xl.border.p-6, .text-center');
      const heroTitle = heroCard?.firstElementChild;
      const heroVal = heroCard?.querySelector('.text-3xl, .text-4xl') || heroCard?.children[1];
      const permBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('nPr') || (b.textContent || '').includes('Permutation'));
      const combBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('nCr') || (b.textContent || '').includes('Combination'));
      let isPerm = false;

      function fact(num) {
        let r = 1;
        for (let i = 2; i <= num; i++) r *= i;
        return r;
      }

      function calcCombPerm() {
        const n = Math.min(30, Math.max(0, parseInt(inps[0]?.value || '5', 10)));
        const r = Math.min(n, Math.max(0, parseInt(inps[1]?.value || '2', 10)));
        if (isNaN(n) || isNaN(r)) return;

        let res = 1;
        if (isPerm) {
          res = fact(n) / fact(n - r);
          if (heroTitle) heroTitle.textContent = `${n}P${r} — permutations (order matters)`;
          if (heroVal) heroVal.innerHTML = `${res.toLocaleString()}<div class="mt-2 text-sm text-[var(--muted)]">nPr = n! ÷ (n − r)! = ${n}! ÷ (${n - r})!</div>`;
        } else {
          res = fact(n) / (fact(r) * fact(n - r));
          if (heroTitle) heroTitle.textContent = `${n}C${r} — combinations (order ignored)`;
          if (heroVal) heroVal.innerHTML = `${res.toLocaleString()}<div class="mt-2 text-sm text-[var(--muted)]">nCr = n! ÷ (r! × (n − r)!) = ${n}! ÷ (${r}! × ${n - r}!)</div>`;
        }

        if (combBtn && permBtn) {
          combBtn.className = !isPerm
            ? 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]'
            : 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          permBtn.className = isPerm
            ? 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]'
            : 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
        }
      }

      if (combBtn && permBtn) {
        combBtn.onclick = () => { isPerm = false; calcCombPerm(); };
        permBtn.onclick = () => { isPerm = true; calcCombPerm(); };
      }

      inps.forEach(i => i.addEventListener('input', calcCombPerm));
      calcCombPerm();
      return;
    }

    // 11. Scientific Notation Converter
    if (ctx.path.includes('scientific-notation')) {
      const inp = island.querySelector('input');
      const heroCard = island.querySelector('[class*="border-[var(--accent)]"], .rounded-2xl.border.p-6, .text-center');
      const heroTitle = heroCard?.firstElementChild;
      const heroVal = heroCard?.querySelector('.text-3xl, .text-4xl') || heroCard?.children[1];
      const toSciBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('scientific'));
      const toDecBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('decimal'));
      let mode = 'toSci';

      function calcSciNotation() {
        const val = (inp?.value || '450000').trim();
        if (!val) return;
        const supMap = { '-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹' };

        if (mode === 'toSci') {
          const num = parseFloat(val);
          if (isNaN(num)) return;
          const sci = num.toExponential();
          const [coef, exp] = sci.split('e');
          const cleanExp = exp.replace('+', '');
          const supExp = cleanExp.split('').map(c => supMap[c] || c).join('');
          if (heroTitle) heroTitle.textContent = `Scientific notation for ${val}`;
          if (heroVal) heroVal.innerHTML = `${Number(parseFloat(coef).toFixed(4))} × 10${supExp}<div class="mt-2 text-sm text-[var(--muted)]">Standard engineering format: ${sci}</div>`;
        } else {
          const num = Number(val);
          if (heroTitle) heroTitle.textContent = `Decimal equivalent for ${val}`;
          if (heroVal) heroVal.innerHTML = `${isNaN(num) ? 'Invalid' : num.toLocaleString('en-US', { maximumFractionDigits: 10 })}<div class="mt-2 text-sm text-[var(--muted)]">Expanded decimal representation</div>`;
        }
      }

      if (toSciBtn && toDecBtn) {
        toSciBtn.onclick = () => {
          mode = 'toSci';
          toSciBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
          toDecBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          calcSciNotation();
        };
        toDecBtn.onclick = () => {
          mode = 'toDec';
          toDecBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
          toSciBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          calcSciNotation();
        };
      }

      if (inp) inp.addEventListener('input', calcSciNotation);
      calcSciNotation();
      return;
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

    // 14. Scientific Calculator (/math/scientific-calculator/)
    if (ctx.path.includes('scientific-calculator') || ctx.tool === 'scientific-calculator') {
      const exprInput = island.querySelector('input[aria-label="Expression"], input');
      const subDisplay = island.querySelector('.font-\\[var\\(--font-mono\\)\\].text-sm.text-\\[var\\(--muted\\)\\], .mt-1.text-right, .text-right.text-sm');
      const buttons = island.querySelectorAll('button');
      let isRad = false;
      let memory = 0;

      function evaluateExpression(expr) {
        if (!expr || !expr.trim()) return 0;
        try {
          let str = expr.replace(/\s+/g, '')
            .replace(/×/g, '*')
            .replace(/÷/g, '/')
            .replace(/−/g, '-')
            .replace(/π/g, Math.PI.toString())
            .replace(/\be\b/g, Math.E.toString())
            .replace(/√\(/g, 'sqrt(')
            .replace(/log₂\(/g, 'log2(');

          str = str.replace(/(\d+)!/g, (_, n) => {
            let f = 1, num = parseInt(n, 10);
            for (let i = 2; i <= Math.min(num, 170); i++) f *= i;
            return f.toString();
          });

          str = str.replace(/(\d+(\.\d+)?)%/g, '($1/100)');

          let pos = 0;
          function peek() { return str[pos]; }
          function get() { return str[pos++]; }

          function parseExpression() {
            let val = parseTerm();
            while (pos < str.length) {
              if (peek() === '+') { get(); val += parseTerm(); }
              else if (peek() === '-') { get(); val -= parseTerm(); }
              else break;
            }
            return val;
          }

          function parseTerm() {
            let val = parseFactor();
            while (pos < str.length) {
              if (peek() === '*') { get(); val *= parseFactor(); }
              else if (peek() === '/') {
                get();
                let divisor = parseFactor();
                if (divisor === 0) throw new Error('Division by zero');
                val /= divisor;
              }
              else if (peek() === '%') { get(); val %= parseFactor(); }
              else break;
            }
            return val;
          }

          function parseFactor() {
            let base = parseUnary();
            if (peek() === '^') {
              get();
              let exponent = parseFactor();
              return Math.pow(base, exponent);
            }
            return base;
          }

          function parseUnary() {
            if (peek() === '+') { get(); return parseUnary(); }
            if (peek() === '-') { get(); return -parseUnary(); }
            return parsePrimary();
          }

          function parsePrimary() {
            if (peek() === '(') {
              get();
              let val = parseExpression();
              if (peek() === ')') get();
              return val;
            }

            const fnMatch = str.slice(pos).match(/^(sin|cos|tan|asin|acos|atan|sqrt|cbrt|log2|log|ln|exp|abs)\(/);
            if (fnMatch) {
              const fn = fnMatch[1];
              pos += fnMatch[0].length;
              let arg = parseExpression();
              if (peek() === ')') get();
              const degFactor = !isRad ? (Math.PI / 180) : 1;
              const invDegFactor = !isRad ? (180 / Math.PI) : 1;
              switch (fn) {
                case 'sin': return Math.sin(arg * degFactor);
                case 'cos': return Math.cos(arg * degFactor);
                case 'tan': return Math.tan(arg * degFactor);
                case 'asin': return Math.asin(arg) * invDegFactor;
                case 'acos': return Math.acos(arg) * invDegFactor;
                case 'atan': return Math.atan(arg) * invDegFactor;
                case 'sqrt': return Math.sqrt(arg);
                case 'cbrt': return Math.cbrt(arg);
                case 'log2': return Math.log2(arg);
                case 'log': return Math.log10(arg);
                case 'ln': return Math.log(arg);
                case 'exp': return Math.exp(arg);
                case 'abs': return Math.abs(arg);
              }
            }

            const numMatch = str.slice(pos).match(/^(\d+(\.\d+)?([eE][+-]?\d+)?)/);
            if (numMatch) {
              pos += numMatch[0].length;
              return parseFloat(numMatch[1]);
            }

            throw new Error('Unexpected token: ' + peek());
          }

          const res = parseExpression();
          if (pos < str.length) throw new Error('Unparsed tokens');
          return Number.isFinite(res) ? res : 'Error';
        } catch (e) {
          return 'Error';
        }
      }

      function updateSubDisplay() {
        if (!exprInput || !subDisplay) return;
        const val = exprInput.value.trim();
        if (!val) {
          subDisplay.textContent = ' ';
          return;
        }
        const res = evaluateExpression(val);
        if (res !== 'Error') {
          subDisplay.textContent = '= ' + (Number.isInteger(res) ? res : Number(res.toFixed(8)));
        } else {
          subDisplay.textContent = ' ';
        }
      }

      if (exprInput) {
        exprInput.addEventListener('input', updateSubDisplay);
        exprInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            const res = evaluateExpression(exprInput.value);
            if (res !== 'Error') {
              exprInput.value = res.toString();
              if (subDisplay) subDisplay.textContent = ' ';
            }
          }
        });
      }

      buttons.forEach(btn => {
        const txt = (btn.textContent || '').trim();
        btn.addEventListener('click', () => {
          if (!exprInput) return;
          if (txt === 'DEG') {
            isRad = false;
            btn.className = 'rounded-md px-3 py-1 font-semibold bg-[var(--accent)] text-[var(--accent-ink)]';
            const radBtn = Array.from(buttons).find(b => b.textContent.trim() === 'RAD');
            if (radBtn) radBtn.className = 'rounded-md px-3 py-1 font-semibold text-[var(--muted)]';
            updateSubDisplay();
          } else if (txt === 'RAD') {
            isRad = true;
            btn.className = 'rounded-md px-3 py-1 font-semibold bg-[var(--accent)] text-[var(--accent-ink)]';
            const degBtn = Array.from(buttons).find(b => b.textContent.trim() === 'DEG');
            if (degBtn) degBtn.className = 'rounded-md px-3 py-1 font-semibold text-[var(--muted)]';
            updateSubDisplay();
          } else if (txt === 'AC') {
            exprInput.value = '';
            if (subDisplay) subDisplay.textContent = ' ';
          } else if (txt === '⌫') {
            exprInput.value = exprInput.value.slice(0, -1);
            updateSubDisplay();
          } else if (txt === '=') {
            const val = exprInput.value.trim();
            if (val) {
              const res = evaluateExpression(val);
              if (res !== 'Error') {
                if (subDisplay) subDisplay.textContent = val + ' =';
                exprInput.value = (Number.isInteger(res) ? res : Number(res.toFixed(8))).toString();
              }
            }
          } else if (txt === 'MC') {
            memory = 0;
          } else if (txt === 'MR') {
            exprInput.value += memory;
            updateSubDisplay();
          } else if (txt === 'M+') {
            const res = evaluateExpression(exprInput.value);
            if (typeof res === 'number') memory += res;
          } else if (txt === 'M−') {
            const res = evaluateExpression(exprInput.value);
            if (typeof res === 'number') memory -= res;
          } else if (['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'log', 'log₂', 'ln'].includes(txt)) {
            exprInput.value += txt + '(';
            updateSubDisplay();
          } else if (txt === '√') {
            exprInput.value += '√(';
            updateSubDisplay();
          } else if (txt === 'xʸ') {
            exprInput.value += '^';
            updateSubDisplay();
          } else if (txt === 'x²') {
            exprInput.value += '^2';
            updateSubDisplay();
          } else if (txt === 'n!') {
            exprInput.value += '!';
            updateSubDisplay();
          } else {
            exprInput.value += txt;
            updateSubDisplay();
          }
        });
      });
      return;
    }

    // 15. Matrix Calculator (/math/matrix-calculator/)
    if (ctx.path.includes('matrix-calculator') || ctx.tool === 'matrix-calculator') {
      const inps = island.querySelectorAll('input');
      const buttons = island.querySelectorAll('button');

      function getMatrices() {
        const a = [
          [safeNum(inps[0]?.value, 1), safeNum(inps[1]?.value, 2)],
          [safeNum(inps[2]?.value, 3), safeNum(inps[3]?.value, 4)]
        ];
        const b = [
          [safeNum(inps[4]?.value, 5), safeNum(inps[5]?.value, 6)],
          [safeNum(inps[6]?.value, 7), safeNum(inps[7]?.value, 8)]
        ];
        return { a, b };
      }

      function displayMatrix(res, label) {
        const outDiv = island.querySelector('.p-4.border.rounded-xl, .mt-4.rounded-xl, .grid.gap-3') || island;
        let displayContainer = document.getElementById('matrix-result-display');
        if (!displayContainer) {
          displayContainer = document.createElement('div');
          displayContainer.id = 'matrix-result-display';
          displayContainer.className = 'mt-4 p-4 rounded-xl border border-[var(--accent)] bg-[var(--card)]';
          outDiv.parentNode.insertBefore(displayContainer, outDiv.nextSibling);
        }

        if (typeof res === 'number') {
          displayContainer.innerHTML = `
            <div class="text-xs font-semibold text-[var(--muted)] mb-1">${label}</div>
            <div class="text-2xl font-bold font-mono text-[var(--ink)]">${res}</div>
          `;
        } else if (Array.isArray(res)) {
          displayContainer.innerHTML = `
            <div class="text-xs font-semibold text-[var(--muted)] mb-2">${label}</div>
            <div class="grid grid-cols-2 gap-2 max-w-[200px] font-mono text-center">
              <div class="p-2 border rounded bg-[var(--bg)] font-bold text-[var(--ink)]">${res[0][0]}</div>
              <div class="p-2 border rounded bg-[var(--bg)] font-bold text-[var(--ink)]">${res[0][1]}</div>
              <div class="p-2 border rounded bg-[var(--bg)] font-bold text-[var(--ink)]">${res[1][0]}</div>
              <div class="p-2 border rounded bg-[var(--bg)] font-bold text-[var(--ink)]">${res[1][1]}</div>
            </div>
          `;
        } else {
          displayContainer.innerHTML = `<div class="text-sm font-semibold text-rose-500">${res}</div>`;
        }
      }

      buttons.forEach(btn => {
        const op = (btn.textContent || '').trim();
        btn.addEventListener('click', () => {
          const { a, b } = getMatrices();
          if (op.includes('+')) {
            displayMatrix([[a[0][0] + b[0][0], a[0][1] + b[0][1]], [a[1][0] + b[1][0], a[1][1] + b[1][1]]], 'A + B (Addition)');
          } else if (op.includes('−') || op.includes('-')) {
            displayMatrix([[a[0][0] - b[0][0], a[0][1] - b[0][1]], [a[1][0] - b[1][0], a[1][1] - b[1][1]]], 'A − B (Subtraction)');
          } else if (op.includes('×') || op.includes('*')) {
            displayMatrix([
              [a[0][0] * b[0][0] + a[0][1] * b[1][0], a[0][0] * b[0][1] + a[0][1] * b[1][1]],
              [a[1][0] * b[0][0] + a[1][0] * b[1][0], a[1][0] * b[0][1] + a[1][1] * b[1][1]]
            ], 'A × B (Multiplication)');
          } else if (op.includes('det')) {
            const detA = a[0][0] * a[1][1] - a[0][1] * a[1][0];
            const detB = b[0][0] * b[1][1] - b[0][1] * b[1][0];
            displayMatrix(detA, `det(A) = ${detA} | det(B) = ${detB}`);
          } else if (op.includes('inverse')) {
            const detA = a[0][0] * a[1][1] - a[0][1] * a[1][0];
            if (detA === 0) {
              displayMatrix('Matrix A is singular (det = 0, no inverse exists).', 'Inverse A⁻¹');
            } else {
              displayMatrix([
                [Number((a[1][1] / detA).toFixed(3)), Number((-a[0][1] / detA).toFixed(3))],
                [Number((-a[1][0] / detA).toFixed(3)), Number((a[0][0] / detA).toFixed(3))]
              ], `Inverse A⁻¹ (det = ${detA})`);
            }
          } else if (op.includes('transpose')) {
            displayMatrix([[a[0][0], a[1][0]], [a[0][1], a[1][1]]], 'Transpose Aᵀ');
          }
        });
      });
      return;
    }

    // 16. Equation Solver (/math/equation-solver/)
    if (ctx.path.includes('equation-solver') || ctx.tool === 'equation-solver') {
      const inps = island.querySelectorAll('input');
      const buttons = island.querySelectorAll('button');
      const hero = island.querySelector('.text-2xl.font-bold, .text-3xl.font-bold, .tabular-nums, .break-words');
      const sub = island.querySelector('.mt-2.text-sm, p.text-sm');
      let isQuad = true;

      function solveEquation() {
        const a = safeNum(inps[0]?.value, 1);
        const b = safeNum(inps[1]?.value, -5);
        const c = safeNum(inps[2]?.value, 6);

        if (!isQuad) {
          if (a === 0) {
            if (hero) hero.textContent = b === 0 ? 'Infinite solutions (0 = 0)' : 'No solution';
            if (sub) sub.textContent = `${b} = 0`;
          } else {
            const x = -b / a;
            if (hero) hero.textContent = `x = ${Number(x.toFixed(4))}`;
            if (sub) sub.textContent = `${a}x + (${b}) = 0 → x = -(${b}) ÷ ${a}`;
          }
        } else {
          if (a === 0) {
            if (hero) hero.textContent = 'a cannot be 0 in a quadratic equation';
            return;
          }
          const D = (b * b) - (4 * a * c);
          if (D > 0) {
            const x1 = (-b + Math.sqrt(D)) / (2 * a);
            const x2 = (-b - Math.sqrt(D)) / (2 * a);
            if (hero) hero.textContent = `x₁ = ${Number(x1.toFixed(4))}, x₂ = ${Number(x2.toFixed(4))}`;
            if (sub) sub.textContent = `Discriminant D = ${D} > 0 (Two real roots)`;
          } else if (D === 0) {
            const x = -b / (2 * a);
            if (hero) hero.textContent = `x = ${Number(x.toFixed(4))}`;
            if (sub) sub.textContent = `Discriminant D = 0 (One real repeated root)`;
          } else {
            const real = (-b / (2 * a)).toFixed(3);
            const imag = (Math.sqrt(-D) / (2 * a)).toFixed(3);
            if (hero) hero.textContent = `x = ${real} ± ${imag}i`;
            if (sub) sub.textContent = `Discriminant D = ${D} < 0 (Complex conjugate roots)`;
          }
        }
      }

      buttons.forEach(btn => {
        const txt = (btn.textContent || '').toLowerCase();
        btn.addEventListener('click', () => {
          if (txt.includes('linear')) isQuad = false;
          else isQuad = true;
          solveEquation();
        });
      });

      inps.forEach(i => i.addEventListener('input', solveEquation));
      solveEquation();
      return;
    }

    // 17. Ratio Calculator (/math/ratio-calculator/)
    if (ctx.path.includes('ratio-calculator') || ctx.tool === 'ratio-calculator') {
      const inps = island.querySelectorAll('input');
      const buttons = island.querySelectorAll('button');
      const hero = island.querySelector('.text-2xl.font-bold, .text-3xl.font-bold, .tabular-nums');
      const sub = island.querySelector('.mt-2.text-sm, p.text-sm');
      let mode = 'simplify';

      function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }

      function calcRatio() {
        const a = Math.abs(parseFloat(inps[0]?.value) || 0);
        const b = Math.abs(parseFloat(inps[1]?.value) || 0);

        if (a === 0 || b === 0) {
          if (hero) hero.textContent = 'Enter values > 0';
          return;
        }

        if (mode === 'simplify') {
          const div = gcd(Math.round(a), Math.round(b));
          const sA = Math.round(a) / div;
          const sB = Math.round(b) / div;
          if (hero) hero.textContent = `${sA} : ${sB}`;
          if (sub) sub.textContent = `${a} : ${b} simplified by GCD (${div}) = ${sA} : ${sB} (${(a/b).toFixed(4)})`;
        } else if (mode === 'solve') {
          const c = Math.abs(parseFloat(inps[2]?.value) || a);
          const x = (b * c) / a;
          if (hero) hero.textContent = `? = ${Number(x.toFixed(4))}`;
          if (sub) sub.textContent = `${a} : ${b} = ${c} : ${Number(x.toFixed(4))}`;
        } else {
          const factor = parseFloat(inps[2]?.value) || 2;
          if (hero) hero.textContent = `${Number((a * factor).toFixed(2))} : ${Number((b * factor).toFixed(2))}`;
          if (sub) sub.textContent = `Scaled by ${factor}x`;
        }
      }

      buttons.forEach(btn => {
        const txt = (btn.textContent || '').toLowerCase();
        btn.addEventListener('click', () => {
          if (txt.includes('simplify')) mode = 'simplify';
          else if (txt.includes('solve')) mode = 'solve';
          else if (txt.includes('scale')) mode = 'scale';
          calcRatio();
        });
      });

      inps.forEach(i => i.addEventListener('input', calcRatio));
      calcRatio();
      return;
    }
  }

  // ------------------------------------------
  // 4. DATE SUITE
  // ------------------------------------------

  registerSuite('setupMathSuite', setupMathSuite);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
