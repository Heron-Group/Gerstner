import { useMemo } from 'react';
import { formatCount, formatPowerOfTen, spaceSize, type Programme } from '../../engine';
import { useFlashOnChange } from '../hooks';
import styles from './SpaceCard.module.css';

/** "This frame can hold about 10⁶⁷ arrangements. Your toolbox lets innovators reach about 4,320 recipes." */
export function SpaceCard({ programme, audience }: { programme: Programme; audience: 'designer' | 'innovator' }) {
  const size = useMemo(() => spaceSize(programme), [programme]);
  const flash = useFlashOnChange(size.recipesAvailable);
  const recipes = formatCount(size.recipesAvailable);
  const share = Math.log10(Math.max(1, size.recipesAvailable)) / size.arrangementsLog10;
  return (
    <aside className={`${styles.card} ${flash ? styles.flash : ''}`} aria-live="polite" aria-label="Size of the space">
      <div className={styles.title}>Size of the space</div>
      <p>
        This frame can hold <b>{formatPowerOfTen(size.arrangementsLog10)}</b> arrangements.
      </p>
      <p>
        {audience === 'designer' ? 'Your toolbox lets innovators reach ' : 'Your toolbox can reach '}
        <b className={styles.big}>{recipes}</b>{' '}
        recipe{size.recipesAvailable === 1 ? '' : 's'}.
      </p>
      <div className={styles.meter} aria-hidden title="How much of the space the toolbox reaches (log scale)">
        <span style={{ width: `${Math.max(2, Math.min(100, share * 100))}%` }} />
      </div>
    </aside>
  );
}
