import type { CurvePt, Curves } from '../types';

export interface LutData {
  size: number;
  data: Uint8Array; // RGBA
}

export const BUILTIN_LUTS: { id: string; name: string; fn: (r: number, g: number, b: number) => [number, number, number] }[] = [
  {
    id: 'builtin:tealorange',
    name: 'Teal & Orange',
    fn: (r, g, b) => {
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const sh = 1 - Math.min(1, l * 1.6);
      const hi = Math.min(1, Math.max(0, l - 0.35) * 1.6);
      return [r + hi * 0.1 - sh * 0.06, g + hi * 0.03 + sh * 0.03, b - hi * 0.1 + sh * 0.12];
    },
  },
  {
    id: 'builtin:bleach',
    name: 'Bleach Bypass',
    fn: (r, g, b) => {
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const f = (v: number) => v * 0.5 + (l < 0.5 ? 2 * l * v : 1 - 2 * (1 - l) * (1 - v)) * 0.5;
      return [f(r), f(g), f(b)];
    },
  },
  { id: 'builtin:warm', name: 'Warm Sunset', fn: (r, g, b) => [r * 1.08 + 0.02, g * 1.02, b * 0.88] },
  { id: 'builtin:cool', name: 'Cool Steel', fn: (r, g, b) => [r * 0.9, g * 1.0, b * 1.1 + 0.02] },
  {
    id: 'builtin:bw',
    name: 'Monochrome',
    fn: (r, g, b) => {
      const l = 0.3 * r + 0.59 * g + 0.11 * b;
      const s = l * l * (3 - 2 * l);
      const v = l * 0.5 + s * 0.5;
      return [v, v, v];
    },
  },
  {
    id: 'builtin:film',
    name: 'Kodak-ish Film',
    fn: (r, g, b) => {
      const c = (v: number) => 0.04 + v * 0.92 + Math.sin(v * Math.PI) * 0.03;
      return [c(r) * 1.04, c(g), c(b) * 0.95];
    },
  },
  { id: 'builtin:fade', name: 'Matte Fade', fn: (r, g, b) => [0.08 + r * 0.86, 0.08 + g * 0.86, 0.1 + b * 0.86] },
];

const cache = new Map<string, LutData>();

export function buildLut(fn: (r: number, g: number, b: number) => [number, number, number], size = 17): LutData {
  const data = new Uint8Array(size * size * size * 4);
  let i = 0;
  for (let bi = 0; bi < size; bi++)
    for (let gi = 0; gi < size; gi++)
      for (let ri = 0; ri < size; ri++) {
        const [r, g, b] = fn(ri / (size - 1), gi / (size - 1), bi / (size - 1));
        data[i++] = Math.max(0, Math.min(255, Math.round(r * 255)));
        data[i++] = Math.max(0, Math.min(255, Math.round(g * 255)));
        data[i++] = Math.max(0, Math.min(255, Math.round(b * 255)));
        data[i++] = 255;
      }
  return { size, data };
}

export function parseCube(text: string): LutData | null {
  let size = 0;
  let dmin = [0, 0, 0];
  let dmax = [1, 1, 1];
  const vals: number[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('LUT_3D_SIZE')) size = parseInt(line.split(/\s+/)[1]);
    else if (line.startsWith('DOMAIN_MIN')) dmin = line.split(/\s+/).slice(1).map(Number);
    else if (line.startsWith('DOMAIN_MAX')) dmax = line.split(/\s+/).slice(1).map(Number);
    else if (/^[-+\d.]/.test(line)) {
      const p = line.split(/\s+/).map(Number);
      if (p.length >= 3) vals.push(p[0], p[1], p[2]);
    }
  }
  if (!size || vals.length < size * size * size * 3) return null;
  const data = new Uint8Array(size ** 3 * 4);
  for (let i = 0; i < size ** 3; i++) {
    for (let c = 0; c < 3; c++) {
      const v = (vals[i * 3 + c] - dmin[c]) / (dmax[c] - dmin[c] || 1);
      data[i * 4 + c] = Math.max(0, Math.min(255, Math.round(v * 255)));
    }
    data[i * 4 + 3] = 255;
  }
  return { size, data };
}

export function getLut(id: string | undefined, luts: Record<string, { name: string; text: string }>): LutData | null {
  if (!id) return null;
  const hit = cache.get(id);
  if (hit) return hit;
  let l: LutData | null = null;
  const b = BUILTIN_LUTS.find((x) => x.id === id);
  if (b) l = buildLut(b.fn);
  else if (luts[id]) l = parseCube(luts[id].text);
  if (l) cache.set(id, l);
  return l;
}

export const identityCurve = (): CurvePt[] => [
  { x: 0, y: 0 },
  { x: 1, y: 1 },
];
export const defaultCurves = (): Curves => ({ m: identityCurve(), r: identityCurve(), g: identityCurve(), b: identityCurve() });

export function isIdentityCurve(p: CurvePt[]) {
  return p.length === 2 && p[0].x === 0 && p[0].y === 0 && p[1].x === 1 && p[1].y === 1;
}
export function curvesAreIdentity(c?: Curves) {
  return !c || (isIdentityCurve(c.m) && isIdentityCurve(c.r) && isIdentityCurve(c.g) && isIdentityCurve(c.b));
}

/** monotone cubic interpolation (Fritsch–Carlson) sampled at n points */
export function curveLookup(pts: CurvePt[], n = 256): Float32Array {
  const p = [...pts].sort((a, b) => a.x - b.x);
  const out = new Float32Array(n);
  const m = p.length;
  if (m < 2) {
    for (let i = 0; i < n; i++) out[i] = i / (n - 1);
    return out;
  }
  const dx: number[] = [];
  const sl: number[] = [];
  for (let i = 0; i < m - 1; i++) {
    dx.push(Math.max(p[i + 1].x - p[i].x, 1e-6));
    sl.push((p[i + 1].y - p[i].y) / dx[i]);
  }
  const t: number[] = [sl[0]];
  for (let i = 1; i < m - 1; i++) t.push(sl[i - 1] * sl[i] <= 0 ? 0 : (sl[i - 1] + sl[i]) / 2);
  t.push(sl[m - 2]);
  for (let i = 0; i < m - 1; i++) {
    if (sl[i] === 0) {
      t[i] = 0;
      t[i + 1] = 0;
    } else {
      const a = t[i] / sl[i];
      const b = t[i + 1] / sl[i];
      const s = a * a + b * b;
      if (s > 9) {
        const k = 3 / Math.sqrt(s);
        t[i] = k * a * sl[i];
        t[i + 1] = k * b * sl[i];
      }
    }
  }
  for (let k = 0; k < n; k++) {
    const x = k / (n - 1);
    let v: number;
    if (x <= p[0].x) v = p[0].y;
    else if (x >= p[m - 1].x) v = p[m - 1].y;
    else {
      let i = 0;
      while (i < m - 2 && p[i + 1].x < x) i++;
      const h = dx[i];
      const s = (x - p[i].x) / h;
      const s2 = s * s;
      const s3 = s2 * s;
      v = (2 * s3 - 3 * s2 + 1) * p[i].y + (s3 - 2 * s2 + s) * h * t[i] + (-2 * s3 + 3 * s2) * p[i + 1].y + (s3 - s2) * h * t[i + 1];
    }
    out[k] = Math.max(0, Math.min(1, v));
  }
  return out;
}

export function buildCurveTexData(c: Curves): Uint8Array {
  const r = curveLookup(c.r);
  const g = curveLookup(c.g);
  const b = curveLookup(c.b);
  const m = curveLookup(c.m);
  const d = new Uint8Array(256 * 4);
  for (let i = 0; i < 256; i++) {
    d[i * 4] = Math.round(r[i] * 255);
    d[i * 4 + 1] = Math.round(g[i] * 255);
    d[i * 4 + 2] = Math.round(b[i] * 255);
    d[i * 4 + 3] = Math.round(m[i] * 255);
  }
  return d;
}
