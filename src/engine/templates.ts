import type { Programme } from './types';

export type TemplateId = 'carro';

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Carro 64 (Gerstner, 1958): 8×8, a 16-step closed colour wheel, every move allowed. */
export function carro64(): Programme {
  return {
    id: newId(),
    name: 'Carro 64',
    author: '',
    createdAt: new Date().toISOString(),
    schemaVersion: 1,
    element: { shape: 'square', gap: 2, frameWidth: 16, frameColour: { l: 0.22, c: 0, h: 0 } },
    variable: 'colour',
    series: {
      start: { l: 0.7, c: 0.15, h: 25 },
      end: { l: 0.7, c: 0.15, h: 25 },
      route: 'hue',
      hueDirection: 'shorter',
      closed: true,
      spacing: 'even',
    },
    field: { size: 8 },
    notation: { labels: 'number', showLabelsToInnovator: false },
    moves: {
      series: {
        reverse: { allowed: true },
        swap: { allowed: true, pairs: [[0, 15], [7, 8], [3, 12]] },
        shift: { allowed: true, amounts: [1, 2, 4, 8] },
        zigzag: { allowed: true, centres: [0, 8] },
        interleave: { allowed: true },
      },
      maxChainLength: 4,
      placement: { mode: 'open', options: ['rows', 'fold', 'spiral', 'magic'], default: 'spiral' },
      customPaths: {},
      combine: { mode: 'open', options: ['repeat', 'mirror', 'rotate', 'negative'], default: 'rotate' },
      chance: { mode: 'open', options: [0, 10, 25, 50], default: 0 },
      groupStep: { mode: 'fixed', value: 2 },
    },
    roles: {
      innovatorCanSeeSpaceSize: true,
      innovatorIntro:
        'Sixty-four squares, sixteen colours around the wheel, four of each. Reorder the series, choose how it fills each quarter, and how the quarters meet.',
    },
  };
}

/** Carro: 8×8, 16 greys, only reverse allowed, everything else fixed. */
export function carro(): Programme {
  return {
    id: newId(),
    name: 'Carro',
    author: '',
    createdAt: new Date().toISOString(),
    schemaVersion: 1,
    element: { shape: 'square', gap: 2, frameWidth: 12, frameColour: { l: 0.97, c: 0, h: 0 } },
    variable: 'colour',
    series: {
      start: { l: 0.18, c: 0, h: 0 },
      end: { l: 0.96, c: 0, h: 0 },
      route: 'lightness',
      hueDirection: 'shorter',
      closed: false,
      spacing: 'even',
    },
    field: { size: 8 },
    notation: { labels: 'number', showLabelsToInnovator: false },
    moves: {
      series: {
        reverse: { allowed: true },
        swap: { allowed: false, pairs: [] },
        shift: { allowed: false, amounts: [] },
        zigzag: { allowed: false, centres: [] },
        interleave: { allowed: false },
      },
      maxChainLength: 2,
      placement: { mode: 'fixed', value: 'rows' },
      customPaths: {},
      combine: { mode: 'fixed', value: 'repeat' },
      chance: { mode: 'fixed', value: 0 },
      groupStep: { mode: 'fixed', value: 1 },
    },
    roles: { innovatorCanSeeSpaceSize: false, innovatorIntro: '' },
  };
}

/** The former name of the Carro template, kept for existing callers and tests. */
export const blank = carro;

/** Templates offered in the UI. carro64() stays exported for tests but isn't listed. */
export const TEMPLATES: { id: TemplateId; name: string; description: string; make: () => Programme }[] = [
  {
    id: 'carro',
    name: 'Carro',
    description: '8×8, sixteen greys. Only “reverse” is open to innovators; everything else is fixed. Open more conditions to give innovators and Evolve more to work with.',
    make: carro,
  },
];
