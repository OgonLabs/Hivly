import { useEffect, useRef, useState } from 'react';
import {
  Play, Pause, SkipBack, SkipForward, StepBack, StepForward, Repeat, Camera, Grid3x3, Zap, Maximize, Cpu, Rewind, FastForward, Flag, Volume2, EyeOff,
} from 'lucide-react';
import { usePB, useProject, useUI } from '../store';
import { getEngine } from '../engine/engine';
import { fmtTC, projectDuration, downloadBlob, paramValue, clamp } from '../lib/utils';
import { layerRect } from '../lib/geometry';
import { setParam, addMarker, setInOut } from '../ops';
import { useTracker } from './trackerStore';
import { runtime } from '../engine/runtime';

function Transport() {
  const playing = usePB((s) => s.playing);
  const rate = usePB((s) => s.rate);
  const loop = useUI((s) => s.loop);
  const fps = useProject((s) => s.project.fps);
  const eng = getEngine();
  return (
    <div className="flex items-center justify-center gap-1">
      <button className="btn icon ghost" title="Go to start (Home)" onClick={() => eng.seek(0)}>
        <SkipBack size={15} />
      </button>
      <button className="btn icon ghost" title="Rewind (J)" onClick={() => eng.shuttle(-1)}>
        <Rewind size={15} />
      </button>
      <button className="btn icon ghost" title="Previous frame (←)" onClick={() => eng.step(-1)}>
        <StepBack size={15} />
      </button>
      <button className="btn icon primary !w-9 !h-8 !rounded-full" title="Play / Pause (Space)" onClick={() => eng.toggle()}>
        {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
      </button>
      <button className="btn icon ghost" title="Next frame (→)" onClick={() => eng.step(1)}>
        <StepForward size={15} />
      </button>
      <button className="btn icon ghost" title="Fast forward (L)" onClick={() => eng.shuttle(1)}>
        <FastForward size={15} />
      </button>
      <button className="btn icon ghost" title="Go to end (End)" onClick={() => eng.seek(projectDuration(useProject.getState().project))}>
        <SkipForward size={15} />
      </button>
      <button className={`btn icon ghost ${loop ? 'on' : ''}`} title="Loop" onClick={() => useUI.getState().set({ loop: !loop })}>
        <Repeat size={14} />
      </button>
      {playing && rate !== 1 && <span className="mono text-[11px] text-amber-400 w-8">{rate}×</span>}
      <span className="hidden">{fps}</span>
    </div>
  );
}

function TimeReadout() {
  const t = usePB((s) => s.time);
  const fps = useProject((s) => s.project.fps);
  const dur = useProject((s) => projectDuration(s.project));
  return (
    <div className="mono text-[13px] flex items-center gap-2">
      <span style={{ color: 'var(--accent)' }} className="font-semibold">
        {fmtTC(t, fps)}
      </span>
      <span className="text-[var(--dim)]">/ {fmtTC(dur, fps)}</span>
    </div>
  );
}

export function Monitor() {
  const eng = getEngine();
  const wrap = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 640, h: 360 });
  const project = useProject((s) => s.project);
  const sel = useUI((s) => s.selection);
  const safe = useUI((s) => s.safeAreas);
  const zebra = useUI((s) => s.zebra);
  const ps = useUI((s) => s.previewScale);
  const proxies = useUI((s) => s.useProxies);
  const maskEdit = useUI((s) => s.maskEdit);
  const trackMode = useUI((s) => s.trackMode);
  const time = usePB((s) => s.time);
  const tracker = useTracker();
  const [fps, setFps] = useState(0);
  const [bypass, setBypass] = useState(false);

  useEffect(() => {
    const h = holder.current!;
    eng.canvas.style.display = 'block';
    h.appendChild(eng.canvas);
    return () => {
      if (eng.canvas.parentElement === h) h.removeChild(eng.canvas);
    };
  }, [eng]);

  useEffect(() => {
    const el = wrap.current!;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      const ar = project.width / project.height;
      let w = r.width - 16;
      let h = w / ar;
      if (h > r.height - 16) {
        h = r.height - 16;
        w = h * ar;
      }
      setBox({ w: Math.max(80, w), h: Math.max(45, h) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [project.width, project.height]);

  useEffect(() => {
    const i = setInterval(() => setFps(eng.fps), 1000);
    return () => clearInterval(i);
  }, [eng]);

  const clip = project.clips.find((c) => c.id === sel[0]);
  const lt = clip ? clamp(time - clip.start, 0, clip.dur) : 0;
  const visual = clip && !(clip.kind === 'media' && project.media.find((m) => m.id === clip.mediaId)?.kind === 'audio');
  const rect = clip && visual ? layerRect(clip, project, lt) : null;

  const toProj = (ev: { clientX: number; clientY: number }) => {
    const r = holder.current!.getBoundingClientRect();
    return { x: ((ev.clientX - r.left) / r.width) * project.width, y: ((ev.clientY - r.top) / r.height) * project.height };
  };

  const onOverlayDown = (e: React.PointerEvent) => {
    if (!clip || !rect || e.button !== 0) return;
    if (trackMode) {
      const p = toProj(e);
      const nx = (p.x - (rect.cx - rect.w / 2)) / rect.w;
      const ny = (p.y - (rect.cy - rect.h / 2)) / rect.h;
      const srcT = clip.in + (usePB.getState().time - clip.start) * clip.speed;
      tracker.set({ pt: { x: clamp(nx, 0, 1), y: clamp(ny, 0, 1), clipId: clip.id, srcT }, data: null });
      return;
    }
    if (maskEdit) return;
    if (clip.kind === 'media' && project.media.find((m) => m.id === clip.mediaId)?.kind === 'audio') return;
    const start = toProj(e);
    const x0 = paramValue(clip, 'x', lt);
    const y0 = paramValue(clip, 'y', lt);
    const mv = (ev: PointerEvent) => {
      const p = toProj(ev);
      const t = usePB.getState().time;
      setParam([clip.id], 'x', x0 + p.x - start.x, t, 'mon-x' + clip.id);
      setParam([clip.id], 'y', y0 + p.y - start.y, t, 'mon-x' + clip.id);
    };
    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  };

  const maskDrag = (mode: 'move' | 'size') => (e: React.PointerEvent) => {
    e.stopPropagation();
    if (!clip || !rect) return;
    const start = toProj(e);
    const mx = paramValue(clip, 'm.x', lt);
    const my = paramValue(clip, 'm.y', lt);
    const mw = paramValue(clip, 'm.w', lt);
    const mh = paramValue(clip, 'm.h', lt);
    const mv = (ev: PointerEvent) => {
      const p = toProj(ev);
      const dx = (p.x - start.x) / rect.w;
      const dy = (p.y - start.y) / rect.h;
      const t = usePB.getState().time;
      const key = 'mask' + clip.id + mode;
      if (mode === 'move') {
        setParam([clip.id], 'm.x', mx + dx, t, key);
        setParam([clip.id], 'm.y', my + dy, t, key);
      } else {
        setParam([clip.id], 'm.w', mw + dx, t, key);
        setParam([clip.id], 'm.h', mh + dy, t, key);
      }
    };
    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  };

  const scaleDrag = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (!clip || !rect) return;
    const cx = rect.cx;
    const cy = rect.cy;
    const p0 = toProj(e);
    const d0 = Math.max(10, Math.hypot(p0.x - cx, p0.y - cy));
    const s0 = paramValue(clip, 'scale', lt);
    const sx0 = paramValue(clip, 'scaleX', lt);
    const sy0 = paramValue(clip, 'scaleY', lt);
    const mv = (ev: PointerEvent) => {
      const p = toProj(ev);
      const ratio = clamp(Math.hypot(p.x - cx, p.y - cy) / d0, 0.1, 8);
      const t = usePB.getState().time;
      setParam([clip.id], 'scale', clamp(s0 * ratio, 5, 500), t, 'mon-sc' + clip.id);
      void sx0; void sy0;
    };
    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  };

  const rotateDrag = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (!clip || !rect) return;
    const cx = rect.cx;
    const cy = rect.cy;
    const p0 = toProj(e);
    const a0 = Math.atan2(p0.y - cy, p0.x - cx);
    const r0 = paramValue(clip, 'rotation', lt);
    const mv = (ev: PointerEvent) => {
      const p = toProj(ev);
      const deg = ((Math.atan2(p.y - cy, p.x - cx) - a0) * 180) / Math.PI;
      setParam([clip.id], 'rotation', Math.round((r0 + deg) * 10) / 10, usePB.getState().time, 'mon-rot' + clip.id);
    };
    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  };

  const sc = box.w / project.width;
  const snap = async () => {
    const b = await eng.snapshotPNG();
    if (b) downloadBlob(b, `${project.name}-frame.png`);
  };
  const proxyAvail = [...runtime.values()].some((r) => r.proxyUrl);

  return (
    <div className="flex flex-col h-full min-h-0" style={{ background: 'var(--bg0)' }}>
      <div className="flex items-center gap-1.5 px-2 h-[30px] border-b shrink-0" style={{ borderColor: 'var(--line)', background: 'var(--bg2)' }}>
        <span className="font-semibold text-[11px] uppercase tracking-wide text-[var(--dim)]">Program</span>
        <span className="lbl mono">
          {project.width}×{project.height} · {project.fps}fps · {eng.comp.W}×{eng.comp.H} preview · {fps} fps render
        </span>
        <div className="flex-1" />
        <select className="inp !h-[22px] text-[11px]" value={ps} onChange={(e) => useUI.getState().set({ previewScale: parseFloat(e.target.value) })} title="Preview resolution">
          <option value={1}>Full</option>
          <option value={0.5}>1/2</option>
          <option value={0.25}>1/4</option>
        </select>
        <button className={`btn sm ${bypass ? 'on' : ''}`} title="Bypass Color & FX (Before/After compare)" onClick={() => { const next = !bypass; setBypass(next); eng.bypassGrade = next; eng.dirty = true; }}>
          <EyeOff size={12} /> {bypass ? 'Bypassed' : 'Compare'}
        </button>
        <button className={`btn sm ${proxies ? 'on' : ''}`} title={proxyAvail ? 'Use proxy media for playback' : 'Generate proxies in the Media panel first'} onClick={() => useUI.getState().set({ useProxies: !proxies })}>
          <Cpu size={12} /> Proxy
        </button>
        <button className={`btn sm icon ${zebra ? 'on' : ''}`} title="Zebra / clipping warning" onClick={() => useUI.getState().set({ zebra: !zebra })}>
          <Zap size={12} />
        </button>
        <button className={`btn sm icon ${safe ? 'on' : ''}`} title="Safe areas" onClick={() => useUI.getState().set({ safeAreas: !safe })}>
          <Grid3x3 size={12} />
        </button>
        <button className="btn sm icon" title="Export current frame as PNG" onClick={snap}>
          <Camera size={12} />
        </button>
        <button className="btn sm icon" title="Fullscreen" onClick={() => holder.current?.parentElement?.requestFullscreen?.()}>
          <Maximize size={12} />
        </button>
      </div>
      <div ref={wrap} className="flex-1 min-h-0 flex items-center justify-center checker overflow-hidden">
        <div className="relative shadow-2xl bg-black" style={{ width: box.w, height: box.h, outline: '1px solid #000' }}>
          <div ref={holder} className="absolute inset-0" />
          <div className="absolute inset-0 overflow-hidden" style={{ cursor: trackMode ? 'crosshair' : maskEdit ? 'default' : 'move' }} onPointerDown={onOverlayDown}>
            {safe && (
              <>
                <div className="absolute border border-dashed border-white/40" style={{ inset: '5%' }} />
                <div className="absolute border border-dashed border-white/30" style={{ inset: '10%' }} />
                <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/20" />
                <div className="absolute top-1/2 left-0 right-0 h-px bg-white/20" />
              </>
            )}
            {clip && rect && visual && !trackMode && !maskEdit && (
              <div className="absolute pointer-events-none" style={{ left: (rect.cx - rect.w / 2) * sc, top: (rect.cy - rect.h / 2) * sc, width: rect.w * sc, height: rect.h * sc, border: '1px solid var(--accent)', transform: `rotate(${paramValue(clip, 'rotation', lt)}deg)`, boxShadow: '0 0 0 1px #0008' }}>
                <div
                  className="pointer-events-auto absolute left-1/2 -top-5 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-white border border-[var(--accent)] cursor-grab"
                  title="Drag to rotate"
                  onPointerDown={rotateDrag}
                />
                {[[0, 0, 'nwse-resize'], [1, 0, 'nesw-resize'], [0, 1, 'nesw-resize'], [1, 1, 'nwse-resize']].map(([a, b, cur], i) => (
                  <div
                    key={i}
                    className="pointer-events-auto absolute w-2.5 h-2.5 bg-white border border-[var(--accent)] rounded-[1px]"
                    style={{ left: `calc(${(a as number) * 100}% - 5px)`, top: `calc(${(b as number) * 100}% - 5px)`, cursor: cur as string }}
                    title="Drag to scale"
                    onPointerDown={scaleDrag}
                  />
                ))}
              </div>
            )}
            {clip && rect && clip.mask && maskEdit && (
              <div
                className="absolute"
                style={{
                  left: (rect.cx - rect.w / 2 + (paramValue(clip, 'm.x', lt) - paramValue(clip, 'm.w', lt)) * rect.w) * sc,
                  top: (rect.cy - rect.h / 2 + (paramValue(clip, 'm.y', lt) - paramValue(clip, 'm.h', lt)) * rect.h) * sc,
                  width: paramValue(clip, 'm.w', lt) * 2 * rect.w * sc,
                  height: paramValue(clip, 'm.h', lt) * 2 * rect.h * sc,
                  border: '2px solid #fbbf24',
                  borderRadius: clip.mask.shape === 'ellipse' ? '50%' : 2,
                  background: '#fbbf2418',
                  cursor: 'move',
                  transform: `rotate(${paramValue(clip, 'm.rot', lt)}deg)`,
                }}
                onPointerDown={maskDrag('move')}
              >
                <div className="absolute w-3 h-3 bg-amber-300 border border-black rounded-sm" style={{ right: -6, bottom: -6, cursor: 'nwse-resize' }} onPointerDown={maskDrag('size')} />
              </div>
            )}
            {trackMode && tracker.pt && clip && rect && tracker.pt.clipId === clip.id && (
              <div className="absolute pointer-events-none" style={{ left: (rect.cx - rect.w / 2 + tracker.pt.x * rect.w) * sc - 12, top: (rect.cy - rect.h / 2 + tracker.pt.y * rect.h) * sc - 12, width: 24, height: 24, border: '2px solid #22d3ee', borderRadius: 4 }}>
                <div className="absolute left-1/2 top-1/2 w-1 h-1 bg-cyan-300 -translate-x-1/2 -translate-y-1/2" />
              </div>
            )}
            {tracker.data && clip && rect && tracker.data.clipId === clip.id && (
              <svg className="absolute inset-0 pointer-events-none" width="100%" height="100%">
                <polyline fill="none" stroke="#22d3ee" strokeWidth="2" points={tracker.data.pts.map((p) => `${(rect.cx - rect.w / 2 + p.x * rect.w) * sc},${(rect.cy - rect.h / 2 + p.y * rect.h) * sc}`).join(' ')} />
              </svg>
            )}
          </div>
        </div>
      </div>
      <div className="h-[40px] shrink-0 border-t flex items-center px-3 gap-3" style={{ borderColor: 'var(--line)', background: 'var(--bg2)' }}>
        <TimeReadout />
        <div className="flex-1">
          <Transport />
        </div>
        <button className="btn sm icon" title="Mark in (I)" onClick={() => setInOut(usePB.getState().time, undefined)}>
          I
        </button>
        <button className="btn sm icon" title="Mark out (O)" onClick={() => setInOut(undefined, usePB.getState().time)}>
          O
        </button>
        <button className="btn sm icon" title="Marker (M)" onClick={() => addMarker(usePB.getState().time)}>
          <Flag size={12} />
        </button>
        <Volume2 size={13} className="text-[var(--dim)]" />
      </div>
    </div>
  );
}
