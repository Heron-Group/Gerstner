import type { Placement } from './types';

/** Gerstner b11 / Dürer's magic square. The cell holding value k receives series position k. */
export const MAGIC_4 = [16, 3, 2, 13, 5, 10, 11, 8, 9, 6, 7, 12, 4, 15, 14, 1];

export const BUILT_IN_PLACEMENTS: Placement[] = ['rows', 'fold', 'spiral', 'magic'];

export function isCustom(p: Placement): p is `custom:${string}` {
  return p.startsWith('custom:');
}

export function customName(p: Placement): string {
  return p.slice('custom:'.length);
}

/** Placements available for a quarter of side m (magic only exists for m = 4). */
export function builtInPlacementsFor(m: number): Placement[] {
  return BUILT_IN_PLACEMENTS.filter((p) => p !== 'magic' || m === 4);
}

/** Returns an error message, or null when the path visits every cell of an m×m quarter exactly once. */
export function validateCustomPath(path: number[], m: number): string | null {
  const cells = m * m;
  const seen = new Set<number>();
  for (const c of path) {
    if (!Number.isInteger(c) || c < 0 || c >= cells) return `The path leaves the ${m}×${m} quarter.`;
    if (seen.has(c)) return `The path visits a cell twice.`;
    seen.add(c);
  }
  if (seen.size < cells) {
    const missing = cells - seen.size;
    return `The path misses ${missing} cell${missing === 1 ? '' : 's'}.`;
  }
  return null;
}

function rows(m: number): number[] {
  return Array.from({ length: m * m }, (_, i) => i);
}

/** Boustrophedon: rows, alternating direction — an unbroken hinge path (Gerstner b1). */
function fold(m: number): number[] {
  const out: number[] = [];
  for (let r = 0; r < m; r++) {
    for (let k = 0; k < m; k++) out.push(r * m + (r % 2 === 0 ? k : m - 1 - k));
  }
  return out;
}

/** Clockwise spiral, inward from the top-left. */
function spiral(m: number): number[] {
  const out: number[] = [];
  let top = 0;
  let left = 0;
  let bottom = m - 1;
  let right = m - 1;
  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) out.push(top * m + c);
    top++;
    for (let r = top; r <= bottom; r++) out.push(r * m + right);
    right--;
    if (top <= bottom) {
      for (let c = right; c >= left; c--) out.push(bottom * m + c);
      bottom--;
    }
    if (left <= right) {
      for (let r = bottom; r >= top; r--) out.push(r * m + left);
      left++;
    }
  }
  return out;
}

function magic(m: number): number[] {
  if (m !== 4) throw new Error('The magic square placement needs a 4×4 quarter.');
  return Array.from({ length: 16 }, (_, k) => MAGIC_4.indexOf(k + 1));
}

/**
 * The order in which series positions fill the cells of an m×m quarter:
 * result[k] is the (row-major) cell that receives series position k.
 * Throws for magic when m ≠ 4 and for custom paths that are missing or invalid.
 */
export function placementOrder(
  placement: Placement,
  m: number,
  customPaths: Record<string, number[]> = {},
): number[] {
  switch (placement) {
    case 'rows':
      return rows(m);
    case 'fold':
      return fold(m);
    case 'spiral':
      return spiral(m);
    case 'magic':
      return magic(m);
  }
  const name = customName(placement);
  const path = customPaths[name];
  if (!path) throw new Error(`There is no custom path called “${name}”.`);
  const err = validateCustomPath(path, m);
  if (err) throw new Error(err);
  return [...path];
}

/** placementOrder that never throws: invalid placements fall back to rows. */
export function safePlacementOrder(
  placement: Placement,
  m: number,
  customPaths: Record<string, number[]> = {},
): number[] {
  try {
    return placementOrder(placement, m, customPaths);
  } catch {
    return rows(m);
  }
}

export function placementLabel(p: Placement): string {
  if (isCustom(p)) return customName(p);
  return { rows: 'Rows', fold: 'Fold', spiral: 'Spiral', magic: 'Magic square' }[p];
}
