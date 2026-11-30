import { describe, expect, it } from 'vitest';
import {
  applyChance,
  applySeriesMoves,
  blank,
  buildSeries,
  carro64,
  combineQuarters,
  decodeRecipe,
  deltaEOK,
  describeRecipe,
  encodeRecipe,
  hexToOklch,
  interleave,
  mulberry32,
  oklchToHex,
  parseProgramme,
  placementOrder,
  randomRecipe,
  render,
  rot90,
  serialiseProgramme,
  shift,
  spaceSize,
  stepsFor,
  swap,
  validate,
  validateCustomPath,
  withFieldSize,
  zigzag,
  type FieldSize,
  type Programme,
  type Recipe,
} from './index';

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

function counts(outcome: number[], steps: number): number[] {
  const c = new Array(steps).fill(0);
  for (const v of outcome) c[v]++;
  return c;
}

/** Every outcome contains each step exactly 4 times. */
function expectFourOfEach(p: Programme, outcome: number[]) {
  const steps = stepsFor(p.field.size);
  expect(outcome).toHaveLength(p.field.size ** 2);
  expect(counts(outcome, steps)).toEqual(new Array(steps).fill(4));
}

describe('series moves', () => {
  it('zigzag from centre 1 on 1..7 gives 6,4,2,1,3,5,7 (Gerstner a8)', () => {
    expect(zigzag(range(1, 7), 1)).toEqual([6, 4, 2, 1, 3, 5, 7]);
  });

  it('zigzag rotates the series so the centre comes first', () => {
    expect(zigzag(range(1, 7), 4)).toEqual([2, 7, 5, 4, 6, 1, 3]);
  });

  it('interleave on 1..16 gives 1,16,2,15,3,14… (Gerstner a9)', () => {
    expect(interleave(range(1, 16))).toEqual([1, 16, 2, 15, 3, 14, 4, 13, 5, 12, 6, 11, 7, 10, 8, 9]);
  });

  it('shift is a cyclic shift', () => {
    expect(shift([0, 1, 2, 3, 4], 2)).toEqual([2, 3, 4, 0, 1]);
    expect(shift([0, 1, 2, 3], 4)).toEqual([0, 1, 2, 3]);
  });

  it('swap exchanges two positions', () => {
    expect(swap([0, 1, 2, 3], 0, 3)).toEqual([3, 1, 2, 0]);
  });

  it('chains apply in order', () => {
    const s = range(0, 3);
    expect(applySeriesMoves(s, [{ type: 'reverse' }, { type: 'shift', param: 1 }])).toEqual([2, 1, 0, 3]);
    expect(applySeriesMoves(s, [{ type: 'shift', param: 1 }, { type: 'reverse' }])).toEqual([0, 3, 2, 1]);
  });
});

describe('placement', () => {
  it('spiral on 4×4 is clockwise inward from the top-left', () => {
    expect(placementOrder('spiral', 4)).toEqual([0, 1, 2, 3, 7, 11, 15, 14, 13, 12, 8, 4, 5, 6, 10, 9]);
  });

  it('fold alternates direction row by row', () => {
    expect(placementOrder('fold', 3)).toEqual([0, 1, 2, 5, 4, 3, 6, 7, 8]);
  });

  it('every built-in placement visits each cell once', () => {
    for (const m of [2, 3, 4, 5, 6]) {
      for (const p of ['rows', 'fold', 'spiral'] as const) {
        expect(validateCustomPath(placementOrder(p, m), m)).toBeNull();
      }
    }
  });

  it('magic: every row, column and diagonal averages to the same step', () => {
    const order = placementOrder('magic', 4);
    const q = new Array(16);
    order.forEach((cell, k) => (q[cell] = k));
    const lines = [
      ...[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => r * 4 + c)),
      ...[0, 1, 2, 3].map((c) => [0, 1, 2, 3].map((r) => r * 4 + c)),
      [0, 5, 10, 15],
      [3, 6, 9, 12],
    ];
    for (const line of lines) expect(line.reduce((s, i) => s + q[i], 0)).toBe(30);
  });

  it('magic is only available for 4×4 quarters', () => {
    expect(() => placementOrder('magic', 3)).toThrow();
  });

  it('rejects a custom path that misses a cell', () => {
    const paths = { short: [0, 1, 2] };
    expect(validateCustomPath([0, 1, 2], 2)).toMatch(/misses 1 cell/);
    expect(() => placementOrder('custom:short', 2, paths)).toThrow();
  });

  it('rejects a custom path that repeats a cell', () => {
    expect(validateCustomPath([0, 1, 1, 3], 2)).toMatch(/twice/);
    expect(() => placementOrder('custom:rep', 2, { rep: [0, 1, 1, 3] })).toThrow();
  });

  it('accepts a complete custom path', () => {
    expect(placementOrder('custom:z', 2, { z: [3, 0, 2, 1] })).toEqual([3, 0, 2, 1]);
  });
});

describe('combining quarters', () => {
  const q = [0, 1, 2, 3]; // 2×2

  it('repeat', () => {
    expect(combineQuarters(q, 2, 'repeat')).toEqual([0, 1, 0, 1, 2, 3, 2, 3, 0, 1, 0, 1, 2, 3, 2, 3]);
  });

  it('mirror is symmetric about both axes', () => {
    const g = combineQuarters(q, 2, 'mirror');
    expect(g).toEqual([0, 1, 1, 0, 2, 3, 3, 2, 2, 3, 3, 2, 0, 1, 1, 0]);
  });

  it('rotate makes a pinwheel (4-fold rotational symmetry)', () => {
    const quarter = range(0, 15);
    const g = combineQuarters(quarter, 4, 'rotate');
    expect(rot90(g, 8)).toEqual(g);
  });

  it('negative inverts the top-right and bottom-left quarters', () => {
    expect(combineQuarters(q, 2, 'negative')).toEqual([0, 1, 3, 2, 2, 3, 1, 0, 3, 2, 0, 1, 1, 0, 2, 3]);
  });
});

describe('chance', () => {
  it('is a permutation and is seeded', () => {
    const o = range(0, 63);
    const a = applyChance(o, 50, 42);
    expect([...a].sort((x, y) => x - y)).toEqual(o);
    expect(applyChance(o, 50, 42)).toEqual(a);
    expect(applyChance(o, 50, 43)).not.toEqual(a);
    expect(applyChance(o, 0, 42)).toEqual(o);
  });
});

describe('series', () => {
  it('closed hue series runs evenly around the full circle', () => {
    const s = buildSeries(carro64());
    expect(s).toHaveLength(16);
    const gaps = s.map((c, i) => (((s[(i + 1) % 16].h - c.h) % 360) + 360) % 360);
    for (const g of gaps) expect(g).toBeCloseTo(22.5, 6);
  });

  it('lightness series goes from start to end', () => {
    const s = buildSeries(blank());
    expect(s[0].l).toBeCloseTo(0.18);
    expect(s[15].l).toBeCloseTo(0.96);
  });

  it('the step count follows the field size', () => {
    for (const size of [4, 6, 8, 10, 12] as FieldSize[]) {
      expect(buildSeries(withFieldSize(blank(), size))).toHaveLength((size / 2) ** 2);
    }
  });

  it('hex round-trips through OKLCH', () => {
    for (const hex of ['#ff0000', '#123456', '#ffffff', '#000000', '#7fbf3f']) {
      expect(oklchToHex(hexToOklch(hex)!)).toBe(hex);
    }
  });

  it('carro64 neighbours are distinguishable', () => {
    const s = buildSeries(carro64());
    for (let i = 0; i < 16; i++) expect(deltaEOK(s[i], s[(i + 1) % 16])).toBeGreaterThan(0.02);
  });
});

describe('render', () => {
  const templates = [carro64(), blank()];
  const sized = ([4, 6, 8, 10, 12] as FieldSize[]).map((s) => withFieldSize(carro64(), s));

  it('every template outcome has each step exactly 4 times, across 500 random recipes', () => {
    const rng = mulberry32(1234);
    for (const p of [...templates, ...sized]) {
      for (let i = 0; i < 500; i++) expectFourOfEach(p, render(p, randomRecipe(p, rng)));
    }
  });

  it('is deterministic', () => {
    const p = carro64();
    const rng = mulberry32(7);
    for (let i = 0; i < 50; i++) {
      const r = randomRecipe(p, rng);
      expect(render(p, r)).toEqual(render(p, JSON.parse(JSON.stringify(r))));
    }
  });

  it('acceptance: Carro 64, zigzag → spiral → rotate, chance 0 is a pinwheel with 4 of each colour', () => {
    const p = carro64();
    const recipe: Recipe = {
      seriesMoves: [{ type: 'zigzag', param: 0 }],
      placement: 'spiral',
      combine: 'rotate',
      chance: { amount: 0, seed: 1 },
    };
    const o = render(p, recipe);
    expectFourOfEach(p, o);
    expect(rot90(o, 8)).toEqual(o);
    expect(describeRecipe(p, recipe)).toBe('16 hues → zigzag from 1 → spiral into each quarter → quarters rotated');
  });

  it('an invalid placement falls back to rows rather than failing', () => {
    const p = withFieldSize(carro64(), 6);
    expectFourOfEach(p, render(p, { seriesMoves: [], placement: 'magic', combine: 'repeat', chance: { amount: 0, seed: 1 } }));
  });
});

describe('recipe codes', () => {
  it('round-trip and recreate the same outcome', () => {
    const p = carro64();
    const rng = mulberry32(99);
    for (let i = 0; i < 50; i++) {
      const r = randomRecipe(p, rng);
      const back = decodeRecipe(encodeRecipe(r));
      expect(back).toEqual(r);
      expect(render(p, back!)).toEqual(render(p, r));
    }
  });

  it('rejects junk', () => {
    expect(decodeRecipe('not a code')).toBeNull();
    expect(decodeRecipe('')).toBeNull();
  });
});

describe('space size', () => {
  it('8×8 holds about 10⁶⁷ arrangements', () => {
    expect(Math.round(spaceSize(carro64()).arrangementsLog10)).toBe(67);
  });

  it('counts recipes from the toolbox', () => {
    // Blank: one variant (reverse), chain up to 2 → 1+1+1 = 3; everything else fixed.
    expect(spaceSize(blank()).recipesAvailable).toBe(3);
    const p = carro64();
    // 11 variants: reverse, 3 swaps, 4 shifts, 2 zigzags, interleave; max 4 → Σ 11^k = 16105; ×4 ×4 ×4
    expect(spaceSize(p).seriesVariants).toBe(11);
    expect(spaceSize(p).recipesAvailable).toBe(16105 * 64);
  });

  it('changes when moves are blocked', () => {
    const p = carro64();
    const q = structuredClone(p);
    q.moves.series.interleave.allowed = false;
    expect(spaceSize(q).recipesAvailable).toBeLessThan(spaceSize(p).recipesAvailable);
  });
});

describe('validate', () => {
  it('templates have no blocking errors', () => {
    expect(validate(carro64()).filter((i) => i.level === 'error')).toEqual([]);
    expect(validate(blank()).filter((i) => i.level === 'error')).toEqual([]);
  });

  it('blocks when the innovator can change nothing', () => {
    const p = blank();
    p.moves.series.reverse.allowed = false;
    expect(validate(p).map((i) => i.code)).toContain('no-freedom');
  });

  it('blocks magic on a non-4×4 quarter and broken custom paths', () => {
    const p = carro64();
    p.field.size = 6;
    expect(validate(p).map((i) => i.code)).toContain('magic-size');
    const q = blank();
    q.moves.customPaths = { mine: [0, 1, 2] };
    q.moves.placement = { mode: 'fixed', value: 'custom:mine' };
    expect(validate(q).map((i) => i.code)).toContain('custom-path');
  });

  it('warns about close neighbours, open-ended loops and zero-length chains', () => {
    const p = blank();
    p.series.end = { l: 0.2, c: 0, h: 0 };
    p.series.closed = true;
    p.moves.maxChainLength = 0;
    p.moves.placement = { mode: 'open', options: ['rows', 'spiral'], default: 'rows' };
    const codes = validate(p).map((i) => i.code);
    expect(codes).toContain('steps-close');
    expect(codes).toContain('closed-not-loop');
    expect(codes).toContain('chain-zero');
    expect(codes).not.toContain('no-freedom');
  });
});

describe('programme files', () => {
  it('export → import restores the programme exactly', () => {
    const p = carro64();
    p.moves.customPaths = { 'My path': range(0, 15).reverse() };
    p.moves.placement = { mode: 'fixed', value: 'custom:My path' };
    expect(parseProgramme(serialiseProgramme(p))).toEqual(p);
  });

  it('rejects files that are not programmes', () => {
    expect(() => parseProgramme('{')).toThrow(/JSON/);
    expect(() => parseProgramme('{"hello":1}')).toThrow();
  });

  it('changing field size tidies moves', () => {
    const p = withFieldSize(carro64(), 4);
    expect(p.moves.placement.mode === 'open' && p.moves.placement.options).not.toContain('magic');
    expect(p.moves.series.swap.pairs.every(([a, b]) => a < 4 && b < 4)).toBe(true);
    expect(validate(p).filter((i) => i.level === 'error')).toEqual([]);
  });
});
