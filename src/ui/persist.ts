import { decodeRecipe, encodeRecipe, parseProgramme, serialiseProgramme, type Programme, type Recipe } from '../engine';

const KEY = 'programme-designer:v1';

export type Role = 'designer' | 'innovator';

export interface Saved {
  programme: Programme;
  recipe: Recipe | null;
  role: Role;
}

export function loadSaved(): Saved | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    const programme = parseProgramme(JSON.stringify(data.programme));
    const recipe = typeof data.recipe === 'string' ? decodeRecipe(data.recipe) : null;
    return { programme, recipe, role: data.role === 'innovator' ? 'innovator' : 'designer' };
  } catch {
    return null;
  }
}

export function save(s: Saved): void {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({ programme: s.programme, recipe: s.recipe ? encodeRecipe(s.recipe) : null, role: s.role }),
    );
  } catch {
    // Storage full or blocked: the session still works, it just won't survive a refresh.
  }
}

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'programme';
}

export function downloadProgramme(p: Programme): void {
  const blob = new Blob([serialiseProgramme(p)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slug(p.name)}.programme.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function pickProgrammeFile(): Promise<Programme> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        resolve(parseProgramme(await file.text()));
      } catch (e) {
        reject(e);
      }
    };
    input.click();
  });
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// ---- Library: published versions and saved drafts --------------------------
// Stored under its own key; each entry holds a programme in the same format as above.

const LIBRARY_KEY = 'programme-designer:library:v1';

export interface LibraryEntry {
  id: string;
  kind: 'published' | 'draft';
  /** The id of the programme this is a version of. */
  programmeId: string;
  name: string;
  /** Published versions are numbered per programme, from 1. */
  version: number | null;
  savedAt: string;
  programme: Programme;
}

export function loadLibrary(): LibraryEntry[] {
  try {
    const raw = JSON.parse(localStorage.getItem(LIBRARY_KEY) ?? '[]');
    if (!Array.isArray(raw)) return [];
    const out: LibraryEntry[] = [];
    for (const e of raw) {
      try {
        out.push({ ...e, programme: parseProgramme(JSON.stringify(e.programme)) });
      } catch {
        // Skip entries this version can't read.
      }
    }
    return out;
  } catch {
    return [];
  }
}

export function saveLibrary(entries: LibraryEntry[]): void {
  try {
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(entries));
  } catch {
    // Storage full or blocked.
  }
}
