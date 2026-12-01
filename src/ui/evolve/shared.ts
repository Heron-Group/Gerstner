import { encodeRecipe, render, type Outcome, type Programme, type Recipe } from '../../engine';
import { buildGenes, CHILD_CELLS, current, genomeToRecipe, optionName, PARENT_CELL, type Child, type EnumGene, type EvolveRun, type Genome } from '../../engine/evolve';

export interface Version {
  cell: number;
  /** Child number (1-based, in the order made), or null for the parent. */
  childNo: number | null;
  genome: Genome;
  child: Child | null;
  recipe: Recipe;
  outcome: Outcome;
  code: string;
}

export function geneById(p: Programme, id: string): EnumGene | undefined {
  return buildGenes(p).find((g) => g.id === id);
}

/** The version in a grid cell (0–8), or null for an empty cell. */
export function versionAt(p: Programme, run: EvolveRun, cell: number): Version | null {
  const gen = current(run);
  let genome: Genome;
  let child: Child | null = null;
  let childNo: number | null = null;
  if (cell === PARENT_CELL) genome = gen.parent;
  else {
    const k = CHILD_CELLS.indexOf(cell);
    child = gen.children[k] ?? null;
    if (!child) return null;
    genome = child.genome;
    childNo = k + 1;
  }
  const recipe = genomeToRecipe(p, genome, run.chanceSeed);
  return { cell, childNo, genome, child, recipe, outcome: render(p, recipe), code: encodeRecipe(recipe) };
}

/** "Placement +1 → fold": the gene's label, signed places moved, the new value's name. */
export function changeParts(p: Programme, c: { gene: string; to: string; delta?: number }): { label: string; rest: string } {
  const g = geneById(p, c.gene);
  const to = g ? optionName(g, c.to) : c.to;
  const d = c.delta ?? 0;
  const signed = d === 0 ? '' : ` ${d > 0 ? '+' : '−'}${Math.abs(d)}`;
  return { label: g?.label ?? c.gene, rest: `${signed} → ${to}` };
}

/** "Placement: spiral → fold" */
export function changeText(p: Programme, c: { gene: string; from: string; to: string }): string {
  const g = geneById(p, c.gene);
  const name = (v: string) => (g ? optionName(g, v) : v);
  return `${g?.label ?? c.gene}: ${name(c.from)} → ${name(c.to)}`;
}
