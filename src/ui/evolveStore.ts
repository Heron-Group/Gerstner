import { create } from 'zustand';
import type { Programme, Recipe } from '../engine';
import { randomSeed } from '../engine';
import {
  choose,
  goTo,
  newRun,
  programmeKey,
  rebreed,
  redo,
  setStep,
  undo,
  type EvolveRun,
  type StartFrom,
  type Step,
} from '../engine/evolve';

/**
 * The Evolve run, autosaved under its own key next to the programme state
 * (the programme's own save format is unchanged).
 */

const KEY = 'programme-designer:evolve:v1';

interface Saved {
  run: EvolveRun | null;
  start: StartFrom;
  /** Whether Evolve was the open view, so a reload returns to it. */
  open: boolean;
}

function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (raw && typeof raw === 'object') {
      const run = raw.run && Array.isArray(raw.run.generations) && raw.run.generations.length ? (raw.run as EvolveRun) : null;
      return { run, start: raw.start === 'default' ? 'default' : 'innovator', open: raw.open === true };
    }
  } catch {
    // Unreadable: start fresh.
  }
  return { run: null, start: 'innovator', open: false };
}

function persist(s: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Storage full or blocked: the run lives for this session only.
  }
}

interface EvolveState extends Saved {
  /** Set when the run was restarted because the programme changed. */
  restartedAt: number | null;
  setOpen: (open: boolean) => void;
  setStart: (start: StartFrom) => void;
  /** Start a new run, from the chosen start, with a new chance seed. */
  startNew: (p: Programme, innovatorRecipe: Recipe, start?: StartFrom) => void;
  /** Make sure the run matches this programme; a stale run restarts from the default recipe. Returns true if it restarted. */
  sync: (p: Programme, innovatorRecipe: Recipe) => boolean;
  choose: (p: Programme, childIndex: number) => void;
  rebreed: (p: Programme) => void;
  undo: () => void;
  redo: () => void;
  goTo: (index: number) => void;
  setStep: (step: Step) => void;
}

const initial = load();

export const useEvolve = create<EvolveState>((set, get) => {
  const commit = (patch: Partial<Saved> & { restartedAt?: number | null }) => {
    set(patch);
    const { run, start, open } = get();
    persist({ run, start, open });
  };
  const withRun = (fn: (r: EvolveRun) => EvolveRun) => {
    const run = get().run;
    if (run) commit({ run: fn(run) });
  };
  return {
    ...initial,
    restartedAt: null,
    setOpen: (open) => commit({ open }),
    setStart: (start) => commit({ start }),
    startNew: (p, innovatorRecipe, start = get().start) => {
      const step = get().run?.step ?? 1;
      const startRecipe = start === 'innovator' ? innovatorRecipe : undefined;
      // A new run gets a new chance seed (the very first run keeps the starting recipe's).
      const chanceSeed = get().run ? randomSeed() : (startRecipe?.chance.seed ?? 1);
      commit({ start, run: newRun(p, { start, startRecipe, chanceSeed, step, seed: randomSeed() }) });
    },
    sync: (p, innovatorRecipe) => {
      const run = get().run;
      if (!run) {
        get().startNew(p, innovatorRecipe);
        return false;
      }
      if (run.programmeKey === programmeKey(p)) return false;
      commit({ run: newRun(p, { start: 'default', chanceSeed: run.chanceSeed, step: run.step, seed: randomSeed() }), restartedAt: Date.now() });
      return true;
    },
    choose: (p, i) => withRun((r) => choose(p, r, i)),
    rebreed: (p) => withRun((r) => rebreed(p, r)),
    undo: () => withRun(undo),
    redo: () => withRun(redo),
    goTo: (i) => withRun((r) => goTo(r, i)),
    setStep: (step) => withRun((r) => setStep(r, step)),
  };
});

/** True when the run belongs to an earlier version of this programme. */
export function isStale(run: EvolveRun | null, p: Programme): boolean {
  return !!run && run.programmeKey !== programmeKey(p);
}
