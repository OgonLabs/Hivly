import { Pipette, Film, Sparkles, SlidersHorizontal, Scissors } from 'lucide-react';
import { useProject, useUI } from '../store';
import { Empty, NumSlider, ParamGroup, ParamRow, Row, Section, Toggle, useSelClips } from './ui';
import {
  AUDIO_CLIP_PARAMS, BLEND_MODES, CROP_PARAMS, EFFECTS, KEY_PARAMS, MASK_PARAMS, PARAM_MAP, TRANSFORM_PARAMS, TRANSITIONS,
} from '../lib/params';
import { extractAudio, patchClip, setGenParam, setSpeed, unnestClip } from '../ops';
import type { Clip } from '../types';
import { hexToRgb, rgbToHex } from '../lib/utils';
import { runtime } from '../engine/runtime';
import { sampleBackground } from '../engine/analysis';
import { usePB } from '../store';

type Field = { k: string; label: string; t: 'text' | 'area' | 'num' | 'color' | 'select' | 'bool'; min?: number; max?: number; step?: number; opts?: string[] };
const FONTS = ['Inter, system-ui, sans-serif', 'Georgia, serif', '"Courier New", monospace', 'Impact, sans-serif', '"Arial Black", sans-serif', 'Verdana, sans-serif', '"Trebuchet MS", sans-serif', '"Comic Sans MS", cursive', '"Times New Roman", serif'];
const ANIMS = ['none', 'fade', 'typewriter', 'pop', 'slideUp', 'slideLeft', 'wave', 'bounce', 'karaoke'];
const GEN_FIELDS: Record<string, Field[]> = {
  text: [
    { k: 'text', label: 'Text', t: 'area' },
    { k: 'font', label: 'Font', t: 'select', opts: FONTS },
    { k: 'size', label: 'Size', t: 'num', min: 10, max: 500, step: 1 },
    { k: 'weight', label: 'Weight', t: 'select', opts: ['300', '400', '600', '700', '800', '900'] },
    { k: 'color', label: 'Color', t: 'color' },
    { k: 'align', label: 'Align', t: 'select', opts: ['left', 'center', 'right'] },
    { k: 'spacing', label: 'Letter space', t: 'num', min: -10, max: 60, step: 1 },
    { k: 'strokeW', label: 'Outline', t: 'num', min: 0, max: 30, step: 0.5 },
    { k: 'stroke', label: 'Outline color', t: 'color' },
    { k: 'shadow', label: 'Shadow', t: 'bool' },
    { k: 'anim', label: 'Animate in', t: 'select', opts: ANIMS },
    { k: 'animOut', label: 'Animate out', t: 'select', opts: ['none', 'fade'] },
    { k: 'animDur', label: 'Anim time', t: 'num', min: 0.05, max: 3, step: 0.05 },
    { k: 'stagger', label: 'Char stagger', t: 'num', min: 0, max: 0.3, step: 0.005 },
  ],
  shape: [
    { k: 'shape', label: 'Shape', t: 'select', opts: ['rounded', 'rect', 'ellipse', 'line'] },
    { k: 'fill', label: 'Fill', t: 'color' },
    { k: 'w', label: 'Width', t: 'num', min: 4, max: 3000, step: 1 },
    { k: 'h', label: 'Height', t: 'num', min: 4, max: 3000, step: 1 },
    { k: 'radius', label: 'Radius', t: 'num', min: 0, max: 400, step: 1 },
    { k: 'strokeW', label: 'Stroke', t: 'num', min: 0, max: 60, step: 1 },
    { k: 'stroke', label: 'Stroke color', t: 'color' },
    { k: 'anim', label: 'Animate in', t: 'select', opts: ['none', 'pop', 'fade'] },
    { k: 'animDur', label: 'Anim time', t: 'num', min: 0.05, max: 3, step: 0.05 },
  ],
  lower: [
    { k: 'name', label: 'Name', t: 'text' },
    { k: 'title', label: 'Title', t: 'text' },
    { k: 'color', label: 'Accent', t: 'color' },
    { k: 'textColor', label: 'Text color', t: 'color' },
    { k: 'animDur', label: 'Anim time', t: 'num', min: 0.1, max: 2, step: 0.05 },
  ],
  gradient: [
    { k: 'c1', label: 'Color 1', t: 'color' },
    { k: 'c2', label: 'Color 2', t: 'color' },
    { k: 'c3', label: 'Color 3', t: 'color' },
    { k: 'speed', label: 'Speed', t: 'num', min: 0, max: 3, step: 0.05 },
    { k: 'angle', label: 'Angle', t: 'num', min: 0, max: 360, step: 1 },
  ],
  matte: [{ k: 'color', label: 'Color', t: 'color' }],
  particles: [
    { k: 'count', label: 'Count', t: 'num', min: 5, max: 800, step: 1 },
    { k: 'size', label: 'Size', t: 'num', min: 1, max: 30, step: 0.5 },
    { k: 'speed', label: 'Speed', t: 'num', min: 0, max: 10, step: 0.1 },
    { k: 'color', label: 'Color', t: 'color' },
  ],
  countdown: [
    { k: 'from', label: 'From', t: 'num', min: 1, max: 60, step: 1 },
    { k: 'size', label: 'Size', t: 'num', min: 50, max: 900, step: 5 },
    { k: 'color', label: 'Color', t: 'color' },
  ],
  progress: [
    { k: 'h', label: 'Height', t: 'num', min: 2, max: 80, step: 1 },
    { k: 'color', label: 'Color', t: 'color' },
  ],
};
GEN_FIELDS.subtitle = GEN_FIELDS.text.filter((f) => !['strokeW', 'stroke', 'stagger'].includes(f.k));

function GenEditor({ clip }: { clip: Clip }) {
  const type = clip.gen!.type;
  const fields = GEN_FIELDS[type];
  if (!fields) return <div className="lbl">No settings for this generator.</div>;
  const p = clip.gen!.p;
  return (
    <>
      {fields.map((f) => (
        <Row key={f.k} label={f.label}>
          {f.t === 'text' && <input className="inp flex-1" value={p[f.k] ?? ''} onChange={(e) => setGenParam(clip.id, { [f.k]: e.target.value })} />}
          {f.t === 'area' && <textarea className="inp flex-1" rows={2} value={p[f.k] ?? ''} onChange={(e) => setGenParam(clip.id, { [f.k]: e.target.value })} />}
          {f.t === 'num' && <NumSlider value={p[f.k] ?? 0} min={f.min!} max={f.max!} step={f.step} onChange={(v) => setGenParam(clip.id, { [f.k]: v })} />}
          {f.t === 'color' && (
            <>
              <input type="color" value={/^#[0-9a-f]{6}$/i.test(p[f.k]) ? p[f.k] : '#ffffff'} onChange={(e) => setGenParam(clip.id, { [f.k]: e.target.value })} />
              <span className="mono lbl">{p[f.k]}</span>
            </>
          )}
          {f.t === 'select' && (
            <select className="inp flex-1" value={String(p[f.k])} onChange={(e) => setGenParam(clip.id, { [f.k]: f.k === 'weight' ? parseInt(e.target.value) : e.target.value })}>
              {f.opts!.map((o) => (
                <option key={o} value={o}>
                  {f.k === 'font' ? o.split(',')[0].replace(/"/g, '') : o}
                </option>
              ))}
            </select>
          )}
          {f.t === 'bool' && <Toggle on={!!p[f.k]} onChange={(v) => setGenParam(clip.id, { [f.k]: v })} />}
        </Row>
      ))}
      {(type === 'text' || type === 'subtitle') && (
        <Row label="Box">
          <Toggle on={!!p.bg} onChange={(v) => setGenParam(clip.id, { bg: v ? 'rgba(0,0,0,0.6)' : '' })} />
          {p.bg && <input className="inp flex-1" value={p.bg} onChange={(e) => setGenParam(clip.id, { bg: e.target.value })} />}
        </Row>
      )}
    </>
  );
}

export function Inspector() {
  const clips = useSelClips();
  const clip = clips[0];
  const ids = clips.map((c) => c.id);
  const project = useProject((s) => s.project);
  const set = useUI((s) => s.set);
  const maskEdit = useUI((s) => s.maskEdit);

  if (!clip)
    return (
      <Empty
        icon={<SlidersHorizontal size={28} />}
        text="Select a clip on the timeline to edit its transform, effects, masks, keyframes and more. Drag clips from the Media panel to begin."
      />
    );
  const media = clip.mediaId ? project.media.find((m) => m.id === clip.mediaId) : undefined;
  const isAudioOnly = media?.kind === 'audio';
  const hasAudio = clip.kind === 'nested' || (media && media.hasAudio);
  const track = project.tracks.find((t) => t.id === clip.trackId);
  const isAdjust = clip.gen?.type === 'adjust';

  return (
    <div className="pb-8">
      <div className="px-3 py-2 flex items-center gap-2" style={{ background: 'var(--bg2)' }}>
        <Film size={14} style={{ color: clip.color }} />
        <input className="inp flex-1 font-semibold" value={clip.name} onChange={(e) => patchClip(ids, (c) => (c.name = e.target.value), 'name' + clip.id)} />
        <input type="color" value={clip.color} onChange={(e) => patchClip(ids, (c) => (c.color = e.target.value), 'col' + clip.id)} title="Label color" />
      </div>
      <div className="px-3 py-1 lbl mono" style={{ background: 'var(--bg2)' }}>
        {clips.length > 1 ? `${clips.length} clips selected · ` : ''}
        {track?.name} · {clip.start.toFixed(2)}s → {(clip.start + clip.dur).toFixed(2)}s · {clip.dur.toFixed(2)}s
      </div>

      {clip.gen && (
        <Section title="Generator" icon={<Sparkles size={12} />}>
          <GenEditor clip={clip} />
        </Section>
      )}
      {clip.kind === 'nested' && (
        <Section title="Nested Sequence">
          <div className="lbl">Contains {clip.nested?.clips.length} clips on {clip.nested?.tracks.length} tracks.</div>
          <button className="btn" onClick={() => unnestClip(clip.id)}>
            Un-nest to timeline
          </button>
        </Section>
      )}

      {!isAudioOnly && !isAdjust && (
        <Section title="Transform">
          <ParamGroup ids={ids} keys={TRANSFORM_PARAMS} />
          <Row label="Fit">
            <select className="inp flex-1" value={clip.fit} onChange={(e) => patchClip(ids, (c) => (c.fit = e.target.value as any))}>
              <option value="contain">Fit (letterbox)</option>
              <option value="cover">Fill (crop)</option>
              <option value="stretch">Stretch</option>
            </select>
          </Row>
        </Section>
      )}
      {isAdjust && (
        <Section title="Adjustment Layer">
          <ParamRow ids={ids} def={PARAM_MAP.opacity} />
          <div className="lbl">Effects, color grading and masks on this layer affect every clip beneath it.</div>
        </Section>
      )}
      {!isAudioOnly && (
        <Section title="Compositing" defaultOpen={false}>
          <Row label="Blend mode">
            <select className="inp flex-1" value={clip.blend} onChange={(e) => patchClip(ids, (c) => (c.blend = e.target.value))}>
              {BLEND_MODES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </Row>
          <ParamGroup ids={ids} keys={CROP_PARAMS} />
        </Section>
      )}

      <Section title="Time" defaultOpen={false}>
        {clip.kind !== 'gen' || true ? (
          <Row label="Speed">
            <NumSlider value={clip.speed * 100} min={10} max={800} step={1} unit="%" onChange={(v) => setSpeed(clip.id, v / 100)} />
          </Row>
        ) : null}
        <Row label="Fade in">
          <NumSlider value={clip.fadeIn} min={0} max={Math.min(5, clip.dur)} step={0.05} onChange={(v) => patchClip(ids, (c) => (c.fadeIn = v), 'fi' + clip.id)} unit="s" />
        </Row>
        <Row label="Fade out">
          <NumSlider value={clip.fadeOut} min={0} max={Math.min(5, clip.dur)} step={0.05} onChange={(v) => patchClip(ids, (c) => (c.fadeOut = v), 'fo' + clip.id)} unit="s" />
        </Row>
        <Row label="Enabled">
          <Toggle on={!clip.disabled} onChange={(v) => patchClip(ids, (c) => (c.disabled = !v))} />
        </Row>
      </Section>

      {!isAudioOnly && (
        <Section title="Transition In" defaultOpen={!!clip.transIn}>
          <Row label="Type">
            <select
              className="inp flex-1"
              value={clip.transIn?.type || ''}
              onChange={(e) =>
                patchClip(ids, (c) => {
                  if (!e.target.value) delete c.transIn;
                  else c.transIn = { type: e.target.value, dur: c.transIn?.dur || Math.min(1, c.dur * 0.8) };
                })
              }
            >
              <option value="">None</option>
              {TRANSITIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </Row>
          {clip.transIn && (
            <Row label="Duration">
              <NumSlider value={clip.transIn.dur} min={0.1} max={Math.max(0.2, Math.min(4, clip.dur))} step={0.05} unit="s" onChange={(v) => patchClip(ids, (c) => c.transIn && (c.transIn.dur = v), 'td' + clip.id)} />
            </Row>
          )}
          <div className="lbl">Transitions blend with the previous adjacent clip on the same track (centered on the cut).</div>
        </Section>
      )}

      {!isAudioOnly && (
        <Section title="Effects" icon={<Sparkles size={12} />} defaultOpen={Object.values(clip.fxOn).some(Boolean)}>
          {EFFECTS.map((fx) => {
            const on = !!clip.fxOn[fx.id];
            return (
              <div key={fx.id} className="rounded border" style={{ borderColor: on ? 'var(--accent)' : 'var(--line)', background: 'var(--bg1)' }}>
                <div className="flex items-center gap-2 px-2 py-1">
                  <Toggle on={on} onChange={(v) => patchClip(ids, (c) => (c.fxOn[fx.id] = v))} />
                  <span className="flex-1 font-medium">{fx.name}</span>
                </div>
                {on && (
                  <div className="px-2 pb-1.5">
                    <ParamGroup ids={ids} keys={fx.params} />
                  </div>
                )}
              </div>
            );
          })}
        </Section>
      )}

      {!isAudioOnly && (
        <Section title="Mask" icon={<Scissors size={12} />} defaultOpen={!!clip.mask}>
          <Row label="Mask">
            <Toggle on={!!clip.mask} onChange={(v) => patchClip(ids, (c) => (c.mask = v ? { shape: 'ellipse', invert: false } : undefined))} />
          </Row>
          {clip.mask && (
            <>
              <Row label="Shape">
                <select className="inp flex-1" value={clip.mask.shape} onChange={(e) => patchClip(ids, (c) => c.mask && (c.mask.shape = e.target.value as any))}>
                  <option value="rect">Rectangle</option>
                  <option value="ellipse">Ellipse</option>
                </select>
              </Row>
              <Row label="Invert">
                <Toggle on={clip.mask.invert} onChange={(v) => patchClip(ids, (c) => c.mask && (c.mask.invert = v))} />
              </Row>
              <Row label="Edit in monitor">
                <Toggle on={maskEdit} onChange={(v) => set({ maskEdit: v, trackMode: false })} />
              </Row>
              <ParamGroup ids={ids} keys={MASK_PARAMS} />
              <div className="lbl">Keyframe mask position/size to animate it, or use Motion Tracking in the AI panel to make it follow an object.</div>
            </>
          )}
        </Section>
      )}

      {!isAudioOnly && (
        <Section title="Chroma Key / Background" defaultOpen={!!clip.key?.on}>
          <Row label="Enable">
            <Toggle on={!!clip.key?.on} onChange={(v) => patchClip(ids, (c) => (c.key = { on: v, color: c.key?.color || [0, 1, 0] }))} />
          </Row>
          {clip.key?.on && (
            <>
              <Row label="Key color">
                <input type="color" value={rgbToHex(...clip.key.color)} onChange={(e) => patchClip(ids, (c) => c.key && (c.key.color = hexToRgb(e.target.value)))} />
                <button
                  className="btn sm"
                  title="Sample the background color from the frame borders"
                  onClick={async () => {
                    const rt = media ? runtime.get(media.id) : undefined;
                    if (!rt?.url) return useUI.getState().notify('Auto key works on video/image media');
                    const col = await sampleBackground(rt.url, clip.in + Math.max(0, usePB.getState().time - clip.start) * clip.speed);
                    patchClip(ids, (c) => c.key && (c.key.color = col));
                  }}
                >
                  <Pipette size={12} /> Auto from edges
                </button>
              </Row>
              <ParamGroup ids={ids} keys={KEY_PARAMS} />
            </>
          )}
        </Section>
      )}

      {hasAudio && (
        <Section title="Audio" defaultOpen={isAudioOnly}>
          <ParamRow ids={ids} def={AUDIO_CLIP_PARAMS[0]} />
          <Row label="Mute clip">
            <Toggle on={clip.muted} onChange={(v) => patchClip(ids, (c) => (c.muted = v))} />
          </Row>
          {media?.kind === 'video' && media.hasAudio && (
            <button className="btn" onClick={() => extractAudio(clip.id)}>
              Extract audio to audio track
            </button>
          )}
          <div className="lbl">Track-level EQ, compression, noise reduction, effects and ducking live in the Audio panel.</div>
        </Section>
      )}
    </div>
  );
}
