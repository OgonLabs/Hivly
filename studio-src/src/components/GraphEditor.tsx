import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Trash2, Spline } from 'lucide-react';
import { useProject, usePB, useUI } from '../store';
import { useSelClips, Empty } from './ui';
import { PARAM_MAP, ALL_PARAMS } from '../lib/params';
import { clamp, evalKf, paramValue, DEFAULT_H } from '../lib/utils';
import { setKeyframes, toggleKeyframe } from '../ops';
import { getEngine } from '../engine/engine';
import type { Keyframe } from '../types';

const PRESETS: { name: string; h: [number, number, number, number] }[] = [
  { name: 'Ease', h: DEFAULT_H },
  { name: 'Ease In', h: [0.42, 0, 1, 1] },
  { name: 'Ease Out', h: [0, 0, 0.58, 1] },
  { name: 'Back', h: [0.34, 1.56, 0.64, 1] },
  { name: 'Anticipate', h: [0.36, -0.5, 0.64, 1] },
  { name: 'Snap', h: [0.9, 0, 0.1, 1] },
];

export function GraphEditor() {
  const clips = useSelClips();
  const clip = clips[0];
  const key = useUI((s) => s.graphKey);
  const set = useUI((s) => s.set);
  const time = usePB((s) => s.time);
  const [selIdx, setSelIdx] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 400, h: 240 });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [clip?.id]);

  const kfs: Keyframe[] = useMemo(() => (clip ? clip.kf[key] || [] : []), [clip, key]);
  const def = PARAM_MAP[key];

  if (!clip) return <Empty icon={<Spline size={26} />} text="Select a clip with keyframes to edit animation curves. Add keyframes with the ◆ buttons in the Inspector." />;

  const animatedKeys = Object.keys(clip.kf).filter((k) => clip.kf[k].length);
  const PADL = 44;
  const PADB = 22;
  const PADT = 10;
  const W = size.w;
  const H = size.h;
  let vmin = def?.min ?? 0;
  let vmax = def?.max ?? 1;
  if (kfs.length) {
    const vs = kfs.map((k) => k.v);
    const handleVs: number[] = [];
    kfs.forEach((k, i) => {
      const n = kfs[i + 1];
      if (n && k.interp === 'bezier') {
        const h = k.h || DEFAULT_H;
        handleVs.push(k.v + h[1] * (n.v - k.v), k.v + h[3] * (n.v - k.v));
      }
    });
    const lo = Math.min(...vs, ...handleVs);
    const hi = Math.max(...vs, ...handleVs);
    const span = Math.max(hi - lo, (def ? def.max - def.min : 1) * 0.05);
    vmin = lo - span * 0.15;
    vmax = hi + span * 0.15;
  }
  const tx = (t: number) => PADL + (t / clip.dur) * (W - PADL - 10);
  const vy = (v: number) => PADT + (1 - (v - vmin) / (vmax - vmin || 1)) * (H - PADT - PADB);
  const xt = (x: number) => ((x - PADL) / (W - PADL - 10)) * clip.dur;
  const yv = (y: number) => vmin + (1 - (y - PADT) / (H - PADT - PADB)) * (vmax - vmin);

  const curve = kfs.length
    ? Array.from({ length: 160 }, (_, i) => {
        const t = (i / 159) * clip.dur;
        return `${i ? 'L' : 'M'}${tx(t).toFixed(1)},${vy(evalKf(kfs, t)).toFixed(1)}`;
      }).join(' ')
    : '';
  const lt = clamp(time - clip.start, 0, clip.dur);

  const write = (n: Keyframe[], k: string) => setKeyframes(clip.id, key, n, k);
  const svgPos = (e: { clientX: number; clientY: number }) => {
    const r = box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const dragPoint = (i: number) => (e: React.PointerEvent) => {
    e.stopPropagation();
    setSelIdx(i);
    const hk = `drag:g${clip.id}${Date.now()}`;
    const mv = (ev: PointerEvent) => {
      const p = svgPos(ev);
      const cur = useProject.getState().project.clips.find((c) => c.id === clip.id)?.kf[key] || [];
      const lo = i > 0 ? cur[i - 1].t + 0.01 : 0;
      const hi = i < cur.length - 1 ? cur[i + 1].t - 0.01 : clip.dur;
      const nk = cur.map((k, j) => (j === i ? { ...k, t: clamp(xt(p.x), lo, hi), v: clamp(yv(p.y), def?.min ?? -1e9, def?.max ?? 1e9) } : k));
      write(nk, hk);
    };
    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  };

  const dragHandle = (i: number, which: 'out' | 'in') => (e: React.PointerEvent) => {
    e.stopPropagation();
    const hk = `drag:h${clip.id}${Date.now()}`;
    const mv = (ev: PointerEvent) => {
      const p = svgPos(ev);
      const cur = useProject.getState().project.clips.find((c) => c.id === clip.id)?.kf[key] || [];
      const a = cur[i];
      const b = cur[i + 1];
      if (!a || !b) return;
      const h = [...(a.h || DEFAULT_H)] as [number, number, number, number];
      const nx = clamp((xt(p.x) - a.t) / (b.t - a.t || 1), 0, 1);
      const ny = (yv(p.y) - a.v) / (b.v - a.v || 1e-6);
      if (which === 'out') {
        h[0] = nx;
        h[1] = ny;
      } else {
        h[2] = nx;
        h[3] = ny;
      }
      write(cur.map((k, j) => (j === i ? { ...k, interp: 'bezier' as const, h } : k)), hk);
    };
    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  };

  const setInterp = (interp: Keyframe['interp'], h?: [number, number, number, number]) => {
    if (!kfs[selIdx]) return;
    write(kfs.map((k, j) => (j === selIdx ? { ...k, interp, h: h || (interp === 'bezier' ? k.h || DEFAULT_H : undefined) } : k)), 'interp' + clip.id);
  };
  const del = () => {
    if (!kfs.length) return;
    write(kfs.filter((_, j) => j !== selIdx), 'del');
    setSelIdx(Math.max(0, selIdx - 1));
  };

  // grid
  const gridV: number[] = [];
  for (let i = 0; i <= 4; i++) gridV.push(vmin + ((vmax - vmin) * i) / 4);
  const gridT: number[] = [];
  const stepT = clip.dur / 8;
  for (let i = 0; i <= 8; i++) gridT.push(i * stepT);

  return (
    <div className="flex flex-col h-full min-h-[320px]">
      <div className="flex items-center gap-1.5 p-2 flex-wrap" style={{ background: 'var(--bg2)', borderBottom: '1px solid var(--line)' }}>
        <select className="inp" value={key} onChange={(e) => set({ graphKey: e.target.value })}>
          {animatedKeys.length > 0 && (
            <optgroup label="Animated">
              {animatedKeys.map((k) => (
                <option key={k} value={k}>
                  {PARAM_MAP[k]?.label || k}
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label="All parameters">
            {ALL_PARAMS.filter((p) => !animatedKeys.includes(p.key) && !/^c\.(lift|gamma|gain)/.test(p.key)).map((p) => (
              <option key={p.key} value={p.key}>
                {p.label} ({p.key})
              </option>
            ))}
          </optgroup>
        </select>
        <button className="btn sm" onClick={() => toggleKeyframe(clip.id, key, usePB.getState().time)} title="Add / remove keyframe at playhead">
          <Plus size={12} /> Key @ playhead
        </button>
        <button className="btn sm danger" onClick={del} disabled={!kfs.length}>
          <Trash2 size={12} />
        </button>
        <span className="mono lbl ml-auto">{def ? `${paramValue(clip, key, lt).toFixed(2)} ${def.unit || ''}` : ''}</span>
      </div>
      <div className="flex items-center gap-1 p-2 flex-wrap" style={{ borderBottom: '1px solid var(--line)' }}>
        <span className="lbl mr-1">Segment:</span>
        <button className="btn sm" onClick={() => setInterp('linear')}>Linear</button>
        <button className="btn sm" onClick={() => setInterp('hold')}>Hold</button>
        {PRESETS.map((p) => (
          <button key={p.name} className="btn sm" onClick={() => setInterp('bezier', p.h)}>
            {p.name}
          </button>
        ))}
      </div>
      <div ref={box} className="relative flex-1 min-h-[200px]" style={{ background: 'var(--bg0)' }}>
        {!kfs.length ? (
          <div className="absolute inset-0 flex items-center justify-center lbl text-center p-6">No keyframes on this parameter. Press “Key @ playhead” or double-click here to add one.</div>
        ) : null}
        <svg
          width={W}
          height={H}
          className="absolute inset-0"
          onDoubleClick={(e) => {
            const p = svgPos(e);
            const t = clamp(xt(p.x), 0, clip.dur);
            const v = kfs.length ? evalKf(kfs, t) : paramValue(clip, key, t);
            write([...kfs, { t, v, interp: 'linear' as const }], 'addkf');
          }}
          onPointerDown={(e) => {
            const p = svgPos(e);
            getEngine().seek(clip.start + clamp(xt(p.x), 0, clip.dur));
          }}
        >
          {gridV.map((v, i) => (
            <g key={i}>
              <line x1={PADL} x2={W - 10} y1={vy(v)} y2={vy(v)} stroke="#20202e" />
              <text x={PADL - 4} y={vy(v) + 3} fill="#777790" fontSize="9" textAnchor="end" className="mono">
                {Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(2)}
              </text>
            </g>
          ))}
          {gridT.map((t, i) => (
            <g key={i}>
              <line y1={PADT} y2={H - PADB} x1={tx(t)} x2={tx(t)} stroke="#20202e" />
              <text x={tx(t)} y={H - 8} fill="#777790" fontSize="9" textAnchor="middle" className="mono">
                {t.toFixed(1)}s
              </text>
            </g>
          ))}
          <line x1={tx(lt)} x2={tx(lt)} y1={PADT} y2={H - PADB} stroke="#ff4d5e" strokeWidth={1.2} />
          {curve && <path d={curve} fill="none" stroke="var(--accent)" strokeWidth={2} />}
          {kfs.map((k, i) => {
            const n = kfs[i + 1];
            if (!n || k.interp !== 'bezier') return null;
            const h = k.h || DEFAULT_H;
            const p1 = { x: tx(k.t + h[0] * (n.t - k.t)), y: vy(k.v + h[1] * (n.v - k.v)) };
            const p2 = { x: tx(k.t + h[2] * (n.t - k.t)), y: vy(k.v + h[3] * (n.v - k.v)) };
            return (
              <g key={'h' + i}>
                <line x1={tx(k.t)} y1={vy(k.v)} x2={p1.x} y2={p1.y} stroke="#fbbf24" strokeOpacity={0.7} />
                <line x1={tx(n.t)} y1={vy(n.v)} x2={p2.x} y2={p2.y} stroke="#fbbf24" strokeOpacity={0.7} />
                <circle cx={p1.x} cy={p1.y} r={4.5} fill="#fbbf24" stroke="#000" onPointerDown={dragHandle(i, 'out')} style={{ cursor: 'pointer' }} />
                <circle cx={p2.x} cy={p2.y} r={4.5} fill="#fbbf24" stroke="#000" onPointerDown={dragHandle(i, 'in')} style={{ cursor: 'pointer' }} />
              </g>
            );
          })}
          {kfs.map((k, i) => (
            <rect
              key={i}
              x={tx(k.t) - 5}
              y={vy(k.v) - 5}
              width={10}
              height={10}
              transform={`rotate(45 ${tx(k.t)} ${vy(k.v)})`}
              fill={i === selIdx ? '#fff' : 'var(--accent)'}
              stroke="#000"
              strokeWidth={1.5}
              style={{ cursor: 'grab' }}
              onPointerDown={dragPoint(i)}
            />
          ))}
        </svg>
      </div>
      <div className="lbl p-2">
        Drag diamonds to change time/value · drag yellow handles to shape Bézier easing · double-click graph to add a key.
        {kfs[selIdx] && (
          <span className="mono ml-2">
            Key {selIdx + 1}: t={kfs[selIdx].t.toFixed(2)}s v={kfs[selIdx].v.toFixed(2)} ({kfs[selIdx].interp})
          </span>
        )}
      </div>
    </div>
  );
}
