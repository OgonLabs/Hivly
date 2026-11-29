const d = window.__AGM_STRINGS__ || {
  play: 'Play preview',
  stop: 'Stop',
  record: 'Record video',
  recording: 'Recording',
  needAudio: 'Please upload an audio file first.',
  unsupportedTitle: 'Recording not supported in this browser.',
  recordDone: 'Video ready to download!',
  elapsedOf: 'of',
  decoding: 'Decoding audio...',
  tooLong: 'Audio exceeds 120s limit.',
  audioNone: 'No audio selected',
  durationLabel: 'Duration:',
  ready: 'Audio ready!',
  decodeError: 'Could not decode audio file.',
  imageError: 'Could not load image.',
  resetConfirm: 'Reset all audiogram settings and positions?',
  resetDone: 'Reset complete.'
};
const n = (id) => document.getElementById(id);
const STORAGE_KEY = 'hivly-audiogram-v1';
const ASPECTS = { square: { w: 1080, h: 1080 }, portrait: { w: 1080, h: 1350 }, wide: { w: 1280, h: 720 } };
const COLORS = { accent: '#f59e0b', white: '#ffffff', ink: '#0f172a', mint: '#34d399', rose: '#fb7185', gold: '#fbbf24', sky: '#38bdf8', violet: '#a78bfa' };
const MAX_SEC = 120;

const TEMPLATES = [
  { id: 'podcast-dark', name: 'Podcast Dark', bg: '#0f172a', bg2: '#1e293b', accent: '#f59e0b', text: '#ffffff', style: 'bars', font: 'system-ui, sans-serif', card: 'none', badge: 'PODCAST EPISODE' },
  { id: 'neon-pulse', name: 'Neon Pulse', bg: '#09090b', bg2: '#3b0764', accent: '#22d3ee', text: '#f8fafc', style: 'mirror', font: 'system-ui, sans-serif', card: 'glow', badge: 'LIVE AUDIO' },
  { id: 'minimal-paper', name: 'Minimal Paper', bg: '#faf7f2', bg2: '#ede6d8', accent: '#b45309', text: '#1c1917', style: 'bars', font: 'Georgia, serif', card: 'border', badge: 'EDITORIAL' },
  { id: 'sunset-grad', name: 'Sunset Glow', bg: '#7c2d12', bg2: '#be185d', accent: '#fde047', text: '#ffffff', style: 'mirror', font: 'system-ui, sans-serif', card: 'none', badge: 'NEW CLIP' },
  { id: 'retro-cassette', name: 'Retro Tape', bg: '#1c1917', bg2: '#292524', accent: '#fb923c', text: '#fef3c7', style: 'bars', font: 'ui-monospace, monospace', card: 'tape', badge: 'SIDE A · 01' },
  { id: 'glass-card', name: 'Glass Card', bg: '#0f172a', bg2: '#1d4ed8', accent: '#60a5fa', text: '#ffffff', style: 'line', font: 'system-ui, sans-serif', card: 'glass', badge: 'AUDIO NOTE' },
  { id: 'honeycomb-gold', name: 'Honeycomb Gold', bg: '#120f08', bg2: '#29200e', accent: '#fbbb1f', text: '#fffbeb', style: 'mirror', font: '"Bricolage Grotesque", system-ui, sans-serif', card: 'border', badge: 'HIVLY STUDIO' },
  { id: 'lofi-vinyl', name: 'Lo-Fi Vinyl', bg: '#18181b', bg2: '#312e81', accent: '#c084fc', text: '#f5f3ff', style: 'circle', font: 'Georgia, serif', card: 'vinyl', badge: 'LO-FI SESSION' },
  { id: 'newsroom', name: 'Newsroom Bar', bg: '#0c1222', bg2: '#1e3a8a', accent: '#ef4444', text: '#ffffff', style: 'bars', font: 'system-ui, sans-serif', card: 'lower', badge: 'BREAKING CLIP' },
  { id: 'mint-fresh', name: 'Mint Studio', bg: '#064e3b', bg2: '#0f766e', accent: '#34d399', text: '#ecfdf5', style: 'dots', font: 'system-ui, sans-serif', card: 'glass', badge: 'VOICE MEMO' },
  { id: 'rose-pop', name: 'Coral Pop', bg: '#4c0519', bg2: '#9f1239', accent: '#fb7185', text: '#fff1f2', style: 'mirror', font: 'system-ui, sans-serif', card: 'none', badge: 'HIGHLIGHT' },
  { id: 'cyber-grid', name: 'Cyber Grid', bg: '#020617', bg2: '#0f172a', accent: '#38bdf8', text: '#e0f2fe', style: 'bars', font: 'ui-monospace, monospace', card: 'grid', badge: 'SYNTH // 01' },
  { id: 'obsidian-pro', name: 'Obsidian Pro', bg: '#0a0a0a', bg2: '#171717', accent: '#ffffff', text: '#fafafa', style: 'line', font: 'system-ui, sans-serif', card: 'border', badge: 'MONOGRAPH' },
  { id: 'forest-calm', name: 'Forest Calm', bg: '#14261c', bg2: '#1f3a2c', accent: '#a3e635', text: '#f7fee7', style: 'dots', font: 'Georgia, serif', card: 'none', badge: 'FIELD NOTE' },
  { id: 'ocean-deep', name: 'Deep Ocean', bg: '#082f49', bg2: '#0369a1', accent: '#7dd3fc', text: '#f0f9ff', style: 'mirror', font: 'system-ui, sans-serif', card: 'glass', badge: 'DEEP DIVE' },
  { id: 'amber-bold', name: 'Amber Bold', bg: '#f59e0b', bg2: '#d97706', accent: '#111827', text: '#111827', style: 'bars', font: '"Bricolage Grotesque", system-ui, sans-serif', card: 'none', badge: 'FEATURED' },
  { id: 'lavender-soft', name: 'Soft Lavender', bg: '#2e1065', bg2: '#5b21b6', accent: '#e9d5ff', text: '#faf5ff', style: 'circle', font: 'system-ui, sans-serif', card: 'glow', badge: 'CHILL MIX' },
  { id: 'studio-clean', name: 'Clean Slate', bg: '#f1f5f9', bg2: '#cbd5e1', accent: '#0f172a', text: '#0f172a', style: 'bars', font: 'system-ui, sans-serif', card: 'border', badge: 'PODCAST' }
];

const DEFAULT_POS = {
  badge: { x: 0.08, y: 0.11 },
  title: { x: 0.08, y: 0.24 },
  caption: { x: 0.08, y: 0.42 },
  wave: { x: 0.50, y: 0.76 },
  progress: { x: 0.08, y: 0.91 }
};

const state = {
  title: '',
  caption: '',
  badge: 'PODCAST EPISODE',
  aspect: 'square',
  style: 'bars',
  color: 'accent',
  bg: '#0f172a',
  bg2: '#1e293b',
  textColor: '#ffffff',
  customAccent: '',
  font: 'system-ui, sans-serif',
  titleScale: 1,
  waveScale: 1,
  templateId: 'podcast-dark',
  card: 'none',
  pos: JSON.parse(JSON.stringify(DEFAULT_POS))
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const e = JSON.parse(raw);
    if (!e || typeof e !== 'object') return;
    if (typeof e.title === 'string') state.title = e.title;
    if (typeof e.caption === 'string') state.caption = e.caption;
    if (typeof e.badge === 'string') state.badge = e.badge;
    if (ASPECTS[e.aspect]) state.aspect = e.aspect;
    if (['bars', 'line', 'mirror', 'circle', 'dots'].includes(e.style)) state.style = e.style;
    if (COLORS[e.color]) state.color = e.color;
    if (typeof e.bg === 'string') state.bg = e.bg;
    if (typeof e.bg2 === 'string') state.bg2 = e.bg2;
    if (typeof e.textColor === 'string') state.textColor = e.textColor;
    if (typeof e.customAccent === 'string') state.customAccent = e.customAccent;
    if (typeof e.font === 'string') state.font = e.font;
    if (typeof e.titleScale === 'number') state.titleScale = e.titleScale;
    if (typeof e.waveScale === 'number') state.waveScale = e.waveScale;
    if (typeof e.templateId === 'string') state.templateId = e.templateId;
    if (typeof e.card === 'string') state.card = e.card;
    if (e.pos && typeof e.pos === 'object') {
      for (const k of Object.keys(DEFAULT_POS)) {
        if (e.pos[k] && typeof e.pos[k].x === 'number' && typeof e.pos[k].y === 'number') {
          state.pos[k] = { x: e.pos[k].x, y: e.pos[k].y };
        }
      }
    }
  } catch {}
}

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}

let audioBuffer = null, bgImg = null, duration = 0, videoUrl = '', isPlaying = false, rafId = 0;
let audioCtx = null, sourceNode = null, analyserNode = null, startTime = 0, isRecording = false, playProgress = 0;
let activeDragKey = null, hoverKey = null, dragOffset = { x: 0, y: 0 };
let hitBoxes = {};

const canvas = n('am-canvas');
const ctx = canvas.getContext('2d');
const AudioCtx = window.AudioContext || window.webkitAudioContext;

function canRecord() {
  return !!(AudioCtx && typeof HTMLCanvasElement.prototype.captureStream === 'function' && typeof window.MediaRecorder === 'function');
}
function pickMime() {
  const list = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  for (const m of list) try { if (window.MediaRecorder.isTypeSupported(m)) return m; } catch {}
  return '';
}
function setStatus(msg, sticky) {
  const el = n('am-status');
  if (!el) return;
  el.textContent = msg;
  if (!sticky) setTimeout(() => { if (el.textContent === msg) el.textContent = ''; }, 2400);
}
function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return m + ':' + String(s).padStart(2, '0');
}
function getDims() { return ASPECTS[state.aspect] || ASPECTS.square; }
function syncCanvasSize() {
  const dim = getDims();
  if (canvas.width !== dim.w || canvas.height !== dim.h) {
    canvas.width = dim.w;
    canvas.height = dim.h;
  }
}
function getAccent() {
  return state.customAccent || COLORS[state.color] || COLORS.accent;
}

function wrapLines(text, maxW, px, weight) {
  ctx.font = `${weight} ${px}px ${state.font || 'system-ui, sans-serif'}`;
  const words = text.split(/\s+/), lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
    else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawBackground() {
  const W = canvas.width, H = canvas.height;
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, state.bg || '#0f172a');
  g.addColorStop(1, state.bg2 || state.bg || '#1e293b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  if (bgImg) {
    const iw = bgImg.naturalWidth, ih = bgImg.naturalHeight;
    const sc = Math.max(W / iw, H / ih);
    const dw = iw * sc, dh = ih * sc;
    ctx.drawImage(bgImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
    const ov = ctx.createLinearGradient(0, 0, 0, H);
    ov.addColorStop(0, 'rgba(0,0,0,0.2)');
    ov.addColorStop(0.55, 'rgba(0,0,0,0.42)');
    ov.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = ov;
    ctx.fillRect(0, 0, W, H);
  }

  const acc = getAccent();
  if (state.card === 'grid') {
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    const step = Math.round(W / 16);
    for (let x = step; x < W; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = step; y < H; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  } else if (state.card === 'glow') {
    const rg = ctx.createRadialGradient(W * 0.5, H * 0.45, W * 0.05, W * 0.5, H * 0.45, W * 0.55);
    rg.addColorStop(0, acc + '33');
    rg.addColorStop(1, 'transparent');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
  } else if (state.card === 'border') {
    ctx.strokeStyle = acc + '88';
    ctx.lineWidth = Math.max(3, Math.round(W * 0.005));
    const pad = Math.round(W * 0.035);
    ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
  } else if (state.card === 'glass') {
    const pad = Math.round(W * 0.045);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, Math.round(W * 0.03));
    ctx.fill();
    ctx.stroke();
  } else if (state.card === 'tape') {
    const pad = Math.round(W * 0.05);
    ctx.strokeStyle = acc;
    ctx.lineWidth = 4;
    ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(pad, pad, W - pad * 2, Math.round(H * 0.09));
  } else if (state.card === 'vinyl') {
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 2;
    for (let r = 0.16; r <= 0.44; r += 0.05) {
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 0.5, W * r, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (state.card === 'lower') {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, H * 0.62, W, H * 0.38);
    ctx.fillStyle = acc;
    ctx.fillRect(0, H * 0.62, W, Math.max(4, Math.round(H * 0.006)));
  }
}

function drawElements(samples) {
  const W = canvas.width, H = canvas.height;
  const acc = getAccent();
  const txtCol = state.textColor || '#ffffff';
  hitBoxes = {};

  // 1. Badge
  if (state.badge) {
    const bx = state.pos.badge.x * W;
    const by = state.pos.badge.y * H;
    const bFont = Math.round(W * 0.022);
    ctx.font = `700 ${bFont}px ${state.font}`;
    const bw = ctx.measureText(state.badge).width + bFont * 1.4;
    const bh = bFont * 1.9;
    ctx.fillStyle = acc + '29';
    ctx.strokeStyle = acc;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by - bh / 2, bw, bh, bh / 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = acc;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(state.badge, bx + bFont * 0.7, by);
    hitBoxes.badge = { x: bx, y: by - bh / 2, w: bw, h: bh };
  }

  // 2. Title
  const titleText = state.title || 'Drag any element on this canvas';
  const tPx = Math.round(W * 0.062 * (state.titleScale || 1));
  const tx = state.pos.title.x * W;
  const ty = state.pos.title.y * H;
  const maxTextW = W * 0.84;
  ctx.save();
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = Math.round(W * 0.01);
  ctx.fillStyle = txtCol;
  ctx.font = `800 ${tPx}px ${state.font}`;
  const tLines = wrapLines(titleText, maxTextW, tPx, '800').slice(0, 3);
  let maxLineW = 0;
  tLines.forEach((ln, idx) => {
    ctx.fillText(ln, tx, ty + idx * Math.round(tPx * 1.14));
    maxLineW = Math.max(maxLineW, ctx.measureText(ln).width);
  });
  ctx.restore();
  hitBoxes.title = { x: tx, y: ty, w: Math.max(120, maxLineW), h: tLines.length * Math.round(tPx * 1.14) };

  // 3. Caption
  const capText = state.caption || 'Move title, caption, badge, waveform, or bar';
  const cPx = Math.round(W * 0.034 * (state.titleScale || 1));
  const cx = state.pos.caption.x * W;
  const cy = state.pos.caption.y * H;
  ctx.save();
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = txtCol + 'cc';
  ctx.font = `500 ${cPx}px ${state.font}`;
  const cLines = wrapLines(capText, maxTextW, cPx, '500').slice(0, 2);
  let maxCapW = 0;
  cLines.forEach((ln, idx) => {
    ctx.fillText(ln, cx, cy + idx * Math.round(cPx * 1.2));
    maxCapW = Math.max(maxCapW, ctx.measureText(ln).width);
  });
  ctx.restore();
  hitBoxes.caption = { x: cx, y: cy, w: Math.max(120, maxCapW), h: cLines.length * Math.round(cPx * 1.2) };

  // 4. Waveform
  const wx = state.pos.wave.x * W;
  const wy = state.pos.wave.y * H;
  const waveW = W * 0.84 * (state.waveScale || 1);
  const waveH = H * 0.20 * (state.waveScale || 1);
  const waveLeft = wx - waveW / 2;

  // Build synthetic idle samples if no live audio is playing
  const data = samples || (() => {
    const arr = new Uint8Array(128);
    for (let k = 0; k < 128; k++) {
      arr[k] = 128 + Math.round(Math.sin(k * 0.35) * 42 * Math.sin((k / 128) * Math.PI));
    }
    return arr;
  })();

  ctx.save();
  ctx.fillStyle = acc;
  ctx.strokeStyle = acc;

  if (state.style === 'line') {
    ctx.lineWidth = Math.max(3, Math.round(W * 0.005));
    ctx.beginPath();
    for (let k = 0; k < data.length; k++) {
      const px = waveLeft + (k / (data.length - 1)) * waveW;
      const py = wy - ((data[k] - 128) / 128) * (waveH / 2);
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else if (state.style === 'circle') {
    const baseR = Math.min(waveW, waveH) * 0.42;
    const bars = 48;
    const step = Math.floor(data.length / bars) || 1;
    ctx.lineWidth = Math.max(3, Math.round(W * 0.006));
    for (let k = 0; k < bars; k++) {
      const amp = Math.min(1, (Math.abs(data[k * step] - 128) / 128) * 2.2);
      const ang = (k / bars) * Math.PI * 2;
      const r1 = baseR;
      const r2 = baseR + Math.max(6, amp * baseR * 0.8);
      ctx.beginPath();
      ctx.moveTo(wx + Math.cos(ang) * r1, wy + Math.sin(ang) * r1);
      ctx.lineTo(wx + Math.cos(ang) * r2, wy + Math.sin(ang) * r2);
      ctx.stroke();
    }
  } else {
    const bars = 52;
    const slot = waveW / bars;
    const bw = Math.max(3, slot * 0.56);
    const chunk = Math.floor(data.length / bars) || 1;
    for (let k = 0; k < bars; k++) {
      let sum = 0;
      for (let j = 0; j < chunk; j++) sum += Math.abs((data[k * chunk + j] - 128) / 128);
      const amp = Math.min(1, (sum / chunk) * 2.4);
      const bh = Math.max(6, amp * waveH);
      const bx = waveLeft + k * slot + (slot - bw) / 2;
      if (state.style === 'dots') {
        ctx.beginPath();
        ctx.arc(bx + bw / 2, wy - bh * 0.3, bw / 2, 0, Math.PI * 2);
        ctx.arc(bx + bw / 2, wy + bh * 0.3, bw / 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (state.style === 'mirror') {
        ctx.beginPath();
        ctx.roundRect(bx, wy - bh / 2, bw, bh, bw / 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.roundRect(bx, wy + waveH / 2 - bh, bw, bh, bw / 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
  hitBoxes.wave = { x: waveLeft, y: wy - waveH / 2, w: waveW, h: waveH };

  // 5. Progress Bar
  const px = state.pos.progress.x * W;
  const py = state.pos.progress.y * H;
  const pw = W * 0.84;
  const ph = Math.max(8, Math.round(H * 0.01));
  ctx.save();
  ctx.fillStyle = txtCol + '33';
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, ph / 2);
  ctx.fill();
  ctx.fillStyle = acc;
  ctx.beginPath();
  ctx.roundRect(px, py, Math.max(ph, pw * (isPlaying || isRecording ? playProgress : 0.38)), ph, ph / 2);
  ctx.fill();
  ctx.restore();
  hitBoxes.progress = { x: px, y: py - 12, w: pw, h: ph + 24 };

  // Draw active/hover selection outline
  const activeKey = activeDragKey || hoverKey;
  if (activeKey && hitBoxes[activeKey]) {
    const b = hitBoxes[activeKey];
    ctx.save();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = Math.max(2, Math.round(W * 0.003));
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(b.x - 8, b.y - 8, b.w + 16, b.h + 16);
    ctx.restore();
  }
}

function render(samples) {
  syncCanvasSize();
  drawBackground();
  drawElements(samples);
}

function stopPlayback() {
  isPlaying = false;
  if (rafId) cancelAnimationFrame(rafId);
  rafId = 0;
  try { sourceNode && sourceNode.stop(); } catch {}
  sourceNode = null;
  if (audioCtx) try { audioCtx.close(); } catch {}
  audioCtx = null;
  analyserNode = null;
  playProgress = 0;
  n('am-play').textContent = d.play;
  setProgress(0);
}

function setProgress(pct) {
  playProgress = Math.max(0, Math.min(1, pct));
  const el = n('am-progress');
  if (el) el.style.width = playProgress * 100 + '%';
}

function togglePlay() {
  if (!audioBuffer) { setStatus(d.needAudio); return; }
  if (isPlaying) { stopPlayback(); render(null); return; }
  isPlaying = true;
  n('am-play').textContent = d.stop;
  const ac = new AudioCtx();
  audioCtx = ac;
  const src = ac.createBufferSource();
  src.buffer = audioBuffer;
  const an = ac.createAnalyser();
  an.fftSize = 1024;
  src.connect(an);
  an.connect(ac.destination);
  sourceNode = src;
  analyserNode = an;
  const buf = new Uint8Array(an.fftSize);
  startTime = ac.currentTime;
  src.start();
  src.onended = () => { if (isPlaying) { stopPlayback(); render(null); } };
  const tick = () => {
    if (!isPlaying || !analyserNode || !audioCtx) return;
    analyserNode.getByteTimeDomainData(buf);
    setProgress((audioCtx.currentTime - startTime) / duration);
    render(buf);
    rafId = requestAnimationFrame(tick);
  };
  tick();
}

async function recordVideo() {
  if (!audioBuffer) { setStatus(d.needAudio); return; }
  if (isRecording) return;
  stopPlayback();
  isRecording = true;
  n('am-record').textContent = d.recording;
  n('am-record').setAttribute('disabled', 'true');
  n('am-play').setAttribute('disabled', 'true');
  n('am-download').classList.add('hidden');
  if (videoUrl) { try { URL.revokeObjectURL(videoUrl); } catch {} videoUrl = ''; }

  const ac = new AudioCtx();
  const src = ac.createBufferSource();
  src.buffer = audioBuffer;
  const an = ac.createAnalyser();
  an.fftSize = 1024;
  const dest = ac.createMediaStreamDestination();
  src.connect(an);
  an.connect(dest);

  const stream = new MediaStream();
  canvas.captureStream(30).getVideoTracks().forEach((t) => stream.addTrack(t));
  dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  const mime = pickMime();
  let rec;
  try { rec = mime ? new window.MediaRecorder(stream, { mimeType: mime }) : new window.MediaRecorder(stream); }
  catch { finishRec(ac); setStatus(d.unsupportedTitle); return; }

  const chunks = [];
  rec.ondataavailable = (ev) => { if (ev.data && ev.data.size) chunks.push(ev.data); };
  rec.onstop = () => {
    const blob = new Blob(chunks, { type: mime || 'video/webm' });
    videoUrl = URL.createObjectURL(blob);
    n('am-download').classList.remove('hidden');
    finishRec(ac);
    setStatus(d.recordDone, true);
    setProgress(1);
  };

  const buf = new Uint8Array(an.fftSize);
  const t0 = ac.currentTime;
  rec.start();
  src.start();
  const loop = () => {
    if (!isRecording) return;
    an.getByteTimeDomainData(buf);
    const elapsed = ac.currentTime - t0;
    setProgress(elapsed / duration);
    render(buf);
    n('am-status').textContent = `${d.recording} ${fmtTime(elapsed)} ${d.elapsedOf} ${fmtTime(duration)}`;
    if (elapsed < duration + 0.15) requestAnimationFrame(loop);
  };
  loop();
  src.onended = () => setTimeout(() => { try { if (rec.state !== 'inactive') rec.stop(); } catch {} }, 120);
}

function finishRec(ac) {
  isRecording = false;
  n('am-record').textContent = d.record;
  n('am-record').removeAttribute('disabled');
  n('am-play').removeAttribute('disabled');
  try { ac.close(); } catch {}
}

function downloadVideo() {
  if (!videoUrl) return;
  const a = document.createElement('a');
  a.href = videoUrl;
  const slug = (state.title || 'audiogram').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'audiogram';
  a.download = slug + '.webm';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

async function handleAudioFile(file) {
  setStatus(d.decoding, true);
  try {
    const buf = await file.arrayBuffer();
    const ac = new AudioCtx();
    const dec = await ac.decodeAudioData(buf.slice(0));
    try { ac.close(); } catch {}
    if (dec.duration > MAX_SEC) {
      audioBuffer = null; duration = 0;
      n('am-audio-name').textContent = d.audioNone;
      n('am-duration').textContent = '';
      setStatus(d.tooLong);
      return;
    }
    audioBuffer = dec; duration = dec.duration;
    n('am-audio-name').textContent = file.name;
    n('am-duration').textContent = d.durationLabel + ' ' + fmtTime(duration);
    setStatus(d.ready);
    render(null);
  } catch {
    audioBuffer = null; duration = 0;
    n('am-audio-name').textContent = d.audioNone;
    setStatus(d.decodeError);
  }
}

function handleImageFile(file) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => { bgImg = img; n('am-image-name').textContent = file.name; render(null); };
  img.onerror = () => { setStatus(d.imageError); URL.revokeObjectURL(url); };
  img.src = url;
}

function applyTemplate(tpl) {
  state.templateId = tpl.id;
  state.bg = tpl.bg;
  state.bg2 = tpl.bg2;
  state.customAccent = tpl.accent;
  state.textColor = tpl.text;
  state.style = tpl.style;
  state.font = tpl.font;
  state.card = tpl.card;
  if (!state.badge || TEMPLATES.some((t) => t.badge === state.badge)) state.badge = tpl.badge;
  saveState();
  syncControls();
  render(null);
}

function syncControls() {
  if (n('am-title')) n('am-title').value = state.title;
  if (n('am-caption')) n('am-caption').value = state.caption;
  if (n('am-aspect')) n('am-aspect').value = state.aspect;
  if (n('am-style')) n('am-style').value = state.style;
  if (n('am-color')) n('am-color').value = state.color;
  if (n('am-bg')) n('am-bg').value = state.bg;
  if (n('am-badge-inp')) n('am-badge-inp').value = state.badge;
  if (n('am-font-sel')) n('am-font-sel').value = state.font;
  if (n('am-accent-inp')) n('am-accent-inp').value = getAccent();
  if (n('am-text-inp')) n('am-text-inp').value = state.textColor;
  document.querySelectorAll('.am-tpl-btn').forEach((btn) => {
    const active = btn.dataset.tpl === state.templateId;
    btn.style.borderColor = active ? '#f59e0b' : 'var(--rule)';
    btn.style.boxShadow = active ? '0 0 0 2px rgba(245,158,11,0.35)' : 'none';
  });
}

function mountEnhancements() {
  const styleSel = n('am-style');
  if (styleSel && !styleSel.querySelector('option[value="circle"]')) {
    ['circle', 'dots'].forEach((v) => {
      const opt = document.createElement('option');
      opt.value = v;
      opt.textContent = v.charAt(0).toUpperCase() + v.slice(1);
      styleSel.appendChild(opt);
    });
  }

  const controlsRoot = n('am-title')?.closest('div')?.parentElement;
  if (controlsRoot && !n('am-enhancements')) {
    const panel = document.createElement('div');
    panel.id = 'am-enhancements';
    panel.className = 'space-y-4 pt-3 border-t border-[var(--rule)]';
    panel.innerHTML = `
      <div>
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Design Templates (${TEMPLATES.length})</span>
          <button id="am-reset-pos" type="button" class="text-[11px] font-semibold text-[var(--accent)] hover:underline cursor-pointer">Reset Drag Positions</button>
        </div>
        <div class="grid grid-cols-3 sm:grid-cols-6 gap-1.5 max-h-40 overflow-y-auto p-0.5">
          ${TEMPLATES.map((t) => `
            <button type="button" class="am-tpl-btn rounded-lg border p-1.5 text-left transition cursor-pointer" data-tpl="${t.id}" style="background:linear-gradient(135deg,${t.bg},${t.bg2});color:${t.text};border-color:var(--rule)">
              <span class="block h-1.5 w-5 rounded-full mb-1" style="background:${t.accent}"></span>
              <span class="block text-[10px] font-bold truncate">${t.name}</span>
            </button>
          `).join('')}
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label class="block text-[11px] font-semibold text-[var(--muted)] mb-1">Badge / Show Tag</label>
          <input id="am-badge-inp" type="text" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1.5 text-xs text-[var(--ink)]" placeholder="PODCAST EPISODE" />
        </div>
        <div>
          <label class="block text-[11px] font-semibold text-[var(--muted)] mb-1">Font Family</label>
          <select id="am-font-sel" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1.5 text-xs text-[var(--ink)]">
            <option value="system-ui, sans-serif">Modern Sans</option>
            <option value='"Bricolage Grotesque", system-ui, sans-serif'>Bricolage Display</option>
            <option value="Georgia, serif">Editorial Serif</option>
            <option value="ui-monospace, monospace">Monospace</option>
          </select>
        </div>
        <div>
          <label class="block text-[11px] font-semibold text-[var(--muted)] mb-1">Accent Color</label>
          <input id="am-accent-inp" type="color" class="h-8 w-full rounded border border-[var(--rule)] cursor-pointer" />
        </div>
        <div>
          <label class="block text-[11px] font-semibold text-[var(--muted)] mb-1">Text Color</label>
          <input id="am-text-inp" type="color" class="h-8 w-full rounded border border-[var(--rule)] cursor-pointer" />
        </div>
      </div>
      <p class="text-[11px] text-[var(--muted)]">Tip: Drag the badge, title, caption, waveform, or progress bar directly on the canvas to position them anywhere.</p>
    `;
    controlsRoot.appendChild(panel);

    panel.querySelectorAll('.am-tpl-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tpl = TEMPLATES.find((t) => t.id === btn.dataset.tpl);
        if (tpl) applyTemplate(tpl);
      });
    });
    n('am-badge-inp').addEventListener('input', (e) => { state.badge = e.target.value; saveState(); render(null); });
    n('am-font-sel').addEventListener('change', (e) => { state.font = e.target.value; saveState(); render(null); });
    n('am-accent-inp').addEventListener('input', (e) => { state.customAccent = e.target.value; saveState(); render(null); });
    n('am-text-inp').addEventListener('input', (e) => { state.textColor = e.target.value; saveState(); render(null); });
    n('am-reset-pos').addEventListener('click', () => {
      state.pos = JSON.parse(JSON.stringify(DEFAULT_POS));
      saveState();
      render(null);
    });
  }
}

function getCanvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width,
    y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height
  };
}

function hitTestCanvas(pt) {
  const order = ['badge', 'title', 'caption', 'progress', 'wave'];
  for (const key of order) {
    const b = hitBoxes[key];
    if (!b) continue;
    if (pt.x >= b.x - 10 && pt.x <= b.x + b.w + 10 && pt.y >= b.y - 10 && pt.y <= b.y + b.h + 10) {
      return key;
    }
  }
  return null;
}

function bindCanvasDrag() {
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => {
    const pt = getCanvasPoint(e);
    const key = hitTestCanvas(pt);
    if (!key) return;
    e.preventDefault();
    activeDragKey = key;
    dragOffset = {
      x: pt.x / canvas.width - state.pos[key].x,
      y: pt.y / canvas.height - state.pos[key].y
    };
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    canvas.style.cursor = 'grabbing';
    render(null);
  });

  canvas.addEventListener('pointermove', (e) => {
    const pt = getCanvasPoint(e);
    if (activeDragKey) {
      state.pos[activeDragKey] = {
        x: Math.max(0.02, Math.min(0.95, pt.x / canvas.width - dragOffset.x)),
        y: Math.max(0.04, Math.min(0.96, pt.y / canvas.height - dragOffset.y))
      };
      render(null);
      return;
    }
    const nextHover = hitTestCanvas(pt);
    if (nextHover !== hoverKey) {
      hoverKey = nextHover;
      canvas.style.cursor = hoverKey ? 'move' : 'default';
      render(null);
    }
  });

  const end = () => {
    if (!activeDragKey) return;
    activeDragKey = null;
    canvas.style.cursor = hoverKey ? 'move' : 'default';
    saveState();
    render(null);
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
}

function init() {
  if (!canRecord()) {
    n('am-unsupported')?.classList.remove('hidden');
    n('am-record')?.setAttribute('disabled', 'true');
    n('am-play')?.setAttribute('disabled', 'true');
  }
  loadState();
  mountEnhancements();
  syncControls();
  bindCanvasDrag();
  render(null);

  n('am-audio-btn')?.addEventListener('click', () => n('am-audio-input')?.click());
  n('am-image-btn')?.addEventListener('click', () => n('am-image-input')?.click());
  n('am-audio-input')?.addEventListener('change', (e) => { const f = e.target.files?.[0]; if (f) handleAudioFile(f); });
  n('am-image-input')?.addEventListener('change', (e) => { const f = e.target.files?.[0]; if (f) handleImageFile(f); });
  n('am-title')?.addEventListener('input', () => { state.title = n('am-title').value; saveState(); render(null); });
  n('am-caption')?.addEventListener('input', () => { state.caption = n('am-caption').value; saveState(); render(null); });
  n('am-aspect')?.addEventListener('change', () => { state.aspect = n('am-aspect').value; saveState(); render(null); });
  n('am-style')?.addEventListener('change', () => { state.style = n('am-style').value; saveState(); render(null); });
  n('am-color')?.addEventListener('change', () => { state.color = n('am-color').value; state.customAccent = ''; saveState(); syncControls(); render(null); });
  n('am-bg')?.addEventListener('input', () => { state.bg = n('am-bg').value; state.bg2 = n('am-bg').value; saveState(); render(null); });
  n('am-play')?.addEventListener('click', togglePlay);
  n('am-record')?.addEventListener('click', recordVideo);
  n('am-download')?.addEventListener('click', downloadVideo);
  n('am-reset')?.addEventListener('click', () => {
    if (!confirm(d.resetConfirm)) return;
    Object.assign(state, {
      title: '', caption: '', badge: 'PODCAST EPISODE', aspect: 'square',
      style: 'bars', color: 'accent', bg: '#0f172a', bg2: '#1e293b',
      textColor: '#ffffff', customAccent: '', font: 'system-ui, sans-serif',
      titleScale: 1, waveScale: 1, templateId: 'podcast-dark', card: 'none',
      pos: JSON.parse(JSON.stringify(DEFAULT_POS))
    });
    saveState();
    syncControls();
    render(null);
    setStatus(d.resetDone);
  });
}

init();
