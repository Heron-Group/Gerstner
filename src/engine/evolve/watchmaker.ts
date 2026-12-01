import { mulberry32 } from '../chance';
import { render } from '../render';
import type { Programme } from '../types';
import { buildGenes, genomeToRecipe } from './genes';
import type { EnumGene, Genome } from './genome';

/**
 * Dawkins' Blind Watchmaker on recipes, after the IEC Lab's blindWatchmaker.ts:
 * a (1+λ) strategy with λ = 8, except that each child changes exactly one gene.
 */

export const LAMBDA = 8;
export const MAX_ATTEMPTS = 200;

export type Step = 1 | 2 | 3;

export interface Child {
  genome: Genome;
  /** The gene that changed. */
  gene: string;
  from: string;
  to: string;
  /** Signed number of places moved along the gene's options. */
  delta: number;
}

/**
 * Move `step` places along an ordered gene. At either end, move inwards instead,
 * as the lab's ordered enums do; if the gene is too short for that, clamp to the far end.
 */
export function stepIndex(i: number, length: number, dir: 1 | -1, step: number): number {
  let j = i + dir * step;
  if (j < 0 || j >= length) j = i - dir * step;
  if (j < 0 || j >= length) j = dir > 0 ? length - 1 : 0;
  if (j === i) j = dir > 0 ? 0 : length - 1;
  return j;
}

const outcomeKey = (p: Programme, g: Genome, chanceSeed: number) => render(p, genomeToRecipe(p, g, chanceSeed)).join(',');

/**
 * Breed up to 8 children of a parent, each with exactly one gene changed by ±step.
 * Children whose outcome matches the parent's or an earlier child's are rejected and
 * redrawn, up to 200 attempts. Deterministic for the same inputs.
 * `chanceSeed` is the run's fixed chance seed, used when comparing outcomes.
 */
export function breed(programme: Programme, parent: Genome, step: Step, seed: number, chanceSeed = 1): Child[] {
  const genes = buildGenes(programme).filter((g) => g.options.length >= 2);
  if (!genes.length) return [];
  const rng = mulberry32(seed);
  const seen = new Set([outcomeKey(programme, parent, chanceSeed)]);
  const children: Child[] = [];
  for (let attempt = 0; attempt < MAX_ATTEMPTS && children.length < LAMBDA; attempt++) {
    const gene: EnumGene = genes[Math.floor(rng() * genes.length)];
    const dir: 1 | -1 = rng() < 0.5 ? -1 : 1;
    const from = String(parent[gene.id] ?? gene.default);
    const i = Math.max(0, gene.options.indexOf(from));
    const j = stepIndex(i, gene.options.length, dir, step);
    const genome = { ...parent, [gene.id]: gene.options[j] };
    const key = outcomeKey(programme, genome, chanceSeed);
    if (seen.has(key)) continue;
    seen.add(key);
    children.push({ genome, gene: gene.id, from, to: gene.options[j], delta: j - i });
  }
  return children;
}

/** Grid cells (row-major 0..8) the children fill, in the order they were made: around the centre. */
export const CHILD_CELLS = [0, 1, 2, 3, 5, 6, 7, 8];
export const PARENT_CELL = 4;
