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

  function setupPlaySuite(ctx) {
    // Pages that load /js/hivly-play-engine.js already hydrate all 13 core /play/* tools cleanly;
    // avoid double-binding or clobbering their SSR UI (only drum-machine & meme-generator need play.js here).
    if (document.querySelector('script[src*="hivly-play-engine"]') && !ctx.path.includes('drum-machine') && !ctx.path.includes('meme-generator')) {
      return;
    }

    // B. Password Generator
    if (ctx.path.includes('password-generator')) {
      const island = document.querySelector('astro-island') || document;
      const slider = island.querySelector('input[type="range"]');
      const lenDisplay = island.querySelector('label span.font-bold');
      const checkboxes = island.querySelectorAll('input[type="checkbox"]');
      const genBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Generate'));

      let outCard = island.querySelector('#pw-card-container');
      if (!outCard) {
        outCard = document.createElement('div');
        outCard.id = 'pw-card-container';
        outCard.className = 'p-5 sm:p-6 space-y-4';
        outCard.innerHTML = `
          <div class="flex items-center justify-between gap-3 p-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] shadow-inner">
            <div id="pw-output-text" class="font-mono text-lg sm:text-2xl font-bold tracking-wider text-[var(--ink)] break-all select-all select-text"></div>
            <button id="pw-copy-action-btn" type="button" class="shrink-0 px-4 py-2 text-sm font-semibold rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90">Copy</button>
          </div>
          <div class="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>Strength: <strong id="pw-strength-text" class="text-emerald-600 font-bold">Very Strong</strong></span>
            <span id="pw-bits-text">96 bits entropy</span>
          </div>
          <div class="w-full bg-[var(--rule)] h-2 rounded-full overflow-hidden">
            <div id="pw-strength-meter-bar" class="bg-emerald-500 h-full rounded-full transition-all duration-300" style="width: 100%"></div>
          </div>
        `;
        const innerContainer = island.querySelector('.overflow-hidden.rounded-2xl') || island;
        innerContainer.appendChild(outCard);
      }

      function generatePassword() {
        const len = slider ? parseInt(slider.value, 10) : 16;
        if (lenDisplay) lenDisplay.textContent = len.toString();

        const lower = 'abcdefghijklmnopqrstuvwxyz';
        const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        const numbers = '0123456789';
        const symbols = '!@#$%^&*()_+-=[]{}|;:,.<>?';
        const lookalikes = /[l1IO0]/g;

        const useLower = checkboxes[0] ? checkboxes[0].checked : true;
        const useUpper = checkboxes[1] ? checkboxes[1].checked : true;
        const useNum = checkboxes[2] ? checkboxes[2].checked : true;
        const useSym = checkboxes[3] ? checkboxes[3].checked : true;
        const excludeLookalikes = checkboxes[4] ? checkboxes[4].checked : false;

        let charset = '';
        if (useLower) charset += lower;
        if (useUpper) charset += upper;
        if (useNum) charset += numbers;
        if (useSym) charset += symbols;
        if (excludeLookalikes) charset = charset.replace(lookalikes, '');
        if (!charset) charset = lower + numbers;

        const arr = new Uint32Array(len);
        crypto.getRandomValues(arr);
        let password = '';
        for (let i = 0; i < len; i++) {
          password += charset[arr[i] % charset.length];
        }

        const outText = island.querySelector('#pw-output-text');
        const copyBtn = island.querySelector('#pw-copy-action-btn');
        const strengthText = island.querySelector('#pw-strength-text');
        const bitsText = island.querySelector('#pw-bits-text');
        const bar = island.querySelector('#pw-strength-meter-bar');

        if (outText) outText.textContent = password;
        if (copyBtn) {
          copyBtn.onclick = () => copyText(password, copyBtn);
        }

        // Entropy
        const poolSize = charset.length;
        const entropy = Math.round(len * Math.log2(poolSize));
        if (bitsText) bitsText.textContent = `${entropy} bits entropy`;

        if (strengthText && bar) {
          bar.className = 'h-full rounded-full transition-all duration-300';
          if (entropy < 40) {
            strengthText.textContent = 'Weak';
            strengthText.style.color = '#ef4444';
            bar.style.backgroundColor = '#ef4444';
            bar.style.width = '25%';
          } else if (entropy < 65) {
            strengthText.textContent = 'Moderate';
            strengthText.style.color = '#f59e0b';
            bar.style.backgroundColor = '#f59e0b';
            bar.style.width = '55%';
          } else if (entropy < 85) {
            strengthText.textContent = 'Strong';
            strengthText.style.color = '#10b981';
            bar.style.backgroundColor = '#10b981';
            bar.style.width = '80%';
          } else {
            strengthText.textContent = 'Very Strong';
            strengthText.style.color = '#059669';
            bar.style.backgroundColor = '#059669';
            bar.style.width = '100%';
          }
        }
      }

      if (slider) slider.addEventListener('input', generatePassword);
      checkboxes.forEach(c => c.addEventListener('change', generatePassword));
      if (genBtn) genBtn.addEventListener('click', generatePassword);
      generatePassword();
      return;
    }

    const isPlay = ctx.category === 'play' || ctx.path.includes('/play/') || ctx.host.startsWith('play.');
    if (!isPlay) return;

    const island = document.querySelector('astro-island') || document;

    // Coin Flip
    if (ctx.path.includes('coin-flip')) {
      const flipBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Flip'));
      const coinEl = island.querySelector('.h-32.w-32.rounded-full, [aria-label*="Coin"]');
      const coinSpan = coinEl ? coinEl.querySelector('span') : null;
      const statusP = island.querySelector('p.text-center');

      let headsCount = 0;
      let tailsCount = 0;
      let isFlipping = false;

      function flipCoin() {
        if (isFlipping) return;
        isFlipping = true;
        const isHeads = Math.random() < 0.5;

        if (coinEl) {
          coinEl.style.transition = 'transform 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
          coinEl.style.transform = 'rotateY(1800deg) scale(1.15)';
          setTimeout(() => {
            coinEl.style.transform = 'rotateY(0deg) scale(1)';
            if (coinSpan) coinSpan.textContent = isHeads ? 'H' : 'T';
            if (statusP) statusP.textContent = isHeads ? 'Heads!' : 'Tails!';
            coinEl.className = isHeads ? 'mx-auto flex h-32 w-32 items-center justify-center rounded-full border-4 shadow-xl border-amber-500 bg-amber-400 text-amber-950 font-bold transition-all' : 'mx-auto flex h-32 w-32 items-center justify-center rounded-full border-4 shadow-xl border-zinc-400 bg-zinc-200 text-zinc-900 font-bold transition-all';
            isFlipping = false;
          }, 600);
        }
      }

      if (flipBtn) flipBtn.onclick = flipCoin;
      return;
    }

    // Dice Roller
    if (ctx.path.includes('dice-roller')) {
      const rollBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Roll'));
      const dieTypeBtns = Array.from(island.querySelectorAll('button')).filter(b => /^d\d+$/.test((b.textContent || '').trim()));
      const countInput = island.querySelector('input[type="number"]');
      const area = island.querySelector('.grid.min-h-\\[14rem\\], .min-h-\\[200px\\], .relative.p-6, .p-5, .p-6');
      const sumBadge = island.querySelector('.text-3xl.font-extrabold, .text-4xl.font-bold, .tabular-nums.font-bold');

      let sides = 6;
      dieTypeBtns.forEach(btn => {
        btn.onclick = () => {
          dieTypeBtns.forEach(b => b.classList.remove('bg-[var(--accent)]', 'text-[var(--accent-ink)]'));
          btn.classList.add('bg-[var(--accent)]', 'text-[var(--accent-ink)]');
          sides = parseInt(btn.textContent.trim().replace('d', ''), 10) || 6;
          rollDice();
        };
      });

      function rollDice() {
        const count = countInput ? Math.max(1, Math.min(10, parseInt(countInput.value, 10) || 1)) : 1;
        const results = [];
        let sum = 0;
        for (let i = 0; i < count; i++) {
          const val = Math.floor(Math.random() * sides) + 1;
          results.push(val);
          sum += val;
        }

        if (sumBadge) sumBadge.textContent = sum.toString();

        let container = island.querySelector('#dice-results-box');
        if (!container && area) {
          container = document.createElement('div');
          container.id = 'dice-results-box';
          container.className = 'flex flex-wrap items-center justify-center gap-3 py-6';
          area.appendChild(container);
        }

        if (container) {
          container.innerHTML = results.map(r => `
            <div class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 border-[var(--rule)] bg-[var(--card)] shadow-lg flex items-center justify-center font-extrabold text-2xl sm:text-3xl text-[var(--ink)] transform hover:scale-105 transition-transform animate-bounce select-none">
              ${r}
            </div>
          `).join('');
        }
      }

      if (rollBtn) rollBtn.onclick = rollDice;
      return;
    }

    // Magic 8-Ball
    if (ctx.path.includes('magic-8-ball')) {
      const askBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Ask'));
      const input = island.querySelector('input');
      const ball = island.querySelector('.rounded-full.bg-black, [class*="rounded-full"][class*="black"], .rounded-full.bg-zinc-900, [class*="ball"]');
      const answerP = island.querySelector('.text-center.font-bold, p.font-semibold, p.text-indigo-400');

      const answers = [
        "It is certain.", "It is decidedly so.", "Without a doubt.", "Yes definitely.",
        "You may rely on it.", "As I see it, yes.", "Most likely.", "Outlook good.",
        "Yes.", "Signs point to yes.", "Reply hazy, try again.", "Ask again later.",
        "Better not tell you now.", "Cannot predict now.", "Concentrate and ask again.",
        "Don't count on it.", "My reply is no.", "My sources say no.", "Outlook not so good.", "Very doubtful."
      ];

      function shakeBall() {
        const question = (input ? input.value : '').trim();
        const randAns = answers[Math.floor(Math.random() * answers.length)];

        if (ball) {
          ball.style.animation = 'ball-shake 0.6s ease-in-out';
          setTimeout(() => {
            ball.style.animation = 'none';
            if (answerP) answerP.textContent = randAns;
          }, 600);
        } else if (answerP) {
          answerP.textContent = randAns;
        }
      }

      if (askBtn) askBtn.onclick = shakeBall;
      if (input) {
        input.onkeydown = (e) => {
          if (e.key === 'Enter') shakeBall();
        };
      }
      return;
    }

    // Random Number Generator
    if (ctx.path.includes('random-number-generator')) {
      const genBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Generate'));
      const inputs = island.querySelectorAll('input');
      const minInp = inputs[0];
      const maxInp = inputs[1];
      const countInp = inputs[2];
      const uniqueCheck = island.querySelector('input[type="checkbox"]');
      const resultsContainer = island.querySelector('.min-h-\\[100px\\], .p-4.rounded-xl, .flex-wrap.gap-2') || island;

      function genNumbers() {
        const min = minInp ? parseInt(minInp.value, 10) || 1 : 1;
        const max = maxInp ? parseInt(maxInp.value, 10) || 100 : 100;
        const count = countInp ? Math.max(1, Math.min(100, parseInt(countInp.value, 10) || 1)) : 1;
        const unique = uniqueCheck ? uniqueCheck.checked : false;

        const nums = [];
        if (unique && count <= (max - min + 1)) {
          const set = new Set();
          while (set.size < count) {
            set.add(Math.floor(Math.random() * (max - min + 1)) + min);
          }
          nums.push(...Array.from(set));
        } else {
          for (let i = 0; i < count; i++) {
            nums.push(Math.floor(Math.random() * (max - min + 1)) + min);
          }
        }

        let out = island.querySelector('#rng-output-box');
        if (!out) {
          out = document.createElement('div');
          out.id = 'rng-output-box';
          out.className = 'p-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] mt-4';
          resultsContainer.appendChild(out);
        }

        out.innerHTML = `
          <div class="flex items-center justify-between mb-3">
            <span class="text-xs uppercase font-semibold text-[var(--muted)]">Generated Numbers (${nums.length})</span>
            <button id="rng-copy-btn" class="px-3 py-1 text-xs font-semibold rounded bg-[var(--accent)] text-[var(--accent-ink)]">Copy</button>
          </div>
          <div class="flex flex-wrap gap-2">
            ${nums.map(n => `<span class="px-3 py-1.5 rounded-lg font-mono text-lg font-bold border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] tabular-nums">${n}</span>`).join('')}
          </div>
        `;
        const cp = out.querySelector('#rng-copy-btn');
        if (cp) cp.onclick = () => copyText(nums.join(', '), cp);
      }

      if (genBtn) genBtn.onclick = genNumbers;
      return;
    }

    // Random Name Picker
    if (ctx.path.includes('random-name-picker')) {
      const drawBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Draw') || (b.textContent || '').includes('Pick'));
      const clearBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Clear'));
      const textarea = island.querySelector('textarea');
      const winnerDisplay = island.querySelector('.text-2xl.font-bold, .text-3xl.font-bold, .text-4xl.font-extrabold') || island;

      function pickName() {
        const text = (textarea ? textarea.value : '').trim();
        const names = text.split('\n').map(n => n.trim()).filter(Boolean);
        if (!names.length) return;

        let box = island.querySelector('#rnp-winner-box');
        if (!box) {
          box = document.createElement('div');
          box.id = 'rnp-winner-box';
          box.className = 'p-6 rounded-2xl border-2 border-[var(--accent)] bg-[var(--tint-teal)] text-center my-4 shadow-lg animate-pulse';
          textarea.parentElement.appendChild(box);
        }

        let step = 0;
        const totalSteps = 15;
        const interval = setInterval(() => {
          step++;
          const temp = names[Math.floor(Math.random() * names.length)];
          box.innerHTML = `
            <span class="text-xs font-semibold uppercase tracking-wider text-[var(--accent-deep)]">Selecting Winner...</span>
            <div class="text-3xl font-extrabold text-[var(--ink)] mt-2">${temp}</div>
          `;
          if (step >= totalSteps) {
            clearInterval(interval);
            const winner = names[Math.floor(Math.random() * names.length)];
            box.className = 'p-6 rounded-2xl border-2 border-emerald-500 bg-emerald-500/10 text-center my-4 shadow-xl';
            box.innerHTML = `
              <span class="text-xs font-semibold uppercase tracking-wider text-emerald-600">🎉 Winner!</span>
              <div class="text-4xl font-extrabold text-emerald-600 mt-2">${winner}</div>
            `;
          }
        }, 80);
      }

      if (drawBtn) drawBtn.onclick = pickName;
      if (clearBtn && textarea) clearBtn.onclick = () => { textarea.value = ''; };
      return;
    }

    // Random List Shuffler
    if (ctx.path.includes('random-list-shuffler')) {
      const shuffleBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Shuffle'));
      const textarea = island.querySelector('textarea');

      function shuffleList() {
        if (!textarea) return;
        const items = textarea.value.split('\n').filter(Boolean);
        for (let i = items.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [items[i], items[j]] = [items[j], items[i]];
        }
        textarea.value = items.join('\n');
      }

      if (shuffleBtn) shuffleBtn.onclick = shuffleList;
      return;
    }

    // Random Team Generator
    if (ctx.path.includes('random-team-generator')) {
      const genBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Generate'));
      const textarea = island.querySelector('textarea');
      const countInp = island.querySelector('input[type="number"]');
      const resultArea = island.querySelector('.grid.gap-4, .space-y-4') || island;

      function generateTeams() {
        const text = (textarea ? textarea.value : '').trim();
        const names = text.split('\n').map(n => n.trim()).filter(Boolean);
        if (!names.length) return;

        // Shuffle
        for (let i = names.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [names[i], names[j]] = [names[j], names[i]];
        }

        const numTeams = Math.max(2, Math.min(10, countInp ? parseInt(countInp.value, 10) || 2 : 2));
        const teams = Array.from({ length: numTeams }, () => []);
        names.forEach((name, i) => {
          teams[i % numTeams].push(name);
        });

        let out = island.querySelector('#teams-output-box');
        if (!out) {
          out = document.createElement('div');
          out.id = 'teams-output-box';
          out.className = 'grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6';
          textarea.parentElement.appendChild(out);
        }

        out.innerHTML = teams.map((team, idx) => `
          <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] shadow-sm">
            <h4 class="font-bold text-sm text-[var(--accent-deep)] uppercase tracking-wider mb-2">Team ${idx + 1} (${team.length})</h4>
            <ul class="space-y-1 text-sm text-[var(--ink)]">
              ${team.map(m => `<li class="px-2 py-1 rounded bg-[var(--bg)] border border-[var(--rule)]">${m}</li>`).join('')}
            </ul>
          </div>
        `).join('');
      }

      if (genBtn) genBtn.onclick = generateTeams;
      return;
    }

    // Yes or No Decision Maker
    if (ctx.path.includes('yes-or-no')) {
      const askBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Ask') || (b.textContent || '').includes('Decide'));
      const maybeCb = island.querySelector('input[type="checkbox"]');
      const randByte = () => {
        if (window.crypto && window.crypto.getRandomValues) {
          const buf = new Uint32Array(1);
          window.crypto.getRandomValues(buf);
          return buf[0] / 4294967296;
        }
        return Math.random();
      };

      function decide() {
        const includeMaybe = !!(maybeCb && maybeCb.checked);
        const r = randByte();
        const choice = includeMaybe
          ? (r < 1 / 3 ? 'YES' : r < 2 / 3 ? 'NO' : 'MAYBE')
          : (r < 0.5 ? 'YES' : 'NO');

        let box = island.querySelector('#yes-no-result-box');
        if (!box) {
          box = document.createElement('div');
          box.id = 'yes-no-result-box';
          if (askBtn && askBtn.parentElement) askBtn.parentElement.appendChild(box);
          else island.appendChild(box);
        }

        const styles = {
          YES: { border: '#10b981', bg: 'rgba(16, 185, 129, 0.12)', text: 'text-emerald-500' },
          NO: { border: '#ef4444', bg: 'rgba(239, 68, 68, 0.12)', text: 'text-rose-500' },
          MAYBE: { border: '#f59e0b', bg: 'rgba(245, 158, 11, 0.12)', text: 'text-amber-400' }
        }[choice];

        box.className = 'p-10 rounded-2xl border-4 text-center my-6 shadow-xl transition-all w-full max-w-sm';
        box.style.borderColor = styles.border;
        box.style.backgroundColor = styles.bg;
        box.innerHTML = `
          <span class="text-xs font-semibold uppercase tracking-wider ${styles.text}">The Oracle Has Decided</span>
          <div class="text-6xl sm:text-7xl font-extrabold ${styles.text} mt-2 select-none">${choice}</div>
        `;
      }

      if (askBtn) askBtn.onclick = decide;
      return;
    }

    // Drum Machine
    if (ctx.path.includes('drum-machine')) {
      const allBtns = Array.from(island.querySelectorAll('button'));
      const playBtn = allBtns.find(b => (b.textContent || '').includes('Play') || (b.textContent || '').includes('▶'));
      const clearBtn = allBtns.find(b => (b.textContent || '').trim() === 'Clear');
      const basicBtn = allBtns.find(b => (b.textContent || '').includes('Basic Beat'));
      const houseBtn = allBtns.find(b => (b.textContent || '').includes('House'));
      const bpmRange = island.querySelector('input[type="range"]');
      const bpmLabel = island.querySelector('span.tabular-nums');
      const stepBtns = Array.from(island.querySelectorAll('button[aria-pressed]'));

      let isPlaying = false;
      let currentStep = -1;
      let timer = null;
      let bpm = bpmRange ? (parseInt(bpmRange.value, 10) || 100) : 100;
      let actx = null;
      const trackTypes = ['kick', 'snare', 'closedhat', 'openhat', 'clap'];

      function getAudioCtx() {
        if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
        if (actx.state === 'suspended') actx.resume();
        return actx;
      }

      function playDrumSound(type) {
        try {
          const ctxA = getAudioCtx();
          const now = ctxA.currentTime;
          if (type === 'kick') {
            const osc = ctxA.createOscillator();
            const gain = ctxA.createGain();
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.exponentialRampToValueAtTime(35, now + 0.18);
            gain.gain.setValueAtTime(0.9, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
            osc.connect(gain);
            gain.connect(ctxA.destination);
            osc.start(now);
            osc.stop(now + 0.28);
          } else if (type === 'snare') {
            const node = ctxA.createBufferSource();
            const buffer = ctxA.createBuffer(1, Math.floor(ctxA.sampleRate * 0.14), ctxA.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < buffer.length; i++) data[i] = Math.random() * 2 - 1;
            node.buffer = buffer;
            const filter = ctxA.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.value = 1000;
            const gain = ctxA.createGain();
            gain.gain.setValueAtTime(0.6, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);
            node.connect(filter);
            filter.connect(gain);
            gain.connect(ctxA.destination);
            node.start(now);
          } else if (type === 'closedhat' || type === 'openhat') {
            const dur = type === 'openhat' ? 0.24 : 0.05;
            const node = ctxA.createBufferSource();
            const buffer = ctxA.createBuffer(1, Math.floor(ctxA.sampleRate * dur), ctxA.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < buffer.length; i++) data[i] = Math.random() * 2 - 1;
            node.buffer = buffer;
            const filter = ctxA.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.value = 7000;
            const gain = ctxA.createGain();
            gain.gain.setValueAtTime(0.35, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
            node.connect(filter);
            filter.connect(gain);
            gain.connect(ctxA.destination);
            node.start(now);
          } else if (type === 'clap') {
            const node = ctxA.createBufferSource();
            const buffer = ctxA.createBuffer(1, Math.floor(ctxA.sampleRate * 0.15), ctxA.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < buffer.length; i++) data[i] = Math.random() * 2 - 1;
            node.buffer = buffer;
            const filter = ctxA.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.value = 1800;
            const gain = ctxA.createGain();
            gain.gain.setValueAtTime(0.7, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
            node.connect(filter);
            filter.connect(gain);
            gain.connect(ctxA.destination);
            node.start(now);
          }
        } catch (_) {}
      }

      function setStepActive(btn, active) {
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        if (active) {
          btn.classList.add('bg-[var(--accent)]', 'border-[var(--accent)]');
          btn.classList.remove('bg-[var(--card)]', 'border-[var(--rule)]');
        } else {
          btn.classList.remove('bg-[var(--accent)]', 'border-[var(--accent)]');
          btn.classList.add('bg-[var(--card)]', 'border-[var(--rule)]');
        }
      }

      function isStepActive(btn) {
        return btn.getAttribute('aria-pressed') === 'true';
      }

      function updatePlayhead(step) {
        stepBtns.forEach((b, idx) => {
          if (step >= 0 && (idx % 16) === step) {
            b.classList.add('ring-2', 'ring-[var(--accent-deep)]');
          } else {
            b.classList.remove('ring-2', 'ring-[var(--accent-deep)]');
          }
        });
      }

      function loadPattern(pattern) {
        stepBtns.forEach((btn, i) => {
          const r = Math.floor(i / 16);
          const c = i % 16;
          setStepActive(btn, !!(pattern[r] && pattern[r].includes(c)));
        });
      }

      function startLoop() {
        clearInterval(timer);
        const stepDuration = (60 / bpm / 4) * 1000;
        timer = setInterval(() => {
          currentStep = (currentStep + 1) % 16;
          updatePlayhead(currentStep);
          for (let r = 0; r < 5; r++) {
            const b = stepBtns[r * 16 + currentStep];
            if (b && isStepActive(b)) playDrumSound(trackTypes[r]);
          }
        }, stepDuration);
      }

      stepBtns.forEach((btn, i) => {
        btn.onclick = () => {
          const next = !isStepActive(btn);
          setStepActive(btn, next);
          if (next) playDrumSound(trackTypes[Math.floor(i / 16)] || 'kick');
        };
      });

      if (bpmRange) {
        bpmRange.oninput = () => {
          bpm = parseInt(bpmRange.value, 10) || 100;
          if (bpmLabel) bpmLabel.textContent = String(bpm);
          if (isPlaying) startLoop();
        };
      }

      if (playBtn) {
        playBtn.onclick = () => {
          getAudioCtx();
          isPlaying = !isPlaying;
          playBtn.textContent = isPlaying ? '⏹ Stop' : '▶ Play';
          if (isPlaying) {
            currentStep = -1;
            startLoop();
          } else {
            clearInterval(timer);
            updatePlayhead(-1);
          }
        };
      }

      if (clearBtn) {
        clearBtn.onclick = () => {
          stepBtns.forEach(b => setStepActive(b, false));
          updatePlayhead(-1);
        };
      }

      if (basicBtn) {
        basicBtn.onclick = () => loadPattern([
          [0, 8],
          [4, 12],
          [0, 2, 4, 6, 8, 10, 12, 14],
          [],
          [4, 12]
        ]);
      }

      if (houseBtn) {
        houseBtn.onclick = () => loadPattern([
          [0, 4, 8, 12],
          [4, 12],
          [2, 6, 10, 14],
          [2, 10],
          [4, 12]
        ]);
      }

      // Load Basic Beat by default so pressing Play immediately plays a beat
      loadPattern([
        [0, 8],
        [4, 12],
        [0, 2, 4, 6, 8, 10, 12, 14],
        [],
        [4, 12]
      ]);
      return;
    }

    // Bingo Card Generator
    if (ctx.path.includes('bingo-card-generator')) {
      const genBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Generate'));
      const printBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Print'));
      const area = island.querySelector('.grid.grid-cols-5, .bingo-print, [class*="bingo"]') || island;

      function generateBingo() {
        // Col 0 (B): 1-15, Col 1 (I): 16-30, Col 2 (N): 31-45, Col 3 (G): 46-60, Col 4 (O): 61-75
        const cols = [
          Array.from({ length: 15 }, (_, i) => i + 1).sort(() => Math.random() - 0.5).slice(0, 5),
          Array.from({ length: 15 }, (_, i) => i + 16).sort(() => Math.random() - 0.5).slice(0, 5),
          Array.from({ length: 15 }, (_, i) => i + 31).sort(() => Math.random() - 0.5).slice(0, 5),
          Array.from({ length: 15 }, (_, i) => i + 46).sort(() => Math.random() - 0.5).slice(0, 5),
          Array.from({ length: 15 }, (_, i) => i + 61).sort(() => Math.random() - 0.5).slice(0, 5)
        ];
        cols[2][2] = 'FREE';

        let box = island.querySelector('#bingo-card-display');
        if (!box) {
          box = document.createElement('div');
          box.id = 'bingo-card-display';
          box.className = 'max-w-md mx-auto p-4 rounded-2xl border-4 border-[var(--rule)] bg-[var(--card)] shadow-lg my-6';
          genBtn.parentElement.appendChild(box);
        }

        const headers = ['B', 'I', 'N', 'G', 'O'];
        box.innerHTML = `
          <div class="grid grid-cols-5 gap-2 text-center font-extrabold text-xl text-[var(--accent-deep)] mb-2">
            ${headers.map(h => `<div class="p-2 rounded-lg bg-[var(--tint-teal)]">${h}</div>`).join('')}
          </div>
          <div class="grid grid-cols-5 gap-2">
            ${Array.from({ length: 25 }, (_, idx) => {
              const r = Math.floor(idx / 5);
              const c = idx % 5;
              const val = cols[c][r];
              const isFree = val === 'FREE';
              return `
                <button type="button" class="aspect-square flex items-center justify-center font-extrabold text-base sm:text-lg rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--accent)] transition-all cursor-pointer ${isFree ? 'bg-amber-400/20 text-amber-600 border-amber-400 font-bold text-xs' : ''}">
                  ${val}
                </button>
              `;
            }).join('')}
          </div>
        `;

        const cells = box.querySelectorAll('button');
        cells.forEach(c => {
          c.onclick = () => {
            c.classList.toggle('bg-emerald-500');
            c.classList.toggle('text-white');
          };
        });
      }

      if (genBtn) genBtn.onclick = generateBingo;
      if (printBtn) printBtn.onclick = () => window.print();
      generateBingo();
      return;
    }


    // A. Typing Speed Test
    if (ctx.path.includes('typing-speed-test')) {
      const island = document.querySelector('astro-island');
      if (!island) return;

      const durationBtns = Array.from(island.querySelectorAll('button')).filter(b => /^\d+s$/.test((b.textContent || '').trim()));
      const restartBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Restart');
      const input = island.querySelector('input');
      const passageContainer = island.querySelector('[role="textbox"]') || island.querySelector('.cursor-text');
      const passageP = passageContainer ? passageContainer.querySelector('p') : island.querySelector('p');

      if (!input || !passageP) return;

      let testDuration = 30;
      let timer = null;
      let timeLeft = testDuration;
      let isRunning = false;

      const charSpans = Array.from(passageP.querySelectorAll('span.relative.inline-block > span, span.w-3'));
      const targetText = charSpans.map(s => s.textContent || '').join('');

      let caret = passageP.querySelector('.pointer-events-none.absolute');
      if (!caret) {
        caret = document.createElement('span');
        caret.className = 'pointer-events-none absolute bottom-0 top-0 w-0.5 rounded-full bg-[var(--accent)]';
        caret.style.cssText = 'animation: caret-blink 1s step-end infinite; left: 0;';
        passageP.style.position = 'relative';
        passageP.appendChild(caret);
      }

      let timerBadge = island.querySelector('#typing-timer-display');
      if (!timerBadge) {
        timerBadge = document.createElement('div');
        timerBadge.id = 'typing-timer-display';
        timerBadge.className = 'tnum px-3 py-1 rounded-lg bg-[var(--card)] border border-[var(--rule)] text-sm font-bold text-[var(--accent-deep)]';
        timerBadge.textContent = `${testDuration}s`;
        const topBar = island.querySelector('.border-b');
        if (topBar) topBar.appendChild(timerBadge);
      }

      function updateCaret(idx) {
        if (idx < charSpans.length && charSpans[idx]) {
          const span = charSpans[idx];
          const spanRect = span.getBoundingClientRect();
          const pRect = passageP.getBoundingClientRect();
          caret.style.left = (spanRect.left - pRect.left) + 'px';
          caret.style.top = (spanRect.top - pRect.top) + 'px';
          caret.style.height = spanRect.height + 'px';
          span.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
      }

      function resetTest() {
        if (timer) clearInterval(timer);
        timer = null;
        isRunning = false;
        timeLeft = testDuration;
        timerBadge.textContent = `${testDuration}s`;
        input.value = '';
        input.disabled = false;
        input.focus();

        charSpans.forEach(s => {
          s.className = 'text-[var(--muted)]';
        });
        updateCaret(0);

        const resBox = island.querySelector('#typing-results-modal');
        if (resBox) resBox.remove();
      }

      durationBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          testDuration = parseInt(btn.textContent, 10) || 30;
          durationBtns.forEach(b => {
            b.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
            b.setAttribute('aria-pressed', 'false');
          });
          btn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
          btn.setAttribute('aria-pressed', 'true');
          resetTest();
        });
      });

      if (restartBtn) restartBtn.addEventListener('click', resetTest);
      if (passageContainer) passageContainer.addEventListener('click', () => input.focus());

      input.addEventListener('input', () => {
        const val = input.value;
        if (!isRunning && val.length > 0) {
          isRunning = true;
          timer = setInterval(() => {
            timeLeft--;
            timerBadge.textContent = `${timeLeft}s`;
            if (timeLeft <= 0) {
              finishTest();
            }
          }, 1000);
        }

        charSpans.forEach((span, i) => {
          if (i < val.length) {
            if (val[i] === targetText[i]) {
              span.className = 'text-emerald-500 font-bold dark:text-emerald-400';
            } else {
              span.className = 'text-red-500 underline font-bold bg-red-50 dark:bg-red-950/40';
            }
          } else {
            span.className = 'text-[var(--muted)]';
          }
        });

        updateCaret(val.length);

        if (val.length >= targetText.length) {
          finishTest();
        }
      });

      function finishTest() {
        if (timer) clearInterval(timer);
        timer = null;
        isRunning = false;
        input.disabled = true;

        const val = input.value;
        let correct = 0;
        let errors = 0;
        for (let i = 0; i < val.length; i++) {
          if (val[i] === targetText[i]) correct++;
          else errors++;
        }

        const elapsedSec = Math.max(1, testDuration - timeLeft);
        const wpm = Math.round((correct / 5) / (elapsedSec / 60));
        const accuracy = Math.round((correct / Math.max(1, val.length)) * 100);

        let resBox = island.querySelector('#typing-results-modal');
        if (!resBox) {
          resBox = document.createElement('div');
          resBox.id = 'typing-results-modal';
          resBox.className = 'mt-6 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 text-center shadow-lg';
          passageContainer.appendChild(resBox);
        }

        resBox.innerHTML = `
          <div class="grid grid-cols-3 gap-4 mb-4">
            <div class="p-3 rounded-xl bg-[var(--bg)] border border-[var(--rule)]">
              <p class="text-xs font-semibold text-[var(--muted)] uppercase">Speed</p>
              <p class="tnum text-3xl font-bold text-[var(--accent-deep)]">${wpm} <span class="text-sm font-normal text-[var(--muted)]">WPM</span></p>
            </div>
            <div class="p-3 rounded-xl bg-[var(--bg)] border border-[var(--rule)]">
              <p class="text-xs font-semibold text-[var(--muted)] uppercase">Accuracy</p>
              <p class="tnum text-3xl font-bold text-emerald-600">${accuracy}%</p>
            </div>
            <div class="p-3 rounded-xl bg-[var(--bg)] border border-[var(--rule)]">
              <p class="text-xs font-semibold text-[var(--muted)] uppercase">Characters</p>
              <p class="tnum text-3xl font-bold text-[var(--ink)]">${correct} <span class="text-xs font-normal text-red-500">/${errors} err</span></p>
            </div>
          </div>
          <button id="typing-try-again-btn" type="button" class="rounded-xl bg-[var(--accent)] px-6 py-2.5 font-bold text-[var(--accent-ink)] hover:opacity-90">
            Restart Test
          </button>
        `;

        resBox.querySelector('#typing-try-again-btn').addEventListener('click', resetTest);
      }

      resetTest();
      return;
    }

    // B. Coin Flip
    if (ctx.path.includes('coin-flip')) {
      const flipBtn = document.querySelector('button');
      if (!flipBtn) return;
      const coinCircle = document.querySelector('.rounded-full') || document.createElement('div');
      let heads = 0, tails = 0, total = 0;

      flipBtn.addEventListener('click', () => {
        flipBtn.disabled = true;
        coinCircle.style.transition = 'transform 0.6s cubic-bezier(0.17, 0.67, 0.83, 0.67)';
        coinCircle.style.transform = 'rotateY(720deg) scale(1.1)';

        setTimeout(() => {
          const isHeads = Math.random() < 0.5;
          total++;
          if (isHeads) heads++; else tails++;
          const resultText = document.querySelector('p.text-4xl, p.text-3xl, h2, .tnum');
          if (resultText) resultText.textContent = isHeads ? 'HEADS' : 'TAILS';
          coinCircle.style.transform = 'none';
          flipBtn.disabled = false;
        }, 600);
      });
      return;
    }

    // C. Dice Roller
    if (ctx.path.includes('dice-roller')) {
      const rollBtn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Roll'));
      const dBtns = Array.from(document.querySelectorAll('button')).filter(b => /^d\d+$/i.test((b.textContent || '').replace(/\s+/g, '')));
      let sides = 6;

      dBtns.forEach(b => {
        b.addEventListener('click', () => {
          sides = parseInt(b.textContent.replace(/\D/g, ''), 10) || 6;
          dBtns.forEach(x => {
            x.className = 'rounded-lg px-2.5 py-1 text-sm font-semibold transition-colors border border-[var(--rule)] bg-[var(--card)] text-[var(--muted)] hover:text-[var(--ink)]';
          });
          b.className = 'rounded-lg px-2.5 py-1 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
        });
      });

      if (rollBtn) {
        rollBtn.addEventListener('click', () => {
          const val = Math.floor(Math.random() * sides) + 1;
          const display = document.querySelector('p.text-5xl, p.text-4xl, .tnum.font-bold');
          if (display) {
            display.textContent = val;
          }
        });
      }
      return;
    }

    // E. Magic 8-Ball
    if (ctx.path.includes('magic-8-ball')) {
      const answers = [
        'It is certain', 'Without a doubt', 'You may rely on it', 'Yes definitely',
        'As I see it, yes', 'Most likely', 'Outlook good', 'Signs point to yes',
        'Reply hazy, try again', 'Ask again later', 'Better not tell you now',
        'Cannot predict now', 'Concentrate and ask again', 'Don\'t count on it',
        'My reply is no', 'My sources say no', 'Outlook not so good', 'Very doubtful'
      ];
      const askBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Ask') || (b.textContent || '').includes('8'));
      const answerArea = island.querySelector('[aria-label="Magic 8 Ball answer"]') || island;
      if (askBtn) {
        askBtn.onclick = () => {
          const ans = answers[Math.floor(Math.random() * answers.length)];
          let box = island.querySelector('#magic-8-result');
          if (!box) {
            box = document.createElement('div');
            box.id = 'magic-8-result';
            box.className = 'mt-2 px-6 py-3 rounded-xl border border-[var(--rule)] bg-[var(--card)] text-lg font-extrabold text-[var(--accent)] text-center';
            answerArea.appendChild(box);
          }
          box.textContent = ans;
        };
      }
      return;
    }
  
    // Spin the Wheel
    if (ctx.path.includes('spin-the-wheel')) {
      const card = island.querySelector('.overflow-hidden');
      const area = card ? (() => {
        card.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] bg-[var(--card)] px-4 py-2.5 text-sm">
            <span class="font-semibold text-[var(--ink)]">Spin the Wheel</span>
            <span class="text-xs font-medium text-[var(--muted)] flex items-center gap-1.5"><span class="inline-block w-2 h-2 rounded-full bg-emerald-500"></span> 100% Client-Side</span>
          </div>
          <div class="bg-[var(--bg)]"></div>`;
        return card.children[1];
      })() : island.querySelector('.overflow-hidden > div');
      if (area) {
        const defaultOpts = 'Pizza\nSushi\nTacos\nBurgers\nSalad\nCurry';
        area.innerHTML = `
          <div class="flex flex-col md:flex-row items-center md:items-start justify-center gap-8 p-6">
            <div class="flex flex-col items-center gap-4">
              <div class="relative w-[300px] h-[300px]">
                <div class="absolute -top-3 left-1/2 -ml-3 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[20px] border-t-rose-600 z-20"></div>
                <canvas id="wheel-canvas" width="300" height="300" class="rounded-full shadow-lg border-4 border-[var(--rule)]"></canvas>
              </div>
              <div class="flex items-center gap-3">
                <button id="wheel-spin-btn" type="button" class="px-7 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-black text-sm shadow-lg hover:opacity-90 active:scale-95 transition-all cursor-pointer">Spin Wheel</button>
                <button id="wheel-reset-btn" type="button" class="px-4 py-2.5 rounded-xl border border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] font-semibold text-sm hover:border-[var(--accent)] transition-all cursor-pointer">Reset</button>
              </div>
              <div id="wheel-winner" class="text-lg font-extrabold text-[var(--ink)] min-h-[28px]"></div>
            </div>
            <div class="w-full max-w-sm space-y-3">
              <div class="flex items-center justify-between">
                <label for="wheel-options" class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Options (one per line)</label>
                <span id="wheel-count" class="text-xs text-[var(--muted)]">6 options</span>
              </div>
              <textarea id="wheel-options" rows="8" placeholder="Enter names or options, one per line..." class="w-full rounded-xl border border-[var(--rule)] bg-[var(--card)] px-3 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none">${defaultOpts}</textarea>
              <label class="inline-flex cursor-pointer items-center gap-2 text-sm text-[var(--muted)]">
                <input id="wheel-remove-winner" type="checkbox" class="h-4 w-4 rounded border-[var(--rule)] accent-[var(--accent)]" />
                <span>Remove winner after spin</span>
              </label>
            </div>
          </div>
        `;

        const canvas = area.querySelector('#wheel-canvas');
        const ctxW = canvas.getContext('2d');
        const spinBtn = area.querySelector('#wheel-spin-btn');
        const resetBtn = area.querySelector('#wheel-reset-btn');
        const winnerEl = area.querySelector('#wheel-winner');
        const optsInput = area.querySelector('#wheel-options');
        const countEl = area.querySelector('#wheel-count');
        const removeCb = area.querySelector('#wheel-remove-winner');

        const colors = ['#f43f5e', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'];
        let currentAngle = 0;
        let isSpinning = false;

        function getSlices() {
          const list = optsInput.value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
          return list.length ? list : ['Option 1', 'Option 2'];
        }

        function drawWheel() {
          const slices = getSlices();
          countEl.textContent = `${slices.length} option${slices.length === 1 ? '' : 's'}`;
          const numSlices = slices.length;
          const arc = (2 * Math.PI) / numSlices;
          ctxW.clearRect(0, 0, 300, 300);

          slices.forEach((slice, i) => {
            const angle = currentAngle + i * arc;
            ctxW.beginPath();
            ctxW.fillStyle = colors[i % colors.length];
            ctxW.moveTo(150, 150);
            ctxW.arc(150, 150, 140, angle, angle + arc);
            ctxW.lineTo(150, 150);
            ctxW.fill();
            ctxW.strokeStyle = 'rgba(0,0,0,0.2)';
            ctxW.stroke();

            ctxW.save();
            ctxW.translate(150, 150);
            ctxW.rotate(angle + arc / 2);
            ctxW.textAlign = 'right';
            ctxW.fillStyle = '#ffffff';
            ctxW.font = 'bold 13px system-ui';
            const label = slice.length > 14 ? slice.slice(0, 13) + '…' : slice;
            ctxW.fillText(label, 125, 5);
            ctxW.restore();
          });

          ctxW.beginPath();
          ctxW.arc(150, 150, 18, 0, 2 * Math.PI);
          ctxW.fillStyle = '#ffffff';
          ctxW.fill();
          ctxW.stroke();
        }

        optsInput.oninput = () => { if (!isSpinning) drawWheel(); };
        resetBtn.onclick = () => {
          if (isSpinning) return;
          optsInput.value = defaultOpts;
          currentAngle = 0;
          winnerEl.textContent = '';
          drawWheel();
        };

        drawWheel();

        spinBtn.onclick = () => {
          if (isSpinning) return;
          const slices = getSlices();
          isSpinning = true;
          winnerEl.textContent = 'Spinning...';
          let velocity = 0.4 + Math.random() * 0.3;
          const friction = 0.985;

          function animate() {
            currentAngle += velocity;
            velocity *= friction;
            drawWheel();

            if (velocity > 0.002) {
              requestAnimationFrame(animate);
            } else {
              isSpinning = false;
              const numSlices = slices.length;
              const arc = (2 * Math.PI) / numSlices;
              const normalized = (3 * Math.PI / 2 - currentAngle) % (2 * Math.PI);
              const positiveAngle = normalized < 0 ? normalized + 2 * Math.PI : normalized;
              const index = Math.floor(positiveAngle / arc) % numSlices;
              const winner = slices[index];
              winnerEl.textContent = `🎉 Result: ${winner}!`;
              if (removeCb.checked && slices.length > 1) {
                const remaining = slices.filter((_, idx) => idx !== index);
                optsInput.value = remaining.join('\n');
                drawWheel();
              }
            }
          }
          animate();
        };
      }
      return;
    }

    // Random Word Generator
    if (ctx.path.includes('random-word-generator')) {
      const card = island.querySelector('.overflow-hidden');
      const area = card ? (() => {
        card.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] bg-[var(--card)] px-4 py-2.5 text-sm">
            <span class="font-semibold text-[var(--ink)]">Random Word Generator</span>
            <span class="text-xs font-medium text-[var(--muted)] flex items-center gap-1.5"><span class="inline-block w-2 h-2 rounded-full bg-emerald-500"></span> 100% Client-Side</span>
          </div>
          <div class="bg-[var(--bg)]"></div>`;
        return card.children[1];
      })() : island.querySelector('.overflow-hidden > div');
      if (area) {
        const wordsList = [
          'horizon', 'glimmer', 'quantum', 'velocity', 'serendipity', 'nebula', 'cascade', 'zenith',
          'beacon', 'summit', 'solitude', 'vortex', 'odyssey', 'radiance', 'spectrum', 'aurora',
          'mirage', 'catalyst', 'echo', 'labyrinth', 'phoenix', 'ember', 'compass', 'gravity',
          'prism', 'solace', 'tapestry', 'whimsical', 'resilience', 'tranquil', 'pinnacle', 'stellar'
        ];

        area.innerHTML = `
          <div class="flex flex-col items-center justify-center p-6 space-y-6">
            <div class="flex items-center gap-3">
              <span class="text-xs font-bold text-[var(--muted)]">Count:</span>
              <input id="rw-count" type="number" min="1" max="12" value="6" class="w-16 px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-center font-bold">
              <button id="rw-gen-btn" type="button" class="px-5 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs shadow hover:opacity-90">Generate Words</button>
            </div>
            <div id="rw-grid" class="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full max-w-lg"></div>
          </div>
        `;

        const countInp = area.querySelector('#rw-count');
        const genBtn = area.querySelector('#rw-gen-btn');
        const grid = area.querySelector('#rw-grid');

        function generateWords() {
          const count = Math.min(12, Math.max(1, parseInt(countInp.value, 10) || 6));
          const shuffled = [...wordsList].sort(() => 0.5 - Math.random()).slice(0, count);
          grid.innerHTML = shuffled.map(w => `
            <button type="button" data-word="${w}" class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] font-bold text-sm text-[var(--ink)] hover:border-[var(--accent)] active:scale-95 transition-all text-center">
              ${w}
            </button>
          `).join('');

          grid.querySelectorAll('[data-word]').forEach(b => {
            b.onclick = () => copyText(b.getAttribute('data-word'), b);
          });
        }

        genBtn.onclick = generateWords;
        generateWords();
      }
      return;
    }

    // Meme Generator (/play/meme-generator/)
    if (ctx.path.includes('meme-generator')) {
      const fileInp = island.querySelector('#meme-file') || island.querySelector('input[type="file"]');
      const dropZone = island.querySelector('[aria-label*="Upload image"], [role="button"]');
      const topInp = island.querySelector('#meme-top');
      const botInp = island.querySelector('#meme-bottom');
      const sizeInp = island.querySelector('#meme-size');
      const sizeSpan = island.querySelector('label[for="meme-size"] span');
      const colorInp = island.querySelector('#meme-colour');
      const checks = island.querySelectorAll('input[type="checkbox"]');
      const outlineCheck = checks[0];
      const upperCheck = checks[1];
      const dlBtn = Array.from(island.querySelectorAll('button')).find(b => /download/i.test(b.textContent || ''));
      const templateBtns = Array.from(island.querySelectorAll('button')).filter(b => !/download/i.test(b.textContent || ''));
      const previewArea = island.querySelector('.flex.min-h-64') || island.querySelector('.flex-1.flex-col');

      if (previewArea) {
        let canvas = island.querySelector('#meme-canvas');
        if (!canvas) {
          canvas = document.createElement('canvas');
          canvas.id = 'meme-canvas';
          canvas.width = 800;
          canvas.height = 600;
          canvas.className = 'max-w-full h-auto rounded-xl shadow-lg border border-[var(--rule)]';
          previewArea.innerHTML = '';
          previewArea.appendChild(canvas);
        }
        const cx = canvas.getContext('2d');

        let userImg = null;
        let selectedTemplate = 'white';
        let topPos = { x: 0.5, y: 0.05 };
        let botPos = { x: 0.5, y: 0.95 };
        let dragTarget = null;
        let dragOff = { x: 0, y: 0 };

        const MEME_TEMPLATES = [
          { id: 'white', name: 'Classic White', bg: '#f8fafc', bg2: '#e2e8f0', text: '#ffffff' },
          { id: 'black', name: 'Dark Studio', bg: '#18181b', bg2: '#09090b', text: '#ffffff' },
          { id: 'sky', name: 'Sky Blue', bg: '#0284c7', bg2: '#0369a1', text: '#ffffff' },
          { id: 'sunset', name: 'Sunset', bg: '#ea580c', bg2: '#be123c', text: '#ffffff' },
          { id: 'honeycomb', name: 'Honeycomb', bg: '#120f08', bg2: '#78350f', text: '#fbbb1f' },
          { id: 'cyber', name: 'Neon Cyber', bg: '#020617', bg2: '#3b0764', text: '#22d3ee' },
          { id: 'mint', name: 'Mint Pop', bg: '#065f46', bg2: '#0d9488', text: '#ecfdf5' },
          { id: 'vapor', name: 'Retro Vapor', bg: '#4c1d95', bg2: '#db2777', text: '#fde047' },
          { id: 'crimson', name: 'Crimson', bg: '#7f1d1d', bg2: '#450a0a', text: '#ffffff' },
          { id: 'ocean', name: 'Deep Ocean', bg: '#0c4a6e', bg2: '#1e3a8a', text: '#ffffff' },
          { id: 'forest', name: 'Forest', bg: '#14532d', bg2: '#052e16', text: '#fef08a' },
          { id: 'gold', name: 'Gold Pop', bg: '#f59e0b', bg2: '#b45309', text: '#ffffff' },
          { id: 'coral', name: 'Coral', bg: '#be123c', bg2: '#fb7185', text: '#ffffff' },
          { id: 'slate', name: 'Slate Pro', bg: '#334155', bg2: '#0f172a', text: '#f8fafc' },
          { id: 'paper', name: 'Warm Paper', bg: '#fef3c7', bg2: '#fde68a', text: '#ffffff' },
          { id: 'emerald', name: 'Emerald', bg: '#10b981', bg2: '#047857', text: '#ffffff' }
        ];

        if (!island.querySelector('#meme-extra-templates')) {
          const tWrap = document.createElement('div');
          tWrap.id = 'meme-extra-templates';
          tWrap.className = 'mt-3 rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3 space-y-2 w-full';
          tWrap.innerHTML = `
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Meme Templates (${MEME_TEMPLATES.length})</span>
              <span class="text-[11px] text-[var(--muted)]">Drag top or bottom text on canvas</span>
            </div>
            <div class="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
              ${MEME_TEMPLATES.map((t) => `<button type="button" class="meme-ext-tpl rounded-lg border border-[var(--rule)] px-2 py-1 text-[10px] font-bold truncate cursor-pointer" data-tpl="${t.id}" style="background:linear-gradient(135deg,${t.bg},${t.bg2});color:${t.id==='white'||t.id==='paper'?'#0f172a':'#ffffff'}">${t.name}</button>`).join('')}
            </div>
          `;
          previewArea.parentElement?.appendChild(tWrap);
          tWrap.querySelectorAll('.meme-ext-tpl').forEach((btn) => {
            btn.addEventListener('click', () => {
              selectedTemplate = btn.dataset.tpl;
              userImg = null;
              canvas.width = 800;
              canvas.height = 600;
              renderMeme();
            });
          });
        }

        const renderMeme = () => {
          const W = canvas.width, H = canvas.height;
          cx.clearRect(0, 0, W, H);

          if (userImg && userImg.width) {
            cx.drawImage(userImg, 0, 0, W, H);
          } else {
            const tpl = MEME_TEMPLATES.find((t) => t.id === selectedTemplate) || MEME_TEMPLATES[0];
            const g = cx.createLinearGradient(0, 0, W, H);
            g.addColorStop(0, tpl.bg);
            g.addColorStop(1, tpl.bg2);
            cx.fillStyle = g;
            cx.fillRect(0, 0, W, H);
          }

          const rawTop = topInp?.value || '';
          const rawBot = botInp?.value || '';
          const isUpper = upperCheck ? !!upperCheck.checked : true;
          const isOutline = outlineCheck ? !!outlineCheck.checked : true;
          const topText = isUpper ? rawTop.toUpperCase() : rawTop;
          const botText = isUpper ? rawBot.toUpperCase() : rawBot;
          const fontSize = parseInt(sizeInp?.value || '52', 10);
          const textColor = colorInp?.value || '#ffffff';

          if (sizeSpan) sizeSpan.textContent = `${fontSize}px`;

          cx.textAlign = 'center';
          cx.fillStyle = textColor;
          cx.strokeStyle = '#000000';
          cx.lineWidth = isOutline ? Math.max(3, Math.round(fontSize / 7)) : 0;
          cx.lineJoin = 'miter';
          cx.miterLimit = 2;
          cx.font = `900 ${fontSize}px Impact, "Arial Black", sans-serif`;

          const drawTextLines = (txt, xPos, yPos, baseline) => {
            if (!txt) return;
            cx.textBaseline = baseline;
            const words = txt.split(' ');
            let line = '';
            const lines = [];
            for (let i = 0; i < words.length; i++) {
              const testLine = line + (line ? ' ' : '') + words[i];
              if (cx.measureText(testLine).width <= W * 0.92) {
                line = testLine;
              } else {
                if (line) lines.push(line);
                line = words[i];
              }
            }
            if (line) lines.push(line);

            const lh = fontSize * 1.15;
            if (baseline === 'top') {
              lines.forEach((ln, idx) => {
                const y = yPos + idx * lh;
                if (isOutline) cx.strokeText(ln, xPos, y);
                cx.fillText(ln, xPos, y);
              });
            } else {
              lines.slice().reverse().forEach((ln, idx) => {
                const y = yPos - idx * lh;
                if (isOutline) cx.strokeText(ln, xPos, y);
                cx.fillText(ln, xPos, y);
              });
            }
          };

          drawTextLines(topText || (userImg ? '' : 'TOP TEXT'), topPos.x * W, topPos.y * H, 'top');
          drawTextLines(botText || (userImg ? '' : 'BOTTOM TEXT'), botPos.x * W, botPos.y * H, 'bottom');

          if (dlBtn) dlBtn.disabled = false;
        };

        canvas.style.touchAction = 'none';
        canvas.style.cursor = 'move';
        canvas.addEventListener('pointerdown', (e) => {
          const rect = canvas.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
          const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
          const dTop = Math.hypot(nx - topPos.x, ny - topPos.y);
          const dBot = Math.hypot(nx - botPos.x, ny - botPos.y);
          dragTarget = dTop <= dBot ? 'top' : 'bot';
          const ref = dragTarget === 'top' ? topPos : botPos;
          dragOff = { x: nx - ref.x, y: ny - ref.y };
          try { canvas.setPointerCapture(e.pointerId); } catch {}
        });
        canvas.addEventListener('pointermove', (e) => {
          if (!dragTarget) return;
          const rect = canvas.getBoundingClientRect();
          const nx = Math.max(0.05, Math.min(0.95, (e.clientX - rect.left) / Math.max(1, rect.width) - dragOff.x));
          const ny = Math.max(0.05, Math.min(0.96, (e.clientY - rect.top) / Math.max(1, rect.height) - dragOff.y));
          if (dragTarget === 'top') topPos = { x: nx, y: ny };
          else botPos = { x: nx, y: ny };
          renderMeme();
        });
        const endMemeDrag = () => { dragTarget = null; };
        canvas.addEventListener('pointerup', endMemeDrag);
        canvas.addEventListener('pointercancel', endMemeDrag);

        const loadFile = (f) => {
          if (!f) return;
          const r = new FileReader();
          r.onload = () => {
            const img = new Image();
            img.onload = () => {
              userImg = img;
              const maxDim = 1200;
              let w = img.width, h = img.height;
              if (w > maxDim || h > maxDim) {
                if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
                else { w = Math.round((w * maxDim) / h); h = maxDim; }
              }
              canvas.width = Math.max(400, w);
              canvas.height = Math.max(300, h);
              renderMeme();
            };
            img.src = String(r.result || '');
          };
          r.readAsDataURL(f);
        };

        if (fileInp) fileInp.onchange = () => loadFile(fileInp.files?.[0]);
        if (dropZone) {
          dropZone.onclick = () => fileInp?.click();
          dropZone.ondragover = (e) => { e.preventDefault(); dropZone.classList.add('border-[var(--accent)]'); };
          dropZone.ondragleave = () => { dropZone.classList.remove('border-[var(--accent)]'); };
          dropZone.ondrop = (e) => {
            e.preventDefault();
            dropZone.classList.remove('border-[var(--accent)]');
            if (e.dataTransfer?.files?.[0]) loadFile(e.dataTransfer.files[0]);
          };
        }

        templateBtns.forEach(btn => {
          btn.onclick = () => {
            templateBtns.forEach(b => b.setAttribute('aria-pressed', 'false'));
            btn.setAttribute('aria-pressed', 'true');
            const txt = (btn.textContent || '').toLowerCase();
            if (txt.includes('black')) selectedTemplate = 'black';
            else if (txt.includes('sky')) selectedTemplate = 'sky';
            else if (txt.includes('sunset')) selectedTemplate = 'sunset';
            else selectedTemplate = 'white';
            userImg = null;
            canvas.width = 800;
            canvas.height = 600;
            renderMeme();
          };
        });

        [topInp, botInp, sizeInp, colorInp, outlineCheck, upperCheck].filter(Boolean).forEach(el => {
          el.addEventListener('input', renderMeme);
          el.addEventListener('change', renderMeme);
        });

        if (dlBtn) {
          dlBtn.disabled = false;
          dlBtn.onclick = () => {
            canvas.toBlob(blob => {
              if (blob) downloadBlob(blob, 'meme.png');
            }, 'image/png');
          };
        }

        renderMeme();
      }
      return;
    }

  }


  registerSuite('setupPlaySuite', setupPlaySuite);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
