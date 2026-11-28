/**
 * Hivly Play Suite Engine
 * Complete client-side vanilla JavaScript interactivity for all Play suite tools:
 * - Spin the Wheel (interactive canvas wheel, wedges, colors, realistic decelerating physics, audio, remove winner, reset)
 * - Random Name Picker (N names draw without replacement, animated selection, clear)
 * - Random Number Generator (min, max, count, no duplicates, stats, copy)
 * - Coin Flip (3D animated coin, heads/tails, metallic sound feedback, stats)
 * - Dice Roller (d4, d6, d8, d10, d12, d20 dice, roll animation, totals)
 * - Magic 8 Ball (shaking physics, floating triangle fortune in dark blue liquid, 20 fortunes)
 * - Random List Shuffler (Fisher-Yates shuffle, numbering option, copy)
 * - Random Team Generator (by team count or team size, balanced distribution, copy)
 * - Yes or No Decision Maker (animated oracle with optional maybe)
 * - Random Password Generator (customizable length and charsets, strength meter, copy)
 * - Random Word Generator (word selection by category and starting letter)
 * - Typing Speed Test (15s/30s/60s, real-time WPM, CPM, accuracy)
 * - Bingo Card Generator (standard 5x5 BINGO cards with Free space, print)
 */
(function () {
  'use strict';

  // 1. Inject Styles for Play animations
  function injectStyles() {
    if (document.getElementById('hivly-play-styles')) return;
    const style = document.createElement('style');
    style.id = 'hivly-play-styles';
    style.textContent = `
      @keyframes hivly-coin-flip {
        0% { transform: perspective(800px) rotateY(0deg) scale(1); }
        50% { transform: perspective(800px) rotateY(1080deg) translateY(-50px) scale(1.15); }
        100% { transform: perspective(800px) rotateY(2160deg) translateY(0) scale(1); }
      }
      @keyframes hivly-shake {
        0%, 100% { transform: translate(0, 0) rotate(0deg); }
        10%, 30%, 50%, 70%, 90% { transform: translate(-6px, -4px) rotate(-3deg); }
        20%, 40%, 60%, 80% { transform: translate(6px, 4px) rotate(3deg); }
      }
      @keyframes hivly-pop {
        0% { transform: scale(0.85); opacity: 0; }
        70% { transform: scale(1.04); }
        100% { transform: scale(1); opacity: 1; }
      }
      .animate-pop {
        animation: hivly-pop 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }
    `;
    document.head.appendChild(style);
  }

  // 2. Synthesized Web Audio Sound Effects
  let audioCtx = null;
  function getAudioCtx() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {}
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTickSound() {
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.03);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.03);
    } catch (e) {}
  }

  function playCoinSound() {
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2200, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(3200, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    } catch (e) {}
  }

  function playWinSound() {
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startTime = ctx.currentTime + idx * 0.08;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startTime);
        gain.gain.setValueAtTime(0.1, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + 0.25);
      });
    } catch (e) {}
  }

  function playDiceSound() {
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      for (let i = 0; i < 4; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = ctx.currentTime + i * 0.06 + Math.random() * 0.02;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(320 + Math.random() * 180, t);
        osc.frequency.exponentialRampToValueAtTime(120, t + 0.05);
        gain.gain.setValueAtTime(0.06, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.05);
      }
    } catch (e) {}
  }

  // 3. Global Utility Helpers
  function escapeHtml(str) {
    if (typeof str !== 'string') return '';
    return str.replace(/[&<>'"]/g, tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag));
  }

  function copyToClipboard(text, buttonEl) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showFeedback).catch(fallback);
    } else {
      fallback();
    }
    function fallback() {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); showFeedback(); } catch (e) {}
      document.body.removeChild(ta);
    }
    function showFeedback() {
      if (!buttonEl) return;
      const originalText = buttonEl.textContent;
      buttonEl.textContent = 'Copied!';
      setTimeout(() => {
        buttonEl.textContent = originalText;
      }, 1500);
    }
  }

  function initGlobalCopyHandlers() {
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-copy]');
      if (btn) {
        const text = btn.getAttribute('data-copy');
        if (text) {
          copyToClipboard(text, btn);
        }
      }
    });
  }

  // -------------------------------------------------------------
  // Tool 1: Spin the Wheel
  // -------------------------------------------------------------
  function initSpinTheWheel() {
    const canvas = document.querySelector('canvas[aria-label="Spinning wheel"]') || 
                   document.querySelector('astro-island[opts*="SpinWheel"] canvas') ||
                   (window.location.pathname.includes('spin-the-wheel') && document.querySelector('canvas'));
    if (!canvas) return;

    const island = canvas.closest('astro-island') || canvas.closest('.overflow-hidden');
    const textarea = island ? island.querySelector('textarea') : document.querySelector('textarea');
    const countEl = island ? island.querySelector('p.text-xs') : null;
    const checkbox = island ? island.querySelector('input[type="checkbox"]') : null;
    const buttons = island ? Array.from(island.querySelectorAll('button')) : Array.from(document.querySelectorAll('button'));
    const spinBtn = buttons.find(b => b.textContent.trim().toLowerCase() === 'spin');
    const resetBtn = buttons.find(b => b.textContent.trim().toLowerCase() === 'reset');
    const liveRegion = island ? island.querySelector('[aria-live="polite"]') : document.querySelector('[aria-live="polite"]');

    if (!textarea || !spinBtn) return;

    const ctx = canvas.getContext('2d');
    let options = parseOptions(textarea.value);
    let rotation = 0;
    let isSpinning = false;
    let animId = null;
    let lastWedge = -1;

    const colors = [
      '#ef4444', '#f97316', '#f59e0b', '#10b981', 
      '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', 
      '#14b8a6', '#6366f1', '#84cc16', '#d946ef'
    ];

    function parseOptions(val) {
      const list = val.split('\n').map(s => s.trim()).filter(Boolean);
      return list.length > 0 ? list : ['Pizza', 'Sushi', 'Tacos', 'Burgers', 'Salad', 'Curry'];
    }

    function updateCount() {
      if (countEl) {
        countEl.textContent = `${options.length} option${options.length === 1 ? '' : 's'}`;
      }
    }

    function resizeCanvas() {
      const container = canvas.parentElement;
      const rect = container ? container.getBoundingClientRect() : { width: 380 };
      const width = Math.min(rect.width || 380, 400);
      const dpr = Math.max(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = width * dpr;
      canvas.style.width = width + 'px';
      canvas.style.height = width + 'px';
    }

    function drawWheel(pointerDeflection = 0) {
      const dpr = Math.max(window.devicePixelRatio || 1, 2);
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;
      const cx = width / 2;
      const cy = height / 2;
      const radius = cx - 18;
      const arc = (2 * Math.PI) / options.length;

      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.scale(dpr, dpr);

      // Outer rim
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 8, 0, 2 * Math.PI);
      ctx.fillStyle = '#1e293b';
      ctx.fill();

      // Wedges
      for (let i = 0; i < options.length; i++) {
        const angle = rotation + i * arc;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, angle, angle + arc);
        ctx.lineTo(cx, cy);
        ctx.fillStyle = colors[i % colors.length];
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        // Rim peg
        const pegX = cx + Math.cos(angle) * (radius - 5);
        const pegY = cy + Math.sin(angle) * (radius - 5);
        ctx.beginPath();
        ctx.arc(pegX, pegY, 3, 0, 2 * Math.PI);
        ctx.fillStyle = '#ffffff';
        ctx.fill();

        // Wedge text
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle + arc / 2);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
        ctx.shadowBlur = 4;
        const fontSize = Math.max(10, Math.min(16, Math.floor(160 / Math.max(options.length, 6))));
        ctx.font = `bold ${fontSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;

        let label = options[i];
        const maxTextWidth = radius * 0.62;
        if (ctx.measureText(label).width > maxTextWidth) {
          while (label.length > 3 && ctx.measureText(label + '…').width > maxTextWidth) {
            label = label.slice(0, -1);
          }
          label += '…';
        }
        ctx.fillText(label, radius - 20, 0);
        ctx.restore();
      }

      // Outer border stroke
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Center knob
      ctx.beginPath();
      ctx.arc(cx, cy, 26, 0, 2 * Math.PI);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, 2 * Math.PI);
      ctx.fillStyle = '#6366f1';
      ctx.fill();

      // Top pointer pointing down
      ctx.save();
      ctx.translate(cx, 16);
      if (pointerDeflection !== 0) {
        ctx.rotate(pointerDeflection * 0.15);
      }
      ctx.beginPath();
      ctx.moveTo(0, 16); // tip
      ctx.lineTo(-12, -10);
      ctx.lineTo(12, -10);
      ctx.closePath();
      ctx.fillStyle = '#ef4444';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    }

    function getWinningIndex(currentAngle) {
      const arc = (2 * Math.PI) / options.length;
      let normalized = ((1.5 * Math.PI - (currentAngle % (2 * Math.PI))) + 2 * Math.PI) % (2 * Math.PI);
      return Math.floor(normalized / arc) % options.length;
    }

    function spin() {
      if (isSpinning || options.length === 0) return;
      isSpinning = true;
      spinBtn.disabled = true;
      if (resetBtn) resetBtn.disabled = true;
      textarea.disabled = true;

      if (liveRegion) {
        liveRegion.innerHTML = `
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3 text-center text-sm font-medium text-[var(--muted)] animate-pulse">
            Spinning…
          </div>
        `;
      }

      const startAngle = rotation;
      const extraSpins = (6 + Math.random() * 4) * 2 * Math.PI;
      const targetOffset = Math.random() * 2 * Math.PI;
      const targetAngle = startAngle + extraSpins + targetOffset;
      const duration = 4500 + Math.random() * 800; // 4.5s - 5.3s
      let startTime = null;

      function step(now) {
        if (!startTime) startTime = now;
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        // Quartic deceleration curve
        const ease = 1 - Math.pow(1 - progress, 4);
        rotation = startAngle + (targetAngle - startAngle) * ease;

        const currentWedge = getWinningIndex(rotation);
        let pointerDeflection = 0;
        if (currentWedge !== lastWedge) {
          lastWedge = currentWedge;
          pointerDeflection = (Math.random() > 0.5 ? 1 : -1) * (1 - progress);
          playTickSound();
        }

        drawWheel(pointerDeflection);

        if (progress < 1) {
          animId = requestAnimationFrame(step);
        } else {
          rotation = targetAngle;
          drawWheel(0);
          finishSpin();
        }
      }

      function finishSpin() {
        isSpinning = false;
        spinBtn.disabled = false;
        if (resetBtn) resetBtn.disabled = false;
        textarea.disabled = false;

        const winnerIdx = getWinningIndex(rotation);
        const winner = options[winnerIdx];
        playWinSound();

        if (liveRegion) {
          liveRegion.innerHTML = `
            <div class="rounded-2xl border-2 border-[var(--accent)] bg-[var(--card)] p-4 text-center shadow-lg animate-pop">
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">🎉 Winner Selected!</span>
              <p class="mt-2 text-3xl font-extrabold text-[var(--ink)]">${escapeHtml(winner)}</p>
            </div>
          `;
        }

        if (checkbox && checkbox.checked) {
          setTimeout(() => {
            if (options.length > 1) {
              const idx = options.indexOf(winner);
              if (idx !== -1) {
                options.splice(idx, 1);
                textarea.value = options.join('\n');
                updateCount();
                drawWheel(0);
              }
            }
          }, 1200);
        }
      }

      animId = requestAnimationFrame(step);
    }

    function reset() {
      if (isSpinning) {
        cancelAnimationFrame(animId);
        isSpinning = false;
        spinBtn.disabled = false;
        if (resetBtn) resetBtn.disabled = false;
        textarea.disabled = false;
      }
      rotation = 0;
      if (textarea.value.trim() === '') {
        textarea.value = ['Pizza', 'Sushi', 'Tacos', 'Burgers', 'Salad', 'Curry'].join('\n');
      }
      options = parseOptions(textarea.value);
      updateCount();
      drawWheel(0);
      if (liveRegion) liveRegion.innerHTML = '';
    }

    textarea.addEventListener('input', () => {
      options = parseOptions(textarea.value);
      updateCount();
      drawWheel(0);
    });

    spinBtn.addEventListener('click', spin);
    if (resetBtn) resetBtn.addEventListener('click', reset);

    window.addEventListener('resize', () => {
      resizeCanvas();
      drawWheel(0);
    });

    resizeCanvas();
    drawWheel(0);
    updateCount();
  }

  // -------------------------------------------------------------
  // Tool 2: Random Name Picker
  // -------------------------------------------------------------
  function initRandomNamePicker() {
    const container = document.querySelector('astro-island[opts*="NamePicker"]') ||
                      (window.location.pathname.includes('random-name-picker') && document.querySelector('.overflow-hidden'));
    if (!container) return;

    const textarea = container.querySelector('textarea');
    const countInput = container.querySelector('input[type="number"]');
    const allowDupCheckbox = container.querySelector('input[type="checkbox"]');
    const countText = container.querySelector('p.text-xs');
    const liveRegion = container.querySelector('[aria-live="polite"]');
    const buttons = Array.from(container.querySelectorAll('button'));
    const drawBtn = buttons.find(b => b.textContent.trim().toLowerCase() === 'draw');
    const clearBtn = buttons.find(b => b.textContent.trim().toLowerCase() === 'clear');

    if (!textarea || !drawBtn) return;

    function getNames() {
      return textarea.value.split('\n').map(s => s.trim()).filter(Boolean);
    }

    function updateCount() {
      const names = getNames();
      if (countText) {
        countText.textContent = `${names.length} name${names.length === 1 ? '' : 's'} entered`;
      }
    }

    const defaultEmptyState = `
      <div class="flex h-40 items-center justify-center rounded-2xl border border-dashed border-[var(--rule)] text-sm text-[var(--muted)]">
        Hit <strong class="mx-1 text-[var(--ink)]">Draw</strong> to pick a winner
      </div>
    `;

    textarea.addEventListener('input', updateCount);

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        textarea.value = '';
        updateCount();
        if (liveRegion) liveRegion.innerHTML = defaultEmptyState;
      });
    }

    let isDrawing = false;
    drawBtn.addEventListener('click', () => {
      if (isDrawing) return;
      const names = getNames();
      if (names.length === 0) {
        if (liveRegion) {
          liveRegion.innerHTML = `
            <div class="flex h-40 items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-center text-sm font-semibold text-red-500">
              Please enter at least one name first!
            </div>
          `;
        }
        return;
      }

      const allowDup = allowDupCheckbox ? allowDupCheckbox.checked : false;
      let count = parseInt(countInput ? countInput.value : '1', 10) || 1;
      count = Math.max(1, Math.min(count, 8));
      if (!allowDup && count > names.length) {
        count = names.length;
        if (countInput) countInput.value = count;
      }

      isDrawing = true;
      drawBtn.disabled = true;

      // Rolling shuffle animation
      let rollCount = 0;
      const maxRolls = 18;

      const rollInterval = setInterval(() => {
        rollCount++;
        playTickSound();
        const tempSample = [];
        for (let i = 0; i < count; i++) {
          tempSample.push(names[Math.floor(Math.random() * names.length)]);
        }

        if (liveRegion) {
          liveRegion.innerHTML = `
            <div class="flex h-40 flex-col items-center justify-center rounded-2xl border border-[var(--accent)] bg-[var(--card)] p-4 text-center shadow-md">
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--accent)] animate-pulse">Drawing…</span>
              <p class="mt-2 text-2xl sm:text-3xl font-extrabold text-[var(--ink)]">${escapeHtml(tempSample.join(', '))}</p>
            </div>
          `;
        }

        if (rollCount >= maxRolls) {
          clearInterval(rollInterval);
          finishDraw();
        }
      }, 65);

      function finishDraw() {
        isDrawing = false;
        drawBtn.disabled = false;
        playWinSound();

        let winners = [];
        if (allowDup) {
          for (let i = 0; i < count; i++) {
            winners.push(names[Math.floor(Math.random() * names.length)]);
          }
        } else {
          const shuffled = [...names];
          for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const t = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = t;
          }
          winners = shuffled.slice(0, count);
        }

        if (!liveRegion) return;

        if (winners.length === 1) {
          liveRegion.innerHTML = `
            <div class="flex h-40 flex-col items-center justify-center rounded-2xl border-2 border-[var(--accent)] bg-[var(--card)] p-4 text-center shadow-lg animate-pop">
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">🎉 Winner Selected</span>
              <p class="mt-2 text-3xl font-extrabold text-[var(--ink)]">${escapeHtml(winners[0])}</p>
            </div>
          `;
        } else {
          liveRegion.innerHTML = `
            <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-4 shadow-sm animate-pop">
              <div class="mb-3 flex items-center justify-between">
                <span class="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">🎉 ${winners.length} Winners Drawn</span>
                <button class="inline-flex items-center gap-1 text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)]" data-copy="${escapeHtml(winners.join(', '))}">Copy all</button>
              </div>
              <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                ${winners.map((w, idx) => `
                  <div class="flex items-center gap-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2">
                    <span class="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-bold text-[var(--accent-ink)]">${idx + 1}</span>
                    <span class="font-bold text-[var(--ink)] truncate">${escapeHtml(w)}</span>
                  </div>
                `).join('')}
              </div>
            </div>
          `;
        }
      }
    });

    updateCount();
  }

  // -------------------------------------------------------------
  // Tool 3: Random Number Generator
  // -------------------------------------------------------------
  function initRandomNumberGenerator() {
    const container = document.querySelector('astro-island[opts*="NumberGenerator"]') ||
                      (window.location.pathname.includes('random-number-generator') && document.querySelector('.overflow-hidden'));
    if (!container) return;

    const numInputs = Array.from(container.querySelectorAll('input[type="number"]'));
    if (numInputs.length < 3) return;
    const [minInput, maxInput, countInput] = numInputs;
    const allowRepeatsCheckbox = container.querySelector('input[type="checkbox"]');
    const buttons = Array.from(container.querySelectorAll('button'));
    const genBtn = buttons.find(b => b.textContent.trim().toLowerCase() === 'generate');
    const resultContainer = container.querySelector('.px-4.py-8') || container.children[1];

    if (!genBtn || !resultContainer) return;

    genBtn.addEventListener('click', () => {
      let min = parseInt(minInput.value, 10);
      let max = parseInt(maxInput.value, 10);
      let count = parseInt(countInput.value, 10);

      if (isNaN(min)) min = 1;
      if (isNaN(max)) max = 100;
      if (isNaN(count)) count = 1;

      if (min > max) {
        const tmp = min; min = max; max = tmp;
        minInput.value = min;
        maxInput.value = max;
      }

      count = Math.max(1, Math.min(count, 1000));
      countInput.value = count;

      const allowRepeats = allowRepeatsCheckbox ? allowRepeatsCheckbox.checked : false;
      const rangeSize = max - min + 1;
      if (!allowRepeats && count > rangeSize) {
        count = rangeSize;
        countInput.value = count;
      }

      playDiceSound();

      let results = [];
      if (allowRepeats) {
        for (let i = 0; i < count; i++) {
          results.push(Math.floor(Math.random() * rangeSize) + min);
        }
      } else {
        if (rangeSize <= 10000) {
          const pool = [];
          for (let i = min; i <= max; i++) pool.push(i);
          for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
          }
          results = pool.slice(0, count);
        } else {
          const set = new Set();
          while (set.size < count) {
            set.add(Math.floor(Math.random() * rangeSize) + min);
          }
          results = Array.from(set);
        }
      }

      if (count === 1) {
        resultContainer.className = 'px-4 py-8 text-center animate-pop';
        resultContainer.innerHTML = `
          <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Result</span>
          <div class="my-3 select-all text-6xl font-black text-[var(--accent)] tracking-tight">${results[0]}</div>
          <button class="inline-flex items-center gap-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]" data-copy="${results[0]}">
            Copy Number
          </button>
        `;
      } else {
        const sum = results.reduce((a, b) => a + b, 0);
        const avg = (sum / count).toFixed(2);
        const minVal = Math.min(...results);
        const maxVal = Math.max(...results);

        resultContainer.className = 'p-4 sm:p-6 space-y-4 animate-pop';
        resultContainer.innerHTML = `
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3 text-xs text-[var(--muted)]">
            <span class="font-medium"><strong>${count}</strong> numbers generated (range ${min} to ${max})</span>
            <button class="inline-flex items-center gap-1.5 rounded-md border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]" data-copy="${results.join(', ')}">
              Copy all
            </button>
          </div>
          <div class="flex flex-wrap gap-2 max-h-72 overflow-y-auto p-1">
            ${results.map(n => `
              <span class="inline-flex min-w-[2.5rem] items-center justify-center rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 font-[var(--font-mono)] text-sm font-bold text-[var(--ink)]">
                ${n}
              </span>
            `).join('')}
          </div>
          <div class="grid grid-cols-2 gap-2 border-t border-[var(--rule)] pt-3 text-xs sm:grid-cols-4 text-[var(--muted)]">
            <div>Sum: <strong class="text-[var(--ink)]">${sum}</strong></div>
            <div>Average: <strong class="text-[var(--ink)]">${avg}</strong></div>
            <div>Minimum: <strong class="text-[var(--ink)]">${minVal}</strong></div>
            <div>Maximum: <strong class="text-[var(--ink)]">${maxVal}</strong></div>
          </div>
        `;
      }
    });
  }

  // -------------------------------------------------------------
  // Tool 4: Coin Flip
  // -------------------------------------------------------------
  function initCoinFlip() {
    const container = document.querySelector('astro-island[opts*="CoinFlip"]') ||
                      (window.location.pathname.includes('coin-flip') && document.querySelector('.overflow-hidden'));
    if (!container) return;

    const checkbox = container.querySelector('input[type="checkbox"]');
    const buttons = Array.from(container.querySelectorAll('button'));
    const flipBtn = buttons.find(b => b.textContent.trim().toLowerCase() === 'flip');
    const liveRegion = container.querySelector('[aria-live="polite"]');

    if (!flipBtn || !liveRegion) return;

    let totalFlips = 0;
    let headsCount = 0;
    let tailsCount = 0;
    let isFlipping = false;
    let coinEl = liveRegion.querySelector('.rounded-full');

    flipBtn.addEventListener('click', () => {
      if (isFlipping) return;

      const flipMany = checkbox ? checkbox.checked : false;

      if (!flipMany) {
        isFlipping = true;
        flipBtn.disabled = true;
        playCoinSound();

        const result = Math.random() < 0.5 ? 'HEADS' : 'TAILS';
        totalFlips++;
        if (result === 'HEADS') headsCount++;
        else tailsCount++;

        if (coinEl) {
          coinEl.style.animation = 'none';
          void coinEl.offsetWidth;
          coinEl.style.animation = 'hivly-coin-flip 0.85s cubic-bezier(0.4, 0, 0.2, 1) forwards';
        }

        setTimeout(() => {
          isFlipping = false;
          flipBtn.disabled = false;

          const isHeads = result === 'HEADS';
          const headsPct = Math.round((headsCount / totalFlips) * 100);
          const tailsPct = Math.round((tailsCount / totalFlips) * 100);

          liveRegion.innerHTML = `
            <div aria-label="Coin showing ${result}" class="mx-auto flex h-32 w-32 items-center justify-center rounded-full border-4 shadow-xl transition-all" style="${
              isHeads 
                ? 'background: radial-gradient(circle at 35% 35%, #fef08a, #eab308, #ca8a04); border-color: #a16207; color: #713f12;'
                : 'background: radial-gradient(circle at 35% 35%, #f8fafc, #cbd5e1, #94a3b8); border-color: #64748b; color: #1e293b;'
            }">
              <div class="text-center select-none">
                <span class="block text-2xl font-black tracking-widest">${result}</span>
                <span class="block text-xs font-bold uppercase tracking-wider opacity-75">${isHeads ? '👑' : '🦅'}</span>
              </div>
            </div>
            <div class="text-center space-y-2">
              <p class="text-2xl font-black text-[var(--ink)]">${result}!</p>
              <div class="inline-flex items-center gap-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] px-4 py-2 text-xs font-semibold text-[var(--muted)]">
                <span>Heads: <strong class="text-[var(--ink)]">${headsCount}</strong> (${headsPct}%)</span>
                <span class="h-3 w-px bg-[var(--rule)]"></span>
                <span>Tails: <strong class="text-[var(--ink)]">${tailsCount}</strong> (${tailsPct}%)</span>
                <span class="h-3 w-px bg-[var(--rule)]"></span>
                <span>Total: <strong class="text-[var(--ink)]">${totalFlips}</strong></span>
              </div>
            </div>
          `;
          coinEl = liveRegion.querySelector('.rounded-full');
        }, 850);

      } else {
        isFlipping = true;
        flipBtn.disabled = true;
        playCoinSound();

        const count = 10;
        const batch = [];
        for (let i = 0; i < count; i++) {
          const res = Math.random() < 0.5 ? 'HEADS' : 'TAILS';
          batch.push(res);
          totalFlips++;
          if (res === 'HEADS') headsCount++;
          else tailsCount++;
        }

        liveRegion.innerHTML = `
          <div class="text-center py-4">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--accent)] animate-pulse">Flipping ${count} coins…</span>
          </div>
        `;

        setTimeout(() => {
          isFlipping = false;
          flipBtn.disabled = false;
          const headsPct = Math.round((headsCount / totalFlips) * 100);
          const tailsPct = Math.round((tailsCount / totalFlips) * 100);

          liveRegion.innerHTML = `
            <div class="space-y-4 animate-pop">
              <div class="grid grid-cols-5 gap-2 sm:grid-cols-10">
                ${batch.map(r => `
                  <div class="flex aspect-square flex-col items-center justify-center rounded-full border-2 text-xs font-bold shadow-sm" style="${
                    r === 'HEADS'
                      ? 'background: radial-gradient(circle at 35% 35%, #fef08a, #eab308); border-color: #ca8a04; color: #713f12;'
                      : 'background: radial-gradient(circle at 35% 35%, #f8fafc, #cbd5e1); border-color: #94a3b8; color: #1e293b;'
                  }">
                    <span>${r === 'HEADS' ? 'H' : 'T'}</span>
                  </div>
                `).join('')}
              </div>
              <div class="text-center space-y-2 pt-2">
                <p class="text-base font-bold text-[var(--ink)]">
                  Batch: ${batch.filter(b => b === 'HEADS').length} Heads, ${batch.filter(b => b === 'TAILS').length} Tails
                </p>
                <div class="inline-flex items-center gap-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] px-4 py-2 text-xs font-semibold text-[var(--muted)]">
                  <span>All Heads: <strong class="text-[var(--ink)]">${headsCount}</strong> (${headsPct}%)</span>
                  <span class="h-3 w-px bg-[var(--rule)]"></span>
                  <span>All Tails: <strong class="text-[var(--ink)]">${tailsCount}</strong> (${tailsPct}%)</span>
                  <span class="h-3 w-px bg-[var(--rule)]"></span>
                  <span>Total: <strong class="text-[var(--ink)]">${totalFlips}</strong></span>
                </div>
              </div>
            </div>
          `;
        }, 500);
      }
    });
  }

  // -------------------------------------------------------------
  // Tool 5: Dice Roller
  // -------------------------------------------------------------
  function initDiceRoller() {
    const container = document.querySelector('astro-island[opts*="DiceRoller"]') ||
                      (window.location.pathname.includes('dice-roller') && document.querySelector('.overflow-hidden'));
    if (!container) return;

    const countInput = container.querySelector('input[type="number"]');
    const buttons = Array.from(container.querySelectorAll('button'));
    const rollBtn = buttons.find(b => b.textContent.trim().toLowerCase() === 'roll');
    const dieButtons = buttons.filter(b => /^d\s*\d+$/i.test(b.textContent.trim()));
    const liveRegion = container.querySelector('[aria-live="polite"]');

    if (!rollBtn || !liveRegion || dieButtons.length === 0) return;

    let activeDie = 6;

    dieButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const sides = parseInt(btn.textContent.replace(/\D/g, ''), 10) || 6;
        activeDie = sides;
        dieButtons.forEach(b => {
          b.setAttribute('aria-pressed', 'false');
          b.className = 'rounded-lg px-2.5 py-1 text-sm font-semibold transition-colors border border-[var(--rule)] bg-[var(--card)] text-[var(--muted)] hover:text-[var(--ink)]';
        });
        btn.setAttribute('aria-pressed', 'true');
        btn.className = 'rounded-lg px-2.5 py-1 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
      });
    });

    let isRolling = false;
    rollBtn.addEventListener('click', () => {
      if (isRolling) return;
      let count = parseInt(countInput ? countInput.value : '2', 10) || 1;
      count = Math.max(1, Math.min(count, 12));
      if (countInput) countInput.value = count;

      isRolling = true;
      rollBtn.disabled = true;
      playDiceSound();

      let rollCount = 0;
      const interval = setInterval(() => {
        rollCount++;
        const randomRolls = Array.from({ length: count }, () => Math.floor(Math.random() * activeDie) + 1);
        renderDice(randomRolls, true);

        if (rollCount >= 8) {
          clearInterval(interval);
          const finalRolls = Array.from({ length: count }, () => Math.floor(Math.random() * activeDie) + 1);
          renderDice(finalRolls, false);
          isRolling = false;
          rollBtn.disabled = false;
        }
      }, 50);

      function renderDice(rolls, isAnim) {
        const total = rolls.reduce((a, b) => a + b, 0);

        liveRegion.innerHTML = `
          <div class="space-y-6 text-center ${isAnim ? '' : 'animate-pop'}">
            <div class="flex flex-wrap items-center justify-center gap-3">
              ${rolls.map(r => `
                <div class="flex h-16 w-16 sm:h-20 sm:w-20 flex-col items-center justify-center rounded-2xl border-2 border-[var(--rule)] bg-[var(--card)] shadow-md ${isAnim ? 'animate-bounce' : ''}">
                  <span class="text-2xl sm:text-3xl font-black text-[var(--ink)]">${r}</span>
                  <span class="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">d${activeDie}</span>
                </div>
              `).join('')}
            </div>
            <div class="border-t border-[var(--rule)] pt-4">
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Total</span>
              <div class="mt-1 text-4xl sm:text-5xl font-black text-[var(--accent)]">${total}</div>
              ${count > 1 ? `<p class="mt-1 text-xs text-[var(--muted)]">${rolls.join(' + ')} = ${total}</p>` : ''}
            </div>
          </div>
        `;
      }
    });
  }

  // -------------------------------------------------------------
  // Tool 6: Magic 8 Ball
  // -------------------------------------------------------------
  function initMagic8Ball() {
    const container = document.querySelector('astro-island[opts*="Magic8Ball"]') ||
                      (window.location.pathname.includes('magic-8-ball') && document.querySelector('.overflow-hidden'));
    if (!container) return;

    const input = container.querySelector('input');
    const buttons = Array.from(container.querySelectorAll('button'));
    const askBtn = buttons.find(b => b.textContent.trim().toLowerCase().includes('8 ball') || b.textContent.trim().toLowerCase().includes('ask'));
    const ballEl = container.querySelector('.rounded-full.relative') || container.querySelector('.h-44.w-44');
    const centerWindow = ballEl ? ballEl.querySelector('.h-24.w-24') : null;

    if (!askBtn || !ballEl) return;

    const fortunes = [
      'It is certain', 'It is decidedly so', 'Without a doubt', 'Yes definitely',
      'You may rely on it', 'As I see it, yes', 'Most likely', 'Outlook good',
      'Yes', 'Signs point to yes', 'Reply hazy, try again', 'Ask again later',
      'Better not tell you now', 'Cannot predict now', 'Concentrate and ask again',
      "Don't count on it", 'My reply is no', 'My sources say no', 'Outlook not so good',
      'Very doubtful'
    ];

    let isShaking = false;

    function ask() {
      if (isShaking) return;
      isShaking = true;
      askBtn.disabled = true;

      playDiceSound();
      ballEl.style.animation = 'hivly-shake 0.8s ease-in-out';

      if (centerWindow) {
        centerWindow.innerHTML = `
          <div class="h-full w-full rounded-full bg-[#0a0f24] flex items-center justify-center animate-pulse">
            <span class="text-xs text-blue-300">…</span>
          </div>
        `;
      }

      setTimeout(() => {
        isShaking = false;
        askBtn.disabled = false;
        ballEl.style.animation = 'none';

        const fortune = fortunes[Math.floor(Math.random() * fortunes.length)];
        playWinSound();

        if (centerWindow) {
          centerWindow.innerHTML = `
            <div class="relative flex h-full w-full flex-col items-center justify-center p-1 text-center animate-pop" style="background: radial-gradient(circle, #1e3a8a 0%, #0f172a 100%); border-radius: 9999px;">
              <div class="w-0 h-0 border-l-[32px] border-l-transparent border-r-[32px] border-r-transparent border-t-[54px] border-t-blue-600/80 relative flex items-center justify-center">
                <span class="absolute -top-12 left-1/2 -translate-x-1/2 w-16 text-[9px] font-black uppercase leading-tight text-white drop-shadow">
                  ${fortune}
                </span>
              </div>
            </div>
          `;
        }
      }, 850);
    }

    askBtn.addEventListener('click', ask);
    if (input) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') ask();
      });
    }
  }

  // -------------------------------------------------------------
  // Tool 7: Random List Shuffler
  // -------------------------------------------------------------
  function initRandomListShuffler() {
    const container = document.querySelector('astro-island[opts*="ListShuffler"]') ||
                      (window.location.pathname.includes('random-list-shuffler') && document.querySelector('.overflow-hidden'));
    if (!container) return;

    const textarea = container.querySelector('textarea');
    const checkbox = container.querySelector('input[type="checkbox"]');
    const buttons = Array.from(container.querySelectorAll('button'));
    const shuffleBtn = buttons.find(b => b.textContent.trim().toLowerCase() === 'shuffle');
    const liveRegion = container.querySelector('[aria-live="polite"]');

    if (!textarea || !shuffleBtn || !liveRegion) return;

    shuffleBtn.addEventListener('click', () => {
      let raw = textarea.value.trim();
      if (!raw) {
        raw = textarea.placeholder || 'Apple\nBanana\nCherry\nDate\nElderfig\nFig';
        textarea.value = raw;
      }

      const items = raw.split('\n').map(s => s.trim()).filter(Boolean);
      if (items.length === 0) return;

      playDiceSound();

      for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = items[i]; items[i] = items[j]; items[j] = temp;
      }

      const numberOutput = checkbox ? checkbox.checked : false;
      const formatted = items.map((it, idx) => numberOutput ? `${idx + 1}. ${it}` : it).join('\n');

      liveRegion.innerHTML = `
        <div class="flex h-64 flex-col p-3 font-[var(--font-mono)] text-sm text-[var(--editor-fg)] animate-pop">
          <div class="mb-2 flex items-center justify-between border-b border-[var(--rule)] pb-1.5">
            <span class="text-xs text-[var(--editor-gutter)]">${items.length} items shuffled</span>
            <button class="inline-flex items-center gap-1 rounded bg-[var(--card)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] hover:text-[var(--accent)] border border-[var(--rule)]" data-copy="${escapeHtml(formatted)}">
              Copy
            </button>
          </div>
          <div class="flex-1 overflow-y-auto whitespace-pre-wrap leading-relaxed select-all">
            ${escapeHtml(formatted)}
          </div>
        </div>
      `;
    });
  }

  // -------------------------------------------------------------
  // Tool 8: Random Team Generator
  // -------------------------------------------------------------
  function initRandomTeamGenerator() {
    const container = document.querySelector('astro-island[opts*="TeamGenerator"]') ||
                      (window.location.pathname.includes('random-team-generator') && document.querySelector('.overflow-hidden'));
    if (!container) return;

    const modeButtons = Array.from(container.querySelectorAll('.inline-flex.rounded-lg button'));
    const input = container.querySelector('input[type="number"]');
    const inputLabel = container.querySelector('label.inline-flex.items-center span.text-\\[var\\(--muted\\)\\]') || container.querySelector('label span');
    const textarea = container.querySelector('textarea');
    const countText = container.querySelector('p.text-xs');
    const buttons = Array.from(container.querySelectorAll('button'));
    const genBtn = buttons.find(b => b.textContent.trim().toLowerCase().includes('generate'));
    const liveRegion = container.querySelector('[aria-live="polite"]');

    if (!textarea || !genBtn || !liveRegion) return;

    let mode = 'teams';

    if (modeButtons.length >= 2) {
      const [byTeamsBtn, bySizeBtn] = modeButtons;
      byTeamsBtn.addEventListener('click', () => {
        mode = 'teams';
        byTeamsBtn.setAttribute('aria-pressed', 'true');
        byTeamsBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
        bySizeBtn.setAttribute('aria-pressed', 'false');
        bySizeBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
        if (inputLabel) inputLabel.textContent = 'Number of teams';
        if (input) { input.min = '2'; input.max = '10'; input.value = '2'; }
      });

      bySizeBtn.addEventListener('click', () => {
        mode = 'size';
        bySizeBtn.setAttribute('aria-pressed', 'true');
        bySizeBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
        byTeamsBtn.setAttribute('aria-pressed', 'false');
        byTeamsBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
        if (inputLabel) inputLabel.textContent = 'Team size';
        if (input) { input.min = '1'; input.max = '20'; input.value = '2'; }
      });
    }

    function getPlayers() {
      return textarea.value.split('\n').map(s => s.trim()).filter(Boolean);
    }

    function updatePlayerCount() {
      const count = getPlayers().length;
      if (countText) {
        countText.textContent = `${count} player${count === 1 ? '' : 's'}`;
      }
    }

    textarea.addEventListener('input', updatePlayerCount);

    genBtn.addEventListener('click', () => {
      const players = getPlayers();
      if (players.length < 2) {
        liveRegion.innerHTML = `
          <div class="px-4 py-8 text-center text-sm font-semibold text-red-500">
            Please enter at least 2 players above!
          </div>
        `;
        return;
      }

      playDiceSound();

      const shuffled = [...players];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = t;
      }

      let numTeams = 2;
      const val = parseInt(input ? input.value : '2', 10) || 2;
      if (mode === 'teams') {
        numTeams = Math.max(2, Math.min(val, players.length));
      } else {
        const teamSize = Math.max(1, val);
        numTeams = Math.max(1, Math.ceil(players.length / teamSize));
      }

      const teams = Array.from({ length: numTeams }, () => []);
      shuffled.forEach((p, idx) => {
        teams[idx % numTeams].push(p);
      });

      const teamColors = [
        '#ef4444', '#3b82f6', '#10b981', '#f59e0b',
        '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'
      ];

      const copyText = teams.map((tm, idx) => `Team ${idx + 1} (${tm.length}):\n${tm.map(m => `- ${m}`).join('\n')}`).join('\n\n');

      liveRegion.innerHTML = `
        <div class="space-y-4 p-4 sm:p-6 animate-pop">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
              ${teams.length} Teams Generated (${players.length} players)
            </span>
            <button class="inline-flex items-center gap-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]" data-copy="${escapeHtml(copyText)}">
              Copy all teams
            </button>
          </div>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            ${teams.map((tm, idx) => `
              <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 shadow-sm">
                <div class="mb-3 flex items-center justify-between">
                  <div class="flex items-center gap-2">
                    <span class="h-3 w-3 rounded-full" style="background-color:${teamColors[idx % teamColors.length]}"></span>
                    <h3 class="font-bold text-[var(--ink)]">Team ${idx + 1}</h3>
                  </div>
                  <span class="rounded-full bg-[var(--bg)] px-2 py-0.5 text-xs font-semibold text-[var(--muted)] border border-[var(--rule)]">
                    ${tm.length} players
                  </span>
                </div>
                <ul class="space-y-1.5 text-sm text-[var(--ink)]">
                  ${tm.map(p => `
                    <li class="flex items-center gap-2 rounded-lg bg-[var(--bg)] px-2.5 py-1.5 text-xs font-medium">
                      <span class="text-[var(--muted)]">•</span>
                      <span>${escapeHtml(p)}</span>
                    </li>
                  `).join('')}
                </ul>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    });

    updatePlayerCount();
  }

  // -------------------------------------------------------------
  // Tool 9: Yes or No Decision Maker
  // -------------------------------------------------------------
  function initYesNo() {
    const container = document.querySelector('astro-island[opts*="YesNo"]') ||
                      (window.location.pathname.includes('yes-or-no') && document.querySelector('.overflow-hidden'));
    if (!container) return;

    const input = container.querySelector('input[type="text"]') || container.querySelector('input:not([type="checkbox"])');
    const checkbox = container.querySelector('input[type="checkbox"]'); // Include maybe
    const buttons = Array.from(container.querySelectorAll('button'));
    const askBtn = buttons.find(b => b.textContent.trim().toLowerCase().includes('oracle') || b.textContent.trim().toLowerCase().includes('ask'));
    const liveRegion = container.querySelector('[aria-live="polite"]');

    if (!askBtn || !liveRegion) return;

    let isThinking = false;
    function decide() {
      if (isThinking) return;
      isThinking = true;
      askBtn.disabled = true;
      playDiceSound();

      liveRegion.innerHTML = `
        <div class="text-center py-6 animate-pulse">
          <span class="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">Consulting the oracle…</span>
        </div>
      `;

      setTimeout(() => {
        isThinking = false;
        askBtn.disabled = false;
        playWinSound();

        const includeMaybe = checkbox ? checkbox.checked : false;
        let outcome = 'YES';
        const rand = (window.crypto && window.crypto.getRandomValues)
          ? (window.crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296)
          : Math.random();
        if (includeMaybe) {
          if (rand < 1 / 3) outcome = 'YES';
          else if (rand < 2 / 3) outcome = 'NO';
          else outcome = 'MAYBE';
        } else {
          outcome = rand < 0.5 ? 'YES' : 'NO';
        }

        const colorMap = {
          YES: 'text-emerald-500 border-emerald-500/40 bg-emerald-500/10',
          NO: 'text-rose-500 border-rose-500/40 bg-rose-500/10',
          MAYBE: 'text-amber-500 border-amber-500/40 bg-amber-500/10'
        };

        liveRegion.innerHTML = `
          <div class="flex flex-col items-center gap-4 py-8 animate-pop">
            <div class="flex h-32 w-32 items-center justify-center rounded-full border-4 shadow-xl ${colorMap[outcome]}">
              <span class="text-3xl font-black tracking-widest">${outcome}</span>
            </div>
            <p class="text-sm font-medium text-[var(--muted)]">
              ${outcome === 'YES' ? 'The signs are positive. Go for it!' : outcome === 'NO' ? 'Better think twice or reconsider.' : 'The outcome hangs in balance. Trust your gut.'}
            </p>
            <button class="inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 rounded-full px-8 py-3 text-base" id="hivly-oracle-again">
              Ask again
            </button>
          </div>
        `;

        const againBtn = document.getElementById('hivly-oracle-again');
        if (againBtn) againBtn.addEventListener('click', decide);
      }, 700);
    }

    askBtn.addEventListener('click', decide);
    if (input) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') decide();
      });
    }
  }

  // -------------------------------------------------------------
  // Tool 10: Password Generator
  // -------------------------------------------------------------
  function initPasswordGenerator() {
    const container = document.querySelector('astro-island[opts*="PasswordGenerator"]') ||
                      (window.location.pathname.includes('password-generator') && document.querySelector('.overflow-hidden'));
    if (!container) return;

    const rangeInput = container.querySelector('input[type="range"]');
    const lengthDisplay = container.querySelector('.w-8.text-center.font-bold');
    const checkboxes = Array.from(container.querySelectorAll('input[type="checkbox"]'));
    const buttons = Array.from(container.querySelectorAll('button'));
    const genBtn = buttons.find(b => b.textContent.trim().toLowerCase() === 'generate');

    if (!rangeInput || !genBtn) return;

    rangeInput.addEventListener('input', () => {
      if (lengthDisplay) lengthDisplay.textContent = rangeInput.value;
      generate();
    });

    checkboxes.forEach(cb => cb.addEventListener('change', generate));

    // Result display card
    let resultBox = container.querySelector('#hivly-pwd-result');
    if (!resultBox) {
      resultBox = document.createElement('div');
      resultBox.id = 'hivly-pwd-result';
      resultBox.className = 'p-4 sm:p-6 space-y-4';
      container.appendChild(resultBox);
    }

    function generate() {
      const len = parseInt(rangeInput.value, 10) || 16;
      const lower = checkboxes[0] ? checkboxes[0].checked : true;
      const upper = checkboxes[1] ? checkboxes[1].checked : true;
      const digits = checkboxes[2] ? checkboxes[2].checked : true;
      const symbols = checkboxes[3] ? checkboxes[3].checked : true;
      const excludeLookalikes = checkboxes[4] ? checkboxes[4].checked : false;

      let charset = '';
      if (lower) charset += 'abcdefghijklmnopqrstuvwxyz';
      if (upper) charset += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      if (digits) charset += '0123456789';
      if (symbols) charset += '!@#$%^&*()-_=+[]{}|;:,.<>?';

      if (excludeLookalikes) {
        charset = charset.replace(/[1lIO0]/g, '');
      }

      if (!charset) charset = 'abcdefghijklmnopqrstuvwxyz';

      let pwd = '';
      const array = new Uint32Array(len);
      if (window.crypto && window.crypto.getRandomValues) {
        window.crypto.getRandomValues(array);
        for (let i = 0; i < len; i++) {
          pwd += charset[array[i] % charset.length];
        }
      } else {
        for (let i = 0; i < len; i++) {
          pwd += charset[Math.floor(Math.random() * charset.length)];
        }
      }

      // Strength estimation
      let strength = 'Weak';
      let strengthColor = 'text-rose-500 bg-rose-500';
      if (len >= 16 && (lower + upper + digits + symbols >= 3)) {
        strength = 'Very Strong';
        strengthColor = 'text-emerald-500 bg-emerald-500';
      } else if (len >= 12 && (lower + upper + digits >= 2)) {
        strength = 'Strong';
        strengthColor = 'text-teal-500 bg-teal-500';
      } else if (len >= 8) {
        strength = 'Moderate';
        strengthColor = 'text-amber-500 bg-amber-500';
      }

      resultBox.innerHTML = `
        <div class="flex items-center justify-between rounded-xl border border-[var(--rule)] bg-[var(--card)] p-3.5 shadow-sm">
          <div class="select-all font-[var(--font-mono)] text-lg sm:text-xl font-bold tracking-wider text-[var(--ink)] break-all pr-3">
            ${escapeHtml(pwd)}
          </div>
          <button class="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]" data-copy="${escapeHtml(pwd)}">
            Copy
          </button>
        </div>
        <div class="flex items-center gap-3 text-xs text-[var(--muted)]">
          <span>Strength: <strong class="${strengthColor.split(' ')[0]} font-bold">${strength}</strong></span>
          <div class="h-2 flex-1 rounded-full bg-[var(--rule)] overflow-hidden">
            <div class="h-full ${strengthColor.split(' ')[1]} transition-all" style="width: ${strength === 'Very Strong' ? '100%' : strength === 'Strong' ? '75%' : strength === 'Moderate' ? '50%' : '25%'}"></div>
          </div>
        </div>
      `;
    }

    genBtn.addEventListener('click', () => {
      playDiceSound();
      generate();
    });

    generate();
  }

  // -------------------------------------------------------------
  // Tool 11: Random Word Generator
  // -------------------------------------------------------------
  function initRandomWordGenerator() {
    const container = document.querySelector('astro-island[opts*="WordGenerator"]') ||
                      (window.location.pathname.includes('random-word-generator') && document.querySelector('.overflow-hidden'));
    if (!container) return;

    const countInput = container.querySelector('input[type="number"]');
    const select = container.querySelector('select');
    const startsWithInput = container.querySelector('input[type="text"]');
    const buttons = Array.from(container.querySelectorAll('button'));
    const genBtn = buttons.find(b => b.textContent.trim().toLowerCase() === 'generate');

    if (!genBtn) return;

    const wordBank = {
      all: [
        'apple', 'bridge', 'castle', 'dragon', 'ember', 'forest', 'glacier', 'harbor',
        'island', 'jungle', 'knight', 'legend', 'meadow', 'nebula', 'ocean', 'palace',
        'quantum', 'river', 'shadow', 'temple', 'universe', 'valley', 'whisper', 'zenith',
        'breeze', 'canyon', 'dawn', 'eclipse', 'feather', 'galaxy', 'horizon', 'infinity',
        'journey', 'kingdom', 'lagoon', 'monarch', 'nautilus', 'oasis', 'phantom', 'quest'
      ]
    };

    let resultBox = container.querySelector('#hivly-word-result');
    if (!resultBox) {
      resultBox = document.createElement('div');
      resultBox.id = 'hivly-word-result';
      resultBox.className = 'p-4 sm:p-6 space-y-4';
      container.appendChild(resultBox);
    }

    function generate() {
      const count = Math.max(1, Math.min(parseInt(countInput ? countInput.value : '5', 10) || 5, 50));
      const filterLetter = (startsWithInput ? startsWithInput.value.trim().toLowerCase() : '');

      let pool = [...wordBank.all];
      if (filterLetter) {
        pool = pool.filter(w => w.startsWith(filterLetter));
      }
      if (pool.length === 0) pool = wordBank.all;

      playDiceSound();

      const chosen = [];
      for (let i = 0; i < count; i++) {
        chosen.push(pool[Math.floor(Math.random() * pool.length)]);
      }

      resultBox.innerHTML = `
        <div class="flex items-center justify-between border-b border-[var(--rule)] pb-2 text-xs text-[var(--muted)]">
          <span>${chosen.length} words generated</span>
          <button class="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink)] hover:text-[var(--accent)]" data-copy="${chosen.join(', ')}">Copy all</button>
        </div>
        <div class="flex flex-wrap gap-2 pt-2 animate-pop">
          ${chosen.map(w => `
            <span class="rounded-xl border border-[var(--rule)] bg-[var(--card)] px-3.5 py-2 font-medium text-[var(--ink)] shadow-sm">
              ${w}
            </span>
          `).join('')}
        </div>
      `;
    }

    genBtn.addEventListener('click', generate);
    generate();
  }

  // -------------------------------------------------------------
  // Tool 12: Bingo Card Generator
  // -------------------------------------------------------------
  function initBingoCardGenerator() {
    const container = document.querySelector('astro-island[opts*="BingoGenerator"]') ||
                      (window.location.pathname.includes('bingo-card-generator') && document.querySelector('.overflow-hidden'));
    if (!container) return;

    const countInput = container.querySelector('input[type="number"]');
    const freeSpaceCb = container.querySelector('input[type="checkbox"]');
    const buttons = Array.from(container.querySelectorAll('button'));
    const genBtn = buttons.find(b => b.textContent.trim().toLowerCase().includes('generate'));
    const printBtn = buttons.find(b => b.textContent.trim().toLowerCase().includes('print'));

    if (printBtn) {
      printBtn.addEventListener('click', () => window.print());
    }

    if (!genBtn) return;

    function generateBingoCard(useFreeCenter) {
      // B: 1-15, I: 16-30, N: 31-45, G: 46-60, O: 61-75
      function getColumn(min, max, count) {
        const pool = [];
        for (let i = min; i <= max; i++) pool.push(i);
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
        }
        return pool.slice(0, count);
      }

      const b = getColumn(1, 15, 5);
      const iCol = getColumn(16, 30, 5);
      const n = getColumn(31, 45, 5);
      const g = getColumn(46, 60, 5);
      const o = getColumn(61, 75, 5);

      const grid = [];
      for (let r = 0; r < 5; r++) {
        grid.push([b[r], iCol[r], (useFreeCenter && r === 2 ? 'FREE' : n[r]), g[r], o[r]]);
      }
      return grid;
    }

    // Replace the static SSR card grid so there is no zombie card above generated cards
    const ssrGrid = container.querySelector('.bingo-print > .grid, .overflow-hidden > .grid');
    let bingoContainer = container.querySelector('#hivly-bingo-cards');
    if (!bingoContainer) {
      bingoContainer = ssrGrid || document.createElement('div');
      bingoContainer.id = 'hivly-bingo-cards';
      bingoContainer.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 p-4 sm:p-6';
      if (!ssrGrid) container.appendChild(bingoContainer);
    }

    function render() {
      const maxCards = parseInt(countInput && countInput.getAttribute('max') ? countInput.getAttribute('max') : '12', 10) || 12;
      const numCards = Math.max(1, Math.min(parseInt(countInput ? countInput.value : '1', 10) || 1, maxCards));
      if (countInput) countInput.value = String(numCards);
      const useFreeCenter = freeSpaceCb ? freeSpaceCb.checked : true;
      playDiceSound();

      bingoContainer.innerHTML = Array.from({ length: numCards }, (_, idx) => {
        const card = generateBingoCard(useFreeCenter);
        return `
          <div class="bingo-card w-full rounded-2xl border border-[var(--rule)] bg-[var(--bg)] p-4 shadow-sm animate-pop">
            <h4 class="mb-2 text-center text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Card #${idx + 1}</h4>
            <div class="grid grid-cols-5 gap-1 text-center font-black text-lg text-[var(--accent)] pb-1">
              <span>B</span><span>I</span><span>N</span><span>G</span><span>O</span>
            </div>
            <div class="grid grid-cols-5 gap-1">
              ${card.flat().map(cell => `
                <div class="aspect-square flex items-center justify-center rounded-lg border border-[var(--rule)] bg-[var(--card)] font-bold text-sm text-[var(--ink)]">
                  ${cell === 'FREE' ? '<span class="text-xs font-black text-[var(--accent)]">FREE</span>' : cell}
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }).join('');
    }

    genBtn.addEventListener('click', render);
    if (freeSpaceCb) freeSpaceCb.addEventListener('change', render);
    render();
  }

  // -------------------------------------------------------------
  // Tool 13: Typing Speed Test
  // -------------------------------------------------------------
  function initTypingSpeedTest() {
    const container = document.querySelector('astro-island[opts*="TypingTest"]') ||
                      (window.location.pathname.includes('typing-speed-test') && document.querySelector('.overflow-hidden'));
    if (!container) return;

    const timeButtons = Array.from(container.querySelectorAll('.inline-flex button'));
    const buttons = Array.from(container.querySelectorAll('button'));
    const restartBtn = buttons.find(b => b.textContent.trim().toLowerCase() === 'restart');

    const passages = [
      'The quick brown fox jumps over the lazy dog while five dozen boxing wizards jump quickly across the glowing midnight stage.',
      'Good software feels effortless because every small edge case was tested carefully before anyone ever clicked the start button.',
      'Pack my box with five dozen liquor jugs and watch how fast your fingers fly across the keyboard with steady rhythm and focus.'
    ];
    let sampleText = passages[0];

    let duration = 30;
    let timer = null;
    let timeLeft = duration;
    let isStarted = false;
    let isFinished = false;

    // Replace the static SSR passage textbox so there is no zombie SSR passage
    const ssrBox = container.querySelector('[role="textbox"]');
    let displayArea = container.querySelector('#hivly-typing-display');
    if (!displayArea) {
      displayArea = document.createElement('div');
      displayArea.id = 'hivly-typing-display';
      displayArea.className = 'p-4 sm:p-6 space-y-4';
      if (ssrBox) ssrBox.replaceWith(displayArea);
      else container.appendChild(displayArea);
    }

    displayArea.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-3">
        <div class="flex items-center gap-5 text-xs font-semibold text-[var(--muted)]">
          <span>Time: <strong id="ht-time" class="text-lg text-[var(--accent)] font-black tabular-nums">${timeLeft}s</strong></span>
          <span>WPM: <strong id="ht-wpm" class="text-lg text-[var(--ink)] font-black tabular-nums">0</strong></span>
          <span>Accuracy: <strong id="ht-acc" class="text-lg text-[var(--ink)] font-black tabular-nums">100%</strong></span>
        </div>
        <span id="ht-status" class="text-xs font-medium text-[var(--muted)]">Click the text below and start typing</span>
      </div>
      <div id="ht-passage-box" class="relative cursor-text rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 sm:p-5 font-[var(--font-mono)] text-base leading-8 tracking-wide select-none focus-within:border-[var(--accent)]">
        <input id="ht-input" type="text" aria-label="Type the passage here" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" class="absolute inset-0 h-full w-full opacity-0 cursor-text" />
        <p id="ht-chars" class="relative pointer-events-none break-words"></p>
      </div>
    `;

    const input = displayArea.querySelector('#ht-input');
    const timeEl = displayArea.querySelector('#ht-time');
    const wpmEl = displayArea.querySelector('#ht-wpm');
    const accEl = displayArea.querySelector('#ht-acc');
    const statusEl = displayArea.querySelector('#ht-status');
    const charsEl = displayArea.querySelector('#ht-chars');
    const passageBox = displayArea.querySelector('#ht-passage-box');

    if (passageBox && input) {
      passageBox.addEventListener('click', () => input.focus());
    }

    timeButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const d = parseInt(btn.textContent, 10);
        if (!isNaN(d)) {
          duration = d;
          timeButtons.forEach(b => {
            b.setAttribute('aria-pressed', 'false');
            b.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          });
          btn.setAttribute('aria-pressed', 'true');
          btn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
          reset();
        }
      });
    });

    function computeStats(typed) {
      let correct = 0;
      let errs = 0;
      for (let i = 0; i < typed.length; i++) {
        if (typed[i] === sampleText[i]) correct++;
        else errs++;
      }
      const elapsedSec = duration - timeLeft;
      const wpm = elapsedSec > 0 ? Math.max(0, Math.round((correct / 5) / (elapsedSec / 60))) : 0;
      const accuracy = typed.length > 0 ? Math.round((correct / typed.length) * 100) : 100;
      return { wpm, accuracy, errs };
    }

    function render() {
      const typed = input ? input.value : '';
      const { wpm, accuracy } = computeStats(typed);
      if (timeEl) timeEl.textContent = `${timeLeft}s`;
      if (wpmEl) wpmEl.textContent = String(wpm);
      if (accEl) accEl.textContent = `${accuracy}%`;

      if (charsEl) {
        let html = '';
        for (let i = 0; i < sampleText.length; i++) {
          const ch = escapeHtml(sampleText[i]);
          if (i < typed.length) {
            const ok = typed[i] === sampleText[i];
            html += ok
              ? `<span class="text-emerald-400">${ch}</span>`
              : `<span class="bg-rose-500/25 text-rose-400 rounded-sm">${ch === ' ' ? '&nbsp;' : ch}</span>`;
          } else if (i === typed.length && !isFinished) {
            html += `<span class="border-b-2 border-[var(--accent)] text-[var(--ink)]">${ch}</span>`;
          } else {
            html += `<span class="text-[var(--muted)] opacity-70">${ch}</span>`;
          }
        }
        charsEl.innerHTML = html;
      }
    }

    function finishTest() {
      if (timer) clearInterval(timer);
      isFinished = true;
      if (input) input.disabled = true;
      const { wpm, accuracy } = computeStats(input ? input.value : '');
      if (statusEl) statusEl.textContent = `Done! ${wpm} WPM · ${accuracy}% accuracy`;
      playWinSound();
      render();
    }

    function reset() {
      if (timer) clearInterval(timer);
      isStarted = false;
      isFinished = false;
      timeLeft = duration;
      sampleText = passages[Math.floor(Math.random() * passages.length)];
      if (input) {
        input.disabled = false;
        input.value = '';
      }
      if (statusEl) statusEl.textContent = 'Click the text below and start typing';
      render();
    }

    if (input) {
      input.addEventListener('input', () => {
        if (isFinished) return;
        if (!isStarted) {
          isStarted = true;
          if (statusEl) statusEl.textContent = 'Typing...';
          timer = setInterval(() => {
            timeLeft--;
            if (timeLeft <= 0) {
              timeLeft = 0;
              finishTest();
              return;
            }
            render();
          }, 1000);
        }
        if (input.value.length >= sampleText.length) {
          finishTest();
        } else {
          render();
        }
      });
    }

    if (restartBtn) restartBtn.addEventListener('click', reset);
    reset();
  }

  // -------------------------------------------------------------
  // Initialization Lifecycle
  // -------------------------------------------------------------
  function initAll() {
    injectStyles();
    initGlobalCopyHandlers();

    initSpinTheWheel();
    initRandomNamePicker();
    initRandomNumberGenerator();
    initCoinFlip();
    initDiceRoller();
    initMagic8Ball();
    initRandomListShuffler();
    initRandomTeamGenerator();
    initYesNo();
    initPasswordGenerator();
    initRandomWordGenerator();
    initBingoCardGenerator();
    initTypingSpeedTest();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
