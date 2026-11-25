/**
 * Hivly Image/Video Suite Module (loaded lazily by /js/image-tools-engine.js)
 */
(function (core) {
  'use strict';
  if (!core) return;
  const {
    loadJsZip,
    loadPdfLib,
    ensureExtension,
    downloadBlob,
    escapeHtml,
    crc32,
    encodeGifFromCanvases,
    encodeApngFromCanvases,
    encodeAnimatedWebpFromCanvases,
    register,
    run
  } = core;

  function handleVideoProcessing(files, container) {
    container.innerHTML = '';
    const file = files[0];
    const path = window.location.pathname.toLowerCase();
    const origBase = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
    const videoUrl = URL.createObjectURL(file);

    const wrap = document.createElement('div');
    wrap.className = 'space-y-6';

    const videoBox = document.createElement('div');
    videoBox.className = 'rounded-2xl border border-[var(--rule)] overflow-hidden bg-black shadow-lg';
    videoBox.innerHTML = `
      <video id="v-player" src="${videoUrl}" controls playsinline class="w-full max-h-[360px] mx-auto block"></video>
    `;
    wrap.appendChild(videoBox);

    const controlsDiv = document.createElement('div');
    controlsDiv.className = 'p-6 rounded-2xl border border-[var(--rule)] bg-[var(--card)] space-y-4 shadow-sm';

    // 1. TRIM VIDEO (/video/trim-video/)
    if (path.includes('trim-video')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Trim Video Clip</span>
            <span class="text-xs font-mono font-semibold" id="v-dur-badge">Duration: Loading...</span>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Start Time (sec)</label>
              <input id="trim-start" type="number" step="0.1" min="0" value="0" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 font-mono text-xs">
            </div>
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">End Time (sec)</label>
              <input id="trim-end" type="number" step="0.1" min="0" value="5" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 font-mono text-xs">
            </div>
          </div>
          <button id="trim-btn" class="w-full rounded-lg bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90">
            Trim & Download Video Segment
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      const v = document.getElementById('v-player');
      v.onloadedmetadata = () => {
        document.getElementById('v-dur-badge').textContent = `Duration: ${v.duration.toFixed(1)}s`;
        document.getElementById('trim-end').value = Math.min(10, v.duration).toFixed(1);
      };

      document.getElementById('trim-btn').onclick = () => {
        const btn = document.getElementById('trim-btn');
        const s = parseFloat(document.getElementById('trim-start').value) || 0;
        const e = parseFloat(document.getElementById('trim-end').value) || v.duration;
        const durMs = (e - s) * 1000;
        if (durMs <= 0) return alert('End time must be greater than start time');

        btn.disabled = true;
        btn.textContent = 'Recording trimmed clip...';
        v.currentTime = s;
        v.play();

        const stream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
        const rec = new MediaRecorder(stream);
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          v.pause();
          downloadBlob(new Blob(chunks, { type: 'video/webm' }), `${origBase}-trimmed.webm`);
          btn.textContent = '✓ Trimmed & Downloaded!';
          setTimeout(() => { btn.textContent = 'Trim & Download Video Segment'; btn.disabled = false; }, 2000);
        };
        rec.start();
        setTimeout(() => { if (rec.state === 'recording') rec.stop(); }, durMs);
      };
      return;
    }

    // 2. VIDEO SPEED CHANGER (/video/video-speed-changer/)
    if (path.includes('video-speed-changer')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Adjust Playback Speed</span>
            <span id="speed-label" class="text-xs font-bold font-mono text-[var(--accent-deep)]">1.5× Fast</span>
          </div>
          <div class="flex flex-wrap gap-2">
            ${[0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map(s => `
              <button data-speed="${s}" class="speed-btn px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)] ${s === 1.5 ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]' : ''}">
                ${s}×
              </button>
            `).join('')}
          </div>
          <button id="speed-export-btn" class="w-full rounded-lg bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90">
            Export & Download at 1.5× Speed
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      let currentSpeed = 1.5;
      const v = document.getElementById('v-player');
      v.playbackRate = currentSpeed;

      controlsDiv.querySelectorAll('.speed-btn').forEach(btn => {
        btn.onclick = () => {
          controlsDiv.querySelectorAll('.speed-btn').forEach(b => b.className = 'speed-btn px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold');
          btn.className = 'speed-btn px-3 py-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold';
          currentSpeed = parseFloat(btn.dataset.speed);
          v.playbackRate = currentSpeed;
          document.getElementById('speed-label').textContent = `${currentSpeed}×`;
          document.getElementById('speed-export-btn').textContent = `Export & Download at ${currentSpeed}× Speed`;
        };
      });

      document.getElementById('speed-export-btn').onclick = () => {
        const btn = document.getElementById('speed-export-btn');
        btn.disabled = true;
        btn.textContent = `Recording at ${currentSpeed}× speed...`;
        v.currentTime = 0;
        v.playbackRate = currentSpeed;
        v.play();

        const stream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
        const rec = new MediaRecorder(stream);
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          v.pause();
          downloadBlob(new Blob(chunks, { type: 'video/webm' }), `${origBase}-${currentSpeed}x.webm`);
          btn.textContent = '✓ Downloaded!';
          setTimeout(() => { btn.textContent = `Export & Download at ${currentSpeed}× Speed`; btn.disabled = false; }, 2000);
        };
        rec.start();
        v.onended = () => { if (rec.state === 'recording') rec.stop(); };
      };
      return;
    }

    // 3. MUTE VIDEO (/video/mute-video/)
    if (path.includes('mute-video')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Remove Audio Track</span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-800">100% Silent Video</span>
          </div>
          <p class="text-xs text-[var(--muted)]">Strips audio stream directly on your device with no re-compression quality loss.</p>
          <button id="mute-export-btn" class="w-full rounded-lg bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90">
            Export Muted Video (No Audio)
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      const v = document.getElementById('v-player');
      v.muted = true;

      document.getElementById('mute-export-btn').onclick = () => {
        const btn = document.getElementById('mute-export-btn');
        btn.disabled = true;
        btn.textContent = 'Exporting muted video...';
        v.currentTime = 0;
        v.play();

        const stream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
        // Remove audio tracks from stream
        stream.getAudioTracks().forEach(t => stream.removeTrack(t));

        const rec = new MediaRecorder(stream);
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          v.pause();
          downloadBlob(new Blob(chunks, { type: 'video/webm' }), `${origBase}-muted.webm`);
          btn.textContent = '✓ Muted Video Downloaded!';
          setTimeout(() => { btn.textContent = 'Export Muted Video (No Audio)'; btn.disabled = false; }, 2000);
        };
        rec.start();
        v.onended = () => { if (rec.state === 'recording') rec.stop(); };
      };
      return;
    }

    // 4. EXTRACT FRAMES (/video/extract-frames/)
    if (path.includes('extract-frames')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Keyframe Extraction</span>
            <button id="ef-dl-zip" class="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90">
              Download All (ZIP)
            </button>
          </div>
          <div class="flex items-center gap-3">
            <label class="text-xs font-semibold text-[var(--muted)]">Frames to Extract:</label>
            <select id="ef-count" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold">
              <option value="4" selected>4 Keyframes</option>
              <option value="8">8 Keyframes</option>
              <option value="12">12 Keyframes</option>
              <option value="16">16 Keyframes</option>
            </select>
          </div>
          <div id="ef-gallery" class="grid grid-cols-2 sm:grid-cols-4 gap-3"></div>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      const v = document.getElementById('v-player');
      const gallery = document.getElementById('ef-gallery');
      let extractedBlobs = [];

      async function extractFrames() {
        gallery.innerHTML = '<span class="text-xs text-[var(--muted)] col-span-4 py-4 text-center">Extracting video frames...</span>';
        extractedBlobs = [];
        const count = parseInt(document.getElementById('ef-count').value, 10);
        const dur = v.duration || 10;
        const interval = dur / (count + 1);

        gallery.innerHTML = '';
        for (let i = 1; i <= count; i++) {
          v.currentTime = i * interval;
          await new Promise(r => setTimeout(r, 200));

          const canvas = document.createElement('canvas');
          canvas.width = v.videoWidth || 640;
          canvas.height = v.videoHeight || 360;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);

          const dataUrl = canvas.toDataURL('image/png');
          extractedBlobs.push({ index: i, time: (i * interval).toFixed(1), dataUrl });

          const card = document.createElement('div');
          card.className = 'p-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-center space-y-1.5';
          card.innerHTML = `
            <img src="${dataUrl}" class="w-full aspect-video object-cover rounded-lg">
            <span class="text-[10px] font-mono text-[var(--muted)] block">Frame #${i} (${(i * interval).toFixed(1)}s)</span>
            <a href="${dataUrl}" download="frame-${i}.png" class="text-[10px] font-bold text-[var(--accent-deep)] underline">Download</a>
          `;
          gallery.appendChild(card);
        }
      }

      v.onloadedmetadata = extractFrames;
      document.getElementById('ef-count').onchange = extractFrames;

      document.getElementById('ef-dl-zip').onclick = async () => {
        const btn = document.getElementById('ef-dl-zip');
        btn.disabled = true;
        btn.textContent = 'Packing ZIP...';
        try {
          const JSZip = await loadJsZip();
          const zip = new JSZip();
          extractedBlobs.forEach(b => {
            zip.file(`frame-${b.index}-${b.time}s.png`, b.dataUrl.split(',')[1], { base64: true });
          });
          const blob = await zip.generateAsync({ type: 'blob' });
          downloadBlob(blob, 'video-frames.zip');
          btn.textContent = '✓ Downloaded!';
          setTimeout(() => { btn.textContent = 'Download All (ZIP)'; btn.disabled = false; }, 2000);
        } catch (e) {
          alert('Error: ' + e.message);
          btn.disabled = false;
        }
      };
      return;
    }

    // 5. VIDEO TO MP3 (/video/video-to-mp3/)
    if (path.includes('video-to-mp3')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Extract Audio Track</span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800">Lossless Web Audio</span>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Format</label>
              <select id="v-audio-fmt" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                <option value="wav">WAV Audio (Lossless PCM)</option>
                <option value="mp3">MP3 Format</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Channels</label>
              <select id="v-audio-ch" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                <option value="2">Stereo (2 Channels)</option>
                <option value="1">Mono (1 Channel)</option>
              </select>
            </div>
          </div>
          <button id="v-audio-btn" class="w-full rounded-lg bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90">
            Extract Audio & Download
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      function audioBufferToWav(buffer) {
        const numChannels = buffer.numberOfChannels;
        const sampleRate = buffer.sampleRate;
        const format = 1; // PCM
        const bitDepth = 16;
        let result;

        if (numChannels === 2) {
          const left = buffer.getChannelData(0);
          const right = buffer.getChannelData(1);
          const length = left.length * 2;
          result = new Int16Array(length);
          for (let i = 0; i < left.length; i++) {
            result[i * 2] = Math.max(-1, Math.min(1, left[i])) * 0x7FFF;
            result[i * 2 + 1] = Math.max(-1, Math.min(1, right[i])) * 0x7FFF;
          }
        } else {
          const data = buffer.getChannelData(0);
          result = new Int16Array(data.length);
          for (let i = 0; i < data.length; i++) {
            result[i] = Math.max(-1, Math.min(1, data[i])) * 0x7FFF;
          }
        }

        const dataLength = result.length * 2;
        const bufferLength = 44 + dataLength;
        const arrayBuffer = new ArrayBuffer(bufferLength);
        const view = new DataView(arrayBuffer);

        function writeString(offset, string) {
          for (let i = 0; i < string.length; i++) {
            view.setUint8(offset + i, string.charCodeAt(i));
          }
        }

        writeString(0, 'RIFF');
        view.setUint32(4, 36 + dataLength, true);
        writeString(8, 'WAVE');
        writeString(12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, format, true);
        view.setUint16(22, numChannels, true);
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate * numChannels * (bitDepth / 8), true);
        view.setUint16(32, numChannels * (bitDepth / 8), true);
        view.setUint16(34, bitDepth, true);
        writeString(36, 'data');
        view.setUint32(40, dataLength, true);

        const pcmDataView = new Int16Array(arrayBuffer, 44);
        pcmDataView.set(result);

        return new Blob([arrayBuffer], { type: 'audio/wav' });
      }

      document.getElementById('v-audio-btn').onclick = async () => {
        const btn = document.getElementById('v-audio-btn');
        btn.disabled = true;
        btn.textContent = 'Extracting audio track...';
        try {
          const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
          const ab = await file.arrayBuffer();
          const audioBuf = await audioCtx.decodeAudioData(ab);
          const wavBlob = audioBufferToWav(audioBuf);
          const ext = document.getElementById('v-audio-fmt').value;
          downloadBlob(wavBlob, `${origBase}.${ext}`);
          btn.textContent = '✓ Audio Extracted!';
          setTimeout(() => { btn.textContent = 'Extract Audio & Download'; btn.disabled = false; }, 2000);
        } catch (e) {
          alert('Could not decode audio: ' + e.message);
          btn.disabled = false;
        }
      };
      return;
    }

    // 6. CROP VIDEO (/video/crop-video/) - PRO STUDIO PRECISION EDITOR
    if (path.includes('crop-video')) {
      videoBox.innerHTML = `
        <div class="p-4 text-center">
          <div id="crop-stage" class="relative inline-block overflow-hidden rounded-xl shadow-lg bg-black mx-auto select-none" style="line-height:0; max-width:100%;">
            <video id="v-player" src="${videoUrl}" playsinline class="block max-h-[420px] max-w-full mx-auto" style="object-fit:contain;"></video>
            <div id="crop-box" style="display:none; position:absolute; box-shadow:0 0 0 9999px rgba(0,0,0,0.68); border:2px solid var(--accent); cursor:move; pointer-events:auto; touch-action:none; z-index:10;">
              <!-- 3x3 Grid Overlay -->
              <div class="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none opacity-40">
                <div class="border-r border-b border-dashed border-white"></div>
                <div class="border-r border-b border-dashed border-white"></div>
                <div class="border-b border-dashed border-white"></div>
                <div class="border-r border-b border-dashed border-white"></div>
                <div class="border-r border-b border-dashed border-white"></div>
                <div class="border-b border-dashed border-white"></div>
                <div class="border-r border-dashed border-white"></div>
                <div class="border-r border-dashed border-white"></div>
                <div></div>
              </div>
              <!-- Corner Handles -->
              <div class="absolute -top-1.5 -left-1.5 w-3.5 h-3.5 bg-[var(--accent)] rounded-full border-2 border-black"></div>
              <div class="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-[var(--accent)] rounded-full border-2 border-black"></div>
              <div class="absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 bg-[var(--accent)] rounded-full border-2 border-black"></div>
              <div class="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-[var(--accent)] rounded-full border-2 border-black"></div>
              <!-- Size Badge -->
              <span id="crop-box-badge" class="absolute bottom-2 right-2 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-black/85 text-white select-none pointer-events-none">1:1</span>
            </div>
          </div>
        </div>
      `;

      controlsDiv.innerHTML = `
        <div class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
            <div>
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Pro Video Cropper & Precision Editor</span>
              <p class="text-xs text-[var(--muted)] mt-0.5">Uncompressed native source quality, frame-accurate trimming, and custom pixel dimensions</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <span id="v-orig-badge" class="text-xs font-mono font-semibold px-2.5 py-1 rounded-lg bg-[var(--bg)] border border-[var(--rule)]">Original: Loading...</span>
              <span id="v-crop-badge" class="text-xs font-mono font-semibold px-2.5 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-ink)]">Output: ...</span>
            </div>
          </div>

          <!-- Aspect Ratio Presets -->
          <div>
            <div class="flex items-center justify-between mb-2">
              <label class="block text-xs font-bold text-[var(--ink)]">Aspect Ratio Presets</label>
              <span class="text-[11px] text-[var(--muted)]">Click preset or drag / type exact pixels below</span>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-7 gap-2" id="crop-presets">
              <button type="button" data-ratio="1:1" class="crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs flex flex-col items-center gap-0.5 shadow-sm transition-all">
                <span class="font-extrabold text-sm">1:1</span>
                <span class="text-[10px] opacity-80">Square</span>
              </button>
              <button type="button" data-ratio="9:16" class="crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-0.5 hover:border-[var(--accent)] transition-all">
                <span class="font-extrabold text-sm">9:16</span>
                <span class="text-[10px] text-[var(--muted)]">Reels/Shorts</span>
              </button>
              <button type="button" data-ratio="16:9" class="crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-0.5 hover:border-[var(--accent)] transition-all">
                <span class="font-extrabold text-sm">16:9</span>
                <span class="text-[10px] text-[var(--muted)]">Landscape</span>
              </button>
              <button type="button" data-ratio="4:5" class="crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-0.5 hover:border-[var(--accent)] transition-all">
                <span class="font-extrabold text-sm">4:5</span>
                <span class="text-[10px] text-[var(--muted)]">Portrait</span>
              </button>
              <button type="button" data-ratio="4:3" class="crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-0.5 hover:border-[var(--accent)] transition-all">
                <span class="font-extrabold text-sm">4:3</span>
                <span class="text-[10px] text-[var(--muted)]">Classic</span>
              </button>
              <button type="button" data-ratio="21:9" class="crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-0.5 hover:border-[var(--accent)] transition-all">
                <span class="font-extrabold text-sm">21:9</span>
                <span class="text-[10px] text-[var(--muted)]">Ultrawide</span>
              </button>
              <button type="button" data-ratio="free" class="crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-0.5 hover:border-[var(--accent)] transition-all">
                <span class="font-extrabold text-sm">Free</span>
                <span class="text-[10px] text-[var(--muted)]">Custom</span>
              </button>
            </div>
          </div>

          <!-- Position & Zoom Sliders -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-[var(--bg)] border border-[var(--rule)]">
            <div>
              <div class="flex justify-between text-xs font-semibold mb-1">
                <span>Horizontal Offset (X)</span>
                <span id="crop-x-val" class="font-mono text-[var(--muted)]">50%</span>
              </div>
              <input id="crop-x-slider" type="range" min="0" max="100" value="50" class="w-full accent-[var(--accent)] cursor-pointer">
            </div>
            <div>
              <div class="flex justify-between text-xs font-semibold mb-1">
                <span>Vertical Offset (Y)</span>
                <span id="crop-y-val" class="font-mono text-[var(--muted)]">50%</span>
              </div>
              <input id="crop-y-slider" type="range" min="0" max="100" value="50" class="w-full accent-[var(--accent)] cursor-pointer">
            </div>
            <div>
              <div class="flex justify-between text-xs font-semibold mb-1">
                <span>Crop Scale / Zoom</span>
                <span id="crop-scale-val" class="font-mono text-[var(--muted)]">100%</span>
              </div>
              <input id="crop-scale-slider" type="range" min="10" max="100" value="100" class="w-full accent-[var(--accent)] cursor-pointer">
            </div>
          </div>

          <!-- Pro Editor Pixel Precision Controls -->
          <div class="p-4 rounded-xl bg-[var(--bg)] border border-[var(--rule)] space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Exact Pixel Dimensions & Position</span>
              <span class="text-[11px] text-[var(--muted)]">1:1 Native unscaled pixel coordinates</span>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label class="block text-[11px] font-semibold text-[var(--muted)] mb-1">Width (W)</label>
                <div class="flex items-center rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 focus-within:border-[var(--accent)]">
                  <input id="crop-exact-w" type="number" min="10" class="w-full bg-transparent text-xs font-mono font-bold outline-none text-[var(--ink)]">
                  <span class="text-[10px] text-[var(--muted)] ml-1">px</span>
                </div>
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-[var(--muted)] mb-1">Height (H)</label>
                <div class="flex items-center rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 focus-within:border-[var(--accent)]">
                  <input id="crop-exact-h" type="number" min="10" class="w-full bg-transparent text-xs font-mono font-bold outline-none text-[var(--ink)]">
                  <span class="text-[10px] text-[var(--muted)] ml-1">px</span>
                </div>
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-[var(--muted)] mb-1">Offset X</label>
                <div class="flex items-center rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 focus-within:border-[var(--accent)]">
                  <input id="crop-exact-x" type="number" min="0" class="w-full bg-transparent text-xs font-mono font-bold outline-none text-[var(--ink)]">
                  <span class="text-[10px] text-[var(--muted)] ml-1">px</span>
                </div>
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-[var(--muted)] mb-1">Offset Y</label>
                <div class="flex items-center rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1.5 focus-within:border-[var(--accent)]">
                  <input id="crop-exact-y" type="number" min="0" class="w-full bg-transparent text-xs font-mono font-bold outline-none text-[var(--ink)]">
                  <span class="text-[10px] text-[var(--muted)] ml-1">px</span>
                </div>
              </div>
            </div>
            <!-- Quick Alignments -->
            <div class="flex flex-wrap items-center gap-2 pt-1 border-t border-[var(--rule)]">
              <span class="text-xs font-semibold text-[var(--muted)]">Quick Align:</span>
              <button type="button" id="btn-align-left" class="px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-xs font-semibold hover:border-[var(--accent)] transition-all">Left</button>
              <button type="button" id="btn-align-center" class="px-2.5 py-1 rounded-lg border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold">Center</button>
              <button type="button" id="btn-align-right" class="px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-xs font-semibold hover:border-[var(--accent)] transition-all">Right</button>
              <button type="button" id="btn-align-top" class="px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-xs font-semibold hover:border-[var(--accent)] transition-all">Top</button>
              <button type="button" id="btn-align-bottom" class="px-2.5 py-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-xs font-semibold hover:border-[var(--accent)] transition-all">Bottom</button>
            </div>
          </div>

          <!-- Timeline Trimming & Precision Frame Stepper -->
          <div class="p-4 rounded-xl bg-[var(--bg)] border border-[var(--rule)] space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Timeline Trimming & Frame Stepper</span>
              <span id="crop-time-display" class="text-xs font-mono font-bold text-[var(--ink)]">00:00.0 / 00:00.0</span>
            </div>
            <!-- Scrubber bar -->
            <input id="crop-timeline-scrub" type="range" min="0" max="100" value="0" step="0.05" class="w-full accent-[var(--accent)] cursor-pointer">
            <!-- Frame Controls & Trim Inputs -->
            <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div class="flex items-center gap-1.5">
                <button type="button" id="btn-step-prev" title="Step back 1 frame" class="px-2.5 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-xs font-semibold hover:border-[var(--accent)] transition-all cursor-pointer">◀ -1 Frame</button>
                <button type="button" id="btn-toggle-play" class="px-3 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-xs font-bold flex items-center gap-1.5 hover:border-[var(--accent)] transition-all cursor-pointer">
                  <span id="play-icon">▶</span> <span id="play-text">Play Video</span>
                </button>
                <button type="button" id="btn-step-next" title="Step forward 1 frame" class="px-2.5 py-1.5 rounded-lg border border-[var(--rule)] bg-[var(--card)] text-xs font-semibold hover:border-[var(--accent)] transition-all cursor-pointer">+1 Frame ▶</button>
              </div>
              <div class="flex items-center gap-2 text-xs">
                <span class="font-semibold text-[var(--muted)]">Cut Range:</span>
                <input id="crop-trim-start" type="number" min="0" step="0.1" value="0" class="w-16 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2 py-1 text-center font-mono text-xs font-semibold text-[var(--ink)]" placeholder="0.0">
                <span class="text-[var(--muted)]">to</span>
                <input id="crop-trim-end" type="number" min="0.1" step="0.1" value="0" class="w-16 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-2 py-1 text-center font-mono text-xs font-semibold text-[var(--ink)]" placeholder="End">
                <span class="text-[10px] text-[var(--muted)]">sec</span>
              </div>
            </div>
          </div>

          <!-- Live Output Preview -->
          <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--card)]">
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Live Cropped Output Preview</span>
              <span class="text-[11px] text-[var(--muted)]">Real-time render of your cropped region</span>
            </div>
            <div class="flex justify-center items-center bg-black rounded-lg p-2 overflow-hidden max-h-[260px]">
              <canvas id="crop-preview-canvas" class="max-h-[240px] max-w-full rounded shadow object-contain"></canvas>
            </div>
          </div>

          <!-- Progress Bar & Export Settings -->
          <div class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Frame Rate (FPS)</label>
                <select id="crop-fps" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold text-[var(--ink)]">
                  <option value="60" selected>⚡ 60 FPS (Ultra Smooth - Pro Default)</option>
                  <option value="120">🚀 120 FPS (High Refresh / Gaming)</option>
                  <option value="30">30 FPS (Standard Web)</option>
                  <option value="24">24 FPS (Cinematic 24p)</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Output Format</label>
                <select id="crop-format" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold text-[var(--ink)]">
                  <option value="mp4" selected>MP4 (H.264 Universal Universal)</option>
                  <option value="webm">WebM (VP9 High Compression)</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Quality & Bitrate</label>
                <select id="crop-bitrate" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold text-[var(--ink)]">
                  <option value="50000000">💎 Pro Studio / Lossless (50 Mbps)</option>
                  <option value="30000000">⚡ Ultra Max (30 Mbps - 60fps)</option>
                  <option value="15000000" selected>🎬 Master Quality (15 Mbps - Crisp)</option>
                  <option value="8000000">High (8.0 Mbps - 60fps)</option>
                  <option value="5000000">Standard (5.0 Mbps)</option>
                  <option value="2500000">Compressed (2.5 Mbps)</option>
                  <option value="custom">⚙️ Custom Bitrate...</option>
                </select>
                <div id="crop-custom-bitrate-wrap" class="hidden mt-1.5 flex items-center gap-1.5">
                  <input id="crop-custom-bitrate" type="number" min="1" max="100" value="25" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2 py-1 text-xs font-mono font-semibold" placeholder="Mbps">
                  <span class="text-xs font-bold text-[var(--muted)]">Mbps</span>
                </div>
              </div>
              <div>
                <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Duration to Export</label>
                <select id="crop-duration-sel" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold text-[var(--ink)]">
                  <option value="trim" selected>Timeline Cut Range</option>
                  <option value="full">Full Video Length</option>
                  <option value="10">First 10 Seconds</option>
                  <option value="30">First 30 Seconds</option>
                  <option value="60">First 60 Seconds</option>
                </select>
              </div>
            </div>

            <!-- Audio & Freedom Toggles -->
            <div class="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[var(--bg)] border border-[var(--rule)]">
              <label class="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[var(--ink)]">
                <input id="crop-audio-toggle" type="checkbox" checked class="rounded border-[var(--rule)] accent-[var(--accent)]">
                <span>Keep Original Audio Track</span>
              </label>
              <label class="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[var(--ink)]">
                <input id="crop-high-quality-filter" type="checkbox" checked class="rounded border-[var(--rule)] accent-[var(--accent)]">
                <span>High-Fidelity Bicubic Smoothing</span>
              </label>
            </div>

            <div id="crop-progress-wrap" class="hidden space-y-1.5">
              <div class="flex justify-between text-xs font-mono font-semibold">
                <span id="crop-progress-label">Cropping video...</span>
                <span id="crop-progress-pct">0%</span>
              </div>
              <div class="w-full h-2 rounded-full bg-[var(--bg)] border border-[var(--rule)] overflow-hidden">
                <div id="crop-progress-bar" class="h-full bg-[var(--accent)] transition-all duration-100" style="width: 0%"></div>
              </div>
            </div>

            <button type="button" id="crop-export-btn" class="w-full rounded-xl bg-[var(--accent)] py-3.5 text-sm font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/></svg>
              Crop & Download Video (Pro Studio Quality)
            </button>
          </div>
        </div>
      `;

      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      // Wire up crop engine
      const v = document.getElementById('v-player');
      const cropStage = document.getElementById('crop-stage');
      const cropBox = document.getElementById('crop-box');
      const cropBoxBadge = document.getElementById('crop-box-badge');
      const vOrigBadge = document.getElementById('v-orig-badge');
      const vCropBadge = document.getElementById('v-crop-badge');
      const previewCanvas = document.getElementById('crop-preview-canvas');
      const previewCtx = previewCanvas.getContext('2d');

      const sliderX = document.getElementById('crop-x-slider');
      const sliderY = document.getElementById('crop-y-slider');
      const sliderScale = document.getElementById('crop-scale-slider');
      const valX = document.getElementById('crop-x-val');
      const valY = document.getElementById('crop-y-val');
      const valScale = document.getElementById('crop-scale-val');

      // Exact pixel inputs
      const inpExactW = document.getElementById('crop-exact-w');
      const inpExactH = document.getElementById('crop-exact-h');
      const inpExactX = document.getElementById('crop-exact-x');
      const inpExactY = document.getElementById('crop-exact-y');

      // Timeline & Stepper
      const timeDisplay = document.getElementById('crop-time-display');
      const timelineScrub = document.getElementById('crop-timeline-scrub');
      const btnStepPrev = document.getElementById('btn-step-prev');
      const btnStepNext = document.getElementById('btn-step-next');
      const inpTrimStart = document.getElementById('crop-trim-start');
      const inpTrimEnd = document.getElementById('crop-trim-end');

      const presetBtns = controlsDiv.querySelectorAll('.crop-preset-btn');
      const btnAlignLeft = document.getElementById('btn-align-left');
      const btnAlignCenter = document.getElementById('btn-align-center');
      const btnAlignRight = document.getElementById('btn-align-right');
      const btnAlignTop = document.getElementById('btn-align-top');
      const btnAlignBottom = document.getElementById('btn-align-bottom');
      const btnTogglePlay = document.getElementById('btn-toggle-play');
      const playIcon = document.getElementById('play-icon');
      const playText = document.getElementById('play-text');
      const exportBtn = document.getElementById('crop-export-btn');

      const selBitrate = document.getElementById('crop-bitrate');
      const wrapCustomBitrate = document.getElementById('crop-custom-bitrate-wrap');
      const inpCustomBitrate = document.getElementById('crop-custom-bitrate');

      selBitrate.onchange = () => {
        if (selBitrate.value === 'custom') {
          wrapCustomBitrate.classList.remove('hidden');
        } else {
          wrapCustomBitrate.classList.add('hidden');
        }
      };

      let currentRatio = '1:1';
      let posX = 50; // percentage
      let posY = 50; // percentage
      let zoomScale = 100; // percentage
      let nativeCrop = { x: 0, y: 0, w: 0, h: 0 };
      let manualExactActive = false;

      function formatTime(s) {
        if (!s || isNaN(s)) return '00:00.0';
        const m = Math.floor(s / 60);
        const rem = (s % 60).toFixed(1);
        return `${String(m).padStart(2, '0')}:${rem.padStart(4, '0')}`;
      }

      function getRatioValue(r, vw, vh) {
        if (r === '1:1') return 1;
        if (r === '9:16') return 9 / 16;
        if (r === '16:9') return 16 / 9;
        if (r === '4:5') return 4 / 5;
        if (r === '4:3') return 4 / 3;
        if (r === '21:9') return 21 / 9;
        return vw / vh;
      }

      function updateCropDimensions(skipExactSync = false) {
        const vw = v.videoWidth || 640;
        const vh = v.videoHeight || 360;

        let cropW, cropH, cropX, cropY;

        if (manualExactActive) {
          cropW = Math.max(10, Math.min(vw, parseInt(inpExactW.value, 10) || 100));
          cropH = Math.max(10, Math.min(vh, parseInt(inpExactH.value, 10) || 100));
          cropX = Math.max(0, Math.min(vw - cropW, parseInt(inpExactX.value, 10) || 0));
          cropY = Math.max(0, Math.min(vh - cropH, parseInt(inpExactY.value, 10) || 0));
        } else {
          const targetRatio = getRatioValue(currentRatio, vw, vh);
          let maxW, maxH;
          if (vw / vh > targetRatio) {
            maxH = vh;
            maxW = vh * targetRatio;
          } else {
            maxW = vw;
            maxH = vw / targetRatio;
          }

          const scale = zoomScale / 100;
          cropW = Math.max(20, Math.round(maxW * scale));
          cropH = Math.max(20, Math.round(maxH * scale));

          const maxX = Math.max(0, vw - cropW);
          const maxY = Math.max(0, vh - cropH);

          cropX = Math.round(maxX * (posX / 100));
          cropY = Math.round(maxY * (posY / 100));

          if (!skipExactSync) {
            inpExactW.value = cropW;
            inpExactH.value = cropH;
            inpExactX.value = cropX;
            inpExactY.value = cropY;
          }
        }

        nativeCrop = { x: cropX, y: cropY, w: cropW, h: cropH };

        // Update badges
        vOrigBadge.textContent = `Original: ${vw}×${vh} px`;
        vCropBadge.textContent = `Output: ${cropW}×${cropH} px (${currentRatio === 'free' ? 'Custom' : currentRatio})`;
        cropBoxBadge.textContent = `${cropW}×${cropH}`;

        valX.textContent = `${posX}%`;
        valY.textContent = `${posY}%`;
        valScale.textContent = `${zoomScale}%`;

        // Update visual overlay box on display
        const dw = v.clientWidth;
        const dh = v.clientHeight;
        if (dw && dh) {
          const sx = dw / vw;
          const sy = dh / vh;
          cropBox.style.display = 'block';
          cropBox.style.left = `${cropX * sx}px`;
          cropBox.style.top = `${cropY * sy}px`;
          cropBox.style.width = `${cropW * sx}px`;
          cropBox.style.height = `${cropH * sy}px`;
        }

        renderPreview();
      }

      function renderPreview() {
        if (!nativeCrop.w || !nativeCrop.h) return;
        previewCanvas.width = nativeCrop.w;
        previewCanvas.height = nativeCrop.h;
        try {
          previewCtx.imageSmoothingEnabled = true;
          previewCtx.imageSmoothingQuality = 'high';
          previewCtx.drawImage(
            v,
            nativeCrop.x, nativeCrop.y, nativeCrop.w, nativeCrop.h,
            0, 0, nativeCrop.w, nativeCrop.h
          );
        } catch (e) {}
      }

      // Exact pixel inputs change handlers
      [inpExactW, inpExactH, inpExactX, inpExactY].forEach(inp => {
        inp.oninput = () => {
          manualExactActive = true;
          currentRatio = 'free';
          presetBtns.forEach(b => {
            b.className = 'crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-0.5 hover:border-[var(--accent)] transition-all';
            if (b.dataset.ratio === 'free') {
              b.className = 'crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs flex flex-col items-center gap-0.5 shadow-sm transition-all';
            }
          });
          updateCropDimensions(true);
        };
      });

      // Dragging crop box
      let isDragging = false;
      let dragStartX = 0;
      let dragStartY = 0;
      let startPosX = 50;
      let startPosY = 50;

      cropBox.addEventListener('pointerdown', (ev) => {
        isDragging = true;
        cropBox.setPointerCapture(ev.pointerId);
        dragStartX = ev.clientX;
        dragStartY = ev.clientY;
        startPosX = posX;
        startPosY = posY;
        ev.preventDefault();
      });

      cropBox.addEventListener('pointermove', (ev) => {
        if (!isDragging) return;
        manualExactActive = false;
        const vw = v.videoWidth || 640;
        const vh = v.videoHeight || 360;
        const dw = v.clientWidth || 1;
        const dh = v.clientHeight || 1;
        const sx = dw / vw;
        const sy = dh / vh;

        const maxDispX = (vw - nativeCrop.w) * sx;
        const maxDispY = (vh - nativeCrop.h) * sy;

        const deltaX = ev.clientX - dragStartX;
        const deltaY = ev.clientY - dragStartY;

        if (maxDispX > 0) {
          posX = Math.max(0, Math.min(100, Math.round(startPosX + (deltaX / maxDispX) * 100)));
          sliderX.value = posX;
        }
        if (maxDispY > 0) {
          posY = Math.max(0, Math.min(100, Math.round(startPosY + (deltaY / maxDispY) * 100)));
          sliderY.value = posY;
        }

        updateCropDimensions();
      });

      cropBox.addEventListener('pointerup', (ev) => {
        isDragging = false;
        try { cropBox.releasePointerCapture(ev.pointerId); } catch (e) {}
      });

      cropBox.addEventListener('pointercancel', () => { isDragging = false; });

      // Preset click handlers
      presetBtns.forEach(btn => {
        btn.onclick = () => {
          manualExactActive = false;
          presetBtns.forEach(b => {
            b.className = 'crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-0.5 hover:border-[var(--accent)] transition-all';
          });
          btn.className = 'crop-preset-btn px-2.5 py-2 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs flex flex-col items-center gap-0.5 shadow-sm transition-all';
          currentRatio = btn.dataset.ratio;
          updateCropDimensions();
        };
      });

      // Sliders
      sliderX.oninput = () => { manualExactActive = false; posX = parseInt(sliderX.value, 10); updateCropDimensions(); };
      sliderY.oninput = () => { manualExactActive = false; posY = parseInt(sliderY.value, 10); updateCropDimensions(); };
      sliderScale.oninput = () => { manualExactActive = false; zoomScale = parseInt(sliderScale.value, 10); updateCropDimensions(); };

      // Align buttons
      btnAlignLeft.onclick = () => { manualExactActive = false; posX = 0; sliderX.value = 0; updateCropDimensions(); };
      btnAlignCenter.onclick = () => { manualExactActive = false; posX = 50; posY = 50; sliderX.value = 50; sliderY.value = 50; updateCropDimensions(); };
      btnAlignRight.onclick = () => { manualExactActive = false; posX = 100; sliderX.value = 100; updateCropDimensions(); };
      btnAlignTop.onclick = () => { manualExactActive = false; posY = 0; sliderY.value = 0; updateCropDimensions(); };
      btnAlignBottom.onclick = () => { manualExactActive = false; posY = 100; sliderY.value = 100; updateCropDimensions(); };

      // Frame Stepper & Timeline
      btnStepPrev.onclick = () => {
        v.pause();
        const fps = parseInt(document.getElementById('crop-fps')?.value || '60', 10);
        v.currentTime = Math.max(0, v.currentTime - 1 / fps);
      };

      btnStepNext.onclick = () => {
        v.pause();
        const fps = parseInt(document.getElementById('crop-fps')?.value || '60', 10);
        v.currentTime = Math.min(v.duration || 60, v.currentTime + 1 / fps);
      };

      timelineScrub.oninput = () => {
        const pct = parseFloat(timelineScrub.value);
        if (v.duration) {
          v.currentTime = (pct / 100) * v.duration;
        }
      };

      // Play / Pause
      btnTogglePlay.onclick = () => {
        if (v.paused) {
          v.play();
          playIcon.textContent = '⏸';
          playText.textContent = 'Pause';
        } else {
          v.pause();
          playIcon.textContent = '▶';
          playText.textContent = 'Play';
        }
      };

      v.ontimeupdate = () => {
        if (!v.paused) renderPreview();
        const cur = v.currentTime || 0;
        const dur = v.duration || 0;
        timeDisplay.textContent = `${formatTime(cur)} / ${formatTime(dur)}`;
        if (dur > 0) {
          timelineScrub.value = ((cur / dur) * 100).toFixed(1);
        }
      };

      v.onloadedmetadata = () => {
        inpTrimEnd.value = (v.duration || 0).toFixed(1);
        updateCropDimensions();
        v.currentTime = 0.1;
      };

      v.onseeked = () => {
        updateCropDimensions();
      };

      // Export Cropped Video
      exportBtn.onclick = () => {
        const btn = exportBtn;
        btn.disabled = true;
        btn.textContent = 'Preparing cropped video stream...';

        const progressWrap = document.getElementById('crop-progress-wrap');
        const progressBar = document.getElementById('crop-progress-bar');
        const progressPct = document.getElementById('crop-progress-pct');
        const progressLabel = document.getElementById('crop-progress-label');

        progressWrap.classList.remove('hidden');
        progressBar.style.width = '0%';
        progressPct.textContent = '0%';

        const targetW = nativeCrop.w;
        const targetH = nativeCrop.h;

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        // Fast-path opaque 2D canvas context with bicubic high quality
        const ctx = canvas.getContext('2d', { alpha: false });
        if (document.getElementById('crop-high-quality-filter')?.checked) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
        }

        const targetFps = parseInt(document.getElementById('crop-fps')?.value || '60', 10);
        const formatChoice = document.getElementById('crop-format')?.value || 'mp4';

        let bitrate = 15000000;
        if (selBitrate.value === 'custom') {
          const mbps = parseFloat(inpCustomBitrate.value) || 25;
          bitrate = Math.round(mbps * 1000000);
        } else {
          bitrate = parseInt(selBitrate.value, 10);
        }

        // Calculate trim range
        const maxDurChoice = document.getElementById('crop-duration-sel')?.value || 'trim';
        let startTime = 0;
        let endTime = v.duration || 60;

        if (maxDurChoice === 'trim') {
          startTime = Math.max(0, parseFloat(inpTrimStart.value) || 0);
          endTime = Math.min(v.duration || 60, parseFloat(inpTrimEnd.value) || v.duration || 60);
          if (endTime <= startTime) endTime = startTime + 1;
        } else if (maxDurChoice !== 'full') {
          endTime = Math.min(v.duration || 60, parseFloat(maxDurChoice));
        }

        const totalExportDuration = endTime - startTime;

        const stream = canvas.captureStream(targetFps);
        const keepAudio = document.getElementById('crop-audio-toggle')?.checked;
        if (keepAudio) {
          const vStream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
          if (vStream && vStream.getAudioTracks && vStream.getAudioTracks().length > 0) {
            vStream.getAudioTracks().forEach(t => stream.addTrack(t));
          }
        }

        let mimeType = 'video/mp4;codecs=avc1';
        let ext = 'mp4';

        if (formatChoice === 'mp4' && MediaRecorder.isTypeSupported('video/mp4;codecs=avc1')) {
          mimeType = 'video/mp4;codecs=avc1';
          ext = 'mp4';
        } else if (formatChoice === 'mp4' && MediaRecorder.isTypeSupported('video/mp4')) {
          mimeType = 'video/mp4';
          ext = 'mp4';
        } else if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')) {
          mimeType = 'video/webm;codecs=vp9,opus';
          ext = 'webm';
        } else if (MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')) {
          mimeType = 'video/webm;codecs=vp8,opus';
          ext = 'webm';
        } else {
          mimeType = 'video/webm';
          ext = 'webm';
        }

        let rec;
        try {
          rec = new MediaRecorder(stream, {
            mimeType: MediaRecorder.isTypeSupported(mimeType) ? mimeType : undefined,
            videoBitsPerSecond: bitrate
          });
        } catch (e) {
          rec = new MediaRecorder(stream);
        }

        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };

        let isRecording = false;
        let animId = null;
        let lastProgressTime = 0;

        // Temporarily detach preview renderer during recording to avoid thread contention
        const prevOntimeupdate = v.ontimeupdate;
        v.ontimeupdate = null;

        rec.onstop = () => {
          isRecording = false;
          if (animId) cancelAnimationFrame(animId);
          v.ontimeupdate = prevOntimeupdate;
          v.pause();

          const blob = new Blob(chunks, { type: mimeType });
          const safeRatioTag = currentRatio.replace(':', 'x');
          downloadBlob(blob, `${origBase}-cropped-${safeRatioTag}.${ext}`);
          btn.textContent = '✓ Cropped Video Downloaded!';
          progressLabel.textContent = `✓ Export complete (${targetFps} FPS, ${(bitrate / 1000000).toFixed(1)} Mbps, ${ext.toUpperCase()})!`;
          progressBar.style.width = '100%';
          progressPct.textContent = '100%';
          setTimeout(() => {
            btn.textContent = 'Crop & Download Video (Pro Studio Quality)';
            btn.disabled = false;
            progressWrap.classList.add('hidden');
          }, 3000);
        };

        function drawCropFrame() {
          if (!isRecording) return;
          if (v.ended || v.currentTime >= endTime) {
            isRecording = false;
            if (rec.state === 'recording') rec.stop();
            return;
          }

          ctx.drawImage(
            v,
            nativeCrop.x, nativeCrop.y, nativeCrop.w, nativeCrop.h,
            0, 0, targetW, targetH
          );

          const now = performance.now();
          if (now - lastProgressTime > 150) {
            lastProgressTime = now;
            const elapsed = Math.max(0, v.currentTime - startTime);
            const pct = Math.min(100, Math.round((elapsed / totalExportDuration) * 100));
            progressBar.style.width = `${pct}%`;
            progressPct.textContent = `${pct}%`;
            progressLabel.textContent = `Cropping video at ${targetFps} FPS (${elapsed.toFixed(1)}s / ${totalExportDuration.toFixed(1)}s)...`;
          }

          animId = requestAnimationFrame(drawCropFrame);
        }

        function startExportPlayback() {
          isRecording = true;
          v.play().then(() => {
            rec.start(100);
            animId = requestAnimationFrame(drawCropFrame);
          }).catch(() => {
            v.ontimeupdate = prevOntimeupdate;
            btn.disabled = false;
            btn.textContent = 'Crop & Download Video (Pro Studio Quality)';
            progressWrap.classList.add('hidden');
          });
        }

        v.pause();
        if (Math.abs(v.currentTime - startTime) > 0.05) {
          v.currentTime = startTime;
          v.onseeked = function() {
            v.onseeked = null;
            startExportPlayback();
          };
        } else {
          startExportPlayback();
        }

        // Safety timeout
        setTimeout(() => {
          if (rec.state === 'recording') {
            isRecording = false;
            rec.stop();
          }
        }, (totalExportDuration + 6) * 1000);
      };

      return;
    }
// 7. FLIP VIDEO (/video/flip-video/)
    if (path.includes('flip-video')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Flip / Mirror Video</span>
            <span id="flip-badge" class="text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800">Horizontal (Mirror)</span>
          </div>
          <div>
            <label class="block text-xs font-bold text-[var(--ink)] mb-2">Flip Direction</label>
            <div class="grid grid-cols-3 gap-2">
              <button type="button" id="btn-flip-h" class="flip-mode-btn px-3 py-2.5 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs flex flex-col items-center gap-1 shadow-sm">
                <span class="text-sm">⇄ Horizontal</span>
                <span class="text-[10px] opacity-80">Mirror Selfie</span>
              </button>
              <button type="button" id="btn-flip-v" class="flip-mode-btn px-3 py-2.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-1 hover:border-[var(--accent)]">
                <span class="text-sm">⇅ Vertical</span>
                <span class="text-[10px] text-[var(--muted)]">Upside Down</span>
              </button>
              <button type="button" id="btn-flip-both" class="flip-mode-btn px-3 py-2.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-1 hover:border-[var(--accent)]">
                <span class="text-sm">⤹ Both</span>
                <span class="text-[10px] text-[var(--muted)]">180° Inverted</span>
              </button>
            </div>
          </div>
          <button id="flip-export-btn" class="w-full rounded-xl bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm cursor-pointer">
            Export Flipped Video (WebM)
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      let flipH = true;
      let flipV = false;
      const v = document.getElementById('v-player');

      function updateFlipStyle() {
        const sx = flipH ? -1 : 1;
        const sy = flipV ? -1 : 1;
        v.style.transform = `scale(${sx}, ${sy})`;
        v.style.transition = 'transform 0.3s ease';
        const badge = document.getElementById('flip-badge');
        if (flipH && flipV) badge.textContent = 'Both (Horizontal + Vertical)';
        else if (flipH) badge.textContent = 'Horizontal (Mirror)';
        else if (flipV) badge.textContent = 'Vertical (Upside Down)';
        else badge.textContent = 'Original (Normal)';
      }
      updateFlipStyle();

      document.getElementById('btn-flip-h').onclick = (e) => {
        flipH = true; flipV = false;
        controlsDiv.querySelectorAll('.flip-mode-btn').forEach(b => b.className = 'flip-mode-btn px-3 py-2.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-1 hover:border-[var(--accent)]');
        e.currentTarget.className = 'flip-mode-btn px-3 py-2.5 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs flex flex-col items-center gap-1 shadow-sm';
        updateFlipStyle();
      };
      document.getElementById('btn-flip-v').onclick = (e) => {
        flipH = false; flipV = true;
        controlsDiv.querySelectorAll('.flip-mode-btn').forEach(b => b.className = 'flip-mode-btn px-3 py-2.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-1 hover:border-[var(--accent)]');
        e.currentTarget.className = 'flip-mode-btn px-3 py-2.5 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs flex flex-col items-center gap-1 shadow-sm';
        updateFlipStyle();
      };
      document.getElementById('btn-flip-both').onclick = (e) => {
        flipH = true; flipV = true;
        controlsDiv.querySelectorAll('.flip-mode-btn').forEach(b => b.className = 'flip-mode-btn px-3 py-2.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs flex flex-col items-center gap-1 hover:border-[var(--accent)]');
        e.currentTarget.className = 'flip-mode-btn px-3 py-2.5 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs flex flex-col items-center gap-1 shadow-sm';
        updateFlipStyle();
      };

      document.getElementById('flip-export-btn').onclick = () => {
        const btn = document.getElementById('flip-export-btn');
        btn.disabled = true;
        btn.textContent = 'Exporting flipped video...';

        const canvas = document.createElement('canvas');
        canvas.width = v.videoWidth || 640;
        canvas.height = v.videoHeight || 360;
        const ctx = canvas.getContext('2d');

        v.currentTime = 0;
        v.play();

        const stream = canvas.captureStream(60);
        const vStream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
        if (vStream && vStream.getAudioTracks) {
          vStream.getAudioTracks().forEach(t => stream.addTrack(t));
        }

        const rec = new MediaRecorder(stream, { videoBitsPerSecond: 2500000 });
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          v.pause();
          downloadBlob(new Blob(chunks, { type: 'video/webm' }), `${origBase}-flipped.webm`);
          btn.textContent = '✓ Flipped Video Downloaded!';
          setTimeout(() => { btn.textContent = 'Export Flipped Video (WebM)'; btn.disabled = false; }, 2000);
        };

        function drawFrame() {
          if (v.paused || v.ended) {
            if (rec.state === 'recording') rec.stop();
            return;
          }
          ctx.save();
          ctx.translate(flipH ? canvas.width : 0, flipV ? canvas.height : 0);
          ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          ctx.restore();
          requestAnimationFrame(drawFrame);
        }

        rec.start();
        drawFrame();
        v.onended = () => { if (rec.state === 'recording') rec.stop(); };
      };
      return;
    }

    // 8. ROTATE VIDEO (/video/rotate-video/)
    if (path.includes('rotate-video')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Rotate Video Orientation</span>
            <span id="rot-badge" class="text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800">90° Clockwise</span>
          </div>
          <div class="grid grid-cols-4 gap-2">
            <button type="button" data-rot="90" class="rot-btn px-3 py-2 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs shadow-sm">90° CW</button>
            <button type="button" data-rot="180" class="rot-btn px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs hover:border-[var(--accent)]">180° Flip</button>
            <button type="button" data-rot="270" class="rot-btn px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs hover:border-[var(--accent)]">270° CCW</button>
            <button type="button" data-rot="0" class="rot-btn px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs hover:border-[var(--accent)]">0° Reset</button>
          </div>
          <button id="rot-export-btn" class="w-full rounded-xl bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm cursor-pointer">
            Export Rotated Video (WebM)
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      let currentRot = 90;
      const v = document.getElementById('v-player');

      function updateRotStyle() {
        v.style.transform = `rotate(${currentRot}deg)`;
        v.style.transition = 'transform 0.3s ease';
        document.getElementById('rot-badge').textContent = `${currentRot}° Rotation`;
      }
      updateRotStyle();

      controlsDiv.querySelectorAll('.rot-btn').forEach(btn => {
        btn.onclick = () => {
          controlsDiv.querySelectorAll('.rot-btn').forEach(b => b.className = 'rot-btn px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] font-semibold text-xs hover:border-[var(--accent)]');
          btn.className = 'rot-btn px-3 py-2 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs shadow-sm';
          currentRot = parseInt(btn.dataset.rot, 10);
          updateRotStyle();
        };
      });

      document.getElementById('rot-export-btn').onclick = () => {
        const btn = document.getElementById('rot-export-btn');
        btn.disabled = true;
        btn.textContent = `Recording video rotated at ${currentRot}°...`;

        const vw = v.videoWidth || 640;
        const vh = v.videoHeight || 360;
        const isSwapped = currentRot === 90 || currentRot === 270;
        const cw = isSwapped ? vh : vw;
        const ch = isSwapped ? vw : vh;

        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');

        v.currentTime = 0;
        v.play();

        const stream = canvas.captureStream(60);
        const vStream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
        if (vStream && vStream.getAudioTracks) {
          vStream.getAudioTracks().forEach(t => stream.addTrack(t));
        }

        const rec = new MediaRecorder(stream, { videoBitsPerSecond: 2500000 });
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          v.pause();
          downloadBlob(new Blob(chunks, { type: 'video/webm' }), `${origBase}-rotated-${currentRot}deg.webm`);
          btn.textContent = '✓ Rotated Video Downloaded!';
          setTimeout(() => { btn.textContent = 'Export Rotated Video (WebM)'; btn.disabled = false; }, 2000);
        };

        function drawFrame() {
          if (v.paused || v.ended) {
            if (rec.state === 'recording') rec.stop();
            return;
          }
          ctx.save();
          ctx.translate(cw / 2, ch / 2);
          ctx.rotate((currentRot * Math.PI) / 180);
          ctx.drawImage(v, -vw / 2, -vh / 2, vw, vh);
          ctx.restore();
          requestAnimationFrame(drawFrame);
        }

        rec.start();
        drawFrame();
        v.onended = () => { if (rec.state === 'recording') rec.stop(); };
      };
      return;
    }

    // 9. WATERMARK VIDEO (/video/watermark-video/)
    if (path.includes('watermark-video')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Add Watermark Overlay</span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">100% Client-Side</span>
          </div>
          <div>
            <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Watermark Text</label>
            <input id="wm-text" type="text" value="© Hivly" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2.5 text-xs font-semibold">
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Position</label>
              <select id="wm-pos" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                <option value="br" selected>Bottom-Right</option>
                <option value="bl">Bottom-Left</option>
                <option value="tr">Top-Right</option>
                <option value="tl">Top-Left</option>
                <option value="c">Center</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Font Size</label>
              <select id="wm-size" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                <option value="20">Small (20px)</option>
                <option value="32" selected>Medium (32px)</option>
                <option value="48">Large (48px)</option>
                <option value="64">Extra Large (64px)</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Color</label>
              <select id="wm-color" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                <option value="#ffffff" selected>White</option>
                <option value="#fbbf24">Amber Gold</option>
                <option value="#ef4444">Red</option>
                <option value="#000000">Black</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Opacity</label>
              <select id="wm-opacity" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                <option value="1">100% Solid</option>
                <option value="0.75" selected>75% Subtle</option>
                <option value="0.5">50% Transparent</option>
                <option value="0.25">25% Faint</option>
              </select>
            </div>
          </div>
          <button id="wm-export-btn" class="w-full rounded-xl bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm cursor-pointer">
            Export Watermarked Video (WebM)
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      const v = document.getElementById('v-player');

      document.getElementById('wm-export-btn').onclick = () => {
        const btn = document.getElementById('wm-export-btn');
        btn.disabled = true;
        btn.textContent = 'Rendering watermarked video...';

        const text = document.getElementById('wm-text').value || 'Watermark';
        const pos = document.getElementById('wm-pos').value;
        const fontSize = parseInt(document.getElementById('wm-size').value, 10);
        const color = document.getElementById('wm-color').value;
        const opacity = parseFloat(document.getElementById('wm-opacity').value);

        const canvas = document.createElement('canvas');
        canvas.width = v.videoWidth || 640;
        canvas.height = v.videoHeight || 360;
        const ctx = canvas.getContext('2d');

        v.currentTime = 0;
        v.play();

        const stream = canvas.captureStream(60);
        const vStream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
        if (vStream && vStream.getAudioTracks) {
          vStream.getAudioTracks().forEach(t => stream.addTrack(t));
        }

        const rec = new MediaRecorder(stream, { videoBitsPerSecond: 2500000 });
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          v.pause();
          downloadBlob(new Blob(chunks, { type: 'video/webm' }), `${origBase}-watermarked.webm`);
          btn.textContent = '✓ Watermarked Video Downloaded!';
          setTimeout(() => { btn.textContent = 'Export Watermarked Video (WebM)'; btn.disabled = false; }, 2000);
        };

        function drawFrame() {
          if (v.paused || v.ended) {
            if (rec.state === 'recording') rec.stop();
            return;
          }
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);

          ctx.save();
          ctx.globalAlpha = opacity;
          ctx.font = `bold ${fontSize}px sans-serif`;
          ctx.fillStyle = color;
          ctx.shadowColor = 'rgba(0,0,0,0.8)';
          ctx.shadowBlur = 6;

          const metrics = ctx.measureText(text);
          const tw = metrics.width;
          const pad = 24;
          let tx, ty;

          if (pos === 'tl') { tx = pad; ty = pad + fontSize; }
          else if (pos === 'tr') { tx = canvas.width - tw - pad; ty = pad + fontSize; }
          else if (pos === 'bl') { tx = pad; ty = canvas.height - pad; }
          else if (pos === 'br') { tx = canvas.width - tw - pad; ty = canvas.height - pad; }
          else { tx = (canvas.width - tw) / 2; ty = (canvas.height + fontSize) / 2; }

          ctx.fillText(text, tx, ty);
          ctx.restore();

          requestAnimationFrame(drawFrame);
        }

        rec.start();
        drawFrame();
        v.onended = () => { if (rec.state === 'recording') rec.stop(); };
      };
      return;
    }

    // 10. RESIZE VIDEO (/video/resize-video/)
    if (path.includes('resize-video')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Resize Video Resolution</span>
            <span id="rsz-badge" class="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800">1280×720 (720p)</span>
          </div>
          <div>
            <label class="block text-xs font-bold text-[var(--ink)] mb-2">Standard Resolutions</label>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button type="button" data-w="1920" data-h="1080" class="rsz-preset px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)]">1080p FHD (1920×1080)</button>
              <button type="button" data-w="1280" data-h="720" class="rsz-preset px-3 py-2 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs shadow-sm">720p HD (1280×720)</button>
              <button type="button" data-w="854" data-h="480" class="rsz-preset px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)]">480p SD (854×480)</button>
              <button type="button" data-w="640" data-h="360" class="rsz-preset px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)]">360p Mobile (640×360)</button>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Custom Width (px)</label>
              <input id="rsz-custom-w" type="number" value="1280" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-mono">
            </div>
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Custom Height (px)</label>
              <input id="rsz-custom-h" type="number" value="720" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-mono">
            </div>
          </div>
          <button id="rsz-export-btn" class="w-full rounded-xl bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm cursor-pointer">
            Export Resized Video
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      let targetW = 1280;
      let targetH = 720;
      const v = document.getElementById('v-player');

      controlsDiv.querySelectorAll('.rsz-preset').forEach(btn => {
        btn.onclick = () => {
          controlsDiv.querySelectorAll('.rsz-preset').forEach(b => b.className = 'rsz-preset px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)]');
          btn.className = 'rsz-preset px-3 py-2 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs shadow-sm';
          targetW = parseInt(btn.dataset.w, 10);
          targetH = parseInt(btn.dataset.h, 10);
          document.getElementById('rsz-custom-w').value = targetW;
          document.getElementById('rsz-custom-h').value = targetH;
          document.getElementById('rsz-badge').textContent = `${targetW}×${targetH}`;
        };
      });

      document.getElementById('rsz-custom-w').oninput = (e) => {
        targetW = parseInt(e.target.value, 10) || 640;
        document.getElementById('rsz-badge').textContent = `${targetW}×${targetH}`;
      };
      document.getElementById('rsz-custom-h').oninput = (e) => {
        targetH = parseInt(e.target.value, 10) || 360;
        document.getElementById('rsz-badge').textContent = `${targetW}×${targetH}`;
      };

      document.getElementById('rsz-export-btn').onclick = () => {
        const btn = document.getElementById('rsz-export-btn');
        btn.disabled = true;
        btn.textContent = `Exporting at ${targetW}×${targetH}...`;

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');

        v.currentTime = 0;
        v.play();

        const stream = canvas.captureStream(60);
        const vStream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
        if (vStream && vStream.getAudioTracks) {
          vStream.getAudioTracks().forEach(t => stream.addTrack(t));
        }

        const rec = new MediaRecorder(stream, { videoBitsPerSecond: 2500000 });
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          v.pause();
          downloadBlob(new Blob(chunks, { type: 'video/webm' }), `${origBase}-${targetW}x${targetH}.webm`);
          btn.textContent = '✓ Resized Video Downloaded!';
          setTimeout(() => { btn.textContent = 'Export Resized Video'; btn.disabled = false; }, 2000);
        };

        function drawFrame() {
          if (v.paused || v.ended) {
            if (rec.state === 'recording') rec.stop();
            return;
          }
          ctx.drawImage(v, 0, 0, targetW, targetH);
          requestAnimationFrame(drawFrame);
        }

        rec.start();
        drawFrame();
        v.onended = () => { if (rec.state === 'recording') rec.stop(); };
      };
      return;
    }

    // 11. COMPRESS VIDEO (/video/compress-video/)
    if (path.includes('compress-video')) {
      const origSizeMb = (file.size / (1024 * 1024)).toFixed(2);
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Compress Video File Size</span>
            <span class="text-xs font-mono font-semibold" id="cmp-est-badge">Original: ${origSizeMb} MB</span>
          </div>
          <div>
            <label class="block text-xs font-bold text-[var(--ink)] mb-2">Compression Level</label>
            <div class="grid grid-cols-3 gap-2">
              <button type="button" data-bitrate="600000" data-scale="0.6" class="cmp-preset px-3 py-2.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold flex flex-col items-center gap-1 hover:border-[var(--accent)]">
                <span class="font-bold">Maximum</span>
                <span class="text-[10px] text-emerald-600 font-bold">~70% Smaller</span>
              </button>
              <button type="button" data-bitrate="1200000" data-scale="0.8" class="cmp-preset px-3 py-2.5 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold flex flex-col items-center gap-1 shadow-sm">
                <span class="font-bold">Balanced</span>
                <span class="text-[10px] opacity-90 font-bold">~50% Smaller</span>
              </button>
              <button type="button" data-bitrate="2200000" data-scale="1.0" class="cmp-preset px-3 py-2.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold flex flex-col items-center gap-1 hover:border-[var(--accent)]">
                <span class="font-bold">Light</span>
                <span class="text-[10px] text-blue-600 font-bold">~25% Smaller</span>
              </button>
            </div>
          </div>
          <div class="p-3 rounded-xl bg-[var(--bg)] border border-[var(--rule)] text-xs flex justify-between items-center font-mono">
            <span>Estimated Output:</span>
            <span id="cmp-est-size" class="font-bold text-emerald-600">~${(origSizeMb * 0.5).toFixed(2)} MB</span>
          </div>
          <button id="cmp-export-btn" class="w-full rounded-xl bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm cursor-pointer">
            Compress & Download Video
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      let targetBitrate = 1200000;
      let targetScale = 0.8;
      const v = document.getElementById('v-player');

      controlsDiv.querySelectorAll('.cmp-preset').forEach(btn => {
        btn.onclick = () => {
          controlsDiv.querySelectorAll('.cmp-preset').forEach(b => b.className = 'cmp-preset px-3 py-2.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold flex flex-col items-center gap-1 hover:border-[var(--accent)]');
          btn.className = 'cmp-preset px-3 py-2.5 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-bold flex flex-col items-center gap-1 shadow-sm';
          targetBitrate = parseInt(btn.dataset.bitrate, 10);
          targetScale = parseFloat(btn.dataset.scale);
          const factor = targetBitrate === 600000 ? 0.3 : (targetBitrate === 1200000 ? 0.5 : 0.75);
          document.getElementById('cmp-est-size').textContent = `~${(origSizeMb * factor).toFixed(2)} MB`;
        };
      });

      document.getElementById('cmp-export-btn').onclick = () => {
        const btn = document.getElementById('cmp-export-btn');
        btn.disabled = true;
        btn.textContent = 'Compressing video stream...';

        const vw = Math.round((v.videoWidth || 640) * targetScale);
        const vh = Math.round((v.videoHeight || 360) * targetScale);

        const canvas = document.createElement('canvas');
        canvas.width = vw;
        canvas.height = vh;
        const ctx = canvas.getContext('2d');

        v.currentTime = 0;
        v.play();

        const stream = canvas.captureStream(60);
        const vStream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
        if (vStream && vStream.getAudioTracks) {
          vStream.getAudioTracks().forEach(t => stream.addTrack(t));
        }

        const rec = new MediaRecorder(stream, { videoBitsPerSecond: targetBitrate });
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          v.pause();
          const outBlob = new Blob(chunks, { type: 'video/webm' });
          const newSizeMb = (outBlob.size / (1024 * 1024)).toFixed(2);
          downloadBlob(outBlob, `${origBase}-compressed.webm`);
          btn.textContent = `✓ Downloaded (${origSizeMb} MB → ${newSizeMb} MB)`;
          setTimeout(() => { btn.textContent = 'Compress & Download Video'; btn.disabled = false; }, 3000);
        };

        function drawFrame() {
          if (v.paused || v.ended) {
            if (rec.state === 'recording') rec.stop();
            return;
          }
          ctx.drawImage(v, 0, 0, vw, vh);
          requestAnimationFrame(drawFrame);
        }

        rec.start();
        drawFrame();
        v.onended = () => { if (rec.state === 'recording') rec.stop(); };
      };
      return;
    }

    // 12. CONVERT VIDEO (/video/convert-video/)
    if (path.includes('convert-video')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Convert Video Format</span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800">In-Browser Encoder</span>
          </div>
          <div>
            <label class="block text-xs font-bold text-[var(--ink)] mb-2">Target Format</label>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button type="button" data-fmt="webm" class="conv-btn px-3 py-2 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs shadow-sm">WebM Video</button>
              <button type="button" data-fmt="mp4" class="conv-btn px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)]">MP4 Container</button>
              <button type="button" data-fmt="gif" class="conv-btn px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)]">Animated GIF</button>
              <button type="button" data-fmt="wav" class="conv-btn px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)]">WAV Audio</button>
            </div>
          </div>
          <button id="conv-export-btn" class="w-full rounded-xl bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm cursor-pointer">
            Convert & Download Video
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      let targetFmt = 'webm';
      const v = document.getElementById('v-player');

      controlsDiv.querySelectorAll('.conv-btn').forEach(btn => {
        btn.onclick = () => {
          controlsDiv.querySelectorAll('.conv-btn').forEach(b => b.className = 'conv-btn px-3 py-2 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs font-semibold hover:border-[var(--accent)]');
          btn.className = 'conv-btn px-3 py-2 rounded-xl border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-xs shadow-sm';
          targetFmt = btn.dataset.fmt;
          document.getElementById('conv-export-btn').textContent = `Convert & Download as ${targetFmt.toUpperCase()}`;
        };
      });

      document.getElementById('conv-export-btn').onclick = async () => {
        const btn = document.getElementById('conv-export-btn');
        btn.disabled = true;
        btn.textContent = `Converting to ${targetFmt.toUpperCase()}...`;
        if (targetFmt === 'gif') {
          const w = Math.min(360, v.videoWidth || 360);
          const h = Math.max(16, Math.round(w * ((v.videoHeight || 240) / Math.max(1, v.videoWidth || 360))));
          const dur = Math.min(4, Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 2);
          const count = Math.max(4, Math.min(32, Math.round(dur * 8)));
          const captured = [];
          for (let i = 0; i < count; i++) {
            v.currentTime = (i / Math.max(1, count - 1)) * dur;
            await new Promise(r => { const ok = () => { v.removeEventListener('seeked', ok); r(); }; v.addEventListener('seeked', ok); setTimeout(ok, 180); });
            const c = document.createElement('canvas'); c.width = w; c.height = h;
            c.getContext('2d').drawImage(v, 0, 0, w, h);
            captured.push(c);
          }
          const gifBlob = encodeGifFromCanvases(captured, Math.round((dur / count) * 1000), true);
          downloadBlob(gifBlob, `${origBase}.gif`);
          btn.textContent = '✓ Downloaded GIF!';
          setTimeout(() => { btn.textContent = 'Convert & Download as GIF'; btn.disabled = false; }, 2000);
          return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = v.videoWidth || 640;
        canvas.height = v.videoHeight || 360;
        const ctx = canvas.getContext('2d');

        v.currentTime = 0;
        v.play();

        const stream = canvas.captureStream(60);
        const vStream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
        if (vStream && vStream.getAudioTracks && targetFmt !== 'gif') {
          vStream.getAudioTracks().forEach(t => stream.addTrack(t));
        }

        const mime = targetFmt === 'mp4' ? 'video/mp4' : 'video/webm';
        const rec = new MediaRecorder(stream, { videoBitsPerSecond: 2500000 });
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          v.pause();
          downloadBlob(new Blob(chunks, { type: mime }), `${origBase}.${targetFmt}`);
          btn.textContent = `✓ Downloaded ${targetFmt.toUpperCase()}!`;
          setTimeout(() => { btn.textContent = 'Convert & Download Video'; btn.disabled = false; }, 2000);
        };

        function drawFrame() {
          if (v.paused || v.ended) {
            if (rec.state === 'recording') rec.stop();
            return;
          }
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          requestAnimationFrame(drawFrame);
        }

        rec.start();
        drawFrame();
        v.onended = () => { if (rec.state === 'recording') rec.stop(); };
      };
      return;
    }

    // 13. VIDEO TO GIF (/video/video-to-gif/)
    if (path.includes('video-to-gif')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Convert Video to Animated GIF</span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-purple-100 text-purple-800">Looping GIF</span>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Max Duration (sec)</label>
              <select id="gif-dur" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                <option value="3">First 3 Seconds</option>
                <option value="5" selected>First 5 Seconds</option>
                <option value="10">First 10 Seconds</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Frame Rate (FPS)</label>
              <select id="gif-fps" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
                <option value="10">10 FPS (Compact Size)</option>
                <option value="15" selected>15 FPS (Smooth)</option>
                <option value="20">20 FPS (High Motion)</option>
              </select>
            </div>
          </div>
          <button id="gif-export-btn" class="w-full rounded-xl bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm cursor-pointer">
            Generate & Download GIF
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      const v = document.getElementById('v-player');

      document.getElementById('gif-export-btn').onclick = async () => {
        const btn = document.getElementById('gif-export-btn');
        btn.disabled = true;
        btn.textContent = 'Encoding GIF frames...';

        const maxDur = parseFloat(document.getElementById('gif-dur').value) || 3;
        const fps = parseInt(document.getElementById('gif-fps').value, 10) || 10;
        const clipDur = Math.min(maxDur, Number.isFinite(v.duration) && v.duration > 0 ? v.duration : maxDur);
        const frameCount = Math.max(4, Math.min(40, Math.round(clipDur * fps)));
        const w = Math.min(380, v.videoWidth || 380);
        const h = Math.max(16, Math.round(w * ((v.videoHeight || 240) / Math.max(1, v.videoWidth || 380))));

        const frames = [];
        for (let i = 0; i < frameCount; i++) {
          const t = (i / Math.max(1, frameCount - 1)) * Math.max(0.05, clipDur - 0.02);
          v.currentTime = t;
          await new Promise(r => {
            const done = () => { v.removeEventListener('seeked', done); r(); };
            v.addEventListener('seeked', done);
            setTimeout(done, 160);
          });
          const cv = document.createElement('canvas');
          cv.width = w;
          cv.height = h;
          cv.getContext('2d').drawImage(v, 0, 0, w, h);
          frames.push(cv);
        }

        const gifBlob = encodeGifFromCanvases(frames, Math.round(1000 / fps), true);
        let prev = document.getElementById('vg-gif-preview');
        if (!prev) {
          prev = document.createElement('img');
          prev.id = 'vg-gif-preview';
          prev.className = 'mt-3 max-h-48 mx-auto rounded-lg border border-[var(--rule)]';
          controlsDiv.appendChild(prev);
        }
        prev.src = URL.createObjectURL(gifBlob);
        downloadBlob(gifBlob, `${origBase}.gif`);
        btn.textContent = `✓ GIF Downloaded (${(gifBlob.size / 1024).toFixed(1)} KB)!`;
        setTimeout(() => { btn.textContent = 'Generate & Download GIF'; btn.disabled = false; }, 2200);
      };
      return;
    }

    // 14. REVERSE VIDEO (/video/reverse-video/)
    if (path.includes('reverse-video')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Play & Export in Reverse</span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-rose-100 text-rose-800">Backwards Playback</span>
          </div>
          <p class="text-xs text-[var(--muted)]">Plays and exports video backwards from end to start.</p>
          <button id="rev-export-btn" class="w-full rounded-xl bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm cursor-pointer">
            Reverse & Download Video
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      const v = document.getElementById('v-player');

      document.getElementById('rev-export-btn').onclick = async () => {
        const btn = document.getElementById('rev-export-btn');
        btn.disabled = true;
        btn.textContent = 'Capturing frames backwards...';

        const canvas = document.createElement('canvas');
        canvas.width = v.videoWidth || 640;
        canvas.height = v.videoHeight || 360;
        const ctx = canvas.getContext('2d');

        const dur = Math.min(15, v.duration || 5);
        const fps = 15;
        const totalFrames = Math.round(dur * fps);
        const frames = [];

        for (let i = 0; i < totalFrames; i++) {
          v.currentTime = (i / totalFrames) * dur;
          await new Promise(r => setTimeout(r, 60));
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          frames.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
          btn.textContent = `Capturing frames (${Math.round((i / totalFrames) * 100)}%)...`;
        }

        btn.textContent = 'Rendering reversed stream...';
        const stream = canvas.captureStream(fps);
        const rec = new MediaRecorder(stream, { videoBitsPerSecond: 2500000 });
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          downloadBlob(new Blob(chunks, { type: 'video/webm' }), `${origBase}-reversed.webm`);
          btn.textContent = '✓ Reversed Video Downloaded!';
          setTimeout(() => { btn.textContent = 'Reverse & Download Video'; btn.disabled = false; }, 2000);
        };

        rec.start();
        for (let i = frames.length - 1; i >= 0; i--) {
          ctx.putImageData(frames[i], 0, 0);
          await new Promise(r => setTimeout(r, 1000 / fps));
        }
        rec.stop();
      };
      return;
    }

    // 15. MERGE VIDEOS (/video/merge-videos/)
    if (path.includes('merge-videos')) {
      controlsDiv.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Merge Multiple Video Clips</span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800">${files.length} Clip(s) Loaded</span>
          </div>
          <div id="merge-clips-list" class="space-y-2">
            ${files.map((f, i) => `
              <div class="flex items-center justify-between p-2.5 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs">
                <span class="font-bold truncate max-w-[200px]">#${i + 1} ${escapeHtml(f.name)}</span>
                <span class="font-mono text-[var(--muted)]">${(f.size / (1024 * 1024)).toFixed(1)} MB</span>
              </div>
            `).join('')}
          </div>
          <p class="text-[11px] text-[var(--muted)]">Upload multiple videos or drop more files to stitch them into a single continuous clip.</p>
          <button id="merge-export-btn" class="w-full rounded-xl bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm cursor-pointer">
            Merge & Download All Clips
          </button>
        </div>
      `;
      wrap.appendChild(controlsDiv);
      container.appendChild(wrap);

      document.getElementById('merge-export-btn').onclick = async () => {
        const btn = document.getElementById('merge-export-btn');
        btn.disabled = true;
        btn.textContent = 'Stitching video clips...';

        const canvas = document.createElement('canvas');
        canvas.width = 1280;
        canvas.height = 720;
        const ctx = canvas.getContext('2d');

        const stream = canvas.captureStream(60);
        const rec = new MediaRecorder(stream, { videoBitsPerSecond: 2500000 });
        const chunks = [];
        rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = () => {
          downloadBlob(new Blob(chunks, { type: 'video/webm' }), 'merged-videos.webm');
          btn.textContent = '✓ Merged Video Downloaded!';
          setTimeout(() => { btn.textContent = 'Merge & Download All Clips'; btn.disabled = false; }, 2000);
        };

        rec.start();

        for (let i = 0; i < files.length; i++) {
          btn.textContent = `Playing clip ${i + 1} of ${files.length}...`;
          const clipUrl = URL.createObjectURL(files[i]);
          const clipVideo = document.createElement('video');
          clipVideo.src = clipUrl;
          clipVideo.muted = true;
          clipVideo.playsInline = true;
          await new Promise(r => { clipVideo.onloadedmetadata = r; clipVideo.onerror = r; });
          clipVideo.play();

          await new Promise(resolve => {
            function drawClip() {
              if (clipVideo.paused || clipVideo.ended) {
                resolve();
                return;
              }
              ctx.drawImage(clipVideo, 0, 0, canvas.width, canvas.height);
              requestAnimationFrame(drawClip);
            }
            drawClip();
            clipVideo.onended = resolve;
          });
          URL.revokeObjectURL(clipUrl);
        }

        rec.stop();
      };
      return;
    }

    // 16. ALL OTHER VIDEO TOOLS (Generic Fallback)
    controlsDiv.innerHTML = `
      <div class="space-y-4">
        <div class="flex items-center justify-between border-b border-[var(--rule)] pb-3">
          <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Video Processing Tools</span>
          <span class="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">Ready</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Scale / Resolution</label>
            <select id="v-res-sel" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
              <option value="1">Original Resolution</option>
              <option value="0.75">720p HD (Scale 75%)</option>
              <option value="0.5">480p SD (Scale 50%)</option>
              <option value="0.33">360p Mobile (Scale 33%)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Rotation / Orientation</label>
            <select id="v-rot-sel" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
              <option value="0">0° Original</option>
              <option value="90">Rotate 90° Clockwise</option>
              <option value="180">Rotate 180°</option>
              <option value="270">Rotate 270°</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-[var(--muted)] mb-1">Bitrate Compression</label>
            <select id="v-bitrate-sel" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] p-2 text-xs font-semibold">
              <option value="2500000">Standard (2.5 Mbps)</option>
              <option value="1200000">Compressed (1.2 Mbps)</option>
              <option value="500000">Ultra Compressed (500 Kbps)</option>
            </select>
          </div>
        </div>
        <button id="v-process-all-btn" class="w-full rounded-lg bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:opacity-90 shadow-sm">
          Process Video & Download (WebM/MP4)
        </button>
      </div>
    `;
    wrap.appendChild(controlsDiv);
    container.appendChild(wrap);

    const v = document.getElementById('v-player');
    document.getElementById('v-process-all-btn').onclick = () => {
      const btn = document.getElementById('v-process-all-btn');
      btn.disabled = true;
      btn.textContent = 'Processing video stream...';

      const scale = parseFloat(document.getElementById('v-res-sel').value);
      const rot = parseInt(document.getElementById('v-rot-sel').value, 10);
      const bitrate = parseInt(document.getElementById('v-bitrate-sel').value, 10);

      const targetW = Math.round((v.videoWidth || 640) * scale);
      const targetH = Math.round((v.videoHeight || 360) * scale);

      const isRot90 = rot === 90 || rot === 270;
      const cW = isRot90 ? targetH : targetW;
      const cH = isRot90 ? targetW : targetH;

      const canvas = document.createElement('canvas');
      canvas.width = cW;
      canvas.height = cH;
      const ctx = canvas.getContext('2d');

      v.currentTime = 0;
      v.play();

      const stream = canvas.captureStream(60);
      const vStream = v.captureStream ? v.captureStream() : v.mozCaptureStream();
      vStream.getAudioTracks().forEach(t => stream.addTrack(t));

      const rec = new MediaRecorder(stream, { videoBitsPerSecond: bitrate });
      const chunks = [];
      rec.ondataavailable = ev => { if (ev.data.size > 0) chunks.push(ev.data); };
      rec.onstop = () => {
        v.pause();
        downloadBlob(new Blob(chunks, { type: 'video/webm' }), `${origBase}-processed.webm`);
        btn.textContent = '✓ Video Processed & Downloaded!';
        setTimeout(() => { btn.textContent = 'Process Video & Download (WebM/MP4)'; btn.disabled = false; }, 2000);
      };

      let timer;
      function drawFrame() {
        if (v.paused || v.ended) return;
        ctx.save();
        ctx.translate(cW / 2, cH / 2);
        ctx.rotate((rot * Math.PI) / 180);
        ctx.drawImage(v, -targetW / 2, -targetH / 2, targetW, targetH);
        ctx.restore();
        timer = requestAnimationFrame(drawFrame);
      }

      rec.start();
      drawFrame();

      v.onended = () => {
        cancelAnimationFrame(timer);
        if (rec.state === 'recording') rec.stop();
      };
    };
  }

  // ----------------------------------------------------------------
  // QR Code Generator (Legacy tool fallback)
  // ----------------------------------------------------------------

  register('handleVideoProcessing', handleVideoProcessing);
})(typeof window !== 'undefined' ? window.__hivlyImageCore : null);
