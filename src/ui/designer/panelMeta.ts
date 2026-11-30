import { isChoice, seriesNoun, stepsFor, type PanelId, type Programme } from '../../engine';

export interface PanelMeta {
  id: PanelId;
  title: string;
  explain: string;
  example: string;
  /** 'fixed' shows an L badge (Locked), 'open' an S badge (Set), null nothing. */
  lock: (p: Programme) => 'fixed' | 'open' | null;
  summary: (p: Programme) => string;
}

export const PANELS: PanelMeta[] = [
  {
    id: 'pieces',
    title: 'Pieces',
    explain: 'Pieces: the single shape every piece shares, and how they sit in the frame.',
    example: 'In Carro 64, a flat square cube.',
    lock: () => 'fixed',
    summary: (p) => `Square · gap ${p.element.gap} · frame ${p.element.frameWidth}`,
  },
  {
    id: 'variable',
    title: 'What changes',
    explain: 'What changes: the one property that differs from piece to piece.',
    example: 'In Carro 64, only colour changes.',
    lock: () => 'fixed',
    summary: () => 'Colour',
  },
  {
    id: 'series',
    title: 'Colour series',
    explain: 'Colour series: the ordered colours the pieces carry, numbered from 1.',
    example: 'In Carro 64, sixteen hues around the colour wheel, where the last step joins the first.',
    lock: () => 'fixed',
    summary: (p) => `${seriesNoun(p)}${p.series.closed ? ', closed loop' : ''}`,
  },
  {
    id: 'field',
    title: 'Field size',
    explain: 'Field size: how many pieces sit in the frame. It also sets the number of colour steps.',
    example: 'In Carro 64, 8 × 8 = 64 pieces.',
    lock: () => 'fixed',
    summary: (p) => `${p.field.size}×${p.field.size} · ${p.field.size ** 2} pieces`,
  },
  {
    id: 'quarters',
    title: 'Quarters',
    explain: 'Quarters: the frame is split into four, and each quarter holds one full series.',
    example: 'In Carro 64, four quarters of 16 colours, so every colour appears exactly four times.',
    lock: () => 'fixed',
    summary: (p) => `4 × ${stepsFor(p.field.size)} steps`,
  },
  {
    id: 'labels',
    title: 'Labels',
    explain: 'Labels: how the steps of the series are named on the pieces.',
    example: 'Numbers make it easy to say “step 1 sits in every corner”.',
    lock: () => 'fixed',
    summary: (p) => ({ number: 'Numbers', letter: 'Letters', none: 'No labels' })[p.notation.labels],
  },
  {
    id: 'moves',
    title: 'Moves',
    explain: 'Moves: the innovator’s toolbox. You decide which moves exist; innovators decide which to use and in what order.',
    example: 'In Carro 64, every move is allowed.',
    lock: (p) => (openCount(p) > 0 || seriesAllowedCount(p) > 0 ? 'open' : 'fixed'),
    summary: (p) => {
      const n = seriesAllowedCount(p);
      const o = openCount(p);
      return `${n} series move${n === 1 ? '' : 's'} · ${o} open`;
    },
  },
  {
    id: 'handover',
    title: 'Innovator view',
    explain: 'Innovator view: what innovators see when they open your programme.',
    example: 'A short note on what to try is usually enough.',
    lock: () => null,
    summary: (p) => (p.roles.innovatorIntro.trim() ? 'Intro written' : 'No intro yet'),
  },
];

/** One line on how locking or opening this condition changes the search space (Learn tab). */
export function learnSpace(id: PanelId, p: Programme): string {
  const steps = stepsFor(p.field.size);
  switch (id) {
    case 'pieces':
    case 'variable':
    case 'labels':
      return 'Locked for innovators. It changes how every outcome looks, not how many recipes there are.';
    case 'series':
      return `Locked for innovators. Its ${steps} steps are what the moves rearrange; a series with close neighbours makes many recipes look alike.`;
    case 'field':
      return `Larger fields hold far more arrangements and give every move more steps to work with. ${p.field.size}×${p.field.size} has ${steps} steps.`;
    case 'quarters':
      return 'Fixed by the system: one series per quarter keeps every colour at exactly four pieces, whatever the recipe.';
    case 'moves':
      return 'Each allowed move variant, open placement, combining or chance option multiplies the recipes innovators can reach. Lock more to tighten the family; open more to loosen it.';
    case 'handover':
      return 'Showing the search space tells innovators how many recipes their toolbox can reach.';
  }
}

export function seriesAllowedCount(p: Programme): number {
  const s = p.moves.series;
  return [s.reverse, s.swap, s.shift, s.zigzag, s.interleave].filter((m) => m.allowed).length;
}

const OPENABLE = ['placement', 'combine', 'chance', 'groupStep'] as const;

export function openCount(p: Programme): number {
  return OPENABLE.filter((k) => isChoice(p.moves[k] as never)).length;
}
