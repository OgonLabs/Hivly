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

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function init() {
    const isAudio = window.location.hostname.startsWith('audio.') || window.location.pathname.includes('/audio/');
    if (!isAudio) return;

    if (window.location.pathname.includes('audio-editor')) {
      setupAudioEditor();
    } else if (window.location.pathname.includes('voice-recorder')) {
      setupVoiceRecorder();
    } else {
      setupAudioDropZones();
    }
  }

  function setupAudioEditor() {
    const section = document.querySelector('section[aria-label="Online Audio Editor"]') || document.querySelector('main section');
    if (!section) return;

    section.innerHTML = `
      <div id="audio-editor-shell" class="overflow-hidden rounded-2xl border border-[var(--rule)] bg-[var(--card)] shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] bg-[var(--bg)] px-4 py-3">
          <div class="flex items-center gap-2">
            <span class="text-sm font-bold text-[var(--ink)]">Studio Waveform Audio Editor</span>
            <span id="ae-track-meta" class="text-xs font-mono text-[var(--muted)]">No track loaded</span>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <input id="ae-file-input" type="file" accept="audio/*" class="sr-only" />
            <button id="ae-open-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]">Open Audio File</button>
            <button id="ae-demo-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]">Load Synth Demo</button>
          </div>
        </div>
        <div class="p-6 space-y-5">
          <div class="relative overflow-hidden rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3">
            <canvas id="ae-wave-canvas" width="720" height="140" class="w-full h-36 block rounded-lg"></canvas>
          </div>
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <label class="block text-xs font-semibold text-[var(--muted)]">Trim Start (s)
              <input id="ae-trim-start" type="number" min="0" step="0.1" value="0" class="mt-1 w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 font-mono text-sm text-[var(--ink)]" />
            </label>
            <label class="block text-xs font-semibold text-[var(--muted)]">Trim End (s)
              <input id="ae-trim-end" type="number" min="0.1" step="0.1" value="3.0" class="mt-1 w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 font-mono text-sm text-[var(--ink)]" />
            </label>
            <label class="block text-xs font-semibold text-[var(--muted)]">Gain (%) <span id="ae-gain-lbl" class="font-mono">100%</span>
              <input id="ae-gain" type="range" min="10" max="250" value="100" class="mt-2 w-full accent-[var(--accent)]" />
            </label>
            <label class="block text-xs font-semibold text-[var(--muted)]">Fade In (s)
              <input id="ae-fade-in" type="number" min="0" step="0.1" value="0.2" class="mt-1 w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 font-mono text-sm text-[var(--ink)]" />
            </label>
            <label class="block text-xs font-semibold text-[var(--muted)]">Fade Out (s)
              <input id="ae-fade-out" type="number" min="0" step="0.1" value="0.3" class="mt-1 w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 font-mono text-sm text-[var(--ink)]" />
            </label>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--rule)]">
            <div class="flex flex-wrap items-center gap-2">
              <button id="ae-play-btn" type="button" class="rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)]">▶ Preview Selection</button>
              <button id="ae-reverse-btn" type="button" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-4 py-2.5 text-xs font-semibold text-[var(--ink)]">⇄ Reverse Buffer</button>
            </div>
            <div class="flex items-center gap-3">
              <span id="ae-status" class="text-xs font-mono text-[var(--muted)]">Ready</span>
              <button id="ae-export-btn" type="button" class="rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-[var(--accent-ink)]">⬇ Export WAV</button>
            </div>
          </div>
        </div>
      </div>
    `;

    const fileInp = section.querySelector('#ae-file-input');
    const openBtn = section.querySelector('#ae-open-btn');
    const demoBtn = section.querySelector('#ae-demo-btn');
    const canvas = section.querySelector('#ae-wave-canvas');
    const metaEl = section.querySelector('#ae-track-meta');
    const statusEl = section.querySelector('#ae-status');
    const startInp = section.querySelector('#ae-trim-start');
    const endInp = section.querySelector('#ae-trim-end');
    const gainInp = section.querySelector('#ae-gain');
    const gainLbl = section.querySelector('#ae-gain-lbl');
    const fadeInInp = section.querySelector('#ae-fade-in');
    const fadeOutInp = section.querySelector('#ae-fade-out');
    const playBtn = section.querySelector('#ae-play-btn');
    const revBtn = section.querySelector('#ae-reverse-btn');
    const expBtn = section.querySelector('#ae-export-btn');

    let currentBuffer = null;
    let activeSrc = null;

    function createSynthBuffer() {
      const ctx = getAudioContext();
      const sr = ctx.sampleRate || 44100;
      const len = sr * 3;
      const buf = ctx.createBuffer(1, len, sr);
      const ch = buf.getChannelData(0);
      const notes = [261.63, 329.63, 392.00, 523.25];
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const f = notes[Math.min(3, Math.floor(t / 0.75))];
        const env = Math.exp(-((t % 0.75) * 3.2));
        ch[i] = Math.sin(2 * Math.PI * f * t) * 0.45 * env;
      }
      return buf;
    }

    function renderWave() {
      if (!canvas || !currentBuffer) return;
      const ctx2d = canvas.getContext('2d');
      if (!ctx2d) return;
      const w = canvas.width || 720;
      const h = canvas.height || 140;
      ctx2d.clearRect(0, 0, w, h);
      const data = currentBuffer.getChannelData(0);
      const gain = (parseFloat(gainInp.value) || 100) / 100;
      const sSec = Math.max(0, parseFloat(startInp.value) || 0);
      const eSec = Math.min(currentBuffer.duration, parseFloat(endInp.value) || currentBuffer.duration);
      const step = Math.max(1, Math.floor(data.length / w));
      for (let x = 0; x < w; x++) {
        const t = (x / w) * currentBuffer.duration;
        let peak = 0;
        const base = x * step;
        for (let j = 0; j < step && base + j < data.length; j++) {
          const v = Math.abs(data[base + j]) * gain;
          if (v > peak) peak = v;
        }
        const barH = Math.min(h * 0.92, Math.max(2, peak * h * 0.9));
        ctx2d.fillStyle = (t >= sSec && t <= eSec) ? '#fbbb1f' : '#57534e';
        ctx2d.fillRect(x, (h - barH) / 2, 1, barH);
      }
      metaEl.textContent = `${currentBuffer.duration.toFixed(2)}s • ${currentBuffer.sampleRate} Hz • Sel ${(Math.max(0, eSec - sSec)).toFixed(2)}s`;
    }

    function buildProcessedBuffer() {
      if (!currentBuffer) currentBuffer = createSynthBuffer();
      const ctx = getAudioContext();
      const sr = currentBuffer.sampleRate;
      const sIdx = Math.max(0, Math.floor((parseFloat(startInp.value) || 0) * sr));
      const eIdx = Math.min(currentBuffer.length, Math.max(sIdx + 1, Math.floor((parseFloat(endInp.value) || currentBuffer.duration) * sr)));
      const outLen = eIdx - sIdx;
      const outBuf = ctx.createBuffer(currentBuffer.numberOfChannels, outLen, sr);
      const gain = (parseFloat(gainInp.value) || 100) / 100;
      const fiSamples = Math.floor((parseFloat(fadeInInp.value) || 0) * sr);
      const foSamples = Math.floor((parseFloat(fadeOutInp.value) || 0) * sr);
      for (let c = 0; c < currentBuffer.numberOfChannels; c++) {
        const src = currentBuffer.getChannelData(c);
        const dst = outBuf.getChannelData(c);
        for (let i = 0; i < outLen; i++) {
          let env = gain;
          if (fiSamples > 0 && i < fiSamples) env *= (i / fiSamples);
          if (foSamples > 0 && i > outLen - foSamples) env *= ((outLen - i) / foSamples);
          dst[i] = Math.max(-1, Math.min(1, src[sIdx + i] * env));
        }
      }
      return outBuf;
    }

    currentBuffer = createSynthBuffer();
    endInp.value = currentBuffer.duration.toFixed(1);
    renderWave();

    openBtn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); fileInp.click(); };
    demoBtn.onclick = () => {
      currentBuffer = createSynthBuffer();
      startInp.value = '0';
      endInp.value = currentBuffer.duration.toFixed(1);
      statusEl.textContent = 'Loaded 3.0s arpeggio demo';
      renderWave();
    };
    fileInp.onchange = async () => {
      const f = fileInp.files && fileInp.files[0];
      if (!f) return;
      try {
        const ab = await f.arrayBuffer();
        currentBuffer = await getAudioContext().decodeAudioData(ab);
        startInp.value = '0';
        endInp.value = currentBuffer.duration.toFixed(1);
        statusEl.textContent = `Loaded ${f.name}`;
        renderWave();
      } catch (err) {
        statusEl.textContent = 'Decode failed — try WAV/MP3';
      }
    };
    [startInp, endInp, gainInp, fadeInInp, fadeOutInp].forEach(el => {
      el.addEventListener('input', () => {
        gainLbl.textContent = `${gainInp.value}%`;
        renderWave();
      });
    });
    revBtn.onclick = () => {
      if (!currentBuffer) return;
      for (let c = 0; c < currentBuffer.numberOfChannels; c++) {
        Array.prototype.reverse.call(currentBuffer.getChannelData(c));
      }
      statusEl.textContent = 'Reversed waveform';
      renderWave();
    };
    playBtn.onclick = () => {
      if (activeSrc) {
        try { activeSrc.stop(); } catch (e) {}
        activeSrc = null;
        playBtn.textContent = '▶ Preview Selection';
        return;
      }
      const ctx = getAudioContext();
      const proc = buildProcessedBuffer();
      const src = ctx.createBufferSource();
      src.buffer = proc;
      src.connect(ctx.destination);
      src.onended = () => { activeSrc = null; playBtn.textContent = '▶ Preview Selection'; };
      src.start();
      activeSrc = src;
      playBtn.textContent = '■ Stop Preview';
      statusEl.textContent = `Playing ${proc.duration.toFixed(2)}s selection`;
    };
    expBtn.onclick = () => {
      const wav = bufferToWav(buildProcessedBuffer());
      const url = URL.createObjectURL(wav);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'edited-audio.wav';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      statusEl.textContent = 'Exported edited-audio.wav';
    };
  }

  function setupAudioDropZones() {
    const dropZones = document.querySelectorAll('div.border-dashed:not(a), div.rounded-2xl.border-2.border-dashed:not(a)');
    if (!dropZones.length) return;
    const isMerge = window.location.pathname.includes('merge-audio');

    dropZones.forEach((zone) => {
      if (zone.tagName === 'A' || zone.closest('a')) return;
      const container = zone.closest('.overflow-hidden.rounded-2xl') || zone.parentElement;
      const fileInput = zone.querySelector('input[type="file"]') || document.querySelector('input[type="file"]');
      if (fileInput && isMerge) fileInput.multiple = true;
      const chooseBtn = zone.querySelector('button');

      if (chooseBtn && fileInput && !chooseBtn.dataset.bound) {
        chooseBtn.dataset.bound = 'true';
        chooseBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          fileInput.click();
        });
        fileInput.addEventListener('click', (e) => e.stopPropagation());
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
          if (isMerge) handleMergeAudioFiles(Array.from(dt.files), container);
          else handleAudioFile(dt.files[0], container);
        }
      });

      if (fileInput && !fileInput.dataset.bound) {
        fileInput.dataset.bound = 'true';
        fileInput.addEventListener('change', () => {
          if (fileInput.files && fileInput.files.length) {
            if (isMerge) handleMergeAudioFiles(Array.from(fileInput.files), container);
            else handleAudioFile(fileInput.files[0], container);
          }
        });
      }
    });
  }

  function isSupportedMediaFile(file) {
    return Boolean(file && (file.type.startsWith('audio/') || file.type.startsWith('video/') || /\.(mp3|wav|ogg|m4a|aac|flac|webm|mp4|mov)$/i.test(file.name)));
  }

  async function handleMergeAudioFiles(files, container, existingTracks = []) {
    const valid = files.filter(isSupportedMediaFile);
    if (!valid.length) return;
    const ctx = getAudioContext();
    const tracks = existingTracks.slice();
    container.innerHTML = `<div class="py-12 text-center text-sm font-semibold text-[var(--muted)]">Decoding ${valid.length} audio track${valid.length > 1 ? 's' : ''}...</div>`;
    for (const file of valid) {
      try {
        const decoded = await ctx.decodeAudioData(await file.arrayBuffer());
        tracks.push({ file, buffer: decoded });
      } catch (err) {
        console.error('Audio track decode error:', file.name, err);
      }
    }
    if (!tracks.length) {
      container.innerHTML = `<div class="rounded-xl border border-red-500/20 bg-red-500/10 p-6 text-center text-red-600"><p class="font-bold">Failed to decode audio tracks</p><button onclick="location.reload()" class="mt-3 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Try again</button></div>`;
      return;
    }
    renderMergeUI(tracks, container);
  }

  function concatAudioTracks(tracks) {
    const ctx = getAudioContext();
    const sampleRate = Math.max(...tracks.map(t => t.buffer.sampleRate));
    const channels = Math.max(...tracks.map(t => t.buffer.numberOfChannels));
    const totalLen = tracks.reduce((sum, t) => sum + Math.round(t.buffer.duration * sampleRate), 0);
    const out = ctx.createBuffer(channels, Math.max(1, totalLen), sampleRate);
    let writeOffset = 0;
    for (const { buffer } of tracks) {
      const targetLen = Math.round(buffer.duration * sampleRate);
      const ratio = buffer.sampleRate / sampleRate;
      for (let ch = 0; ch < channels; ch++) {
        const srcCh = buffer.getChannelData(Math.min(ch, buffer.numberOfChannels - 1));
        const dstCh = out.getChannelData(ch);
        for (let i = 0; i < targetLen && writeOffset + i < out.length; i++) {
          const pos = i * ratio;
          const idx = Math.floor(pos);
          const frac = pos - idx;
          const s0 = srcCh[idx] || 0;
          const s1 = srcCh[Math.min(srcCh.length - 1, idx + 1)] || s0;
          dstCh[writeOffset + i] = s0 + (s1 - s0) * frac;
        }
      }
      writeOffset += targetLen;
    }
    return out;
  }

  function renderMergeUI(tracks, container) {
    const totalDur = tracks.reduce((s, t) => s + t.buffer.duration, 0);
    container.innerHTML = `
      <div class="p-6 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
          <div>
            <h3 class="font-bold text-base text-[var(--ink)]">${tracks.length} Audio Track${tracks.length === 1 ? '' : 's'} Ready</h3>
            <p class="text-xs font-mono text-[var(--muted)]">Combined Duration: ${formatTime(totalDur)} · Concatenated losslessly in browser</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <input id="merge-add-input" type="file" accept="audio/*,video/*" multiple class="sr-only" />
            <button id="merge-add-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]">+ Add Tracks</button>
            <button id="merge-dl-btn" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">⬇ Merge & Download WAV</button>
          </div>
        </div>
        <div class="space-y-2">
          ${tracks.map((t, idx) => `
            <div class="flex items-center justify-between gap-3 rounded-xl border border-[var(--rule)] bg-[var(--card)] px-4 py-2.5 text-xs">
              <div class="flex items-center gap-2 min-w-0">
                <span class="font-mono font-bold text-[var(--accent-deep)]">#${idx + 1}</span>
                <span class="font-semibold text-[var(--ink)] truncate">${escapeHtml(t.file.name)}</span>
                <span class="font-mono text-[var(--muted)]">(${formatTime(t.buffer.duration)} · ${t.buffer.sampleRate} Hz)</span>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <span class="font-mono text-[11px] text-[var(--muted)] mr-1">${(t.file.size / (1024 * 1024)) >= 0.1 ? (t.file.size / (1024 * 1024)).toFixed(2) + ' MB' : (t.file.size / 1024).toFixed(1) + ' KB'}</span>
                <button data-first="${idx}" type="button" class="rounded border border-[var(--rule)] px-2 py-1 font-semibold" ${idx === 0 ? 'disabled' : ''} title="Move to First">⤒ First</button>
                <button data-up="${idx}" type="button" class="rounded border border-[var(--rule)] px-2 py-1 font-bold" ${idx === 0 ? 'disabled' : ''}>↑</button>
                <button data-dn="${idx}" type="button" class="rounded border border-[var(--rule)] px-2 py-1 font-bold" ${idx === tracks.length - 1 ? 'disabled' : ''}>↓</button>
                <button data-rm="${idx}" type="button" class="rounded border border-[var(--rule)] px-2 py-1 font-bold text-rose-500">✕</button>
              </div>
            </div>`).join('')}
        </div>
        <div class="flex items-center gap-3 pt-2">
          <button id="merge-preview-btn" type="button" class="rounded-xl bg-[var(--ink-surface,#241f1c)] px-5 py-2.5 text-xs font-semibold text-[var(--on-dark,#fff)]">▶ Preview Merged Audio</button>
          <span id="merge-status" class="text-xs font-mono text-[var(--muted)]">Ready to concatenate ${tracks.length} tracks</span>
        </div>
      </div>`;

    const addInp = container.querySelector('#merge-add-input');
    container.querySelector('#merge-add-btn').onclick = () => addInp.click();
    addInp.onchange = () => { if (addInp.files?.length) handleMergeAudioFiles(Array.from(addInp.files), container, tracks); };
    container.querySelectorAll('[data-first]').forEach(b => b.onclick = () => {
      const i = parseInt(b.dataset.first, 10);
      if (i > 0) { const [m] = tracks.splice(i, 1); tracks.unshift(m); renderMergeUI(tracks, container); }
    });
    container.querySelectorAll('[data-up]').forEach(b => b.onclick = () => {
      const i = parseInt(b.dataset.up, 10);
      if (i > 0) { [tracks[i - 1], tracks[i]] = [tracks[i], tracks[i - 1]]; renderMergeUI(tracks, container); }
    });
    container.querySelectorAll('[data-dn]').forEach(b => b.onclick = () => {
      const i = parseInt(b.dataset.dn, 10);
      if (i < tracks.length - 1) { [tracks[i + 1], tracks[i]] = [tracks[i], tracks[i + 1]]; renderMergeUI(tracks, container); }
    });
    container.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => {
      const i = parseInt(b.dataset.rm, 10);
      if (tracks.length > 1) { tracks.splice(i, 1); renderMergeUI(tracks, container); }
    });
    let activeMergeSrc = null;
    container.querySelector('#merge-preview-btn').onclick = () => {
      const pbtn = container.querySelector('#merge-preview-btn');
      if (activeMergeSrc) {
        try { activeMergeSrc.stop(); } catch {}
        activeMergeSrc = null;
        pbtn.textContent = '▶ Preview Merged Audio';
        return;
      }
      const ctx = getAudioContext();
      const merged = concatAudioTracks(tracks);
      const srcNode = ctx.createBufferSource();
      srcNode.buffer = merged;
      srcNode.connect(ctx.destination);
      srcNode.onended = () => { activeMergeSrc = null; pbtn.textContent = '▶ Preview Merged Audio'; };
      srcNode.start(0);
      activeMergeSrc = srcNode;
      pbtn.textContent = '■ Stop Preview';
    };
    container.querySelector('#merge-dl-btn').onclick = () => {
      const merged = concatAudioTracks(tracks);
      const wavBlob = bufferToWav(merged);
      const url = URL.createObjectURL(wavBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'merged-audio.wav';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      const st = container.querySelector('#merge-status');
      if (st) st.textContent = `✓ Exported merged-audio.wav (${formatTime(merged.duration)})`;
    };
  }

  async function handleAudioFile(file, container) {
    if (!isSupportedMediaFile(file)) {
      container.innerHTML = '<div class="rounded-xl border border-amber-500/30 bg-amber-500/10 p-6 text-center text-sm font-semibold text-amber-700">Please upload a valid audio or video file (MP3, WAV, M4A, OGG, MP4, WebM).</div>';
      return;
    }

    const ctx = getAudioContext();

    container.innerHTML = `
      <div class="flex flex-col items-center justify-center py-16 text-center">
        <div class="h-10 w-10 animate-spin rounded-full border-4 border-[var(--accent,#e5933a)] border-t-transparent"></div>
        <p class="mt-4 font-semibold text-[var(--ink)]">Decoding audio...</p>
        <p class="mt-1 text-xs text-[var(--muted)]">${escapeHtml(file.name)} (${(file.size / 1024 / 1024).toFixed(2)} MB)</p>
      </div>
    `;

    try {
      const arrayBuffer = await file.arrayBuffer();
      const decodedBuffer = await ctx.decodeAudioData(arrayBuffer);
      renderToolUI(file, decodedBuffer, container);
    } catch (err) {
      console.warn('Audio decode notice:', err && err.message ? err.message : err);
      container.innerHTML = `
        <div class="rounded-xl border border-red-500/20 bg-red-500/10 p-6 text-center text-red-600 dark:text-red-400">
          <p class="font-bold">Failed to decode audio file</p>
          <p class="mt-1 text-sm">The browser could not extract playable audio from this file. Try a video with an audio track or an MP3/WAV file.</p>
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
    if (path.includes('silence')) toolType = 'silence';
    else if (path.includes('trim') || path.includes('ringtone') || path.includes('editor')) toolType = 'trim';
    else if (path.includes('volume')) toolType = 'volume';
    else if (path.includes('speed')) toolType = 'speed';
    else if (path.includes('reverse')) toolType = 'reverse';
    else if (path.includes('bass')) toolType = 'bass';
    else if (path.includes('pitch')) toolType = 'pitch';
    else if (path.includes('mono')) toolType = 'channels';
    else if (path.includes('converter') || path.includes('extract') || path.includes('merge')) toolType = 'converter';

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
    } else if (toolType === 'pitch') {
      controlsHtml = `
        <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-5">
          <div class="flex items-center justify-between">
            <label for="pitch-slider" class="text-sm font-bold text-[var(--ink)]">Pitch Shift (Duration Preserved)</label>
            <span id="pitch-val" class="font-mono text-sm font-semibold text-[var(--accent-deep,#e5933a)]">+3.0 st</span>
          </div>
          <input type="range" id="pitch-slider" min="-12" max="12" step="0.5" value="3" class="w-full mt-3 accent-[var(--accent,#e5933a)] cursor-pointer">
          <div class="flex justify-between text-[11px] text-[var(--muted)] mt-2">
            <span>-12 st (-1 Octave)</span><span>0 st (Original)</span><span>+12 st (+1 Octave)</span>
          </div>
        </div>
      `;
    } else if (toolType === 'silence') {
      controlsHtml = `
        <div class="grid gap-5 sm:grid-cols-2">
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4">
            <div class="flex items-center justify-between">
              <label for="silence-thresh-slider" class="text-sm font-bold text-[var(--ink)]">Silence Threshold</label>
              <span id="silence-thresh-val" class="font-mono text-sm font-semibold text-[var(--accent-deep,#e5933a)]">-35 dB</span>
            </div>
            <input type="range" id="silence-thresh-slider" min="-60" max="-15" step="1" value="-35" class="w-full mt-3 accent-[var(--accent,#e5933a)] cursor-pointer">
            <p class="text-[11px] text-[var(--muted)] mt-2">Audio quieter than this threshold counts as silence.</p>
          </div>
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4">
            <div class="flex items-center justify-between">
              <label for="silence-dur-slider" class="text-sm font-bold text-[var(--ink)]">Min Silence Duration</label>
              <span id="silence-dur-val" class="font-mono text-sm font-semibold text-[var(--accent-deep,#e5933a)]">0.2s</span>
            </div>
            <input type="range" id="silence-dur-slider" min="0.05" max="2.0" step="0.05" value="0.2" class="w-full mt-3 accent-[var(--accent,#e5933a)] cursor-pointer">
            <p id="silence-preview-summary" class="text-[11px] text-[var(--muted)] mt-2">Removes silent gaps at least this long.</p>
          </div>
        </div>
      `;
    } else if (toolType === 'channels') {
      const defMode = audioBuffer.numberOfChannels === 1 ? 'mono-to-stereo' : 'stereo-to-mono';
      controlsHtml = `
        <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-3">
          <div class="flex items-center justify-between">
            <label for="channel-mode-sel" class="text-sm font-bold text-[var(--ink)]">Channel Routing Mode</label>
            <span class="font-mono text-xs text-[var(--accent-deep,#e5933a)]">Input: ${audioBuffer.numberOfChannels} ch</span>
          </div>
          <select id="channel-mode-sel" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm font-semibold text-[var(--ink)]">
            <option value="mono-to-stereo" ${defMode === 'mono-to-stereo' ? 'selected' : ''}>Mono → Dual-Channel Stereo</option>
            <option value="stereo-wide">Mono/Stereo → Spatial Wide Stereo (L+R Micro-Delay)</option>
            <option value="stereo-to-mono" ${defMode === 'stereo-to-mono' ? 'selected' : ''}>Stereo → Mono Balanced Mixdown</option>
            <option value="swap-lr">Swap Left ↔ Right Stereo Channels</option>
          </select>
        </div>
      `;
    } else {
      controlsHtml = `
        <div class="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-5 space-y-3">
          <div class="flex items-center justify-between">
            <p class="font-bold text-[var(--ink)]">Convert & Export WAV</p>
            <span class="text-xs font-mono text-[var(--muted)]">Source: ${audioBuffer.sampleRate} Hz</span>
          </div>
          <label class="flex items-center justify-between gap-3 text-xs font-semibold text-[var(--muted)]">
            <span>Target Sample Rate</span>
            <select id="conv-sr-sel" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)]">
              <option value="0" selected>Keep Original (${audioBuffer.sampleRate} Hz)</option>
              <option value="48000">48,000 Hz (Studio Video)</option>
              <option value="44100">44,100 Hz (CD Audio)</option>
              <option value="22050">22,050 Hz (Compact Voice)</option>
            </select>
          </label>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--rule)] pb-4">
          <div>
            <h3 class="font-bold text-[var(--ink)] text-base truncate max-w-md">${escapeHtml(file.name)}</h3>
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
      } else if (toolType === 'pitch') {
        const st = parseFloat(container.querySelector('#pitch-slider')?.value || 0);
        source.buffer = shiftPitchBuffer(ctx, audioBuffer, st);
      } else if (toolType === 'silence') {
        const tDb = parseFloat(container.querySelector('#silence-thresh-slider')?.value || -35);
        const minS = parseFloat(container.querySelector('#silence-dur-slider')?.value || 0.3);
        source.buffer = stripSilenceBuffer(ctx, audioBuffer, tDb, minS);
      } else if (toolType === 'channels') {
        const mode = container.querySelector('#channel-mode-sel')?.value || 'mono-to-stereo';
        source.buffer = convertChannelBuffer(ctx, audioBuffer, mode);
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
      let playDuration = source.buffer.duration;
      if (toolType === 'trim') {
        const trimStart = parseFloat(container.querySelector('#trim-start-slider')?.value || 0);
        const trimEnd = parseFloat(container.querySelector('#trim-end-slider')?.value || duration);
        offset = trimStart;
        playDuration = Math.max(0.1, trimEnd - trimStart);
      } else if (toolType === 'speed') {
        const spd = parseFloat(container.querySelector('#speed-slider')?.value || 1.0);
        playDuration = playDuration / Math.max(0.25, spd);
      }

      source.start(0, offset, toolType === 'speed' ? source.buffer.duration : playDuration);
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

    function shiftPitchBuffer(targetCtx, buf, semitones) {
      if (!semitones) return buf;
      const ratio = Math.pow(2, semitones / 12);
      const len = buf.length;
      const out = targetCtx.createBuffer(buf.numberOfChannels, len, buf.sampleRate);
      const grainSize = Math.min(2048, Math.max(512, Math.floor(buf.sampleRate * 0.04)));
      const hop = Math.floor(grainSize / 4);
      const win = new Float32Array(grainSize);
      for (let i = 0; i < grainSize; i++) win[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (grainSize - 1)));
      for (let ch = 0; ch < buf.numberOfChannels; ch++) {
        const src = buf.getChannelData(ch);
        const dst = out.getChannelData(ch);
        const accW = new Float32Array(len);
        for (let pos = 0; pos < len; pos += hop) {
          for (let j = 0; j < grainSize && pos + j < len; j++) {
            const readPos = pos + j * ratio;
            const ri = Math.floor(readPos);
            const frac = readPos - ri;
            const s0 = ri < len ? src[ri] : 0;
            const s1 = ri + 1 < len ? src[ri + 1] : s0;
            const w = win[j];
            dst[pos + j] += (s0 + (s1 - s0) * frac) * w;
            accW[pos + j] += w;
          }
        }
        for (let i = 0; i < len; i++) {
          if (accW[i] > 1e-4) dst[i] /= accW[i];
        }
      }
      return out;
    }

    function stripSilenceBuffer(targetCtx, buf, threshDb, minSilSec) {
      const threshLin = Math.pow(10, threshDb / 20);
      const winLen = Math.max(128, Math.floor(buf.sampleRate * 0.02));
      const minSilFrames = Math.max(1, Math.floor((minSilSec * buf.sampleRate) / winLen));
      const ch0 = buf.getChannelData(0);
      const numFrames = Math.ceil(buf.length / winLen);
      const isSilentFrame = new Uint8Array(numFrames);
      for (let f = 0; f < numFrames; f++) {
        const s = f * winLen;
        const e = Math.min(buf.length, s + winLen);
        let peak = 0;
        for (let i = s; i < e; i++) { const a = Math.abs(ch0[i]); if (a > peak) peak = a; }
        isSilentFrame[f] = peak < threshLin ? 1 : 0;
      }
      const keep = new Uint8Array(numFrames);
      keep.fill(1);
      let run = 0;
      for (let f = 0; f <= numFrames; f++) {
        if (f < numFrames && isSilentFrame[f]) {
          run++;
        } else {
          if (run >= minSilFrames) {
            for (let k = f - run; k < f; k++) keep[k] = 0;
          }
          run = 0;
        }
      }
      const keptRanges = [];
      let totalSamples = 0;
      for (let f = 0; f < numFrames; f++) {
        if (keep[f]) {
          const s = f * winLen;
          const e = Math.min(buf.length, s + winLen);
          keptRanges.push([s, e]);
          totalSamples += (e - s);
        }
      }
      if (totalSamples < 64) {
        totalSamples = Math.min(buf.length, buf.sampleRate);
        keptRanges.length = 0;
        keptRanges.push([0, totalSamples]);
      }
      const out = targetCtx.createBuffer(buf.numberOfChannels, totalSamples, buf.sampleRate);
      for (let ch = 0; ch < buf.numberOfChannels; ch++) {
        const src = buf.getChannelData(ch);
        const dst = out.getChannelData(ch);
        let wPos = 0;
        for (const [s, e] of keptRanges) {
          dst.set(src.subarray(s, e), wPos);
          wPos += (e - s);
        }
      }
      return out;
    }

    function convertChannelBuffer(targetCtx, buf, mode) {
      const targetChannels = mode === 'stereo-to-mono' ? 1 : 2;
      const out = targetCtx.createBuffer(targetChannels, buf.length, buf.sampleRate);
      const lIn = buf.getChannelData(0);
      const rIn = buf.numberOfChannels > 1 ? buf.getChannelData(1) : lIn;
      if (targetChannels === 1) {
        const dst = out.getChannelData(0);
        for (let i = 0; i < buf.length; i++) dst[i] = 0.5 * (lIn[i] + rIn[i]);
      } else if (mode === 'swap-lr') {
        out.getChannelData(0).set(rIn);
        out.getChannelData(1).set(lIn);
      } else if (mode === 'stereo-wide') {
        const delaySamples = Math.floor(buf.sampleRate * 0.012);
        const dL = out.getChannelData(0), dR = out.getChannelData(1);
        for (let i = 0; i < buf.length; i++) {
          dL[i] = lIn[i];
          dR[i] = i >= delaySamples ? rIn[i - delaySamples] : rIn[i];
        }
      } else {
        out.getChannelData(0).set(lIn);
        out.getChannelData(1).set(rIn);
      }
      return out;
    }

    const updateSilenceSummary = () => {
      const el = container.querySelector('#silence-preview-summary');
      if (!el || toolType !== 'silence') return;
      const tDb = parseFloat(container.querySelector('#silence-thresh-slider')?.value || -35);
      const minS = parseFloat(container.querySelector('#silence-dur-slider')?.value || 0.3);
      const stripped = stripSilenceBuffer(getAudioContext(), audioBuffer, tDb, minS);
      el.textContent = `Detected ${formatTime(stripped.duration)} active audio (trimmed ${(duration - stripped.duration).toFixed(2)}s silence)`;
    };
    if (toolType === 'silence') updateSilenceSummary();

    container.querySelectorAll('input[type="range"]').forEach((slider) => {
      slider.addEventListener('input', () => {
        const valSpan = container.querySelector(`#${slider.id.replace('-slider', '-val')}`);
        if (valSpan) {
          let suffix = 's';
          let prefix = '';
          if (slider.id.includes('volume')) suffix = '%';
          else if (slider.id.includes('speed')) suffix = 'x';
          else if (slider.id.includes('bass')) { suffix = ' dB'; prefix = '+'; }
          else if (slider.id.includes('pitch')) { suffix = ' st'; prefix = parseFloat(slider.value) > 0 ? '+' : ''; }
          else if (slider.id.includes('silence-thresh')) suffix = ' dB';
          valSpan.textContent = prefix + slider.value + suffix;
        }
        if (toolType === 'silence') updateSilenceSummary();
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

        let workBuffer = audioBuffer;
        if (toolType === 'pitch') {
          const st = parseFloat(container.querySelector('#pitch-slider')?.value || 0);
          workBuffer = shiftPitchBuffer(getAudioContext(), audioBuffer, st);
        } else if (toolType === 'silence') {
          const tDb = parseFloat(container.querySelector('#silence-thresh-slider')?.value || -35);
          const minS = parseFloat(container.querySelector('#silence-dur-slider')?.value || 0.3);
          workBuffer = stripSilenceBuffer(getAudioContext(), audioBuffer, tDb, minS);
          trimEnd = workBuffer.duration;
        } else if (toolType === 'channels') {
          const mode = container.querySelector('#channel-mode-sel')?.value || 'mono-to-stereo';
          workBuffer = convertChannelBuffer(getAudioContext(), audioBuffer, mode);
        }

        const spd = toolType === 'speed' ? Math.max(0.25, parseFloat(container.querySelector('#speed-slider')?.value || 1.0)) : 1.0;
        const targetSr = toolType === 'converter' ? (parseInt(container.querySelector('#conv-sr-sel')?.value || '0', 10) || workBuffer.sampleRate) : workBuffer.sampleRate;
        const outDuration = trimEnd - trimStart;
        const outLength = Math.max(1, Math.floor((outDuration / spd) * targetSr));

        const offlineCtx = new OfflineAudioContext(
          workBuffer.numberOfChannels,
          outLength,
          targetSr
        );

        const source = offlineCtx.createBufferSource();
        if (toolType === 'reverse') {
          const revBuf = offlineCtx.createBuffer(workBuffer.numberOfChannels, workBuffer.length, workBuffer.sampleRate);
          for (let ch = 0; ch < workBuffer.numberOfChannels; ch++) {
            const srcData = workBuffer.getChannelData(ch);
            const dstData = revBuf.getChannelData(ch);
            for (let i = 0; i < srcData.length; i++) {
              dstData[i] = srcData[srcData.length - 1 - i];
            }
          }
          source.buffer = revBuf;
        } else {
          source.buffer = workBuffer;
        }

        if (toolType === 'speed') {
          source.playbackRate.value = spd;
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
        setTimeout(() => URL.revokeObjectURL(url), 2000);

        downloadBtn.innerHTML = `<span>✓ Downloaded!</span>`;
        setTimeout(() => {
          downloadBtn.disabled = false;
          downloadBtn.innerHTML = orig;
        }, 2000);
      } catch (err) {
        console.error('Export error:', err);
        downloadBtn.disabled = false;
        downloadBtn.innerHTML = `<span>❌ Export error — retry</span>`;
        setTimeout(() => { downloadBtn.innerHTML = orig; }, 2500);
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
        <p id="rec-status-msg" class="text-xs text-[var(--muted)]">Microphone ready — press Start Recording.</p>
        <div class="flex flex-wrap justify-center gap-3">
          <button id="rec-btn" type="button" class="rounded-xl bg-red-600 px-6 py-3 font-bold text-white shadow hover:bg-red-700 transition">
            ● Start Recording
          </button>
          <button id="rec-stop-btn" type="button" class="hidden rounded-xl bg-gray-800 px-6 py-3 font-bold text-white shadow hover:bg-gray-700 transition">
            ■ Stop Recording
          </button>
          <button id="rec-tone-btn" type="button" class="rounded-xl border border-[var(--rule)] bg-[var(--card)] px-4 py-3 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]">
            Generate Test Clip (WAV)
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
        const statusMsg = container.querySelector('#rec-status-msg');
        if (statusMsg) statusMsg.textContent = 'Microphone unavailable (' + (err && err.message ? err.message : 'permission denied') + '). Generated local test clip instead.';
        const ctx = getAudioContext();
        const buf = ctx.createBuffer(1, 22050, 22050);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < ch.length; i++) ch[i] = Math.sin(2 * Math.PI * 440 * (i / 22050)) * 0.3;
        const wav = bufferToWav(buf);
        const url = URL.createObjectURL(wav);
        audioPreview.src = url;
        downloadLink.href = url;
        downloadLink.download = `voice-recording-${Date.now()}.wav`;
        outputEl.classList.remove('hidden');
      }
    });

    const toneBtn = container.querySelector('#rec-tone-btn');
    if (toneBtn) {
      toneBtn.addEventListener('click', () => {
        const ctx = getAudioContext();
        const buf = ctx.createBuffer(1, 44100, 44100);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < ch.length; i++) ch[i] = Math.sin(2 * Math.PI * 440 * (i / 44100)) * 0.35 * Math.exp(-(i / 44100) * 1.5);
        const wav = bufferToWav(buf);
        const url = URL.createObjectURL(wav);
        audioPreview.src = url;
        downloadLink.href = url;
        downloadLink.download = `voice-test-${Date.now()}.wav`;
        timerEl.textContent = '00:01.0';
        outputEl.classList.remove('hidden');
      });
    }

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
