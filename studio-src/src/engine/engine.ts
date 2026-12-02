import type { Clip, Project, Track } from '../types';
import { getProject, usePB, useProject, useUI } from '../store';
import { clamp, db2lin, paramValue, projectDuration, resolveParams } from '../lib/utils';
import { Compositor, type LayerItem, type RenderItem, type TexSource } from './compositor';
import { AudioEngine } from './audioEngine';
import { drawGen } from './generators';
import { getLut } from './luts';
import { runtime } from './runtime';

interface El {
  el: HTMLVideoElement;
  src: string;
  gain: GainNode | null;
  chain: string;
  last: number;
}

export class Engine {
  canvas = document.createElement('canvas');
  comp: Compositor;
  audio: AudioEngine;
  els = new Map<string, El>();
  gens = new Map<string, HTMLCanvasElement>();
  imgs = new WeakSet<object>();
  used = new Set<string>();
  dirty = true;
  lastTs = 0;
  exporting = false;
  bypassGrade = false;
  sizeOverride: { w: number; h: number } | null = null;
  playEnd: number | null = null;
  playStart = 0;
  onEnded: (() => void) | null = null;
  fps = 0;
  private frames = 0;
  private fpsT = 0;
  private lastGC = 0;
  private lastPrep = 0;
  private scopeCanvas = document.createElement('canvas');

  constructor() {
    this.comp = new Compositor(this.canvas);
    this.audio = new AudioEngine();
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.objectFit = 'contain';
    this.applySize();
    this.audio.applyTracks(getProject().tracks, getProject().masterVolume);
    let prev = getProject();
    useProject.subscribe((s) => {
      const p = s.project;
      if (p === prev) return;
      if (p.tracks !== prev.tracks || p.masterVolume !== prev.masterVolume) this.audio.applyTracks(p.tracks, p.masterVolume);
      if (p.width !== prev.width || p.height !== prev.height) this.applySize();
      prev = p;
      this.dirty = true;
    });
    let prevUI = useUI.getState();
    useUI.subscribe((s) => {
      if (s.previewScale !== prevUI.previewScale) this.applySize();
      if (s.zebra !== prevUI.zebra || s.useProxies !== prevUI.useProxies) this.dirty = true;
      prevUI = s;
    });
    usePB.subscribe((s, o) => {
      if (s.time !== o.time && !s.playing) this.dirty = true;
    });
    requestAnimationFrame(this.tick);
  }

  applySize() {
    const p = getProject();
    let w: number;
    let h: number;
    if (this.sizeOverride) {
      w = this.sizeOverride.w;
      h = this.sizeOverride.h;
    } else {
      const s = useUI.getState().previewScale;
      w = p.width * s;
      h = p.height * s;
    }
    w = Math.max(64, Math.round(w / 2) * 2);
    h = Math.max(64, Math.round(h / 2) * 2);
    this.comp.projW = p.width;
    this.comp.resize(w, h);
    for (const c of this.gens.values()) {
      c.width = w;
      c.height = h;
    }
    this.dirty = true;
  }

  endTime() {
    return this.playEnd ?? projectDuration(getProject());
  }

  /* ---------- transport ---------- */
  async play(rate = 1) {
    this.audio.resume();
    const pb = usePB.getState();
    const end = this.endTime();
    let t = pb.time;
    if (t >= end - 0.02 && !this.exporting) t = 0;
    usePB.setState({ playing: true, rate, time: t });
  }
  pause() {
    usePB.setState({ playing: false });
    this.dirty = true;
  }
  toggle() {
    if (usePB.getState().playing) this.pause();
    else this.play(1);
  }
  seek(t: number) {
    usePB.setState({ time: Math.max(0, t) });
    this.dirty = true;
  }
  step(frames: number) {
    const fps = getProject().fps;
    this.pause();
    this.seek(Math.max(0, Math.round(usePB.getState().time * fps) / fps + frames / fps));
  }
  shuttle(dir: -1 | 1) {
    const pb = usePB.getState();
    let r = pb.playing ? pb.rate : 0;
    if (dir > 0) r = r > 0 ? Math.min(8, r * 2) : 1;
    else r = r < 0 ? Math.max(-8, r * 2) : -1;
    this.audio.resume();
    usePB.setState({ playing: true, rate: r });
  }

  private tick = (ts: number) => {
    requestAnimationFrame(this.tick);
    const dt = Math.min(0.1, (ts - (this.lastTs || ts)) / 1000);
    this.lastTs = ts;
    const pb = usePB.getState();
    if (pb.playing) {
      let t = pb.time + dt * pb.rate;
      const end = this.endTime();
      if (t >= end) {
        if (useUI.getState().loop && !this.exporting) t = this.playStart;
        else {
          t = end;
          usePB.setState({ time: t, playing: false });
          this.dirty = true;
          const cb = this.onEnded;
          if (cb) setTimeout(cb, 0);
        }
      } else if (t < 0) {
        t = 0;
        usePB.setState({ playing: false });
      }
      if (usePB.getState().playing) usePB.setState({ time: t });
      this.dirty = true;
    }
    if (this.dirty) {
      this.dirty = false;
      try {
        this.renderFrame(usePB.getState().time);
      } catch (e) {
        console.error(e);
      }
      this.frames++;
    }
    if (ts - this.fpsT > 1000) {
      this.fps = this.frames;
      this.frames = 0;
      this.fpsT = ts;
    }
    this.audio.tick(usePB.getState().playing);
    if (ts - this.lastGC > 1500) {
      this.lastGC = ts;
      this.gc(usePB.getState().time);
    }
  };

  /* ---------- elements ---------- */
  private mediaUrl(mediaId: string): string | undefined {
    const rt = runtime.get(mediaId);
    if (!rt) return undefined;
    const m = getProject().media.find((x) => x.id === mediaId);
    if (useUI.getState().useProxies && rt.proxyUrl && m?.kind === 'video') return rt.proxyUrl;
    return rt.url;
  }

  private ensureEl(c: Clip, chain: string): El | null {
    if (!c.mediaId) return null;
    const url = this.mediaUrl(c.mediaId);
    if (!url) return null;
    let e = this.els.get(c.id);
    if (!e) {
      const el = document.createElement('video');
      el.preload = 'auto';
      el.playsInline = true;
      el.addEventListener('seeked', () => (this.dirty = true));
      el.addEventListener('loadeddata', () => (this.dirty = true));
      el.src = url;
      e = { el, src: url, gain: null, chain, last: 0 };
      this.els.set(c.id, e);
    } else if (e.src !== url) {
      const t = e.el.currentTime;
      e.el.src = url;
      e.src = url;
      e.el.currentTime = t;
    }
    if (!e.gain || e.chain !== chain) {
      e.gain = this.audio.attach(e.el, chain);
      e.chain = chain;
    }
    e.last = performance.now();
    return e;
  }

  private gc(t: number) {
    const clips = new Map<string, Clip>();
    const walk = (cs: Clip[]) =>
      cs.forEach((c) => {
        clips.set(c.id, c);
        if (c.nested) walk(c.nested.clips);
      });
    walk(getProject().clips);
    for (const [id, e] of this.els) {
      const c = clips.get(id);
      const far = !c || c.start - 8 > t || c.start + c.dur + 8 < t;
      if (far && !this.used.has(id) && !this.exporting) {
        e.el.pause();
        this.audio.detach(e.el);
        this.comp.forget(e.el);
        e.el.removeAttribute('src');
        e.el.load();
        this.els.delete(id);
      }
    }
    for (const [id, cv] of this.gens) {
      if (!clips.has(id)) {
        this.comp.forget(cv);
        this.gens.delete(id);
      }
    }
  }

  private genCanvas(c: Clip) {
    let cv = this.gens.get(c.id);
    if (!cv) {
      cv = document.createElement('canvas');
      this.gens.set(c.id, cv);
    }
    if (cv.width !== this.comp.W || cv.height !== this.comp.H) {
      cv.width = this.comp.W;
      cv.height = this.comp.H;
    }
    return cv;
  }

  /* ---------- sync ---------- */
  private fade(c: Clip, lt: number) {
    let f = 1;
    if (c.fadeIn > 0) f = Math.min(f, clamp(lt / c.fadeIn, 0, 1));
    if (c.fadeOut > 0) f = Math.min(f, clamp((c.dur - lt) / c.fadeOut, 0, 1));
    return f;
  }

  private syncMedia(c: Clip, e: El, t: number, trackMuted = false) {
    const pb = usePB.getState();
    const lt = t - c.start;
    const m = getProject().media.find((x) => x.id === c.mediaId);
    const dur = m?.duration || 1e9;
    const target = clamp(c.in + lt * c.speed, 0, Math.max(0, dur - 0.04));
    this.used.add(c.id);
    const el = e.el;
    const inRange = lt >= 0 && lt <= c.dur;
    if (e.gain) {
      const vol = db2lin(paramValue(c, 'volume', clamp(lt, 0, c.dur)));
      const g = c.muted || trackMuted || !inRange ? 0 : vol * this.fade(c, lt);
      e.gain.gain.setTargetAtTime(g, this.audio.ctx.currentTime, 0.01);
    }
    if (!pb.playing || pb.rate < 0 || Math.abs(pb.rate) > 4) {
      if (!el.paused) el.pause();
      if (Math.abs(el.currentTime - target) > 0.02) el.currentTime = target;
    } else {
      const rate = clamp(c.speed * pb.rate, 0.0625, 16);
      if (el.playbackRate !== rate) el.playbackRate = rate;
      if (el.paused) {
        if (Math.abs(el.currentTime - target) > 0.05) el.currentTime = target;
        if (target < dur - 0.05) el.play().catch(() => null);
      } else if (Math.abs(el.currentTime - target) > 0.35) el.currentTime = target;
    }
  }

  private layerFor(c: Clip, t: number, chain: string, p: Project, depth: number): LayerItem | null {
    const lt = t - c.start;
    const params = resolveParams(c, clamp(lt, 0, c.dur));
    if (this.bypassGrade && !this.exporting) {
      for (const k of Object.keys(params)) {
        if (k.startsWith('c.') || k.startsWith('fx.')) params[k] = k === 'fx.glowR' ? 12 : 0;
      }
    }
    const opacity = (params.opacity / 100) * this.fade(c, lt);
    const base = { kind: 'layer' as const, p: params, clip: c, opacity, time: t, sw: this.comp.W, sh: this.comp.H, lut: c.lutId && !(this.bypassGrade && !this.exporting) ? getLut(c.lutId, p.luts) : null };
    if (c.kind === 'gen') {
      if (c.gen!.type === 'adjust') return { ...base, adjust: true };
      const cv = this.genCanvas(c);
      drawGen(cv, c, Math.max(0, lt));
      return { ...base, src: cv };
    }
    if (c.kind === 'nested' && c.nested && depth < 3) {
      const children = this.collect(c.nested.tracks, c.nested.clips, c.in + lt * c.speed, chain, depth + 1, p);
      return { ...base, children };
    }
    if (c.kind === 'media') {
      const m = p.media.find((x) => x.id === c.mediaId);
      if (!m || m.kind === 'audio') return null;
      if (m.kind === 'image') {
        const img = runtime.get(m.id)?.img;
        if (!img) return null;
        return { ...base, src: img, sw: img.naturalWidth, sh: img.naturalHeight };
      }
      const e = this.ensureEl(c, chain);
      if (!e) return null;
      const tm = p.tracks.find((x) => x.id === c.trackId);
      this.syncMedia(c, e, t, !!tm?.muted);
      const v = e.el;
      if (v.readyState < 2 && !this.imgs.has(v)) return null;
      if (v.readyState >= 2) this.imgs.add(v);
      return { ...base, src: v as TexSource, sw: v.videoWidth || 16, sh: v.videoHeight || 9 };
    }
    return null;
  }

  collect(tracks: Track[], clips: Clip[], t: number, chainOverride: string | undefined, depth: number, p: Project): RenderItem[] {
    const items: RenderItem[] = [];
    for (let i = tracks.length - 1; i >= 0; i--) {
      const tr = tracks[i];
      const chain = chainOverride ?? tr.id;
      const tc = clips.filter((c) => c.trackId === tr.id && !c.disabled).sort((a, b) => a.start - b.start);
      if (tr.kind === 'audio') {
        for (const c of tc) {
          if (t < c.start - 0.001 || t > c.start + c.dur) continue;
          if (c.kind === 'media') {
            const e = this.ensureEl(c, chain);
            if (e) this.syncMedia(c, e, t, tr.muted);
          } else if (c.kind === 'nested' && c.nested && depth < 3) this.collect(c.nested.tracks, c.nested.clips, c.in + (t - c.start) * c.speed, chain, depth + 1, p);
        }
        continue;
      }
      const handled = new Set<string>();
      const pend: { idx: number; item: RenderItem }[] = [];
      tc.forEach((c, k) => {
        const ti = c.transIn;
        if (!ti || ti.dur <= 0.01) return;
        const prev = k > 0 && Math.abs(tc[k - 1].start + tc[k - 1].dur - c.start) < 0.05 ? tc[k - 1] : null;
        const h = prev ? ti.dur / 2 : 0;
        const w0 = c.start - h;
        const w1 = prev ? c.start + h : c.start + ti.dur;
        if (t < w0 || t >= w1) return;
        const b = this.layerFor(c, t, chain, p, depth);
        const a = prev ? this.layerFor(prev, t, chain, p, depth) : null;
        handled.add(c.id);
        if (prev) handled.add(prev.id);
        pend.push({ idx: k, item: { kind: 'trans', a, b, type: ti.type, progress: (t - w0) / (w1 - w0), blend: c.blend } });
      });
      const out: { idx: number; item: RenderItem }[] = [...pend];
      tc.forEach((c, k) => {
        if (handled.has(c.id)) return;
        if (t < c.start || t >= c.start + c.dur) {
          // keep audio alive for hidden tracks
          return;
        }
        if (tr.hidden) {
          if (c.kind === 'media') {
            const e = this.ensureEl(c, chain);
            if (e) this.syncMedia(c, e, t, tr.muted);
          }
          return;
        }
        const l = this.layerFor(c, t, chain, p, depth);
        if (l) out.push({ idx: k, item: l });
      });
      out.sort((a, b) => a.idx - b.idx);
      for (const o of out) items.push(o.item);
    }
    return items;
  }

  /** warm up media that starts soon */
  private prepare(t: number) {
    const p = getProject();
    for (const c of p.clips) {
      if (c.kind !== 'media' || c.disabled) continue;
      const m = p.media.find((x) => x.id === c.mediaId);
      if (!m || m.kind === 'image') continue;
      if (c.start > t && c.start < t + 3) {
        const e = this.ensureEl(c, c.trackId);
        if (e && !this.used.has(c.id) && e.el.paused && Math.abs(e.el.currentTime - c.in) > 0.1) e.el.currentTime = c.in;
      }
    }
  }

  /** Deterministically seek all active video elements at time t before capturing an export frame */
  async prepareVideoForExport(t: number): Promise<void> {
    const p = getProject();
    const tasks: Promise<void>[] = [];
    for (const c of p.clips) {
      if (c.kind !== 'media' || c.disabled) continue;
      if (t < c.start - 0.02 || t > c.start + c.dur + 0.02) continue;
      const m = p.media.find((x) => x.id === c.mediaId);
      if (!m || m.kind !== 'video') continue;
      const e = this.ensureEl(c, c.trackId);
      if (!e) continue;
      const lt = clamp(t - c.start, 0, c.dur);
      const target = clamp(c.in + lt * c.speed, 0, Math.max(0, (m.duration || 1e9) - 0.04));
      const el = e.el;
      if (!el.paused) el.pause();
      if (Math.abs(el.currentTime - target) > 0.015 || el.readyState < 2) {
        tasks.push(
          new Promise<void>((res) => {
            let done = false;
            const fin = () => {
              if (done) return;
              done = true;
              el.removeEventListener('seeked', fin);
              el.removeEventListener('loadeddata', fin);
              res();
            };
            el.addEventListener('seeked', fin);
            el.addEventListener('loadeddata', fin);
            setTimeout(fin, 400);
            try {
              el.currentTime = target;
            } catch {
              fin();
            }
          })
        );
      }
    }
    if (tasks.length) await Promise.all(tasks);
  }

  renderFrame(t: number) {
    const p = getProject();
    const pb = usePB.getState();
    this.used.clear();
    this.comp.time = t;
    const items = this.collect(p.tracks, p.clips, t, undefined, 0, p);
    // audio-only sync for clips on tracks hidden handled in collect; pause the rest
    for (const [id, e] of this.els) if (!this.used.has(id) && !e.el.paused) e.el.pause();
    const now = performance.now();
    if (now - this.lastPrep > 500) {
      this.lastPrep = now;
      this.prepare(t);
    }
    const tm = { rec709: 0, 'hdr-aces': 1, hlg: 2, pq: 3 }[p.colorSpace] ?? 0;
    this.comp.render(items, { tm, zebra: useUI.getState().zebra && !this.exporting });
    void pb;
  }

  /** Sample the current frame into RGBA pixels (for scopes/analysis) */
  sampleFrame(w = 256, h = 144): ImageData {
    const c = this.scopeCanvas;
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(this.canvas, 0, 0, w, h);
    return ctx.getImageData(0, 0, w, h);
  }

  snapshotPNG(): Promise<Blob | null> {
    this.renderFrame(usePB.getState().time);
    return new Promise((res) => this.canvas.toBlob((b) => res(b), 'image/png'));
  }

  /** get a media element for analysis (separate from playback elements) */
  getMediaEl(clipId: string) {
    return this.els.get(clipId)?.el || null;
  }
}

let inst: Engine | null = null;
export function getEngine(): Engine {
  if (!inst) inst = new Engine();
  return inst;
}
export function engineIfReady() {
  return inst;
}
