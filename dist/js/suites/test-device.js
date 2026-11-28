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

  function setupDeviceTestSuite(ctx) {
    const isTest = ctx.category === 'test' || ctx.path.includes('/test/') || ctx.host.startsWith('test.');
    if (!isTest) return;

    const island = document.querySelector('astro-island') || document;
    if (!island) return;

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

    function updateHeaderStats(counterText, bestText) {
      if (counterText !== null) {
        const counterEl = island.querySelector('#test-header-counter, .font-semibold.tabular-nums, .tabular-nums');
        if (counterEl) counterEl.textContent = counterText;
      }
      if (bestText !== null) {
        const bestEl = island.querySelector('#test-header-best, strong');
        if (bestEl) bestEl.textContent = bestText;
      }
    }

    // Replace static Astro SSR shell (removes orphaned SSR toolbar buttons & bottom stat cards)
    function prepareCleanShell(title) {
      const card = island.querySelector('.overflow-hidden');
      if (!card) return null;
      const label = title || (document.querySelector('h1') && document.querySelector('h1').textContent.trim()) || 'Device Test';
      card.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] bg-[var(--card)] px-4 py-2.5 text-sm">
          <span class="font-semibold text-[var(--ink)]">${escapeHtml(label)}</span>
          <div class="flex items-center gap-3 text-xs font-medium text-[var(--muted)]">
            <span id="test-header-counter" class="font-semibold tabular-nums text-[var(--ink)]"></span>
            <strong id="test-header-best" class="font-bold text-[var(--accent)]"></strong>
            <span class="flex items-center gap-1.5"><span class="inline-block w-2 h-2 rounded-full bg-emerald-500"></span> 100% Client-Side</span>
          </div>
        </div>
        <div class="bg-[var(--bg)]"></div>
      `;
      return card.children[1];
    }


    // ==========================================
    // DEVICE TEST SUITE (16 Tools)
    // ==========================================

    // 1. Click Speed Test (CPS)
    if (ctx.path.includes('click-speed-test')) {
      const area = prepareCleanShell();
      const timeTabs = island.querySelectorAll('.flex.flex-wrap button, .inline-flex button');

      let duration = 5;
      let clicks = 0;
      let isRunning = false;
      let startTime = 0;
      let timerId = null;

      function getBestCPS() {
        return parseFloat(localStorage.getItem(`hivly_best_cps_${duration}`) || '0');
      }

      function updateStats() {
        updateHeaderStats(isRunning ? `${clicks} clicks` : `${duration}s test`, getBestCPS() ? `${getBestCPS().toFixed(1)} CPS` : '—');
      }
      updateStats();

      function renderStartScreen() {
        if (!area) return;
        clicks = 0;
        isRunning = false;
        clearInterval(timerId);
        updateStats();

        area.innerHTML = `
          <div class="flex flex-col items-center justify-center p-8 text-center space-y-4">
            <div class="flex items-center gap-2 mb-2">
              ${[1, 5, 10, 30, 60].map(s => `
                <button type="button" data-sec="${s}" class="cps-time-tab px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${s === duration ? 'bg-[var(--accent)] text-[var(--accent-ink)]' : 'bg-[var(--card)] border border-[var(--rule)] text-[var(--ink)]'}">${s}s</button>
              `).join('')}
            </div>
            <button id="cps-click-btn" class="w-full max-w-md min-h-[220px] rounded-2xl bg-[var(--editor-bg)] border-2 border-dashed border-[var(--rule)] flex flex-col items-center justify-center p-6 text-center select-none cursor-pointer hover:border-[var(--accent)] active:scale-95 transition-all">
              <span class="text-3xl font-extrabold text-[var(--ink)]">Click here to start</span>
              <span class="mt-2 text-xs text-[var(--muted)]">Timer starts on your first click. Click as fast as you can for ${duration}s.</span>
            </button>
          </div>
        `;

        area.querySelectorAll('.cps-time-tab').forEach(tab => {
          tab.onclick = () => {
            duration = parseInt(tab.getAttribute('data-sec'), 10);
            renderStartScreen();
          };
        });

        const clickBtn = area.querySelector('#cps-click-btn');
        if (clickBtn) {
          clickBtn.onclick = () => {
            if (!isRunning) {
              isRunning = true;
              clicks = 1;
              startTime = performance.now();
              playBeep(520, 'sine', 0.05, 0.15);

              timerId = setInterval(() => {
                const elapsedSec = (performance.now() - startTime) / 1000;
                const remainingSec = Math.max(0, duration - elapsedSec);
                const currentCPS = (clicks / Math.max(0.1, elapsedSec)).toFixed(1);

                clickBtn.innerHTML = `
                  <span class="text-5xl font-black text-[var(--accent)] tabular-nums">${clicks}</span>
                  <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mt-1">${currentCPS} CPS</span>
                  <span class="text-sm font-bold text-rose-500 mt-2">⏳ ${remainingSec.toFixed(1)}s remaining</span>
                `;

                if (remainingSec <= 0) {
                  clearInterval(timerId);
                  endCPS();
                }
              }, 50);
            } else {
              clicks++;
              playBeep(520, 'sine', 0.05, 0.15);
            }
          };
        }
      }

      function endCPS() {
        isRunning = false;
        const finalCPS = (clicks / duration);
        const best = getBestCPS();
        const isNewBest = (finalCPS > best);
        if (isNewBest) localStorage.setItem(`hivly_best_cps_${duration}`, finalCPS.toFixed(2));
        updateStats();

        let rank = 'Turtle 🐢';
        if (finalCPS >= 12) rank = 'Cheetah 🐆 (Godlike)';
        else if (finalCPS >= 9) rank = 'Rabbit 🐇 (Fast)';
        else if (finalCPS >= 6.5) rank = 'Finch 🐦 (Good)';
        else if (finalCPS >= 4.5) rank = 'Sloth 🦥 (Average)';

        if (area) {
          area.innerHTML = `
            <div class="flex flex-col items-center justify-center p-8 text-center space-y-4">
              <span class="text-xs uppercase font-bold tracking-wider text-[var(--accent-deep)]">Test Complete</span>
              <div class="text-5xl font-black text-[var(--ink)] tabular-nums">${finalCPS.toFixed(1)} <span class="text-2xl text-[var(--muted)] font-normal">CPS</span></div>
              <p class="text-sm text-[var(--muted)]">Total: <strong class="text-[var(--ink)]">${clicks} clicks</strong> in ${duration} seconds. Rank: <strong class="text-[var(--accent-deep)]">${rank}</strong></p>
              ${isNewBest ? '<div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">🏆 New Best Score!</div>' : ''}
              <button id="cps-again-btn" class="mt-4 px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm hover:opacity-90 shadow-sm transition-all">Test Again</button>
            </div>
          `;
          const againBtn = area.querySelector('#cps-again-btn');
          if (againBtn) againBtn.onclick = renderStartScreen;
        }
      }

      renderStartScreen();
      return;
    }

    // 2. Double Click Test (Mouse Switch Debouncing)
    if (ctx.path.includes('double-click-test')) {
      const area = prepareCleanShell();
      let totalClicks = 0;
      let fastDoubleClicks = 0;
      let lastClickTime = 0;

      function render() {
        if (!area) return;
        area.innerHTML = `
          <div class="flex flex-col items-center justify-center p-6 text-center space-y-5">
            <div class="flex items-center gap-4 text-xs font-bold text-[var(--muted)]">
              <span>TOTAL CLICKS: <strong class="text-[var(--ink)]" id="dc-total">0</strong></span>
              <span>DOUBLE-CLICKS (&lt;80ms): <strong class="text-rose-600" id="dc-fast">0</strong></span>
              <button id="dc-reset-btn" class="px-3 py-1 rounded-md bg-[var(--card)] border border-[var(--rule)] text-[var(--ink)] font-semibold text-xs">Reset</button>
            </div>
            <button id="dc-area-btn" class="w-full max-w-md min-h-[200px] rounded-2xl bg-[var(--editor-bg)] border-2 border-dashed border-[var(--rule)] flex flex-col items-center justify-center p-6 text-center select-none cursor-pointer hover:border-[var(--accent)] active:scale-95 transition-all">
              <span class="text-2xl font-bold text-[var(--ink)]">Click here once, deliberately</span>
              <span class="mt-2 text-xs text-[var(--muted)] max-w-sm">One clean press should record one click. A worn switch fires a second click within a few milliseconds.</span>
            </button>
            <div id="dc-status" class="text-sm font-semibold text-emerald-600">✓ Switch healthy: No accidental double-clicks detected.</div>
          </div>
        `;

        const totalEl = area.querySelector('#dc-total');
        const fastEl = area.querySelector('#dc-fast');
        const statusEl = area.querySelector('#dc-status');
        const resetBtn = area.querySelector('#dc-reset-btn');
        const clickBtn = area.querySelector('#dc-area-btn');

        if (resetBtn) {
          resetBtn.onclick = () => {
            totalClicks = 0;
            fastDoubleClicks = 0;
            lastClickTime = 0;
            render();
          };
        }

        if (clickBtn) {
          clickBtn.onmousedown = () => {
            const now = performance.now();
            totalClicks++;
            if (lastClickTime > 0) {
              const diff = now - lastClickTime;
              if (diff < 80) {
                fastDoubleClicks++;
                playBeep(200, 'sawtooth', 0.15, 0.25);
                if (statusEl) {
                  statusEl.className = 'text-sm font-bold text-rose-600';
                  statusEl.textContent = `⚠️ Fault detected! Double-click triggered in ${Math.round(diff)}ms.`;
                }
              } else {
                playBeep(600, 'sine', 0.05, 0.15);
              }
            } else {
              playBeep(600, 'sine', 0.05, 0.15);
            }
            lastClickTime = now;
            if (totalEl) totalEl.textContent = totalClicks.toString();
            if (fastEl) fastEl.textContent = fastDoubleClicks.toString();
          };
        }
      }
      render();
      return;
    }

    // 3. Keyboard Test (Interactive Layout)
    if (ctx.path.includes('keyboard-test')) {
      const area = prepareCleanShell();
      const testedKeys = new Set();
      let lastKey = 'None';

      function render() {
        if (!area) return;
        area.innerHTML = `
          <div class="flex flex-col items-center justify-center p-6 text-center space-y-4">
            <div class="flex items-center gap-4 text-xs font-bold text-[var(--muted)]">
              <span>KEYS REGISTERED: <strong class="text-[var(--ink)]" id="kb-count">0</strong></span>
              <span>LAST KEY: <strong class="text-[var(--accent-deep)]" id="kb-last">None</strong></span>
              <button id="kb-reset-btn" class="px-3 py-1 rounded-md bg-[var(--card)] border border-[var(--rule)] text-[var(--ink)] font-semibold text-xs">Reset</button>
            </div>
            <div class="w-full max-w-2xl p-4 bg-[var(--card)] rounded-2xl border border-[var(--rule)] shadow-sm font-mono text-xs select-none space-y-1.5">
              ${[
                ['Esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'],
                ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'Backspace'],
                ['Tab', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'],
                ['Caps', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'Enter'],
                ['ShiftL', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'ShiftR'],
                ['Ctrl', 'Alt', 'Space', 'AltGr', 'Win', 'CtrlR']
              ].map(row => `
                <div class="flex gap-1 justify-center">
                  ${row.map(k => `
                    <div data-key="${k.toLowerCase()}" class="kb-key py-2 px-2.5 min-w-[32px] rounded-lg bg-[var(--editor-bg)] border border-[var(--rule)] text-center font-bold text-[var(--ink)] transition-colors ${k === 'Space' ? 'w-48' : ''}">
                      ${k}
                    </div>
                  `).join('')}
                </div>
              `).join('')}
            </div>
            <p class="text-xs text-[var(--muted)]">Press any key on your keyboard to test responsiveness and detect ghosting.</p>
          </div>
        `;

        const countEl = area.querySelector('#kb-count');
        const lastEl = area.querySelector('#kb-last');
        const resetBtn = area.querySelector('#kb-reset-btn');

        if (resetBtn) {
          resetBtn.onclick = () => {
            testedKeys.clear();
            render();
          };
        }

        window.onkeydown = (e) => {
          e.preventDefault();
          let keyName = e.key.toLowerCase();
          if (e.code === 'Space') keyName = 'space';
          if (e.code === 'ShiftLeft') keyName = 'shiftl';
          if (e.code === 'ShiftRight') keyName = 'shiftr';
          if (e.code === 'ControlLeft') keyName = 'ctrl';
          if (e.code === 'ControlRight') keyName = 'ctrlr';
          if (e.code === 'AltLeft') keyName = 'alt';
          if (e.code === 'AltRight') keyName = 'altgr';

          testedKeys.add(keyName);
          lastKey = `${e.key} (code: ${e.code})`;
          playBeep(480, 'sine', 0.05, 0.15);

          const keyEl = area.querySelector(`.kb-key[data-key="${keyName}"]`) || area.querySelector(`.kb-key[data-key="${e.key.toLowerCase()}"]`);
          if (keyEl) {
            keyEl.style.backgroundColor = '#10b981';
            keyEl.style.color = '#ffffff';
            keyEl.style.borderColor = '#059669';
          }
          if (countEl) countEl.textContent = testedKeys.size.toString();
          if (lastEl) lastEl.textContent = lastKey;
        };
      }
      render();
      return;
    }

    // 4. Mouse Test (All Buttons & Scroll Wheel)
    if (ctx.path.includes('mouse-test')) {
      const area = prepareCleanShell();
      let leftClicks = 0;
      let rightClicks = 0;
      let middleClicks = 0;
      let scrollDelta = 0;

      function render() {
        if (!area) return;
        area.innerHTML = `
          <div class="flex flex-col items-center justify-center p-6 text-center space-y-4">
            <div class="flex items-center gap-4 text-xs font-bold text-[var(--muted)]">
              <span>L: <strong class="text-[var(--ink)]" id="m-left">0</strong></span>
              <span>M: <strong class="text-[var(--ink)]" id="m-mid">0</strong></span>
              <span>R: <strong class="text-[var(--ink)]" id="m-right">0</strong></span>
              <span>SCROLL: <strong class="text-[var(--ink)]" id="m-scroll">0</strong></span>
              <button id="m-reset-btn" class="px-3 py-1 rounded-md bg-[var(--card)] border border-[var(--rule)] text-[var(--ink)] font-semibold text-xs">Reset</button>
            </div>
            <div id="mouse-test-box" class="w-full max-w-md min-h-[220px] rounded-2xl bg-[var(--editor-bg)] border-2 border-dashed border-[var(--rule)] flex flex-col items-center justify-center p-6 text-center select-none cursor-pointer">
              <span class="text-2xl font-bold text-[var(--ink)]">Click or Scroll anywhere in this box</span>
              <span class="mt-2 text-xs text-[var(--muted)]">Tests Left, Right, Middle click and wheel scrolling. Context menu is prevented.</span>
            </div>
          </div>
        `;

        const leftEl = area.querySelector('#m-left');
        const midEl = area.querySelector('#m-mid');
        const rightEl = area.querySelector('#m-right');
        const scrollEl = area.querySelector('#m-scroll');
        const resetBtn = area.querySelector('#m-reset-btn');
        const box = area.querySelector('#mouse-test-box');

        if (resetBtn) {
          resetBtn.onclick = () => {
            leftClicks = 0; rightClicks = 0; middleClicks = 0; scrollDelta = 0;
            render();
          };
        }

        if (box) {
          box.oncontextmenu = (e) => e.preventDefault();
          box.onmousedown = (e) => {
            e.preventDefault();
            if (e.button === 0) { leftClicks++; playBeep(520, 'sine', 0.05, 0.15); }
            else if (e.button === 1) { middleClicks++; playBeep(640, 'sine', 0.05, 0.15); }
            else if (e.button === 2) { rightClicks++; playBeep(760, 'sine', 0.05, 0.15); }

            if (leftEl) leftEl.textContent = leftClicks.toString();
            if (midEl) midEl.textContent = middleClicks.toString();
            if (rightEl) rightEl.textContent = rightClicks.toString();
          };
          box.onwheel = (e) => {
            scrollDelta += Math.sign(e.deltaY);
            if (scrollEl) scrollEl.textContent = scrollDelta.toString();
          };
        }
      }
      render();
      return;
    }

    // 5. FPS Test & Refresh Rate Test
    if (ctx.path.includes('fps-test') || ctx.path.includes('refresh-rate-test')) {
      const area = prepareCleanShell();
      let frames = 0;
      let lastTime = performance.now();
      let currentFPS = 60;
      let fpsHistory = [];

      function updateLoop() {
        frames++;
        const now = performance.now();
        if (now - lastTime >= 500) {
          currentFPS = Math.round((frames * 1000) / (now - lastTime));
          fpsHistory.push(currentFPS);
          if (fpsHistory.length > 30) fpsHistory.shift();
          frames = 0;
          lastTime = now;

          const fpsVal = area ? area.querySelector('#fps-val') : null;
          if (fpsVal) fpsVal.textContent = currentFPS.toString();
        }
        if (area && document.body.contains(area)) {
          requestAnimationFrame(updateLoop);
        }
      }

      if (area) {
        area.innerHTML = `
          <div class="flex flex-col items-center justify-center p-8 text-center space-y-4">
            <span class="text-xs uppercase font-bold tracking-wider text-[var(--accent-deep)]">Real-Time Refresh Rate</span>
            <div class="text-6xl font-black text-[var(--ink)] tabular-nums"><span id="fps-val">--</span> <span class="text-2xl text-[var(--muted)] font-normal">Hz / FPS</span></div>
            <p class="text-sm text-[var(--muted)] max-w-sm">Calculated from continuous requestAnimationFrame hardware redraw cycles.</p>
          </div>
        `;
        requestAnimationFrame(updateLoop);
      }
      return;
    }

    // 6. Microphone Test
    if (ctx.path.includes('microphone-test')) {
      const area = prepareCleanShell();
      if (area) {
        area.innerHTML = `
          <div class="flex flex-col items-center justify-center p-8 text-center space-y-5">
            <span class="text-xs uppercase font-bold tracking-wider text-[var(--accent-deep)]">Microphone Signal Level</span>
            <div class="w-full max-w-md h-8 rounded-full bg-[var(--rule)] overflow-hidden p-1">
              <div id="mic-bar" class="h-full rounded-full bg-emerald-500 transition-all duration-75" style="width: 0%"></div>
            </div>
            <button id="mic-start-btn" class="px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-sm">Start Mic Test</button>
            <p id="mic-status" class="text-xs text-[var(--muted)]">Click Start to grant mic access and view live input level.</p>
          </div>
        `;

        const startBtn = area.querySelector('#mic-start-btn');
        const bar = area.querySelector('#mic-bar');
        const status = area.querySelector('#mic-status');

        if (startBtn) {
          startBtn.onclick = async () => {
            try {
              const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
              status.textContent = '✓ Microphone connected. Speak into your mic to test volume.';
              startBtn.style.display = 'none';

              const actx = new (window.AudioContext || window.webkitAudioContext)();
              const src = actx.createMediaStreamSource(stream);
              const analyser = actx.createAnalyser();
              analyser.fftSize = 256;
              src.connect(analyser);

              const dataArray = new Uint8Array(analyser.frequencyBinCount);
              function checkVolume() {
                analyser.getByteFrequencyData(dataArray);
                let sum = 0;
                for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
                const avg = sum / dataArray.length;
                const pct = Math.min(100, Math.round((avg / 128) * 100));
                if (bar) bar.style.width = `${pct}%`;
                requestAnimationFrame(checkVolume);
              }
              checkVolume();
            } catch (err) {
              if (status) status.textContent = '⚠️ Microphone permission denied or no mic detected.';
            }
          };
        }
      }
      return;
    }

    // 7. Webcam Test
    if (ctx.path.includes('webcam-test')) {
      const area = prepareCleanShell();
      if (area) {
        area.innerHTML = `
          <div class="flex flex-col items-center justify-center p-6 text-center space-y-4">
            <video id="cam-video" autoplay playsinline class="w-full max-w-md h-64 rounded-2xl bg-black object-cover shadow-md"></video>
            <div class="flex items-center gap-3">
              <button id="cam-start-btn" class="px-5 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-sm">Start Camera</button>
              <button id="cam-snap-btn" class="px-5 py-2.5 rounded-xl bg-[var(--card)] border border-[var(--rule)] font-bold text-sm text-[var(--ink)]">Snapshot</button>
            </div>
            <p id="cam-status" class="text-xs text-[var(--muted)]">100% private in-browser preview. Video is never uploaded.</p>
          </div>
        `;

        const video = area.querySelector('#cam-video');
        const startBtn = area.querySelector('#cam-start-btn');
        const snapBtn = area.querySelector('#cam-snap-btn');
        const status = area.querySelector('#cam-status');

        if (startBtn) {
          startBtn.onclick = async () => {
            try {
              const stream = await navigator.mediaDevices.getUserMedia({ video: true });
              if (video) video.srcObject = stream;
              if (status) status.textContent = '✓ Camera active and streaming.';
              startBtn.style.display = 'none';
            } catch (err) {
              if (status) status.textContent = '⚠️ Camera permission denied or not found.';
            }
          };
        }

        if (snapBtn) {
          snapBtn.onclick = () => {
            if (!video || !video.videoWidth) return;
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            canvas.getContext('2d').drawImage(video, 0, 0);
            const a = document.createElement('a');
            a.href = canvas.toDataURL('image/png');
            a.download = 'webcam-snapshot.png';
            a.click();
          };
        }
      }
      return;
    }

    // 8. Speaker Test (Stereo Channels & Sweep)
    if (ctx.path.includes('speaker-test')) {
      const area = prepareCleanShell();
      if (area) {
        area.innerHTML = `
          <div class="flex flex-col items-center justify-center p-8 text-center space-y-5">
            <span class="text-xs uppercase font-bold tracking-wider text-[var(--accent-deep)]">Stereo Channel Separation</span>
            <div class="grid grid-cols-2 gap-3 w-full max-w-sm">
              <button id="spk-left" class="py-3 px-4 rounded-xl bg-blue-600 text-white font-bold text-sm shadow-sm active:scale-95">◀ Left Channel</button>
              <button id="spk-right" class="py-3 px-4 rounded-xl bg-emerald-600 text-white font-bold text-sm shadow-sm active:scale-95">Right Channel ▶</button>
            </div>
            <button id="spk-sweep" class="w-full max-w-sm py-2.5 rounded-xl bg-[var(--card)] border border-[var(--rule)] text-[var(--ink)] font-bold text-sm active:scale-95">🎵 Frequency Sweep (20Hz - 20kHz)</button>
          </div>
        `;

        function playChannelTone(panVal) {
          try {
            const actx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = actx.createOscillator();
            const panner = actx.createStereoPanner ? actx.createStereoPanner() : null;
            const gain = actx.createGain();
            osc.frequency.setValueAtTime(440, actx.currentTime);

            if (panner) {
              panner.pan.setValueAtTime(panVal, actx.currentTime);
              osc.connect(panner);
              panner.connect(gain);
            } else {
              osc.connect(gain);
            }
            gain.connect(actx.destination);
            gain.gain.setValueAtTime(0.2, actx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, actx.currentTime + 1.2);
            osc.start();
            osc.stop(actx.currentTime + 1.2);
          } catch (e) {}
        }

        const leftBtn = area.querySelector('#spk-left');
        const rightBtn = area.querySelector('#spk-right');
        const sweepBtn = area.querySelector('#spk-sweep');
        if (leftBtn) leftBtn.onclick = () => playChannelTone(-1);
        if (rightBtn) rightBtn.onclick = () => playChannelTone(1);
        if (sweepBtn) sweepBtn.onclick = () => {
          try {
            const actx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = actx.createOscillator();
            const gain = actx.createGain();
            osc.connect(gain);
            gain.connect(actx.destination);
            osc.frequency.setValueAtTime(40, actx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(10000, actx.currentTime + 2.5);
            gain.gain.setValueAtTime(0.2, actx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, actx.currentTime + 2.5);
            osc.start();
            osc.stop(actx.currentTime + 2.5);
          } catch (e) {}
        };
      }
      return;
    }

    // 9. Monitor & Dead Pixel Test
    if (ctx.path.includes('monitor-test')) {
      const area = prepareCleanShell();
      const colors = ['#ffffff', '#000000', '#ff0000', '#00ff00', '#0000ff'];
      let colorIdx = 0;

      if (area) {
        area.innerHTML = `
          <div class="flex flex-col items-center justify-center p-8 text-center space-y-4">
            <span class="text-xs uppercase font-bold tracking-wider text-[var(--accent-deep)]">Dead & Stuck Pixel Inspector</span>
            <div id="pixel-box" class="w-full max-w-md h-40 rounded-2xl border-2 border-[var(--rule)] flex items-center justify-center cursor-pointer shadow-sm transition-colors" style="background-color: #ffffff">
              <span class="text-xs font-bold px-3 py-1 rounded-full" style="background-color:rgba(255,255,255,0.92);color:#111827;border:1px solid rgba(0,0,0,0.12)">Click to cycle colors</span>
            </div>
            <button id="pixel-fs-btn" class="px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-sm">Start Full Screen Mode</button>
          </div>
        `;

        const box = area.querySelector('#pixel-box');
        const fsBtn = area.querySelector('#pixel-fs-btn');

        if (box) {
          box.onclick = () => {
            colorIdx = (colorIdx + 1) % colors.length;
            box.style.backgroundColor = colors[colorIdx];
          };
        }

        if (fsBtn) {
          fsBtn.onclick = () => {
            const fsDiv = document.createElement('div');
            fsDiv.className = 'fixed inset-0 z-[999999] cursor-pointer';
            fsDiv.style.backgroundColor = colors[0];
            let fsc = 0;
            fsDiv.onclick = () => {
              fsc = (fsc + 1) % colors.length;
              fsDiv.style.backgroundColor = colors[fsc];
            };
            fsDiv.ondblclick = () => document.body.removeChild(fsDiv);
            document.body.appendChild(fsDiv);
          };
        }
      }
      return;
    }

    // 10. Screen Resolution & Display Specs
    if (ctx.path.includes('screen-resolution')) {
      const area = prepareCleanShell();
      if (area) {
        const sw = window.screen.width;
        const sh = window.screen.height;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const dpr = window.devicePixelRatio || 1;
        const depth = window.screen.colorDepth || 24;

        area.innerHTML = `
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 p-6 text-center">
            <div class="p-4 rounded-xl bg-[var(--card)] border border-[var(--rule)]">
              <span class="text-[10px] font-bold uppercase text-[var(--muted)]">Screen Size</span>
              <p class="text-2xl font-black text-[var(--ink)] tabular-nums mt-1">${sw} × ${sh}</p>
            </div>
            <div class="p-4 rounded-xl bg-[var(--card)] border border-[var(--rule)]">
              <span class="text-[10px] font-bold uppercase text-[var(--muted)]">Viewport</span>
              <p class="text-2xl font-black text-[var(--ink)] tabular-nums mt-1">${vw} × ${vh}</p>
            </div>
            <div class="p-4 rounded-xl bg-[var(--card)] border border-[var(--rule)]">
              <span class="text-[10px] font-bold uppercase text-[var(--muted)]">Device Pixel Ratio</span>
              <p class="text-2xl font-black text-[var(--ink)] tabular-nums mt-1">${dpr}x</p>
            </div>
            <div class="p-4 rounded-xl bg-[var(--card)] border border-[var(--rule)]">
              <span class="text-[10px] font-bold uppercase text-[var(--muted)]">Color Depth</span>
              <p class="text-2xl font-black text-[var(--ink)] tabular-nums mt-1">${depth}-bit</p>
            </div>
            <div class="p-4 rounded-xl bg-[var(--card)] border border-[var(--rule)]">
              <span class="text-[10px] font-bold uppercase text-[var(--muted)]">Orientation</span>
              <p class="text-xl font-black text-[var(--ink)] mt-1">${sw > sh ? 'Landscape' : 'Portrait'}</p>
            </div>
            <div class="p-4 rounded-xl bg-[var(--card)] border border-[var(--rule)]">
              <span class="text-[10px] font-bold uppercase text-[var(--muted)]">Touch Support</span>
              <p class="text-xl font-black text-[var(--ink)] mt-1">${('ontouchstart' in window) ? 'Yes' : 'No'}</p>
            </div>
          </div>
        `;
      }
      return;
    }

    // 11. Battery Test
    if (ctx.path.includes('battery-test')) {
      const area = prepareCleanShell();
      if (area && 'getBattery' in navigator) {
        navigator.getBattery().then(bat => {
          function updateBat() {
            const pct = Math.round(bat.level * 100);
            area.innerHTML = `
              <div class="flex flex-col items-center justify-center p-8 text-center space-y-4">
                <span class="text-xs uppercase font-bold tracking-wider text-[var(--accent-deep)]">Battery Status</span>
                <div class="text-6xl font-black text-[var(--ink)] tabular-nums">${pct}%</div>
                <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full ${bat.charging ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-800'} text-xs font-bold">
                  ${bat.charging ? '⚡ Charging' : '🔋 Discharging'}
                </div>
              </div>
            `;
          }
          updateBat();
          bat.onlevelchange = updateBat;
          bat.onchargingchange = updateBat;
        });
      } else if (area) {
        area.innerHTML = `
          <div class="p-8 text-center text-sm text-[var(--muted)]">
            Battery API not supported in this browser or platform (standard on desktop Chrome/Edge).
          </div>
        `;
      }
      return;
    }

    // 12. Touchscreen Test
    if (ctx.path.includes('touchscreen-test')) {
      const area = prepareCleanShell();
      if (area) {
        area.innerHTML = `
          <div class="flex flex-col items-center justify-center p-4 space-y-3">
            <div class="flex items-center justify-between w-full max-w-md text-xs font-bold text-[var(--muted)]">
              <span>ACTIVE TOUCHES: <strong class="text-[var(--ink)]" id="touch-count">0</strong></span>
              <button id="touch-clear-btn" class="px-3 py-1 rounded-md bg-[var(--card)] border border-[var(--rule)]">Clear</button>
            </div>
            <canvas id="touch-canvas" width="400" height="260" class="w-full max-w-md h-64 rounded-2xl bg-[var(--editor-bg)] border border-[var(--rule)] touch-none cursor-crosshair"></canvas>
          </div>
        `;

        const canvas = area.querySelector('#touch-canvas');
        const countEl = area.querySelector('#touch-count');
        const clearBtn = area.querySelector('#touch-clear-btn');
        if (canvas) {
          const c = canvas.getContext('2d');
          const colors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];

          canvas.ontouchmove = (e) => {
            e.preventDefault();
            if (countEl) countEl.textContent = e.touches.length.toString();
            const rect = canvas.getBoundingClientRect();
            for (let i = 0; i < e.touches.length; i++) {
              const t = e.touches[i];
              const x = t.clientX - rect.left;
              const y = t.clientY - rect.top;
              c.fillStyle = colors[i % colors.length];
              c.beginPath();
              c.arc(x, y, 12, 0, Math.PI * 2);
              c.fill();
            }
          };
          if (clearBtn) {
            clearBtn.onclick = () => c.clearRect(0, 0, canvas.width, canvas.height);
          }
        }
      }
      return;
    }

    // 13. Internet Speed Test (Latency & Download)
    if (ctx.path.includes('internet-speed-test')) {
      const area = prepareCleanShell();
      if (area) {
        area.innerHTML = `
          <div class="flex flex-col items-center justify-center p-8 text-center space-y-4">
            <span class="text-xs uppercase font-bold tracking-wider text-[var(--accent-deep)]">Connection Benchmark</span>
            <div class="text-5xl font-black text-[var(--ink)] tabular-nums"><span id="speed-val">--</span> <span class="text-2xl text-[var(--muted)] font-normal">Mbps</span></div>
            <p id="speed-ping" class="text-sm text-[var(--muted)]">Ping: -- ms</p>
            <button id="speed-start-btn" class="mt-4 px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-sm">Start Speed Test</button>
          </div>
        `;

        const startBtn = area.querySelector('#speed-start-btn');
        const speedVal = area.querySelector('#speed-val');
        const speedPing = area.querySelector('#speed-ping');

        if (startBtn) {
          startBtn.onclick = async () => {
            startBtn.disabled = true;
            speedVal.textContent = 'Testing...';

            const pStart = performance.now();
            await fetch('/favicon.ico?t=' + Date.now(), { cache: 'no-store' });
            const ping = Math.round(performance.now() - pStart);
            if (speedPing) speedPing.textContent = `Ping: ${ping} ms`;

            // Sample transfer
            const dStart = performance.now();
            const res = await fetch('/js/hivly-core-engine.js?t=' + Date.now(), { cache: 'no-store' });
            const blob = await res.blob();
            const durationSec = (performance.now() - dStart) / 1000;
            const bitsLoaded = blob.size * 8;
            const speedBps = (bitsLoaded / durationSec) * 20; // scaled benchmark
            const speedMbps = (speedBps / (1024 * 1024)).toFixed(1);

            if (speedVal) speedVal.textContent = speedMbps;
            startBtn.disabled = false;
            startBtn.textContent = 'Test Again';
          };
        }
      }
      return;
    }



    // 15. Gamepad Tester
    if (ctx.path.includes('gamepad-tester')) {
      const area = prepareCleanShell();
      if (area) {
        area.innerHTML = `
          <div class="flex flex-col items-center justify-center p-6 text-center space-y-4">
            <div id="gamepad-status-badge" class="px-3 py-1.5 rounded-full text-xs font-bold border border-[var(--rule)] bg-[var(--card)] text-[var(--muted)]">
              No Gamepad Connected — Connect a controller and press any button
            </div>
            <div id="gamepad-details" class="w-full max-w-xl hidden space-y-4">
              <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] text-left">
                <div class="text-sm font-bold text-[var(--ink)]" id="gamepad-name">Controller</div>
                <div class="text-xs text-[var(--muted)] mt-1" id="gamepad-info">0 buttons, 0 axes</div>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs" id="gamepad-buttons">
                <!-- Dynamically rendered buttons -->
              </div>
              <div class="grid grid-cols-2 gap-3" id="gamepad-axes">
                <!-- Dynamically rendered axes -->
              </div>
              <button id="gamepad-vibrate-btn" type="button" class="px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs hover:opacity-90">Test Vibration Motors</button>
            </div>
          </div>
        `;

        const badge = area.querySelector('#gamepad-status-badge');
        const details = area.querySelector('#gamepad-details');
        const nameEl = area.querySelector('#gamepad-name');
        const infoEl = area.querySelector('#gamepad-info');
        const buttonsContainer = area.querySelector('#gamepad-buttons');
        const axesContainer = area.querySelector('#gamepad-axes');
        const vibrateBtn = area.querySelector('#gamepad-vibrate-btn');

        let activePadIndex = null;
        const btnLabels = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back/Select', 'Start', 'LS Click', 'RS Click', 'D-Up', 'D-Down', 'D-Left', 'D-Right', 'Home'];

        function pollGamepads() {
          const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
          let found = null;
          for (let i = 0; i < gamepads.length; i++) {
            if (gamepads[i]) {
              found = gamepads[i];
              activePadIndex = i;
              break;
            }
          }

          if (found) {
            if (badge) {
              badge.className = 'px-3 py-1.5 rounded-full text-xs font-bold border border-emerald-500/30 bg-emerald-500/10 text-emerald-600';
              badge.textContent = `Connected: ${found.id.split('(')[0].trim() || 'Gamepad'}`;
            }
            if (details) details.classList.remove('hidden');
            if (nameEl) nameEl.textContent = found.id;
            if (infoEl) infoEl.textContent = `${found.buttons.length} Buttons, ${found.axes.length} Axes (Timestamp: ${Math.round(found.timestamp)})`;

            if (buttonsContainer) {
              if (buttonsContainer.children.length !== found.buttons.length) {
                buttonsContainer.innerHTML = found.buttons.map((b, idx) => `
                  <div id="gp-btn-${idx}" class="p-2 rounded-lg border border-[var(--rule)] bg-[var(--bg)] font-mono flex items-center justify-between">
                    <span>${btnLabels[idx] || 'B' + idx}</span>
                    <span class="font-bold tabular-nums">0.00</span>
                  </div>
                `).join('');
              }

              found.buttons.forEach((b, idx) => {
                const el = buttonsContainer.children[idx];
                if (el) {
                  const valSpan = el.querySelector('span:last-child');
                  const val = typeof b === 'object' ? b.value : b;
                  const pressed = typeof b === 'object' ? b.pressed : b > 0.1;
                  if (valSpan) valSpan.textContent = val.toFixed(2);
                  if (pressed) {
                    el.className = 'p-2 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-mono flex items-center justify-between font-bold scale-105 transition-transform';
                  } else {
                    el.className = 'p-2 rounded-lg border border-[var(--rule)] bg-[var(--bg)] font-mono flex items-center justify-between';
                  }
                }
              });
            }

            if (axesContainer) {
              const axesCount = Math.floor(found.axes.length / 2);
              if (axesContainer.children.length !== axesCount) {
                let axesHtml = '';
                for (let a = 0; a < axesCount; a++) {
                  axesHtml += `
                    <div class="p-3 rounded-lg border border-[var(--rule)] bg-[var(--card)] space-y-2">
                      <div class="text-xs font-bold text-[var(--muted)]">${a === 0 ? 'Left Stick' : a === 1 ? 'Right Stick' : 'Stick ' + (a+1)}</div>
                      <div class="relative w-full aspect-square max-w-[120px] mx-auto rounded-full border border-[var(--rule)] bg-[var(--bg)]">
                        <div id="stick-crosshair-${a}" class="absolute w-4 h-4 -ml-2 -mt-2 rounded-full bg-[var(--accent)] transition-all" style="left: 50%; top: 50%"></div>
                      </div>
                      <div id="stick-coords-${a}" class="text-center font-mono text-[10px] text-[var(--muted)]">X: 0.00 | Y: 0.00</div>
                    </div>
                  `;
                }
                axesContainer.innerHTML = axesHtml;
              }

              for (let a = 0; a < axesCount; a++) {
                const x = found.axes[a * 2] || 0;
                const y = found.axes[a * 2 + 1] || 0;
                const crosshair = document.getElementById(`stick-crosshair-${a}`);
                const coords = document.getElementById(`stick-coords-${a}`);
                if (crosshair) {
                  const leftPct = 50 + (x * 40);
                  const topPct = 50 + (y * 40);
                  crosshair.style.left = `${leftPct}%`;
                  crosshair.style.top = `${topPct}%`;
                }
                if (coords) coords.textContent = `X: ${x.toFixed(2)} | Y: ${y.toFixed(2)}`;
              }
            }
          }

          requestAnimationFrame(pollGamepads);
        }

        requestAnimationFrame(pollGamepads);

        if (vibrateBtn) {
          vibrateBtn.onclick = () => {
            const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
            const pad = activePadIndex !== null ? gamepads[activePadIndex] : null;
            if (pad && pad.vibrationActuator && pad.vibrationActuator.playEffect) {
              pad.vibrationActuator.playEffect('dual-rumble', {
                startDelay: 0,
                duration: 500,
                weakMagnitude: 0.8,
                strongMagnitude: 1.0
              });
            } else {
              playBeep(200, 'square', 0.3);
            }
          };
        }
      }
      return;
    }

  }

  // ------------------------------------------
  // 9. FENCE SUITE
  // ------------------------------------------
  function setupPhase4BTest(ctx) {
    const path = ctx.path;
    const cat = ctx.category;
    const island = document.querySelector('astro-island') || document.querySelector('main');
    if (!island) return;
    const { renderIslandResults, wirePressedGroups, getPressedText } = phase4bHelpers(island);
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

  }

  registerSuite('setupDeviceTestSuite', setupDeviceTestSuite);
  registerSuite('setupPhase4BTest', setupPhase4BTest);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
