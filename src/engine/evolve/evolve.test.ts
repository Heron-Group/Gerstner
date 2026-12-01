import { describe, expect, it } from 'vitest';
import { carro, carro64, defaultRecipe, mulberry32, normaliseRecipe, randomRecipe, render, seriesMoveVariants, TEMPLATES, type Programme } from '../index';
import {
  breed,
  buildGenes,
  choose,
  current,
  defaultGenome,
  genomeToRecipe,
  moveValue,
  newRun,
  recipeToGenome,
  rebreed,
  redo,
  stepIndex,
  undo,
  type Genome,
  type Step,
} from './index';

const outcome = (p: Programme, g: Genome, seed = 1) => render(p, genomeToRecipe(p, g, seed)).join(',');

describe('template', () => {
  it('lists only Carro, with Blank’s settings', () => {
    expect(TEMPLATES.map((t) => t.id)).toEqual(['carro']);
    const p = carro();
    expect(p.name).toBe('Carro');
    expect(p.field.size).toBe(8);
    expect(seriesMoveVariants(p)).toEqual([{ type: 'reverse' }]);
  });
});

describe('genes', () => {
  it('Carro gives exactly move1 and move2, each none / reverse', () => {
    const genes = buildGenes(carro());
    expect(genes.map((g) => g.id)).toEqual(['move1', 'move2']);
    for (const g of genes) {
      expect(g.options).toEqual(['none', 'reverse']);
      expect(g.type).toBe('enum');
      expect(g.ordered).toBe(true);
    }
  });

  it('carro64 gives move1–4, placement, combine and chance, moves in toolbox order', () => {
    const p = carro64();
    const genes = buildGenes(p);
    expect(genes.map((g) => g.id)).toEqual(['move1', 'move2', 'move3', 'move4', 'placement', 'combine', 'chance']);
    expect(genes[0].options).toEqual(['none', ...seriesMoveVariants(p).map(moveValue)]);
    expect(genes[0].options).toEqual(['none', 'reverse', 'swap:0-15', 'swap:7-8', 'swap:3-12', 'shift:1', 'shift:2', 'shift:4', 'shift:8', 'zigzag:0', 'zigzag:8', 'interleave']);
    expect(genes[0].names?.['shift:2']).toBe('Shift by 2');
    expect(genes[0].names?.['zigzag:0']).toBe('Zigzag from 1');
    expect(genes[0].names?.['swap:7-8']).toBe('Swap 8 and 9');
    expect(genes[4].options).toEqual(['rows', 'fold', 'spiral', 'magic']);
    expect(genes[6].options).toEqual(['0', '10', '25', '50']);
  });

  it('locked conditions never appear as genes', () => {
    const p = carro64();
    p.moves.placement = { mode: 'fixed', value: 'spiral' };
    p.moves.chance = { mode: 'fixed', value: 0 };
    p.moves.series = { ...p.moves.series, reverse: { allowed: false }, swap: { allowed: false, pairs: [] }, shift: { allowed: false, amounts: [] }, zigzag: { allowed: false, centres: [] }, interleave: { allowed: false } };
    expect(buildGenes(p).map((g) => g.id)).toEqual(['combine']);
    // Open with a single option is not a real choice either.
    p.moves.combine = { mode: 'open', options: ['mirror'], default: 'mirror' };
    expect(buildGenes(p)).toEqual([]);
    // Group step is never a gene.
    expect(buildGenes(carro64()).some((g) => g.id === 'groupStep')).toBe(false);
  });

  it('round trip: genomeToRecipe(recipeToGenome(r)) is the normalised recipe', () => {
    const p = carro64();
    const rng = mulberry32(5);
    for (let i = 0; i < 500; i++) {
      const r = randomRecipe(p, rng);
      expect(genomeToRecipe(p, recipeToGenome(p, r), r.chance.seed)).toEqual(normaliseRecipe(p, r));
    }
  });

  it('cuts recipes to K moves and maps disallowed moves to none', () => {
    const p = carro();
    const g = recipeToGenome(p, { ...defaultRecipe(p), seriesMoves: [{ type: 'shift', param: 2 }, { type: 'reverse' }, { type: 'reverse' }] });
    expect(g).toEqual({ move1: 'none', move2: 'reverse' });
    expect(genomeToRecipe(p, g, 1).seriesMoves).toEqual([{ type: 'reverse' }]);
  });
});

describe('breeding', () => {
  const programmes = [carro64(), (() => { const p = carro64(); p.field.size = 6; p.moves.placement = { mode: 'open', options: ['rows', 'fold', 'spiral'], default: 'spiral' }; return p; })()];

  it('stepping along an ordered gene moves inwards at the ends and clamps short genes', () => {
    expect(stepIndex(0, 5, -1, 1)).toBe(1);
    expect(stepIndex(4, 5, 1, 2)).toBe(2);
    expect(stepIndex(0, 2, 1, 3)).toBe(1);
    expect(stepIndex(1, 2, -1, 3)).toBe(0);
    expect(stepIndex(2, 5, 1, 2)).toBe(4);
  });

  it('every child differs from its parent in exactly one gene, by at most step places', () => {
    const rng = mulberry32(9);
    for (const p of programmes) {
      const genes = buildGenes(p);
      for (const step of [1, 2, 3] as Step[]) {
        for (let t = 0; t < 20; t++) {
          const parent = recipeToGenome(p, randomRecipe(p, rng));
          for (const c of breed(p, parent, step, t + 1)) {
            const changed = genes.filter((g) => c.genome[g.id] !== parent[g.id]);
            expect(changed.map((g) => g.id)).toEqual([c.gene]);
            const g = changed[0];
            const d = Math.abs(g.options.indexOf(String(c.genome[g.id])) - g.options.indexOf(String(parent[g.id])));
            expect(d).toBeGreaterThan(0);
            expect(d).toBeLessThanOrEqual(step);
            expect(c.from).toBe(parent[g.id]);
            expect(c.to).toBe(c.genome[g.id]);
          }
        }
      }
    }
  });

  it('no child looks like the parent or another child', () => {
    const p = carro64();
    const rng = mulberry32(3);
    for (let t = 0; t < 30; t++) {
      const parent = recipeToGenome(p, randomRecipe(p, rng));
      const kids = breed(p, parent, 1, t);
      expect(kids.length).toBeGreaterThan(0);
      expect(kids.length).toBeLessThanOrEqual(8);
      const keys = [outcome(p, parent), ...kids.map((k) => outcome(p, k.genome))];
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it('a parent mid-way along its genes fills all eight cells', () => {
    const p = carro64();
    const parent = { ...defaultGenome(p), move1: 'shift:2', placement: 'fold', combine: 'mirror', chance: '10' };
    expect(breed(p, parent, 1, 1)).toHaveLength(8);
  });

  it('from the default parent each gene has one neighbour, so fewer than eight can be distinct', () => {
    // Every gene starts at an end of its options: ±1 can only move inwards, and empty move slots all give the same first move.
    const p = carro64();
    expect(breed(p, defaultGenome(p), 1, 1).length).toBeLessThanOrEqual(6);
  });

  it('is deterministic', () => {
    const p = carro64();
    const parent = defaultGenome(p);
    expect(breed(p, parent, 2, 42)).toEqual(breed(p, parent, 2, 42));
    expect(breed(p, parent, 2, 42)).not.toEqual(breed(p, parent, 2, 43));
  });

  it('Carro from the default parent has exactly one distinct child', () => {
    const p = carro();
    for (const seed of [1, 2, 3, 99]) {
      const kids = breed(p, defaultGenome(p), 1, seed);
      expect(kids.length).toBe(1);
      expect(kids[0].to).toBe('reverse');
    }
  });

  it('a programme with nothing open breeds nothing', () => {
    const p = carro();
    p.moves.series.reverse.allowed = false;
    expect(buildGenes(p)).toEqual([]);
    expect(breed(p, {}, 1, 1)).toEqual([]);
  });
});

describe('run', () => {
  it('choosing, undo and redo restore exactly what was on screen', () => {
    const p = carro64();
    let run = newRun(p, { start: 'default', chanceSeed: 1, step: 1, seed: 7 });
    const g0 = current(run);
    run = choose(p, run, 2);
    expect(current(run).parent).toEqual(g0.children[2].genome);
    expect(current(run).change).toEqual({ gene: g0.children[2].gene, from: g0.children[2].from, to: g0.children[2].to });
    const g1 = current(run);
    run = undo(run);
    expect(current(run)).toEqual(g0);
    run = redo(run);
    expect(current(run)).toEqual(g1);
    expect(run.decisions).toHaveLength(1);
    // A new choice after undo discards the redo entries.
    run = choose(p, undo(run), 0);
    expect(run.generations).toHaveLength(2);
    expect(run.decisions).toHaveLength(2);
  });

  it('re-breeding keeps the parent and changes the children', () => {
    const p = carro64();
    const run = newRun(p, { start: 'default', chanceSeed: 1, step: 1, seed: 7 });
    const next = rebreed(p, run);
    expect(current(next).parent).toEqual(current(run).parent);
    expect(current(next).children).not.toEqual(current(run).children);
    expect(next.decisions[0].chosen).toBeNull();
  });
});
