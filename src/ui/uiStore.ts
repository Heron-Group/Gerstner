import { create } from 'zustand';
import type { PanelId } from '../engine';

export type Theme = 'dark' | 'light';
export type DesignerView = 'frame' | 'variants' | 'group';
export type InnovatorView = 'outcome' | 'group';
export type EvolveView = 'grid' | 'parent';
/** The three views in the toolbar. */
export type View = 'designer' | 'innovator' | 'evolve';
/** Sub-rows of Moves in the Conditions list; each is a section of the Moves inspector. */
export type MoveSection = 'series' | 'placement' | 'combine' | 'chance' | 'group';
/** Where the current programme came from, for "Reset to template". */
export type Source = 'carro' | `lib:${string}`;

export interface PathDrawing {
  name: string;
  path: number[];
  /** Name of the custom path being redrawn, if any. */
  original?: string;
}

const UI_KEY = 'programme-designer:ui';

function loadPrefs(): { theme: Theme; source: Source } {
  try {
    const raw = JSON.parse(localStorage.getItem(UI_KEY) ?? '{}');
    return { theme: raw.theme === 'light' ? 'light' : 'dark', source: typeof raw.source === 'string' && raw.source.startsWith('lib:') ? raw.source : 'carro' };
  } catch {
    return { theme: 'dark', source: 'carro' };
  }
}

function savePrefs(theme: Theme, source: Source) {
  try {
    localStorage.setItem(UI_KEY, JSON.stringify({ theme, source }));
  } catch {
    // Storage blocked: preferences just won't persist.
  }
}

interface UIState {
  theme: Theme;
  role: View;
  source: Source;
  designerLeft: 'conditions' | 'library';
  designerRight: 'design' | 'learn';
  innovatorLeft: 'recipe' | 'history';
  innovatorRight: 'programme' | 'learn';
  evolveLeft: 'run' | 'history';
  evolveRight: 'programme' | 'learn' | 'genes';
  evolveView: EvolveView;
  /** Grid cell (0–8, row-major) of the selected version in Evolve, or null. */
  evolveSelected: number | null;
  selected: PanelId;
  moveSection: MoveSection | null;
  designerView: DesignerView;
  innovatorView: InnovatorView;
  overlays: { numbers: boolean; quarters: boolean; changes: boolean };
  variantSeed: number;
  /** A variant loaded into the Frame view (index into the current 12), or null for the starting outcome. */
  frameVariant: number | null;
  drawing: PathDrawing | null;
  shortcutsOpen: boolean;
  /** Innovator's chosen group step (when the designer left it open). */
  groupStep: number | null;
  notice: { text: string; at: number } | null;
  savedAt: number | null;

  toggleTheme: () => void;
  setRole: (r: View) => void;
  setSource: (s: Source) => void;
  set: (patch: Partial<Pick<UIState, 'designerLeft' | 'designerRight' | 'innovatorLeft' | 'innovatorRight' | 'evolveLeft' | 'evolveRight' | 'evolveView' | 'evolveSelected' | 'designerView' | 'innovatorView' | 'frameVariant' | 'drawing' | 'shortcutsOpen' | 'groupStep' | 'savedAt'>>) => void;
  select: (panel: PanelId, section?: MoveSection | null) => void;
  toggleOverlay: (k: 'numbers' | 'quarters' | 'changes') => void;
  shuffle: () => void;
  notify: (text: string) => void;
}

const prefs = loadPrefs();

export const useUI = create<UIState>((set, get) => ({
  theme: prefs.theme,
  role: 'designer',
  source: prefs.source,
  designerLeft: 'conditions',
  designerRight: 'design',
  innovatorLeft: 'recipe',
  innovatorRight: 'programme',
  evolveLeft: 'run',
  evolveRight: 'programme',
  evolveView: 'grid',
  evolveSelected: null,
  selected: 'series',
  moveSection: null,
  designerView: 'frame',
  innovatorView: 'outcome',
  overlays: { numbers: true, quarters: false, changes: true },
  variantSeed: 1,
  frameVariant: null,
  drawing: null,
  shortcutsOpen: false,
  groupStep: null,
  notice: null,
  savedAt: null,

  toggleTheme: () => {
    const theme = get().theme === 'dark' ? 'light' : 'dark';
    savePrefs(theme, get().source);
    set({ theme });
  },
  setRole: (role) => set({ role }),
  setSource: (source) => {
    savePrefs(get().theme, source);
    set({ source });
  },
  set: (patch) => set(patch),
  select: (selected, moveSection = null) => set({ selected, moveSection, designerRight: 'design' }),
  toggleOverlay: (k) => set((s) => ({ overlays: { ...s.overlays, [k]: !s.overlays[k] } })),
  shuffle: () => set((s) => ({ variantSeed: s.variantSeed + 1, frameVariant: null })),
  notify: (text) => set({ notice: { text, at: Date.now() } }),
}));
