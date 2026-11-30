import type { OKLCH, Programme, Spacing } from './types';

/** Number of steps in the series for a field: one full series per quarter. */
export function stepsFor(size: number): number {
  return (size / 2) ** 2;
}

export function quarterSize(size: number): number {
  return size / 2;
}

export function ease(t: number, spacing: Spacing): number {
  switch (spacing) {
    case 'even':
      return t;
    case 'easeIn':
      return t * t;
    case 'easeOut':
      return 1 - (1 - t) * (1 - t);
    case 'easeInOut':
      return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  }
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Signed hue travel from a to b, the short or the long way round. */
export function hueDelta(a: number, b: number, direction: 'shorter' | 'longer'): number {
  let d = (((b - a) % 360) + 360) % 360; // 0..360, clockwise
  if (d > 180) d -= 360; // now the shorter signed delta, -180..180
  if (direction === 'longer' && d !== 0) d = d > 0 ? d - 360 : d + 360;
  if (direction === 'longer' && d === 0) d = 360;
  return d;
}

const normHue = (h: number) => ((h % 360) + 360) % 360;

/**
 * Interpolate the series in OKLCH along the chosen route and spacing.
 *
 * - lightness: only L changes (C and H come from the start colour).
 * - hue: only H changes (L and C come from the start colour).
 * - chroma: only C changes.
 * - blend: all three change together.
 *
 * With `closed` on a hue or blend route the hue makes one full turn, evenly,
 * so the last step sits next to the first. With blend, L and C go out to the
 * end colour and come back, so the loop closes in every channel.
 */
export function buildSeries(programme: Programme): OKLCH[] {
  const { start, end, route, hueDirection, closed, spacing } = programme.series;
  const n = stepsFor(programme.field.size);
  const out: OKLCH[] = [];
  const loopsHue = closed && (route === 'hue' || route === 'blend');
  for (let i = 0; i < n; i++) {
    // Open series reach the end colour; closed series stop one step short so the ring joins.
    const raw = n === 1 ? 0 : closed ? i / n : i / (n - 1);
    const t = ease(raw, spacing);
    const turn = loopsHue ? (hueDirection === 'longer' ? -360 : 360) : hueDelta(start.h, end.h, hueDirection);
    const h = normHue(start.h + turn * t);
    switch (route) {
      case 'lightness':
        out.push({ l: lerp(start.l, end.l, t), c: start.c, h: start.h });
        break;
      case 'chroma':
        out.push({ l: start.l, c: lerp(start.c, end.c, t), h: start.h });
        break;
      case 'hue':
        out.push({ l: start.l, c: start.c, h });
        break;
      case 'blend': {
        const u = closed ? 1 - Math.abs(2 * t - 1) : t;
        out.push({ l: lerp(start.l, end.l, u), c: lerp(start.c, end.c, u), h });
        break;
      }
    }
  }
  return out;
}

/** Short name for the series, used in plain-language descriptions ("16 hues"). */
export function seriesNoun(programme: Programme): string {
  const n = stepsFor(programme.field.size);
  const { route, start, end } = programme.series;
  if (route === 'lightness') return start.c < 0.02 ? `${n} greys` : `${n} tones`;
  if (route === 'hue') return `${n} hues`;
  if (route === 'chroma') return `${n} strengths`;
  return start.c < 0.02 && end.c < 0.02 ? `${n} greys` : `${n} colours`;
}
