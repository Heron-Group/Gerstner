import {
  BUILT_IN_PLACEMENTS,
  builtInPlacementsFor,
  COMBINES,
  spaceSize,
  stepsFor,
  type Placement,
  type Programme,
} from '../engine';

/** Exact up to a million, then 10^x with one decimal, as in the IEC Lab's status bar. */
export function formatBig(n: number): string {
  if (n < 1e6) return Math.round(n).toLocaleString('en-GB');
  return `10^${Math.log10(n).toFixed(1)}`;
}

/** The same programme with every move, parameter and option open: the most the system allows. */
export function fullyOpen(p: Programme): Programme {
  const steps = stepsFor(p.field.size);
  const m = p.field.size / 2;
  const range = (n: number) => Array.from({ length: n }, (_, i) => i);
  const pairs: [number, number][] = [];
  for (let a = 0; a < steps; a++) for (let b = a + 1; b < steps; b++) pairs.push([a, b]);
  const placements: Placement[] = [...builtInPlacementsFor(m), ...Object.keys(p.moves.customPaths).map((n) => `custom:${n}` as Placement)];
  return {
    ...p,
    moves: {
      ...p.moves,
      series: {
        reverse: { allowed: true },
        swap: { allowed: true, pairs },
        shift: { allowed: true, amounts: range(steps).slice(1) },
        zigzag: { allowed: true, centres: range(steps) },
        interleave: { allowed: true },
      },
      maxChainLength: 8,
      placement: { mode: 'open', options: placements.length ? placements : [...BUILT_IN_PLACEMENTS], default: 'rows' },
      combine: { mode: 'open', options: [...COMBINES], default: 'repeat' },
      chance: { mode: 'open', options: [0, 10, 25, 50, 100], default: 0 },
    },
  };
}

export interface Tightness {
  /** 0..1, on a log scale: how much of the fully open recipe space this toolbox reaches. */
  openness: number;
  label: 'tight' | 'moderate' | 'loose' | 'very loose';
  fullLog10: number;
  log10: number;
}

export function tightness(p: Programme): Tightness {
  const reach = spaceSize(p).recipesAvailable;
  const full = spaceSize(fullyOpen(p)).recipesAvailable;
  const log10 = Math.log10(Math.max(1, reach));
  const fullLog10 = Math.log10(Math.max(1, full));
  const openness = fullLog10 > 0 ? Math.min(1, log10 / fullLog10) : 0;
  const pct = openness * 100;
  const label = pct < 5 ? 'tight' : pct < 35 ? 'moderate' : pct < 70 ? 'loose' : 'very loose';
  return { openness, label, fullLog10, log10 };
}
