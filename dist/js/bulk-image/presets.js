export const ANCHORS = ['tl', 'tc', 'tr', 'ml', 'mc', 'mr', 'bl', 'bc', 'br'];

export const ASPECT_PRESETS = [
  { id: 'off', label: 'Off', ratio: 0 },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:5', label: '4:5', ratio: 4 / 5 },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '3:2', label: '3:2', ratio: 3 / 2 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: '9:16', label: '9:16', ratio: 9 / 16 },
];

export const FILTER_PRESETS = {
  none: { label: 'None', brightness: 100, contrast: 100, saturate: 100, hue: 0, warmth: 0, grayscale: 0, sepia: 0, blur: 0, sharpen: 0, vignette: 0 },
  vivid: { label: 'Vivid', brightness: 104, contrast: 114, saturate: 128, hue: 0, warmth: 6, grayscale: 0, sepia: 0, blur: 0, sharpen: 18, vignette: 10 },
  warm: { label: 'Warm', brightness: 103, contrast: 105, saturate: 110, hue: 0, warmth: 26, grayscale: 0, sepia: 12, blur: 0, sharpen: 0, vignette: 12 },
  cool: { label: 'Cool', brightness: 102, contrast: 106, saturate: 96, hue: 0, warmth: -26, grayscale: 0, sepia: 0, blur: 0, sharpen: 8, vignette: 10 },
  matte: { label: 'Matte', brightness: 106, contrast: 88, saturate: 86, hue: 0, warmth: 6, grayscale: 0, sepia: 8, blur: 0, sharpen: 0, vignette: 18 },
  bw: { label: 'B&W', brightness: 102, contrast: 118, saturate: 0, hue: 0, warmth: 0, grayscale: 100, sepia: 0, blur: 0, sharpen: 15, vignette: 18 },
  sepia: { label: 'Sepia', brightness: 102, contrast: 96, saturate: 85, hue: 0, warmth: 18, grayscale: 0, sepia: 72, blur: 0, sharpen: 0, vignette: 24 },
  fade: { label: 'Fade', brightness: 110, contrast: 82, saturate: 80, hue: 0, warmth: -6, grayscale: 0, sepia: 10, blur: 0, sharpen: 0, vignette: 0 },
};

export const BACKDROPS = {
  transparent: 'transparent',
  white: '#ffffff',
  black: '#111114',
  sunset: 'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)',
  ocean: 'linear-gradient(135deg, #0ea5e9 0%, #6366f1 100%)',
  mint: 'linear-gradient(135deg, #10b981 0%, #06b6d4 100%)',
  slate: 'linear-gradient(135deg, #334155 0%, #0f172a 100%)',
};

export function createDefaultSettings() {
  return {
    resizeMode: 'off',
    width: 1600,
    height: 1600,
    percent: 100,
    fit: 'contain',
    noUpscale: true,
    cropAspect: 'off',
    cropAnchor: 'mc',
    cropMargin: 0,
    rotate: 0,
    straighten: 0,
    flipH: false,
    flipV: false,
    preset: 'none',
    brightness: 100,
    contrast: 100,
    saturate: 100,
    hue: 0,
    warmth: 0,
    grayscale: 0,
    sepia: 0,
    blur: 0,
    sharpen: 0,
    vignette: 0,
    padding: 0,
    radius: 0,
    backdrop: 'transparent',
    backdropColor: '#1f2937',
    matte: '#ffffff',
    wmMode: 'off',
    wmText: '© Hivly',
    wmColor: '#ffffff',
    wmSize: 5,
    wmOpacity: 65,
    wmAnchor: 'br',
    wmAngle: 0,
    wmTile: false,
    format: 'keep',
    quality: 85,
    renamePattern: '{name}',
    renamePrefix: '',
    renameSuffix: '-edited',
    renameStart: 1,
    renamePad: 2,
    renameCase: 'keep',
  };
}

export function extFromMime(mime) {
  if (mime === 'image/jpeg') return 'jpg';
  if (mime === 'image/webp') return 'webp';
  if (mime === 'image/avif') return 'avif';
  if (mime === 'image/gif') return 'gif';
  if (mime === 'image/bmp') return 'bmp';
  return 'png';
}

export function mimeFromFormat(fmt, origMime) {
  if (fmt === 'jpg') return 'image/jpeg';
  if (fmt === 'webp') return 'image/webp';
  if (fmt === 'png') return 'image/png';
  if (fmt === 'avif') return 'image/avif';
  if (origMime === 'image/jpeg' || origMime === 'image/webp' || origMime === 'image/png' || origMime === 'image/avif') return origMime;
  return 'image/png';
}

export function stripExt(name) {
  return String(name || 'image').replace(/\.[^/.]+$/, '');
}

export function formatOutputName(origName, s, idx, w, h, mime) {
  const base = stripExt(origName);
  const ext = extFromMime(mime);
  const num = String((Number(s.renameStart) || 1) + idx).padStart(Math.max(1, Number(s.renamePad) || 1), '0');
  let stem = (s.renamePattern || '{name}')
    .replaceAll('{name}', base)
    .replaceAll('{index}', num)
    .replaceAll('{w}', String(w))
    .replaceAll('{h}', String(h))
    .replaceAll('{ext}', ext);
  stem = `${s.renamePrefix || ''}${stem}${s.renameSuffix || ''}`.trim() || `image-${num}`;
  stem = stem.replace(/[\\/:*?"<>|]+/g, '-');
  if (s.renameCase === 'lower') stem = stem.toLowerCase();
  else if (s.renameCase === 'upper') stem = stem.toUpperCase();
  else if (s.renameCase === 'slug') stem = stem.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `image-${num}`;
  return `${stem}.${ext}`;
}

const PRESET_KEY = 'hivly:bulk-img-preset:v1';

export function saveStoredPreset(settings) {
  try {
    localStorage.setItem(PRESET_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

export function loadStoredPreset() {
  try {
    const raw = localStorage.getItem(PRESET_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? { ...createDefaultSettings(), ...parsed } : null;
  } catch {
    return null;
  }
}
