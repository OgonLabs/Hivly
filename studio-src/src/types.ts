export type TrackKind = 'video' | 'audio';

export interface Track {
  id: string;
  name: string;
  kind: TrackKind;
  muted: boolean;
  solo: boolean;
  locked: boolean;
  hidden: boolean;
  height: number;
  volume: number; // dB
  pan: number; // -1..1
  lowCut: number; // Hz
  eqLow: number;
  eqMid: number;
  eqHigh: number;
  eqMidFreq: number;
  compOn: boolean;
  compThresh: number;
  compRatio: number;
  compAttack: number;
  compRelease: number;
  compMakeup: number;
  reverb: number;
  delay: number;
  delayTime: number;
  denoise: number;
  hum: 0 | 50 | 60;
  duckOn: boolean;
  duckSource: string;
  duckAmount: number;
  duckThresh: number;
}

export interface Keyframe {
  t: number;
  v: number;
  interp: 'linear' | 'hold' | 'bezier';
  h?: [number, number, number, number];
}

export type GenType =
  | 'text'
  | 'shape'
  | 'lower'
  | 'gradient'
  | 'matte'
  | 'bars'
  | 'particles'
  | 'countdown'
  | 'progress'
  | 'adjust'
  | 'subtitle';

export interface CurvePt {
  x: number;
  y: number;
}
export interface Curves {
  m: CurvePt[];
  r: CurvePt[];
  g: CurvePt[];
  b: CurvePt[];
}

export interface Clip {
  id: string;
  trackId: string;
  kind: 'media' | 'gen' | 'nested';
  mediaId?: string;
  gen?: { type: GenType; p: Record<string, any> };
  nested?: { tracks: Track[]; clips: Clip[]; dur: number };
  name: string;
  start: number;
  dur: number;
  in: number;
  speed: number;
  props: Record<string, number>;
  kf: Record<string, Keyframe[]>;
  fxOn: Record<string, boolean>;
  blend: string;
  fit: 'contain' | 'cover' | 'stretch';
  curves?: Curves;
  lutId?: string;
  mask?: { shape: 'rect' | 'ellipse'; invert: boolean };
  key?: { on: boolean; color: [number, number, number] };
  transIn?: { type: string; dur: number };
  fadeIn: number;
  fadeOut: number;
  muted: boolean;
  disabled: boolean;
  color: string;
}

export interface MediaItem {
  id: string;
  name: string;
  kind: 'video' | 'audio' | 'image';
  duration: number;
  width: number;
  height: number;
  hasAudio: boolean;
  size: number;
  mime: string;
}

export interface Marker {
  id: string;
  t: number;
  name: string;
  color: string;
}

export type ColorSpace = 'rec709' | 'hdr-aces' | 'hlg' | 'pq';

export interface Project {
  id: string;
  name: string;
  width: number;
  height: number;
  fps: number;
  colorSpace: ColorSpace;
  tracks: Track[];
  clips: Clip[];
  markers: Marker[];
  media: MediaItem[];
  luts: Record<string, { name: string; text: string }>;
  inPoint: number | null;
  outPoint: number | null;
  masterVolume: number; // dB
  loudnessTarget: number;
  modified: number;
}

export type Tool = 'select' | 'blade' | 'ripple' | 'roll' | 'slip' | 'hand';
