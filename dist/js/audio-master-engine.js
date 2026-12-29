/* Hivly Master Audio Editor Engine — 100% Client-Side Web Audio API */
(function () {
  'use strict';

  const PITCH_WORKLET_CODE = `
class HivlyPitchShift extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: 'semitones', defaultValue: 0, minValue: -12, maxValue: 12, automationRate: 'k-rate' }];
  }
  constructor() {
    super();
    this.size = 4096;
    this.buf = [new Float32Array(this.size), new Float32Array(this.size)];
    this.w = 0;
    this.ph = 0;
  }
  process(inputs, outputs, params) {
    const inp = inputs[0];
    const out = outputs[0];
    if (!inp || !inp.length || !out || !out.length) return true;
    const st = params.semitones[0];
    if (Math.abs(st) < 0.01) {
      for (let c = 0; c < out.length; c++) {
        out[c].set(inp[Math.min(c, inp.length - 1)]);
      }
      return true;
    }
    const ratio = Math.pow(2, st / 12);
    const inc = (1 - ratio) / (this.size * 0.5);
    const n = inp[0].length;
    for (let k = 0; k < n; k++) {
      this.ph = (this.ph + inc + 1) % 1;
      const p1 = this.ph;
      const p2 = (this.ph + 0.5) % 1;
      const w1 = Math.sin(Math.PI * p1);
      const w2 = Math.sin(Math.PI * p2);
      const d1 = p1 * (this.size - 2);
      const d2 = p2 * (this.size - 2);
      for (let c = 0; c < out.length; c++) {
        const b = this.buf[Math.min(c, 1)];
        const ic = inp[Math.min(c, inp.length - 1)];
        b[this.w] = ic[k];
        const idx1 = (this.w - d1 + this.size) % this.size;
        const idx2 = (this.w - d2 + this.size) % this.size;
        const i1 = idx1 | 0, f1 = idx1 - i1;
        const i2 = idx2 | 0, f2 = idx2 - i2;
        const s1 = b[i1] * (1 - f1) + b[(i1 + 1) % this.size] * f1;
        const s2 = b[i2] * (1 - f2) + b[(i2 + 1) % this.size] * f2;
        out[c][k] = (s1 * w1 + s2 * w2) * 0.9;
      }
      this.w = (this.w + 1) % this.size;
    }
    return true;
  }
}
registerProcessor('hivly-pitch-shifter', HivlyPitchShift);
`;

  const PRESETS = {
    'Clean Flat': { volume: 0, bassBoost: 0, pitch: 0, speed: 1, trebleBoost: 0, eqLow: 0, eqMid: 0, eqHigh: 0, lowCut: 20, distortion: 0, reverb: 0, delay: 0, delayTime: 0.25, pan: 0 },
    'Sub Bass': { bassBoost: 12, eqLow: 4, trebleBoost: -1, pitch: 0, speed: 1, distortion: 0.12, reverb: 0.05, delay: 0 },
    'Nightcore': { pitch: 4, speed: 1.25, bassBoost: 3, trebleBoost: 3, distortion: 0, reverb: 0.08, delay: 0 },
    'Slowed + Reverb': { pitch: -3, speed: 0.85, bassBoost: 4, trebleBoost: -2, reverb: 0.48, delay: 0.16, delayTime: 0.35 },
    'Chipmunk': { pitch: 8, speed: 1.15, bassBoost: -2, trebleBoost: 2, distortion: 0, reverb: 0 },
    'Deep Voice': { pitch: -6, speed: 1, bassBoost: 6, trebleBoost: -3, distortion: 0.05, reverb: 0.06 },
    'Radio / Lo-Fi': { lowCut: 420, bassBoost: 0, eqLow: -10, eqMid: 5, eqHigh: -8, trebleBoost: -4, distortion: 0.32, reverb: 0.1, delay: 0.08, delayTime: 0.18 },
    'Vocal Clarity': { lowCut: 90, bassBoost: 1, eqLow: -2, eqMid: 3.5, eqHigh: 2.5, trebleBoost: 2, distortion: 0, reverb: 0.12, delay: 0 },
  };

  const REGION_COLORS = ['#f59e0b', '#38bdf8', '#a855f7', '#22c55e', '#f43f5e', '#14b8a6', '#eab308'];

  const db2lin = (db) => Math.pow(10, db / 20);
  const lin2db = (v) => (v > 1e-5 ? 20 * Math.log10(v) : -100);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fmtTime = (sec) => {
    const s = Math.max(0, sec || 0);
    const m = Math.floor(s / 60);
    const r = s - m * 60;
    return `${m}:${r < 10 ? '0' : ''}${r.toFixed(2)}`;
  };

  function makeImpulse(ctx, seconds = 2.2, decay = 3) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return b;
  }

  function makeDistCurve(amount) {
    const n = 512;
    const curve = new Float32Array(n);
    const k = Math.max(0, amount) * 60;
    if (k <= 0.01) {
      for (let i = 0; i < n; i++) curve[i] = (i * 2) / (n - 1) - 1;
      return curve;
    }
    const deg = Math.PI / 180;
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / (n - 1) - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  function defaultFx() {
    return {
      volume: 0,
      bassBoost: 0,
      pitch: 0,
      speed: 1,
      trebleBoost: 0,
      eqLow: 0,
      eqMid: 0,
      eqHigh: 0,
      lowCut: 20,
      distortion: 0,
      reverb: 0,
      delay: 0,
      delayTime: 0.28,
      pan: 0,
    };
  }

  function encodeWav(audioBuffer) {
    const numCh = audioBuffer.numberOfChannels;
    const sr = audioBuffer.sampleRate;
    const len = audioBuffer.length;
    const bytesPerSample = 2;
    const blockAlign = numCh * bytesPerSample;
    const dataSize = len * blockAlign;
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
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataSize, true);
    const chData = [];
    for (let c = 0; c < numCh; c++) chData.push(audioBuffer.getChannelData(c));
    let off = 44;
    for (let i = 0; i < len; i++) {
      for (let c = 0; c < numCh; c++) {
        const s = clamp(chData[c][i], -1, 1);
        view.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        off += 2;
      }
    }
    return new Blob([buf], { type: 'audio/wav' });
  }

  class MasterAudioEditor {
    constructor() {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC({ latencyHint: 'interactive' });
      this.workletOK = false;
      this.buffer = null;
      this.peaks = null;
      this.fileName = 'No audio loaded';
      this.playing = false;
      this.playStartCtxTime = 0;
      this.playOffset = 0;
      this.currentTime = 0;
      this.sourceNode = null;
      this.loopSelection = false;
      this.bypass = false;
      this.zoom = 1;

      this.globalFx = defaultFx();
      this.regions = [];
      this.selectedRegionId = null;
      this.selection = null; // { start, end }
      this.dragState = null;

      this.buildGraph();
      this.loadWorklet();
      this.bindUI();
      this.resizeCanvas();
      window.addEventListener('resize', () => this.resizeCanvas());
      requestAnimationFrame(() => this.loop());
    }

    loadWorklet() {
      if (!this.ctx.audioWorklet) return;
      const url = URL.createObjectURL(new Blob([PITCH_WORKLET_CODE], { type: 'application/javascript' }));
      this.ctx.audioWorklet
        .addModule(url)
        .then(() => {
          this.workletOK = true;
          try {
            const p = new AudioWorkletNode(this.ctx, 'hivly-pitch-shifter', { outputChannelCount: [2] });
            this.inputGain.disconnect(this.hp);
            this.inputGain.connect(p);
            p.connect(this.hp);
            this.pitchNode = p;
            this.applyFxAtTime(this.currentTime);
          } catch (e) {
            this.pitchNode = null;
          }
        })
        .catch(() => null);
    }

    buildGraph() {
      const ctx = this.ctx;
      const mkB = (type, f, q = 0.707) => {
        const b = ctx.createBiquadFilter();
        b.type = type;
        b.frequency.value = f;
        b.Q.value = q;
        return b;
      };
      this.inputGain = ctx.createGain();
      this.pitchNode = null;
      this.hp = mkB('highpass', 20);
      this.bass = mkB('peaking', 90, 0.8);
      this.eqLow = mkB('lowshelf', 120);
      this.eqMid = mkB('peaking', 1000, 1);
      this.eqHigh = mkB('highshelf', 8000);
      this.treble = mkB('highshelf', 6000);
      this.dist = ctx.createWaveShaper();
      this.dist.curve = makeDistCurve(0);
      this.dist.oversample = '2x';
      this.distAmount = 0;

      this.sum = ctx.createGain();
      this.revSend = ctx.createGain();
      this.rev = ctx.createConvolver();
      this.rev.buffer = makeImpulse(ctx);
      this.delSend = ctx.createGain();
      this.delay = ctx.createDelay(2);
      this.fb = ctx.createGain();
      this.fb.gain.value = 0.36;

      this.pan = ctx.createStereoPanner();
      this.masterGain = ctx.createGain();
      this.limiter = ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -1;
      this.limiter.knee.value = 0;
      this.limiter.ratio.value = 20;
      this.limiter.attack.value = 0.003;
      this.limiter.release.value = 0.1;

      this.splitter = ctx.createChannelSplitter(2);
      this.anL = ctx.createAnalyser();
      this.anR = ctx.createAnalyser();
      this.anL.fftSize = 512;
      this.anR.fftSize = 512;
      this.bufL = new Float32Array(512);
      this.bufR = new Float32Array(512);

      this.inputGain.connect(this.hp);
      this.hp.connect(this.bass);
      this.bass.connect(this.eqLow);
      this.eqLow.connect(this.eqMid);
      this.eqMid.connect(this.eqHigh);
      this.eqHigh.connect(this.treble);
      this.treble.connect(this.dist);

      this.dist.connect(this.sum);
      this.dist.connect(this.revSend);
      this.revSend.connect(this.rev);
      this.rev.connect(this.sum);
      this.dist.connect(this.delSend);
      this.delSend.connect(this.delay);
      this.delay.connect(this.fb);
      this.fb.connect(this.delay);
      this.delay.connect(this.sum);

      this.sum.connect(this.pan);
      this.pan.connect(this.masterGain);
      this.masterGain.connect(this.limiter);
      this.limiter.connect(ctx.destination);
      this.limiter.connect(this.splitter);
      this.splitter.connect(this.anL, 0);
      this.splitter.connect(this.anR, 1);
    }

    activeRegionAt(t) {
      for (let i = this.regions.length - 1; i >= 0; i--) {
        const r = this.regions[i];
        if (r.enabled && t >= r.start && t <= r.end) return r;
      }
      return null;
    }

    fxAtTime(t) {
      if (this.bypass) return defaultFx();
      const r = this.activeRegionAt(t);
      return r ? { ...this.globalFx, ...r } : this.globalFx;
    }

    applyFxAtTime(t) {
      const fx = this.fxAtTime(t);
      const now = this.ctx.currentTime;
      const tc = 0.02;
      this.inputGain.gain.setTargetAtTime(db2lin(fx.volume || 0), now, tc);
      this.hp.frequency.setTargetAtTime(Math.max(10, fx.lowCut || 20), now, tc);
      this.bass.gain.setTargetAtTime(fx.bassBoost || 0, now, tc);
      this.eqLow.gain.setTargetAtTime(fx.eqLow || 0, now, tc);
      this.eqMid.gain.setTargetAtTime(fx.eqMid || 0, now, tc);
      this.eqHigh.gain.setTargetAtTime(fx.eqHigh || 0, now, tc);
      this.treble.gain.setTargetAtTime(fx.trebleBoost || 0, now, tc);
      if (Math.abs(this.distAmount - (fx.distortion || 0)) > 0.005) {
        this.distAmount = fx.distortion || 0;
        this.dist.curve = makeDistCurve(this.distAmount);
      }
      this.revSend.gain.setTargetAtTime(fx.reverb || 0, now, tc);
      this.delSend.gain.setTargetAtTime(fx.delay || 0, now, tc);
      this.delay.delayTime.setTargetAtTime(Math.max(0.02, fx.delayTime || 0.25), now, tc);
      this.pan.pan.setTargetAtTime(clamp(fx.pan || 0, -1, 1), now, tc);
      if (this.pitchNode) {
        this.pitchNode.parameters.get('semitones').setTargetAtTime(fx.pitch || 0, now, tc);
      }
      if (this.sourceNode) {
        const rate = clamp(fx.speed || 1, 0.25, 4);
        this.sourceNode.playbackRate.setTargetAtTime(rate, now, tc);
      }
    }

    async loadFile(file) {
      this.setStatus(`Decoding ${file.name}…`);
      try {
        const ab = await file.arrayBuffer();
        const buf = await this.ctx.decodeAudioData(ab);
        this.setBuffer(buf, file.name);
        this.setStatus(`Loaded ${file.name} · ${fmtTime(buf.duration)} · ${buf.sampleRate} Hz · ${buf.numberOfChannels} ch`);
      } catch (e) {
        this.setStatus('Could not decode audio file. Try MP3, WAV, OGG, M4A, or FLAC.');
      }
    }

    loadDemoTrack() {
      const sr = this.ctx.sampleRate;
      const dur = 16;
      const len = sr * dur;
      const buf = this.ctx.createBuffer(2, len, sr);
      const l = buf.getChannelData(0);
      const r = buf.getChannelData(1);
      const notes = [110, 110, 130.81, 146.83, 110, 110, 164.81, 146.83];
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const beat = (t * 2) % 1;
        const bar = Math.floor(t / 2) % notes.length;
        const freq = notes[bar];
        const kick = Math.sin(2 * Math.PI * (120 * Math.exp(-beat * 18) + 42) * beat) * Math.exp(-beat * 8) * 0.55;
        const bass = Math.sin(2 * Math.PI * freq * t) * (0.28 + 0.1 * Math.sin(2 * Math.PI * 2 * t));
        const lead = Math.sin(2 * Math.PI * freq * 2 * t + Math.sin(2 * Math.PI * freq * 4 * t) * 0.3) * 0.16 * Math.exp(-((t * 4) % 1) * 4);
        const hat = ((Math.random() * 2 - 1) * Math.exp(-((t * 4) % 1) * 40)) * 0.08;
        l[i] = clamp(kick + bass + lead + hat, -0.95, 0.95);
        r[i] = clamp(kick + bass + lead * 0.85 - hat * 0.6, -0.95, 0.95);
      }
      this.setBuffer(buf, 'Demo Beat (16s)');
      this.setStatus('Loaded Demo Beat (16s) — drag on the waveform to select a range!');
    }

    setBuffer(buf, name) {
      this.stop();
      this.buffer = buf;
      this.fileName = name;
      this.currentTime = 0;
      this.selection = null;
      this.regions = [];
      this.selectedRegionId = null;
      this.computePeaks();
      this.renderRegions();
      this.syncControls();
      this.updateFileInfo();
      this.drawWaveform();
    }

    computePeaks() {
      if (!this.buffer) return;
      const samples = 2400;
      const block = Math.max(1, Math.floor(this.buffer.length / samples));
      const ch0 = this.buffer.getChannelData(0);
      const ch1 = this.buffer.numberOfChannels > 1 ? this.buffer.getChannelData(1) : ch0;
      const min = new Float32Array(samples);
      const max = new Float32Array(samples);
      for (let i = 0; i < samples; i++) {
        let lo = 1, hi = -1;
        const start = i * block;
        const end = Math.min(this.buffer.length, start + block);
        const step = Math.max(1, Math.floor((end - start) / 64));
        for (let j = start; j < end; j += step) {
          const v = (ch0[j] + ch1[j]) * 0.5;
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
        min[i] = lo === 1 ? 0 : lo;
        max[i] = hi === -1 ? 0 : hi;
      }
      this.peaks = { min, max, samples };
    }

    play(fromTime) {
      if (!this.buffer) return;
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => null);
      this.stopSource();
      const start = clamp(fromTime !== undefined ? fromTime : this.currentTime, 0, Math.max(0, this.buffer.duration - 0.01));
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffer;
      const fx = this.fxAtTime(start);
      src.playbackRate.value = clamp(fx.speed || 1, 0.25, 4);
      src.connect(this.inputGain);
      src.onended = () => {
        if (this.sourceNode === src) {
          this.playing = false;
          this.sourceNode = null;
          this.updatePlayBtn();
        }
      };
      this.playStartCtxTime = this.ctx.currentTime;
      this.playOffset = start;
      this.currentTime = start;
      src.start(0, start);
      this.sourceNode = src;
      this.playing = true;
      this.applyFxAtTime(start);
      this.updatePlayBtn();
    }

    stopSource() {
      if (this.sourceNode) {
        try {
          this.sourceNode.onended = null;
          this.sourceNode.stop();
          this.sourceNode.disconnect();
        } catch (e) {}
        this.sourceNode = null;
      }
    }

    pause() {
      this.stopSource();
      this.playing = false;
      this.updatePlayBtn();
    }

    stop() {
      this.pause();
      this.currentTime = 0;
      this.drawWaveform();
    }

    togglePlay() {
      if (this.playing) this.pause();
      else this.play(this.currentTime >= (this.buffer?.duration || 0) - 0.05 ? 0 : this.currentTime);
    }

    seek(t) {
      if (!this.buffer) return;
      const clamped = clamp(t, 0, this.buffer.duration);
      this.currentTime = clamped;
      if (this.playing) this.play(clamped);
      else this.applyFxAtTime(clamped);
      this.drawWaveform();
    }

    addRegionFromSelection(label) {
      if (!this.buffer || !this.selection || this.selection.end - this.selection.start < 0.05) {
        this.setStatus('Drag across the waveform first to select a timestamp range.');
        return;
      }
      const r = {
        id: 'reg_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
        label: (label || '').trim() || `Region ${this.regions.length + 1}`,
        start: this.selection.start,
        end: this.selection.end,
        enabled: true,
        color: REGION_COLORS[this.regions.length % REGION_COLORS.length],
        ...this.globalFx,
      };
      this.regions.push(r);
      this.selectedRegionId = r.id;
      this.renderRegions();
      this.syncControls();
      this.applyFxAtTime(this.currentTime);
      this.drawWaveform();
      this.setStatus(`Added "${r.label}" (${fmtTime(r.start)} – ${fmtTime(r.end)}). Adjust any slider to shape it.`);
    }

    getTargetFx() {
      if (this.selectedRegionId) {
        const r = this.regions.find((x) => x.id === this.selectedRegionId);
        if (r) return r;
      }
      return this.globalFx;
    }

    setFxParam(key, val) {
      const target = this.getTargetFx();
      target[key] = val;
      this.applyFxAtTime(this.currentTime);
      this.updateControlReadout(key, val);
    }

    applyPreset(name) {
      const p = PRESETS[name];
      if (!p) return;
      const target = this.getTargetFx();
      Object.assign(target, p);
      this.syncControls();
      this.applyFxAtTime(this.currentTime);
      this.setStatus(`Applied preset "${name}" to ${this.selectedRegionId ? 'selected region' : 'global track'}.`);
    }

    async exportWav() {
      if (!this.buffer) {
        this.setStatus('Load an audio file or demo beat first.');
        return;
      }
      this.setStatus('Rendering offline WAV with all FX & timestamp regions…');
      const sr = this.buffer.sampleRate;
      const dur = this.buffer.duration;
      const off = new OfflineAudioContext(2, Math.ceil(sr * dur), sr);
      const src = off.createBufferSource();
      src.buffer = this.buffer;

      const inputGain = off.createGain();
      const hp = off.createBiquadFilter(); hp.type = 'highpass';
      const bass = off.createBiquadFilter(); bass.type = 'peaking'; bass.frequency.value = 90; bass.Q.value = 0.8;
      const eqLow = off.createBiquadFilter(); eqLow.type = 'lowshelf'; eqLow.frequency.value = 120;
      const eqMid = off.createBiquadFilter(); eqMid.type = 'peaking'; eqMid.frequency.value = 1000; eqMid.Q.value = 1;
      const eqHigh = off.createBiquadFilter(); eqHigh.type = 'highshelf'; eqHigh.frequency.value = 8000;
      const treble = off.createBiquadFilter(); treble.type = 'highshelf'; treble.frequency.value = 6000;
      const dist = off.createWaveShaper(); dist.curve = makeDistCurve(this.globalFx.distortion || 0);
      const sum = off.createGain();
      const revSend = off.createGain();
      const rev = off.createConvolver(); rev.buffer = makeImpulse(off);
      const delSend = off.createGain();
      const delay = off.createDelay(2);
      const fb = off.createGain(); fb.gain.value = 0.36;
      const pan = off.createStereoPanner();
      const lim = off.createDynamicsCompressor();
      lim.threshold.value = -1; lim.ratio.value = 20;

      // Schedule automation at 0.05s slices so every timestamp region bakes cleanly
      const step = 0.05;
      for (let t = 0; t <= dur; t += step) {
        const fx = this.fxAtTime(t);
        inputGain.gain.setValueAtTime(db2lin(fx.volume || 0), t);
        hp.frequency.setValueAtTime(Math.max(10, fx.lowCut || 20), t);
        bass.gain.setValueAtTime(fx.bassBoost || 0, t);
        eqLow.gain.setValueAtTime(fx.eqLow || 0, t);
        eqMid.gain.setValueAtTime(fx.eqMid || 0, t);
        eqHigh.gain.setValueAtTime(fx.eqHigh || 0, t);
        treble.gain.setValueAtTime(fx.trebleBoost || 0, t);
        revSend.gain.setValueAtTime(fx.reverb || 0, t);
        delSend.gain.setValueAtTime(fx.delay || 0, t);
        delay.delayTime.setValueAtTime(Math.max(0.02, fx.delayTime || 0.25), t);
        pan.pan.setValueAtTime(clamp(fx.pan || 0, -1, 1), t);
      }

      src.connect(inputGain);
      inputGain.connect(hp);
      hp.connect(bass);
      bass.connect(eqLow);
      eqLow.connect(eqMid);
      eqMid.connect(eqHigh);
      eqHigh.connect(treble);
      treble.connect(dist);
      dist.connect(sum);
      dist.connect(revSend); revSend.connect(rev); rev.connect(sum);
      dist.connect(delSend); delSend.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(sum);
      sum.connect(pan);
      pan.connect(lim);
      lim.connect(off.destination);
      src.start(0);

      try {
        const rendered = await off.startRendering();
        const blob = encodeWav(rendered);
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        const base = this.fileName.replace(/\.[^.]+$/, '') || 'hivly-master';
        a.download = `${base}-master.wav`;
        a.click();
        this.setStatus(`Exported ${a.download} (${(blob.size / (1024 * 1024)).toFixed(2)} MB)`);
      } catch (e) {
        this.setStatus('Export failed: ' + e.message);
      }
    }

    loop() {
      requestAnimationFrame(() => this.loop());
      if (this.playing && this.buffer) {
        const elapsed = this.ctx.currentTime - this.playStartCtxTime;
        const rate = clamp(this.fxAtTime(this.currentTime).speed || 1, 0.25, 4);
        this.currentTime = clamp(this.playOffset + elapsed * rate, 0, this.buffer.duration);
        this.playStartCtxTime = this.ctx.currentTime;
        this.playOffset = this.currentTime;
        if (this.loopSelection && this.selection && this.currentTime >= this.selection.end) {
          this.play(this.selection.start);
        }
        this.applyFxAtTime(this.currentTime);
        this.drawWaveform();
      }
      this.updateMeters();
      const timeEl = document.getElementById('ae-time');
      if (timeEl) {
        timeEl.textContent = `${fmtTime(this.currentTime)} / ${fmtTime(this.buffer ? this.buffer.duration : 0)}`;
      }
      const activeReg = this.activeRegionAt(this.currentTime);
      const badge = document.getElementById('ae-active-badge');
      if (badge) {
        if (this.bypass) {
          badge.textContent = 'BYPASSED (DRY)';
          badge.style.background = '#7f1d1d';
        } else if (activeReg) {
          badge.textContent = `ACTIVE: ${activeReg.label}`;
          badge.style.background = activeReg.color;
        } else {
          badge.textContent = 'GLOBAL FX';
          badge.style.background = '#27272a';
        }
      }
    }

    updateMeters() {
      const mL = document.getElementById('ae-meter-l');
      const mR = document.getElementById('ae-meter-r');
      if (!mL || !mR) return;
      const calc = (an, buf) => {
        an.getFloatTimeDomainData(buf);
        let p = 0;
        for (let i = 0; i < buf.length; i++) {
          const a = Math.abs(buf[i]);
          if (a > p) p = a;
        }
        return clamp((lin2db(p) + 60) / 66, 0, 1);
      };
      mL.style.width = `${calc(this.anL, this.bufL) * 100}%`;
      mR.style.width = `${calc(this.anR, this.bufR) * 100}%`;
    }

    resizeCanvas() {
      const c = document.getElementById('ae-wave');
      if (!c) return;
      const wrap = c.parentElement;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(300, Math.floor(wrap.clientWidth * this.zoom));
      const h = wrap.clientHeight || 220;
      c.style.width = `${w}px`;
      c.style.height = `${h}px`;
      c.width = Math.floor(w * dpr);
      c.height = Math.floor(h * dpr);
      this.drawWaveform();
    }

    drawWaveform() {
      const c = document.getElementById('ae-wave');
      if (!c) return;
      const ctx = c.getContext('2d');
      const W = c.width;
      const H = c.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.clearRect(0, 0, W, H);

      // Background
      ctx.fillStyle = '#09090d';
      ctx.fillRect(0, 0, W, H);

      // Center line
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, H / 2);
      ctx.lineTo(W, H / 2);
      ctx.stroke();

      if (!this.buffer || !this.peaks) {
        ctx.fillStyle = '#71717a';
        ctx.font = `${14 * dpr}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('Drop an audio file here or click "Load Demo Beat" to see the full waveform', W / 2, H / 2 + 5 * dpr);
        return;
      }

      const dur = this.buffer.duration;

      // Saved FX regions
      for (const r of this.regions) {
        const x0 = (r.start / dur) * W;
        const x1 = (r.end / dur) * W;
        ctx.fillStyle = r.enabled ? r.color + '26' : 'rgba(113,113,122,0.12)';
        ctx.fillRect(x0, 0, x1 - x0, H);
        ctx.strokeStyle = r.id === this.selectedRegionId ? '#ffffff' : r.color;
        ctx.lineWidth = r.id === this.selectedRegionId ? 2 * dpr : 1 * dpr;
        ctx.strokeRect(x0, 1, x1 - x0, H - 2);
        ctx.fillStyle = r.color;
        ctx.font = `bold ${11 * dpr}px system-ui, sans-serif`;
        ctx.textAlign = 'left';
        ctx.fillText(`${r.label} (${fmtTime(r.start)}–${fmtTime(r.end)})`, x0 + 6 * dpr, 16 * dpr);
      }

      // Active drag selection
      if (this.selection) {
        const x0 = (this.selection.start / dur) * W;
        const x1 = (this.selection.end / dur) * W;
        ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
        ctx.fillRect(x0, 0, x1 - x0, H);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.5 * dpr;
        ctx.beginPath();
        ctx.moveTo(x0, 0); ctx.lineTo(x0, H);
        ctx.moveTo(x1, 0); ctx.lineTo(x1, H);
        ctx.stroke();
      }

      // Waveform bars
      const { min, max, samples } = this.peaks;
      const mid = H / 2;
      const amp = H * 0.42;
      for (let x = 0; x < W; x++) {
        const idx = Math.floor((x / W) * samples);
        const y0 = mid - max[idx] * amp;
        const y1 = mid - min[idx] * amp;
        const t = (x / W) * dur;
        const reg = this.activeRegionAt(t);
        ctx.fillStyle = reg ? reg.color : t <= this.currentTime ? '#fbbf24' : '#3f3f46';
        ctx.fillRect(x, y0, 1.5, Math.max(1.5, y1 - y0));
      }

      // Playhead
      const px = (this.currentTime / dur) * W;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2 * dpr;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, H);
      ctx.stroke();
    }

    bindUI() {
      const drop = document.getElementById('ae-drop');
      const fileInp = document.getElementById('ae-file');
      if (drop && fileInp) {
        fileInp.addEventListener('change', (e) => {
          if (e.target.files?.[0]) this.loadFile(e.target.files[0]);
        });
        drop.addEventListener('dragover', (e) => {
          e.preventDefault();
          drop.classList.add('ring-2', 'ring-amber-400');
        });
        drop.addEventListener('dragleave', () => drop.classList.remove('ring-2', 'ring-amber-400'));
        drop.addEventListener('drop', (e) => {
          e.preventDefault();
          drop.classList.remove('ring-2', 'ring-amber-400');
          if (e.dataTransfer.files?.[0]) this.loadFile(e.dataTransfer.files[0]);
        });
      }

      document.getElementById('ae-demo')?.addEventListener('click', () => this.loadDemoTrack());
      document.getElementById('ae-play')?.addEventListener('click', () => this.togglePlay());
      document.getElementById('ae-stop')?.addEventListener('click', () => this.stop());
      document.getElementById('ae-loop')?.addEventListener('click', (e) => {
        this.loopSelection = !this.loopSelection;
        e.currentTarget.classList.toggle('bg-amber-500', this.loopSelection);
        e.currentTarget.classList.toggle('text-black', this.loopSelection);
      });
      document.getElementById('ae-bypass')?.addEventListener('click', (e) => {
        this.bypass = !this.bypass;
        e.currentTarget.classList.toggle('bg-red-600', this.bypass);
        e.currentTarget.textContent = this.bypass ? 'FX BYPASSED (B)' : 'A/B Bypass (B)';
        this.applyFxAtTime(this.currentTime);
      });
      document.getElementById('ae-export')?.addEventListener('click', () => this.exportWav());
      document.getElementById('ae-add-region')?.addEventListener('click', () => {
        const lbl = document.getElementById('ae-reg-label');
        this.addRegionFromSelection(lbl ? lbl.value : '');
        if (lbl) lbl.value = '';
      });
      document.getElementById('ae-clear-sel')?.addEventListener('click', () => {
        this.selection = null;
        this.selectedRegionId = null;
        this.renderRegions();
        this.syncControls();
        this.drawWaveform();
      });
      document.getElementById('ae-zoom')?.addEventListener('input', (e) => {
        this.zoom = parseFloat(e.target.value) || 1;
        this.resizeCanvas();
      });

      const presetSel = document.getElementById('ae-presets');
      if (presetSel) {
        Object.keys(PRESETS).forEach((k) => {
          const opt = document.createElement('option');
          opt.value = k;
          opt.textContent = k;
          presetSel.appendChild(opt);
        });
        presetSel.addEventListener('change', (e) => {
          if (e.target.value) {
            this.applyPreset(e.target.value);
            e.target.value = '';
          }
        });
      }

      // Waveform drag-to-select + click-to-seek
      const wave = document.getElementById('ae-wave');
      if (wave) {
        const timeFromEvent = (e) => {
          const rect = wave.getBoundingClientRect();
          const x = clamp(e.clientX - rect.left, 0, rect.width);
          return (x / rect.width) * (this.buffer ? this.buffer.duration : 0);
        };
        wave.addEventListener('pointerdown', (e) => {
          if (!this.buffer) return;
          wave.setPointerCapture(e.pointerId);
          const t = timeFromEvent(e);
          this.dragState = { start: t, moved: false };
          this.seek(t);
        });
        wave.addEventListener('pointermove', (e) => {
          if (!this.dragState || !this.buffer) return;
          const t = timeFromEvent(e);
          if (Math.abs(t - this.dragState.start) > 0.04) {
            this.dragState.moved = true;
            this.selection = {
              start: Math.min(this.dragState.start, t),
              end: Math.max(this.dragState.start, t),
            };
            this.drawWaveform();
            const selEl = document.getElementById('ae-sel-readout');
            if (selEl) selEl.textContent = `${fmtTime(this.selection.start)} → ${fmtTime(this.selection.end)} (${(this.selection.end - this.selection.start).toFixed(2)}s)`;
          }
        });
        wave.addEventListener('pointerup', (e) => {
          if (!this.dragState) return;
          wave.releasePointerCapture(e.pointerId);
          this.dragState = null;
        });
      }

      // Sliders
      document.querySelectorAll('[data-fx]').forEach((el) => {
        el.addEventListener('input', (e) => {
          this.setFxParam(el.dataset.fx, parseFloat(e.target.value));
        });
      });

      // Keyboard shortcuts
      window.addEventListener('keydown', (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;
        if (e.code === 'Space') {
          e.preventDefault();
          this.togglePlay();
        } else if (e.key === 'b' || e.key === 'B') {
          document.getElementById('ae-bypass')?.click();
        } else if (e.key === 'l' || e.key === 'L') {
          document.getElementById('ae-loop')?.click();
        }
      });
    }

    syncControls() {
      const fx = this.getTargetFx();
      document.querySelectorAll('[data-fx]').forEach((el) => {
        const k = el.dataset.fx;
        if (fx[k] !== undefined) {
          el.value = fx[k];
          this.updateControlReadout(k, fx[k]);
        }
      });
      const scope = document.getElementById('ae-scope');
      if (scope) {
        const r = this.selectedRegionId ? this.regions.find((x) => x.id === this.selectedRegionId) : null;
        scope.textContent = r ? `Editing Region: ${r.label} (${fmtTime(r.start)}–${fmtTime(r.end)})` : 'Editing: Global Track';
      }
    }

    updateControlReadout(key, val) {
      const el = document.querySelector(`[data-fx-val="${key}"]`);
      if (!el) return;
      if (key === 'speed') el.textContent = `${Number(val).toFixed(2)}×`;
      else if (key === 'pitch') el.textContent = `${val > 0 ? '+' : ''}${Number(val).toFixed(1)} st`;
      else if (key === 'lowCut') el.textContent = `${Math.round(val)} Hz`;
      else if (key === 'delayTime') el.textContent = `${Number(val).toFixed(2)} s`;
      else if (key === 'pan') el.textContent = val === 0 ? 'C' : val < 0 ? `L${Math.round(-val * 100)}` : `R${Math.round(val * 100)}`;
      else if (key === 'distortion' || key === 'reverb' || key === 'delay') el.textContent = `${Math.round(val * 100)}%`;
      else el.textContent = `${val > 0 ? '+' : ''}${Number(val).toFixed(1)} dB`;
    }

    renderRegions() {
      const box = document.getElementById('ae-regions');
      if (!box) return;
      if (!this.regions.length) {
        box.innerHTML = '<div class="text-xs text-zinc-500">No timestamp regions yet. Drag on the waveform and click <b>+ Save Region</b>.</div>';
        return;
      }
      box.innerHTML = '';
      for (const r of this.regions) {
        const row = document.createElement('div');
        row.className = `flex items-center justify-between gap-2 px-3 py-2 rounded-lg border cursor-pointer text-xs ${
          r.id === this.selectedRegionId ? 'border-white bg-zinc-800' : 'border-zinc-800 bg-zinc-900/70'
        }`;
        row.innerHTML = `
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${r.color}"></span>
            <span class="font-semibold truncate">${r.label}</span>
            <span class="text-zinc-400 font-mono">${fmtTime(r.start)}–${fmtTime(r.end)}</span>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button data-act="go" class="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700">Go</button>
            <button data-act="toggle" class="px-2 py-0.5 rounded ${r.enabled ? 'bg-emerald-700' : 'bg-zinc-700'}">${r.enabled ? 'On' : 'Off'}</button>
            <button data-act="del" class="px-2 py-0.5 rounded bg-zinc-800 hover:bg-red-700">×</button>
          </div>
        `;
        row.addEventListener('click', (e) => {
          const act = e.target?.dataset?.act;
          if (act === 'go') {
            this.seek(r.start);
          } else if (act === 'toggle') {
            r.enabled = !r.enabled;
            this.renderRegions();
            this.applyFxAtTime(this.currentTime);
            this.drawWaveform();
          } else if (act === 'del') {
            this.regions = this.regions.filter((x) => x.id !== r.id);
            if (this.selectedRegionId === r.id) this.selectedRegionId = null;
            this.renderRegions();
            this.syncControls();
            this.applyFxAtTime(this.currentTime);
            this.drawWaveform();
          } else {
            this.selectedRegionId = r.id;
            this.selection = { start: r.start, end: r.end };
            this.renderRegions();
            this.syncControls();
            this.drawWaveform();
          }
        });
        box.appendChild(row);
      }
    }

    updatePlayBtn() {
      const btn = document.getElementById('ae-play');
      if (btn) btn.textContent = this.playing ? '⏸ Pause' : '▶ Play';
    }

    updateFileInfo() {
      const el = document.getElementById('ae-filename');
      if (el) el.textContent = this.fileName;
    }

    setStatus(msg) {
      const el = document.getElementById('ae-status');
      if (el) el.textContent = msg;
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.__hivlyAudioMaster = new MasterAudioEditor();
  });
})();
