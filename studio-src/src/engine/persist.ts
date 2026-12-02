import type { Project } from '../types';

const DB = 'webcut-db';
let dbp: Promise<IDBDatabase> | null = null;

function db(): Promise<IDBDatabase> {
  if (!dbp)
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => {
        r.result.createObjectStore('projects');
        r.result.createObjectStore('blobs');
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  return dbp;
}

async function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode);
    const r = fn(t.objectStore(store));
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

export const saveBlob = (id: string, blob: Blob) => tx('blobs', 'readwrite', (s) => s.put(blob, id));
export const loadBlob = (id: string) => tx<Blob | undefined>('blobs', 'readonly', (s) => s.get(id));

export interface SavedProject {
  project: Project;
  savedAt: number;
}
export const saveProjectRecord = (key: string, project: Project) => tx('projects', 'readwrite', (s) => s.put({ project, savedAt: Date.now() } as SavedProject, key));
export const loadProjectRecord = (key: string) => tx<SavedProject | undefined>('projects', 'readonly', (s) => s.get(key));
export const deleteProjectRecord = (key: string) => tx('projects', 'readwrite', (s) => s.delete(key));
export const listProjectKeys = () => tx<IDBValidKey[]>('projects', 'readonly', (s) => s.getAllKeys());
