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

  function setupTestBrainSuite(ctx) {
    const island = document.querySelector('astro-island') || document;
    if (!island) return;

    // Helper Web Audio synth for crisp tactile audio feedback
    function playBeep(freq = 440, type = 'sine', duration = 0.1, gainVal = 0.15) {
      try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
        osc.start();
        osc.stop(audioCtx.currentTime + duration);
      } catch (e) {}
    }

    // Helper: update header best score & counter
    function updateHeaderStats(counterText, bestText) {
      if (counterText !== null) {
        const counterEl = island.querySelector('.font-semibold.tabular-nums, .tabular-nums');
        if (counterEl) counterEl.textContent = counterText;
      }
      if (bestText !== null) {
        const bestEl = island.querySelector('strong');
        if (bestEl) bestEl.textContent = bestText;
      }
    }

    // ==========================================
    // 1. AIM TRAINER (30 Targets Drill)
    // ==========================================
    if (ctx.path.includes('aim-trainer')) {
      const area = island.querySelector('.overflow-hidden .relative') || island.querySelector('.overflow-hidden > :nth-child(2)');
      const startBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Start'));
      
      const totalTargets = 30;
      let targetsHit = 0;
      let totalClicks = 0;
      let startTime = 0;
      let isPlaying = false;
      let targetEl = null;

      function getBestAvg() {
        return parseInt(localStorage.getItem('hivly_best_aim_trainer') || '0', 10);
      }

      function updateBestDisplay() {
        const b = getBestAvg();
        updateHeaderStats(isPlaying ? `${totalTargets - targetsHit} remaining` : `${totalTargets} targets`, b ? `${b} ms` : '—');
      }
      updateBestDisplay();

      function spawnTarget() {
        if (!isPlaying) return;
        if (targetsHit >= totalTargets) {
          endGame();
          return;
        }

        updateHeaderStats(`${totalTargets - targetsHit} remaining`, null);

        if (!targetEl) {
          targetEl = document.createElement('div');
          targetEl.className = 'absolute cursor-crosshair transform -translate-x-1/2 -translate-y-1/2 select-none active:scale-90 transition-transform';
          targetEl.style.width = '60px';
          targetEl.style.height = '60px';
          targetEl.innerHTML = `
            <svg viewBox="0 0 100 100" class="w-full h-full drop-shadow-md">
              <circle cx="50" cy="50" r="48" fill="#ef4444" stroke="#ffffff" stroke-width="4"/>
              <circle cx="50" cy="50" r="34" fill="#ffffff"/>
              <circle cx="50" cy="50" r="20" fill="#ef4444"/>
              <circle cx="50" cy="50" r="8" fill="#ffffff"/>
            </svg>
          `;
          targetEl.onclick = (e) => {
            e.stopPropagation();
            if (!isPlaying) return;
            totalClicks++;
            targetsHit++;
            playBeep(620, 'triangle', 0.08, 0.2);

            // Timer starts on first hit according to spec
            if (targetsHit === 1) {
              startTime = performance.now();
            }

            spawnTarget();
          };
          if (area) area.appendChild(targetEl);
        }

        const rect = area.getBoundingClientRect();
        const pad = 44;
        const width = Math.max(rect.width, 320);
        const height = Math.max(rect.height, 350);
        const x = pad + Math.random() * (width - pad * 2);
        const y = pad + Math.random() * (height - pad * 2);
        targetEl.style.left = `${Math.round(x)}px`;
        targetEl.style.top = `${Math.round(y)}px`;
      }

      function onAreaMiss() {
        if (isPlaying) {
          totalClicks++;
        }
      }

      function startGame() {
        targetsHit = 0;
        totalClicks = 0;
        isPlaying = true;
        targetEl = null;
        if (area) {
          area.innerHTML = '';
          area.onclick = onAreaMiss;
        }
        spawnTarget();
      }

      function endGame() {
        isPlaying = false;
        if (targetEl && targetEl.parentNode) targetEl.parentNode.removeChild(targetEl);
        const totalDuration = performance.now() - startTime;
        // Average ms per target over the 30 targets
        const avgMs = Math.round(totalDuration / Math.max(1, totalTargets - 1));
        const totalSec = (totalDuration / 1000).toFixed(2);
        const accuracy = Math.round((targetsHit / Math.max(1, totalClicks)) * 100);

        const best = getBestAvg();
        const isNewBest = (!best || avgMs < best);
        if (isNewBest) {
          localStorage.setItem('hivly_best_aim_trainer', avgMs.toString());
        }
        updateHeaderStats('30 targets', `${isNewBest ? avgMs : best} ms`);

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-8 text-center space-y-4">
              <span class="text-xs uppercase font-bold tracking-wider text-[var(--accent-deep)]">Run Complete</span>
              <div class="text-5xl font-extrabold text-[var(--ink)] tabular-nums">${avgMs} <span class="text-2xl text-[var(--muted)] font-normal">ms / target</span></div>
              <p class="text-sm text-[var(--muted)] max-w-sm">Total time: <strong class="text-[var(--ink)]">${totalSec}s</strong> across 30 targets. Accuracy: <strong class="text-[var(--ink)]">${accuracy}%</strong>.</p>
              ${isNewBest ? '<div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">🏆 New Personal Best!</div>' : ''}
              <button id="aim-again-btn" class="mt-4 px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm hover:opacity-90 shadow-sm transition-all">Try Again</button>
            </div>
          `;
          const againBtn = area.querySelector('#aim-again-btn');
          if (againBtn) againBtn.onclick = startGame;
        }
      }

      if (startBtn) startBtn.onclick = startGame;
      return;
    }

    // ==========================================
    // 2. REACTION TIME TEST (5 Tries Average)
    // ==========================================
    if (ctx.path.includes('reaction-time')) {
      const btn = island.querySelector('button[aria-label*="Reaction time"], button.cursor-pointer') || island.querySelector('button');
      if (!btn) return;

      const totalTries = 5;
      let tries = [];
      let state = 'idle'; // idle, waiting, green, early, result
      let timer = null;
      let greenTime = 0;

      function getBestAvg() {
        return parseInt(localStorage.getItem('hivly_best_reaction_time') || '0', 10);
      }
      function updateBestDisplay() {
        const b = getBestAvg();
        updateHeaderStats(tries.length > 0 ? `Try ${tries.length + 1} of ${totalTries}` : '5 tries', b ? `${b} ms` : '—');
      }
      updateBestDisplay();

      function setScreen(bgColor, title, subtitle, isCard = false) {
        btn.className = `w-full min-h-[22rem] sm:min-h-[26rem] flex flex-col items-center justify-center p-6 text-center select-none transition-colors rounded-2xl ${isCard ? 'border border-[var(--rule)] bg-[var(--card)] text-[var(--ink)]' : 'text-white'}`;
        if (!isCard) {
          btn.style.backgroundColor = bgColor;
        } else {
          btn.style.backgroundColor = '';
        }
        btn.innerHTML = `
          <span class="text-3xl sm:text-4xl font-extrabold tracking-tight">${title}</span>
          <span class="mt-2 text-sm sm:text-base max-w-md ${isCard ? 'text-[var(--muted)]' : 'text-white/90'}">${subtitle}</span>
        `;
      }

      btn.onclick = () => {
        if (state === 'idle' || state === 'result' || state === 'early') {
          state = 'waiting';
          setScreen('#e11d48', 'Wait for green...', 'Click as soon as the screen turns green');
          const delay = 1500 + Math.random() * 3200;
          timer = setTimeout(() => {
            state = 'green';
            greenTime = performance.now();
            setScreen('#10b981', 'CLICK NOW!', 'Hit anywhere as fast as you can!');
          }, delay);
        } else if (state === 'waiting') {
          clearTimeout(timer);
          state = 'early';
          setScreen('#f59e0b', 'Too soon!', 'You clicked before green. Click to retry this try.');
        } else if (state === 'green') {
          const diff = Math.round(performance.now() - greenTime);
          tries.push(diff);
          playBeep(520, 'sine', 0.1, 0.2);

          if (tries.length >= totalTries) {
            state = 'final';
            const avg = Math.round(tries.reduce((a, b) => a + b, 0) / totalTries);
            const best = getBestAvg();
            const isNewBest = (!best || avg < best);
            if (isNewBest) localStorage.setItem('hivly_best_reaction_time', avg.toString());
            updateHeaderStats('5 tries', `${isNewBest ? avg : best} ms`);

            setScreen(
              '',
              `<span class="text-[var(--accent)]">${avg} ms</span>`,
              `Average across 5 tries. Runs: ${tries.join(', ')} ms.<br><span class="mt-4 inline-block font-semibold underline text-[var(--accent-deep)] cursor-pointer">Click anywhere to test again</span>`,
              true
            );
            tries = [];
            state = 'idle';
          } else {
            state = 'result';
            updateHeaderStats(`Try ${tries.length + 1} of ${totalTries}`, null);
            setScreen('#2563eb', `${diff} ms`, `Try ${tries.length} of ${totalTries}. Click to continue.`);
          }
        }
      };
      return;
    }

    // ==========================================
    // 3. STROOP TEST (20 Conflict Words)
    // ==========================================
    if (ctx.path.includes('stroop-test')) {
      const area = island.querySelector('.px-6.py-10, .grid.place-items-center, .overflow-hidden > :nth-child(2)') || island.querySelector('.overflow-hidden > :nth-child(2)');
      const startBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Start'));

      const colors = [
        { name: 'RED', hex: '#ef4444', text: '#ffffff' },
        { name: 'BLUE', hex: '#2563eb', text: '#ffffff' },
        { name: 'GREEN', hex: '#059669', text: '#ffffff' },
        { name: 'YELLOW', hex: '#fbbf24', text: '#451a03' }
      ];

      const totalRounds = 20;
      let round = 0;
      let correct = 0;
      let totalReaction = 0;
      let roundStart = 0;
      let currentInk = null;

      function getBestAvg() {
        return parseInt(localStorage.getItem('hivly_best_stroop_avg') || '0', 10);
      }
      function updateBestDisplay() {
        const b = getBestAvg();
        updateHeaderStats(round > 0 ? `Word ${round} of ${totalRounds}` : '20 words', b ? `${b} ms` : '—');
      }
      updateBestDisplay();

      function nextRound() {
        if (round >= totalRounds) {
          endGame();
          return;
        }
        round++;
        updateHeaderStats(`Word ${round} of ${totalRounds}`, null);

        // Pick word and pick ink color (75% mismatch to test conflict)
        const wordObj = colors[Math.floor(Math.random() * colors.length)];
        let inkObj = wordObj;
        if (Math.random() < 0.75 || colors.length === 1) {
          const others = colors.filter(c => c.name !== wordObj.name);
          inkObj = others[Math.floor(Math.random() * others.length)];
        }
        currentInk = inkObj;
        roundStart = performance.now();

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-6 text-center space-y-6 w-full max-w-md mx-auto">
              <span class="text-xs uppercase font-bold text-[var(--muted)] tracking-wider">Name the ink colour, ignore the word</span>
              <div class="text-6xl font-black tracking-wider py-4 select-none drop-shadow-sm" style="color: ${inkObj.hex}">
                ${wordObj.name}
              </div>
              <div class="grid grid-cols-2 gap-3 w-full">
                ${colors.map(c => `
                  <button type="button" data-name="${c.name}" class="stroop-choice-btn py-3 px-4 rounded-xl font-bold shadow-sm active:scale-95 transition-all text-base" style="background-color: ${c.hex}; color: ${c.text};">
                    ${c.name}
                  </button>
                `).join('')}
              </div>
            </div>
          `;

          area.querySelectorAll('.stroop-choice-btn').forEach(btn => {
            btn.onclick = () => {
              const chosen = btn.getAttribute('data-name');
              const elapsed = performance.now() - roundStart;
              totalReaction += elapsed;
              if (chosen === currentInk.name) {
                correct++;
                playBeep(600, 'sine', 0.08, 0.15);
              } else {
                playBeep(220, 'sawtooth', 0.12, 0.2);
              }
              nextRound();
            };
          });
        }
      }

      function startGame() {
        round = 0;
        correct = 0;
        totalReaction = 0;
        nextRound();
      }

      function endGame() {
        const avgReaction = Math.round(totalReaction / totalRounds);
        const accuracy = Math.round((correct / totalRounds) * 100);
        const best = getBestAvg();
        const isNewBest = (!best || avgReaction < best);
        if (isNewBest) localStorage.setItem('hivly_best_stroop_avg', avgReaction.toString());
        updateHeaderStats('20 words', `${isNewBest ? avgReaction : best} ms`);

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-8 text-center space-y-4">
              <span class="text-xs uppercase font-bold tracking-wider text-[var(--accent-deep)]">Test Complete</span>
              <div class="text-5xl font-black text-[var(--ink)] tabular-nums">${avgReaction} <span class="text-2xl text-[var(--muted)] font-normal">ms avg</span></div>
              <p class="text-sm text-[var(--muted)] max-w-sm">Accuracy: <strong class="text-[var(--ink)]">${correct} / ${totalRounds} (${accuracy}%)</strong></p>
              ${isNewBest ? '<div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">🏆 New Best Time!</div>' : ''}
              <button id="stroop-again-btn" class="mt-4 px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm hover:opacity-90 shadow-sm transition-all">Play Again</button>
            </div>
          `;
          const againBtn = area.querySelector('#stroop-again-btn');
          if (againBtn) againBtn.onclick = startGame;
        }
      }

      if (startBtn) startBtn.onclick = startGame;
      return;
    }

    // ==========================================
    // 4. SEQUENCE MEMORY TEST (3x3 Grid)
    // ==========================================
    if (ctx.path.includes('sequence-memory')) {
      const area = island.querySelector('.px-6.py-10, .grid.place-items-center, .overflow-hidden > :nth-child(2)') || island.querySelector('.overflow-hidden > :nth-child(2)');
      const startBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Start'));

      let level = 1;
      let sequence = [];
      let playerStep = 0;
      let isShowing = false;

      function getBestLevel() {
        return parseInt(localStorage.getItem('hivly_best_sequence_memory') || '0', 10);
      }
      function updateBestDisplay() {
        const b = getBestLevel();
        updateHeaderStats(`Level ${level}`, b ? `Level ${b}` : '—');
      }
      updateBestDisplay();

      function renderGrid() {
        if (!area) return;
        area.innerHTML = `
          <div class="flex flex-col items-center justify-center p-6 text-center space-y-4">
            <span class="text-xs uppercase font-bold text-[var(--accent-deep)] tracking-wider">Level ${level}</span>
            <div id="seq-grid" class="grid grid-cols-3 gap-3 p-3 bg-[var(--card)] rounded-2xl border border-[var(--rule)] shadow-sm max-w-[280px]">
              ${Array.from({ length: 9 }).map((_, idx) => `
                <button type="button" data-tile="${idx}" class="seq-tile w-20 h-20 rounded-xl bg-[var(--editor-bg)] border border-[var(--rule)] transition-all transform active:scale-95 cursor-pointer"></button>
              `).join('')}
            </div>
          </div>
        `;

        area.querySelectorAll('.seq-tile').forEach(tile => {
          tile.onclick = () => {
            if (isShowing) return;
            const tileIdx = parseInt(tile.getAttribute('data-tile'), 10);
            flashTile(tileIdx, 250);
            playBeep(350 + tileIdx * 40, 'sine', 0.15, 0.2);

            if (tileIdx === sequence[playerStep]) {
              playerStep++;
              if (playerStep >= sequence.length) {
                // Completed level
                level++;
                updateBestDisplay();
                setTimeout(playSequence, 800);
              }
            } else {
              // Failed
              endGame();
            }
          };
        });
      }

      function flashTile(idx, duration = 300) {
        const tile = area.querySelector(`.seq-tile[data-tile="${idx}"]`);
        if (tile) {
          tile.style.backgroundColor = '#ffffff';
          tile.style.boxShadow = '0 0 16px rgba(255,255,255,0.8)';
          setTimeout(() => {
            tile.style.backgroundColor = '';
            tile.style.boxShadow = '';
          }, duration);
        }
      }

      function playSequence() {
        isShowing = true;
        playerStep = 0;
        sequence.push(Math.floor(Math.random() * 9));

        let i = 0;
        function step() {
          if (i < sequence.length) {
            flashTile(sequence[i], 350);
            playBeep(350 + sequence[i] * 40, 'sine', 0.2, 0.2);
            i++;
            setTimeout(step, 550);
          } else {
            isShowing = false;
          }
        }
        setTimeout(step, 400);
      }

      function startGame() {
        level = 1;
        sequence = [];
        playerStep = 0;
        renderGrid();
        updateBestDisplay();
        playSequence();
      }

      function endGame() {
        playBeep(180, 'sawtooth', 0.3, 0.25);
        const finalLevel = level;
        const best = getBestLevel();
        const isNewBest = (finalLevel > best);
        if (isNewBest) localStorage.setItem('hivly_best_sequence_memory', finalLevel.toString());
        updateBestDisplay();

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-8 text-center space-y-4">
              <span class="text-xs uppercase font-bold tracking-wider text-rose-500">Game Over</span>
              <div class="text-5xl font-black text-[var(--ink)] tabular-nums">Level ${finalLevel}</div>
              <p class="text-sm text-[var(--muted)]">You held a chain of ${finalLevel - 1} steps in memory.</p>
              ${isNewBest ? '<div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">🏆 New Best Score!</div>' : ''}
              <button id="seq-again-btn" class="mt-4 px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm hover:opacity-90 shadow-sm transition-all">Try Again</button>
            </div>
          `;
          const againBtn = area.querySelector('#seq-again-btn');
          if (againBtn) againBtn.onclick = startGame;
        }
      }

      if (startBtn) startBtn.onclick = startGame;
      return;
    }

    // ==========================================
    // 5. NUMBER MEMORY TEST (Digit Recall)
    // ==========================================
    if (ctx.path.includes('number-memory')) {
      const area = island.querySelector('.px-6.py-10, .grid.place-items-center, .overflow-hidden > :nth-child(2)') || island.querySelector('.overflow-hidden > :nth-child(2)');
      const startBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Start'));

      let level = 1;
      let targetNumber = '';

      function getBest() {
        return parseInt(localStorage.getItem('hivly_best_number_mem') || '0', 10);
      }
      function updateBestDisplay() {
        const b = getBest();
        updateHeaderStats(`Level ${level}`, b ? `Level ${b}` : '—');
      }
      updateBestDisplay();

      function generateNumber(digits) {
        let str = (Math.floor(Math.random() * 9) + 1).toString();
        for (let i = 1; i < digits; i++) {
          str += Math.floor(Math.random() * 10).toString();
        }
        return str;
      }

      function startRound() {
        targetNumber = generateNumber(level);
        updateBestDisplay();
        const duration = Math.max(1600, level * 900);

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-6 text-center space-y-4 w-full max-w-sm mx-auto">
              <span class="text-xs uppercase font-bold text-[var(--accent-deep)] tracking-wider">Level ${level}</span>
              <div class="text-5xl font-black tracking-widest text-[var(--ink)] tabular-nums py-2 select-none">${targetNumber}</div>
              <div class="w-full bg-[var(--rule)] h-2 rounded-full overflow-hidden">
                <div id="num-bar" class="bg-[var(--accent)] h-full rounded-full transition-all ease-linear" style="width: 100%; transition-duration: ${duration}ms"></div>
              </div>
            </div>
          `;
          setTimeout(() => {
            const bar = area.querySelector('#num-bar');
            if (bar) bar.style.width = '0%';
          }, 30);

          setTimeout(promptInput, duration);
        }
      }

      function promptInput() {
        if (!area) return;
        area.innerHTML = `
          <div class="flex flex-col items-center justify-center p-6 text-center space-y-4 w-full max-w-sm mx-auto">
            <span class="text-xs uppercase font-bold text-[var(--accent-deep)] tracking-wider">What was the number?</span>
            <input id="num-ans-input" type="text" pattern="[0-9]*" class="w-full px-4 py-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center text-3xl font-extrabold tracking-widest tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--accent)]" autofocus />
            <button id="num-submit-btn" class="w-full py-3 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-sm hover:opacity-90 transition-all">Submit</button>
          </div>
        `;
        const inp = area.querySelector('#num-ans-input');
        const submitBtn = area.querySelector('#num-submit-btn');
        if (inp) inp.focus();

        function checkAnswer() {
          const userVal = (inp ? inp.value.trim() : '');
          if (userVal === targetNumber) {
            playBeep(640, 'sine', 0.1, 0.2);
            level++;
            startRound();
          } else {
            endGame(userVal);
          }
        }

        if (submitBtn) submitBtn.onclick = checkAnswer;
        if (inp) {
          inp.onkeydown = (e) => {
            if (e.key === 'Enter') checkAnswer();
          };
        }
      }

      function endGame(userVal) {
        playBeep(200, 'sawtooth', 0.2, 0.2);
        const finalLevel = level;
        const best = getBest();
        const isNewBest = (finalLevel > best);
        if (isNewBest) localStorage.setItem('hivly_best_number_mem', finalLevel.toString());
        updateBestDisplay();

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-8 text-center space-y-4">
              <span class="text-xs uppercase font-bold tracking-wider text-rose-500">Wrong Number</span>
              <div class="space-y-1 text-sm text-[var(--muted)]">
                <div>Correct: <strong class="text-emerald-500 font-mono text-base">${targetNumber}</strong></div>
                <div>Your answer: <strong class="text-rose-500 font-mono text-base">${userVal || '—'}</strong></div>
              </div>
              <div class="text-4xl font-black text-[var(--ink)] tabular-nums">Level ${finalLevel}</div>
              <p class="text-xs text-[var(--muted)]">You held ${finalLevel - 1} digits in memory.</p>
              ${isNewBest ? '<div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">🏆 New Personal Best!</div>' : ''}
              <button id="num-again-btn" class="mt-4 px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm hover:opacity-90 shadow-sm transition-all">Try Again</button>
            </div>
          `;
          const againBtn = area.querySelector('#num-again-btn');
          if (againBtn) againBtn.onclick = () => {
            level = 1;
            startRound();
          };
        }
      }

      if (startBtn) startBtn.onclick = () => {
        level = 1;
        startRound();
      };
      return;
    }

    // ==========================================
    // 6. VERBAL MEMORY TEST (Seen vs New)
    // ==========================================
    if (ctx.path.includes('verbal-memory')) {
      const area = island.querySelector('.px-6.py-10, .grid.place-items-center, .overflow-hidden > :nth-child(2)') || island.querySelector('.overflow-hidden > :nth-child(2)');
      const startBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Start'));

      const defaultVocab = [
        'planet', 'window', 'bridge', 'silver', 'garden', 'forest', 'dragon', 'rocket',
        'castle', 'orange', 'guitar', 'puzzle', 'desert', 'candle', 'stream', 'shadow',
        'compass', 'feather', 'blanket', 'anchor', 'breeze', 'mirror', 'lantern', 'thunder',
        'copper', 'velvet', 'crystal', 'tunnel', 'island', 'harbor', 'voyage', 'meadow',
        'falcon', 'ribbon', 'shield', 'banner', 'fossil', 'beacon', 'valley', 'timber'
      ];
      let vocabulary = (window.HivlyWords && window.HivlyWords.words && window.HivlyWords.words.length >= 500)
        ? window.HivlyWords.words
        : defaultVocab;
      if (!window.HivlyWords || !window.HivlyWords.words || window.HivlyWords.words.length < 500) {
        fetch('/data/words-10k.json')
          .then(r => r.json())
          .then(arr => {
            if (Array.isArray(arr) && arr.length >= 500) {
              vocabulary = arr;
              if (window.HivlyWords) window.HivlyWords.words = arr;
            }
          })
          .catch(() => {});
      }

      let seenWords = new Set();
      let score = 0;
      let lives = 3;
      let currentWord = '';

      function getBestScore() {
        return parseInt(localStorage.getItem('hivly_best_verbal_mem') || '0', 10);
      }
      function updateBestDisplay() {
        const b = getBestScore();
        updateHeaderStats(`Score: ${score} | Lives: ${'❤️'.repeat(lives)}`, b ? `${b} words` : '—');
      }
      updateBestDisplay();

      function nextWord() {
        if (lives <= 0) {
          endGame();
          return;
        }

        // 50% chance of repeating seen word if we have seen words
        const seenArray = Array.from(seenWords);
        if (seenArray.length > 2 && Math.random() < 0.5) {
          currentWord = seenArray[Math.floor(Math.random() * seenArray.length)];
        } else {
          const unseen = vocabulary.filter(w => !seenWords.has(w));
          if (unseen.length === 0) {
            currentWord = vocabulary[Math.floor(Math.random() * vocabulary.length)];
          } else {
            currentWord = unseen[Math.floor(Math.random() * unseen.length)];
          }
        }

        updateBestDisplay();

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-6 text-center space-y-6 w-full max-w-sm mx-auto">
              <span class="text-xs uppercase font-bold text-[var(--muted)] tracking-wider">Have you seen this word in this run?</span>
              <div class="text-5xl font-black text-[var(--ink)] tracking-wide py-2 select-none">${currentWord}</div>
              <div class="grid grid-cols-2 gap-4 w-full">
                <button id="verbal-seen-btn" class="py-3 px-4 rounded-xl bg-[var(--tint-teal)] text-teal-800 font-bold border border-teal-200 hover:bg-teal-100 active:scale-95 transition-all">SEEN</button>
                <button id="verbal-new-btn" class="py-3 px-4 rounded-xl bg-[var(--tint-amber)] text-amber-800 font-bold border border-amber-200 hover:bg-amber-100 active:scale-95 transition-all">NEW</button>
              </div>
            </div>
          `;

          const seenBtn = area.querySelector('#verbal-seen-btn');
          const newBtn = area.querySelector('#verbal-new-btn');

          function submitAnswer(userChoseSeen) {
            const actuallySeen = seenWords.has(currentWord);
            if (userChoseSeen === actuallySeen) {
              score++;
              playBeep(620, 'sine', 0.08, 0.2);
            } else {
              lives--;
              playBeep(220, 'sawtooth', 0.15, 0.2);
            }
            seenWords.add(currentWord);
            nextWord();
          }

          if (seenBtn) seenBtn.onclick = () => submitAnswer(true);
          if (newBtn) newBtn.onclick = () => submitAnswer(false);
        }
      }

      function startGame() {
        score = 0;
        lives = 3;
        seenWords = new Set();
        nextWord();
      }

      function endGame() {
        const best = getBestScore();
        const isNewBest = (score > best);
        if (isNewBest) localStorage.setItem('hivly_best_verbal_mem', score.toString());
        updateHeaderStats(`Score: ${score}`, isNewBest ? `${score} words` : `${best} words`);

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-8 text-center space-y-4">
              <span class="text-xs uppercase font-bold tracking-wider text-rose-500">Three Slips — Game Over</span>
              <div class="text-5xl font-black text-[var(--ink)] tabular-nums">${score} <span class="text-2xl text-[var(--muted)] font-normal">words</span></div>
              <p class="text-sm text-[var(--muted)]">You tracked ${score} words in short-term working memory.</p>
              ${isNewBest ? '<div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">🏆 New Best Score!</div>' : ''}
              <button id="verbal-again-btn" class="mt-4 px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm hover:opacity-90 shadow-sm transition-all">Play Again</button>
            </div>
          `;
          const againBtn = area.querySelector('#verbal-again-btn');
          if (againBtn) againBtn.onclick = startGame;
        }
      }

      if (startBtn) startBtn.onclick = startGame;
      return;
    }

    // ==========================================
    // 7. VISUAL MEMORY TEST (Grid Flash Recall)
    // ==========================================
    if (ctx.path.includes('visual-memory')) {
      const area = island.querySelector('.px-6.py-10, .grid.place-items-center, .overflow-hidden > :nth-child(2)') || island.querySelector('.overflow-hidden > :nth-child(2)');
      const startBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Start'));

      let level = 1;
      let lives = 3;
      let targetIndices = new Set();
      let clickedIndices = new Set();
      let isFlashing = false;

      function getBestLevel() {
        return parseInt(localStorage.getItem('hivly_best_visual_mem') || '0', 10);
      }
      function updateBestDisplay() {
        const b = getBestLevel();
        updateHeaderStats(`Level ${level} | Lives: ${'❤️'.repeat(lives)}`, b ? `Level ${b}` : '—');
      }
      updateBestDisplay();

      function getGridDim() {
        if (level <= 2) return 3;
        if (level <= 5) return 4;
        if (level <= 8) return 5;
        return 6;
      }

      function getTileCount() {
        return Math.min(getGridDim() * getGridDim() - 2, 2 + level);
      }

      function renderRound() {
        if (lives <= 0) {
          endGame();
          return;
        }
        updateBestDisplay();

        const dim = getGridDim();
        const total = dim * dim;
        const targetCount = getTileCount();

        targetIndices = new Set();
        while (targetIndices.size < targetCount) {
          targetIndices.add(Math.floor(Math.random() * total));
        }
        clickedIndices = new Set();
        isFlashing = true;

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-6 text-center space-y-4">
              <span class="text-xs uppercase font-bold text-[var(--accent-deep)] tracking-wider">Level ${level} — Memorize the active tiles</span>
              <div id="vis-grid" class="grid gap-2 p-3 bg-[var(--card)] rounded-2xl border border-[var(--rule)] shadow-sm select-none" style="grid-template-columns: repeat(${dim}, minmax(0, 1fr)); width: ${dim * 54 + 24}px">
                ${Array.from({ length: total }).map((_, idx) => `
                  <button type="button" data-tile="${idx}" class="vis-tile aspect-square rounded-xl bg-[var(--editor-bg)] border border-[var(--rule)] transition-all cursor-pointer ${targetIndices.has(idx) ? '!bg-white !border-white shadow-[0_0_12px_rgba(255,255,255,0.9)]' : ''}"></button>
                `).join('')}
              </div>
            </div>
          `;

          // Reveal targets for 1.2s then turn blank
          setTimeout(() => {
            isFlashing = false;
            area.querySelectorAll('.vis-tile').forEach(t => {
              t.classList.remove('!bg-white', '!border-white', 'shadow-[0_0_12px_rgba(255,255,255,0.9)]');
            });
          }, 1200);

          area.querySelectorAll('.vis-tile').forEach(tile => {
            tile.onclick = () => {
              if (isFlashing) return;
              const idx = parseInt(tile.getAttribute('data-tile'), 10);
              if (clickedIndices.has(idx)) return;
              clickedIndices.add(idx);

              if (targetIndices.has(idx)) {
                tile.classList.add('!bg-emerald-400', '!border-emerald-300');
                playBeep(520, 'sine', 0.08, 0.15);
                if (clickedIndices.size === targetIndices.size) {
                  level++;
                  setTimeout(renderRound, 600);
                }
              } else {
                tile.classList.add('!bg-rose-500', '!border-rose-400');
                playBeep(200, 'sawtooth', 0.15, 0.2);
                lives--;
                if (lives <= 0) {
                  endGame();
                } else {
                  setTimeout(renderRound, 800);
                }
              }
            };
          });
        }
      }

      function startGame() {
        level = 1;
        lives = 3;
        renderRound();
      }

      function endGame() {
        const best = getBestLevel();
        const isNewBest = (level > best);
        if (isNewBest) localStorage.setItem('hivly_best_visual_mem', level.toString());
        updateBestDisplay();

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-8 text-center space-y-4">
              <span class="text-xs uppercase font-bold tracking-wider text-rose-500">Game Over</span>
              <div class="text-5xl font-black text-[var(--ink)] tabular-nums">Level ${level}</div>
              <p class="text-sm text-[var(--muted)]">You completed spatial patterns up to Level ${level - 1}.</p>
              ${isNewBest ? '<div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">🏆 New Best Score!</div>' : ''}
              <button id="vis-again-btn" class="mt-4 px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm hover:opacity-90 shadow-sm transition-all">Try Again</button>
            </div>
          `;
          const againBtn = area.querySelector('#vis-again-btn');
          if (againBtn) againBtn.onclick = startGame;
        }
      }

      if (startBtn) startBtn.onclick = startGame;
      return;
    }

    // ==========================================
    // 8. CHIMP TEST (Working Memory)
    // ==========================================
    if (ctx.path.includes('chimp-test')) {
      const area = island.querySelector('.px-6.py-10, .grid.place-items-center, .overflow-hidden > :nth-child(2)') || island.querySelector('.overflow-hidden > :nth-child(2)');
      const startBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Start'));

      let level = 4; // Starts with 4 numbers
      let strikes = 0;
      let nextExpected = 1;
      let numbersHidden = false;

      function getBestScore() {
        return parseInt(localStorage.getItem('hivly_best_chimp_test') || '0', 10);
      }
      function updateBestDisplay() {
        const b = getBestScore();
        updateHeaderStats(`Round ${level - 3} (${level} numbers) | Strikes: ${strikes}/3`, b ? `${b} numbers` : '—');
      }
      updateBestDisplay();

      function renderRound() {
        if (strikes >= 3) {
          endGame();
          return;
        }
        updateBestDisplay();
        nextExpected = 1;
        numbersHidden = false;

        const rows = 5;
        const cols = 8;
        const totalCells = rows * cols;

        // Choose `level` distinct positions
        const positions = new Set();
        while (positions.size < level) {
          positions.add(Math.floor(Math.random() * totalCells));
        }

        const posArray = Array.from(positions);
        const cellMap = {};
        posArray.forEach((pos, idx) => {
          cellMap[pos] = idx + 1; // number 1..level
        });

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-6 text-center space-y-4">
              <span class="text-xs uppercase font-bold text-[var(--accent-deep)] tracking-wider">Click the tiles in order 1 to ${level}</span>
              <div id="chimp-grid" class="grid grid-cols-8 gap-2 p-3 bg-[var(--card)] rounded-2xl border border-[var(--rule)] shadow-sm max-w-[440px] select-none">
                ${Array.from({ length: totalCells }).map((_, idx) => {
                  const num = cellMap[idx];
                  if (!num) return `<div class="w-full h-full min-w-[36px] min-h-[36px] aspect-square"></div>`;
                  return `
                    <button type="button" data-num="${num}" class="chimp-tile w-full h-full min-w-[36px] min-h-[36px] aspect-square rounded-xl bg-white border-2 border-gray-300 text-gray-900 font-bold text-lg flex items-center justify-center shadow-sm cursor-pointer hover:border-gray-400 active:scale-95 transition-all">
                      <span class="transition-opacity duration-150">${num}</span>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          `;

          area.querySelectorAll('.chimp-tile').forEach(tile => {
            tile.onclick = () => {
              const num = parseInt(tile.getAttribute('data-num'), 10);
              if (num === nextExpected) {
                playBeep(450 + num * 30, 'sine', 0.08, 0.15);
                tile.style.visibility = 'hidden';

                // On first hit (num 1), hide all other numbers!
                if (nextExpected === 1) {
                  numbersHidden = true;
                  area.querySelectorAll('.chimp-tile span').forEach(s => { s.style.opacity = '0'; });
                }

                nextExpected++;
                if (nextExpected > level) {
                  // Round cleared!
                  level++;
                  setTimeout(renderRound, 500);
                }
              } else {
                // Strike!
                playBeep(200, 'sawtooth', 0.2, 0.25);
                strikes++;
                if (strikes >= 3) {
                  endGame();
                } else {
                  // Reveal numbers briefly then retry round
                  area.querySelectorAll('.chimp-tile span').forEach(s => { s.style.opacity = '1'; });
                  setTimeout(renderRound, 900);
                }
              }
            };
          });
        }
      }

      function startGame() {
        level = 4;
        strikes = 0;
        renderRound();
      }

      function endGame() {
        const best = getBestScore();
        const score = Math.max(0, level - 1);
        const isNewBest = (score > best);
        if (isNewBest) localStorage.setItem('hivly_best_chimp_test', score.toString());
        updateBestDisplay();

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-8 text-center space-y-4">
              <span class="text-xs uppercase font-bold tracking-wider text-rose-500">3 Strikes — Test Over</span>
              <div class="text-5xl font-black text-[var(--ink)] tabular-nums">${score} <span class="text-2xl text-[var(--muted)] font-normal">numbers</span></div>
              <p class="text-sm text-[var(--muted)]">Chimpanzees routinely remember 9 or more numbers in this test.</p>
              ${isNewBest ? '<div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">🏆 New Best Score!</div>' : ''}
              <button id="chimp-again-btn" class="mt-4 px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm hover:opacity-90 shadow-sm transition-all">Try Again</button>
            </div>
          `;
          const againBtn = area.querySelector('#chimp-again-btn');
          if (againBtn) againBtn.onclick = startGame;
        }
      }

      if (startBtn) startBtn.onclick = startGame;
      return;
    }

    // ==========================================
    // 9. SIMON MEMORY GAME (Audio-Visual Pads)
    // ==========================================
    if (ctx.path.includes('simon')) {
      const area = island.querySelector('.px-6.py-10, .grid.place-items-center, .overflow-hidden > :nth-child(2)') || island.querySelector('.overflow-hidden > :nth-child(2)');
      const startBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Start'));

      const pads = [
        { id: 0, color: '#10b981', glow: '#34d399', freq: 329.63 }, // E4
        { id: 1, color: '#f43f5e', glow: '#fb7185', freq: 440.00 }, // A4
        { id: 2, color: '#f59e0b', glow: '#fde047', freq: 554.37 }, // C#5
        { id: 3, color: '#3b82f6', glow: '#93c5fd', freq: 659.25 }  // E5
      ];

      let sequence = [];
      let playerStep = 0;
      let isPlayingSequence = false;
      let soundEnabled = true;

      function getBestScore() {
        return parseInt(localStorage.getItem('hivly_best_simon') || '0', 10);
      }
      function updateBestDisplay() {
        const b = getBestScore();
        updateHeaderStats(`Score: ${sequence.length > 0 ? sequence.length - 1 : 0}`, b ? `Score ${b}` : '—');
      }
      updateBestDisplay();

      function flashPad(padId, duration = 300) {
        const padEl = area.querySelector(`.simon-pad[data-pad="${padId}"]`);
        const padObj = pads[padId];
        if (padEl && padObj) {
          padEl.style.backgroundColor = padObj.glow;
          padEl.style.boxShadow = `0 0 25px ${padObj.glow}`;
          if (soundEnabled) playBeep(padObj.freq, 'sine', duration / 1000, 0.25);
          setTimeout(() => {
            padEl.style.backgroundColor = padObj.color;
            padEl.style.boxShadow = '';
          }, duration);
        }
      }

      function playNextRound() {
        isPlayingSequence = true;
        playerStep = 0;
        sequence.push(Math.floor(Math.random() * 4));
        updateBestDisplay();

        let i = 0;
        function step() {
          if (i < sequence.length) {
            flashPad(sequence[i], 380);
            i++;
            setTimeout(step, 550);
          } else {
            isPlayingSequence = false;
          }
        }
        setTimeout(step, 450);
      }

      function renderBoard() {
        if (!area) return;
        area.innerHTML = `
          <div class="flex flex-col items-center justify-center p-6 text-center space-y-4">
            <div class="flex items-center gap-4 text-xs font-bold text-[var(--muted)]">
              <span>SCORE: ${sequence.length > 0 ? sequence.length - 1 : 0}</span>
              <button id="simon-mute-btn" class="px-2.5 py-1 rounded-md bg-[var(--card)] border border-[var(--rule)] text-[var(--ink)]">${soundEnabled ? '🔊 Sound: ON' : '🔇 Muted'}</button>
            </div>
            <div class="grid grid-cols-2 gap-4 p-4 bg-[var(--card)] rounded-3xl border border-[var(--rule)] shadow-sm max-w-[280px]">
              ${pads.map(p => `
                <button type="button" data-pad="${p.id}" class="simon-pad aspect-square w-28 rounded-2xl shadow-md transition-all active:scale-95 cursor-pointer" style="background-color: ${p.color};"></button>
              `).join('')}
            </div>
          </div>
        `;

        const muteBtn = area.querySelector('#simon-mute-btn');
        if (muteBtn) {
          muteBtn.onclick = () => {
            soundEnabled = !soundEnabled;
            muteBtn.textContent = soundEnabled ? '🔊 Sound: ON' : '🔇 Muted';
          };
        }

        area.querySelectorAll('.simon-pad').forEach(btn => {
          btn.onclick = () => {
            if (isPlayingSequence) return;
            const padId = parseInt(btn.getAttribute('data-pad'), 10);
            flashPad(padId, 250);

            if (padId === sequence[playerStep]) {
              playerStep++;
              if (playerStep >= sequence.length) {
                setTimeout(playNextRound, 700);
              }
            } else {
              endGame();
            }
          };
        });
      }

      function startGame() {
        sequence = [];
        playerStep = 0;
        renderBoard();
        playNextRound();
      }

      function endGame() {
        if (soundEnabled) playBeep(180, 'sawtooth', 0.4, 0.3);
        const finalScore = Math.max(0, sequence.length - 1);
        const best = getBestScore();
        const isNewBest = (finalScore > best);
        if (isNewBest) localStorage.setItem('hivly_best_simon', finalScore.toString());
        updateBestDisplay();

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-8 text-center space-y-4">
              <span class="text-xs uppercase font-bold tracking-wider text-rose-500">Game Over</span>
              <div class="text-5xl font-black text-[var(--ink)] tabular-nums">${finalScore} <span class="text-2xl text-[var(--muted)] font-normal">steps</span></div>
              <p class="text-sm text-[var(--muted)]">You memorized a pattern of ${finalScore} steps.</p>
              ${isNewBest ? '<div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">🏆 New Best Score!</div>' : ''}
              <button id="simon-again-btn" class="mt-4 px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm hover:opacity-90 shadow-sm transition-all">Play Again</button>
            </div>
          `;
          const againBtn = area.querySelector('#simon-again-btn');
          if (againBtn) againBtn.onclick = startGame;
        }
      }

      if (startBtn) startBtn.onclick = startGame;
      return;
    }

    // ==========================================
    // 10. DUAL N-BACK (Working Memory Drill)
    // ==========================================
    if (ctx.path.includes('dual-n-back')) {
      const area = island.querySelector('.px-6.py-10, .grid.place-items-center, .overflow-hidden > :nth-child(2)') || island.querySelector('.overflow-hidden > :nth-child(2)');
      const startBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Start'));

      let nBack = 2; // Default N=2
      const nBackBtns = Array.from(island.querySelectorAll('button')).filter(b => /-back/i.test((b.textContent || '').trim()));
      nBackBtns.forEach(btn => {
        btn.onclick = () => {
          const val = parseInt((btn.textContent || '').replace(/\D/g, ''), 10);
          if (val) nBack = val;
          nBackBtns.forEach(b => {
            const active = b === btn;
            b.className = active ? 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]' : 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          });
          updateBestDisplay();
        };
      });
      const letters = ['C', 'H', 'K', 'L', 'Q', 'R', 'S', 'T'];
      const totalTrials = 20;

      let trials = [];
      let currentTrialIndex = 0;
      let posHits = 0;
      let posMisses = 0;
      let soundHits = 0;
      let soundMisses = 0;
      let intervalId = null;

      function getBestScore() {
        return parseInt(localStorage.getItem('hivly_best_dual_n_back') || '0', 10);
      }
      function updateBestDisplay() {
        const b = getBestScore();
        updateHeaderStats(`Trial ${currentTrialIndex}/${totalTrials} (N=${nBack})`, b ? `${b}%` : '—');
      }
      updateBestDisplay();

      function speakLetter(char) {
        try {
          if ('speechSynthesis' in window) {
            const u = new SpeechSynthesisUtterance(char.toLowerCase());
            u.rate = 1.1;
            window.speechSynthesis.speak(u);
          } else {
            playBeep(440, 'sine', 0.15, 0.2);
          }
        } catch (e) {
          playBeep(440, 'sine', 0.15, 0.2);
        }
      }

      function runTrial() {
        if (currentTrialIndex >= totalTrials) {
          clearInterval(intervalId);
          endGame();
          return;
        }

        // Generate trial
        const pos = Math.floor(Math.random() * 8);
        const letter = letters[Math.floor(Math.random() * letters.length)];
        trials.push({ pos, letter, userPosMatch: false, userSoundMatch: false });
        currentTrialIndex++;
        updateBestDisplay();

        // Highlight grid position & speak letter
        const posTile = area.querySelector(`.dnb-tile[data-pos="${pos}"]`);
        if (posTile) {
          posTile.classList.add('!bg-blue-500', '!border-blue-400', 'shadow-[0_0_15px_rgba(59,130,246,0.8)]');
          setTimeout(() => {
            posTile.classList.remove('!bg-blue-500', '!border-blue-400', 'shadow-[0_0_15px_rgba(59,130,246,0.8)]');
          }, 900);
        }
        speakLetter(letter);

        const letterBadge = area.querySelector('#dnb-letter-badge');
        if (letterBadge) {
          letterBadge.textContent = letter;
          setTimeout(() => { if (letterBadge) letterBadge.textContent = '·'; }, 900);
        }
      }

      function startGame() {
        currentTrialIndex = 0;
        trials = [];
        posHits = 0;
        posMisses = 0;
        soundHits = 0;
        soundMisses = 0;

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-6 text-center space-y-4">
              <div class="flex items-center gap-3">
                <span class="text-xs uppercase font-bold text-[var(--accent-deep)]">N = ${nBack}</span>
                <span id="dnb-letter-badge" class="px-2 py-0.5 rounded bg-[var(--card)] border border-[var(--rule)] font-mono font-bold text-sm text-[var(--ink)]">·</span>
              </div>
              <div class="grid grid-cols-3 gap-2.5 p-3 bg-[var(--card)] rounded-2xl border border-[var(--rule)] shadow-sm max-w-[260px] select-none">
                ${[0, 1, 2, 7, 8, 3, 6, 5, 4].map((p, idx) => {
                  if (p === 8) {
                    return `<div class="aspect-square w-16 rounded-xl bg-[var(--card)] flex items-center justify-center text-xs font-bold text-[var(--muted)]">N=${nBack}</div>`;
                  }
                  return `<div data-pos="${p}" class="dnb-tile aspect-square w-16 rounded-xl bg-[var(--editor-bg)] border border-[var(--rule)] transition-all"></div>`;
                }).join('')}
              </div>
              <div class="flex items-center gap-3 w-full max-w-sm mt-2">
                <button id="dnb-pos-btn" class="flex-1 py-3 rounded-xl bg-[var(--tint-teal)] text-teal-800 font-bold border border-teal-200 active:scale-95 text-xs sm:text-sm">Position Match (A)</button>
                <button id="dnb-sound-btn" class="flex-1 py-3 rounded-xl bg-[var(--tint-amber)] text-amber-800 font-bold border border-amber-200 active:scale-95 text-xs sm:text-sm">Sound Match (L)</button>
              </div>
            </div>
          `;

          const posBtn = area.querySelector('#dnb-pos-btn');
          const soundBtn = area.querySelector('#dnb-sound-btn');

          function onPosMatch() {
            if (currentTrialIndex > nBack) {
              const current = trials[currentTrialIndex - 1];
              const prev = trials[currentTrialIndex - 1 - nBack];
              if (current && prev && current.pos === prev.pos) posHits++;
              else posMisses++;
              playBeep(580, 'sine', 0.08, 0.15);
            }
          }

          function onSoundMatch() {
            if (currentTrialIndex > nBack) {
              const current = trials[currentTrialIndex - 1];
              const prev = trials[currentTrialIndex - 1 - nBack];
              if (current && prev && current.letter === prev.letter) soundHits++;
              else soundMisses++;
              playBeep(580, 'sine', 0.08, 0.15);
            }
          }

          if (posBtn) posBtn.onclick = onPosMatch;
          if (soundBtn) soundBtn.onclick = onSoundMatch;

          window.onkeydown = (e) => {
            if (e.key === 'a' || e.key === 'A') onPosMatch();
            if (e.key === 'l' || e.key === 'L') onSoundMatch();
          };

          runTrial();
          intervalId = setInterval(runTrial, 2600);
        }
      }

      function endGame() {
        window.onkeydown = null;
        const totalPossibleMatches = Math.max(1, (totalTrials - nBack) * 2);
        const scorePct = Math.min(100, Math.round(((posHits + soundHits) / totalPossibleMatches) * 100));
        const best = getBestScore();
        const isNewBest = (scorePct > best);
        if (isNewBest) localStorage.setItem('hivly_best_dual_n_back', scorePct.toString());
        updateBestDisplay();

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-8 text-center space-y-4">
              <span class="text-xs uppercase font-bold tracking-wider text-[var(--accent-deep)]">Training Completed</span>
              <div class="text-5xl font-black text-[var(--ink)] tabular-nums">${scorePct}%</div>
              <p class="text-sm text-[var(--muted)]">Position matches: ${posHits} hits | Sound matches: ${soundHits} hits</p>
              ${isNewBest ? '<div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">🏆 New Best Accuracy!</div>' : ''}
              <button id="dnb-again-btn" class="mt-4 px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm hover:opacity-90 shadow-sm transition-all">Train Again</button>
            </div>
          `;
          const againBtn = area.querySelector('#dnb-again-btn');
          if (againBtn) againBtn.onclick = startGame;
        }
      }

      if (startBtn) startBtn.onclick = startGame;
      return;
    }

    // ==========================================
    // 11. SCHULTE TABLE (Focus & Peripheral Vision)
    // ==========================================
    if (ctx.path.includes('schulte-table')) {
      const area = island.querySelector('.px-6.py-10, .grid.place-items-center, .overflow-hidden > :nth-child(2)') || island.querySelector('.overflow-hidden > :nth-child(2)');
      const startBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Start'));

      let nextExpected = 1;
      let startTime = 0;
      let isPlaying = false;

      function getBestTime() {
        return parseFloat(localStorage.getItem('hivly_best_schulte') || '0');
      }
      function updateBestDisplay() {
        const b = getBestTime();
        updateHeaderStats(isPlaying ? `Find: ${nextExpected} / 25` : '25 numbers', b ? `${b.toFixed(2)}s` : '—');
      }
      updateBestDisplay();

      function startGame() {
        nextExpected = 1;
        isPlaying = true;
        startTime = 0;

        const nums = Array.from({ length: 25 }, (_, i) => i + 1);
        // Shuffle
        for (let i = nums.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [nums[i], nums[j]] = [nums[j], nums[i]];
        }

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-6 text-center space-y-4">
              <span id="schulte-target-badge" class="text-sm font-bold text-[var(--accent-deep)] tracking-wider">Find: 1</span>
              <div class="grid grid-cols-5 gap-2 p-3 bg-[var(--card)] rounded-2xl border border-[var(--rule)] shadow-sm max-w-[340px] select-none">
                ${nums.map(n => `
                  <button type="button" data-val="${n}" class="schulte-btn aspect-square rounded-xl bg-[var(--editor-bg)] border border-[var(--rule)] font-black text-xl text-[var(--ink)] hover:bg-[var(--tint-teal)] active:scale-95 transition-all flex items-center justify-center cursor-pointer">
                    ${n}
                  </button>
                `).join('')}
              </div>
            </div>
          `;

          const targetBadge = area.querySelector('#schulte-target-badge');

          area.querySelectorAll('.schulte-btn').forEach(btn => {
            btn.onclick = () => {
              const val = parseInt(btn.getAttribute('data-val'), 10);
              if (val === nextExpected) {
                if (nextExpected === 1) startTime = performance.now();
                playBeep(400 + val * 20, 'sine', 0.06, 0.15);
                btn.classList.add('!bg-emerald-500', '!text-white', '!border-emerald-600', 'opacity-60');
                nextExpected++;
                if (targetBadge) targetBadge.textContent = `Find: ${nextExpected}`;
                updateBestDisplay();

                if (nextExpected > 25) {
                  endGame();
                }
              } else {
                playBeep(200, 'sawtooth', 0.1, 0.2);
              }
            };
          });
        }
      }

      function endGame() {
        isPlaying = false;
        const elapsedSec = (performance.now() - startTime) / 1000;
        const best = getBestTime();
        const isNewBest = (!best || elapsedSec < best);
        if (isNewBest) localStorage.setItem('hivly_best_schulte', elapsedSec.toString());
        updateBestDisplay();

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-8 text-center space-y-4">
              <span class="text-xs uppercase font-bold tracking-wider text-[var(--accent-deep)]">Sweep Complete</span>
              <div class="text-5xl font-black text-[var(--ink)] tabular-nums">${elapsedSec.toFixed(2)} <span class="text-2xl text-[var(--muted)] font-normal">seconds</span></div>
              <p class="text-sm text-[var(--muted)]">All 25 numbers tapped in sequence.</p>
              ${isNewBest ? '<div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">🏆 New Best Time!</div>' : ''}
              <button id="schulte-again-btn" class="mt-4 px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm hover:opacity-90 shadow-sm transition-all">Try Again</button>
            </div>
          `;
          const againBtn = area.querySelector('#schulte-again-btn');
          if (againBtn) againBtn.onclick = startGame;
        }
      }

      if (startBtn) startBtn.onclick = startGame;
      return;
    }

    // ==========================================
    // 12. MEMORY MATCH GAME (Pairs Concentration)
    // ==========================================
    if (ctx.path.includes('/brain/memory-match') || (ctx.path.includes('memory-match') && !ctx.path.includes('/game/'))) {
      const area = island.querySelector('.px-6.py-10, .grid.place-items-center, .overflow-hidden > :nth-child(2)') || island.querySelector('.overflow-hidden > :nth-child(2)');
      const startBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Start'));

      const icons = ['🌟', '🍕', '🚀', '🎮', '🎨', '🌈', '⚡', '🍀', '🐱', '⚽', '💎', '🔔', '🌺', '🎯', '🎸', '🎲', '🧩', '🔥'];
      let cards = [];
      let flippedCards = [];
      let matchedCount = 0;
      let totalPairs = 8;
      let moves = 0;
      let startTime = 0;
      let lockBoard = false;
      let difficulty = 'Medium';

      const diffBtns = Array.from(island.querySelectorAll('button')).filter(b => /^(Easy|Medium|Hard)$/i.test((b.textContent || '').trim()));
      diffBtns.forEach(btn => {
        btn.onclick = () => {
          difficulty = btn.textContent.trim();
          diffBtns.forEach(b => {
            const active = b.textContent.trim().toLowerCase() === difficulty.toLowerCase();
            b.className = active ? 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]' : 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          });
        };
      });

      function getBestMoves() {
        return parseInt(localStorage.getItem('hivly_best_memory_match') || '0', 10);
      }
      function updateBestDisplay() {
        const b = getBestMoves();
        updateHeaderStats(`Moves: ${moves}`, b ? `${b} moves` : '—');
      }
      updateBestDisplay();

      function startGame() {
        moves = 0;
        matchedCount = 0;
        flippedCards = [];
        lockBoard = false;
        startTime = performance.now();

        let gridColsClass = 'grid-cols-4';
        let maxW = 'max-w-[320px]';
        if (difficulty.toLowerCase() === 'easy') {
          totalPairs = 6;
          gridColsClass = 'grid-cols-3 sm:grid-cols-4';
          maxW = 'max-w-[320px]';
        } else if (difficulty.toLowerCase() === 'hard') {
          totalPairs = 12;
          gridColsClass = 'grid-cols-4 sm:grid-cols-6';
          maxW = 'max-w-[480px]';
        } else {
          totalPairs = 8;
          gridColsClass = 'grid-cols-4';
          maxW = 'max-w-[320px]';
        }

        const chosen = icons.slice(0, totalPairs);
        cards = [...chosen, ...chosen];
        for (let i = cards.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [cards[i], cards[j]] = [cards[j], cards[i]];
        }

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-6 text-center space-y-4">
              <div class="flex items-center gap-4 text-xs font-bold text-[var(--muted)]">
                <span id="match-moves-span">MOVES: 0</span>
                <span id="match-pairs-span">PAIRS: 0 / ${totalPairs}</span>
              </div>
              <div class="grid ${gridColsClass} gap-2.5 p-3 bg-[var(--card)] rounded-2xl border border-[var(--rule)] shadow-sm ${maxW} select-none">
                ${cards.map((icon, idx) => `
                  <button type="button" data-idx="${idx}" class="match-card aspect-square min-w-[44px] min-h-[44px] sm:w-16 sm:h-16 rounded-xl bg-[var(--editor-bg)] border border-[var(--rule)] font-bold text-xl sm:text-2xl flex items-center justify-center cursor-pointer shadow-sm active:scale-95 transition-all">
                    <span class="hidden">${icon}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          `;

          const movesSpan = area.querySelector('#match-moves-span');
          const pairsSpan = area.querySelector('#match-pairs-span');
          const cardBtns = area.querySelectorAll('.match-card');

          cardBtns.forEach(cardBtn => {
            cardBtn.onclick = () => {
              if (lockBoard) return;
              const idx = parseInt(cardBtn.getAttribute('data-idx'), 10);
              const span = cardBtn.querySelector('span');
              if (!span.classList.contains('hidden')) return;

              span.classList.remove('hidden');
              cardBtn.classList.add('!bg-white', '!border-gray-300');
              playBeep(450, 'sine', 0.08, 0.15);
              flippedCards.push({ cardBtn, idx, val: cards[idx] });

              if (flippedCards.length === 2) {
                moves++;
                if (movesSpan) movesSpan.textContent = `MOVES: ${moves}`;
                updateBestDisplay();

                const [c1, c2] = flippedCards;
                if (c1.val === c2.val) {
                  playBeep(680, 'sine', 0.15, 0.2);
                  matchedCount++;
                  if (pairsSpan) pairsSpan.textContent = `PAIRS: ${matchedCount} / ${totalPairs}`;
                  c1.cardBtn.classList.add('!bg-emerald-100', '!border-emerald-300');
                  c2.cardBtn.classList.add('!bg-emerald-100', '!border-emerald-300');
                  flippedCards = [];
                  if (matchedCount === totalPairs) {
                    endGame();
                  }
                } else {
                  lockBoard = true;
                  setTimeout(() => {
                    c1.cardBtn.querySelector('span').classList.add('hidden');
                    c2.cardBtn.querySelector('span').classList.add('hidden');
                    c1.cardBtn.classList.remove('!bg-white', '!border-gray-300');
                    c2.cardBtn.classList.remove('!bg-white', '!border-gray-300');
                    flippedCards = [];
                    lockBoard = false;
                  }, 700);
                }
              }
            };
          });
        }
      }

      function endGame() {
        const elapsedSec = ((performance.now() - startTime) / 1000).toFixed(1);
        const best = getBestMoves();
        const isNewBest = (!best || moves < best);
        if (isNewBest) localStorage.setItem('hivly_best_memory_match', moves.toString());
        updateBestDisplay();

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-8 text-center space-y-4">
              <span class="text-xs uppercase font-bold tracking-wider text-[var(--accent-deep)]">All Pairs Matched</span>
              <div class="text-5xl font-black text-[var(--ink)] tabular-nums">${moves} <span class="text-2xl text-[var(--muted)] font-normal">moves</span></div>
              <p class="text-sm text-[var(--muted)]">Cleared ${totalPairs} pairs in ${elapsedSec}s.</p>
              ${isNewBest ? '<div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">🏆 New Personal Best!</div>' : ''}
              <button id="match-again-btn" class="mt-4 px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm hover:opacity-90 shadow-sm transition-all">Play Again</button>
            </div>
          `;
          const againBtn = area.querySelector('#match-again-btn');
          if (againBtn) againBtn.onclick = startGame;
        }
      }

      if (startBtn) startBtn.onclick = startGame;
      return;
    }

    // ==========================================
    // 13. MENTAL MATH TEST (60s Rapid Problems)
    // ==========================================
    if (ctx.path.includes('mental-math-test')) {
      const area = island.querySelector('.px-6.py-10, .grid.place-items-center, .overflow-hidden > :nth-child(2)') || island.querySelector('.overflow-hidden > :nth-child(2)');
      const startBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Start'));

      let difficulty = 'easy'; // 'easy' | 'medium' | 'hard'
      let timeLeft = 60;
      let timerId = null;
      let correct = 0;
      let currentAns = 0;

      const diffBtns = Array.from(island.querySelectorAll('.border-b button, .flex.flex-wrap button')).filter(b => /^(Easy|Medium|Hard)$/i.test((b.textContent || '').trim()));
      diffBtns.forEach(btn => {
        btn.onclick = () => {
          difficulty = btn.textContent.trim().toLowerCase();
          diffBtns.forEach(b => {
            const active = b === btn;
            b.setAttribute('aria-pressed', active ? 'true' : 'false');
            b.className = active
              ? 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]'
              : 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          });
          updateBestDisplay();
          if (timerId) {
            nextQuestion();
          }
        };
      });

      function getBestScore() {
        return parseInt(localStorage.getItem('hivly_best_mental_math_' + difficulty) || '0', 10);
      }
      function updateBestDisplay() {
        const b = getBestScore();
        const headerStat = island.querySelector('.border-b strong, .border-b span strong');
        if (headerStat) headerStat.textContent = b ? `${b} solved (${difficulty})` : '—';
      }
      updateBestDisplay();

      function generateProblem() {
        let ops = ['+', '-'];
        if (difficulty === 'medium') ops = ['+', '-', '×'];
        else if (difficulty === 'hard') ops = ['+', '-', '×', '÷'];

        const op = ops[Math.floor(Math.random() * ops.length)];
        let n1, n2;

        if (op === '+') {
          if (difficulty === 'easy') {
            n1 = Math.floor(Math.random() * 25) + 3;
            n2 = Math.floor(Math.random() * 25) + 3;
          } else if (difficulty === 'medium') {
            n1 = Math.floor(Math.random() * 65) + 10;
            n2 = Math.floor(Math.random() * 65) + 10;
          } else {
            n1 = Math.floor(Math.random() * 250) + 50;
            n2 = Math.floor(Math.random() * 250) + 50;
          }
          currentAns = n1 + n2;
        } else if (op === '-') {
          if (difficulty === 'easy') {
            n1 = Math.floor(Math.random() * 35) + 10;
            n2 = Math.floor(Math.random() * (n1 - 3)) + 2;
          } else if (difficulty === 'medium') {
            n1 = Math.floor(Math.random() * 90) + 15;
            n2 = Math.floor(Math.random() * (n1 - 10)) + 5;
          } else {
            n1 = Math.floor(Math.random() * 450) + 50;
            n2 = Math.floor(Math.random() * (n1 - 25)) + 15;
          }
          currentAns = n1 - n2;
        } else if (op === '×') {
          if (difficulty === 'medium') {
            n1 = Math.floor(Math.random() * 11) + 2;
            n2 = Math.floor(Math.random() * 11) + 2;
          } else {
            n1 = Math.floor(Math.random() * 15) + 3;
            n2 = Math.floor(Math.random() * 14) + 3;
          }
          currentAns = n1 * n2;
        } else {
          // Division (clean whole numbers)
          const divisor = Math.floor(Math.random() * 11) + 2;
          currentAns = Math.floor(Math.random() * 12) + 2;
          n1 = currentAns * divisor;
          n2 = divisor;
        }
        return `${n1} ${op} ${n2}`;
      }

      function nextQuestion() {
        const problemStr = generateProblem();
        const probEl = area.querySelector('#math-prob-text');
        const inp = area.querySelector('#math-ans-input');
        if (probEl) probEl.textContent = `${problemStr} = ?`;
        if (inp) {
          inp.value = '';
          inp.focus();
        }
      }

      function startGame() {
        timeLeft = 60;
        correct = 0;
        updateBestDisplay();

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-6 text-center space-y-4 w-full max-w-sm mx-auto">
              <div class="flex items-center justify-between w-full text-xs font-bold text-[var(--muted)]">
                <span id="math-time-badge" class="px-2.5 py-1 rounded bg-rose-50 text-rose-700 border border-rose-200">⏳ 60s</span>
                <span id="math-score-badge">SOLVED: 0</span>
              </div>
              <div id="math-prob-text" class="text-5xl font-black text-[var(--ink)] py-2 select-none">...</div>
              <input id="math-ans-input" type="number" class="w-full px-4 py-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center text-3xl font-extrabold focus:outline-none focus:ring-2 focus:ring-[var(--accent)]" autofocus />
            </div>
          `;

          const timeBadge = area.querySelector('#math-time-badge');
          const scoreBadge = area.querySelector('#math-score-badge');
          const inp = area.querySelector('#math-ans-input');

          inp.oninput = () => {
            const val = parseInt(inp.value.trim(), 10);
            if (val === currentAns) {
              correct++;
              playBeep(640, 'sine', 0.08, 0.2);
              if (scoreBadge) scoreBadge.textContent = `SOLVED: ${correct}`;
              nextQuestion();
            }
          };

          nextQuestion();

          clearInterval(timerId);
          timerId = setInterval(() => {
            timeLeft--;
            if (timeBadge) timeBadge.textContent = `⏳ ${timeLeft}s`;
            if (timeLeft <= 0) {
              clearInterval(timerId);
              endGame();
            }
          }, 1000);
        }
      }

      function endGame() {
        clearInterval(timerId);
        playBeep(220, 'sawtooth', 0.2, 0.2);
        const best = getBestScore();
        const isNewBest = (correct > best);
        if (isNewBest) localStorage.setItem('hivly_best_mental_math_' + difficulty, correct.toString());
        updateBestDisplay();

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-8 text-center space-y-4">
              <span class="text-xs uppercase font-bold tracking-wider text-[var(--accent-deep)]">Time is Up! (${difficulty.toUpperCase()})</span>
              <div class="text-5xl font-black text-[var(--ink)]">${correct} <span class="text-2xl text-[var(--muted)] font-normal">problems</span></div>
              <p class="text-sm text-[var(--muted)]">Solved correctly in 60 seconds on ${difficulty} mode.</p>
              ${isNewBest ? '<div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">🏆 New Best Score!</div>' : ''}
              <button id="math-again-btn" class="mt-4 px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm hover:opacity-90 shadow-sm transition-all">Try Again</button>
            </div>
          `;
          const againBtn = area.querySelector('#math-again-btn');
          if (againBtn) againBtn.onclick = startGame;
        }
      }

      if (startBtn) startBtn.onclick = startGame;
      return;
    }

    // ==========================================
    // 14. TRAIL MAKING TEST (Part A: 1 to 12)
    // ==========================================
    if (ctx.path.includes('trail-making-test')) {
      const area = island.querySelector('.px-6.py-10, .grid.place-items-center, .overflow-hidden > :nth-child(2)') || island.querySelector('.overflow-hidden > :nth-child(2)');
      const startBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Start'));

      let nextExpected = 1;
      let startTime = 0;
      let isPlaying = false;
      const totalNodes = 12;

      function getBestTime() {
        return parseFloat(localStorage.getItem('hivly_best_trail_making') || '0');
      }
      function updateBestDisplay() {
        const b = getBestTime();
        updateHeaderStats(isPlaying ? `Next: ${nextExpected}` : '12 nodes', b ? `${b.toFixed(2)}s` : '—');
      }
      updateBestDisplay();

      function startGame() {
        nextExpected = 1;
        isPlaying = true;
        startTime = 0;

        // Generate 12 scattered positions avoiding overlaps
        const positions = [];
        const width = 340;
        const height = 300;
        const pad = 30;

        for (let i = 0; i < totalNodes; i++) {
          let x, y, tooClose;
          let attempts = 0;
          do {
            x = pad + Math.random() * (width - pad * 2);
            y = pad + Math.random() * (height - pad * 2);
            tooClose = positions.some(p => Math.hypot(p.x - x, p.y - y) < 48);
            attempts++;
          } while (tooClose && attempts < 50);
          positions.push({ x: Math.round(x), y: Math.round(y), num: i + 1 });
        }

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-6 text-center space-y-4 select-none">
              <span id="trail-target-badge" class="text-sm font-bold text-[var(--accent-deep)] tracking-wider">Tap in order: 1 to 12</span>
              <div id="trail-canvas" class="relative w-[340px] h-[300px] bg-[var(--card)] rounded-2xl border border-[var(--rule)] shadow-sm overflow-hidden">
                <svg id="trail-lines" class="absolute inset-0 w-full h-full pointer-events-none"></svg>
                ${positions.map(p => `
                  <button type="button" data-num="${p.num}" class="trail-node absolute w-10 h-10 -ml-5 -mt-5 rounded-full bg-[var(--editor-bg)] border-2 border-[var(--rule)] font-black text-sm text-[var(--ink)] flex items-center justify-center shadow-sm hover:border-[var(--accent)] active:scale-95 transition-all cursor-pointer" style="left: ${p.x}px; top: ${p.y}px;">
                    ${p.num}
                  </button>
                `).join('')}
              </div>
            </div>
          `;

          const targetBadge = area.querySelector('#trail-target-badge');
          const linesSvg = area.querySelector('#trail-lines');
          let prevPos = null;

          area.querySelectorAll('.trail-node').forEach(btn => {
            btn.onclick = () => {
              const num = parseInt(btn.getAttribute('data-num'), 10);
              if (num === nextExpected) {
                if (nextExpected === 1) startTime = performance.now();
                playBeep(450 + num * 25, 'sine', 0.08, 0.15);
                btn.style.backgroundColor = '#10b981';
                btn.style.color = '#ffffff';
                btn.style.borderColor = '#059669';

                const curPos = positions.find(p => p.num === num);
                if (prevPos && curPos && linesSvg) {
                  const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                  line.setAttribute('x1', prevPos.x);
                  line.setAttribute('y1', prevPos.y);
                  line.setAttribute('x2', curPos.x);
                  line.setAttribute('y2', curPos.y);
                  line.setAttribute('stroke', '#10b981');
                  line.setAttribute('stroke-width', '3');
                  linesSvg.appendChild(line);
                }
                prevPos = curPos;

                nextExpected++;
                if (targetBadge) targetBadge.textContent = `Next: ${nextExpected}`;
                updateBestDisplay();

                if (nextExpected > totalNodes) {
                  endGame();
                }
              } else {
                playBeep(200, 'sawtooth', 0.1, 0.2);
              }
            };
          });
        }
      }

      function endGame() {
        isPlaying = false;
        const elapsedSec = (performance.now() - startTime) / 1000;
        const best = getBestTime();
        const isNewBest = (!best || elapsedSec < best);
        if (isNewBest) localStorage.setItem('hivly_best_trail_making', elapsedSec.toString());
        updateBestDisplay();

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-8 text-center space-y-4">
              <span class="text-xs uppercase font-bold tracking-wider text-[var(--accent-deep)]">Trail Completed</span>
              <div class="text-5xl font-black text-[var(--ink)] tabular-nums">${elapsedSec.toFixed(2)} <span class="text-2xl text-[var(--muted)] font-normal">seconds</span></div>
              <p class="text-sm text-[var(--muted)]">Connected 12 nodes in sequence.</p>
              ${isNewBest ? '<div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">🏆 New Best Time!</div>' : ''}
              <button id="trail-again-btn" class="mt-4 px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm hover:opacity-90 shadow-sm transition-all">Try Again</button>
            </div>
          `;
          const againBtn = area.querySelector('#trail-again-btn');
          if (againBtn) againBtn.onclick = startGame;
        }
      }

      if (startBtn) startBtn.onclick = startGame;
      return;
    }

    // ==========================================
    // 14B. COUNTDOWN NUMBERS GAME (Authentic Workbench & Solver)
    // ==========================================
    if (ctx.path.includes('countdown-numbers-game')) {
      const targetEl = island.querySelector('#cnd-target');
      const tilesRow = island.querySelector('#cnd-tiles-row');
      const opBtns = Array.from(island.querySelectorAll('.cnd-op-btn'));
      const largeBtns = Array.from(island.querySelectorAll('.cnd-large-btn'));
      const dealBtn = island.querySelector('#cnd-deal-btn');
      const timerBtn = island.querySelector('#cnd-timer-btn');
      const clockBox = island.querySelector('#cnd-clock-box');
      const clockEl = island.querySelector('#cnd-clock');
      const historyEl = island.querySelector('#cnd-history');
      const undoBtn = island.querySelector('#cnd-undo-btn');
      const resetBtn = island.querySelector('#cnd-reset-btn');
      const solveBtn = island.querySelector('#cnd-solve-btn');
      const solutionBox = island.querySelector('#cnd-solution-box');
      const statusMsg = island.querySelector('#cnd-status-msg');

      let numLarge = 1;
      let target = 0;
      let initialTiles = [];
      let currentTiles = [];
      let history = [];
      let selectedTileIdx = null;
      let selectedOp = null;
      let clockSeconds = 30;
      let clockTimer = null;

      const LARGE_POOL = [25, 50, 75, 100];
      const SMALL_POOL = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10];

      largeBtns.forEach(btn => {
        btn.onclick = () => {
          numLarge = parseInt(btn.getAttribute('data-large') || '1', 10);
          largeBtns.forEach(b => {
            const active = b === btn;
            b.className = active
              ? 'cnd-large-btn rounded-md px-2.5 py-1 text-xs font-semibold bg-[var(--accent)] text-[var(--accent-ink)]'
              : 'cnd-large-btn rounded-md px-2.5 py-1 text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)]';
          });
          dealNumbers();
        };
      });

      function dealNumbers() {
        target = Math.floor(Math.random() * 899) + 101;
        if (targetEl) targetEl.textContent = target.toString();

        const shuffledLarge = [...LARGE_POOL].sort(() => Math.random() - 0.5);
        const pickedLarge = shuffledLarge.slice(0, numLarge);

        const shuffledSmall = [...SMALL_POOL].sort(() => Math.random() - 0.5);
        const pickedSmall = shuffledSmall.slice(0, 6 - numLarge);

        initialTiles = [...pickedLarge, ...pickedSmall].sort((a, b) => b - a);
        currentTiles = [...initialTiles];
        history = [];
        selectedTileIdx = null;
        selectedOp = null;
        if (solutionBox) { solutionBox.classList.add('hidden'); solutionBox.innerHTML = ''; }
        if (statusMsg) statusMsg.textContent = '';
        renderBoard();
      }

      function renderBoard() {
        if (!tilesRow) return;
        tilesRow.innerHTML = currentTiles.map((n, idx) => {
          const isSelected = (idx === selectedTileIdx);
          const isTarget = (n === target);
          let bgClass = isTarget ? 'bg-emerald-500 text-white border-emerald-600 shadow-md ring-2 ring-emerald-400'
            : isSelected ? 'bg-[var(--accent)] text-[var(--accent-ink)] ring-2 ring-[var(--accent)]'
            : 'bg-[var(--card)] text-[var(--ink)] border-[var(--rule)] hover:border-[var(--accent)]';
          return `
            <button type="button" data-tile-idx="${idx}" class="cnd-tile h-16 sm:h-20 rounded-2xl border-2 font-black text-xl sm:text-2xl shadow-sm flex items-center justify-center transition-all cursor-pointer active:scale-95 ${bgClass}">
              ${n}
            </button>
          `;
        }).join('');

        tilesRow.querySelectorAll('.cnd-tile').forEach(tileBtn => {
          tileBtn.onclick = () => {
            const idx = parseInt(tileBtn.getAttribute('data-tile-idx'), 10);
            handleTileClick(idx);
          };
        });

        opBtns.forEach(btn => {
          const op = btn.getAttribute('data-op');
          if (op === selectedOp) {
            btn.classList.add('bg-[var(--accent)]', 'text-[var(--accent-ink)]', 'ring-2');
          } else {
            btn.classList.remove('bg-[var(--accent)]', 'text-[var(--accent-ink)]', 'ring-2');
          }
        });

        if (historyEl) {
          if (!history.length) {
            historyEl.innerHTML = '<span class="text-xs text-[var(--muted)]">No calculations made yet.</span>';
          } else {
            historyEl.innerHTML = history.map((h, i) => `
              <div class="flex items-center justify-between text-xs py-0.5 border-b border-[var(--rule)]/50 last:border-0">
                <span>Step ${i + 1}: <strong class="text-[var(--ink)]">${h.expr}</strong></span>
                <span class="text-emerald-600 font-bold">= ${h.result}</span>
              </div>
            `).join('');
          }
        }

        if (currentTiles.includes(target)) {
          playBeep(660, 'sine', 0.15, 0.2);
          setTimeout(() => playBeep(880, 'sine', 0.25, 0.25), 150);
          if (statusMsg) statusMsg.innerHTML = '<span class="text-emerald-600 font-black">🎉 TARGET REACHED EXACTLY!</span>';
        }
      }

      function handleTileClick(idx) {
        if (selectedTileIdx === null) {
          selectedTileIdx = idx;
          if (statusMsg) statusMsg.textContent = `Selected ${currentTiles[idx]}. Choose operator (+, −, ×, ÷).`;
          renderBoard();
          return;
        }

        if (selectedTileIdx === idx && selectedOp === null) {
          selectedTileIdx = null;
          if (statusMsg) statusMsg.textContent = '';
          renderBoard();
          return;
        }

        if (selectedOp === null) {
          selectedTileIdx = idx;
          if (statusMsg) statusMsg.textContent = `Selected ${currentTiles[idx]}. Choose operator (+, −, ×, ÷).`;
          renderBoard();
          return;
        }

        const a = currentTiles[selectedTileIdx];
        const b = currentTiles[idx];
        const op = selectedOp;
        let res = 0;
        let valid = true;
        let errMsg = '';

        if (op === '+') {
          res = a + b;
        } else if (op === '-') {
          if (a <= b) { valid = false; errMsg = 'Countdown rules: Subtraction must yield a positive integer.'; }
          else res = a - b;
        } else if (op === '×') {
          res = a * b;
        } else if (op === '÷') {
          if (b === 0 || a % b !== 0) { valid = false; errMsg = 'Countdown rules: Division must result in a clean whole number with no fractions.'; }
          else res = a / b;
        }

        if (!valid) {
          playBeep(220, 'sawtooth', 0.15, 0.2);
          if (statusMsg) statusMsg.innerHTML = `<span class="text-rose-500 font-bold">${errMsg}</span>`;
          selectedOp = null;
          renderBoard();
          return;
        }

        playBeep(520, 'sine', 0.08, 0.15);
        history.push({
          expr: `${a} ${op} ${b}`,
          result: res,
          prevTiles: [...currentTiles]
        });

        const remIdxs = [selectedTileIdx, idx].sort((x, y) => y - x);
        const nextTiles = [...currentTiles];
        remIdxs.forEach(ri => nextTiles.splice(ri, 1));
        nextTiles.push(res);
        nextTiles.sort((x, y) => y - x);

        currentTiles = nextTiles;
        selectedTileIdx = null;
        selectedOp = null;
        if (statusMsg) statusMsg.textContent = `Calculated: ${a} ${op} ${b} = ${res}`;
        renderBoard();
      }

      opBtns.forEach(btn => {
        btn.onclick = () => {
          if (selectedTileIdx === null) {
            if (statusMsg) statusMsg.textContent = 'Select a number tile first!';
            return;
          }
          selectedOp = btn.getAttribute('data-op');
          if (statusMsg) statusMsg.textContent = `Selected ${currentTiles[selectedTileIdx]} ${selectedOp} ... now click second tile.`;
          renderBoard();
        };
      });

      if (undoBtn) {
        undoBtn.onclick = () => {
          if (!history.length) return;
          const last = history.pop();
          currentTiles = [...last.prevTiles];
          selectedTileIdx = null;
          selectedOp = null;
          if (statusMsg) statusMsg.textContent = 'Step undone.';
          renderBoard();
        };
      }

      if (resetBtn) {
        resetBtn.onclick = () => {
          currentTiles = [...initialTiles];
          history = [];
          selectedTileIdx = null;
          selectedOp = null;
          if (statusMsg) statusMsg.textContent = 'Tiles reset.';
          renderBoard();
        };
      }

      if (dealBtn) dealBtn.onclick = dealNumbers;

      if (timerBtn) {
        timerBtn.onclick = () => {
          if (clockTimer) {
            clearInterval(clockTimer);
            clockTimer = null;
            if (clockBox) clockBox.classList.add('hidden');
            timerBtn.textContent = '⏱️ 30s Clock';
          } else {
            clockSeconds = 30;
            if (clockBox) clockBox.classList.remove('hidden');
            if (clockEl) clockEl.textContent = '30s';
            timerBtn.textContent = '⏹ Stop Clock';
            clockTimer = setInterval(() => {
              clockSeconds--;
              if (clockEl) clockEl.textContent = `${clockSeconds}s`;
              if (clockSeconds <= 0) {
                clearInterval(clockTimer);
                clockTimer = null;
                playBeep(220, 'sawtooth', 0.4, 0.3);
                timerBtn.textContent = '⏱️ 30s Clock';
              }
            }, 1000);
          }
        };
      }

      function solveCountdown(targetNum, pool) {
        let bestDiff = Infinity;
        let bestVal = pool[0];
        let bestSteps = [];

        function search(items, steps) {
          for (const it of items) {
            const diff = Math.abs(it.v - targetNum);
            if (diff < bestDiff) {
              bestDiff = diff;
              bestVal = it.v;
              bestSteps = [...steps];
              if (diff === 0) return true;
            }
          }
          if (items.length <= 1) return false;

          for (let i = 0; i < items.length; i++) {
            for (let j = i + 1; j < items.length; j++) {
              const a = items[i], b = items[j];
              const rest = items.filter((_, k) => k !== i && k !== j);

              const operations = [
                { v: a.v + b.v, s: `${a.v} + ${b.v} = ${a.v + b.v}` },
                { v: a.v * b.v, s: `${a.v} × ${b.v} = ${a.v * b.v}` }
              ];
              if (a.v > b.v) operations.push({ v: a.v - b.v, s: `${a.v} − ${b.v} = ${a.v - b.v}` });
              else if (b.v > a.v) operations.push({ v: b.v - a.v, s: `${b.v} − ${a.v} = ${b.v - a.v}` });

              if (b.v !== 0 && a.v % b.v === 0) operations.push({ v: a.v / b.v, s: `${a.v} ÷ ${b.v} = ${a.v / b.v}` });
              else if (a.v !== 0 && b.v % a.v === 0) operations.push({ v: b.v / a.v, s: `${b.v} ÷ ${a.v} = ${b.v / a.v}` });

              for (const op of operations) {
                if (search([...rest, { v: op.v }], [...steps, op.s])) return true;
              }
            }
          }
          return false;
        }

        search(pool.map(v => ({ v })), []);
        return { bestDiff, bestVal, steps: bestSteps };
      }

      if (solveBtn) {
        solveBtn.onclick = () => {
          if (!solutionBox) return;
          const sol = solveCountdown(target, initialTiles);
          solutionBox.classList.remove('hidden');
          if (sol.bestDiff === 0) {
            solutionBox.innerHTML = `<strong>✅ Exact Solution Found:</strong>\n${sol.steps.map((s, idx) => `${idx + 1}. ${s}`).join('\n')}\nResult = ${target}`;
          } else {
            solutionBox.innerHTML = `<strong>⚠️ Closest Reachable (${sol.bestVal}, off by ${sol.bestDiff}):</strong>\n${sol.steps.map((s, idx) => `${idx + 1}. ${s}`).join('\n')}\nResult = ${sol.bestVal}`;
          }
        };
      }

      dealNumbers();
      return;
    }

    // ==========================================
    // 15. SPATIAL REASONING TEST (15 Mental Rotation Questions)
    // ==========================================
    if (ctx.path.includes('spatial-reasoning-test')) {
      const area = island.querySelector('.px-6.py-10, .grid.place-items-center, .overflow-hidden > :nth-child(2)') || island.querySelector('.overflow-hidden > :nth-child(2)');
      const startBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Start'));

      let questionIndex = 0;
      const totalQuestions = 15;
      let score = 0;
      let isMirrored = false;
      let questionStart = 0;
      let totalTime = 0;

      function getBestScore() {
        return parseInt(localStorage.getItem('hivly_best_spatial_reasoning') || '0', 10);
      }
      function updateBestDisplay() {
        const b = getBestScore();
        updateHeaderStats(`Q ${questionIndex + 1}/${totalQuestions}`, b ? `${b}/15` : '—');
      }
      updateBestDisplay();

      function nextQuestion() {
        if (questionIndex >= totalQuestions) {
          endGame();
          return;
        }
        questionIndex++;
        updateBestDisplay();
        questionStart = performance.now();

        // 50% identical rotated, 50% mirrored & rotated
        isMirrored = Math.random() < 0.5;
        const rotDegrees = [90, 180, 270][Math.floor(Math.random() * 3)];

        // SVG polyomino shape
        const shapeSvg = `
          <path d="M 20 20 H 60 V 40 H 80 V 80 H 40 V 60 H 20 Z" fill="#3b82f6" stroke="#1d4ed8" stroke-width="3" />
          <circle cx="50" cy="30" r="4" fill="#ffffff" />
          <circle cx="70" cy="50" r="4" fill="#ffffff" />
        `;

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-6 text-center space-y-6 w-full max-w-md mx-auto select-none">
              <span class="text-xs uppercase font-bold text-[var(--accent-deep)] tracking-wider">Question ${questionIndex} of ${totalQuestions}</span>
              <p class="text-xs text-[var(--muted)]">Is the right shape the SAME (rotated) or MIRRORED?</p>
              
              <div class="flex items-center justify-center gap-8 w-full py-2">
                <div class="flex flex-col items-center">
                  <span class="text-[10px] font-bold text-[var(--muted)] mb-1">ORIGINAL</span>
                  <div class="w-24 h-24 p-2 rounded-2xl bg-[var(--card)] border border-[var(--rule)] flex items-center justify-center shadow-sm">
                    <svg viewBox="0 0 100 100" class="w-full h-full">${shapeSvg}</svg>
                  </div>
                </div>
                <div class="text-xl font-bold text-[var(--muted)]">vs</div>
                <div class="flex flex-col items-center">
                  <span class="text-[10px] font-bold text-[var(--muted)] mb-1">TURNED</span>
                  <div class="w-24 h-24 p-2 rounded-2xl bg-[var(--card)] border border-[var(--rule)] flex items-center justify-center shadow-sm">
                    <svg viewBox="0 0 100 100" class="w-full h-full transform" style="transform: rotate(${rotDegrees}deg) ${isMirrored ? 'scaleX(-1)' : ''}">
                      ${shapeSvg}
                    </svg>
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-4 w-full">
                <button id="spatial-same-btn" class="py-3 px-4 rounded-xl bg-[var(--tint-teal)] text-teal-800 font-bold border border-teal-200 hover:bg-teal-100 active:scale-95 transition-all">Same (Rotated)</button>
                <button id="spatial-mirror-btn" class="py-3 px-4 rounded-xl bg-[var(--tint-amber)] text-amber-800 font-bold border border-amber-200 hover:bg-amber-100 active:scale-95 transition-all">Mirrored (Flipped)</button>
              </div>
            </div>
          `;

          const sameBtn = area.querySelector('#spatial-same-btn');
          const mirrorBtn = area.querySelector('#spatial-mirror-btn');

          function answer(userChoseMirrored) {
            const elapsed = performance.now() - questionStart;
            totalTime += elapsed;
            if (userChoseMirrored === isMirrored) {
              score++;
              playBeep(600, 'sine', 0.08, 0.15);
            } else {
              playBeep(200, 'sawtooth', 0.12, 0.2);
            }
            nextQuestion();
          }

          if (sameBtn) sameBtn.onclick = () => answer(false);
          if (mirrorBtn) mirrorBtn.onclick = () => answer(true);
        }
      }

      function startGame() {
        questionIndex = 0;
        score = 0;
        totalTime = 0;
        nextQuestion();
      }

      function endGame() {
        const avgSec = ((totalTime / totalQuestions) / 1000).toFixed(2);
        const best = getBestScore();
        const isNewBest = (score > best);
        if (isNewBest) localStorage.setItem('hivly_best_spatial_reasoning', score.toString());
        updateBestDisplay();

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-8 text-center space-y-4">
              <span class="text-xs uppercase font-bold tracking-wider text-[var(--accent-deep)]">Test Complete</span>
              <div class="text-5xl font-black text-[var(--ink)] tabular-nums">${score} / ${totalQuestions}</div>
              <p class="text-sm text-[var(--muted)]">Average decision time: ${avgSec}s per problem.</p>
              ${isNewBest ? '<div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">🏆 New Best Score!</div>' : ''}
              <button id="spatial-again-btn" class="mt-4 px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm hover:opacity-90 shadow-sm transition-all">Try Again</button>
            </div>
          `;
          const againBtn = area.querySelector('#spatial-again-btn');
          if (againBtn) againBtn.onclick = startGame;
        }
      }

      if (startBtn) startBtn.onclick = startGame;
      return;
    }
  }

  // ------------------------------------------
  // 8B. DEVICE TEST SUITE (15 Tools)
  // ------------------------------------------

  registerSuite('setupTestBrainSuite', setupTestBrainSuite);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
