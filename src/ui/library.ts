import { create } from 'zustand';
import type { Programme } from '../engine';
import { loadLibrary, saveLibrary, type LibraryEntry } from './persist';

const newId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `e-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`);

interface LibraryState {
  entries: LibraryEntry[];
  /** Save a locked snapshot for innovators. Returns its version number. */
  publish: (p: Programme) => number;
  saveDraft: (p: Programme) => void;
  duplicate: (id: string) => void;
  remove: (id: string) => void;
}

export const useLibrary = create<LibraryState>((set, get) => {
  const commit = (entries: LibraryEntry[]) => {
    saveLibrary(entries);
    set({ entries });
  };
  return {
    entries: loadLibrary(),
    publish: (p) => {
      const version = nextVersion(get().entries, p.id);
      const snapshot = structuredClone(p);
      commit([{ id: newId(), kind: 'published', programmeId: p.id, name: p.name, version, savedAt: new Date().toISOString(), programme: snapshot }, ...get().entries]);
      return version;
    },
    saveDraft: (p) => {
      commit([{ id: newId(), kind: 'draft', programmeId: p.id, name: p.name, version: null, savedAt: new Date().toISOString(), programme: structuredClone(p) }, ...get().entries]);
    },
    duplicate: (id) => {
      const e = get().entries.find((x) => x.id === id);
      if (!e) return;
      const programme: Programme = { ...structuredClone(e.programme), id: newId(), name: `${e.name} copy`, createdAt: new Date().toISOString() };
      commit([{ id: newId(), kind: 'draft', programmeId: programme.id, name: programme.name, version: null, savedAt: new Date().toISOString(), programme }, ...get().entries]);
    },
    remove: (id) => commit(get().entries.filter((e) => e.id !== id)),
  };
});

export function nextVersion(entries: LibraryEntry[], programmeId: string): number {
  return entries.filter((e) => e.kind === 'published' && e.programmeId === programmeId).reduce((n, e) => Math.max(n, e.version ?? 0), 0) + 1;
}

export function latestPublished(entries: LibraryEntry[], programmeId: string): LibraryEntry | undefined {
  return entries
    .filter((e) => e.kind === 'published' && e.programmeId === programmeId)
    .sort((a, b) => (b.version ?? 0) - (a.version ?? 0))[0];
}
