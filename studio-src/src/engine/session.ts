import type { Project } from '../types';
import { useProject, useUI } from '../store';
import { deleteProjectRecord, listProjectKeys, loadBlob, loadProjectRecord, saveProjectRecord } from './persist';
import { probeFile, runtime } from './runtime';
import { ls } from '../lib/utils';

export async function restoreProject(p: Project) {
  const ui = useUI.getState();
  ui.set({ busy: 'Restoring media…', selection: [] });
  const missing: string[] = [];
  for (const m of p.media) {
    if (runtime.has(m.id)) continue;
    try {
      const blob = await loadBlob(m.id);
      if (!blob) {
        missing.push(m.name);
        continue;
      }
      await probeFile(blob, m.name, m.id);
    } catch {
      missing.push(m.name);
    }
  }
  useProject.getState().replace(p);
  ui.set({ busy: '' });
  if (missing.length) ui.notify(`Missing media (relink by re-importing): ${missing.join(', ')}`);
}

export async function findRecovery(): Promise<{ key: string; savedAt: number; project: Project }[]> {
  try {
    const keys = (await listProjectKeys()).map(String);
    const out = [];
    for (const k of keys) {
      const r = await loadProjectRecord(k);
      if (r) out.push({ key: k, savedAt: r.savedAt, project: r.project });
    }
    return out.sort((a, b) => b.savedAt - a.savedAt);
  } catch {
    return [];
  }
}

let timer: any;
let lastSaved = 0;
let lastSnap = 0;
export let lastAutosave = 0;

export function startAutosave() {
  ls.set('webcut-clean', '0');
  const flush = async () => {
    const p = useProject.getState().project;
    if (p.modified === lastSaved) return;
    lastSaved = p.modified;
    try {
      await saveProjectRecord('autosave', p);
      lastAutosave = Date.now();
      if (Date.now() - lastSnap > 60000) {
        lastSnap = Date.now();
        await saveProjectRecord('snap-' + Date.now(), p);
        const keys = (await listProjectKeys()).map(String).filter((k) => k.startsWith('snap-')).sort();
        for (const k of keys.slice(0, -8)) await deleteProjectRecord(k);
      }
      window.dispatchEvent(new Event('webcut-saved'));
    } catch {
      /* quota */
    }
  };
  useProject.subscribe(() => {
    clearTimeout(timer);
    timer = setTimeout(flush, Math.max(1, useUI.getState().autosaveSec) * 1000);
  });
  const clean = () => {
    flush();
    ls.set('webcut-clean', '1');
  };
  window.addEventListener('pagehide', clean);
  window.addEventListener('beforeunload', clean);
  return flush;
}
