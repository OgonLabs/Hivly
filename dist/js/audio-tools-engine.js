// Comprehensive Client-Side Web Audio Engine for Hivly Audio Tools
(function () {
  let audioCtx = null;
  function getAudioContext() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function init() {
    const isAudio = window.location.hostname.startsWith('audio.') || window.location.pathname.includes('/audio/');
    if (!isAudio) return;

    if (window.location.pathname.includes('voice-recorder')) {
      setupVoiceRecorder();
    } else {
      setupAudioDropZones();
    }
  }

  function setupAudioDropZones() {
    const dropZones = document.querySelectorAll('div.border-dashed:not(a), div.rounded-2xl.border-2.border-dashed:not(a)');
    if (!dropZones.length) return;

    dropZones.forEach((zone) => {
      if (zone.tagName === 'A' || zone.closest('a')) return;
      const container = zone.closest('.overflow-hidden.rounded-2xl') || zone.parentElement;
      const fileInput = zone.querySelector('input[type="file"]') || document.querySelector('input[type="file"]');
      const chooseBtn = zone.querySelector('button');

      if (chooseBtn && fileInput && !chooseBtn.dataset.bound) {
        chooseBtn.dataset.bound = 'true';
        chooseBtn.addEventListener('click', (e) => {
          e.preventDefault();
          fileInput.click();
        });
      }

      ['dragenter', 'dragover'].forEach((eventName) => {
        zone.addEventListener(eventName, (e) => {
          e.preventDefault();
          zone.style.borderColor = 'var(--accent, #e5933a)';
          zone.style.background = 'rgba(229, 147, 58, 0.08)';
        });
      });

      ['dragleave', 'drop'].forEach((eventName) => {
        zone.addEventListener(eventName, (e) => {
          e.preventDefault();
          zone.style.borderColor = '';
          zone.style.background = '';
        });
      });

      zone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        if (dt && dt.files && dt.files.length) {
          handleAudioFile(dt.files[0], container);
        }
      });

      if (fileInput && !fileInput.dataset.bound) {
        fileInput.dataset.bound = 'true';
        fileInput.addEventListener('change', () => {
          if (fileInput.files && fileInput.files.length) {
            handleAudioFile(fileInput.files[0], container);
          }
        });
      }
    });
  }

  async function handleAudioFile(file, container) {
    if (!file || (!file.type.startsWith('audio/') && !file.type.startsWith('video/') && !file.name.match(/\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i))) {
      alert('Please upload a valid audio file (MP3, WAV, M4A, OGG, etc.).');
      return;
    }

    const ctx = getAudioContext();

    container.innerHTML = `
      <div class="flex flex-col items-center justify-center py-16 text-center">
        <div class="h-10 w-10 animate-spin rounded-full border-4 border-[var(--accent,#e5933a)] border-t-transparent"></div>
        <p class="mt-4 font-semibold text-[var(--ink)]">Decoding audio...</p>
        <p class="mt-1 text-xs text-[var(--muted)]">${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)</p>
      </div>
    `;

    try {
      const arrayBuffer = await file.arrayBuffer();
      const decodedBuffer = await ctx.decodeAudioData(arrayBuffer);
      renderToolUI(file, decodedBuffer, container);
    } catch (err) {
      console.error('Audio decode error:', err);
      container.innerHTML = `
        <div class="rounded-xl border border-red-500/20 bg-red-500/10 p-6 text-center text-red-600 dark:text-red-400">
          <p class="font-bold">Failed to decode audio file</p>
          <p class="mt-1 text-sm">The browser could not read this audio format. Try an MP3 or WAV file.</p>
          <button onclick="location.reload()" class="mt-4 rounded-lg bg-[var(--accent,#e5933a)] px-4 py-2 text-sm font-semibold text-[var(--on-accent,#241f1c)]">Try again</button>
        </div>
      `;
    }
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = (seconds % 60).toFixed(1);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }

  function renderToolUI(file, audioBuffer, container) {
    const path = window.location.pathname;
    const duration = audioBuffer.duration;

    let toolType = 'fade';
    if (path.includes('trim') || path.includes('ringtone') || path.includes('editor') || path.includes('silence')) toolType = 'trim';
    else if (path.includes('volume')) toolType = 'volume';
    else if (path.includes('speed')) toolType = 'speed';
    else if (path.includes('reverse')) toolType = 'reverse';
    else if (path.includes('bass')) toolType = 'bass';
    else if (path.includes('pitch')) toolType = 'pitch';
    else if (path.includes('converter') || path.includes('extract') || path.includes('merge') || path.includes('mono')) toolType = 'converter';

    let controlsHtml = '';
    if (toolType === 'fade') {
      const maxFade = Math.min(15, Math.floor(duration / 2 * 10) / 10);
      const defaultFade = Math.min(2.5, maxFade);
      controlsHtml = `
        <div class="grid gap-5 sm:grid-cols-2">
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4">
            <div class="flex items-center justify-between">
              <label for="fade-in-slider" class="text-sm font-bold text-[var(--ink)]">↗ Fade In</label>
              <span id="fade-in-val" class="font-mono text-sm font-semibold text-[var(--accent-deep,#e5933a)]">${defaultFade.toFixed(1)}s</span>
            </div>
            <input type="range" id="fade-in-slider" min="0" max="${maxFade}" step="0.1" value="${defaultFade}" class="w-full mt-3 accent-[var(--accent,#e5933a)] cursor-pointer">
            <p class="text-[11px] text-[var(--muted)] mt-2">Smoothly ramps volume from 0% to 100% at the start.</p>
          </div>
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4">
            <div class="flex items-center justify-between">
              <label for="fade-out-slider" class="text-sm font-bold text-[var(--ink)]">↘ Fade Out</label>
              <span id="fade-out-val" class="font-mono text-sm font-semibold text-[var(--accent-deep,#e5933a)]">${defaultFade.toFixed(1)}s</span>
            </div>
            <input type="range" id="fade-out-slider" min="0" max="${maxFade}" step="0.1" value="${defaultFade}" class="w-full mt-3 accent-[var(--accent,#e5933a)] cursor-pointer">
            <p class="text-[11px] text-[var(--muted)] mt-2">Smoothly ramps volume from 100% to 0% at the end.</p>
          </div>
        </div>
      `;
    } else if (toolType === 'trim') {
      controlsHtml = `
        <div class="grid gap-5 sm:grid-cols-2">
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4">
            <div class="flex items-center justify-between">
              <label for="trim-start-slider" class="text-sm font-bold text-[var(--ink)]">Start Time</label>
              <span id="trim-start-val" class="font-mono text-sm font-semibold text-[var(--accent-deep,#e5933a)]">0.0s</span>
            </div>
            <input type="range" id="trim-start-slider" min="0" max="${duration}" step="0.1" value="0" class="w-full mt-3 accent-[var(--accent,#e5933a)] cursor-pointer">
            <p class="text-[11px] text-[var(--muted)] mt-2">Clip begins from this timestamp.</p>
          </div>
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4">
            <div class="flex items-center justify-between">
              <label for="trim-end-slider" class="text-sm font-bold text-[var(--ink)]">End Time</label>
              <span id="trim-end-val" class="font-mono text-sm font-semibold text-[var(--accent-deep,#e5933a)]">${duration.toFixed(1)}s</span>
            </div>
            <input type="range" id="trim-end-slider" min="0" max="${duration}" step="0.1" value="${duration}" class="w-full mt-3 accent-[var(--accent,#e5933a)] cursor-pointer">
            <p class="text-[11px] text-[var(--muted)] mt-2">Clip ends at this timestamp.</p>
          </div>
        </div>
      `;
    } else if (toolType === 'volume') {
      controlsHtml = `
        <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-5">
          <div class="flex items-center justify-between">
            <label for="volume-slider" class="text-sm font-bold text-[var(--ink)]">Volume Level</label>
            <span id="volume-val" class="font-mono text-sm font-semibold text-[var(--accent-deep,#e5933a)]">100%</span>
          </div>
          <input type="range" id="volume-slider" min="0" max="300" step="5" value="100" class="w-full mt-3 accent-[var(--accent,#e5933a)] cursor-pointer">
          <div class="flex justify-between text-[11px] text-[var(--muted)] mt-2">
            <span>Mute (0%)</span><span>Normal (100%)</span><span>Boost (200%)</span><span>Max (300%)</span>
          </div>
        </div>
      `;
    } else if (toolType === 'speed') {
      controlsHtml = `
        <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-5">
          <div class="flex items-center justify-between">
            <label for="speed-slider" class="text-sm font-bold text-[var(--ink)]">Playback Speed</label>
            <span id="speed-val" class="font-mono text-sm font-semibold text-[var(--accent-deep,#e5933a)]">1.0x</span>
          </div>
          <input type="range" id="speed-slider" min="0.5" max="2.0" step="0.05" value="1.0" class="w-full mt-3 accent-[var(--accent,#e5933a)] cursor-pointer">
          <div class="flex justify-between text-[11px] text-[var(--muted)] mt-2">
            <span>0.5x (Slow)</span><span>1.0x (Normal)</span><span>1.5x</span><span>2.0x (Double)</span>
          </div>
        </div>
      `;
    } else if (toolType === 'bass') {
      controlsHtml = `
        <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-5">
          <div class="flex items-center justify-between">
            <label for="bass-slider" class="text-sm font-bold text-[var(--ink)]">Bass Gain Boost (100Hz Lowshelf)</label>
            <span id="bass-val" class="font-mono text-sm font-semibold text-[var(--accent-deep,#e5933a)]">+6 dB</span>
          </div>
          <input type="range" id="bass-slider" min="0" max="24" step="1" value="6" class="w-full mt-3 accent-[var(--accent,#e5933a)] cursor-pointer">
          <div class="flex justify-between text-[11px] text-[var(--muted)] mt-2">
            <span>0 dB (Flat)</span><span>+6 dB (Warm)</span><span>+12 dB (Heavy)</span><span>+24 dB (Extreme)</span>
          </div>
        </div>
      `;
    } else if (toolType === 'reverse') {
      controlsHtml = `
        <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-5 text-center">
          <p class="font-bold text-[var(--ink)]">Reverse Audio Processing</p>
          <p class="text-xs text-[var(--muted)] mt-1">Reverses audio buffer backwards from end to start.</p>
        </div>
      `;
    } else {
      controlsHtml = `
        <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-5">
          <p class="font-bold text-[var(--ink)]">Convert & Export</p>
          <p class="text-xs text-[var(--muted)] mt-1">Converts input audio directly into high-fidelity uncompressed WAV format.</p>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--rule)] pb-4">
          <div>
            <h3 class="font-bold text-[var(--ink)] text-base truncate max-w-md">${file.name}</h3>
            <p class="text-xs text-[var(--muted)] mt-0.5">
              Duration: ${formatTime(duration)} • Sample Rate: ${audioBuffer.sampleRate} Hz • ${audioBuffer.numberOfChannels} ch
            </p>
          </div>
          <button id="reset-audio-btn" class="text-xs font-semibold text-[var(--accent-deep)] hover:underline">
            Choose another file
          </button>
        </div>

        <div class="relative overflow-hidden rounded-xl border border-[var(--rule)] bg-[var(--card,#1a1a24)] p-3">
          <canvas id="waveform-canvas" class="w-full h-32 rounded-lg block"></canvas>
        </div>

        ${controlsHtml}

        <div class="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div class="flex items-center gap-3">
            <button id="preview-btn" class="inline-flex items-center gap-2 rounded-xl bg-[var(--ink-surface,#241f1c)] px-5 py-2.5 font-semibold text-[var(--on-dark,#fff)] transition hover:opacity-90">
              <span id="preview-icon">▶</span>
              <span id="preview-text">Preview Audio</span>
            </button>
            <span id="time-display" class="font-mono text-xs text-[var(--muted)]">0:00.0 / ${formatTime(duration)}</span>
          </div>

          <button id="download-btn" class="inline-flex items-center gap-2 rounded-xl bg-[var(--accent,#e5933a)] px-6 py-2.5 font-bold text-[var(--on-accent,#241f1c)] shadow transition hover:opacity-90">
            <span>⬇ Download Audio (WAV)</span>
          </button>
        </div>
      </div>
    `;

    const canvas = container.querySelector('#waveform-canvas');
    const previewBtn = container.querySelector('#preview-btn');
    const previewIcon = container.querySelector('#preview-icon');
    const previewText = container.querySelector('#preview-text');
    const downloadBtn = container.querySelector('#download-btn');
    const timeDisplay = container.querySelector('#time-display');
    const resetBtn = container.querySelector('#reset-audio-btn');

    let activeSource = null;
    let isPlaying = false;
    let animId = null;
    let startTime = 0;

    resetBtn.addEventListener('click', () => {
      stop();
      location.reload();
    });

    function drawWave() {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = (rect.width || 600) * dpr;
      canvas.height = 120 * dpr;
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);

      const w = rect.width || 600;
      const h = 120;
      const centerY = h / 2;

      ctx.clearRect(0, 0, w, h);
      const rawData = audioBuffer.getChannelData(0);
      const step = Math.ceil(rawData.length / w);
      const amp = h / 2 * 0.92;

      ctx.fillStyle = '#64748b';
      for (let i = 0; i < w; i++) {
        let min = 1.0;
        let max = -1.0;
        const start = i * step;
        for (let j = 0; j < step; j++) {
          const d = rawData[start + j];
          if (d < min) min = d;
          if (d > max) max = d;
        }
        const barHeight = Math.max(2, (max - min) * amp);
        ctx.fillRect(i, centerY - barHeight / 2, 1, barHeight);
      }
    }

    setTimeout(drawWave, 50);
    window.addEventListener('resize', drawWave);

    function stop() {
      if (activeSource) {
        try { activeSource.stop(); } catch(e) {}
        activeSource.disconnect();
        activeSource = null;
      }
      isPlaying = false;
      previewIcon.textContent = '▶';
      previewText.textContent = 'Preview Audio';
      if (animId) cancelAnimationFrame(animId);
      timeDisplay.textContent = `0:00.0 / ${formatTime(duration)}`;
    }

    previewBtn.addEventListener('click', () => {
      if (isPlaying) {
        stop();
        return;
      }

      const ctx = getAudioContext();
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;

      let lastNode = source;

      if (toolType === 'fade') {
        const fadeIn = parseFloat(container.querySelector('#fade-in-slider')?.value || 0);
        const fadeOut = parseFloat(container.querySelector('#fade-out-slider')?.value || 0);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, ctx.currentTime);
        if (fadeIn > 0) gain.gain.linearRampToValueAtTime(1.0, ctx.currentTime + fadeIn);
        else gain.gain.setValueAtTime(1.0, ctx.currentTime);
        if (fadeOut > 0) {
          const fadeStart = Math.max(fadeIn, duration - fadeOut);
          gain.gain.setValueAtTime(1.0, ctx.currentTime + fadeStart);
          gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + duration);
        }
        lastNode.connect(gain);
        lastNode = gain;
      } else if (toolType === 'volume') {
        const vol = parseFloat(container.querySelector('#volume-slider')?.value || 100) / 100;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(vol, ctx.currentTime);
        lastNode.connect(gain);
        lastNode = gain;
      } else if (toolType === 'speed') {
        const spd = parseFloat(container.querySelector('#speed-slider')?.value || 1.0);
        source.playbackRate.value = spd;
      } else if (toolType === 'bass') {
        const bassGain = parseFloat(container.querySelector('#bass-slider')?.value || 6);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowshelf';
        filter.frequency.value = 100;
        filter.gain.value = bassGain;
        lastNode.connect(filter);
        lastNode = filter;
      }

      lastNode.connect(ctx.destination);

      let offset = 0;
      let playDuration = duration;
      if (toolType === 'trim') {
        const trimStart = parseFloat(container.querySelector('#trim-start-slider')?.value || 0);
        const trimEnd = parseFloat(container.querySelector('#trim-end-slider')?.value || duration);
        offset = trimStart;
        playDuration = Math.max(0.1, trimEnd - trimStart);
      }

      source.start(0, offset, playDuration);
      activeSource = source;
      isPlaying = true;
      startTime = ctx.currentTime;

      previewIcon.textContent = '⏸';
      previewText.textContent = 'Pause';

      source.onended = () => { if (isPlaying) stop(); };

      function update() {
        if (!isPlaying) return;
        const cur = ctx.currentTime - startTime;
        if (cur <= playDuration) {
          timeDisplay.textContent = `${formatTime(cur)} / ${formatTime(playDuration)}`;
          animId = requestAnimationFrame(update);
        } else {
          stop();
        }
      }
      animId = requestAnimationFrame(update);
    });

    container.querySelectorAll('input[type="range"]').forEach((slider) => {
      slider.addEventListener('input', () => {
        const valSpan = container.querySelector(`#${slider.id.replace('-slider', '-val')}`);
        if (valSpan) {
          let suffix = 's';
          if (slider.id.includes('volume')) suffix = '%';
          else if (slider.id.includes('speed')) suffix = 'x';
          else if (slider.id.includes('bass')) suffix = ' dB';
          valSpan.textContent = (slider.id.includes('bass') ? '+' : '') + slider.value + suffix;
        }
      });
    });

    downloadBtn.addEventListener('click', async () => {
      stop();
      const orig = downloadBtn.innerHTML;
      downloadBtn.disabled = true;
      downloadBtn.innerHTML = `<span>⏳ Processing audio...</span>`;

      try {
        let trimStart = 0;
        let trimEnd = duration;
        if (toolType === 'trim') {
          trimStart = parseFloat(container.querySelector('#trim-start-slider')?.value || 0);
          trimEnd = parseFloat(container.querySelector('#trim-end-slider')?.value || duration);
          if (trimEnd <= trimStart) trimEnd = duration;
        }

        const outDuration = trimEnd - trimStart;
        const outLength = Math.floor(outDuration * audioBuffer.sampleRate);

        const offlineCtx = new OfflineAudioContext(
          audioBuffer.numberOfChannels,
          outLength,
          audioBuffer.sampleRate
        );

        const source = offlineCtx.createBufferSource();
        if (toolType === 'reverse') {
          const revBuf = offlineCtx.createBuffer(audioBuffer.numberOfChannels, audioBuffer.length, audioBuffer.sampleRate);
          for (let ch = 0; ch < audioBuffer.numberOfChannels; ch++) {
            const srcData = audioBuffer.getChannelData(ch);
            const dstData = revBuf.getChannelData(ch);
            for (let i = 0; i < srcData.length; i++) {
              dstData[i] = srcData[srcData.length - 1 - i];
            }
          }
          source.buffer = revBuf;
        } else {
          source.buffer = audioBuffer;
        }

        let lastNode = source;

        if (toolType === 'fade') {
          const fadeIn = parseFloat(container.querySelector('#fade-in-slider')?.value || 0);
          const fadeOut = parseFloat(container.querySelector('#fade-out-slider')?.value || 0);
          const gain = offlineCtx.createGain();
          gain.gain.setValueAtTime(0, 0);
          if (fadeIn > 0) gain.gain.linearRampToValueAtTime(1.0, fadeIn);
          else gain.gain.setValueAtTime(1.0, 0);
          if (fadeOut > 0) {
            const fadeStart = Math.max(fadeIn, duration - fadeOut);
            gain.gain.setValueAtTime(1.0, fadeStart);
            gain.gain.linearRampToValueAtTime(0.0001, duration);
          }
          lastNode.connect(gain);
          lastNode = gain;
        } else if (toolType === 'volume') {
          const vol = parseFloat(container.querySelector('#volume-slider')?.value || 100) / 100;
          const gain = offlineCtx.createGain();
          gain.gain.setValueAtTime(vol, 0);
          lastNode.connect(gain);
          lastNode = gain;
        } else if (toolType === 'bass') {
          const bassGain = parseFloat(container.querySelector('#bass-slider')?.value || 6);
          const filter = offlineCtx.createBiquadFilter();
          filter.type = 'lowshelf';
          filter.frequency.value = 100;
          filter.gain.value = bassGain;
          lastNode.connect(filter);
          lastNode = filter;
        }

        lastNode.connect(offlineCtx.destination);
        source.start(0, trimStart, outDuration);

        const rendered = await offlineCtx.startRendering();
        const wavBlob = bufferToWav(rendered);

        const url = URL.createObjectURL(wavBlob);
        const a = document.createElement('a');
        const baseName = file.name.replace(/\.[^/.]+$/, "");
        a.href = url;
        a.download = `${baseName}-${toolType}.wav`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        downloadBtn.innerHTML = `<span>✓ Downloaded!</span>`;
        setTimeout(() => {
          downloadBtn.disabled = false;
          downloadBtn.innerHTML = orig;
        }, 2000);
      } catch (err) {
        console.error('Export error:', err);
        alert('Export error: ' + err.message);
        downloadBtn.disabled = false;
        downloadBtn.innerHTML = orig;
      }
    });
  }

  function setupVoiceRecorder() {
    const container = document.querySelector('.overflow-hidden.rounded-2xl') || document.querySelector('astro-island');
    if (!container) return;

    container.innerHTML = `
      <div class="flex flex-col items-center justify-center p-8 text-center space-y-6">
        <div id="mic-pulse" class="h-20 w-20 rounded-full bg-[var(--accent,#e5933a)]/20 flex items-center justify-center text-3xl transition-transform">
          🎤
        </div>
        <div>
          <h3 class="text-xl font-bold text-[var(--ink)]">Online Voice Recorder</h3>
          <p class="text-xs text-[var(--muted)] mt-1">Record audio directly from your microphone. 100% private, no uploads.</p>
        </div>
        <div id="rec-timer" class="font-mono text-3xl font-bold text-[var(--ink)]">00:00.0</div>
        <div class="flex gap-4">
          <button id="rec-btn" class="rounded-xl bg-red-600 px-6 py-3 font-bold text-white shadow hover:bg-red-700 transition">
            ● Start Recording
          </button>
          <button id="rec-stop-btn" class="hidden rounded-xl bg-gray-800 px-6 py-3 font-bold text-white shadow hover:bg-gray-700 transition">
            ■ Stop Recording
          </button>
        </div>
        <div id="recording-output" class="hidden w-full max-w-md pt-4 border-t border-[var(--rule)] space-y-4">
          <audio id="audio-preview" controls class="w-full"></audio>
          <a id="rec-download" class="block w-full rounded-xl bg-[var(--accent,#e5933a)] py-2.5 font-bold text-[var(--on-accent,#241f1c)] text-center shadow">
            ⬇ Download Recording
          </a>
        </div>
      </div>
    `;

    const recBtn = container.querySelector('#rec-btn');
    const stopBtn = container.querySelector('#rec-stop-btn');
    const timerEl = container.querySelector('#rec-timer');
    const outputEl = container.querySelector('#recording-output');
    const audioPreview = container.querySelector('#audio-preview');
    const downloadLink = container.querySelector('#rec-download');
    const pulse = container.querySelector('#mic-pulse');

    let mediaRecorder = null;
    let chunks = [];
    let recStartTime = 0;
    let timerId = null;

    recBtn.addEventListener('click', async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(stream);
        chunks = [];

        mediaRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };

        mediaRecorder.onstop = async () => {
          clearInterval(timerId);
          pulse.classList.remove('animate-pulse');
          stream.getTracks().forEach(t => t.stop());

          const blob = new Blob(chunks, { type: mediaRecorder.mimeType || 'audio/webm' });
          const url = URL.createObjectURL(blob);
          audioPreview.src = url;
          downloadLink.href = url;
          downloadLink.download = `voice-recording-${Date.now()}.webm`;
          outputEl.classList.remove('hidden');

          recBtn.classList.remove('hidden');
          stopBtn.classList.add('hidden');
        };

        mediaRecorder.start();
        recStartTime = Date.now();
        recBtn.classList.add('hidden');
        stopBtn.classList.remove('hidden');
        outputEl.classList.add('hidden');
        pulse.classList.add('animate-pulse');

        timerId = setInterval(() => {
          const diff = (Date.now() - recStartTime) / 1000;
          timerEl.textContent = formatTime(diff);
        }, 100);
      } catch (err) {
        alert('Microphone access denied or not available: ' + err.message);
      }
    });

    stopBtn.addEventListener('click', () => {
      if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
      }
    });
  }

  function bufferToWav(abuffer) {
    const numOfChan = abuffer.numberOfChannels;
    const length = abuffer.length * numOfChan * 2 + 44;
    const out = new DataView(new ArrayBuffer(length));
    const channels = [];
    let offset = 0;
    let pos = 0;

    function setUint16(data) { out.setUint16(pos, data, true); pos += 2; }
    function setUint32(data) { out.setUint32(pos, data, true); pos += 4; }

    setUint32(0x46464952);
    setUint32(length - 8);
    setUint32(0x45564157);
    setUint32(0x20746d66);
    setUint32(16);
    setUint16(1);
    setUint16(numOfChan);
    setUint32(abuffer.sampleRate);
    setUint32(abuffer.sampleRate * 2 * numOfChan);
    setUint16(numOfChan * 2);
    setUint16(16);
    setUint32(0x61746164);
    setUint32(length - pos - 4);

    for (let i = 0; i < abuffer.numberOfChannels; i++) {
      channels.push(abuffer.getChannelData(i));
    }

    while (pos < length) {
      for (let i = 0; i < numOfChan; i++) {
        let sample = Math.max(-1, Math.min(1, channels[i][offset]));
        sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767) | 0;
        out.setInt16(pos, sample, true);
        pos += 2;
      }
      offset++;
    }
    return new Blob([out], { type: 'audio/wav' });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
