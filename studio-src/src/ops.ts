import type { Clip, GenType, Keyframe, Marker, Project, Track, TrackKind } from './types';
import { defaultTrack, genDefaults, newClip, useProject, useUI, usePB } from './store';
import { clamp, evalKf, projectDuration, uid, paramValue } from './lib/utils';
import { PARAM_MAP } from './lib/params';

const EPS = 1e-4;
const upd = (fn: (d: Project) => void, key?: string) => useProject.getState().update(fn, key);
const clone = <T,>(o: T): T => JSON.parse(JSON.stringify(o));
export const mediaOf = (p: Project, id?: string) => p.media.find((m) => m.id === id);

/** Maximum duration of a clip's source (Infinity for generators/images) */
export function sourceLimit(p: Project, c: Clip): number {
  if (c.kind === 'media') {
    const m = mediaOf(p, c.mediaId);
    if (m && m.kind !== 'image') return m.duration;
  }
  return Infinity;
}

export function shiftKf(c: Clip, delta: number) {
  for (const k of Object.keys(c.kf)) for (const kf of c.kf[k]) kf.t -= delta;
}

export function splitClipDraft(d: Project, id: string, t: number): Clip | null {
  const idx = d.clips.findIndex((c) => c.id === id);
  if (idx < 0) return null;
  const c = d.clips[idx];
  if (t <= c.start + 0.02 || t >= c.start + c.dur - 0.02) return null;
  const off = t - c.start;
  const right: Clip = clone(c);
  right.id = uid('clip');
  right.start = t;
  right.dur = c.dur - off;
  right.in = c.in + off * c.speed;
  delete right.transIn;
  right.fadeIn = 0;
  c.fadeOut = 0;
  for (const key of Object.keys(c.kf)) {
    const kfs = c.kf[key];
    if (!kfs.length) continue;
    const v = evalKf(kfs, off);
    const L: Keyframe[] = kfs.filter((k) => k.t < off - 1e-3);
    L.push({ t: off, v, interp: 'linear' });
    const R: Keyframe[] = [{ t: 0, v, interp: kfs.find((k) => k.t <= off)?.interp || 'linear' }, ...kfs.filter((k) => k.t > off + 1e-3).map((k) => ({ ...k, t: k.t - off }))];
    c.kf[key] = L;
    right.kf[key] = R;
  }
  c.dur = off;
  d.clips.splice(idx + 1, 0, right);
  return d.clips[idx + 1];
}

export function resolveOverlaps(d: Project, moved: string[]) {
  const ms = d.clips.filter((c) => moved.includes(c.id));
  for (const m of ms) {
    const mEnd = m.start + m.dur;
    const overl = d.clips.filter((o) => o.id !== m.id && !moved.includes(o.id) && o.trackId === m.trackId && o.start + o.dur > m.start + EPS && o.start < mEnd - EPS).map((o) => o.id);
    for (const oid of overl) {
      let target = d.clips.find((c) => c.id === oid);
      if (!target) continue;
      if (target.start < m.start - EPS) {
        const r = splitClipDraft(d, oid, m.start);
        if (!r) continue;
        target = r;
      }
      if (target.start + target.dur > mEnd + EPS) splitClipDraft(d, target.id, mEnd);
      const tid = target.id;
      d.clips = d.clips.filter((c) => c.id !== tid);
    }
  }
}

export const getTrackOf = (p: Project, c: Clip) => p.tracks.find((t) => t.id === c.trackId);

/* ---------------- Tracks ---------------- */
export function addTrack(kind: TrackKind) {
  upd((d) => {
    const n = d.tracks.filter((t) => t.kind === kind).length + 1;
    const t = defaultTrack(kind, kind === 'video' ? `V${n}` : `A${n}`);
    if (kind === 'video') d.tracks.unshift(t);
    else d.tracks.push(t);
  });
}
export function removeTrack(id: string) {
  upd((d) => {
    d.tracks = d.tracks.filter((t) => t.id !== id);
    d.clips = d.clips.filter((c) => c.trackId !== id);
  });
}
export function updateTrack(id: string, patch: Partial<Track>, key?: string) {
  upd((d) => {
    const t = d.tracks.find((t) => t.id === id);
    if (t) Object.assign(t, patch);
  }, key);
}

/* ---------------- Clip creation ---------------- */
function pickTrack(p: Project, kind: TrackKind, preferred?: string): string {
  if (preferred) {
    const t = p.tracks.find((t) => t.id === preferred);
    if (t && t.kind === kind && !t.locked) return t.id;
  }
  const cands = p.tracks.filter((t) => t.kind === kind && !t.locked);
  if (kind === 'video') return (cands[cands.length - 1] || cands[0])?.id;
  return cands[0]?.id;
}

export function addClipFromMedia(mediaId: string, trackId?: string, start?: number): string | null {
  const p = useProject.getState().project;
  const m = mediaOf(p, mediaId);
  if (!m) return null;
  const kind: TrackKind = m.kind === 'audio' ? 'audio' : 'video';
  const tid = pickTrack(p, kind, trackId);
  if (!tid) return null;
  const s = start ?? usePB.getState().time;
  const clip = newClip({
    trackId: tid,
    kind: 'media',
    mediaId,
    name: m.name,
    start: Math.max(0, s),
    dur: m.kind === 'image' ? 5 : m.duration,
    color: m.kind === 'audio' ? '#10b981' : m.kind === 'image' ? '#f472b6' : '#6366f1',
  });
  upd((d) => {
    d.clips.push(clip);
    resolveOverlaps(d, [clip.id]);
  });
  useUI.getState().set({ selection: [clip.id] });
  return clip.id;
}

export function addGenerator(type: GenType, opts: { trackId?: string; start?: number; dur?: number; p?: Record<string, any>; name?: string } = {}): string | null {
  const p = useProject.getState().project;
  const tid = pickTrack(p, 'video', opts.trackId) || p.tracks[0].id;
  const start = opts.start ?? usePB.getState().time;
  const names: Record<string, string> = { text: 'Title', subtitle: 'Subtitle', shape: 'Shape', lower: 'Lower Third', gradient: 'Gradient BG', matte: 'Color Matte', bars: 'Color Bars', particles: 'Particles', countdown: 'Countdown', progress: 'Progress Bar', adjust: 'Adjustment Layer' };
  const clip = newClip({
    trackId: tid,
    kind: 'gen',
    gen: { type, p: { ...genDefaults(type), ...(opts.p || {}) } },
    name: opts.name || names[type] || type,
    start,
    dur: opts.dur ?? (type === 'countdown' ? 5 : 5),
    color: type === 'adjust' ? '#14b8a6' : '#f59e0b',
    fit: ['gradient', 'matte', 'bars', 'particles', 'lower', 'progress'].includes(type) ? 'stretch' : 'contain',
    blend: type === 'particles' ? 'screen' : 'normal',
  });
  if (type === 'subtitle') clip.props.y = p.height * 0.38;
  upd((d) => {
    d.clips.push(clip);
    resolveOverlaps(d, [clip.id]);
  });
  useUI.getState().set({ selection: [clip.id] });
  return clip.id;
}

/* ---------------- Editing ---------------- */
export function splitAt(t: number) {
  const ui = useUI.getState();
  upd((d) => {
    const sel = ui.selection;
    let ids = d.clips.filter((c) => c.start < t - 0.02 && c.start + c.dur > t + 0.02 && !d.tracks.find((tr) => tr.id === c.trackId)?.locked).map((c) => c.id);
    const selHit = ids.filter((i) => sel.includes(i));
    if (selHit.length) ids = selHit;
    for (const id of ids) splitClipDraft(d, id, t);
  });
}
export function splitClipAt(id: string, t: number) {
  upd((d) => {
    splitClipDraft(d, id, t);
  });
}

export function deleteClips(ids: string[], ripple = false) {
  if (!ids.length) return;
  upd((d) => {
    const removed = d.clips.filter((c) => ids.includes(c.id) && !d.tracks.find((t) => t.id === c.trackId)?.locked).map((c) => ({ ...c }));
    const rid = new Set(removed.map((c) => c.id));
    d.clips = d.clips.filter((c) => !rid.has(c.id));
    if (ripple) {
      const gaps = removed.map((c) => ({ s: c.start, e: c.start + c.dur })).sort((a, b) => b.s - a.s);
      for (const g of gaps) {
        const len = g.e - g.s;
        for (const tr of d.tracks) {
          if (tr.locked) continue;
          const inGap = d.clips.some((c) => c.trackId === tr.id && c.start < g.e - EPS && c.start + c.dur > g.s + EPS);
          if (inGap) continue;
          for (const c of d.clips) if (c.trackId === tr.id && c.start >= g.e - EPS) c.start -= len;
        }
      }
    }
  });
  useUI.getState().set({ selection: [] });
}

export function setParam(ids: string[], key: string, value: number, t: number, hist?: string) {
  const def = PARAM_MAP[key];
  const v = def ? clamp(value, def.min, def.max) : value;
  upd((d) => {
    for (const c of d.clips) {
      if (!ids.includes(c.id)) continue;
      const kfs = c.kf[key];
      if (kfs && kfs.length) {
        const lt = clamp(t - c.start, 0, c.dur);
        const ex = kfs.find((k) => Math.abs(k.t - lt) < 0.02);
        if (ex) ex.v = v;
        else {
          kfs.push({ t: lt, v, interp: 'linear' });
          kfs.sort((a, b) => a.t - b.t);
        }
      } else c.props[key] = v;
    }
  }, hist || `p:${key}:${ids.join()}`);
}

export function toggleKeyframe(id: string, key: string, t: number) {
  upd((d) => {
    const c = d.clips.find((c) => c.id === id);
    if (!c) return;
    const lt = clamp(t - c.start, 0, c.dur);
    const kfs = c.kf[key] || [];
    const ex = kfs.findIndex((k) => Math.abs(k.t - lt) < 0.02);
    if (ex >= 0) {
      if (kfs.length === 1) {
        c.props[key] = kfs[0].v;
        delete c.kf[key];
      } else kfs.splice(ex, 1);
    } else {
      const v = paramValue(c as Clip, key, lt);
      kfs.push({ t: lt, v, interp: 'linear' });
      kfs.sort((a, b) => a.t - b.t);
      c.kf[key] = kfs;
    }
  });
}
export function clearKeyframes(id: string, key: string) {
  upd((d) => {
    const c = d.clips.find((c) => c.id === id);
    if (!c) return;
    const kfs = c.kf[key];
    if (kfs?.length) c.props[key] = kfs[0].v;
    delete c.kf[key];
  });
}
export function setKeyframes(id: string, key: string, kfs: Keyframe[], hist?: string) {
  upd((d) => {
    const c = d.clips.find((c) => c.id === id);
    if (!c) return;
    if (kfs.length) c.kf[key] = [...kfs].sort((a, b) => a.t - b.t);
    else delete c.kf[key];
  }, hist);
}

export function patchClip(ids: string[], fn: (c: Clip, d: Project) => void, key?: string) {
  upd((d) => {
    for (const c of d.clips) if (ids.includes(c.id)) fn(c, d);
  }, key);
}

export function setGenParam(id: string, patch: Record<string, any>, key?: string) {
  upd((d) => {
    const c = d.clips.find((c) => c.id === id);
    if (c?.gen) Object.assign(c.gen.p, patch);
  }, key || `g:${id}:${Object.keys(patch).join()}`);
}

export function setSpeed(id: string, speed: number) {
  speed = clamp(speed, 0.1, 8);
  upd((d) => {
    const c = d.clips.find((c) => c.id === id);
    if (!c) return;
    const srcDur = c.dur * c.speed;
    c.speed = speed;
    c.dur = srcDur / speed;
    resolveOverlaps(d, [c.id]);
  }, 'speed' + id);
}

export function duplicateClips(ids: string[]) {
  upd((d) => {
    const src = d.clips.filter((c) => ids.includes(c.id));
    const newIds: string[] = [];
    for (const c of src) {
      const n = clone(c);
      n.id = uid('clip');
      n.start = c.start + c.dur;
      d.clips.push(n);
      newIds.push(n.id);
    }
    resolveOverlaps(d, newIds);
    setTimeout(() => useUI.getState().set({ selection: newIds }), 0);
  });
}

let clipboard: Clip[] = [];
export function copyClips(ids: string[]) {
  clipboard = clone(useProject.getState().project.clips.filter((c) => ids.includes(c.id)));
  useUI.getState().notify(`Copied ${clipboard.length} clip(s)`);
}
export function pasteClips(t: number) {
  if (!clipboard.length) return;
  const min = Math.min(...clipboard.map((c) => c.start));
  const ids: string[] = [];
  upd((d) => {
    for (const c of clipboard) {
      const n = clone(c);
      n.id = uid('clip');
      n.start = c.start - min + t;
      if (!d.tracks.find((t) => t.id === n.trackId)) continue;
      d.clips.push(n);
      ids.push(n.id);
    }
    resolveOverlaps(d, ids);
  });
  useUI.getState().set({ selection: ids });
}

export function nestClips(ids: string[]) {
  const p = useProject.getState().project;
  const sel = p.clips.filter((c) => ids.includes(c.id));
  if (sel.length < 1) return useUI.getState().notify('Select clips to nest');
  const minS = Math.min(...sel.map((c) => c.start));
  const maxE = Math.max(...sel.map((c) => c.start + c.dur));
  const usedTracks = p.tracks.filter((t) => sel.some((c) => c.trackId === t.id));
  const topVideo = usedTracks.find((t) => t.kind === 'video') || usedTracks[0];
  const nid = uid('clip');
  upd((d) => {
    const children = clone(sel).map((c) => ({ ...c, start: c.start - minS }));
    d.clips = d.clips.filter((c) => !ids.includes(c.id));
    const nc = newClip({ trackId: topVideo.id, kind: 'nested', name: 'Nested Sequence', start: minS, dur: maxE - minS, color: '#8b5cf6', nested: { tracks: clone(usedTracks), clips: children, dur: maxE - minS } });
    nc.id = nid;
    d.clips.push(nc);
  });
  useUI.getState().set({ selection: [nid] });
  useUI.getState().notify('Created nested sequence');
}
export function unnestClip(id: string) {
  upd((d) => {
    const c = d.clips.find((c) => c.id === id);
    if (!c?.nested) return;
    const kids = clone(c.nested.clips).map((k) => ({ ...k, start: k.start + c.start }));
    d.clips = d.clips.filter((x) => x.id !== id);
    for (const k of kids) {
      if (!d.tracks.find((t) => t.id === k.trackId)) {
        const kind = c.nested.tracks.find((t) => t.id === k.trackId)?.kind || 'video';
        k.trackId = d.tracks.find((t) => t.kind === kind)!.id;
      }
      d.clips.push(k);
    }
    resolveOverlaps(d, kids.map((k) => k.id));
  });
}

export function extractAudio(id: string) {
  upd((d) => {
    const c = d.clips.find((c) => c.id === id);
    if (!c || c.kind !== 'media') return;
    const m = mediaOf(d, c.mediaId);
    if (!m?.hasAudio || m.kind !== 'video') return;
    const at = d.tracks.find((t) => t.kind === 'audio' && !t.locked);
    if (!at) return;
    const a = clone(c);
    a.id = uid('clip');
    a.trackId = at.id;
    a.color = '#10b981';
    a.name = c.name + ' (audio)';
    delete a.transIn;
    c.muted = true;
    d.clips.push(a);
    resolveOverlaps(d, [a.id]);
  });
}

/* ---------------- Markers / in-out ---------------- */
export function addMarker(t: number, name = '', color = '#f59e0b') {
  upd((d) => {
    if (d.markers.some((m) => Math.abs(m.t - t) < 0.01)) return;
    d.markers.push({ id: uid('mk'), t, name: name || `Marker ${d.markers.length + 1}`, color });
    d.markers.sort((a, b) => a.t - b.t);
  });
}
export function addMarkers(list: Omit<Marker, 'id'>[]) {
  upd((d) => {
    for (const m of list) d.markers.push({ ...m, id: uid('mk') });
    d.markers.sort((a, b) => a.t - b.t);
  });
}
export function removeMarker(id: string) {
  upd((d) => {
    d.markers = d.markers.filter((m) => m.id !== id);
  });
}
export function renameMarker(id: string, name: string) {
  upd((d) => {
    const m = d.markers.find((m) => m.id === id);
    if (m) m.name = name;
  });
}
export function setInOut(inP: number | null | undefined, outP: number | null | undefined) {
  upd((d) => {
    if (inP !== undefined) d.inPoint = inP;
    if (outP !== undefined) d.outPoint = outP;
  });
}

export function setProjectField(patch: Partial<Project>) {
  upd((d) => {
    Object.assign(d, patch);
  });
}

export const totalDuration = () => projectDuration(useProject.getState().project);

/** Remove [a,b) from every unlocked track and close the gap */
export function rippleDeleteRange(d: Project, a: number, b: number) {
  const len = b - a;
  if (len <= 0) return;
  for (const tr of d.tracks) {
    if (tr.locked) continue;
    const ids = d.clips.filter((c) => c.trackId === tr.id).map((c) => c.id);
    for (const id of ids) {
      splitClipDraft(d, id, b);
      splitClipDraft(d, id, a);
    }
  }
  d.clips = d.clips.filter((c) => {
    const tr = d.tracks.find((t) => t.id === c.trackId);
    if (tr?.locked) return true;
    return !(c.start >= a - EPS && c.start + c.dur <= b + EPS);
  });
  for (const c of d.clips) {
    const tr = d.tracks.find((t) => t.id === c.trackId);
    if (!tr?.locked && c.start >= b - EPS) c.start -= len;
  }
}

export function removeRange(a: number, b: number) {
  upd((d) => rippleDeleteRange(d, a, b));
}
