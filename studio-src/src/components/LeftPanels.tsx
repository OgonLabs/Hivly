import { useRef, useState } from 'react';
import {
  Upload, Music, Film, Image as ImageIcon, Plus, Trash2, Cpu, Type, Square, Circle, Minus, Sparkles, Palette, Timer, BarChart3, Layers, Flag, Wand2, Subtitles, Waves, Clapperboard, Download, Search, SlidersHorizontal, Mic,
} from 'lucide-react';
import { useProject, useUI, usePB } from '../store';
import { runtime, useRT, importFiles, generateProxy, addDemoMedia } from '../engine/runtime';
import { addClipFromMedia, addGenerator, addMarker, patchClip, removeMarker, renameMarker } from '../ops';
import { fmtBytes, fmtDur, fmtTC } from '../lib/utils';
import { Empty, Progress, Section, useSelClips } from './ui';
import { EFFECTS, EFFECT_PRESETS, TRANSITIONS } from '../lib/params';
import { BUILTIN_LUTS } from '../engine/luts';
import { getEngine } from '../engine/engine';
import type { GenType } from '../types';

export function MediaPanel() {
  const media = useProject((s) => s.project.media);
  const fileRef = useRef<HTMLInputElement>(null);
  useRT((s) => s.v);
  const [q, setQ] = useState('');
  const [over, setOver] = useState(false);
  const [recSec, setRecSec] = useState<number | null>(null);
  const recRef = useRef<{ mr: MediaRecorder; stream: MediaStream; iv: any } | null>(null);

  const toggleVoiceover = async () => {
    if (recRef.current) {
      recRef.current.mr.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((m) => MediaRecorder.isTypeSupported(m));
      const mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      const chunks: Blob[] = [];
      mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      const t0 = Date.now();
      const iv = setInterval(() => setRecSec(Math.floor((Date.now() - t0) / 1000)), 250);
      mr.onstop = async () => {
        clearInterval(iv);
        stream.getTracks().forEach((tr) => tr.stop());
        recRef.current = null;
        setRecSec(null);
        const rawType = (mime || mr.mimeType || 'audio/webm').split(';')[0];
        const ext = rawType.includes('mp4') ? 'm4a' : 'webm';
        const f = new File(chunks, `Voiceover_${new Date().toISOString().slice(11, 19).replace(/:/g, '-')}.${ext}`, { type: rawType });
        await importFiles([f]);
      };
      recRef.current = { mr, stream, iv };
      setRecSec(0);
      mr.start(250);
    } catch {
      useUI.getState().notify('Microphone access denied or unavailable');
    }
  };
  const list = media.filter((m) => m.name.toLowerCase().includes(q.toLowerCase()));
  const remove = (id: string) => {
    if (!confirm('Remove this media and every clip that uses it?')) return;
    useProject.getState().update((d) => {
      d.media = d.media.filter((m) => m.id !== id);
      d.clips = d.clips.filter((c) => c.mediaId !== id);
    });
    const rt = runtime.get(id);
    if (rt?.url) URL.revokeObjectURL(rt.url);
    runtime.delete(id);
  };
  return (
    <div
      className="flex flex-col h-full"
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (e.dataTransfer.files.length) importFiles(e.dataTransfer.files);
      }}
      style={{ outline: over ? '2px dashed var(--accent)' : undefined, outlineOffset: -4 }}
    >
      <div className="p-2 flex gap-1.5 items-center" style={{ borderBottom: '1px solid var(--line)' }}>
        <input ref={fileRef} type="file" multiple accept="video/*,audio/*,image/*,.mov,.mkv,.mp4,.webm" className="hidden" onChange={(e) => e.target.files && importFiles(e.target.files)} />
        <button className="btn primary" onClick={() => fileRef.current?.click()}>
          <Upload size={13} /> Import
        </button>
        <button className="btn" title="Synthesize a demo drum/bass loop" onClick={() => addDemoMedia()}>
          <Music size={13} /> Demo audio
        </button>
        <button className={`btn ${recSec !== null ? 'danger' : ''}`} title="Record microphone voiceover directly to an audio track" onClick={toggleVoiceover}>
          <Mic size={13} /> {recSec !== null ? `Stop ${recSec}s` : 'Rec Mic'}
        </button>
        <div className="relative flex-1">
          <Search size={12} className="absolute left-2 top-1.5 text-[var(--dim)]" />
          <input className="inp w-full !pl-6" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      <div className="flex-1 overflow-auto p-2">
        {list.length === 0 ? (
          <Empty icon={<Upload size={26} />} text="Drop video, audio or image files here (or click Import). Everything stays on your device — nothing is uploaded." />
        ) : (
          <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(130px,1fr))' }}>
            {list.map((m) => {
              const rt = runtime.get(m.id);
              const thumb = rt?.thumbs?.[0];
              return (
                <div
                  key={m.id}
                  className="card overflow-hidden cursor-grab group relative"
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData('application/x-media', m.id)}
                  onDoubleClick={() => addClipFromMedia(m.id)}
                  title="Drag to timeline · double-click to add at playhead"
                >
                  <div className="aspect-video relative flex items-center justify-center" style={{ background: '#0a0a10' }}>
                    {thumb ? <img src={thumb} className="w-full h-full object-cover" draggable={false} /> : m.kind === 'audio' ? <Music size={24} className="text-emerald-400" /> : <Film size={24} className="text-[var(--dim)]" />}
                    <span className="absolute right-1 bottom-1 mono text-[9px] px-1 rounded bg-black/70">{m.kind === 'image' ? 'IMG' : fmtDur(m.duration)}</span>
                    {rt?.proxyUrl && <span className="absolute left-1 top-1 text-[9px] px-1 rounded bg-emerald-600/90">PROXY</span>}
                    <div className="absolute inset-0 hidden group-hover:flex items-center justify-center gap-1 bg-black/50">
                      <button className="btn sm icon" title="Add to timeline" onClick={() => addClipFromMedia(m.id)}>
                        <Plus size={13} />
                      </button>
                      {m.kind === 'video' && (
                        <button className="btn sm icon" title="Generate 540p proxy (real-time)" onClick={() => generateProxy(m.id)}>
                          <Cpu size={13} />
                        </button>
                      )}
                      <button className="btn sm icon danger" onClick={() => remove(m.id)}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <div className="p-1.5">
                    <div className="truncate text-[11px] font-medium flex items-center gap-1">
                      {m.kind === 'video' ? <Film size={10} /> : m.kind === 'audio' ? <Music size={10} /> : <ImageIcon size={10} />}
                      {m.name}
                    </div>
                    <div className="lbl text-[10px] mono">
                      {m.width ? `${m.width}×${m.height} · ` : ''}
                      {fmtBytes(m.size)}
                    </div>
                    {rt?.proxyProg !== undefined && rt.proxyProg < 1 && <Progress value={rt.proxyProg} label="Generating proxy…" />}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

const GEN_ITEMS: { type: GenType; name: string; icon: any; p?: Record<string, any>; dur?: number; group: string; desc?: string }[] = [
  { group: 'Titles', type: 'text', name: 'Pop Title', icon: Type, p: { text: 'BIG TITLE', anim: 'pop', size: 160 } },
  { group: 'Titles', type: 'text', name: 'Typewriter', icon: Type, p: { text: 'Typing this out…', anim: 'typewriter', size: 90, font: '"Courier New", monospace', weight: 700 } },
  { group: 'Titles', type: 'text', name: 'Slide-up Words', icon: Type, p: { text: 'Smooth motion graphics', anim: 'slideUp', size: 100, stagger: 0.05 } },
  { group: 'Titles', type: 'text', name: 'Wave Text', icon: Type, p: { text: 'Wavy letters', anim: 'wave', size: 130, color: '#fde047' } },
  { group: 'Titles', type: 'text', name: 'Bouncy', icon: Type, p: { text: 'BOUNCE!', anim: 'bounce', size: 170, color: '#f472b6', stagger: 0.08 } },
  { group: 'Titles', type: 'text', name: 'Outlined', icon: Type, p: { text: 'OUTLINE', anim: 'fade', size: 190, color: '#00000000', strokeW: 5, stroke: '#ffffff', weight: 900 } },
  { group: 'Titles', type: 'text', name: 'Slide-in Left', icon: Type, p: { text: 'From the left', anim: 'slideLeft', size: 110, align: 'center', stagger: 0.06 } },
  { group: 'Titles', type: 'subtitle', name: 'Caption', icon: Subtitles },
  { group: 'Titles', type: 'lower', name: 'Lower Third', icon: Layers },
  { group: 'Shapes', type: 'shape', name: 'Rounded Box', icon: Square },
  { group: 'Shapes', type: 'shape', name: 'Circle', icon: Circle, p: { shape: 'ellipse', w: 400, h: 400, fill: '#ec4899' } },
  { group: 'Shapes', type: 'shape', name: 'Line', icon: Minus, p: { shape: 'line', w: 900, h: 40, fill: '#ffffff' } },
  { group: 'Shapes', type: 'shape', name: 'Callout Ring', icon: Circle, p: { shape: 'ellipse', w: 300, h: 300, fill: '#00000000', stroke: '#facc15', strokeW: 10 } },
  { group: 'Backgrounds & Generators', type: 'gradient', name: 'Animated Gradient', icon: Palette },
  { group: 'Backgrounds & Generators', type: 'particles', name: 'Particles', icon: Sparkles, p: { bg: '#05060f' } },
  { group: 'Backgrounds & Generators', type: 'matte', name: 'Color Matte', icon: Square },
  { group: 'Backgrounds & Generators', type: 'bars', name: 'Color Bars', icon: BarChart3 },
  { group: 'Backgrounds & Generators', type: 'countdown', name: 'Countdown', icon: Timer },
  { group: 'Backgrounds & Generators', type: 'progress', name: 'Progress Bar', icon: BarChart3 },
  { group: 'Backgrounds & Generators', type: 'adjust', name: 'Adjustment Layer', icon: SlidersHorizontal, desc: 'Grade/effect everything below' },
];

export function GraphicsPanel() {
  const groups = [...new Set(GEN_ITEMS.map((g) => g.group))];
  return (
    <div className="pb-6">
      <div className="p-3 lbl">Click to add at the playhead, or drag onto the timeline. All graphics are rendered procedurally and fully editable in the Inspector (with keyframes).</div>
      {groups.map((g) => (
        <Section title={g} key={g}>
          <div className="grid grid-cols-2 gap-1.5">
            {GEN_ITEMS.filter((x) => x.group === g).map((it) => (
              <button
                key={it.name}
                className="btn !h-auto !justify-start py-2 text-left"
                draggable
                onDragStart={(e) => e.dataTransfer.setData('application/x-gen', JSON.stringify({ type: it.type, p: it.p, name: it.name, dur: it.dur }))}
                onClick={() => addGenerator(it.type, { p: it.p, name: it.name, dur: it.dur })}
                title={it.desc}
              >
                <it.icon size={14} className="shrink-0 text-[var(--accent)]" />
                <span className="truncate">{it.name}</span>
              </button>
            ))}
          </div>
        </Section>
      ))}
    </div>
  );
}

export function EffectsPanel() {
  const clips = useSelClips();
  const ids = clips.map((c) => c.id);
  const need = () => {
    if (!ids.length) useUI.getState().notify('Select a clip first');
    return !!ids.length;
  };
  return (
    <div className="pb-6">
      <Section title="Transitions">
        <div className="lbl">Drag onto a clip edge in the timeline, or click to apply to the selected clip's start.</div>
        <div className="grid grid-cols-2 gap-1.5">
          {TRANSITIONS.map((t) => (
            <button
              key={t.id}
              className="btn !justify-start"
              draggable
              onDragStart={(e) => e.dataTransfer.setData('application/x-trans', t.id)}
              onClick={() => need() && patchClip(ids, (c) => (c.transIn = { type: t.id, dur: Math.min(1, c.dur * 0.8) }))}
            >
              <Clapperboard size={12} className="text-[var(--accent)]" /> {t.name}
            </button>
          ))}
        </div>
      </Section>
      <Section title="Video Effects (GPU)">
        <div className="flex flex-col gap-1">
          {EFFECTS.map((fx) => (
            <button key={fx.id} className="btn !justify-start !h-auto py-1.5" onClick={() => need() && patchClip(ids, (c) => (c.fxOn[fx.id] = !c.fxOn[fx.id]))}>
              <Wand2 size={12} className="text-[var(--accent)] shrink-0" />
              <span className="flex flex-col items-start leading-tight">
                <span className="font-medium">{fx.name}</span>
                <span className="lbl text-[10px]">{fx.desc}</span>
              </span>
              {clips[0]?.fxOn[fx.id] && <span className="ml-auto text-[10px] text-emerald-400">ON</span>}
            </button>
          ))}
        </div>
      </Section>
      <Section title="Looks">
        <div className="grid grid-cols-2 gap-1.5">
          {EFFECT_PRESETS.map((p) => (
            <button
              key={p.name}
              className="btn !h-auto py-1.5 !flex-col !items-start !gap-0 text-left"
              onClick={() =>
                need() &&
                patchClip(ids, (c) => {
                  Object.assign(c.props, p.props);
                  Object.assign(c.fxOn, p.fxOn || {});
                  if (p.lut) c.lutId = p.lut;
                })
              }
            >
              <span className="font-medium">{p.name}</span>
              <span className="lbl text-[10px]">{p.desc}</span>
            </button>
          ))}
        </div>
      </Section>
      <Section title="LUTs" defaultOpen={false}>
        <div className="grid grid-cols-2 gap-1.5">
          {BUILTIN_LUTS.map((l) => (
            <button key={l.id} className="btn" onClick={() => need() && patchClip(ids, (c) => (c.lutId = l.id))}>
              <Palette size={12} /> {l.name}
            </button>
          ))}
        </div>
        <div className="lbl">Import your own .cube LUTs in the Color panel.</div>
      </Section>
    </div>
  );
}

export function MarkersPanel() {
  const markers = useProject((s) => s.project.markers);
  const fps = useProject((s) => s.project.fps);
  const time = usePB((s) => s.time);
  const chapters = markers.map((m) => `${fmtTC(m.t, fps).slice(3, 8)} ${m.name}`).join('\n');
  return (
    <div className="flex flex-col h-full">
      <div className="p-2 flex gap-1.5" style={{ borderBottom: '1px solid var(--line)' }}>
        <button className="btn primary" onClick={() => addMarker(time)}>
          <Flag size={12} /> Add at {fmtTC(time, fps)}
        </button>
        <button className="btn" onClick={() => navigator.clipboard?.writeText(chapters).then(() => useUI.getState().notify('Chapters copied'))} disabled={!markers.length}>
          <Download size={12} /> Copy chapters
        </button>
      </div>
      <div className="flex-1 overflow-auto p-2 flex flex-col gap-1">
        {markers.length === 0 && <Empty icon={<Flag size={24} />} text="No markers yet. Press M on the timeline, or use Beat Detection / Scene Detection in the AI panel." />}
        {markers.map((m) => (
          <div key={m.id} className="card flex items-center gap-2 px-2 py-1">
            <input type="color" value={m.color} onChange={(e) => useProject.getState().update((d) => { const x = d.markers.find((k) => k.id === m.id); if (x) x.color = e.target.value; })} />
            <button className="mono text-[11px] text-[var(--accent)]" onClick={() => getEngine().seek(m.t)}>
              {fmtTC(m.t, fps)}
            </button>
            <input className="inp flex-1" defaultValue={m.name} onBlur={(e) => renameMarker(m.id, e.target.value)} />
            <button className="btn sm icon danger" onClick={() => removeMarker(m.id)}>
              <Trash2 size={11} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

void Waves;
