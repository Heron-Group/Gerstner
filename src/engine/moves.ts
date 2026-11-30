import type { SeriesMove } from './types';

export function reverse<T>(s: T[]): T[] {
  return [...s].reverse();
}

/** Swap the items at positions a and b (0-based). Out-of-range positions leave the series unchanged. */
export function swap<T>(s: T[], a: number, b: number): T[] {
  const out = [...s];
  if (a < 0 || b < 0 || a >= s.length || b >= s.length) return out;
  [out[a], out[b]] = [out[b], out[a]];
  return out;
}

/** Cyclic shift: s.slice(n).concat(s.slice(0, n)). */
export function shift<T>(s: T[], n: number): T[] {
  if (s.length === 0) return [];
  const k = ((n % s.length) + s.length) % s.length;
  return s.slice(k).concat(s.slice(0, k));
}

/**
 * Zigzag from a centre (Gerstner a8): rotate so `centre` comes first, then lay
 * the items out alternately left and right of it.
 * [1..7] with centre 1 → 6,4,2,1,3,5,7.
 * `centre` is the value (step) the zigzag grows from; if absent, the first item is used.
 */
export function zigzag<T>(s: T[], centre: T): T[] {
  if (s.length === 0) return [];
  const at = Math.max(0, s.indexOf(centre));
  const r = shift(s, at);
  const left: T[] = [];
  const right: T[] = [];
  for (let i = 1; i < r.length; i++) (i % 2 === 1 ? left : right).push(r[i]);
  return [...left.reverse(), r[0], ...right];
}

/** Interleave (Gerstner a9): first, last, second, second-last… */
export function interleave<T>(s: T[]): T[] {
  const out: T[] = [];
  let i = 0;
  let j = s.length - 1;
  while (i <= j) {
    out.push(s[i++]);
    if (i <= j) out.push(s[j--]);
  }
  return out;
}

export function applySeriesMove(s: number[], move: SeriesMove): number[] {
  switch (move.type) {
    case 'reverse':
      return reverse(s);
    case 'swap': {
      const [a, b] = Array.isArray(move.param) ? move.param : [0, 0];
      return swap(s, a, b);
    }
    case 'shift':
      return shift(s, typeof move.param === 'number' ? move.param : 0);
    case 'zigzag':
      return zigzag(s, typeof move.param === 'number' ? move.param : s[0]);
    case 'interleave':
      return interleave(s);
  }
}

/** Apply a chain of series moves, in order, to a series of step indices. */
export function applySeriesMoves(series: number[], moves: SeriesMove[]): number[] {
  return moves.reduce(applySeriesMove, series);
}
