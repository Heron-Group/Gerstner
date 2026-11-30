import { optionsOf } from './conditions';
import { seriesMoveVariants } from './recipe';
import { stepsFor } from './series';
import type { Programme } from './types';

function log10Factorial(n: number): number {
  let s = 0;
  for (let i = 2; i <= n; i++) s += Math.log10(i);
  return s;
}

export interface SpaceSize {
  /** log10 of (N²)! / (4!)^steps — every distinct arrangement of these pieces in the frame. */
  arrangementsLog10: number;
  /** Distinct recipes the innovator's toolbox allows, ignoring chance seeds. */
  recipesAvailable: number;
  seriesVariants: number;
}

export function spaceSize(programme: Programme): SpaceSize {
  const n = programme.field.size;
  const steps = stepsFor(n);
  const arrangementsLog10 = log10Factorial(n * n) - steps * log10Factorial(4);

  const v = seriesMoveVariants(programme).length;
  const max = programme.moves.maxChainLength;
  let chains = 0;
  for (let k = 0; k <= max; k++) chains += v ** k;
  const distinct = <T>(xs: T[]) => new Set(xs).size;
  const recipesAvailable =
    chains *
    distinct(optionsOf(programme.moves.placement)) *
    distinct(optionsOf(programme.moves.combine)) *
    distinct(optionsOf(programme.moves.chance));
  return { arrangementsLog10, recipesAvailable, seriesVariants: v };
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export function superscript(n: number): string {
  return String(n)
    .split('')
    .map((d) => SUPERSCRIPT[Number(d)] ?? d)
    .join('');
}

/** "about 10⁶⁷" */
export function formatPowerOfTen(log10: number): string {
  return `about 10${superscript(Math.round(log10))}`;
}

/** Exact with separators below a billion, then "about 10ⁿ". */
export function formatCount(n: number): string {
  if (n < 1e9) return n.toLocaleString('en-GB');
  return formatPowerOfTen(Math.log10(n));
}
