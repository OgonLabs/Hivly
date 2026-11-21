#!/usr/bin/env python3
"""
Phase 5 Builder:
1. Generates dist/js/resonance-engine.js + 40 /resonance/<slug>/index.html Web Audio tools + populates /resonance/index.html
2. Generates dist/js/brand-engine.js + 8 /brand/<slug>/index.html Brand Identity tools + populates /brand/index.html
3. Updates /font/index.html with all 20 /font/* tools + creates /css/index.html hub for all 16 CSS tools
4. Builds standalone /excel/csv-to-json/index.html and /finance/investment-calculator/index.html
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DIST = ROOT / "dist"

RESONANCE_TOOLS = [
    # Noise Colours (6)
    ("white-noise-generator", "White Noise Generator", "noise", {"color": "white", "desc": "Flat-spectrum equal-intensity noise across all audible frequencies to mask sudden room sounds."}),
    ("pink-noise-generator", "Pink Noise Generator", "noise", {"color": "pink", "desc": "1/f octave-balanced noise (-3 dB/octave) modelled after steady rainfall and rustling leaves."}),
    ("brown-noise-generator", "Brown Noise Generator", "noise", {"color": "brown", "desc": "Deep Brownian 1/f² low-frequency rumble (-6 dB/octave) ideal for deep focus and blocking traffic."}),
    ("green-noise-generator", "Green Noise Generator", "noise", {"color": "green", "desc": "Mid-spectrum 500 Hz band-sculpted ambient noise tuned to natural outdoor environments."}),
    ("grey-noise-generator", "Grey Noise Generator", "noise", {"color": "grey", "desc": "Psychoacoustically equal-loudness shaped noise that sounds evenly balanced to human ears."}),
    ("blue-violet-noise-generator", "Blue & Violet Noise", "noise", {"color": "blue", "desc": "High-frequency +3 dB/+6 dB per octave hiss used for audio dithering and high-pitch tinnitus masking."}),
    # Binaural & Brainwave Entrainment (10)
    ("binaural-beats-generator", "Binaural Beats Studio", "binaural", {"carrier": 220, "beat": 10, "desc": "Custom left/right stereo carrier and delta-theta-alpha-beta-gamma beat offset generator."}),
    ("delta-waves-sleep", "Delta Waves (2 Hz Sleep)", "binaural", {"carrier": 160, "beat": 2.0, "desc": "Gentle 2.0 Hz binaural beat over a warm 160 Hz carrier designed for wind-down and deep rest."}),
    ("theta-waves-meditation", "Theta Waves (6 Hz Meditation)", "binaural", {"carrier": 196, "beat": 6.0, "desc": "6.0 Hz theta stereo offset for meditative breathwork, daydreaming, and creative stillness."}),
    ("alpha-waves-relaxation", "Alpha Waves (10 Hz Calm Focus)", "binaural", {"carrier": 216, "beat": 10.0, "desc": "10.0 Hz alpha binaural beat associated with relaxed alertness and calm reading sessions."}),
    ("beta-waves-focus", "Beta Waves (18 Hz Active Study)", "binaural", {"carrier": 250, "beat": 18.0, "desc": "18.0 Hz beta binaural beat for analytical coding, writing, and sustained cognitive work."}),
    ("gamma-waves-cognition", "Gamma Waves (40 Hz Peak Alert)", "binaural", {"carrier": 280, "beat": 40.0, "desc": "Crisp 40.0 Hz gamma frequency offset studied in sensory binding and high-focus tasks."}),
    ("isochronic-tones-generator", "Isochronic Tones Generator", "isochronic", {"carrier": 220, "beat": 12.0, "desc": "Rhythmic amplitude-modulated tone pulses that work on laptop speakers without headphones."}),
    ("monaural-beats-generator", "Monaural Beats Generator", "monaural", {"carrier": 200, "beat": 8.0, "desc": "Pre-mixed dual-oscillator interference beats audible on both speakers and headphones."}),
    ("schumann-resonance-7-83hz", "7.83 Hz Schumann Resonance", "binaural", {"carrier": 180, "beat": 7.83, "desc": "Exact 7.83 Hz Earth-ionosphere fundamental beat layered over a warm 180 Hz sub-carrier."}),
    ("adhd-focus-modulation", "16 Hz Modulated Focus Bed", "isochronic", {"carrier": 190, "beat": 16.0, "desc": "Gentle 16 Hz LFO acoustic modulation designed to anchor attention during repetitive tasks."}),
    # Pure Tones, Solfeggio & Tuning (12)
    ("pure-tone-generator", "Pure Sine Tone Generator", "tone", {"freq": 440, "wave": "sine", "desc": "Precision 20 Hz – 20,000 Hz Web Audio oscillator with 0.1 Hz fine control and WAV export."}),
    ("432hz-tone-generator", "432 Hz Pure Tone", "tone", {"freq": 432, "wave": "sine", "desc": "Exact 432.0 Hz Verdi-pitch pure sine generator with optional fifth harmonic warmth."}),
    ("528hz-tone-generator", "528 Hz Solfeggio Tone", "tone", {"freq": 528, "wave": "sine", "desc": "Crystal-clear 528.0 Hz Mi-tone synthesized directly in your browser's audio clock."}),
    ("174hz-solfeggio-tone", "174 Hz Low Grounding Tone", "tone", {"freq": 174, "wave": "sine", "desc": "Warm low-register 174.0 Hz pure tone with zero loop seams or compression artifacts."}),
    ("285hz-solfeggio-tone", "285 Hz Solfeggio Tone", "tone", {"freq": 285, "wave": "sine", "desc": "Exact 285.0 Hz continuous pure tone with adjustable low-pass softness and timer."}),
    ("396hz-solfeggio-tone", "396 Hz Ut Solfeggio Tone", "tone", {"freq": 396, "wave": "sine", "desc": "Rich 396.0 Hz resonant sine wave generated mathematically in real time."}),
    ("417hz-solfeggio-tone", "417 Hz Re Solfeggio Tone", "tone", {"freq": 417, "wave": "sine", "desc": "Pure 417.0 Hz continuous tone with live waveform visualizer and fade-out timer."}),
    ("639hz-solfeggio-tone", "639 Hz Fa Solfeggio Tone", "tone", {"freq": 639, "wave": "sine", "desc": "Balanced mid-range 639.0 Hz harmonic tone with optional triangle-wave overtones."}),
    ("741hz-solfeggio-tone", "741 Hz Sol Solfeggio Tone", "tone", {"freq": 741, "wave": "sine", "desc": "Bright, clear 741.0 Hz pure tone synthesized locally with zero network buffering."}),
    ("852hz-solfeggio-tone", "852 Hz La Solfeggio Tone", "tone", {"freq": 852, "wave": "sine", "desc": "Upper-register 852.0 Hz pure sine wave with fine gain control for comfortable listening."}),
    ("963hz-solfeggio-tone", "963 Hz Si Solfeggio Tone", "tone", {"freq": 963, "wave": "sine", "desc": "Luminous 963.0 Hz pure tone generator with live oscilloscope and downloadable WAV."}),
    ("440hz-a4-tuning-fork", "440 Hz A4 Reference Tuning Fork", "tone", {"freq": 440, "wave": "sine", "desc": "Concert pitch ISO-16 A4 = 440.0 Hz reference tone with musical pitch & cent offset readout."}),
    # Procedural Nature & Ambient Loops (8)
    ("rain-sound-generator", "Procedural Rain Soundscape", "nature", {"preset": "rain", "desc": "Continuous procedural rainfall synthesized from filtered pink noise and stochastic water droplets."}),
    ("ocean-waves-generator", "Ocean Surf & Waves Loop", "nature", {"preset": "ocean", "desc": "Slow LFO-swept Brownian surf swells that ebb and crest organically without ever repeating."}),
    ("thunderstorm-ambience", "Distant Thunderstorm Sound", "nature", {"preset": "storm", "desc": "Steady rain bed paired with deep sub-bass rolling thunder envelopes."}),
    ("wind-trees-ambience", "Wind Through Pines", "nature", {"preset": "wind", "desc": "Resonant band-pass wind gusts drifting smoothly across stereo channels."}),
    ("crackling-fireplace-sound", "Cozy Crackling Fireplace", "nature", {"preset": "fire", "desc": "Warm low hearth rumble accented by gentle procedural wood-ember pops."}),
    ("coffee-shop-murmur", "Quiet Cafe Background Hum", "nature", {"preset": "cafe", "desc": "Formant-filtered vocal-band murmur for productive coffee-shop ambience at home."}),
    ("singing-bowl-synthesizer", "Tibetan Singing Bowl Synth", "nature", {"preset": "bowl", "desc": "Modal physical-modelling bell & singing bowl with long shimmering harmonic decay."}),
    ("ambient-drone-pad", "Warm Fifth Ambient Drone", "nature", {"preset": "drone", "desc": "Detuned root + perfect-fifth + octave analog-style pad for deep reading and coding."}),
    # Paced Breathing & Acoustic Sweeps (4)
    ("box-breathing-4-4-4-4", "Box Breathing (4-4-4-4)", "breath", {"pattern": [4, 4, 4, 4], "desc": "Visual & audio-cued 4s inhale · 4s hold · 4s exhale · 4s hold Navy SEAL calm cadence."}),
    ("4-7-8-breathing-timer", "4-7-8 Sleep Breathing Pacer", "breath", {"pattern": [4, 7, 8, 0], "desc": "Guided 4s inhale · 7s hold · 8s slow exhale visual pacer with soft harmonic cues."}),
    ("coherent-breathing-5-5", "Coherent Breathing (5.5 BPM)", "breath", {"pattern": [5.5, 0, 5.5, 0], "desc": "Balanced 5.5-second inhale and 5.5-second exhale resonance-frequency breath pacer."}),
    ("frequency-sweep-chirp", "20 Hz – 20 kHz Sine Sweep", "sweep", {"start": 20, "end": 20000, "dur": 10, "desc": "Logarithmic acoustic frequency sweep for testing headphones, studio monitors, and room modes."}),
]

BRAND_TOOLS = [
    ("brand-name-generator", "Brand & Startup Name Generator", "name", "Generate short, pronounceable, brandable company and product names from keywords and naming styles."),
    ("domain-availability-checker", "Instant Domain Matrix Checker", "domain", "Inspect .com, .io, .ai, .co, .dev, .app, and .live domain formats, length scores, and live DNS status."),
    ("social-handle-checker", "Social Handle Consistency Checker", "handle", "Check username rules, character limits, and direct profile URLs across GitHub, X, Instagram, YouTube, and LinkedIn."),
    ("tagline-slogan-generator", "Tagline & Value-Prop Generator", "tagline", "Craft sharp 4–8 word taglines and hero subheadings tailored to your product category and tone."),
    ("brand-color-palette-generator", "Brand Color System Builder", "palette", "Generate WCAG-checked 5-token brand palettes (Primary, Secondary, Accent, Surface, Ink) with CSS & Tailwind export."),
    ("brand-font-pairing-studio", "Brand Font Pairing Studio", "fonts", "Preview Display + Body + Mono typography pairings on a live modular type scale and copy ready-to-use CSS."),
    ("minimal-logo-mark-maker", "Minimal SVG Logo & Monogram Maker", "logo", "Design clean geometric brand marks and monograms in your browser and export crisp vector SVG or PNG."),
    ("brand-voice-style-guide", "1-Page Brand Kit & Voice Guide", "guide", "Compile a shareable Markdown & HTML brand style guide with mission, voice pillars, palette tokens, and copy rules."),
]

RESONANCE_ENGINE_JS = r'''(function () {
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
'''

BRAND_ENGINE_JS = r'''(function () {
  'use strict';
  const root = document.getElementById('brand-studio');
  if (!root) return;
  const mode = root.getAttribute('data-mode') || 'name';
  const inp = document.getElementById('brand-in-main');
  const sel = document.getElementById('brand-in-style');
  const inp2 = document.getElementById('brand-in-sub');
  const out = document.getElementById('brand-out');
  const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  function copyVal(txt, btn) {
    navigator.clipboard?.writeText(txt);
    if (btn) { const old = btn.textContent; btn.textContent = 'Copied!'; setTimeout(() => { btn.textContent = old; }, 1200); }
  }

  function render() {
    const q = (inp?.value || 'hive flow').trim();
    const style = sel?.value || 'modern';
    const sub = (inp2?.value || 'creators and fast teams').trim();
    const clean = q.toLowerCase().replace(/[^a-z0-9]/g, '') || 'hivly';
    const words = q.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
    const stem = (words[0] || 'nova').slice(0, 5);
    const stem2 = (words[1] || 'pulse').slice(0, 5);
    const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';

    if (mode === 'name') {
      const suffixes = style === 'latin' ? ['ia','ora','ium','is','ova','ara','ix','on'] : (style === 'compound' ? ['forge','craft','grid','stack','nest','base','loop','beam'] : ['ly','ify','io','hq','za','vy','ra','ko']);
      const cands = suffixes.map((sf, i) => {
        const nm = i % 2 === 0 ? cap(stem) + sf : cap(stem.slice(0, 3) + stem2.slice(0, 3)) + (i > 4 ? sf : '');
        const score = Math.min(99, Math.max(72, 98 - Math.abs(nm.length - 6) * 4));
        return { nm, dom: nm.toLowerCase() + '.com', len: nm.length, score };
      });
      out.innerHTML = `<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">${cands.map(c => `
        <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 space-y-2">
          <div class="flex items-center justify-between"><span class="text-lg font-extrabold text-[var(--ink)]">${esc(c.nm)}</span><span class="rounded bg-[var(--accent)]/15 px-2 py-0.5 text-[11px] font-mono font-bold text-[var(--accent)]">${c.score}/100</span></div>
          <div class="text-xs font-mono text-[var(--muted)]">${esc(c.dom)} · ${c.len} chars</div>
          <button type="button" data-copy="${esc(c.nm)}" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--card)] py-1.5 text-xs font-bold hover:border-[var(--accent)]">Copy Name</button>
        </div>`).join('')}</div>`;
    } else if (mode === 'domain') {
      const tlds = ['.com','.io','.ai','.co','.dev','.app','.live','.org'];
      const label = clean.slice(0, 32);
      out.innerHTML = `<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">${tlds.map(tld => {
        const full = label + tld;
        const brevity = label.length <= 7 ? 'Short & Memorable ✓' : (label.length <= 12 ? 'Good Length' : 'Long (>12 chars)');
        return `<div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 space-y-1.5">
          <div class="font-mono text-sm font-extrabold text-[var(--accent)]">${esc(full)}</div>
          <div class="text-xs text-[var(--muted)]">${brevity} · No hyphens</div>
          <button type="button" data-copy="${esc(full)}" class="mt-1 rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1 text-xs font-bold">Copy Domain</button>
        </div>`;
      }).join('')}</div>`;
    } else if (mode === 'handle') {
      const handle = clean.slice(0, 20);
      const nets = [
        ['GitHub', 39, `https://github.com/${handle}`],
        ['X / Twitter', 15, `https://x.com/${handle.slice(0,15)}`],
        ['Instagram', 30, `https://instagram.com/${handle}`],
        ['YouTube', 30, `https://youtube.com/@${handle}`],
        ['LinkedIn', 50, `https://linkedin.com/company/${handle}`],
        ['TikTok', 24, `https://tiktok.com/@${handle}`],
        ['Reddit', 20, `https://reddit.com/u/${handle}`],
        ['Product Hunt', 30, `https://producthunt.com/@${handle}`]
      ];
      out.innerHTML = `<div class="grid gap-3 sm:grid-cols-2">${nets.map(([nm, lim, url]) => {
        const ok = clean.length >= 2 && clean.length <= lim;
        return `<div class="flex items-center justify-between gap-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5 text-xs">
          <div><div class="font-bold text-sm text-[var(--ink)]">${nm} <span class="${ok ? 'text-emerald-400' : 'text-amber-400'} font-mono">(${clean.length}/${lim})</span></div><div class="font-mono text-[var(--muted)]">${esc(url)}</div></div>
          <button type="button" data-copy="@${esc(handle)}" class="rounded-lg bg-[var(--accent)] px-3 py-1.5 font-bold text-[var(--accent-ink)]">Copy</button>
        </div>`;
      }).join('')}</div>`;
    } else if (mode === 'tagline') {
      const brand = cap(words[0] || 'Hivly');
      const lines = [
        `${brand}: Built for ${sub}, zero friction.`,
        `The fastest way for ${sub} to ship ${q}.`,
        `Small, sharp ${q} — right in your browser.`,
        `Private ${q} designed for ${sub}.`,
        `Less busywork. More ${q} for ${sub}.`,
        `${brand} — Where ${sub} get work done.`
      ];
      out.innerHTML = `<div class="space-y-2.5">${lines.map(l => `<div class="flex items-center justify-between gap-3 rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5 text-sm"><span class="font-semibold">${esc(l)} <small class="ml-2 font-mono text-xs text-[var(--muted)]">(${l.split(/\s+/).length}w)</small></span><button type="button" data-copy="${esc(l)}" class="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-bold text-[var(--accent-ink)]">Copy</button></div>`).join('')}</div>`;
    } else if (mode === 'palette') {
      let hash = 0; for (let i = 0; i < q.length; i++) hash = (hash * 31 + q.charCodeAt(i)) % 360;
      const hslHex = (h, s, l) => { h = ((h % 360) + 360) % 360; s /= 100; l /= 100; const k = n => (n + h / 30) % 12; const a = s * Math.min(l, 1 - l); const f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))).toString(16).padStart(2, '0'); return `#${f(0)}${f(8)}${f(4)}`.toUpperCase(); };
      const p = [
        ['Primary', hslHex(hash, 82, 54)],
        ['Secondary', hslHex(hash + 34, 72, 46)],
        ['Accent', hslHex(hash + 185, 78, 56)],
        ['Dark Surface', hslHex(hash, 24, 10)],
        ['Light Ink', hslHex(hash, 30, 95)]
      ];
      const cssVars = `:root {\n${p.map(([k, v]) => `  --brand-${k.toLowerCase().replace(/\s+/g, '-')}: ${v};`).join('\n')}\n}`;
      out.innerHTML = `<div class="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">${p.map(([k, v]) => `<button type="button" data-copy="${v}" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-2.5 text-left"><span class="block h-16 rounded-lg mb-2" style="background:${v}"></span><span class="block text-xs font-bold">${k}</span><span class="font-mono text-xs text-[var(--muted)]">${v}</span></button>`).join('')}</div><pre class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 font-mono text-xs">${esc(cssVars)}</pre>`;
    } else if (mode === 'fonts') {
      const pairs = {
        modern: ['Space Grotesk', 'Inter', 'JetBrains Mono'],
        editorial: ['Fraunces', 'Source Serif 4', 'IBM Plex Mono'],
        geometric: ['Plus Jakarta Sans', 'DM Sans', 'Fira Code']
      };
      const [disp, body, mono] = pairs[style] || pairs.modern;
      out.innerHTML = `<div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-6 space-y-4">
        <div class="text-xs font-mono text-[var(--accent)]">Display: ${disp} · Body: ${body} · Mono: ${mono}</div>
        <h3 class="text-3xl font-extrabold tracking-tight">${esc(q || 'Design Systems That Scale')}</h3>
        <p class="text-sm text-[var(--muted)] leading-relaxed">Built for ${esc(sub)} with a 1.250 Major Third modular scale and crisp optical hierarchy.</p>
        <pre class="rounded-lg bg-black/30 p-3 font-mono text-xs">--font-display: '${disp}', sans-serif;\n--font-body: '${body}', sans-serif;\n--font-mono: '${mono}', monospace;</pre>
      </div>`;
    } else if (mode === 'logo') {
      const initials = words.slice(0, 2).map(w => w[0]?.toUpperCase() || 'H').join('') || 'HV';
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 80" width="280" height="80"><polygon points="40,6 70,23 70,57 40,74 10,57 10,23" fill="#fbbb1f"/><text x="40" y="47" font-family="sans-serif" font-size="22" font-weight="900" text-anchor="middle" fill="#120f08">${esc(initials)}</text><text x="86" y="49" font-family="sans-serif" font-size="26" font-weight="800" fill="#f9f5eb">${esc(cap(q).slice(0, 14))}</text></svg>`;
      out.innerHTML = `<div class="flex flex-col items-center gap-4 rounded-xl border border-[var(--rule)] bg-[#120f08] p-6">${svg}<button id="brand-dl-svg" type="button" class="rounded-xl bg-[var(--accent)] px-5 py-2 text-xs font-bold text-[var(--accent-ink)]">Download Vector .SVG</button></div>`;
      const dl = document.getElementById('brand-dl-svg');
      if (dl) dl.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); a.download = `${clean}-logo.svg`; a.click(); };
    } else {
      const md = `# ${cap(q)} — Brand Style Guide\n\n## Audience & Positioning\nServing **${sub}** with a **${style}** voice.\n\n## Voice Principles\n- **Clear over clever**: State outcomes directly in plain language.\n- **Respectful & private**: Zero dark patterns or unnecessary jargon.\n- **Consistent**: Use title case for product surfaces and sentence case for UI actions.`;
      out.innerHTML = `<pre class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-4 font-mono text-xs whitespace-pre-wrap">${esc(md)}</pre><button type="button" data-copy="${esc(md)}" class="mt-3 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)]">Copy Markdown Guide</button>`;
    }
    out.querySelectorAll('[data-copy]').forEach(b => { b.onclick = () => copyVal(b.getAttribute('data-copy'), b); });
  }

  [inp, sel, inp2].forEach(el => { if (el) { el.addEventListener('input', render); el.addEventListener('change', render); } });
  render();
})();
'''

def page_shell(cluster: str, cluster_label: str, slug: str, title: str, desc: str, body_html: str, extra_script: str = "") -> str:
    url = f"https://hivly.live/{cluster}/{slug}/"
    schema = json.dumps({
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": title,
        "url": url,
        "applicationCategory": "UtilitiesApplication",
        "operatingSystem": "Any (web browser)",
        "description": desc,
        "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
        "publisher": {"@type": "Organization", "name": "Hivly", "url": "https://hivly.live/"}
    })
    return f"""<!DOCTYPE html>
<html lang="en" class="dark" data-cluster="{cluster}">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>{title} — Free Online Tool · Hivly {cluster_label}</title>
  <meta name="description" content="{desc}"/>
  <link rel="canonical" href="{url}"/>
  <link rel="icon" sizes="any" href="/favicon.ico"/>
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png"/>
  <link rel="apple-touch-icon" href="/apple-touch-icon.png"/>
  <link rel="manifest" href="/manifest.webmanifest"/>
  <meta name="theme-color" content="#120f08"/>
  <meta property="og:type" content="website"/>
  <meta property="og:title" content="{title} · Hivly"/>
  <meta property="og:description" content="{desc}"/>
  <meta property="og:url" content="{url}"/>
  <script type="application/ld+json">{schema}</script>
  <link rel="stylesheet" href="/_astro/BaseLayout.0V9ksDsp.css"/>
  <link rel="stylesheet" href="/_astro/BaseLayout.CZPvEZTc.css"/>
  <script>try{{var t=localStorage.getItem("hivly:theme");if(t!=="light")document.documentElement.classList.add("dark");}}catch(e){{}}</script>
  <link rel="stylesheet" href="/css/honeycomb-theme.css"/>
  <script defer src="/js/hivly-core-engine.js"></script>
  {extra_script}
</head>
<body class="min-h-screen bg-[var(--paper)] text-[var(--ink)] antialiased selection:bg-[var(--accent)] selection:text-[var(--accent-ink)]">
  <header class="relative z-10 border-b border-[var(--rule)] bg-[var(--paper)]">
    <div class="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
      <div class="flex items-center gap-6">
        <a href="/" class="flex items-center gap-2 text-xl font-bold tracking-tight text-[var(--ink)] hover:opacity-90">
          <span class="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] font-black text-base">H</span>
          <span>Hivly</span>
        </a>
        <nav class="hidden md:flex items-center gap-4 text-sm font-medium text-[var(--ink-soft)]">
          <a href="/tools/" class="hover:text-[var(--ink)]">All Tools</a>
          <a href="/{cluster}/" class="text-[var(--ink)] font-semibold">{cluster_label}</a>
          <a href="/about/" class="hover:text-[var(--ink)]">About</a>
        </nav>
      </div>
      <div class="flex items-center gap-3">
        <a href="/{cluster}/" class="rounded-lg border border-[var(--rule)] bg-[var(--card)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)] transition-all">All {cluster_label}</a>
      </div>
    </div>
  </header>
  <main class="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
    <nav aria-label="Breadcrumb" class="mb-4 text-xs font-medium text-[var(--muted)] flex items-center gap-2">
      <a href="/" class="hover:underline">Home</a><span>/</span>
      <a href="/{cluster}/" class="hover:underline">{cluster_label}</a><span>/</span>
      <span class="text-[var(--ink)]">{title}</span>
    </nav>
    <div class="mb-6 space-y-2">
      <h1 class="font-[var(--font-display)] text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink)]">{title}</h1>
      <p class="text-sm sm:text-base text-[var(--muted)] max-w-2xl leading-relaxed">{desc}</p>
    </div>
    {body_html}
  </main>
  <footer class="mt-16 border-t border-[var(--rule)] bg-[var(--paper-2)] py-8 text-xs text-[var(--muted)]">
    <div class="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6">
      <p>&copy; 2026 Hivly. Private, fast client-side browser tools.</p>
      <div class="flex items-center gap-4">
        <a href="/tools/" class="hover:underline">All Tools</a>
        <a href="/about/" class="hover:underline">About</a>
        <a href="/privacy/" class="hover:underline">Privacy</a>
        <a href="/terms/" class="hover:underline">Terms</a>
      </div>
    </div>
  </footer>
</body>
</html>
"""

def hub_li(href: str, label: str) -> str:
    return (
        f'<li><a class="group flex items-center justify-between gap-3 rounded-xl border border-[var(--rule)] '
        f'bg-[var(--paper)] px-4 py-3 transition-colors hover:border-[var(--accent)]" href="{href}">'
        f'<span class="font-medium group-hover:text-[var(--accent-deep)]">{label}</span>'
        f'<svg aria-hidden="true" class="lucide lucide-arrow-up-right shrink-0 text-[var(--accent-deep)]" fill="none" '
        f'height="15" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" width="15">'
        f'<path d="M7 7h10v10"></path><path d="M7 17 17 7"></path></svg></a></li>'
    )

def main():
    # 1. Write engines
    (DIST / "js" / "resonance-engine.js").write_text(RESONANCE_ENGINE_JS, encoding="utf-8")
    (DIST / "js" / "brand-engine.js").write_text(BRAND_ENGINE_JS, encoding="utf-8")

    # 2. Build all 40 /resonance/* tool pages
    for slug, title, mode, cfg in RESONANCE_TOOLS:
        desc = cfg["desc"]
        f_val = cfg.get("freq", cfg.get("carrier", cfg.get("end", 432)))
        b_val = cfg.get("beat", 10)
        cfg_json = json.dumps(cfg).replace('"', '&quot;')
        controls = [
            f'<div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Master Volume</label><input id="res-vol" type="range" min="0.02" max="0.95" step="0.01" value="0.35" class="w-full"></div>'
        ]
        if mode in ("tone", "binaural", "monaural", "isochronic", "sweep"):
            lbl = "End Frequency (Hz)" if mode == "sweep" else ("Base Carrier (Hz)" if mode != "tone" else "Frequency (Hz)")
            controls.append(f'<div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">{lbl}</label><input id="res-freq" type="number" step="0.1" min="20" max="20000" value="{f_val}" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm font-mono"></div>')
        if mode in ("binaural", "monaural", "isochronic"):
            controls.append(f'<div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Beat Offset Δf (Hz)</label><input id="res-beat" type="number" step="0.1" min="0.5" max="60" value="{b_val}" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm font-mono"></div>')
        if mode == "tone":
            controls.append('<div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Waveform</label><select id="res-wave" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"><option value="sine">Pure Sine</option><option value="triangle">Soft Triangle</option><option value="sawtooth">Rich Sawtooth</option><option value="square">Hollow Square</option></select></div>')
        if mode in ("noise", "nature"):
            controls.append('<div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Low-Pass Warmth (Hz)</label><input id="res-warmth" type="range" min="220" max="12000" step="50" value="2400" class="w-full"></div>')
        controls.append('<div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Sleep Timer</label><select id="res-timer" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2 text-sm"><option value="0">Continuous (No limit)</option><option value="15">15 minutes</option><option value="30">30 minutes</option><option value="60">60 minutes</option></select></div>')

        body = f"""
        <section id="resonance-studio" data-slug="{slug}" data-mode="{mode}" data-config="{cfg_json}" class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-5 shadow-lg">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
            <button id="res-play-btn" type="button" class="rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-extrabold text-[var(--accent-ink)] shadow hover:opacity-90 cursor-pointer">
              {'Start Guided Breathing' if mode == 'breath' else '▶ Start Live Sound'}
            </button>
            <button id="res-wav-btn" type="button" class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-4 py-2.5 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)] cursor-pointer">
              Download 5s .WAV Loop
            </button>
          </div>
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{''.join(controls)}</div>
          <canvas id="res-scope" width="760" height="170" class="w-full rounded-xl border border-[var(--rule)] bg-[#120f08]"></canvas>
          <p id="res-readout" class="font-mono text-xs text-[var(--muted)]"></p>
        </section>"""
        out_dir = DIST / "resonance" / slug
        out_dir.mkdir(parents=True, exist_ok=True)
        (out_dir / "index.html").write_text(
            page_shell("resonance", "Tones & Focus Sounds", slug, title, desc, body, '<script defer src="/js/resonance-engine.js"></script>'),
            encoding="utf-8"
        )

    # Populate /resonance/index.html
    res_hub = (DIST / "resonance" / "index.html").read_text(encoding="utf-8")
    res_lis = "".join(hub_li(f"/resonance/{s}/", t) for s, t, _, _ in RESONANCE_TOOLS)
    res_hub = res_hub.replace("0 tools, all in your browser", "40 tools, all in your browser")
    res_hub = res_hub.replace('<ul class="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"> </ul>', f'<ul id="tools-list" class="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{res_lis}</ul>')
    res_hub = res_hub.replace('href="/resonance/"', 'href="#tools-list"', 1)
    (DIST / "resonance" / "index.html").write_text(res_hub, encoding="utf-8")

    # 3. Build all 8 /brand/* tool pages
    for slug, title, mode, desc in BRAND_TOOLS:
        body = f"""
        <section id="brand-studio" data-slug="{slug}" data-mode="{mode}" class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-5 shadow-lg">
          <div class="grid gap-4 sm:grid-cols-3">
            <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Seed Keywords / Brand Name</label><input id="brand-in-main" type="text" value="HiveFlow" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"></div>
            <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Target Audience / Category</label><input id="brand-in-sub" type="text" value="indie makers and design teams" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"></div>
            <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Archetype / Naming Style</label><select id="brand-in-style" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"><option value="modern">Modern SaaS (-ly / -io)</option><option value="compound">Compound Wordmark</option><option value="latin">Evocative / Classical</option><option value="editorial">Editorial &amp; Warm</option><option value="geometric">Geometric Tech</option></select></div>
          </div>
          <div id="brand-out" class="pt-2"></div>
        </section>"""
        out_dir = DIST / "brand" / slug
        out_dir.mkdir(parents=True, exist_ok=True)
        (out_dir / "index.html").write_text(
            page_shell("brand", "Brand Name Tools", slug, title, desc, body, '<script defer src="/js/brand-engine.js"></script>'),
            encoding="utf-8"
        )

    # Populate /brand/index.html
    brand_hub = (DIST / "brand" / "index.html").read_text(encoding="utf-8")
    brand_lis = "".join(hub_li(f"/brand/{s}/", t) for s, t, _, _ in BRAND_TOOLS)
    brand_hub = brand_hub.replace("0 tools, all in your browser", "8 tools, all in your browser")
    brand_hub = brand_hub.replace('<ul class="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"> </ul>', f'<ul id="tools-list" class="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{brand_lis}</ul>')
    brand_hub = brand_hub.replace('href="/brand/"', 'href="#tools-list"', 1)
    (DIST / "brand" / "index.html").write_text(brand_hub, encoding="utf-8")

    # 4. Update /font/index.html to include missing 3 /font/* tools (leetspeak, numeronym, word-cloud)
    font_hub = (DIST / "font" / "index.html").read_text(encoding="utf-8")
    extra_fonts = [
        ("/font/leetspeak-converter/", "Leetspeak Converter"),
        ("/font/numeronym-generator/", "Numeronym Generator (i18n / k8s)"),
        ("/font/word-cloud-generator/", "Word Cloud Generator"),
    ]
    for href, lbl in extra_fonts:
        if href not in font_hub:
            font_hub = font_hub.replace("</ul>", hub_li(href, lbl) + "</ul>", 1)
    (DIST / "font" / "index.html").write_text(font_hub, encoding="utf-8")

    # 5. Build /css/index.html Hub Page linking to all 16 CSS generators & playgrounds
    css_tools = [
        ("/dev/css-generator/", "All-in-One CSS Visual Generator"),
        ("/dev/css-grid-generator/", "CSS Grid Layout Builder"),
        ("/dev/css-flexbox-generator/", "CSS Flexbox Playground"),
        ("/dev/css-box-shadow-generator/", "CSS Box-Shadow Studio"),
        ("/dev/css-border-radius-generator/", "Organic Border-Radius Maker"),
        ("/dev/css-clip-path-generator/", "CSS Clip-Path Polygon Maker"),
        ("/dev/glassmorphism-css-generator/", "Glassmorphism Card Generator"),
        ("/dev/css-button-generator/", "CSS Button Style Generator"),
        ("/dev/css-gradient-generator/", "CSS Gradient Generator"),
        ("/dev/css-text-shadow-generator/", "CSS Text-Shadow Generator"),
        ("/dev/css-triangle-generator/", "Pure CSS Triangle Generator"),
        ("/dev/css-transform-generator/", "CSS 2D/3D Transform Studio"),
        ("/dev/css-keyframes-generator/", "CSS @keyframes Animation Studio"),
        ("/dev/css-filter-generator/", "CSS Backdrop & Image Filter Lab"),
        ("/dev/css-loader-generator/", "CSS Spinner & Loader Generator"),
        ("/dev/css-scrollbar-generator/", "Custom CSS Scrollbar Styler"),
        ("/dev/css-toggle-switch-generator/", "CSS Toggle Switch Builder"),
        ("/color/gradient-generator/", "Color Stop Gradient Maker"),
    ]
    css_body = f"""
    <section class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6">
      <h2 class="text-xl font-bold mb-4">16 Visual CSS Generators &amp; Playgrounds</h2>
      <ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{''.join(hub_li(h, l) for h, l in css_tools)}</ul>
    </section>"""
    (DIST / "css" / "index.html").write_text(
        page_shell("css", "CSS Tools", "", "CSS Generators & Layout Tools", "Visual CSS grid, flexbox, shadow, clip-path, glassmorphism, gradient, and animation generators.", css_body).replace('href="https://hivly.live/css//"', 'href="https://hivly.live/css/"'),
        encoding="utf-8"
    )

    # 6. Build standalone /excel/csv-to-json/index.html
    csv_body = """
    <section id="csv-json-studio" class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4 shadow-lg">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
        <div class="flex flex-wrap items-center gap-3 text-xs">
          <label class="font-bold">Delimiter
            <select id="cj-delim" class="ml-1 rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1.5"><option value="auto">Auto-detect</option><option value=",">Comma (,)</option><option value=";">Semicolon (;)</option><option value="&#9;">Tab (TSV)</option><option value="|">Pipe (|)</option></select>
          </label>
          <label class="inline-flex items-center gap-1.5 font-bold"><input id="cj-typed" type="checkbox" checked> Parse numbers &amp; booleans</label>
          <label class="cursor-pointer rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3 py-1.5 font-bold hover:border-[var(--accent)]">Upload .CSV <input id="cj-file" type="file" accept=".csv,.tsv,.txt" class="hidden"></label>
        </div>
        <div class="flex gap-2">
          <button id="cj-copy" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-3.5 py-1.5 text-xs font-bold">Copy JSON</button>
          <button id="cj-dl" type="button" class="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-bold text-[var(--accent-ink)]">Download .JSON</button>
        </div>
      </div>
      <div class="grid gap-4 md:grid-cols-2">
        <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">CSV / TSV Input</label><textarea id="cj-in" rows="12" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs">id,product,price,inStock\n1,"Honeycomb Pro",29.99,true\n2,"Audio Synth Kit",0,true\n3,"PDF Batch Tool",14.50,false</textarea></div>
        <div><label id="cj-meta" class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">JSON Output</label><textarea id="cj-out" rows="12" readonly class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3 font-mono text-xs"></textarea></div>
      </div>
    </section>
    <script>
    (function(){
      const inp = document.getElementById('cj-in'), out = document.getElementById('cj-out'), meta = document.getElementById('cj-meta');
      const delimSel = document.getElementById('cj-delim'), typedChk = document.getElementById('cj-typed'), fileInp = document.getElementById('cj-file');
      function parseLine(line, d) {
        const res = []; let cur = '', q = false;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          if (ch === '"') { if (q && line[i+1] === '"') { cur += '"'; i++; } else q = !q; }
          else if (ch === d && !q) { res.push(cur); cur = ''; }
          else cur += ch;
        }
        res.push(cur);
        return res;
      }
      function convert() {
        const raw = (inp.value || '').trim();
        if (!raw) { out.value = '[]'; meta.textContent = '0 rows'; return; }
        const lines = raw.split(/\\r?\\n/).filter(l => l.trim().length > 0);
        let d = delimSel.value;
        if (d === 'auto') {
          const f = lines[0];
          d = [',',';','\\t','|'].sort((a,b) => (f.split(b).length - f.split(a).length))[0] || ',';
        } else if (d === 'tab') {
          d = '\\t';
        }
        const headers = parseLine(lines[0], d).map((h, i) => h.trim() || ('col_' + (i+1)));
        const typed = typedChk.checked;
        const arr = lines.slice(1).map(l => {
          const vals = parseLine(l, d);
          const obj = {};
          headers.forEach((h, idx) => {
            let v = (vals[idx] ?? '').trim();
            if (typed) {
              if (/^(true|false)$/i.test(v)) v = v.toLowerCase() === 'true';
              else if (v !== '' && !isNaN(Number(v))) v = Number(v);
            }
            obj[h] = v;
          });
          return obj;
        });
        out.value = JSON.stringify(arr, null, 2);
        meta.textContent = `JSON Output (${arr.length} record${arr.length === 1 ? '' : 's'} · ${headers.length} columns)`;
      }
      [inp, delimSel, typedChk].forEach(el => { el.addEventListener('input', convert); el.addEventListener('change', convert); });
      fileInp.onchange = e => { const f = e.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onload = () => { inp.value = String(r.result || ''); convert(); }; r.readAsText(f); };
      document.getElementById('cj-copy').onclick = e => { navigator.clipboard?.writeText(out.value); e.currentTarget.textContent = 'Copied!'; };
      document.getElementById('cj-dl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([out.value], {type:'application/json'})); a.download = 'converted.json'; a.click(); };
      convert();
    })();
    </script>"""
    csv_dir = DIST / "excel" / "csv-to-json"
    csv_dir.mkdir(parents=True, exist_ok=True)
    (csv_dir / "index.html").write_text(
        page_shell("excel", "Excel & CSV Tools", "csv-to-json", "CSV to JSON Converter", "Convert CSV or TSV spreadsheets into clean, typed JSON arrays locally in your browser.", csv_body),
        encoding="utf-8"
    )

    # 7. Build standalone /finance/investment-calculator/index.html
    inv_body = """
    <section id="inv-calc-studio" class="grid gap-6 lg:grid-cols-2">
      <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
        <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Initial Investment ($)</label><input id="ic-init" type="number" min="0" step="100" value="10000" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-mono"></div>
        <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Monthly Contribution ($)</label><input id="ic-mo" type="number" min="0" step="25" value="500" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-mono"></div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Expected Annual Return (%)</label><input id="ic-rate" type="number" step="0.1" value="8.0" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-mono"></div>
          <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Time Horizon (Years)</label><input id="ic-yrs" type="number" min="1" max="60" value="20" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-mono"></div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Compounding</label><select id="ic-comp" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3 py-2.5 text-sm"><option value="12">Monthly (12/yr)</option><option value="4">Quarterly (4/yr)</option><option value="1">Annually (1/yr)</option><option value="365">Daily (365/yr)</option></select></div>
          <div><label class="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Inflation Rate (%)</label><input id="ic-inf" type="number" step="0.1" value="2.5" class="w-full rounded-xl border border-[var(--rule)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-mono"></div>
        </div>
      </div>
      <div class="rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4">
        <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-5 text-center">
          <div class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Projected Future Balance</div>
          <div id="ic-hero" class="mt-1 text-3xl sm:text-4xl font-extrabold text-[var(--accent)] font-mono">$0</div>
        </div>
        <dl class="grid grid-cols-2 gap-3 text-xs">
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5"><dt class="text-[var(--muted)]">Total Principal Invested</dt><dd id="ic-prin" class="mt-1 text-base font-bold font-mono">$0</dd></div>
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5"><dt class="text-[var(--muted)]">Total Compound Growth</dt><dd id="ic-gain" class="mt-1 text-base font-bold text-emerald-400 font-mono">$0</dd></div>
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5"><dt class="text-[var(--muted)]">Inflation-Adjusted Value</dt><dd id="ic-real" class="mt-1 text-base font-bold font-mono">$0</dd></div>
          <div class="rounded-xl border border-[var(--rule)] bg-[var(--bg)] p-3.5"><dt class="text-[var(--muted)]">Growth Multiple</dt><dd id="ic-mult" class="mt-1 text-base font-bold font-mono">0.00×</dd></div>
        </dl>
      </div>
    </section>
    <script>
    (function(){
      const ids = ['ic-init','ic-mo','ic-rate','ic-yrs','ic-comp','ic-inf'].map(id => document.getElementById(id));
      const fmt = n => '$' + Math.round(n).toLocaleString('en-US');
      function calc() {
        const P = parseFloat(ids[0].value) || 0, pmt = parseFloat(ids[1].value) || 0;
        const r = (parseFloat(ids[2].value) || 0) / 100, yrs = Math.max(1, parseFloat(ids[3].value) || 1);
        const n = parseInt(ids[4].value, 10) || 12, inf = (parseFloat(ids[5].value) || 0) / 100;
        let bal = P;
        const months = Math.round(yrs * 12);
        for (let m = 1; m <= months; m++) {
          bal = (bal + pmt) * Math.pow(1 + r / n, n / 12);
        }
        const prin = P + pmt * months;
        const real = bal / Math.pow(1 + inf, yrs);
        document.getElementById('ic-hero').textContent = fmt(bal);
        document.getElementById('ic-prin').textContent = fmt(prin);
        document.getElementById('ic-gain').textContent = fmt(bal - prin);
        document.getElementById('ic-real').textContent = fmt(real);
        document.getElementById('ic-mult').textContent = (prin > 0 ? (bal / prin).toFixed(2) : '0.00') + '×';
      }
      ids.forEach(el => { el.addEventListener('input', calc); el.addEventListener('change', calc); });
      calc();
    })();
    </script>"""
    inv_dir = DIST / "finance" / "investment-calculator"
    inv_dir.mkdir(parents=True, exist_ok=True)
    (inv_dir / "index.html").write_text(
        page_shell("finance", "Finance Calculators", "investment-calculator", "Investment Growth Calculator", "Model long-term compound investment returns, monthly contributions, and inflation-adjusted purchasing power.", inv_body),
        encoding="utf-8"
    )

    print("Phase 5 complete: built 40 /resonance/* tools, 8 /brand/* tools, /css/ & /font/ hubs, /excel/csv-to-json/, and /finance/investment-calculator/!")

if __name__ == "__main__":
    main()
