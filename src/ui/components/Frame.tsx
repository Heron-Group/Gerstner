import { memo, type CSSProperties } from 'react';
import { oklchToHex, stepLabel, type LabelStyle, type Outcome, type Programme } from '../../engine';
import type { Palette } from '../hooks';
import { cx } from '../primitives';

/** Piece size, in px, at 100% zoom. Gap and frame width are given at this scale. */
export const PIECE_PX = 48;

/** The piece size that makes the whole frame `width` px wide. */
export function pieceToFit(programme: Programme, width: number): number {
  const n = programme.field.size;
  const extra = ((n - 1) * programme.element.gap + 2 * programme.element.frameWidth) / PIECE_PX;
  return Math.max(1, width / (n + extra));
}

export interface FrameProps {
  outcome: Outcome;
  programme: Programme;
  palette: Palette;
  /** Rendered piece size; gap and frame width scale with it. */
  piecePx?: number;
  labels?: LabelStyle;
  /** Animate colour changes (off for thumbnails). */
  animate?: boolean;
  /** Thin accent lines on the quarter boundaries. */
  quarterGuides?: boolean;
  ariaLabel?: string;
}

/** Draws an outcome: N×N square pieces in a frame. */
export const Frame = memo(function Frame({ outcome, programme, palette, piecePx = PIECE_PX, labels = 'none', animate = true, quarterGuides = false, ariaLabel }: FrameProps) {
  const n = programme.field.size;
  const k = piecePx / PIECE_PX;
  const gap = programme.element.gap * k;
  const transition = animate ? 'background-color 400ms ease' : undefined;
  const showLabels = labels !== 'none' && piecePx >= 16;
  return (
    <div
      className="inline-block shrink-0 leading-none"
      style={{ padding: programme.element.frameWidth * k, background: oklchToHex(programme.element.frameColour), transition }}
      role="img"
      aria-label={ariaLabel ?? `A ${n} by ${n} frame of coloured pieces`}
    >
      <div className="relative grid" style={{ gridTemplateColumns: `repeat(${n}, ${piecePx}px)`, gridAutoRows: `${piecePx}px`, gap } as CSSProperties}>
        {outcome.map((v, i) => (
          <div
            key={i}
            className="flex items-center justify-center font-semibold tabular-nums select-none"
            style={{
              background: palette.hex[v],
              color: palette.light[v] ? 'rgb(0 0 0 / 0.6)' : 'rgb(255 255 255 / 0.85)',
              fontSize: Math.max(7, Math.min(14, piecePx * 0.28)),
              transition,
            }}
            title={animate ? `Step ${v + 1}` : undefined}
          >
            {showLabels ? stepLabel(v, labels) : null}
          </div>
        ))}
        {quarterGuides && (
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-accent" />
            <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-accent" />
            <div className={cx('absolute inset-0 border border-accent')} />
          </div>
        )}
      </div>
    </div>
  );
});

/** A small, static thumbnail of an outcome sized to `width` px. */
export function Thumb({ outcome, programme, palette, width }: { outcome: Outcome; programme: Programme; palette: Palette; width: number }) {
  return <Frame outcome={outcome} programme={programme} palette={palette} piecePx={pieceToFit(programme, width)} animate={false} />;
}
