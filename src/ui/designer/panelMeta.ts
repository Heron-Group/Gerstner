import { isChoice, seriesNoun, stepsFor, type Issue, type PanelId, type Programme } from '../../engine';

export interface PanelMeta {
  id: PanelId;
  title: string;
  explain: string;
  example: string;
  /** 'fixed' shows a lock, 'open' an open padlock, null nothing. */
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
    title: 'Handover',
    explain: 'Handover: what innovators see when they open your programme.',
    example: 'A short note on what to try is usually enough.',
    lock: () => null,
    summary: (p) => (p.roles.innovatorIntro.trim() ? 'Intro written' : 'No intro yet'),
  },
];

export function seriesAllowedCount(p: Programme): number {
  const s = p.moves.series;
  return [s.reverse, s.swap, s.shift, s.zigzag, s.interleave].filter((m) => m.allowed).length;
}

const OPENABLE = ['placement', 'combine', 'chance', 'groupStep'] as const;

export function openCount(p: Programme): number {
  return OPENABLE.filter((k) => isChoice(p.moves[k] as never)).length;
}

/** Fixed vs open conditions, for the summary card. */
export function conditionCounts(p: Programme) {
  const open = openCount(p);
  return { fixed: 5 + OPENABLE.length - open, open, movesAllowed: seriesAllowedCount(p) };
}

export function panelStatus(id: PanelId, issues: Issue[]): 'ok' | 'warning' | 'error' {
  const mine = issues.filter((i) => i.panel === id);
  if (mine.some((i) => i.level === 'error')) return 'error';
  if (mine.length) return 'warning';
  return 'ok';
}
