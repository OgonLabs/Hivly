import type { Clip, Keyframe, Project } from '../types';
import { PARAM_KEYS, PARAM_MAP } from './params';

let counter = 0;
export const uid = (p = 'id') => `${p}_${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const db2lin = (db: number) => (db <= -60 ? 0 : Math.pow(10, db / 20));
export const lin2db = (l: number) => (l <= 1e-6 ? -120 : 20 * Math.log10(l));

export function fmtTC(t: number, fps = 30): string {
  if (!isFinite(t) || t < 0) t = 0;
  const total = Math.floor(t);
  const f = Math.min(Math.round((t - total) * fps), Math.round(fps) - 1);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(h)}:${p(m)}:${p(s)}:${p(f)}`;
}
export function fmtDur(t: number): string {
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
export function fmtBytes(n: number): string {
  if (n > 1e9) return (n / 1e9).toFixed(2) + ' GB';
  if (n > 1e6) return (n / 1e6).toFixed(1) + ' MB';
  return (n / 1e3).toFixed(0) + ' KB';
}

/** cubic-bezier easing with control points (x1,y1,x2,y2); returns y for given x */
export function bezierEase(u: number, h: [number, number, number, number]): number {
  const [x1, y1, x2, y2] = h;
  const bx = (s: number) => 3 * (1 - s) * (1 - s) * s * x1 + 3 * (1 - s) * s * s * x2 + s * s * s;
  const by = (s: number) => 3 * (1 - s) * (1 - s) * s * y1 + 3 * (1 - s) * s * s * y2 + s * s * s;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (bx(mid) < u) lo = mid;
    else hi = mid;
  }
  return by((lo + hi) / 2);
}

export const DEFAULT_H: [number, number, number, number] = [0.42, 0, 0.58, 1];

export function evalKf(kfs: Keyframe[], t: number): number {
  const n = kfs.length;
  if (t <= kfs[0].t) return kfs[0].v;
  if (t >= kfs[n - 1].t) return kfs[n - 1].v;
  let i = 0;
  while (i < n - 1 && kfs[i + 1].t <= t) i++;
  const a = kfs[i];
  const b = kfs[i + 1];
  const u = (t - a.t) / (b.t - a.t || 1);
  if (a.interp === 'hold') return a.v;
  if (a.interp === 'linear') return lerp(a.v, b.v, u);
  return lerp(a.v, b.v, bezierEase(u, a.h || DEFAULT_H));
}

export function paramValue(clip: Clip, key: string, lt: number): number {
  const k = clip.kf[key];
  if (k && k.length) return evalKf(k, lt);
  const v = clip.props[key];
  return v === undefined ? PARAM_MAP[key]?.def ?? 0 : v;
}

export function resolveParams(clip: Clip, lt: number): Record<string, number> {
  const out: Record<string, number> = {};
  for (const k of PARAM_KEYS) out[k] = paramValue(clip, k, lt);
  return out;
}

export function projectDuration(p: { clips: Clip[] }): number {
  let d = 0;
  for (const c of p.clips) d = Math.max(d, c.start + c.dur);
  return d;
}

export function sortKf(k: Keyframe[]) {
  k.sort((a, b) => a.t - b.t);
}

export function trackIndex(p: Project, id: string) {
  return p.tracks.findIndex((t) => t.id === id);
}

export function downloadBlob(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 2000);
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
export function rgbToHex(r: number, g: number, b: number): string {
  const f = (v: number) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0');
  return `#${f(r)}${f(g)}${f(b)}`;
}

export const ls = {
  get(k: string): string | null {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k: string, v: string) {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* ignore */
    }
  },
};
