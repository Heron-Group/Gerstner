import { applyChance } from './chance';
import { combineQuarters } from './combine';
import { applySeriesMoves } from './moves';
import { safePlacementOrder } from './placement';
import { quarterSize, stepsFor } from './series';
import type { Outcome, Programme, Recipe } from './types';

/** The series after the recipe's moves: series position k carries step result[k]. */
export function orderedSeries(programme: Programme, recipe: Recipe): number[] {
  const steps = stepsFor(programme.field.size);
  return applySeriesMoves(
    Array.from({ length: steps }, (_, i) => i),
    recipe.seriesMoves,
  );
}

/** One quarter (m×m, row-major) before the quarters are combined. */
export function renderQuarter(programme: Programme, recipe: Recipe): number[] {
  const m = quarterSize(programme.field.size);
  const series = orderedSeries(programme, recipe);
  const order = safePlacementOrder(recipe.placement, m, programme.moves.customPaths);
  const q = new Array<number>(m * m);
  order.forEach((cell, k) => (q[cell] = series[k]));
  return q;
}

/**
 * Run the whole pipeline. Deterministic: the same programme and recipe always
 * give the same outcome. Never throws — an unusable placement falls back to rows,
 * so the canvas always has something valid to show.
 */
export function render(programme: Programme, recipe: Recipe): Outcome {
  const m = quarterSize(programme.field.size);
  const full = combineQuarters(renderQuarter(programme, recipe), m, recipe.combine);
  return applyChance(full, recipe.chance.amount, recipe.chance.seed);
}

/** Shift every piece's colour along the series by `amount` steps (for group views). */
export function shiftColours(outcome: Outcome, amount: number, steps: number): Outcome {
  return outcome.map((v) => (((v + amount) % steps) + steps) % steps);
}
