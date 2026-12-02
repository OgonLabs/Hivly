import { useEffect, useRef, useState } from 'react';
import { Undo2, Redo2, Save, FolderOpen, FilePlus2, Settings, Keyboard, Download, Clapperboard, Check, LayoutPanelLeft, X, History } from 'lucide-react';
import { useProject, useUI, WORKSPACES, createDefaultProject } from '../store';
import { downloadBlob, uid } from '../lib/utils';
import { setProjectField } from '../ops';
import { findRecovery, restoreProject, lastAutosave } from '../engine/session';
import { getEngine } from '../engine/engine';
import { deleteProjectRecord } from '../engine/persist';
import type { Project } from '../types';

const ACCENTS = ['#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f59e0b', '#10b981', '#06b6d4', '#3b82f6'];

export function TopBar() {
  const name = useProject((s) => s.project.name);
  const canUndo = useProject((s) => s.past.length > 0);
  const canRedo = useProject((s) => s.future.length > 0);
  const ws = useUI((s) => s.workspace);
  const custom = useUI((s) => s.customWorkspaces);
  const [saved, setSaved] = useState(lastAutosave);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const on = () => setSaved(Date.now());
    window.addEventListener('webcut-saved', on);
    return () => window.removeEventListener('webcut-saved', on);
  }, []);

  const openFile = async (f: File) => {
    try {
      const p = JSON.parse(await f.text()) as Project;
      if (!p.tracks || !p.clips) throw new Error('bad');
      await restoreProject(p);
      useUI.getState().notify('Project opened');
    } catch {
      useUI.getState().notify('Not a valid project file');
    }
  };

  return (
    <div className="h-[42px] shrink-0 flex items-center gap-2 px-3 border-b" style={{ background: 'var(--bg1)', borderColor: 'var(--line)' }}>
      <div className="flex items-center gap-2 mr-1">
        <a href="/video/" title="Back to Hivly Video Tools" className="text-[11px] px-1.5 py-0.5 rounded hover:bg-white/10" style={{ color: 'var(--dim)' }}>← Hivly</a>
        <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: 'linear-gradient(135deg,var(--accent),#ec4899)' }}>
          <Clapperboard size={14} color="#fff" />
        </div>
        <span className="font-bold text-[13px] tracking-tight">Hivly</span>
        <span className="text-[9px] px-1 rounded font-semibold" style={{ background: 'var(--bg4)', color: 'var(--dim)' }}>
          STUDIO
        </span>
      </div>
      <input className="inp !bg-transparent !border-transparent hover:!border-[var(--line)] w-44 font-medium" value={name} onChange={(e) => setProjectField({ name: e.target.value })} />
      <div className="w-px h-5" style={{ background: 'var(--line)' }} />
      <button className="btn icon ghost" title="New project" onClick={() => confirm('Start a new empty project? Unsaved changes are kept in autosave history.') && (useProject.getState().replace({ ...createDefaultProject(), id: uid('proj'), tracks: createDefaultProject().tracks, clips: [] }), useUI.getState().set({ selection: [] }))}>
        <FilePlus2 size={15} />
      </button>
      <button className="btn icon ghost" title="Open project file" onClick={() => fileRef.current?.click()}>
        <FolderOpen size={15} />
      </button>
      <input ref={fileRef} type="file" accept=".json,.webcut" className="hidden" onChange={(e) => e.target.files?.[0] && openFile(e.target.files[0])} />
      <button className="btn icon ghost" title="Save project file (Ctrl/Cmd+S)" onClick={() => saveProjectFile()}>
        <Save size={15} />
      </button>
      <button className="btn icon ghost" disabled={!canUndo} title="Undo (Ctrl/Cmd+Z)" onClick={() => useProject.getState().undo()}>
        <Undo2 size={15} />
      </button>
      <button className="btn icon ghost" disabled={!canRedo} title="Redo (Ctrl/Cmd+Shift+Z)" onClick={() => useProject.getState().redo()}>
        <Redo2 size={15} />
      </button>
      <span className="lbl flex items-center gap-1 ml-1">
        <Check size={11} className="text-emerald-400" />
        {saved ? `Autosaved ${new Date(saved).toLocaleTimeString()}` : 'Autosave on'}
      </span>
      <div className="flex-1 flex justify-center">
        <div className="flex gap-0.5 p-0.5 rounded-lg" style={{ background: 'var(--bg0)', border: '1px solid var(--line)' }}>
          {[...Object.keys(WORKSPACES), ...Object.keys(custom)].map((w) => (
            <button key={w} className={`px-3 h-6 rounded-md text-[11.5px] font-medium cursor-pointer ${ws === w ? 'text-white' : 'text-[var(--dim)] hover:text-white'}`} style={ws === w ? { background: 'var(--accent)' } : {}} onClick={() => useUI.getState().setWorkspace(w)}>
              {w}
            </button>
          ))}
        </div>
      </div>
      <button className="btn icon ghost" title="Save current layout as workspace" onClick={() => { const n = prompt('Workspace name'); if (n) useUI.getState().saveWorkspace(n); }}>
        <LayoutPanelLeft size={15} />
      </button>
      <button className="btn icon ghost" title="Keyboard shortcuts" onClick={() => useUI.getState().set({ modal: 'keys' })}>
        <Keyboard size={15} />
      </button>
      <button className="btn icon ghost" title="Project & app settings" onClick={() => useUI.getState().set({ modal: 'settings' })}>
        <Settings size={15} />
      </button>
      <button className="btn primary" onClick={() => { useUI.getState().setWorkspace('Export'); }}>
        <Download size={13} /> Export
      </button>
    </div>
  );
}

export function saveProjectFile() {
  const p = useProject.getState().project;
  downloadBlob(new Blob([JSON.stringify(p)], { type: 'application/json' }), `${p.name}.webcut.json`);
  useUI.getState().notify('Project file saved (media stays in browser storage; re-import if you move machines)');
}

const KEYS: [string, string][] = [
  ['Space / K', 'Play / pause'],
  ['J / L', 'Shuttle backward / forward (press repeatedly to speed up)'],
  ['← / →', 'Step one frame (Shift = 1 second)'],
  ['Home / End', 'Go to start / end'],
  ['I / O', 'Mark in / out'],
  ['Alt+X', 'Clear in/out'],
  ['M', 'Add marker'],
  ['V C B N Y H', 'Select · Blade · Ripple · Roll · Slip · Hand tools'],
  ['S', 'Toggle snapping'],
  ['Ctrl/Cmd+K', 'Split at playhead'],
  ['Delete', 'Delete selection (Shift = ripple delete)'],
  ['Ctrl/Cmd+Z / Shift+Z', 'Undo / Redo'],
  ['Ctrl/Cmd+C / V / X', 'Copy / Paste / Cut clips'],
  ['Ctrl/Cmd+D', 'Duplicate'],
  ['Ctrl/Cmd+A', 'Select all clips'],
  ['Ctrl/Cmd+G', 'Nest selected clips'],
  ['Ctrl/Cmd+S', 'Save project file'],
  ['Ctrl/Cmd+E', 'Open export panel'],
  ['+ / −  /  \\', 'Zoom timeline / fit'],
  ['Ctrl+Wheel', 'Zoom timeline at cursor'],
  ['Shift+Click', 'Multi-select clips'],
  ['Double-click', 'Rename tracks, markers; add media at playhead'],
];

function Shell({ title, children, w = 560, modal, close }: { title: string; children: React.ReactNode; w?: number; modal: string; close: () => void }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center" style={{ background: '#000a' }} onPointerDown={(e) => e.target === e.currentTarget && modal !== 'recovery' && close()}>
      <div className="card max-h-[86vh] overflow-auto shadow-2xl" style={{ width: w, background: 'var(--bg1)' }}>
        <div className="flex items-center px-4 h-11 border-b sticky top-0 z-10" style={{ borderColor: 'var(--line)', background: 'var(--bg1)' }}>
          <span className="font-semibold text-[13px] flex-1">{title}</span>
          {modal !== 'recovery' && (
            <button className="btn ghost icon" onClick={close}>
              <X size={15} />
            </button>
          )}
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}

export function Modals() {
  const modal = useUI((s) => s.modal);
  const close = () => useUI.getState().set({ modal: null });
  const accent = useUI((s) => s.accent);
  const autosaveSec = useUI((s) => s.autosaveSec);
  const project = useProject((s) => s.project);
  const [snaps, setSnaps] = useState<{ key: string; savedAt: number; project: Project }[]>([]);

  useEffect(() => {
    if (modal === 'recovery' || modal === 'history') findRecovery().then(setSnaps);
  }, [modal]);

  if (!modal) return null;
  if (modal === 'keys')
    return (
      <Shell modal={modal} close={close} title="Keyboard Shortcuts">
        <div className="grid gap-1">
          {KEYS.map(([k, d]) => (
            <div key={k} className="flex items-center gap-3 py-0.5">
              <span className="kbd shrink-0 min-w-[130px] text-center">{k}</span>
              <span className="text-[12px]">{d}</span>
            </div>
          ))}
        </div>
      </Shell>
    );

  if (modal === 'recovery' || modal === 'history')
    return (
      <Shell modal={modal} close={close} title={modal === 'recovery' ? 'Recover your work' : 'Autosave history'} w={520}>
        {modal === 'recovery' && <p className="mb-3 text-[12px] text-[var(--dim)]">The editor didn't close cleanly last time. Your project was autosaved locally — choose a version to restore.</p>}
        <div className="flex flex-col gap-1.5 mb-3">
          {snaps.length === 0 && <div className="lbl">No saved versions found.</div>}
          {snaps.map((s) => (
            <div key={s.key} className="card flex items-center gap-3 px-3 py-2">
              <History size={14} className="text-[var(--accent)]" />
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{s.project.name}{s.key === 'autosave' ? ' — latest autosave' : ' — snapshot'}</div>
                <div className="lbl">
                  {new Date(s.savedAt).toLocaleString()} · {s.project.clips.length} clips · {s.project.media.length} media
                </div>
              </div>
              <button
                className="btn primary"
                onClick={async () => {
                  close();
                  await restoreProject(s.project);
                  useUI.getState().notify('Project restored');
                }}
              >
                Restore
              </button>
              <button className="btn icon danger" onClick={async () => { await deleteProjectRecord(s.key); setSnaps((x) => x.filter((y) => y.key !== s.key)); }}>
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
        {modal === 'recovery' && (
          <button className="btn" onClick={close}>
            Start with the default project
          </button>
        )}
      </Shell>
    );

  const eng = getEngine();
  return (
    <Shell modal={modal} close={close} title="Settings">
      <div className="flex flex-col gap-4">
        <div>
          <div className="font-semibold mb-2">Project</div>
          <div className="grid grid-cols-[110px_1fr] gap-2 items-center">
            <span className="lbl">Resolution</span>
            <select className="inp" value={`${project.width}x${project.height}`} onChange={(e) => { const [w, h] = e.target.value.split('x').map(Number); setProjectField({ width: w, height: h }); }}>
              {[[3840, 2160, '4K UHD'], [2560, 1440, '1440p'], [1920, 1080, '1080p'], [1280, 720, '720p'], [1080, 1920, '9:16 vertical'], [1080, 1080, '1:1 square'], [1080, 1350, '4:5 portrait']].map(([w, h, n]) => (
                <option key={n as string} value={`${w}x${h}`}>
                  {w}×{h} — {n}
                </option>
              ))}
              {![[3840, 2160], [2560, 1440], [1920, 1080], [1280, 720], [1080, 1920], [1080, 1080], [1080, 1350]].some(([w, h]) => w === project.width && h === project.height) && <option value={`${project.width}x${project.height}`}>{project.width}×{project.height} (custom)</option>}
            </select>
            <span className="lbl">Frame rate</span>
            <select className="inp" value={project.fps} onChange={(e) => setProjectField({ fps: parseInt(e.target.value) })}>
              {[23.976, 24, 25, 30, 50, 60].map((f) => (
                <option key={f} value={f}>
                  {f} fps
                </option>
              ))}
            </select>
            <span className="lbl">Color space</span>
            <select className="inp" value={project.colorSpace} onChange={(e) => setProjectField({ colorSpace: e.target.value as any })}>
              <option value="rec709">Rec.709 SDR</option>
              <option value="hdr-aces">HDR → ACES tone map</option>
              <option value="hlg">Rec.2020 HLG</option>
              <option value="pq">Rec.2020 PQ</option>
            </select>
          </div>
        </div>
        <div>
          <div className="font-semibold mb-2">Interface</div>
          <div className="flex items-center gap-2 mb-3">
            <span className="lbl w-[110px]">Accent color</span>
            {ACCENTS.map((a) => (
              <button key={a} className="w-6 h-6 rounded-full cursor-pointer" style={{ background: a, outline: accent === a ? '2px solid #fff' : 'none', outlineOffset: 2 }} onClick={() => { useUI.getState().set({ accent: a }); document.documentElement.style.setProperty('--accent', a); }} />
            ))}
            <input type="color" value={accent} onChange={(e) => { useUI.getState().set({ accent: e.target.value }); document.documentElement.style.setProperty('--accent', e.target.value); }} />
          </div>
          <div className="flex items-center gap-2 mb-3">
            <span className="lbl w-[110px]">Autosave every</span>
            <input type="range" min={2} max={60} value={autosaveSec} onChange={(e) => useUI.getState().set({ autosaveSec: parseInt(e.target.value) })} />
            <span className="mono">{autosaveSec}s</span>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button className="btn" onClick={() => useUI.getState().setWorkspace('Edit')}>
              Reset layout
            </button>
            <button className="btn" onClick={() => useUI.getState().set({ modal: 'history' })}>
              <History size={13} /> Autosave history…
            </button>
            <button className="btn" onClick={() => saveProjectFile()}>
              <Save size={13} /> Save project file
            </button>
          </div>
        </div>
        <div className="lbl">
          GPU: WebGL2 · {eng.comp.hdr ? '16-bit float pipeline (HDR-capable)' : '8-bit pipeline (float render targets unavailable)'} · Audio: {eng.audio.ctx.sampleRate} Hz · Everything runs locally; no media is uploaded.
        </div>
      </div>
    </Shell>
  );
}

export function Toast() {
  const t = useUI((s) => s.toast);
  const busy = useUI((s) => s.busy);
  return (
    <>
      {t && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[120] px-4 py-2 rounded-lg shadow-2xl text-[12px] max-w-[70vw]" style={{ background: 'var(--bg4)', border: '1px solid var(--accent)' }}>
          {t}
        </div>
      )}
      {busy && (
        <div className="fixed top-12 right-4 z-[120] px-3 py-2 rounded-lg shadow-xl text-[12px] flex items-center gap-2" style={{ background: 'var(--bg3)', border: '1px solid var(--line)' }}>
          <span className="w-3 h-3 rounded-full border-2 border-t-transparent spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
          {busy}
        </div>
      )}
    </>
  );
}
