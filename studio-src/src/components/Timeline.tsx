import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Magnet, MousePointer2, Scissors, ChevronsRight, MoveHorizontal, ArrowLeftRight, Hand, Trash2, Layers, Flag, ZoomIn, ZoomOut, Maximize2,
  Lock, Unlock, Eye, EyeOff, Volume2, VolumeX, Plus, Film, Music, Combine, Ungroup, BracketsIcon, Video, Mic2,
} from 'lucide-react';
import { useProject, useUI, usePB } from '../store';
import { getEngine } from '../engine/engine';
import { runtime, useRT, importFiles } from '../engine/runtime';
import {
  addClipFromMedia, addGenerator, addMarker, addTrack, deleteClips, nestClips, patchClip, removeMarker, removeTrack, renameMarker,
  resolveOverlaps, shiftKf, sourceLimit, splitClipAt, splitAt, unnestClip, updateTrack, setInOut,
} from '../ops';
import type { Clip, GenType, Project, Tool, Track } from '../types';
import { clamp, projectDuration, fmtTC } from '../lib/utils';

const HEADER_W = 176;
const RULER_H = 28;
const MIN_DUR = 0.05;

const TOOLS: { id: Tool; icon: any; label: string; key: string }[] = [
  { id: 'select', icon: MousePointer2, label: 'Selection', key: 'V' },
  { id: 'blade', icon: Scissors, label: 'Razor / Blade', key: 'C' },
  { id: 'ripple', icon: ChevronsRight, label: 'Ripple Edit', key: 'B' },
  { id: 'roll', icon: ArrowLeftRight, label: 'Roll Edit', key: 'N' },
  { id: 'slip', icon: MoveHorizontal, label: 'Slip', key: 'Y' },
  { id: 'hand', icon: Hand, label: 'Hand (pan)', key: 'H' },
];

function snapTargets(p: Project, exclude: string[], time: number): number[] {
  const out = [0, time];
  for (const m of p.markers) out.push(m.t);
  if (p.inPoint != null) out.push(p.inPoint);
  if (p.outPoint != null) out.push(p.outPoint);
  for (const c of p.clips) {
    if (exclude.includes(c.id)) continue;
    out.push(c.start, c.start + c.dur);
  }
  return out;
}
function snapTo(t: number, targets: number[], pps: number, px = 9): number | null {
  let best: number | null = null;
  let bd = px / pps;
  for (const x of targets) {
    const d = Math.abs(x - t);
    if (d < bd) {
      bd = d;
      best = x;
    }
  }
  return best;
}

function startDrag(e: React.PointerEvent | PointerEvent, move: (ev: PointerEvent) => void, up: (moved: boolean) => void) {
  const sx = e.clientX;
  const sy = e.clientY;
  let moved = false;
  const mv = (ev: PointerEvent) => {
    if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 3) return;
    moved = true;
    move(ev);
  };
  const end = () => {
    window.removeEventListener('pointermove', mv);
    window.removeEventListener('pointerup', end);
    up(moved);
  };
  window.addEventListener('pointermove', mv);
  window.addEventListener('pointerup', end);
}

const Wave = memo(function Wave({ mediaId, c, w, h, color }: { mediaId: string; c: Clip; w: number; h: number; color: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const v = useRT((s) => s.v);
  useEffect(() => {
    const cv = ref.current;
    const peaks = runtime.get(mediaId)?.peaks;
    if (!cv || !peaks) return;
    const W = Math.max(1, Math.min(2400, Math.floor(w)));
    cv.width = W;
    cv.height = Math.floor(h);
    const g = cv.getContext('2d')!;
    g.clearRect(0, 0, W, cv.height);
    g.fillStyle = color;
    const mid = cv.height / 2;
    const s0 = c.in;
    const span = c.dur * c.speed;
    for (let x = 0; x < W; x++) {
      const a = Math.floor((s0 + (x / W) * span) * 100);
      const b = Math.max(a + 1, Math.floor((s0 + ((x + 1) / W) * span) * 100));
      let m = 0;
      for (let i = a; i < b && i < peaks.length; i++) if (peaks[i] > m) m = peaks[i];
      const hh = Math.min(mid, Math.pow(m, 0.7) * mid);
      g.fillRect(x, mid - hh, 1, Math.max(1, hh * 2));
    }
  }, [mediaId, c.in, c.dur, c.speed, w, h, color, v]);
  return <canvas ref={ref} style={{ width: '100%', height: h }} className="block" />;
});

interface ClipViewProps {
  c: Clip;
  pps: number;
  h: number;
  selected: boolean;
  tool: Tool;
  onDown: (e: React.PointerEvent, c: Clip, zone: 'body' | 'left' | 'right') => void;
  mediaKind?: string;
  hasPeaks: boolean;
}
const ClipView = memo(function ClipView({ c, pps, h, selected, tool, onDown, mediaKind, hasPeaks }: ClipViewProps) {
  const rtv = useRT((s) => s.v);
  void rtv;
  const w = c.dur * pps;
  const isAudio = mediaKind === 'audio';
  const thumbs = c.kind === 'media' ? runtime.get(c.mediaId || '')?.thumbs : undefined;
  const bg = isAudio ? 'linear-gradient(#0f3d2e,#0b2b21)' : c.kind === 'gen' ? `linear-gradient(${c.color}55,${c.color}33)` : c.kind === 'nested' ? 'linear-gradient(#4c1d95aa,#2e1065aa)' : '#1b1d33';
  const cursor = tool === 'blade' ? 'crosshair' : tool === 'slip' ? 'ew-resize' : 'grab';
  const tiles: number[] = [];
  if (thumbs && thumbs.length && mediaKind !== 'image') {
    const tw = Math.max(70, w / 14);
    const n = Math.max(1, Math.ceil(w / tw));
    for (let i = 0; i < n; i++) tiles.push(i);
  }
  const tilesW = tiles.length ? w / tiles.length : 0;
  return (
    <div
      className="absolute rounded-[5px] overflow-hidden clip-body"
      style={{
        left: c.start * pps,
        width: Math.max(2, w),
        top: 3,
        height: h - 6,
        background: bg,
        border: `1px solid ${selected ? '#fff' : c.color + 'aa'}`,
        boxShadow: selected ? `0 0 0 1.5px var(--accent), 0 2px 8px #0008` : '0 1px 3px #0006',
        opacity: c.disabled ? 0.35 : 1,
        cursor,
        zIndex: selected ? 4 : 2,
      }}
      onPointerDown={(e) => onDown(e, c, 'body')}
    >
      {tiles.length > 0 && (
        <div className="absolute inset-x-0 top-0 flex" style={{ height: isAudio ? 0 : mediaKind === 'video' && hasPeaks ? h - 6 - 16 : h - 6, opacity: 0.75, pointerEvents: 'none' }}>
          {tiles.map((i) => {
            const frac = (i + 0.5) / tiles.length;
            const idx = Math.min(thumbs!.length - 1, Math.floor(((c.in + frac * c.dur * c.speed) / (runtime.get(c.mediaId!)?.thumbs ? Math.max(0.01, useProject.getState().project.media.find((m) => m.id === c.mediaId)?.duration || 1) : 1)) * thumbs!.length));
            return <div key={i} style={{ width: tilesW, flexShrink: 0, height: '100%', backgroundImage: `url(${thumbs![Math.max(0, idx)]})`, backgroundSize: 'cover', backgroundPosition: 'center', borderRight: '1px solid #0006' }} />;
          })}
        </div>
      )}
      {c.kind === 'media' && hasPeaks && (
        <div className="absolute inset-x-0 bottom-0 pointer-events-none" style={{ height: isAudio ? h - 6 - 14 : 16, top: isAudio ? 14 : undefined, background: isAudio ? undefined : '#0a1a14cc' }}>
          <Wave mediaId={c.mediaId!} c={c} w={w} h={isAudio ? h - 6 - 14 : 16} color={isAudio ? '#34d399' : '#6ee7b7'} />
        </div>
      )}
      <div className="absolute left-0 top-0 px-1.5 text-[10.5px] font-medium truncate pointer-events-none flex items-center gap-1 max-w-full" style={{ textShadow: '0 1px 2px #000', background: '#0007', borderBottomRightRadius: 4, height: 14, lineHeight: '14px' }}>
        {c.muted && <VolumeX size={9} />}
        {Object.keys(c.kf).length > 0 && <span style={{ color: '#fbbf24' }}>◆</span>}
        {c.speed !== 1 && <span style={{ color: '#fbbf24' }}>{Math.round(c.speed * 100)}%</span>}
        {w > 30 ? c.name : ''}
      </div>
      {c.fadeIn > 0 && <div className="absolute left-0 top-0 bottom-0 pointer-events-none" style={{ width: c.fadeIn * pps, background: 'linear-gradient(90deg,#000a,transparent)' }} />}
      {c.fadeOut > 0 && <div className="absolute right-0 top-0 bottom-0 pointer-events-none" style={{ width: c.fadeOut * pps, background: 'linear-gradient(270deg,#000a,transparent)' }} />}
      <div className="absolute left-0 top-0 bottom-0 w-[7px]" style={{ cursor: 'col-resize' }} onPointerDown={(e) => onDown(e, c, 'left')} />
      <div className="absolute right-0 top-0 bottom-0 w-[7px]" style={{ cursor: 'col-resize' }} onPointerDown={(e) => onDown(e, c, 'right')} />
    </div>
  );
});

function Ruler({ pps, scrollLeft, viewW, markers, inP, outP, fps, onScrub }: { pps: number; scrollLeft: number; viewW: number; markers: Project['markers']; inP: number | null; outP: number | null; fps: number; onScrub: (e: React.PointerEvent) => void }) {
  const steps = [1 / fps, 0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1800];
  const major = steps.find((s) => s * pps >= 90) || 3600;
  const minor = major / 5;
  const t0 = Math.max(0, Math.floor((scrollLeft - HEADER_W) / pps / minor) * minor);
  const t1 = (scrollLeft + viewW) / pps + minor;
  const ticks: { t: number; maj: boolean }[] = [];
  for (let t = t0; t < t1 && ticks.length < 600; t += minor) ticks.push({ t, maj: Math.abs(t / major - Math.round(t / major)) < 1e-6 });
  const fmt = (t: number) => {
    if (major < 1) return t.toFixed(major < 0.1 ? 2 : 1) + 's';
    const m = Math.floor(t / 60);
    const s = Math.round(t - m * 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };
  return (
    <div className="relative h-full" onPointerDown={onScrub} style={{ cursor: 'pointer' }}>
      {inP != null && outP != null && <div className="absolute top-0 bottom-0" style={{ left: inP * pps, width: (outP - inP) * pps, background: 'color-mix(in srgb, var(--accent) 22%, transparent)' }} />}
      {inP != null && <div className="absolute top-0 bottom-0 w-[2px]" style={{ left: inP * pps, background: '#60a5fa' }} />}
      {outP != null && <div className="absolute top-0 bottom-0 w-[2px]" style={{ left: outP * pps, background: '#60a5fa' }} />}
      {ticks.map((k) => (
        <div key={k.t} className="absolute bottom-0" style={{ left: k.t * pps, height: k.maj ? 14 : 6, borderLeft: '1px solid ' + (k.maj ? '#6a6a86' : '#3a3a50') }}>
          {k.maj && <span className="absolute -top-[14px] left-1 text-[9.5px] text-[var(--dim)] mono whitespace-nowrap">{fmt(k.t)}</span>}
        </div>
      ))}
      {markers.map((m) => (
        <div
          key={m.id}
          className="absolute top-0 cursor-pointer group"
          style={{ left: m.t * pps - 5, zIndex: 3 }}
          title={`${m.name} — double-click to rename, right-click to delete`}
          onPointerDown={(e) => {
            e.stopPropagation();
            getEngine().seek(m.t);
          }}
          onDoubleClick={() => {
            const n = prompt('Marker name', m.name);
            if (n != null) renameMarker(m.id, n);
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            removeMarker(m.id);
          }}
        >
          <svg width="11" height="16" viewBox="0 0 11 16">
            <path d="M0 0h11v10l-5.5 6L0 10z" fill={m.color} />
          </svg>
          <span className="absolute left-3 top-0 text-[9px] whitespace-nowrap px-1 rounded bg-black/60 hidden group-hover:block">{m.name}</span>
        </div>
      ))}
    </div>
  );
}

function TrackHeader({ t, index }: { t: Track; index: number }) {
  const [editing, setEditing] = useState(false);
  const isV = t.kind === 'video';
  return (
    <div className="h-full flex flex-col justify-center gap-1 px-2 border-b border-r" style={{ background: 'var(--bg2)', borderColor: 'var(--line)' }}>
      <div className="flex items-center gap-1.5">
        <span className="w-4 h-4 rounded-sm flex items-center justify-center shrink-0" style={{ background: isV ? '#312e81' : '#064e3b' }}>
          {isV ? <Video size={10} /> : <Music size={10} />}
        </span>
        {editing ? (
          <input autoFocus className="inp flex-1 !h-5" defaultValue={t.name} onBlur={(e) => { updateTrack(t.id, { name: e.target.value || t.name }); setEditing(false); }} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />
        ) : (
          <span className="flex-1 truncate font-semibold text-[11px]" onDoubleClick={() => setEditing(true)} title="Double-click to rename">
            {t.name}
          </span>
        )}
        <button className="text-[var(--dim)] hover:text-red-400 cursor-pointer" title="Delete track" onClick={() => confirm(`Delete track ${t.name} and its clips?`) && removeTrack(t.id)}>
          <Trash2 size={11} />
        </button>
      </div>
      <div className="flex items-center gap-1">
        <button className={`btn sm icon ${t.locked ? 'on' : ''}`} title="Lock track" onClick={() => updateTrack(t.id, { locked: !t.locked })}>
          {t.locked ? <Lock size={11} /> : <Unlock size={11} />}
        </button>
        {isV && (
          <button className={`btn sm icon ${t.hidden ? 'on' : ''}`} title="Toggle visibility" onClick={() => updateTrack(t.id, { hidden: !t.hidden })}>
            {t.hidden ? <EyeOff size={11} /> : <Eye size={11} />}
          </button>
        )}
        <button className={`btn sm icon ${t.muted ? 'on' : ''}`} title="Mute" onClick={() => updateTrack(t.id, { muted: !t.muted })}>
          {t.muted ? <VolumeX size={11} /> : <Volume2 size={11} />}
        </button>
        <button className={`btn sm icon ${t.solo ? 'on' : ''}`} title="Solo" onClick={() => updateTrack(t.id, { solo: !t.solo })}>
          <span className="font-bold text-[10px]">S</span>
        </button>
        <button className="btn sm icon" title="Toggle height" onClick={() => updateTrack(t.id, { height: t.height > 70 ? (isV ? 58 : 50) : 100 })}>
          <Maximize2 size={10} />
        </button>
        <span className="lbl ml-auto mono">{isV ? `V${index}` : `A${index}`}</span>
      </div>
    </div>
  );
}

function TimeLabel({ fps }: { fps: number }) {
  const t = usePB((s) => s.time);
  return <>{fmtTC(t, fps)}</>;
}

function Playhead({ pps, scrollRef }: { pps: number; scrollRef: React.RefObject<HTMLDivElement | null> }) {
  const time = usePB((s) => s.time);
  const playing = usePB((s) => s.playing);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !playing) return;
    const x = HEADER_W + time * pps;
    if (x > el.scrollLeft + el.clientWidth - 40) el.scrollLeft = x - HEADER_W - 60;
    else if (x < el.scrollLeft + HEADER_W) el.scrollLeft = Math.max(0, x - HEADER_W - 60);
  }, [time, playing, pps, scrollRef]);
  return (
    <div className="absolute top-0 bottom-0 z-[25] pointer-events-none" style={{ left: HEADER_W + time * pps - 0.5, width: 1, background: '#ff4d5e' }}>
      <div className="absolute -left-[6px] top-0 w-[13px] h-[13px]" style={{ background: '#ff4d5e', clipPath: 'polygon(0 0,100% 0,100% 55%,50% 100%,0 55%)' }} />
    </div>
  );
}

export function Timeline() {
  const project = useProject((s) => s.project);
  const sel = useUI((s) => s.selection);
  const tool = useUI((s) => s.tool);
  const snap = useUI((s) => s.snap);
  const pps = useUI((s) => s.zoom);
  const ui = useUI.getState;
  const scrollRef = useRef<HTMLDivElement>(null);
  const laneRef = useRef<HTMLDivElement>(null);
  const rows = useRef<Record<string, HTMLDivElement | null>>({});
  const [scroll, setScroll] = useState({ l: 0, w: 1000 });
  const [snapLine, setSnapLine] = useState<number | null>(null);
  const [dropHint, setDropHint] = useState<{ track: string; t: number } | null>(null);
  const rtv = useRT((s) => s.v);
  void rtv;

  const dur = projectDuration(project);
  const totalW = Math.max(dur + 30, 60) * pps + 200;
  const tracks = project.tracks;
  const fps = project.fps;
  const trackH = tracks.reduce((a, t) => a + t.height, 0);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const on = () => setScroll({ l: el.scrollLeft, w: el.clientWidth });
    on();
    el.addEventListener('scroll', on);
    const ro = new ResizeObserver(on);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', on);
      ro.disconnect();
    };
  }, []);

  const timeAt = useCallback((clientX: number) => {
    const r = laneRef.current!.getBoundingClientRect();
    return Math.max(0, (clientX - r.left) / ui().zoom);
  }, [ui]);

  const trackAt = useCallback((clientY: number): Track | null => {
    const p = useProject.getState().project;
    for (const t of p.tracks) {
      const el = rows.current[t.id];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (clientY >= r.top && clientY < r.bottom) return t;
    }
    return null;
  }, []);

  const scrub = (e: React.PointerEvent) => {
    const eng = getEngine();
    const apply = (cx: number) => {
      let t = timeAt(cx);
      if (ui().snap) {
        const p = useProject.getState().project;
        const s = snapTo(t, snapTargets(p, [], -1).filter((x) => x >= 0), ui().zoom);
        if (s != null) t = s;
      }
      eng.seek(t);
    };
    apply(e.clientX);
    const mv = (ev: PointerEvent) => apply(ev.clientX);
    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  };

  /* ------------------ clip interactions ------------------ */
  const onClipDown = (e: React.PointerEvent, c: Clip, zone: 'body' | 'left' | 'right') => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const U = ui();
    const proj = useProject.getState().project;
    const trk = proj.tracks.find((t) => t.id === c.trackId);
    if (U.tool === 'hand') {
      const el = scrollRef.current!;
      const sx = e.clientX;
      const sl = el.scrollLeft;
      startDrag(e, (ev) => (el.scrollLeft = sl - (ev.clientX - sx)), () => null);
      return;
    }
    if (trk?.locked) {
      U.set({ selection: [c.id] });
      return;
    }
    // selection
    if (e.shiftKey || e.metaKey || e.ctrlKey) {
      U.set({ selection: U.selection.includes(c.id) ? U.selection.filter((x) => x !== c.id) : [...U.selection, c.id] });
      if (zone === 'body') return;
    } else if (!U.selection.includes(c.id)) U.set({ selection: [c.id] });

    if (U.tool === 'blade' && zone === 'body') {
      let t = timeAt(e.clientX);
      const near = Math.abs(t - usePB.getState().time) < 8 / U.zoom;
      if (near || e.altKey) t = usePB.getState().time;
      splitClipAt(c.id, t);
      return;
    }

    const pps0 = U.zoom;
    const dragKey = `drag:${Math.random().toString(36).slice(2)}`;
    const base = proj;
    const origMap = new Map(base.clips.map((x) => [x.id, x]));
    const upd = (fn: (d: Project) => void) => useProject.getState().update(fn, dragKey);
    const timeNow = usePB.getState().time;

    // --- trimming ---
    if (zone === 'left' || zone === 'right') {
      const o = origMap.get(c.id)!;
      const ripple = U.tool === 'ripple';
      const roll = U.tool === 'roll';
      const neighbor = roll
        ? base.clips.find((x) => x.trackId === o.trackId && x.id !== o.id && (zone === 'right' ? Math.abs(x.start - (o.start + o.dur)) < 0.05 : Math.abs(x.start + x.dur - o.start) < 0.05))
        : undefined;
      const targets = snapTargets(base, [o.id, ...(neighbor ? [neighbor.id] : [])], timeNow);
      const sx = e.clientX;
      const lim = sourceLimit(base, o);
      const prevEnd = Math.max(0, ...base.clips.filter((x) => x.trackId === o.trackId && x.id !== o.id && x.start + x.dur <= o.start + 0.001).map((x) => x.start + x.dur));
      const nextStart = Math.min(Infinity, ...base.clips.filter((x) => x.trackId === o.trackId && x.id !== o.id && x.start >= o.start + o.dur - 0.001).map((x) => x.start));
      startDrag(
        e,
        (ev) => {
          let delta = (ev.clientX - sx) / pps0;
          const edge = zone === 'left' ? o.start : o.start + o.dur;
          if (U.snap) {
            const s = snapTo(edge + delta, targets, pps0);
            setSnapLine(s);
            if (s != null) delta = s - edge;
          }
          if (neighbor) {
            // roll edit
            const A = zone === 'right' ? o : neighbor;
            const B = zone === 'right' ? neighbor : o;
            const aLim = sourceLimit(base, A);
            const bLim = sourceLimit(base, B);
            delta = clamp(delta, -(A.dur - MIN_DUR), B.dur - MIN_DUR);
            delta = clamp(delta, -Infinity, (aLim - A.in) / A.speed - A.dur);
            delta = clamp(delta, -B.in / B.speed, Infinity);
            void bLim;
            upd((d) => {
              const a = d.clips.find((x) => x.id === A.id)!;
              const b = d.clips.find((x) => x.id === B.id)!;
              a.dur = A.dur + delta;
              b.start = B.start + delta;
              b.in = B.in + delta * B.speed;
              b.dur = B.dur - delta;
            });
            return;
          }
          if (zone === 'left') {
            delta = clamp(delta, -o.in / o.speed, o.dur - MIN_DUR);
            if (!ripple) delta = Math.max(delta, prevEnd - o.start);
            delta = Math.max(delta, -o.start);
            upd((d) => {
              const x = d.clips.find((k) => k.id === o.id)!;
              x.in = o.in + delta * o.speed;
              x.dur = o.dur - delta;
              if (ripple) {
                x.start = o.start;
                for (const k of d.clips) {
                  const oc = origMap.get(k.id)!;
                  const tr = d.tracks.find((t) => t.id === k.trackId);
                  if (k.id !== o.id && !tr?.locked && oc.start >= o.start + o.dur - 0.001) k.start = oc.start - delta;
                }
              } else x.start = o.start + delta;
              const origKf = o.kf;
              x.kf = JSON.parse(JSON.stringify(origKf));
              if (!ripple) shiftKf(x, delta);
            });
          } else {
            delta = clamp(delta, MIN_DUR - o.dur, (lim - o.in) / o.speed - o.dur);
            if (!ripple) delta = Math.min(delta, nextStart - (o.start + o.dur));
            upd((d) => {
              const x = d.clips.find((k) => k.id === o.id)!;
              x.dur = o.dur + delta;
              if (ripple)
                for (const k of d.clips) {
                  const oc = origMap.get(k.id)!;
                  const tr = d.tracks.find((t) => t.id === k.trackId);
                  if (k.id !== o.id && !tr?.locked && oc.start >= o.start + o.dur - 0.001) k.start = oc.start + delta;
                }
            });
          }
        },
        () => setSnapLine(null),
      );
      return;
    }

    // --- slip ---
    if (U.tool === 'slip') {
      const o = origMap.get(c.id)!;
      const lim = sourceLimit(base, o);
      if (!isFinite(lim)) return;
      const sx = e.clientX;
      startDrag(e, (ev) => {
        const delta = (ev.clientX - sx) / pps0;
        const nin = clamp(o.in - delta * o.speed, 0, Math.max(0, lim - o.dur * o.speed));
        upd((d) => {
          const x = d.clips.find((k) => k.id === o.id)!;
          x.in = nin;
        });
      }, () => null);
      return;
    }

    // --- move ---
    const ids = useUI.getState().selection.includes(c.id) ? useUI.getState().selection : [c.id];
    const group = ids.map((i) => origMap.get(i)!).filter(Boolean).filter((x) => !base.tracks.find((t) => t.id === x.trackId)?.locked);
    if (!group.length) return;
    const origTrackIdx = new Map(group.map((g) => [g.id, base.tracks.findIndex((t) => t.id === g.trackId)]));
    const clickedIdx = origTrackIdx.get(c.id) ?? 0;
    const targets = snapTargets(base, ids, timeNow);
    const sx = e.clientX;
    const minStart = Math.min(...group.map((g) => g.start));
    startDrag(
      e,
      (ev) => {
        let dt = (ev.clientX - sx) / pps0;
        dt = Math.max(dt, -minStart);
        if (U.snap) {
          let best: number | null = null;
          let bd = 9 / pps0;
          for (const g of group)
            for (const edge of [g.start + dt, g.start + g.dur + dt]) {
              const s = snapTo(edge, targets, pps0, 9);
              if (s != null && Math.abs(s - edge) < bd) {
                bd = Math.abs(s - edge);
                best = s - edge;
              }
            }
          if (best != null) {
            dt += best;
            setSnapLine(group.map((g) => g.start + dt).concat(group.map((g) => g.start + g.dur + dt)).find((v) => targets.some((tt) => Math.abs(tt - v) < 1e-6)) ?? null);
          } else setSnapLine(null);
        }
        const hit = trackAt(ev.clientY);
        const tIdx = hit ? base.tracks.findIndex((t) => t.id === hit.id) : clickedIdx;
        const di = tIdx - clickedIdx;
        upd((d) => {
          for (const g of group) {
            const x = d.clips.find((k) => k.id === g.id)!;
            x.start = Math.max(0, g.start + dt);
            const oi = origTrackIdx.get(g.id)!;
            const tgt = base.tracks[oi + di];
            const origTrack = base.tracks[oi];
            if (tgt && tgt.kind === origTrack.kind && !tgt.locked && (g.kind !== 'media' || true)) x.trackId = tgt.id;
            else x.trackId = origTrack.id;
          }
        });
      },
      (moved) => {
        setSnapLine(null);
        if (moved) upd((d) => resolveOverlaps(d, group.map((g) => g.id)));
      },
    );
  };

  /* ------------------ drag & drop from panels ------------------ */
  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDropHint(null);
    const t = timeAt(e.clientX);
    const trk = trackAt(e.clientY);
    const mid = e.dataTransfer.getData('application/x-media');
    const gen = e.dataTransfer.getData('application/x-gen');
    const trans = e.dataTransfer.getData('application/x-trans');
    if (mid) addClipFromMedia(mid, trk?.id, t);
    else if (gen) {
      const g = JSON.parse(gen) as { type: GenType; p?: Record<string, any>; name?: string; dur?: number };
      addGenerator(g.type, { trackId: trk?.kind === 'video' ? trk.id : undefined, start: t, p: g.p, name: g.name, dur: g.dur });
    } else if (trans && trk) {
      const p = useProject.getState().project;
      const c = p.clips.filter((x) => x.trackId === trk.id).find((x) => t >= x.start - 0.3 && t < x.start + x.dur);
      if (c) {
        const nearEnd = t > c.start + c.dur / 2;
        const target = nearEnd ? p.clips.find((x) => x.trackId === trk.id && Math.abs(x.start - (c.start + c.dur)) < 0.05) : c;
        const id = target?.id || c.id;
        patchClip([id], (k) => {
          k.transIn = { type: trans, dur: Math.min(1, k.dur * 0.8) };
        });
        useUI.getState().set({ selection: [id] });
      }
    } else if (e.dataTransfer.files.length) {
      const before = new Set(useProject.getState().project.media.map((m) => m.id));
      await importFiles(e.dataTransfer.files);
      let at = t;
      for (const m of useProject.getState().project.media) {
        if (before.has(m.id)) continue;
        const id = addClipFromMedia(m.id, trk?.id, at);
        const c = useProject.getState().project.clips.find((x) => x.id === id);
        if (c) at += c.dur;
      }
    }
  };

  const fit = () => {
    const w = (scrollRef.current?.clientWidth || 800) - HEADER_W - 40;
    const d = Math.max(5, projectDuration(useProject.getState().project));
    useUI.getState().set({ zoom: clamp(w / d, 4, 600) });
    if (scrollRef.current) scrollRef.current.scrollLeft = 0;
  };

  const onWheel = (e: React.WheelEvent) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const el = scrollRef.current!;
    const r = laneRef.current!.getBoundingClientRect();
    const tAt = (e.clientX - r.left) / pps;
    const nz = clamp(pps * (1 - e.deltaY * 0.0025), 4, 800);
    useUI.getState().set({ zoom: nz });
    requestAnimationFrame(() => {
      el.scrollLeft += tAt * nz - tAt * pps;
    });
  };

  const selClips = useMemo(() => project.clips.filter((c) => sel.includes(c.id)), [project.clips, sel]);
  const mediaMap = useMemo(() => new Map(project.media.map((m) => [m.id, m])), [project.media]);
  const vTracks = tracks.filter((t) => t.kind === 'video');
  const aTracks = tracks.filter((t) => t.kind === 'audio');

  return (
    <div className="flex flex-col h-full min-h-0" style={{ background: 'var(--bg1)' }}>
      {/* toolbar */}
      <div className="flex items-center gap-1 px-2 h-[34px] border-b shrink-0 overflow-x-auto" style={{ borderColor: 'var(--line)', background: 'var(--bg2)' }}>
        {TOOLS.map((t) => (
          <button key={t.id} className={`btn icon ${tool === t.id ? 'on' : ''}`} title={`${t.label} (${t.key})`} onClick={() => useUI.getState().set({ tool: t.id })}>
            <t.icon size={14} />
          </button>
        ))}
        <div className="w-px h-5 mx-1" style={{ background: 'var(--line)' }} />
        <button className={`btn icon ${snap ? 'on' : ''}`} title="Snapping (S)" onClick={() => useUI.getState().set({ snap: !snap })}>
          <Magnet size={14} />
        </button>
        <button className="btn icon" title="Split at playhead (Ctrl/Cmd+K)" onClick={() => splitAt(usePB.getState().time)}>
          <Scissors size={14} className="rotate-90" />
        </button>
        <button className="btn icon" title="Delete (Del)" onClick={() => deleteClips(sel)}>
          <Trash2 size={14} />
        </button>
        <button className="btn sm" title="Ripple delete (Shift+Del)" onClick={() => deleteClips(sel, true)}>
          <ChevronsRight size={13} /> Ripple Del
        </button>
        <div className="w-px h-5 mx-1" style={{ background: 'var(--line)' }} />
        <button className="btn sm" title="Nest selected clips into a compound sequence" onClick={() => nestClips(sel)} disabled={!sel.length}>
          <Combine size={13} /> Nest
        </button>
        <button className="btn sm" title="Un-nest" onClick={() => selClips[0]?.nested && unnestClip(selClips[0].id)} disabled={!selClips[0]?.nested}>
          <Ungroup size={13} />
        </button>
        <button className="btn sm" title="Add marker (M)" onClick={() => addMarker(usePB.getState().time)}>
          <Flag size={13} /> Marker
        </button>
        <button className="btn sm" title="Mark in (I)" onClick={() => setInOut(usePB.getState().time, undefined)}>
          <BracketsIcon size={13} /> In
        </button>
        <button className="btn sm" title="Mark out (O)" onClick={() => setInOut(undefined, usePB.getState().time)}>
          Out
        </button>
        <button className="btn sm ghost" title="Clear in/out (Alt+X)" onClick={() => setInOut(null, null)}>
          ✕
        </button>
        <div className="flex-1" />
        <button className="btn sm" onClick={() => addTrack('video')}>
          <Plus size={12} /> <Film size={12} />
        </button>
        <button className="btn sm" onClick={() => addTrack('audio')}>
          <Plus size={12} /> <Mic2 size={12} />
        </button>
        <div className="w-px h-5 mx-1" style={{ background: 'var(--line)' }} />
        <button className="btn icon" title="Zoom out (-)" onClick={() => useUI.getState().set({ zoom: clamp(pps / 1.4, 4, 800) })}>
          <ZoomOut size={14} />
        </button>
        <input type="range" className="w-24" min={Math.log(4)} max={Math.log(800)} step={0.01} value={Math.log(pps)} onChange={(e) => useUI.getState().set({ zoom: Math.exp(parseFloat(e.target.value)) })} />
        <button className="btn icon" title="Zoom in (=)" onClick={() => useUI.getState().set({ zoom: clamp(pps * 1.4, 4, 800) })}>
          <ZoomIn size={14} />
        </button>
        <button className="btn icon" title="Fit timeline (\\)" onClick={fit}>
          <Layers size={14} />
        </button>
      </div>

      <div
        ref={scrollRef}
        className="flex-1 overflow-auto relative min-h-0"
        onWheel={onWheel}
        onDragOver={(e) => {
          e.preventDefault();
          const trk = trackAt(e.clientY);
          if (trk) setDropHint({ track: trk.id, t: timeAt(e.clientX) });
        }}
        onDragLeave={() => setDropHint(null)}
        onDrop={handleDrop}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          if (tool === 'hand') {
            const el = scrollRef.current!;
            const sx = e.clientX;
            const sy = e.clientY;
            const sl = el.scrollLeft;
            const st = el.scrollTop;
            startDrag(e, (ev) => {
              el.scrollLeft = sl - (ev.clientX - sx);
              el.scrollTop = st - (ev.clientY - sy);
            }, () => null);
            return;
          }
          if (!e.shiftKey) useUI.getState().set({ selection: [] });
        }}
      >
        <div style={{ width: HEADER_W + totalW, minHeight: '100%', position: 'relative' }}>
          {/* ruler */}
          <div className="flex sticky top-0 z-30" style={{ height: RULER_H, background: 'var(--bg2)', borderBottom: '1px solid var(--line)' }}>
            <div className="sticky left-0 z-40 flex items-center px-2 border-r mono text-[12px] font-semibold" style={{ width: HEADER_W, background: 'var(--bg2)', borderColor: 'var(--line)', color: 'var(--accent)' }}>
              <TimeLabel fps={fps} />
            </div>
            <div ref={laneRef} className="relative flex-1 overflow-visible">
              <Ruler pps={pps} scrollLeft={scroll.l} viewW={scroll.w} markers={project.markers} inP={project.inPoint} outP={project.outPoint} fps={fps} onScrub={scrub} />
            </div>
          </div>
          {/* tracks */}
          {tracks.map((t) => {
            const idx = t.kind === 'video' ? vTracks.indexOf(t) : aTracks.indexOf(t);
            return (
              <div key={t.id} className="flex" style={{ height: t.height }}>
                <div className="sticky left-0 z-20 shrink-0" style={{ width: HEADER_W, height: t.height }} onPointerDown={(e) => e.stopPropagation()}>
                  <TrackHeader t={t} index={t.kind === 'video' ? vTracks.length - idx : idx + 1} />
                </div>
                <div
                  ref={(el) => {
                    rows.current[t.id] = el;
                  }}
                  className="relative flex-1 border-b"
                  style={{
                    height: t.height,
                    borderColor: 'var(--line)',
                    background: t.kind === 'video' ? 'repeating-linear-gradient(90deg, transparent 0 ' + (pps * 1 - 1) + 'px, #ffffff06 ' + (pps * 1 - 1) + 'px ' + pps * 1 + 'px), #0f0f16' : 'repeating-linear-gradient(90deg, transparent 0 ' + (pps * 1 - 1) + 'px, #ffffff06 ' + (pps * 1 - 1) + 'px ' + pps * 1 + 'px), #0c1311',
                    opacity: t.locked ? 0.7 : 1,
                    boxShadow: dropHint?.track === t.id ? 'inset 0 0 0 1px var(--accent)' : undefined,
                  }}
                >
                  {t.locked && <div className="absolute inset-0 pointer-events-none" style={{ background: 'repeating-linear-gradient(45deg,#0000 0 6px,#ffffff08 6px 12px)' }} />}
                  {project.clips
                    .filter((c) => c.trackId === t.id)
                    .map((c) => {
                      const m = c.mediaId ? mediaMap.get(c.mediaId) : undefined;
                      return <ClipView key={c.id} c={c} pps={pps} h={t.height} selected={sel.includes(c.id)} tool={tool} onDown={onClipDown} mediaKind={m?.kind} hasPeaks={!!(c.mediaId && runtime.get(c.mediaId)?.peaks)} />;
                    })}
                  {project.clips
                    .filter((c) => c.trackId === t.id && c.transIn)
                    .map((c) => {
                      const prev = project.clips.find((x) => x.trackId === t.id && Math.abs(x.start + x.dur - c.start) < 0.05);
                      const w = c.transIn!.dur * pps;
                      const left = c.start * pps - (prev ? w / 2 : 0);
                      return (
                        <div key={'tr' + c.id} className="absolute z-[5] flex items-center justify-center text-[9px] font-bold cursor-pointer overflow-hidden"
                          style={{ left, width: w, top: 4, height: t.height - 8, background: 'linear-gradient(90deg,#fff3,#fff6,#fff3)', border: '1px solid #fffa', borderRadius: 4, color: '#fff', mixBlendMode: 'screen' }}
                          title={`Transition: ${c.transIn!.type}`}
                          onPointerDown={(e) => { e.stopPropagation(); useUI.getState().set({ selection: [c.id] }); }}>
                          ⨯
                        </div>
                      );
                    })}
                </div>
              </div>
            );
          })}
          {/* playhead */}
          <Playhead pps={pps} scrollRef={scrollRef} />
          {snapLine != null && <div className="absolute top-0 bottom-0 z-[26] pointer-events-none w-px" style={{ left: HEADER_W + snapLine * pps, background: '#facc15' }} />}
          {trackH === 0 && <div className="p-6 text-[var(--dim)]">No tracks</div>}
        </div>
      </div>
    </div>
  );
}
