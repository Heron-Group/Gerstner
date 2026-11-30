import type { LabelStyle, Outcome, Programme } from '../../engine';
import { useElementSize, type Palette } from '../hooks';
import { Frame, frameSizeAt100, PIECE_PX } from './Frame';
import styles from './FitFrame.module.css';

/** A frame scaled to fit its container (up to 125%), keeping gap and frame width in proportion. */
export function FitFrame({ programme, outcome, palette, labels, maxScale = 1.25 }: { programme: Programme; outcome: Outcome; palette: Palette; labels?: LabelStyle; maxScale?: number }) {
  const [ref, box] = useElementSize<HTMLDivElement>();
  const natural = frameSizeAt100(programme);
  const avail = Math.min(box.width, box.height);
  const scale = avail > 0 ? Math.min(maxScale, avail / natural) : 0.6;
  const piece = Math.max(4, Math.floor(PIECE_PX * scale * 10) / 10);
  return (
    <div ref={ref} className={styles.fit}>
      <Frame outcome={outcome} programme={programme} palette={palette} piecePx={piece} labels={labels} ariaLabel={`Outcome: ${programme.field.size} by ${programme.field.size} frame`} />
    </div>
  );
}
