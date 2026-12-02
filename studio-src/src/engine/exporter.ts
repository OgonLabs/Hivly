import { create } from 'zustand';
import { Muxer as Mp4Muxer, ArrayBufferTarget as Mp4Target } from 'mp4-muxer';
import { Muxer as WebmMuxer, ArrayBufferTarget as WebmTarget } from 'webm-muxer';
import { getProject, usePB, useUI } from '../store';
import { getEngine } from './engine';
import { runtime } from './runtime';
import { clamp, db2lin, paramValue, projectDuration, uid } from '../lib/utils';
import type { Project } from '../types';

export interface CodecDef {
  id: string;
  label: string;
  containers: ('mp4' | 'mov' | 'webm')[];
  mimes: string[];
  wcCodecs: string[];
  mp4Mux?: 'avc' | 'hevc' | 'av1';
  webmMux?: 'V_VP9' | 'V_AV1' | 'V_VP8';
}

export const CODECS: CodecDef[] = [
  {
    id: 'h264',
    label: 'H.264 / AVC',
    containers: ['mp4', 'mov'],
    mimes: ['video/mp4;codecs=avc1.640033,mp4a.40.2', 'video/mp4;codecs=avc1.64002A,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4'],
    wcCodecs: ['avc1.640033', 'avc1.64002a', 'avc1.4d4028', 'avc1.42E01E'],
    mp4Mux: 'avc',
  },
  {
    id: 'hevc',
    label: 'H.265 / HEVC',
    containers: ['mp4', 'mov'],
    mimes: ['video/mp4;codecs=hvc1', 'video/mp4;codecs=hev1.1.6.L93.B0'],
    wcCodecs: ['hvc1.1.6.L150.B0', 'hev1.1.6.L120.B0'],
    mp4Mux: 'hevc',
  },
  {
    id: 'av1mp4',
    label: 'AV1',
    containers: ['mp4', 'mov'],
    mimes: ['video/mp4;codecs=av01.0.08M.08,mp4a.40.2', 'video/mp4;codecs=av01'],
    wcCodecs: ['av01.0.08M.08', 'av01.0.04M.08'],
    mp4Mux: 'av1',
  },
  {
    id: 'vp9',
    label: 'VP9',
    containers: ['webm'],
    mimes: ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp09.00.10.08,opus'],
    wcCodecs: ['vp09.00.10.08', 'vp09.00.31.08'],
    webmMux: 'V_VP9',
  },
  {
    id: 'av1',
    label: 'AV1',
    containers: ['webm'],
    mimes: ['video/webm;codecs=av01,opus', 'video/webm;codecs=av1,opus'],
    wcCodecs: ['av01.0.08M.08', 'av01.0.04M.08'],
    webmMux: 'V_AV1',
  },
  {
    id: 'vp8',
    label: 'VP8',
    containers: ['webm'],
    mimes: ['video/webm;codecs=vp8,opus', 'video/webm'],
    wcCodecs: ['vp8'],
    webmMux: 'V_VP8',
  },
];

export function supportedMime(codecId: string): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const c = CODECS.find((x) => x.id === codecId);
  return c?.mimes.find((m) => MediaRecorder.isTypeSupported(m)) || null;
}

export function supportedAudioMime(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  return ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((m) => MediaRecorder.isTypeSupported(m)) || null;
}

export interface ExportSettings {
  name: string;
  container: 'mp4' | 'mov' | 'webm' | 'audio';
  codec: string;
  width: number;
  height: number;
  fps: number;
  vkbps: number;
  akbps: number;
  range: 'all' | 'inout';
  audio: boolean;
  gpuFast?: boolean;
}

export const EXPORT_PRESETS: { id: string; name: string; desc: string; s: Omit<ExportSettings, 'name' | 'range' | 'audio'> }[] = [
  { id: 'yt1080', name: 'YouTube 1080p', desc: 'H.264 · 1920×1080 · 30 fps · 12 Mbps', s: { container: 'mp4', codec: 'h264', width: 1920, height: 1080, fps: 30, vkbps: 12000, akbps: 192 } },
  { id: 'yt4k', name: 'YouTube 4K UHD', desc: 'H.264 · 3840×2160 · 30 fps · 45 Mbps', s: { container: 'mp4', codec: 'h264', width: 3840, height: 2160, fps: 30, vkbps: 45000, akbps: 256 } },
  { id: 'reels', name: 'Reels / TikTok / Shorts', desc: 'H.264 · 1080×1920 · 30 fps · 8 Mbps', s: { container: 'mp4', codec: 'h264', width: 1080, height: 1920, fps: 30, vkbps: 8000, akbps: 160 } },
  { id: 'square', name: 'Instagram Square', desc: 'H.264 · 1080×1080 · 30 fps · 8 Mbps', s: { container: 'mp4', codec: 'h264', width: 1080, height: 1080, fps: 30, vkbps: 8000, akbps: 160 } },
  { id: 'mov', name: 'QuickTime MOV 1080p', desc: 'H.264 · 1920×1080 · 24 fps · 20 Mbps', s: { container: 'mov', codec: 'h264', width: 1920, height: 1080, fps: 24, vkbps: 20000, akbps: 256 } },
  { id: 'hevc4k', name: 'HEVC 4K', desc: 'H.265 · 3840×2160 · 24 fps · 30 Mbps', s: { container: 'mp4', codec: 'hevc', width: 3840, height: 2160, fps: 24, vkbps: 30000, akbps: 256 } },
  { id: 'webm1080', name: 'WebM VP9 1080p', desc: 'VP9 · 1920×1080 · 30 fps · 8 Mbps', s: { container: 'webm', codec: 'vp9', width: 1920, height: 1080, fps: 30, vkbps: 8000, akbps: 160 } },
  { id: 'webm4k', name: 'WebM VP9 4K', desc: 'VP9 · 3840×2160 · 30 fps · 35 Mbps', s: { container: 'webm', codec: 'vp9', width: 3840, height: 2160, fps: 30, vkbps: 35000, akbps: 192 } },
  { id: 'av1', name: 'WebM AV1 1080p', desc: 'AV1 · 1920×1080 · 30 fps · 5 Mbps', s: { container: 'webm', codec: 'av1', width: 1920, height: 1080, fps: 30, vkbps: 5000, akbps: 160 } },
  { id: 'draft', name: 'Draft 540p', desc: 'VP8 · 960×540 · 30 fps · 2 Mbps', s: { container: 'webm', codec: 'vp8', width: 960, height: 540, fps: 30, vkbps: 2000, akbps: 96 } },
  { id: 'audio', name: 'Audio only', desc: 'AAC/Opus mixdown', s: { container: 'audio', codec: 'vp8', width: 1280, height: 720, fps: 30, vkbps: 0, akbps: 192 } },
];

export interface Job {
  id: string;
  name: string;
  settings: ExportSettings;
  status: 'queued' | 'running' | 'done' | 'error' | 'cancelled';
  progress: number;
  mode?: string;
  url?: string;
  size?: number;
  error?: string;
  file?: string;
  elapsed?: number;
}

export const useExport = create<{ jobs: Job[]; running: boolean }>(() => ({ jobs: [], running: false }));
let cancelFlag = false;
let currentCancel: (() => void) | null = null;

const patchJob = (id: string, p: Partial<Job>) => useExport.setState((s) => ({ jobs: s.jobs.map((j) => (j.id === id ? { ...j, ...p } : j)) }));

export function enqueue(s: ExportSettings) {
  let ext: string = s.container;
  if (s.container === 'audio') {
    const am = supportedAudioMime();
    ext = am && am.startsWith('audio/mp4') ? 'm4a' : 'webm';
  }
  const file = `${s.name.replace(/[^\w\- ]+/g, '_')}.${ext}`;
  useExport.setState((st) => ({ jobs: [...st.jobs, { id: uid('job'), name: file, settings: { gpuFast: true, ...s }, status: 'queued', progress: 0, file }] }));
}

export function clearJobs() {
  useExport.setState((s) => ({ jobs: s.jobs.filter((j) => j.status === 'running' || j.status === 'queued') }));
}

export function cancelExport() {
  cancelFlag = true;
  currentCancel?.();
}

export async function runQueue() {
  if (useExport.getState().running) return;
  useExport.setState({ running: true });
  cancelFlag = false;
  for (;;) {
    const job = useExport.getState().jobs.find((j) => j.status === 'queued');
    if (!job || cancelFlag) break;
    patchJob(job.id, { status: 'running', progress: 0 });
    const t0 = performance.now();
    try {
      const { blob, mode } = await renderJob(job.settings, (p) => patchJob(job.id, { progress: p }));
      const url = URL.createObjectURL(blob);
      patchJob(job.id, { status: 'done', progress: 1, mode, url, size: blob.size, elapsed: (performance.now() - t0) / 1000 });
      useUI.getState().notify(`Render finished (${mode}): ${job.name}`);
    } catch (e: any) {
      patchJob(job.id, { status: e?.message === 'cancelled' ? 'cancelled' : 'error', error: e?.message || String(e) });
    }
  }
  useExport.setState({ running: false });
}

async function renderAudioMixdown(proj: Project, start: number, end: number): Promise<AudioBuffer | null> {
  const sr = 48000;
  const dur = Math.max(0.1, end - start);
  const Offline = window.OfflineAudioContext || (window as any).webkitOfflineAudioContext;
  if (!Offline) return null;
  const offline = new Offline(2, Math.ceil(dur * sr), sr);
  const soloAny = proj.tracks.some((t) => t.solo);
  let hasSources = false;

  for (const tr of proj.tracks) {
    if (tr.muted || (soloAny && !tr.solo)) continue;
    const trackGain = db2lin(tr.volume || 0);
    for (const c of proj.clips) {
      if (c.trackId !== tr.id || c.disabled || c.muted) continue;
      if (c.kind !== 'media') continue;
      const rt = runtime.get(c.mediaId || '');
      if (!rt?.buffer) continue;
      if (c.start + c.dur <= start || c.start >= end) continue;

      hasSources = true;
      const src = offline.createBufferSource();
      src.buffer = rt.buffer;
      src.playbackRate.value = clamp(c.speed || 1, 0.25, 4);

      const gain = offline.createGain();
      const baseVol = db2lin(paramValue(c, 'volume', clamp(start - c.start, 0, c.dur))) * trackGain;
      const when = Math.max(0, c.start - start);
      const off = Math.max(0, start - c.start) * (c.speed || 1) + (c.in || 0);
      const playDur = Math.max(0.01, Math.min(c.dur, end - Math.max(start, c.start)));

      gain.gain.setValueAtTime(baseVol, when);
      if (c.fadeIn > 0) {
        gain.gain.setValueAtTime(0.0001, when);
        gain.gain.linearRampToValueAtTime(baseVol, when + Math.min(c.fadeIn, playDur));
      }
      if (c.fadeOut > 0 && playDur > c.fadeOut) {
        gain.gain.setValueAtTime(baseVol, when + playDur - c.fadeOut);
        gain.gain.linearRampToValueAtTime(0.0001, when + playDur);
      }

      src.connect(gain);
      gain.connect(offline.destination);
      if (off < rt.buffer.duration) {
        src.start(when, off, playDur * (c.speed || 1));
      }
    }
  }
  if (!hasSources) return null;
  return await offline.startRendering();
}

async function pickWebCodecsVideoConfig(s: ExportSettings): Promise<{ config: VideoEncoderConfig; codecDef: CodecDef } | null> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null;
  const def = CODECS.find((c) => c.id === s.codec);
  if (!def) return null;

  for (const hw of ['prefer-hardware', 'no-preference'] as HardwareAcceleration[]) {
    for (const codecStr of def.wcCodecs) {
      const cfg: VideoEncoderConfig = {
        codec: codecStr,
        width: s.width,
        height: s.height,
        bitrate: Math.max(200_000, s.vkbps * 1000),
        framerate: s.fps,
        hardwareAcceleration: hw,
      };
      try {
        const sup = await VideoEncoder.isConfigSupported(cfg);
        if (sup.supported) return { config: sup.config || cfg, codecDef: def };
      } catch {}
    }
  }
  return null;
}

async function pickWebCodecsAudioConfig(container: 'mp4' | 'mov' | 'webm', akbps: number): Promise<AudioEncoderConfig | null> {
  if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') return null;
  const codec = container === 'webm' ? 'opus' : 'mp4a.40.2';
  try {
    const cfg: AudioEncoderConfig = { codec, numberOfChannels: 2, sampleRate: 48000, bitrate: akbps * 1000 };
    const sup = await AudioEncoder.isConfigSupported(cfg);
    return sup.supported ? (sup.config || cfg) : null;
  } catch {
    return null;
  }
}

async function renderJobWebCodecs(s: ExportSettings, start: number, end: number, onProgress: (p: number) => void): Promise<Blob | null> {
  if (s.container === 'audio') return null;
  const picked = await pickWebCodecsVideoConfig(s);
  if (!picked) return null;

  const { config: vConfig, codecDef } = picked;
  const isMp4 = s.container === 'mp4' || s.container === 'mov';
  if (isMp4 && !codecDef.mp4Mux) return null;
  if (!isMp4 && !codecDef.webmMux) return null;

  const proj = getProject();
  const mixBuf = s.audio ? await renderAudioMixdown(proj, start, end) : null;
  const aConfig = mixBuf ? await pickWebCodecsAudioConfig(s.container, s.akbps) : null;

  const eng = getEngine();
  const prevTime = usePB.getState().time;
  const prevPlayStart = eng.playStart;
  let vEnc: VideoEncoder | null = null;
  let aEnc: AudioEncoder | null = null;

  currentCancel = () => { cancelFlag = true; };

  try {
    eng.pause();
    eng.exporting = true;
    eng.sizeOverride = { w: s.width, h: s.height };
    eng.applySize();
    eng.audio.setMonitoring(false);

    let mp4Mux: Mp4Muxer<Mp4Target> | null = null;
    let webmMux: WebmMuxer<WebmTarget> | null = null;
    let target: Mp4Target | WebmTarget;

    if (isMp4) {
      target = new Mp4Target();
      mp4Mux = new Mp4Muxer({
        target,
        fastStart: 'in-memory',
        firstTimestampBehavior: 'offset',
        video: { codec: codecDef.mp4Mux!, width: s.width, height: s.height },
        audio: aConfig ? { codec: 'aac', numberOfChannels: 2, sampleRate: 48000 } : undefined,
      });
    } else {
      target = new WebmTarget();
      webmMux = new WebmMuxer({
        target,
        firstTimestampBehavior: 'offset',
        video: { codec: codecDef.webmMux!, width: s.width, height: s.height, frameRate: s.fps },
        audio: aConfig ? { codec: 'A_OPUS', numberOfChannels: 2, sampleRate: 48000 } : undefined,
      });
    }

    let encErr: Error | null = null;
    vEnc = new VideoEncoder({
      output: (chunk, meta) => {
        if (mp4Mux) mp4Mux.addVideoChunk(chunk, meta);
        else if (webmMux) webmMux.addVideoChunk(chunk, meta);
      },
      error: (e) => { encErr = e instanceof Error ? e : new Error(String(e)); },
    });
    vEnc.configure(vConfig);

    if (aConfig && mixBuf) {
      aEnc = new AudioEncoder({
        output: (chunk, meta) => {
          if (mp4Mux) mp4Mux.addAudioChunk(chunk, meta);
          else if (webmMux) webmMux.addAudioChunk(chunk, meta);
        },
        error: (e) => { encErr = e instanceof Error ? e : new Error(String(e)); },
      });
      aEnc.configure(aConfig);
      // Feed planar f32 chunks (4096 frames per AudioData)
      const ch0 = mixBuf.getChannelData(0);
      const ch1 = mixBuf.numberOfChannels > 1 ? mixBuf.getChannelData(1) : ch0;
      const chunkFrames = 4096;
      for (let off = 0; off < mixBuf.length; off += chunkFrames) {
        if (cancelFlag || encErr) break;
        const n = Math.min(chunkFrames, mixBuf.length - off);
        const planar = new Float32Array(n * 2);
        planar.set(ch0.subarray(off, off + n), 0);
        planar.set(ch1.subarray(off, off + n), n);
        const ad = new AudioData({
          format: 'f32-planar',
          sampleRate: 48000,
          numberOfFrames: n,
          numberOfChannels: 2,
          timestamp: Math.round((off / 48000) * 1_000_000),
          data: planar,
        });
        aEnc.encode(ad);
        ad.close();
      }
      await aEnc.flush();
    }

    const totalFrames = Math.max(1, Math.ceil((end - start) * s.fps));
    const frameDurUs = Math.round(1_000_000 / s.fps);
    const keyInterval = Math.max(1, s.fps); // Keyframe every 1s for instant seeking

    for (let f = 0; f < totalFrames; f++) {
      if (cancelFlag) throw new Error('cancelled');
      if (encErr) throw encErr;
      const t = start + f / s.fps;
      await eng.prepareVideoForExport(t);
      eng.renderFrame(t);

      const frame = new VideoFrame(eng.canvas, {
        timestamp: Math.round((f * 1_000_000) / s.fps),
        duration: frameDurUs,
      });
      vEnc.encode(frame, { keyFrame: f % keyInterval === 0 });
      frame.close();

      if (vEnc.encodeQueueSize >= 8) {
        await new Promise((r) => setTimeout(r, 8));
      } else if (f % 6 === 0) {
        await new Promise((r) => setTimeout(r, 0));
      }
      onProgress(Math.min(0.98, (f + 1) / totalFrames));
    }

    if (cancelFlag) throw new Error('cancelled');
    await vEnc.flush();
    if (encErr) throw encErr;

    if (mp4Mux) mp4Mux.finalize();
    else if (webmMux) webmMux.finalize();

    const buf = target.buffer;
    const outMime = s.container === 'mov' ? 'video/quicktime' : isMp4 ? 'video/mp4' : 'video/webm';
    return new Blob([buf], { type: outMime });
  } finally {
    try { if (vEnc && vEnc.state !== 'closed') vEnc.close(); } catch {}
    try { if (aEnc && aEnc.state !== 'closed') aEnc.close(); } catch {}
    eng.exporting = false;
    eng.sizeOverride = null;
    eng.playEnd = null;
    eng.playStart = prevPlayStart;
    eng.applySize();
    eng.audio.setMonitoring(true);
    eng.pause();
    eng.seek(prevTime);
    currentCancel = null;
  }
}

function renderJobMediaRecorder(s: ExportSettings, start: number, end: number, onProgress: (p: number) => void): Promise<Blob> {
  return new Promise(async (resolve, reject) => {
    const audioOnly = s.container === 'audio';
    const mime = audioOnly ? supportedAudioMime() : supportedMime(s.codec);
    if (!mime) return reject(new Error('This codec is not supported by your browser'));

    const eng = getEngine();
    const prevTime = usePB.getState().time;
    const prevPlayStart = eng.playStart;
    let timer: any = null;
    let rec: MediaRecorder | null = null;
    let settled = false;

    const cleanup = () => {
      if (timer) clearInterval(timer);
      eng.onEnded = null;
      eng.exporting = false;
      eng.sizeOverride = null;
      eng.playEnd = null;
      eng.playStart = prevPlayStart;
      eng.applySize();
      eng.audio.setMonitoring(true);
      eng.pause();
      eng.seek(prevTime);
      currentCancel = null;
    };

    const fail = (err: unknown) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err instanceof Error ? err : new Error(String(err)));
    };

    currentCancel = () => {
      cancelFlag = true;
      eng.pause();
      if (rec && rec.state !== 'inactive') {
        try { rec.stop(); } catch (e) { fail(e); }
      } else {
        fail(new Error('cancelled'));
      }
    };

    try {
      eng.pause();
      eng.exporting = true;
      eng.sizeOverride = { w: s.width, h: s.height };
      eng.applySize();
      eng.playEnd = end;
      eng.playStart = start;
      eng.audio.setMonitoring(false);
      eng.audio.resume();
      eng.seek(start);
      await new Promise((r) => setTimeout(r, 600));
      if (cancelFlag) return fail(new Error('cancelled'));

      eng.renderFrame(start);
      const stream = new MediaStream();
      if (!audioOnly) eng.canvas.captureStream(s.fps).getVideoTracks().forEach((t) => stream.addTrack(t));
      if (s.audio || audioOnly) eng.audio.dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
      rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: s.vkbps * 1000, audioBitsPerSecond: s.akbps * 1000 });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        if (settled) return;
        settled = true;
        cleanup();
        if (cancelFlag) reject(new Error('cancelled'));
        else resolve(new Blob(chunks, { type: mime.split(';')[0] }));
      };
      rec.onerror = () => fail(new Error('Recorder error'));
      eng.onEnded = () => {
        setTimeout(() => rec && rec.state !== 'inactive' && rec.stop(), 300);
      };
      rec.start(250);
      eng.play(1);
      timer = setInterval(() => onProgress(Math.min(0.99, (usePB.getState().time - start) / (end - start))), 200);
    } catch (err) {
      fail(err);
    }
  });
}

async function renderJob(s: ExportSettings, onProgress: (p: number) => void): Promise<{ blob: Blob; mode: string }> {
  const proj = getProject();
  const total = projectDuration(proj);
  if (total <= 0) throw new Error('Timeline is empty');
  const start = s.range === 'inout' ? proj.inPoint ?? 0 : 0;
  const end = s.range === 'inout' ? proj.outPoint ?? total : total;
  if (end - start < 0.1) throw new Error('Render range is empty');

  if (s.container !== 'audio' && s.gpuFast !== false) {
    try {
      const wcBlob = await renderJobWebCodecs(s, start, end, onProgress);
      if (wcBlob) return { blob: wcBlob, mode: 'GPU WebCodecs' };
    } catch (e: any) {
      if (e?.message === 'cancelled') throw e;
      console.warn('[Hivly Export] WebCodecs fallback to MediaRecorder:', e);
    }
  }

  const mrBlob = await renderJobMediaRecorder(s, start, end, onProgress);
  return { blob: mrBlob, mode: 'Realtime' };
}
