import { combineLabel, customName, isChoice, isCustom, optionsOf, placementLabel, seriesNoun, stepsFor, type Programme } from '../../engine';
import { LockIcon } from '../components/Icons';
import { SeriesRing, SeriesStrip } from '../components/SeriesStrip';
import { SpaceCard } from '../components/SpaceCard';
import type { Palette } from '../hooks';
import styles from './innovator.module.css';

export function ProgrammeCard({ programme, palette }: { programme: Programme; palette: Palette }) {
  const n = programme.field.size;
  const mv = programme.moves;
  const labels = programme.notation.showLabelsToInnovator ? programme.notation.labels : 'none';
  const fixed: string[] = [
    `Field ${n}×${n}`,
    `${stepsFor(n)} steps × 4`,
    `Series: ${seriesNoun(programme)}${programme.series.closed ? ', closed loop' : ''}`,
    'Pieces: squares',
  ];
  if (!isChoice(mv.placement)) {
    const pl = optionsOf(mv.placement)[0];
    fixed.push(`Placement: ${isCustom(pl) ? `“${customName(pl)}”` : placementLabel(pl).toLowerCase()}`);
  }
  if (!isChoice(mv.combine)) fixed.push(`Quarters: ${combineLabel(optionsOf(mv.combine)[0]).toLowerCase()}`);
  if (!isChoice(mv.chance)) fixed.push(`Chance: ${optionsOf(mv.chance)[0]}%`);
  fixed.push(`Up to ${mv.maxChainLength} move${mv.maxChainLength === 1 ? '' : 's'}`);

  return (
    <div className={styles.card}>
      <div className={styles.panelHeader}>
        <h2>Programme</h2>
        <span className={styles.panelSub}>Set by the designer. You can’t change these.</span>
      </div>
      <div className={styles.cardBody}>
        <section className={styles.block}>
          <h3 className={styles.progName}>{programme.name || 'Untitled programme'}</h3>
          {programme.author && <p className={styles.blockHint}>by {programme.author}</p>}
          {programme.roles.innovatorIntro.trim() && <p className={styles.intro}>{programme.roles.innovatorIntro}</p>}
        </section>
        <section className={styles.block}>
          <h3 className={styles.blockTitle}>The series</h3>
          {programme.series.closed ? <SeriesRing palette={palette} size={150} labels={labels} /> : <SeriesStrip palette={palette} height={32} labels={labels} />}
        </section>
        <section className={styles.block}>
          <h3 className={styles.blockTitle}>
            <LockIcon size={12} /> Fixed by the designer
          </h3>
          <p className={styles.fixedList}>{fixed.join(' · ')}</p>
        </section>
        {programme.roles.innovatorCanSeeSpaceSize && (
          <section className={styles.block}>
            <SpaceCard programme={programme} audience="innovator" />
          </section>
        )}
      </div>
    </div>
  );
}
