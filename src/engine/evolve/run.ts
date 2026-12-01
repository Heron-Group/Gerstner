import { defaultRecipe } from '../recipe';
import type { Programme, Recipe } from '../types';
import { recipeToGenome } from './genes';
import type { Genome } from './genome';
import { breed, type Child, type Step } from './watchmaker';

/**
 * A Blind Watchmaker run: a list of generations and a position in it.
 * Each generation stores its parent, seed, step and children, so going back
 * restores exactly what was on screen.
 */

export type StartFrom = 'innovator' | 'default';

export interface GeneChange {
  gene: string;
  from: string;
  to: string;
}

export interface Generation {
  /** 0-based generation number. */
  n: number;
  parentId: string;
  parent: Genome;
  seed: number;
  step: Step;
  children: Child[];
  /** The change that made this parent from the previous one (null for the start, or a re-breed). */
  change: GeneChange | null;
}

/** One decision, kept for later research logging. */
export interface Decision {
  generation: number;
  parentId: string;
  /** The chosen child's change, or null when the parent was re-bred. */
  chosen: GeneChange | null;
  at: string;
}

export interface EvolveRun {
  /** Identifies the programme version the run belongs to; a different key means a stale run. */
  programmeKey: string;
  start: StartFrom;
  chanceSeed: number;
  /** Step for the next generation. */
  step: Step;
  generations: Generation[];
  /** Index of the generation on screen. Later entries are kept for redo until a new choice. */
  position: number;
  decisions: Decision[];
  nextId: number;
}

/** A stable key for a programme version: any change to it starts a new run. */
export function programmeKey(p: Programme): string {
  const s = JSON.stringify(p);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return `${p.id}:${(h >>> 0).toString(36)}`;
}

/** The next breeding seed, derived from the previous one. */
export function nextSeed(seed: number, salt: number): number {
  let x = (seed ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

export function newRun(p: Programme, opts: { start: StartFrom; startRecipe?: Recipe; chanceSeed: number; step: Step; seed: number }): EvolveRun {
  const recipe = opts.start === 'innovator' && opts.startRecipe ? opts.startRecipe : defaultRecipe(p);
  const parent = recipeToGenome(p, recipe);
  return {
    programmeKey: programmeKey(p),
    start: opts.start,
    chanceSeed: opts.chanceSeed,
    step: opts.step,
    generations: [{ n: 0, parentId: 'g0', parent, seed: opts.seed, step: opts.step, children: breed(p, parent, opts.step, opts.seed, opts.chanceSeed), change: null }],
    position: 0,
    decisions: [],
    nextId: 1,
  };
}

export function current(run: EvolveRun): Generation {
  return run.generations[run.position];
}

/** Push a new generation after the current one, discarding any redo entries. */
function advance(p: Programme, run: EvolveRun, parent: Genome, change: GeneChange | null, salt: number): EvolveRun {
  const cur = current(run);
  const seed = nextSeed(cur.seed, salt);
  const id = `g${run.nextId}`;
  const gen: Generation = { n: cur.n + 1, parentId: id, parent, seed, step: run.step, children: breed(p, parent, run.step, seed, run.chanceSeed), change };
  return {
    ...run,
    generations: [...run.generations.slice(0, run.position + 1), gen],
    position: run.position + 1,
    decisions: [...run.decisions, { generation: cur.n, parentId: cur.parentId, chosen: change, at: new Date().toISOString() }],
    nextId: run.nextId + 1,
  };
}

/** The chosen child becomes the new parent. */
export function choose(p: Programme, run: EvolveRun, childIndex: number): EvolveRun {
  const child = current(run).children[childIndex];
  if (!child) return run;
  return advance(p, run, child.genome, { gene: child.gene, from: child.from, to: child.to }, childIndex);
}

/** Same parent, new seed: different children. */
export function rebreed(p: Programme, run: EvolveRun): EvolveRun {
  return advance(p, run, current(run).parent, null, 97 + run.nextId);
}

export function canUndo(run: EvolveRun): boolean {
  return run.position > 0;
}

export function canRedo(run: EvolveRun): boolean {
  return run.position < run.generations.length - 1;
}

export function undo(run: EvolveRun): EvolveRun {
  return canUndo(run) ? { ...run, position: run.position - 1 } : run;
}

export function redo(run: EvolveRun): EvolveRun {
  return canRedo(run) ? { ...run, position: run.position + 1 } : run;
}

/** Return to an earlier generation; later generations are discarded. */
export function goTo(run: EvolveRun, index: number): EvolveRun {
  if (index < 0 || index >= run.generations.length) return run;
  return { ...run, generations: run.generations.slice(0, index + 1), position: index };
}

export function setStep(run: EvolveRun, step: Step): EvolveRun {
  return { ...run, step };
}
