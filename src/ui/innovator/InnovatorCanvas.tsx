import { useMemo, useState } from 'react';
import {
  decodeRecipe,
  describeRecipe,
  encodeRecipe,
  isChoice,
  normaliseRecipe,
  optionsOf,
  render,
  shiftColours,
  stepsFor,
  type Outcome,
  type Programme,
  type Recipe,
} from '../../engine';
import { Button, Chip, ChipRow, Toggle } from '../components/controls';
import { FitFrame } from '../components/FitFrame';
import { Frame } from '../components/Frame';
import { CopyIcon } from '../components/Icons';
import type { Palette } from '../hooks';
import { copyText } from '../persist';
import styles from './innovator.module.css';

export interface HistoryItem {
  recipe: Recipe;
  outcome: Outcome;
  key: string;
}

export function InnovatorCanvas({
  programme,
  palette,
  recipe,
  setRecipe,
  history,
  notify,
}: {
  programme: Programme;
  palette: Palette;
  recipe: Recipe;
  setRecipe: (r: Recipe) => void;
  history: HistoryItem[];
  notify: (msg: string) => void;
}) {
  const outcome = useMemo(() => render(programme, recipe), [programme, recipe]);
  const [group, setGroup] = useState(false);
  const [groupStep, setGroupStep] = useState(() => optionsOf(programme.moves.groupStep)[0] ?? 1);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const steps = stepsFor(programme.field.size);
  const labels = programme.notation.showLabelsToInnovator ? programme.notation.labels : 'none';
  const groupOpts = optionsOf(programme.moves.groupStep);
  const step = groupOpts.includes(groupStep) ? groupStep : groupOpts[0];
  const piece = Math.max(4, Math.floor(112 / programme.field.size));
  const thumbPiece = Math.max(3, Math.floor(56 / programme.field.size));
  const current = encodeRecipe(recipe);

  const applyCode = () => {
    const r = decodeRecipe(code);
    if (!r) return setCodeError('That isn’t a recipe code.');
    const n = normaliseRecipe(programme, r);
    setRecipe(n);
    setCode('');
    setCodeError(null);
    notify(JSON.stringify(n) === JSON.stringify(r) ? 'Recipe loaded.' : 'Recipe loaded. Some moves aren’t allowed in this programme and were left out.');
  };

  return (
    <div className={styles.canvas}>
      <div className={styles.stage}>
        {group ? (
          <div className={styles.groupRow} role="list" aria-label="Group of 8 outcomes">
            {Array.from({ length: 8 }, (_, k) => (
              <div key={k} role="listitem" className={styles.groupItem}>
                <Frame outcome={shiftColours(outcome, step * k, steps)} programme={programme} palette={palette} piecePx={piece} labels={labels} ariaLabel={`Outcome ${k + 1}, colours shifted by ${step * k}`} />
                <span>+{step * k}</span>
              </div>
            ))}
          </div>
        ) : (
          <FitFrame programme={programme} outcome={outcome} palette={palette} labels={labels} />
        )}
        <p className={styles.description} aria-live="polite">
          {describeRecipe(programme, recipe)}
        </p>
      </div>

      <div className={styles.toolbar}>
        <div className={styles.groupCtl}>
          <Toggle label="Group" hint="Eight outcomes in a row, colours shifted step by step." checked={group} onChange={setGroup} />
          {group && isChoice(programme.moves.groupStep) && (
            <ChipRow label="Group step">
              {groupOpts.map((g) => (
                <Chip key={g} kind="radio" on={g === step} onClick={() => setGroupStep(g)}>
                  +{g}
                </Chip>
              ))}
            </ChipRow>
          )}
        </div>
        <div className={styles.codeCtl}>
          <Button
            size="sm"
            onClick={async () => {
              const ok = await copyText(current);
              notify(ok ? 'Recipe code copied. Paste it here later to recreate this outcome.' : `Couldn’t reach the clipboard. Your code: ${current}`);
            }}
            title={current}
          >
            <CopyIcon size={14} /> Copy code
          </Button>
          <form
            className={styles.codeForm}
            onSubmit={(e) => {
              e.preventDefault();
              applyCode();
            }}
          >
            <input
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setCodeError(null);
              }}
              placeholder="Paste a recipe code"
              aria-label="Recipe code"
              aria-invalid={!!codeError}
              spellCheck={false}
            />
            <Button size="sm" type="submit" disabled={!code.trim()}>
              Load
            </Button>
          </form>
          {codeError && <span className={styles.codeErr}>{codeError}</span>}
        </div>
      </div>

      <section className={styles.history} aria-label="This session’s outcomes">
        <h3>This session</h3>
        {history.length === 0 ? (
          <p className={styles.historyEmpty}>Outcomes you make appear here. Click one to bring its recipe back.</p>
        ) : (
          <div className={styles.historyStrip}>
            {history.map((h) => (
              <button
                key={h.key}
                type="button"
                className={`${styles.historyItem} ${encodeRecipe(h.recipe) === current ? styles.historyOn : ''}`}
                onClick={() => setRecipe(h.recipe)}
                aria-label={`Restore: ${describeRecipe(programme, h.recipe)}`}
                title={describeRecipe(programme, h.recipe)}
              >
                <Frame outcome={h.outcome} programme={programme} palette={palette} piecePx={thumbPiece} animate={false} />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
