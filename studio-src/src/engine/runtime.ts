import { create } from 'zustand';
import type { MediaItem } from '../types';
import { uid } from '../lib/utils';
import { useProject, useUI } from '../store';
import { saveBlob } from './persist';

export interface RT {
  blob?: Blob;
  url?: string;
  proxyUrl?: string;
  proxyProg?: number;
  peaks?: Float32Array; // 100 per second, max abs
  buffer?: AudioBuffer;
  thumbs?: string[];
  img?: HTMLImageElement;
}
export const runtime = new Map<string, RT>();
export const useRT = create<{ v: number }>(() => ({ v: 0 }));
export const bumpRT = () => useRT.setState((s) => ({ v: s.v + 1 }));

let decodeCtx: OfflineAudioContext | null = null;
export async function decodeAudio(blob: Blob): Promise<AudioBuffer | null> {
  try {
    if (!decodeCtx) decodeCtx = new OfflineAudioContext(2, 1, 48000);
    const ab = await blob.arrayBuffer();
    return await decodeCtx.decodeAudioData(ab);
  } catch {
    return null;
  }
}

export function computePeaks(buf: AudioBuffer, perSec = 100): Float32Array {
  const n = Math.max(1, Math.ceil(buf.duration * perSec));
  const out = new Float32Array(n);
  const step = buf.sampleRate / perSec;
  const chans = Math.min(2, buf.numberOfChannels);
  for (let c = 0; c < chans; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < n; i++) {
      let m = 0;
      const s = Math.floor(i * step);
      const e = Math.min(d.length, Math.floor((i + 1) * step));
      const stride = Math.max(1, Math.floor((e - s) / 24));
      for (let k = s; k < e; k += stride) {
        const a = Math.abs(d[k]);
        if (a > m) m = a;
      }
      if (m > out[i]) out[i] = m;
    }
  }
  return out;
}

export function seekVideo(el: HTMLVideoElement, t: number, timeout = 1500): Promise<void> {
  return new Promise((res) => {
    if (Math.abs(el.currentTime - t) < 0.001 && el.readyState >= 2) return res();
    let done = false;
    const fin = () => {
      if (done) return;
      done = true;
      el.removeEventListener('seeked', fin);
      res();
    };
    el.addEventListener('seeked', fin);
    setTimeout(fin, timeout);
    el.currentTime = t;
  });
}

export function loadVideoEl(url: string): Promise<HTMLVideoElement> {
  return new Promise((res, rej) => {
    const v = document.createElement('video');
    v.muted = true;
    v.preload = 'auto';
    v.playsInline = true;
    v.onloadeddata = () => res(v);
    v.onerror = () => rej(new Error('Cannot load media'));
    v.src = url;
  });
}

async function makeThumbs(url: string, duration: number, n = 10): Promise<string[]> {
  const v = await loadVideoEl(url);
  const c = document.createElement('canvas');
  const h = 72;
  const w = Math.max(16, Math.round((v.videoWidth / (v.videoHeight || 1)) * h));
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    await seekVideo(v, Math.min(duration - 0.05, ((i + 0.5) / n) * duration));
    ctx.drawImage(v, 0, 0, w, h);
    out.push(c.toDataURL('image/jpeg', 0.55));
  }
  return out;
}

/** register a blob as media: probe, analyse, return MediaItem */
export async function probeFile(file: Blob, name: string, id = uid('media')): Promise<MediaItem> {
  const mime = file.type || '';
  const url = URL.createObjectURL(file);
  const rt: RT = { blob: file, url };
  runtime.set(id, rt);
  let item: MediaItem;
  if (mime.startsWith('image/')) {
    const img = new Image();
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error('bad image'));
      img.src = url;
    });
    rt.img = img;
    rt.thumbs = [url];
    item = { id, name, kind: 'image', duration: 5, width: img.naturalWidth, height: img.naturalHeight, hasAudio: false, size: file.size, mime };
  } else {
    let isVideo = !mime.startsWith('audio/') && (mime.startsWith('video/') || /\.(mp4|mov|webm|mkv|m4v)$/i.test(name));
    let dur = 0;
    let w = 0;
    let h = 0;
    if (isVideo) {
      const v = await loadVideoEl(url);
      dur = v.duration;
      w = v.videoWidth;
      h = v.videoHeight;
      if (w <= 0 || h <= 0) isVideo = false;
    } else {
      const a = new Audio();
      await new Promise<void>((res, rej) => {
        a.onloadedmetadata = () => res();
        a.onerror = () => rej(new Error('bad audio'));
        a.src = url;
      });
      dur = a.duration;
    }
    let hasAudio = !isVideo;
    if (file.size < 450e6) {
      const buf = await decodeAudio(file);
      if (buf) {
        hasAudio = true;
        rt.buffer = buf;
        rt.peaks = computePeaks(buf);
        if (!isFinite(dur) || dur <= 0) dur = buf.duration;
      } else if (!isVideo) throw new Error('Cannot decode audio');
    } else hasAudio = isVideo;
    item = { id, name, kind: isVideo ? 'video' : 'audio', duration: dur, width: w, height: h, hasAudio, size: file.size, mime };
  }
  bumpRT();
  if (item.kind === 'video') {
    makeThumbs(url, item.duration)
      .then((t) => {
        rt.thumbs = t;
        bumpRT();
      })
      .catch(() => null);
  }
  return item;
}

export async function importFiles(files: File[] | FileList) {
  const ui = useUI.getState();
  for (const f of Array.from(files)) {
    ui.set({ busy: `Importing ${f.name}…` });
    try {
      const item = await probeFile(f, f.name);
      useProject.getState().update((d) => {
        d.media.push(item);
      });
      saveBlob(item.id, f).catch(() => null);
      ui.notify(`Imported ${f.name}`);
    } catch (e: any) {
      ui.notify(`Could not import ${f.name}: ${e?.message || 'unsupported format'}`);
    }
  }
  ui.set({ busy: '' });
}

/* ---------------- Demo audio ---------------- */
export function encodeWav(buf: AudioBuffer): Blob {
  const ch = buf.numberOfChannels;
  const len = buf.length;
  const out = new DataView(new ArrayBuffer(44 + len * ch * 2));
  const ws = (o: number, s: string) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  ws(0, 'RIFF');
  out.setUint32(4, 36 + len * ch * 2, true);
  ws(8, 'WAVEfmt ');
  out.setUint32(16, 16, true);
  out.setUint16(20, 1, true);
  out.setUint16(22, ch, true);
  out.setUint32(24, buf.sampleRate, true);
  out.setUint32(28, buf.sampleRate * ch * 2, true);
  out.setUint16(32, ch * 2, true);
  out.setUint16(34, 16, true);
  ws(36, 'data');
  out.setUint32(40, len * ch * 2, true);
  let o = 44;
  const data = Array.from({ length: ch }, (_, c) => buf.getChannelData(c));
  for (let i = 0; i < len; i++)
    for (let c = 0; c < ch; c++) {
      const s = Math.max(-1, Math.min(1, data[c][i]));
      out.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      o += 2;
    }
  return new Blob([out], { type: 'audio/wav' });
}

export async function makeDemoMusic(bpm = 120, bars = 8): Promise<Blob> {
  const sr = 44100;
  const beat = 60 / bpm;
  const dur = bars * 4 * beat;
  const ctx = new OfflineAudioContext(2, Math.ceil(sr * dur), sr);
  const out = ctx.createGain();
  out.gain.value = 0.7;
  out.connect(ctx.destination);
  const noise = ctx.createBuffer(1, sr, sr);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  for (let b = 0; b < bars * 4; b++) {
    const t = b * beat;
    // kick
    const k = ctx.createOscillator();
    const kg = ctx.createGain();
    k.frequency.setValueAtTime(150, t);
    k.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    kg.gain.setValueAtTime(1, t);
    kg.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    k.connect(kg).connect(out);
    k.start(t);
    k.stop(t + 0.4);
    // snare
    if (b % 2 === 1) {
      const s = ctx.createBufferSource();
      s.buffer = noise;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 1800;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.5, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      s.connect(f).connect(g).connect(out);
      s.start(t);
      s.stop(t + 0.2);
    }
    // hats
    for (let h = 0; h < 2; h++) {
      const ht = t + h * beat * 0.5;
      const s = ctx.createBufferSource();
      s.buffer = noise;
      const f = ctx.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = 7000;
      const g = ctx.createGain();
      g.gain.setValueAtTime(h ? 0.12 : 0.2, ht);
      g.gain.exponentialRampToValueAtTime(0.001, ht + 0.05);
      s.connect(f).connect(g).connect(out);
      s.start(ht);
      s.stop(ht + 0.06);
    }
    // bass
    const notes = [55, 55, 65.41, 73.42];
    const bn = ctx.createOscillator();
    bn.type = 'sawtooth';
    bn.frequency.value = notes[Math.floor(b / 4) % 4] * (b % 4 === 3 ? 1.5 : 1);
    const bf = ctx.createBiquadFilter();
    bf.type = 'lowpass';
    bf.frequency.value = 500;
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0, t + beat * 0.5);
    bg.gain.linearRampToValueAtTime(0.28, t + beat * 0.52);
    bg.gain.exponentialRampToValueAtTime(0.001, t + beat * 0.98);
    bn.connect(bf).connect(bg).connect(out);
    bn.start(t + beat * 0.5);
    bn.stop(t + beat);
  }
  // pad
  [220, 277.18, 329.63].forEach((f) => {
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, 0);
    g.gain.linearRampToValueAtTime(0.08, 2);
    g.gain.setValueAtTime(0.08, dur - 2);
    g.gain.linearRampToValueAtTime(0.0001, dur);
    o.connect(g).connect(out);
    o.start(0);
    o.stop(dur);
  });
  const buf = await ctx.startRendering();
  return encodeWav(buf);
}

export async function addDemoMedia() {
  const blob = await makeDemoMusic();
  const file = new File([blob], 'Demo Beat 120 BPM.wav', { type: 'audio/wav' });
  const item = await probeFile(file, file.name);
  useProject.getState().update((d) => {
    d.media.push(item);
  });
  saveBlob(item.id, file).catch(() => null);
  return item;
}

/* ---------------- Proxy generation ---------------- */
export async function generateProxy(mediaId: string) {
  const rt = runtime.get(mediaId);
  const m = useProject.getState().project.media.find((x) => x.id === mediaId);
  if (!rt?.url || !m || m.kind !== 'video') return;
  if (typeof MediaRecorder === 'undefined') return useUI.getState().notify('MediaRecorder unavailable');
  rt.proxyProg = 0;
  bumpRT();
  const v = document.createElement('video');
  v.src = rt.url;
  v.playsInline = true;
  await new Promise<void>((r) => {
    v.onloadeddata = () => r();
  });
  const h = Math.min(540, m.height);
  const w = Math.round((m.width / m.height) * h);
  const c = document.createElement('canvas');
  c.width = w - (w % 2);
  c.height = h - (h % 2);
  const ctx = c.getContext('2d')!;
  const stream = c.captureStream(30);
  const ac = new AudioContext();
  try {
    const src = ac.createMediaElementSource(v);
    const dst = ac.createMediaStreamDestination();
    src.connect(dst);
    dst.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  } catch {
    /* no audio */
  }
  const mime = ['video/webm;codecs=vp8,opus', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t))!;
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2_500_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<void>((r) => {
    rec.onstop = () => r();
  });
  rec.start(500);
  let alive = true;
  const loop = () => {
    if (!alive) return;
    ctx.drawImage(v, 0, 0, c.width, c.height);
    rt.proxyProg = v.currentTime / (v.duration || 1);
    bumpRT();
    requestAnimationFrame(loop);
  };
  v.onended = () => {
    alive = false;
    rec.stop();
  };
  await ac.resume().catch(() => null);
  await v.play();
  loop();
  await done;
  ac.close().catch(() => null);
  rt.proxyUrl = URL.createObjectURL(new Blob(chunks, { type: 'video/webm' }));
  rt.proxyProg = 1;
  bumpRT();
  useUI.getState().notify(`Proxy ready for ${m.name}`);
}
