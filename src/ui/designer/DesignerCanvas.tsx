import { useMemo, useState } from 'react';
import { defaultRecipe, describeRecipe, randomRecipes, render, type Programme, type Recipe } from '../../engine';
import { Button } from '../components/controls';
import { Frame } from '../components/Frame';
import { RefreshIcon } from '../components/Icons';
import { SpaceCard } from '../components/SpaceCard';
import { useElementSize, type Palette } from '../hooks';
import { FitFrame } from '../components/FitFrame';
import styles from './designer.module.css';

const SHEET_SIZE = 12;

export function DesignerCanvas({ programme, palette }: { programme: Programme; palette: Palette }) {
  const [sheetSeed, setSheetSeed] = useState(1);
  const [focus, setFocus] = useState<number | null>(null);
  const sheet = useMemo(() => {
    const recipes = randomRecipes(programme, SHEET_SIZE, sheetSeed);
    return recipes.map((r) => ({ recipe: r, outcome: render(programme, r) }));
  }, [programme, sheetSeed]);

  const main: Recipe = focus !== null ? sheet[focus].recipe : defaultRecipe(programme);
  const outcome = useMemo(() => render(programme, main), [programme, main]);
  const [sheetRef, sheetBox] = useElementSize<HTMLDivElement>();
  // Six thumbnails per row, sized to the available width (two rows of six).
  const cell = (sheetBox.width - 5 * 8) / 6 - 12;
  const thumbPiece = Math.max(2, Math.min(12, Math.floor((cell > 0 ? cell * 0.92 : 64) / programme.field.size)));

  return (
    <div className={styles.canvas}>
      <div className={styles.stage}>
        <div className={styles.stageMain}>
        <FitFrame programme={programme} outcome={outcome} palette={palette} labels={programme.notation.labels} />
        <div className={styles.stageCaption}>
          {focus === null ? 'Starting outcome (no moves, innovators’ starting choices)' : `Sample ${focus + 1}: ${describeRecipe(programme, main)}`}
          {focus !== null && (
            <button type="button" className={styles.linkBtn} onClick={() => setFocus(null)}>
              Back to the starting outcome
            </button>
          )}
        </div>
        </div>
        <div className={styles.spaceCorner}>
          <SpaceCard programme={programme} audience="designer" />
        </div>
      </div>
      <section className={styles.sheet} aria-label="Coverage sheet">
        <div className={styles.sheetHead}>
          <div>
            <h3>Coverage sheet</h3>
            <p>Twelve outcomes from random recipes innovators could build. Check the family holds together at the extremes.</p>
          </div>
          <Button size="sm" onClick={() => { setSheetSeed((s) => s + 1); setFocus(null); }}>
            <RefreshIcon size={14} /> New sheet
          </Button>
        </div>
        <div className={styles.sheetGrid} ref={sheetRef}>
          {sheet.map((s, i) => (
            <button
              key={i}
              type="button"
              className={`${styles.thumb} ${focus === i ? styles.thumbOn : ''}`}
              onClick={() => setFocus(focus === i ? null : i)}
              aria-pressed={focus === i}
              aria-label={`Sample ${i + 1}: ${describeRecipe(programme, s.recipe)}. Show large.`}
              title={describeRecipe(programme, s.recipe)}
            >
              <Frame outcome={s.outcome} programme={programme} palette={palette} piecePx={thumbPiece} animate={false} />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
