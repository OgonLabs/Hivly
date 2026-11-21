#!/usr/bin/env python3
"""
Phase 4B Suite Splicer for dist/js/hivly-core-engine.js:
Wires all SSR <astro-island> calculators, converters, generators, and utilities across:
text, test, ai, cook, date, fence, color, study, files, print, finance, and health.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CORE_JS = ROOT / "dist" / "js" / "hivly-core-engine.js"

PHASE4B_JS = r'''
  function setupPhase4BSuites(ctx) {
    const path = ctx.path;
    const cat = ctx.category;
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;

    // Shared helper: update hero result & <dt>/<dd> pairs or append/update a clean Honeycomb result card
    function renderIslandResults(heroLabel, heroValue, pairs, extraHtml = '') {
      // Update existing <dt>/<dd> if present
      const dts = Array.from(island.querySelectorAll('dt'));
      if (dts.length && pairs && pairs.length) {
        pairs.forEach(([k, v], idx) => {
          const match = dts.find(dt => dt.textContent.trim().toLowerCase().includes(k.toLowerCase())) || dts[idx];
          const dd = match && match.nextElementSibling;
          if (dd && dd.tagName === 'DD') dd.textContent = String(v);
        });
      }
      // Update existing hero <p> if in a 2-col calculator card
      const heroCandidates = Array.from(island.querySelectorAll('p, div')).filter(el =>
        !el.querySelector('input, select, textarea, button, dl') &&
        /text-(3xl|4xl|5xl)/.test(el.className || '')
      );
      if (heroCandidates.length) {
        heroCandidates[0].textContent = String(heroValue);
        if (dts.length && !extraHtml) return;
      }
      // Also render/update dedicated live result panel so 0-<dd> islands (cook, date, study, fence-cost, etc.) update cleanly
      let box = island.querySelector('#hivly-live-results');
      if (!box) {
        box = document.createElement('div');
        box.id = 'hivly-live-results';
        box.className = 'mt-4 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-4';
        const wrap = island.firstElementChild || island;
        wrap.appendChild(box);
      }
      box.innerHTML = `
        <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 text-center">
          <div class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">${escapeHtml(heroLabel)}</div>
          <div class="mt-1 text-2xl sm:text-3xl font-extrabold text-[var(--accent)]">${escapeHtml(String(heroValue))}</div>
        </div>
        ${pairs && pairs.length ? `<dl class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">${pairs.map(([k, v]) => `<div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)] font-semibold">${escapeHtml(k)}</dt><dd class="mt-1 text-sm font-bold text-[var(--ink)] font-mono">${escapeHtml(String(v))}</dd></div>`).join('')}</dl>` : ''}
        ${extraHtml}`;
    }

    // Wire segmented [aria-pressed] button groups inside an island to call onChange()
    function wirePressedGroups(onChange) {
      island.querySelectorAll('button[aria-pressed]').forEach(btn => {
        if (btn.dataset.hivlyPressedBound) return;
        btn.dataset.hivlyPressedBound = '1';
        btn.addEventListener('click', () => {
          const parent = btn.parentElement;
          if (parent) {
            parent.querySelectorAll('button[aria-pressed]').forEach(sib => {
              const active = sib === btn;
              sib.setAttribute('aria-pressed', active ? 'true' : 'false');
              sib.classList.toggle('bg-[var(--accent)]', active);
              sib.classList.toggle('text-[var(--accent-ink)]', active);
              sib.classList.toggle('text-[var(--muted)]', !active);
            });
          }
          onChange();
        });
      });
    }

    function getPressedText(groupIdx = 0) {
      const groups = [];
      island.querySelectorAll('button[aria-pressed]').forEach(b => {
        if (b.parentElement && !groups.includes(b.parentElement)) groups.push(b.parentElement);
      });
      const g = groups[groupIdx];
      const active = g && g.querySelector('button[aria-pressed="true"]');
      return active ? active.textContent.trim() : '';
    }

    // ==========================================
    // A. TEXT SUITE EXTRAS (lorem, morse, diff, reverse, slugify)
    // ==========================================
    if (cat === 'text' || path.includes('/text/')) {
      if (path.includes('lorem-ipsum-generator')) {
        const numInp = island.querySelector('input[type="number"], input');
        const chk = island.querySelector('input[type="checkbox"]');
        let outEl = island.querySelector('textarea[readonly], textarea') || island.querySelector('.whitespace-pre-wrap');
        if (!outEl) { outEl = document.createElement('textarea'); outEl.rows = 8; outEl.readOnly = true; outEl.className = 'w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 text-sm'; island.appendChild(outEl); }
        const WORDS = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum'.split(' ');
        const makeSentence = (seed) => {
          const len = 9 + (seed % 8);
          const arr = Array.from({ length: len }, (_, i) => WORDS[(seed * 7 + i * 3) % WORDS.length]);
          arr[0] = arr[0][0].toUpperCase() + arr[0].slice(1);
          return arr.join(' ') + '.';
        };
        const gen = () => {
          const mode = getPressedText(0).toLowerCase() || 'paragraphs';
          const count = Math.max(1, Math.min(100, parseInt(numInp?.value, 10) || 3));
          const startClassic = !chk || chk.checked;
          let txt = '';
          if (mode.includes('word')) {
            const list = Array.from({ length: count }, (_, i) => WORDS[i % WORDS.length]);
            if (startClassic && list.length >= 2) { list[0] = 'Lorem'; list[1] = 'ipsum'; }
            txt = list.join(' ');
          } else if (mode.includes('list')) {
            txt = Array.from({ length: count }, (_, i) => `• ${i === 0 && startClassic ? 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.' : makeSentence(i + 3)}`).join('\n');
          } else {
            txt = Array.from({ length: count }, (_, p) => {
              const sents = Array.from({ length: 4 }, (__, s) => (p === 0 && s === 0 && startClassic) ? 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.' : makeSentence(p * 5 + s + 1));
              return sents.join(' ');
            }).join('\n\n');
          }
          if ('value' in outEl) outEl.value = txt; else outEl.textContent = txt;
        };
        wirePressedGroups(gen);
        if (numInp) numInp.addEventListener('input', gen);
        if (chk) chk.addEventListener('change', gen);
        island.querySelectorAll('button:not([aria-pressed])').forEach(b => {
          if (/copy/i.test(b.textContent || '')) b.onclick = () => copyText('value' in outEl ? outEl.value : outEl.textContent, b);
          if (/regenerate|generate/i.test(b.textContent || '')) b.onclick = gen;
        });
        gen();
        return;
      }

      if (path.includes('morse-code-translator')) {
        const MORSE = { A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..','0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.','.':'.-.-.-',',':'--..--','?':'..--..','!':'-.-.--','/':'-..-.','-':'-....-',' ':'/' };
        const REV = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));
        const tas = island.querySelectorAll('textarea');
        const inTa = tas[0];
        let outEl = tas[1] || island.querySelector('.font-mono.min-h-\\[8rem\\], pre, output');
        if (!outEl && inTa) { outEl = document.createElement('textarea'); outEl.readOnly = true; outEl.rows = 5; outEl.className = 'mt-3 w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-sm'; inTa.parentElement.appendChild(outEl); }
        const conv = () => {
          if (!inTa || !outEl) return;
          const raw = inTa.value || '';
          const toText = getPressedText(0).includes('Morse →') || (/^[.\-\s/]+$/.test(raw.trim()) && raw.trim().length > 2);
          const res = toText
            ? raw.trim().split(/\s*\/\s*/).map(w => w.split(/\s+/).map(c => REV[c] || '').join('')).join(' ')
            : raw.toUpperCase().split('').map(ch => MORSE[ch] || ch).join(' ');
          if ('value' in outEl) outEl.value = res; else outEl.textContent = res;
        };
        wirePressedGroups(conv);
        if (inTa) inTa.addEventListener('input', conv);
        island.querySelectorAll('button:not([aria-pressed])').forEach(b => {
          const t = (b.textContent || '').toLowerCase();
          if (t.includes('copy')) b.onclick = () => copyText('value' in outEl ? outEl.value : outEl.textContent, b);
          if (t.includes('play')) b.onclick = () => {
            const code = ('value' in outEl ? outEl.value : outEl.textContent) || '.-';
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            const ac = new Ctx();
            let now = ac.currentTime + 0.05;
            for (const ch of code.slice(0, 120)) {
              if (ch === '.' || ch === '-') {
                const dur = ch === '.' ? 0.07 : 0.21;
                const osc = ac.createOscillator(), g = ac.createGain();
                osc.frequency.value = 650; g.gain.value = 0.15;
                osc.connect(g); g.connect(ac.destination);
                osc.start(now); osc.stop(now + dur);
                now += dur + 0.07;
              } else if (ch === ' ') now += 0.12;
              else if (ch === '/') now += 0.25;
            }
          };
        });
        conv();
        return;
      }

      if (path.includes('text-diff-checker')) {
        const tas = island.querySelectorAll('textarea');
        if (tas.length >= 2) {
          let diffOut = island.querySelector('#hivly-diff-out');
          if (!diffOut) {
            diffOut = document.createElement('div');
            diffOut.id = 'hivly-diff-out';
            diffOut.className = 'm-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 font-mono text-xs space-y-1 overflow-x-auto';
            (island.firstElementChild || island).appendChild(diffOut);
          }
          const runDiff = () => {
            const wordMode = getPressedText(0).toLowerCase().includes('word');
            const a = wordMode ? (tas[0].value || '').split(/(\s+)/) : (tas[0].value || '').split(/\r?\n/);
            const b = wordMode ? (tas[1].value || '').split(/(\s+)/) : (tas[1].value || '').split(/\r?\n/);
            let added = 0, removed = 0;
            const max = Math.max(a.length, b.length);
            const parts = [];
            for (let i = 0; i < max; i++) {
              if (a[i] === b[i]) {
                if (a[i] !== undefined) parts.push(`<span class="opacity-75">${escapeHtml(a[i])}</span>`);
              } else {
                if (a[i] !== undefined) { removed++; parts.push(`<span class="bg-rose-500/20 text-rose-300 line-through px-1 rounded">- ${escapeHtml(a[i])}</span>`); }
                if (b[i] !== undefined) { added++; parts.push(`<span class="bg-emerald-500/20 text-emerald-300 px-1 rounded">+ ${escapeHtml(b[i])}</span>`); }
              }
            }
            diffOut.innerHTML = `<div class="pb-2 mb-2 border-b border-[var(--rule)] font-sans font-bold text-xs"><span class="text-emerald-400">+${added} added</span> · <span class="text-rose-400">-${removed} removed</span></div>` +
              (wordMode ? `<div>${parts.join('')}</div>` : parts.map(p => `<div>${p}</div>`).join(''));
          };
          wirePressedGroups(runDiff);
          tas[0].addEventListener('input', runDiff);
          tas[1].addEventListener('input', runDiff);
          runDiff();
          return;
        }
      }
    }

    // ==========================================
    // B. DEVICE TEST SUITE EXTRAS (screen-resolution, fps-test, battery-test)
    // ==========================================
    if (cat === 'test' || path.includes('/test/')) {
      if (path.includes('screen-resolution')) {
        const gcd = (a, b) => (b ? gcd(b, a % b) : a);
        const renderScreen = () => {
          const sw = window.screen?.width || 1920, sh = window.screen?.height || 1080;
          const dpr = window.devicePixelRatio || 1;
          const vw = window.innerWidth || sw, vh = window.innerHeight || sh;
          const g = gcd(sw, sh) || 1;
          island.innerHTML = `
            <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-5">
              <div class="text-center rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-6">
                <div class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Display Resolution (CSS Pixels)</div>
                <div class="mt-1 text-4xl sm:text-5xl font-extrabold text-[var(--accent)] font-mono">${sw} × ${sh}</div>
                <div class="mt-2 text-xs text-[var(--muted)]">Physical Hardware Pixels: <strong>${Math.round(sw * dpr)} × ${Math.round(sh * dpr)}</strong> (@${dpr}x DPR)</div>
              </div>
              <dl class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)]">Browser Viewport</dt><dd class="mt-1 text-sm font-bold font-mono">${vw} × ${vh}</dd></div>
                <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)]">Aspect Ratio</dt><dd class="mt-1 text-sm font-bold font-mono">${sw / g}:${sh / g}</dd></div>
                <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)]">Color Depth</dt><dd class="mt-1 text-sm font-bold font-mono">${window.screen?.colorDepth || 24}-bit</dd></div>
                <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3"><dt class="text-[var(--muted)]">Orientation</dt><dd class="mt-1 text-sm font-bold font-mono">${sw >= sh ? 'Landscape' : 'Portrait'}</dd></div>
              </dl>
            </div>`;
        };
        window.addEventListener('resize', renderScreen);
        renderScreen();
        return;
      }

      if (path.includes('fps-test')) {
        const bigNum = island.querySelector('p.text-6xl, p.text-7xl') || island.querySelector('p');
        const cv = island.querySelector('canvas');
        const stats = island.querySelectorAll('.grid > div > div:first-child');
        let frames = 0, last = performance.now(), minFps = 999, maxFps = 0;
        const hist = [];
        if (bigNum) bigNum.textContent = '60';
        const tick = (now) => {
          frames++;
          if (now - last >= 500) {
            const fps = Math.max(1, Math.round((frames * 1000) / (now - last)));
            frames = 0; last = now;
            if (fps < minFps) minFps = fps;
            if (fps > maxFps) maxFps = fps;
            hist.push(fps); if (hist.length > 60) hist.shift();
            if (bigNum) bigNum.textContent = String(fps);
            if (stats[0]) stats[0].textContent = String(minFps);
            if (stats[1]) stats[1].textContent = String(maxFps);
            if (cv && cv.getContext) {
              cv.width = cv.clientWidth || 480; cv.height = 128;
              const c = cv.getContext('2d');
              c.clearRect(0, 0, cv.width, cv.height);
              c.strokeStyle = '#fbbb1f'; c.lineWidth = 2.5; c.beginPath();
              hist.forEach((v, i) => {
                const x = (i / Math.max(1, hist.length - 1)) * cv.width;
                const y = cv.height - Math.min(1, v / 144) * (cv.height - 16) - 8;
                if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
              });
              c.stroke();
            }
          }
          if (typeof requestAnimationFrame === 'function') requestAnimationFrame(tick);
        };
        if (typeof requestAnimationFrame === 'function') requestAnimationFrame(tick);
        return;
      }

      if (path.includes('battery-test')) {
        const renderBat = (levelPct, charging, disTime) => {
          island.innerHTML = `
            <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4 text-center">
              <div class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Device Battery Status</div>
              <div class="text-4xl font-extrabold text-[var(--accent)] font-mono">${levelPct}%</div>
              <div class="w-full max-w-md mx-auto h-4 rounded-full bg-[var(--bg)] border border-[var(--rule)] overflow-hidden">
                <div class="h-full bg-[var(--accent)]" style="width:${levelPct}%"></div>
              </div>
              <p class="text-xs text-[var(--muted)]">${charging ? '⚡ Charging / AC Power Connected' : 'Running on Battery'} ${disTime ? '· ' + disTime : ''}</p>
            </div>`;
        };
        if (navigator.getBattery) {
          navigator.getBattery().then(b => {
            const u = () => renderBat(Math.round(b.level * 100), b.charging, Number.isFinite(b.dischargingTime) ? `${Math.round(b.dischargingTime / 60)} min est.` : '');
            b.addEventListener('levelchange', u); b.addEventListener('chargingchange', u); u();
          }).catch(() => renderBat(100, true, 'Browser Battery API restricted for privacy'));
        } else {
          renderBat(100, true, 'Desktop / AC Power (Battery Status API restricted by browser)');
        }
        return;
      }
    }

    // ==========================================
    // C. COOKING & KITCHEN SUITE (all 14 SSR tools)
    // ==========================================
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

      if (path.includes('ingredient-substitutions') || path.includes('meat-temperature-chart')) {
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
        const numInps = island.querySelectorAll('input[type="number"], input:not([type="checkbox"])');
        let mult = 2;
        const fracMap = { '½': 0.5, '⅓': 1/3, '⅔': 2/3, '¼': 0.25, '¾': 0.75, '⅛': 0.125 };
        const scaleRecipe = () => {
          if (numInps.length >= 2) {
            const orig = parseFloat(numInps[0].value) || 4;
            const targ = parseFloat(numInps[1].value) || 8;
            mult = targ / orig;
          }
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
        island.querySelectorAll('button').forEach(b => {
          const t = (b.textContent || '').trim();
          const mm = t.match(/^[×x]?\s*(\d+(?:\.\d+)?|\d+\/\d+)[×x]?$/i);
          if (mm) b.onclick = () => {
            mult = mm[1].includes('/') ? (+mm[1].split('/')[0]) / (+mm[1].split('/')[1]) : parseFloat(mm[1]);
            if (numInps.length >= 2) numInps[1].value = String((parseFloat(numInps[0].value) || 4) * mult);
            scaleRecipe();
          };
          else if (/copy/i.test(t) && outDiv) b.onclick = () => copyText(outDiv.textContent, b);
        });
        if (ta) ta.addEventListener('input', scaleRecipe);
        numInps.forEach(i => i.addEventListener('input', scaleRecipe));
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

    // ==========================================
    // D. DATE & TIME SUITE (all 13 SSR tools)
    // ==========================================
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

    // ==========================================
    // E. FENCE & CONSTRUCTION SSR SUITE (13 tools)
    // ==========================================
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

    // ==========================================
    // F. COLOR SUITE EXTRAS (10 SSR tools)
    // ==========================================
    if (cat === 'color' || path.includes('/color/')) {
      const hexToRgbArr = (hex) => {
        const m = String(hex || '').trim().replace(/^#/, '');
        const full = m.length === 3 ? m.split('').map(c => c + c).join('') : m.padEnd(6, '0').slice(0, 6);
        const n = parseInt(full, 16);
        return isNaN(n) ? [251, 187, 31] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      };
      const rgbToHexStr = (r, g, b) => '#' + [r, g, b].map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('').toUpperCase();
      const rgbToHsl = (r, g, b) => {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
        let h = 0, s = 0;
        if (max !== min) {
          const d = max - min;
          s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
          switch (max) { case r: h = (g - b) / d + (g < b ? 6 : 0); break; case g: h = (b - r) / d + 2; break; case b: h = (r - g) / d + 4; break; }
          h /= 6;
        }
        return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
      };
      const hslToHex = (h, s, l) => {
        h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
        const k = n => (n + h / 30) % 12;
        const a = s * Math.min(l, 1 - l);
        const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
        return rgbToHexStr(f(0) * 255, f(8) * 255, f(4) * 255);
      };
      const rgbToCmyk = (r, g, b) => {
        const k = 1 - Math.max(r / 255, g / 255, b / 255);
        if (k >= 0.999) return [0, 0, 0, 100];
        return [r, g, b].map(v => Math.round(((1 - v / 255 - k) / (1 - k)) * 100)).concat([Math.round(k * 100)]);
      };

      if (path.includes('cmyk-converter') || path.includes('hex-to-rgb') || path.includes('rgb-to-hex') || path.includes('color-picker') || path.includes('color-names') || path.includes('color-harmony') || path.includes('shades-and-tints') || path.includes('color-blindness-simulator') || path.includes('random-color-generator')) {
        const inps = Array.from(island.querySelectorAll('input, select'));
        const updateColorTool = (fromEl) => {
          let r = 251, g = 187, b = 31;
          if (path.includes('cmyk-converter')) {
            if (fromEl && fromEl.type === 'text' && fromEl.value.trim().startsWith('#')) {
              [r, g, b] = hexToRgbArr(fromEl.value);
            } else {
              const c = parseFloat(inps[0]?.value) || 0, m = parseFloat(inps[1]?.value) || 0, y = parseFloat(inps[2]?.value) || 0, k = parseFloat(inps[3]?.value) || 0;
              r = Math.round(255 * (1 - c / 100) * (1 - k / 100));
              g = Math.round(255 * (1 - m / 100) * (1 - k / 100));
              b = Math.round(255 * (1 - y / 100) * (1 - k / 100));
            }
          } else if (path.includes('rgb-to-hex')) {
            r = parseFloat(inps[0]?.value) || 0; g = parseFloat(inps[1]?.value) || 0; b = parseFloat(inps[2]?.value) || 0;
          } else {
            const hexInp = inps.find(i => i.type === 'text' || i.type === 'color') || inps[0];
            if (fromEl && (fromEl.type === 'color' || fromEl.type === 'text')) [r, g, b] = hexToRgbArr(fromEl.value);
            else if (hexInp) [r, g, b] = hexToRgbArr(hexInp.value);
          }
          const hex = rgbToHexStr(r, g, b);
          const [h, s, l] = rgbToHsl(r, g, b);
          const [c, m, y, k] = rgbToCmyk(r, g, b);
          const hsvV = Math.round((Math.max(r, g, b) / 255) * 100);
          const hsvS = Math.max(r, g, b) === 0 ? 0 : Math.round(((Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(r, g, b)) * 100);

          let swatches = `<div class="h-12 rounded-xl border border-[var(--rule)]" style="background:${hex}"></div>`;
          if (path.includes('color-harmony')) {
            const harmonies = [['Base', hex], ['Complementary', hslToHex(h + 180, s, l)], ['Analogous -30°', hslToHex(h - 30, s, l)], ['Analogous +30°', hslToHex(h + 30, s, l)], ['Triadic +120°', hslToHex(h + 120, s, l)], ['Triadic +240°', hslToHex(h + 240, s, l)]];
            swatches = `<div class="grid grid-cols-3 sm:grid-cols-6 gap-2">${harmonies.map(([nm, hx]) => `<button type="button" data-copyhex="${hx}" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-2 text-center"><span class="block h-10 rounded-lg mb-1" style="background:${hx}"></span><span class="block text-[10px] text-[var(--muted)]">${nm}</span><span class="font-mono text-xs font-bold">${hx}</span></button>`).join('')}</div>`;
          } else if (path.includes('shades-and-tints')) {
            const steps = Math.max(3, Math.min(16, parseInt(island.querySelector('input[type="range"], input[type="number"]')?.value, 10) || 8));
            const list = Array.from({ length: steps }, (_, i) => hslToHex(h, s, Math.round(10 + (82 * i) / (steps - 1))));
            swatches = `<div class="grid grid-cols-4 sm:grid-cols-8 gap-2">${list.map(hx => `<button type="button" data-copyhex="${hx}" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-1.5 text-center"><span class="block h-9 rounded mb-1" style="background:${hx}"></span><span class="font-mono text-[11px] font-bold">${hx}</span></button>`).join('')}</div>`;
          } else if (path.includes('color-blindness-simulator')) {
            const bgHex = inps[2]?.value || inps[3]?.value || '#FFFFFF';
            const simProtan = rgbToHexStr(0.567 * r + 0.433 * g, 0.558 * r + 0.442 * g, 0.242 * g + 0.758 * b);
            const simDeutan = rgbToHexStr(0.625 * r + 0.375 * g, 0.7 * r + 0.3 * g, 0.3 * g + 0.7 * b);
            const simTritan = rgbToHexStr(0.95 * r + 0.05 * g, 0.433 * g + 0.567 * b, 0.475 * g + 0.525 * b);
            const simMono = rgbToHexStr(0.299 * r + 0.587 * g + 0.114 * b, 0.299 * r + 0.587 * g + 0.114 * b, 0.299 * r + 0.587 * g + 0.114 * b);
            swatches = `<div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">${[['Protanopia', simProtan], ['Deuteranopia', simDeutan], ['Tritanopia', simTritan], ['Achromatopsia', simMono]].map(([nm, hx]) => `<div class="rounded-xl border border-[var(--rule)] p-3 text-center" style="background:${bgHex};color:${hx}"><strong>${nm}</strong><div class="font-mono mt-1">${hx}</div></div>`).join('')}</div>`;
          }

          renderIslandResults('Color Space Values', `${hex} · rgb(${r}, ${g}, ${b})`, [
            ['HEX', hex], ['RGB', `rgb(${r}, ${g}, ${b})`], ['HSL', `hsl(${h}, ${s}%, ${l}%)`],
            ['HSV', `hsv(${h}, ${hsvS}%, ${hsvV}%)`], ['CMYK', `cmyk(${c}%, ${m}%, ${y}%, ${k}%)`], ['R, G, B', `${r}, ${g}, ${b}`]
          ], swatches);
          island.querySelectorAll('[data-copyhex]').forEach(btn => { btn.onclick = () => copyText(btn.dataset.copyhex, btn); });
        };
        inps.forEach(el => { el.addEventListener('input', () => updateColorTool(el)); el.addEventListener('change', () => updateColorTool(el)); });
        island.querySelectorAll('button').forEach(btn => {
          if (/random|generate|shuffle/i.test(btn.textContent || '')) {
            btn.onclick = () => {
              const rnd = hslToHex(Math.floor(Math.random() * 360), 78, 55);
              if (inps[0] && (inps[0].type === 'text' || inps[0].type === 'color')) inps[0].value = rnd;
              updateColorTool(inps[0]);
            };
          }
        });
        updateColorTool(inps[0]);
        return;
      }

      if (path.includes('image-color-extractor')) {
        const fileInp = island.querySelector('input[type="file"]');
        if (fileInp) {
          fileInp.addEventListener('change', (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const img = new Image();
            img.onload = () => {
              const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
              const c = cv.getContext('2d'); c.drawImage(img, 0, 0, 64, 64);
              const d = c.getImageData(0, 0, 64, 64).data;
              const buckets = {};
              for (let i = 0; i < d.length; i += 16) {
                const qHex = rgbToHexStr(Math.round(d[i] / 32) * 32, Math.round(d[i + 1] / 32) * 32, Math.round(d[i + 2] / 32) * 32);
                buckets[qHex] = (buckets[qHex] || 0) + 1;
              }
              const top = Object.entries(buckets).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([hx]) => hx);
              renderIslandResults('Dominant Palette', top[0] || '#FBBB1F', top.slice(0, 4).map((hx, i) => [`Swatch ${i + 1}`, hx]),
                `<div class="grid grid-cols-4 sm:grid-cols-8 gap-2">${top.map(hx => `<button type="button" data-copyhex="${hx}" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-center"><span class="block h-10 rounded mb-1" style="background:${hx}"></span><span class="font-mono text-xs font-bold">${hx}</span></button>`).join('')}</div>`);
              island.querySelectorAll('[data-copyhex]').forEach(btn => { btn.onclick = () => copyText(btn.dataset.copyhex, btn); });
            };
            img.src = URL.createObjectURL(f);
          });
        }
        return;
      }
    }

    // ==========================================
    // G. STUDY & ACADEMIC SSR SUITE (8 missing tools)
    // ==========================================
    if ((cat === 'study' || path.includes('/study/')) && !document.getElementById('tool-interactive-area')) {
      const inps = Array.from(island.querySelectorAll('input, select, textarea:not([readonly])'));
      if (path.includes('annotated-bibliography') || path.includes('citation-generator') || path.includes('in-text-citation')) {
        const buildCite = () => {
          const vals = inps.map(i => (i.value || i.placeholder || '').trim());
          const style = (island.querySelector('select')?.value || getPressedText(0) || 'APA').toUpperCase();
          let out = '';
          if (path.includes('in-text-citation')) {
            const author = vals.find((v, idx) => inps[idx]?.type === 'text' && !/^\d{4}$/.test(v)) || 'Smith';
            const yr = vals.find(v => /^\d{4}$/.test(v)) || '2026';
            const pg = vals[vals.length - 1] && vals[vals.length - 1] !== yr ? vals[vals.length - 1] : '';
            out = style.includes('MLA') ? `(${author}${pg ? ' ' + pg : ''})` : `(${author}, ${yr}${pg ? ', p. ' + pg : ''})`;
          } else {
            const yr = vals.find(v => /^\d{4}$/.test(v)) || '2026';
            const textVals = inps.filter(i => i.tagName !== 'SELECT').map(i => (i.value || i.placeholder || '').trim());
            const author = textVals[0] || 'Author, A.';
            const title = textVals[1] || textVals[2] || 'Research Study Title';
            const pub = textVals[3] || 'Academic Press';
            const url = textVals.find(v => v.startsWith('http')) || '';
            const annot = island.querySelector('textarea')?.value || '';
            out = style.includes('MLA')
              ? `${author}. "${title}." ${pub}, ${yr}.${url ? ' ' + url : ''}`
              : `${author} (${yr}). ${title}. ${pub}.${url ? ' ' + url : ''}`;
            if (annot) out += `\n\nAnnotation: ${annot}`;
          }
          renderIslandResults(`Formatted Citation (${style})`, out, [], `<div class="flex justify-end"><button id="cite-copy" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Copy Citation</button></div>`);
          const cb = island.querySelector('#cite-copy');
          if (cb) cb.onclick = () => copyText(out, cb);
        };
        inps.forEach(el => { el.addEventListener('input', buildCite); el.addEventListener('change', buildCite); });
        wirePressedGroups(buildCite);
        buildCite();
        return;
      }

      if (path.includes('grade-converter')) {
        const calcG = () => {
          const pct = parseFloat(inps[0]?.value) || 88;
          const table = [[97,'A+',4.0],[93,'A',4.0],[90,'A-',3.7],[87,'B+',3.3],[83,'B',3.0],[80,'B-',2.7],[77,'C+',2.3],[73,'C',2.0],[70,'C-',1.7],[67,'D+',1.3],[60,'D',1.0],[0,'F',0.0]];
          const [, letter, gpa] = table.find(([min]) => pct >= min) || table[table.length - 1];
          renderIslandResults('Converted Grade', `${letter} (${gpa.toFixed(1)} GPA)`, [
            ['Percentage', `${pct}%`], ['Letter Grade', letter], ['4.0 Scale GPA', gpa.toFixed(2)], ['UK Honours', pct >= 70 ? 'First-Class (1st)' : (pct >= 60 ? 'Upper Second (2:1)' : 'Pass')]
          ]);
        };
        inps.forEach(i => i.addEventListener('input', calcG)); calcG();
        return;
      }

      if (path.includes('random-group-generator')) {
        const ta = island.querySelector('textarea');
        const gInp = island.querySelector('input[type="number"], input');
        const makeGroups = () => {
          const names = (ta?.value || 'Alice\nBob\nCharlie\nDiana\nEthan\nFiona').split(/[\r\n,]+/).map(s => s.trim()).filter(Boolean);
          const k = Math.max(1, Math.min(names.length || 1, parseInt(gInp?.value, 10) || 2));
          const groups = Array.from({ length: k }, () => []);
          names.forEach((n, idx) => groups[idx % k].push(n));
          renderIslandResults('Generated Teams', `${k} groups from ${names.length} members`,
            groups.map((g, idx) => [`Group ${idx + 1} (${g.length})`, g.join(', ') || '—']));
        };
        if (ta) ta.addEventListener('input', makeGroups);
        if (gInp) gInp.addEventListener('input', makeGroups);
        island.querySelectorAll('button').forEach(b => {
          if (/shuffle|generate|random/i.test(b.textContent || '') && ta) b.onclick = () => {
            const arr = ta.value.split(/[\r\n,]+/).map(s => s.trim()).filter(Boolean).sort(() => Math.random() - 0.5);
            ta.value = arr.join('\n'); makeGroups();
          };
        });
        makeGroups();
        return;
      }

      if (path.includes('reading-level-checker')) {
        const ta = island.querySelector('textarea');
        const countSyl = w => { w = w.toLowerCase().replace(/[^a-z]/g, ''); if (w.length <= 3) return 1; w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, ''); return Math.max(1, (w.match(/[aeiouy]{1,2}/g) || []).length); };
        const checkRL = () => {
          const txt = (ta?.value || '').trim();
          const words = txt ? txt.split(/\s+/).filter(Boolean) : [];
          const sents = Math.max(1, (txt.match(/[.!?]+/g) || []).length);
          const syls = words.reduce((s, w) => s + countSyl(w), 0);
          const wc = words.length || 1;
          const fkGrade = Math.max(0, 0.39 * (wc / sents) + 11.8 * (syls / wc) - 15.59);
          const fkEase = Math.max(0, Math.min(100, 206.835 - 1.015 * (wc / sents) - 84.6 * (syls / wc)));
          renderIslandResults('Flesch-Kincaid Grade Level', words.length ? `Grade ${fkGrade.toFixed(1)}` : 'Paste text above', [
            ['Reading Ease', words.length ? `${fkEase.toFixed(1)} / 100` : '—'],
            ['Words', String(words.length)], ['Sentences', String(words.length ? sents : 0)], ['Syllables', String(syls)]
          ]);
        };
        if (ta) ta.addEventListener('input', checkRL);
        checkRL();
        return;
      }

      if (path.includes('study-planner')) {
        const calcPlan = () => {
          const subj = inps[0]?.value || 'Organic Chemistry';
          const examD = new Date((inps[1]?.value || '2026-12-15') + 'T00:00:00');
          const prio = inps[2]?.value || 'High';
          const startD = new Date((inps[3]?.value || '2026-11-20') + 'T00:00:00');
          const sessPerDay = parseInt(inps[4]?.value, 10) || 2;
          const days = Math.max(1, Math.round((examD - startD) / 86400000));
          const totalSessions = days * sessPerDay;
          renderIslandResults(`Study Plan: ${subj}`, `${totalSessions} focus sessions over ${days} days`, [
            ['Priority', prio], ['Sessions / Day', `${sessPerDay} × 45 min`],
            ['Total Study Hours', `${(totalSessions * 0.75).toFixed(1)} hrs`], ['Spaced Review Days', `Day 1, 3, 7, ${Math.max(8, days - 2)}`]
          ]);
        };
        inps.forEach(el => { el.addEventListener('input', calcPlan); el.addEventListener('change', calcPlan); });
        calcPlan();
        return;
      }

      if (path.includes('study-timer')) {
        let timerId = null, remSec = (parseInt(inps[0]?.value, 10) || 25) * 60;
        const updTimer = () => {
          const foc = parseInt(inps[0]?.value, 10) || 25, sb = parseInt(inps[1]?.value, 10) || 5, lb = parseInt(inps[2]?.value, 10) || 15, rnd = parseInt(inps[3]?.value, 10) || 4;
          if (!timerId) remSec = foc * 60;
          const mm = String(Math.floor(remSec / 60)).padStart(2, '0'), ss = String(remSec % 60).padStart(2, '0');
          renderIslandResults('Pomodoro Focus Timer', `${mm}:${ss}`, [
            ['Focus Block', `${foc} min`], ['Short Break', `${sb} min`], ['Long Break', `${lb} min`], ['Full Cycle', `${foc * rnd + sb * (rnd - 1) + lb} min`]
          ]);
        };
        inps.forEach(i => i.addEventListener('input', updTimer));
        island.querySelectorAll('button').forEach(b => {
          const t = (b.textContent || '').toLowerCase();
          if (t.includes('start')) b.onclick = () => { if (timerId) { clearInterval(timerId); timerId = null; b.textContent = 'Start'; } else { b.textContent = 'Pause'; timerId = setInterval(() => { if (remSec > 0) remSec--; updTimer(); }, 1000); } };
          if (t.includes('reset')) b.onclick = () => { clearInterval(timerId); timerId = null; remSec = (parseInt(inps[0]?.value, 10) || 25) * 60; updTimer(); };
        });
        updTimer();
        return;
      }
    }

    // ==========================================
    // H. PRINTABLE SVG PAPER & PLANNER SUITE (/print/* — 15 SSR tools)
    // ==========================================
    if ((cat === 'print' || path.includes('/print/')) && !document.getElementById('tool-interactive-area')) {
      const grid = island.querySelector('.grid');
      const sidebar = grid?.children?.[0];
      const previewHost = grid?.children?.[1];
      if (sidebar && previewHost) {
        const renderPrintable = () => {
          const allText = Array.from(sidebar.querySelectorAll('input, select, textarea')).map(el => `${el.previousElementSibling?.textContent || ''}:${el.value}`);
          const pressed = Array.from(sidebar.querySelectorAll('button[aria-pressed="true"]')).map(b => b.textContent.trim());
          const isLandscape = pressed.some(p => /landscape/i.test(p)) || sidebar.querySelector('select')?.value === 'landscape';
          const isLetter = pressed.some(p => /letter/i.test(p));
          const W = isLandscape ? (isLetter ? 279 : 297) : (isLetter ? 216 : 210);
          const H = isLandscape ? (isLetter ? 216 : 210) : (isLetter ? 279 : 297);
          const numInps = Array.from(sidebar.querySelectorAll('input[type="number"]'));
          const txtInps = Array.from(sidebar.querySelectorAll('input[type="text"], input:not([type])'));
          const spacing = Math.max(2, Math.min(40, parseFloat(numInps[0]?.value) || 7));
          const strokeMap = { 'Light grey': '#cbd5e1', 'Grey': '#94a3b8', 'Blue': '#60a5fa', 'Dark': '#334155' };
          const stroke = Object.entries(strokeMap).find(([k]) => pressed.includes(k))?.[1] || '#94a3b8';
          const sw = pressed.includes('Bold') ? 0.45 : 0.22;
          let svgInner = '';

          if (path.includes('graph-paper') && !path.includes('isometric')) {
            const step = pressed.includes('inch') ? spacing * 6.35 : spacing;
            for (let x = 10; x <= W - 10; x += step) svgInner += `<line x1="${x.toFixed(1)}" y1="10" x2="${x.toFixed(1)}" y2="${H - 10}" stroke="${stroke}" stroke-width="${sw}"/>`;
            for (let y = 10; y <= H - 10; y += step) svgInner += `<line x1="10" y1="${y.toFixed(1)}" x2="${W - 10}" y2="${y.toFixed(1)}" stroke="${stroke}" stroke-width="${sw}"/>`;
          } else if (path.includes('isometric')) {
            const step = Math.max(4, spacing);
            for (let y = -H; y <= H * 2; y += step) {
              svgInner += `<line x1="10" y1="${y}" x2="${W - 10}" y2="${y + (W - 20) * 0.577}" stroke="${stroke}" stroke-width="${sw}"/>`;
              svgInner += `<line x1="10" y1="${y}" x2="${W - 10}" y2="${y - (W - 20) * 0.577}" stroke="${stroke}" stroke-width="${sw}"/>`;
            }
          } else if (path.includes('lined-paper') || path.includes('handwriting')) {
            const isDot = pressed.some(p => /dot/i.test(p));
            for (let y = 22; y <= H - 14; y += spacing) {
              if (isDot) {
                for (let x = 14; x <= W - 14; x += spacing) svgInner += `<circle cx="${x}" cy="${y}" r="0.45" fill="${stroke}"/>`;
              } else {
                svgInner += `<line x1="12" y1="${y}" x2="${W - 12}" y2="${y}" stroke="${stroke}" stroke-width="${sw}"/>`;
                if (path.includes('handwriting')) svgInner += `<line x1="12" y1="${(y - spacing / 2).toFixed(1)}" x2="${W - 12}" y2="${(y - spacing / 2).toFixed(1)}" stroke="${stroke}" stroke-dasharray="1.2,1.2" stroke-width="0.18"/>`;
              }
            }
            svgInner += `<line x1="30" y1="10" x2="30" y2="${H - 10}" stroke="#f87171" stroke-width="0.3"/>`;
          } else if (path.includes('music-staff')) {
            const staves = Math.max(2, Math.min(16, parseInt(numInps[0]?.value, 10) || 10));
            const gap = (H - 36) / staves;
            for (let s = 0; s < staves; s++) {
              const base = 20 + s * gap;
              for (let l = 0; l < 5; l++) svgInner += `<line x1="16" y1="${(base + l * 2.2).toFixed(1)}" x2="${W - 16}" y2="${(base + l * 2.2).toFixed(1)}" stroke="#1e293b" stroke-width="0.25"/>`;
            }
          } else if (path.includes('multiplication-chart')) {
            const n = Math.max(5, Math.min(20, parseInt(numInps[0]?.value, 10) || 12));
            const blank = pressed.some(p => /blank/i.test(p));
            const cw = (W - 24) / (n + 1), ch = Math.min(cw, (H - 36) / (n + 1));
            for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) {
              const x = 12 + c * cw, y = 22 + r * ch;
              const hdr = r === 0 || c === 0;
              const txt = r === 0 && c === 0 ? '×' : (r === 0 ? c : (c === 0 ? r : (blank ? '' : r * c)));
              svgInner += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" fill="${hdr ? '#f1f5f9' : '#ffffff'}" stroke="#94a3b8" stroke-width="0.25"/>`;
              svgInner += `<text x="${(x + cw / 2).toFixed(1)}" y="${(y + ch * 0.68).toFixed(1)}" font-size="${Math.min(4.2, ch * 0.45).toFixed(1)}" font-weight="${hdr ? '700' : '400'}" text-anchor="middle" fill="#0f172a">${txt}</text>`;
            }
          } else if (path.includes('printable-certificate')) {
            const title = txtInps[0]?.value || 'CERTIFICATE OF ACHIEVEMENT';
            const rec = txtInps[1]?.value || 'Jane Doe';
            const reason = txtInps[2]?.value || 'in recognition of outstanding effort and dedication';
            const dt = txtInps[3]?.value || '20 November 2026';
            const sig = txtInps[4]?.value || 'SIGNATURE';
            svgInner = `<rect x="12" y="12" width="${W - 24}" height="${H - 24}" fill="none" stroke="#1e3a8a" stroke-width="1.2"/><rect x="15" y="15" width="${W - 30}" height="${H - 30}" fill="none" stroke="#d97706" stroke-width="0.45"/>
              <text x="${W / 2}" y="52" font-size="9" font-weight="700" text-anchor="middle" fill="#0f172a">${escapeHtml(title)}</text>
              <text x="${W / 2}" y="74" font-size="3.8" text-anchor="middle" fill="#64748b">Proudly presented to</text>
              <text x="${W / 2}" y="104" font-size="13" font-weight="700" text-anchor="middle" fill="#1e3a8a">${escapeHtml(rec)}</text>
              <text x="${W / 2}" y="126" font-size="4.2" text-anchor="middle" fill="#334155">${escapeHtml(reason)}</text>
              <text x="${W * 0.28}" y="${H - 28}" font-size="3.5" text-anchor="middle" fill="#0f172a">${escapeHtml(dt)}</text>
              <text x="${W * 0.72}" y="${H - 22}" font-size="3" text-anchor="middle" fill="#64748b">${escapeHtml(sig)}</text>`;
          } else {
            // Planners, Calendars, Habit Tracker, Chore Chart, To-Do List, Flashcard PDF
            const heading = txtInps[0]?.value || (ctx.tool || 'Planner').replace(/-/g, ' ').toUpperCase();
            const rows = Math.max(5, Math.min(31, parseInt(numInps[0]?.value, 10) || 16));
            svgInner += `<text x="14" y="20" font-size="6.5" font-weight="700" fill="#0f172a">${escapeHtml(heading)}</text>`;
            const rowH = (H - 38) / rows;
            for (let r = 0; r < rows; r++) {
              const y = 28 + r * rowH;
              svgInner += `<rect x="14" y="${(y + 1).toFixed(1)}" width="3.5" height="3.5" fill="none" stroke="#64748b" stroke-width="0.3"/><line x1="21" y1="${(y + 4.5).toFixed(1)}" x2="${W - 14}" y2="${(y + 4.5).toFixed(1)}" stroke="#cbd5e1" stroke-width="0.25"/>`;
            }
          }

          const specSummary = `${isLetter ? 'US Letter' : 'A4'} ${isLandscape ? 'Landscape' : 'Portrait'} (${W}×${H} mm) · ${pressed.join(' · ') || 'Custom'} · ${allText.join(' ')}`.slice(0, 140);
          previewHost.innerHTML = `
            <div class="mb-2 flex items-center justify-between text-xs text-[var(--muted)] font-mono">
              <span id="print-spec-badge">${escapeHtml(specSummary)}</span>
            </div>
            <div class="mx-auto overflow-hidden rounded-xl border border-[var(--rule)] bg-white shadow-lg" style="max-width:${isLandscape ? '720px' : '520px'}">
              <svg id="hivly-printable-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" class="w-full h-auto block bg-white">${svgInner}</svg>
            </div>`;
        };

        sidebar.querySelectorAll('input, select, textarea').forEach(el => { el.addEventListener('input', renderPrintable); el.addEventListener('change', renderPrintable); });
        wirePressedGroups(renderPrintable);
        sidebar.querySelectorAll('button:not([aria-pressed])').forEach(btn => {
          const t = (btn.textContent || '').toLowerCase();
          if (t.includes('print') || t.includes('pdf')) btn.onclick = () => window.print();
          else if (t.includes('svg') || t.includes('download')) btn.onclick = () => {
            const svg = previewHost.querySelector('svg');
            if (svg) downloadFile(svg.outerHTML, `${ctx.tool || 'printable'}.svg`, 'image/svg+xml');
          };
        });
        renderPrintable();
        return;
      }
    }

    // ==========================================
    // I. FINANCE & HEALTH REMAINING SSR CALCULATORS + FILES SANITIZER/SUBTITLE
    // ==========================================
    if (cat === 'finance' || path.includes('/finance/')) {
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

    if ((cat === 'files' || path.includes('/files/')) && !document.getElementById('tool-interactive-area')) {
      const tas = island.querySelectorAll('textarea');
      if (path.includes('filename-sanitizer') && tas.length) {
        const inps = Array.from(island.querySelectorAll('input, select'));
        const sanitize = () => {
          const lines = (tas[0].value || '').split(/\r?\n/).filter(Boolean);
          const out = lines.map((name, idx) => {
            let s = name.trim().replace(/[<>:"/\\|?*\x00-\x1F]/g, '-');
            s = s.replace(/\s+/g, '-');
            if (island.querySelector('select')?.value === 'lower') s = s.toLowerCase();
            return s || `file-${idx + 1}`;
          });
          if (tas[1]) tas[1].value = out.join('\n');
          else renderIslandResults('Sanitized Filenames', out[0] || 'Ready', out.slice(0, 4).map((v, i) => [`File ${i + 1}`, v]));
        };
        tas[0].addEventListener('input', sanitize);
        inps.forEach(el => { el.addEventListener('input', sanitize); el.addEventListener('change', sanitize); });
        sanitize();
        return;
      }
      if (path.includes('subtitle-editor')) {
        const shiftInp = island.querySelector('input[type="number"], input:not([type="file"])');
        const ta = tas[0];
        const shiftTs = (ts, deltaSec) => {
          const m = ts.match(/(\d+):(\d+):(\d+)[,.](\d+)/);
          if (!m) return ts;
          const ms = Math.max(0, (+m[1] * 3600 + +m[2] * 60 + +m[3]) * 1000 + +m[4] + Math.round(deltaSec * 1000));
          const hh = String(Math.floor(ms / 3600000)).padStart(2, '0');
          const mm = String(Math.floor((ms % 3600000) / 60000)).padStart(2, '0');
          const ss = String(Math.floor((ms % 60000) / 1000)).padStart(2, '0');
          const mmm = String(ms % 1000).padStart(3, '0');
          return `${hh}:${mm}:${ss},${mmm}`;
        };
        const updSub = () => {
          const sec = parseFloat(shiftInp?.value) || 0;
          const raw = ta?.value || '1\n00:00:01,000 --> 00:00:04,000\nWelcome to Hivly.';
          const shifted = raw.replace(/\d{2}:\d{2}:\d{2}[,.]\d{3}/g, m => shiftTs(m, sec));
          renderIslandResults('Subtitle Time-Shift Preview', `Offset: ${sec >= 0 ? '+' : ''}${sec}s`, [], `<pre class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs overflow-x-auto">${escapeHtml(shifted.slice(0, 600))}</pre>`);
        };
        if (shiftInp) shiftInp.addEventListener('input', updSub);
        if (ta) ta.addEventListener('input', updSub);
        updSub();
        return;
      }
      if (path.includes('dummy-file-generator')) {
        const numInp = island.querySelector('input[type="number"], input');
        const sel = island.querySelector('select');
        const updDummy = () => {
          const sz = Math.max(1, parseFloat(numInp?.value) || 10);
          const u = (sel?.value || 'KB').toUpperCase();
          const bytes = sz * (u === 'GB' ? 1073741824 : (u === 'MB' ? 1048576 : 1024));
          renderIslandResults('Target Test File', `${sz} ${u} (${bytes.toLocaleString()} bytes)`, [
            ['Size (Bytes)', bytes.toLocaleString()], ['Transfer @ 100 Mbps', `${(bytes * 8 / 1e8).toFixed(2)} sec`]
          ]);
        };
        if (numInp) numInp.addEventListener('input', updDummy);
        if (sel) sel.addEventListener('change', updDummy);
        island.querySelectorAll('button').forEach(b => {
          if (/generate|download|create/i.test(b.textContent || '')) b.onclick = () => {
            const sz = Math.min(50 * 1048576, Math.max(1, (parseFloat(numInp?.value) || 10) * ((sel?.value || 'KB').toUpperCase() === 'MB' ? 1048576 : 1024)));
            downloadBlob(new Blob([new Uint8Array(sz)], { type: 'application/octet-stream' }), `dummy-${sz}B.bin`);
          };
        });
        updDummy();
        return;
      }
    }

    // ==========================================
    // J. AI SUITE EXTRAS (ai-glossary, context-window-planner)
    // ==========================================
    if ((cat === 'ai' || path.includes('/ai/')) && !document.getElementById('tool-interactive-area')) {
      if (path.includes('ai-glossary')) {
        const inp = island.querySelector('input');
        const items = Array.from(island.querySelectorAll('dl > div, .grid > div, article, li')).filter(el => el.textContent.trim().length > 15 && !el.querySelector('input'));
        if (inp) {
          const filter = () => {
            const q = inp.value.trim().toLowerCase();
            let count = 0;
            items.forEach(el => { const ok = !q || el.textContent.toLowerCase().includes(q); el.style.display = ok ? '' : 'none'; if (ok) count++; });
            renderIslandResults('Matching AI Terms', `${count} definition${count === 1 ? '' : 's'}`, []);
          };
          inp.addEventListener('input', filter); filter();
        }
        return;
      }
      if (path.includes('context-window-planner')) {
        const inps = Array.from(island.querySelectorAll('input, select, textarea'));
        const calcCtx = () => {
          const vals = inps.map(el => el.tagName === 'TEXTAREA' ? Math.ceil(el.value.length / 4) : (parseFloat(el.value) || 0));
          const limit = vals.find(v => v >= 4000) || 128000;
          const used = vals.filter(v => v !== limit).reduce((a, b) => a + b, 0) || 2400;
          const rem = Math.max(0, limit - used);
          renderIslandResults('Context Budget Remaining', `${rem.toLocaleString()} tokens (${((used / limit) * 100).toFixed(1)}% used)`, [
            ['Model Context Limit', `${limit.toLocaleString()} tok`], ['Allocated Input + Output', `${used.toLocaleString()} tok`]
          ]);
        };
        inps.forEach(el => { el.addEventListener('input', calcCtx); el.addEventListener('change', calcCtx); });
        calcCtx();
        return;
      }
    }
  }
'''

def main():
    src = CORE_JS.read_text(encoding="utf-8")

    # 1. Fix reverse-text & slugify-text default mode + output target in setupTextSuite
    old_case = """      const textareas = document.querySelectorAll('textarea');
      const inArea = document.getElementById('case-in') || textareas[0];
      const outArea = textareas.length > 1 ? textareas[1] : inArea;
      let currentMode = 'upper';"""
    new_case = """      const textareas = document.querySelectorAll('textarea');
      const inArea = document.getElementById('case-in') || textareas[0];
      const outInput = document.querySelector('input[readonly], output, code.block');
      const outArea = textareas.length > 1 ? textareas[1] : (outInput || inArea);
      let currentMode = ctx.path.includes('reverse-text') ? 'reverse' : (ctx.path.includes('slugify') ? 'kebab-case' : 'upper');"""
    assert old_case in src, "old_case not found"
    src = src.replace(old_case, new_case, 1)

    old_upd_case = """        if (outArea && outArea !== inArea) {
          outArea.value = res;"""
    new_upd_case = """        if (outArea && outArea !== inArea) {
          if ('value' in outArea) outArea.value = res; else outArea.textContent = res;"""
    assert old_upd_case in src, "old_upd_case not found"
    src = src.replace(old_upd_case, new_upd_case, 1)

    # 2. Fix setupAiSuite < 50 char dead zone so short inputs ALSO update AI/writing metrics live!
    old_ai_threshold = "if (words.length >= 8) {"
    if old_ai_threshold in src:
        src = src.replace(old_ai_threshold, "if (words.length >= 1) {", 1)
    old_ai_len = "if (txt.length < 50)"
    if old_ai_len in src:
        src = src.replace(old_ai_len, "if (txt.length < 1)", 1)

    # 3. Call setupPhase4BSuites(ctx) right after setupClientOnlyAndSuitesPhase4(ctx)
    call_marker = "    setupClientOnlyAndSuitesPhase4(ctx);"
    assert call_marker in src, "call_marker not found"
    src = src.replace(call_marker, call_marker + "\n    setupPhase4BSuites(ctx);", 1)

    # 4. Insert PHASE4B_JS right before setupMermaidEditor
    mermaid_marker = "  function setupMermaidEditor() {"
    assert mermaid_marker in src, "mermaid_marker not found"
    src = src.replace(mermaid_marker, PHASE4B_JS + "\n\n" + mermaid_marker, 1)

    CORE_JS.write_text(src, encoding="utf-8")
    print("Successfully spliced Phase 4B suites into dist/js/hivly-core-engine.js!")

if __name__ == "__main__":
    main()
