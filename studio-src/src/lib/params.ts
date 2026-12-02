export interface ParamDef {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  def: number;
  unit?: string;
}

const P = (key: string, label: string, min: number, max: number, def: number, step = 1, unit = ''): ParamDef => ({
  key,
  label,
  min,
  max,
  def,
  step,
  unit,
});

export const TRANSFORM_PARAMS: ParamDef[] = [
  P('x', 'Position X', -2000, 2000, 0, 1, 'px'),
  P('y', 'Position Y', -2000, 2000, 0, 1, 'px'),
  P('scale', 'Scale', 0, 400, 100, 0.5, '%'),
  P('rotation', 'Rotation', -360, 360, 0, 0.1, '°'),
  P('opacity', 'Opacity', 0, 100, 100, 1, '%'),
];
export const CROP_PARAMS: ParamDef[] = [
  P('cropL', 'Crop Left', 0, 100, 0, 0.5, '%'),
  P('cropR', 'Crop Right', 0, 100, 0, 0.5, '%'),
  P('cropT', 'Crop Top', 0, 100, 0, 0.5, '%'),
  P('cropB', 'Crop Bottom', 0, 100, 0, 0.5, '%'),
];
export const AUDIO_CLIP_PARAMS: ParamDef[] = [P('volume', 'Volume', -60, 12, 0, 0.1, 'dB'), P('pan', 'Pan', -100, 100, 0, 1)];

export const COLOR_BASIC: ParamDef[] = [
  P('c.exposure', 'Exposure', -4, 4, 0, 0.01, 'EV'),
  P('c.contrast', 'Contrast', -100, 100, 0),
  P('c.highlights', 'Highlights', -100, 100, 0),
  P('c.shadows', 'Shadows', -100, 100, 0),
  P('c.whites', 'Whites', -100, 100, 0),
  P('c.blacks', 'Blacks', -100, 100, 0),
  P('c.temp', 'Temperature', -100, 100, 0),
  P('c.tint', 'Tint', -100, 100, 0),
  P('c.saturation', 'Saturation', -100, 100, 0),
  P('c.vibrance', 'Vibrance', -100, 100, 0),
  P('c.hue', 'Hue Shift', -180, 180, 0, 1, '°'),
];
export const COLOR_WHEELS = ['lift', 'gamma', 'gain'] as const;
export const WHEEL_PARAMS: ParamDef[] = COLOR_WHEELS.flatMap((w) =>
  ['R', 'G', 'B', 'M'].map((ch) => P(`c.${w}${ch}`, `${w} ${ch}`, -1, 1, 0, 0.001)),
);
export const LUT_PARAMS: ParamDef[] = [P('c.lutMix', 'LUT Intensity', 0, 100, 100, 1, '%')];
export const QUAL_PARAMS: ParamDef[] = [
  P('q.hue', 'Hue Center', 0, 360, 120, 1, '°'),
  P('q.range', 'Hue Width', 1, 180, 30, 1, '°'),
  P('q.soft', 'Softness', 0, 100, 20),
  P('q.satMin', 'Min Saturation', 0, 100, 10),
  P('q.hueShift', 'Hue Shift', -180, 180, 0, 1, '°'),
  P('q.sat', 'Saturation', -100, 100, 0),
  P('q.lum', 'Luminance', -100, 100, 0),
];
export const KEY_PARAMS: ParamDef[] = [
  P('k.tol', 'Tolerance', 0, 100, 25),
  P('k.soft', 'Edge Softness', 0, 100, 10),
  P('k.spill', 'Spill Suppress', 0, 100, 50),
];
export const MASK_PARAMS: ParamDef[] = [
  P('m.x', 'Center X', 0, 1, 0.5, 0.001),
  P('m.y', 'Center Y', 0, 1, 0.5, 0.001),
  P('m.w', 'Half Width', 0.01, 1, 0.3, 0.001),
  P('m.h', 'Half Height', 0.01, 1, 0.3, 0.001),
  P('m.feather', 'Feather', 0, 0.5, 0.02, 0.001),
  P('m.rot', 'Rotation', -180, 180, 0, 1, '°'),
];

export interface EffectDef {
  id: string;
  name: string;
  desc: string;
  params: ParamDef[];
}
export const EFFECTS: EffectDef[] = [
  { id: 'blur', name: 'Gaussian Blur', desc: 'Soft spiral-kernel blur', params: [P('fx.blur.amount', 'Radius', 0, 60, 8, 0.5, 'px')] },
  { id: 'sharpen', name: 'Sharpen', desc: 'Unsharp mask', params: [P('fx.sharpen.amount', 'Amount', 0, 4, 1, 0.05)] },
  { id: 'vignette', name: 'Vignette', desc: 'Darken the frame edges', params: [P('fx.vignette.amount', 'Amount', 0, 100, 50)] },
  { id: 'grain', name: 'Film Grain', desc: 'Animated luminance grain', params: [P('fx.grain.amount', 'Amount', 0, 100, 30)] },
  { id: 'glow', name: 'Glow / Bloom', desc: 'Highlight bloom', params: [P('fx.glow.amount', 'Intensity', 0, 100, 40), P('fx.glow.radius', 'Radius', 1, 80, 24, 1, 'px')] },
  { id: 'aberration', name: 'Chromatic Aberration', desc: 'RGB lens fringing', params: [P('fx.aberration.amount', 'Amount', 0, 100, 30)] },
  { id: 'glitch', name: 'Digital Glitch', desc: 'Block displacement', params: [P('fx.glitch.amount', 'Amount', 0, 100, 50)] },
  { id: 'pixelate', name: 'Mosaic', desc: 'Pixelate', params: [P('fx.pixelate.size', 'Block size', 1, 120, 12, 1, 'px')] },
  { id: 'posterize', name: 'Posterize', desc: 'Reduce color levels', params: [P('fx.posterize.levels', 'Levels', 2, 32, 6)] },
  { id: 'invert', name: 'Invert', desc: 'Negative image', params: [P('fx.invert.amount', 'Amount', 0, 100, 100)] },
];

export const ALL_PARAMS: ParamDef[] = [
  ...TRANSFORM_PARAMS,
  ...CROP_PARAMS,
  ...AUDIO_CLIP_PARAMS,
  ...COLOR_BASIC,
  ...WHEEL_PARAMS,
  ...LUT_PARAMS,
  ...QUAL_PARAMS,
  ...KEY_PARAMS,
  ...MASK_PARAMS,
  ...EFFECTS.flatMap((e) => e.params),
];
export const PARAM_MAP: Record<string, ParamDef> = Object.fromEntries(ALL_PARAMS.map((p) => [p.key, p]));
export const PARAM_KEYS = ALL_PARAMS.map((p) => p.key);

export const BLEND_MODES = ['normal', 'multiply', 'screen', 'overlay', 'add', 'difference', 'lighten', 'darken', 'softlight', 'hardlight', 'dodge', 'burn', 'exclusion', 'subtract'];

export const TRANSITIONS = [
  { id: 'dissolve', name: 'Cross Dissolve' },
  { id: 'dipblack', name: 'Dip to Black' },
  { id: 'dipwhite', name: 'Dip to White' },
  { id: 'wipeR', name: 'Wipe Right' },
  { id: 'wipeL', name: 'Wipe Left' },
  { id: 'wipeU', name: 'Wipe Up' },
  { id: 'wipeD', name: 'Wipe Down' },
  { id: 'slide', name: 'Slide' },
  { id: 'push', name: 'Push' },
  { id: 'zoom', name: 'Zoom Dissolve' },
  { id: 'clock', name: 'Clock Wipe' },
  { id: 'iris', name: 'Iris' },
  { id: 'blur', name: 'Blur Dissolve' },
  { id: 'pixel', name: 'Pixelate' },
  { id: 'glitch', name: 'RGB Glitch' },
];

export const EFFECT_PRESETS: { name: string; desc: string; props: Record<string, number>; fxOn?: Record<string, boolean>; lut?: string }[] = [
  { name: 'Cinematic Teal & Orange', desc: 'Blockbuster split-tone', props: { 'c.contrast': 15, 'c.saturation': 10, 'c.lutMix': 80 }, lut: 'builtin:tealorange' },
  { name: 'Bleach Bypass', desc: 'Gritty desaturated punch', props: { 'c.contrast': 30, 'c.saturation': -35, 'fx.grain.amount': 25 }, fxOn: { grain: true }, lut: 'builtin:bleach' },
  { name: 'Vintage Film', desc: 'Faded warm film stock', props: { 'c.blacks': 25, 'c.temp': 20, 'c.saturation': -15, 'fx.grain.amount': 40, 'fx.vignette.amount': 40 }, fxOn: { grain: true, vignette: true } },
  { name: 'Noir', desc: 'High-contrast black & white', props: { 'c.saturation': -100, 'c.contrast': 40, 'fx.vignette.amount': 60 }, fxOn: { vignette: true } },
  { name: 'Dreamy Glow', desc: 'Soft bloom & lift', props: { 'c.exposure': 0.2, 'fx.glow.amount': 60, 'fx.glow.radius': 30 }, fxOn: { glow: true } },
  { name: 'Cool Moonlight', desc: 'Cold night look', props: { 'c.temp': -40, 'c.exposure': -0.3, 'c.tint': 10, 'c.saturation': -10 } },
  { name: 'Golden Hour', desc: 'Warm sunset tones', props: { 'c.temp': 45, 'c.saturation': 15, 'c.highlights': -10, 'c.exposure': 0.1 } },
  { name: 'Cyber Glitch', desc: 'RGB split & displacement', props: { 'fx.glitch.amount': 45, 'fx.aberration.amount': 40, 'c.contrast': 15 }, fxOn: { glitch: true, aberration: true } },
  { name: 'Pop Art', desc: 'Posterized, punchy color', props: { 'fx.posterize.levels': 5, 'c.saturation': 45, 'c.contrast': 20 }, fxOn: { posterize: true } },
];
