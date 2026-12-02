import type { Clip } from '../types';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOutBack = (t: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function seeded(i: number, k: number) {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    const words = para.split(' ');
    let line = '';
    for (const w of words) {
      const t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) {
        out.push(line);
        line = w;
      } else line = t;
    }
    out.push(line);
  }
  return out;
}

function drawText(ctx: CanvasRenderingContext2D, W: number, H: number, p: Record<string, any>, lt: number, dur: number) {
  const sc = H / 1080;
  const size = p.size * sc;
  ctx.font = `${p.weight} ${size}px ${p.font}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const lines = wrap(ctx, String(p.text || ''), W * 0.86);
  const lh = size * 1.18;
  const totalH = lines.length * lh;
  const anim: string = p.anim || 'none';
  const animDur = Math.max(0.05, p.animDur || 0.5);
  const stagger = p.stagger ?? 0.04;
  let outA = 1;
  if (p.animOut === 'fade') outA = clamp01((dur - lt) / animDur);
  const spacing = (p.spacing || 0) * sc;
  // block background
  if (p.bg) {
    let maxW = 0;
    for (const l of lines) maxW = Math.max(maxW, ctx.measureText(l).width + spacing * l.length);
    ctx.save();
    ctx.globalAlpha = outA * (anim === 'none' ? 1 : clamp01(lt / animDur));
    ctx.fillStyle = p.bg;
    rr(ctx, W / 2 - maxW / 2 - size * 0.4, H / 2 - totalH / 2 - size * 0.15, maxW + size * 0.8, totalH + size * 0.3, size * 0.25);
    ctx.fill();
    ctx.restore();
  }
  let charIndex = 0;
  const totalChars = lines.reduce((a, l) => a + l.length, 0);
  lines.forEach((line, li) => {
    const widths = [...line].map((ch) => ctx.measureText(ch).width + spacing);
    const lw = anim === 'none' || anim === 'fade' ? ctx.measureText(line).width + spacing * line.length : widths.reduce((a, b) => a + b, 0);
    const startX = p.align === 'left' ? W * 0.07 : p.align === 'right' ? W * 0.93 - lw : W / 2 - lw / 2;
    const y = H / 2 - totalH / 2 + lh * li + lh / 2;
    const drawStr = (s: string, x: number, yy: number) => {
      if (p.shadow) {
        ctx.shadowColor = 'rgba(0,0,0,0.55)';
        ctx.shadowBlur = size * 0.15;
        ctx.shadowOffsetY = size * 0.05;
      }
      if (p.strokeW > 0) {
        ctx.lineWidth = p.strokeW * sc * 2;
        ctx.strokeStyle = p.stroke;
        ctx.lineJoin = 'round';
        ctx.strokeText(s, x, yy);
      }
      ctx.fillStyle = p.color;
      ctx.fillText(s, x, yy);
      ctx.shadowColor = 'transparent';
    };
    if (anim === 'none' || anim === 'fade' || anim === 'karaoke') {
      ctx.globalAlpha = outA * (anim === 'fade' ? clamp01(lt / animDur) : 1);
      if (anim === 'karaoke') {
        const words = line.split(/\s+/).filter(Boolean);
        const activeIdx = Math.min(words.length - 1, Math.floor((lt / Math.max(0.1, dur)) * words.length));
        let wx = startX;
        words.forEach((word, wi) => {
          const piece = wi < words.length - 1 ? `${word} ` : word;
          const pw = ctx.measureText(piece).width;
          if (wi === activeIdx) {
            ctx.save();
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(wx - 4 * sc, y - size * 0.56, pw + 4 * sc, size * 1.12);
            ctx.fillStyle = '#111827';
            ctx.fillText(piece, wx, y);
            ctx.restore();
          } else {
            drawStr(piece, wx, y);
          }
          wx += pw;
        });
      } else if (spacing === 0) drawStr(line, startX, y);
      else {
        let x = startX;
        [...line].forEach((ch, i) => {
          drawStr(ch, x, y);
          x += widths[i];
        });
      }
      ctx.globalAlpha = 1;
      charIndex += line.length;
      return;
    }
    let x = startX;
    [...line].forEach((ch, i) => {
      const idx = charIndex++;
      const tt = clamp01((lt - idx * stagger) / animDur);
      let a = tt;
      let dx = 0;
      let dy = 0;
      let s = 1;
      if (anim === 'typewriter') {
        a = lt >= (idx / Math.max(1, totalChars)) * Math.min(dur * 0.6, totalChars * stagger * 3) ? 1 : 0;
      } else if (anim === 'pop') {
        s = 0.2 + 0.8 * easeOutBack(tt);
      } else if (anim === 'slideUp') {
        dy = (1 - easeOutCubic(tt)) * size * 0.6;
      } else if (anim === 'slideLeft') {
        dx = (1 - easeOutCubic(tt)) * size * 1.5;
      } else if (anim === 'wave') {
        a = 1;
        dy = Math.sin(lt * 4 + idx * 0.5) * size * 0.12;
      } else if (anim === 'bounce') {
        dy = -Math.abs(Math.sin(Math.min(1, tt) * Math.PI * 2)) * size * 0.4 * (1 - tt);
      }
      if (a <= 0) {
        x += widths[i];
        return;
      }
      ctx.save();
      ctx.globalAlpha = a * outA;
      const cx = x + widths[i] / 2;
      ctx.translate(cx + dx, y + dy);
      ctx.scale(s, s);
      drawStr(ch, -widths[i] / 2, 0);
      ctx.restore();
      x += widths[i];
    });
  });
  ctx.globalAlpha = 1;
}

function drawShape(ctx: CanvasRenderingContext2D, W: number, H: number, p: Record<string, any>, lt: number) {
  const sc = H / 1080;
  const t = clamp01(lt / Math.max(0.05, p.animDur || 0.5));
  const s = p.anim === 'pop' ? easeOutBack(t) : p.anim === 'fade' ? 1 : 1;
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(Math.max(0.001, s), Math.max(0.001, s));
  ctx.globalAlpha = p.anim === 'fade' ? t : clamp01(t * 3);
  const w = p.w * sc;
  const h = p.h * sc;
  ctx.fillStyle = p.fill;
  ctx.strokeStyle = p.stroke;
  ctx.lineWidth = (p.strokeW || 0) * sc;
  if (p.shape === 'ellipse') {
    ctx.beginPath();
    ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (p.shape === 'line') {
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0);
    ctx.lineTo(w / 2, 0);
    ctx.lineWidth = Math.max(2, h * 0.05);
    ctx.strokeStyle = p.fill;
    ctx.stroke();
    ctx.restore();
    return;
  } else if (p.shape === 'rect') {
    ctx.beginPath();
    ctx.rect(-w / 2, -h / 2, w, h);
  } else rr(ctx, -w / 2, -h / 2, w, h, (p.radius || 24) * sc);
  ctx.fill();
  if (p.strokeW > 0) ctx.stroke();
  ctx.restore();
}

function drawLower(ctx: CanvasRenderingContext2D, W: number, H: number, p: Record<string, any>, lt: number, dur: number) {
  const sc = H / 1080;
  const d = p.animDur || 0.6;
  const tin = easeOutCubic(clamp01(lt / d));
  const tout = easeOutCubic(clamp01((dur - lt) / (d * 0.8)));
  const k = Math.min(tin, tout);
  const x0 = W * 0.06;
  const y0 = H * 0.74;
  const bw = 640 * sc;
  ctx.save();
  ctx.globalAlpha = clamp01(k * 2);
  ctx.translate(-(1 - k) * (bw + x0), 0);
  ctx.fillStyle = 'rgba(10,10,18,0.82)';
  rr(ctx, x0, y0, bw, 150 * sc, 14 * sc);
  ctx.fill();
  ctx.fillStyle = p.color;
  rr(ctx, x0, y0, 12 * sc, 150 * sc, 6 * sc);
  ctx.fill();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = p.textColor;
  ctx.font = `800 ${58 * sc}px Inter, system-ui, sans-serif`;
  ctx.fillText(p.name, x0 + 44 * sc, y0 + 52 * sc);
  ctx.fillStyle = p.color;
  ctx.font = `600 ${36 * sc}px Inter, system-ui, sans-serif`;
  ctx.fillText(p.title, x0 + 44 * sc, y0 + 108 * sc);
  ctx.restore();
}

function drawGradient(ctx: CanvasRenderingContext2D, W: number, H: number, p: Record<string, any>, lt: number) {
  const a = ((p.angle || 0) * Math.PI) / 180 + lt * (p.speed || 0.3) * 0.5;
  const cx = W / 2;
  const cy = H / 2;
  const r = Math.hypot(W, H) / 2;
  const g = ctx.createLinearGradient(cx - Math.cos(a) * r, cy - Math.sin(a) * r, cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  g.addColorStop(0, p.c1);
  g.addColorStop(0.5, p.c2);
  g.addColorStop(1, p.c3);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 4; i++) {
    const bx = W * (0.5 + 0.38 * Math.sin(lt * (p.speed || 0.3) * (0.6 + i * 0.3) + i * 1.7));
    const by = H * (0.5 + 0.34 * Math.cos(lt * (p.speed || 0.3) * (0.5 + i * 0.25) + i * 2.3));
    const br = Math.min(W, H) * (0.35 + 0.1 * i);
    const rg = ctx.createRadialGradient(bx, by, 0, bx, by, br);
    const col = [p.c1, p.c2, p.c3, '#ffffff'][i % 4];
    rg.addColorStop(0, col + (i === 3 ? '33' : '88'));
    rg.addColorStop(1, col + '00');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawBars(ctx: CanvasRenderingContext2D, W: number, H: number, lt: number) {
  const cols = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'];
  const bw = W / 7;
  cols.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(i * bw, 0, bw + 1, H * 0.68);
  });
  const c2 = ['#0000c0', '#131313', '#c000c0', '#131313', '#00c0c0', '#131313', '#c0c0c0'];
  c2.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(i * bw, H * 0.68, bw + 1, H * 0.08);
  });
  const c3 = ['#00214c', '#ffffff', '#32006a', '#131313', '#090909', '#131313', '#1d1d1d'];
  c3.forEach((c, i) => {
    const w = i < 4 ? bw * 1.25 : bw * 0.8;
    const x = i < 4 ? i * bw * 1.25 : W * 0.714 + (i - 4) * bw * 0.8;
    ctx.fillStyle = c;
    ctx.fillRect(x, H * 0.76, w + 1, H * 0.24);
  });
  ctx.fillStyle = '#fff';
  ctx.fillRect(((lt * 0.2) % 1) * W, H * 0.9, 24, 24);
}

function drawParticles(ctx: CanvasRenderingContext2D, W: number, H: number, p: Record<string, any>, lt: number) {
  if (p.bg && p.bg !== 'transparent') {
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);
  }
  const sc = H / 1080;
  ctx.fillStyle = p.color;
  for (let i = 0; i < p.count; i++) {
    const x0 = seeded(i, 1);
    const y0 = seeded(i, 2);
    const v = 0.02 + seeded(i, 3) * 0.06;
    const dir = seeded(i, 4) * Math.PI * 2;
    const x = (((x0 + Math.cos(dir) * v * lt * p.speed) % 1) + 1) % 1;
    const y = (((y0 - Math.abs(Math.sin(dir)) * v * lt * p.speed) % 1) + 1) % 1;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(lt * (1 + seeded(i, 5) * 2) + i));
    ctx.globalAlpha = tw * (0.3 + 0.7 * seeded(i, 6));
    ctx.beginPath();
    ctx.arc(x * W, y * H, p.size * sc * (0.3 + seeded(i, 7)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawCountdown(ctx: CanvasRenderingContext2D, W: number, H: number, p: Record<string, any>, lt: number) {
  const sc = H / 1080;
  const n = Math.max(0, Math.ceil(p.from - lt));
  const frac = 1 - (lt % 1);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = p.color;
  ctx.strokeStyle = p.color;
  ctx.font = `800 ${p.size * sc}px Inter, system-ui, sans-serif`;
  ctx.globalAlpha = 0.4 + 0.6 * frac;
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(1 + (1 - frac) * 0.15, 1 + (1 - frac) * 0.15);
  ctx.fillText(String(n), 0, 0);
  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 8 * sc;
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, p.size * sc * 0.75, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
  ctx.stroke();
}

function drawProgress(ctx: CanvasRenderingContext2D, W: number, H: number, p: Record<string, any>, lt: number, dur: number) {
  const h = (p.h || 14) * (H / 1080);
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, H - h, W, h);
  ctx.fillStyle = p.color;
  ctx.fillRect(0, H - h, W * clamp01(lt / dur), h);
}

export function drawGen(canvas: HTMLCanvasElement, clip: Clip, lt: number) {
  const ctx = canvas.getContext('2d')!;
  const W = canvas.width;
  const H = canvas.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.globalAlpha = 1;
  const g = clip.gen!;
  const p = g.p;
  switch (g.type) {
    case 'text':
    case 'subtitle':
      drawText(ctx, W, H, p, lt, clip.dur);
      break;
    case 'shape':
      drawShape(ctx, W, H, p, lt);
      break;
    case 'lower':
      drawLower(ctx, W, H, p, lt, clip.dur);
      break;
    case 'gradient':
      drawGradient(ctx, W, H, p, lt);
      break;
    case 'matte':
      ctx.fillStyle = p.color;
      ctx.fillRect(0, 0, W, H);
      break;
    case 'bars':
      drawBars(ctx, W, H, lt);
      break;
    case 'particles':
      drawParticles(ctx, W, H, p, lt);
      break;
    case 'countdown':
      drawCountdown(ctx, W, H, p, lt);
      break;
    case 'progress':
      drawProgress(ctx, W, H, p, lt, clip.dur);
      break;
  }
}
