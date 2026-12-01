import { combineLabel, COMBINES } from '../combine';
import { defaultOf, isChoice, optionsOf } from '../conditions';
import { builtInPlacementsFor, customName, isCustom, placementLabel } from '../placement';
import { describeMove, normaliseRecipe, seriesMoveVariants } from '../recipe';
import type { Placement, Programme, Recipe, SeriesMove } from '../types';
import type { EnumGene, GeneSchema, Genome } from './genome';

/**
 * Genes are the innovator's choices only: the conditions the designer left open.
 * Locked conditions are never genes. Every gene is an ordered enum.
 *
 *   move1 … moveK   none, then every allowed move variant in toolbox order
 *   placement       when placement is Set: allowed placements, in Designer order
 *   combine         when combine is Set: allowed options, in order
 *   chance          when chance is Set: allowed values, ascending
 */

export const NONE = 'none';

/** 'reverse', 'swap:7-8', 'shift:2', 'zigzag:0', 'interleave' (0-based, as stored). */
export function moveValue(m: SeriesMove): string {
  if (m.type === 'swap') {
    const [a, b] = m.param as [number, number];
    return `swap:${a}-${b}`;
  }
  if (m.type === 'shift' || m.type === 'zigzag') return `${m.type}:${m.param}`;
  return m.type;
}

export function parseMoveValue(v: string): SeriesMove | null {
  if (v === NONE) return null;
  const [type, arg] = v.split(':');
  if (type === 'reverse' || type === 'interleave') return { type };
  if (type === 'shift' || type === 'zigzag') return { type, param: Number(arg) };
  if (type === 'swap') {
    const [a, b] = arg.split('-').map(Number);
    return { type, param: [a, b] };
  }
  return null;
}

/** "Shift by 2", "Zigzag from 1", "Swap 8 and 9": the Innovator's wording, capitalised. */
function moveName(m: SeriesMove): string {
  const s = describeMove(m);
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function placementName(p: Placement): string {
  return isCustom(p) ? customName(p) : placementLabel(p);
}

/** Allowed placements in the order the Designer lists them: built-ins, then custom paths. */
function placementOrder(p: Programme): Placement[] {
  const m = p.field.size / 2;
  const allowed = optionsOf(p.moves.placement);
  const listed: Placement[] = [...builtInPlacementsFor(m), 'magic', ...Object.keys(p.moves.customPaths).map((n) => `custom:${n}` as Placement)];
  const ordered = [...new Set(listed)].filter((x) => allowed.includes(x));
  return [...ordered, ...allowed.filter((x) => !ordered.includes(x))];
}

/** The gene list for a programme. */
export function buildGenes(p: Programme): EnumGene[] {
  const genes: EnumGene[] = [];
  const variants = seriesMoveVariants(p);
  const k = p.moves.maxChainLength;
  if (variants.length > 0 && k >= 1) {
    const options = [NONE, ...variants.map(moveValue)];
    const names: Record<string, string> = { [NONE]: 'None' };
    variants.forEach((v) => (names[moveValue(v)] = moveName(v)));
    for (let i = 1; i <= k; i++) {
      genes.push({ id: `move${i}`, label: `Move ${i}`, type: 'enum', ordered: true, options, default: NONE, names, description: `Series move ${i} of the recipe` });
    }
  }
  const mv = p.moves;
  if (isChoice(mv.placement)) {
    const options = placementOrder(p);
    genes.push({
      id: 'placement',
      label: 'Placement',
      type: 'enum',
      ordered: true,
      options,
      default: defaultOf(mv.placement),
      names: Object.fromEntries(options.map((o) => [o, placementName(o)])),
    });
  }
  if (isChoice(mv.combine)) {
    const allowed = optionsOf(mv.combine);
    const options = COMBINES.filter((c) => allowed.includes(c));
    genes.push({ id: 'combine', label: 'Combine', type: 'enum', ordered: true, options, default: defaultOf(mv.combine), names: Object.fromEntries(options.map((o) => [o, combineLabel(o)])) });
  }
  if (isChoice(mv.chance)) {
    const options = [...new Set(optionsOf(mv.chance))].sort((a, b) => a - b).map(String);
    genes.push({ id: 'chance', label: 'Chance', type: 'enum', ordered: true, options, default: String(defaultOf(mv.chance)), names: Object.fromEntries(options.map((o) => [o, `${o}%`])) });
  }
  return genes;
}

export function schemaOf(p: Programme): GeneSchema {
  return { id: `programme:${p.id}`, name: p.name, genes: buildGenes(p), phenotype: 'carro' };
}

/** Recipe → genome. Moves past K are cut; moves the programme doesn't allow become none. */
export function recipeToGenome(p: Programme, recipe: Recipe): Genome {
  const genome: Genome = {};
  const genes = buildGenes(p);
  const moves = recipe.seriesMoves.slice(0, p.moves.maxChainLength);
  for (const g of genes) {
    if (g.id.startsWith('move')) {
      const m = moves[Number(g.id.slice(4)) - 1];
      const v = m ? moveValue(m) : NONE;
      genome[g.id] = g.options.includes(v) ? v : NONE;
    } else {
      const v = g.id === 'placement' ? recipe.placement : g.id === 'combine' ? recipe.combine : String(recipe.chance.amount);
      genome[g.id] = g.options.includes(v) ? v : g.default;
    }
  }
  return genome;
}

/** Genome → recipe. Move slots are read in order, skipping none; locked conditions take their fixed values. */
export function genomeToRecipe(p: Programme, genome: Genome, seed: number): Recipe {
  const genes = buildGenes(p);
  const seriesMoves: SeriesMove[] = [];
  for (const g of genes) {
    if (!g.id.startsWith('move')) continue;
    const m = parseMoveValue(String(genome[g.id] ?? NONE));
    if (m) seriesMoves.push(m);
  }
  const has = (id: string) => genes.some((g) => g.id === id) && genome[id] !== undefined;
  const recipe: Recipe = {
    seriesMoves,
    placement: has('placement') ? (String(genome.placement) as Placement) : defaultOf(p.moves.placement),
    combine: has('combine') ? (String(genome.combine) as Recipe['combine']) : defaultOf(p.moves.combine),
    chance: { amount: has('chance') ? Number(genome.chance) : defaultOf(p.moves.chance), seed },
  };
  return normaliseRecipe(p, recipe);
}

/** The genome every run starts from when it starts from the default recipe. */
export function defaultGenome(p: Programme): Genome {
  return Object.fromEntries(buildGenes(p).map((g) => [g.id, g.default]));
}
