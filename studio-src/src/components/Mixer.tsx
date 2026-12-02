import { useEffect, useState } from 'react';
import { Mic, Square, Volume2, VolumeX, Wand2 } from 'lucide-react';
import { useProject, usePB, useUI } from '../store';
import { getEngine } from '../engine/engine';
import { NumSlider, ParamRow, Row, Section, Toggle, useSelClips } from './ui';
import { PARAM_MAP } from '../lib/params';
import { addClipFromMedia, patchClip, setParam, setProjectField, updateTrack } from '../ops';
import { runtime, probeFile } from '../engine/runtime';
import { saveBlob } from '../engine/persist';
import { measureLufs } from '../engine/analysis';
import { clamp } from '../lib/utils';
import type { Track } from '../types';

const dbToPct = (db: number) => clamp((db + 60) / 66, 0, 1);

function MeterBar({ rms, peak, h = 140 }: { rms: number; peak: number; h?: number }) {
  const col = peak > -1 ? '#ef4444' : peak > -9 ? '#facc15' : '#22c55e';
  return (
    <div className="relative w-2.5 rounded-sm overflow-hidden" style={{ height: h, background: '#0a0a10', border: '1px solid var(--line)' }}>
      <div className="absolute bottom-0 left-0 right-0" style={{ height: `${dbToPct(rms) * 100}%`, background: `linear-gradient(0deg,#16a34a,${col})`, opacity: 0.55 }} />
      <div className="absolute bottom-0 left-0 right-0" style={{ height: `${dbToPct(peak) * 100}%`, background: `linear-gradient(0deg,#22c55e,${col})` }} />
    </div>
  );
}

function Strip({ t, m, selected, onSelect }: { t: Track; m?: { rms: number; peak: number }; selected: boolean; onSelect: () => void }) {
  const up = (patch: Partial<Track>, k: string) => updateTrack(t.id, patch, `t:${t.id}:${k}`);
  return (
    <div className={`flex flex-col items-center gap-1.5 p-2 rounded-lg shrink-0 cursor-pointer`} style={{ width: 84, background: 'var(--bg2)', border: `1px solid ${selected ? 'var(--accent)' : 'var(--line)'}` }} onClick={onSelect}>
      <div className="text-[10.5px] font-semibold truncate w-full text-center" title={t.name}>
        {t.name}
      </div>
      <div className="flex gap-1">
        <button className={`btn sm icon ${t.muted ? 'on' : ''}`} onClick={(e) => { e.stopPropagation(); up({ muted: !t.muted }, 'm'); }}>
          M
        </button>
        <button className={`btn sm icon ${t.solo ? 'on' : ''}`} onClick={(e) => { e.stopPropagation(); up({ solo: !t.solo }, 's'); }}>
          S
        </button>
      </div>
      <div className="w-full flex flex-col items-center">
        <input type="range" className="w-full" min={-1} max={1} step={0.01} value={t.pan} onChange={(e) => up({ pan: parseFloat(e.target.value) }, 'pan')} onDoubleClick={() => up({ pan: 0 }, 'pan')} title="Pan" />
        <span className="mono text-[9px] text-[var(--dim)]">{t.pan === 0 ? 'C' : t.pan < 0 ? `L${Math.round(-t.pan * 100)}` : `R${Math.round(t.pan * 100)}`}</span>
      </div>
      <div className="flex items-stretch gap-2">
        <input
          type="range"
          min={-60}
          max={12}
          step={0.1}
          value={t.volume}
          onChange={(e) => up({ volume: parseFloat(e.target.value) }, 'vol')}
          onDoubleClick={() => up({ volume: 0 }, 'vol')}
          style={{ writingMode: 'vertical-lr', direction: 'rtl', height: 140, width: 18 } as any}
          title="Fader (double-click = 0 dB)"
        />
        <MeterBar rms={m?.rms ?? -120} peak={m?.peak ?? -120} />
      </div>
      <div className="mono text-[10px]">{t.volume.toFixed(1)} dB</div>
      <div className="mono text-[9px] text-[var(--dim)]">{m && m.peak > -120 ? `pk ${m.peak.toFixed(0)}` : '—'}</div>
    </div>
  );
}

const EQ_PRESETS: Record<string, Partial<Track>> = {
  Flat: { eqLow: 0, eqMid: 0, eqHigh: 0, lowCut: 20, eqMidFreq: 1000 },
  'Voice clarity': { lowCut: 90, eqLow: -2, eqMid: 3, eqMidFreq: 3000, eqHigh: 2.5 },
  'Warm music': { lowCut: 30, eqLow: 3, eqMid: -1.5, eqMidFreq: 500, eqHigh: 1.5 },
  'Telephone': { lowCut: 450, eqLow: -12, eqMid: 6, eqMidFreq: 1800, eqHigh: -10 },
  'Bright air': { lowCut: 60, eqLow: -1, eqMid: 0, eqHigh: 5 },
};
const COMP_PRESETS: Record<string, Partial<Track>> = {
  'Gentle glue': { compOn: true, compThresh: -18, compRatio: 2, compAttack: 30, compRelease: 250, compMakeup: 2 },
  'Voice leveler': { compOn: true, compThresh: -26, compRatio: 4, compAttack: 8, compRelease: 180, compMakeup: 6 },
  'Heavy squash': { compOn: true, compThresh: -32, compRatio: 10, compAttack: 3, compRelease: 120, compMakeup: 8 },
};

function TrackDetail({ t, others }: { t: Track; others: Track[] }) {
  const up = (patch: Partial<Track>, k: string) => updateTrack(t.id, patch, `t:${t.id}:${k}`);
  const S = (label: string, key: keyof Track, min: number, max: number, step: number, unit?: string) => (
    <Row label={label}>
      <NumSlider value={t[key] as number} min={min} max={max} step={step} unit={unit} onChange={(v) => up({ [key]: v } as any, String(key))} />
    </Row>
  );
  return (
    <div>
      <div className="px-3 py-2 font-semibold flex items-center gap-2" style={{ background: 'var(--bg2)' }}>
        <Volume2 size={13} /> {t.name} — channel processing
      </div>
      <Section title="Equalizer" right={<select className="inp !h-5 text-[10px]" value="" onChange={(e) => e.target.value && up(EQ_PRESETS[e.target.value], 'eqp')}><option value="">Preset…</option>{Object.keys(EQ_PRESETS).map((k) => <option key={k}>{k}</option>)}</select>}>
        {S('Low cut', 'lowCut', 20, 600, 1, 'Hz')}
        {S('Low shelf', 'eqLow', -15, 15, 0.1, 'dB')}
        {S('Mid gain', 'eqMid', -15, 15, 0.1, 'dB')}
        {S('Mid freq', 'eqMidFreq', 200, 8000, 10, 'Hz')}
        {S('High shelf', 'eqHigh', -15, 15, 0.1, 'dB')}
      </Section>
      <Section title="Compressor" right={<Toggle on={t.compOn} onChange={(v) => up({ compOn: v }, 'co')} />}>
        <Row label="Preset">
          <select className="inp flex-1" value="" onChange={(e) => e.target.value && up(COMP_PRESETS[e.target.value], 'cp')}>
            <option value="">Choose…</option>
            {Object.keys(COMP_PRESETS).map((k) => <option key={k}>{k}</option>)}
          </select>
        </Row>
        {S('Threshold', 'compThresh', -60, 0, 1, 'dB')}
        {S('Ratio', 'compRatio', 1, 20, 0.5, ':1')}
        {S('Attack', 'compAttack', 0, 200, 1, 'ms')}
        {S('Release', 'compRelease', 20, 1000, 5, 'ms')}
        {S('Makeup', 'compMakeup', 0, 24, 0.5, 'dB')}
      </Section>
      <Section title="Noise Reduction & Cleanup" icon={<Wand2 size={12} />}>
        {S('Reduction', 'denoise', 0, 1, 0.01)}
        <Row label="Hum notch">
          <select className="inp flex-1" value={t.hum} onChange={(e) => up({ hum: parseInt(e.target.value) as any }, 'hum')}>
            <option value={0}>Off</option>
            <option value={50}>50 Hz (EU)</option>
            <option value={60}>60 Hz (US)</option>
          </select>
        </Row>
        <div className="lbl">Adaptive expander tracks the noise floor and attenuates between speech/music; plus mains-hum notch and low cut.</div>
      </Section>
      <Section title="Effects Sends">
        {S('Reverb', 'reverb', 0, 1, 0.01)}
        {S('Echo / Delay', 'delay', 0, 1, 0.01)}
        {S('Delay time', 'delayTime', 0.05, 1.5, 0.01, 's')}
      </Section>
      <Section title="Auto Ducking" right={<Toggle on={t.duckOn} onChange={(v) => up({ duckOn: v, duckSource: t.duckSource || others.find((o) => o.id !== t.id)?.id || '' }, 'du')} />}>
        <Row label="Duck when">
          <select className="inp flex-1" value={t.duckSource} onChange={(e) => up({ duckSource: e.target.value }, 'dus')}>
            <option value="">— choose track —</option>
            {others.filter((o) => o.id !== t.id).map((o) => <option key={o.id} value={o.id}>{o.name} is active</option>)}
          </select>
        </Row>
        {S('Reduce by', 'duckAmount', -40, 0, 1, 'dB')}
        {S('Trigger level', 'duckThresh', -60, -5, 1, 'dB')}
        <div className="lbl">Lowers this track (e.g. music) whenever the chosen track (e.g. dialogue) exceeds the trigger level.</div>
      </Section>
    </div>
  );
}

export function Mixer() {
  const tracks = useProject((s) => s.project.tracks);
  const master = useProject((s) => s.project.masterVolume);
  const target = useProject((s) => s.project.loudnessTarget);
  const [meters, setMeters] = useState<Record<string, { rms: number; peak: number }>>({});
  const [mm, setMm] = useState({ l: { rms: -120, peak: -120 }, r: { rms: -120, peak: -120 } });
  const [lufs, setLufs] = useState({ m: -70, s: -70, i: -70 });
  const [selTrack, setSelTrack] = useState<string>('');
  const clips = useSelClips();
  const clip = clips[0];
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const [recT, setRecT] = useState(0);
  const eng = getEngine();
  const playing = usePB((s) => s.playing);

  useEffect(() => {
    const i = setInterval(() => {
      setMeters(eng.audio.meters());
      setMm(eng.audio.masterMeters());
      setLufs({ ...eng.audio.lufs });
    }, 60);
    return () => clearInterval(i);
  }, [eng]);

  const sel = tracks.find((t) => t.id === selTrack) || tracks.find((t) => t.kind === 'audio') || tracks[0];

  const normalize = async () => {
    if (!clip || clip.kind !== 'media') return useUI.getState().notify('Select an audio/video clip with audio');
    const buf = runtime.get(clip.mediaId!)?.buffer;
    if (!buf) return useUI.getState().notify('No decoded audio for this clip');
    useUI.getState().set({ busy: 'Measuring loudness…' });
    const l = await measureLufs(buf, clip.in, Math.min(buf.duration, clip.in + clip.dur * clip.speed));
    useUI.getState().set({ busy: '' });
    const cur = clip.props.volume ?? 0;
    const gain = clamp(target - l + cur, -60, 12);
    setParam([clip.id], 'volume', gain, 0, 'norm');
    useUI.getState().notify(`Measured ${l.toFixed(1)} LUFS → set clip gain to ${gain.toFixed(1)} dB`);
  };

  const startRec = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } });
      const mr = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      const at = usePB.getState().time;
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: mr.mimeType });
        const file = new File([blob], `Voice-over ${new Date().toLocaleTimeString()}.webm`, { type: mr.mimeType });
        try {
          const item = await probeFile(file, file.name);
          useProject.getState().update((d) => void d.media.push(item));
          saveBlob(item.id, file).catch(() => null);
          const firstAudio = useProject.getState().project.tracks.find((t) => t.kind === 'audio' && !t.locked);
          addClipFromMedia(item.id, firstAudio?.id, at);
        } catch {
          useUI.getState().notify('Could not process recording');
        }
        eng.pause();
        setRec(null);
      };
      mr.start();
      setRec(mr);
      setRecT(0);
      eng.play(1);
    } catch {
      useUI.getState().notify('Microphone permission denied');
    }
  };
  useEffect(() => {
    if (!rec) return;
    const i = setInterval(() => setRecT((t) => t + 0.1), 100);
    return () => clearInterval(i);
  }, [rec]);

  return (
    <div className="pb-8">
      <Section title="Master & Loudness">
        <div className="flex gap-3 items-stretch">
          <div className="flex flex-col items-center gap-1" style={{ width: 90 }}>
            <div className="text-[10.5px] font-semibold">MASTER</div>
            <div className="flex items-stretch gap-2">
              <input type="range" min={-30} max={12} step={0.1} value={master} onChange={(e) => setProjectField({ masterVolume: parseFloat(e.target.value) })} style={{ writingMode: 'vertical-lr', direction: 'rtl', height: 140, width: 18 } as any} onDoubleClick={() => setProjectField({ masterVolume: 0 })} />
              <MeterBar rms={mm.l.rms} peak={mm.l.peak} />
              <MeterBar rms={mm.r.rms} peak={mm.r.peak} />
            </div>
            <div className="mono text-[10px]">{master.toFixed(1)} dB</div>
            <div className="mono text-[9px] text-[var(--dim)]">pk {Math.max(mm.l.peak, mm.r.peak).toFixed(1)}</div>
          </div>
          <div className="flex-1 flex flex-col gap-2 min-w-0">
            <div className="grid grid-cols-3 gap-1.5 text-center">
              {[['Momentary', lufs.m], ['Short-term', lufs.s], ['Integrated', lufs.i]].map(([n, v]) => (
                <div key={n as string} className="card py-1.5">
                  <div className="mono text-[15px] font-semibold" style={{ color: (v as number) > target + 2 ? '#f87171' : (v as number) > -70 ? '#e5e7eb' : '#555' }}>
                    {(v as number) > -70 ? (v as number).toFixed(1) : '−∞'}
                  </div>
                  <div className="lbl text-[9.5px]">{n} LUFS</div>
                </div>
              ))}
            </div>
            <Row label="Target">
              <select className="inp flex-1" value={target} onChange={(e) => setProjectField({ loudnessTarget: parseFloat(e.target.value) })}>
                <option value={-14}>−14 LUFS · YouTube / Spotify</option>
                <option value={-16}>−16 LUFS · Apple Podcasts</option>
                <option value={-23}>−23 LUFS · EBU R128 broadcast</option>
                <option value={-24}>−24 LUFS · ATSC A/85</option>
                <option value={-9}>−9 LUFS · Loud / club</option>
              </select>
            </Row>
            <div className="flex gap-1.5 flex-wrap">
              <button className="btn sm" onClick={() => eng.audio.resetLoudness()}>Reset meter</button>
              <button className="btn sm" title="Adjust master gain so the measured integrated loudness hits the target" onClick={() => lufs.i > -70 && setProjectField({ masterVolume: clamp(master + (target - lufs.i), -30, 12) })}>
                <Wand2 size={11} /> Match master to target
              </button>
            </div>
            <div className="lbl">Play the timeline to measure (ITU-R BS.1770 K-weighted, gated). A brickwall limiter protects the master at −1 dBFS.</div>
          </div>
        </div>
      </Section>

      <Section title="Selected Clip Audio" defaultOpen>
        {clip && (clip.kind === 'media' || clip.kind === 'nested') ? (
          <>
            <ParamRow ids={clips.map((c) => c.id)} def={PARAM_MAP.volume} />
            <Row label="Fade in"><NumSlider value={clip.fadeIn} min={0} max={Math.min(8, clip.dur)} step={0.05} unit="s" onChange={(v) => patchClip([clip.id], (c) => (c.fadeIn = v), 'fi' + clip.id)} /></Row>
            <Row label="Fade out"><NumSlider value={clip.fadeOut} min={0} max={Math.min(8, clip.dur)} step={0.05} unit="s" onChange={(v) => patchClip([clip.id], (c) => (c.fadeOut = v), 'fo' + clip.id)} /></Row>
            <div className="flex gap-1.5">
              <button className="btn sm" onClick={() => patchClip([clip.id], (c) => (c.muted = !c.muted))}>{clip.muted ? <VolumeX size={12} /> : <Volume2 size={12} />} {clip.muted ? 'Unmute' : 'Mute'}</button>
              <button className="btn sm" onClick={normalize}><Wand2 size={12} /> Normalize to {target} LUFS</button>
            </div>
          </>
        ) : (
          <div className="lbl">Select an audio or video clip to adjust volume, fades and normalize.</div>
        )}
        <div className="flex gap-1.5 items-center pt-1">
          {rec ? (
            <button className="btn sm danger" style={{ background: '#7f1d1d' }} onClick={() => rec.stop()}>
              <Square size={11} fill="currentColor" /> Stop <span className="mono">{recT.toFixed(1)}s</span>
            </button>
          ) : (
            <button className="btn sm" onClick={startRec} disabled={playing}>
              <Mic size={12} /> Record voice-over at playhead
            </button>
          )}
          {rec && <span className="rec-dot w-2 h-2 rounded-full bg-red-500" />}
        </div>
      </Section>

      <Section title="Mixer">
        <div className="flex gap-2 overflow-x-auto pb-2">
          {tracks.map((t) => (
            <Strip key={t.id} t={t} m={meters[t.id]} selected={sel?.id === t.id} onSelect={() => setSelTrack(t.id)} />
          ))}
        </div>
      </Section>
      {sel && <TrackDetail t={sel} others={tracks} />}
    </div>
  );
}
