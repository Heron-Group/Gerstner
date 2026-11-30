/**
 * Data model for a Carro-64-style programme (Gerstner, Designing Programmes, 1964).
 * Pure types only — no framework code lives in src/engine.
 */

/** OKLCH colour. l 0–1, c 0–0.37, h 0–360 (degrees). */
export type OKLCH = { l: number; c: number; h: number };

/** One setting in a programme: fixed by the designer, or open for the innovator to choose. */
export type Condition<T> =
  | { mode: 'fixed'; value: T }
  | { mode: 'open'; options: T[]; default: T };

export type SeriesMoveType = 'reverse' | 'swap' | 'shift' | 'zigzag' | 'interleave';
export type Placement = 'rows' | 'fold' | 'spiral' | 'magic' | `custom:${string}`;
export type Combine = 'repeat' | 'mirror' | 'rotate' | 'negative';

export type FieldSize = 4 | 6 | 8 | 10 | 12;
export const FIELD_SIZES: FieldSize[] = [4, 6, 8, 10, 12];

export type SeriesRoute = 'lightness' | 'hue' | 'chroma' | 'blend';
export type Spacing = 'even' | 'easeIn' | 'easeOut' | 'easeInOut';
export type LabelStyle = 'number' | 'letter' | 'none';

export interface Programme {
  id: string;
  name: string;
  author: string;
  createdAt: string;
  schemaVersion: 1;

  element: {
    /** Locked in v1; kept so more shapes can be added later. */
    shape: 'square';
    /** px at 100% zoom, 0–6 */
    gap: number;
    /** px, 0–40 */
    frameWidth: number;
    frameColour: OKLCH;
  };
  /** Locked in v1; kept so more variables can be added later. */
  variable: 'colour';

  series: {
    start: OKLCH;
    end: OKLCH;
    route: SeriesRoute;
    hueDirection: 'shorter' | 'longer';
    /** Last step joins the first (full hue circle). */
    closed: boolean;
    spacing: Spacing;
  };

  /** steps = (size/2)², copies per step = 4 */
  field: { size: FieldSize };

  notation: {
    labels: LabelStyle;
    showLabelsToInnovator: boolean;
  };

  moves: {
    series: {
      reverse: { allowed: boolean };
      /** Positions (0-based) the innovator may swap. */
      swap: { allowed: boolean; pairs: [number, number][] };
      /** Cyclic shift amounts the innovator may use. */
      shift: { allowed: boolean; amounts: number[] };
      /** Step indices (0-based) the zigzag may grow from. */
      zigzag: { allowed: boolean; centres: number[] };
      interleave: { allowed: boolean };
    };
    /** 0–8 */
    maxChainLength: number;
    placement: Condition<Placement>;
    /** Designer-drawn paths through one quarter, keyed by name. Each is a cell order (row-major cell indices). */
    customPaths: Record<string, number[]>;
    combine: Condition<Combine>;
    /** Percentages 0–100. */
    chance: Condition<number>;
    /** Colour shift between neighbouring outcomes in a group view. */
    groupStep: Condition<number>;
  };

  roles: {
    innovatorCanSeeSpaceSize: boolean;
    innovatorIntro: string;
  };
}

export interface SeriesMove {
  type: SeriesMoveType;
  param?: number | [number, number];
}

export interface Recipe {
  seriesMoves: SeriesMove[];
  placement: Placement;
  combine: Combine;
  chance: { amount: number; seed: number };
}

/** Length size*size; each value is a step index 0..steps-1; row-major. */
export type Outcome = number[];

/** The eight condition panels, in order. */
export type PanelId =
  | 'pieces'
  | 'variable'
  | 'series'
  | 'field'
  | 'quarters'
  | 'labels'
  | 'moves'
  | 'handover';

export interface Issue {
  level: 'error' | 'warning';
  code: string;
  message: string;
  panel: PanelId;
  /** For series warnings: the two neighbouring step indices involved. */
  steps?: [number, number];
}
