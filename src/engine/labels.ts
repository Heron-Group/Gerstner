import type { LabelStyle } from './types';

/** A, B, … Z, AA, AB, … */
export function letterFor(i: number): string {
  let s = '';
  let n = i + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/** The label a piece carrying step index `i` shows. */
export function stepLabel(i: number, style: LabelStyle): string {
  if (style === 'number') return String(i + 1);
  if (style === 'letter') return letterFor(i);
  return '';
}
