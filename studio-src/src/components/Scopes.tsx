import { useEffect, useRef, useState } from 'react';
import { getEngine } from '../engine/engine';
import { useProject } from '../store';

type View = 'all' | 'wave' | 'parade' | 'vector' | 'hist';
const CW = 320;
const CH = 200;

function drawWave(ctx: CanvasRenderingContext2D, img: ImageData) {
  const cnt = new Float32Array(CW * CH);
  const { width: w, height: h, data: d } = img;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const l = (d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722) / 255;
      const py = Math.min(CH - 1, Math.floor((1 - l) * (CH - 1)));
      const px = Math.floor((x / w) * CW);
      cnt[py * CW + px] += 1;
    }
  const out = ctx.createImageData(CW, CH);
  for (let i = 0; i < cnt.length; i++) {
    const v = Math.min(255, cnt[i] * 55);
    out.data[i * 4] = v * 0.35;
    out.data[i * 4 + 1] = v;
    out.data[i * 4 + 2] = v * 0.5;
    out.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
  grat(ctx);
}
function grat(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '9px monospace';
  for (let i = 0; i <= 4; i++) {
    const y = (1 - i / 4) * (CH - 1) + 0.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CW, y);
    ctx.stroke();
    ctx.fillText(String(i * 25), 2, Math.min(CH - 2, y + 10));
  }
}
function drawParade(ctx: CanvasRenderingContext2D, img: ImageData) {
  const cnt = [new Float32Array(CW * CH), new Float32Array(CW * CH), new Float32Array(CW * CH)];
  const { width: w, height: h, data: d } = img;
  const sec = Math.floor(CW / 3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const px = Math.floor((x / w) * sec);
      for (let c = 0; c < 3; c++) cnt[c][Math.min(CH - 1, Math.floor((1 - d[i + c] / 255) * (CH - 1))) * CW + px + c * sec] += 1;
    }
  const out = ctx.createImageData(CW, CH);
  for (let c = 0; c < 3; c++)
    for (let i = 0; i < CW * CH; i++) {
      const v = Math.min(255, cnt[c][i] * 70);
      if (v > 0) {
        out.data[i * 4 + c] = Math.max(out.data[i * 4 + c], v);
        out.data[i * 4 + (c === 0 ? 1 : 0)] = Math.max(out.data[i * 4 + (c === 0 ? 1 : 0)], v * 0.15);
      }
    }
  for (let i = 3; i < out.data.length; i += 4) out.data[i] = 255;
  ctx.putImageData(out, 0, 0);
  grat(ctx);
}
function drawVector(ctx: CanvasRenderingContext2D, img: ImageData) {
  const S = 200;
  const cnt = new Float32Array(S * S);
  const { width: w, height: h, data: d } = img;
  for (let y = 0; y < h; y += 1)
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4;
      const r = d[i] / 255;
      const g = d[i + 1] / 255;
      const b = d[i + 2] / 255;
      const cb = -0.1146 * r - 0.3854 * g + 0.5 * b;
      const cr = 0.5 * r - 0.4542 * g - 0.0458 * b;
      const px = Math.floor(S / 2 + cb * 2 * (S / 2 - 6) * 1.0);
      const py = Math.floor(S / 2 - cr * 2 * (S / 2 - 6) * 1.0);
      if (px >= 0 && px < S && py >= 0 && py < S) cnt[py * S + px] += 1;
    }
  ctx.fillStyle = '#05070a';
  ctx.fillRect(0, 0, CW, CH);
  const out = ctx.createImageData(S, S);
  for (let i = 0; i < cnt.length; i++) {
    const v = Math.min(255, cnt[i] * 60);
    out.data[i * 4] = v * 0.4;
    out.data[i * 4 + 1] = v;
    out.data[i * 4 + 2] = v * 0.7;
    out.data[i * 4 + 3] = v > 0 ? 255 : 0;
  }
  const tmp = document.createElement('canvas');
  tmp.width = S;
  tmp.height = S;
  tmp.getContext('2d')!.putImageData(out, 0, 0);
  const ox = (CW - S) / 2;
  ctx.drawImage(tmp, ox, 0);
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  for (const r of [0.33, 0.66, 1]) {
    ctx.beginPath();
    ctx.arc(ox + S / 2, S / 2, (S / 2 - 6) * r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(ox + S / 2, 0);
  ctx.lineTo(ox + S / 2, S);
  ctx.moveTo(ox, S / 2);
  ctx.lineTo(ox + S, S / 2);
  ctx.stroke();
  // skin tone line
  ctx.strokeStyle = 'rgba(251,191,36,0.7)';
  ctx.beginPath();
  ctx.moveTo(ox + S / 2, S / 2);
  ctx.lineTo(ox + S / 2 - (S / 2 - 6) * 0.62, S / 2 - (S / 2 - 6) * 0.78);
  ctx.stroke();
  // color targets
  const tg: [string, number, number, number][] = [['R', 1, 0, 0], ['Y', 1, 1, 0], ['G', 0, 1, 0], ['C', 0, 1, 1], ['B', 0, 0, 1], ['M', 1, 0, 1]];
  ctx.font = '9px monospace';
  for (const [n, r, g, b] of tg) {
    const cb = -0.1146 * r - 0.3854 * g + 0.5 * b;
    const cr = 0.5 * r - 0.4542 * g - 0.0458 * b;
    const px = ox + S / 2 + cb * 2 * (S / 2 - 6) * 0.75;
    const py = S / 2 - cr * 2 * (S / 2 - 6) * 0.75;
    ctx.strokeStyle = `rgb(${r * 255},${g * 255},${b * 255})`;
    ctx.strokeRect(px - 5, py - 5, 10, 10);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fillText(n, px - 3, py - 8);
  }
}
function drawHist(ctx: CanvasRenderingContext2D, img: ImageData) {
  const hr = new Float32Array(256);
  const hg = new Float32Array(256);
  const hb = new Float32Array(256);
  const hl = new Float32Array(256);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    hr[d[i]]++;
    hg[d[i + 1]]++;
    hb[d[i + 2]]++;
    hl[Math.round(d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722)]++;
  }
  let mx = 1;
  for (let i = 2; i < 254; i++) mx = Math.max(mx, hr[i], hg[i], hb[i], hl[i]);
  ctx.fillStyle = '#05070a';
  ctx.fillRect(0, 0, CW, CH);
  ctx.globalCompositeOperation = 'lighter';
  const draw = (h: Float32Array, col: string) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, CH);
    for (let i = 0; i < 256; i++) ctx.lineTo((i / 255) * CW, CH - Math.min(1, h[i] / mx) * (CH - 6));
    ctx.lineTo(CW, CH);
    ctx.fill();
  };
  draw(hr, 'rgba(255,40,40,0.55)');
  draw(hg, 'rgba(40,255,40,0.55)');
  draw(hb, 'rgba(60,90,255,0.6)');
  draw(hl, 'rgba(200,200,200,0.25)');
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo((i / 4) * CW, 0);
    ctx.lineTo((i / 4) * CW, CH);
    ctx.stroke();
  }
}

const DRAW: Record<string, (c: CanvasRenderingContext2D, i: ImageData) => void> = { wave: drawWave, parade: drawParade, vector: drawVector, hist: drawHist };
const NAMES: Record<string, string> = { wave: 'Waveform', parade: 'RGB Parade', vector: 'Vectorscope', hist: 'Histogram' };

export function Scopes() {
  const [view, setView] = useState<View>('all');
  const refs = useRef<Record<string, HTMLCanvasElement | null>>({});
  const cs = useProject((s) => s.project.colorSpace);
  useEffect(() => {
    const eng = getEngine();
    const tick = () => {
      const img = eng.sampleFrame(160, 90);
      for (const k of Object.keys(DRAW)) {
        const cv = refs.current[k];
        if (!cv) continue;
        const ctx = cv.getContext('2d')!;
        DRAW[k](ctx, img);
      }
    };
    tick();
    const i = setInterval(tick, 120);
    return () => clearInterval(i);
  }, [view]);
  const show = view === 'all' ? Object.keys(DRAW) : [view];
  return (
    <div className="p-2 flex flex-col gap-2">
      <div className="flex gap-1 flex-wrap">
        {(['all', 'wave', 'parade', 'vector', 'hist'] as View[]).map((v) => (
          <button key={v} className={`btn sm ${view === v ? 'on' : ''}`} onClick={() => setView(v)}>
            {v === 'all' ? 'All' : NAMES[v]}
          </button>
        ))}
      </div>
      <div className={view === 'all' ? 'grid grid-cols-2 gap-2' : ''}>
        {show.map((k) => (
          <div key={k} className="relative rounded overflow-hidden" style={{ border: '1px solid var(--line)' }}>
            <canvas ref={(el) => { refs.current[k] = el; }} width={CW} height={CH} style={{ width: '100%', display: 'block', background: '#05070a' }} />
            <span className="absolute left-1 top-1 text-[9px] text-white/60 uppercase tracking-wider">{NAMES[k]}</span>
          </div>
        ))}
      </div>
      <div className="lbl">
        {cs === 'rec709' ? 'Scopes show the program output (Rec.709 0–100 IRE).' : 'HDR mode: scopes show the tone-mapped SDR preview of the HDR pipeline.'}
      </div>
    </div>
  );
}
