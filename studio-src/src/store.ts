import { create } from 'zustand';
import { produce } from 'immer';
import type { Clip, GenType, Project, Tool, Track, TrackKind } from './types';
import { uid } from './lib/utils';

export const defaultTrack = (kind: TrackKind, name: string, id = uid('trk')): Track => ({
  id,
  name,
  kind,
  muted: false,
  solo: false,
  locked: false,
  hidden: false,
  height: kind === 'video' ? 58 : 50,
  volume: 0,
  pan: 0,
  lowCut: 20,
  eqLow: 0,
  eqMid: 0,
  eqHigh: 0,
  eqMidFreq: 1000,
  compOn: false,
  compThresh: -24,
  compRatio: 4,
  compAttack: 10,
  compRelease: 200,
  compMakeup: 0,
  reverb: 0,
  delay: 0,
  delayTime: 0.3,
  denoise: 0,
  hum: 0,
  duckOn: false,
  duckSource: '',
  duckAmount: -12,
  duckThresh: -35,
});

export function genDefaults(type: GenType): Record<string, any> {
  switch (type) {
    case 'text':
      return { text: 'Your Title Here', font: 'Inter, system-ui, sans-serif', size: 120, weight: 800, color: '#ffffff', align: 'center', stroke: '#000000', strokeW: 0, shadow: true, bg: '', anim: 'pop', animOut: 'fade', animDur: 0.6, stagger: 0.04, spacing: 0 };
    case 'subtitle':
      return { text: 'Subtitle text', font: 'Inter, system-ui, sans-serif', size: 52, weight: 700, color: '#ffffff', align: 'center', stroke: '#000000', strokeW: 0, shadow: false, bg: 'rgba(0,0,0,0.6)', anim: 'fade', animOut: 'fade', animDur: 0.15, stagger: 0.03, spacing: 0 };
    case 'shape':
      return { shape: 'rounded', fill: '#6366f1', stroke: '#ffffff', strokeW: 0, w: 640, h: 320, radius: 36, anim: 'pop', animDur: 0.5 };
    case 'lower':
      return { name: 'Jane Doe', title: 'Creative Director', color: '#6366f1', textColor: '#ffffff', animDur: 0.6 };
    case 'gradient':
      return { c1: '#4f46e5', c2: '#ec4899', c3: '#06b6d4', speed: 0.35, angle: 30 };
    case 'matte':
      return { color: '#101015' };
    case 'bars':
      return {};
    case 'particles':
      return { count: 140, color: '#ffffff', size: 4, speed: 1, bg: 'transparent' };
    case 'countdown':
      return { from: 5, color: '#ffffff', size: 360 };
    case 'progress':
      return { color: '#22d3ee', bg: 'rgba(255,255,255,0.15)', h: 14 };
    default:
      return {};
  }
}

export const newClip = (p: Partial<Clip> & { trackId: string; start: number; dur: number; name: string; kind: Clip['kind'] }): Clip => ({
  id: uid('clip'),
  in: 0,
  speed: 1,
  props: {},
  kf: {},
  fxOn: {},
  blend: 'normal',
  fit: 'contain',
  fadeIn: 0,
  fadeOut: 0,
  muted: false,
  disabled: false,
  color: '#6366f1',
  ...p,
});

export function createDefaultProject(): Project {
  const v3 = defaultTrack('video', 'V3');
  const v2 = defaultTrack('video', 'V2');
  const v1 = defaultTrack('video', 'V1');
  const a1 = defaultTrack('audio', 'A1 Dialogue');
  const a2 = defaultTrack('audio', 'A2 Music');
  const a3 = defaultTrack('audio', 'A3 SFX');
  const clips: Clip[] = [
    newClip({ trackId: v1.id, kind: 'gen', gen: { type: 'gradient', p: genDefaults('gradient') }, name: 'Animated Gradient', start: 0, dur: 12, color: '#0ea5e9', fit: 'stretch' }),
    newClip({ trackId: v2.id, kind: 'gen', gen: { type: 'particles', p: genDefaults('particles') }, name: 'Particles', start: 0, dur: 12, color: '#a855f7', fit: 'stretch', blend: 'screen' }),
    newClip({ trackId: v3.id, kind: 'gen', gen: { type: 'text', p: { ...genDefaults('text'), text: 'WebCut Studio' } }, name: 'Title', start: 1, dur: 5, color: '#f59e0b', fadeOut: 0.4 }),
    newClip({ trackId: v3.id, kind: 'gen', gen: { type: 'lower', p: genDefaults('lower') }, name: 'Lower Third', start: 6.2, dur: 5, color: '#f59e0b', fit: 'stretch' }),
  ];
  return {
    id: uid('proj'),
    name: 'Untitled Project',
    width: 1920,
    height: 1080,
    fps: 30,
    colorSpace: 'rec709',
    tracks: [v3, v2, v1, a1, a2, a3],
    clips,
    markers: [],
    media: [],
    luts: {},
    inPoint: null,
    outPoint: null,
    masterVolume: 0,
    loudnessTarget: -14,
    modified: Date.now(),
  };
}

interface ProjectState {
  project: Project;
  past: Project[];
  future: Project[];
  lastKey: string;
  lastTime: number;
  update: (fn: (d: Project) => void, key?: string) => void;
  replace: (p: Project) => void;
  undo: () => void;
  redo: () => void;
}

export const useProject = create<ProjectState>((set, get) => ({
  project: createDefaultProject(),
  past: [],
  future: [],
  lastKey: '',
  lastTime: 0,
  update: (fn, key) => {
    const s = get();
    const now = performance.now();
    const next = produce(s.project, (d) => {
      fn(d);
      d.modified = Date.now();
    });
    if (next === s.project) return;
    const coalesce = key && key === s.lastKey && (key.startsWith('drag:') || now - s.lastTime < 900);
    set({
      project: next,
      past: coalesce ? s.past : [...s.past.slice(-150), s.project],
      future: [],
      lastKey: key || '',
      lastTime: now,
    });
  },
  replace: (p) => set({ project: p, past: [], future: [], lastKey: '' }),
  undo: () => {
    const s = get();
    if (!s.past.length) return;
    set({ project: s.past[s.past.length - 1], past: s.past.slice(0, -1), future: [s.project, ...s.future], lastKey: '' });
  },
  redo: () => {
    const s = get();
    if (!s.future.length) return;
    set({ project: s.future[0], future: s.future.slice(1), past: [...s.past, s.project], lastKey: '' });
  },
}));

/* ---------------- Playback state ---------------- */
interface PBState {
  time: number;
  playing: boolean;
  rate: number;
}
export const usePB = create<PBState>(() => ({ time: 0, playing: false, rate: 1 }));

/* ---------------- UI state ---------------- */
export interface DockState {
  tabs: string[];
  active: string;
}
export interface Layout {
  left: DockState;
  right: DockState;
  leftW: number;
  rightW: number;
  tlH: number;
}
export const PANEL_TITLES: Record<string, string> = {
  media: 'Media',
  effects: 'Effects',
  graphics: 'Graphics',
  ai: 'AI Tools',
  markers: 'Markers',
  scopes: 'Scopes',
  inspector: 'Inspector',
  color: 'Color',
  mixer: 'Audio',
  graph: 'Graph Editor',
  export: 'Export',
};
const baseLeft = ['media', 'effects', 'graphics', 'ai', 'markers'];
const baseRight = ['inspector', 'color', 'mixer', 'graph', 'scopes', 'export'];
export const WORKSPACES: Record<string, Layout> = {
  Edit: { left: { tabs: baseLeft, active: 'media' }, right: { tabs: baseRight, active: 'inspector' }, leftW: 320, rightW: 340, tlH: 300 },
  Color: { left: { tabs: ['scopes', ...baseLeft], active: 'scopes' }, right: { tabs: baseRight.filter((x) => x !== 'scopes'), active: 'color' }, leftW: 360, rightW: 420, tlH: 240 },
  Audio: { left: { tabs: baseLeft, active: 'media' }, right: { tabs: baseRight, active: 'mixer' }, leftW: 280, rightW: 620, tlH: 300 },
  Motion: { left: { tabs: baseLeft, active: 'graphics' }, right: { tabs: baseRight, active: 'graph' }, leftW: 300, rightW: 520, tlH: 280 },
  AI: { left: { tabs: baseLeft, active: 'ai' }, right: { tabs: baseRight, active: 'inspector' }, leftW: 380, rightW: 320, tlH: 300 },
  Export: { left: { tabs: baseLeft, active: 'media' }, right: { tabs: baseRight, active: 'export' }, leftW: 280, rightW: 460, tlH: 240 },
};

interface UIState extends Layout {
  workspace: string;
  customWorkspaces: Record<string, Layout>;
  accent: string;
  previewScale: number;
  useProxies: boolean;
  safeAreas: boolean;
  zebra: boolean;
  loop: boolean;
  snap: boolean;
  tool: Tool;
  zoom: number; // px per second
  selection: string[];
  graphKey: string;
  modal: string | null;
  toast: string;
  busy: string;
  autosaveSec: number;
  maskEdit: boolean;
  trackMode: boolean;
  set: (p: Partial<UIState>) => void;
  setWorkspace: (name: string) => void;
  moveTab: (id: string, to: 'left' | 'right') => void;
  notify: (msg: string) => void;
  saveWorkspace: (name: string) => void;
}

const saved = (() => {
  try {
    return JSON.parse(localStorage.getItem('webcut-ui') || '{}');
  } catch {
    return {};
  }
})();

let toastTimer: any;
export const useUI = create<UIState>((set, get) => ({
  ...WORKSPACES.Edit,
  workspace: 'Edit',
  customWorkspaces: {},
  accent: '#6366f1',
  previewScale: 0.5,
  useProxies: false,
  safeAreas: false,
  zebra: false,
  loop: false,
  snap: true,
  tool: 'select',
  zoom: 70,
  selection: [],
  graphKey: 'opacity',
  modal: null,
  toast: '',
  busy: '',
  autosaveSec: 5,
  maskEdit: false,
  trackMode: false,
  ...saved,
  set: (p) => set(p),
  setWorkspace: (name) => {
    const l = get().customWorkspaces[name] || WORKSPACES[name];
    if (l) set({ ...structuredClone(l), workspace: name });
  },
  moveTab: (id, to) => {
    const s = get();
    const from = s.left.tabs.includes(id) ? 'left' : 'right';
    if (from === to) return;
    const src = { ...s[from], tabs: s[from].tabs.filter((t) => t !== id) };
    if (src.active === id) src.active = src.tabs[0];
    const dst = { tabs: [...s[to].tabs, id], active: id };
    set({ [from]: src, [to]: dst } as any);
  },
  notify: (msg) => {
    set({ toast: msg });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => set({ toast: '' }), 3500);
  },
  saveWorkspace: (name) => {
    const s = get();
    const l: Layout = structuredClone({ left: s.left, right: s.right, leftW: s.leftW, rightW: s.rightW, tlH: s.tlH });
    set({ customWorkspaces: { ...s.customWorkspaces, [name]: l }, workspace: name });
  },
}));

useUI.subscribe((s) => {
  const { left, right, leftW, rightW, tlH, workspace, customWorkspaces, accent, previewScale, useProxies, safeAreas, loop, snap, zoom, autosaveSec } = s;
  try {
    localStorage.setItem('webcut-ui', JSON.stringify({ left, right, leftW, rightW, tlH, workspace, customWorkspaces, accent, previewScale, useProxies, safeAreas, loop, snap, zoom, autosaveSec }));
  } catch {
    /* ignore */
  }
});

export const getProject = () => useProject.getState().project;
