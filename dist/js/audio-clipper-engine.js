/* Hivly Audio Clipper — 100% Client-Side Zoomable Audiogram, Endless Loop & Video/MP4 SFX Extractor */
(function () {
  'use strict';

  const MAX_ZOOM = 128;
  const HANDLE_GRAB_PX = 12;
  const ZERO_CROSS_WINDOW_MS = 3;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtTime(sec, decimals = 3) {
    const s = Math.max(0, Number.isFinite(sec) ? sec : 0);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s - h * 3600 - m * 60;
    const secStr = r.toFixed(decimals).padStart(decimals > 0 ? decimals + 3 : 2, '0');
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${secStr}`;
    return `${String(m).padStart(2, '0')}:${secStr}`;
  }

  function fmtSlugTime(sec) {
    const totalMs = Math.max(0, Math.round((Number.isFinite(sec) ? sec : 0) * 1000));
    const totalSec = Math.floor(totalMs / 1000);
    const m = Math.floor(totalSec / 60);
    const rem = totalSec % 60;
    const ms = totalMs % 1000;
    return `${String(m).padStart(2, '0')}m${String(rem).padStart(2, '0')}s${ms > 0 ? String(ms).padStart(3, '0') : ''}`;
  }

  function fmtBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function parseTimestamp(raw) {
    const str = String(raw || '').trim();
    if (!str) return NaN;
    if (str.includes(':')) {
      const parts = str.split(':').map((p) => Number(p.trim()));
      if (parts.some((n) => !Number.isFinite(n) || n < 0)) return NaN;
      if (parts.length === 2) return parts[0] * 60 + parts[1];
      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
      return NaN;
    }
    const n = Number(str.replace(/s$/i, ''));
    return Number.isFinite(n) && n >= 0 ? n : NaN;
  }

  function sanitizeFilename(name) {
    const cleaned = String(name || 'clip')
      .replace(/[\\/:*?"<>|]+/g, '-')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    return cleaned || 'clip';
  }

  function baseNameWithoutExt(filename) {
    return String(filename || 'audio').replace(/\.[^/.]+$/, '') || 'audio';
  }

  function isSupportedFile(file) {
    if (!file) return false;
    if (file.type && (file.type.startsWith('audio/') || file.type.startsWith('video/'))) return true;
    return /\.(mp3|wav|wave|ogg|oga|m4a|aac|flac|opus|webm|mp4|m4v|mov|mkv|avi|3gp|wma|aiff|aif)$/i.test(file.name || '');
  }

  function isVideoFile(file) {
    if (!file) return false;
    if (file.type && file.type.startsWith('video/')) return true;
    return /\.(mp4|m4v|mov|webm|mkv|avi|3gp)$/i.test(file.name || '');
  }

  function loadJsZip() {
    if (window.JSZip) return Promise.resolve(window.JSZip);
    return new Promise((resolve, reject) => {
      const existing = document.querySelector('script[src*="/js/jszip.min.js"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(window.JSZip), { once: true });
        existing.addEventListener('error', () => reject(new Error('Could not load ZIP helper')), { once: true });
        return;
      }
      const s = document.createElement('script');
      s.src = '/js/jszip.min.js';
      s.onload = () => (window.JSZip ? resolve(window.JSZip) : reject(new Error('ZIP helper unavailable')));
      s.onerror = () => reject(new Error('Could not load ZIP helper'));
      document.head.appendChild(s);
    });
  }

  function loadLameJs() {
    if (window.lamejs && window.lamejs.Mp3Encoder) return Promise.resolve(window.lamejs);
    return new Promise((resolve, reject) => {
      const existing = document.querySelector('script[src*="/js/vendor/lame.min.js"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(window.lamejs), { once: true });
        existing.addEventListener('error', () => reject(new Error('Could not load MP3 encoder')), { once: true });
        return;
      }
      const s = document.createElement('script');
      s.src = '/js/vendor/lame.min.js';
      s.onload = () => (window.lamejs && window.lamejs.Mp3Encoder ? resolve(window.lamejs) : reject(new Error('MP3 encoder unavailable')));
      s.onerror = () => reject(new Error('Could not load MP3 encoder'));
      document.head.appendChild(s);
    });
  }

  const MP3_SUPPORTED_RATES = new Set([8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000]);

  function floatToInt16(floatArr) {
    const out = new Int16Array(floatArr.length);
    for (let i = 0; i < floatArr.length; i++) {
      const s = clamp(floatArr[i], -1, 1);
      out[i] = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
    }
    return out;
  }

  async function encodeMp3(audioBuffer, kbps = 192, onProgress = null) {
    const lamejs = await loadLameJs();
    const numCh = Math.min(2, audioBuffer.numberOfChannels);
    const sr = audioBuffer.sampleRate;
    const encoder = new lamejs.Mp3Encoder(numCh, sr, kbps);
    const left = floatToInt16(audioBuffer.getChannelData(0));
    const right = numCh > 1 ? floatToInt16(audioBuffer.getChannelData(1)) : null;
    const frameSize = 1152;
    const chunks = [];
    let step = 0;

    for (let i = 0; i < left.length; i += frameSize) {
      const lChunk = left.subarray(i, i + frameSize);
      const mp3buf = right
        ? encoder.encodeBuffer(lChunk, right.subarray(i, i + frameSize))
        : encoder.encodeBuffer(lChunk);
      if (mp3buf && mp3buf.length > 0) chunks.push(mp3buf);
      step++;
      if (step % 28 === 0) {
        if (onProgress) onProgress(Math.min(99, Math.round((i / left.length) * 100)));
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    const end = encoder.flush();
    if (end && end.length > 0) chunks.push(end);
    if (onProgress) onProgress(100);
    return new Blob(chunks, { type: 'audio/mpeg' });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2500);
  }

  function encodeWav(audioBuffer, bitDepth = 16) {
    const numCh = audioBuffer.numberOfChannels;
    const sr = audioBuffer.sampleRate;
    const frames = audioBuffer.length;
    const bytesPerSample = bitDepth === 24 ? 3 : 2;
    const blockAlign = numCh * bytesPerSample;
    const dataSize = frames * blockAlign;
    const buf = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buf);

    const writeStr = (off, s) => {
      for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numCh, true);
    view.setUint32(24, sr, true);
    view.setUint32(28, sr * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitDepth, true);
    writeStr(36, 'data');
    view.setUint32(40, dataSize, true);

    const channels = [];
    for (let c = 0; c < numCh; c++) channels.push(audioBuffer.getChannelData(c));

    let pos = 44;
    if (bitDepth === 24) {
      for (let i = 0; i < frames; i++) {
        for (let c = 0; c < numCh; c++) {
          const s = clamp(channels[c][i], -1, 1);
          const v = s < 0 ? Math.round(s * 0x800000) : Math.round(s * 0x7fffff);
          view.setUint8(pos, v & 0xff);
          view.setUint8(pos + 1, (v >> 8) & 0xff);
          view.setUint8(pos + 2, (v >> 16) & 0xff);
          pos += 3;
        }
      }
    } else {
      for (let i = 0; i < frames; i++) {
        for (let c = 0; c < numCh; c++) {
          const s = clamp(channels[c][i], -1, 1);
          const v = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
          view.setInt16(pos, v, true);
          pos += 2;
        }
      }
    }
    return new Blob([buf], { type: 'audio/wav' });
  }

  function findZeroCrossing(buffer, timeSec, windowMs = ZERO_CROSS_WINDOW_MS) {
    if (!buffer) return timeSec;
    const sr = buffer.sampleRate;
    const ch = buffer.getChannelData(0);
    const center = clamp(Math.round(timeSec * sr), 0, ch.length - 1);
    const radius = Math.max(8, Math.round((windowMs / 1000) * sr));
    const lo = Math.max(1, center - radius);
    const hi = Math.min(ch.length - 1, center + radius);

    let bestIdx = center;
    let bestDist = Infinity;
    for (let i = lo; i <= hi; i++) {
      const prev = ch[i - 1];
      const curr = ch[i];
      if ((prev <= 0 && curr >= 0) || (prev >= 0 && curr <= 0)) {
        const d = Math.abs(i - center);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
    }
    return bestDist === Infinity ? timeSec : bestIdx / sr;
  }

  function pickTickStep(visibleSec, widthPx) {
    const targetTicks = Math.max(4, Math.floor(widthPx / 92));
    const raw = visibleSec / targetTicks;
    const candidates = [
      0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.25, 0.5,
      1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1800, 3600
    ];
    for (const c of candidates) {
      if (c >= raw) return c;
    }
    return 3600;
  }

  function getThemeColors() {
    const dark = document.documentElement.classList.contains('dark');
    if (dark) {
      return {
        bg: '#0c0b0e',
        miniBg: '#121015',
        rulerBg: '#141218',
        grid: 'rgba(255,255,255,0.06)',
        midLine: 'rgba(255,255,255,0.12)',
        rulerText: '#a8a29e',
        rulerTick: 'rgba(255,255,255,0.22)',
        wavePeak: '#57534e',
        waveRms: '#78716c',
        waveSelPeak: '#d97706',
        waveSelRms: '#fbbf24',
        dimOverlay: 'rgba(0,0,0,0.48)',
        selFill: 'rgba(251,191,36,0.11)',
        selStroke: '#fbbf24',
        handleText: '#14100a',
        playhead: '#ffffff',
        playheadGlow: 'rgba(251,191,36,0.55)',
        fadeCurve: 'rgba(254,243,199,0.75)',
        viewBoxFill: 'rgba(251,191,36,0.08)',
        viewBoxStroke: 'rgba(255,255,255,0.75)',
        savedClip: 'rgba(56,189,248,0.28)',
        savedClipStroke: 'rgba(56,189,248,0.8)',
      };
    }
    return {
      bg: '#f7f5f0',
      miniBg: '#efeae0',
      rulerBg: '#ece7dc',
      grid: 'rgba(28,25,23,0.07)',
      midLine: 'rgba(28,25,23,0.16)',
      rulerText: '#57534e',
      rulerTick: 'rgba(28,25,23,0.28)',
      wavePeak: '#a8a29e',
      waveRms: '#78716c',
      waveSelPeak: '#b45309',
      waveSelRms: '#f59e0b',
      dimOverlay: 'rgba(28,25,23,0.12)',
      selFill: 'rgba(245,158,11,0.13)',
      selStroke: '#b45309',
      handleText: '#ffffff',
      playhead: '#1c1917',
      playheadGlow: 'rgba(180,83,9,0.4)',
      fadeCurve: 'rgba(120,53,15,0.75)',
      viewBoxFill: 'rgba(180,83,9,0.08)',
      viewBoxStroke: 'rgba(28,25,23,0.72)',
      savedClip: 'rgba(2,132,199,0.2)',
      savedClipStroke: 'rgba(2,132,199,0.85)',
    };
  }

  class AudioClipperStudio {
    constructor(root) {
      this.root = root;
      this.audioCtx = null;
      this.buffer = null;
      this.file = null;
      this.fileName = '';
      this.baseName = 'audio-clip';
      this.isVideo = false;
      this.videoUrl = null;
      this.showVideo = true;
      this.isDemo = false;

      // View & Zoom state
      this.zoom = 1;
      this.viewStart = 0; // seconds at left edge of viewport
      this.followPlayhead = true;
      this.splitStereo = false;

      // Selection state
      this.selStart = 0;
      this.selEnd = 0;
      this.snapZero = true;

      // Playback state
      this.playing = false;
      this.loopEndless = true;
      this.playSelectionOnly = true;
      this.playbackRate = 1;
      this.volume = 1;
      this.muted = false;
      this.playhead = 0;
      this.loopCount = 0;
      this.playStartCtxTime = 0;
      this.playAnchorSec = 0;
      this.activeSource = null;
      this.gainNode = null;
      this.lastLoopIndex = 0;
      this.loopBaseCount = 0;

      // Export & polish state
      this.fadeInMs = 10;
      this.fadeOutMs = 15;
      this.gainDb = 0;
      this.normalize = false;
      this.bitDepth = 16;
      this.exportFormat = 'wav16';
      this.mp3Bitrate = 192;
      this.targetChannels = 'original';
      this.targetSampleRate = 0;
      this.repeatExport = 1;

      // Saved clips
      this.savedClips = [];

      // Interaction state
      this.drag = null; // { mode: 'start'|'end'|'new'|'move'|'seek'|'mini-pan', ... }
      this.hoverMode = 'crosshair';
      this.miniPeaks = null;
      this.rafId = null;
      this.resizeObserver = null;
      this.themeObserver = null;

      this.buildDOM();
      this.bindEvents();
      this.startRenderLoop();
    }

    getAudioContext() {
      if (!this.audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.audioCtx = new AC({ latencyHint: 'interactive' });
        this.gainNode = this.audioCtx.createGain();
        this.gainNode.gain.value = this.muted ? 0 : this.volume;
        this.gainNode.connect(this.audioCtx.destination);
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => null);
      }
      return this.audioCtx;
    }

    get duration() {
      return this.buffer ? this.buffer.duration : 0;
    }

    get visibleDuration() {
      if (!this.buffer) return 1;
      return Math.max(0.02, this.duration / Math.max(1, this.zoom));
    }

    clampViewStart(vs) {
      const maxStart = Math.max(0, this.duration - this.visibleDuration);
      return clamp(vs, 0, maxStart);
    }

    buildDOM() {
      this.root.innerHTML = `
        <div id="ac-shell" class="ac-shell">
          <!-- Upload / Drop Screen -->
          <div id="ac-drop-view" class="ac-drop-card" tabindex="0" role="region" aria-label="Upload audio or video">
            <input id="ac-file-input" type="file" accept="audio/*,video/*,.mp4,.mov,.webm,.mkv,.m4a,.mp3,.wav,.ogg,.flac,.aac" class="sr-only" />
            <div class="ac-drop-inner">
              <div class="ac-drop-icon" aria-hidden="true">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M2 10v3"/><path d="M6 6v11"/><path d="M10 3v18"/><path d="M14 8v7"/><path d="M18 5v13"/><path d="M22 10v3"/>
                </svg>
              </div>
              <h2 class="ac-drop-title">Drop an audio or video file to clip</h2>
              <p class="ac-drop-sub">Pull out sound effects, dialogues, or music moments from <strong>MP4, MOV, WebM, MP3, WAV, M4A, OGG</strong> or <strong>FLAC</strong>. Zoom deep into the waveform, set exact start &amp; end points, and loop endlessly before saving.</p>
              <div class="ac-drop-actions">
                <button id="ac-browse-btn" type="button" class="ac-btn ac-btn-primary ac-btn-lg">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/></svg>
                  Choose Audio / Video File
                </button>
                <button id="ac-demo-btn" type="button" class="ac-btn ac-btn-ghost ac-btn-lg">
                  Try Demo Soundboard
                </button>
              </div>
              <div class="ac-drop-pills">
                <span>Zoom up to 128×</span>
                <span>Endless seamless loop</span>
                <span>Frame-synced video preview</span>
                <span>Lossless WAV &amp; multi-clip ZIP</span>
              </div>
              <div id="ac-drop-error" class="ac-alert ac-alert-err" hidden></div>
            </div>
          </div>

          <!-- Loading Overlay -->
          <div id="ac-loading-view" class="ac-loading-card" hidden>
            <div class="ac-spinner" aria-hidden="true"></div>
            <p id="ac-loading-title" class="ac-loading-title">Reading audio track…</p>
            <p id="ac-loading-sub" class="ac-loading-sub"></p>
          </div>

          <!-- Studio Workspace -->
          <div id="ac-studio-view" class="ac-studio" hidden>
            <!-- Top File Header -->
            <div class="ac-topbar">
              <div class="ac-file-meta">
                <span id="ac-type-badge" class="ac-badge">AUDIO</span>
                <span id="ac-file-name" class="ac-file-name" title="">track.mp3</span>
                <span id="ac-file-specs" class="ac-file-specs">00:00.000 · 48000 Hz · Stereo</span>
              </div>
              <div class="ac-topbar-actions">
                <button id="ac-video-toggle" type="button" class="ac-btn ac-btn-sm" hidden>Hide Video</button>
                <button id="ac-replace-btn" type="button" class="ac-btn ac-btn-sm">Replace File</button>
              </div>
            </div>

            <!-- Inline Error / Status Banner -->
            <div id="ac-banner" class="ac-alert" hidden></div>

            <!-- Collapsible Synced Video Preview (only for video files) -->
            <div id="ac-video-panel" class="ac-video-panel" hidden>
              <div class="ac-video-stage">
                <video id="ac-video" muted playsinline disableRemotePlayback preload="metadata"></video>
              </div>
              <div class="ac-video-meta">
                <span class="ac-video-dot" aria-hidden="true"></span>
                <span>Synced muted video preview — scrub the waveform below to find the exact moment of your sound effect.</span>
                <button id="ac-video-frame-btn" type="button" class="ac-btn ac-btn-xs">Jump to Start</button>
              </div>
            </div>

            <!-- Waveform Card -->
            <div class="ac-wave-card">
              <!-- Zoom & View Bar -->
              <div class="ac-wave-toolbar">
                <div class="ac-group">
                  <span class="ac-label-inline">Zoom</span>
                  <button id="ac-zoom-out" type="button" class="ac-btn ac-btn-xs" title="Zoom out (-)" aria-label="Zoom out">−</button>
                  <input id="ac-zoom-slider" type="range" min="0" max="100" step="0.5" value="0" class="ac-zoom-slider" aria-label="Waveform zoom level" />
                  <button id="ac-zoom-in" type="button" class="ac-btn ac-btn-xs" title="Zoom in (+)" aria-label="Zoom in">+</button>
                  <span id="ac-zoom-readout" class="ac-mono ac-zoom-readout">1.0×</span>
                  <button id="ac-zoom-fit" type="button" class="ac-btn ac-btn-xs" title="Fit entire track (F)">Fit</button>
                  <button id="ac-zoom-sel" type="button" class="ac-btn ac-btn-xs" title="Zoom to selection (Z)">Zoom Clip</button>
                </div>
                <div class="ac-group">
                  <label class="ac-check-pill" title="Snap clip start and end to nearest quiet crossing to avoid pops">
                    <input id="ac-snap-zero" type="checkbox" checked />
                    <span>Zero-cross snap</span>
                  </label>
                  <label class="ac-check-pill" title="Keep playhead in view when zoomed in">
                    <input id="ac-follow" type="checkbox" checked />
                    <span>Follow</span>
                  </label>
                  <button id="ac-stereo-btn" type="button" class="ac-btn ac-btn-xs" hidden>Split L/R</button>
                </div>
              </div>

              <!-- Minimap Overview -->
              <div class="ac-minimap-wrap" title="Click or drag to pan the zoomed view">
                <canvas id="ac-minimap" class="ac-minimap-canvas"></canvas>
              </div>

              <!-- Time Ruler + Main Zoomable Audiogram -->
              <div class="ac-ruler-wrap">
                <canvas id="ac-ruler" class="ac-ruler-canvas"></canvas>
              </div>
              <div id="ac-wave-wrap" class="ac-wave-wrap" title="Drag IN/OUT handles, drag to select a range, Ctrl+Wheel to zoom, Shift+Wheel to pan">
                <canvas id="ac-wave" class="ac-wave-canvas"></canvas>
              </div>

              <!-- Scrollbar Track -->
              <div class="ac-pan-row">
                <input id="ac-pan-slider" type="range" min="0" max="1000" value="0" class="ac-pan-slider" aria-label="Pan waveform horizontally" />
                <span class="ac-hint-line">Tip: Ctrl/Cmd + Scroll to zoom at cursor · Drag edges to trim · Drag empty area to re-select</span>
              </div>
            </div>

            <!-- Transport & Endless Loop Deck -->
            <div class="ac-transport">
              <div class="ac-group">
                <button id="ac-play-btn" type="button" class="ac-btn ac-btn-primary ac-btn-play" title="Play or pause (Space)">
                  <span id="ac-play-icon" aria-hidden="true">▶</span>
                  <span id="ac-play-text">Play Clip</span>
                </button>
                <button id="ac-stop-btn" type="button" class="ac-btn" title="Stop and jump to start">■ Stop</button>
                <button id="ac-loop-btn" type="button" class="ac-btn ac-btn-loop is-active" aria-pressed="true" title="Loop selected clip endlessly (L)">
                  <span aria-hidden="true">∞</span>
                  <span>Loop Endless</span>
                  <span id="ac-loop-count" class="ac-loop-badge" hidden>0</span>
                </button>
                <select id="ac-play-mode" class="ac-select" aria-label="Playback scope">
                  <option value="selection" selected>Selection Only</option>
                  <option value="full">Full Track</option>
                </select>
              </div>
              <div class="ac-group ac-transport-right">
                <div class="ac-readout-clock">
                  <span id="ac-clock-cur" class="ac-mono">00:00.000</span>
                  <span class="ac-clock-sep">/</span>
                  <span id="ac-clock-dur" class="ac-mono ac-dim">00:00.000</span>
                </div>
                <select id="ac-speed" class="ac-select" aria-label="Playback speed" title="Playback speed">
                  <option value="0.25">0.25×</option>
                  <option value="0.5">0.5×</option>
                  <option value="0.75">0.75×</option>
                  <option value="1" selected>1.0×</option>
                  <option value="1.25">1.25×</option>
                  <option value="1.5">1.5×</option>
                  <option value="2">2.0×</option>
                </select>
                <div class="ac-vol-wrap">
                  <button id="ac-mute-btn" type="button" class="ac-btn ac-btn-xs" title="Mute preview" aria-label="Mute preview">🔊</button>
                  <input id="ac-vol-slider" type="range" min="0" max="150" value="100" class="ac-vol-slider" aria-label="Preview volume" />
                </div>
              </div>
            </div>

            <!-- Selection Controls Grid -->
            <div class="ac-grid-2">
              <!-- Start / End Precision -->
              <section class="ac-panel" aria-label="Clip range">
                <div class="ac-panel-head">
                  <h3>Start &amp; End Points</h3>
                  <span id="ac-sel-dur-badge" class="ac-pill-accent ac-mono">Clip: 00:00.000</span>
                </div>
                <div class="ac-bound-grid">
                  <div class="ac-bound-box">
                    <div class="ac-bound-head">
                      <label for="ac-start-input">Start (In)</label>
                      <button id="ac-set-in" type="button" class="ac-link-btn" title="Set Start to current playhead (I)">Use Playhead (I)</button>
                    </div>
                    <input id="ac-start-input" type="text" value="00:00.000" class="ac-input ac-mono" inputmode="text" spellcheck="false" />
                    <div class="ac-nudge-row">
                      <button type="button" data-nudge="start:-0.1" class="ac-btn ac-btn-xs">-100ms</button>
                      <button type="button" data-nudge="start:-0.01" class="ac-btn ac-btn-xs">-10ms</button>
                      <button type="button" data-nudge="start:0.01" class="ac-btn ac-btn-xs">+10ms</button>
                      <button type="button" data-nudge="start:0.1" class="ac-btn ac-btn-xs">+100ms</button>
                    </div>
                  </div>
                  <div class="ac-bound-box">
                    <div class="ac-bound-head">
                      <label for="ac-end-input">End (Out)</label>
                      <button id="ac-set-out" type="button" class="ac-link-btn" title="Set End to current playhead (O)">Use Playhead (O)</button>
                    </div>
                    <input id="ac-end-input" type="text" value="00:00.000" class="ac-input ac-mono" inputmode="text" spellcheck="false" />
                    <div class="ac-nudge-row">
                      <button type="button" data-nudge="end:-0.1" class="ac-btn ac-btn-xs">-100ms</button>
                      <button type="button" data-nudge="end:-0.01" class="ac-btn ac-btn-xs">-10ms</button>
                      <button type="button" data-nudge="end:0.01" class="ac-btn ac-btn-xs">+10ms</button>
                      <button type="button" data-nudge="end:0.1" class="ac-btn ac-btn-xs">+100ms</button>
                    </div>
                  </div>
                </div>
                <div class="ac-panel-foot">
                  <button id="ac-select-all" type="button" class="ac-btn ac-btn-sm">Select Full Track</button>
                  <button id="ac-save-clip" type="button" class="ac-btn ac-btn-sm">+ Save Clip to List</button>
                </div>
              </section>

              <!-- Export & Audio Polish -->
              <section class="ac-panel" aria-label="Export settings">
                <div class="ac-panel-head">
                  <h3>Polish &amp; Export Clip</h3>
                  <span id="ac-est-size" class="ac-mono ac-dim">~0 KB</span>
                </div>
                <div class="ac-form-grid">
                  <label class="ac-field ac-field-span">
                    <span>Clip Name</span>
                    <input id="ac-clip-name" type="text" class="ac-input" placeholder="sfx-clip" />
                  </label>
                  <label class="ac-field">
                    <span>Fade In (ms)</span>
                    <input id="ac-fade-in" type="number" min="0" max="5000" step="5" value="10" class="ac-input ac-mono" />
                  </label>
                  <label class="ac-field">
                    <span>Fade Out (ms)</span>
                    <input id="ac-fade-out" type="number" min="0" max="5000" step="5" value="15" class="ac-input ac-mono" />
                  </label>
                  <label class="ac-field">
                    <span>Gain (<span id="ac-gain-lbl" class="ac-mono">0.0 dB</span>)</span>
                    <input id="ac-gain" type="range" min="-18" max="18" step="0.5" value="0" class="ac-range" />
                  </label>
                  <label class="ac-field ac-check-field">
                    <input id="ac-normalize" type="checkbox" />
                    <span>Normalize peak (-1 dB)</span>
                  </label>
                  <label class="ac-field">
                    <span>Export Format</span>
                    <select id="ac-format" class="ac-select ac-w-full">
                      <option value="wav16" selected>WAV — 16-bit PCM (Lossless)</option>
                      <option value="wav24">WAV — 24-bit PCM (Studio)</option>
                      <option value="mp3-128">MP3 — 128 kbps (Compact)</option>
                      <option value="mp3-192">MP3 — 192 kbps (Balanced)</option>
                      <option value="mp3-256">MP3 — 256 kbps (High Quality)</option>
                      <option value="mp3-320">MP3 — 320 kbps (Max Quality)</option>
                    </select>
                  </label>
                  <label class="ac-field">
                    <span>Channels</span>
                    <select id="ac-channels" class="ac-select ac-w-full">
                      <option value="original" selected>Keep Original</option>
                      <option value="stereo">Stereo (2 ch)</option>
                      <option value="mono">Mono (1 ch)</option>
                    </select>
                  </label>
                  <label class="ac-field">
                    <span>Sample Rate</span>
                    <select id="ac-samplerate" class="ac-select ac-w-full">
                      <option value="0" selected>Keep Original</option>
                      <option value="48000">48,000 Hz (Video)</option>
                      <option value="44100">44,100 Hz (Music)</option>
                      <option value="22050">22,050 Hz (Small SFX)</option>
                    </select>
                  </label>
                  <label class="ac-field">
                    <span>Loop Repeats</span>
                    <select id="ac-repeat" class="ac-select ac-w-full">
                      <option value="1" selected>1× (Single clip)</option>
                      <option value="2">2× (Looped twice)</option>
                      <option value="4">4× (Looped 4 times)</option>
                      <option value="8">8× (Looped 8 times)</option>
                    </select>
                  </label>
                </div>
                <div class="ac-export-row">
                  <button id="ac-export-btn" type="button" class="ac-btn ac-btn-primary ac-btn-lg ac-w-full">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
                    <span id="ac-export-text">Download Clip (WAV)</span>
                  </button>
                </div>
              </section>
            </div>

            <!-- Saved Multi-Clip Extractor Tray -->
            <section class="ac-panel ac-clips-panel" aria-label="Saved clips">
              <div class="ac-panel-head">
                <div class="ac-group">
                  <h3>Saved Clips</h3>
                  <span id="ac-clips-count" class="ac-dim ac-mono">0</span>
                </div>
                <button id="ac-zip-btn" type="button" class="ac-btn ac-btn-sm" disabled>Download All (ZIP)</button>
              </div>
              <div id="ac-clips-list" class="ac-clips-list">
                <p class="ac-empty-clips">Mark a sound effect or moment above and click <strong>+ Save Clip to List</strong> to collect multiple clips from one video and export them together.</p>
              </div>
            </section>

            <!-- Shortcut Strip -->
            <div class="ac-shortcuts">
              <span><kbd>Space</kbd> Play / Pause</span>
              <span><kbd>L</kbd> Endless Loop</span>
              <span><kbd>I</kbd> / <kbd>O</kbd> Set Start / End</span>
              <span><kbd>Z</kbd> Zoom Clip</span>
              <span><kbd>F</kbd> Fit Track</span>
              <span><kbd>←</kbd> / <kbd>→</kbd> Nudge Playhead</span>
            </div>
          </div>
        </div>
      `;

      const q = (sel) => this.root.querySelector(sel);
      this.el = {
        shell: q('#ac-shell'),
        dropView: q('#ac-drop-view'),
        dropErr: q('#ac-drop-error'),
        fileInput: q('#ac-file-input'),
        browseBtn: q('#ac-browse-btn'),
        demoBtn: q('#ac-demo-btn'),
        loadingView: q('#ac-loading-view'),
        loadingTitle: q('#ac-loading-title'),
        loadingSub: q('#ac-loading-sub'),
        studioView: q('#ac-studio-view'),
        typeBadge: q('#ac-type-badge'),
        fileName: q('#ac-file-name'),
        fileSpecs: q('#ac-file-specs'),
        videoToggle: q('#ac-video-toggle'),
        replaceBtn: q('#ac-replace-btn'),
        banner: q('#ac-banner'),
        videoPanel: q('#ac-video-panel'),
        video: q('#ac-video'),
        videoFrameBtn: q('#ac-video-frame-btn'),
        zoomOut: q('#ac-zoom-out'),
        zoomSlider: q('#ac-zoom-slider'),
        zoomIn: q('#ac-zoom-in'),
        zoomReadout: q('#ac-zoom-readout'),
        zoomFit: q('#ac-zoom-fit'),
        zoomSel: q('#ac-zoom-sel'),
        snapZero: q('#ac-snap-zero'),
        follow: q('#ac-follow'),
        stereoBtn: q('#ac-stereo-btn'),
        minimap: q('#ac-minimap'),
        ruler: q('#ac-ruler'),
        waveWrap: q('#ac-wave-wrap'),
        wave: q('#ac-wave'),
        panSlider: q('#ac-pan-slider'),
        playBtn: q('#ac-play-btn'),
        playIcon: q('#ac-play-icon'),
        playText: q('#ac-play-text'),
        stopBtn: q('#ac-stop-btn'),
        loopBtn: q('#ac-loop-btn'),
        loopCount: q('#ac-loop-count'),
        playMode: q('#ac-play-mode'),
        clockCur: q('#ac-clock-cur'),
        clockDur: q('#ac-clock-dur'),
        speed: q('#ac-speed'),
        muteBtn: q('#ac-mute-btn'),
        volSlider: q('#ac-vol-slider'),
        selDurBadge: q('#ac-sel-dur-badge'),
        startInput: q('#ac-start-input'),
        endInput: q('#ac-end-input'),
        setInBtn: q('#ac-set-in'),
        setOutBtn: q('#ac-set-out'),
        selectAllBtn: q('#ac-select-all'),
        saveClipBtn: q('#ac-save-clip'),
        clipNameInput: q('#ac-clip-name'),
        fadeInInput: q('#ac-fade-in'),
        fadeOutInput: q('#ac-fade-out'),
        gainInput: q('#ac-gain'),
        gainLbl: q('#ac-gain-lbl'),
        normalizeCheck: q('#ac-normalize'),
        formatSel: q('#ac-format'),
        channelsSel: q('#ac-channels'),
        sampleRateSel: q('#ac-samplerate'),
        repeatSel: q('#ac-repeat'),
        estSize: q('#ac-est-size'),
        exportBtn: q('#ac-export-btn'),
        exportText: q('#ac-export-text'),
        clipsCount: q('#ac-clips-count'),
        clipsList: q('#ac-clips-list'),
        zipBtn: q('#ac-zip-btn'),
      };
    }

    showBanner(msg, kind = 'info') {
      const b = this.el.banner;
      if (!b) return;
      if (!msg) {
        b.hidden = true;
        b.textContent = '';
        return;
      }
      b.hidden = false;
      b.className = `ac-alert ${kind === 'err' ? 'ac-alert-err' : kind === 'ok' ? 'ac-alert-ok' : 'ac-alert-info'}`;
      b.textContent = msg;
    }

    setDropError(msg) {
      if (!this.el.dropErr) return;
      if (!msg) {
        this.el.dropErr.hidden = true;
        this.el.dropErr.textContent = '';
        return;
      }
      this.el.dropErr.hidden = false;
      this.el.dropErr.textContent = msg;
    }

    bindEvents() {
      const { el } = this;

      el.browseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        el.fileInput.value = '';
        el.fileInput.click();
      });
      el.replaceBtn.addEventListener('click', () => {
        el.fileInput.value = '';
        el.fileInput.click();
      });
      el.fileInput.addEventListener('change', () => {
        const f = el.fileInput.files && el.fileInput.files[0];
        if (f) this.loadFile(f);
      });
      el.demoBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.loadDemoTrack();
      });

      // Drag and drop on entire shell (both drop view & studio)
      let dragDepth = 0;
      el.shell.addEventListener('dragenter', (e) => {
        if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
        e.preventDefault();
        dragDepth++;
        el.shell.classList.add('is-dragover');
      });
      el.shell.addEventListener('dragover', (e) => {
        if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
        e.preventDefault();
      });
      el.shell.addEventListener('dragleave', () => {
        dragDepth = Math.max(0, dragDepth - 1);
        if (dragDepth === 0) el.shell.classList.remove('is-dragover');
      });
      el.shell.addEventListener('drop', (e) => {
        e.preventDefault();
        dragDepth = 0;
        el.shell.classList.remove('is-dragover');
        const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (f) this.loadFile(f);
      });

      el.dropView.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        el.fileInput.value = '';
        el.fileInput.click();
      });

      // Video controls
      el.videoToggle.addEventListener('click', () => {
        this.showVideo = !this.showVideo;
        el.videoPanel.hidden = !this.showVideo;
        el.videoToggle.textContent = this.showVideo ? 'Hide Video' : 'Show Video';
        if (this.showVideo) this.syncVideo(true);
      });
      el.videoFrameBtn.addEventListener('click', () => this.seek(this.selStart));

      // Zoom & view
      el.zoomSlider.addEventListener('input', () => {
        const val = parseFloat(el.zoomSlider.value) || 0;
        const targetZoom = Math.pow(MAX_ZOOM, val / 100);
        this.setZoom(targetZoom, this.playhead);
      });
      el.zoomOut.addEventListener('click', () => this.setZoom(this.zoom / 1.5, this.playhead));
      el.zoomIn.addEventListener('click', () => this.setZoom(this.zoom * 1.5, this.playhead));
      el.zoomFit.addEventListener('click', () => this.setZoom(1, 0));
      el.zoomSel.addEventListener('click', () => this.zoomToSelection());
      el.snapZero.addEventListener('change', () => { this.snapZero = el.snapZero.checked; });
      el.follow.addEventListener('change', () => { this.followPlayhead = el.follow.checked; });
      el.stereoBtn.addEventListener('click', () => {
        this.splitStereo = !this.splitStereo;
        el.stereoBtn.classList.toggle('is-active', this.splitStereo);
        el.stereoBtn.textContent = this.splitStereo ? 'Combined' : 'Split L/R';
        this.drawAll();
      });
      el.panSlider.addEventListener('input', () => {
        const frac = (parseFloat(el.panSlider.value) || 0) / 1000;
        const maxStart = Math.max(0, this.duration - this.visibleDuration);
        this.viewStart = frac * maxStart;
        this.drawAll();
      });

      // Minimap click/drag to pan
      const miniTime = (e) => {
        const rect = el.minimap.getBoundingClientRect();
        const frac = clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
        return frac * this.duration;
      };
      el.minimap.addEventListener('pointerdown', (e) => {
        if (!this.buffer) return;
        el.minimap.setPointerCapture(e.pointerId);
        const t = miniTime(e);
        this.drag = { mode: 'mini-pan' };
        this.viewStart = this.clampViewStart(t - this.visibleDuration / 2);
        this.syncPanSlider();
        this.drawAll();
      });
      el.minimap.addEventListener('pointermove', (e) => {
        if (!this.drag || this.drag.mode !== 'mini-pan' || !this.buffer) return;
        const t = miniTime(e);
        this.viewStart = this.clampViewStart(t - this.visibleDuration / 2);
        this.syncPanSlider();
        this.drawAll();
      });
      el.minimap.addEventListener('pointerup', (e) => {
        if (this.drag && this.drag.mode === 'mini-pan') {
          try { el.minimap.releasePointerCapture(e.pointerId); } catch {}
          this.drag = null;
        }
      });

      // Ruler click-to-seek
      el.ruler.addEventListener('pointerdown', (e) => {
        if (!this.buffer) return;
        const rect = el.ruler.getBoundingClientRect();
        const frac = clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
        this.seek(this.viewStart + frac * this.visibleDuration);
      });

      // Main waveform interactions
      el.wave.addEventListener('pointerdown', (e) => this.onWavePointerDown(e));
      el.wave.addEventListener('pointermove', (e) => this.onWavePointerMove(e));
      el.wave.addEventListener('pointerup', (e) => this.onWavePointerUp(e));
      el.wave.addEventListener('pointercancel', (e) => this.onWavePointerUp(e));
      el.wave.addEventListener('wheel', (e) => this.onWaveWheel(e), { passive: false });

      // Transport
      el.playBtn.addEventListener('click', () => this.togglePlay());
      el.stopBtn.addEventListener('click', () => this.stopPlayback());
      el.loopBtn.addEventListener('click', () => this.toggleLoop());
      el.playMode.addEventListener('change', () => {
        this.playSelectionOnly = el.playMode.value === 'selection';
        this.updatePlayLabel();
        if (this.playing) this.startPlayback(this.playSelectionOnly ? this.selStart : this.playhead);
      });
      el.speed.addEventListener('change', () => {
        const next = parseFloat(el.speed.value) || 1;
        this.setPlaybackRate(next);
      });
      el.muteBtn.addEventListener('click', () => {
        this.muted = !this.muted;
        el.muteBtn.textContent = this.muted ? '🔇' : '🔊';
        if (this.gainNode && this.audioCtx) {
          this.gainNode.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.audioCtx.currentTime, 0.01);
        }
      });
      el.volSlider.addEventListener('input', () => {
        this.volume = (parseFloat(el.volSlider.value) || 0) / 100;
        if (this.muted && this.volume > 0) {
          this.muted = false;
          el.muteBtn.textContent = '🔊';
        }
        if (this.gainNode && this.audioCtx) {
          this.gainNode.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.audioCtx.currentTime, 0.01);
        }
      });

      // Selection inputs & nudges
      el.startInput.addEventListener('change', () => {
        const v = parseTimestamp(el.startInput.value);
        if (Number.isFinite(v)) this.setBounds(v, this.selEnd, false);
        this.syncBoundInputs(true);
      });
      el.endInput.addEventListener('change', () => {
        const v = parseTimestamp(el.endInput.value);
        if (Number.isFinite(v)) this.setBounds(this.selStart, v, false);
        this.syncBoundInputs(true);
      });
      el.setInBtn.addEventListener('click', () => this.setInAtPlayhead());
      el.setOutBtn.addEventListener('click', () => this.setOutAtPlayhead());
      el.selectAllBtn.addEventListener('click', () => {
        if (!this.buffer) return;
        this.setBounds(0, this.duration, false);
        this.updateDefaultClipName();
      });
      el.saveClipBtn.addEventListener('click', () => this.saveCurrentClip());

      this.root.querySelectorAll('[data-nudge]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!this.buffer) return;
          const [which, deltaStr] = btn.dataset.nudge.split(':');
          const delta = parseFloat(deltaStr) || 0;
          if (which === 'start') this.setBounds(this.selStart + delta, this.selEnd, false);
          else this.setBounds(this.selStart, this.selEnd + delta, false);
        });
      });

      // Export controls
      el.fadeInInput.addEventListener('input', () => {
        this.fadeInMs = clamp(parseFloat(el.fadeInInput.value) || 0, 0, 5000);
        this.drawMain();
      });
      el.fadeOutInput.addEventListener('input', () => {
        this.fadeOutMs = clamp(parseFloat(el.fadeOutInput.value) || 0, 0, 5000);
        this.drawMain();
      });
      el.gainInput.addEventListener('input', () => {
        this.gainDb = parseFloat(el.gainInput.value) || 0;
        el.gainLbl.textContent = `${this.gainDb > 0 ? '+' : ''}${this.gainDb.toFixed(1)} dB`;
      });
      el.normalizeCheck.addEventListener('change', () => {
        this.normalize = el.normalizeCheck.checked;
      });
      el.formatSel.addEventListener('change', () => {
        const val = el.formatSel.value || 'wav16';
        this.exportFormat = val;
        if (val === 'wav24') this.bitDepth = 24;
        else if (val === 'wav16') this.bitDepth = 16;
        else if (val.startsWith('mp3-')) this.mp3Bitrate = parseInt(val.slice(4), 10) || 192;
        this.updateEstimate();
        this.renderSavedClips();
      });
      el.channelsSel.addEventListener('change', () => {
        this.targetChannels = el.channelsSel.value;
        this.updateEstimate();
      });
      el.sampleRateSel.addEventListener('change', () => {
        this.targetSampleRate = parseInt(el.sampleRateSel.value, 10) || 0;
        this.updateEstimate();
      });
      el.repeatSel.addEventListener('change', () => {
        this.repeatExport = clamp(parseInt(el.repeatSel.value, 10) || 1, 1, 16);
        this.updateEstimate();
      });
      el.exportBtn.addEventListener('click', () => this.exportActiveClip());
      el.zipBtn.addEventListener('click', () => this.exportAllZip());

      // Keyboard shortcuts
      window.addEventListener('keydown', (e) => {
        if (!this.buffer || el.studioView.hidden) return;
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
        if (e.metaKey || e.ctrlKey || e.altKey) return;

        if (e.code === 'Space') {
          e.preventDefault();
          this.togglePlay();
        } else if (e.key === 'l' || e.key === 'L') {
          e.preventDefault();
          this.toggleLoop();
        } else if (e.key === 'i' || e.key === 'I') {
          e.preventDefault();
          this.setInAtPlayhead();
        } else if (e.key === 'o' || e.key === 'O') {
          e.preventDefault();
          this.setOutAtPlayhead();
        } else if (e.key === 'z' || e.key === 'Z') {
          e.preventDefault();
          this.zoomToSelection();
        } else if (e.key === 'f' || e.key === 'F') {
          e.preventDefault();
          this.setZoom(1, 0);
        } else if (e.key === '+' || e.key === '=') {
          e.preventDefault();
          this.setZoom(this.zoom * 1.5, this.playhead);
        } else if (e.key === '-' || e.key === '_') {
          e.preventDefault();
          this.setZoom(this.zoom / 1.5, this.playhead);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          this.seek(this.playhead - (e.shiftKey ? 1 : 0.1));
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          this.seek(this.playhead + (e.shiftKey ? 1 : 0.1));
        } else if (e.key === 'Enter' && tag !== 'BUTTON' && tag !== 'A') {
          e.preventDefault();
          this.exportActiveClip();
        }
      });

      // Resize & theme observers
      if (window.ResizeObserver) {
        this.resizeObserver = new ResizeObserver(() => this.resizeCanvases());
        this.resizeObserver.observe(el.waveWrap);
      }
      window.addEventListener('resize', () => this.resizeCanvases());

      if (window.MutationObserver) {
        this.themeObserver = new MutationObserver(() => this.drawAll());
        this.themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      }
    }

    async loadFile(file) {
      if (!isSupportedFile(file)) {
        this.setDropError('Please pick a valid audio or video file (MP4, MOV, WebM, MP3, WAV, M4A, OGG, FLAC).');
        this.showBanner('Unsupported file type. Pick an audio or video file.', 'err');
        return;
      }

      this.stopPlayback();
      this.setDropError('');
      this.showBanner('');
      this.el.dropView.hidden = true;
      this.el.studioView.hidden = true;
      this.el.loadingView.hidden = false;
      this.el.loadingTitle.textContent = isVideoFile(file)
        ? 'Extracting audio track from video…'
        : 'Decoding audio waveform…';
      this.el.loadingSub.textContent = `${file.name} (${fmtBytes(file.size)})`;

      if (file.size > 350 * 1024 * 1024) {
        this.el.loadingSub.textContent = `${file.name} (${fmtBytes(file.size)}) — large file, this may take a moment…`;
      }

      try {
        const ctx = this.getAudioContext();
        const arrayBuf = await file.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arrayBuf);
        this.cleanupVideoUrl();
        this.isDemo = false;
        this.file = file;
        this.isVideo = isVideoFile(file);
        if (this.isVideo) {
          this.videoUrl = URL.createObjectURL(file);
          this.el.video.src = this.videoUrl;
          this.showVideo = true;
          this.el.videoPanel.hidden = false;
          this.el.videoToggle.hidden = false;
          this.el.videoToggle.textContent = 'Hide Video';
        } else {
          this.el.video.removeAttribute('src');
          this.el.video.load();
          this.el.videoPanel.hidden = true;
          this.el.videoToggle.hidden = true;
        }
        this.applyBuffer(decoded, file.name);
      } catch (err) {
        this.el.loadingView.hidden = true;
        if (this.buffer) {
          this.el.studioView.hidden = false;
          this.showBanner('Could not read audio from that file. Try an MP4 (AAC), WebM, MOV, MP3, or WAV.', 'err');
        } else {
          this.el.dropView.hidden = false;
          this.setDropError('Could not read an audio track from this file. It may be silent or use an unsupported codec. Try an MP4 (AAC), WebM, MOV, MP3, or WAV.');
        }
      }
    }

    loadDemoTrack() {
      const ctx = this.getAudioContext();
      const sr = ctx.sampleRate || 44100;
      const dur = 12;
      const len = sr * dur;
      const buf = ctx.createBuffer(2, len, sr);
      const L = buf.getChannelData(0);
      const R = buf.getChannelData(1);

      // Distinct SFX events spaced cleanly across 12 seconds
      const addChime = (startS, freqs, decay = 4.5, amp = 0.45) => {
        const s0 = Math.floor(startS * sr);
        const s1 = Math.min(len, Math.floor((startS + 1.4) * sr));
        for (let i = s0; i < s1; i++) {
          const t = (i - s0) / sr;
          const env = Math.min(1, t / 0.008) * Math.exp(-t * decay);
          let v = 0;
          for (const f of freqs) v += Math.sin(2 * Math.PI * f * t) / freqs.length;
          L[i] += v * env * amp;
          R[i] += v * env * amp * 0.92;
        }
      };

      const addWhoosh = (startS, durS = 1.1) => {
        const s0 = Math.floor(startS * sr);
        const s1 = Math.min(len, Math.floor((startS + durS) * sr));
        let lp = 0;
        for (let i = s0; i < s1; i++) {
          const u = (i - s0) / (s1 - s0);
          const env = Math.sin(Math.PI * u) * Math.sin(Math.PI * u);
          const noise = Math.random() * 2 - 1;
          const alpha = 0.03 + 0.35 * Math.sin(Math.PI * u);
          lp = lp + alpha * (noise - lp);
          const pan = u;
          L[i] += lp * env * 0.85 * (1 - pan * 0.5);
          R[i] += lp * env * 0.85 * (0.5 + pan * 0.5);
        }
      };

      const addImpact = (startS) => {
        const s0 = Math.floor(startS * sr);
        const s1 = Math.min(len, Math.floor((startS + 0.9) * sr));
        for (let i = s0; i < s1; i++) {
          const t = (i - s0) / sr;
          const freq = 180 * Math.exp(-t * 14) + 42;
          const env = Math.min(1, t / 0.003) * Math.exp(-t * 5.2);
          const v = Math.tanh(Math.sin(2 * Math.PI * freq * t) * 1.8) * 0.55 * env;
          L[i] += v;
          R[i] += v;
        }
      };

      const addPulseLoop = (startS, endS) => {
        const s0 = Math.floor(startS * sr);
        const s1 = Math.min(len, Math.floor(endS * sr));
        const notes = [261.63, 329.63, 392.0, 523.25];
        for (let i = s0; i < s1; i++) {
          const t = (i - s0) / sr;
          const step = t % 0.25;
          const f = notes[Math.floor(t / 0.25) % notes.length];
          const env = Math.min(1, step / 0.01) * Math.exp(-step * 9);
          const v = (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t)) * env * 0.35;
          L[i] += v * 0.95;
          R[i] += v;
        }
      };

      addChime(0.4, [523.25, 659.25, 783.99], 3.8, 0.55); // Coin / notification
      addImpact(2.3);                                     // Bass drop / boom
      addWhoosh(3.7, 1.3);                                // Transition whoosh
      addPulseLoop(5.6, 7.6);                             // 2s seamless groove loop
      addChime(8.3, [440, 554.37, 659.25, 880], 3.0, 0.5); // Sparkle chord
      addImpact(10.1);
      addChime(10.45, [392, 587.33], 4.2, 0.4);

      for (let i = 0; i < len; i++) {
        L[i] = clamp(L[i], -0.96, 0.96);
        R[i] = clamp(R[i], -0.96, 0.96);
      }

      this.cleanupVideoUrl();
      this.isDemo = true;
      this.file = null;
      this.isVideo = false;
      this.el.videoPanel.hidden = true;
      this.el.videoToggle.hidden = true;
      this.applyBuffer(buf, 'demo-sfx-soundboard.wav');
      this.setBounds(5.6, 7.6, false);
      this.setZoom(1, 0);
      this.playhead = 5.6;
      this.showBanner('Loaded 12s demo soundboard with a 2.0s loop pre-selected (5.6s → 7.6s). Press Space to loop endlessly, or drop your own MP4 / audio file!', 'ok');
    }

    cleanupVideoUrl() {
      if (this.videoUrl) {
        URL.revokeObjectURL(this.videoUrl);
        this.videoUrl = null;
      }
    }

    applyBuffer(buf, name) {
      this.buffer = buf;
      this.fileName = name;
      this.baseName = baseNameWithoutExt(name);
      this.savedClips = [];
      this.zoom = 1;
      this.viewStart = 0;
      this.loopCount = 0;
      this.selStart = 0;
      this.selEnd = Math.min(buf.duration, Math.max(0.5, buf.duration > 6 ? 3 : buf.duration));
      this.playhead = 0;
      this.splitStereo = false;

      this.computeMinimapPeaks();

      const { el } = this;
      el.typeBadge.textContent = this.isVideo ? 'VIDEO' : this.isDemo ? 'DEMO' : 'AUDIO';
      el.typeBadge.classList.toggle('is-video', this.isVideo);
      el.fileName.textContent = name;
      el.fileName.title = name;
      const chLabel = buf.numberOfChannels === 1 ? 'Mono' : buf.numberOfChannels === 2 ? 'Stereo' : `${buf.numberOfChannels} ch`;
      el.fileSpecs.textContent = `${fmtTime(buf.duration)} · ${buf.sampleRate.toLocaleString()} Hz · ${chLabel}`;
      el.clockDur.textContent = fmtTime(buf.duration);
      el.stereoBtn.hidden = buf.numberOfChannels < 2;
      el.stereoBtn.classList.remove('is-active');
      el.stereoBtn.textContent = 'Split L/R';

      el.loadingView.hidden = true;
      el.dropView.hidden = true;
      el.studioView.hidden = false;

      this.syncZoomUI();
      this.el.clipNameInput.value = '';
      this.el.clipNameInput.dataset.auto = '1';
      this.syncBoundInputs(true);
      this.updateDefaultClipName();
      this.updateEstimate();
      this.renderSavedClips();
      this.resizeCanvases();
      this.updatePlayLabel();
      this.updateClock();
      if (this.isVideo) this.syncVideo(true);
    }

    computeMinimapPeaks() {
      if (!this.buffer) {
        this.miniPeaks = null;
        return;
      }
      const bins = 900;
      const len = this.buffer.length;
      const numCh = this.buffer.numberOfChannels;
      const ch0 = this.buffer.getChannelData(0);
      const ch1 = numCh > 1 ? this.buffer.getChannelData(1) : null;
      const min = new Float32Array(bins);
      const max = new Float32Array(bins);
      const step = len / bins;
      for (let b = 0; b < bins; b++) {
        const s = Math.floor(b * step);
        const e = Math.min(len, Math.max(s + 1, Math.floor((b + 1) * step)));
        const stride = Math.max(1, Math.floor((e - s) / 48));
        let lo = 1;
        let hi = -1;
        for (let i = s; i < e; i += stride) {
          const v = ch1 ? (ch0[i] + ch1[i]) * 0.5 : ch0[i];
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
        min[b] = lo === 1 ? 0 : lo;
        max[b] = hi === -1 ? 0 : hi;
      }
      this.miniPeaks = { min, max, bins };
    }

    setZoom(nextZoom, anchorSec) {
      if (!this.buffer) return;
      const clampedZoom = clamp(nextZoom, 1, MAX_ZOOM);
      const oldVis = this.visibleDuration;
      const anchor = Number.isFinite(anchorSec) ? anchorSec : this.viewStart + oldVis / 2;
      const anchorFrac = clamp((anchor - this.viewStart) / Math.max(0.001, oldVis), 0, 1);

      this.zoom = clampedZoom;
      const newVis = this.visibleDuration;
      this.viewStart = this.clampViewStart(anchor - anchorFrac * newVis);
      this.syncZoomUI();
      this.drawAll();
    }

    zoomToSelection() {
      if (!this.buffer) return;
      const span = Math.max(0.05, this.selEnd - this.selStart);
      const padded = Math.min(this.duration, span * 1.25);
      const targetZoom = clamp(this.duration / padded, 1, MAX_ZOOM);
      this.zoom = targetZoom;
      const center = (this.selStart + this.selEnd) / 2;
      this.viewStart = this.clampViewStart(center - this.visibleDuration / 2);
      this.syncZoomUI();
      this.drawAll();
    }

    syncZoomUI() {
      const pct = (Math.log(Math.max(1, this.zoom)) / Math.log(MAX_ZOOM)) * 100;
      this.el.zoomSlider.value = String(clamp(pct, 0, 100));
      this.el.zoomReadout.textContent = `${this.zoom >= 10 ? this.zoom.toFixed(0) : this.zoom.toFixed(1)}×`;
      this.syncPanSlider();
    }

    syncPanSlider() {
      const maxStart = Math.max(0, this.duration - this.visibleDuration);
      if (maxStart <= 0.0001) {
        this.el.panSlider.value = '0';
        this.el.panSlider.disabled = true;
      } else {
        this.el.panSlider.disabled = false;
        this.el.panSlider.value = String(Math.round((this.viewStart / maxStart) * 1000));
      }
    }

    setBounds(startSec, endSec, allowSnap = true) {
      if (!this.buffer) return;
      const minGap = Math.min(0.02, this.duration);
      let s = clamp(Number.isFinite(startSec) ? startSec : 0, 0, this.duration);
      let e = clamp(Number.isFinite(endSec) ? endSec : this.duration, 0, this.duration);
      if (e < s) {
        const tmp = s;
        s = e;
        e = tmp;
      }
      if (allowSnap && this.snapZero) {
        s = findZeroCrossing(this.buffer, s);
        e = findZeroCrossing(this.buffer, e);
      }
      if (e - s < minGap) {
        if (s + minGap <= this.duration) e = s + minGap;
        else s = Math.max(0, e - minGap);
      }

      this.selStart = s;
      this.selEnd = e;
      this.syncBoundInputs();
      this.updateDefaultClipName();
      this.updateEstimate();

      // Update live loop points smoothly without restarting audio
      if (this.playing && this.activeSource && this.playSelectionOnly && this.loopEndless) {
        this.activeSource.loopStart = this.selStart;
        this.activeSource.loopEnd = this.selEnd;
        if (this.playhead < this.selStart || this.playhead >= this.selEnd) {
          this.startPlayback(this.selStart);
        }
      }

      this.drawAll();
    }

    setInAtPlayhead() {
      if (!this.buffer) return;
      const nextStart = clamp(this.playhead, 0, Math.max(0, this.selEnd - 0.02));
      this.setBounds(nextStart, this.selEnd, true);
    }

    setOutAtPlayhead() {
      if (!this.buffer) return;
      const nextEnd = clamp(this.playhead, Math.min(this.duration, this.selStart + 0.02), this.duration);
      this.setBounds(this.selStart, nextEnd, true);
    }

    syncBoundInputs(force = false) {
      if (force || document.activeElement !== this.el.startInput) {
        this.el.startInput.value = fmtTime(this.selStart);
      }
      if (force || document.activeElement !== this.el.endInput) {
        this.el.endInput.value = fmtTime(this.selEnd);
      }
      this.el.selDurBadge.textContent = `Clip: ${fmtTime(Math.max(0, this.selEnd - this.selStart))}`;
    }

    updateDefaultClipName() {
      const auto = `${sanitizeFilename(this.baseName)}-${fmtSlugTime(this.selStart)}-${fmtSlugTime(this.selEnd)}`;
      if (!this.el.clipNameInput.value || this.el.clipNameInput.dataset.auto === '1') {
        this.el.clipNameInput.value = auto;
        this.el.clipNameInput.dataset.auto = '1';
      }
      this.el.clipNameInput.oninput = () => {
        this.el.clipNameInput.dataset.auto = this.el.clipNameInput.value.trim() ? '0' : '1';
      };
    }

    isMp3Export() {
      return this.exportFormat.startsWith('mp3-');
    }

    exportExt() {
      return this.isMp3Export() ? 'mp3' : 'wav';
    }

    exportLabel() {
      if (this.isMp3Export()) return `${this.mp3Bitrate} kbps MP3`;
      return `${this.bitDepth}-bit WAV`;
    }

    updateEstimate() {
      if (!this.buffer) return;
      const dur = Math.max(0, this.selEnd - this.selStart) * this.repeatExport;
      let bytes = 0;
      if (this.isMp3Export()) {
        bytes = Math.round((this.mp3Bitrate * 1000 * dur) / 8);
      } else {
        const sr = this.targetSampleRate || this.buffer.sampleRate;
        const ch = this.targetChannels === 'mono' ? 1 : this.targetChannels === 'stereo' ? 2 : this.buffer.numberOfChannels;
        const bps = this.bitDepth === 24 ? 3 : 2;
        bytes = 44 + Math.round(dur * sr) * ch * bps;
      }
      this.el.estSize.textContent = `~${fmtBytes(bytes)}`;
      this.el.exportText.textContent = `Download Clip (${this.exportLabel()}${this.repeatExport > 1 ? ` · ${this.repeatExport}×` : ''})`;
    }

    // ---- Playback Engine (sample-accurate endless looping) ----

    toggleLoop() {
      this.loopEndless = !this.loopEndless;
      this.el.loopBtn.classList.toggle('is-active', this.loopEndless);
      this.el.loopBtn.setAttribute('aria-pressed', String(this.loopEndless));
      if (this.playing && this.activeSource) {
        const rangeStart = this.playSelectionOnly ? this.selStart : 0;
        const rangeEnd = this.playSelectionOnly ? this.selEnd : this.duration;
        this.activeSource.loop = this.loopEndless;
        this.activeSource.loopStart = rangeStart;
        this.activeSource.loopEnd = rangeEnd;
        // Re-start when enabling loop so BufferSource honors infinite looping cleanly
        if (this.loopEndless) {
          this.startPlayback(clamp(this.playhead, rangeStart, Math.max(rangeStart, rangeEnd - 0.01)));
        }
      }
      this.updatePlayLabel();
    }

    togglePlay() {
      if (!this.buffer) return;
      if (this.playing) {
        this.pausePlayback();
      } else {
        let start = this.playhead;
        if (this.playSelectionOnly) {
          if (start < this.selStart || start >= this.selEnd - 0.01) start = this.selStart;
        } else if (start >= this.duration - 0.01) {
          start = 0;
        }
        this.startPlayback(start);
      }
    }

    startPlayback(fromSec) {
      if (!this.buffer) return;
      const ctx = this.getAudioContext();
      this.stopActiveSource();

      const rangeStart = this.playSelectionOnly ? this.selStart : 0;
      const rangeEnd = this.playSelectionOnly ? this.selEnd : this.duration;
      const start = clamp(fromSec, rangeStart, Math.max(rangeStart, rangeEnd - 0.005));

      const src = ctx.createBufferSource();
      src.buffer = this.buffer;
      src.playbackRate.value = this.playbackRate;
      src.loop = this.loopEndless;
      if (this.loopEndless) {
        src.loopStart = rangeStart;
        src.loopEnd = rangeEnd;
        src.start(0, start);
      } else {
        const remaining = Math.max(0.01, rangeEnd - start);
        src.start(0, start, remaining);
      }
      src.connect(this.gainNode);

      this.activeSource = src;
      this.playing = true;
      this.playStartCtxTime = ctx.currentTime;
      this.playAnchorSec = start;
      this.playhead = start;
      this.loopCount = this.loopEndless ? 1 : 0;
      this.lastLoopIndex = 0;
      this.loopBaseCount = 0;

      src.onended = () => {
        if (this.activeSource === src) {
          this.activeSource = null;
          this.playing = false;
          this.playhead = this.playSelectionOnly ? this.selStart : 0;
          this.updatePlayLabel();
          this.syncVideo(true);
          this.drawAll();
        }
      };

      this.updatePlayLabel();
      this.syncVideo(true);
    }

    setPlaybackRate(rate) {
      if (this.playing) {
        const nowPos = this.computeLivePlayhead();
        this.playbackRate = clamp(rate, 0.25, 4);
        this.loopBaseCount = Math.max(0, this.loopCount - 1);
        this.lastLoopIndex = 0;
        this.playAnchorSec = nowPos;
        this.playStartCtxTime = this.audioCtx.currentTime;
        if (this.activeSource) {
          this.activeSource.playbackRate.setValueAtTime(this.playbackRate, this.audioCtx.currentTime);
        }
        if (this.isVideo) this.el.video.playbackRate = this.playbackRate;
      } else {
        this.playbackRate = clamp(rate, 0.25, 4);
        if (this.isVideo) this.el.video.playbackRate = this.playbackRate;
      }
    }

    stopActiveSource() {
      if (this.activeSource) {
        const old = this.activeSource;
        this.activeSource = null;
        try {
          old.onended = null;
          old.stop();
          old.disconnect();
        } catch {}
      }
    }

    pausePlayback() {
      if (this.playing) this.playhead = this.computeLivePlayhead();
      this.stopActiveSource();
      this.playing = false;
      this.updatePlayLabel();
      this.syncVideo(true);
    }

    stopPlayback() {
      this.stopActiveSource();
      this.playing = false;
      this.loopCount = 0;
      this.lastLoopIndex = 0;
      this.playhead = this.buffer && this.playSelectionOnly ? this.selStart : 0;
      this.updatePlayLabel();
      this.updateClock();
      this.syncVideo(true);
      if (this.buffer) this.drawAll();
    }

    seek(sec) {
      if (!this.buffer) return;
      const target = clamp(sec, 0, this.duration);
      this.playhead = target;
      if (this.playing) {
        const inside = target >= this.selStart && target < this.selEnd;
        if (this.playSelectionOnly && !inside) {
          this.playSelectionOnly = false;
          this.el.playMode.value = 'full';
        }
        this.startPlayback(target);
      } else {
        this.syncVideo(true);
        this.updateClock();
        this.drawAll();
      }
    }

    computeLivePlayhead() {
      if (!this.playing || !this.audioCtx || !this.buffer) return this.playhead;
      const elapsed = Math.max(0, this.audioCtx.currentTime - this.playStartCtxTime) * this.playbackRate;
      const rangeStart = this.playSelectionOnly ? this.selStart : 0;
      const rangeEnd = this.playSelectionOnly ? this.selEnd : this.duration;
      const span = Math.max(0.01, rangeEnd - rangeStart);
      if (this.loopEndless) {
        const rel = (this.playAnchorSec - rangeStart) + elapsed;
        const idx = this.loopBaseCount + Math.floor(Math.max(0, rel) / span);
        if (idx > this.lastLoopIndex) {
          this.lastLoopIndex = idx;
          this.loopCount = idx + 1;
          this.el.loopCount.textContent = String(this.loopCount);
          this.el.loopCount.hidden = false;
        }
        return rangeStart + (Math.max(0, rel) % span);
      }
      return clamp(this.playAnchorSec + elapsed, rangeStart, rangeEnd);
    }

    updatePlayLabel() {
      const { playIcon, playText, loopCount } = this.el;
      if (this.playing) {
        playIcon.textContent = '⏸';
        playText.textContent = 'Pause';
      } else {
        playIcon.textContent = '▶';
        playText.textContent = this.playSelectionOnly
          ? (this.loopEndless ? 'Loop Clip' : 'Play Clip')
          : 'Play Track';
      }
      if (this.loopEndless && this.loopCount > 0 && this.playing) {
        loopCount.textContent = String(this.loopCount);
        loopCount.hidden = false;
      } else {
        loopCount.hidden = true;
      }
    }

    updateClock() {
      this.el.clockCur.textContent = fmtTime(this.playhead);
    }

    syncVideo(forceSeek = false) {
      if (!this.isVideo || !this.showVideo || !this.el.video || !this.videoUrl) return;
      const v = this.el.video;
      if (v.readyState < 1) return;
      const diff = Math.abs((v.currentTime || 0) - this.playhead);
      if (forceSeek || diff > 0.12) {
        try { v.currentTime = clamp(this.playhead, 0, Math.max(0, (v.duration || this.duration) - 0.01)); } catch {}
      }
    }

    // ---- Pointer & Wheel Interactions ----

    eventToTime(e) {
      const rect = this.el.wave.getBoundingClientRect();
      const x = clamp(e.clientX - rect.left, 0, Math.max(1, rect.width));
      return this.viewStart + (x / Math.max(1, rect.width)) * this.visibleDuration;
    }

    timeToCssX(t) {
      const w = this.el.wave.clientWidth || 600;
      return ((t - this.viewStart) / Math.max(0.001, this.visibleDuration)) * w;
    }

    hitTestWave(e) {
      const rect = this.el.wave.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const sx = this.timeToCssX(this.selStart);
      const ex = this.timeToCssX(this.selEnd);
      const distS = Math.abs(x - sx);
      const distE = Math.abs(x - ex);
      if (distS <= HANDLE_GRAB_PX && distS <= distE) return 'start';
      if (distE <= HANDLE_GRAB_PX) return 'end';
      return 'new';
    }

    onWavePointerDown(e) {
      if (!this.buffer || e.button !== 0) return;
      this.el.wave.setPointerCapture(e.pointerId);
      const hit = this.hitTestWave(e);
      const t = this.eventToTime(e);

      if (hit === 'start') {
        this.drag = { mode: 'start', moved: true };
      } else if (hit === 'end') {
        this.drag = { mode: 'end', moved: true };
      } else {
        this.drag = { mode: 'new', anchor: t, startClientX: e.clientX, moved: false };
      }
    }

    onWavePointerMove(e) {
      if (!this.buffer) return;
      if (!this.drag) {
        const hit = this.hitTestWave(e);
        this.el.wave.style.cursor = (hit === 'start' || hit === 'end') ? 'ew-resize' : 'crosshair';
        return;
      }
      const t = clamp(this.eventToTime(e), 0, this.duration);
      if (this.drag.mode === 'start') {
        this.setBounds(Math.min(t, this.selEnd - 0.02), this.selEnd, false);
      } else if (this.drag.mode === 'end') {
        this.setBounds(this.selStart, Math.max(t, this.selStart + 0.02), false);
      } else if (this.drag.mode === 'new') {
        if (Math.abs(e.clientX - this.drag.startClientX) > 4) {
          this.drag.moved = true;
          this.setBounds(Math.min(this.drag.anchor, t), Math.max(this.drag.anchor, t), false);
        }
      }
    }

    onWavePointerUp(e) {
      if (!this.drag) return;
      try { this.el.wave.releasePointerCapture(e.pointerId); } catch {}
      const d = this.drag;
      this.drag = null;

      if (d.mode === 'new' && !d.moved) {
        // Simple click: seek playhead
        this.seek(d.anchor);
      } else {
        // Commit optional zero-crossing snap on release
        if (this.snapZero) {
          this.setBounds(this.selStart, this.selEnd, true);
        }
        this.updateDefaultClipName();
      }
    }

    onWaveWheel(e) {
      if (!this.buffer) return;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.25 : 1 / 1.25;
        this.setZoom(this.zoom * factor, this.eventToTime(e));
      } else if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
        e.preventDefault();
        const delta = (e.shiftKey && Math.abs(e.deltaX) < 1) ? e.deltaY : e.deltaX;
        const secShift = (delta / Math.max(200, this.el.wave.clientWidth || 600)) * this.visibleDuration;
        this.viewStart = this.clampViewStart(this.viewStart + secShift);
        this.syncPanSlider();
        this.drawAll();
      }
    }

    // ---- Export & Multi-Clip Engine ----

    renderProcessedSlice(params) {
      const {
        start, end, fadeInMs = 0, fadeOutMs = 0, gainDb = 0,
        normalize = false, targetChannels = 'original', targetSampleRate = 0, repeat = 1
      } = params;

      const srcBuf = this.buffer;
      const srcSr = srcBuf.sampleRate;
      const outSr = targetSampleRate > 0 ? targetSampleRate : srcSr;
      const outCh = targetChannels === 'mono' ? 1 : targetChannels === 'stereo' ? 2 : srcBuf.numberOfChannels;

      const sIdx = clamp(Math.floor(start * srcSr), 0, srcBuf.length - 1);
      const eIdx = clamp(Math.ceil(end * srcSr), sIdx + 1, srcBuf.length);
      const sliceSrcLen = eIdx - sIdx;
      const sliceOutLen = Math.max(1, Math.round((sliceSrcLen / srcSr) * outSr));
      const totalOutLen = sliceOutLen * Math.max(1, repeat);

      const ctx = this.getAudioContext();
      const outBuf = ctx.createBuffer(outCh, totalOutLen, outSr);
      const ratio = srcSr / outSr;
      const fiSamples = Math.min(Math.floor(sliceOutLen / 2), Math.floor((fadeInMs / 1000) * outSr));
      const foSamples = Math.min(Math.floor(sliceOutLen / 2), Math.floor((fadeOutMs / 1000) * outSr));

      let baseGain = Math.pow(10, gainDb / 20);
      if (normalize) {
        let peak = 0;
        for (let c = 0; c < srcBuf.numberOfChannels; c++) {
          const data = srcBuf.getChannelData(c);
          for (let i = sIdx; i < eIdx; i++) {
            const a = Math.abs(data[i]);
            if (a > peak) peak = a;
          }
        }
        if (peak > 1e-5) baseGain = (Math.pow(10, -1 / 20) / peak) * Math.pow(10, gainDb / 20);
      }

      const srcChannels = [];
      for (let c = 0; c < srcBuf.numberOfChannels; c++) srcChannels.push(srcBuf.getChannelData(c));

      // Build first pass into outBuf[0..sliceOutLen)
      for (let c = 0; c < outCh; c++) {
        const dst = outBuf.getChannelData(c);
        const downmix = targetChannels === 'mono' && srcChannels.length > 1;
        const srcC = srcChannels[Math.min(c, srcChannels.length - 1)];

        for (let i = 0; i < sliceOutLen; i++) {
          const pos = sIdx + i * ratio;
          const idx = Math.floor(pos);
          const frac = pos - idx;
          let sample = 0;
          if (downmix) {
            let sum = 0;
            for (let k = 0; k < srcChannels.length; k++) {
              const sk = srcChannels[k];
              const a = sk[Math.min(sk.length - 1, idx)];
              const b = sk[Math.min(sk.length - 1, idx + 1)];
              sum += a + (b - a) * frac;
            }
            sample = sum / srcChannels.length;
          } else {
            const a = srcC[Math.min(srcC.length - 1, idx)];
            const b = srcC[Math.min(srcC.length - 1, idx + 1)];
            sample = a + (b - a) * frac;
          }

          let env = baseGain;
          if (fiSamples > 0 && i < fiSamples) env *= i / fiSamples;
          if (foSamples > 0 && i >= sliceOutLen - foSamples) env *= (sliceOutLen - 1 - i) / foSamples;
          dst[i] = clamp(sample * env, -1, 1);
        }

        // Duplicate cleanly for loop repeat exports
        for (let r = 1; r < repeat; r++) {
          dst.copyWithin(r * sliceOutLen, 0, sliceOutLen);
        }
      }

      return outBuf;
    }

    currentExportParams(override = null) {
      const requestedSr = this.targetSampleRate || this.buffer.sampleRate;
      const safeSr = (this.isMp3Export() && !MP3_SUPPORTED_RATES.has(requestedSr)) ? 44100 : this.targetSampleRate;
      return {
        start: override ? override.start : this.selStart,
        end: override ? override.end : this.selEnd,
        fadeInMs: override ? override.fadeInMs : this.fadeInMs,
        fadeOutMs: override ? override.fadeOutMs : this.fadeOutMs,
        gainDb: override ? override.gainDb : this.gainDb,
        normalize: override ? override.normalize : this.normalize,
        targetChannels: this.targetChannels,
        targetSampleRate: safeSr,
        repeat: override ? 1 : this.repeatExport,
      };
    }

    async encodeRenderedBuffer(rendered, onProgress = null) {
      if (this.isMp3Export()) {
        return encodeMp3(rendered, this.mp3Bitrate, onProgress);
      }
      return encodeWav(rendered, this.bitDepth);
    }

    async exportActiveClip() {
      if (!this.buffer) return;
      const ext = this.exportExt();
      const rawName = sanitizeFilename(this.el.clipNameInput.value || `${this.baseName}-${fmtSlugTime(this.selStart)}-${fmtSlugTime(this.selEnd)}`);
      const stem = rawName.replace(/\.(wav|mp3)$/i, '') || rawName;
      const filename = `${stem}.${ext}`;
      this.el.exportBtn.disabled = true;
      const prevText = this.el.exportText.textContent;
      try {
        const rendered = this.renderProcessedSlice(this.currentExportParams());
        if (this.isMp3Export()) this.el.exportText.textContent = 'Encoding MP3…';
        const blob = await this.encodeRenderedBuffer(rendered, (pct) => {
          this.el.exportText.textContent = `Encoding MP3… ${pct}%`;
        });
        downloadBlob(blob, filename);
        this.showBanner(`Saved ${filename} (${fmtBytes(blob.size)} · ${fmtTime(rendered.duration)} · ${this.exportLabel()}).`, 'ok');
      } catch (err) {
        this.showBanner('Could not export clip: ' + (err && err.message ? err.message : 'try a shorter selection.'), 'err');
      } finally {
        this.el.exportBtn.disabled = false;
        this.el.exportText.textContent = prevText;
        this.updateEstimate();
      }
    }

    saveCurrentClip() {
      if (!this.buffer) return;
      const defaultName = `${this.baseName}-clip-${this.savedClips.length + 1}`;
      const rawName = (this.el.clipNameInput.dataset.auto === '0' && this.el.clipNameInput.value.trim())
        ? this.el.clipNameInput.value.trim()
        : defaultName;
      this.savedClips.push({
        id: 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
        name: sanitizeFilename(rawName),
        start: this.selStart,
        end: this.selEnd,
        fadeInMs: this.fadeInMs,
        fadeOutMs: this.fadeOutMs,
        gainDb: this.gainDb,
        normalize: this.normalize,
      });
      this.renderSavedClips();
      this.drawAll();
      this.showBanner(`Saved "${sanitizeFilename(rawName)}" (${fmtTime(this.selStart)} → ${fmtTime(this.selEnd)}).`, 'ok');
    }

    renderSavedClips() {
      const { clipsCount, clipsList, zipBtn } = this.el;
      clipsCount.textContent = String(this.savedClips.length);
      zipBtn.disabled = this.savedClips.length === 0;
      if (!this.savedClips.length) {
        clipsList.innerHTML = '<p class="ac-empty-clips">Mark a sound effect or moment above and click <strong>+ Save Clip to List</strong> to collect multiple clips from one video and export them together.</p>';
        return;
      }

      clipsList.innerHTML = this.savedClips.map((c, idx) => `
        <div class="ac-clip-item" data-id="${escapeHtml(c.id)}">
          <div class="ac-clip-left">
            <span class="ac-clip-num">#${idx + 1}</span>
            <div class="ac-clip-info">
              <strong class="ac-clip-name">${escapeHtml(c.name)}</strong>
              <span class="ac-mono ac-clip-time">${fmtTime(c.start)} → ${fmtTime(c.end)} (${fmtTime(c.end - c.start)})</span>
            </div>
          </div>
          <div class="ac-clip-actions">
            <button type="button" class="ac-btn ac-btn-xs" data-act="play" title="Load &amp; loop this clip">▶ Loop</button>
            <button type="button" class="ac-btn ac-btn-xs" data-act="dl" title="Download clip">⬇ ${this.exportExt().toUpperCase()}</button>
            <button type="button" class="ac-btn ac-btn-xs ac-btn-danger" data-act="del" title="Remove clip">✕</button>
          </div>
        </div>
      `).join('');

      clipsList.querySelectorAll('.ac-clip-item').forEach((row) => {
        const id = row.dataset.id;
        row.querySelectorAll('[data-act]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const clip = this.savedClips.find((x) => x.id === id);
            if (!clip) return;
            const act = btn.dataset.act;
            if (act === 'play') {
              this.setBounds(clip.start, clip.end, false);
              this.el.fadeInInput.value = String(clip.fadeInMs);
              this.el.fadeOutInput.value = String(clip.fadeOutMs);
              this.fadeInMs = clip.fadeInMs;
              this.fadeOutMs = clip.fadeOutMs;
              this.playSelectionOnly = true;
              this.el.playMode.value = 'selection';
              if (!this.loopEndless) this.toggleLoop();
              this.zoomToSelection();
              this.startPlayback(clip.start);
            } else if (act === 'dl') {
              btn.disabled = true;
              const orig = btn.textContent;
              try {
                if (this.isMp3Export()) btn.textContent = 'Encoding…';
                const rendered = this.renderProcessedSlice(this.currentExportParams(clip));
                const blob = await this.encodeRenderedBuffer(rendered);
                downloadBlob(blob, `${clip.name}.${this.exportExt()}`);
              } catch (err) {
                this.showBanner('Could not export clip: ' + (err && err.message ? err.message : 'try again.'), 'err');
              } finally {
                btn.disabled = false;
                btn.textContent = orig;
              }
            } else if (act === 'del') {
              this.savedClips = this.savedClips.filter((x) => x.id !== id);
              this.renderSavedClips();
              this.drawAll();
            }
          });
        });
      });
    }

    async exportAllZip() {
      if (!this.buffer || !this.savedClips.length) return;
      const origText = this.el.zipBtn.textContent;
      this.el.zipBtn.disabled = true;
      this.el.zipBtn.textContent = 'Building ZIP…';
      try {
        const JSZip = await loadJsZip();
        const zip = new JSZip();
        const ext = this.exportExt();
        const used = new Map();
        for (let i = 0; i < this.savedClips.length; i++) {
          const clip = this.savedClips[i];
          if (this.isMp3Export()) this.el.zipBtn.textContent = `Encoding ${i + 1}/${this.savedClips.length}…`;
          const base = sanitizeFilename(clip.name);
          const count = used.get(base) || 0;
          used.set(base, count + 1);
          const filename = count === 0 ? `${base}.${ext}` : `${base}-${count + 1}.${ext}`;
          const rendered = this.renderProcessedSlice(this.currentExportParams(clip));
          zip.file(filename, await this.encodeRenderedBuffer(rendered));
        }
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        downloadBlob(zipBlob, `${sanitizeFilename(this.baseName)}-clips.zip`);
        this.showBanner(`Downloaded ${this.savedClips.length} clips as ${sanitizeFilename(this.baseName)}-clips.zip (${fmtBytes(zipBlob.size)}).`, 'ok');
      } catch (err) {
        this.showBanner('Could not build ZIP file: ' + (err && err.message ? err.message : 'try downloading individually.'), 'err');
      } finally {
        this.el.zipBtn.disabled = this.savedClips.length === 0;
        this.el.zipBtn.textContent = origText;
      }
    }

    // ---- Rendering Pipeline ----

    resizeCanvases() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const setSize = (canvas, cssH) => {
        const rect = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : { width: 640 };
        const cssW = Math.max(200, Math.floor(rect.width));
        canvas.style.width = `${cssW}px`;
        canvas.style.height = `${cssH}px`;
        canvas.width = Math.floor(cssW * dpr);
        canvas.height = Math.floor(cssH * dpr);
      };
      if (this.el.minimap && this.el.wave && this.el.ruler) {
        setSize(this.el.minimap, 52);
        setSize(this.el.ruler, 26);
        setSize(this.el.wave, 210);
        this.drawAll();
      }
    }

    drawAll() {
      if (!this.buffer) return;
      this.drawMinimap();
      this.drawRuler();
      this.drawMain();
    }

    drawMinimap() {
      const c = this.el.minimap;
      if (!c || !this.miniPeaks) return;
      const ctx = c.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = c.width;
      const H = c.height;
      const col = getThemeColors();

      ctx.fillStyle = col.miniBg;
      ctx.fillRect(0, 0, W, H);

      // Saved clips tint
      for (const clip of this.savedClips) {
        const x0 = (clip.start / this.duration) * W;
        const x1 = (clip.end / this.duration) * W;
        ctx.fillStyle = col.savedClip;
        ctx.fillRect(x0, 0, Math.max(2, x1 - x0), H);
      }

      // Active selection tint
      const sx0 = (this.selStart / this.duration) * W;
      const sx1 = (this.selEnd / this.duration) * W;
      ctx.fillStyle = col.selFill;
      ctx.fillRect(sx0, 0, Math.max(2, sx1 - sx0), H);

      // Waveform peaks
      const { min, max, bins } = this.miniPeaks;
      const mid = H / 2;
      const amp = H * 0.43;
      const cols = Math.floor(W / dpr);
      for (let x = 0; x < cols; x++) {
        const idx = Math.min(bins - 1, Math.floor((x / cols) * bins));
        const t = (x / cols) * this.duration;
        const inSel = t >= this.selStart && t <= this.selEnd;
        const y0 = mid - max[idx] * amp;
        const y1 = mid - min[idx] * amp;
        ctx.fillStyle = inSel ? col.waveSelRms : col.wavePeak;
        ctx.fillRect(x * dpr, y0, Math.max(1, dpr), Math.max(1.5, y1 - y0));
      }

      // Current viewport window
      const vx0 = (this.viewStart / this.duration) * W;
      const vw = Math.max(6 * dpr, (this.visibleDuration / this.duration) * W);
      ctx.fillStyle = col.viewBoxFill;
      ctx.fillRect(vx0, 0, vw, H);
      ctx.strokeStyle = col.viewBoxStroke;
      ctx.lineWidth = Math.max(1, 1.5 * dpr);
      ctx.strokeRect(vx0 + 0.5, 0.5, Math.min(W - vx0 - 1, vw - 1), H - 1);

      // Playhead
      const px = (this.playhead / this.duration) * W;
      ctx.fillStyle = col.playhead;
      ctx.fillRect(px - dpr * 0.75, 0, dpr * 1.5, H);
    }

    drawRuler() {
      const c = this.el.ruler;
      if (!c || !this.buffer) return;
      const ctx = c.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = c.width;
      const H = c.height;
      const cssW = W / dpr;
      const col = getThemeColors();

      ctx.fillStyle = col.rulerBg;
      ctx.fillRect(0, 0, W, H);

      const vis = this.visibleDuration;
      const step = pickTickStep(vis, cssW);
      const firstTick = Math.ceil(this.viewStart / step) * step;
      const dec = step < 0.1 ? 3 : step < 1 ? 2 : 0;

      ctx.font = `${10.5 * dpr}px "IBM Plex Mono", ui-monospace, monospace`;
      ctx.textBaseline = 'top';
      ctx.strokeStyle = col.rulerTick;
      ctx.fillStyle = col.rulerText;
      ctx.lineWidth = dpr;

      for (let t = firstTick; t <= this.viewStart + vis + step * 0.001; t += step) {
        const x = ((t - this.viewStart) / vis) * W;
        ctx.beginPath();
        ctx.moveTo(x, H * 0.55);
        ctx.lineTo(x, H);
        ctx.stroke();

        const label = dec > 0 ? fmtTime(t, dec) : fmtTime(t, 0);
        if (x < W - 44 * dpr) {
          ctx.fillText(label, x + 4 * dpr, 4 * dpr);
        }
      }

      // Highlight selection span along bottom edge of ruler
      const sx0 = ((this.selStart - this.viewStart) / vis) * W;
      const sx1 = ((this.selEnd - this.viewStart) / vis) * W;
      ctx.fillStyle = col.selStroke;
      ctx.fillRect(sx0, H - 3 * dpr, Math.max(0, sx1 - sx0), 3 * dpr);
    }

    drawMain() {
      const c = this.el.wave;
      if (!c || !this.buffer) return;
      const ctx = c.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = c.width;
      const H = c.height;
      const col = getThemeColors();
      const vis = this.visibleDuration;
      const sr = this.buffer.sampleRate;

      ctx.fillStyle = col.bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle vertical grid lines aligned to ruler ticks
      const step = pickTickStep(vis, W / dpr);
      const firstTick = Math.ceil(this.viewStart / step) * step;
      ctx.strokeStyle = col.grid;
      ctx.lineWidth = 1;
      for (let t = firstTick; t <= this.viewStart + vis; t += step) {
        const x = ((t - this.viewStart) / vis) * W;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }

      // Saved clips subtle background bands
      for (const clip of this.savedClips) {
        const x0 = ((clip.start - this.viewStart) / vis) * W;
        const x1 = ((clip.end - this.viewStart) / vis) * W;
        if (x1 < 0 || x0 > W) continue;
        ctx.fillStyle = col.savedClip;
        ctx.fillRect(x0, 0, Math.max(2, x1 - x0), H);
        ctx.fillStyle = col.savedClipStroke;
        ctx.font = `600 ${10 * dpr}px system-ui, sans-serif`;
        ctx.fillText(clip.name.slice(0, 20), Math.max(4 * dpr, x0 + 5 * dpr), H - 8 * dpr);
      }

      // Channel rendering (combined or split L/R)
      const numCh = this.buffer.numberOfChannels;
      const showSplit = this.splitStereo && numCh >= 2;
      const bands = showSplit
        ? [
            { yMid: H * 0.26, amp: H * 0.21, data: this.buffer.getChannelData(0), label: 'L' },
            { yMid: H * 0.74, amp: H * 0.21, data: this.buffer.getChannelData(1), label: 'R' },
          ]
        : [
            { yMid: H * 0.5, amp: H * 0.43, data: null, label: '' },
          ];

      const ch0 = this.buffer.getChannelData(0);
      const ch1 = numCh > 1 ? this.buffer.getChannelData(1) : null;
      const samplesPerPx = (vis * sr) / Math.max(1, W);
      const colStep = samplesPerPx < 0.7 ? 1 : Math.max(1, Math.round(dpr));
      const drawCols = Math.ceil(W / colStep);

      for (const band of bands) {
        ctx.strokeStyle = col.midLine;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, band.yMid);
        ctx.lineTo(W, band.yMid);
        ctx.stroke();

        if (samplesPerPx < 0.35) {
          // Ultra-zoomed polyline showing exact individual audio samples!
          ctx.lineWidth = 1.6 * dpr;
          const startS = Math.max(0, Math.floor(this.viewStart * sr));
          const endS = Math.min(this.buffer.length - 1, Math.ceil((this.viewStart + vis) * sr));
          ctx.beginPath();
          let started = false;
          for (let i = startS; i <= endS; i++) {
            const t = i / sr;
            const x = ((t - this.viewStart) / vis) * W;
            const v = band.data ? band.data[i] : (ch1 ? (ch0[i] + ch1[i]) * 0.5 : ch0[i]);
            const y = band.yMid - v * band.amp;
            if (!started) { ctx.moveTo(x, y); started = true; }
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = col.waveSelRms;
          ctx.stroke();

          // Tiny dots at zero crossings when deeply zoomed
          for (let i = startS; i <= endS; i++) {
            const t = i / sr;
            const x = ((t - this.viewStart) / vis) * W;
            const v = band.data ? band.data[i] : (ch1 ? (ch0[i] + ch1[i]) * 0.5 : ch0[i]);
            const y = band.yMid - v * band.amp;
            const inSel = t >= this.selStart && t <= this.selEnd;
            ctx.fillStyle = inSel ? col.selStroke : col.wavePeak;
            ctx.beginPath();
            ctx.arc(x, y, 2.2 * dpr, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // True peak + RMS audiogram bars computed directly from raw PCM at current zoom
          for (let xIdx = 0; xIdx < drawCols; xIdx++) {
            const px = xIdx * colStep;
            const t0 = this.viewStart + (px / W) * vis;
            const t1 = this.viewStart + ((px + colStep) / W) * vis;
            const i0 = clamp(Math.floor(t0 * sr), 0, this.buffer.length - 1);
            const i1 = clamp(Math.ceil(t1 * sr), i0 + 1, this.buffer.length);
            const stride = Math.max(1, Math.floor((i1 - i0) / 96));

            let peakLo = 0;
            let peakHi = 0;
            let sqSum = 0;
            let count = 0;

            for (let i = i0; i < i1; i += stride) {
              const v = band.data ? band.data[i] : (ch1 ? (ch0[i] + ch1[i]) * 0.5 : ch0[i]);
              if (v < peakLo) peakLo = v;
              if (v > peakHi) peakHi = v;
              sqSum += v * v;
              count++;
            }
            const rms = count > 0 ? Math.sqrt(sqSum / count) : 0;
            const inSel = t1 >= this.selStart && t0 <= this.selEnd;

            // Outer peak envelope
            const yTop = band.yMid - peakHi * band.amp;
            const yBot = band.yMid - peakLo * band.amp;
            ctx.fillStyle = inSel ? col.waveSelPeak : col.wavePeak;
            ctx.fillRect(px, yTop, Math.max(1, colStep - (colStep > 1 ? 0.5 : 0)), Math.max(1.5, yBot - yTop));

            // Inner RMS energy bar (gives rich audiogram look)
            const rH = Math.max(1, rms * band.amp * 1.45);
            ctx.fillStyle = inSel ? col.waveSelRms : col.waveRms;
            ctx.fillRect(px, band.yMid - rH, Math.max(1, colStep - (colStep > 1 ? 0.5 : 0)), rH * 2);
          }
        }

        if (band.label) {
          ctx.fillStyle = col.rulerText;
          ctx.font = `700 ${11 * dpr}px "IBM Plex Mono", monospace`;
          ctx.fillText(band.label, 8 * dpr, band.yMid - band.amp + 12 * dpr);
        }
      }

      // Dim unselected left/right regions
      const sx0 = ((this.selStart - this.viewStart) / vis) * W;
      const sx1 = ((this.selEnd - this.viewStart) / vis) * W;

      ctx.fillStyle = col.dimOverlay;
      if (sx0 > 0) ctx.fillRect(0, 0, Math.min(W, sx0), H);
      if (sx1 < W) ctx.fillRect(Math.max(0, sx1), 0, W - Math.max(0, sx1), H);

      // Selected tint + fade envelope curve
      if (sx1 > 0 && sx0 < W) {
        ctx.fillStyle = col.selFill;
        ctx.fillRect(Math.max(0, sx0), 0, Math.min(W, sx1) - Math.max(0, sx0), H);

        const selDur = Math.max(0.001, this.selEnd - this.selStart);
        const fiSec = Math.min(selDur / 2, this.fadeInMs / 1000);
        const foSec = Math.min(selDur / 2, this.fadeOutMs / 1000);
        if (fiSec > 0 || foSec > 0) {
          ctx.strokeStyle = col.fadeCurve;
          ctx.lineWidth = 1.6 * dpr;
          ctx.setLineDash([4 * dpr, 3 * dpr]);
          if (fiSec > 0) {
            const xEndFi = ((this.selStart + fiSec - this.viewStart) / vis) * W;
            ctx.beginPath();
            ctx.moveTo(sx0, H * 0.94);
            ctx.lineTo(xEndFi, H * 0.08);
            ctx.stroke();
          }
          if (foSec > 0) {
            const xStartFo = ((this.selEnd - foSec - this.viewStart) / vis) * W;
            ctx.beginPath();
            ctx.moveTo(xStartFo, H * 0.08);
            ctx.lineTo(sx1, H * 0.94);
            ctx.stroke();
          }
          ctx.setLineDash([]);
        }
      }

      // Draw IN / OUT Handles
      const drawHandle = (x, label, isStart) => {
        if (x < -20 * dpr || x > W + 20 * dpr) return;
        ctx.strokeStyle = col.selStroke;
        ctx.lineWidth = 2.5 * dpr;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();

        // Top grip pill
        const pw = 34 * dpr;
        const ph = 20 * dpr;
        const px = isStart ? x : x - pw;
        ctx.fillStyle = col.selStroke;
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(px, 0, pw, ph, [0, 0, 5 * dpr, 5 * dpr]);
        } else {
          ctx.rect(px, 0, pw, ph);
        }
        ctx.fill();

        ctx.fillStyle = col.handleText;
        ctx.font = `700 ${10 * dpr}px "IBM Plex Mono", ui-monospace, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, px + pw / 2, ph / 2 + 0.5 * dpr);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
      };

      drawHandle(sx0, 'IN', true);
      drawHandle(sx1, 'OUT', false);

      // Playhead line + subtle glow
      const phX = ((this.playhead - this.viewStart) / vis) * W;
      if (phX >= -2 && phX <= W + 2) {
        ctx.strokeStyle = col.playheadGlow;
        ctx.lineWidth = 5 * dpr;
        ctx.beginPath();
        ctx.moveTo(phX, 0);
        ctx.lineTo(phX, H);
        ctx.stroke();

        ctx.strokeStyle = col.playhead;
        ctx.lineWidth = 1.8 * dpr;
        ctx.beginPath();
        ctx.moveTo(phX, 0);
        ctx.lineTo(phX, H);
        ctx.stroke();
      }
    }

    startRenderLoop() {
      const tick = () => {
        if (this.playing && this.buffer) {
          this.playhead = this.computeLivePlayhead();
          if (this.followPlayhead && this.zoom > 1.05) {
            const visEnd = this.viewStart + this.visibleDuration;
            if (this.playhead > visEnd - this.visibleDuration * 0.08 || this.playhead < this.viewStart) {
              this.viewStart = this.clampViewStart(this.playhead - this.visibleDuration * 0.2);
              this.syncPanSlider();
            }
          }
          this.updateClock();
          this.syncVideo(false);
          this.drawAll();
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
  }

  function init() {
    const mount = document.getElementById('audio-clipper-mount');
    if (!mount || mount.dataset.mounted === '1') return;
    mount.dataset.mounted = '1';
    window.__hivlyAudioClipper = new AudioClipperStudio(mount);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
