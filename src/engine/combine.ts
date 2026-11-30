import type { Combine } from './types';

export const COMBINES: Combine[] = ['repeat', 'mirror', 'rotate', 'negative'];

type Transform = (q: number[], m: number) => number[];

const map = (m: number, f: (r: number, c: number) => number) =>
  Array.from({ length: m * m }, (_, i) => f(Math.floor(i / m), i % m));

export const identity: Transform = (q) => [...q];
export const flipH: Transform = (q, m) => map(m, (r, c) => q[r * m + (m - 1 - c)]);
export const flipV: Transform = (q, m) => map(m, (r, c) => q[(m - 1 - r) * m + c]);
export const flipBoth: Transform = (q, m) => map(m, (r, c) => q[(m - 1 - r) * m + (m - 1 - c)]);
export const rot90: Transform = (q, m) => map(m, (r, c) => q[(m - 1 - c) * m + r]);
export const rot180: Transform = flipBoth;
export const rot270: Transform = (q, m) => map(m, (r, c) => q[c * m + (m - 1 - r)]);

/**
 * Build the full (2m)×(2m) grid, row-major, from one m×m quarter.
 * - repeat: the same quarter four times.
 * - mirror: TR flipped horizontally, BL flipped vertically, BR both.
 * - rotate: TL 0°, TR 90° cw, BR 180°, BL 270° (a pinwheel).
 * - negative: as repeat, but TR and BL use steps-1-v.
 */
export function combineQuarters(quarter: number[], m: number, combine: Combine): number[] {
  const steps = m * m;
  const neg = (q: number[]) => q.map((v) => steps - 1 - v);
  let tl: number[], tr: number[], bl: number[], br: number[];
  switch (combine) {
    case 'repeat':
      tl = tr = bl = br = quarter;
      break;
    case 'mirror':
      tl = quarter;
      tr = flipH(quarter, m);
      bl = flipV(quarter, m);
      br = flipBoth(quarter, m);
      break;
    case 'rotate':
      tl = quarter;
      tr = rot90(quarter, m);
      br = rot180(quarter, m);
      bl = rot270(quarter, m);
      break;
    case 'negative':
      tl = br = quarter;
      tr = bl = neg(quarter);
      break;
  }
  const n = 2 * m;
  const out = new Array<number>(n * n);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const q = r < m ? (c < m ? tl : tr) : c < m ? bl : br;
      out[r * n + c] = q[(r % m) * m + (c % m)];
    }
  }
  return out;
}

export function combineLabel(c: Combine): string {
  return { repeat: 'Repeat', mirror: 'Mirror', rotate: 'Rotate', negative: 'Negative' }[c];
}
