import { loadVideoEl, seekVideo } from './runtime';

/* ======================= Audio analysis ======================= */
function mono(buf: AudioBuffer, t0 = 0, t1 = buf.duration): Float32Array {
  const sr = buf.sampleRate;
  const s = Math.max(0, Math.floor(t0 * sr));
  const e = Math.min(buf.length, Math.floor(t1 * sr));
  const out = new Float32Array(Math.max(0, e - s));
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < out.length; i++) out[i] += d[s + i] / buf.numberOfChannels;
  }
  return out;
}

export function detectBeats(buf: AudioBuffer, t0 = 0, t1 = buf.duration) {
  const x = mono(buf, t0, t1);
  const sr = buf.sampleRate;
  const hop = 512;
  const n = Math.floor(x.length / hop);
  // simple high-passed energy flux
  const env = new Float32Array(n);
  let prevE = 0;
  let lp = 0;
  for (let i = 0; i < n; i++) {
    let e = 0;
    for (let k = 0; k < hop; k++) {
      const v = x[i * hop + k];
      lp += 0.1 * (v - lp);
      const hpv = v - lp * 0.6;
      e += hpv * hpv;
    }
    e = Math.log(1 + 200 * (e / hop));
    env[i] = Math.max(0, e - prevE);
    prevE = e;
  }
  const fps = sr / hop;
  // autocorrelation for tempo
  let best = 0;
  let bestLag = 0;
  const minLag = Math.floor((fps * 60) / 190);
  const maxLag = Math.floor((fps * 60) / 60);
  for (let lag = minLag; lag <= maxLag; lag++) {
    let s = 0;
    for (let i = 0; i + lag < n; i++) s += env[i] * env[i + lag];
    // slight prior toward 100-140 bpm
    const bpm = (60 * fps) / lag;
    const w = Math.exp(-Math.pow(Math.log2(bpm / 120), 2) / 0.8);
    s *= w;
    if (s > best) {
      best = s;
      bestLag = lag;
    }
  }
  if (!bestLag) return { bpm: 0, beats: [] as number[], onsets: [] as number[] };
  // refine lag using parabolic interpolation not needed; keep integer + fractional via phase search
  const period = bestLag;
  let bestPhase = 0;
  let bestScore = -1;
  for (let ph = 0; ph < period; ph++) {
    let s = 0;
    for (let i = ph; i < n; i += period) s += env[Math.floor(i)];
    if (s > bestScore) {
      bestScore = s;
      bestPhase = ph;
    }
  }
  const bpm = (60 * fps) / period;
  const beats: number[] = [];
  for (let f = bestPhase; f < n; f += period) beats.push(t0 + f / fps);
  // onsets via peak picking
  const onsets: number[] = [];
  const mean = env.reduce((a, b) => a + b, 0) / (n || 1);
  for (let i = 2; i < n - 2; i++) if (env[i] > mean * 2.2 && env[i] >= env[i - 1] && env[i] >= env[i + 1] && (!onsets.length || t0 + i / fps - onsets[onsets.length - 1] > 0.15)) onsets.push(t0 + i / fps);
  return { bpm, beats, onsets };
}

export function detectSilence(buf: AudioBuffer, thresholdDb: number, minDur: number, t0 = 0, t1 = buf.duration, pad = 0.05) {
  const x = mono(buf, t0, t1);
  const sr = buf.sampleRate;
  const win = Math.floor(sr * 0.01);
  const thr = Math.pow(10, thresholdDb / 20);
  const out: { s: number; e: number }[] = [];
  let start = -1;
  const nWin = Math.floor(x.length / win);
  for (let w = 0; w <= nWin; w++) {
    let silent = false;
    if (w < nWin) {
      let s = 0;
      for (let k = 0; k < win; k++) s += x[w * win + k] * x[w * win + k];
      silent = Math.sqrt(s / win) < thr;
    }
    if (silent && start < 0) start = w;
    if ((!silent || w === nWin) && start >= 0) {
      const s = t0 + (start * win) / sr + pad;
      const e = t0 + (w * win) / sr - pad;
      if (e - s >= minDur) out.push({ s, e });
      start = -1;
    }
  }
  return out;
}

export function speechRegions(buf: AudioBuffer, t0: number, t1: number) {
  const sil = detectSilence(buf, -38, 0.35, t0, t1, 0);
  const out: { s: number; e: number }[] = [];
  let cur = t0;
  for (const z of sil) {
    if (z.s - cur > 0.25) out.push({ s: cur, e: z.s });
    cur = z.e;
  }
  if (t1 - cur > 0.25) out.push({ s: cur, e: t1 });
  return out;
}

export async function measureLufs(buf: AudioBuffer, t0 = 0, t1 = buf.duration): Promise<number> {
  const sr = buf.sampleRate;
  const len = Math.max(1, Math.floor((t1 - t0) * sr));
  const off = new OfflineAudioContext(buf.numberOfChannels, len, sr);
  const src = off.createBufferSource();
  src.buffer = buf;
  const hs = off.createBiquadFilter();
  hs.type = 'highshelf';
  hs.frequency.value = 1500;
  hs.gain.value = 4;
  const hp = off.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 38;
  hp.Q.value = 0.5;
  src.connect(hs).connect(hp).connect(off.destination);
  src.start(0, t0, t1 - t0);
  const r = await off.startRendering();
  const block = Math.floor(sr * 0.4);
  const step = Math.floor(sr * 0.1);
  const ms: number[] = [];
  for (let s = 0; s + block <= r.length; s += step) {
    let sum = 0;
    for (let c = 0; c < r.numberOfChannels; c++) {
      const d = r.getChannelData(c);
      for (let i = s; i < s + block; i += 2) sum += d[i] * d[i] * 2;
    }
    ms.push(sum / block);
  }
  const toL = (m: number) => -0.691 + 10 * Math.log10(Math.max(m, 1e-12));
  const g1 = ms.filter((m) => toL(m) > -70);
  if (!g1.length) return -70;
  const rel = toL(g1.reduce((a, b) => a + b, 0) / g1.length) - 10;
  const g2 = g1.filter((m) => toL(m) > rel);
  return g2.length ? toL(g2.reduce((a, b) => a + b, 0) / g2.length) : -70;
}

/* ======================= Video analysis ======================= */
function frameHist(ctx: CanvasRenderingContext2D, w: number, h: number): Float32Array {
  const d = ctx.getImageData(0, 0, w, h).data;
  const hist = new Float32Array(48);
  for (let i = 0; i < d.length; i += 4) {
    hist[d[i] >> 4]++;
    hist[16 + (d[i + 1] >> 4)]++;
    hist[32 + (d[i + 2] >> 4)]++;
  }
  const n = w * h;
  for (let i = 0; i < 48; i++) hist[i] /= n;
  return hist;
}

export async function detectScenes(url: string, t0: number, t1: number, sensitivity: number, onProgress: (p: number) => void): Promise<number[]> {
  const v = await loadVideoEl(url);
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 54;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  const step = Math.max(0.2, (t1 - t0) / 500);
  const cuts: number[] = [];
  let prev: Float32Array | null = null;
  for (let t = t0; t < t1; t += step) {
    await seekVideo(v, t);
    ctx.drawImage(v, 0, 0, c.width, c.height);
    const h = frameHist(ctx, c.width, c.height);
    if (prev) {
      let d = 0;
      for (let i = 0; i < 48; i++) d += Math.abs(h[i] - prev[i]);
      if (d / 3 > sensitivity && (!cuts.length || t - cuts[cuts.length - 1] > 0.5)) cuts.push(t);
    }
    prev = h;
    onProgress((t - t0) / (t1 - t0));
  }
  return cuts;
}

export interface TrackPoint {
  t: number;
  x: number;
  y: number;
}

export async function trackPointFn(url: string, startT: number, endT: number, minT: number, start: { x: number; y: number }, onProgress: (p: number) => void): Promise<TrackPoint[]> {
  const v = await loadVideoEl(url);
  const W = 240;
  const H = Math.round((W * v.videoHeight) / v.videoWidth);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  const gray = async (t: number) => {
    await seekVideo(v, t);
    ctx.drawImage(v, 0, 0, W, H);
    const d = ctx.getImageData(0, 0, W, H).data;
    const g = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) g[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
    return g;
  };
  const R = 9; // patch half size
  const S = 18; // search radius
  const run = async (dir: 1 | -1, limit: number) => {
    const pts: TrackPoint[] = [];
    let g = await gray(startT);
    let cx = Math.round(start.x * W);
    let cy = Math.round(start.y * H);
    let tpl = new Float32Array((2 * R + 1) ** 2);
    const grab = (arr: Float32Array, x: number, y: number, out: Float32Array) => {
      let k = 0;
      for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) out[k++] = arr[Math.min(H - 1, Math.max(0, y + j)) * W + Math.min(W - 1, Math.max(0, x + i))];
    };
    grab(g, cx, cy, tpl);
    const cand = new Float32Array(tpl.length);
    const step = 1 / 15;
    for (let t = startT + dir * step; dir > 0 ? t < limit : t > limit; t += dir * step) {
      g = await gray(t);
      let best = Infinity;
      let bx = cx;
      let by = cy;
      for (let dy = -S; dy <= S; dy += 1)
        for (let dx = -S; dx <= S; dx += 1) {
          const x = cx + dx;
          const y = cy + dy;
          if (x < R || y < R || x >= W - R || y >= H - R) continue;
          grab(g, x, y, cand);
          let sad = 0;
          for (let k = 0; k < cand.length; k += 2) sad += Math.abs(cand[k] - tpl[k]);
          if (sad < best) {
            best = sad;
            bx = x;
            by = y;
          }
        }
      cx = bx;
      cy = by;
      grab(g, cx, cy, cand);
      for (let k = 0; k < tpl.length; k++) tpl[k] = tpl[k] * 0.85 + cand[k] * 0.15;
      pts.push({ t, x: cx / W, y: cy / H });
      onProgress(Math.abs(t - startT) / (Math.abs(limit - startT) || 1) / 2 + (dir > 0 ? 0 : 0.5));
    }
    return pts;
  };
  const fwd = await run(1, endT);
  const back = startT > minT + 0.1 ? await run(-1, minT) : [];
  return [...back.reverse(), { t: startT, x: start.x, y: start.y }, ...fwd];
}

export async function reframeAnalysis(url: string, t0: number, t1: number, onProgress: (p: number) => void): Promise<{ t: number; x: number; y: number }[]> {
  const v = await loadVideoEl(url);
  const W = 96;
  const H = 54;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  const step = Math.max(0.4, (t1 - t0) / 60);
  const out: { t: number; x: number; y: number }[] = [];
  let prev: Float32Array | null = null;
  let sx = 0.5;
  let sy = 0.5;
  for (let t = t0; t <= t1; t += step) {
    await seekVideo(v, Math.min(t, v.duration - 0.05));
    ctx.drawImage(v, 0, 0, W, H);
    const d = ctx.getImageData(0, 0, W, H).data;
    const g = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) g[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
    let wx = 0;
    let wy = 0;
    let ws = 0;
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        const gx = g[i + 1] - g[i - 1];
        const gy = g[i + W] - g[i - W];
        let wgt = Math.sqrt(gx * gx + gy * gy);
        if (prev) wgt += Math.abs(g[i] - prev[i]) * 1.5;
        const cb = 1 - 0.5 * Math.hypot((x / W - 0.5) * 1.2, y / H - 0.5);
        wgt *= cb * cb;
        wx += x * wgt;
        wy += y * wgt;
        ws += wgt;
      }
    prev = g;
    const cx = ws > 0 ? wx / ws / W : 0.5;
    const cy = ws > 0 ? wy / ws / H : 0.5;
    sx += (cx - sx) * 0.55;
    sy += (cy - sy) * 0.55;
    out.push({ t, x: sx, y: sy });
    onProgress((t - t0) / (t1 - t0 || 1));
  }
  return out;
}

export async function sampleBackground(url: string, t: number): Promise<[number, number, number]> {
  const v = await loadVideoEl(url);
  await seekVideo(v, t);
  const W = 64;
  const H = 36;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(v, 0, 0, W, H);
  return borderColor(ctx.getImageData(0, 0, W, H));
}

export function borderColor(img: ImageData): [number, number, number] {
  const { width: W, height: H, data: d } = img;
  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];
  const push = (x: number, y: number) => {
    const i = (y * W + x) * 4;
    rs.push(d[i]);
    gs.push(d[i + 1]);
    bs.push(d[i + 2]);
  };
  const m = 3;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x < m || y < m || x >= W - m || y >= H - m) push(x, y);
  const med = (a: number[]) => a.sort((p, q) => p - q)[Math.floor(a.length / 2)] / 255;
  return [med(rs), med(gs), med(bs)];
}

/* ======================= Transcription ======================= */
export async function resample16k(buf: AudioBuffer, t0: number, t1: number): Promise<Float32Array> {
  const len = Math.max(1, Math.floor((t1 - t0) * 16000));
  const off = new OfflineAudioContext(1, len, 16000);
  const src = off.createBufferSource();
  src.buffer = buf;
  src.connect(off.destination);
  src.start(0, t0, t1 - t0);
  const r = await off.startRendering();
  return r.getChannelData(0).slice();
}

let asrPipe: any = null;
export interface Segment {
  start: number;
  end: number;
  text: string;
}

export async function transcribe(buf: AudioBuffer, t0: number, t1: number, onStatus: (s: string) => void): Promise<{ segments: Segment[]; engine: 'whisper' | 'vad' }> {
  const audio = await resample16k(buf, t0, t1);
  try {
    onStatus('Loading on-device Whisper model (cached after first run)…');
    if (!asrPipe) {
      const url = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2';
      const tf: any = await import(/* @vite-ignore */ url);
      asrPipe = await tf.pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny.en', {
        progress_callback: (p: any) => {
          if (p?.status === 'progress') onStatus(`Downloading model… ${Math.round(p.progress || 0)}%`);
        },
      });
    }
    onStatus('Transcribing locally…');
    const out = await asrPipe(audio, { return_timestamps: true, chunk_length_s: 30, stride_length_s: 5 });
    const segs: Segment[] = (out.chunks || [])
      .map((c: any) => ({ start: t0 + (c.timestamp?.[0] ?? 0), end: t0 + (c.timestamp?.[1] ?? (c.timestamp?.[0] ?? 0) + 2), text: String(c.text || '').trim() }))
      .filter((s: Segment) => s.text);
    if (segs.length) return { segments: segs, engine: 'whisper' };
    throw new Error('empty');
  } catch (e) {
    console.warn('Whisper unavailable, falling back to speech-activity detection', e);
    onStatus('Model unavailable offline — detecting speech regions…');
    const regs = speechRegions(buf, t0, t1);
    return { segments: regs.map((r, i) => ({ start: r.s, end: r.e, text: `Caption ${i + 1} (edit me)` })), engine: 'vad' };
  }
}

export function toSRT(items: { start: number; end: number; text: string }[]): string {
  const f = (t: number) => {
    const ms = Math.round(t * 1000);
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const p = (n: number, l = 2) => String(n).padStart(l, '0');
    return `${p(h)}:${p(m)}:${p(s)},${p(ms % 1000, 3)}`;
  };
  return items.map((it, i) => `${i + 1}\n${f(it.start)} --> ${f(it.end)}\n${it.text}\n`).join('\n');
}

export function parseSRT(text: string): Segment[] {
  const out: Segment[] = [];
  const re = /(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)\s*\n([\s\S]*?)(?:\n\s*\n|$)/g;
  let m: RegExpExecArray | null;
  const tc = (h: string, mi: string, s: string, ms: string) => +h * 3600 + +mi * 60 + +s + +ms / 1000;
  while ((m = re.exec(text.replace(/\r/g, '')))) out.push({ start: tc(m[1], m[2], m[3], m[4]), end: tc(m[5], m[6], m[7], m[8]), text: m[9].trim() });
  return out;
}
