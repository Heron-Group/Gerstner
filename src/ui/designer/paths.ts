import type { Placement, Programme } from '../../engine';

/** Save a drawn path; a new path is selected (or ticked) straight away, a redrawn one keeps its place. */
export function savePath(p: Programme, name: string, path: number[], original?: string): Programme {
  const customPaths = { ...p.moves.customPaths };
  if (original && original !== name) delete customPaths[original];
  customPaths[name] = path;
  const rename = (x: Placement): Placement => (original && x === `custom:${original}` ? `custom:${name}` : x);
  let pl = p.moves.placement;
  pl = pl.mode === 'fixed' ? { mode: 'fixed', value: rename(pl.value) } : { mode: 'open', options: pl.options.map(rename), default: rename(pl.default) };
  if (!original) {
    const v: Placement = `custom:${name}`;
    pl = pl.mode === 'fixed' ? { mode: 'fixed', value: v } : { ...pl, options: [...pl.options, v] };
  }
  return { ...p, moves: { ...p.moves, customPaths, placement: pl } };
}

export function deletePath(p: Programme, name: string): Programme {
  const customPaths = { ...p.moves.customPaths };
  delete customPaths[name];
  const v: Placement = `custom:${name}`;
  let pl = p.moves.placement;
  if (pl.mode === 'fixed' && pl.value === v) pl = { mode: 'fixed', value: 'rows' };
  if (pl.mode === 'open') {
    const options = pl.options.filter((o) => o !== v);
    pl = { mode: 'open', options, default: pl.default === v ? (options[0] ?? 'rows') : pl.default };
  }
  return { ...p, moves: { ...p.moves, customPaths, placement: pl } };
}

export function nextPathName(p: Programme): string {
  const names = Object.keys(p.moves.customPaths);
  let i = names.length + 1;
  while (names.includes(`Path ${i}`)) i++;
  return `Path ${i}`;
}
