import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight, Diamond, RotateCcw, Spline } from 'lucide-react';
import { usePB, useProject, useUI } from '../store';
import type { ParamDef } from '../lib/params';
import { PARAM_MAP } from '../lib/params';
import { clamp, paramValue } from '../lib/utils';
import { setParam, toggleKeyframe, clearKeyframes } from '../ops';
import type { Clip } from '../types';

export function Section({ title, children, defaultOpen = true, right, icon }: { title: string; children: ReactNode; defaultOpen?: boolean; right?: ReactNode; icon?: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <div className="sect-h" onClick={() => setOpen(!open)}>
        {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        {icon}
        <span className="flex-1">{title}</span>
        <span onClick={(e) => e.stopPropagation()}>{right}</span>
      </div>
      {open && <div className="px-3 py-2 flex flex-col gap-1.5">{children}</div>}
    </div>
  );
}

export function Row({ label, children, w = 92 }: { label: string; children: ReactNode; w?: number }) {
  return (
    <div className="flex items-center gap-2 min-h-[24px]">
      <span className="lbl truncate" style={{ width: w }} title={label}>
        {label}
      </span>
      <div className="flex-1 flex items-center gap-2 min-w-0">{children}</div>
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      className="flex items-center gap-2 cursor-pointer"
      onClick={() => onChange(!on)}
      type="button"
    >
      <span className="relative inline-block w-7 h-4 rounded-full transition-colors" style={{ background: on ? 'var(--accent)' : 'var(--bg4)' }}>
        <span className="absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all" style={{ left: on ? 14 : 2 }} />
      </span>
      {label && <span className="text-[11px]">{label}</span>}
    </button>
  );
}

export function NumSlider({ value, min, max, step = 1, onChange, unit, w = 54, decimals }: { value: number; min: number; max: number; step?: number; onChange: (v: number) => void; unit?: string; w?: number; decimals?: number }) {
  const d = decimals ?? (step >= 1 ? 0 : step >= 0.1 ? 1 : step >= 0.01 ? 2 : 3);
  return (
    <>
      <input type="range" className="flex-1" min={min} max={max} step={step} value={clamp(value, min, max)} onChange={(e) => onChange(parseFloat(e.target.value))} />
      <input
        type="number"
        className="inp mono text-right"
        style={{ width: w }}
        value={Number.isFinite(value) ? +value.toFixed(d) : 0}
        step={step}
        onChange={(e) => {
          const v = parseFloat(e.target.value);
          if (!isNaN(v)) onChange(v);
        }}
      />
      {unit && <span className="lbl w-4">{unit}</span>}
    </>
  );
}

export function useSelClips(): Clip[] {
  const sel = useUI((s) => s.selection);
  const clips = useProject((s) => s.project.clips);
  return clips.filter((c) => sel.includes(c.id));
}

/** parameter row with keyframe support */
export function ParamRow({ ids, def, label }: { ids: string[]; def: ParamDef; label?: string }) {
  const clip = useProject((s) => s.project.clips.find((c) => c.id === ids[0]));
  const time = usePB((s) => (s.playing ? Math.round(s.time * 5) / 5 : s.time));
  const set = useUI((s) => s.set);
  if (!clip) return null;
  const lt = clamp(time - clip.start, 0, clip.dur);
  const value = paramValue(clip, def.key, lt);
  const kfs = clip.kf[def.key];
  const animated = !!kfs?.length;
  const onKf = animated && kfs.some((k) => Math.abs(k.t - lt) < 0.02);
  return (
    <div className="flex items-center gap-2 min-h-[24px] group">
      <span className="lbl truncate" style={{ width: 92 }} title={`${def.label} — double-click to reset`} onDoubleClick={() => {
        clearKeyframes(ids[0], def.key);
        setParam(ids, def.key, def.def, time, 'reset');
      }}>
        {label || def.label}
      </span>
      <NumSlider value={value} min={def.min} max={def.max} step={def.step} unit={def.unit && def.unit.length < 3 ? def.unit : undefined} onChange={(v) => setParam(ids, def.key, v, time)} />
      <button
        className="shrink-0 cursor-pointer"
        title={onKf ? 'Remove keyframe' : 'Add keyframe at playhead'}
        onClick={() => toggleKeyframe(ids[0], def.key, time)}
        style={{ color: animated ? 'var(--accent)' : 'var(--dim)' }}
      >
        <Diamond size={13} fill={onKf ? 'currentColor' : 'none'} />
      </button>
      {animated && (
        <button className="shrink-0 cursor-pointer text-[var(--dim)] hover:text-white" title="Open in graph editor" onClick={() => {
          const ui = useUI.getState();
          const side = ui.left.tabs.includes('graph') ? 'left' : 'right';
          set({ graphKey: def.key, [side]: { ...ui[side], active: 'graph' } } as any);
        }}>
          <Spline size={13} />
        </button>
      )}
    </div>
  );
}

export function ParamGroup({ ids, keys, cond }: { ids: string[]; keys: ParamDef[]; cond?: boolean }) {
  if (cond === false) return null;
  return (
    <>
      {keys.map((d) => (
        <ParamRow key={d.key} ids={ids} def={PARAM_MAP[d.key] || d} />
      ))}
    </>
  );
}

export function ResetBtn({ onClick, title = 'Reset' }: { onClick: () => void; title?: string }) {
  return (
    <button className="btn ghost sm icon" title={title} onClick={onClick}>
      <RotateCcw size={12} />
    </button>
  );
}

export function Empty({ icon, text }: { icon?: ReactNode; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 text-[var(--dim)] py-10 px-6 text-center">
      {icon}
      <div>{text}</div>
    </div>
  );
}

export function Progress({ value, label }: { value: number; label?: string }) {
  return (
    <div className="w-full">
      {label && <div className="text-[11px] text-[var(--dim)] mb-1">{label}</div>}
      <div className="h-1.5 rounded bg-[var(--bg4)] overflow-hidden">
        <div className="h-full transition-all" style={{ width: `${clamp(value, 0, 1) * 100}%`, background: 'var(--accent)' }} />
      </div>
    </div>
  );
}
