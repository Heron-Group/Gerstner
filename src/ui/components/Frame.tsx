import { memo, type CSSProperties } from 'react';
import { oklchToHex, stepLabel, type LabelStyle, type Outcome, type Programme } from '../../engine';
import type { Palette } from '../hooks';
import styles from './Frame.module.css';

/** Piece size, in px, at 100% zoom. Gap and frame width are given at this scale. */
export const PIECE_PX = 48;

export interface FrameProps {
  outcome: Outcome;
  programme: Programme;
  palette: Palette;
  /** Rendered piece size; gap and frame width scale with it. */
  piecePx?: number;
  labels?: LabelStyle;
  /** Animate colour changes (off for thumbnails). */
  animate?: boolean;
  /** Overlay showing the four quarters. */
  showQuarters?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function frameSizeAt100(programme: Programme): number {
  const n = programme.field.size;
  return n * PIECE_PX + (n - 1) * programme.element.gap + 2 * programme.element.frameWidth;
}

/** Draws an outcome: N×N square pieces in a frame. */
export const Frame = memo(function Frame({
  outcome,
  programme,
  palette,
  piecePx = PIECE_PX,
  labels = 'none',
  animate = true,
  showQuarters = false,
  className,
  ariaLabel,
}: FrameProps) {
  const n = programme.field.size;
  const k = piecePx / PIECE_PX;
  const gap = programme.element.gap * k;
  const frame = programme.element.frameWidth * k;
  const style = {
    '--n': n,
    '--piece': `${piecePx}px`,
    '--gap': `${gap}px`,
    padding: `${frame}px`,
    background: oklchToHex(programme.element.frameColour),
    fontSize: `${Math.max(7, Math.min(14, piecePx * 0.3))}px`,
  } as CSSProperties;
  const showLabels = labels !== 'none' && piecePx >= 16;
  return (
    <div
      className={[styles.frame, animate ? styles.animate : '', className].filter(Boolean).join(' ')}
      style={style}
      role="img"
      aria-label={ariaLabel ?? `A ${n} by ${n} frame of coloured pieces`}
    >
      <div className={styles.grid}>
        {outcome.map((v, i) => (
          <div
            key={i}
            className={styles.piece}
            style={{ background: palette.hex[v], color: palette.light[v] ? 'rgba(0,0,0,.6)' : 'rgba(255,255,255,.85)' }}
            title={animate ? `Step ${v + 1}` : undefined}
          >
            {showLabels ? stepLabel(v, labels) : null}
          </div>
        ))}
        {showQuarters && (
          <div className={styles.quarters} aria-hidden>
            {[0, 1, 2, 3].map((q) => (
              <div key={q} className={styles.quarter}>
                <span>one full series</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});
