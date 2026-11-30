/** mulberry32: a tiny, fast, seeded PRNG returning floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomSeed(rng: () => number = Math.random): number {
  return Math.floor(rng() * 2 ** 31);
}

/**
 * Pick each cell with probability amount/100, then shuffle the values among the
 * picked cells only. It is a permutation, so piece counts never change.
 */
export function applyChance<T>(outcome: T[], amount: number, seed: number): T[] {
  if (amount <= 0) return [...outcome];
  const rng = mulberry32(seed);
  const p = Math.min(100, amount) / 100;
  const picked: number[] = [];
  for (let i = 0; i < outcome.length; i++) if (rng() < p) picked.push(i);
  const values = picked.map((i) => outcome[i]);
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  const out = [...outcome];
  picked.forEach((cell, k) => (out[cell] = values[k]));
  return out;
}
