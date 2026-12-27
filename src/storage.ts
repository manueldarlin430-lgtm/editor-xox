import { normalizeProject, type ProjectData } from './types';

const PROJECTS_KEY = 'editor_xox_projects_v1';
const ACTIVE_KEY = 'editor_xox_active_project_v1';
const DB_NAME = 'editor_xox_media_v1';
const STORE_NAME = 'blobs';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveMediaBlob(key: string, blob: Blob): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blob, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (err) {
    console.warn('No se pudo guardar archivo en IndexedDB:', err);
  }
}

export async function getMediaBlob(key: string): Promise<Blob | null> {
  try {
    const db = await openDB();
    const blob = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve((req.result as Blob) || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return blob;
  } catch (err) {
    console.warn('No se pudo leer archivo de IndexedDB:', err);
    return null;
  }
}

export async function deleteMediaBlob(key: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (err) {
    console.warn('No se pudo borrar archivo de IndexedDB:', err);
  }
}

export function loadProjects(): ProjectData[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(normalizeProject) : [];
  } catch {
    return [];
  }
}

export function saveProject(project: ProjectData): ProjectData[] {
  const list = loadProjects();
  const updated: ProjectData = { ...project, updatedAt: Date.now() };
  const idx = list.findIndex((p) => p.id === updated.id);
  if (idx >= 0) {
    list[idx] = updated;
  } else {
    list.unshift(updated);
  }
  const trimmed = list.slice(0, 30);
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(trimmed));
    localStorage.setItem(ACTIVE_KEY, updated.id);
  } catch (err) {
    console.warn('Espacio de localStorage lleno:', err);
  }
  return trimmed;
}

export async function deleteProject(projectId: string): Promise<ProjectData[]> {
  const list = loadProjects();
  const target = list.find((p) => p.id === projectId);
  if (target) {
    const keys = [
      ...target.clips.map((c) => c.mediaKey),
      target.sound.musicMediaKey,
      target.sound.voiceMediaKey,
    ].filter((k): k is string => Boolean(k));
    // Delete blobs not shared by other projects
    const others = list.filter((p) => p.id !== projectId);
    const usedElsewhere = new Set<string>();
    others.forEach((p) => {
      p.clips.forEach((c) => usedElsewhere.add(c.mediaKey));
      if (p.sound.musicMediaKey) usedElsewhere.add(p.sound.musicMediaKey);
      if (p.sound.voiceMediaKey) usedElsewhere.add(p.sound.voiceMediaKey);
    });
    for (const k of keys) {
      if (!usedElsewhere.has(k)) {
        await deleteMediaBlob(k);
      }
    }
  }
  const next = list.filter((p) => p.id !== projectId);
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(next));
    if (localStorage.getItem(ACTIVE_KEY) === projectId) {
      localStorage.removeItem(ACTIVE_KEY);
    }
  } catch {
    // ignore
  }
  return next;
}

export function loadActiveProjectId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_KEY);
  } catch {
    return null;
  }
}

export function setActiveProjectId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_KEY, id);
  } catch {
    // ignore
  }
}
