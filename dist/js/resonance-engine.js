(function () {
  'use strict';
  const root = document.getElementById('resonance-studio');
  if (!root) return;
  const cfg = JSON.parse(root.getAttribute('data-config') || '{}');
  const mode = root.getAttribute('data-mode') || 'tone';

  let actx = null, master = null, analyser = null, nodes = [], playing = false, rafId = 0, sleepTimer = 0;

  const playBtn = document.getElementById('res-play-btn');
  const dlBtn = document.getElementById('res-wav-btn');
  const volInp = document.getElementById('res-vol');
  const freqInp = document.getElementById('res-freq');
  const beatInp = document.getElementById('res-beat');
  const waveSel = document.getElementById('res-wave');
  const warmInp = document.getElementById('res-warmth');
  const timerSel = document.getElementById('res-timer');
  const readout = document.getElementById('res-readout');
  const canvas = document.getElementById('res-scope');

  function noteFromFreq(f) {
    if (!f || f <= 0) return '';
    const names = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
    const midi = Math.round(12 * Math.log2(f / 440) + 69);
    const cents = Math.round(1200 * Math.log2(f / (440 * Math.pow(2, (midi - 69) / 12))));
    return `${names[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1} (${cents >= 0 ? '+' : ''}${cents}¢)`;
  }

  function buildNoiseBuffer(ctx, color, seconds = 4) {
    const len = ctx.sampleRate * seconds;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const out = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (color === 'pink' || color === 'green') {
          b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.96900 * b2 + w * 0.1538520; b3 = 0.86650 * b3 + w * 0.3104856;
          b4 = 0.55000 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.0168980;
          out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
          b6 = w * 0.115926;
        } else if (color === 'brown') {
          last = (last + 0.02 * w) / 1.02;
          out[i] = last * 3.2;
        } else if (color === 'blue') {
          out[i] = (w - last) * 0.5;
          last = w;
        } else if (color === 'grey') {
          last = (last + 0.05 * w) / 1.05;
          out[i] = w * 0.35 + last * 1.4;
        } else {
          out[i] = w * 0.55;
        }
      }
    }
    return buf;
  }

  function updateReadout() {
    const volPct = Math.round((parseFloat(volInp?.value ?? '0.35')) * 100);
    const f = parseFloat(freqInp?.value ?? cfg.freq ?? cfg.carrier ?? 432);
    const b = parseFloat(beatInp?.value ?? cfg.beat ?? 10);
    const warm = parseFloat(warmInp?.value ?? 2400);
    if (master && actx) master.gain.setTargetAtTime(parseFloat(volInp?.value ?? 0.35), actx.currentTime, 0.04);
    nodes.forEach(n => {
      if (n.role === 'mainOsc' && actx) { n.node.frequency.setTargetAtTime(f, actx.currentTime, 0.03); if (waveSel) n.node.type = waveSel.value; }
      if (n.role === 'rightOsc' && actx) n.node.frequency.setTargetAtTime(f + b, actx.currentTime, 0.03);
      if (n.role === 'lfo' && actx) n.node.frequency.setTargetAtTime(Math.max(0.5, b), actx.currentTime, 0.03);
      if (n.role === 'lp' && actx) n.node.frequency.setTargetAtTime(warm, actx.currentTime, 0.05);
    });
    if (!readout) return;
    if (mode === 'binaural' || mode === 'monaural' || mode === 'isochronic') {
      const band = b < 4 ? 'Delta (0.5–4 Hz · Sleep)' : (b < 8 ? 'Theta (4–8 Hz · Meditation)' : (b < 14 ? 'Alpha (8–14 Hz · Relaxed Focus)' : (b < 30 ? 'Beta (14–30 Hz · Active Concentration)' : 'Gamma (30+ Hz · Peak Binding)')));
      readout.textContent = `Carrier L: ${f.toFixed(1)} Hz · Carrier R: ${(f + b).toFixed(2)} Hz · Beat Δf: ${b.toFixed(2)} Hz (${band}) · Gain: ${volPct}%`;
    } else if (mode === 'noise' || mode === 'nature') {
      readout.textContent = `Profile: ${(cfg.color || cfg.preset || 'ambient').toUpperCase()} · Low-Pass Warmth: ${Math.round(warm)} Hz · Gain: ${volPct}%`;
    } else if (mode === 'breath') {
      const pat = cfg.pattern || [4, 4, 4, 4];
      readout.textContent = `Cadence: ${pat[0]}s Inhale · ${pat[1]}s Hold · ${pat[2]}s Exhale${pat[3] ? ' · ' + pat[3] + 's Hold' : ''} · Cycle: ${(pat[0]+pat[1]+pat[2]+pat[3]).toFixed(1)}s`;
    } else if (mode === 'sweep') {
      readout.textContent = `Logarithmic Chirp: 20 Hz → ${Math.round(f)} Hz · Gain: ${volPct}%`;
    } else {
      readout.textContent = `Frequency: ${f.toFixed(1)} Hz · Pitch: ${noteFromFreq(f)} · Wave: ${(waveSel?.value || 'sine').toUpperCase()} · Gain: ${volPct}%`;
    }
  }

  function stopAudio() {
    playing = false;
    cancelAnimationFrame(rafId);
    clearTimeout(sleepTimer);
    nodes.forEach(n => { try { n.node.stop?.(); n.node.disconnect?.(); } catch {} });
    nodes = [];
    if (playBtn) playBtn.textContent = mode === 'breath' ? 'Start Guided Breathing' : '▶ Start Live Sound';
  }

  function startAudio() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!actx) actx = new Ctx();
    if (actx.state === 'suspended') actx.resume();
    stopAudio();
    playing = true;
    if (playBtn) playBtn.textContent = '⏸ Pause Sound';

    master = actx.createGain();
    master.gain.value = parseFloat(volInp?.value ?? 0.35);
    analyser = actx.createAnalyser();
    analyser.fftSize = 512;
    master.connect(analyser);
    analyser.connect(actx.destination);

    const f = parseFloat(freqInp?.value ?? cfg.freq ?? cfg.carrier ?? 432);
    const b = parseFloat(beatInp?.value ?? cfg.beat ?? 10);
    const warm = parseFloat(warmInp?.value ?? 2400);

    if (mode === 'noise' || mode === 'nature') {
      const src = actx.createBufferSource();
      const baseColor = mode === 'noise' ? (cfg.color || 'pink') : (cfg.preset === 'ocean' || cfg.preset === 'storm' || cfg.preset === 'fire' ? 'brown' : 'pink');
      src.buffer = buildNoiseBuffer(actx, baseColor, 4);
      src.loop = true;
      const lp = actx.createBiquadFilter();
      lp.type = cfg.color === 'green' || cfg.preset === 'cafe' ? 'bandpass' : 'lowpass';
      lp.frequency.value = cfg.color === 'green' || cfg.preset === 'cafe' ? 520 : warm;
      src.connect(lp);
      if (cfg.preset === 'ocean' || cfg.preset === 'wind') {
        const swell = actx.createGain(); swell.gain.value = 0.55;
        const lfo = actx.createOscillator(); const lfoGain = actx.createGain();
        lfo.frequency.value = cfg.preset === 'ocean' ? 0.12 : 0.22;
        lfoGain.gain.value = 0.38;
        lfo.connect(lfoGain); lfoGain.connect(swell.gain);
        lp.connect(swell); swell.connect(master);
        lfo.start(); nodes.push({ role: 'lfoSys', node: lfo });
      } else if (cfg.preset === 'bowl' || cfg.preset === 'drone') {
        [1, 1.5, 2.0, 2.756].forEach((ratio, idx) => {
          const o = actx.createOscillator(), g = actx.createGain();
          o.type = 'sine'; o.frequency.value = (cfg.preset === 'bowl' ? 216 : 136.1) * ratio;
          g.gain.value = 0.22 / (idx + 1);
          o.connect(g); g.connect(master); o.start();
          nodes.push({ role: 'droneOsc', node: o });
        });
      } else {
        lp.connect(master);
      }
      src.start();
      nodes.push({ role: 'noise', node: src }, { role: 'lp', node: lp });
    } else if (mode === 'binaural' || mode === 'monaural') {
      const oL = actx.createOscillator(), oR = actx.createOscillator();
      oL.type = 'sine'; oR.type = 'sine';
      oL.frequency.value = f; oR.frequency.value = f + b;
      if (mode === 'binaural' && actx.createStereoPanner) {
        const pL = actx.createStereoPanner(), pR = actx.createStereoPanner();
        pL.pan.value = -1; pR.pan.value = 1;
        oL.connect(pL); pL.connect(master); oR.connect(pR); pR.connect(master);
      } else {
        oL.connect(master); oR.connect(master);
      }
      oL.start(); oR.start();
      nodes.push({ role: 'mainOsc', node: oL }, { role: 'rightOsc', node: oR });
    } else if (mode === 'isochronic') {
      const o = actx.createOscillator(), gate = actx.createGain(), lfo = actx.createOscillator(), lfoG = actx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      gate.gain.value = 0.5; lfo.type = 'square'; lfo.frequency.value = Math.max(0.5, b); lfoG.gain.value = 0.5;
      lfo.connect(lfoG); lfoG.connect(gate.gain);
      o.connect(gate); gate.connect(master);
      o.start(); lfo.start();
      nodes.push({ role: 'mainOsc', node: o }, { role: 'lfo', node: lfo });
    } else if (mode === 'sweep') {
      const o = actx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(20, actx.currentTime);
      o.frequency.exponentialRampToValueAtTime(Math.max(100, f), actx.currentTime + 10);
      o.connect(master); o.start(); o.stop(actx.currentTime + 10.2);
      o.onended = stopAudio;
      nodes.push({ role: 'sweep', node: o });
    } else {
      const o = actx.createOscillator();
      o.type = waveSel?.value || cfg.wave || 'sine';
      o.frequency.value = f;
      o.connect(master); o.start();
      nodes.push({ role: 'mainOsc', node: o });
    }

    const mins = parseInt(timerSel?.value || '0', 10);
    if (mins > 0) sleepTimer = setTimeout(stopAudio, mins * 60000);
    drawScope();
  }

  function drawScope() {
    if (!canvas || !canvas.getContext) return;
    const c = canvas.getContext('2d');
    const data = analyser ? new Uint8Array(analyser.frequencyBinCount) : new Uint8Array(128);
    const step = (ts) => {
      c.fillStyle = '#120f08';
      c.fillRect(0, 0, canvas.width, canvas.height);
      if (mode === 'breath') {
        const pat = cfg.pattern || [4, 4, 4, 4];
        const total = pat.reduce((a, b) => a + b, 0) || 16;
        const t = ((ts / 1000) % total);
        let phase = 'Inhale', scale = 0.5;
        if (t < pat[0]) { phase = 'Inhale Slowly'; scale = 0.45 + 0.45 * (t / pat[0]); }
        else if (t < pat[0] + pat[1]) { phase = 'Hold Gently'; scale = 0.9; }
        else if (t < pat[0] + pat[1] + pat[2]) { phase = 'Exhale Smoothly'; scale = 0.9 - 0.45 * ((t - pat[0] - pat[1]) / pat[2]); }
        else { phase = 'Hold Empty'; scale = 0.45; }
        const r = Math.min(canvas.width, canvas.height) * 0.36 * scale;
        c.strokeStyle = '#fbbb1f'; c.lineWidth = 4;
        c.beginPath(); c.arc(canvas.width / 2, canvas.height / 2, r, 0, Math.PI * 2); c.stroke();
        c.fillStyle = '#f9f5eb'; c.font = 'bold 18px sans-serif'; c.textAlign = 'center';
        c.fillText(phase, canvas.width / 2, canvas.height / 2 + 6);
      } else if (analyser && playing) {
        analyser.getByteTimeDomainData(data);
        c.strokeStyle = '#fbbb1f'; c.lineWidth = 2.2; c.beginPath();
        for (let i = 0; i < data.length; i++) {
          const x = (i / (data.length - 1)) * canvas.width;
          const y = (data[i] / 255) * canvas.height;
          if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.stroke();
      }
      if (playing) rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
  }

  function exportWavSample() {
    const sr = 44100, secs = 5, len = sr * secs;
    const f = parseFloat(freqInp?.value ?? cfg.freq ?? cfg.carrier ?? 432);
    const b = parseFloat(beatInp?.value ?? cfg.beat ?? 0);
    const buf = new ArrayBuffer(44 + len * 4);
    const dv = new DataView(buf);
    const wr = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    wr(0, 'RIFF'); dv.setUint32(4, 36 + len * 4, true); wr(8, 'WAVEfmt ');
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true);
    dv.setUint32(24, sr, true); dv.setUint32(28, sr * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true);
    wr(36, 'data'); dv.setUint32(40, len * 4, true);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      let sL = 0, sR = 0;
      if (mode === 'noise' || mode === 'nature') {
        const w = Math.random() * 2 - 1;
        last = (last + 0.04 * w) / 1.04;
        sL = sR = (cfg.color === 'white' ? w * 0.35 : last * 2.2);
      } else if (mode === 'binaural' || mode === 'monaural') {
        sL = Math.sin(2 * Math.PI * f * t) * 0.45;
        sR = Math.sin(2 * Math.PI * (f + b) * t) * 0.45;
      } else {
        sL = sR = Math.sin(2 * Math.PI * f * t) * 0.45;
      }
      dv.setInt16(44 + i * 4, Math.max(-1, Math.min(1, sL)) * 32767, true);
      dv.setInt16(46 + i * 4, Math.max(-1, Math.min(1, sR)) * 32767, true);
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
    a.download = `${root.getAttribute('data-slug') || 'resonance'}-5s.wav`;
    a.click();
  }

  if (playBtn) playBtn.onclick = () => (playing ? stopAudio() : startAudio());
  if (dlBtn) dlBtn.onclick = exportWavSample;
  [volInp, freqInp, beatInp, waveSel, warmInp, timerSel].forEach(el => {
    if (el) { el.addEventListener('input', updateReadout); el.addEventListener('change', updateReadout); }
  });
  updateReadout();
  drawScope();
})();
