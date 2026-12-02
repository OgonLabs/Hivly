import { useState, useRef } from 'react';
import { Subtitles, ScanLine, VolumeX, Music2, Crop, UserX, Crosshair, Download, Upload, Scissors, Flag } from 'lucide-react';
import { useProject, usePB, useUI, defaultTrack, genDefaults, newClip } from '../store';
import { Progress, Row, Section, NumSlider, useSelClips } from './ui';
import { runtime } from '../engine/runtime';
import {
  detectBeats, detectScenes, detectSilence, parseSRT, reframeAnalysis, sampleBackground, toSRT, trackPointFn, transcribe,
  type Segment,
} from '../engine/analysis';
import { addMarkers, patchClip, rippleDeleteRange, setGenParam, setProjectField, splitClipDraft } from '../ops';
import { downloadBlob, clamp } from '../lib/utils';
import { getEngine } from '../engine/engine';
import { layerRect } from '../lib/geometry';
import { useTracker } from './trackerStore';
import type { Clip, Project } from '../types';

const upd = (fn: (d: Project) => void) => useProject.getState().update(fn);
const notify = (m: string) => useUI.getState().notify(m);
const tl = (c: Clip, src: number) => c.start + (src - c.in) / c.speed;

function addCaptions(segs: Segment[], mapTime: (t: number) => number, speed = 1) {
  upd((d) => {
    let tr = d.tracks.find((t) => t.name === 'Captions');
    if (!tr) {
      tr = defaultTrack('video', 'Captions');
      d.tracks.unshift(tr);
    }
    for (const s of segs) {
      const c = newClip({
        trackId: tr.id,
        kind: 'gen',
        gen: { type: 'subtitle', p: { ...genDefaults('subtitle'), text: s.text } },
        name: s.text.slice(0, 28),
        start: Math.max(0, mapTime(s.start)),
        dur: Math.max(0.5, (s.end - s.start) / speed),
        color: '#22d3ee',
      });
      c.props.y = d.height * 0.36;
      d.clips.push(c);
    }
  });
}

function Captions() {
  const clips = useProject((s) => s.project.clips);
  const subs = clips.filter((c) => c.gen?.type === 'subtitle').sort((a, b) => a.start - b.start);
  if (!subs.length) return null;
  return (
    <div className="flex flex-col gap-1 max-h-56 overflow-auto">
      {subs.map((s) => (
        <div key={s.id} className="flex items-center gap-1.5">
          <button className="mono text-[10px] text-[var(--accent)] w-12 text-left" onClick={() => getEngine().seek(s.start)}>
            {s.start.toFixed(1)}s
          </button>
          <input className="inp flex-1" value={s.gen!.p.text} onChange={(e) => { setGenParam(s.id, { text: e.target.value }); patchClip([s.id], (c) => (c.name = e.target.value.slice(0, 28)), 'cn' + s.id); }} />
        </div>
      ))}
    </div>
  );
}

export function AIPanel() {
  const clips = useSelClips();
  const clip = clips[0];
  const project = useProject((s) => s.project);
  const media = clip?.mediaId ? project.media.find((m) => m.id === clip.mediaId) : undefined;
  const rt = media ? runtime.get(media.id) : undefined;
  const [status, setStatus] = useState<Record<string, string>>({});
  const [prog, setProg] = useState<Record<string, number>>({});
  const st = (k: string, v: string) => setStatus((s) => ({ ...s, [k]: v }));
  const pg = (k: string) => (v: number) => setProg((s) => ({ ...s, [k]: v }));
  const srtRef = useRef<HTMLInputElement>(null);
  const tracker = useTracker();
  const trackMode = useUI((s) => s.trackMode);

  // params
  const [sens, setSens] = useState(0.22);
  const [thr, setThr] = useState(-40);
  const [minSil, setMinSil] = useState(0.5);
  const [silences, setSilences] = useState<{ a: number; b: number }[]>([]);
  const [scenes, setScenes] = useState<number[]>([]);
  const [beats, setBeats] = useState<{ bpm: number; beats: number[] } | null>(null);
  const [everyN, setEveryN] = useState(4);
  const [aspect, setAspect] = useState('9:16');
  const [linkTarget, setLinkTarget] = useState('');

  const needMedia = (audio = false) => {
    if (!clip || clip.kind !== 'media' || !media || !rt) {
      notify('Select a media clip on the timeline first');
      return false;
    }
    if (audio && !rt.buffer) {
      notify('This clip has no decoded audio');
      return false;
    }
    if (!audio && media.kind !== 'video') {
      notify('This tool needs a video clip');
      return false;
    }
    return true;
  };

  const doTranscribe = async () => {
    if (!needMedia(true)) return;
    const c = clip!;
    st('sub', 'Starting…');
    try {
      const { segments, engine } = await transcribe(rt!.buffer!, c.in, Math.min(rt!.buffer!.duration, c.in + c.dur * c.speed), (s) => st('sub', s));
      addCaptions(segments, (t) => tl(c, t), c.speed);
      st('sub', `${segments.length} captions added (${engine === 'whisper' ? 'on-device Whisper' : 'speech-activity detection — edit text below'})`);
    } catch (e: any) {
      st('sub', 'Failed: ' + (e?.message || e));
    }
  };

  const doScenes = async () => {
    if (!needMedia()) return;
    const c = clip!;
    st('scene', 'Analyzing frames…');
    pg('scene')(0);
    const cuts = await detectScenes(rt!.url!, c.in, c.in + c.dur * c.speed, sens, pg('scene'));
    const t = cuts.map((x) => tl(c, x));
    setScenes(t);
    st('scene', `${t.length} scene change${t.length === 1 ? '' : 's'} detected`);
    pg('scene')(1);
  };

  const doSilence = () => {
    if (!needMedia(true)) return;
    const c = clip!;
    const r = detectSilence(rt!.buffer!, thr, minSil, c.in, Math.min(rt!.buffer!.duration, c.in + c.dur * c.speed));
    const list = r.map((x) => ({ a: tl(c, x.s), b: tl(c, x.e) }));
    setSilences(list);
    const total = list.reduce((a, x) => a + x.b - x.a, 0);
    st('sil', `${list.length} silent gaps · ${total.toFixed(1)}s removable`);
  };
  const removeSilence = () => {
    if (!silences.length) return;
    upd((d) => {
      for (const s of [...silences].sort((a, b) => b.a - a.a)) rippleDeleteRange(d, s.a, s.b);
    });
    notify(`Removed ${silences.length} silences`);
    setSilences([]);
  };

  const doBeats = () => {
    if (!needMedia(true)) return;
    const c = clip!;
    st('beat', 'Analyzing…');
    setTimeout(() => {
      const r = detectBeats(rt!.buffer!, c.in, Math.min(rt!.buffer!.duration, c.in + c.dur * c.speed));
      const bt = r.beats.map((b) => tl(c, b)).filter((b) => b >= c.start && b <= c.start + c.dur);
      setBeats({ bpm: r.bpm, beats: bt });
      st('beat', `${r.bpm.toFixed(1)} BPM · ${bt.length} beats`);
    }, 20);
  };
  const cutOnBeats = () => {
    if (!beats) return;
    upd((d) => {
      beats.beats.forEach((t, i) => {
        if (i % everyN !== 0 || i === 0) return;
        for (const c of [...d.clips]) {
          const tr = d.tracks.find((x) => x.id === c.trackId);
          if (tr?.kind === 'video' && !tr.locked && t > c.start + 0.05 && t < c.start + c.dur - 0.05) splitClipDraft(d, c.id, t);
        }
      });
    });
    notify('Cut video on beats');
  };

  const setAspectProject = () => {
    const [w, h] = aspect.split(':').map(Number);
    const base = 1080;
    const W = w >= h ? Math.round((base * w) / h / 2) * 2 : base;
    const H = w >= h ? base : Math.round((base * h) / w / 2) * 2;
    setProjectField({ width: W, height: H });
  };
  const doReframe = async () => {
    if (!needMedia()) return;
    const c = clip!;
    st('rf', 'Analyzing saliency…');
    const pts = await reframeAnalysis(rt!.url!, c.in, Math.min(media!.duration - 0.05, c.in + c.dur * c.speed), pg('rf'));
    const p = useProject.getState().project;
    const s = Math.max(p.width / media!.width, p.height / media!.height);
    const w0 = media!.width * s;
    const h0 = media!.height * s;
    const ox = Math.max(0, (w0 - p.width) / 2);
    const oy = Math.max(0, (h0 - p.height) / 2);
    patchClip([c.id], (k) => {
      k.fit = 'cover';
      k.kf.x = pts.map((q) => ({ t: clamp((q.t - c.in) / c.speed, 0, c.dur), v: clamp((0.5 - q.x) * w0, -ox, ox), interp: 'linear' as const }));
      k.kf.y = pts.map((q) => ({ t: clamp((q.t - c.in) / c.speed, 0, c.dur), v: clamp((0.5 - q.y) * h0, -oy, oy), interp: 'linear' as const }));
    });
    st('rf', `Reframed with ${pts.length} keyframes — fine-tune in the Graph Editor`);
  };

  const doBgRemove = async () => {
    if (!needMedia()) return;
    const c = clip!;
    const col = await sampleBackground(rt!.url!, c.in + Math.max(0, usePB.getState().time - c.start) * c.speed);
    patchClip([c.id], (k) => {
      k.key = { on: true, color: col };
      k.props['k.tol'] = 32;
      k.props['k.soft'] = 14;
      k.props['k.spill'] = 60;
    });
    st('bg', `Keyed out background colour rgb(${col.map((v) => Math.round(v * 255)).join(', ')}). Tune tolerance in Inspector → Chroma Key.`);
  };

  const doTrack = async () => {
    if (!needMedia()) return;
    const c = clip!;
    if (!tracker.pt || tracker.pt.clipId !== c.id) return notify('Enable “Place tracker”, then click a point in the Program monitor');
    st('trk', 'Tracking…');
    const pts = await trackPointFn(rt!.url!, tracker.pt.srcT, Math.min(media!.duration - 0.05, c.in + c.dur * c.speed), c.in, { x: tracker.pt.x, y: tracker.pt.y }, pg('trk'));
    tracker.set({ data: { clipId: c.id, pts } });
    st('trk', `Tracked ${pts.length} frames`);
  };
  const applyTrack = (mode: 'mask' | 'link' | 'stab') => {
    const d = tracker.data;
    if (!d || !clip || d.clipId !== clip.id) return notify('Run the tracker first');
    const c = clip;
    const p = useProject.getState().project;
    const pts = d.pts.filter((_q, i) => i % 2 === 0 || i === d.pts.length - 1);
    if (mode === 'mask') {
      patchClip([c.id], (k) => {
        if (!k.mask) k.mask = { shape: 'ellipse', invert: false };
        k.kf['m.x'] = pts.map((q) => ({ t: clamp((q.t - c.in) / c.speed, 0, c.dur), v: q.x, interp: 'linear' as const }));
        k.kf['m.y'] = pts.map((q) => ({ t: clamp((q.t - c.in) / c.speed, 0, c.dur), v: q.y, interp: 'linear' as const }));
      });
      notify('Mask now follows the tracked point');
    } else if (mode === 'link') {
      const target = p.clips.find((x) => x.id === linkTarget);
      if (!target) return notify('Choose a clip to attach (e.g. a title)');
      const kx: any[] = [];
      const ky: any[] = [];
      for (const q of pts) {
        const lt = clamp((q.t - c.in) / c.speed, 0, c.dur);
        const abs = c.start + lt;
        const tl2 = abs - target.start;
        if (tl2 < 0 || tl2 > target.dur) continue;
        const r = layerRect(c, p, lt);
        kx.push({ t: tl2, v: r.cx - r.w / 2 + q.x * r.w - p.width / 2, interp: 'linear' });
        ky.push({ t: tl2, v: r.cy - r.h / 2 + q.y * r.h - p.height / 2, interp: 'linear' });
      }
      if (!kx.length) return notify('Target clip does not overlap the tracked range');
      patchClip([target.id], (k) => {
        k.kf.x = kx;
        k.kf.y = ky;
      });
      notify('Layer attached to tracked point');
    } else {
      const q0 = pts[0];
      patchClip([c.id], (k) => {
        const r = layerRect(c, p, 0);
        const bx = k.props.x ?? 0;
        const by = k.props.y ?? 0;
        k.kf.x = pts.map((q) => ({ t: clamp((q.t - c.in) / c.speed, 0, c.dur), v: bx - (q.x - q0.x) * r.w, interp: 'linear' as const }));
        k.kf.y = pts.map((q) => ({ t: clamp((q.t - c.in) / c.speed, 0, c.dur), v: by - (q.y - q0.y) * r.h, interp: 'linear' as const }));
        k.props['scale'] = Math.max(k.props['scale'] ?? 100, 112);
      });
      notify('Stabilization keyframes applied (scaled 112% to hide edges)');
    }
  };

  const exportSRT = () => {
    const subs = project.clips.filter((c) => c.gen?.type === 'subtitle').sort((a, b) => a.start - b.start);
    if (!subs.length) return notify('No captions on the timeline');
    downloadBlob(new Blob([toSRT(subs.map((s) => ({ start: s.start, end: s.start + s.dur, text: s.gen!.p.text })))], { type: 'text/plain' }), `${project.name}.srt`);
  };
  const importSRT = async (f: File) => {
    const segs = parseSRT(await f.text());
    if (!segs.length) return notify('No cues found in file');
    addCaptions(segs, (t) => t);
    notify(`Imported ${segs.length} captions`);
  };

  const Tag = ({ k }: { k: string }) => (
    <>
      {status[k] && <div className="text-[11px] text-emerald-300">{status[k]}</div>}
      {prog[k] !== undefined && prog[k] < 1 && status[k] && <Progress value={prog[k]} />}
    </>
  );
  const sel = clip ? `Selected: ${clip.name}` : 'No clip selected';

  return (
    <div className="pb-8">
      <div className="px-3 py-2 lbl" style={{ background: 'var(--bg2)' }}>
        All analysis runs locally in your browser. <span className="text-white">{sel}</span>
      </div>

      <Section title="Auto Subtitles & Transcription" icon={<Subtitles size={12} />}>
        <div className="lbl">Transcribes the selected clip's audio with an on-device Whisper model (downloaded once from a CDN, then cached; audio never leaves your machine). If the model can't load, speech regions are detected and placeholders are created for you to type.</div>
        <div className="flex gap-1.5 flex-wrap">
          <button className="btn primary" onClick={doTranscribe}>
            <Subtitles size={13} /> Generate captions
          </button>
          <button className="btn" onClick={exportSRT}>
            <Download size={12} /> SRT
          </button>
          <button className="btn" onClick={() => srtRef.current?.click()}>
            <Upload size={12} /> Import SRT
          </button>
          <input ref={srtRef} type="file" accept=".srt,.vtt" className="hidden" onChange={(e) => e.target.files?.[0] && importSRT(e.target.files[0])} />
        </div>
        <Tag k="sub" />
        <Captions />
      </Section>

      <Section title="Scene Detection" icon={<ScanLine size={12} />} defaultOpen={false}>
        <Row label="Sensitivity">
          <NumSlider value={sens} min={0.05} max={0.6} step={0.01} onChange={setSens} />
        </Row>
        <button className="btn" onClick={doScenes}>
          <ScanLine size={13} /> Detect scenes
        </button>
        <Tag k="scene" />
        {scenes.length > 0 && (
          <div className="flex gap-1.5 flex-wrap">
            <button className="btn sm" onClick={() => addMarkers(scenes.map((t, i) => ({ t, name: `Scene ${i + 2}`, color: '#38bdf8' })))}>
              <Flag size={11} /> Add markers
            </button>
            <button
              className="btn sm"
              onClick={() => {
                upd((d) => {
                  if (!clip) return;
                  for (const t of scenes) {
                    const c = d.clips.find((k) => k.trackId === clip.trackId && t > k.start + 0.05 && t < k.start + k.dur - 0.05);
                    if (c) splitClipDraft(d, c.id, t);
                  }
                });
                notify('Clip split at scene changes');
              }}
            >
              <Scissors size={11} /> Split clip at cuts
            </button>
          </div>
        )}
      </Section>

      <Section title="Silence Removal" icon={<VolumeX size={12} />} defaultOpen={false}>
        <Row label="Threshold">
          <NumSlider value={thr} min={-70} max={-15} step={1} unit="dB" onChange={setThr} />
        </Row>
        <Row label="Min length">
          <NumSlider value={minSil} min={0.1} max={3} step={0.05} unit="s" onChange={setMinSil} />
        </Row>
        <div className="flex gap-1.5">
          <button className="btn" onClick={doSilence}>
            Analyze
          </button>
          <button className="btn primary" disabled={!silences.length} onClick={removeSilence}>
            Ripple-remove silences
          </button>
        </div>
        <Tag k="sil" />
      </Section>

      <Section title="Beat Detection" icon={<Music2 size={12} />} defaultOpen={false}>
        <button className="btn" onClick={doBeats}>
          <Music2 size={13} /> Detect tempo & beats
        </button>
        <Tag k="beat" />
        {beats && (
          <>
            <div className="flex gap-1.5 flex-wrap items-center">
              <button className="btn sm" onClick={() => addMarkers(beats.beats.map((t, i) => ({ t, name: `Beat ${i + 1}`, color: '#f472b6' })))}>
                <Flag size={11} /> Add beat markers
              </button>
              <span className="lbl">Cut video every</span>
              <select className="inp" value={everyN} onChange={(e) => setEveryN(parseInt(e.target.value))}>
                {[1, 2, 4, 8].map((n) => (
                  <option key={n} value={n}>
                    {n} beat{n > 1 ? 's' : ''}
                  </option>
                ))}
              </select>
              <button className="btn sm" onClick={cutOnBeats}>
                <Scissors size={11} /> Cut
              </button>
            </div>
          </>
        )}
      </Section>

      <Section title="Smart Reframing" icon={<Crop size={12} />} defaultOpen={false}>
        <div className="lbl">Re-frame landscape footage for vertical/square delivery. Tracks the most salient region (motion + detail) and writes smooth position keyframes.</div>
        <Row label="Target aspect">
          <select className="inp flex-1" value={aspect} onChange={(e) => setAspect(e.target.value)}>
            <option>9:16</option>
            <option>1:1</option>
            <option>4:5</option>
            <option>16:9</option>
          </select>
          <button className="btn sm" onClick={setAspectProject}>
            Set project
          </button>
        </Row>
        <button className="btn primary" onClick={doReframe}>
          <Crop size={13} /> Analyze & reframe clip
        </button>
        <Tag k="rf" />
      </Section>

      <Section title="Background Removal" icon={<UserX size={12} />} defaultOpen={false}>
        <div className="lbl">Samples the frame border to find the backdrop colour (green/blue screen or plain wall) and keys it out with edge softness and spill suppression.</div>
        <button className="btn primary" onClick={doBgRemove}>
          <UserX size={13} /> Auto-remove background
        </button>
        <Tag k="bg" />
      </Section>

      <Section title="Motion Tracking" icon={<Crosshair size={12} />} defaultOpen={false}>
        <div className="lbl">1) Move the playhead to a frame where the subject is visible. 2) Enable “Place tracker” and click the point to follow in the Program monitor. 3) Track, then attach a mask, a title or stabilize.</div>
        <div className="flex gap-1.5 flex-wrap">
          <button className={`btn ${trackMode ? 'on' : ''}`} onClick={() => useUI.getState().set({ trackMode: !trackMode, maskEdit: false })}>
            <Crosshair size={13} /> Place tracker
          </button>
          <button className="btn primary" onClick={doTrack} disabled={!tracker.pt}>
            Track forward & back
          </button>
        </div>
        <Tag k="trk" />
        {tracker.data && (
          <div className="flex flex-col gap-1.5">
            <div className="flex gap-1.5 flex-wrap">
              <button className="btn sm" onClick={() => applyTrack('mask')}>
                Mask follows
              </button>
              <button className="btn sm" onClick={() => applyTrack('stab')}>
                Stabilize
              </button>
            </div>
            <div className="flex gap-1.5">
              <select className="inp flex-1" value={linkTarget} onChange={(e) => setLinkTarget(e.target.value)}>
                <option value="">Attach layer…</option>
                {project.clips.filter((c) => c.id !== clip?.id && c.kind !== 'nested' && project.tracks.find((t) => t.id === c.trackId)?.kind === 'video').map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button className="btn sm" onClick={() => applyTrack('link')}>
                Attach
              </button>
            </div>
          </div>
        )}
      </Section>
    </div>
  );
}
