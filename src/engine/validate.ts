import { deltaEOK } from './colour';
import { isChoice, optionsOf } from './conditions';
import { customName, isCustom, validateCustomPath } from './placement';
import { seriesMoveVariants } from './recipe';
import { buildSeries, quarterSize } from './series';
import type { Issue, Programme } from './types';

/** Neighbouring steps closer than this (ΔE_OK) are hard to tell apart. */
export const MIN_STEP_DISTANCE = 0.02;

/** Pairs of neighbouring step indices that are too close together. */
export function closeNeighbours(programme: Programme): [number, number][] {
  const series = buildSeries(programme);
  const out: [number, number][] = [];
  const n = series.length;
  const last = programme.series.closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const j = (i + 1) % n;
    if (j !== i && deltaEOK(series[i], series[j]) < MIN_STEP_DISTANCE) out.push([i, j]);
  }
  return out;
}

/** Blocking errors and warnings for a programme. Errors prevent handing over to innovators. */
export function validate(programme: Programme): Issue[] {
  const issues: Issue[] = [];
  const m = quarterSize(programme.field.size);
  const mv = programme.moves;

  // --- Blocking ---------------------------------------------------------
  const variants = seriesMoveVariants(programme);
  const canMoveSeries = variants.length > 0 && mv.maxChainLength > 0;
  if (!canMoveSeries && !isChoice(mv.placement) && !isChoice(mv.combine) && !isChoice(mv.chance)) {
    issues.push({
      level: 'error',
      code: 'no-freedom',
      panel: 'moves',
      message: 'Innovators can’t change anything yet. Allow a series move, or open placement, combining or chance.',
    });
  }

  for (const [key, label] of [
    ['placement', 'placement'],
    ['combine', 'combining quarters'],
    ['chance', 'chance'],
    ['groupStep', 'group step'],
  ] as const) {
    const c = mv[key];
    if (c.mode === 'open' && c.options.length === 0) {
      issues.push({ level: 'error', code: `empty-${key}`, panel: 'moves', message: `Open ${label} needs at least one option ticked.` });
    }
  }

  for (const p of optionsOf(mv.placement)) {
    if (p === 'magic' && m !== 4) {
      issues.push({
        level: 'error',
        code: 'magic-size',
        panel: 'moves',
        message: `The magic square only works when each quarter is 4×4 (an 8×8 field). This quarter is ${m}×${m}.`,
      });
    }
    if (isCustom(p)) {
      const name = customName(p);
      const path = mv.customPaths[name];
      const err = path ? validateCustomPath(path, m) : 'The path no longer exists.';
      if (err) {
        issues.push({ level: 'error', code: 'custom-path', panel: 'moves', message: `Path “${name}”: ${err} Redraw it for a ${m}×${m} quarter.` });
      }
    }
  }

  // --- Warnings ---------------------------------------------------------
  for (const pair of closeNeighbours(programme)) {
    issues.push({
      level: 'warning',
      code: 'steps-close',
      panel: 'series',
      steps: pair,
      message: `Steps ${pair[0] + 1} and ${pair[1] + 1} are very close and hard to tell apart.`,
    });
  }

  const { closed, route } = programme.series;
  if (closed && (route === 'lightness' || route === 'chroma')) {
    issues.push({
      level: 'warning',
      code: 'closed-not-loop',
      panel: 'series',
      message: `A closed loop on the ${route} route doesn’t make a true loop: the last step jumps back to the first. Use the hue or blend route for a ring.`,
    });
  }

  const s = mv.series;
  const anyAllowed = s.reverse.allowed || s.swap.allowed || s.shift.allowed || s.zigzag.allowed || s.interleave.allowed;
  if (anyAllowed && mv.maxChainLength === 0) {
    issues.push({ level: 'warning', code: 'chain-zero', panel: 'moves', message: 'Series moves are allowed, but “Max moves in a recipe” is 0, so innovators can’t use them.' });
  }
  if (s.swap.allowed && s.swap.pairs.length === 0)
    issues.push({ level: 'warning', code: 'swap-empty', panel: 'moves', message: 'Swap is allowed but no pairs are ticked.' });
  if (s.shift.allowed && s.shift.amounts.length === 0)
    issues.push({ level: 'warning', code: 'shift-empty', panel: 'moves', message: 'Shift is allowed but no amounts are ticked.' });
  if (s.zigzag.allowed && s.zigzag.centres.length === 0)
    issues.push({ level: 'warning', code: 'zigzag-empty', panel: 'moves', message: 'Zigzag is allowed but no centres are ticked.' });

  return issues;
}

export function hasErrors(issues: Issue[]): boolean {
  return issues.some((i) => i.level === 'error');
}
