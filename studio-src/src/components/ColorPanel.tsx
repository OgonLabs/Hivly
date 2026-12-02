import { useRef, useState } from 'react';
import { Wand2, Upload, RotateCcw, Palette } from 'lucide-react';
import { useProject, usePB, useUI } from '../store';
import { Empty, NumSlider, ParamGroup, ParamRow, Row, Section, Toggle, useSelClips } from './ui';
import { COLOR_BASIC, EFFECT_PRESETS, LUT_PARAMS, QUAL_PARAMS, PARAM_MAP } from '../lib/params';
import { paramValue, clamp, uid } from '../lib/utils';
import { patchClip, setParam, setProjectField } from '../ops';
import { BUILTIN_LUTS, curveLookup, defaultCurves, identityCurve } from '../engine/luts';
import { getEngine } from '../engine/engine';
import type { Clip, CurvePt, ColorSpace } from '../types';

const S3 = Math.sqrt(3);

function Wheel({ ids, clip, name, k }: { ids: string[]; clip: Clip; name: 'lift' | 'gamma' | 'gain'; k: number }) {
  const time = usePB((s) => (s.playing ? Math.round(s.time * 5) / 5 : s.time));
  const lt = clamp(time - clip.start, 0, clip.dur);
  const r = paramValue(clip, `c.${name}R`, lt);
  const g = paramValue(clip, `c.${name}G`, lt);
  const b = paramValue(clip, `c.${name}B`, lt);
  const m = paramValue(clip, `c.${name}M`, lt);
  const x = clamp(r / k, -1, 1);
  const y = clamp((g - b) / (S3 * k), -1, 1);
  const ref = useRef<HTMLDivElement>(null);
  const apply = (cx: number, cy: number) => {
    const rect = ref.current!.getBoundingClientRect();
    let px = ((cx - rect.left) / rect.width) * 2 - 1;
    let py = -(((cy - rect.top) / rect.height) * 2 - 1);
    const len = Math.hypot(px, py);
    if (len > 1) {
      px /= len;
      py /= len;
    }
    const t = usePB.getState().time;
    const key = `wheel${name}${ids[0]}`;
    setParam(ids, `c.${name}R`, px * k, t, key);
    setParam(ids, `c.${name}G`, (-0.5 * px + (S3 / 2) * py) * k, t, key);
    setParam(ids, `c.${name}B`, (-0.5 * px - (S3 / 2) * py) * k, t, key);
  };
  const down = (e: React.PointerEvent) => {
    apply(e.clientX, e.clientY);
    const mv = (ev: PointerEvent) => apply(ev.clientX, ev.clientY);
    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  };
  const reset = () => {
    const t = usePB.getState().time;
    ['R', 'G', 'B', 'M'].forEach((c) => setParam(ids, `c.${name}${c}`, 0, t, 'wr' + name));
  };
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="lbl uppercase tracking-wider font-semibold flex items-center gap-1">
        {name}
        <button className="text-[var(--dim)] hover:text-white" onClick={reset} title="Reset">
          <RotateCcw size={10} />
        </button>
      </div>
      <div
        ref={ref}
        onPointerDown={down}
        onDoubleClick={reset}
        className="relative rounded-full cursor-crosshair"
        style={{
          width: 104,
          height: 104,
          background: 'radial-gradient(circle, #808080 0%, #80808000 70%), conic-gradient(from -30deg, #0f0 0deg, #ff0 60deg, #f00 120deg, #f0f 180deg, #00f 240deg, #0ff 300deg, #0f0 360deg)',
          boxShadow: 'inset 0 0 0 2px #000a, 0 0 0 1px var(--line)',
          filter: 'saturate(0.85) brightness(0.9)',
        }}
      >
        <div className="absolute left-1/2 top-0 bottom-0 w-px bg-black/30" />
        <div className="absolute top-1/2 left-0 right-0 h-px bg-black/30" />
        <div className="absolute w-3.5 h-3.5 rounded-full bg-white border-2 border-black" style={{ left: `calc(${50 + x * 50}% - 7px)`, top: `calc(${50 - y * 50}% - 7px)`, boxShadow: '0 0 0 1px #fff' }} />
      </div>
      <input type="range" className="w-[104px]" min={-1} max={1} step={0.005} value={m} onChange={(e) => setParam(ids, `c.${name}M`, parseFloat(e.target.value), usePB.getState().time, 'wm' + name)} />
      <div className="mono text-[10px] text-[var(--dim)]">
        {r.toFixed(2)} {g.toFixed(2)} {b.toFixed(2)} · {m.toFixed(2)}
      </div>
    </div>
  );
}

function CurvesEditor({ ids, clip }: { ids: string[]; clip: Clip }) {
  const [ch, setCh] = useState<'m' | 'r' | 'g' | 'b'>('m');
  const ref = useRef<SVGSVGElement>(null);
  const pts = clip.curves?.[ch] ?? identityCurve();
  const S = 220;
  const colors = { m: '#e5e7eb', r: '#f87171', g: '#4ade80', b: '#60a5fa' };
  const write = (np: CurvePt[]) =>
    patchClip(ids, (c) => {
      if (!c.curves) c.curves = defaultCurves();
      c.curves[ch] = np;
    }, 'curve' + ch + clip.id);
  const pos = (e: { clientX: number; clientY: number }) => {
    const r = ref.current!.getBoundingClientRect();
    return { x: clamp((e.clientX - r.left) / r.width, 0, 1), y: clamp(1 - (e.clientY - r.top) / r.height, 0, 1) };
  };
  const drag = (idx: number) => (e: React.PointerEvent) => {
    e.stopPropagation();
    const mv = (ev: PointerEvent) => {
      const p = pos(ev);
      const cur = useProject.getState().project.clips.find((c) => c.id === clip.id)?.curves?.[ch] ?? identityCurve();
      const np = cur.map((q, i) => (i === idx ? { x: idx === 0 || idx === cur.length - 1 ? q.x : clamp(p.x, cur[idx - 1].x + 0.01, cur[idx + 1].x - 0.01), y: p.y } : q));
      write(np);
    };
    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  };
  const addPt = (e: React.PointerEvent) => {
    const p = pos(e);
    const np = [...pts, p].sort((a, b) => a.x - b.x);
    write(np);
    const idx = np.findIndex((q) => q === p);
    drag(idx)(e);
  };
  const look = curveLookup(pts, 64);
  const path = Array.from(look)
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${(i / 63) * S},${(1 - v) * S}`)
    .join(' ');
  return (
    <div className="flex flex-col gap-2 items-center">
      <div className="flex gap-1">
        {(['m', 'r', 'g', 'b'] as const).map((c) => (
          <button key={c} className={`btn sm ${ch === c ? 'on' : ''}`} onClick={() => setCh(c)} style={{ color: colors[c] }}>
            {c === 'm' ? 'Master' : c.toUpperCase()}
          </button>
        ))}
        <button className="btn sm" onClick={() => patchClip(ids, (c) => (c.curves = undefined))}>
          Reset
        </button>
      </div>
      <svg ref={ref} width={S} height={S} className="rounded cursor-crosshair" style={{ background: 'var(--bg0)', border: '1px solid var(--line)' }} onPointerDown={addPt}>
        {[1, 2, 3].map((i) => (
          <g key={i}>
            <line x1={(i * S) / 4} y1={0} x2={(i * S) / 4} y2={S} stroke="#222233" />
            <line y1={(i * S) / 4} x1={0} y2={(i * S) / 4} x2={S} stroke="#222233" />
          </g>
        ))}
        <line x1={0} y1={S} x2={S} y2={0} stroke="#33334a" strokeDasharray="3 3" />
        <path d={path} fill="none" stroke={colors[ch]} strokeWidth={2} />
        {pts.map((p, i) => (
          <circle
            key={i}
            cx={p.x * S}
            cy={(1 - p.y) * S}
            r={5}
            fill={colors[ch]}
            stroke="#000"
            strokeWidth={1.5}
            style={{ cursor: 'grab' }}
            onPointerDown={drag(i)}
            onDoubleClick={() => i > 0 && i < pts.length - 1 && write(pts.filter((_, j) => j !== i))}
          />
        ))}
      </svg>
      <div className="lbl">Click to add points · drag to shape · double-click to remove</div>
    </div>
  );
}

export function ColorPanel() {
  const clips = useSelClips();
  const clip = clips[0];
  const ids = clips.map((c) => c.id);
  const project = useProject((s) => s.project);
  const fileRef = useRef<HTMLInputElement>(null);

  const importLut = async (f: File) => {
    const text = await f.text();
    const id = uid('lut');
    useProject.getState().update((d) => {
      d.luts[id] = { name: f.name.replace(/\.cube$/i, ''), text };
    });
    if (ids.length) patchClip(ids, (c) => (c.lutId = id));
    useUI.getState().notify(`Imported LUT ${f.name}`);
  };

  const resetColor = () =>
    patchClip(ids, (c) => {
      for (const k of Object.keys(c.props)) if (k.startsWith('c.') || k.startsWith('q.')) delete c.props[k];
      for (const k of Object.keys(c.kf)) if (k.startsWith('c.') || k.startsWith('q.')) delete c.kf[k];
      delete c.fxOn.q;
      c.curves = undefined;
      c.lutId = undefined;
    });

  const autoTone = () => {
    const img = getEngine().sampleFrame(160, 90);
    const hist = new Uint32Array(256);
    let sr = 0;
    let sg = 0;
    let sb = 0;
    const n = img.data.length / 4;
    for (let i = 0; i < img.data.length; i += 4) {
      hist[Math.round(img.data[i] * 0.3 + img.data[i + 1] * 0.59 + img.data[i + 2] * 0.11)]++;
      sr += img.data[i];
      sg += img.data[i + 1];
      sb += img.data[i + 2];
    }
    const pct = (p: number) => {
      let a = 0;
      for (let i = 0; i < 256; i++) {
        a += hist[i];
        if (a >= n * p) return i / 255;
      }
      return 1;
    };
    const lo = pct(0.015);
    const hi = pct(0.985);
    const b = clamp(lo * 10, 0, 1);
    const w = clamp((hi - 1 + 0.1 * b) / 0.2, -1, 1);
    const t = usePB.getState().time;
    setParam(ids, 'c.blacks', b * 100, t, 'auto');
    setParam(ids, 'c.whites', w * 100, t, 'auto');
    void sr;
    void sg;
    void sb;
    useUI.getState().notify('Auto tone applied');
  };
  const autoWB = () => {
    const img = getEngine().sampleFrame(160, 90);
    let r = 0;
    let g = 0;
    let b = 0;
    for (let i = 0; i < img.data.length; i += 4) {
      r += img.data[i];
      g += img.data[i + 1];
      b += img.data[i + 2];
    }
    const T = (b - r) / (0.3 * (b + r) || 1);
    const tint = (1 - (r + b) / 2 / (g || 1)) / 0.2;
    const t = usePB.getState().time;
    setParam(ids, 'c.temp', clamp(T * 100, -100, 100), t, 'auto');
    setParam(ids, 'c.tint', clamp(tint * 100, -100, 100), t, 'auto');
    useUI.getState().notify('Auto white balance applied');
  };

  return (
    <div className="pb-8">
      <Section title="Output Color Space / HDR" icon={<Palette size={12} />} defaultOpen={false}>
        <Row label="Timeline space">
          <select className="inp flex-1" value={project.colorSpace} onChange={(e) => setProjectField({ colorSpace: e.target.value as ColorSpace })}>
            <option value="rec709">Rec.709 SDR</option>
            <option value="hdr-aces">HDR Wide Gamut → ACES tone map</option>
            <option value="hlg">Rec.2020 HLG (preview tone-mapped)</option>
            <option value="pq">Rec.2020 PQ / HDR10 (preview tone-mapped)</option>
          </select>
        </Row>
        <div className="lbl">
          The compositor works in a 16-bit float pipeline, so exposure, gain and LUT overshoot above 1.0 are preserved through grading. HDR modes tone-map highlights to your SDR display; use Zebra in the monitor to see clipping.
        </div>
      </Section>
      {!clip ? (
        <Empty icon={<Palette size={26} />} text="Select a clip (or an Adjustment Layer) to grade it." />
      ) : (
        <>
          <div className="px-3 py-2 flex gap-1.5 flex-wrap items-center" style={{ background: 'var(--bg2)' }}>
            <span className="font-semibold truncate max-w-[130px]">{clip.name}</span>
            <div className="flex-1" />
            <button className="btn sm" onClick={autoTone} title="Auto contrast from histogram">
              <Wand2 size={12} /> Auto tone
            </button>
            <button className="btn sm" onClick={autoWB} title="Gray-world white balance">
              <Wand2 size={12} /> Auto WB
            </button>
            <button className="btn sm" onClick={resetColor}>
              <RotateCcw size={12} /> Reset
            </button>
          </div>
          <Section title="Looks">
            <div className="grid grid-cols-3 gap-1.5">
              {EFFECT_PRESETS.map((p) => (
                <button
                  key={p.name}
                  className="btn !h-auto py-1.5 !flex-col !gap-0 text-[10px] leading-tight"
                  title={p.desc}
                  onClick={() =>
                    patchClip(ids, (c) => {
                      Object.assign(c.props, p.props);
                      Object.assign(c.fxOn, p.fxOn || {});
                      if (p.lut) c.lutId = p.lut;
                    })
                  }
                >
                  <span className="font-semibold">{p.name}</span>
                </button>
              ))}
            </div>
          </Section>
          <Section title="Color Wheels">
            <div className="flex justify-around flex-wrap gap-2">
              <Wheel ids={ids} clip={clip} name="lift" k={0.3} />
              <Wheel ids={ids} clip={clip} name="gamma" k={0.5} />
              <Wheel ids={ids} clip={clip} name="gain" k={0.5} />
            </div>
          </Section>
          <Section title="Basic Correction">
            <ParamGroup ids={ids} keys={COLOR_BASIC} />
          </Section>
          <Section title="Curves" defaultOpen={false}>
            <CurvesEditor ids={ids} clip={clip} />
          </Section>
          <Section title="LUT" defaultOpen={!!clip.lutId} right={<button className="btn sm" onClick={() => fileRef.current?.click()}><Upload size={11} /> .cube</button>}>
            <input ref={fileRef} type="file" accept=".cube" className="hidden" onChange={(e) => e.target.files?.[0] && importLut(e.target.files[0])} />
            <Row label="Look-up table">
              <select className="inp flex-1" value={clip.lutId || ''} onChange={(e) => patchClip(ids, (c) => (c.lutId = e.target.value || undefined))}>
                <option value="">None</option>
                <optgroup label="Built-in">
                  {BUILTIN_LUTS.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </optgroup>
                {Object.keys(project.luts).length > 0 && (
                  <optgroup label="Imported">
                    {Object.entries(project.luts).map(([id, l]) => (
                      <option key={id} value={id}>
                        {l.name}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </Row>
            <ParamGroup ids={ids} keys={LUT_PARAMS} cond={!!clip.lutId} />
          </Section>
          <Section title="HSL Secondary (Qualifier)" defaultOpen={!!clip.fxOn.q} right={<Toggle on={!!clip.fxOn.q} onChange={(v) => patchClip(ids, (c) => (c.fxOn.q = v))} />}>
            <div className="h-3 rounded" style={{ background: 'linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)' }} />
            {clip.fxOn.q ? <ParamGroup ids={ids} keys={QUAL_PARAMS.map((q) => PARAM_MAP[q.key])} /> : <div className="lbl">Enable to isolate a hue range and adjust its hue, saturation and luminance.</div>}
          </Section>
          <Section title="Vignette & Grain" defaultOpen={false}>
            <div className="lbl">Use Effects → Vignette / Film Grain in the Inspector.</div>
            <ParamRow ids={ids} def={PARAM_MAP['fx.vignette.amount']} label="Vignette" />
            <ParamRow ids={ids} def={PARAM_MAP['fx.grain.amount']} label="Grain" />
            <div className="flex gap-3">
              <Toggle on={!!clip.fxOn.vignette} onChange={(v) => patchClip(ids, (c) => (c.fxOn.vignette = v))} label="Vignette on" />
              <Toggle on={!!clip.fxOn.grain} onChange={(v) => patchClip(ids, (c) => (c.fxOn.grain = v))} label="Grain on" />
            </div>
          </Section>
        </>
      )}
      <span className="hidden">
        <NumSlider value={0} min={0} max={1} onChange={() => null} />
      </span>
    </div>
  );
}
