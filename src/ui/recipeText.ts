import { combineLabel, moveChipLabel, placementLabel, type Programme, type Recipe } from '../engine';

/** A compact recipe caption, e.g. "zigzag 1 · shift 8 · spiral · rotate · 25%". */
export function shortRecipe(recipe: Recipe): string {
  const parts = recipe.seriesMoves.map((m) => moveChipLabel(m).toLowerCase());
  parts.push(placementLabel(recipe.placement).toLowerCase(), combineLabel(recipe.combine).toLowerCase());
  if (recipe.chance.amount > 0) parts.push(`${recipe.chance.amount}%`);
  return parts.join(' · ');
}

/** "Carro 64 · 8×8 · 64 pieces" */
export function artboardName(p: Programme): string {
  const n = p.field.size;
  return `${p.name || 'Untitled'} · ${n}×${n} · ${n * n} pieces`;
}
