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
const ASPECTS = {
  square: { w: 1080, h: 1080 },
  wide: { w: 1920, h: 1080 },
  reels: { w: 1080, h: 1920 },
  portrait: { w: 1080, h: 1350 },
  classic: { w: 1440, h: 1080 },
  ultrawide: { w: 2560, h: 1080 }
};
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
  { id: 'studio-clean', name: 'Clean Slate', bg: '#f1f5f9', bg2: '#cbd5e1', accent: '#0f172a', text: '#0f172a', style: 'bars', font: 'system-ui, sans-serif', card: 'border', badge: 'PODCAST' },
  { id: 'pulsar', name: 'Pulsar', bg: '#030712', bg2: '#0f172a', accent: '#38bdf8', text: '#e0f2fe', style: 'pulsar', font: 'system-ui, sans-serif', card: 'glow', badge: 'PULSAR // 01' }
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
    if (['bars', 'line', 'mirror', 'circle', 'dots', 'blocks', 'ribbon', 'rings', 'peaks', 'spiral', 'hex', 'dualbars', 'stairs', 'orbit', 'dna', 'pulse', 'matrix', 'pulsar', 'helical', 'nebula', 'aurora', 'waveform3d'].includes(e.style)) state.style = e.style;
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
let audioCtx = null, sourceNode = null, analyserNode = null, startTime = 0, isRecording = false, playProgress = 0, renderNowMs = null;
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
  const lines = [];
  for (const para of String(text).split(/\r?\n/)) {
    const words = para.trim().length ? para.split(/\s+/) : [''];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
      else cur = test;
    }
    lines.push(cur);
  }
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
  if (state.showBadge !== false && state.badge) {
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

  const maxTextW = W * 0.84;

  // 2. Title
  if (state.showTitle !== false) {
  const titleText = state.title || 'Drag any element on this canvas';
  const tPx = Math.round(W * 0.062 * (state.titleScale || 1));
  const tx = state.pos.title.x * W;
  const ty = state.pos.title.y * H;
  ctx.save();
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = Math.round(W * 0.01);
  ctx.fillStyle = txtCol;
  ctx.font = `800 ${tPx}px ${state.font}`;
  const tLines = wrapLines(titleText, maxTextW, tPx, '800');
  let maxLineW = 0;
  tLines.forEach((ln, idx) => {
    ctx.fillText(ln, tx, ty + idx * Math.round(tPx * 1.14));
    maxLineW = Math.max(maxLineW, ctx.measureText(ln).width);
  });
  ctx.restore();
  hitBoxes.title = { x: tx, y: ty, w: Math.max(120, maxLineW), h: tLines.length * Math.round(tPx * 1.14) };
  } else {
    delete hitBoxes.title;
  }

  // 3. Caption
  if (state.showCaption !== false) {
  const capText = state.caption || 'Move title, caption, badge, waveform, or bar';
  const cPx = Math.round(W * 0.034 * (state.titleScale || 1));
  const cx = state.pos.caption.x * W;
  const cy = state.pos.caption.y * H;
  ctx.save();
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = (state.captionColor || txtCol) + 'cc';
  ctx.font = `500 ${cPx}px ${state.font}`;
  const cLines = wrapLines(capText, maxTextW, cPx, '500');
  let maxCapW = 0;
  cLines.forEach((ln, idx) => {
    ctx.fillText(ln, cx, cy + idx * Math.round(cPx * 1.2));
    maxCapW = Math.max(maxCapW, ctx.measureText(ln).width);
  });
  ctx.restore();
  hitBoxes.caption = { x: cx, y: cy, w: Math.max(120, maxCapW), h: cLines.length * Math.round(cPx * 1.2) };
  } else {
    delete hitBoxes.caption;
  }

  // 4. Waveform
  if (state.showWave !== false) {
  const wx = state.pos.wave.x * W;
  const wy = state.pos.wave.y * H;
  const waveW = W * 0.84 * (state.waveScale || 1);
  const waveH = H * 0.20 * (state.waveScale || 1);
  const waveLeft = wx - waveW / 2;

  // Build wave samples from audio (default) or manual 2D curve, scaled by intensityGain
  const gain = Number(state.intensityGain || 1);
  const curvePts = Array.isArray(state.curvePoints) && state.curvePoints.length >= 2
    ? state.curvePoints
    : [{ x: 0, y: 0.3 }, { x: 0.25, y: 0.75 }, { x: 0.5, y: 0.5 }, { x: 0.75, y: 0.9 }, { x: 1, y: 0.35 }];
  let data;
  if (state.intensityMode === 'manual') {
    const p = Math.max(0, Math.min(1, isPlaying || isRecording ? playProgress : 0.38));
    const sorted = [...curvePts].sort((a, b) => a.x - b.x);
    let level = sorted[0].y;
    for (let i = 0; i < sorted.length - 1; i++) {
      if (p >= sorted[i].x && p <= sorted[i + 1].x) {
        const span = Math.max(0.0001, sorted[i + 1].x - sorted[i].x);
        const t = (p - sorted[i].x) / span;
        level = sorted[i].y * (1 - t) + sorted[i + 1].y * t;
        break;
      }
      if (p > sorted[sorted.length - 1].x) level = sorted[sorted.length - 1].y;
    }
    level *= gain;
    const phase = (renderNowMs !== null ? renderNowMs : Date.now()) / 120;
    const arr = new Uint8Array(128);
    for (let k = 0; k < 128; k++) {
      const env = Math.sin((k / 128) * Math.PI);
      const val = Math.sin(k * 0.32 + phase) * 0.65 + Math.cos(k * 0.17 - phase * 0.7) * 0.35;
      arr[k] = Math.max(0, Math.min(255, 128 + Math.round(val * 110 * level * env)));
    }
    data = arr;
  } else {
    const raw = samples || (() => {
      const phase = (renderNowMs !== null ? renderNowMs : Date.now()) / 180;
      const arr = new Uint8Array(128);
      for (let k = 0; k < 128; k++) {
        arr[k] = 128 + Math.round(Math.sin(k * 0.35 + phase) * 42 * Math.sin((k / 128) * Math.PI));
      }
      return arr;
    })();
    if (gain === 1) {
      data = raw;
    } else {
      const scaled = new Uint8Array(raw.length);
      for (let k = 0; k < raw.length; k++) {
        scaled[k] = Math.max(0, Math.min(255, 128 + Math.round((raw[k] - 128) * gain)));
      }
      data = scaled;
    }
  }
  if (typeof window.__amSyncPreviews === 'function') window.__amSyncPreviews(data);

  ctx.save();
  ctx.globalAlpha = Number(state.waveOpacity ?? 1);
  ctx.fillStyle = acc;
  ctx.strokeStyle = acc;
  const waveCol = acc;

  if (state.style === 'line') {
    ctx.lineWidth = Math.max(3, Math.round(W * 0.005));
    ctx.beginPath();
    for (let k = 0; k < data.length; k++) {
      const px = waveLeft + (k / (data.length - 1)) * waveW;
      const py = wy - ((data[k] - 128) / 128) * (waveH / 2);
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else if (state.style === 'ribbon') {
    ctx.beginPath();
    ctx.moveTo(waveLeft, wy + waveH / 2);
    for (let k = 0; k < data.length; k++) {
      const px = waveLeft + (k / (data.length - 1)) * waveW;
      const py = wy - ((data[k] - 128) / 128) * (waveH / 2);
      ctx.lineTo(px, py);
    }
    ctx.lineTo(waveLeft + waveW, wy + waveH / 2);
    ctx.closePath();
    const rg = ctx.createLinearGradient(0, wy - waveH / 2, 0, wy + waveH / 2);
    rg.addColorStop(0, waveCol + 'cc');
    rg.addColorStop(1, waveCol + '11');
    ctx.fillStyle = rg;
    ctx.fill();
    ctx.lineWidth = Math.max(2, Math.round(W * 0.004));
    ctx.stroke();
  } else if (state.style === 'peaks') {
    ctx.lineWidth = Math.max(2, Math.round(W * 0.004));
    ctx.shadowColor = waveCol;
    ctx.shadowBlur = Math.round(W * 0.015);
    [1, -1].forEach((dir) => {
      ctx.beginPath();
      for (let k = 0; k < data.length; k++) {
        const px = waveLeft + (k / (data.length - 1)) * waveW;
        const amp = Math.abs(data[k] - 128) / 128;
        const py = wy + dir * amp * (waveH * 0.55);
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    });
  } else if (state.style === 'rings') {
    const baseR = Math.min(waveW, waveH) * 0.22;
    let avg = 0;
    for (let k = 0; k < data.length; k++) avg += Math.abs(data[k] - 128) / 128;
    avg = Math.min(1, (avg / data.length) * 3.2);
    ctx.lineWidth = Math.max(2, Math.round(W * 0.004));
    for (let r = 0; r < 4; r++) {
      ctx.globalAlpha = Math.max(0.15, 0.9 - r * 0.2);
      ctx.beginPath();
      ctx.arc(wx, wy, baseR * (1 + r * 0.55 + avg * 0.65), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (state.style === 'spiral') {
    const bars = 64;
    const step = Math.floor(data.length / bars) || 1;
    const maxR = Math.min(waveW, waveH) * 0.55;
    ctx.lineWidth = Math.max(2, Math.round(W * 0.004));
    for (let k = 0; k < bars; k++) {
      const amp = Math.min(1, (Math.abs(data[k * step] - 128) / 128) * 2.5);
      const ang = (k / bars) * Math.PI * 2;
      const r1 = maxR * 0.2;
      const r2 = r1 + Math.max(6, amp * maxR * 0.8);
      ctx.beginPath();
      ctx.moveTo(wx + Math.cos(ang) * r1, wy + Math.sin(ang) * r1);
      ctx.lineTo(wx + Math.cos(ang) * r2, wy + Math.sin(ang) * r2);
      ctx.stroke();
    }
  } else if (state.style === 'blocks' || state.style === 'hex') {
    const bars = 32;
    const slot = waveW / bars;
    const bw = Math.max(4, slot * 0.65);
    const chunk = Math.floor(data.length / bars) || 1;
    const segH = Math.max(4, waveH / 10);
    for (let k = 0; k < bars; k++) {
      let sum = 0;
      for (let j = 0; j < chunk; j++) sum += Math.abs((data[k * chunk + j] - 128) / 128);
      const amp = Math.min(1, (sum / chunk) * 2.6);
      const count = Math.max(1, Math.round(amp * 8));
      const bx = waveLeft + k * slot + (slot - bw) / 2;
      for (let s = 0; s < count; s++) {
        const by = wy + waveH / 2 - (s + 1) * (segH + 3);
        if (state.style === 'hex') {
          ctx.beginPath();
          ctx.arc(bx + bw / 2, by + segH / 2, Math.min(bw, segH) * 0.48, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(bx, by, bw, segH);
        }
      }
    }
  } else if (state.style === 'dualbars') {
    const bars = 44;
    const slot = waveW / bars;
    const bw = Math.max(3, slot * 0.56);
    const chunk = Math.floor(data.length / bars) || 1;
    for (let k = 0; k < bars; k++) {
      let sum = 0;
      for (let j = 0; j < chunk; j++) sum += Math.abs((data[k * chunk + j] - 128) / 128);
      const amp = Math.min(1, (sum / chunk) * 2.5);
      const bh = Math.max(4, amp * (waveH * 0.48));
      const bx = waveLeft + k * slot + (slot - bw) / 2;
      ctx.fillStyle = waveCol;
      ctx.beginPath();
      ctx.roundRect(bx, wy - bh - 2, bw, bh, bw / 2);
      ctx.fill();
      ctx.fillStyle = txtCol + 'aa';
      ctx.beginPath();
      ctx.roundRect(bx, wy + 2, bw, bh * 0.8, bw / 2);
      ctx.fill();
    }
  } else if (state.style === 'stairs') {
    const bars = 36;
    const slot = waveW / bars;
    const chunk = Math.floor(data.length / bars) || 1;
    ctx.lineWidth = Math.max(3, Math.round(W * 0.005));
    ctx.beginPath();
    for (let k = 0; k < bars; k++) {
      let sum = 0;
      for (let j = 0; j < chunk; j++) sum += Math.abs((data[k * chunk + j] - 128) / 128);
      const amp = Math.min(1, (sum / chunk) * 2.6);
      const x1 = waveLeft + k * slot;
      const y1 = wy + waveH / 2 - amp * waveH;
      if (k === 0) ctx.moveTo(x1, y1);
      else ctx.lineTo(x1, y1);
      ctx.lineTo(x1 + slot, y1);
    }
    ctx.stroke();
  } else if (state.style === 'orbit') {
    const baseR = Math.min(waveW, waveH) * 0.42;
    const dots = 36;
    const step = Math.floor(data.length / dots) || 1;
    for (let k = 0; k < dots; k++) {
      const amp = Math.min(1, (Math.abs(data[k * step] - 128) / 128) * 2.4);
      const ang = (k / dots) * Math.PI * 2;
      const r = baseR * (0.75 + amp * 0.55);
      const dotR = Math.max(3, W * 0.005 + amp * W * 0.006);
      ctx.beginPath();
      ctx.arc(wx + Math.cos(ang) * r, wy + Math.sin(ang) * r, dotR, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (state.style === 'dna') {
    ctx.lineWidth = Math.max(2.5, Math.round(W * 0.0045));
    [1, -1].forEach((dir, idx) => {
      ctx.strokeStyle = idx === 0 ? waveCol : txtCol + 'cc';
      ctx.beginPath();
      for (let k = 0; k < data.length; k++) {
        const px = waveLeft + (k / (data.length - 1)) * waveW;
        const amp = (data[k] - 128) / 128;
        const phase = Math.sin((k / data.length) * Math.PI * 6) * (waveH * 0.28);
        const py = wy + dir * (phase + amp * waveH * 0.35);
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    });
  } else if (state.style === 'pulse') {
    ctx.lineWidth = Math.max(2.5, Math.round(W * 0.0045));
    ctx.beginPath();
    for (let k = 0; k < data.length; k++) {
      const t = k / (data.length - 1);
      const env = Math.sin(t * Math.PI);
      const px = waveLeft + t * waveW;
      const py = wy - ((data[k] - 128) / 128) * (waveH * 0.65) * env;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else if (state.style === 'matrix') {
    const cols = 28, rows = 9;
    const slot = waveW / cols;
    const rDot = Math.max(2.5, Math.min(slot * 0.28, waveH / (rows * 2.8)));
    const chunk = Math.floor(data.length / cols) || 1;
    for (let k = 0; k < cols; k++) {
      let sum = 0;
      for (let j = 0; j < chunk; j++) sum += Math.abs((data[k * chunk + j] - 128) / 128);
      const amp = Math.min(1, (sum / chunk) * 2.6);
      const activeRows = Math.max(1, Math.round(amp * rows));
      const cx = waveLeft + k * slot + slot / 2;
      for (let r = 0; r < rows; r++) {
        const cy = wy + waveH / 2 - (r + 0.5) * (waveH / rows);
        ctx.globalAlpha = r < activeRows ? 1 : 0.16;
        ctx.beginPath();
        ctx.arc(cx, cy, rDot, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  } else if (state.style === 'pulsar') {
    let avg = 0;
    for (let k = 0; k < data.length; k++) avg += Math.abs(data[k] - 128) / 128;
    const energy = Math.min(1, (avg / data.length) * 3.5);
    const maxR = Math.min(waveW, waveH) * 0.65;
    const t = (renderNowMs !== null ? renderNowMs : Date.now()) / 1000;
    const axisSpin = (t * 500) % (Math.PI * 2);
    const beamAngle = Math.sin(t * 1000) * (10 * Math.PI / 180);

    // 1. Twinkling starfield
    for (let s = 0; s < 26; s++) {
      const a = s * 2.39996 + axisSpin * 0.05;
      const d = maxR * (0.3 + ((s * 41) % 100) / 105);
      const sx = wx + Math.cos(a) * d, sy = wy + Math.sin(a) * d;
      ctx.globalAlpha = 0.25 + 0.65 * Math.abs(Math.sin(t * 12 + s));
      ctx.fillStyle = txtCol;
      ctx.beginPath(); ctx.arc(sx, sy, 1.4 + (s % 2) + energy * 1.1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 2. Tilted accretion / equator disk
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(beamAngle * 0.5);
    ctx.strokeStyle = waveCol;
    ctx.lineWidth = Math.max(1.5, W * 0.0025);
    ctx.globalAlpha = 0.4 + energy * 0.45;
    ctx.beginPath();
    ctx.ellipse(0, 0, maxR * (0.55 + energy * 0.15), maxR * 0.16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;

    // 3. Dipole magnetic field lines (north-to-south lobes)
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(beamAngle);
    ctx.strokeStyle = waveCol;
    ctx.lineWidth = Math.max(1.2, W * 0.002);
    for (const side of [-1, 1]) {
      for (let loop = 1; loop <= 2; loop++) {
        ctx.globalAlpha = (0.35 + energy * 0.4) / loop;
        const spread = maxR * (0.35 + loop * 0.22 + energy * 0.18) * side;
        ctx.beginPath();
        ctx.moveTo(0, -maxR * 0.12);
        ctx.bezierCurveTo(spread, -maxR * 0.45, spread, maxR * 0.45, 0, maxR * 0.12);
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;

    // 4. Twin relativistic polar jets (±10° sweep at 1000/s)
    const jetLen = maxR * (0.8 + energy * 0.85);
    const jetW = Math.max(7, maxR * (0.1 + energy * 0.18));
    [beamAngle - Math.PI / 2, beamAngle + Math.PI / 2].forEach((ang) => {
      ctx.save();
      ctx.translate(wx, wy);
      ctx.rotate(ang);
      const jg = ctx.createLinearGradient(0, 0, jetLen, 0);
      jg.addColorStop(0, '#ffffff');
      jg.addColorStop(0.22, waveCol);
      jg.addColorStop(1, 'transparent');
      ctx.fillStyle = jg;
      ctx.beginPath();
      ctx.moveTo(0, -jetW * 0.15);
      ctx.lineTo(jetLen, -jetW);
      ctx.lineTo(jetLen, jetW);
      ctx.lineTo(0, jetW * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });

    // 5. Shockwave rings on beat strike
    ctx.strokeStyle = waveCol;
    ctx.lineWidth = Math.max(1.5, W * 0.003);
    for (let r = 0; r < 3; r++) {
      ctx.globalAlpha = Math.max(0.1, (0.7 - r * 0.2) * (0.35 + energy));
      ctx.beginPath();
      ctx.arc(wx, wy, maxR * (0.24 + r * 0.24 + energy * 0.24), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 6. Blinding neutron star core
    const coreR = Math.max(9, maxR * (0.13 + energy * 0.09));
    const cg = ctx.createRadialGradient(wx, wy, 1, wx, wy, coreR * 2.5);
    cg.addColorStop(0, '#ffffff');
    cg.addColorStop(0.35, waveCol);
    cg.addColorStop(1, 'transparent');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(wx, wy, coreR * 2.5, 0, Math.PI * 2); ctx.fill();
  } else if (state.style === 'helical') {
    const t = (renderNowMs !== null ? renderNowMs : Date.now()) / 600;
    const nodes = 32;
    for (let k = 0; k < nodes; k++) {
      const f = k / (nodes - 1);
      const px = waveLeft + f * waveW;
      const amp = Math.min(1, (Math.abs(data[Math.floor(f * (data.length - 1))] - 128) / 128) * 2.4);
      const ang = f * Math.PI * 4 + t;
      const yOff = Math.sin(ang) * (waveH * (0.28 + amp * 0.28));
      const z = Math.cos(ang);
      ctx.strokeStyle = waveCol;
      ctx.globalAlpha = 0.25 + 0.35 * (z + 1) * 0.5;
      ctx.lineWidth = Math.max(1.5, W * 0.0025);
      ctx.beginPath(); ctx.moveTo(px, wy - yOff); ctx.lineTo(px, wy + yOff); ctx.stroke();
      ctx.globalAlpha = 0.4 + 0.6 * ((z + 1) / 2);
      ctx.fillStyle = waveCol;
      ctx.beginPath(); ctx.arc(px, wy - yOff, Math.max(3, W * 0.005 * (1 + z * 0.35)), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = txtCol;
      ctx.beginPath(); ctx.arc(px, wy + yOff, Math.max(3, W * 0.005 * (1 - z * 0.35)), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (state.style === 'nebula') {
    let avg = 0;
    for (let k = 0; k < data.length; k++) avg += Math.abs(data[k] - 128) / 128;
    const energy = Math.min(1, (avg / data.length) * 3.2);
    const t = (renderNowMs !== null ? renderNowMs : Date.now()) / 1500;
    for (let c = 0; c < 5; c++) {
      const cx = wx + Math.cos(t + c * 1.3) * (waveW * 0.24);
      const cy = wy + Math.sin(t * 1.2 + c * 1.7) * (waveH * 0.22);
      const r = Math.min(waveW, waveH) * (0.38 + energy * 0.35);
      const rg = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
      rg.addColorStop(0, c % 2 === 0 ? waveCol + 'aa' : txtCol + '66');
      rg.addColorStop(1, 'transparent');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    }
  } else if (state.style === 'aurora') {
    const bars = 36, slot = waveW / bars, bw = slot * 0.9;
    const chunk = Math.floor(data.length / bars) || 1;
    for (let k = 0; k < bars; k++) {
      let sum = 0;
      for (let j = 0; j < chunk; j++) sum += Math.abs((data[k * chunk + j] - 128) / 128);
      const amp = Math.min(1, (sum / chunk) * 2.5);
      const h = Math.max(10, amp * waveH * 1.15);
      const bx = waveLeft + k * slot;
      const ag = ctx.createLinearGradient(0, wy - h / 2, 0, wy + h / 2);
      ag.addColorStop(0, 'transparent');
      ag.addColorStop(0.5, waveCol + 'cc');
      ag.addColorStop(1, 'transparent');
      ctx.fillStyle = ag;
      ctx.fillRect(bx, wy - h / 2, bw, h);
    }
  } else if (state.style === 'waveform3d') {
    for (let layer = 4; layer >= 0; layer--) {
      ctx.globalAlpha = 1 - layer * 0.18;
      ctx.strokeStyle = layer === 0 ? waveCol : txtCol;
      ctx.lineWidth = layer === 0 ? Math.max(3, W * 0.0045) : Math.max(1.5, W * 0.002);
      ctx.beginPath();
      for (let k = 0; k < data.length; k++) {
        const f = k / (data.length - 1);
        const px = waveLeft + f * waveW + layer * (W * 0.006);
        const py = wy - ((data[k] - 128) / 128) * (waveH * 0.45) - layer * (H * 0.014);
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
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
  } else {
    delete hitBoxes.wave;
  }

  // 5. Progress Bar
  if (state.showProgress !== false) {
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
  } else {
    delete hitBoxes.progress;
  }

  // 6. Custom Items (Text, Shapes, Lucide Icons)
  if (!window.__amIconCache) window.__amIconCache = new Map();
  if (Array.isArray(state.items)) {
    state.items.forEach((it, idx) => {
      const ix = it.x * W, iy = it.y * H, sc = it.scale || 1;
      const col = it.color || acc;
      ctx.save();
      if (it.kind === 'text') {
        const fs = Math.round(W * 0.045 * sc);
        ctx.font = `700 ${fs}px ${state.font}`;
        ctx.fillStyle = col;
        ctx.textBaseline = 'top';
        ctx.textAlign = 'left';
        const lines = String(it.text || 'Custom Text').split(/\r?\n/);
        let mw = 60;
        lines.forEach((ln, li) => {
          ctx.fillText(ln, ix, iy + li * Math.round(fs * 1.18));
          mw = Math.max(mw, ctx.measureText(ln).width);
        });
        hitBoxes[`item_${idx}`] = { x: ix, y: iy, w: mw, h: lines.length * Math.round(fs * 1.18) };
      } else if (it.kind === 'rect' || it.kind === 'pill') {
        const w = W * 0.22 * sc, h = H * (it.kind === 'pill' ? 0.07 : 0.16) * sc;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.roundRect(ix, iy, w, h, it.kind === 'pill' ? h / 2 : 16);
        ctx.fill();
        hitBoxes[`item_${idx}`] = { x: ix, y: iy, w, h };
      } else if (it.kind === 'circle') {
        const r = Math.min(W, H) * 0.09 * sc;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(ix + r, iy + r, r, 0, Math.PI * 2);
        ctx.fill();
        hitBoxes[`item_${idx}`] = { x: ix, y: iy, w: r * 2, h: r * 2 };
      } else if (it.kind === 'line') {
        const w = W * 0.35 * sc, h = Math.max(4, H * 0.006 * sc);
        ctx.fillStyle = col;
        ctx.fillRect(ix, iy, w, h);
        hitBoxes[`item_${idx}`] = { x: ix, y: iy - 8, w, h: h + 16 };
      } else if (it.kind === 'icon') {
        const sz = Math.min(W, H) * 0.11 * sc;
        const key = `${it.icon}|${col}`;
        let img = window.__amIconCache.get(key);
        if (!img) {
          img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => render(null);
          img.src = `https://api.iconify.design/lucide/${encodeURIComponent(it.icon)}.svg?color=${encodeURIComponent(col)}`;
          window.__amIconCache.set(key, img);
        }
        if (img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, ix, iy, sz, sz);
        }
        hitBoxes[`item_${idx}`] = { x: ix, y: iy, w: sz, h: sz };
      }
      ctx.restore();
    });
  }

  // Draw active/hover selection outline
  const activeKey = activeDragKey || hoverKey;
  if (activeKey && hitBoxes[activeKey]) {
    const b = hitBoxes[activeKey];
    ctx.save();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = Math.max(2, Math.round(W * 0.003));
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(b.x - 8, b.y - 8, b.w + 16, b.h + 16);
    ctx.setLineDash([]);
    const hx = b.x + b.w + 8, hy = b.y + b.h + 8, hs = Math.max(10, Math.round(W * 0.012));
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.fillRect(hx - hs / 2, hy - hs / 2, hs, hs);
    ctx.strokeRect(hx - hs / 2, hy - hs / 2, hs, hs);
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
  src.loop = true;
  src.onended = () => { if (isPlaying) { stopPlayback(); render(null); } };
  const tick = () => {
    if (!isPlaying || !analyserNode || !audioCtx) return;
    analyserNode.getByteTimeDomainData(buf);
    setProgress(((audioCtx.currentTime - startTime) % duration) / duration);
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

  const wantMp4 = (n('am-export-fmt')?.value || 'mp4') === 'mp4';

  // Fast GPU-accelerated Mediabunny WebCodecs export (fixed 30fps, faster than real-time)
  if (typeof window.VideoEncoder === 'function' && typeof window.AudioEncoder === 'function') {
    try {
      const mb = await import('/js/vendor/mediabunny.min.mjs');
      const format = wantMp4 ? new mb.Mp4OutputFormat({ fastStart: 'in-memory' }) : new mb.WebMOutputFormat();
      const output = new mb.Output({ format, target: new mb.BufferTarget() });
      const w = canvas.width & ~1, h = canvas.height & ~1;
      const vCodec = (await mb.getFirstEncodableVideoCodec(output.format.getSupportedVideoCodecs(), { width: w, height: h })) || (wantMp4 ? 'avc' : 'vp9');
      const aCodec = (await mb.getFirstEncodableAudioCodec(output.format.getSupportedAudioCodecs(), { numberOfChannels: Math.min(2, audioBuffer.numberOfChannels || 1), sampleRate: audioBuffer.sampleRate })) || (wantMp4 ? 'aac' : 'opus');
      if (vCodec && aCodec) {
        const videoSrc = new mb.CanvasSource(canvas, { codec: vCodec, bitrate: mb.QUALITY_HIGH, hardwareAcceleration: 'prefer-hardware' });
        const audioSrc = new mb.AudioBufferSource({ codec: aCodec, bitrate: mb.QUALITY_HIGH });
        output.addVideoTrack(videoSrc, { frameRate: 30 });
        output.addAudioTrack(audioSrc);
        await output.start();
        await audioSrc.add(audioBuffer);
        audioSrc.close();

        const fps = 30;
        const totalFrames = Math.max(1, Math.ceil(duration * fps));
        const totalSamples = audioBuffer.length;
        const sr = audioBuffer.sampleRate;
        const ch0 = audioBuffer.getChannelData(0);
        const fftBuf = new Uint8Array(1024);
        for (let f = 0; f < totalFrames; f++) {
          const t = f / fps;
          renderNowMs = Math.round(t * 1000);
          const sStart = Math.min(totalSamples - 1, Math.floor(t * sr));
          for (let k = 0; k < 1024; k++) {
            const sample = ch0[Math.min(totalSamples - 1, sStart + k)] || 0;
            fftBuf[k] = Math.max(0, Math.min(255, Math.round(128 + sample * 127)));
          }
          setProgress(Math.min(1, t / duration));
          render(fftBuf);
          await videoSrc.add(t, 1 / fps, { keyFrame: f % 60 === 0 });
          if (f % 6 === 0) {
            n('am-status').textContent = `GPU Export: ${Math.round(((f + 1) / totalFrames) * 100)}% (${f + 1}/${totalFrames} frames)`;
            await new Promise((r) => setTimeout(r, 0));
          }
        }
        renderNowMs = null;
        videoSrc.close();
        await output.finalize();
        const ext = wantMp4 ? 'mp4' : 'webm';
        window.__amExportExt = ext;
        videoUrl = URL.createObjectURL(new Blob([output.target.buffer], { type: wantMp4 ? 'video/mp4' : 'video/webm' }));
        n('am-download')?.classList.remove('hidden');
        isRecording = false;
        n('am-record').textContent = d.record;
        n('am-record').removeAttribute('disabled');
        n('am-play').removeAttribute('disabled');
        setStatus(`${d.recordDone} (GPU 30 FPS ${ext.toUpperCase()})`, true);
        setProgress(1);
        return;
      }
    } catch (gpuErr) {
      renderNowMs = null;
      console.warn('GPU Mediabunny export fallback to MediaRecorder:', gpuErr);
    }
  }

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
  const mp4Mime = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1.4d4028,mp4a.40.2', 'video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4'].find((m) => { try { return window.MediaRecorder.isTypeSupported(m); } catch { return false; } });
  const mime = (wantMp4 && mp4Mime) ? mp4Mime : pickMime();
  let rec;
  try {
    const recOpts = mime ? { mimeType: mime, videoBitsPerSecond: 8_000_000, audioBitsPerSecond: 192_000 } : { videoBitsPerSecond: 8_000_000, audioBitsPerSecond: 192_000 };
    rec = new window.MediaRecorder(stream, recOpts);
  } catch { finishRec(ac); setStatus(d.unsupportedTitle); return; }

  const chunks = [];
  rec.ondataavailable = (ev) => { if (ev.data && ev.data.size) chunks.push(ev.data); };
  rec.onstop = async () => {
    let blob = new Blob(chunks, { type: mime || 'video/webm' });
    let ext = (mime && mime.includes('mp4')) ? 'mp4' : 'webm';
    if (wantMp4 && ext !== 'mp4') {
      try {
        setStatus('Converting WebM to MP4...', true);
        if (!window.FFmpegWASM) {
          await new Promise((res, rej) => {
            const s = document.createElement('script');
            s.src = '/js/vendor/ffmpeg.js';
            s.onload = res; s.onerror = rej;
            document.head.appendChild(s);
          });
        }
        const { FFmpeg } = window.FFmpegWASM;
        const ff = new FFmpeg();
        await ff.load({
          coreURL: '/js/vendor/ffmpeg-core.js',
          wasmURL: 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.wasm'
        });
        await ff.writeFile('in.webm', new Uint8Array(await blob.arrayBuffer()));
        await ff.exec(['-fflags', '+genpts', '-i', 'in.webm', '-vsync', 'cfr', '-r', '30', '-c:v', 'libx264', '-preset', 'ultrafast', '-tune', 'zerolatency', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '192k', 'out.mp4']);
        const data = await ff.readFile('out.mp4');
        blob = new Blob([data.buffer], { type: 'video/mp4' });
        ext = 'mp4';
      } catch (err) {
        console.warn('MP4 transcode fallback to WebM:', err);
      }
    }
    window.__amExportExt = ext;
    videoUrl = URL.createObjectURL(blob);
    const dl = n('am-download');
    if (dl) dl.classList.remove('hidden');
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
  a.download = slug + '.' + (window.__amExportExt || 'webm');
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
  if (n('am-title-scale')) n('am-title-scale').value = String(state.titleScale || 1);
  if (n('am-wave-scale')) n('am-wave-scale').value = String(state.waveScale || 1);
  if (n('am-wave-opacity')) n('am-wave-opacity').value = String(state.waveOpacity ?? 1);
  if (n('am-title-scale-val')) n('am-title-scale-val').textContent = `${Number(state.titleScale || 1).toFixed(1)}x`;
  if (n('am-wave-scale-val')) n('am-wave-scale-val').textContent = `${Number(state.waveScale || 1).toFixed(1)}x`;
  if (n('am-wave-opacity-val')) n('am-wave-opacity-val').textContent = `${Math.round(Number(state.waveOpacity ?? 1) * 100)}%`;
  if (n('am-show-title')) n('am-show-title').checked = state.showTitle !== false;
  if (n('am-show-caption')) n('am-show-caption').checked = state.showCaption !== false;
  if (n('am-show-badge')) n('am-show-badge').checked = state.showBadge !== false;
  if (n('am-show-wave')) n('am-show-wave').checked = state.showWave !== false;
  if (n('am-show-progress')) n('am-show-progress').checked = state.showProgress !== false;
  if (n('am-int-mode')) n('am-int-mode').value = state.intensityMode || 'audio';
  if (n('am-int-gain')) n('am-int-gain').value = String(state.intensityGain || 1);
  if (n('am-int-gain-val')) n('am-int-gain-val').textContent = `${Number(state.intensityGain || 1).toFixed(1)}x`;
  if (n('am-int-timeline')) n('am-int-timeline').style.display = state.intensityMode === 'manual' ? 'block' : 'none';
  document.querySelectorAll('.am-wave-card').forEach((card) => {
    const active = card.dataset.wave === state.style;
    card.style.borderColor = active ? '#f59e0b' : 'var(--rule)';
    card.style.boxShadow = active ? '0 0 0 2px rgba(245,158,11,0.35)' : 'none';
  });
  document.querySelectorAll('.am-tpl-btn').forEach((btn) => {
    const active = btn.dataset.tpl === state.templateId;
    btn.style.borderColor = active ? '#f59e0b' : 'var(--rule)';
    btn.style.boxShadow = active ? '0 0 0 2px rgba(245,158,11,0.35)' : 'none';
  });
}

function mountEnhancements() {
  ['am-title', 'am-caption'].forEach((id) => {
    const inp = n(id);
    if (inp && inp.tagName === 'INPUT') {
      const ta = document.createElement('textarea');
      ta.id = inp.id;
      ta.className = inp.className;
      ta.rows = 2;
      ta.placeholder = inp.placeholder || '';
      ta.value = inp.value || '';
      ta.addEventListener('input', () => {
        if (id === 'am-title') state.title = ta.value;
        else state.caption = ta.value;
        saveState();
        render(null);
      });
      inp.replaceWith(ta);
    }
  });

  const aspSel = n('am-aspect');
  if (aspSel && !aspSel.querySelector('option[value="reels"]')) {
    aspSel.innerHTML = `
      <option value="square">Square 1:1 (1080×1080)</option>
      <option value="wide">Landscape 16:9 (1920×1080)</option>
      <option value="reels">Vertical 9:16 (1080×1920)</option>
      <option value="portrait">Portrait 4:5 (1080×1350)</option>
      <option value="classic">Classic 4:3 (1440×1080)</option>
      <option value="ultrawide">Ultrawide 21:9 (2560×1080)</option>
    `;
    aspSel.value = state.aspect || 'square';
  }

  const styleSel = n('am-style');
  if (styleSel && !styleSel.querySelector('option[value="circle"]')) {
    ['circle', 'dots', 'blocks', 'ribbon', 'rings', 'peaks', 'spiral', 'hex', 'dualbars', 'stairs', 'orbit', 'dna', 'pulse', 'matrix', 'pulsar', 'helical', 'nebula', 'aurora', 'waveform3d'].forEach((v) => {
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
        <div>
          <label class="block text-[11px] font-semibold text-[var(--muted)] mb-1">Text Size: <strong id="am-title-scale-val" class="text-[var(--ink)]">1.0x</strong></label>
          <input id="am-title-scale" type="range" min="0.5" max="2.2" step="0.1" value="1" class="w-full accent-amber-500 cursor-pointer" />
        </div>
        <div>
          <label class="block text-[11px] font-semibold text-[var(--muted)] mb-1">Wave Size: <strong id="am-wave-scale-val" class="text-[var(--ink)]">1.0x</strong></label>
          <input id="am-wave-scale" type="range" min="0.5" max="2.0" step="0.1" value="1" class="w-full accent-amber-500 cursor-pointer" />
        </div>
        <div class="sm:col-span-2">
          <label class="block text-[11px] font-semibold text-[var(--muted)] mb-1">Wave Opacity: <strong id="am-wave-opacity-val" class="text-[var(--ink)]">100%</strong></label>
          <input id="am-wave-opacity" type="range" min="0.1" max="1" step="0.05" value="1" class="w-full accent-amber-500 cursor-pointer" />
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-4 pt-1">
        <label class="inline-flex items-center gap-2 text-xs font-semibold text-[var(--ink)] cursor-pointer">
          <input id="am-show-title" type="checkbox" class="accent-amber-500 cursor-pointer" checked />
          Title
        </label>
        <label class="inline-flex items-center gap-2 text-xs font-semibold text-[var(--ink)] cursor-pointer">
          <input id="am-show-caption" type="checkbox" class="accent-amber-500 cursor-pointer" checked />
          Caption
        </label>
        <label class="inline-flex items-center gap-2 text-xs font-semibold text-[var(--ink)] cursor-pointer">
          <input id="am-show-badge" type="checkbox" class="accent-amber-500 cursor-pointer" checked />
          Badge
        </label>
        <label class="inline-flex items-center gap-2 text-xs font-semibold text-[var(--ink)] cursor-pointer">
          <input id="am-show-wave" type="checkbox" class="accent-amber-500 cursor-pointer" checked />
          Waves
        </label>
        <label class="inline-flex items-center gap-2 text-xs font-semibold text-[var(--ink)] cursor-pointer">
          <input id="am-show-progress" type="checkbox" class="accent-amber-500 cursor-pointer" checked />
          Completion Bar
        </label>
      </div>
      <div class="space-y-2 pt-2 border-t border-[var(--rule)]">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Wave Intensity</span>
          <div class="flex items-center gap-2">
            <select id="am-int-mode" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2 py-1 text-xs text-[var(--ink)]">
              <option value="audio">Audio-Driven (Default)</option>
              <option value="manual">Manual Timeline Curve</option>
            </select>
            <span class="text-[11px] font-semibold text-[var(--muted)]">Gain: <strong id="am-int-gain-val" class="text-[var(--ink)]">1.0x</strong></span>
            <input id="am-int-gain" type="range" min="0.2" max="2.5" step="0.1" value="1" class="w-20 accent-amber-500 cursor-pointer" />
          </div>
        </div>
        <div id="am-int-timeline" class="pt-1" style="display:none">
          <div class="flex items-center justify-between text-[11px] text-[var(--muted)] mb-1.5">
            <span>Drag points to set wave intensity (0%–100%) across timeline</span>
            <button id="am-curve-reset" type="button" class="text-[var(--accent)] font-semibold hover:underline cursor-pointer">Reset Curve</button>
          </div>
          <canvas id="am-curve-canvas" width="520" height="170" class="w-full h-36 rounded-xl border border-[var(--rule)] bg-[var(--bg)] cursor-crosshair touch-none"></canvas>
        </div>
      </div>
      <p class="text-[11px] text-[var(--muted)]">Tip: Drag the badge, title, caption, waveform, or progress bar directly on the canvas to position them anywhere.</p>
      <div class="space-y-2 pt-2 border-t border-[var(--rule)]">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Wave Styles Gallery (22)</span>
          <button id="am-preview-all-btn" type="button" class="rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink)] hover:border-amber-500 cursor-pointer">Preview All Waves</button>
        </div>
        <div id="am-preview-all-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2" style="display:none">
          ${['bars', 'line', 'mirror', 'circle', 'dots', 'blocks', 'ribbon', 'rings', 'peaks', 'spiral', 'hex', 'dualbars', 'stairs', 'orbit', 'dna', 'pulse', 'matrix', 'pulsar', 'helical', 'nebula', 'aurora', 'waveform3d'].map((st) => `
            <button type="button" class="am-wave-card rounded-xl border p-3 text-left transition cursor-pointer bg-[var(--bg)]" data-wave="${st}" style="border-color:var(--rule)">
              <canvas width="480" height="220" class="am-wave-mini w-full h-44 rounded-lg block mb-2" data-wave="${st}"></canvas>
              <span class="block text-xs font-bold text-[var(--ink)] capitalize">${st}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `;
    controlsRoot.appendChild(panel);
    const fullWidthParent = controlsRoot.parentElement?.parentElement;
    const galleryEl = n('am-preview-all-grid')?.parentElement;
    if (fullWidthParent && galleryEl) {
      galleryEl.className = 'space-y-2 pt-4 mt-4 border-t border-[var(--rule)] w-full';
      fullWidthParent.appendChild(galleryEl);
    }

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
    n('am-title-scale').addEventListener('input', (e) => {
      state.titleScale = parseFloat(e.target.value) || 1;
      if (n('am-title-scale-val')) n('am-title-scale-val').textContent = `${state.titleScale.toFixed(1)}x`;
      saveState(); render(null);
    });
    n('am-wave-scale').addEventListener('input', (e) => {
      state.waveScale = parseFloat(e.target.value) || 1;
      if (n('am-wave-scale-val')) n('am-wave-scale-val').textContent = `${state.waveScale.toFixed(1)}x`;
      saveState(); render(null);
    });
    n('am-wave-opacity').addEventListener('input', (e) => {
      state.waveOpacity = parseFloat(e.target.value);
      if (n('am-wave-opacity-val')) n('am-wave-opacity-val').textContent = `${Math.round(state.waveOpacity * 100)}%`;
      saveState(); render(null);
    });
    n('am-show-title').addEventListener('change', (e) => { state.showTitle = e.target.checked; saveState(); render(null); });
    n('am-show-caption').addEventListener('change', (e) => { state.showCaption = e.target.checked; saveState(); render(null); });
    n('am-show-badge').addEventListener('change', (e) => { state.showBadge = e.target.checked; saveState(); render(null); });
    n('am-show-wave').addEventListener('change', (e) => { state.showWave = e.target.checked; saveState(); render(null); });
    n('am-show-progress').addEventListener('change', (e) => { state.showProgress = e.target.checked; saveState(); render(null); });
    const defaultCurve = () => [{ x: 0, y: 0.3 }, { x: 0.25, y: 0.75 }, { x: 0.5, y: 0.5 }, { x: 0.75, y: 0.9 }, { x: 1, y: 0.35 }];
    if (!Array.isArray(state.curvePoints) || state.curvePoints.length < 2) state.curvePoints = defaultCurve();

    const drawCurveCanvas = () => {
      const cc = n('am-curve-canvas');
      if (!cc) return;
      const cctx = cc.getContext('2d');
      const CW = cc.width, CH = cc.height;
      const padL = 32, padR = 12, padT = 12, padB = 22;
      const gw = CW - padL - padR, gh = CH - padT - padB;
      cctx.clearRect(0, 0, CW, CH);
      cctx.strokeStyle = 'rgba(148,163,184,0.2)';
      cctx.lineWidth = 1;
      for (let i = 0; i <= 5; i++) {
        const y = padT + (gh * i) / 5;
        cctx.beginPath(); cctx.moveTo(padL, y); cctx.lineTo(CW - padR, y); cctx.stroke();
        cctx.fillStyle = '#94a3b8';
        cctx.font = '10px monospace';
        cctx.fillText(`${100 - i * 20}%`, 2, y + 3);
      }
      for (let i = 0; i <= 4; i++) {
        const x = padL + (gw * i) / 4;
        cctx.beginPath(); cctx.moveTo(x, padT); cctx.lineTo(x, padT + gh); cctx.stroke();
        cctx.fillStyle = '#94a3b8';
        cctx.fillText(`${i * 25}%`, x - 8, CH - 5);
      }
      const pts = [...state.curvePoints].sort((a, b) => a.x - b.x);
      const grad = cctx.createLinearGradient(0, padT, 0, padT + gh);
      grad.addColorStop(0, 'rgba(245,158,11,0.35)');
      grad.addColorStop(1, 'rgba(245,158,11,0.02)');
      cctx.beginPath();
      pts.forEach((pt, idx) => {
        const x = padL + pt.x * gw, y = padT + (1 - pt.y) * gh;
        if (idx === 0) cctx.moveTo(x, y); else cctx.lineTo(x, y);
      });
      cctx.lineTo(padL + pts[pts.length - 1].x * gw, padT + gh);
      cctx.lineTo(padL + pts[0].x * gw, padT + gh);
      cctx.closePath();
      cctx.fillStyle = grad;
      cctx.fill();

      cctx.strokeStyle = '#f59e0b';
      cctx.lineWidth = 2.5;
      cctx.beginPath();
      pts.forEach((pt, idx) => {
        const x = padL + pt.x * gw, y = padT + (1 - pt.y) * gh;
        if (idx === 0) cctx.moveTo(x, y); else cctx.lineTo(x, y);
      });
      cctx.stroke();

      pts.forEach((pt) => {
        const x = padL + pt.x * gw, y = padT + (1 - pt.y) * gh;
        cctx.fillStyle = '#ffffff';
        cctx.strokeStyle = '#f59e0b';
        cctx.lineWidth = 2.5;
        cctx.beginPath(); cctx.arc(x, y, 6, 0, Math.PI * 2); cctx.fill(); cctx.stroke();
      });
    };

    let dragPtIdx = -1;
    const cc = n('am-curve-canvas');
    if (cc) {
      const getCoords = (ev) => {
        const r = cc.getBoundingClientRect();
        const px = ((ev.clientX - r.left) / r.width) * cc.width;
        const py = ((ev.clientY - r.top) / r.height) * cc.height;
        const padL = 32, padR = 12, padT = 12, padB = 22;
        return {
          px, py,
          nx: Math.max(0, Math.min(1, (px - padL) / (cc.width - padL - padR))),
          ny: Math.max(0, Math.min(1, 1 - (py - padT) / (cc.height - padT - padB))),
        };
      };
      cc.addEventListener('pointerdown', (ev) => {
        const { px, py } = getCoords(ev);
        const padL = 32, padR = 12, padT = 12, padB = 22;
        const gw = cc.width - padL - padR, gh = cc.height - padT - padB;
        dragPtIdx = state.curvePoints.findIndex((pt) => {
          const x = padL + pt.x * gw, y = padT + (1 - pt.y) * gh;
          return Math.hypot(px - x, py - y) <= 14;
        });
        if (dragPtIdx >= 0) cc.setPointerCapture(ev.pointerId);
      });
      cc.addEventListener('pointermove', (ev) => {
        if (dragPtIdx < 0) return;
        const { nx, ny } = getCoords(ev);
        if (dragPtIdx === 0) state.curvePoints[dragPtIdx].x = 0;
        else if (dragPtIdx === state.curvePoints.length - 1) state.curvePoints[dragPtIdx].x = 1;
        else state.curvePoints[dragPtIdx].x = nx;
        state.curvePoints[dragPtIdx].y = ny;
        drawCurveCanvas();
        saveState();
        render(null);
      });
      cc.addEventListener('pointerup', () => { dragPtIdx = -1; });
      drawCurveCanvas();
    }

    n('am-curve-reset')?.addEventListener('click', () => {
      state.curvePoints = defaultCurve();
      drawCurveCanvas();
      saveState();
      render(null);
    });

    n('am-int-mode').addEventListener('change', (e) => {
      state.intensityMode = e.target.value;
      if (n('am-int-timeline')) n('am-int-timeline').style.display = state.intensityMode === 'manual' ? 'block' : 'none';
      if (state.intensityMode === 'manual') drawCurveCanvas();
      saveState(); render(null);
    });
    n('am-int-gain').addEventListener('input', (e) => {
      state.intensityGain = parseFloat(e.target.value) || 1;
      if (n('am-int-gain-val')) n('am-int-gain-val').textContent = `${state.intensityGain.toFixed(1)}x`;
      saveState(); render(null);
    });
    panel.querySelectorAll('.am-int-pt').forEach((sl) => {
      sl.addEventListener('input', (e) => {
        if (!Array.isArray(state.intensityPoints) || state.intensityPoints.length !== 8) {
          state.intensityPoints = [0.35, 0.75, 0.55, 0.95, 0.45, 0.85, 0.65, 0.30];
        }
        state.intensityPoints[Number(sl.dataset.pt)] = parseFloat(e.target.value);
        saveState(); render(null);
      });
    });

    const renderAllWavePreviews = (liveData) => {
      const grid = n('am-preview-all-grid');
      if (!grid || grid.style.display === 'none') return;
      const sample = liveData || (() => {
        const arr = new Uint8Array(128);
        const phase = Date.now() / 160;
        for (let k = 0; k < 128; k++) {
          arr[k] = 128 + Math.round(Math.sin(k * 0.35 + phase) * 68 * Math.sin((k / 128) * Math.PI));
        }
        return arr;
      })();
      const waveCol = getAccent();
      const bg1 = state.bg || '#0f172a';
      const bg2 = state.bg2 || bg1;
      const txtCol = state.textColor || '#ffffff';
      grid.querySelectorAll('.am-wave-mini').forEach((mc) => {
        const mctx = mc.getContext('2d');
        const MW = mc.width, MH = mc.height;
        const g = mctx.createLinearGradient(0, 0, MW, MH);
        g.addColorStop(0, bg1);
        g.addColorStop(1, bg2);
        mctx.fillStyle = g;
        mctx.fillRect(0, 0, MW, MH);
        const st = mc.dataset.wave;
        const wx = MW / 2, wy = MH / 2, ww = MW * 0.84, wh = MH * 0.66, wl = wx - ww / 2;
        mctx.save();
        mctx.fillStyle = waveCol;
        mctx.strokeStyle = waveCol;
        if (st === 'line' || st === 'pulse' || st === 'ribbon') {
          mctx.lineWidth = 2;
          mctx.beginPath();
          for (let k = 0; k < sample.length; k++) {
            const x = wl + (k / (sample.length - 1)) * ww;
            const y = wy - ((sample[k] - 128) / 128) * (wh / 2);
            if (k === 0) mctx.moveTo(x, y); else mctx.lineTo(x, y);
          }
          mctx.stroke();
          if (st === 'ribbon') {
            mctx.lineTo(wl + ww, wy + wh / 2);
            mctx.lineTo(wl, wy + wh / 2);
            mctx.closePath();
            mctx.globalAlpha = 0.28;
            mctx.fill();
            mctx.globalAlpha = 1;
          }
        } else if (st === 'circle' || st === 'spiral' || st === 'orbit') {
          const cnt = 24, r0 = Math.min(ww, wh) * 0.28;
          for (let k = 0; k < cnt; k++) {
            const ang = (k / cnt) * Math.PI * 2;
            const amp = Math.abs(sample[k * 5] - 128) / 128;
            if (st === 'orbit') {
              mctx.beginPath();
              mctx.arc(wx + Math.cos(ang) * (r0 + amp * 10), wy + Math.sin(ang) * (r0 + amp * 10), 2.2, 0, Math.PI * 2);
              mctx.fill();
            } else {
              mctx.lineWidth = 2;
              mctx.beginPath();
              mctx.moveTo(wx + Math.cos(ang) * r0, wy + Math.sin(ang) * r0);
              mctx.lineTo(wx + Math.cos(ang) * (r0 + 4 + amp * 14), wy + Math.sin(ang) * (r0 + 4 + amp * 14));
              mctx.stroke();
            }
          }
        } else if (st === 'helical') {
          const t = (renderNowMs !== null ? renderNowMs : Date.now()) / 600;
          for (let k = 0; k < 18; k++) {
            const f = k / 17, x = wl + f * ww;
            const yOff = Math.sin(f * Math.PI * 4 + t) * (wh * 0.42);
            mctx.strokeStyle = waveCol; mctx.globalAlpha = 0.35; mctx.lineWidth = 1.2;
            mctx.beginPath(); mctx.moveTo(x, wy - yOff); mctx.lineTo(x, wy + yOff); mctx.stroke();
            mctx.globalAlpha = 1;
            mctx.fillStyle = waveCol; mctx.beginPath(); mctx.arc(x, wy - yOff, 3, 0, Math.PI * 2); mctx.fill();
            mctx.fillStyle = txtCol; mctx.beginPath(); mctx.arc(x, wy + yOff, 3, 0, Math.PI * 2); mctx.fill();
          }
        } else if (st === 'nebula') {
          const t = (renderNowMs !== null ? renderNowMs : Date.now()) / 1500;
          for (let c = 0; c < 4; c++) {
            const cx = wx + Math.cos(t + c * 1.4) * (ww * 0.22);
            const cy = wy + Math.sin(t * 1.2 + c * 1.7) * (wh * 0.2);
            const rg = mctx.createRadialGradient(cx, cy, 1, cx, cy, wh * 0.55);
            rg.addColorStop(0, c % 2 === 0 ? waveCol + 'aa' : txtCol + '66');
            rg.addColorStop(1, 'transparent');
            mctx.fillStyle = rg;
            mctx.beginPath(); mctx.arc(cx, cy, wh * 0.55, 0, Math.PI * 2); mctx.fill();
          }
        } else if (st === 'aurora') {
          const bars = 18, slot = ww / bars, bw = slot * 0.9;
          for (let k = 0; k < bars; k++) {
            const amp = Math.min(1, (Math.abs(sample[k * 7] - 128) / 128) * 1.5);
            const h = Math.max(8, amp * wh * 1.1);
            const ag = mctx.createLinearGradient(0, wy - h / 2, 0, wy + h / 2);
            ag.addColorStop(0, 'transparent'); ag.addColorStop(0.5, waveCol + 'cc'); ag.addColorStop(1, 'transparent');
            mctx.fillStyle = ag;
            mctx.fillRect(wl + k * slot, wy - h / 2, bw, h);
          }
        } else if (st === 'waveform3d') {
          for (let layer = 3; layer >= 0; layer--) {
            mctx.globalAlpha = 1 - layer * 0.22;
            mctx.strokeStyle = layer === 0 ? waveCol : txtCol;
            mctx.lineWidth = layer === 0 ? 2 : 1.2;
            mctx.beginPath();
            for (let k = 0; k < sample.length; k++) {
              const x = wl + (k / (sample.length - 1)) * ww + layer * 3;
              const y = wy - ((sample[k] - 128) / 128) * (wh * 0.4) - layer * 4;
              if (k === 0) mctx.moveTo(x, y); else mctx.lineTo(x, y);
            }
            mctx.stroke();
          }
          mctx.globalAlpha = 1;
        } else if (st === 'pulsar') {
          const t = (renderNowMs !== null ? renderNowMs : Date.now()) / 1000;
          const beamAngle = Math.sin(t * 1000) * (10 * Math.PI / 180);
          mctx.strokeStyle = waveCol;
          mctx.lineWidth = 1.5;
          mctx.globalAlpha = 0.45;
          mctx.beginPath();
          mctx.ellipse(wx, wy, ww * 0.34, wh * 0.22, beamAngle * 0.5, 0, Math.PI * 2);
          mctx.stroke();
          [beamAngle - Math.PI / 2, beamAngle + Math.PI / 2].forEach((a) => {
            mctx.save(); mctx.translate(wx, wy); mctx.rotate(a);
            mctx.fillStyle = waveCol; mctx.globalAlpha = 0.85;
            mctx.beginPath(); mctx.moveTo(0, -2); mctx.lineTo(wh * 0.65, -12); mctx.lineTo(wh * 0.65, 12); mctx.lineTo(0, 2); mctx.closePath(); mctx.fill();
            mctx.restore();
          });
          mctx.globalAlpha = 1;
          mctx.fillStyle = '#ffffff';
          mctx.beginPath(); mctx.arc(wx, wy, 8, 0, Math.PI * 2); mctx.fill();
        } else if (st === 'rings') {
          let avg = 0;
          for (let k = 0; k < sample.length; k++) avg += Math.abs(sample[k] - 128) / 128;
          avg = Math.min(1, (avg / sample.length) * 3);
          mctx.lineWidth = 2.2;
          for (let r = 1; r <= 4; r++) {
            mctx.globalAlpha = Math.max(0.18, 1 - r * 0.2);
            mctx.beginPath();
            mctx.arc(wx, wy, r * (10 + avg * 14), 0, Math.PI * 2);
            mctx.stroke();
          }
          mctx.globalAlpha = 1;
        } else if (st === 'dna' || st === 'peaks') {
          mctx.lineWidth = 2;
          [1, -1].forEach((d, idx) => {
            mctx.strokeStyle = idx === 0 ? waveCol : txtCol;
            mctx.beginPath();
            for (let k = 0; k < sample.length; k++) {
              const x = wl + (k / (sample.length - 1)) * ww;
              const y = wy + d * Math.abs(sample[k] - 128) / 128 * (wh * 0.45);
              if (k === 0) mctx.moveTo(x, y); else mctx.lineTo(x, y);
            }
            mctx.stroke();
          });
        } else {
          const bars = 20, slot = ww / bars, bw = Math.max(2, slot * 0.56);
          for (let k = 0; k < bars; k++) {
            const amp = Math.min(1, (Math.abs(sample[k * 6] - 128) / 128) * 1.4);
            const bh = Math.max(4, amp * wh);
            const bx = wl + k * slot + (slot - bw) / 2;
            if (st === 'dots' || st === 'hex' || st === 'matrix') {
              mctx.beginPath();
              mctx.arc(bx + bw / 2, wy - bh * 0.25, bw / 2, 0, Math.PI * 2);
              mctx.arc(bx + bw / 2, wy + bh * 0.25, bw / 2, 0, Math.PI * 2);
              mctx.fill();
            } else if (st === 'mirror' || st === 'dualbars') {
              mctx.fillRect(bx, wy - bh / 2, bw, bh);
            } else {
              mctx.fillRect(bx, wy + wh / 2 - bh, bw, bh);
            }
          }
        }
        mctx.restore();
      });
    };

    window.__amSyncPreviews = renderAllWavePreviews;
    let previewRaf = 0;
    const loopPreviews = () => {
      const grid = n('am-preview-all-grid');
      if (!grid || grid.style.display === 'none') { previewRaf = 0; return; }
      if (!isPlaying && !isRecording) renderAllWavePreviews();
      previewRaf = requestAnimationFrame(loopPreviews);
    };

    n('am-preview-all-btn').addEventListener('click', () => {
      const grid = n('am-preview-all-grid');
      const open = grid.style.display === 'none';
      grid.style.display = open ? 'grid' : 'none';
      n('am-preview-all-btn').textContent = open ? 'Hide All Previews' : 'Preview All Waves';
      if (open) {
        renderAllWavePreviews();
        if (!previewRaf) previewRaf = requestAnimationFrame(loopPreviews);
      }
    });

    panel.querySelectorAll('.am-wave-card').forEach((card) => {
      card.addEventListener('click', () => {
        state.style = card.dataset.wave;
        saveState();
        syncControls();
        render(null);
      });
    });

    ['am-accent-inp', 'am-bg', 'am-color', 'am-text-inp'].forEach((id) => {
      n(id)?.addEventListener('input', renderAllWavePreviews);
      n(id)?.addEventListener('change', renderAllWavePreviews);
    });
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
  if (Array.isArray(state.items)) {
    for (let i = state.items.length - 1; i >= 0; i--) {
      const key = `item_${i}`;
      const b = hitBoxes[key];
      if (!b) continue;
      if (pt.x >= b.x - 10 && pt.x <= b.x + b.w + 10 && pt.y >= b.y - 10 && pt.y <= b.y + b.h + 10) {
        return key;
      }
    }
  }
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
  let isResizing = false, resizeStartX = 0, resizeStartScale = 1, downClient = null, downKey = null, selectedKey = null;

  canvas.addEventListener('pointerdown', (e) => {
    downClient = { x: e.clientX, y: e.clientY };
    const pt = getCanvasPoint(e);
    downKey = hitTestCanvas(pt);
    selectedKey = downKey;
    const curKey = activeDragKey || hoverKey;
    if (curKey && hitBoxes[curKey]) {
      const b = hitBoxes[curKey];
      const hx = b.x + b.w + 8, hy = b.y + b.h + 8;
      if (Math.hypot(pt.x - hx, pt.y - hy) <= 22) {
        e.preventDefault();
        isResizing = true;
        activeDragKey = curKey;
        resizeStartX = pt.x;
        const isItem = curKey.startsWith('item_');
        const isText = curKey === 'title' || curKey === 'caption' || curKey === 'badge';
        resizeStartScale = isItem ? (state.items[Number(curKey.slice(5))]?.scale || 1) : isText ? (state.titleScale || 1) : (state.waveScale || 1);
        try { canvas.setPointerCapture(e.pointerId); } catch {}
        canvas.style.cursor = 'nwse-resize';
        render(null);
        return;
      }
    }
    const key = hitTestCanvas(pt);
    if (!key) return;
    e.preventDefault();
    isResizing = false;
    activeDragKey = key;
    const posObj = key.startsWith('item_') ? state.items[Number(key.slice(5))] : state.pos[key];
    if (!posObj) return;
    dragOffset = {
      x: pt.x / canvas.width - posObj.x,
      y: pt.y / canvas.height - posObj.y
    };
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    canvas.style.cursor = 'grabbing';
    render(null);
  });

  canvas.addEventListener('contextmenu', (e) => {
    const pt = getCanvasPoint(e);
    const key = hitTestCanvas(pt);
    e.preventDefault();
    let menu = n('am-ctx-menu');
    if (!menu) {
      menu = document.createElement('div');
      menu.id = 'am-ctx-menu';
      menu.className = 'fixed z-50 min-w-[220px] rounded-xl border border-[var(--rule)] bg-[var(--paper)] p-2.5 shadow-xl text-xs text-[var(--ink)] space-y-2';
      document.body.appendChild(menu);
      document.addEventListener('click', (ev) => {
        if (menu && !menu.contains(ev.target)) menu.style.display = 'none';
      });
      document.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape' && menu) menu.style.display = 'none';
      });
    }

    if (!key) {
      const nx = Math.max(0.05, Math.min(0.85, pt.x / canvas.width));
      const ny = Math.max(0.05, Math.min(0.85, pt.y / canvas.height));
      if (!Array.isArray(state.items)) state.items = [];
      menu.innerHTML = `
        <div class="font-bold uppercase tracking-wider text-[10px] text-[var(--muted)] px-1">Add to Canvas</div>
        <button type="button" data-add="text" class="w-full rounded-lg border border-[var(--rule)] px-2.5 py-1.5 text-left font-semibold hover:border-amber-500 cursor-pointer">+ Add Custom Text</button>
        <div class="grid grid-cols-2 gap-1.5">
          <button type="button" data-add="rect" class="rounded-lg border border-[var(--rule)] px-2 py-1 text-left font-semibold hover:border-amber-500 cursor-pointer">+ Rectangle</button>
          <button type="button" data-add="circle" class="rounded-lg border border-[var(--rule)] px-2 py-1 text-left font-semibold hover:border-amber-500 cursor-pointer">+ Circle</button>
          <button type="button" data-add="pill" class="rounded-lg border border-[var(--rule)] px-2 py-1 text-left font-semibold hover:border-amber-500 cursor-pointer">+ Pill</button>
          <button type="button" data-add="line" class="rounded-lg border border-[var(--rule)] px-2 py-1 text-left font-semibold hover:border-amber-500 cursor-pointer">+ Divider</button>
        </div>
        <div class="pt-1 border-t border-[var(--rule)] space-y-1.5">
          <input type="text" id="am-icon-search" placeholder="Search Lucide icon (e.g. mic, star, music)" class="w-full rounded-lg border border-[var(--rule)] bg-[var(--bg)] px-2 py-1 text-[11px] outline-none focus:border-amber-500" />
          <div id="am-icon-results" class="flex flex-wrap gap-1"></div>
        </div>
        <button type="button" data-add="bg" class="w-full rounded-lg border border-[var(--rule)] px-2.5 py-1.5 text-left font-semibold hover:border-amber-500 cursor-pointer">Change Background Color</button>
      `;
      menu.style.display = 'block';
      menu.style.left = Math.min(window.innerWidth - 240, e.clientX) + 'px';
      menu.style.top = Math.min(window.innerHeight - 280, e.clientY) + 'px';

      const popularIcons = ['mic', 'music', 'headphones', 'radio', 'play', 'sparkles', 'star', 'heart', 'flame', 'zap', 'volume-2', 'podcast', 'disc', 'waves', 'crown', 'rocket', 'check-circle', 'bell', 'camera', 'video', 'mail', 'at-sign', 'send', 'globe', 'share-2'];
      const resEl = menu.querySelector('#am-icon-results');
      let iconTimer = 0;
      const paintIcons = (list, emptyMsg) => {
        if (!list.length) {
          resEl.innerHTML = `<span class="text-[10px] text-[var(--muted)] px-1">${emptyMsg || 'No matching Lucide icons'}</span>`;
          return;
        }
        resEl.innerHTML = list.slice(0, 10).map((ic) => `<button type="button" data-ic="${ic}" class="rounded border border-[var(--rule)] px-1.5 py-0.5 text-[10px] hover:border-amber-500 cursor-pointer">${ic}</button>`).join('');
        resEl.querySelectorAll('[data-ic]').forEach((b) => {
          b.onclick = () => {
            state.items.push({ kind: 'icon', icon: b.dataset.ic, x: nx, y: ny, scale: 1, color: getAccent() });
            menu.style.display = 'none';
            saveState(); render(null);
          };
        });
      };
      const renderIcons = (q) => {
        const query = (q || '').trim().toLowerCase();
        if (!query) { paintIcons(popularIcons.slice(0, 8)); return; }
        const local = popularIcons.filter((ic) => ic.includes(query));
        if (local.length) paintIcons(local);
        else resEl.innerHTML = '<span class="text-[10px] text-[var(--muted)] px-1">Searching...</span>';
        clearTimeout(iconTimer);
        iconTimer = setTimeout(async () => {
          try {
            const r = await fetch(`https://api.iconify.design/search?query=${encodeURIComponent(query)}&prefix=lucide&limit=10`);
            const data = await r.json();
            const hits = (data.icons || []).map((id) => id.replace(/^lucide:/, ''));
            paintIcons(hits, `No Lucide icon for "${query}"`);
          } catch {
            if (!local.length) paintIcons([], `No local match for "${query}"`);
          }
        }, 180);
      };
      renderIcons('');
      menu.querySelector('#am-icon-search').oninput = (ev) => renderIcons(ev.target.value);

      menu.querySelectorAll('[data-add]').forEach((b) => {
        b.onclick = () => {
          const kind = b.dataset.add;
          if (kind === 'bg') { menu.style.display = 'none'; n('am-bg')?.click(); return; }
          state.items.push({ kind, text: kind === 'text' ? 'New Text' : '', x: nx, y: ny, scale: 1, color: kind === 'text' ? (state.textColor || '#ffffff') : getAccent() });
          menu.style.display = 'none';
          saveState(); render(null);
        };
      });
      return;
    }
    const isItem = key.startsWith('item_');
    const itemIdx = isItem ? Number(key.slice(5)) : -1;
    const itemObj = isItem ? state.items?.[itemIdx] : null;
    const labels = { title: 'Title', caption: 'Caption', badge: 'Badge', wave: 'Waveform', progress: 'Completion Bar' };
    const isText = key === 'title' || key === 'caption' || key === 'badge';
    const curCol = isItem ? (itemObj?.color || getAccent()) : key === 'caption' ? (state.captionColor || state.textColor || '#ffffff') : key === 'badge' ? (state.badgeColor || getAccent()) : isText ? (state.textColor || '#ffffff') : getAccent();
    const titleLabel = isItem ? (itemObj?.icon ? `Icon: ${itemObj.icon}` : (itemObj?.kind || 'Item')) : (labels[key] || key);
    menu.innerHTML = `
      <div class="font-bold uppercase tracking-wider text-[10px] text-[var(--muted)] px-1">${titleLabel}</div>
      <div class="flex items-center justify-between gap-2 px-1">
        <span>Size</span>
        <div class="flex items-center gap-1">
          <button type="button" data-act="smaller" class="rounded border border-[var(--rule)] px-2 py-0.5 font-bold hover:border-amber-500 cursor-pointer">-</button>
          <button type="button" data-act="larger" class="rounded border border-[var(--rule)] px-2 py-0.5 font-bold hover:border-amber-500 cursor-pointer">+</button>
        </div>
      </div>
      <label class="flex items-center justify-between gap-2 px-1 cursor-pointer">
        <span>Color</span>
        <input type="color" data-act="color" value="${curCol}" class="h-6 w-10 rounded border border-[var(--rule)] cursor-pointer" />
      </label>
      <button type="button" data-act="remove" class="w-full rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-left font-semibold text-red-500 hover:bg-red-500/20 cursor-pointer">Remove</button>
    `;
    menu.style.display = 'block';
    menu.style.left = Math.min(window.innerWidth - 220, e.clientX) + 'px';
    menu.style.top = Math.min(window.innerHeight - 170, e.clientY) + 'px';

    menu.querySelector('[data-act="smaller"]').onclick = () => {
      if (isItem && itemObj) itemObj.scale = Math.max(0.3, Number((itemObj.scale || 1) - 0.1));
      else if (isText) state.titleScale = Math.max(0.5, Number((state.titleScale || 1) - 0.1));
      else state.waveScale = Math.max(0.5, Number((state.waveScale || 1) - 0.1));
      saveState(); syncControls(); render(null);
    };
    menu.querySelector('[data-act="larger"]').onclick = () => {
      if (isItem && itemObj) itemObj.scale = Math.min(3.0, Number((itemObj.scale || 1) + 0.1));
      else if (isText) state.titleScale = Math.min(2.2, Number((state.titleScale || 1) + 0.1));
      else state.waveScale = Math.min(2.0, Number((state.waveScale || 1) + 0.1));
      saveState(); syncControls(); render(null);
    };
    menu.querySelector('[data-act="color"]').oninput = (ev) => {
      if (isItem && itemObj) itemObj.color = ev.target.value;
      else if (key === 'caption') state.captionColor = ev.target.value;
      else if (key === 'badge') state.badgeColor = ev.target.value;
      else if (isText) state.textColor = ev.target.value;
      else state.customAccent = ev.target.value;
      saveState(); syncControls(); render(null);
    };
    menu.querySelector('[data-act="remove"]').onclick = () => {
      if (isItem && Array.isArray(state.items)) state.items.splice(itemIdx, 1);
      else if (key === 'title') state.showTitle = false;
      else if (key === 'caption') state.showCaption = false;
      else if (key === 'badge') state.showBadge = false;
      else if (key === 'wave') state.showWave = false;
      else if (key === 'progress') state.showProgress = false;
      menu.style.display = 'none';
      saveState(); syncControls(); render(null);
    };
  });

  canvas.addEventListener('pointermove', (e) => {
    const pt = getCanvasPoint(e);
    if (activeDragKey) {
      if (isResizing) {
        const delta = (pt.x - resizeStartX) / (canvas.width * 0.35);
        const isItem = activeDragKey.startsWith('item_');
        const isText = activeDragKey === 'title' || activeDragKey === 'caption' || activeDragKey === 'badge';
        const nextScale = Math.max(isItem ? 0.3 : 0.5, Math.min(isItem ? 3.0 : isText ? 2.2 : 2.0, resizeStartScale + delta));
        if (isItem) {
          const it = state.items?.[Number(activeDragKey.slice(5))];
          if (it) it.scale = nextScale;
        } else if (isText) state.titleScale = nextScale;
        else state.waveScale = nextScale;
        syncControls();
        render(null);
        return;
      }
      if (activeDragKey.startsWith('item_')) {
        const it = state.items?.[Number(activeDragKey.slice(5))];
        if (it) {
          it.x = Math.max(0.02, Math.min(0.95, pt.x / canvas.width - dragOffset.x));
          it.y = Math.max(0.02, Math.min(0.95, pt.y / canvas.height - dragOffset.y));
        }
      } else {
        state.pos[activeDragKey] = {
          x: Math.max(0.02, Math.min(0.95, pt.x / canvas.width - dragOffset.x)),
          y: Math.max(0.04, Math.min(0.96, pt.y / canvas.height - dragOffset.y))
        };
      }
      render(null);
      return;
    }
    if (hoverKey && hitBoxes[hoverKey]) {
      const b = hitBoxes[hoverKey];
      if (Math.hypot(pt.x - (b.x + b.w + 8), pt.y - (b.y + b.h + 8)) <= 22) {
        canvas.style.cursor = 'nwse-resize';
        return;
      }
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
  canvas.addEventListener('pointerup', (e) => {
    const moved = downClient ? Math.hypot(e.clientX - downClient.x, e.clientY - downClient.y) : 99;
    const clickedKey = downKey;
    const wasResizing = isResizing;
    end(e);
    if (moved < 5 && !wasResizing && e.button === 0) {
      const isCustomText = clickedKey && clickedKey.startsWith('item_') && state.items?.[Number(clickedKey.slice(5))]?.kind === 'text';
      if (clickedKey === 'title' || clickedKey === 'caption' || clickedKey === 'badge' || isCustomText) {
        let ed = n('am-inline-editor');
        if (!ed) {
          ed = document.createElement('textarea');
          ed.id = 'am-inline-editor';
          ed.rows = 2;
          ed.className = 'fixed z-50 rounded-xl border-2 border-amber-500 bg-[var(--paper)] px-3 py-2 text-sm font-semibold text-[var(--ink)] shadow-xl outline-none';
          document.body.appendChild(ed);
          ed.addEventListener('blur', () => { ed.style.display = 'none'; });
          ed.addEventListener('keydown', (ev) => {
            if (ev.key === 'Escape') ed.style.display = 'none';
          });
        }
        const itemRef = isCustomText ? state.items[Number(clickedKey.slice(5))] : null;
        ed.value = itemRef ? (itemRef.text || '') : (state[clickedKey] || '');
        ed.style.display = 'block';
        ed.style.left = Math.min(window.innerWidth - 280, Math.max(12, e.clientX - 40)) + 'px';
        ed.style.top = Math.min(window.innerHeight - 100, Math.max(12, e.clientY - 20)) + 'px';
        ed.style.width = '260px';
        ed.oninput = () => {
          if (itemRef) itemRef.text = ed.value;
          else state[clickedKey] = ed.value;
          saveState(); syncControls(); render(null);
        };
        ed.focus();
        ed.select();
      } else if (!clickedKey) {
        n('am-bg')?.click();
      }
    }
  });
  canvas.addEventListener('pointercancel', end);

  document.addEventListener('keydown', (e) => {
    const ae = document.activeElement;
    if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT' || ae.isContentEditable)) return;
    if (document.querySelector('dialog[open]')) return;
    const k = activeDragKey || selectedKey || hoverKey;
    if (!k) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      const step = e.shiftKey ? 0.02 : 0.005;
      const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
      const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
      const posObj = k.startsWith('item_') ? state.items?.[Number(k.slice(5))] : state.pos?.[k];
      if (!posObj) return;
      posObj.x = Math.max(0.01, Math.min(0.96, posObj.x + dx));
      posObj.y = Math.max(0.01, Math.min(0.96, posObj.y + dy));
      saveState();
      render(null);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      if (k.startsWith('item_') && Array.isArray(state.items)) state.items.splice(Number(k.slice(5)), 1);
      else if (k === 'title') state.showTitle = false;
      else if (k === 'caption') state.showCaption = false;
      else if (k === 'badge') state.showBadge = false;
      else if (k === 'wave') state.showWave = false;
      else if (k === 'progress') state.showProgress = false;
      selectedKey = hoverKey = null;
      saveState(); syncControls(); render(null);
    }
  });
}

function init() {
  if (!canRecord()) {
    n('am-unsupported')?.classList.remove('hidden');
    n('am-record')?.setAttribute('disabled', 'true');
    n('am-play')?.setAttribute('disabled', 'true');
  }
  loadState();
  mountEnhancements();
  const recBtn = n('am-record');
  if (recBtn && !n('am-export-fmt')) {
    const sel = document.createElement('select');
    sel.id = 'am-export-fmt';
    sel.className = 'rounded-xl border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-2 text-xs font-semibold text-[var(--ink)]';
    sel.innerHTML = '<option value="mp4">MP4</option><option value="webm">WebM</option>';
    recBtn.parentNode?.insertBefore(sel, recBtn);
  }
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
