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

  function setupTimeSuite(ctx) {
    const isTime = ctx.category === 'time' || ctx.path.includes('/time/') || ctx.host.startsWith('time.');
    if (!isTime) return;

    const island = document.querySelector('astro-island') || document;
    if (!island) return;

    function playTone(freq = 440, type = 'sine', duration = 0.15, gainVal = 0.2) {
      try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
        osc.start();
        osc.stop(audioCtx.currentTime + duration);
      } catch (e) {}
    }

    function playAlarmChime() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        setTimeout(() => playTone(f, 'triangle', 0.4, 0.25), idx * 150);
      });
    }

    function formatTimeMS(ms) {
      const totalSecs = Math.floor(ms / 1000);
      const mins = Math.floor(totalSecs / 60);
      const secs = totalSecs % 60;
      const centis = Math.floor((ms % 1000) / 10);
      return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
    }

    function formatSecs(sec) {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    // ==========================================
    // 1. STOPWATCH
    // ==========================================
    if (ctx.path.includes('stopwatch')) {
      const display = island.querySelector('.tnum');
      const actionBtns = Array.from(island.querySelectorAll('button')).filter(b => !b.id.includes('theme'));
      const startBtn = actionBtns.find(b => (b.textContent || '').includes('Start') || (b.textContent || '').includes('Pause') || (b.textContent || '').includes('Resume'));
      const lapBtn = actionBtns.find(b => (b.textContent || '').includes('Lap'));
      const resetBtn = actionBtns.find(b => (b.textContent || '').includes('Reset'));

      let timer = null;
      let startTime = 0;
      let elapsed = 0;
      let lastLapTime = 0;
      let laps = [];

      let lapsContainer = island.querySelector('#sw-laps-box');
      if (!lapsContainer) {
        lapsContainer = document.createElement('div');
        lapsContainer.id = 'sw-laps-box';
        lapsContainer.className = 'mt-6 hidden w-full max-w-md mx-auto';
        lapsContainer.innerHTML = `
          <div class="max-h-60 overflow-y-auto rounded-xl border border-[var(--rule)] bg-[var(--card)] p-2 divide-y divide-[var(--rule)]">
            <div class="grid grid-cols-3 py-2 px-3 text-xs font-bold text-[var(--muted)] uppercase tracking-wider">
              <span>Lap #</span><span>Lap Time</span><span class="text-right">Overall</span>
            </div>
            <div id="sw-laps-list" class="divide-y divide-[var(--rule)] font-mono text-xs"></div>
          </div>
        `;
        const card = island.querySelector('.overflow-hidden') || island;
        card.appendChild(lapsContainer);
      }
      const lapsList = lapsContainer.querySelector('#sw-laps-list');

      function updateDisplay() {
        if (display) display.textContent = formatTimeMS(elapsed);
      }

      if (startBtn) {
        startBtn.onclick = () => {
          if (!timer) {
            startTime = performance.now() - elapsed;
            timer = setInterval(() => {
              elapsed = performance.now() - startTime;
              updateDisplay();
            }, 10);
            startBtn.innerHTML = `
              <svg class="lucide lucide-pause inline w-4 h-4 mr-1.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>Pause
            `;
            startBtn.className = 'inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors bg-amber-500 text-white hover:opacity-90';
            if (lapBtn) { lapBtn.disabled = false; lapBtn.classList.remove('opacity-50'); }
            if (resetBtn) { resetBtn.disabled = false; resetBtn.classList.remove('opacity-50'); }
          } else {
            clearInterval(timer);
            timer = null;
            startBtn.innerHTML = `
              <svg class="lucide lucide-play inline w-4 h-4 mr-1.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"></path></svg>Resume
            `;
            startBtn.className = 'inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors bg-emerald-600 text-white hover:opacity-90';
          }
        };
      }

      if (lapBtn) {
        lapBtn.onclick = () => {
          if (!timer) return;
          const lapTime = elapsed - lastLapTime;
          lastLapTime = elapsed;
          laps.unshift({ lapNum: laps.length + 1, lapTime, overall: elapsed });
          lapsContainer.classList.remove('hidden');
          if (lapsList) {
            lapsList.innerHTML = laps.map(l => `
              <div class="grid grid-cols-3 py-1.5 px-3">
                <span class="font-semibold text-[var(--muted)]">Lap ${l.lapNum}</span>
                <span class="text-[var(--ink)]">${formatTimeMS(l.lapTime)}</span>
                <span class="text-right text-[var(--muted)]">${formatTimeMS(l.overall)}</span>
              </div>
            `).join('');
          }
        };
      }

      if (resetBtn) {
        resetBtn.onclick = () => {
          if (timer) { clearInterval(timer); timer = null; }
          elapsed = 0;
          lastLapTime = 0;
          laps = [];
          updateDisplay();
          if (startBtn) {
            startBtn.innerHTML = `
              <svg class="lucide lucide-play inline w-4 h-4 mr-1.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"></path></svg>Start
            `;
            startBtn.className = 'inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90';
          }
          if (lapBtn) { lapBtn.disabled = true; lapBtn.classList.add('opacity-50'); }
          if (resetBtn) { resetBtn.disabled = true; resetBtn.classList.add('opacity-50'); }
          lapsContainer.classList.add('hidden');
          if (lapsList) lapsList.innerHTML = '';
        };
      }
      return;
    }

    // ==========================================
    // 2. TIMER (Countdown with presets)
    // ==========================================
    if (ctx.path.includes('/timer/') || ctx.path.endsWith('/timer')) {
      const display = island.querySelector('.tnum');
      const hInp = island.querySelector('input[aria-label="Hours"]');
      const mInp = island.querySelector('input[aria-label="Minutes"]');
      const sInp = island.querySelector('input[aria-label="Seconds"]');
      const actionBtns = Array.from(island.querySelectorAll('button')).filter(b => !b.id.includes('theme'));
      const startBtn = actionBtns.find(b => (b.textContent || '').includes('Start') || (b.textContent || '').includes('Pause') || (b.textContent || '').includes('Resume'));
      const resetBtn = actionBtns.find(b => (b.textContent || '').includes('Reset'));
      const presetBtns = actionBtns.filter(b => /\b\d+\s*min\b/i.test(b.textContent || ''));

      let interval = null;
      let remaining = 300; // default 5m

      function getInputsSecs() {
        const h = parseInt((hInp && hInp.value) || '0', 10) || 0;
        const m = parseInt((mInp && mInp.value) || '0', 10) || 0;
        const s = parseInt((sInp && sInp.value) || '0', 10) || 0;
        return h * 3600 + m * 60 + s;
      }

      function updateDisplay() {
        if (display) {
          const h = Math.floor(remaining / 3600);
          const m = Math.floor((remaining % 3600) / 60);
          const s = remaining % 60;
          display.textContent = h > 0
            ? `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
            : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        }
      }

      [hInp, mInp, sInp].forEach(inp => {
        if (inp) {
          inp.oninput = () => {
            if (!interval) {
              remaining = getInputsSecs();
              updateDisplay();
            }
          };
        }
      });

      presetBtns.forEach(btn => {
        btn.onclick = (e) => {
          e.preventDefault();
          const match = (btn.textContent || '').match(/(\d+)\s*min/i);
          if (match) {
            const mins = parseInt(match[1], 10);
            if (hInp) hInp.value = 0;
            if (mInp) mInp.value = mins;
            if (sInp) sInp.value = 0;
            if (interval) { clearInterval(interval); interval = null; }
            remaining = mins * 60;
            updateDisplay();
            if (startBtn) {
              startBtn.innerHTML = `
                <svg class="lucide lucide-play inline w-4 h-4 mr-1.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"></path></svg>Start
              `;
            }
          }
        };
      });

      if (startBtn) {
        startBtn.onclick = () => {
          if (!interval) {
            if (remaining <= 0) remaining = getInputsSecs();
            if (remaining <= 0) return;
            startBtn.innerHTML = `
              <svg class="lucide lucide-pause inline w-4 h-4 mr-1.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>Pause
            `;
            interval = setInterval(() => {
              remaining--;
              updateDisplay();
              if (remaining <= 0) {
                clearInterval(interval);
                interval = null;
                playAlarmChime();
                startBtn.innerHTML = `
                  <svg class="lucide lucide-play inline w-4 h-4 mr-1.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"></path></svg>Start
                `;
              }
            }, 1000);
          } else {
            clearInterval(interval);
            interval = null;
            startBtn.innerHTML = `
              <svg class="lucide lucide-play inline w-4 h-4 mr-1.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"></path></svg>Resume
            `;
          }
        };
      }

      if (resetBtn) {
        resetBtn.onclick = () => {
          if (interval) { clearInterval(interval); interval = null; }
          remaining = getInputsSecs() || 300;
          updateDisplay();
          if (startBtn) {
            startBtn.innerHTML = `
              <svg class="lucide lucide-play inline w-4 h-4 mr-1.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"></path></svg>Start
            `;
          }
        };
      }
      return;
    }

    // ==========================================
    // 3. DIGITAL CLOCK
    // ==========================================
    if (ctx.path.includes('digital-clock')) {
      const display = island.querySelector('.tnum');
      const dateP = island.querySelector('p.text-center');
      const fullBtn = island.querySelector('button[aria-label="Fullscreen"]');
      const btns = Array.from(island.querySelectorAll('button')).filter(b => !b.id.includes('theme'));
      const btn24 = btns.find(b => (b.textContent || '').includes('24-hour'));
      const btn12 = btns.find(b => (b.textContent || '').includes('12-hour'));
      const checkboxes = Array.from(island.querySelectorAll('input[type="checkbox"]'));
      const secCheckbox = checkboxes[0];
      const dateCheckbox = checkboxes[1];

      let is24 = true;
      let showSec = true;
      let showDate = true;

      function updateClock() {
        const now = new Date();
        let h = now.getHours();
        const m = String(now.getMinutes()).padStart(2, '0');
        const s = String(now.getSeconds()).padStart(2, '0');
        let ampm = '';

        if (!is24) {
          ampm = h >= 12 ? ' PM' : ' AM';
          h = h % 12 || 12;
        }
        const hStr = is24 ? String(h).padStart(2, '0') : String(h);
        if (display) {
          display.textContent = (showSec ? `${hStr}:${m}:${s}` : `${hStr}:${m}`) + ampm;
        }
        if (dateP) {
          dateP.textContent = now.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
          dateP.style.display = showDate ? '' : 'none';
        }
      }

      if (btn24 && btn12) {
        btn24.onclick = () => {
          is24 = true;
          btn24.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
          btn24.setAttribute('aria-pressed', 'true');
          btn12.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          btn12.setAttribute('aria-pressed', 'false');
          updateClock();
        };
        btn12.onclick = () => {
          is24 = false;
          btn12.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
          btn12.setAttribute('aria-pressed', 'true');
          btn24.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          btn24.setAttribute('aria-pressed', 'false');
          updateClock();
        };
      }

      if (secCheckbox) {
        secCheckbox.onchange = () => {
          showSec = secCheckbox.checked;
          updateClock();
        };
      }

      if (dateCheckbox) {
        dateCheckbox.onchange = () => {
          showDate = dateCheckbox.checked;
          updateClock();
        };
      }

      if (fullBtn) {
        fullBtn.onclick = () => {
          const card = island.querySelector('.overflow-hidden') || island;
          if (!document.fullscreenElement) {
            if (card.requestFullscreen) card.requestFullscreen();
          } else {
            if (document.exitFullscreen) document.exitFullscreen();
          }
        };
      }

      setInterval(updateClock, 1000);
      updateClock();
      return;
    }

    // ==========================================
    // 4. POMODORO TIMER
    // ==========================================
    if (ctx.path.includes('pomodoro-timer')) {
      const modeSpans = Array.from(island.querySelectorAll('span.rounded-full.border')).filter(sp => {
        const t = (sp.textContent || '').toLowerCase();
        return t.includes('focus') || t.includes('break');
      });
      const subtitleP = island.querySelector('p.uppercase');
      const display = island.querySelector('.tnum');
      const actionBtns = Array.from(island.querySelectorAll('button')).filter(b => !b.id.includes('theme'));
      const startBtn = actionBtns.find(b => (b.textContent || '').includes('Start') || (b.textContent || '').includes('Pause') || (b.textContent || '').includes('Resume'));
      const skipBtn = actionBtns.find(b => (b.textContent || '').includes('Skip'));
      const resetBtn = actionBtns.find(b => (b.textContent || '').includes('Reset'));
      const settingsBtn = actionBtns.find(b => (b.textContent || '').includes('Settings'));
      const sessionCountSpan = island.querySelector('p.text-sm span.font-bold');

      let currentMode = 'focus'; // 'focus', 'short', 'long'
      let durations = { focus: 25 * 60, short: 5 * 60, long: 15 * 60 };
      let remaining = durations.focus;
      let interval = null;
      let completedSessions = 0;

      const baseTitle = document.title;

      function updateDisplay() {
        const formatted = formatSecs(remaining);
        if (display) display.textContent = formatted;
        const label = currentMode === 'focus' ? 'Focus' : currentMode === 'short' ? 'Short Break' : 'Long Break';
        document.title = interval ? `${formatted} — ${label} · Hivly` : baseTitle;
      }

      function setMode(mode) {
        currentMode = mode;
        if (interval) { clearInterval(interval); interval = null; }
        remaining = durations[mode];
        updateDisplay();
        if (subtitleP) subtitleP.textContent = mode === 'focus' ? 'Focus' : mode === 'short' ? 'Short break' : 'Long break';
        modeSpans.forEach((sp, idx) => {
          const modes = ['focus', 'short', 'long'];
          const active = modes[idx] === mode;
          sp.className = active
            ? 'rounded-full border px-3 py-1 text-sm font-semibold border-[var(--accent)] bg-[var(--tint-amber)] text-[var(--ink)] cursor-pointer'
            : 'rounded-full border px-3 py-1 text-sm font-semibold border-[var(--rule)] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer';
        });
        if (startBtn) {
          startBtn.innerHTML = `
            <svg class="lucide lucide-play inline w-4 h-4 mr-1.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"></path></svg>Start
          `;
        }
      }

      modeSpans.forEach((sp, idx) => {
        sp.style.cursor = 'pointer';
        sp.onclick = () => {
          const modes = ['focus', 'short', 'long'];
          setMode(modes[idx]);
        };
      });

      if (startBtn) {
        startBtn.onclick = () => {
          if (!interval) {
            startBtn.innerHTML = `
              <svg class="lucide lucide-pause inline w-4 h-4 mr-1.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>Pause
            `;
            interval = setInterval(() => {
              remaining--;
              updateDisplay();
              if (remaining <= 0) {
                clearInterval(interval);
                interval = null;
                playAlarmChime();
                if (currentMode === 'focus') {
                  completedSessions++;
                  if (sessionCountSpan) sessionCountSpan.textContent = completedSessions.toString();
                  setMode(completedSessions % 4 === 0 ? 'long' : 'short');
                } else {
                  setMode('focus');
                }
              }
            }, 1000);
            updateDisplay();
          } else {
            clearInterval(interval);
            interval = null;
            startBtn.innerHTML = `
              <svg class="lucide lucide-play inline w-4 h-4 mr-1.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"></path></svg>Resume
            `;
          }
        };
      }

      if (skipBtn) {
        skipBtn.onclick = () => {
          if (currentMode === 'focus') {
            setMode(completedSessions % 4 === 0 && completedSessions > 0 ? 'long' : 'short');
          } else {
            setMode('focus');
          }
        };
      }

      if (resetBtn) {
        resetBtn.onclick = () => setMode(currentMode);
      }

      if (settingsBtn) {
        settingsBtn.onclick = () => {
          const f = prompt('Focus duration (minutes):', Math.round(durations.focus / 60));
          if (f && !isNaN(f)) durations.focus = Math.max(1, parseInt(f, 10)) * 60;
          const s = prompt('Short break duration (minutes):', Math.round(durations.short / 60));
          if (s && !isNaN(s)) durations.short = Math.max(1, parseInt(s, 10)) * 60;
          const l = prompt('Long break duration (minutes):', Math.round(durations.long / 60));
          if (l && !isNaN(l)) durations.long = Math.max(1, parseInt(l, 10)) * 60;
          setMode(currentMode);
        };
      }
      return;
    }

    // ==========================================
    // 5. ALARM CLOCK
    // ==========================================
    if (ctx.path.includes('alarm-clock')) {
      const display = island.querySelector('.tnum');
      const timeInp = island.querySelector('input[type="time"]');
      const toneSelect = island.querySelector('select');
      const btns = Array.from(island.querySelectorAll('button')).filter(b => !b.id.includes('theme'));
      const setBtn = btns.find(b => (b.textContent || '').includes('Set alarm') || (b.textContent || '').includes('Cancel'));
      const previewBtn = btns.find(b => (b.textContent || '').includes('Preview'));

      let alarmTime = '07:00';
      let isArmed = false;
      let alarmSounding = false;

      function updateClock() {
        const now = new Date();
        const h = String(now.getHours()).padStart(2, '0');
        const m = String(now.getMinutes()).padStart(2, '0');
        const s = String(now.getSeconds()).padStart(2, '0');
        if (display) display.textContent = `${h}:${m}:${s}`;

        if (isArmed && `${h}:${m}` === alarmTime && !alarmSounding) {
          alarmSounding = true;
          playAlarmChime();
          const ringInterval = setInterval(() => {
            if (!alarmSounding) { clearInterval(ringInterval); return; }
            playAlarmChime();
          }, 1500);
          setTimeout(() => {
            alert(`⏰ Alarm! It is now ${alarmTime}`);
            alarmSounding = false;
          }, 200);
        }
      }

      if (timeInp) {
        timeInp.onchange = () => { alarmTime = timeInp.value; };
      }

      if (previewBtn) {
        previewBtn.onclick = (e) => {
          e.preventDefault();
          const tone = (toneSelect && toneSelect.value) || 'classic';
          if (tone === 'chime') playAlarmChime();
          else if (tone === 'beeps') { playTone(880, 'square', 0.1, 0.3); setTimeout(() => playTone(880, 'square', 0.1, 0.3), 150); }
          else playTone(523.25, 'triangle', 0.35, 0.3);
        };
      }

      if (setBtn) {
        setBtn.onclick = (e) => {
          e.preventDefault();
          isArmed = !isArmed;
          if (isArmed) {
            alarmTime = (timeInp && timeInp.value) || '07:00';
            setBtn.innerHTML = `
              <svg class="lucide lucide-check inline w-4 h-4 mr-1.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"></path></svg>Alarm Set (${alarmTime})
            `;
            setBtn.className = 'inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors bg-emerald-600 text-white hover:opacity-90';
          } else {
            alarmSounding = false;
            setBtn.innerHTML = `
              <svg class="lucide lucide-alarm-clock inline w-4 h-4 mr-1.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"></circle><path d="M12 9v4l2 2"></path></svg>Set alarm
            `;
            setBtn.className = 'inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90';
          }
        };
      }

      setInterval(updateClock, 1000);
      updateClock();
      return;
    }

    // ==========================================
    // 6. METRONOME
    // ==========================================
    if (ctx.path.includes('metronome')) {
      const bpmDisplay = island.querySelector('.tnum');
      const dots = Array.from(island.querySelectorAll('.mt-6 span.rounded-full'));
      const slowerBtn = island.querySelector('button[aria-label="Slower"]');
      const fasterBtn = island.querySelector('button[aria-label="Faster"]');
      const slider = island.querySelector('input[type="range"]');
      const actionBtns = Array.from(island.querySelectorAll('button')).filter(b => !b.id.includes('theme'));
      const startBtn = actionBtns.find(b => (b.textContent || '').includes('Start') || (b.textContent || '').includes('Stop'));
      const tapBtn = actionBtns.find(b => (b.textContent || '').includes('Tap'));
      const beatsSelect = island.querySelector('select');

      let bpm = 100;
      let isPlaying = false;
      let timer = null;
      let currentBeat = 0;
      let beatsPerBar = 4;
      let tapTimes = [];

      function updateBpm(val) {
        bpm = Math.max(30, Math.min(300, val));
        if (bpmDisplay) bpmDisplay.textContent = bpm.toString();
        if (slider) slider.value = bpm;
        if (isPlaying) {
          clearInterval(timer);
          timer = setInterval(tick, (60 / bpm) * 1000);
        }
      }

      function tick() {
        const isAccent = currentBeat === 0;
        playTone(isAccent ? 1200 : 750, 'sine', 0.05, isAccent ? 0.4 : 0.2);

        dots.forEach((dot, idx) => {
          if (idx === currentBeat) {
            dot.className = isAccent
              ? 'h-4 w-4 rounded-full transition-colors bg-[var(--accent)] scale-125'
              : 'h-4 w-4 rounded-full transition-colors bg-[var(--ink)] scale-110';
          } else {
            dot.className = 'h-4 w-4 rounded-full transition-colors bg-[var(--rule)]';
          }
        });

        currentBeat = (currentBeat + 1) % beatsPerBar;
      }

      if (slider) {
        slider.oninput = () => updateBpm(parseInt(slider.value, 10));
      }
      if (slowerBtn) {
        slowerBtn.onclick = () => updateBpm(bpm - 1);
      }
      if (fasterBtn) {
        fasterBtn.onclick = () => updateBpm(bpm + 1);
      }

      if (beatsSelect) {
        beatsSelect.onchange = () => {
          beatsPerBar = parseInt(beatsSelect.value, 10) || 4;
          currentBeat = 0;
        };
      }

      if (tapBtn) {
        tapBtn.onclick = (e) => {
          e.preventDefault();
          const now = performance.now();
          tapTimes.push(now);
          if (tapTimes.length > 4) tapTimes.shift();
          if (tapTimes.length >= 2) {
            const intervals = [];
            for (let i = 1; i < tapTimes.length; i++) {
              intervals.push(tapTimes[i] - tapTimes[i - 1]);
            }
            const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length;
            if (avg > 150 && avg < 3000) {
              updateBpm(Math.round(60000 / avg));
            }
          }
        };
      }

      if (startBtn) {
        startBtn.onclick = () => {
          isPlaying = !isPlaying;
          if (isPlaying) {
            currentBeat = 0;
            tick();
            timer = setInterval(tick, (60 / bpm) * 1000);
            startBtn.innerHTML = `
              <svg class="lucide lucide-square inline w-4 h-4 mr-1.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"></rect></svg>Stop
            `;
            startBtn.className = 'inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors bg-rose-600 text-white hover:opacity-90';
          } else {
            clearInterval(timer);
            timer = null;
            startBtn.innerHTML = `
              <svg class="lucide lucide-play inline w-4 h-4 mr-1.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"></path></svg>Start
            `;
            startBtn.className = 'inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90';
            dots.forEach(d => { d.className = 'h-4 w-4 rounded-full transition-colors bg-[var(--rule)]'; });
          }
        };
      }
      return;
    }

    // ==========================================
    // 7. CHESS CLOCK
    // ==========================================
    if (ctx.path.includes('chess-clock')) {
      const btnB = island.querySelector('button[aria-label*="Player B"]') || island.querySelectorAll('button[aria-label*="clock"]')[0];
      const btnA = island.querySelector('button[aria-label*="Player A"]') || island.querySelectorAll('button[aria-label*="clock"]')[1];
      const resetBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Reset'));
      const minInp = island.querySelector('input[max="180"]');
      const incInp = island.querySelector('input[max="60"]');
      const presetSelect = island.querySelector('select');

      let timeA = 300, timeB = 300;
      let inc = 3;
      let movesA = 0, movesB = 0;
      let activePlayer = null; // 'A' or 'B'
      let timer = null;

      function renderClocks() {
        if (btnA) {
          const spTime = btnA.querySelector('.tnum');
          const spMoves = btnA.querySelector('span:last-child');
          if (spTime) spTime.textContent = formatSecs(timeA);
          if (spMoves) spMoves.textContent = `${movesA} moves`;
          btnA.className = activePlayer === 'A'
            ? 'flex w-full flex-col items-center justify-center rounded-2xl border px-4 py-8 transition-colors sm:py-12 border-[var(--accent)] bg-[var(--tint-amber)] shadow-lg'
            : 'flex w-full flex-col items-center justify-center rounded-2xl border px-4 py-8 transition-colors sm:py-12 border-[var(--rule)] bg-[var(--card)]';
        }
        if (btnB) {
          const spTime = btnB.querySelector('.tnum');
          const spMoves = btnB.querySelector('span:last-child');
          if (spTime) spTime.textContent = formatSecs(timeB);
          if (spMoves) spMoves.textContent = `${movesB} moves`;
          btnB.className = activePlayer === 'B'
            ? 'flex w-full flex-col items-center justify-center rounded-2xl border px-4 py-8 transition-colors sm:py-12 rotate-180 border-[var(--accent)] bg-[var(--tint-amber)] shadow-lg'
            : 'flex w-full flex-col items-center justify-center rounded-2xl border px-4 py-8 transition-colors sm:py-12 rotate-180 border-[var(--rule)] bg-[var(--card)]';
        }
      }

      function switchTurn(to) {
        if (timer) clearInterval(timer);
        activePlayer = to;
        renderClocks();
        timer = setInterval(() => {
          if (activePlayer === 'A') {
            timeA--;
            if (timeA <= 0) { timeA = 0; clearInterval(timer); alert('Time out! Player B wins!'); }
          } else if (activePlayer === 'B') {
            timeB--;
            if (timeB <= 0) { timeB = 0; clearInterval(timer); alert('Time out! Player A wins!'); }
          }
          renderClocks();
        }, 1000);
      }

      if (btnA) {
        btnA.onclick = () => {
          if (activePlayer === 'A' || activePlayer === null) {
            if (activePlayer === 'A') { timeA += inc; movesA++; }
            switchTurn('B');
          }
        };
      }
      if (btnB) {
        btnB.onclick = () => {
          if (activePlayer === 'B' || activePlayer === null) {
            if (activePlayer === 'B') { timeB += inc; movesB++; }
            switchTurn('A');
          }
        };
      }

      if (presetSelect) {
        presetSelect.onchange = () => {
          const val = presetSelect.value;
          if (val.includes('1+0')) { timeA = timeB = 60; inc = 0; }
          else if (val.includes('3+0')) { timeA = timeB = 180; inc = 0; }
          else if (val.includes('3+2')) { timeA = timeB = 180; inc = 2; }
          else if (val.includes('5+0')) { timeA = timeB = 300; inc = 0; }
          else if (val.includes('5+3')) { timeA = timeB = 300; inc = 3; }
          else if (val.includes('10+0')) { timeA = timeB = 600; inc = 0; }
          else if (val.includes('15+10')) { timeA = timeB = 900; inc = 10; }
          else if (val.includes('30+0')) { timeA = timeB = 1800; inc = 0; }
          if (minInp) minInp.value = Math.floor(timeA / 60);
          if (incInp) incInp.value = inc;
          if (timer) { clearInterval(timer); timer = null; }
          activePlayer = null;
          movesA = movesB = 0;
          renderClocks();
        };
      }

      if (resetBtn) {
        resetBtn.onclick = () => {
          if (timer) { clearInterval(timer); timer = null; }
          const m = parseInt((minInp && minInp.value) || '5', 10) || 5;
          inc = parseInt((incInp && incInp.value) || '3', 10) || 0;
          timeA = timeB = m * 60;
          movesA = movesB = 0;
          activePlayer = null;
          renderClocks();
        };
      }
      return;
    }

    // ==========================================
    // 8. EGG TIMER
    // ==========================================
    if (ctx.path.includes('egg-timer')) {
      const presetBtns = Array.from(island.querySelectorAll('button[aria-pressed]'));
      const display = island.querySelector('.tnum');
      const mInp = island.querySelector('input[aria-label="Minutes"]');
      const sInp = island.querySelector('input[aria-label="Seconds"]');
      const actionBtns = Array.from(island.querySelectorAll('button')).filter(b => !b.id.includes('theme') && !presetBtns.includes(b));
      const startBtn = actionBtns.find(b => (b.textContent || '').includes('Start') || (b.textContent || '').includes('Pause'));
      const resetBtn = actionBtns.find(b => (b.textContent || '').includes('Reset'));

      let remaining = 9 * 60; // 9 min default (medium)
      let interval = null;

      const baseTitle = document.title;

      function updateDisplay() {
        const formatted = formatSecs(remaining);
        if (display) display.textContent = formatted;
        const label = currentMode === 'focus' ? 'Focus' : currentMode === 'short' ? 'Short Break' : 'Long Break';
        document.title = interval ? `${formatted} — ${label} · Hivly` : baseTitle;
      }

      presetBtns.forEach((btn, idx) => {
        btn.onclick = () => {
          presetBtns.forEach(b => {
            b.className = 'flex flex-col items-center gap-1 rounded-xl border px-3 py-4 text-center transition-colors border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)]';
            b.setAttribute('aria-pressed', 'false');
          });
          btn.className = 'flex flex-col items-center gap-1 rounded-xl border px-3 py-4 text-center transition-colors border-[var(--accent)] bg-[var(--tint-amber)]';
          btn.setAttribute('aria-pressed', 'true');
          const mins = idx === 0 ? 6 : idx === 1 ? 9 : 12;
          if (mInp) mInp.value = mins;
          if (sInp) sInp.value = 0;
          if (interval) { clearInterval(interval); interval = null; }
          remaining = mins * 60;
          updateDisplay();
          if (startBtn) startBtn.innerHTML = `Start`;
        };
      });

      if (startBtn) {
        startBtn.onclick = () => {
          if (!interval) {
            if (remaining <= 0) {
              const m = parseInt((mInp && mInp.value) || '9', 10);
              const s = parseInt((sInp && sInp.value) || '0', 10);
              remaining = m * 60 + s;
            }
            startBtn.innerHTML = `Pause`;
            interval = setInterval(() => {
              remaining--;
              updateDisplay();
              if (remaining <= 0) {
                clearInterval(interval);
                interval = null;
                playAlarmChime();
                startBtn.innerHTML = `Start`;
                alert('🍳 Your eggs are perfectly cooked!');
              }
            }, 1000);
          } else {
            clearInterval(interval);
            interval = null;
            startBtn.innerHTML = `Resume`;
          }
        };
      }

      if (resetBtn) {
        resetBtn.onclick = () => {
          if (interval) { clearInterval(interval); interval = null; }
          const m = parseInt((mInp && mInp.value) || '9', 10);
          const s = parseInt((sInp && sInp.value) || '0', 10);
          remaining = m * 60 + s;
          updateDisplay();
          if (startBtn) startBtn.innerHTML = `Start`;
        };
      }
      return;
    }

    // ==========================================
    // 9. BOMB TIMER
    // ==========================================
    if (ctx.path.includes('bomb-timer')) {
      const display = island.querySelector('.tnum');
      const mInp = island.querySelector('input[aria-label="Minutes"]');
      const sInp = island.querySelector('input[aria-label="Seconds"]');
      const presetBtns = Array.from(island.querySelectorAll('button')).filter(b => /^\d+:\d+$/.test((b.textContent || '').trim()));
      const startBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Arm') || (b.textContent || '').includes('Defuse'));
      const muteBtn = island.querySelector('button[aria-label*="Mute"]') || Array.from(island.querySelectorAll('button')).find(b => b.querySelector('svg') && !b.textContent.trim());

      let remaining = 30;
      let interval = null;
      let isMuted = false;

      const baseTitle = document.title;

      function updateDisplay() {
        const formatted = formatSecs(remaining);
        if (display) display.textContent = formatted;
        const label = currentMode === 'focus' ? 'Focus' : currentMode === 'short' ? 'Short Break' : 'Long Break';
        document.title = interval ? `${formatted} — ${label} · Hivly` : baseTitle;
      }

      if (muteBtn) {
        muteBtn.onclick = () => {
          isMuted = !isMuted;
          muteBtn.classList.toggle('text-rose-500', isMuted);
        };
      }

      presetBtns.forEach(btn => {
        btn.onclick = () => {
          const parts = btn.textContent.trim().split(':');
          const m = parseInt(parts[0], 10) || 0;
          const s = parseInt(parts[1], 10) || 0;
          if (mInp) mInp.value = m;
          if (sInp) sInp.value = s;
          if (interval) { clearInterval(interval); interval = null; }
          remaining = m * 60 + s;
          updateDisplay();
        };
      });

      if (startBtn) {
        startBtn.onclick = () => {
          if (!interval) {
            if (remaining <= 0) {
              const m = parseInt((mInp && mInp.value) || '0', 10);
              const s = parseInt((sInp && sInp.value) || '30', 10);
              remaining = m * 60 + s;
            }
            startBtn.innerHTML = `Defuse`;
            startBtn.className = 'inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors bg-rose-600 text-white hover:opacity-90 animate-pulse';
            interval = setInterval(() => {
              remaining--;
              updateDisplay();
              if (!isMuted) {
                playTone(remaining <= 5 ? 1200 : 800, 'square', 0.04, 0.25);
              }
              if (remaining <= 0) {
                clearInterval(interval);
                interval = null;
                playTone(150, 'sawtooth', 0.8, 0.5);
                display.textContent = '💥 BOOM!';
                startBtn.innerHTML = `Re-arm`;
                startBtn.className = 'inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90';
              }
            }, 1000);
          } else {
            clearInterval(interval);
            interval = null;
            startBtn.innerHTML = `Arm the timer`;
            startBtn.className = 'inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90';
          }
        };
      }
      return;
    }

    // ==========================================
    // 10. SLEEP TIMER
    // ==========================================
    if (ctx.path.includes('sleep-timer')) {
      const display = island.querySelector('.tnum');
      const actionBtns = Array.from(island.querySelectorAll('button')).filter(b => !b.id.includes('theme'));
      const presetBtns = actionBtns.filter(b => /\b\d+\s*min\b/i.test(b.textContent || ''));
      const minInp = island.querySelector('input[type="number"]');
      const fadeCheckbox = island.querySelector('input[type="checkbox"]');
      const startBtn = actionBtns.find(b => (b.textContent || '').includes('Start') || (b.textContent || '').includes('Pause'));
      const resetBtn = actionBtns.find(b => (b.textContent || '').includes('Reset'));
      const card = island.querySelector('.overflow-hidden') || island;

      let remaining = 20 * 60;
      let total = 20 * 60;
      let interval = null;

      function updateDisplay() {
        if (display) display.textContent = formatSecs(remaining);
        if (fadeCheckbox && fadeCheckbox.checked && total > 0) {
          const ratio = Math.max(0.2, remaining / total);
          card.style.opacity = ratio.toFixed(2);
        } else {
          card.style.opacity = '1';
        }
      }

      presetBtns.forEach(btn => {
        btn.onclick = () => {
          presetBtns.forEach(b => {
            b.className = 'rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors border-[var(--rule)] bg-[var(--card)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]';
            b.setAttribute('aria-pressed', 'false');
          });
          btn.className = 'rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors border-[var(--accent)] bg-[var(--tint-amber)] text-[var(--ink)]';
          btn.setAttribute('aria-pressed', 'true');
          const m = parseInt(btn.textContent, 10) || 20;
          if (minInp) minInp.value = m;
          if (interval) { clearInterval(interval); interval = null; }
          remaining = total = m * 60;
          updateDisplay();
        };
      });

      if (minInp) {
        minInp.oninput = () => {
          const m = parseInt(minInp.value, 10) || 20;
          if (!interval) { remaining = total = m * 60; updateDisplay(); }
        };
      }

      if (startBtn) {
        startBtn.onclick = () => {
          if (!interval) {
            if (remaining <= 0) remaining = total = (parseInt((minInp && minInp.value) || '20', 10) * 60);
            startBtn.innerHTML = `Pause`;
            interval = setInterval(() => {
              remaining--;
              updateDisplay();
              if (remaining <= 0) {
                clearInterval(interval);
                interval = null;
                playTone(440, 'sine', 0.5, 0.2);
                startBtn.innerHTML = `Start`;
              }
            }, 1000);
          } else {
            clearInterval(interval);
            interval = null;
            startBtn.innerHTML = `Resume`;
          }
        };
      }

      if (resetBtn) {
        resetBtn.onclick = () => {
          if (interval) { clearInterval(interval); interval = null; }
          remaining = total = (parseInt((minInp && minInp.value) || '20', 10) * 60);
          card.style.opacity = '1';
          updateDisplay();
          if (startBtn) startBtn.innerHTML = `Start`;
        };
      }
      return;
    }

    // ==========================================
    // 11. TABATA TIMER
    // ==========================================
    if (ctx.path.includes('tabata-timer')) {
      const inputs = Array.from(island.querySelectorAll('input[type="number"]'));
      const prepInp = inputs[0];
      const workInp = inputs[1];
      const restInp = inputs[2];
      const roundsInp = inputs[3];
      const classicBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Classic'));
      const startBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Start') || (b.textContent || '').includes('Stop'));
      const totalTimeSpan = island.querySelector('p span.font-bold, div.mt-6 span.font-bold:last-child');

      function calculateTotal() {
        const prep = parseInt((prepInp && prepInp.value) || '10', 10) || 0;
        const work = parseInt((workInp && workInp.value) || '20', 10) || 0;
        const rest = parseInt((restInp && restInp.value) || '10', 10) || 0;
        const rounds = parseInt((roundsInp && roundsInp.value) || '8', 10) || 0;
        const total = prep + (work + rest) * rounds;
        if (totalTimeSpan) totalTimeSpan.textContent = formatSecs(total);
        return { prep, work, rest, rounds, total };
      }

      inputs.forEach(inp => { if (inp) inp.oninput = calculateTotal; });
      if (classicBtn) {
        classicBtn.onclick = () => {
          if (prepInp) prepInp.value = 10;
          if (workInp) workInp.value = 20;
          if (restInp) restInp.value = 10;
          if (roundsInp) roundsInp.value = 8;
          calculateTotal();
        };
      }

      let workoutInterval = null;
      if (startBtn) {
        startBtn.onclick = () => {
          if (!workoutInterval) {
            const { prep, work, rest, rounds } = calculateTotal();
            let phase = prep > 0 ? 'prepare' : 'work';
            let currentRound = 1;
            let phaseRemaining = phase === 'prepare' ? prep : work;

            let banner = island.querySelector('#workout-banner');
            if (!banner) {
              banner = document.createElement('div');
              banner.id = 'workout-banner';
              banner.className = 'mt-6 p-6 rounded-2xl text-center font-bold text-2xl transition-all shadow-lg';
              startBtn.parentElement.appendChild(banner);
            }

            const updateBanner = () => {
              if (phase === 'prepare') {
                banner.className = 'mt-6 p-6 rounded-2xl text-center font-bold text-3xl bg-amber-500/20 text-amber-500 border-2 border-amber-500';
                banner.innerHTML = `PREPARE<div class="text-6xl font-black mt-2 font-mono">${phaseRemaining}s</div>`;
              } else if (phase === 'work') {
                banner.className = 'mt-6 p-6 rounded-2xl text-center font-bold text-3xl bg-emerald-500/20 text-emerald-500 border-2 border-emerald-500 animate-pulse';
                banner.innerHTML = `WORK (Round ${currentRound}/${rounds})<div class="text-6xl font-black mt-2 font-mono">${phaseRemaining}s</div>`;
              } else if (phase === 'rest') {
                banner.className = 'mt-6 p-6 rounded-2xl text-center font-bold text-3xl bg-blue-500/20 text-blue-500 border-2 border-blue-500';
                banner.innerHTML = `REST (Round ${currentRound}/${rounds})<div class="text-6xl font-black mt-2 font-mono">${phaseRemaining}s</div>`;
              }
            };

            updateBanner();
            playTone(880, 'sine', 0.2, 0.3);
            startBtn.innerHTML = `Stop Workout`;

            workoutInterval = setInterval(() => {
              phaseRemaining--;
              if (phaseRemaining <= 0) {
                if (phase === 'prepare') {
                  phase = 'work';
                  phaseRemaining = work;
                  playTone(1200, 'triangle', 0.3, 0.4);
                } else if (phase === 'work') {
                  if (currentRound >= rounds) {
                    clearInterval(workoutInterval);
                    workoutInterval = null;
                    banner.className = 'mt-6 p-6 rounded-2xl text-center font-bold text-3xl bg-emerald-600 text-white';
                    banner.innerHTML = `🎉 WORKOUT COMPLETE!`;
                    playAlarmChime();
                    startBtn.innerHTML = `Start Tabata`;
                    return;
                  }
                  phase = 'rest';
                  phaseRemaining = rest;
                  playTone(440, 'sine', 0.3, 0.3);
                } else if (phase === 'rest') {
                  currentRound++;
                  phase = 'work';
                  phaseRemaining = work;
                  playTone(1200, 'triangle', 0.3, 0.4);
                }
              } else if (phaseRemaining <= 3) {
                playTone(600, 'sine', 0.08, 0.2);
              }
              updateBanner();
            }, 1000);
          } else {
            clearInterval(workoutInterval);
            workoutInterval = null;
            const banner = island.querySelector('#workout-banner');
            if (banner) banner.remove();
            startBtn.innerHTML = `Start Tabata`;
          }
        };
      }
      return;
    }

    // ==========================================
    // 12. INTERVAL TIMER
    // ==========================================
    if (ctx.path.includes('interval-timer')) {
      const inputs = Array.from(island.querySelectorAll('input[type="number"]'));
      const prepInp = inputs[0];
      const workInp = inputs[1];
      const restInp = inputs[2];
      const roundsInp = inputs[3];
      const setsInp = inputs[4];
      const restSetsInp = inputs[5];
      const startBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Start') || (b.textContent || '').includes('Stop'));
      const totalTimeSpan = island.querySelector('p span.font-bold, div.mt-6 span.font-bold:last-child');

      function calculateTotal() {
        const prep = parseInt((prepInp && prepInp.value) || '10', 10) || 0;
        const work = parseInt((workInp && workInp.value) || '30', 10) || 0;
        const rest = parseInt((restInp && restInp.value) || '15', 10) || 0;
        const rounds = parseInt((roundsInp && roundsInp.value) || '8', 10) || 0;
        const sets = parseInt((setsInp && setsInp.value) || '1', 10) || 0;
        const restSets = parseInt((restSetsInp && restSetsInp.value) || '60', 10) || 0;
        const setDuration = (work + rest) * rounds;
        const total = prep + setDuration * sets + (sets > 1 ? restSets * (sets - 1) : 0);
        if (totalTimeSpan) totalTimeSpan.textContent = formatSecs(total);
        return { prep, work, rest, rounds, sets, restSets, total };
      }

      inputs.forEach(inp => { if (inp) inp.oninput = calculateTotal; });

      let workoutInterval = null;
      if (startBtn) {
        startBtn.onclick = () => {
          if (!workoutInterval) {
            const { prep, work, rest, rounds, sets, restSets } = calculateTotal();
            let phase = prep > 0 ? 'prepare' : 'work';
            let currentSet = 1;
            let currentRound = 1;
            let phaseRemaining = phase === 'prepare' ? prep : work;

            let banner = island.querySelector('#workout-banner');
            if (!banner) {
              banner = document.createElement('div');
              banner.id = 'workout-banner';
              banner.className = 'mt-6 p-6 rounded-2xl text-center font-bold text-2xl transition-all shadow-lg';
              startBtn.parentElement.appendChild(banner);
            }

            const updateBanner = () => {
              if (phase === 'prepare') {
                banner.className = 'mt-6 p-6 rounded-2xl text-center font-bold text-3xl bg-amber-500/20 text-amber-500 border-2 border-amber-500';
                banner.innerHTML = `PREPARE<div class="text-6xl font-black mt-2 font-mono">${phaseRemaining}s</div>`;
              } else if (phase === 'work') {
                banner.className = 'mt-6 p-6 rounded-2xl text-center font-bold text-3xl bg-emerald-500/20 text-emerald-500 border-2 border-emerald-500 animate-pulse';
                banner.innerHTML = `WORK (Set ${currentSet}/${sets} · Round ${currentRound}/${rounds})<div class="text-6xl font-black mt-2 font-mono">${phaseRemaining}s</div>`;
              } else if (phase === 'rest') {
                banner.className = 'mt-6 p-6 rounded-2xl text-center font-bold text-3xl bg-blue-500/20 text-blue-500 border-2 border-blue-500';
                banner.innerHTML = `REST (Set ${currentSet}/${sets} · Round ${currentRound}/${rounds})<div class="text-6xl font-black mt-2 font-mono">${phaseRemaining}s</div>`;
              } else if (phase === 'set_rest') {
                banner.className = 'mt-6 p-6 rounded-2xl text-center font-bold text-3xl bg-purple-500/20 text-purple-500 border-2 border-purple-500';
                banner.innerHTML = `REST BETWEEN SETS<div class="text-6xl font-black mt-2 font-mono">${phaseRemaining}s</div>`;
              }
            };

            updateBanner();
            playTone(880, 'sine', 0.2, 0.3);
            startBtn.innerHTML = `Stop Workout`;

            workoutInterval = setInterval(() => {
              phaseRemaining--;
              if (phaseRemaining <= 0) {
                if (phase === 'prepare') {
                  phase = 'work';
                  phaseRemaining = work;
                  playTone(1200, 'triangle', 0.3, 0.4);
                } else if (phase === 'work') {
                  if (currentRound >= rounds) {
                    if (currentSet >= sets) {
                      clearInterval(workoutInterval);
                      workoutInterval = null;
                      banner.className = 'mt-6 p-6 rounded-2xl text-center font-bold text-3xl bg-emerald-600 text-white';
                      banner.innerHTML = `🎉 WORKOUT COMPLETE!`;
                      playAlarmChime();
                      startBtn.innerHTML = `Start workout`;
                      return;
                    } else {
                      currentSet++;
                      currentRound = 1;
                      phase = 'set_rest';
                      phaseRemaining = restSets;
                      playTone(500, 'sine', 0.4, 0.3);
                    }
                  } else {
                    phase = 'rest';
                    phaseRemaining = rest;
                    playTone(440, 'sine', 0.3, 0.3);
                  }
                } else if (phase === 'rest' || phase === 'set_rest') {
                  if (phase === 'rest') currentRound++;
                  phase = 'work';
                  phaseRemaining = work;
                  playTone(1200, 'triangle', 0.3, 0.4);
                }
              } else if (phaseRemaining <= 3) {
                playTone(600, 'sine', 0.08, 0.2);
              }
              updateBanner();
            }, 1000);
          } else {
            clearInterval(workoutInterval);
            workoutInterval = null;
            const banner = island.querySelector('#workout-banner');
            if (banner) banner.remove();
            startBtn.innerHTML = `Start workout`;
          }
        };
      }
      return;
    }

    // ==========================================
    // 13. CLASSROOM TIMER
    // ==========================================
    if (ctx.path.includes('classroom-timer')) {
      const display = island.querySelector('.tnum');
      const mInp = island.querySelector('input[aria-label="Minutes"]');
      const sInp = island.querySelector('input[aria-label="Seconds"]');
      const actionBtns = Array.from(island.querySelectorAll('button')).filter(b => !b.id.includes('theme'));
      const presetBtns = actionBtns.filter(b => /\b\d+\s*min\b/i.test(b.textContent || ''));
      const startBtn = actionBtns.find(b => (b.textContent || '').includes('Start') || (b.textContent || '').includes('Pause'));
      const resetBtn = actionBtns.find(b => (b.textContent || '').includes('Reset'));
      const fullBtn = island.querySelector('button[aria-label*="Fullscreen"]') || actionBtns.find(b => b.querySelector('svg') && !b.textContent.trim());

      let remaining = 300;
      let interval = null;

      const baseTitle = document.title;

      function updateDisplay() {
        const formatted = formatSecs(remaining);
        if (display) display.textContent = formatted;
        const label = currentMode === 'focus' ? 'Focus' : currentMode === 'short' ? 'Short Break' : 'Long Break';
        document.title = interval ? `${formatted} — ${label} · Hivly` : baseTitle;
      }

      presetBtns.forEach(btn => {
        btn.onclick = () => {
          const m = parseInt(btn.textContent, 10) || 5;
          if (mInp) mInp.value = m;
          if (sInp) sInp.value = 0;
          if (interval) { clearInterval(interval); interval = null; }
          remaining = m * 60;
          updateDisplay();
          if (startBtn) startBtn.innerHTML = `Start`;
        };
      });

      if (startBtn) {
        startBtn.onclick = () => {
          if (!interval) {
            if (remaining <= 0) {
              const m = parseInt((mInp && mInp.value) || '5', 10);
              const s = parseInt((sInp && sInp.value) || '0', 10);
              remaining = m * 60 + s;
            }
            startBtn.innerHTML = `Pause`;
            interval = setInterval(() => {
              remaining--;
              updateDisplay();
              if (remaining <= 0) {
                clearInterval(interval);
                interval = null;
                playAlarmChime();
                startBtn.innerHTML = `Start`;
              }
            }, 1000);
          } else {
            clearInterval(interval);
            interval = null;
            startBtn.innerHTML = `Resume`;
          }
        };
      }

      if (resetBtn) {
        resetBtn.onclick = () => {
          if (interval) { clearInterval(interval); interval = null; }
          const m = parseInt((mInp && mInp.value) || '5', 10);
          const s = parseInt((sInp && sInp.value) || '0', 10);
          remaining = m * 60 + s;
          updateDisplay();
          if (startBtn) startBtn.innerHTML = `Start`;
        };
      }

      if (fullBtn) {
        fullBtn.onclick = () => {
          const card = island.querySelector('.overflow-hidden') || island;
          if (!document.fullscreenElement) {
            if (card.requestFullscreen) card.requestFullscreen();
          } else {
            if (document.exitFullscreen) document.exitFullscreen();
          }
        };
      }
      return;
    }

    // ==========================================
    // 14. COUNTDOWN TIMER (Event Countdown)
    // ==========================================
    if (ctx.path.includes('countdown-timer')) {
      const nameInp = island.querySelector('input[placeholder="Launch day"]');
      const dateInp = island.querySelector('input[type="datetime-local"]');
      const resetBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Reset'));
      const titleP = island.querySelector('p.text-lg');
      const statBoxes = Array.from(island.querySelectorAll('.grid-cols-2 .tnum, .sm\\:grid-cols-4 .tnum'));
      const [dEl, hEl, mEl, sEl] = statBoxes;

      let targetTime = new Date(Date.now() + 7 * 86400 * 1000);
      if (dateInp && dateInp.value) {
        const parsed = new Date(dateInp.value);
        if (!isNaN(parsed.getTime())) targetTime = parsed;
      }

      function updateCountdown() {
        const now = Date.now();
        const diff = Math.max(0, targetTime.getTime() - now);
        const days = Math.floor(diff / (86400 * 1000));
        const hours = Math.floor((diff % (86400 * 1000)) / (3600 * 1000));
        const mins = Math.floor((diff % (3600 * 1000)) / (60 * 1000));
        const secs = Math.floor((diff % (60 * 1000)) / 1000);

        if (dEl) dEl.textContent = days.toString();
        if (hEl) hEl.textContent = String(hours).padStart(2, '0');
        if (mEl) mEl.textContent = String(mins).padStart(2, '0');
        if (sEl) sEl.textContent = String(secs).padStart(2, '0');
      }

      if (nameInp && titleP) {
        nameInp.oninput = () => {
          titleP.innerHTML = `
            <svg class="lucide lucide-calendar-clock inline w-4 h-4 mr-2" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M16 14v2.2l1.6 1"></path><circle cx="16" cy="16" r="6"></circle></svg>${nameInp.value || 'My event'}
          `;
        };
      }

      if (dateInp) {
        dateInp.onchange = () => {
          const parsed = new Date(dateInp.value);
          if (!isNaN(parsed.getTime())) {
            targetTime = parsed;
            updateCountdown();
          }
        };
      }

      if (resetBtn) {
        resetBtn.onclick = () => {
          targetTime = new Date(Date.now() + 7 * 86400 * 1000);
          if (dateInp) {
            const iso = targetTime.toISOString().slice(0, 16);
            dateInp.value = iso;
          }
          if (nameInp) nameInp.value = 'My event';
          if (titleP) {
            titleP.innerHTML = `
              <svg class="lucide lucide-calendar-clock inline w-4 h-4 mr-2" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M16 14v2.2l1.6 1"></path><circle cx="16" cy="16" r="6"></circle></svg>My event
            `;
          }
          updateCountdown();
        };
      }

      setInterval(updateCountdown, 1000);
      updateCountdown();
      return;
    }

    // ==========================================
    // 15. WORLD CLOCK
    // ==========================================
    if (ctx.path.includes('world-clock')) {
      const localTimeEl = island.querySelector('.rounded-xl .tnum');
      const localDateEl = island.querySelector('.rounded-xl p:last-child');
      const selectEl = island.querySelector('select');
      const ul = island.querySelector('ul');

      function updateWorldClocks() {
        const now = new Date();
        if (localTimeEl) {
          const h = String(now.getHours()).padStart(2, '0');
          const m = String(now.getMinutes()).padStart(2, '0');
          const s = String(now.getSeconds()).padStart(2, '0');
          localTimeEl.textContent = `${h}:${m}:${s}`;
        }
        if (localDateEl) {
          localDateEl.textContent = now.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
        }

        if (ul) {
          Array.from(ul.children).forEach(li => {
            const city = li.querySelector('p.truncate') ? li.querySelector('p.truncate').textContent.trim() : '';
            const timeSpan = li.querySelector('.tnum');
            const dateP = li.querySelector('p.text-xs');
            const tz = li.dataset.tz || (city === 'New York' ? 'America/New_York' : city === 'London' ? 'Europe/London' : city === 'Tokyo' ? 'Asia/Tokyo' : city === 'Dubai' ? 'Asia/Dubai' : null);
            if (tz && timeSpan) {
              try {
                const optTime = { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false };
                timeSpan.textContent = new Intl.DateTimeFormat([], optTime).format(now);
                if (dateP) {
                  const optDate = { timeZone: tz, weekday: 'short', month: 'short', day: 'numeric' };
                  dateP.textContent = new Intl.DateTimeFormat([], optDate).format(now);
                }
              } catch (_) {}
            }
          });
        }
      }

      function bindRemoveButtons() {
        if (!ul) return;
        Array.from(ul.querySelectorAll('button[aria-label*="Remove"]')).forEach(btn => {
          btn.onclick = () => {
            const li = btn.closest('li');
            if (li) li.remove();
          };
        });
      }

      if (selectEl && ul) {
        selectEl.onchange = () => {
          const tz = selectEl.value;
          if (!tz) return;
          const cityName = selectEl.options[selectEl.selectedIndex].text;
          const li = document.createElement('li');
          li.className = 'flex items-center justify-between gap-3 rounded-xl border border-[var(--rule)] bg-[var(--card)] px-4 py-3';
          li.dataset.tz = tz;
          li.innerHTML = `
            <div class="min-w-0">
              <p class="truncate font-semibold text-[var(--ink)]">${cityName}</p>
              <p class="text-xs text-[var(--muted)]">...</p>
            </div>
            <div class="flex items-center gap-3">
              <span class="tnum font-[var(--font-mono)] text-2xl font-bold text-[var(--ink)] sm:text-3xl">--:--:--</span>
              <button aria-label="Remove ${cityName}" class="grid h-7 w-7 place-items-center rounded-md text-[var(--muted)] transition-colors hover:bg-[var(--rule)] hover:text-[var(--ink)]" type="button">
                <svg aria-hidden="true" class="lucide lucide-x" fill="none" height="15" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" width="15"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>
              </button>
            </div>
          `;
          ul.appendChild(li);
          selectEl.value = '';
          bindRemoveButtons();
          updateWorldClocks();
        };
      }

      bindRemoveButtons();
      setInterval(updateWorldClocks, 1000);
      updateWorldClocks();
      return;
    }
  }



  registerSuite('setupTimeSuite', setupTimeSuite);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
