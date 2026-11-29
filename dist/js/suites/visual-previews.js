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

  function setupLyricVideoStudio(area) {
    const canvas = area.querySelector('#lvr-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Controls
    const aspectSelect = area.querySelector('#lvr-aspect');
    const audioFileInput = area.querySelector('#lvr-audio-file');
    const sampleAudioBtn = area.querySelector('#lvr-sample-audio-btn');
    const audioNameSpan = area.querySelector('#lvr-audio-name');
    const audioDurSpan = area.querySelector('#lvr-audio-duration');
    const imageFilesInput = area.querySelector('#lvr-image-files');
    const demoImagesBtn = area.querySelector('#lvr-demo-images-btn');
    const imgCountSpan = area.querySelector('#lvr-img-count');
    const thumbnailsDiv = area.querySelector('#lvr-thumbnails');
    const transitionSelect = area.querySelector('#lvr-transition');
    const slideDurInput = area.querySelector('#lvr-slide-dur');
    const slideDurVal = area.querySelector('#lvr-slide-dur-val');
    const textModeSelect = area.querySelector('#lvr-text-mode');
    const lyricsTextarea = area.querySelector('#lvr-lyrics-text');
    const wordCountSpan = area.querySelector('#lvr-word-count');
    const textSpeedSelect = area.querySelector('#lvr-text-speed');
    const fontFamilySelect = area.querySelector('#lvr-font-family');
    const fontSizeInput = area.querySelector('#lvr-font-size');
    const fontSizeVal = area.querySelector('#lvr-font-size-val');
    const uppercaseCheck = area.querySelector('#lvr-uppercase');
    const vignetteCheck = area.querySelector('#lvr-vignette');
    const scrubber = area.querySelector('#lvr-scrubber');
    const timeCurSpan = area.querySelector('#lvr-time-cur');
    const timeTotalSpan = area.querySelector('#lvr-time-total');
    const playBtn = area.querySelector('#lvr-play-btn');
    const playIcon = area.querySelector('#lvr-play-icon');
    const playText = area.querySelector('#lvr-play-text');
    const restartBtn = area.querySelector('#lvr-restart-btn');
    const exportBtn = area.querySelector('#lvr-export-btn');
    const exportOverlay = area.querySelector('#lvr-export-overlay');
    const exportStatus = area.querySelector('#lvr-export-status');
    const exportBar = area.querySelector('#lvr-export-bar');

    // State
    let images = []; // array of Image objects
    let audioCtx = null;
    let audioBuffer = null;
    let audioDuration = 16.0;
    let audioSourceNode = null;
    let isPlaying = false;
    let currentTime = 0;
    let playStartCtxTime = 0;
    let animFrameId = null;
    let lyricPos = { x: 0.5, y: 0.5 };
    let lyricLowerPos = { x: 0.5, y: 0.82 };
    let lyricColor = '#ffffff';
    let lyricStroke = '#000000';
    let isDraggingLyric = false;

    const LVR_TPLS = [
      { name: 'Classic White', fill: '#ffffff', stroke: '#000000', mode: 'flash' },
      { name: 'Honeycomb Gold', fill: '#fbbb1f', stroke: '#120f08', mode: 'flash' },
      { name: 'Neon Cyan', fill: '#22d3ee', stroke: '#083344', mode: 'flash' },
      { name: 'Cutout Mask', fill: '#ffffff', stroke: '#ffffff', mode: 'cutout' },
      { name: 'Subtitle Pill', fill: '#ffffff', stroke: '#000000', mode: 'subtitle' },
      { name: 'Sunset Coral', fill: '#fb7185', stroke: '#4c0519', mode: 'flash' },
      { name: 'Mint Glow', fill: '#34d399', stroke: '#022c22', mode: 'flash' },
      { name: 'Electric Blue', fill: '#60a5fa', stroke: '#0f172a', mode: 'flash' },
      { name: 'Violet Pop', fill: '#c084fc', stroke: '#2e1065', mode: 'flash' },
      { name: 'Cinema Amber', fill: '#fde047', stroke: '#000000', mode: 'subtitle' },
      { name: 'Crimson Bold', fill: '#f87171', stroke: '#450a0a', mode: 'flash' },
      { name: 'Lime Energy', fill: '#a3e635', stroke: '#14532d', mode: 'flash' },
      { name: 'Warm Cream', fill: '#fef3c7', stroke: '#451a03', mode: 'subtitle' },
      { name: 'Sky Ice', fill: '#bae6fd', stroke: '#0c4a6e', mode: 'flash' },
      { name: 'Rose Pink', fill: '#f472b6', stroke: '#500724', mode: 'flash' },
      { name: 'Minimal Mono', fill: '#e2e8f0', stroke: '#0f172a', mode: 'subtitle' }
    ];

    if (fontFamilySelect && !area.querySelector('#lvr-tpl-grid')) {
      const wrap = document.createElement('div');
      wrap.id = 'lvr-tpl-grid';
      wrap.className = 'mt-3 space-y-1.5';
      wrap.innerHTML = `
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Lyric Templates (${LVR_TPLS.length})</span>
          <span class="text-[10px] text-[var(--muted)]">Drag lyric text on video preview</span>
        </div>
        <div class="grid grid-cols-4 gap-1.5">
          ${LVR_TPLS.map((t, i) => `<button type="button" class="lvr-tpl-btn rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2 py-1 text-[10px] font-bold truncate cursor-pointer" data-idx="${i}" style="color:${t.fill};background:${t.stroke}">${t.name}</button>`).join('')}
        </div>
      `;
      fontFamilySelect.parentElement?.parentElement?.after(wrap);
      wrap.querySelectorAll('.lvr-tpl-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const t = LVR_TPLS[Number(btn.dataset.idx)];
          if (!t) return;
          lyricColor = t.fill;
          lyricStroke = t.stroke;
          if (textModeSelect) textModeSelect.value = t.mode;
          render(currentTime);
        });
      });
    }

    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'move';
    canvas.addEventListener('pointerdown', (e) => {
      isDraggingLyric = true;
      const r = canvas.getBoundingClientRect();
      const nx = Math.max(0.1, Math.min(0.9, (e.clientX - r.left) / Math.max(1, r.width)));
      const ny = Math.max(0.1, Math.min(0.9, (e.clientY - r.top) / Math.max(1, r.height)));
      if ((textModeSelect?.value || 'flash') === 'subtitle') lyricLowerPos = { x: nx, y: ny };
      else lyricPos = { x: nx, y: ny };
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      render(currentTime);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!isDraggingLyric) return;
      const r = canvas.getBoundingClientRect();
      const nx = Math.max(0.1, Math.min(0.9, (e.clientX - r.left) / Math.max(1, r.width)));
      const ny = Math.max(0.1, Math.min(0.9, (e.clientY - r.top) / Math.max(1, r.height)));
      if ((textModeSelect?.value || 'flash') === 'subtitle') lyricLowerPos = { x: nx, y: ny };
      else lyricPos = { x: nx, y: ny };
      render(currentTime);
    });
    const endLvrDrag = () => { isDraggingLyric = false; };
    canvas.addEventListener('pointerup', endLvrDrag);
    canvas.addEventListener('pointercancel', endLvrDrag);

    // Canvas resolution presets
    function updateCanvasResolution() {
      const mode = aspectSelect ? aspectSelect.value : '9:16';
      if (mode === '9:16') {
        canvas.width = 720;
        canvas.height = 1280;
      } else if (mode === '16:9') {
        canvas.width = 1280;
        canvas.height = 720;
      } else {
        canvas.width = 1080;
        canvas.height = 1080;
      }
      render(currentTime);
    }

    function formatTime(secs) {
      const s = Math.max(0, Math.floor(secs));
      const m = Math.floor(s / 60);
      const rem = s % 60;
      return String(m).padStart(2, '0') + ':' + String(rem).padStart(2, '0');
    }

    // Generate 3 high-quality cinematic demo images on offscreen canvas
    function generateDemoImages() {
      images = [];
      const presets = [
        // 1. Midnight Muscle Car with Headlights in Fog
        (c, cx) => {
          c.width = 1080; c.height = 1080;
          const bgGrad = cx.createRadialGradient(540, 500, 50, 540, 540, 700);
          bgGrad.addColorStop(0, '#111827');
          bgGrad.addColorStop(0.5, '#090d16');
          bgGrad.addColorStop(1, '#000000');
          cx.fillStyle = bgGrad;
          cx.fillRect(0, 0, 1080, 1080);

          // Ground reflection
          const gGrad = cx.createLinearGradient(0, 700, 0, 1080);
          gGrad.addColorStop(0, 'rgba(30, 58, 138, 0.25)');
          gGrad.addColorStop(1, '#000000');
          cx.fillStyle = gGrad;
          cx.fillRect(0, 700, 1080, 380);

          // Car Body Silhouette
          cx.fillStyle = '#0f172a';
          cx.beginPath();
          cx.moveTo(220, 700);
          cx.bezierCurveTo(240, 560, 380, 520, 540, 520);
          cx.bezierCurveTo(700, 520, 840, 560, 860, 700);
          cx.lineTo(880, 760);
          cx.lineTo(200, 760);
          cx.closePath();
          cx.fill();

          // Glowing Headlights (Cyan/Blue)
          cx.shadowColor = '#06b6d4';
          cx.shadowBlur = 40;
          cx.fillStyle = '#22d3ee';
          // Left light
          cx.beginPath();
          cx.ellipse(340, 620, 55, 14, -0.15, 0, Math.PI * 2);
          cx.fill();
          // Right light
          cx.beginPath();
          cx.ellipse(740, 620, 55, 14, 0.15, 0, Math.PI * 2);
          cx.fill();
          cx.shadowBlur = 0;
        },
        // 2. Cyberpunk Neon Grid Horizon
        (c, cx) => {
          c.width = 1080; c.height = 1080;
          const sky = cx.createLinearGradient(0, 0, 0, 650);
          sky.addColorStop(0, '#1e1b4b');
          sky.addColorStop(0.6, '#4c1d95');
          sky.addColorStop(1, '#831843');
          cx.fillStyle = sky;
          cx.fillRect(0, 0, 1080, 650);

          // Neon Sun
          cx.shadowColor = '#f43f5e';
          cx.shadowBlur = 50;
          cx.fillStyle = '#fb7185';
          cx.beginPath();
          cx.arc(540, 480, 140, 0, Math.PI * 2);
          cx.fill();
          cx.shadowBlur = 0;

          // Horizon Floor & Grid
          cx.fillStyle = '#090514';
          cx.fillRect(0, 650, 1080, 430);
          cx.strokeStyle = '#c026d3';
          cx.lineWidth = 2;
          for (let x = -200; x <= 1280; x += 80) {
            cx.beginPath();
            cx.moveTo(540, 650);
            cx.lineTo(x, 1080);
            cx.stroke();
          }
          for (let y = 650; y <= 1080; y += 40) {
            cx.beginPath();
            cx.moveTo(0, y);
            cx.lineTo(1080, y);
            cx.stroke();
          }
        },
        // 3. Twilight Mountain Horizon
        (c, cx) => {
          c.width = 1080; c.height = 1080;
          const grad = cx.createLinearGradient(0, 0, 0, 750);
          grad.addColorStop(0, '#0c1a2c');
          grad.addColorStop(0.4, '#1d3557');
          grad.addColorStop(0.7, '#e63946');
          grad.addColorStop(1, '#f1faee');
          cx.fillStyle = grad;
          cx.fillRect(0, 0, 1080, 750);

          // Mountain Silhouettes
          cx.fillStyle = '#08111e';
          cx.beginPath();
          cx.moveTo(0, 750);
          cx.lineTo(180, 520);
          cx.lineTo(360, 620);
          cx.lineTo(540, 460);
          cx.lineTo(760, 610);
          cx.lineTo(920, 510);
          cx.lineTo(1080, 750);
          cx.closePath();
          cx.fill();

          // Dark lake reflection
          cx.fillStyle = '#050b14';
          cx.fillRect(0, 750, 1080, 330);
        }
      ];

      presets.forEach((fn, idx) => {
        const off = document.createElement('canvas');
        fn(off, off.getContext('2d'));
        const img = new Image();
        img.src = off.toDataURL('image/jpeg', 0.9);
        img.onload = () => {
          images.push(img);
          updateThumbnails();
          if (idx === 0) render(currentTime);
        };
      });
    }

    function updateThumbnails() {
      if (!thumbnailsDiv) return;
      thumbnailsDiv.innerHTML = '';
      if (imgCountSpan) imgCountSpan.textContent = String(images.length);

      images.forEach((img, idx) => {
        const thumb = document.createElement('div');
        thumb.className = 'relative shrink-0 w-12 h-12 rounded-lg border-2 border-[var(--rule)] overflow-hidden group shadow-sm bg-black';
        thumb.innerHTML = `
          <img src="${img.src}" class="w-full h-full object-cover"/>
          <button type="button" class="absolute inset-0 bg-red-600/80 text-white font-bold text-xs opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity" title="Remove slide">✕</button>
        `;
        thumb.querySelector('button').onclick = (e) => {
          e.stopPropagation();
          images.splice(idx, 1);
          updateThumbnails();
          render(currentTime);
        };
        thumbnailsDiv.appendChild(thumb);
      });
    }

    // Synthesize a punchy 16-second Phonk / Trap beat using Web Audio API
    function generateSampleBeat() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();

      const sampleRate = audioCtx.sampleRate;
      const totalSecs = 16;
      const numSamples = sampleRate * totalSecs;
      const buffer = audioCtx.createBuffer(2, numSamples, sampleRate);
      const chL = buffer.getChannelData(0);
      const chR = buffer.getChannelData(1);

      const bpm = 120;
      const beatLen = 60 / bpm; // 0.5s per quarter note
      const totalBeats = totalSecs / beatLen; // 32 beats

      for (let b = 0; b < totalBeats; b++) {
        const tStart = b * beatLen;
        const sStart = Math.floor(tStart * sampleRate);

        // Kick on beat 0, 2, 4... (with syncopations)
        const isKick = (b % 4 === 0) || (b % 4 === 2.5);
        if (isKick) {
          const kickSamples = Math.floor(0.25 * sampleRate);
          for (let i = 0; i < kickSamples && (sStart + i) < numSamples; i++) {
            const frac = i / kickSamples;
            const freq = 120 * Math.exp(-frac * 14) + 40;
            const val = Math.sin(2 * Math.PI * freq * (i / sampleRate)) * (1 - frac) * 0.75;
            chL[sStart + i] += val;
            chR[sStart + i] += val;
          }
        }

        // Snare / Clap on beat 1, 3
        const isSnare = (b % 2 === 1);
        if (isSnare) {
          const snareSamples = Math.floor(0.2 * sampleRate);
          for (let i = 0; i < snareSamples && (sStart + i) < numSamples; i++) {
            const frac = i / snareSamples;
            const noise = (Math.random() * 2 - 1) * Math.exp(-frac * 9) * 0.45;
            const body = Math.sin(2 * Math.PI * 180 * (i / sampleRate)) * (1 - frac) * 0.2;
            const val = noise + body;
            chL[sStart + i] += val;
            chR[sStart + i] += val;
          }
        }

        // Hi-Hats on 8th notes
        for (let sub = 0; sub < 2; sub++) {
          const hatStart = Math.floor((tStart + sub * (beatLen / 2)) * sampleRate);
          const hatSamples = Math.floor(0.04 * sampleRate);
          for (let i = 0; i < hatSamples && (hatStart + i) < numSamples; i++) {
            const frac = i / hatSamples;
            const noise = (Math.random() * 2 - 1) * (1 - frac) * 0.18;
            chL[hatStart + i] += noise;
            chR[hatStart + i] += noise;
          }
        }

        // 808 Sub-bass pulse
        const bassFreq = [55, 55, 65, 49][Math.floor(b / 8) % 4];
        const bassSamples = Math.floor(beatLen * sampleRate);
        for (let i = 0; i < bassSamples && (sStart + i) < numSamples; i++) {
          const frac = i / bassSamples;
          const val = Math.sin(2 * Math.PI * bassFreq * (i / sampleRate)) * (1 - frac * 0.5) * 0.35;
          chL[sStart + i] += val;
          chR[sStart + i] += val;
        }
      }

      audioBuffer = buffer;
      audioDuration = totalSecs;
      if (audioNameSpan) audioNameSpan.textContent = 'Synth Phonk Beat (120 BPM)';
      if (audioDurSpan) audioDurSpan.textContent = formatTime(totalSecs);
      if (timeTotalSpan) timeTotalSpan.textContent = formatTime(totalSecs);
      if (scrubber) scrubber.max = totalSecs;
    }

    // Parse lyrics lines
    function getLyricsList() {
      const raw = lyricsTextarea ? lyricsTextarea.value : '';
      const lines = raw.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      if (lines.length) return lines;
      return ['REALLY', "DON'T", 'THINK', 'FIND', 'ELSE', 'NEW', 'YOU', 'AND'];
    }

    function updateLyricsStats() {
      const list = getLyricsList();
      if (wordCountSpan) wordCountSpan.textContent = `${list.length} item${list.length === 1 ? '' : 's'}`;
    }

    // Main Canvas Render
    function render(t) {
      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      // Background fill
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, W, H);

      const slideDur = parseFloat(slideDurInput ? slideDurInput.value : '3.0') || 3.0;
      const transitionType = transitionSelect ? transitionSelect.value : 'fade';
      const textMode = textModeSelect ? textModeSelect.value : 'cutout';
      const lyrics = getLyricsList();

      // Draw background image slide
      if (images.length > 0) {
        const slideIndex = Math.floor(t / slideDur) % images.length;
        const nextIndex = (slideIndex + 1) % images.length;
        const slideProgress = (t % slideDur) / slideDur;
        const curImg = images[slideIndex];
        const nextImg = images[nextIndex];

        // Draw image helper with cover aspect ratio & scale
        function drawCover(img, scale = 1, alpha = 1, offsetX = 0) {
          if (!img || !img.complete || img.naturalWidth === 0) return;
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
          const iRatio = img.naturalWidth / img.naturalHeight;
          const cRatio = W / H;
          let dw, dh;
          if (iRatio > cRatio) {
            dh = H * scale;
            dw = dh * iRatio;
          } else {
            dw = W * scale;
            dh = dw / iRatio;
          }
          const dx = (W - dw) / 2 + offsetX;
          const dy = (H - dh) / 2;
          ctx.drawImage(img, dx, dy, dw, dh);
          ctx.restore();
        }

        // Apply transition effects
        if (transitionType === 'kenburns') {
          const kbScale = 1.0 + slideProgress * 0.15;
          const transWindow = 0.25;
          if (slideProgress > (1 - transWindow)) {
            const transP = (slideProgress - (1 - transWindow)) / transWindow;
            drawCover(curImg, kbScale, 1 - transP);
            drawCover(nextImg, 1.0 + transP * 0.05, transP);
          } else {
            drawCover(curImg, kbScale, 1.0);
          }
        } else if (transitionType === 'blackfade') {
          if (slideProgress > 0.8) {
            const transP = (slideProgress - 0.8) / 0.2;
            drawCover(curImg, 1.0, 1 - transP * 2);
          } else if (slideProgress < 0.2) {
            drawCover(curImg, 1.0, slideProgress * 5);
          } else {
            drawCover(curImg, 1.0, 1.0);
          }
        } else if (transitionType === 'slide') {
          if (slideProgress > 0.75) {
            const transP = (slideProgress - 0.75) / 0.25;
            drawCover(curImg, 1.0, 1, -transP * W);
            drawCover(nextImg, 1.0, 1, (1 - transP) * W);
          } else {
            drawCover(curImg, 1.0, 1.0, 0);
          }
        } else {
          // Default Smooth Crossfade
          if (slideProgress > 0.75) {
            const transP = (slideProgress - 0.75) / 0.25;
            drawCover(curImg, 1.0, 1.0);
            drawCover(nextImg, 1.0, transP);
          } else {
            drawCover(curImg, 1.0, 1.0);
          }
        }

        // Vignette effect
        if (vignetteCheck && vignetteCheck.checked && textMode !== 'cutout') {
          const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, W * 0.75);
          vig.addColorStop(0, 'rgba(0,0,0,0)');
          vig.addColorStop(1, 'rgba(0,0,0,0.65)');
          ctx.fillStyle = vig;
          ctx.fillRect(0, 0, W, H);
        }
      }

      // Compute active text word/phrase
      const speedSetting = textSpeedSelect ? textSpeedSelect.value : 'auto';
      let wordDuration = 1.0;
      if (speedSetting === 'auto') {
        wordDuration = lyrics.length ? (audioDuration / lyrics.length) : 1.0;
      } else {
        wordDuration = parseFloat(speedSetting) || 1.0;
      }
      const wordIdx = Math.floor(t / wordDuration) % lyrics.length;
      let text = lyrics[wordIdx] || '';
      if (uppercaseCheck && uppercaseCheck.checked) text = text.toUpperCase();

      const fontSize = parseInt(fontSizeInput ? fontSizeInput.value : '80', 10) || 80;
      const fontFamily = fontFamilySelect ? fontFamilySelect.value : 'Impact, sans-serif';

      // MODE 1: 🔥 TEXT CUTOUT MASK (THE INSTAGRAM REEL EFFECT)
      if (textMode === 'cutout') {
        // Create offscreen mask canvas
        const maskCanvas = document.createElement('canvas');
        maskCanvas.width = W;
        maskCanvas.height = H;
        const mCtx = maskCanvas.getContext('2d');

        // Draw current frame into mask canvas
        mCtx.drawImage(canvas, 0, 0);

        // Apply text cutout mask
        mCtx.globalCompositeOperation = 'destination-in';
        mCtx.font = `900 ${fontSize}px ${fontFamily}`;
        mCtx.textAlign = 'center';
        mCtx.textBaseline = 'middle';
        mCtx.fillStyle = '#ffffff';
        mCtx.fillText(text, W * lyricPos.x, H * lyricPos.y);

        // Clear main canvas to black and draw masked text
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, W, H);
        ctx.drawImage(maskCanvas, 0, 0);

        // Subtle outline for definition
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 3;
        ctx.font = `900 ${fontSize}px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.strokeText(text, W * lyricPos.x, H * lyricPos.y);

      // MODE 2: ✨ KINETIC WORD FLASH (OVERLAY ON BEAT)
      } else if (textMode === 'flash') {
        const wordAge = (t % wordDuration) / wordDuration;
        // Punch scale entry: snaps from 1.25 down to 1.0
        const scale = wordAge < 0.15 ? (1.25 - (wordAge / 0.15) * 0.25) : 1.0;

        ctx.save();
        ctx.translate(W * lyricPos.x, H * lyricPos.y);
        ctx.scale(scale, scale);

        ctx.font = `900 ${fontSize}px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Deep drop shadow
        ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 6;

        // Outline
        ctx.strokeStyle = lyricStroke;
        ctx.lineWidth = 10;
        ctx.strokeText(text, 0, 0);

        // Fill
        ctx.fillStyle = lyricColor;
        ctx.fillText(text, 0, 0);

        ctx.restore();

      // MODE 3: 🎬 CINEMATIC SUBTITLE LOWER THIRD
      } else {
        ctx.save();
        ctx.font = `700 ${Math.round(fontSize * 0.55)}px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const textMetrics = ctx.measureText(text);
        const padX = 28;
        const padY = 16;
        const boxW = textMetrics.width + padX * 2;
        const boxH = Math.round(fontSize * 0.55) + padY * 2;
        const boxX = W * lyricLowerPos.x - boxW / 2;
        const boxY = H * lyricLowerPos.y - boxH / 2;

        // Semi-transparent pill backdrop
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(boxX, boxY, boxW, boxH, 16);
        } else {
          ctx.rect(boxX, boxY, boxW, boxH);
        }
        ctx.fill();

        ctx.fillStyle = lyricColor;
        ctx.fillText(text, W * lyricLowerPos.x, H * lyricLowerPos.y);
        ctx.restore();
      }
    }

    // Playback loop
    function startPlayback() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!audioCtx && AC) audioCtx = new AC();
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();

      if (!audioBuffer) generateSampleBeat();

      if (audioBuffer && audioCtx) {
        audioSourceNode = audioCtx.createBufferSource();
        audioSourceNode.buffer = audioBuffer;
        audioSourceNode.connect(audioCtx.destination);
        const offset = Math.min(currentTime, audioDuration - 0.01);
        audioSourceNode.start(0, offset);
      }

      playStartCtxTime = (audioCtx ? audioCtx.currentTime : 0) - currentTime;
      isPlaying = true;
      if (playIcon) playIcon.textContent = '⏸';
      if (playText) playText.textContent = 'Pause';

      function loop() {
        if (!isPlaying) return;
        const now = (audioCtx ? audioCtx.currentTime : 0);
        currentTime = now - playStartCtxTime;

        if (currentTime >= audioDuration) {
          stopPlayback();
          currentTime = 0;
          render(0);
          updateTimeDisplay();
          return;
        }

        render(currentTime);
        updateTimeDisplay();
        animFrameId = requestAnimationFrame(loop);
      }
      animFrameId = requestAnimationFrame(loop);
    }

    function stopPlayback() {
      isPlaying = false;
      if (animFrameId) cancelAnimationFrame(animFrameId);
      if (audioSourceNode) {
        try { audioSourceNode.stop(); } catch(e) {}
        audioSourceNode = null;
      }
      if (playIcon) playIcon.textContent = '▶';
      if (playText) playText.textContent = 'Play Preview';
    }

    function updateTimeDisplay() {
      if (timeCurSpan) timeCurSpan.textContent = formatTime(currentTime);
      if (scrubber) scrubber.value = currentTime;
    }

    // Export Video (MediaRecorder)
    async function exportVideo() {
      if (isPlaying) stopPlayback();

      if (!audioBuffer) generateSampleBeat();

      if (!window.MediaRecorder) {
        alert('MediaRecorder is not supported in this browser. Please use Chrome, Edge, or Firefox.');
        return;
      }

      const AC = window.AudioContext || window.webkitAudioContext;
      if (!audioCtx && AC) audioCtx = new AC();
      if (audioCtx && audioCtx.state === 'suspended') await audioCtx.resume();

      // Show overlay
      if (exportOverlay) exportOverlay.classList.remove('hidden');
      if (exportStatus) exportStatus.textContent = 'Preparing render stream...';
      if (exportBar) exportBar.style.width = '0%';

      try {
        // Setup audio stream
        const audioDest = audioCtx.createMediaStreamDestination();
        const exportSource = audioCtx.createBufferSource();
        exportSource.buffer = audioBuffer;
        exportSource.connect(audioDest);

        // Setup canvas video stream (30 fps)
        const canvasStream = canvas.captureStream(30);

        // Combined stream
        const combinedStream = new MediaStream([
          ...canvasStream.getVideoTracks(),
          ...audioDest.getAudioTracks()
        ]);

        const mimeTypes = [
          'video/webm;codecs=vp9,opus',
          'video/webm;codecs=vp8,opus',
          'video/webm',
          'video/mp4'
        ];
        let chosenMime = mimeTypes.find(m => MediaRecorder.isTypeSupported(m)) || 'video/webm';

        const recorder = new MediaRecorder(combinedStream, {
          mimeType: chosenMime,
          videoBitsPerSecond: 4500000
        });

        const chunks = [];
        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };

        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: chosenMime });
          const ext = chosenMime.includes('mp4') ? 'mp4' : 'webm';
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `hivly-lyric-reel-${Date.now()}.${ext}`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 10000);

          if (exportOverlay) exportOverlay.classList.add('hidden');
          render(currentTime);
        };

        recorder.start();
        exportSource.start(0);

        const startTime = performance.now();
        const totalMs = audioDuration * 1000;

        function renderExportLoop(now) {
          const elapsed = now - startTime;
          const t = Math.min(elapsed / 1000, audioDuration);
          render(t);

          const percent = Math.min(100, Math.round((elapsed / totalMs) * 100));
          if (exportStatus) exportStatus.textContent = `Rendering Reel... ${percent}%`;
          if (exportBar) exportBar.style.width = `${percent}%`;

          if (elapsed < totalMs) {
            requestAnimationFrame(renderExportLoop);
          } else {
            recorder.stop();
            exportSource.stop();
          }
        }
        requestAnimationFrame(renderExportLoop);

      } catch(err) {
        if (exportOverlay) exportOverlay.classList.add('hidden');
        alert('Export error: ' + err.message);
      }
    }

    // Wire Event Listeners
    if (aspectSelect) aspectSelect.onchange = updateCanvasResolution;

    if (sampleAudioBtn) {
      sampleAudioBtn.onclick = () => {
        if (isPlaying) stopPlayback();
        generateSampleBeat();
        currentTime = 0;
        updateTimeDisplay();
        render(0);
      };
    }

    if (audioFileInput) {
      audioFileInput.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        if (isPlaying) stopPlayback();

        const AC = window.AudioContext || window.webkitAudioContext;
        if (!audioCtx && AC) audioCtx = new AC();

        const reader = new FileReader();
        reader.onload = async (ev) => {
          try {
            const buf = await audioCtx.decodeAudioData(ev.target.result);
            audioBuffer = buf;
            audioDuration = buf.duration;
            if (audioNameSpan) audioNameSpan.textContent = file.name;
            if (audioDurSpan) audioDurSpan.textContent = formatTime(buf.duration);
            if (timeTotalSpan) timeTotalSpan.textContent = formatTime(buf.duration);
            if (scrubber) scrubber.max = buf.duration;
            currentTime = 0;
            updateTimeDisplay();
            render(0);
          } catch (err) {
            if (audioNameSpan) audioNameSpan.textContent = `Unsupported audio (${file.name})`;
            if (audioDurSpan) audioDurSpan.textContent = 'Invalid file';
          }
        };
        reader.readAsArrayBuffer(file);
      };
    }

    if (imageFilesInput) {
      imageFilesInput.onchange = (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        let loaded = 0;
        files.forEach(f => {
          const reader = new FileReader();
          reader.onload = (ev) => {
            const img = new Image();
            img.onload = () => {
              images.push(img);
              loaded++;
              if (loaded === files.length) {
                updateThumbnails();
                render(currentTime);
              }
            };
            img.src = ev.target.result;
          };
          reader.readAsDataURL(f);
        });
      };
    }

    if (demoImagesBtn) {
      demoImagesBtn.onclick = () => {
        generateDemoImages();
      };
    }

    if (transitionSelect) transitionSelect.onchange = () => render(currentTime);

    if (slideDurInput) {
      slideDurInput.oninput = () => {
        if (slideDurVal) slideDurVal.textContent = parseFloat(slideDurInput.value).toFixed(1) + 's';
        render(currentTime);
      };
    }

    if (textModeSelect) textModeSelect.onchange = () => render(currentTime);

    if (lyricsTextarea) {
      lyricsTextarea.oninput = () => {
        updateLyricsStats();
        render(currentTime);
      };
    }

    if (textSpeedSelect) textSpeedSelect.onchange = () => render(currentTime);
    if (fontFamilySelect) fontFamilySelect.onchange = () => render(currentTime);

    if (fontSizeInput) {
      fontSizeInput.oninput = () => {
        if (fontSizeVal) fontSizeVal.textContent = fontSizeInput.value + 'px';
        render(currentTime);
      };
    }

    if (uppercaseCheck) uppercaseCheck.onchange = () => render(currentTime);
    if (vignetteCheck) vignetteCheck.onchange = () => render(currentTime);

    if (scrubber) {
      scrubber.oninput = () => {
        currentTime = parseFloat(scrubber.value) || 0;
        if (timeCurSpan) timeCurSpan.textContent = formatTime(currentTime);
        if (isPlaying) {
          stopPlayback();
          startPlayback();
        } else {
          render(currentTime);
        }
      };
    }

    if (playBtn) {
      playBtn.onclick = () => {
        if (isPlaying) stopPlayback();
        else startPlayback();
      };
    }

    if (restartBtn) {
      restartBtn.onclick = () => {
        stopPlayback();
        currentTime = 0;
        updateTimeDisplay();
        render(0);
      };
    }

    if (exportBtn) {
      exportBtn.onclick = exportVideo;
    }

    // Initialize resolution, demo images, sample audio, and stats
    updateCanvasResolution();
    generateDemoImages();
    generateSampleBeat();
    updateLyricsStats();
  }


  function setupVisualPreviewSuites(ctx) {
    const area = document.getElementById('tool-interactive-area');
    if (!area) return false;

    const island = area.closest('astro-island');
    const slug = (island && island.getAttribute('data-tool')) || ctx.tool || '';
    const path = ctx.path || window.location.pathname;

    // 0. Lyric Video & Audio Slideshow Reel Studio (/video/lyric-video-generator/)
    if (slug === 'lyric-video-generator' || path.includes('lyric-video-generator')) {
      setupLyricVideoStudio(area);
      return true;
    }

    const copyBtnFeedback = (btn, text) => {
      copyText(text, btn);
      const orig = btn.innerHTML;
      btn.innerHTML = 'Copied!';
      btn.classList.add('bg-emerald-600', 'text-white');
      setTimeout(() => {
        btn.innerHTML = orig;
        btn.classList.remove('bg-emerald-600', 'text-white');
      }, 1500);
    };

    // 1. CSS Box Shadow Generator
    if (slug === 'css-box-shadow-generator' || path.includes('css-box-shadow')) {
      area.innerHTML = `
        <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div class="space-y-4 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5">
            <h3 class="text-sm font-bold uppercase tracking-wider text-[var(--muted)]">Shadow Controls</h3>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <div class="flex justify-between text-xs font-semibold mb-1"><span>X Offset</span><span id="bs-x-val" class="font-mono text-emerald-600 dark:text-emerald-400">10px</span></div>
                <input id="bs-x" type="range" min="-50" max="50" value="10" class="w-full accent-[var(--accent)]"/>
              </div>
              <div>
                <div class="flex justify-between text-xs font-semibold mb-1"><span>Y Offset</span><span id="bs-y-val" class="font-mono text-emerald-600 dark:text-emerald-400">10px</span></div>
                <input id="bs-y" type="range" min="-50" max="50" value="10" class="w-full accent-[var(--accent)]"/>
              </div>
              <div>
                <div class="flex justify-between text-xs font-semibold mb-1"><span>Blur Radius</span><span id="bs-b-val" class="font-mono text-emerald-600 dark:text-emerald-400">25px</span></div>
                <input id="bs-b" type="range" min="0" max="100" value="25" class="w-full accent-[var(--accent)]"/>
              </div>
              <div>
                <div class="flex justify-between text-xs font-semibold mb-1"><span>Spread</span><span id="bs-s-val" class="font-mono text-emerald-600 dark:text-emerald-400">0px</span></div>
                <input id="bs-s" type="range" min="-50" max="50" value="0" class="w-full accent-[var(--accent)]"/>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-4 pt-2 border-t border-[var(--rule)]">
              <div>
                <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Shadow Color</label>
                <div class="flex items-center gap-2">
                  <input id="bs-c" type="color" value="#0f172a" class="h-8 w-12 rounded cursor-pointer border border-[var(--rule)] bg-transparent"/>
                  <input id="bs-op" type="range" min="0" max="100" value="25" class="w-24 accent-[var(--accent)]"/>
                  <span id="bs-op-val" class="text-xs font-mono">25%</span>
                </div>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Shadow Type</label>
                <label class="inline-flex items-center gap-2 cursor-pointer mt-1">
                  <input id="bs-inset" type="checkbox" class="rounded accent-[var(--accent)]"/>
                  <span class="text-xs font-semibold">Inset Shadow</span>
                </label>
              </div>
            </div>
          </div>
          <div class="flex flex-col space-y-4">
            <div class="flex-1 min-h-[260px] rounded-2xl border border-[var(--rule)] bg-slate-100 dark:bg-slate-900/60 p-8 flex items-center justify-center relative overflow-hidden">
              <div id="bs-preview-box" class="w-40 h-40 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-bold text-xs text-slate-500 uppercase tracking-wider transition-all duration-75">
                Preview Card
              </div>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3">
              <div class="flex items-center justify-between gap-2 mb-2">
                <span class="text-xs font-bold text-[var(--muted)] uppercase">CSS Code</span>
                <button id="bs-copy-btn" type="button" class="px-3 py-1 text-xs font-semibold rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 transition-all cursor-pointer">Copy CSS</button>
              </div>
              <pre id="bs-code" class="p-2 text-xs font-mono overflow-x-auto text-[var(--ink)] select-all bg-black/5 dark:bg-white/5 rounded-lg"></pre>
            </div>
          </div>
        </div>
      `;

      const x = area.querySelector('#bs-x'), y = area.querySelector('#bs-y'), b = area.querySelector('#bs-b'), s = area.querySelector('#bs-s');
      const c = area.querySelector('#bs-c'), op = area.querySelector('#bs-op'), inset = area.querySelector('#bs-inset');
      const box = area.querySelector('#bs-preview-box'), codeEl = area.querySelector('#bs-code');

      function updateBoxShadow() {
        area.querySelector('#bs-x-val').textContent = x.value + 'px';
        area.querySelector('#bs-y-val').textContent = y.value + 'px';
        area.querySelector('#bs-b-val').textContent = b.value + 'px';
        area.querySelector('#bs-s-val').textContent = s.value + 'px';
        area.querySelector('#bs-op-val').textContent = op.value + '%';

        const r = parseInt(c.value.slice(1, 3), 16), g = parseInt(c.value.slice(3, 5), 16), bl = parseInt(c.value.slice(5, 7), 16);
        const a = (op.value / 100).toFixed(2);
        const rgba = `rgba(${r}, ${g}, ${bl}, ${a})`;
        const cssVal = `${inset.checked ? 'inset ' : ''}${x.value}px ${y.value}px ${b.value}px ${s.value}px ${rgba}`;

        box.style.boxShadow = cssVal;
        codeEl.textContent = `box-shadow: ${cssVal};\\n-webkit-box-shadow: ${cssVal};`;
      }

      [x, y, b, s, c, op, inset].forEach(el => el.addEventListener('input', updateBoxShadow));
      area.querySelector('#bs-copy-btn').onclick = () => copyBtnFeedback(area.querySelector('#bs-copy-btn'), codeEl.textContent);
      updateBoxShadow();
      return true;
    }

    // 2. CSS Gradient Generator
    if (slug === 'css-gradient-generator' || path.includes('css-gradient')) {
      area.innerHTML = `
        <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div class="space-y-4 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5">
            <h3 class="text-sm font-bold uppercase tracking-wider text-[var(--muted)]">Gradient Builder</h3>
            <div class="flex items-center gap-3">
              <button id="grad-linear-btn" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)] cursor-pointer">Linear</button>
              <button id="grad-radial-btn" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-[var(--rule)] bg-[var(--bg)] text-[var(--muted)] cursor-pointer">Radial</button>
            </div>
            <div id="grad-angle-row">
              <div class="flex justify-between text-xs font-semibold mb-1"><span>Angle</span><span id="grad-angle-val" class="font-mono text-emerald-600 dark:text-emerald-400">135°</span></div>
              <input id="grad-angle" type="range" min="0" max="360" value="135" class="w-full accent-[var(--accent)]"/>
            </div>
            <div class="grid grid-cols-3 gap-3">
              <div>
                <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Color 1</label>
                <input id="grad-c1" type="color" value="#6366f1" class="h-8 w-full rounded border border-[var(--rule)] cursor-pointer"/>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Color 2</label>
                <input id="grad-c2" type="color" value="#ec4899" class="h-8 w-full rounded border border-[var(--rule)] cursor-pointer"/>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Color 3</label>
                <input id="grad-c3" type="color" value="#f59e0b" class="h-8 w-full rounded border border-[var(--rule)] cursor-pointer"/>
              </div>
            </div>
            <div class="pt-2 border-t border-[var(--rule)]">
              <p class="text-xs font-semibold text-[var(--muted)] mb-2">Curated Presets</p>
              <div class="flex flex-wrap gap-2">
                <button type="button" class="grad-pre px-2.5 py-1 rounded text-xs font-semibold border border-[var(--rule)]" data-c1="#f12711" data-c2="#f5af19" data-c3="#ff416c">Sunset</button>
                <button type="button" class="grad-pre px-2.5 py-1 rounded text-xs font-semibold border border-[var(--rule)]" data-c1="#2b5876" data-c2="#4e4376" data-c3="#00f2fe">Ocean</button>
                <button type="button" class="grad-pre px-2.5 py-1 rounded text-xs font-semibold border border-[var(--rule)]" data-c1="#11998e" data-c2="#38ef7d" data-c3="#0575e6">Emerald</button>
                <button type="button" class="grad-pre px-2.5 py-1 rounded text-xs font-semibold border border-[var(--rule)]" data-c1="#8a2387" data-c2="#e94057" data-c3="#f27121">Neon Fire</button>
              </div>
            </div>
          </div>
          <div class="flex flex-col space-y-4">
            <div id="grad-preview" class="flex-1 min-h-[260px] rounded-2xl border border-[var(--rule)] shadow-sm flex items-center justify-center text-white font-black text-lg uppercase tracking-widest drop-shadow">
              Live Gradient
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3">
              <div class="flex items-center justify-between gap-2 mb-2">
                <span class="text-xs font-bold text-[var(--muted)] uppercase">CSS Code</span>
                <button id="grad-copy-btn" type="button" class="px-3 py-1 text-xs font-semibold rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 transition-all cursor-pointer">Copy CSS</button>
              </div>
              <pre id="grad-code" class="p-2 text-xs font-mono overflow-x-auto text-[var(--ink)] select-all bg-black/5 dark:bg-white/5 rounded-lg"></pre>
            </div>
          </div>
        </div>
      `;

      let isLinear = true;
      const angle = area.querySelector('#grad-angle'), c1 = area.querySelector('#grad-c1'), c2 = area.querySelector('#grad-c2'), c3 = area.querySelector('#grad-c3');
      const box = area.querySelector('#grad-preview'), codeEl = area.querySelector('#grad-code');
      const btnLin = area.querySelector('#grad-linear-btn'), btnRad = area.querySelector('#grad-radial-btn');

      function updateGradient() {
        area.querySelector('#grad-angle-val').textContent = angle.value + '°';
        const cssVal = isLinear
          ? `linear-gradient(${angle.value}deg, ${c1.value} 0%, ${c2.value} 50%, ${c3.value} 100%)`
          : `radial-gradient(circle at center, ${c1.value} 0%, ${c2.value} 60%, ${c3.value} 100%)`;

        box.style.background = cssVal;
        codeEl.textContent = `background: ${cssVal};`;
      }

      btnLin.onclick = () => { isLinear = true; btnLin.className = 'px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)]'; btnRad.className = 'px-3 py-1.5 rounded-lg text-xs font-bold border border-[var(--rule)] bg-[var(--bg)] text-[var(--muted)]'; area.querySelector('#grad-angle-row').style.display = 'block'; updateGradient(); };
      btnRad.onclick = () => { isLinear = false; btnRad.className = 'px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)]'; btnLin.className = 'px-3 py-1.5 rounded-lg text-xs font-bold border border-[var(--rule)] bg-[var(--bg)] text-[var(--muted)]'; area.querySelector('#grad-angle-row').style.display = 'none'; updateGradient(); };

      [angle, c1, c2, c3].forEach(el => el.addEventListener('input', updateGradient));
      area.querySelectorAll('.grad-pre').forEach(b => {
        b.onclick = () => {
          c1.value = b.dataset.c1;
          c2.value = b.dataset.c2;
          c3.value = b.dataset.c3;
          updateGradient();
        };
      });
      area.querySelector('#grad-copy-btn').onclick = () => copyBtnFeedback(area.querySelector('#grad-copy-btn'), codeEl.textContent);
      updateGradient();
      return true;
    }

    // 3. CSS Border Radius Generator
    if (slug === 'css-border-radius-generator' || path.includes('css-border-radius')) {
      area.innerHTML = `
        <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div class="space-y-4 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5">
            <h3 class="text-sm font-bold uppercase tracking-wider text-[var(--muted)]">Corner Radii</h3>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <div class="flex justify-between text-xs font-semibold mb-1"><span>Top Left</span><span id="br-tl-val" class="font-mono text-emerald-600 dark:text-emerald-400">20px</span></div>
                <input id="br-tl" type="range" min="0" max="100" value="20" class="w-full accent-[var(--accent)]"/>
              </div>
              <div>
                <div class="flex justify-between text-xs font-semibold mb-1"><span>Top Right</span><span id="br-tr-val" class="font-mono text-emerald-600 dark:text-emerald-400">20px</span></div>
                <input id="br-tr" type="range" min="0" max="100" value="20" class="w-full accent-[var(--accent)]"/>
              </div>
              <div>
                <div class="flex justify-between text-xs font-semibold mb-1"><span>Bottom Right</span><span id="br-br-val" class="font-mono text-emerald-600 dark:text-emerald-400">20px</span></div>
                <input id="br-br" type="range" min="0" max="100" value="20" class="w-full accent-[var(--accent)]"/>
              </div>
              <div>
                <div class="flex justify-between text-xs font-semibold mb-1"><span>Bottom Left</span><span id="br-bl-val" class="font-mono text-emerald-600 dark:text-emerald-400">20px</span></div>
                <input id="br-bl" type="range" min="0" max="100" value="20" class="w-full accent-[var(--accent)]"/>
              </div>
            </div>
            <div class="pt-2 border-t border-[var(--rule)] flex items-center justify-between">
              <label class="inline-flex items-center gap-2 cursor-pointer">
                <input id="br-sync" type="checkbox" class="rounded accent-[var(--accent)]"/>
                <span class="text-xs font-semibold">Sync all corners</span>
              </label>
              <div class="flex gap-2">
                <button type="button" class="br-pre px-2.5 py-1 rounded text-xs font-semibold border border-[var(--rule)]" data-val="50%">Circle</button>
                <button type="button" class="br-pre px-2.5 py-1 rounded text-xs font-semibold border border-[var(--rule)]" data-val="12px">Subtle</button>
                <button type="button" class="br-pre px-2.5 py-1 rounded text-xs font-semibold border border-[var(--rule)]" data-val="9999px">Pill</button>
              </div>
            </div>
          </div>
          <div class="flex flex-col space-y-4">
            <div class="flex-1 min-h-[260px] rounded-2xl border border-[var(--rule)] bg-slate-100 dark:bg-slate-900/60 p-8 flex items-center justify-center">
              <div id="br-preview-box" class="w-48 h-48 bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-bold text-xs uppercase tracking-wider shadow-lg transition-all duration-75">
                Shape Preview
              </div>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3">
              <div class="flex items-center justify-between gap-2 mb-2">
                <span class="text-xs font-bold text-[var(--muted)] uppercase">CSS Code</span>
                <button id="br-copy-btn" type="button" class="px-3 py-1 text-xs font-semibold rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 transition-all cursor-pointer">Copy CSS</button>
              </div>
              <pre id="br-code" class="p-2 text-xs font-mono overflow-x-auto text-[var(--ink)] select-all bg-black/5 dark:bg-white/5 rounded-lg"></pre>
            </div>
          </div>
        </div>
      `;

      const tl = area.querySelector('#br-tl'), tr = area.querySelector('#br-tr'), br = area.querySelector('#br-br'), bl = area.querySelector('#br-bl');
      const sync = area.querySelector('#br-sync'), box = area.querySelector('#br-preview-box'), codeEl = area.querySelector('#br-code');

      function updateBorderRadius(e) {
        if (sync.checked && e && e.target) {
          const v = e.target.value;
          tl.value = tr.value = br.value = bl.value = v;
        }
        area.querySelector('#br-tl-val').textContent = tl.value + 'px';
        area.querySelector('#br-tr-val').textContent = tr.value + 'px';
        area.querySelector('#br-br-val').textContent = br.value + 'px';
        area.querySelector('#br-bl-val').textContent = bl.value + 'px';

        const cssVal = `${tl.value}px ${tr.value}px ${br.value}px ${bl.value}px`;
        box.style.borderRadius = cssVal;
        codeEl.textContent = `border-radius: ${cssVal};\\n-webkit-border-radius: ${cssVal};`;
      }

      [tl, tr, br, bl].forEach(el => el.addEventListener('input', updateBorderRadius));
      area.querySelectorAll('.br-pre').forEach(b => {
        b.onclick = () => {
          const v = parseInt(b.dataset.val, 10) || 50;
          tl.value = tr.value = br.value = bl.value = v;
          updateBorderRadius();
        };
      });
      area.querySelector('#br-copy-btn').onclick = () => copyBtnFeedback(area.querySelector('#br-copy-btn'), codeEl.textContent);
      updateBorderRadius();
      return true;
    }

    // 4. Signature Maker (/signature/signature-generator/)
    if (slug === 'signature-generator' || path.includes('signature-generator')) {
      area.innerHTML = `
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
            <div class="flex items-center gap-2">
              <button id="sig-mode-type" type="button" class="px-4 py-2 rounded-xl text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)] cursor-pointer">Type Signature</button>
              <button id="sig-mode-draw" type="button" class="px-4 py-2 rounded-xl text-xs font-bold border border-[var(--rule)] bg-[var(--card)] text-[var(--muted)] cursor-pointer">Draw Signature</button>
            </div>
            <div class="flex items-center gap-2">
              <button id="sig-dl-png" type="button" class="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-all cursor-pointer">Download PNG</button>
              <button id="sig-dl-svg" type="button" class="px-3.5 py-2 rounded-xl text-xs font-bold border border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] hover:border-[var(--accent)] cursor-pointer">SVG</button>
              <button id="sig-clear-btn" type="button" class="px-3 py-2 rounded-xl text-xs font-bold border border-[var(--rule)] text-[var(--muted)] hover:text-rose-500 cursor-pointer">Clear</button>
            </div>
          </div>

          <div id="sig-type-controls" class="grid sm:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Your Full Name</label>
              <input id="sig-name-inp" type="text" value="Jordan Avery" class="w-full px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm font-semibold"/>
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Calligraphy Style</label>
              <select id="sig-font-sel" class="w-full px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm">
                <option value="'Dancing Script', cursive">Dancing Script</option>
                <option value="'Great Vibes', cursive">Great Vibes</option>
                <option value="'Sacramento', cursive">Sacramento</option>
                <option value="'Pacifico', cursive">Pacifico</option>
                <option value="'Cedarville Cursive', cursive">Cedarville Cursive</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Ink Color</label>
              <div class="flex items-center gap-2 mt-1">
                <button type="button" class="sig-color-btn w-6 h-6 rounded-full border-2 border-white ring-2 ring-emerald-500 bg-[#0f172a]" data-color="#0f172a"></button>
                <button type="button" class="sig-color-btn w-6 h-6 rounded-full border border-[var(--rule)] bg-[#1e3a8a]" data-color="#1e3a8a"></button>
                <button type="button" class="sig-color-btn w-6 h-6 rounded-full border border-[var(--rule)] bg-[#1d4ed8]" data-color="#1d4ed8"></button>
                <button type="button" class="sig-color-btn w-6 h-6 rounded-full border border-[var(--rule)] bg-[#881337]" data-color="#881337"></button>
              </div>
            </div>
          </div>

          <div class="relative rounded-2xl border border-[var(--rule)] bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] dark:bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] bg-white dark:bg-slate-900 min-h-[280px] flex items-center justify-center p-6 overflow-hidden">
            <canvas id="sig-canvas" width="900" height="340" class="w-full max-w-[900px] h-auto block cursor-crosshair touch-none"></canvas>
            <div id="sig-empty-hint" class="absolute pointer-events-none text-xs font-semibold text-[var(--muted)] opacity-60">Draw or type your signature above</div>
          </div>
        </div>
      `;

      let mode = 'type';
      let activeColor = '#0f172a';
      const canvas = area.querySelector('#sig-canvas');
      const ctx2d = canvas.getContext('2d');
      const nameInp = area.querySelector('#sig-name-inp');
      const fontSel = area.querySelector('#sig-font-sel');
      const hint = area.querySelector('#sig-empty-hint');
      let isDrawing = false;
      let lastX = 0, lastY = 0;

      function renderTypedSignature() {
        ctx2d.clearRect(0, 0, canvas.width, canvas.height);
        const name = (nameInp.value || '').trim();
        if (!name) { hint.style.display = 'block'; return; }
        hint.style.display = 'none';

        ctx2d.fillStyle = activeColor;
        ctx2d.font = `64px ${fontSel.value}`;
        ctx2d.textAlign = 'center';
        ctx2d.textBaseline = 'middle';
        ctx2d.fillText(name, canvas.width / 2, canvas.height / 2);
      }

      area.querySelector('#sig-mode-type').onclick = () => {
        mode = 'type';
        area.querySelector('#sig-mode-type').className = 'px-4 py-2 rounded-xl text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)]';
        area.querySelector('#sig-mode-draw').className = 'px-4 py-2 rounded-xl text-xs font-bold border border-[var(--rule)] bg-[var(--card)] text-[var(--muted)]';
        area.querySelector('#sig-type-controls').style.display = 'grid';
        renderTypedSignature();
      };

      area.querySelector('#sig-mode-draw').onclick = () => {
        mode = 'draw';
        area.querySelector('#sig-mode-draw').className = 'px-4 py-2 rounded-xl text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)]';
        area.querySelector('#sig-mode-type').className = 'px-4 py-2 rounded-xl text-xs font-bold border border-[var(--rule)] bg-[var(--card)] text-[var(--muted)]';
        area.querySelector('#sig-type-controls').style.display = 'none';
        ctx2d.clearRect(0, 0, canvas.width, canvas.height);
        hint.style.display = 'block';
      };

      area.querySelectorAll('.sig-color-btn').forEach(b => {
        b.onclick = () => {
          activeColor = b.dataset.color;
          area.querySelectorAll('.sig-color-btn').forEach(el => el.classList.remove('ring-2', 'ring-emerald-500'));
          b.classList.add('ring-2', 'ring-emerald-500');
          if (mode === 'type') renderTypedSignature();
        };
      });

      // Canvas pointer drawing
      const getPos = e => {
        const r = canvas.getBoundingClientRect();
        const scaleX = canvas.width / r.width;
        const scaleY = canvas.height / r.height;
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return { x: (clientX - r.left) * scaleX, y: (clientY - r.top) * scaleY };
      };

      const startDraw = e => {
        if (mode !== 'draw') return;
        isDrawing = true;
        hint.style.display = 'none';
        const p = getPos(e);
        lastX = p.x; lastY = p.y;
      };

      const drawMove = e => {
        if (!isDrawing || mode !== 'draw') return;
        e.preventDefault();
        const p = getPos(e);
        ctx2d.beginPath();
        ctx2d.moveTo(lastX, lastY);
        ctx2d.lineTo(p.x, p.y);
        ctx2d.strokeStyle = activeColor;
        ctx2d.lineWidth = 4;
        ctx2d.lineCap = 'round';
        ctx2d.lineJoin = 'round';
        ctx2d.stroke();
        lastX = p.x; lastY = p.y;
      };

      const stopDraw = () => { isDrawing = false; };

      canvas.addEventListener('mousedown', startDraw);
      canvas.addEventListener('mousemove', drawMove);
      window.addEventListener('mouseup', stopDraw);
      canvas.addEventListener('touchstart', startDraw, { passive: false });
      canvas.addEventListener('touchmove', drawMove, { passive: false });
      window.addEventListener('touchend', stopDraw);

      nameInp.addEventListener('input', renderTypedSignature);
      fontSel.addEventListener('change', renderTypedSignature);

      area.querySelector('#sig-clear-btn').onclick = () => {
        ctx2d.clearRect(0, 0, canvas.width, canvas.height);
        hint.style.display = 'block';
      };

      area.querySelector('#sig-dl-png').onclick = () => {
        const a = document.createElement('a');
        a.download = 'signature.png';
        a.href = canvas.toDataURL('image/png');
        a.click();
      };

      area.querySelector('#sig-dl-svg').onclick = () => {
        const name = (nameInp.value || 'Signature').trim();
        const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="340" viewBox="0 0 900 340"><text x="450" y="170" fill="${activeColor}" font-size="64" font-family="${fontSel.value}" text-anchor="middle" dominant-baseline="middle">${escapeHtml(name)}</text></svg>`;
        downloadBlob(new Blob([svgContent], { type: 'image/svg+xml' }), 'signature.svg');
      };

      renderTypedSignature();
      return true;
    }

    // 5. Word Cloud Generator (/font/word-cloud-generator/ & /tools/word-cloud-generator/)
    if (slug.includes('word-cloud')) {
      area.innerHTML = `
        <div class="space-y-6">
          <div class="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-6">
            <div class="space-y-4 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5">
              <h3 class="text-sm font-bold uppercase tracking-wider text-[var(--muted)]">Source Text & Options</h3>
              <textarea id="wc-text" class="w-full h-40 p-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-mono resize-y" placeholder="Paste your text, essay, or article here..."></textarea>
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Palette</label>
                  <select id="wc-palette" class="w-full px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs">
                    <option value="vibrant">Vibrant Multi</option>
                    <option value="ocean">Ocean Blues</option>
                    <option value="sunset">Sunset Warm</option>
                    <option value="emerald">Emerald Nature</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Max Words</label>
                  <input id="wc-max" type="range" min="15" max="80" value="40" class="w-full accent-[var(--accent)]"/>
                </div>
              </div>
              <div class="flex items-center gap-3 pt-2">
                <button id="wc-gen-btn" type="button" class="px-5 py-2.5 rounded-xl text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 transition-all cursor-pointer">Generate Cloud</button>
                <button id="wc-dl-btn" type="button" class="px-4 py-2.5 rounded-xl text-xs font-bold border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)] transition-all cursor-pointer">Download PNG</button>
              </div>
            </div>
            <div class="flex flex-col space-y-3">
              <div class="rounded-2xl border border-[var(--rule)] bg-slate-50 dark:bg-slate-900/60 p-4 flex items-center justify-center min-h-[340px]">
                <canvas id="wc-canvas" width="800" height="500" class="w-full h-auto block rounded-xl bg-white dark:bg-slate-950 shadow-inner"></canvas>
              </div>
            </div>
          </div>
        </div>
      `;

      const sampleText = "Artificial intelligence machine learning data algorithms neural networks deep learning automation vision robotics transformers language models compute cloud engineering software optimization scale intelligence systems security performance innovation";
      const ta = area.querySelector('#wc-text');
      ta.value = sampleText;

      const cv = area.querySelector('#wc-canvas');
      const ctx2d = cv.getContext('2d');
      const palSel = area.querySelector('#wc-palette');
      const maxSl = area.querySelector('#wc-max');

      const palettes = {
        vibrant: ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#8b5cf6'],
        ocean: ['#0284c7', '#0369a1', '#075985', '#38bdf8', '#0ea5e9'],
        sunset: ['#f43f5e', '#e11d48', '#ea580c', '#f59e0b', '#d97706'],
        emerald: ['#059669', '#10b981', '#047857', '#34d399', '#065f46']
      };

      function renderWordCloud() {
        ctx2d.clearRect(0, 0, cv.width, cv.height);
        const text = (ta.value || sampleText).toLowerCase();
        const stopWords = new Set(['the', 'and', 'a', 'an', 'in', 'on', 'of', 'to', 'for', 'is', 'it', 'that', 'this', 'with', 'as', 'are', 'was', 'be', 'at', 'by', 'from', 'or']);
        const tokens = text.match(/[a-z0-9]{3,}/g) || [];
        const freqs = {};
        tokens.forEach(t => { if (!stopWords.has(t)) freqs[t] = (freqs[t] || 0) + 1; });

        const sorted = Object.entries(freqs).sort((a, b) => b[1] - a[1]).slice(0, parseInt(maxSl.value, 10));
        if (!sorted.length) return;

        const maxFreq = sorted[0][1];
        const colors = palettes[palSel.value] || palettes.vibrant;

        sorted.forEach(([word, cnt], idx) => {
          const fontSize = Math.max(14, Math.min(56, 16 + (cnt / maxFreq) * 36));
          ctx2d.font = `bold ${fontSize}px ui-sans-serif, system-ui, sans-serif`;
          ctx2d.fillStyle = colors[idx % colors.length];
          ctx2d.textAlign = 'center';
          ctx2d.textBaseline = 'middle';

          // Position spiral
          const angle = idx * 0.8;
          const radius = 12 + idx * 7.5;
          const x = cv.width / 2 + Math.cos(angle) * radius;
          const y = cv.height / 2 + Math.sin(angle) * (radius * 0.65);

          ctx2d.fillText(word, x, y);
        });
      }

      area.querySelector('#wc-gen-btn').onclick = renderWordCloud;
      palSel.onchange = renderWordCloud;
      maxSl.oninput = renderWordCloud;
      area.querySelector('#wc-dl-btn').onclick = () => {
        const a = document.createElement('a');
        a.download = 'word-cloud.png';
        a.href = cv.toDataURL('image/png');
        a.click();
      };

      renderWordCloud();
      return true;
    }

    // 6. WhatsApp Link Generator
    if (slug === 'whatsapp-link-generator' || path.includes('whatsapp-link')) {
      area.innerHTML = `
        <div class="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div class="space-y-4 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5">
            <h3 class="text-sm font-bold uppercase tracking-wider text-[var(--muted)]">WhatsApp Link Builder</h3>
            <div class="grid grid-cols-[100px_1fr] gap-3">
              <div>
                <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Country</label>
                <input id="wa-code" type="text" value="+1" class="w-full px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm font-semibold"/>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Phone Number</label>
                <input id="wa-num" type="tel" value="5550192834" class="w-full px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm font-mono"/>
              </div>
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Prefilled Message</label>
              <textarea id="wa-msg" class="w-full h-24 p-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm resize-y" placeholder="Hi! I am interested in your services...">Hello! I saw your portfolio and would love to chat.</textarea>
            </div>
            <div class="flex items-center gap-3 pt-2">
              <a id="wa-test-link" href="#" target="_blank" rel="noopener noreferrer" class="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-all flex items-center gap-1.5 cursor-pointer">
                Chat on WhatsApp
              </a>
              <button id="wa-copy-btn" type="button" class="px-4 py-2.5 rounded-xl text-xs font-bold border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)] transition-all cursor-pointer">Copy URL</button>
            </div>
          </div>
          <div class="flex flex-col space-y-4">
            <div class="rounded-2xl border border-[var(--rule)] bg-[#075e54] text-white p-5 flex flex-col justify-between min-h-[220px] shadow-sm">
              <div class="flex items-center gap-3 border-b border-white/20 pb-3">
                <div class="w-9 h-9 rounded-full bg-emerald-400 flex items-center justify-center font-bold text-slate-900 text-sm">W</div>
                <div>
                  <p class="font-bold text-sm" id="wa-card-num">+1 (555) 019-2834</p>
                  <p class="text-xs text-emerald-200">Online</p>
                </div>
              </div>
              <div class="flex justify-end my-4">
                <div class="bg-[#dcf8c6] text-slate-900 px-4 py-2.5 rounded-2xl rounded-tr-none text-xs font-medium max-w-[85%] shadow-sm" id="wa-bubble-msg">
                  Hello! I saw your portfolio and would love to chat.
                </div>
              </div>
              <div class="text-right text-[10px] text-white/60">Delivered · Just now</div>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 flex items-center gap-4">
              <canvas id="wa-qr" class="w-20 h-20 bg-white p-1 rounded-lg border border-[var(--rule)] shrink-0"></canvas>
              <div class="text-xs space-y-1 overflow-hidden">
                <span class="font-bold uppercase tracking-wider text-[var(--muted)]">Instant QR Code</span>
                <p class="text-[var(--muted)] truncate" id="wa-url-preview">https://wa.me/...</p>
              </div>
            </div>
          </div>
        </div>
      `;

      const codeInp = area.querySelector('#wa-code'), numInp = area.querySelector('#wa-num'), msgInp = area.querySelector('#wa-msg');
      const testLink = area.querySelector('#wa-test-link'), copyBtn = area.querySelector('#wa-copy-btn');
      const cardNum = area.querySelector('#wa-card-num'), bubbleMsg = area.querySelector('#wa-bubble-msg'), urlPreview = area.querySelector('#wa-url-preview');
      const qrCanvas = area.querySelector('#wa-qr');

      function updateWaLink() {
        const cleanNum = (codeInp.value + numInp.value).replace(/[^0-9]/g, '');
        const text = encodeURIComponent(msgInp.value.trim());
        const fullUrl = `https://wa.me/${cleanNum}${text ? '?text=' + text : ''}`;

        testLink.href = fullUrl;
        cardNum.textContent = codeInp.value + ' ' + numInp.value;
        bubbleMsg.textContent = msgInp.value || '(Empty message)';
        urlPreview.textContent = fullUrl;

        if (window.QRious) {
          new window.QRious({ element: qrCanvas, value: fullUrl, size: 160 });
        }
      }

      [codeInp, numInp, msgInp].forEach(el => el.addEventListener('input', updateWaLink));
      copyBtn.onclick = () => copyBtnFeedback(copyBtn, testLink.href);
      updateWaLink();
      return true;
    }

    // 7. Eisenhower Matrix (/print/eisenhower-matrix/)
    if (slug === 'eisenhower-matrix' || path.includes('eisenhower-matrix')) {
      area.innerHTML = `
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
            <div class="flex items-center gap-2">
              <input id="em-task-inp" type="text" placeholder="Add a new task..." class="px-3.5 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-medium w-64"/>
              <select id="em-quad-sel" class="px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold">
                <option value="q1">Q1: Do First (Urgent & Important)</option>
                <option value="q2">Q2: Schedule (Not Urgent, Important)</option>
                <option value="q3">Q3: Delegate (Urgent, Not Important)</option>
                <option value="q4">Q4: Eliminate (Not Urgent / Not Important)</option>
              </select>
              <button id="em-add-btn" type="button" class="px-4 py-2 rounded-xl text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 cursor-pointer">+ Add</button>
            </div>
            <div class="flex items-center gap-2">
              <button id="em-print-btn" type="button" class="px-4 py-2 rounded-xl text-xs font-bold border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)] cursor-pointer">Print Sheet</button>
            </div>
          </div>

          <div id="em-sheet" class="grid sm:grid-cols-2 gap-4">
            <div class="rounded-2xl border-2 border-rose-500/40 bg-rose-500/5 p-4 space-y-3">
              <div class="flex justify-between items-center">
                <h4 class="text-xs font-black uppercase tracking-wider text-rose-600 dark:text-rose-400">1. DO FIRST · Urgent & Important</h4>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-600" id="em-q1-count">0</span>
              </div>
              <ul id="em-q1-list" class="space-y-2 text-xs min-h-[120px]"></ul>
            </div>

            <div class="rounded-2xl border-2 border-indigo-500/40 bg-indigo-500/5 p-4 space-y-3">
              <div class="flex justify-between items-center">
                <h4 class="text-xs font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">2. SCHEDULE · Not Urgent & Important</h4>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-600" id="em-q2-count">0</span>
              </div>
              <ul id="em-q2-list" class="space-y-2 text-xs min-h-[120px]"></ul>
            </div>

            <div class="rounded-2xl border-2 border-amber-500/40 bg-amber-500/5 p-4 space-y-3">
              <div class="flex justify-between items-center">
                <h4 class="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">3. DELEGATE · Urgent & Not Important</h4>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-600" id="em-q3-count">0</span>
              </div>
              <ul id="em-q3-list" class="space-y-2 text-xs min-h-[120px]"></ul>
            </div>

            <div class="rounded-2xl border-2 border-slate-500/40 bg-slate-500/5 p-4 space-y-3">
              <div class="flex justify-between items-center">
                <h4 class="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400">4. ELIMINATE · Don't Do</h4>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-500/20 text-slate-600" id="em-q4-count">0</span>
              </div>
              <ul id="em-q4-list" class="space-y-2 text-xs min-h-[120px]"></ul>
            </div>
          </div>
        </div>
      `;

      let emTasks = [
        { id: 1, text: 'Resolve critical security bug in production', q: 'q1', done: false },
        { id: 2, text: 'Design Q1 roadmap & architecture spec', q: 'q2', done: false },
        { id: 3, text: 'Filter & triage non-urgent inbox emails', q: 'q3', done: false },
        { id: 4, text: 'Browse infinite social feeds', q: 'q4', done: true }
      ];

      function renderEisenhower() {
        ['q1', 'q2', 'q3', 'q4'].forEach(qid => {
          const ul = area.querySelector(`#em-${qid}-list`);
          const countEl = area.querySelector(`#em-${qid}-count`);
          const items = emTasks.filter(t => t.q === qid);
          countEl.textContent = items.length;
          ul.innerHTML = items.map(it => `
            <li class="flex items-center justify-between gap-2 p-2 rounded-lg bg-[var(--card)] border border-[var(--rule)] shadow-sm">
              <label class="flex items-center gap-2 cursor-pointer truncate">
                <input type="checkbox" class="em-chk accent-[var(--accent)] rounded" data-id="${it.id}" ${it.done ? 'checked' : ''}/>
                <span class="${it.done ? 'line-through text-[var(--muted)]' : 'text-[var(--ink)] font-medium'} truncate">${escapeHtml(it.text)}</span>
              </label>
              <button type="button" class="em-del text-xs text-[var(--muted)] hover:text-rose-500 font-bold px-1" data-id="${it.id}">x</button>
            </li>
          `).join('');
        });

        area.querySelectorAll('.em-chk').forEach(c => {
          c.onchange = () => {
            const t = emTasks.find(it => it.id === parseInt(c.dataset.id, 10));
            if (t) { t.done = c.checked; renderEisenhower(); }
          };
        });

        area.querySelectorAll('.em-del').forEach(b => {
          b.onclick = () => {
            emTasks = emTasks.filter(it => it.id !== parseInt(b.dataset.id, 10));
            renderEisenhower();
          };
        });
      }

      area.querySelector('#em-add-btn').onclick = () => {
        const inp = area.querySelector('#em-task-inp');
        const qSel = area.querySelector('#em-quad-sel');
        const txt = inp.value.trim();
        if (!txt) return;
        emTasks.push({ id: Date.now(), text: txt, q: qSel.value, done: false });
        inp.value = '';
        renderEisenhower();
      };

      area.querySelector('#em-print-btn').onclick = () => {
        printStyledDocument(area.querySelector('#em-sheet'), 'Eisenhower Matrix - Hivly');
      };

      renderEisenhower();
      return true;
    }

    // 8. Markdown to HTML (/dev/markdown-to-html/)
    if (slug === 'markdown-to-html' || path.includes('markdown-to-html')) {
      area.innerHTML = `
        <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div class="space-y-3 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-4 flex flex-col">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Markdown Editor</span>
              <span class="text-xs text-[var(--muted)]">Live Rendering</span>
            </div>
            <textarea id="md-inp" class="w-full flex-1 min-h-[360px] p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] font-mono text-xs text-[var(--ink)] resize-y outline-none focus:border-[var(--accent)]" placeholder="Write markdown here..."></textarea>
          </div>
          <div class="space-y-3 flex flex-col">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">HTML Live Preview</span>
              <div class="flex items-center gap-2">
                <button id="md-copy-html" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 cursor-pointer">Copy HTML</button>
              </div>
            </div>
            <div id="md-preview-pane" class="w-full flex-1 min-h-[360px] p-6 rounded-2xl border border-[var(--rule)] bg-white dark:bg-slate-900 text-[var(--ink)] overflow-y-auto prose dark:prose-invert text-sm"></div>
          </div>
        </div>
      `;

      const sampleMd = `# Project Documentation\\n\\nWelcome to **Hivly Platform**. All tools execute 100% *client-side* in your browser.\\n\\n## Key Features\\n* **Privacy First**: Zero server tracking\\n* **Fast**: Instant vector PDF exports\\n* **Open Source**: MIT licensed\\n\\n> Simplicity is the prerequisite for reliability.`;
      const inp = area.querySelector('#md-inp');
      const prev = area.querySelector('#md-preview-pane');
      const copyBtn = area.querySelector('#md-copy-html');
      inp.value = sampleMd;

      function renderMarkdown() {
        const txt = inp.value;
        let html = escapeHtml(txt);
        // Headers
        html = html.replace(/^### (.*$)/gim, '<h3 class="text-base font-bold my-2">$1</h3>');
        html = html.replace(/^## (.*$)/gim, '<h2 class="text-lg font-bold my-3 border-b border-[var(--rule)] pb-1">$1</h2>');
        html = html.replace(/^# (.*$)/gim, '<h1 class="text-xl font-extrabold my-4 text-[var(--accent)]">$1</h1>');
        // Bold & Italic
        html = html.replace(/\\*\\*(.*?)\\*\\*/g, '<strong>$1</strong>');
        html = html.replace(/\\*(.*?)\\*/g, '<em>$1</em>');
        // Blockquotes
        html = html.replace(/^\\> (.*$)/gim, '<blockquote class="border-l-4 border-[var(--accent)] pl-3 italic my-2 text-[var(--muted)]">$1</blockquote>');
        // Lists
        html = html.replace(/^\\* (.*$)/gim, '<li class="ml-4 list-disc">$1</li>');
        html = html.replace(/\\n/g, '<br/>');

        prev.innerHTML = html;
      }

      inp.addEventListener('input', renderMarkdown);
      copyBtn.onclick = () => copyBtnFeedback(copyBtn, prev.innerHTML);
      renderMarkdown();
      return true;
    }


    // 9. CSS Button Generator
    if (slug === 'css-button-generator' || path.includes('css-button')) {
      area.innerHTML = `
        <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div class="space-y-4 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5">
            <h3 class="text-sm font-bold uppercase tracking-wider text-[var(--muted)]">Button Controls</h3>
            <div>
              <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Button Text</label>
              <input id="btn-text-inp" type="text" value="Get Started" class="w-full px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-bold"/>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Background Color</label>
                <input id="btn-bg-col" type="color" value="#2563eb" class="h-8 w-full rounded border border-[var(--rule)] cursor-pointer"/>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Text Color</label>
                <input id="btn-txt-col" type="color" value="#ffffff" class="h-8 w-full rounded border border-[var(--rule)] cursor-pointer"/>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <div class="flex justify-between text-xs font-semibold mb-1"><span>Padding X</span><span id="btn-px-val" class="font-mono text-emerald-600 dark:text-emerald-400">24px</span></div>
                <input id="btn-px" type="range" min="8" max="48" value="24" class="w-full accent-[var(--accent)]"/>
              </div>
              <div>
                <div class="flex justify-between text-xs font-semibold mb-1"><span>Padding Y</span><span id="btn-py-val" class="font-mono text-emerald-600 dark:text-emerald-400">12px</span></div>
                <input id="btn-py" type="range" min="4" max="24" value="12" class="w-full accent-[var(--accent)]"/>
              </div>
            </div>
            <div>
              <div class="flex justify-between text-xs font-semibold mb-1"><span>Border Radius</span><span id="btn-rad-val" class="font-mono text-emerald-600 dark:text-emerald-400">12px</span></div>
              <input id="btn-rad" type="range" min="0" max="32" value="12" class="w-full accent-[var(--accent)]"/>
            </div>
          </div>
          <div class="flex flex-col space-y-4">
            <div class="flex-1 min-h-[220px] rounded-2xl border border-[var(--rule)] bg-slate-100 dark:bg-slate-900/60 p-8 flex items-center justify-center">
              <button id="btn-preview-btn" type="button" class="transition-all duration-150 cursor-pointer shadow-md hover:scale-105 active:scale-95">Get Started</button>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3">
              <div class="flex items-center justify-between gap-2 mb-2">
                <span class="text-xs font-bold text-[var(--muted)] uppercase">CSS & HTML</span>
                <button id="btn-copy-css" type="button" class="px-3 py-1 text-xs font-semibold rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 cursor-pointer">Copy CSS</button>
              </div>
              <pre id="btn-code" class="p-2 text-xs font-mono overflow-x-auto text-[var(--ink)] select-all bg-black/5 dark:bg-white/5 rounded-lg"></pre>
            </div>
          </div>
        </div>
      `;

      const tInp = area.querySelector('#btn-text-inp'), bgCol = area.querySelector('#btn-bg-col'), txtCol = area.querySelector('#btn-txt-col');
      const px = area.querySelector('#btn-px'), py = area.querySelector('#btn-py'), rad = area.querySelector('#btn-rad');
      const pBtn = area.querySelector('#btn-preview-btn'), codeEl = area.querySelector('#btn-code');

      function updateButton() {
        area.querySelector('#btn-px-val').textContent = px.value + 'px';
        area.querySelector('#btn-py-val').textContent = py.value + 'px';
        area.querySelector('#btn-rad-val').textContent = rad.value + 'px';

        pBtn.textContent = tInp.value || 'Button';
        pBtn.style.backgroundColor = bgCol.value;
        pBtn.style.color = txtCol.value;
        pBtn.style.padding = `${py.value}px ${px.value}px`;
        pBtn.style.borderRadius = `${rad.value}px`;
        pBtn.style.fontWeight = '700';
        pBtn.style.fontSize = '14px';

        codeEl.textContent = `.custom-btn {\n  background-color: ${bgCol.value};\n  color: ${txtCol.value};\n  padding: ${py.value}px ${px.value}px;\n  border-radius: ${rad.value}px;\n  font-weight: 700;\n  border: none;\n  cursor: pointer;\n  transition: all 0.15s ease;\n}`;
      }

      [tInp, bgCol, txtCol, px, py, rad].forEach(el => el.addEventListener('input', updateButton));
      area.querySelector('#btn-copy-css').onclick = () => copyBtnFeedback(area.querySelector('#btn-copy-css'), codeEl.textContent);
      updateButton();
      return true;
    }

    // 10. CSS Clip Path Generator
    if (slug === 'css-clip-path-generator' || path.includes('css-clip-path')) {
      area.innerHTML = `
        <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div class="space-y-4 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5">
            <h3 class="text-sm font-bold uppercase tracking-wider text-[var(--muted)]">Shape Selector</h3>
            <div class="grid grid-cols-2 gap-2">
              <button type="button" class="cp-btn px-3 py-2 rounded-xl text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)]" data-val="polygon(50% 0%, 0% 100%, 100% 100%)">Triangle</button>
              <button type="button" class="cp-btn px-3 py-2 rounded-xl text-xs font-bold border border-[var(--rule)]" data-val="polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)">Hexagon</button>
              <button type="button" class="cp-btn px-3 py-2 rounded-xl text-xs font-bold border border-[var(--rule)]" data-val="polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)">Star</button>
              <button type="button" class="cp-btn px-3 py-2 rounded-xl text-xs font-bold border border-[var(--rule)]" data-val="circle(50% at 50% 50%)">Circle</button>
              <button type="button" class="cp-btn px-3 py-2 rounded-xl text-xs font-bold border border-[var(--rule)]" data-val="polygon(0% 0%, 100% 0%, 100% 75%, 75% 75%, 75% 100%, 50% 75%, 0% 75%)">Message Bubble</button>
              <button type="button" class="cp-btn px-3 py-2 rounded-xl text-xs font-bold border border-[var(--rule)]" data-val="polygon(75% 0%, 100% 50%, 75% 100%, 0% 100%, 25% 50%, 0% 0%)">Chevron</button>
            </div>
          </div>
          <div class="flex flex-col space-y-4">
            <div class="flex-1 min-h-[220px] rounded-2xl border border-[var(--rule)] bg-slate-100 dark:bg-slate-900/60 p-8 flex items-center justify-center">
              <div id="cp-preview-box" class="w-48 h-48 bg-gradient-to-tr from-rose-500 via-purple-500 to-indigo-500 transition-all duration-200"></div>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3">
              <div class="flex items-center justify-between gap-2 mb-2">
                <span class="text-xs font-bold text-[var(--muted)] uppercase">CSS Code</span>
                <button id="cp-copy-css" type="button" class="px-3 py-1 text-xs font-semibold rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 cursor-pointer">Copy CSS</button>
              </div>
              <pre id="cp-code" class="p-2 text-xs font-mono overflow-x-auto text-[var(--ink)] select-all bg-black/5 dark:bg-white/5 rounded-lg"></pre>
            </div>
          </div>
        </div>
      `;

      const box = area.querySelector('#cp-preview-box'), codeEl = area.querySelector('#cp-code');
      let currentVal = 'polygon(50% 0%, 0% 100%, 100% 100%)';

      function updateClip() {
        box.style.clipPath = currentVal;
        box.style.webkitClipPath = currentVal;
        codeEl.textContent = `clip-path: ${currentVal};\n-webkit-clip-path: ${currentVal};`;
      }

      area.querySelectorAll('.cp-btn').forEach(b => {
        b.onclick = () => {
          area.querySelectorAll('.cp-btn').forEach(el => { el.className = 'cp-btn px-3 py-2 rounded-xl text-xs font-bold border border-[var(--rule)]'; });
          b.className = 'cp-btn px-3 py-2 rounded-xl text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)]';
          currentVal = b.dataset.val;
          updateClip();
        };
      });

      area.querySelector('#cp-copy-css').onclick = () => copyBtnFeedback(area.querySelector('#cp-copy-css'), codeEl.textContent);
      updateClip();
      return true;
    }

    // 11. Glassmorphism Generator
    if (slug === 'glassmorphism-css-generator' || path.includes('glassmorphism')) {
      area.innerHTML = `
        <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div class="space-y-4 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5">
            <h3 class="text-sm font-bold uppercase tracking-wider text-[var(--muted)]">Glass Controls</h3>
            <div>
              <div class="flex justify-between text-xs font-semibold mb-1"><span>Blur</span><span id="glass-blur-val" class="font-mono text-emerald-600">16px</span></div>
              <input id="glass-blur" type="range" min="0" max="40" value="16" class="w-full accent-[var(--accent)]"/>
            </div>
            <div>
              <div class="flex justify-between text-xs font-semibold mb-1"><span>Transparency</span><span id="glass-op-val" class="font-mono text-emerald-600">25%</span></div>
              <input id="glass-op" type="range" min="5" max="95" value="25" class="w-full accent-[var(--accent)]"/>
            </div>
            <div>
              <div class="flex justify-between text-xs font-semibold mb-1"><span>Border Opacity</span><span id="glass-bop-val" class="font-mono text-emerald-600">20%</span></div>
              <input id="glass-bop" type="range" min="0" max="80" value="20" class="w-full accent-[var(--accent)]"/>
            </div>
          </div>
          <div class="flex flex-col space-y-4">
            <div class="flex-1 min-h-[220px] rounded-2xl border border-[var(--rule)] bg-gradient-to-tr from-amber-400 via-rose-500 to-indigo-600 p-8 flex items-center justify-center relative overflow-hidden">
              <div class="w-24 h-24 rounded-full bg-cyan-300 absolute -top-4 -left-4 blur-sm"></div>
              <div class="w-24 h-24 rounded-full bg-pink-400 absolute -bottom-4 -right-4 blur-sm"></div>
              <div id="glass-preview-box" class="w-56 h-36 rounded-2xl p-4 flex flex-col justify-between text-white shadow-2xl relative z-10 transition-all">
                <span class="text-xs font-bold uppercase tracking-wider opacity-80">Glass Card</span>
                <p class="text-sm font-semibold">Frosted Glass UI</p>
                <span class="text-[10px] opacity-70">100% Client-Side CSS</span>
              </div>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3">
              <div class="flex items-center justify-between gap-2 mb-2">
                <span class="text-xs font-bold text-[var(--muted)] uppercase">CSS Code</span>
                <button id="glass-copy-css" type="button" class="px-3 py-1 text-xs font-semibold rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 cursor-pointer">Copy CSS</button>
              </div>
              <pre id="glass-code" class="p-2 text-xs font-mono overflow-x-auto text-[var(--ink)] select-all bg-black/5 dark:bg-white/5 rounded-lg"></pre>
            </div>
          </div>
        </div>
      `;

      const bl = area.querySelector('#glass-blur'), op = area.querySelector('#glass-op'), bop = area.querySelector('#glass-bop');
      const box = area.querySelector('#glass-preview-box'), codeEl = area.querySelector('#glass-code');

      function updateGlass() {
        area.querySelector('#glass-blur-val').textContent = bl.value + 'px';
        area.querySelector('#glass-op-val').textContent = op.value + '%';
        area.querySelector('#glass-bop-val').textContent = bop.value + '%';

        const bgVal = `rgba(255, 255, 255, ${(op.value / 100).toFixed(2)})`;
        const borderVal = `1px solid rgba(255, 255, 255, ${(bop.value / 100).toFixed(2)})`;
        const blurVal = `blur(${bl.value}px)`;

        box.style.background = bgVal;
        box.style.backdropFilter = blurVal;
        box.style.webkitBackdropFilter = blurVal;
        box.style.border = borderVal;

        codeEl.textContent = `background: ${bgVal};\nbackdrop-filter: ${blurVal};\n-webkit-backdrop-filter: ${blurVal};\nborder: ${borderVal};\nborder-radius: 16px;`;
      }

      [bl, op, bop].forEach(el => el.addEventListener('input', updateGlass));
      area.querySelector('#glass-copy-css').onclick = () => copyBtnFeedback(area.querySelector('#glass-copy-css'), codeEl.textContent);
      updateGlass();
      return true;
    }

    // 12. Neumorphism Generator
    if (slug === 'neumorphism-generator' || path.includes('neumorphism')) {
      area.innerHTML = `
        <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div class="space-y-4 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5">
            <h3 class="text-sm font-bold uppercase tracking-wider text-[var(--muted)]">Neumorphic Properties</h3>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <div class="flex justify-between text-xs font-semibold mb-1"><span>Distance</span><span id="neu-dist-val" class="font-mono text-emerald-600">12px</span></div>
                <input id="neu-dist" type="range" min="4" max="30" value="12" class="w-full accent-[var(--accent)]"/>
              </div>
              <div>
                <div class="flex justify-between text-xs font-semibold mb-1"><span>Blur</span><span id="neu-blur-val" class="font-mono text-emerald-600">24px</span></div>
                <input id="neu-blur" type="range" min="8" max="50" value="24" class="w-full accent-[var(--accent)]"/>
              </div>
            </div>
            <div>
              <div class="flex justify-between text-xs font-semibold mb-1"><span>Radius</span><span id="neu-rad-val" class="font-mono text-emerald-600">24px</span></div>
              <input id="neu-rad" type="range" min="0" max="60" value="24" class="w-full accent-[var(--accent)]"/>
            </div>
            <div class="pt-2 border-t border-[var(--rule)]">
              <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Light Source</label>
              <div class="grid grid-cols-4 gap-2">
                <button type="button" class="neu-dir-btn px-2 py-1.5 rounded-lg text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)]" data-x="1" data-y="1">TL</button>
                <button type="button" class="neu-dir-btn px-2 py-1.5 rounded-lg text-xs font-bold border border-[var(--rule)]" data-x="-1" data-y="1">TR</button>
                <button type="button" class="neu-dir-btn px-2 py-1.5 rounded-lg text-xs font-bold border border-[var(--rule)]" data-x="1" data-y="-1">BL</button>
                <button type="button" class="neu-dir-btn px-2 py-1.5 rounded-lg text-xs font-bold border border-[var(--rule)]" data-x="-1" data-y="-1">BR</button>
              </div>
            </div>
          </div>
          <div class="flex flex-col space-y-4">
            <div class="flex-1 min-h-[220px] rounded-2xl border border-[var(--rule)] bg-[#e0e5ec] p-8 flex items-center justify-center">
              <div id="neu-preview-box" class="w-40 h-40 bg-[#e0e5ec] flex items-center justify-center font-bold text-xs text-slate-500 uppercase tracking-wider transition-all duration-75">
                Soft UI
              </div>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3">
              <div class="flex items-center justify-between gap-2 mb-2">
                <span class="text-xs font-bold text-[var(--muted)] uppercase">CSS Code</span>
                <button id="neu-copy-css" type="button" class="px-3 py-1 text-xs font-semibold rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 cursor-pointer">Copy CSS</button>
              </div>
              <pre id="neu-code" class="p-2 text-xs font-mono overflow-x-auto text-[var(--ink)] select-all bg-black/5 dark:bg-white/5 rounded-lg"></pre>
            </div>
          </div>
        </div>
      `;

      let dirX = 1, dirY = 1;
      const dist = area.querySelector('#neu-dist'), bl = area.querySelector('#neu-blur'), rad = area.querySelector('#neu-rad');
      const box = area.querySelector('#neu-preview-box'), codeEl = area.querySelector('#neu-code');

      function updateNeu() {
        area.querySelector('#neu-dist-val').textContent = dist.value + 'px';
        area.querySelector('#neu-blur-val').textContent = bl.value + 'px';
        area.querySelector('#neu-rad-val').textContent = rad.value + 'px';

        const d = parseInt(dist.value, 10);
        const b = parseInt(bl.value, 10);
        const s1 = `${dirX * d}px ${dirY * d}px ${b}px #a3b1c6`;
        const s2 = `${-dirX * d}px ${-dirY * d}px ${b}px #ffffff`;
        const cssVal = `${s1}, ${s2}`;

        box.style.borderRadius = rad.value + 'px';
        box.style.boxShadow = cssVal;
        codeEl.textContent = `border-radius: ${rad.value}px;\nbackground: #e0e5ec;\nbox-shadow: ${cssVal};`;
      }

      [dist, bl, rad].forEach(el => el.addEventListener('input', updateNeu));
      area.querySelectorAll('.neu-dir-btn').forEach(btn => {
        btn.onclick = () => {
          area.querySelectorAll('.neu-dir-btn').forEach(el => el.className = 'neu-dir-btn px-2 py-1.5 rounded-lg text-xs font-bold border border-[var(--rule)]');
          btn.className = 'neu-dir-btn px-2 py-1.5 rounded-lg text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)]';
          dirX = parseInt(btn.dataset.x, 10);
          dirY = parseInt(btn.dataset.y, 10);
          updateNeu();
        };
      });

      area.querySelector('#neu-copy-css').onclick = () => copyBtnFeedback(area.querySelector('#neu-copy-css'), codeEl.textContent);
      updateNeu();
      return true;
    }

    // 13. CSS Toggle Switch Generator
    if (slug === 'css-toggle-switch-generator' || path.includes('toggle-switch')) {
      area.innerHTML = `
        <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div class="space-y-4 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5">
            <h3 class="text-sm font-bold uppercase tracking-wider text-[var(--muted)]">Switch Styling</h3>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Active Color</label>
                <input id="sw-active-col" type="color" value="#10b981" class="h-8 w-full rounded border border-[var(--rule)] cursor-pointer"/>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Inactive Color</label>
                <input id="sw-inactive-col" type="color" value="#94a3b8" class="h-8 w-full rounded border border-[var(--rule)] cursor-pointer"/>
              </div>
            </div>
            <div>
              <div class="flex justify-between text-xs font-semibold mb-1"><span>Size Scale</span><span id="sw-size-val" class="font-mono text-emerald-600">1x</span></div>
              <input id="sw-size" type="range" min="80" max="160" value="100" class="w-full accent-[var(--accent)]"/>
            </div>
          </div>
          <div class="flex flex-col space-y-4">
            <div class="flex-1 min-h-[220px] rounded-2xl border border-[var(--rule)] bg-slate-100 dark:bg-slate-900/60 p-8 flex flex-col items-center justify-center gap-3">
              <label class="relative inline-flex items-center cursor-pointer select-none">
                <input id="sw-chk" type="checkbox" checked class="sr-only peer"/>
                <div id="sw-track" class="w-14 h-8 bg-[#10b981] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all"></div>
              </label>
              <span id="sw-state-txt" class="text-xs font-bold text-emerald-600 uppercase tracking-wider">State: ON</span>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3">
              <div class="flex items-center justify-between gap-2 mb-2">
                <span class="text-xs font-bold text-[var(--muted)] uppercase">HTML & CSS</span>
                <button id="sw-copy-btn" type="button" class="px-3 py-1 text-xs font-semibold rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 cursor-pointer">Copy Code</button>
              </div>
              <pre id="sw-code" class="p-2 text-xs font-mono overflow-x-auto text-[var(--ink)] select-all bg-black/5 dark:bg-white/5 rounded-lg"></pre>
            </div>
          </div>
        </div>
      `;

      const chk = area.querySelector('#sw-chk'), track = area.querySelector('#sw-track'), actCol = area.querySelector('#sw-active-col'), inactCol = area.querySelector('#sw-inactive-col');
      const stateTxt = area.querySelector('#sw-state-txt'), codeEl = area.querySelector('#sw-code'), sizeSl = area.querySelector('#sw-size');

      function updateSwitch() {
        const on = chk.checked;
        track.style.backgroundColor = on ? actCol.value : inactCol.value;
        stateTxt.textContent = on ? 'State: ON' : 'State: OFF';
        stateTxt.className = on ? 'text-xs font-bold text-emerald-600 uppercase tracking-wider' : 'text-xs font-bold text-slate-500 uppercase tracking-wider';

        const scale = sizeSl.value / 100;
        track.style.transform = `scale(${scale})`;
        area.querySelector('#sw-size-val').textContent = scale.toFixed(2) + 'x';

        codeEl.textContent = `/* HTML */\n<label class="toggle-switch">\n  <input type="checkbox" checked />\n  <span class="slider"></span>\n</label>\n\n/* CSS */\n.toggle-switch input:checked + .slider {\n  background-color: ${actCol.value};\n}\n.slider {\n  background-color: ${inactCol.value};\n}`;
      }

      [chk, actCol, inactCol, sizeSl].forEach(el => el.addEventListener('input', updateSwitch));
      area.querySelector('#sw-copy-btn').onclick = () => copyBtnFeedback(area.querySelector('#sw-copy-btn'), codeEl.textContent);
      updateSwitch();
      return true;
    }

    // 14. CSS Loader Generator
    if (slug === 'css-loader-generator' || path.includes('css-loader')) {
      area.innerHTML = `
        <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div class="space-y-4 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5">
            <h3 class="text-sm font-bold uppercase tracking-wider text-[var(--muted)]">Spinner Styles</h3>
            <div class="grid grid-cols-2 gap-2">
              <button type="button" class="ldr-type-btn px-3 py-2 rounded-xl text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)]" data-type="ring">Spinning Ring</button>
              <button type="button" class="ldr-type-btn px-3 py-2 rounded-xl text-xs font-bold border border-[var(--rule)]" data-type="pulse">Pulse Ring</button>
              <button type="button" class="ldr-type-btn px-3 py-2 rounded-xl text-xs font-bold border border-[var(--rule)]" data-type="dots">Pulsing Dots</button>
              <button type="button" class="ldr-type-btn px-3 py-2 rounded-xl text-xs font-bold border border-[var(--rule)]" data-type="dual">Dual Ring</button>
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Color</label>
              <input id="ldr-col" type="color" value="#3b82f6" class="h-8 w-full rounded border border-[var(--rule)] cursor-pointer"/>
            </div>
          </div>
          <div class="flex flex-col space-y-4">
            <div class="flex-1 min-h-[220px] rounded-2xl border border-[var(--rule)] bg-slate-100 dark:bg-slate-900/60 p-8 flex items-center justify-center">
              <div id="ldr-preview-mount"></div>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3">
              <div class="flex items-center justify-between gap-2 mb-2">
                <span class="text-xs font-bold text-[var(--muted)] uppercase">CSS & HTML</span>
                <button id="ldr-copy-css" type="button" class="px-3 py-1 text-xs font-semibold rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 cursor-pointer">Copy Code</button>
              </div>
              <pre id="ldr-code" class="p-2 text-xs font-mono overflow-x-auto text-[var(--ink)] select-all bg-black/5 dark:bg-white/5 rounded-lg"></pre>
            </div>
          </div>
        </div>
      `;

      let currentType = 'ring';
      const colInp = area.querySelector('#ldr-col'), mount = area.querySelector('#ldr-preview-mount'), codeEl = area.querySelector('#ldr-code');

      function updateLoader() {
        const c = colInp.value;
        if (currentType === 'ring') {
          mount.innerHTML = `<div class="w-12 h-12 rounded-full border-4 border-slate-200 dark:border-slate-800 animate-spin" style="border-top-color: ${c};"></div>`;
          codeEl.textContent = `.spinner {\n  width: 48px;\n  height: 48px;\n  border: 4px solid #e2e8f0;\n  border-top-color: ${c};\n  border-radius: 50%;\n  animation: spin 1s linear infinite;\n}\n@keyframes spin {\n  to { transform: rotate(360deg); }\n}`;
        } else if (currentType === 'pulse') {
          mount.innerHTML = `<div class="w-12 h-12 rounded-full animate-ping opacity-75" style="background-color: ${c};"></div>`;
          codeEl.textContent = `.pulse {\n  width: 48px;\n  height: 48px;\n  border-radius: 50%;\n  background-color: ${c};\n  animation: ping 1s cubic-bezier(0, 0, 0.2, 1) infinite;\n}`;
        } else if (currentType === 'dots') {
          mount.innerHTML = `<div class="flex items-center gap-2"><div class="w-3.5 h-3.5 rounded-full animate-bounce" style="background-color: ${c}; animation-delay: 0s;"></div><div class="w-3.5 h-3.5 rounded-full animate-bounce" style="background-color: ${c}; animation-delay: 0.15s;"></div><div class="w-3.5 h-3.5 rounded-full animate-bounce" style="background-color: ${c}; animation-delay: 0.3s;"></div></div>`;
          codeEl.textContent = `.dots > div {\n  width: 14px;\n  height: 14px;\n  border-radius: 50%;\n  background-color: ${c};\n  animation: bounce 1s infinite alternate;\n}`;
        } else {
          mount.innerHTML = `<div class="w-12 h-12 rounded-full border-4 border-transparent animate-spin" style="border-top-color: ${c}; border-bottom-color: ${c};"></div>`;
          codeEl.textContent = `.dual-ring {\n  width: 48px;\n  height: 48px;\n  border: 4px solid transparent;\n  border-top-color: ${c};\n  border-bottom-color: ${c};\n  border-radius: 50%;\n  animation: spin 1.2s linear infinite;\n}`;
        }
      }

      area.querySelectorAll('.ldr-type-btn').forEach(btn => {
        btn.onclick = () => {
          area.querySelectorAll('.ldr-type-btn').forEach(el => el.className = 'ldr-type-btn px-3 py-2 rounded-xl text-xs font-bold border border-[var(--rule)]');
          btn.className = 'ldr-type-btn px-3 py-2 rounded-xl text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)]';
          currentType = btn.dataset.type;
          updateLoader();
        };
      });

      colInp.addEventListener('input', updateLoader);
      area.querySelector('#ldr-copy-css').onclick = () => copyBtnFeedback(area.querySelector('#ldr-copy-css'), codeEl.textContent);
      updateLoader();
      return true;
    }

    // 15. CSS Triangle Generator
    if (slug === 'css-triangle-generator' || path.includes('triangle-generator')) {
      area.innerHTML = `
        <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div class="space-y-4 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5">
            <h3 class="text-sm font-bold uppercase tracking-wider text-[var(--muted)]">Triangle Direction</h3>
            <div class="grid grid-cols-4 gap-2">
              <button type="button" class="tri-dir px-3 py-2 rounded-xl text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)]" data-dir="top">Top</button>
              <button type="button" class="tri-dir px-3 py-2 rounded-xl text-xs font-bold border border-[var(--rule)]" data-dir="bottom">Bottom</button>
              <button type="button" class="tri-dir px-3 py-2 rounded-xl text-xs font-bold border border-[var(--rule)]" data-dir="left">Left</button>
              <button type="button" class="tri-dir px-3 py-2 rounded-xl text-xs font-bold border border-[var(--rule)]" data-dir="right">Right</button>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Size (px)</label>
                <input id="tri-size" type="range" min="10" max="80" value="30" class="w-full accent-[var(--accent)]"/>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Color</label>
                <input id="tri-col" type="color" value="#f59e0b" class="h-8 w-full rounded border border-[var(--rule)] cursor-pointer"/>
              </div>
            </div>
          </div>
          <div class="flex flex-col space-y-4">
            <div class="flex-1 min-h-[220px] rounded-2xl border border-[var(--rule)] bg-slate-100 dark:bg-slate-900/60 p-8 flex items-center justify-center">
              <div id="tri-preview" class="w-0 h-0 transition-all"></div>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3">
              <div class="flex items-center justify-between gap-2 mb-2">
                <span class="text-xs font-bold text-[var(--muted)] uppercase">CSS Code</span>
                <button id="tri-copy-css" type="button" class="px-3 py-1 text-xs font-semibold rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 cursor-pointer">Copy CSS</button>
              </div>
              <pre id="tri-code" class="p-2 text-xs font-mono overflow-x-auto text-[var(--ink)] select-all bg-black/5 dark:bg-white/5 rounded-lg"></pre>
            </div>
          </div>
        </div>
      `;

      let dir = 'top';
      const size = area.querySelector('#tri-size'), col = area.querySelector('#tri-col');
      const box = area.querySelector('#tri-preview'), codeEl = area.querySelector('#tri-code');

      function updateTriangle() {
        const s = parseInt(size.value, 10);
        const c = col.value;
        box.style.border = 'none';

        let css = `width: 0;\nheight: 0;\n`;
        if (dir === 'top') {
          box.style.borderLeft = `${s}px solid transparent`;
          box.style.borderRight = `${s}px solid transparent`;
          box.style.borderBottom = `${s * 1.5}px solid ${c}`;
          css += `border-left: ${s}px solid transparent;\nborder-right: ${s}px solid transparent;\nborder-bottom: ${s * 1.5}px solid ${c};`;
        } else if (dir === 'bottom') {
          box.style.borderLeft = `${s}px solid transparent`;
          box.style.borderRight = `${s}px solid transparent`;
          box.style.borderTop = `${s * 1.5}px solid ${c}`;
          css += `border-left: ${s}px solid transparent;\nborder-right: ${s}px solid transparent;\nborder-top: ${s * 1.5}px solid ${c};`;
        } else if (dir === 'left') {
          box.style.borderTop = `${s}px solid transparent`;
          box.style.borderBottom = `${s}px solid transparent`;
          box.style.borderRight = `${s * 1.5}px solid ${c}`;
          css += `border-top: ${s}px solid transparent;\nborder-bottom: ${s}px solid transparent;\nborder-right: ${s * 1.5}px solid ${c};`;
        } else {
          box.style.borderTop = `${s}px solid transparent`;
          box.style.borderBottom = `${s}px solid transparent`;
          box.style.borderLeft = `${s * 1.5}px solid ${c}`;
          css += `border-top: ${s}px solid transparent;\nborder-bottom: ${s}px solid transparent;\nborder-left: ${s * 1.5}px solid ${c};`;
        }
        codeEl.textContent = css;
      }

      area.querySelectorAll('.tri-dir').forEach(b => {
        b.onclick = () => {
          area.querySelectorAll('.tri-dir').forEach(el => el.className = 'tri-dir px-3 py-2 rounded-xl text-xs font-bold border border-[var(--rule)]');
          b.className = 'tri-dir px-3 py-2 rounded-xl text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)]';
          dir = b.dataset.dir;
          updateTriangle();
        };
      });

      [size, col].forEach(el => el.addEventListener('input', updateTriangle));
      area.querySelector('#tri-copy-css').onclick = () => copyBtnFeedback(area.querySelector('#tri-copy-css'), codeEl.textContent);
      updateTriangle();
      return true;
    }

    // 16. PayPal Link Generator
    if (slug === 'paypal-link-generator' || path.includes('paypal-link')) {
      area.innerHTML = `
        <div class="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div class="space-y-4 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5">
            <h3 class="text-sm font-bold uppercase tracking-wider text-[var(--muted)]">PayPal Link Builder</h3>
            <div class="grid grid-cols-[1fr_100px] gap-3">
              <div>
                <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">PayPal Username / Me Handle</label>
                <input id="pp-user" type="text" value="jordanavery" class="w-full px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm font-semibold"/>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Currency</label>
                <select id="pp-cur" class="w-full px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm font-semibold">
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="CAD">CAD ($)</option>
                  <option value="AUD">AUD ($)</option>
                </select>
              </div>
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Amount (Optional)</label>
              <input id="pp-amt" type="number" value="50" min="1" step="any" class="w-full px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm font-mono"/>
            </div>
            <div class="flex items-center gap-3 pt-2">
              <a id="pp-test-link" href="#" target="_blank" rel="noopener noreferrer" class="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#0070ba] text-white hover:bg-[#003087] transition-all flex items-center gap-1.5 cursor-pointer">
                Pay via PayPal
              </a>
              <button id="pp-copy-btn" type="button" class="px-4 py-2.5 rounded-xl text-xs font-bold border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)] transition-all cursor-pointer">Copy URL</button>
            </div>
          </div>
          <div class="flex flex-col space-y-4">
            <div class="rounded-2xl border border-[var(--rule)] bg-[#003087] text-white p-5 flex flex-col justify-between min-h-[180px] shadow-sm">
              <div class="flex items-center justify-between border-b border-white/20 pb-3">
                <span class="font-bold text-sm tracking-wide">PayPal Checkout</span>
                <span class="text-xs bg-white/20 px-2 py-0.5 rounded font-mono" id="pp-cur-badge">USD</span>
              </div>
              <div class="my-4">
                <p class="text-xs text-white/70">Paying to</p>
                <p class="font-extrabold text-lg" id="pp-card-name">paypal.me/jordanavery</p>
                <p class="text-2xl font-black text-[#00c5ff] mt-1" id="pp-card-amt">$50.00</p>
              </div>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 flex items-center gap-4">
              <canvas id="pp-qr" class="w-20 h-20 bg-white p-1 rounded-lg border border-[var(--rule)] shrink-0"></canvas>
              <div class="text-xs space-y-1 overflow-hidden">
                <span class="font-bold uppercase tracking-wider text-[var(--muted)]">Payment QR Code</span>
                <p class="text-[var(--muted)] truncate" id="pp-url-preview">https://paypal.me/...</p>
              </div>
            </div>
          </div>
        </div>
      `;

      const uInp = area.querySelector('#pp-user'), curSel = area.querySelector('#pp-cur'), amtInp = area.querySelector('#pp-amt');
      const testLink = area.querySelector('#pp-test-link'), copyBtn = area.querySelector('#pp-copy-btn');
      const cardName = area.querySelector('#pp-card-name'), cardAmt = area.querySelector('#pp-card-amt'), urlPreview = area.querySelector('#pp-url-preview');
      const curBadge = area.querySelector('#pp-cur-badge'), qrCanvas = area.querySelector('#pp-qr');

      function updatePayPalLink() {
        const user = (uInp.value || '').trim().replace(/^@/, '');
        const amt = parseFloat(amtInp.value) || 0;
        const cur = curSel.value;
        const fullUrl = `https://paypal.me/${user}${amt > 0 ? '/' + amt + cur : ''}`;

        testLink.href = fullUrl;
        cardName.textContent = `paypal.me/${user}`;
        cardAmt.textContent = amt > 0 ? `${cur} ${amt.toFixed(2)}` : 'Any Amount';
        curBadge.textContent = cur;
        urlPreview.textContent = fullUrl;

        if (window.QRious) {
          new window.QRious({ element: qrCanvas, value: fullUrl, size: 160 });
        }
      }

      [uInp, curSel, amtInp].forEach(el => el.addEventListener('input', updatePayPalLink));
      copyBtn.onclick = () => copyBtnFeedback(copyBtn, testLink.href);
      updatePayPalLink();
      return true;
    }

    // 17. Mailto Link Generator
    if (slug === 'mailto-link-generator' || path.includes('mailto-link')) {
      area.innerHTML = `
        <div class="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div class="space-y-4 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5">
            <h3 class="text-sm font-bold uppercase tracking-wider text-[var(--muted)]">Email Composer</h3>
            <div>
              <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Recipient Email (To)</label>
              <input id="ml-to" type="email" value="contact@acme.com" class="w-full px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm font-semibold"/>
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Subject</label>
              <input id="ml-sub" type="text" value="Partnership Inquiry" class="w-full px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm"/>
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Body Message</label>
              <textarea id="ml-body" class="w-full h-24 p-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm resize-y">Hi team,\n\nI would like to explore a partnership opportunity with your team.</textarea>
            </div>
            <div class="flex items-center gap-3 pt-2">
              <a id="ml-test-link" href="#" class="px-5 py-2.5 rounded-xl text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 transition-all flex items-center gap-1.5 cursor-pointer">
                Launch Mail Client
              </a>
              <button id="ml-copy-btn" type="button" class="px-4 py-2.5 rounded-xl text-xs font-bold border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)] transition-all cursor-pointer">Copy Mailto</button>
            </div>
          </div>
          <div class="flex flex-col space-y-4">
            <div class="rounded-2xl border border-[var(--rule)] bg-white dark:bg-slate-900 p-5 flex flex-col justify-between min-h-[220px] shadow-sm">
              <div class="border-b border-[var(--rule)] pb-2 space-y-1 text-xs">
                <div class="flex gap-2"><span class="font-bold text-[var(--muted)] w-12">To:</span><span id="ml-card-to" class="text-[var(--ink)] font-mono">contact@acme.com</span></div>
                <div class="flex gap-2"><span class="font-bold text-[var(--muted)] w-12">Subject:</span><span id="ml-card-sub" class="text-[var(--ink)] font-semibold">Partnership Inquiry</span></div>
              </div>
              <div id="ml-card-body" class="my-4 text-xs text-[var(--ink)] whitespace-pre-wrap"></div>
              <div class="text-[10px] text-[var(--muted)] text-right">Standard RFC 6068 Mailto</div>
            </div>
            <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 flex items-center gap-4">
              <canvas id="ml-qr" class="w-20 h-20 bg-white p-1 rounded-lg border border-[var(--rule)] shrink-0"></canvas>
              <div class="text-xs space-y-1 overflow-hidden">
                <span class="font-bold uppercase tracking-wider text-[var(--muted)]">Mailto QR Code</span>
                <p class="text-[var(--muted)] truncate" id="ml-url-preview">mailto:...</p>
              </div>
            </div>
          </div>
        </div>
      `;

      const toInp = area.querySelector('#ml-to'), subInp = area.querySelector('#ml-sub'), bodyInp = area.querySelector('#ml-body');
      const testLink = area.querySelector('#ml-test-link'), copyBtn = area.querySelector('#ml-copy-btn');
      const cardTo = area.querySelector('#ml-card-to'), cardSub = area.querySelector('#ml-card-sub'), cardBody = area.querySelector('#ml-card-body');
      const urlPreview = area.querySelector('#ml-url-preview'), qrCanvas = area.querySelector('#ml-qr');

      function updateMailto() {
        const to = (toInp.value || '').trim();
        const sub = encodeURIComponent(subInp.value.trim());
        const body = encodeURIComponent(bodyInp.value.trim());
        const fullUrl = `mailto:${to}?subject=${sub}&body=${body}`;

        testLink.href = fullUrl;
        cardTo.textContent = to || '(No recipient)';
        cardSub.textContent = subInp.value || '(No subject)';
        cardBody.textContent = bodyInp.value || '';
        urlPreview.textContent = fullUrl;

        if (window.QRious) {
          new window.QRious({ element: qrCanvas, value: fullUrl, size: 160 });
        }
      }

      [toInp, subInp, bodyInp].forEach(el => el.addEventListener('input', updateMailto));
      copyBtn.onclick = () => copyBtnFeedback(copyBtn, testLink.href);
      updateMailto();
      return true;
    }

    // 18. YouTube Timestamp Link
    if (slug === 'youtube-timestamp-link' || path.includes('youtube-timestamp')) {
      area.innerHTML = `
        <div class="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div class="space-y-4 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-5">
            <h3 class="text-sm font-bold uppercase tracking-wider text-[var(--muted)]">Timestamp Controls</h3>
            <div>
              <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">YouTube Video URL or ID</label>
              <input id="yt-url" type="text" value="https://www.youtube.com/watch?v=dQw4w9WgXcQ" class="w-full px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm font-mono"/>
            </div>
            <div class="grid grid-cols-3 gap-3">
              <div>
                <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Hours</label>
                <input id="yt-h" type="number" min="0" value="0" class="w-full px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm font-mono"/>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Minutes</label>
                <input id="yt-m" type="number" min="0" max="59" value="1" class="w-full px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm font-mono"/>
              </div>
              <div>
                <label class="block text-xs font-semibold mb-1 text-[var(--muted)]">Seconds</label>
                <input id="yt-s" type="number" min="0" max="59" value="24" class="w-full px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm font-mono"/>
              </div>
            </div>
            <div class="flex items-center gap-3 pt-2">
              <a id="yt-test-link" href="#" target="_blank" rel="noopener noreferrer" class="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#ff0000] text-white hover:bg-[#cc0000] transition-all cursor-pointer">Open Video</a>
              <button id="yt-copy-btn" type="button" class="px-4 py-2.5 rounded-xl text-xs font-bold border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)] transition-all cursor-pointer">Copy URL</button>
            </div>
          </div>
          <div class="flex flex-col space-y-4">
            <div class="rounded-2xl border border-[var(--rule)] bg-slate-900 text-white p-5 flex flex-col justify-between min-h-[180px] shadow-sm">
              <div class="flex items-center gap-2 text-xs font-bold text-red-500 uppercase tracking-wider">
                <span class="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></span> YouTube Timestamp Link
              </div>
              <div class="my-4">
                <p class="text-xs text-slate-400">Target Time</p>
                <p class="text-2xl font-black text-white font-mono" id="yt-fmt-time">0h 1m 24s</p>
                <p class="text-xs text-emerald-400 font-mono mt-1" id="yt-sec-total">= 84 seconds</p>
              </div>
              <p class="text-xs text-slate-400 truncate" id="yt-full-url"></p>
            </div>
          </div>
        </div>
      `;

      const urlInp = area.querySelector('#yt-url'), hInp = area.querySelector('#yt-h'), mInp = area.querySelector('#yt-m'), sInp = area.querySelector('#yt-s');
      const testLink = area.querySelector('#yt-test-link'), copyBtn = area.querySelector('#yt-copy-btn');
      const fmtTime = area.querySelector('#yt-fmt-time'), secTotal = area.querySelector('#yt-sec-total'), fullUrlEl = area.querySelector('#yt-full-url');

      function updateYtLink() {
        const h = parseInt(hInp.value, 10) || 0;
        const m = parseInt(mInp.value, 10) || 0;
        const s = parseInt(sInp.value, 10) || 0;
        const totalSec = h * 3600 + m * 60 + s;

        let base = urlInp.value.trim() || 'https://youtu.be/dQw4w9WgXcQ';
        base = base.replace(/[?&]t=[^&]*/, '');
        const sep = base.includes('?') ? '&' : '?';
        const finalUrl = `${base}${sep}t=${totalSec}s`;

        testLink.href = finalUrl;
        fmtTime.textContent = `${h}h ${m}m ${s}s`;
        secTotal.textContent = `= ${totalSec} seconds`;
        fullUrlEl.textContent = finalUrl;
      }

      [urlInp, hInp, mInp, sInp].forEach(el => el.addEventListener('input', updateYtLink));
      copyBtn.onclick = () => copyBtnFeedback(copyBtn, testLink.href);
      updateYtLink();
      return true;
    }

    // 19. Meeting Notes Template
    if (slug === 'meeting-notes-template' || path.includes('meeting-notes')) {
      area.innerHTML = `
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Executive Meeting Notes</span>
            <div class="flex items-center gap-2">
              <button id="mn-print-btn" type="button" class="px-4 py-2 rounded-xl text-xs font-bold border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)] cursor-pointer">Print Sheet</button>
            </div>
          </div>

          <div id="mn-sheet" class="rounded-2xl border border-[var(--rule)] bg-white p-6 sm:p-8 space-y-5 text-slate-900 shadow-md">
            <div class="border-b-2 border-slate-900 pb-3">
              <input id="mn-title" type="text" value="Q4 Product Strategy & Architecture Sync" class="w-full text-xl font-extrabold text-slate-900 border-none outline-none bg-transparent"/>
              <div class="grid sm:grid-cols-3 gap-2 mt-2 text-xs text-slate-600">
                <input id="mn-date" type="text" value="Date: Today" class="bg-transparent border-none outline-none"/>
                <input id="mn-time" type="text" value="Time: 10:00 AM - 11:00 AM" class="bg-transparent border-none outline-none"/>
                <input id="mn-lead" type="text" value="Lead: Jordan Avery" class="bg-transparent border-none outline-none"/>
              </div>
            </div>

            <div class="space-y-2">
              <h4 class="text-xs font-bold uppercase tracking-wider text-teal-800">1. Attendees</h4>
              <input id="mn-att" type="text" value="Jordan Avery, Alex Rivera, Sarah Chen, David Miller" class="w-full text-xs text-slate-700 p-2 rounded border border-slate-200 outline-none"/>
            </div>

            <div class="space-y-2">
              <h4 class="text-xs font-bold uppercase tracking-wider text-teal-800">2. Agenda & Discussion</h4>
              <textarea id="mn-agenda" class="w-full h-24 text-xs text-slate-700 p-2 rounded border border-slate-200 outline-none resize-y">1. Review client-side performance milestones\n2. Finalize PDF template vector export standard\n3. Coordinate subagent roadmap</textarea>
            </div>

            <div class="space-y-2">
              <h4 class="text-xs font-bold uppercase tracking-wider text-teal-800">3. Action Items</h4>
              <table class="w-full text-xs border-collapse">
                <thead>
                  <tr class="bg-slate-100 text-left border-b border-slate-300">
                    <th class="p-2 font-bold">Action Item</th>
                    <th class="p-2 font-bold w-32">Owner</th>
                    <th class="p-2 font-bold w-24">Due Date</th>
                  </tr>
                </thead>
                <tbody>
                  <tr class="border-b border-slate-200">
                    <td class="p-2"><input type="text" value="Deploy edge worker updates" class="w-full bg-transparent outline-none"/></td>
                    <td class="p-2"><input type="text" value="Alex R." class="w-full bg-transparent outline-none"/></td>
                    <td class="p-2"><input type="text" value="Friday" class="w-full bg-transparent outline-none"/></td>
                  </tr>
                  <tr class="border-b border-slate-200">
                    <td class="p-2"><input type="text" value="Verify 23 live preview suites" class="w-full bg-transparent outline-none"/></td>
                    <td class="p-2"><input type="text" value="Jordan A." class="w-full bg-transparent outline-none"/></td>
                    <td class="p-2"><input type="text" value="Today" class="w-full bg-transparent outline-none"/></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;

      area.querySelector('#mn-print-btn').onclick = () => {
        printStyledDocument(area.querySelector('#mn-sheet'), 'Meeting Notes - Hivly');
      };
      return true;
    }

    // 20. Student Planner (/print/student-planner/)
    if (slug === 'student-planner' || path.includes('student-planner')) {
      area.innerHTML = `
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Weekly Student Planner</span>
            <button id="sp-print-btn" type="button" class="px-4 py-2 rounded-xl text-xs font-bold border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)] cursor-pointer">Print Planner</button>
          </div>

          <div id="sp-sheet" class="rounded-2xl border border-[var(--rule)] bg-white p-6 sm:p-8 space-y-5 text-slate-900 shadow-md">
            <div class="flex justify-between items-center border-b-2 border-indigo-600 pb-3">
              <div>
                <h3 class="text-xl font-black text-indigo-900">WEEKLY STUDY PLANNER</h3>
                <p class="text-xs text-slate-500">Academic Goals & Schedule</p>
              </div>
              <input type="text" value="Week of: Oct 26" class="text-right text-xs font-bold text-slate-700 bg-transparent outline-none"/>
            </div>

            <div class="grid sm:grid-cols-5 gap-3">
              ${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map(day => `
                <div class="rounded-xl border border-slate-200 p-3 space-y-2 bg-slate-50">
                  <h4 class="font-bold text-xs text-indigo-800 text-center">${day}</h4>
                  <textarea class="w-full h-32 p-1.5 text-[11px] bg-white border border-slate-200 rounded outline-none resize-none" placeholder="Classes & Study..."></textarea>
                </div>
              `).join('')}
            </div>

            <div class="grid sm:grid-cols-2 gap-4 pt-2">
              <div class="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <h4 class="text-xs font-bold text-indigo-800 uppercase">Top 3 Priorities</h4>
                <input type="text" value="1. Finish machine learning homework" class="w-full text-xs p-1.5 bg-white border rounded outline-none"/>
                <input type="text" value="2. Review calculus exam solutions" class="w-full text-xs p-1.5 bg-white border rounded outline-none"/>
                <input type="text" value="3. Prepare group presentation deck" class="w-full text-xs p-1.5 bg-white border rounded outline-none"/>
              </div>
              <div class="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <h4 class="text-xs font-bold text-indigo-800 uppercase">Assignment Deadlines</h4>
                <input type="text" value="• Math Problem Set (Due Wed 11:59 PM)" class="w-full text-xs p-1.5 bg-white border rounded outline-none"/>
                <input type="text" value="• Lab Report Draft (Due Fri 5:00 PM)" class="w-full text-xs p-1.5 bg-white border rounded outline-none"/>
              </div>
            </div>
          </div>
        </div>
      `;

      area.querySelector('#sp-print-btn').onclick = () => {
        printStyledDocument(area.querySelector('#sp-sheet'), 'Student Planner - Hivly');
      };
      return true;
    }

    // 21. Life in Weeks (/print/life-in-weeks/)
    if (slug === 'life-in-weeks' || path.includes('life-in-weeks')) {
      area.innerHTML = `
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
            <div class="flex items-center gap-3">
              <div>
                <label class="block text-[10px] font-bold uppercase text-[var(--muted)]">Birthday</label>
                <input id="liw-bday" type="date" value="2000-01-01" class="px-3 py-1.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold"/>
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-[var(--muted)]">Expectancy</label>
                <select id="liw-years" class="px-3 py-1.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold">
                  <option value="80">80 Years</option>
                  <option value="90" selected>90 Years</option>
                  <option value="100">100 Years</option>
                </select>
              </div>
            </div>
            <button id="liw-print-btn" type="button" class="px-4 py-2 rounded-xl text-xs font-bold border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)] cursor-pointer">Print Grid</button>
          </div>

          <div class="grid grid-cols-3 gap-4">
            <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] text-center">
              <p class="text-xs text-[var(--muted)] uppercase font-bold">Weeks Lived</p>
              <p id="liw-lived" class="text-2xl font-black text-rose-500 font-mono">1,350</p>
            </div>
            <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] text-center">
              <p class="text-xs text-[var(--muted)] uppercase font-bold">Weeks Remaining</p>
              <p id="liw-rem" class="text-2xl font-black text-emerald-500 font-mono">3,330</p>
            </div>
            <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] text-center">
              <p class="text-xs text-[var(--muted)] uppercase font-bold">% Elapsed</p>
              <p id="liw-pct" class="text-2xl font-black text-indigo-500 font-mono">28.8%</p>
            </div>
          </div>

          <div id="liw-sheet" class="rounded-2xl border border-[var(--rule)] bg-white p-4 sm:p-6 overflow-x-auto shadow-inner">
            <canvas id="liw-canvas" width="840" height="1200" class="w-full max-w-[840px] h-auto block mx-auto"></canvas>
          </div>
        </div>
      `;

      const bdayInp = area.querySelector('#liw-bday'), yrsSel = area.querySelector('#liw-years');
      const livedEl = area.querySelector('#liw-lived'), remEl = area.querySelector('#liw-rem'), pctEl = area.querySelector('#liw-pct');
      const cv = area.querySelector('#liw-canvas'), ctx2d = cv.getContext('2d');

      function renderLifeInWeeks() {
        const bday = new Date(bdayInp.value || '2000-01-01');
        const now = new Date();
        const totalYears = parseInt(yrsSel.value, 10);
        const totalWeeks = totalYears * 52;
        const livedWeeks = Math.max(0, Math.floor((now - bday) / (7 * 24 * 60 * 60 * 1000)));
        const remWeeks = Math.max(0, totalWeeks - livedWeeks);
        const pct = ((livedWeeks / totalWeeks) * 100).toFixed(1);

        livedEl.textContent = livedWeeks.toLocaleString();
        remEl.textContent = remWeeks.toLocaleString();
        pctEl.textContent = pct + '%';

        ctx2d.clearRect(0, 0, cv.width, cv.height);
        ctx2d.fillStyle = '#ffffff';
        ctx2d.fillRect(0, 0, cv.width, cv.height);

        // Title
        ctx2d.fillStyle = '#0f172a';
        ctx2d.font = 'bold 20px ui-sans-serif, system-ui, sans-serif';
        ctx2d.fillText('LIFE IN WEEKS', 40, 40);
        ctx2d.font = '12px ui-sans-serif, system-ui, sans-serif';
        ctx2d.fillStyle = '#64748b';
        ctx2d.fillText(`${totalYears} Years · 52 Weeks per row · ${livedWeeks} weeks lived (${pct}%)`, 40, 60);

        const startX = 40, startY = 85;
        const cols = 52;
        const boxSize = 11;
        const gap = 3.5;

        for (let y = 0; y < totalYears; y++) {
          // Decade marker
          if (y % 10 === 0) {
            ctx2d.fillStyle = '#0f172a';
            ctx2d.font = 'bold 9px ui-sans-serif, system-ui, sans-serif';
            ctx2d.fillText(`${y}`, startX - 24, startY + y * (boxSize + gap) + 9);
          }

          for (let w = 0; w < cols; w++) {
            const weekIdx = y * cols + w;
            const px = startX + w * (boxSize + gap);
            const py = startY + y * (boxSize + gap);

            if (weekIdx < livedWeeks) {
              ctx2d.fillStyle = '#0f172a';
              ctx2d.fillRect(px, py, boxSize, boxSize);
            } else if (weekIdx === livedWeeks) {
              ctx2d.fillStyle = '#ef4444';
              ctx2d.fillRect(px, py, boxSize, boxSize);
            } else {
              ctx2d.strokeStyle = '#cbd5e1';
              ctx2d.lineWidth = 1;
              ctx2d.strokeRect(px, py, boxSize, boxSize);
            }
          }
        }
      }

      bdayInp.addEventListener('input', renderLifeInWeeks);
      yrsSel.addEventListener('change', renderLifeInWeeks);
      area.querySelector('#liw-print-btn').onclick = () => {
        printStyledDocument(area.querySelector('#liw-sheet'), 'Life in Weeks - Hivly');
      };
      renderLifeInWeeks();
      return true;
    }

    // 22. HTML Table Generator
    if (slug === 'html-table-generator' || path.includes('html-table')) {
      area.innerHTML = `
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
            <div class="flex items-center gap-2">
              <button id="tbl-add-row" type="button" class="px-3.5 py-1.5 rounded-lg text-xs font-bold border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)] cursor-pointer">+ Row</button>
              <button id="tbl-add-col" type="button" class="px-3.5 py-1.5 rounded-lg text-xs font-bold border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)] cursor-pointer">+ Column</button>
              <button id="tbl-del-row" type="button" class="px-3.5 py-1.5 rounded-lg text-xs font-bold border border-[var(--rule)] bg-[var(--card)] text-[var(--muted)] hover:text-rose-500 cursor-pointer">- Row</button>
            </div>
            <div class="flex items-center gap-2">
              <button id="tbl-copy-html" type="button" class="px-4 py-2 rounded-xl text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 cursor-pointer">Copy HTML</button>
              <button id="tbl-copy-md" type="button" class="px-3.5 py-2 rounded-xl text-xs font-bold border border-[var(--rule)] bg-[var(--card)] hover:border-[var(--accent)] cursor-pointer">Copy Markdown</button>
            </div>
          </div>

          <div class="overflow-x-auto rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-4">
            <table id="tbl-grid" class="w-full text-xs border-collapse">
              <thead>
                <tr class="bg-[var(--bg)] border-b border-[var(--rule)]">
                  <th class="p-2.5 text-left font-bold"><input type="text" value="Item Name" class="w-full bg-transparent font-bold outline-none"/></th>
                  <th class="p-2.5 text-left font-bold"><input type="text" value="Category" class="w-full bg-transparent font-bold outline-none"/></th>
                  <th class="p-2.5 text-left font-bold"><input type="text" value="Price ($)" class="w-full bg-transparent font-bold outline-none"/></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[var(--rule)]">
                <tr>
                  <td class="p-2"><input type="text" value="Pro Subscription" class="w-full bg-transparent outline-none"/></td>
                  <td class="p-2"><input type="text" value="Software" class="w-full bg-transparent outline-none"/></td>
                  <td class="p-2"><input type="text" value="19.00" class="w-full bg-transparent outline-none"/></td>
                </tr>
                <tr>
                  <td class="p-2"><input type="text" value="Enterprise API" class="w-full bg-transparent outline-none"/></td>
                  <td class="p-2"><input type="text" value="Cloud" class="w-full bg-transparent outline-none"/></td>
                  <td class="p-2"><input type="text" value="99.00" class="w-full bg-transparent outline-none"/></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      `;

      const grid = area.querySelector('#tbl-grid');
      const addRow = area.querySelector('#tbl-add-row'), addCol = area.querySelector('#tbl-add-col'), delRow = area.querySelector('#tbl-del-row');

      addRow.onclick = () => {
        const tr = document.createElement('tr');
        const colCount = grid.querySelectorAll('thead th').length;
        for (let i = 0; i < colCount; i++) {
          const td = document.createElement('td');
          td.className = 'p-2';
          td.innerHTML = '<input type="text" value="Cell data" class="w-full bg-transparent outline-none"/>';
          tr.appendChild(td);
        }
        grid.querySelector('tbody').appendChild(tr);
      };

      delRow.onclick = () => {
        const rows = grid.querySelectorAll('tbody tr');
        if (rows.length > 1) rows[rows.length - 1].remove();
      };

      addCol.onclick = () => {
        const th = document.createElement('th');
        th.className = 'p-2.5 text-left font-bold';
        th.innerHTML = '<input type="text" value="New Header" class="w-full bg-transparent font-bold outline-none"/>';
        grid.querySelector('thead tr').appendChild(th);

        grid.querySelectorAll('tbody tr').forEach(tr => {
          const td = document.createElement('td');
          td.className = 'p-2';
          td.innerHTML = '<input type="text" value="Cell" class="w-full bg-transparent outline-none"/>';
          tr.appendChild(td);
        });
      };

      area.querySelector('#tbl-copy-html').onclick = () => {
        const headers = Array.from(grid.querySelectorAll('thead th input')).map(i => i.value);
        const rows = Array.from(grid.querySelectorAll('tbody tr')).map(tr => Array.from(tr.querySelectorAll('td input')).map(i => i.value));
        const html = `<table>\n  <thead>\n    <tr>\n      ${headers.map(h => `<th>${escapeHtml(h)}</th>`).join('\n      ')}\n    </tr>\n  </thead>\n  <tbody>\n${rows.map(r => `    <tr>\n      ${r.map(c => `<td>${escapeHtml(c)}</td>`).join('\n      ')}\n    </tr>`).join('\n')}\n  </tbody>\n</table>`;
        copyBtnFeedback(area.querySelector('#tbl-copy-html'), html);
      };

      area.querySelector('#tbl-copy-md').onclick = () => {
        const headers = Array.from(grid.querySelectorAll('thead th input')).map(i => i.value);
        const rows = Array.from(grid.querySelectorAll('tbody tr')).map(tr => Array.from(tr.querySelectorAll('td input')).map(i => i.value));
        const md = `| ${headers.join(' | ')} |\n| ${headers.map(() => '---').join(' | ')} |\n${rows.map(r => `| ${r.join(' | ')} |`).join('\n')}`;
        copyBtnFeedback(area.querySelector('#tbl-copy-md'), md);
      };

      return true;
    }

    // 23. Org Chart Maker (/draw/org-chart-maker/)
    if (slug === 'org-chart-maker' || path.includes('org-chart')) {
      area.innerHTML = `
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Organization Hierarchy</span>
            <div class="flex items-center gap-2">
              <button id="oc-dl-svg" type="button" class="px-4 py-2 rounded-xl text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 cursor-pointer">Download SVG</button>
            </div>
          </div>

          <div class="rounded-2xl border border-[var(--rule)] bg-slate-50 dark:bg-slate-900/60 p-6 flex flex-col items-center justify-center min-h-[360px] overflow-x-auto">
            <div id="oc-tree" class="flex flex-col items-center space-y-8 min-w-[500px]">
              <!-- Level 1 -->
              <div class="p-3.5 rounded-xl border-2 border-indigo-500 bg-white dark:bg-slate-800 shadow-md text-center w-48">
                <input type="text" value="Alex Morgan" class="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 text-center w-full bg-transparent outline-none"/>
                <input type="text" value="Chief Executive Officer" class="text-[11px] text-slate-500 text-center w-full bg-transparent outline-none"/>
              </div>

              <!-- Connecting Line -->
              <div class="w-0.5 h-6 bg-slate-300 dark:bg-slate-700 -my-4"></div>

              <!-- Level 2 -->
              <div class="grid grid-cols-3 gap-6 relative">
                <div class="p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm text-center w-40">
                  <input type="text" value="Jordan Avery" class="text-xs font-bold text-slate-900 dark:text-white text-center w-full bg-transparent outline-none"/>
                  <input type="text" value="VP of Product" class="text-[10px] text-teal-600 font-semibold text-center w-full bg-transparent outline-none"/>
                </div>
                <div class="p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm text-center w-40">
                  <input type="text" value="David Chen" class="text-xs font-bold text-slate-900 dark:text-white text-center w-full bg-transparent outline-none"/>
                  <input type="text" value="VP of Engineering" class="text-[10px] text-teal-600 font-semibold text-center w-full bg-transparent outline-none"/>
                </div>
                <div class="p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm text-center w-40">
                  <input type="text" value="Elena Rostova" class="text-xs font-bold text-slate-900 dark:text-white text-center w-full bg-transparent outline-none"/>
                  <input type="text" value="VP of Marketing" class="text-[10px] text-teal-600 font-semibold text-center w-full bg-transparent outline-none"/>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      area.querySelector('#oc-dl-svg').onclick = () => {
        const vals = Array.from(area.querySelectorAll('#oc-tree input')).map(el => escapeHtml((el.value || '').trim()));
        const [
          ceoName = 'Alex Morgan', ceoRole = 'Chief Executive Officer',
          p1Name = 'Jordan Avery', p1Role = 'VP of Product',
          p2Name = 'David Chen', p2Role = 'VP of Engineering',
          p3Name = 'Elena Rostova', p3Role = 'VP of Marketing'
        ] = vals;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300" viewBox="0 0 600 300"><rect width="600" height="300" fill="#f8fafc"/><rect x="220" y="30" width="160" height="60" rx="8" fill="#ffffff" stroke="#6366f1" stroke-width="2"/><text x="300" y="55" font-family="sans-serif" font-weight="bold" font-size="12" fill="#4338ca" text-anchor="middle">${ceoName}</text><text x="300" y="75" font-family="sans-serif" font-size="10" fill="#64748b" text-anchor="middle">${ceoRole}</text><line x1="300" y1="90" x2="300" y2="130" stroke="#cbd5e1" stroke-width="2"/><line x1="120" y1="130" x2="480" y2="130" stroke="#cbd5e1" stroke-width="2"/><rect x="50" y="150" width="140" height="55" rx="8" fill="#ffffff" stroke="#cbd5e1"/><text x="120" y="175" font-family="sans-serif" font-weight="bold" font-size="11" fill="#0f172a" text-anchor="middle">${p1Name}</text><text x="120" y="192" font-family="sans-serif" font-size="9" fill="#0f766e" text-anchor="middle">${p1Role}</text><rect x="230" y="150" width="140" height="55" rx="8" fill="#ffffff" stroke="#cbd5e1"/><text x="300" y="175" font-family="sans-serif" font-weight="bold" font-size="11" fill="#0f172a" text-anchor="middle">${p2Name}</text><text x="300" y="192" font-family="sans-serif" font-size="9" fill="#0f766e" text-anchor="middle">${p2Role}</text><rect x="410" y="150" width="140" height="55" rx="8" fill="#ffffff" stroke="#cbd5e1"/><text x="480" y="175" font-family="sans-serif" font-weight="bold" font-size="11" fill="#0f172a" text-anchor="middle">${p3Name}</text><text x="480" y="192" font-family="sans-serif" font-size="9" fill="#0f766e" text-anchor="middle">${p3Role}</text></svg>`;
        downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'org-chart.svg');
      };

      return true;
    }


    // ==========================================
    // 25. AUDITORY REACTION TIME DRILL
    // ==========================================
    if (slug === 'auditory-reaction-time' || path.includes('auditory-reaction-time')) {
      let state = 'waiting'; // 'waiting', 'primed', 'ready'
      let timerId = null;
      let startTime = 0;
      let times = [];

      area.innerHTML = `
        <div class="flex flex-col items-center justify-center space-y-6 max-w-xl mx-auto py-6">
          <div id="art-pad" class="w-full min-h-[260px] rounded-3xl border-2 border-dashed border-[var(--rule)] bg-[var(--card)] flex flex-col items-center justify-center p-8 text-center cursor-pointer select-none transition-all duration-200 active:scale-95 shadow-md hover:border-[var(--accent)]">
            <div id="art-icon" class="text-5xl mb-3">🎧</div>
            <h3 id="art-status" class="text-2xl font-black text-[var(--ink)]">Click to Start</h3>
            <p id="art-sub" class="text-sm text-[var(--muted)] mt-1.5 max-w-xs">Put on headphones or turn up volume. When you hear the beep, tap as fast as you can!</p>
          </div>

          <div class="w-full grid grid-cols-4 gap-3 p-4 rounded-2xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold text-[var(--ink)] text-center">
            <div><p class="text-[10px] uppercase text-[var(--muted)] mb-1">Rounds</p><span id="art-count" class="font-bold text-[var(--accent-deep)] font-mono text-base">0 / 5</span></div>
            <div><p class="text-[10px] uppercase text-[var(--muted)] mb-1">Last</p><span id="art-last" class="font-bold font-mono text-[var(--accent-deep)] text-base">—</span></div>
            <div><p class="text-[10px] uppercase text-[var(--muted)] mb-1">Average</p><span id="art-avg" class="font-bold font-mono text-emerald-600 dark:text-emerald-400 text-base">—</span></div>
            <div><p class="text-[10px] uppercase text-[var(--muted)] mb-1">Best</p><span id="art-best" class="font-bold font-mono text-amber-500 text-base">—</span></div>
          </div>
        </div>
      `;

      const pad = area.querySelector('#art-pad');
      const icon = area.querySelector('#art-icon');
      const status = area.querySelector('#art-status');
      const sub = area.querySelector('#art-sub');
      const countSpan = area.querySelector('#art-count');
      const lastSpan = area.querySelector('#art-last');
      const avgSpan = area.querySelector('#art-avg');
      const bestSpan = area.querySelector('#art-best');

      function getBestArt() { return localStorage.getItem('hivly_best_art') || '—'; }
      bestSpan.textContent = getBestArt() !== '—' ? `${getBestArt()} ms` : '—';

      function playTone() {
        try {
          const actx = new (window.AudioContext || window.webkitAudioContext)();
          const osc = actx.createOscillator();
          const gain = actx.createGain();
          osc.connect(gain);
          gain.connect(actx.destination);
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, actx.currentTime);
          gain.gain.setValueAtTime(0.35, actx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 0.15);
          osc.start();
          osc.stop(actx.currentTime + 0.15);
        } catch (_) {}
      }

      function startRound() {
        state = 'primed';
        pad.className = 'w-full min-h-[260px] rounded-3xl border-2 border-amber-500 bg-amber-500/10 flex flex-col items-center justify-center p-8 text-center cursor-pointer select-none transition-all duration-200 shadow-md';
        icon.textContent = '🤫';
        status.textContent = 'Wait for the beep...';
        sub.textContent = 'Stay alert and listen closely!';

        const delay = Math.floor(Math.random() * 2500) + 1500;
        timerId = setTimeout(() => {
          state = 'ready';
          startTime = performance.now();
          playTone();
          pad.className = 'w-full min-h-[260px] rounded-3xl border-2 border-emerald-500 bg-emerald-500/20 flex flex-col items-center justify-center p-8 text-center cursor-pointer select-none transition-all duration-200 shadow-md scale-[1.02]';
          icon.textContent = '🔊';
          status.textContent = 'CLICK NOW!';
          sub.textContent = 'Tap as fast as you can!';
        }, delay);
      }

      pad.onclick = () => {
        if (state === 'waiting') {
          startRound();
        } else if (state === 'primed') {
          clearTimeout(timerId);
          state = 'waiting';
          pad.className = 'w-full min-h-[260px] rounded-3xl border-2 border-rose-500 bg-rose-500/15 flex flex-col items-center justify-center p-8 text-center cursor-pointer select-none transition-all duration-200 shadow-md';
          icon.textContent = '⚠️';
          status.textContent = 'Too early!';
          sub.textContent = 'You clicked before the beep. Tap anywhere to try again.';
        } else if (state === 'ready') {
          const ms = Math.round(performance.now() - startTime);
          times.push(ms);
          lastSpan.textContent = `${ms} ms`;
          countSpan.textContent = `${times.length} / 5`;

          const sum = times.reduce((a, b) => a + b, 0);
          const avg = Math.round(sum / times.length);
          avgSpan.textContent = `${avg} ms`;

          const best = parseInt(getBestArt(), 10);
          if (isNaN(best) || ms < best) {
            localStorage.setItem('hivly_best_art', String(ms));
            bestSpan.textContent = `${ms} ms`;
          }

          state = 'waiting';
          if (times.length >= 5) {
            pad.className = 'w-full min-h-[260px] rounded-3xl border-2 border-teal-500 bg-teal-500/15 flex flex-col items-center justify-center p-8 text-center cursor-pointer select-none transition-all duration-200 shadow-md';
            icon.textContent = '🏆';
            status.textContent = `Completed: ${avg} ms avg`;
            sub.textContent = `Fastest tap: ${Math.min(...times)} ms. Tap anywhere to restart.`;
            times = [];
          } else {
            pad.className = 'w-full min-h-[260px] rounded-3xl border-2 border-[var(--rule)] bg-[var(--card)] flex flex-col items-center justify-center p-8 text-center cursor-pointer select-none transition-all duration-200 shadow-md';
            icon.textContent = '⚡';
            status.textContent = `${ms} ms`;
            sub.textContent = 'Nice reflexes! Tap to start round ' + (times.length + 1) + '.';
          }
        }
      };
      return true;
    }

    // ==========================================
    // 26. HEARING AGE TEST
    // ==========================================
    if (slug === 'hearing-age-test' || path.includes('hearing-age-test')) {
      const frequencies = [
        { hz: 8000, age: '65+ years', label: '8,000 Hz' },
        { hz: 10000, age: '~60 years', label: '10,000 Hz' },
        { hz: 12000, age: '~50 years', label: '12,000 Hz' },
        { hz: 14000, age: '~40 years', label: '14,000 Hz' },
        { hz: 15000, age: '~30 years', label: '15,000 Hz' },
        { hz: 16000, age: '~24 years', label: '16,000 Hz' },
        { hz: 17400, age: '~20 years', label: '17,400 Hz' },
        { hz: 19000, age: '~16 years', label: '19,000 Hz' },
        { hz: 20000, age: 'Under 15 years', label: '20,000 Hz' }
      ];

      let currentIdx = 0;
      let highestHeardIdx = -1;
      let isPlaying = false;
      let actx = null;
      let osc = null;
      let gainNode = null;

      area.innerHTML = `
        <div class="max-w-xl mx-auto space-y-6 py-6">
          <div class="rounded-3xl border border-[var(--rule)] bg-[var(--card)] p-6 sm:p-8 text-center space-y-6 shadow-md">
            <div>
              <span class="text-xs uppercase font-bold tracking-wider text-[var(--accent-deep)]">Frequency Level</span>
              <div id="hat-freq" class="text-4xl sm:text-5xl font-black text-[var(--ink)] mt-1 font-mono">${frequencies[0].label}</div>
              <p class="text-xs text-[var(--muted)] mt-1">Normal hearing threshold for: <strong id="hat-est" class="text-[var(--ink)]">${frequencies[0].age}</strong></p>
            </div>

            <div class="flex items-center justify-center gap-3">
              <button id="hat-play-btn" type="button" class="px-6 py-3 rounded-2xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-sm hover:opacity-90 active:scale-95 transition-all shadow-md flex items-center gap-2">
                <span id="hat-btn-icon">▶</span> <span id="hat-btn-txt">Play Tone</span>
              </button>
            </div>

            <div class="pt-4 border-t border-[var(--rule)] space-y-3">
              <p class="text-xs font-semibold text-[var(--muted)]">Can you clearly hear the tone right now?</p>
              <div class="flex items-center justify-center gap-3">
                <button id="hat-yes-btn" type="button" class="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs sm:text-sm hover:bg-emerald-700 active:scale-95 transition-all shadow-sm">
                  Yes, I hear it ✓
                </button>
                <button id="hat-no-btn" type="button" class="flex-1 py-2.5 rounded-xl bg-zinc-700 text-zinc-100 font-bold text-xs sm:text-sm hover:bg-zinc-600 active:scale-95 transition-all shadow-sm">
                  No, I hear nothing ✕
                </button>
              </div>
            </div>
          </div>

          <div id="hat-result-card" class="hidden rounded-2xl border border-[var(--rule)] bg-[var(--bg)] p-5 text-center space-y-2">
            <p class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Your Estimated Hearing Age</p>
            <div id="hat-final-age" class="text-3xl font-black text-emerald-600 dark:text-emerald-400">Under 25 years</div>
            <p id="hat-final-desc" class="text-xs text-[var(--muted)]">Your ears can detect frequencies up to 16,000 Hz.</p>
          </div>
        </div>
      `;

      const freqEl = area.querySelector('#hat-freq');
      const estEl = area.querySelector('#hat-est');
      const playBtn = area.querySelector('#hat-play-btn');
      const btnIcon = area.querySelector('#hat-btn-icon');
      const btnTxt = area.querySelector('#hat-btn-txt');
      const yesBtn = area.querySelector('#hat-yes-btn');
      const noBtn = area.querySelector('#hat-no-btn');
      const resultCard = area.querySelector('#hat-result-card');
      const finalAge = area.querySelector('#hat-final-age');
      const finalDesc = area.querySelector('#hat-final-desc');

      function stopTone() {
        if (osc) {
          try { osc.stop(); osc.disconnect(); } catch (_) {}
          osc = null;
        }
        isPlaying = false;
        btnIcon.textContent = '▶';
        btnTxt.textContent = 'Play Tone';
        playBtn.classList.remove('bg-rose-600', 'text-white');
        playBtn.classList.add('bg-[var(--accent)]', 'text-[var(--accent-ink)]');
      }

      function startTone(hz) {
        stopTone();
        try {
          if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
          if (actx.state === 'suspended') actx.resume();

          osc = actx.createOscillator();
          gainNode = actx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(hz, actx.currentTime);
          gainNode.gain.setValueAtTime(0.3, actx.currentTime);

          osc.connect(gainNode);
          gainNode.connect(actx.destination);
          osc.start();

          isPlaying = true;
          btnIcon.textContent = '⏸';
          btnTxt.textContent = 'Stop Tone';
          playBtn.classList.remove('bg-[var(--accent)]', 'text-[var(--accent-ink)]');
          playBtn.classList.add('bg-rose-600', 'text-white');
        } catch (_) {}
      }

      playBtn.onclick = () => {
        if (isPlaying) {
          stopTone();
        } else {
          startTone(frequencies[currentIdx].hz);
        }
      };

      yesBtn.onclick = () => {
        stopTone();
        highestHeardIdx = currentIdx;
        if (currentIdx < frequencies.length - 1) {
          currentIdx++;
          freqEl.textContent = frequencies[currentIdx].label;
          estEl.textContent = frequencies[currentIdx].age;
          startTone(frequencies[currentIdx].hz);
        } else {
          finishTest();
        }
      };

      noBtn.onclick = () => {
        stopTone();
        finishTest();
      };

      function finishTest() {
        resultCard.classList.remove('hidden');
        if (highestHeardIdx === -1) {
          finalAge.textContent = '65+ years';
          finalDesc.textContent = 'Unable to hear tones at 8,000 Hz. Ensure device volume is up and headphones are connected.';
        } else {
          const item = frequencies[highestHeardIdx];
          finalAge.textContent = item.age;
          finalDesc.textContent = `Your ears detected high-frequency audio up to ${item.label}.`;
        }
      }

      return true;
    }

    // ==========================================
    // 27. TIME PERCEPTION TEST
    // ==========================================
    if (slug === 'time-perception-test' || path.includes('time-perception-test')) {
      let targetSeconds = 5;
      let startTime = 0;
      let isRunning = false;

      area.innerHTML = `
        <div class="max-w-xl mx-auto space-y-6 py-6 text-center">
          <div class="flex items-center justify-center gap-2">
            <span class="text-xs font-semibold text-[var(--muted)]">Target Interval:</span>
            ${[3, 5, 10, 15, 30].map(s => `
              <button type="button" data-sec="${s}" class="tpt-sec-btn px-3 py-1.5 rounded-lg text-xs font-bold border border-[var(--rule)] ${s === 5 ? 'bg-[var(--accent)] text-[var(--accent-ink)]' : 'bg-[var(--card)] text-[var(--muted)] hover:text-[var(--ink)]'} transition-colors">
                ${s}s
              </button>
            `).join('')}
          </div>

          <div id="tpt-box" class="min-h-[240px] rounded-3xl border-2 border-[var(--rule)] bg-[var(--card)] p-8 flex flex-col items-center justify-center space-y-4 shadow-md select-none transition-all">
            <span id="tpt-badge" class="text-xs uppercase font-bold tracking-wider text-[var(--accent-deep)]">Estimated Target: ${targetSeconds}.0 seconds</span>
            <div id="tpt-display" class="text-5xl font-black text-[var(--ink)] font-mono">--.- s</div>
            <p id="tpt-hint" class="text-xs text-[var(--muted)] max-w-sm">Press Start, count silently without looking at any clock, and press Stop when you feel exactly ${targetSeconds}.0s has passed.</p>
            <button id="tpt-action-btn" type="button" class="px-8 py-3.5 rounded-2xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-base hover:opacity-90 active:scale-95 shadow-md transition-all cursor-pointer">
              Start Timer
            </button>
          </div>

          <div id="tpt-result" class="hidden rounded-2xl border border-[var(--rule)] bg-[var(--bg)] p-5 text-center space-y-2">
            <span id="tpt-res-tag" class="text-xs font-bold uppercase tracking-wider text-emerald-600">Precision Result</span>
            <div id="tpt-res-title" class="text-3xl font-black text-[var(--ink)] font-mono">5.12s (97.6% Accuracy)</div>
            <p id="tpt-res-desc" class="text-xs text-[var(--muted)]">You were off by +120ms (slight overestimation).</p>
          </div>
        </div>
      `;

      const box = area.querySelector('#tpt-box');
      const badge = area.querySelector('#tpt-badge');
      const display = area.querySelector('#tpt-display');
      const hint = area.querySelector('#tpt-hint');
      const actionBtn = area.querySelector('#tpt-action-btn');
      const resultCard = area.querySelector('#tpt-result');
      const resTag = area.querySelector('#tpt-res-tag');
      const resTitle = area.querySelector('#tpt-res-title');
      const resDesc = area.querySelector('#tpt-res-desc');

      area.querySelectorAll('.tpt-sec-btn').forEach(btn => {
        btn.onclick = () => {
          if (isRunning) return;
          targetSeconds = parseInt(btn.getAttribute('data-sec'), 10);
          area.querySelectorAll('.tpt-sec-btn').forEach(b => {
            b.className = (b === btn) ? 'tpt-sec-btn px-3 py-1.5 rounded-lg text-xs font-bold border border-[var(--rule)] bg-[var(--accent)] text-[var(--accent-ink)]' : 'tpt-sec-btn px-3 py-1.5 rounded-lg text-xs font-bold border border-[var(--rule)] bg-[var(--card)] text-[var(--muted)] hover:text-[var(--ink)]';
          });
          badge.textContent = `Estimated Target: ${targetSeconds}.0 seconds`;
          hint.textContent = `Press Start, count silently without looking at any clock, and press Stop when you feel exactly ${targetSeconds}.0s has passed.`;
          display.textContent = '--.- s';
          resultCard.classList.add('hidden');
        };
      });

      actionBtn.onclick = () => {
        if (!isRunning) {
          isRunning = true;
          startTime = performance.now();
          actionBtn.textContent = 'STOP NOW';
          actionBtn.className = 'px-8 py-3.5 rounded-2xl bg-rose-600 text-white font-bold text-base hover:opacity-90 active:scale-95 shadow-md transition-all cursor-pointer';
          box.className = 'min-h-[240px] rounded-3xl border-2 border-amber-500 bg-amber-500/10 p-8 flex flex-col items-center justify-center space-y-4 shadow-md select-none transition-all';
          display.textContent = 'Counting...';
          display.className = 'text-3xl font-black text-amber-500 font-mono animate-pulse';
          resultCard.classList.add('hidden');
        } else {
          isRunning = false;
          const elapsed = (performance.now() - startTime) / 1000;
          actionBtn.textContent = 'Test Again';
          actionBtn.className = 'px-8 py-3.5 rounded-2xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-base hover:opacity-90 active:scale-95 shadow-md transition-all cursor-pointer';
          box.className = 'min-h-[240px] rounded-3xl border-2 border-[var(--rule)] bg-[var(--card)] p-8 flex flex-col items-center justify-center space-y-4 shadow-md select-none transition-all';
          display.textContent = `${elapsed.toFixed(2)} s`;
          display.className = 'text-5xl font-black text-[var(--ink)] font-mono';

          const diff = elapsed - targetSeconds;
          const errorPct = Math.min(100, (Math.abs(diff) / targetSeconds) * 100);
          const accuracyPct = (100 - errorPct).toFixed(1);

          resultCard.classList.remove('hidden');
          resTitle.textContent = `${elapsed.toFixed(2)}s (${accuracyPct}% Accuracy)`;
          if (Math.abs(diff) < 0.25) {
            resTag.textContent = '🌟 Clockwork Precision!';
            resTag.className = 'text-xs font-bold uppercase tracking-wider text-emerald-600';
          } else {
            resTag.textContent = diff > 0 ? 'Overestimation' : 'Underestimation';
            resTag.className = 'text-xs font-bold uppercase tracking-wider text-amber-600';
          }
          resDesc.textContent = `Off by ${(diff > 0 ? '+' : '') + Math.round(diff * 1000)}ms relative to ${targetSeconds}.0s target.`;
        }
      };
      return true;
    }

    // ==========================================
    // 28. COLOR BLINDNESS TEST (Ishihara Plates)
    // ==========================================
    if (slug === 'color-blindness-test' || path.includes('color-blindness-test')) {
      const plates = [
        { num: '12', options: ['12', '72', 'Nothing'], type: 'control', hint: 'Everyone with normal or deficient vision should see 12.' },
        { num: '8', options: ['8', '3', 'Nothing'], type: 'rg', hint: 'Red-green color deficiency often reads this as 3.' },
        { num: '6', options: ['6', '5', 'Nothing'], type: 'rg', hint: 'Protan/Deutan deficiency may see nothing or 5.' },
        { num: '29', options: ['29', '70', 'Nothing'], type: 'rg', hint: 'Red-green deficiency reads this as 70.' },
        { num: '57', options: ['57', '35', 'Nothing'], type: 'rg', hint: 'Red-green deficiency reads this as 35.' },
        { num: '74', options: ['74', '21', 'Nothing'], type: 'rg', hint: 'Red-green deficiency reads this as 21.' }
      ];

      let plateIdx = 0;
      let score = 0;

      area.innerHTML = `
        <div class="max-w-xl mx-auto space-y-6 py-6 text-center">
          <div class="rounded-3xl border border-[var(--rule)] bg-[var(--card)] p-6 sm:p-8 flex flex-col items-center justify-center space-y-6 shadow-md">
            <div class="flex items-center justify-between w-full text-xs font-bold text-[var(--muted)]">
              <span>Plate <span id="cbt-step">1</span> of ${plates.length}</span>
              <span id="cbt-score">Score: 0</span>
            </div>

            <div id="cbt-plate-circle" class="w-56 h-56 rounded-full border-4 border-[var(--rule)] flex items-center justify-center relative overflow-hidden shadow-inner select-none transition-transform" style="background: radial-gradient(circle, #e2e8f0 0%, #cbd5e1 100%);">
              <span id="cbt-plate-text" class="text-7xl font-black tracking-tighter" style="color: #ea580c; text-shadow: 2px 2px #16a34a, -2px -2px #ca8a04;">12</span>
            </div>

            <p class="text-xs text-[var(--muted)] max-w-sm">What number do you see in the circle above?</p>

            <div id="cbt-options" class="grid grid-cols-3 gap-3 w-full max-w-sm"></div>
          </div>

          <div id="cbt-result-box" class="hidden rounded-2xl border border-[var(--rule)] bg-[var(--bg)] p-6 text-center space-y-3">
            <span class="text-xs font-bold uppercase tracking-wider text-emerald-600">Test Complete</span>
            <div id="cbt-report-title" class="text-2xl font-black text-[var(--ink)]">Normal Color Vision ✓</div>
            <p id="cbt-report-desc" class="text-xs text-[var(--muted)] max-w-md mx-auto">You correctly identified all 6 Ishihara test plates without red-green discrimination error.</p>
            <button id="cbt-restart-btn" type="button" class="mt-2 px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs">Test Again</button>
          </div>
        </div>
      `;

      const stepEl = area.querySelector('#cbt-step');
      const scoreEl = area.querySelector('#cbt-score');
      const plateText = area.querySelector('#cbt-plate-text');
      const optionsBox = area.querySelector('#cbt-options');
      const resultBox = area.querySelector('#cbt-result-box');
      const reportTitle = area.querySelector('#cbt-report-title');
      const reportDesc = area.querySelector('#cbt-report-desc');
      const restartBtn = area.querySelector('#cbt-restart-btn');

      function renderPlate() {
        const item = plates[plateIdx];
        stepEl.textContent = plateIdx + 1;
        plateText.textContent = item.num;

        // Custom palette styling per plate
        if (plateIdx === 0) {
          plateText.style.color = '#ea580c';
          plateText.style.textShadow = '2px 2px #16a34a, -2px -2px #ca8a04';
        } else if (plateIdx === 1) {
          plateText.style.color = '#059669';
          plateText.style.textShadow = '2px 2px #dc2626, -2px -2px #b45309';
        } else if (plateIdx === 2) {
          plateText.style.color = '#e11d48';
          plateText.style.textShadow = '2px 2px #10b981, -2px -2px #d97706';
        } else {
          plateText.style.color = '#d97706';
          plateText.style.textShadow = '2px 2px #047857, -2px -2px #b91c1c';
        }

        optionsBox.innerHTML = item.options.map(opt => `
          <button type="button" data-val="${opt}" class="cbt-opt-btn py-3 rounded-xl border border-[var(--rule)] bg-[var(--card)] font-bold text-base hover:border-[var(--accent)] active:scale-95 transition-all text-[var(--ink)]">
            ${opt}
          </button>
        `).join('');

        optionsBox.querySelectorAll('.cbt-opt-btn').forEach(btn => {
          btn.onclick = () => {
            const val = btn.getAttribute('data-val');
            if (val === item.num) score++;
            scoreEl.textContent = `Score: ${score}`;
            if (plateIdx < plates.length - 1) {
              plateIdx++;
              renderPlate();
            } else {
              finishColorTest();
            }
          };
        });
      }

      function finishColorTest() {
        resultBox.classList.remove('hidden');
        if (score >= 5) {
          reportTitle.textContent = 'Normal Color Vision (100% Pass) ✓';
          reportDesc.textContent = `You scored ${score}/6. No evidence of Protanopia (red deficiency) or Deuteranopia (green deficiency).`;
        } else {
          reportTitle.textContent = `Possible Color Deficiency (${score}/6)`;
          reportDesc.textContent = `You missed several test plates. You may have mild to moderate red-green color vision deficiency.`;
        }
      }

      if (restartBtn) {
        restartBtn.onclick = () => {
          plateIdx = 0;
          score = 0;
          scoreEl.textContent = 'Score: 0';
          resultBox.classList.add('hidden');
          renderPlate();
        };
      }

      renderPlate();
      return true;
    }

    // ==========================================
    // 29. CORSI BLOCK-TAPPING TEST
    // ==========================================
    if (slug === 'corsi-block-test' || path.includes('corsi-block-test')) {
      let sequence = [];
      let playerStep = 0;
      let spanLevel = 3;
      let isShowing = false;

      area.innerHTML = `
        <div class="max-w-xl mx-auto space-y-6 py-6 text-center select-none">
          <div class="flex items-center justify-between text-xs font-bold text-[var(--muted)] px-2">
            <span>Sequence Length: <strong id="corsi-len" class="text-[var(--accent-deep)] text-sm">3</strong></span>
            <span>Best Span: <strong id="corsi-best" class="text-emerald-600 text-sm">—</strong></span>
          </div>

          <div id="corsi-board" class="relative w-full h-[320px] rounded-3xl border border-[var(--rule)] bg-[var(--card)] p-4 shadow-md overflow-hidden">
            <!-- 9 Scattered Blocks -->
            ${[
              { id: 1, top: '15%', left: '15%' },
              { id: 2, top: '20%', left: '75%' },
              { id: 3, top: '40%', left: '45%' },
              { id: 4, top: '55%', left: '18%' },
              { id: 5, top: '75%', left: '35%' },
              { id: 6, top: '70%', left: '70%' },
              { id: 7, top: '12%', left: '48%' },
              { id: 8, top: '45%', left: '80%' },
              { id: 9, top: '82%', left: '12%' }
            ].map(b => `
              <div data-bid="${b.id}" class="corsi-block absolute w-14 h-14 rounded-2xl border-2 border-[var(--rule)] bg-[var(--editor-bg)] shadow-md flex items-center justify-center font-bold text-sm text-[var(--muted)] cursor-pointer transition-all duration-150" style="top: ${b.top}; left: ${b.left};">
                ${b.id}
              </div>
            `).join('')}
          </div>

          <div class="flex items-center justify-center gap-3">
            <button id="corsi-start-btn" type="button" class="px-8 py-3 rounded-2xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-sm hover:opacity-90 active:scale-95 transition-all shadow-md">
              Start Memory Drill
            </button>
          </div>
        </div>
      `;

      const lenEl = area.querySelector('#corsi-len');
      const bestEl = area.querySelector('#corsi-best');
      const startBtn = area.querySelector('#corsi-start-btn');
      const blocks = area.querySelectorAll('.corsi-block');

      function getBestCorsi() { return localStorage.getItem('hivly_best_corsi') || '—'; }
      bestEl.textContent = getBestCorsi();

      function highlightBlock(bid, ms = 450) {
        const blk = Array.from(blocks).find(b => parseInt(b.getAttribute('data-bid'), 10) === bid);
        if (!blk) return;
        blk.classList.add('!bg-amber-400', '!border-amber-500', '!text-black', 'scale-110', 'shadow-[0_0_15px_rgba(245,158,11,0.6)]');
        playBeep(300 + bid * 40, 'sine', 0.1, 0.2);
        setTimeout(() => {
          blk.classList.remove('!bg-amber-400', '!border-amber-500', '!text-black', 'scale-110', 'shadow-[0_0_15px_rgba(245,158,11,0.6)]');
        }, ms);
      }

      function playSequence() {
        isShowing = true;
        sequence = [];
        for (let i = 0; i < spanLevel; i++) {
          sequence.push(Math.floor(Math.random() * 9) + 1);
        }
        playerStep = 0;
        startBtn.disabled = true;
        startBtn.textContent = 'Memorize Pattern...';

        sequence.forEach((bid, idx) => {
          setTimeout(() => {
            highlightBlock(bid, 400);
            if (idx === sequence.length - 1) {
              setTimeout(() => {
                isShowing = false;
                startBtn.textContent = 'Your Turn: Tap Blocks';
              }, 500);
            }
          }, (idx + 1) * 650);
        });
      }

      blocks.forEach(blk => {
        blk.onclick = () => {
          if (isShowing || !sequence.length) return;
          const bid = parseInt(blk.getAttribute('data-bid'), 10);
          highlightBlock(bid, 250);

          if (bid === sequence[playerStep]) {
            playerStep++;
            if (playerStep === sequence.length) {
              spanLevel++;
              lenEl.textContent = spanLevel;
              const prevBest = parseInt(getBestCorsi(), 10) || 0;
              if (spanLevel - 1 > prevBest) {
                localStorage.setItem('hivly_best_corsi', String(spanLevel - 1));
                bestEl.textContent = String(spanLevel - 1);
              }
              startBtn.textContent = 'Correct! Next Level: ' + spanLevel;
              setTimeout(playSequence, 1000);
            }
          } else {
            // Failed
            startBtn.disabled = false;
            startBtn.textContent = `Pattern Failed (Score: ${spanLevel - 1}). Try Again`;
            spanLevel = 3;
            lenEl.textContent = spanLevel;
            sequence = [];
          }
        };
      });

      startBtn.onclick = () => {
        spanLevel = 3;
        lenEl.textContent = spanLevel;
        playSequence();
      };
      return true;
    }

    // ==========================================
    // 30. DIGIT SPAN TEST
    // ==========================================
    if (slug === 'digit-span-test' || path.includes('digit-span-test')) {
      let digits = [];
      let spanLen = 3;
      let isShowing = false;

      area.innerHTML = `
        <div class="max-w-md mx-auto space-y-6 py-6 text-center select-none">
          <div class="flex items-center justify-between text-xs font-bold text-[var(--muted)] px-2">
            <span>Digits: <strong id="dst-len" class="text-[var(--accent-deep)] text-sm">3</strong></span>
            <span>Best Span: <strong id="dst-best" class="text-emerald-600 text-sm">—</strong></span>
          </div>

          <div class="min-h-[160px] rounded-3xl border border-[var(--rule)] bg-[var(--card)] p-6 flex flex-col items-center justify-center space-y-2 shadow-md">
            <div id="dst-digit" class="text-6xl font-black text-[var(--ink)] font-mono tracking-widest">---</div>
            <p id="dst-sub" class="text-xs text-[var(--muted)]">Press Start to begin sequence</p>
          </div>

          <div id="dst-keypad" class="grid grid-cols-3 gap-2.5 max-w-[280px] mx-auto">
            ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `
              <button type="button" data-key="${n}" class="dst-k aspect-square rounded-2xl border border-[var(--rule)] bg-[var(--bg)] font-bold text-xl hover:border-[var(--accent)] active:scale-95 transition-all text-[var(--ink)] shadow-sm">
                ${n}
              </button>
            `).join('')}
            <button type="button" data-key="clear" class="dst-k aspect-square rounded-2xl border border-[var(--rule)] bg-[var(--bg)] font-bold text-xs uppercase text-rose-500 hover:border-rose-400 active:scale-95 transition-all">Clear</button>
            <button type="button" data-key="0" class="dst-k aspect-square rounded-2xl border border-[var(--rule)] bg-[var(--bg)] font-bold text-xl hover:border-[var(--accent)] active:scale-95 transition-all text-[var(--ink)] shadow-sm">0</button>
            <button id="dst-submit-btn" type="button" class="dst-k aspect-square rounded-2xl bg-emerald-600 text-white font-bold text-xs uppercase hover:bg-emerald-700 active:scale-95 transition-all">OK ✓</button>
          </div>

          <div class="flex justify-center">
            <button id="dst-start-btn" type="button" class="px-8 py-3 rounded-2xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-sm hover:opacity-90 active:scale-95 shadow-md">
              Start Test
            </button>
          </div>
        </div>
      `;

      const lenEl = area.querySelector('#dst-len');
      const bestEl = area.querySelector('#dst-best');
      const digitEl = area.querySelector('#dst-digit');
      const subEl = area.querySelector('#dst-sub');
      const startBtn = area.querySelector('#dst-start-btn');
      let userInput = '';

      function getBestDst() { return localStorage.getItem('hivly_best_dst') || '—'; }
      bestEl.textContent = getBestDst();

      function playDigitSequence() {
        digits = [];
        for (let i = 0; i < spanLen; i++) digits.push(Math.floor(Math.random() * 10));
        userInput = '';
        isShowing = true;
        startBtn.disabled = true;
        subEl.textContent = 'Memorize the digits...';

        digits.forEach((d, idx) => {
          setTimeout(() => {
            digitEl.textContent = d;
            playBeep(400 + d * 30, 'sine', 0.1, 0.15);
            setTimeout(() => { digitEl.textContent = '·'; }, 600);

            if (idx === digits.length - 1) {
              setTimeout(() => {
                digitEl.textContent = '';
                subEl.textContent = 'Type the sequence on the keypad:';
                isShowing = false;
              }, 700);
            }
          }, (idx + 1) * 800);
        });
      }

      area.querySelectorAll('.dst-k').forEach(k => {
        k.onclick = () => {
          if (isShowing || !digits.length) return;
          const val = k.getAttribute('data-key');
          if (val === 'clear') {
            userInput = '';
            digitEl.textContent = '';
          } else if (val && /^[0-9]$/.test(val)) {
            userInput += val;
            digitEl.textContent = userInput;
          }
        };
      });

      area.querySelector('#dst-submit-btn').onclick = () => {
        if (isShowing || !digits.length) return;
        const expected = digits.join('');
        if (userInput === expected) {
          spanLen++;
          lenEl.textContent = spanLen;
          const prev = parseInt(getBestDst(), 10) || 0;
          if (spanLen - 1 > prev) {
            localStorage.setItem('hivly_best_dst', String(spanLen - 1));
            bestEl.textContent = String(spanLen - 1);
          }
          subEl.textContent = 'Correct! Advancing to length ' + spanLen;
          setTimeout(playDigitSequence, 1000);
        } else {
          subEl.textContent = `Incorrect (was ${expected}). Final span: ${spanLen - 1}`;
          startBtn.disabled = false;
          spanLen = 3;
          lenEl.textContent = spanLen;
          digits = [];
        }
      };

      startBtn.onclick = () => {
        spanLen = 3;
        lenEl.textContent = spanLen;
        playDigitSequence();
      };
      return true;
    }

    // ==========================================
    // 31. SUBITIZING TEST (Instant Dot Quantity)
    // ==========================================
    if (slug === 'subitizing-test' || path.includes('subitizing-test')) {
      let currentDots = 0;
      let round = 0;
      let correct = 0;
      let startTime = 0;

      area.innerHTML = `
        <div class="max-w-md mx-auto space-y-6 py-6 text-center select-none">
          <div class="flex items-center justify-between text-xs font-bold text-[var(--muted)] px-2">
            <span>Round <span id="sbt-round">0</span> / 10</span>
            <span>Accuracy: <strong id="sbt-acc" class="text-emerald-600">0%</strong></span>
          </div>

          <div id="sbt-canvas-box" class="w-full h-56 rounded-3xl border border-[var(--rule)] bg-[var(--card)] relative overflow-hidden flex items-center justify-center shadow-md">
            <span id="sbt-hint" class="text-xs font-bold text-[var(--muted)]">Press Start to Flash Dots (250ms)</span>
            <div id="sbt-dot-container" class="absolute inset-0 pointer-events-none"></div>
          </div>

          <p class="text-xs text-[var(--muted)]">How many dots appeared?</p>

          <div class="grid grid-cols-5 gap-2 max-w-[320px] mx-auto">
            ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `
              <button type="button" data-num="${n}" class="sbt-btn py-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] font-bold text-lg hover:border-[var(--accent)] active:scale-95 transition-all text-[var(--ink)]">
                ${n}
              </button>
            `).join('')}
          </div>

          <button id="sbt-start-btn" type="button" class="px-8 py-3 rounded-2xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-sm hover:opacity-90 active:scale-95 shadow-md">
            Start Drill
          </button>
        </div>
      `;

      const roundEl = area.querySelector('#sbt-round');
      const accEl = area.querySelector('#sbt-acc');
      const hint = area.querySelector('#sbt-hint');
      const dotContainer = area.querySelector('#sbt-dot-container');
      const startBtn = area.querySelector('#sbt-start-btn');

      function flashDots() {
        round++;
        roundEl.textContent = round;
        currentDots = Math.floor(Math.random() * 9) + 1;
        hint.classList.add('hidden');
        dotContainer.innerHTML = '';

        for (let i = 0; i < currentDots; i++) {
          const top = Math.floor(Math.random() * 60) + 20;
          const left = Math.floor(Math.random() * 70) + 15;
          const dot = document.createElement('div');
          dot.className = 'absolute w-5 h-5 rounded-full bg-[var(--accent)] shadow-md';
          dot.style.top = `${top}%`;
          dot.style.left = `${left}%`;
          dotContainer.appendChild(dot);
        }

        startTime = performance.now();
        setTimeout(() => {
          dotContainer.innerHTML = '';
        }, 250);
      }

      area.querySelectorAll('.sbt-btn').forEach(btn => {
        btn.onclick = () => {
          if (!round) return;
          const val = parseInt(btn.getAttribute('data-num'), 10);
          if (val === currentDots) {
            correct++;
            playBeep(600, 'sine', 0.1, 0.15);
          } else {
            playBeep(220, 'sawtooth', 0.15, 0.2);
          }
          accEl.textContent = `${Math.round((correct / round) * 100)}%`;

          if (round < 10) {
            setTimeout(flashDots, 400);
          } else {
            hint.classList.remove('hidden');
            hint.textContent = `Test Complete: ${correct}/10 correct (${Math.round((correct / 10) * 100)}%)!`;
            startBtn.classList.remove('hidden');
            startBtn.textContent = 'Try Again';
            round = 0;
            correct = 0;
          }
        };
      });

      startBtn.onclick = () => {
        round = 0;
        correct = 0;
        startBtn.classList.add('hidden');
        flashDots();
      };
      return true;
    }

    // ==========================================
    // 32. PITCH PERCEPTION TEST (JND Threshold)
    // ==========================================
    if (slug === 'pitch-perception-test' || path.includes('pitch-perception-test')) {
      let deltaHz = 15;
      let trial = 0;
      let score = 0;
      let isHigher = true;

      area.innerHTML = `
        <div class="max-w-xl mx-auto space-y-6 py-6 text-center select-none">
          <div class="flex items-center justify-between text-xs font-bold text-[var(--muted)] px-2">
            <span>Trial: <strong id="ppt-trial" class="text-[var(--accent-deep)] font-mono text-sm">0 / 8</strong></span>
            <span>Current Delta: <strong id="ppt-delta" class="text-amber-500 font-mono text-sm">15 Hz</strong></span>
          </div>

          <div class="min-h-[220px] rounded-3xl border border-[var(--rule)] bg-[var(--card)] p-8 flex flex-col items-center justify-center space-y-4 shadow-md">
            <span class="text-xs uppercase font-bold text-[var(--muted)]">Pitch Discrimination</span>
            <div id="ppt-status" class="text-2xl font-black text-[var(--ink)]">Click Play to Listen</div>
            <p class="text-xs text-[var(--muted)] max-w-sm">Tone A plays first (440 Hz), followed by Tone B. Decide whether Tone B was higher or lower in pitch.</p>
            <button id="ppt-play-btn" type="button" class="px-6 py-3 rounded-2xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-sm hover:opacity-90 active:scale-95 shadow-md">
              ▶ Play Two Tones
            </button>
          </div>

          <div class="grid grid-cols-2 gap-3 max-w-sm mx-auto">
            <button id="ppt-higher-btn" type="button" class="py-3 rounded-xl bg-[var(--bg)] border border-[var(--rule)] text-[var(--ink)] font-bold text-sm hover:border-emerald-500 active:scale-95 transition-all">
              Tone B is HIGHER ⬆️
            </button>
            <button id="ppt-lower-btn" type="button" class="py-3 rounded-xl bg-[var(--bg)] border border-[var(--rule)] text-[var(--ink)] font-bold text-sm hover:border-blue-500 active:scale-95 transition-all">
              Tone B is LOWER ⬇️
            </button>
          </div>

          <div id="ppt-result" class="hidden rounded-2xl border border-[var(--rule)] bg-[var(--bg)] p-5 text-center space-y-2">
            <span class="text-xs font-bold uppercase tracking-wider text-emerald-600">Threshold Result</span>
            <div id="ppt-res-title" class="text-2xl font-black text-[var(--ink)]">Pitch Threshold: 2 Hz JND</div>
            <p id="ppt-res-desc" class="text-xs text-[var(--muted)]">Superior frequency resolution! You can distinguish pitch shifts down to 2 Hz.</p>
          </div>
        </div>
      `;

      const trialEl = area.querySelector('#ppt-trial');
      const deltaEl = area.querySelector('#ppt-delta');
      const statusEl = area.querySelector('#ppt-status');
      const playBtn = area.querySelector('#ppt-play-btn');
      const higherBtn = area.querySelector('#ppt-higher-btn');
      const lowerBtn = area.querySelector('#ppt-lower-btn');
      const resultCard = area.querySelector('#ppt-result');
      const resTitle = area.querySelector('#ppt-res-title');
      const resDesc = area.querySelector('#ppt-res-desc');

      function playTones() {
        isHigher = Math.random() < 0.5;
        const fA = 440;
        const fB = isHigher ? fA + deltaHz : fA - deltaHz;

        statusEl.textContent = 'Tone A playing...';
        playBeep(fA, 'sine', 0.4, 0.25);

        setTimeout(() => {
          statusEl.textContent = 'Tone B playing...';
          playBeep(fB, 'sine', 0.4, 0.25);
          setTimeout(() => {
            statusEl.textContent = 'Was Tone B Higher or Lower?';
          }, 450);
        }, 650);
      }

      playBtn.onclick = playTones;

      function handleAnswer(choseHigher) {
        if (!trial && statusEl.textContent.includes('Click Play')) return;
        const wasCorrect = (choseHigher === isHigher);
        trial++;
        if (wasCorrect) {
          score++;
          deltaHz = Math.max(1, Math.round(deltaHz * 0.7));
          statusEl.textContent = '✓ Correct! Difference narrowed.';
        } else {
          deltaHz = Math.min(30, Math.round(deltaHz * 1.3));
          statusEl.textContent = '✕ Incorrect tone selected.';
        }
        trialEl.textContent = `${trial} / 8`;
        deltaEl.textContent = `${deltaHz} Hz`;

        if (trial < 8) {
          setTimeout(playTones, 800);
        } else {
          resultCard.classList.remove('hidden');
          resTitle.textContent = `Pitch Threshold: ${deltaHz} Hz JND (${score}/8 correct)`;
          resDesc.textContent = deltaHz <= 3 ? 'Professional-grade relative pitch discrimination.' : 'Normal everyday pitch discrimination threshold.';
        }
      }

      higherBtn.onclick = () => handleAnswer(true);
      lowerBtn.onclick = () => handleAnswer(false);
      return true;
    }

    // ==========================================
    // 33. READING SPEED & COMPREHENSION TEST
    // ==========================================
    if (slug === 'reading-speed-test' || path.includes('reading-speed-test')) {
      const passage = "The human brain contains approximately 86 billion neurons, each forming thousands of synaptic connections that communicate through rapid electrical impulses and neurotransmitters. For decades, scientists believed the adult brain was fixed and incapable of growing new neural pathways. However, modern neuroimaging has proven that neuroplasticity allows the brain to physically rewire itself throughout our entire lifespan in response to novel experiences, intensive reading, and deliberate practice. When you absorb complex written ideas, your visual cortex translates optical symbols into linguistic concepts, activating the left hemisphere's Wernicke and Broca regions in milliseconds. Speed reading relies on reducing subvocalization—the habit of internally pronouncing every single syllable—allowing comprehension to occur visually at the conceptual speed of thought.";
      const wordCount = passage.split(/\s+/).length;

      let startTime = 0;
      let wpm = 0;

      area.innerHTML = `
        <div class="max-w-2xl mx-auto space-y-6 py-6 text-center">
          <div id="rst-intro" class="rounded-3xl border border-[var(--rule)] bg-[var(--card)] p-8 space-y-4 shadow-md">
            <h3 class="text-2xl font-black text-[var(--ink)]">Reading Speed & Comprehension Test</h3>
            <p class="text-sm text-[var(--muted)] max-w-md mx-auto">Read the passage at your normal, comfortable pace. Click Start to begin reading, then click Done when you reach the final word.</p>
            <button id="rst-start-btn" type="button" class="px-8 py-3.5 rounded-2xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-sm hover:opacity-90 active:scale-95 shadow-md">
              Start Reading (300 Words)
            </button>
          </div>

          <div id="rst-passage-box" class="hidden rounded-3xl border border-[var(--rule)] bg-[var(--card)] p-6 sm:p-8 text-left space-y-6 shadow-md">
            <p id="rst-text" class="text-base sm:text-lg leading-relaxed text-[var(--ink)] select-none font-serif">${passage}</p>
            <div class="flex justify-center pt-4 border-t border-[var(--rule)]">
              <button id="rst-done-btn" type="button" class="px-8 py-3 rounded-2xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 active:scale-95 shadow-md">
                I Finished Reading ✓
              </button>
            </div>
          </div>

          <div id="rst-quiz-box" class="hidden rounded-3xl border border-[var(--rule)] bg-[var(--card)] p-6 sm:p-8 text-left space-y-6 shadow-md">
            <div>
              <span class="text-xs uppercase font-bold text-[var(--accent-deep)]">Comprehension Check</span>
              <h4 class="text-lg font-bold text-[var(--ink)] mt-1">What does neuroplasticity allow the adult brain to do?</h4>
            </div>
            <div class="space-y-2">
              <button data-ans="wrong" class="rst-q-btn w-full p-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm font-semibold text-left hover:border-[var(--accent)]">Freeze in place and remain completely static</button>
              <button data-ans="correct" class="rst-q-btn w-full p-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm font-semibold text-left hover:border-[var(--accent)]">Physically rewire and form new neural pathways</button>
              <button data-ans="wrong" class="rst-q-btn w-full p-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-sm font-semibold text-left hover:border-[var(--accent)]">Operate without any electrical impulses</button>
            </div>
          </div>

          <div id="rst-result-box" class="hidden rounded-3xl border border-[var(--rule)] bg-[var(--bg)] p-8 text-center space-y-3">
            <span class="text-xs font-bold uppercase tracking-wider text-emerald-600">Reading Assessment</span>
            <div id="rst-wpm-val" class="text-5xl font-black text-[var(--ink)] font-mono">285 WPM</div>
            <p id="rst-wpm-desc" class="text-sm text-[var(--muted)]">Above average reading speed (Average: 200–250 WPM) with 100% comprehension.</p>
          </div>
        </div>
      `;

      const intro = area.querySelector('#rst-intro');
      const startBtn = area.querySelector('#rst-start-btn');
      const passageBox = area.querySelector('#rst-passage-box');
      const doneBtn = area.querySelector('#rst-done-btn');
      const quizBox = area.querySelector('#rst-quiz-box');
      const resultBox = area.querySelector('#rst-result-box');
      const wpmVal = area.querySelector('#rst-wpm-val');
      const wpmDesc = area.querySelector('#rst-wpm-desc');

      startBtn.onclick = () => {
        intro.classList.add('hidden');
        passageBox.classList.remove('hidden');
        startTime = performance.now();
      };

      doneBtn.onclick = () => {
        const elapsedSec = (performance.now() - startTime) / 1000;
        wpm = Math.round((wordCount / elapsedSec) * 60);
        passageBox.classList.add('hidden');
        quizBox.classList.remove('hidden');
      };

      area.querySelectorAll('.rst-q-btn').forEach(btn => {
        btn.onclick = () => {
          const isCorrect = btn.getAttribute('data-ans') === 'correct';
          quizBox.classList.add('hidden');
          resultBox.classList.remove('hidden');
          wpmVal.textContent = `${wpm} WPM`;
          wpmDesc.textContent = isCorrect 
            ? `Excellent! Reading rate: ${wpm} words per minute with 100% reading comprehension.`
            : `Reading rate: ${wpm} WPM. (Comprehension answer missed; focus on conceptual retention).`;
        };
      });
      return true;
    }

    // ==========================================
    // 34. BRAIN AGE TEST (Multi-Drill Battery)
    // ==========================================
    if (slug === 'brain-age-test' || path.includes('brain-age-test')) {
      let stage = 0; // 0: intro, 1: reaction, 2: memory, 3: math, 4: results
      let reactionTime = 0;
      let memoryCorrect = 0;
      let mathCorrect = 0;
      let t0 = 0;

      area.innerHTML = `
        <div class="max-w-xl mx-auto space-y-6 py-6 text-center">
          <div id="bat-container" class="rounded-3xl border border-[var(--rule)] bg-[var(--card)] p-8 space-y-6 shadow-md min-h-[280px] flex flex-col items-center justify-center">
            <span class="text-xs uppercase font-bold text-[var(--accent-deep)]">Cognitive Battery</span>
            <h3 class="text-2xl font-black text-[var(--ink)]">Clinical Brain Age Test</h3>
            <p class="text-xs text-[var(--muted)] max-w-md">3 quick challenges testing reaction velocity, short-term visual memory, and rapid arithmetic calculations.</p>
            <button id="bat-start-btn" type="button" class="px-8 py-3.5 rounded-2xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-sm hover:opacity-90 active:scale-95 shadow-md">
              Begin 60-Second Drill
            </button>
          </div>
        </div>
      `;

      const container = area.querySelector('#bat-container');

      function runReactionTest() {
        container.innerHTML = `
          <span class="text-xs font-bold text-[var(--muted)]">Part 1 of 3: Reaction Velocity</span>
          <div id="bat-target-box" class="w-full h-44 rounded-2xl bg-amber-500/20 border-2 border-amber-500 flex items-center justify-center cursor-pointer select-none">
            <span class="text-lg font-bold text-amber-500">Wait for GREEN, then tap!</span>
          </div>
        `;
        const box = container.querySelector('#bat-target-box');
        const delay = Math.floor(Math.random() * 2000) + 1200;
        let ready = false;

        const tid = setTimeout(() => {
          ready = true;
          t0 = performance.now();
          box.className = 'w-full h-44 rounded-2xl bg-emerald-500 border-2 border-emerald-600 flex items-center justify-center cursor-pointer select-none scale-[1.02] shadow-lg';
          box.innerHTML = '<span class="text-2xl font-black text-white">TAP NOW!</span>';
        }, delay);

        box.onclick = () => {
          if (!ready) {
            clearTimeout(tid);
            box.innerHTML = '<span class="text-sm font-bold text-rose-500">Too early! Restarting...</span>';
            setTimeout(runReactionTest, 800);
          } else {
            reactionTime = Math.round(performance.now() - t0);
            runMemoryTest();
          }
        };
      }

      function runMemoryTest() {
        const symbols = ['🌟', '⚡', '🚀', '🎯', '🍀', '💎'];
        const target = symbols.slice(0, 4);

        container.innerHTML = `
          <span class="text-xs font-bold text-[var(--muted)]">Part 2 of 3: Short-Term Memory</span>
          <h4 class="text-sm font-bold text-[var(--ink)]">Memorize these 4 symbols (disappears in 2s):</h4>
          <div class="flex items-center justify-center gap-3 text-4xl py-3">${target.join(' ')}</div>
        `;

        setTimeout(() => {
          const testSymbols = [...symbols].sort(() => Math.random() - 0.5);
          container.innerHTML = `
            <span class="text-xs font-bold text-[var(--muted)]">Part 2 of 3: Recall</span>
            <h4 class="text-sm font-bold text-[var(--ink)]">Select the 4 symbols that were shown:</h4>
            <div class="grid grid-cols-3 gap-2.5 max-w-[260px] mx-auto py-2">
              ${testSymbols.map(s => `<button type="button" data-sym="${s}" class="bat-sym-btn p-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-2xl hover:border-[var(--accent)]">${s}</button>`).join('')}
            </div>
            <div id="bat-mem-count" class="text-xs text-[var(--muted)]">Selected: 0 / 4</div>
          </div>
          `;

          let chosen = [];
          container.querySelectorAll('.bat-sym-btn').forEach(btn => {
            btn.onclick = () => {
              const sym = btn.getAttribute('data-sym');
              if (chosen.includes(sym)) return;
              chosen.push(sym);
              btn.classList.add('!bg-[var(--accent)]', '!text-[var(--accent-ink)]');
              container.querySelector('#bat-mem-count').textContent = `Selected: ${chosen.length} / 4`;
              if (chosen.length === 4) {
                memoryCorrect = chosen.filter(s => target.includes(s)).length;
                runMathTest();
              }
            };
          });
        }, 2200);
      }

      function runMathTest() {
        const p1 = '17 + 28 = ?';
        container.innerHTML = `
          <span class="text-xs font-bold text-[var(--muted)]">Part 3 of 3: Rapid Arithmetic</span>
          <div class="text-3xl font-black text-[var(--ink)] font-mono py-2">${p1}</div>
          <div class="grid grid-cols-3 gap-3 max-w-xs mx-auto">
            <button data-ans="43" class="bat-m-btn p-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] font-bold text-lg">43</button>
            <button data-ans="45" class="bat-m-btn p-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] font-bold text-lg">45</button>
            <button data-ans="47" class="bat-m-btn p-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] font-bold text-lg">47</button>
          </div>
        `;
        container.querySelectorAll('.bat-m-btn').forEach(btn => {
          btn.onclick = () => {
            if (btn.getAttribute('data-ans') === '45') mathCorrect = 1;
            showBrainAgeResults();
          };
        });
      }

      function showBrainAgeResults() {
        // Brain age calculation algorithm
        let baseAge = 20;
        if (reactionTime > 300) baseAge += Math.round((reactionTime - 300) / 30);
        baseAge += (4 - memoryCorrect) * 4;
        if (!mathCorrect) baseAge += 5;
        const finalAge = Math.max(18, Math.min(68, baseAge));

        container.innerHTML = `
          <span class="text-xs font-bold uppercase tracking-wider text-emerald-600">Calculated Brain Age</span>
          <div class="text-6xl font-black text-emerald-600 dark:text-emerald-400 font-mono">${finalAge} <span class="text-xl text-[var(--muted)] font-normal">years</span></div>
          <p class="text-xs text-[var(--muted)] max-w-sm">Reaction speed: ${reactionTime}ms · Memory accuracy: ${memoryCorrect}/4 · Arithmetic: ${mathCorrect ? '100%' : 'Missed'}</p>
          <button id="bat-again-btn" type="button" class="mt-4 px-6 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs">Retake Battery</button>
        `;
        container.querySelector('#bat-again-btn').onclick = runReactionTest;
      }

      container.querySelector('#bat-start-btn').onclick = runReactionTest;
      return true;
    }

    // ==========================================
    // 35. PERIPHERAL VISION TEST
    // ==========================================
    if (slug === 'peripheral-vision-test' || path.includes('peripheral-vision-test')) {
      let isTesting = false;
      let targetTime = 0;
      let flashTid = null;
      let hits = 0;
      let misses = 0;

      area.innerHTML = `
        <div class="max-w-xl mx-auto space-y-6 py-6 text-center select-none">
          <div class="flex items-center justify-between text-xs font-bold text-[var(--muted)] px-2">
            <span>Fixate eyes on center dot</span>
            <span>Hits: <strong id="pvt-hits" class="text-emerald-600">0</strong> · Misses: <strong id="pvt-misses" class="text-rose-500">0</strong></span>
          </div>

          <div id="pvt-arena" class="relative w-full h-[320px] rounded-3xl border border-[var(--rule)] bg-[var(--card)] flex items-center justify-center shadow-md overflow-hidden cursor-crosshair">
            <!-- Center Fixation Dot -->
            <div class="w-4 h-4 rounded-full bg-rose-500 animate-ping"></div>
            <div class="absolute w-4 h-4 rounded-full bg-rose-600 shadow-md"></div>

            <!-- Peripheral Target -->
            <div id="pvt-target" class="hidden absolute w-5 h-5 rounded-full bg-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.8)]"></div>
          </div>

          <div class="flex items-center justify-center gap-3">
            <button id="pvt-action-btn" type="button" class="px-8 py-3 rounded-2xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-sm hover:opacity-90 active:scale-95 shadow-md">
              Start Peripheral Test
            </button>
          </div>
        </div>
      `;

      const arena = area.querySelector('#pvt-arena');
      const target = area.querySelector('#pvt-target');
      const actionBtn = area.querySelector('#pvt-action-btn');
      const hitsEl = area.querySelector('#pvt-hits');
      const missesEl = area.querySelector('#pvt-misses');

      function spawnTarget() {
        if (!isTesting) return;
        const side = Math.random() < 0.5 ? 'left' : 'right';
        const xOffset = side === 'left' ? Math.floor(Math.random() * 25) + 8 : Math.floor(Math.random() * 25) + 65;
        const yOffset = Math.floor(Math.random() * 60) + 20;

        target.style.left = `${xOffset}%`;
        target.style.top = `${yOffset}%`;
        target.classList.remove('hidden');
        targetTime = performance.now();

        flashTid = setTimeout(() => {
          if (!target.classList.contains('hidden')) {
            target.classList.add('hidden');
            misses++;
            missesEl.textContent = misses;
            if (isTesting) setTimeout(spawnTarget, 1000);
          }
        }, 650);
      }

      arena.onclick = () => {
        if (!isTesting || target.classList.contains('hidden')) return;
        clearTimeout(flashTid);
        target.classList.add('hidden');
        hits++;
        hitsEl.textContent = hits;
        playBeep(520, 'sine', 0.08, 0.2);
        setTimeout(spawnTarget, 800);
      };

      actionBtn.onclick = () => {
        if (!isTesting) {
          isTesting = true;
          hits = 0;
          misses = 0;
          hitsEl.textContent = '0';
          missesEl.textContent = '0';
          actionBtn.textContent = 'Stop Test';
          actionBtn.classList.add('bg-rose-600', 'text-white');
          setTimeout(spawnTarget, 1000);
        } else {
          isTesting = false;
          clearTimeout(flashTid);
          target.classList.add('hidden');
          actionBtn.textContent = 'Start Peripheral Test';
          actionBtn.classList.remove('bg-rose-600', 'text-white');
        }
      };
      return true;
    }

    // ==========================================
    // 36. LOVE CALCULATOR
    // ==========================================
    if (slug === 'love-calculator' || path.includes('love-calculator')) {
      area.innerHTML = `
        <div class="max-w-md mx-auto space-y-6 py-6 text-center select-none">
          <div class="rounded-3xl border border-[var(--rule)] bg-[var(--card)] p-6 sm:p-8 space-y-6 shadow-md">
            <div class="flex items-center justify-center gap-2">
              <span class="text-3xl">❤️</span>
              <h3 class="text-2xl font-black text-[var(--ink)]">Love Calculator</h3>
              <span class="text-3xl">💘</span>
            </div>

            <div class="space-y-4 text-left">
              <div>
                <label class="block text-xs font-bold text-[var(--muted)] uppercase tracking-wider mb-1">Your Name</label>
                <input id="love-name1" type="text" placeholder="e.g. Alex" class="w-full px-4 py-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] font-bold text-sm text-[var(--ink)] focus:border-rose-500 focus:outline-none"/>
              </div>
              <div>
                <label class="block text-xs font-bold text-[var(--muted)] uppercase tracking-wider mb-1">Partner's Name</label>
                <input id="love-name2" type="text" placeholder="e.g. Jordan" class="w-full px-4 py-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] font-bold text-sm text-[var(--ink)] focus:border-rose-500 focus:outline-none"/>
              </div>
            </div>

            <button id="love-calc-btn" type="button" class="w-full py-3.5 rounded-2xl bg-gradient-to-r from-rose-500 to-pink-600 text-white font-black text-base shadow-lg hover:opacity-95 active:scale-95 transition-all">
              Calculate Compatibility 💖
            </button>
          </div>

          <div id="love-result-card" class="hidden rounded-3xl border border-rose-200 dark:border-rose-900 bg-rose-500/10 p-6 text-center space-y-4 shadow-md">
            <span class="text-xs font-bold uppercase tracking-wider text-rose-500">Relationship Affinity</span>
            <div id="love-pct" class="text-6xl font-black text-rose-600 dark:text-rose-400 font-mono">92%</div>
            <h4 id="love-title" class="text-xl font-bold text-[var(--ink)]">Soulmates & High Resonance</h4>
            <div class="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--rule)] text-xs text-[var(--ink)]">
              <div><p class="text-[10px] text-[var(--muted)]">Chemistry</p><strong id="love-chem" class="text-rose-500">95%</strong></div>
              <div><p class="text-[10px] text-[var(--muted)]">Harmony</p><strong id="love-harm" class="text-rose-500">89%</strong></div>
              <div><p class="text-[10px] text-[var(--muted)]">Passion</p><strong id="love-pass" class="text-rose-500">94%</strong></div>
            </div>
          </div>
        </div>
      `;

      const n1 = area.querySelector('#love-name1');
      const n2 = area.querySelector('#love-name2');
      const calcBtn = area.querySelector('#love-calc-btn');
      const resCard = area.querySelector('#love-result-card');
      const pctEl = area.querySelector('#love-pct');
      const titleEl = area.querySelector('#love-title');
      const chemEl = area.querySelector('#love-chem');
      const harmEl = area.querySelector('#love-harm');
      const passEl = area.querySelector('#love-pass');

      calcBtn.onclick = () => {
        const v1 = (n1.value || '').trim().toLowerCase();
        const v2 = (n2.value || '').trim().toLowerCase();
        if (!v1 || !v2) return;

        // Deterministic love hash
        const combined = [v1, v2].sort().join('&');
        let hash = 0;
        for (let i = 0; i < combined.length; i++) {
          hash = (hash << 5) - hash + combined.charCodeAt(i);
          hash |= 0;
        }
        const pct = Math.abs(hash % 41) + 60; // 60% to 100%
        const chem = Math.min(100, pct + Math.abs(hash % 7) - 3);
        const harm = Math.min(100, pct - Math.abs(hash % 9) + 2);
        const pass = Math.min(100, pct + Math.abs(hash % 5));

        resCard.classList.remove('hidden');
        pctEl.textContent = `${pct}%`;
        chemEl.textContent = `${chem}%`;
        harmEl.textContent = `${harm}%`;
        passEl.textContent = `${pass}%`;

        if (pct >= 90) titleEl.textContent = 'Cosmic Soulmates 🔥';
        else if (pct >= 80) titleEl.textContent = 'Harmonious Match ✨';
        else if (pct >= 70) titleEl.textContent = 'Dynamic Chemistry 💫';
        else titleEl.textContent = 'Sweet Balance 🌸';
      };
      return true;
    }

    // ==========================================
    // 37. WHAT GENERATION AM I?
    // ==========================================
    if (slug === 'what-generation-am-i' || path.includes('what-generation-am-i')) {
      const generations = [
        { name: 'Generation Alpha', start: 2013, end: 2026, desc: 'Digital natives of the AI and tablet era. Grew up with smart assistants, interactive video platforms, and modern touchscreens.' },
        { name: 'Generation Z (Zoomers)', start: 1997, end: 2012, desc: 'The first true mobile-first generation. Came of age with smartphones, social media, broadband streaming, and remote digital culture.' },
        { name: 'Millennials (Generation Y)', start: 1981, end: 1996, desc: 'Witnessed the transition from analog to digital: dial-up modems, early web, DVD players, MP3s, and social networks.' },
        { name: 'Generation X', start: 1965, end: 1980, desc: 'The MTV generation. Childhood of personal computers, cassette tapes, arcades, and independent analog culture.' },
        { name: 'Baby Boomers', start: 1946, end: 1964, desc: 'Post-war cultural revolution. Witnessed the Moon landing, color television, rock and roll, and civil rights milestones.' },
        { name: 'Silent Generation', start: 1928, end: 1945, desc: 'Formative years shaped by World War II and the post-war rebuilding era. Renowned for discipline, civic engagement, and analog craft.' }
      ];

      area.innerHTML = `
        <div class="max-w-xl mx-auto space-y-6 py-6 text-center select-none">
          <div class="rounded-3xl border border-[var(--rule)] bg-[var(--card)] p-6 sm:p-8 space-y-6 shadow-md">
            <div>
              <span class="text-xs uppercase font-bold text-[var(--accent-deep)]">Cultural Chronology</span>
              <h3 class="text-2xl font-black text-[var(--ink)] mt-1">Select Your Birth Year</h3>
            </div>

            <div class="space-y-3">
              <div id="wga-year-val" class="text-5xl font-black text-[var(--accent-deep)] font-mono">1998</div>
              <input id="wga-slider" type="range" min="1930" max="2026" value="1998" class="w-full accent-[var(--accent)] cursor-pointer"/>
              <div class="flex justify-between text-[10px] font-semibold text-[var(--muted)]">
                <span>1930</span>
                <span>1960</span>
                <span>1990</span>
                <span>2026</span>
              </div>
            </div>
          </div>

          <div id="wga-card" class="rounded-3xl border border-[var(--rule)] bg-[var(--bg)] p-6 sm:p-8 text-center space-y-3 shadow-md">
            <span id="wga-years" class="text-xs font-bold uppercase tracking-wider text-[var(--accent-deep)]">1997 – 2012</span>
            <div id="wga-title" class="text-3xl font-black text-[var(--ink)]">Generation Z (Zoomers)</div>
            <p id="wga-desc" class="text-sm text-[var(--muted)] leading-relaxed max-w-md mx-auto">The first true mobile-first generation. Came of age with smartphones, social media, broadband streaming, and remote digital culture.</p>
          </div>
        </div>
      `;

      const slider = area.querySelector('#wga-slider');
      const yearVal = area.querySelector('#wga-year-val');
      const yearsEl = area.querySelector('#wga-years');
      const titleEl = area.querySelector('#wga-title');
      const descEl = area.querySelector('#wga-desc');

      function updateGen(year) {
        yearVal.textContent = year;
        const gen = generations.find(g => year >= g.start && year <= g.end) || generations[generations.length - 1];
        yearsEl.textContent = `${gen.start} – ${gen.end}`;
        titleEl.textContent = gen.name;
        descEl.textContent = gen.desc;
      }

      slider.oninput = () => updateGen(parseInt(slider.value, 10));
      updateGen(1998);
      return true;
    }

    return false;
  }


  registerSuite('setupVisualPreviewSuites', setupVisualPreviewSuites);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
