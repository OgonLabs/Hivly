import { useEffect, useState, type ReactNode } from 'react';
import { PANEL_TITLES, useProject, useUI, usePB } from './store';
import { getEngine } from './engine/engine';
import { findRecovery, restoreProject, startAutosave } from './engine/session';
import { addDemoMedia } from './engine/runtime';
import { Monitor } from './components/Monitor';
import { Timeline } from './components/Timeline';
import { Inspector } from './components/Inspector';
import { ColorPanel } from './components/ColorPanel';
import { GraphEditor } from './components/GraphEditor';
import { Mixer } from './components/Mixer';
import { Scopes } from './components/Scopes';
import { ExportPanel } from './components/ExportPanel';
import { AIPanel } from './components/AIPanel';
import { EffectsPanel, GraphicsPanel, MarkersPanel, MediaPanel } from './components/LeftPanels';
import { Modals, TopBar, Toast, saveProjectFile } from './components/Chrome';
import { addClipFromMedia, addMarker, copyClips, deleteClips, duplicateClips, nestClips, pasteClips, setInOut, splitAt } from './ops';
import { clamp, projectDuration, ls } from './lib/utils';

const PANELS: Record<string, () => ReactNode> = {
  media: () => <MediaPanel />,
  effects: () => <EffectsPanel />,
  graphics: () => <GraphicsPanel />,
  ai: () => <AIPanel />,
  markers: () => <MarkersPanel />,
  scopes: () => <Scopes />,
  inspector: () => <Inspector />,
  color: () => <ColorPanel />,
  mixer: () => <Mixer />,
  graph: () => <GraphEditor />,
  export: () => <ExportPanel />,
};

function Dock({ side }: { side: 'left' | 'right' }) {
  const dock = useUI((s) => s[side]);
  const set = useUI((s) => s.set);
  const [over, setOver] = useState(false);
  return (
    <div className="flex flex-col min-h-0 h-full" style={{ background: 'var(--bg1)' }}>
      <div
        className="tabbar"
        style={{ outline: over ? '1px dashed var(--accent)' : undefined }}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('application/x-tab')) {
            e.preventDefault();
            setOver(true);
          }
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          setOver(false);
          const id = e.dataTransfer.getData('application/x-tab');
          if (id) useUI.getState().moveTab(id, side);
        }}
      >
        {dock.tabs.map((t) => (
          <div key={t} className={`tab ${dock.active === t ? 'act' : ''}`} draggable onDragStart={(e) => e.dataTransfer.setData('application/x-tab', t)} onClick={() => set({ [side]: { ...dock, active: t } } as any)} title="Drag to move this panel to the other side">
            {PANEL_TITLES[t]}
          </div>
        ))}
      </div>
      <div className="flex-1 overflow-auto min-h-0">{PANELS[dock.active]?.()}</div>
    </div>
  );
}

function Splitter({ dir, onDrag }: { dir: 'v' | 'h'; onDrag: (d: number) => void }) {
  return (
    <div
      className="shrink-0 z-10 hover:bg-[var(--accent)] transition-colors"
      style={{ [dir === 'v' ? 'width' : 'height']: 4, cursor: dir === 'v' ? 'col-resize' : 'row-resize', background: 'var(--line)' }}
      onPointerDown={(e) => {
        let last = dir === 'v' ? e.clientX : e.clientY;
        const mv = (ev: PointerEvent) => {
          const cur = dir === 'v' ? ev.clientX : ev.clientY;
          onDrag(cur - last);
          last = cur;
        };
        const up = () => {
          window.removeEventListener('pointermove', mv);
          window.removeEventListener('pointerup', up);
        };
        window.addEventListener('pointermove', mv);
        window.addEventListener('pointerup', up);
      }}
    />
  );
}

function useShortcuts() {
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) {
        if (!(el instanceof HTMLInputElement && (el.type === 'range' || el.type === 'checkbox' || el.type === 'color'))) return;
      }
      const eng = getEngine();
      const U = useUI.getState();
      const mod = e.metaKey || e.ctrlKey;
      const k = e.key.toLowerCase();
      const pb = usePB.getState();
      const fps = useProject.getState().project.fps;
      const prevent = () => e.preventDefault();
      if (mod) {
        if (k === 'z') {
          prevent();
          e.shiftKey ? useProject.getState().redo() : useProject.getState().undo();
        } else if (k === 'y') {
          prevent();
          useProject.getState().redo();
        } else if (k === 'k') {
          prevent();
          splitAt(pb.time);
        } else if (k === 'c') copyClips(U.selection);
        else if (k === 'x') {
          copyClips(U.selection);
          deleteClips(U.selection);
        } else if (k === 'v') {
          prevent();
          pasteClips(pb.time);
        } else if (k === 'd') {
          prevent();
          duplicateClips(U.selection);
        } else if (k === 'a') {
          prevent();
          U.set({ selection: useProject.getState().project.clips.map((c) => c.id) });
        } else if (k === 'g') {
          prevent();
          nestClips(U.selection);
        } else if (k === 's') {
          prevent();
          saveProjectFile();
        } else if (k === 'e') {
          prevent();
          U.setWorkspace('Export');
        }
        return;
      }
      switch (e.key) {
        case ' ':
        case 'k':
        case 'K':
          prevent();
          eng.toggle();
          break;
        case 'j':
        case 'J':
          eng.shuttle(-1);
          break;
        case 'l':
        case 'L':
          eng.shuttle(1);
          break;
        case 'ArrowLeft':
          prevent();
          e.shiftKey ? eng.seek(Math.max(0, pb.time - 1)) : eng.step(-1);
          break;
        case 'ArrowRight':
          prevent();
          e.shiftKey ? eng.seek(pb.time + 1) : eng.step(1);
          break;
        case 'Home':
          eng.seek(0);
          break;
        case 'End':
          eng.seek(projectDuration(useProject.getState().project));
          break;
        case 'i':
        case 'I':
          setInOut(pb.time, undefined);
          break;
        case 'o':
        case 'O':
          setInOut(undefined, pb.time);
          break;
        case 'x':
        case 'X':
          if (e.altKey) setInOut(null, null);
          break;
        case 'm':
        case 'M':
          addMarker(pb.time);
          break;
        case 'v':
        case 'V':
          U.set({ tool: 'select' });
          break;
        case 'c':
        case 'C':
          U.set({ tool: 'blade' });
          break;
        case 'b':
        case 'B':
          U.set({ tool: 'ripple' });
          break;
        case 'n':
        case 'N':
          U.set({ tool: 'roll' });
          break;
        case 'y':
        case 'Y':
          U.set({ tool: 'slip' });
          break;
        case 'h':
        case 'H':
          U.set({ tool: 'hand' });
          break;
        case 's':
        case 'S':
          U.set({ snap: !U.snap });
          break;
        case 'Delete':
        case 'Backspace':
          prevent();
          deleteClips(U.selection, e.shiftKey);
          break;
        case '=':
        case '+':
          U.set({ zoom: clamp(U.zoom * 1.4, 4, 800) });
          break;
        case '-':
        case '_':
          U.set({ zoom: clamp(U.zoom / 1.4, 4, 800) });
          break;
        case '\\': {
          const d = Math.max(5, projectDuration(useProject.getState().project));
          U.set({ zoom: clamp((window.innerWidth - U.leftW - U.rightW - 300) / d + 10, 4, 600) });
          break;
        }
        default:
          return;
      }
      void fps;
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, []);
}

let booted = false;

export default function App() {
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState('');
  const leftW = useUI((s) => s.leftW);
  const rightW = useUI((s) => s.rightW);
  const tlH = useUI((s) => s.tlH);
  const accent = useUI((s) => s.accent);
  const set = useUI((s) => s.set);

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', accent);
  }, [accent]);

  useEffect(() => {
    if (booted) return;
    booted = true;
    (async () => {
      try {
        getEngine();
      } catch (e: any) {
        setErr(e?.message || String(e));
        return;
      }
      const clean = ls.get('webcut-clean') !== '0';
      const recs = await findRecovery();
      const auto = recs.find((r) => r.key === 'autosave');
      startAutosave();
      setReady(true);
      if (auto && (auto.project.clips.length || auto.project.media.length)) {
        if (clean) {
          await restoreProject(auto.project);
          useUI.getState().notify('Restored your last session');
        } else useUI.getState().set({ modal: 'recovery' });
      } else {
        // first run: seed demo audio on the music track
        try {
          const item = await addDemoMedia();
          const p = useProject.getState().project;
          const music = p.tracks.find((t) => t.name.includes('Music'));
          addClipFromMedia(item.id, music?.id, 0);
          useUI.getState().set({ selection: [] });
          getEngine().seek(1.5);
        } catch {
          /* ignore */
        }
      }
    })();
  }, []);

  useShortcuts();

  if (err)
    return (
      <div className="h-full flex items-center justify-center p-8 text-center">
        <div className="card p-8 max-w-md">
          <div className="text-lg font-semibold mb-2">WebGL 2 is required</div>
          <div className="text-[var(--dim)]">{err}. Please use a recent version of Chrome, Edge, Firefox or Safari with hardware acceleration enabled.</div>
        </div>
      </div>
    );
  if (!ready)
    return (
      <div className="h-full flex items-center justify-center text-[var(--dim)]">
        <span className="w-4 h-4 mr-2 rounded-full border-2 border-t-transparent spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
        Starting GPU engine…
      </div>
    );

  return (
    <div className="h-full flex flex-col">
      <TopBar />
      <div className="flex-1 min-h-0 flex flex-col">
        <div className="flex min-h-0 flex-1">
          <div style={{ width: leftW }} className="shrink-0 min-w-0">
            <Dock side="left" />
          </div>
          <Splitter dir="v" onDrag={(d) => set({ leftW: clamp(leftW + d, 220, 700) })} />
          <div className="flex-1 min-w-0">
            <Monitor />
          </div>
          <Splitter dir="v" onDrag={(d) => set({ rightW: clamp(rightW - d, 260, 900) })} />
          <div style={{ width: rightW }} className="shrink-0 min-w-0">
            <Dock side="right" />
          </div>
        </div>
        <Splitter dir="h" onDrag={(d) => set({ tlH: clamp(tlH - d, 150, 700) })} />
        <div style={{ height: tlH }} className="shrink-0">
          <Timeline />
        </div>
      </div>
      <Modals />
      <Toast />
    </div>
  );
}
