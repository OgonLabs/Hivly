import { useState } from 'react';
import { Download, Play, ListPlus, Trash2, X, CheckCircle2, AlertTriangle, Film, Image as ImageIcon } from 'lucide-react';
import { useProject } from '../store';
import { CODECS, EXPORT_PRESETS, cancelExport, clearJobs, enqueue, runQueue, supportedMime, useExport, type ExportSettings } from '../engine/exporter';
import { Row, Section, NumSlider, Toggle, Progress } from './ui';
import { downloadBlob, fmtBytes, projectDuration } from '../lib/utils';
import { getEngine } from '../engine/engine';

const RES = [
  ['3840×2160 (4K UHD)', 3840, 2160],
  ['2560×1440 (QHD)', 2560, 1440],
  ['1920×1080 (Full HD)', 1920, 1080],
  ['1280×720 (HD)', 1280, 720],
  ['960×540 (Draft)', 960, 540],
  ['1080×1920 (Vertical)', 1080, 1920],
  ['1080×1350 (4:5)', 1080, 1350],
  ['1080×1080 (Square)', 1080, 1080],
] as const;

export function ExportPanel() {
  const project = useProject((s) => s.project);
  const { jobs, running } = useExport();
  const [s, setS] = useState<ExportSettings>({
    name: project.name,
    container: 'mp4',
    codec: 'h264',
    width: 1920,
    height: 1080,
    fps: 30,
    vkbps: 12000,
    akbps: 192,
    range: 'all',
    audio: true,
    gpuFast: true,
  });
  const set = (p: Partial<ExportSettings>) => setS((x) => ({ ...x, ...p }));
  const dur = projectDuration(project);
  const len = s.range === 'inout' ? (project.outPoint ?? dur) - (project.inPoint ?? 0) : dur;
  const est = ((s.container === 'audio' ? 0 : s.vkbps) + s.akbps) * 1000 * Math.max(0, len) / 8;
  const codecs = CODECS.filter((c) => (s.container === 'audio' ? false : c.containers.includes(s.container as any)));
  const noMime = s.container !== 'audio' && !supportedMime(s.codec);

  const pickContainer = (c: ExportSettings['container']) => {
    const first = CODECS.find((x) => c !== 'audio' && x.containers.includes(c as any) && supportedMime(x.id));
    set({ container: c, codec: first?.id || s.codec });
  };

  return (
    <div className="pb-8">
      <Section title="Presets">
        <div className="grid grid-cols-1 gap-1">
          {EXPORT_PRESETS.map((p) => (
            <button key={p.id} className="btn !h-auto py-1.5 !justify-start text-left" onClick={() => set({ ...p.s, name: `${project.name} - ${p.name}` })}>
              <Film size={13} className="text-[var(--accent)] shrink-0" />
              <span className="flex flex-col leading-tight">
                <span className="font-medium">{p.name}</span>
                <span className="lbl text-[10px]">{p.desc}</span>
              </span>
            </button>
          ))}
        </div>
      </Section>
      <Section title="Settings">
        <Row label="File name">
          <input className="inp flex-1" value={s.name} onChange={(e) => set({ name: e.target.value })} />
        </Row>
        <Row label="Format">
          <select className="inp flex-1" value={s.container} onChange={(e) => pickContainer(e.target.value as any)}>
            <option value="mp4">MP4</option>
            <option value="mov">MOV (QuickTime-compatible)</option>
            <option value="webm">WebM</option>
            <option value="audio">Audio only</option>
          </select>
        </Row>
        {s.container !== 'audio' && (
          <>
            <Row label="Codec">
              <select className="inp flex-1" value={s.codec} onChange={(e) => set({ codec: e.target.value })}>
                {codecs.map((c) => (
                  <option key={c.id} value={c.id} disabled={!supportedMime(c.id)}>
                    {c.label}
                    {!supportedMime(c.id) ? ' (unsupported here)' : ''}
                  </option>
                ))}
              </select>
            </Row>
            <Row label="Resolution">
              <select className="inp flex-1" value={`${s.width}x${s.height}`} onChange={(e) => { const [w, h] = e.target.value.split('x').map(Number); set({ width: w, height: h }); }}>
                {RES.map(([n, w, h]) => (
                  <option key={n} value={`${w}x${h}`}>
                    {n}
                  </option>
                ))}
                {!RES.some(([, w, h]) => w === s.width && h === s.height) && <option value={`${s.width}x${s.height}`}>{s.width}×{s.height} (custom)</option>}
              </select>
            </Row>
            <Row label="Custom size">
              <input type="number" className="inp w-16" value={s.width} onChange={(e) => set({ width: Math.max(64, parseInt(e.target.value) || 64) })} />
              <span>×</span>
              <input type="number" className="inp w-16" value={s.height} onChange={(e) => set({ height: Math.max(64, parseInt(e.target.value) || 64) })} />
            </Row>
            <Row label="Frame rate">
              <select className="inp flex-1" value={s.fps} onChange={(e) => set({ fps: parseInt(e.target.value) })}>
                {[24, 25, 30, 50, 60].map((f) => (
                  <option key={f} value={f}>
                    {f} fps
                  </option>
                ))}
              </select>
            </Row>
            <Row label="Video bitrate">
              <NumSlider value={s.vkbps} min={500} max={80000} step={250} unit="" w={64} onChange={(v) => set({ vkbps: v })} />
              <span className="lbl">kbps</span>
            </Row>
          </>
        )}
        <Row label="Audio bitrate">
          <NumSlider value={s.akbps} min={64} max={320} step={16} w={64} onChange={(v) => set({ akbps: v })} />
          <span className="lbl">kbps</span>
        </Row>
        <Row label="Include audio">
          <Toggle on={s.audio} onChange={(v) => set({ audio: v })} />
        </Row>
        <Row label="Range">
          <select className="inp flex-1" value={s.range} onChange={(e) => set({ range: e.target.value as any })}>
            <option value="all">Entire timeline</option>
            <option value="inout">In → Out markers</option>
          </select>
        </Row>
        <Row label="Fast GPU">
          <Toggle on={s.gpuFast !== false} onChange={(v) => set({ gpuFast: v })} label="WebCodecs hardware + faststart MP4" />
        </Row>
        <div className="lbl">
          {len.toFixed(1)}s · est. {fmtBytes(est)}
          {s.width * s.height > 2560 * 1440 && ' · 4K uses high-performance WebGL2 GPU'}
        </div>
        <div className="text-[10px] px-2 py-1 rounded border flex items-center justify-between gap-2" style={{ background: 'var(--bg2)', borderColor: 'var(--line)', color: 'var(--dim)' }}>
          <span>GPU: <b style={{ color: 'var(--ink)' }}>{(() => { try { const gl = getEngine().comp.gl; const ext = gl.getExtension('WEBGL_debug_renderer_info'); return (ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) || 'WebGL2 Hardware'; } catch { return 'WebGL2 Hardware'; } })()}</b></span>
          <span className="text-emerald-400 font-semibold">{typeof VideoEncoder !== 'undefined' ? 'WebCodecs Ready' : 'WebGL2 Active'}</span>
        </div>
        {noMime && (
          <div className="text-amber-400 text-[11px] flex gap-1 items-center">
            <AlertTriangle size={12} /> This browser can't encode the selected codec. Pick another.
          </div>
        )}
        <div className="flex gap-1.5 flex-wrap pt-1">
          <button
            className="btn primary"
            disabled={running || noMime}
            onClick={() => {
              enqueue(s);
              runQueue();
            }}
          >
            <Play size={13} fill="currentColor" /> Render now
          </button>
          <button className="btn" onClick={() => enqueue(s)} disabled={noMime}>
            <ListPlus size={13} /> Add to queue
          </button>
          <button className="btn" onClick={async () => { const b = await getEngine().snapshotPNG(); if (b) downloadBlob(b, `${s.name}.png`); }}>
            <ImageIcon size={13} /> Still PNG
          </button>
        </div>
        <div className="lbl">
          Rendering is performed entirely on your device by recording the GPU compositor in real time (WebCodecs/MediaRecorder). The preview becomes the render surface while exporting — keep this tab focused. MOV uses an MP4/ISO-BMFF stream with a .mov extension, which QuickTime, Premiere and Resolve open directly.
        </div>
      </Section>
      <Section title={`Render Queue (${jobs.length})`} right={<button className="btn sm" onClick={clearJobs}><Trash2 size={11} /> Clear done</button>}>
        <div className="flex gap-1.5">
          <button className="btn primary" disabled={running || !jobs.some((j) => j.status === 'queued')} onClick={runQueue}>
            <Play size={12} fill="currentColor" /> Render all
          </button>
          {running && (
            <button className="btn danger" onClick={cancelExport}>
              <X size={12} /> Cancel
            </button>
          )}
        </div>
        {jobs.length === 0 && <div className="lbl">Add several presets to the queue for batch rendering (e.g. YouTube 4K + Reels + Draft).</div>}
        {jobs.map((j) => (
          <div key={j.id} className="card p-2 flex flex-col gap-1">
            <div className="flex items-center gap-2">
              {j.status === 'done' ? <CheckCircle2 size={13} className="text-emerald-400" /> : j.status === 'error' ? <AlertTriangle size={13} className="text-red-400" /> : j.status === 'running' ? <span className="rec-dot w-2 h-2 rounded-full bg-red-500" /> : <span className="w-2 h-2 rounded-full bg-[var(--dim)]" />}
              <span className="truncate flex-1 font-medium">{j.name}</span>
              <span className="lbl mono">
                {j.settings.container === 'audio' ? 'audio' : `${j.settings.width}×${j.settings.height}`}
              </span>
            </div>
            {(j.status === 'running' || j.status === 'queued') && <Progress value={j.progress} />}
            {j.status === 'done' && (
              <div className="flex items-center gap-2">
                <span className="lbl">{fmtBytes(j.size || 0)} · {(j.elapsed || 0).toFixed(1)}s{j.mode ? ` · ${j.mode}` : ''}</span>
                <button className="btn sm primary ml-auto" onClick={() => j.url && fetch(j.url).then((r) => r.blob()).then((b) => downloadBlob(b, j.file || 'export'))}>
                  <Download size={11} /> Save
                </button>
              </div>
            )}
            {j.status === 'error' && <div className="text-red-400 text-[11px]">{j.error}</div>}
            {j.status === 'cancelled' && <div className="lbl">Cancelled</div>}
          </div>
        ))}
      </Section>
    </div>
  );
}
