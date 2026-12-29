import { ASPECT_PRESETS, BACKDROPS, mimeFromFormat } from './presets.js';

let heicPromise = null;
const supportedMimes = new Map();

function loadHeic2Any() {
  if (window.heic2any) return Promise.resolve(window.heic2any);
  if (!heicPromise) {
    heicPromise = new Promise((resolve, reject) => {
      const sc = document.createElement('script');
      sc.src = '/js/vendor/heic2any.min.js';
      sc.async = true;
      sc.onload = () => (window.heic2any ? resolve(window.heic2any) : reject(new Error('HEIC decoder failed to initialize')));
      sc.onerror = () => {
        heicPromise = null;
        reject(new Error('Could not load HEIC decoder'));
      };
      document.head.appendChild(sc);
    });
  }
  return heicPromise;
}

export async function isHeicFile(file) {
  const n = (file.name || '').toLowerCase();
  const t = (file.type || '').toLowerCase();
  if (t.includes('heic') || t.includes('heif') || /\.(heic|heif)$/.test(n)) return true;
  return false;
}

export function isSupportedImage(file) {
  const t = (file.type || '').toLowerCase();
  const n = (file.name || '').toLowerCase();
  return t.startsWith('image/') || /\.(png|jpe?g|webp|avif|gif|bmp|svg|heic|heif|ico)$/i.test(n);
}

function loadHtmlImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image'));
    img.src = url;
  });
}

export async function decodeImageFile(file) {
  let blob = file;
  let mime = file.type || 'image/png';
  if (await isHeicFile(file)) {
    const heic2any = await loadHeic2Any();
    const out = await heic2any({ blob: file, toType: 'image/png' });
    blob = Array.isArray(out) ? out[0] : out;
    mime = 'image/png';
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadHtmlImage(url);
    return { img, url, mime, width: img.naturalWidth || img.width, height: img.naturalHeight || img.height };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

export function checkMimeSupport(mime) {
  if (supportedMimes.has(mime)) return supportedMimes.get(mime);
  if (mime === 'image/png' || mime === 'image/jpeg') return true;
  const c = document.createElement('canvas');
  c.width = 2;
  c.height = 2;
  const ok = c.toDataURL(mime, 0.8).startsWith(`data:${mime}`);
  supportedMimes.set(mime, ok);
  return ok;
}

function anchorFrac(anchor) {
  const x = anchor[1] === 'l' ? 0 : anchor[1] === 'r' ? 1 : 0.5;
  const y = anchor[0] === 't' ? 0 : anchor[0] === 'b' ? 1 : 0.5;
  return [x, y];
}

function computeCrop(sw, sh, s) {
  const m = Math.max(0, Math.min(40, Number(s.cropMargin) || 0)) / 100;
  let x = Math.round(sw * m);
  let y = Math.round(sh * m);
  let w = Math.max(1, sw - x * 2);
  let h = Math.max(1, sh - y * 2);
  const preset = ASPECT_PRESETS.find(p => p.id === s.cropAspect);
  if (preset && preset.ratio > 0) {
    const cur = w / h;
    let nw = w;
    let nh = h;
    if (cur > preset.ratio) nw = Math.max(1, Math.round(h * preset.ratio));
    else nh = Math.max(1, Math.round(w / preset.ratio));
    const [ax, ay] = anchorFrac(s.cropAnchor || 'mc');
    x += Math.round((w - nw) * ax);
    y += Math.round((h - nh) * ay);
    w = nw;
    h = nh;
  }
  return { x, y, w, h };
}

function computeTargetSize(cw, ch, s) {
  let w = cw;
  let h = ch;
  const mode = s.resizeMode || 'off';
  const tw = Math.max(1, Math.round(Number(s.width) || cw));
  const th = Math.max(1, Math.round(Number(s.height) || ch));
  if (mode === 'percent') {
    const f = Math.max(5, Math.min(400, Number(s.percent) || 100)) / 100;
    w = Math.max(1, Math.round(cw * f));
    h = Math.max(1, Math.round(ch * f));
  } else if (mode === 'max-w') {
    if (!s.noUpscale || cw > tw) {
      w = tw;
      h = Math.max(1, Math.round((ch * tw) / cw));
    }
  } else if (mode === 'max-h') {
    if (!s.noUpscale || ch > th) {
      h = th;
      w = Math.max(1, Math.round((cw * th) / ch));
    }
  } else if (mode === 'exact') {
    if (s.fit === 'contain') {
      const k = Math.min(tw / cw, th / ch);
      const scale = s.noUpscale ? Math.min(1, k) : k;
      w = Math.max(1, Math.round(cw * scale));
      h = Math.max(1, Math.round(ch * scale));
    } else {
      w = tw;
      h = th;
    }
  }
  return { w, h };
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function applySharpen(ctx, w, h, amount) {
  if (amount <= 0 || w * h > 4500000) return;
  const k = Math.min(1, amount / 100) * 0.85;
  const img = ctx.getImageData(0, 0, w, h);
  const src = img.data;
  const out = new Uint8ClampedArray(src);
  const row = w * 4;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * row + x * 4;
      for (let c = 0; c < 3; c++) {
        const v = src[i + c] * (1 + 4 * k) - k * (src[i - 4 + c] + src[i + 4 + c] + src[i - row + c] + src[i + row + c]);
        out[i + c] = v < 0 ? 0 : v > 255 ? 255 : v;
      }
    }
  }
  img.data.set(out);
  ctx.putImageData(img, 0, 0);
}

function fillBackdrop(ctx, w, h, s, mime) {
  const bg = s.backdrop === 'custom' ? s.backdropColor : BACKDROPS[s.backdrop] || 'transparent';
  if (bg === 'transparent') {
    if (mime === 'image/jpeg') {
      ctx.fillStyle = s.matte || '#ffffff';
      ctx.fillRect(0, 0, w, h);
    }
    return;
  }
  if (bg.startsWith('linear-gradient')) {
    const cols = bg.match(/#[0-9a-f]{6}/gi) || ['#0f172a', '#334155'];
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, cols[0]);
    g.addColorStop(1, cols[1] || cols[0]);
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = bg;
  }
  ctx.fillRect(0, 0, w, h);
}

function drawWatermark(ctx, w, h, s, logoImg) {
  if (s.wmMode === 'off') return;
  const opacity = Math.max(0, Math.min(100, Number(s.wmOpacity) || 60)) / 100;
  const rad = ((Number(s.wmAngle) || 0) * Math.PI) / 180;
  const margin = Math.max(12, Math.round(Math.min(w, h) * 0.035));
  const [ax, ay] = anchorFrac(s.wmAnchor || 'br');
  ctx.save();
  ctx.globalAlpha = opacity;

  const paintAt = (cx, cy) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rad);
    if (s.wmMode === 'logo' && logoImg) {
      const lw = Math.max(16, Math.round((w * Math.max(2, Number(s.wmSize) || 12)) / 100));
      const lh = Math.max(8, Math.round((logoImg.naturalHeight / logoImg.naturalWidth) * lw));
      ctx.drawImage(logoImg, -lw / 2, -lh / 2, lw, lh);
    } else if (s.wmMode === 'text' && s.wmText) {
      const px = Math.max(10, Math.round((Math.min(w, h) * Math.max(1.5, Number(s.wmSize) || 5)) / 100));
      ctx.font = `700 ${px}px "Figtree Variable", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillText(s.wmText, 1, Math.max(1, Math.round(px * 0.05)));
      ctx.fillStyle = s.wmColor || '#ffffff';
      ctx.fillText(s.wmText, 0, 0);
    }
    ctx.restore();
  };

  if (s.wmTile) {
    const stepX = Math.max(120, Math.round(w / 3));
    const stepY = Math.max(90, Math.round(h / 3));
    for (let y = stepY / 2; y < h; y += stepY) {
      for (let x = stepX / 2; x < w; x += stepX) paintAt(x, y);
    }
  } else {
    let estW = 80;
    let estH = 24;
    if (s.wmMode === 'logo' && logoImg) {
      estW = Math.max(16, Math.round((w * Math.max(2, Number(s.wmSize) || 12)) / 100));
      estH = Math.max(8, Math.round((logoImg.naturalHeight / logoImg.naturalWidth) * estW));
    } else if (s.wmMode === 'text' && s.wmText) {
      const px = Math.max(10, Math.round((Math.min(w, h) * Math.max(1.5, Number(s.wmSize) || 5)) / 100));
      ctx.font = `700 ${px}px "Figtree Variable", system-ui, sans-serif`;
      estW = ctx.measureText(s.wmText).width;
      estH = px;
    }
    const cx = ax === 0 ? margin + estW / 2 : ax === 1 ? w - margin - estW / 2 : w / 2;
    const cy = ay === 0 ? margin + estH / 2 : ay === 1 ? h - margin - estH / 2 : h / 2;
    paintAt(cx, cy);
  }
  ctx.restore();
}

export function resolveOutputMime(requestedFmt, origMime) {
  const mime = mimeFromFormat(requestedFmt, origMime);
  return checkMimeSupport(mime) ? mime : 'image/webp';
}

export function computeOutputDims(item, settings, maxEdge = 0) {
  const s = { ...settings, rotate: ((settings.rotate || 0) + (item.overrideRotate || 0)) % 360, flipH: Boolean(settings.flipH) !== Boolean(item.overrideFlipH), flipV: Boolean(settings.flipV) !== Boolean(item.overrideFlipV) };
  const swapped = Math.abs(s.rotate) % 180 === 90;
  const rotW = swapped ? item.height : item.width;
  const rotH = swapped ? item.width : item.height;
  const crop = computeCrop(rotW, rotH, s);
  const target = computeTargetSize(crop.w, crop.h, s);
  const pad = Math.max(0, Math.round((Math.min(target.w, target.h) * (Number(s.padding) || 0)) / 100));
  let fw = target.w + pad * 2;
  let fh = target.h + pad * 2;
  if (maxEdge > 0 && Math.max(fw, fh) > maxEdge) {
    const k = maxEdge / Math.max(fw, fh);
    fw = Math.max(1, Math.round(fw * k));
    fh = Math.max(1, Math.round(fh * k));
  }
  return { w: fw, h: fh, fullW: target.w + pad * 2, fullH: target.h + pad * 2 };
}

export function renderEditedCanvas(item, settings, logoImg = null, maxEdge = 0) {
  const s = {
    ...settings,
    rotate: (((Number(settings.rotate) || 0) + (item.overrideRotate || 0)) % 360 + 360) % 360,
    flipH: Boolean(settings.flipH) !== Boolean(item.overrideFlipH),
    flipV: Boolean(settings.flipV) !== Boolean(item.overrideFlipV),
  };

  const swapped = s.rotate === 90 || s.rotate === 270;
  const rotW = swapped ? item.height : item.width;
  const rotH = swapped ? item.width : item.height;

  // Step 1: Rotate + flip + straighten onto intermediate canvas
  const step1 = document.createElement('canvas');
  step1.width = rotW;
  step1.height = rotH;
  const c1 = step1.getContext('2d');
  c1.save();
  c1.translate(rotW / 2, rotH / 2);
  if (s.flipH || s.flipV) c1.scale(s.flipH ? -1 : 1, s.flipV ? -1 : 1);
  const fine = Number(s.straighten) || 0;
  if (fine !== 0) {
    const rad = (Math.abs(fine) * Math.PI) / 180;
    const zoom = Math.cos(rad) + Math.sin(rad) * Math.max(rotW / rotH, rotH / rotW);
    c1.scale(zoom, zoom);
  }
  c1.rotate(((s.rotate + fine) * Math.PI) / 180);
  c1.drawImage(item.img, -item.width / 2, -item.height / 2, item.width, item.height);
  c1.restore();

  // Step 2: Crop & resize
  const crop = computeCrop(rotW, rotH, s);
  const target = computeTargetSize(crop.w, crop.h, s);
  const padFull = Math.max(0, Math.round((Math.min(target.w, target.h) * (Number(s.padding) || 0)) / 100));
  const fullW = target.w + padFull * 2;
  const fullH = target.h + padFull * 2;
  const scale = maxEdge > 0 && Math.max(fullW, fullH) > maxEdge ? maxEdge / Math.max(fullW, fullH) : 1;

  const outW = Math.max(1, Math.round(fullW * scale));
  const outH = Math.max(1, Math.round(fullH * scale));
  const pad = Math.round(padFull * scale);
  const innerW = Math.max(1, outW - pad * 2);
  const innerH = Math.max(1, outH - pad * 2);
  const mime = resolveOutputMime(s.format, item.mime);

  const inner = document.createElement('canvas');
  inner.width = innerW;
  inner.height = innerH;
  const ci = inner.getContext('2d');
  ci.imageSmoothingEnabled = true;
  ci.imageSmoothingQuality = 'high';

  const blurPx = ((Number(s.blur) || 0) * scale).toFixed(2);
  ci.filter = `brightness(${s.brightness}%) contrast(${s.contrast}%) saturate(${s.saturate}%) hue-rotate(${s.hue}deg) grayscale(${s.grayscale}%) sepia(${s.sepia}%) blur(${blurPx}px)`;

  if (s.resizeMode === 'exact' && s.fit === 'cover') {
    const srcRatio = crop.w / crop.h;
    const dstRatio = innerW / innerH;
    let sx = crop.x, sy = crop.y, sw = crop.w, sh = crop.h;
    if (srcRatio > dstRatio) {
      sw = Math.round(crop.h * dstRatio);
      sx += Math.round((crop.w - sw) / 2);
    } else {
      sh = Math.round(crop.w / dstRatio);
      sy += Math.round((crop.h - sh) / 2);
    }
    ci.drawImage(step1, sx, sy, sw, sh, 0, 0, innerW, innerH);
  } else {
    ci.drawImage(step1, crop.x, crop.y, crop.w, crop.h, 0, 0, innerW, innerH);
  }
  ci.filter = 'none';

  const warm = Number(s.warmth) || 0;
  if (warm !== 0) {
    ci.fillStyle = warm > 0 ? `rgba(255,150,40,${(warm / 100) * 0.24})` : `rgba(40,145,255,${(-warm / 100) * 0.24})`;
    ci.fillRect(0, 0, innerW, innerH);
  }
  if ((Number(s.sharpen) || 0) > 0 && maxEdge === 0) applySharpen(ci, innerW, innerH, Number(s.sharpen));
  if ((Number(s.vignette) || 0) > 0) {
    const alpha = Math.min(0.85, (Number(s.vignette) / 100) * 0.78);
    const g = ci.createRadialGradient(innerW / 2, innerH / 2, Math.min(innerW, innerH) * 0.28, innerW / 2, innerH / 2, Math.hypot(innerW, innerH) * 0.56);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${alpha})`);
    ci.fillStyle = g;
    ci.fillRect(0, 0, innerW, innerH);
  }

  // Step 3: Compose backdrop + rounded corners + watermark
  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext('2d');
  fillBackdrop(ctx, outW, outH, s, mime);

  const radPx = Math.round((Math.min(innerW, innerH) * (Number(s.radius) || 0)) / 200);
  ctx.save();
  if (radPx > 0) {
    roundRectPath(ctx, pad, pad, innerW, innerH, radPx);
    ctx.clip();
  }
  ctx.drawImage(inner, pad, pad);
  ctx.restore();

  drawWatermark(ctx, outW, outH, s, logoImg);
  return { canvas: out, fullW, fullH, mime };
}

export function encodeCanvas(canvas, mime, qualityPct) {
  const q = mime === 'image/png' ? undefined : Math.max(0.1, Math.min(1, (Number(qualityPct) || 85) / 100));
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('Encoding failed'))), mime, q);
  });
}
