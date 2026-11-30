import { mulberry32, randomSeed } from './chance';
import { COMBINES, combineLabel } from './combine';
import { defaultOf, optionsOf } from './conditions';
import { customName, isCustom } from './placement';
import { seriesNoun, stepsFor } from './series';
import type { Combine, Placement, Programme, Recipe, SeriesMove, SeriesMoveType } from './types';

export const SERIES_MOVE_TYPES: SeriesMoveType[] = ['reverse', 'swap', 'shift', 'zigzag', 'interleave'];

/** Every concrete series move (type + parameter) the designer allows. */
export function seriesMoveVariants(programme: Programme): SeriesMove[] {
  const s = programme.moves.series;
  const steps = stepsFor(programme.field.size);
  const out: SeriesMove[] = [];
  if (s.reverse.allowed) out.push({ type: 'reverse' });
  if (s.swap.allowed)
    for (const [a, b] of s.swap.pairs) if (a < steps && b < steps && a !== b) out.push({ type: 'swap', param: [a, b] });
  if (s.shift.allowed)
    for (const n of s.shift.amounts) if (n > 0 && n < steps) out.push({ type: 'shift', param: n });
  if (s.zigzag.allowed) for (const c of s.zigzag.centres) if (c >= 0 && c < steps) out.push({ type: 'zigzag', param: c });
  if (s.interleave.allowed) out.push({ type: 'interleave' });
  return out;
}

export function sameMove(a: SeriesMove, b: SeriesMove): boolean {
  return a.type === b.type && JSON.stringify(a.param ?? null) === JSON.stringify(b.param ?? null);
}

export function defaultRecipe(programme: Programme): Recipe {
  return {
    seriesMoves: [],
    placement: defaultOf(programme.moves.placement),
    combine: defaultOf(programme.moves.combine),
    chance: { amount: defaultOf(programme.moves.chance), seed: 1 },
  };
}

/** Keep only what the programme allows, so a recipe can always be rendered for it. */
export function normaliseRecipe(programme: Programme, recipe: Recipe): Recipe {
  const variants = seriesMoveVariants(programme);
  const seriesMoves = recipe.seriesMoves
    .filter((m) => variants.some((v) => sameMove(v, m)))
    .slice(0, programme.moves.maxChainLength);
  const pick = <T>(value: T, options: T[], fallback: T) => (options.includes(value) ? value : fallback);
  const mv = programme.moves;
  return {
    seriesMoves,
    placement: pick(recipe.placement, optionsOf(mv.placement), defaultOf(mv.placement)),
    combine: pick(recipe.combine, optionsOf(mv.combine), defaultOf(mv.combine)),
    chance: { amount: pick(recipe.chance.amount, optionsOf(mv.chance), defaultOf(mv.chance)), seed: recipe.chance.seed },
  };
}

/** A random recipe the innovator could build. */
export function randomRecipe(programme: Programme, rng: () => number = Math.random): Recipe {
  const variants = seriesMoveVariants(programme);
  const pickOne = <T>(xs: T[]) => xs[Math.floor(rng() * xs.length)];
  const len = variants.length ? Math.floor(rng() * (programme.moves.maxChainLength + 1)) : 0;
  return {
    seriesMoves: Array.from({ length: len }, () => pickOne(variants)),
    placement: pickOne(optionsOf(programme.moves.placement)),
    combine: pickOne(optionsOf(programme.moves.combine)),
    chance: { amount: pickOne(optionsOf(programme.moves.chance)), seed: randomSeed(rng) },
  };
}

export function randomRecipes(programme: Programme, count: number, seed: number): Recipe[] {
  const rng = mulberry32(seed);
  return Array.from({ length: count }, () => randomRecipe(programme, rng));
}

// ---- Recipe codes ---------------------------------------------------------

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(code: string): string {
  const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

/** Compact, copyable code for a recipe (URL-safe base64 of a short JSON form). */
export function encodeRecipe(recipe: Recipe): string {
  const compact = {
    m: recipe.seriesMoves.map((m) => (m.param === undefined ? [m.type] : [m.type, m.param])),
    p: recipe.placement,
    c: recipe.combine,
    x: [recipe.chance.amount, recipe.chance.seed],
  };
  const json = JSON.stringify(compact);
  return toBase64Url(json);
}

/** Parse a recipe code. Returns null if the code isn't a recipe. */
export function decodeRecipe(code: string): Recipe | null {
  try {
    const json = fromBase64Url(code.trim());
    const o = JSON.parse(json);
    if (!o || !Array.isArray(o.m) || typeof o.p !== 'string' || typeof o.c !== 'string' || !Array.isArray(o.x)) return null;
    if (!COMBINES.includes(o.c)) return null;
    const seriesMoves: SeriesMove[] = [];
    for (const item of o.m) {
      if (!Array.isArray(item) || !SERIES_MOVE_TYPES.includes(item[0])) return null;
      seriesMoves.push(item.length > 1 ? { type: item[0], param: item[1] } : { type: item[0] });
    }
    const [amount, seed] = o.x;
    if (typeof amount !== 'number' || typeof seed !== 'number') return null;
    return { seriesMoves, placement: o.p as Placement, combine: o.c as Combine, chance: { amount, seed } };
  } catch {
    return null;
  }
}

// ---- Plain-language descriptions -----------------------------------------

/** Step numbers in the UI are 1-based. */
export function describeMove(m: SeriesMove): string {
  switch (m.type) {
    case 'reverse':
      return 'reverse';
    case 'interleave':
      return 'interleave';
    case 'shift':
      return `shift by ${m.param}`;
    case 'zigzag':
      return `zigzag from ${(m.param as number) + 1}`;
    case 'swap': {
      const [a, b] = m.param as [number, number];
      return `swap ${a + 1} and ${b + 1}`;
    }
  }
}

export function moveChipLabel(m: SeriesMove): string {
  switch (m.type) {
    case 'reverse':
      return 'Reverse';
    case 'interleave':
      return 'Interleave';
    case 'shift':
      return `Shift ${m.param}`;
    case 'zigzag':
      return `Zigzag ${(m.param as number) + 1}`;
    case 'swap': {
      const [a, b] = m.param as [number, number];
      return `Swap ${a + 1}↔${b + 1}`;
    }
  }
}

function placementPhrase(p: Placement): string {
  if (isCustom(p)) return `along “${customName(p)}” in each quarter`;
  return {
    rows: 'row by row into each quarter',
    fold: 'folded into each quarter',
    spiral: 'spiral into each quarter',
    magic: 'magic square in each quarter',
  }[p];
}

function combinePhrase(c: Combine): string {
  return { repeat: 'quarters repeated', mirror: 'quarters mirrored', rotate: 'quarters rotated', negative: 'quarters in negative' }[c];
}

/** e.g. "16 hues → zigzag from 1, then shift by 8 → spiral into each quarter → quarters rotated" */
export function describeRecipe(programme: Programme, recipe: Recipe): string {
  const parts = [seriesNoun(programme)];
  if (recipe.seriesMoves.length) {
    parts.push(recipe.seriesMoves.map(describeMove).join(', then '));
  }
  parts.push(placementPhrase(recipe.placement));
  parts.push(combinePhrase(recipe.combine));
  if (recipe.chance.amount > 0) parts.push(`${recipe.chance.amount}% left to chance`);
  return parts.join(' → ');
}

export { combineLabel };
