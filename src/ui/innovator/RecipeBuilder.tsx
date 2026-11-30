import { useState, type DragEvent, type ReactNode } from 'react';
import {
  combineLabel,
  isChoice,
  moveChipLabel,
  optionsOf,
  placementLabel,
  randomSeed,
  seriesMoveVariants,
  type Combine,
  type Placement,
  type Programme,
  type Recipe,
  type SeriesMove,
  type SeriesMoveType,
} from '../../engine';
import { Button, Chip, ChipRow } from '../components/controls';
import { MoveAnim, usePlay } from '../components/anims';
import { CloseIcon, DiceIcon, DragIcon, LockIcon } from '../components/Icons';
import type { Palette } from '../hooks';
import { MOVE_INFO } from '../designer/MovesPanel';
import styles from './innovator.module.css';

const MOVE_MIME = 'application/x-programme-move';
const CHAIN_MIME = 'application/x-programme-chain-index';

function MoveCard({ type, variants, palette, onAdd, full }: { type: SeriesMoveType; variants: SeriesMove[]; palette: Palette; onAdd: (m: SeriesMove) => void; full: boolean }) {
  const [play, handlers] = usePlay();
  const [preview, setPreview] = useState<SeriesMove | null>(null);
  const single = variants.length === 1 && variants[0].param === undefined;
  const dragProps = (m: SeriesMove) => ({
    draggable: !full,
    onDragStart: (e: DragEvent) => {
      e.dataTransfer.setData(MOVE_MIME, JSON.stringify(m));
      e.dataTransfer.effectAllowed = 'copy';
    },
  });
  return (
    <div className={styles.moveCard} {...handlers}>
      <div className={styles.moveHead}>
        <span className={styles.moveTitle}>{MOVE_INFO[type].title}</span>
        {single && (
          <Button size="sm" onClick={() => onAdd(variants[0])} disabled={full} {...dragProps(variants[0])} aria-label={`Add ${MOVE_INFO[type].title} to the recipe`}>
            Add
          </Button>
        )}
      </div>
      <div className={styles.moveDesc}>{MOVE_INFO[type].desc}</div>
      <MoveAnim palette={palette} move={preview ?? variants[0]} play={play || !!preview} height={14} />
      {!single && (
        <ChipRow label={`${MOVE_INFO[type].title} options`}>
          {variants.map((v) => (
            <span key={JSON.stringify(v.param)} onMouseEnter={() => setPreview(v)} onMouseLeave={() => setPreview(null)} {...dragProps(v)}>
              <Chip kind="action" onClick={() => onAdd(v)} disabled={full} title={`Add ${moveChipLabel(v).toLowerCase()}`}>
                {moveChipLabel(v).replace(/^\w+ /, '')}
              </Chip>
            </span>
          ))}
        </ChipRow>
      )}
    </div>
  );
}

function ChoiceRow<T extends string | number>({ title, options, value, onChange, label, locked }: { title: string; options: T[]; value: T; onChange: (v: T) => void; label: (v: T) => ReactNode; locked: boolean }) {
  return (
    <div className={styles.choice}>
      <div className={styles.choiceTitle}>{title}</div>
      {locked ? (
        <div className={styles.locked}>
          <LockIcon size={12} /> {label(value)} <span>· set by the designer</span>
        </div>
      ) : (
        <ChipRow label={title}>
          {options.map((o) => (
            <Chip key={String(o)} kind="radio" on={o === value} onClick={() => onChange(o)}>
              {label(o)}
            </Chip>
          ))}
        </ChipRow>
      )}
    </div>
  );
}

export function RecipeBuilder({ programme, palette, recipe, setRecipe }: { programme: Programme; palette: Palette; recipe: Recipe; setRecipe: (r: Recipe) => void }) {
  const variants = seriesMoveVariants(programme);
  const max = programme.moves.maxChainLength;
  const chain = recipe.seriesMoves;
  const full = chain.length >= max;
  const [dropAt, setDropAt] = useState<number | null>(null);
  const byType = (['reverse', 'swap', 'shift', 'zigzag', 'interleave'] as SeriesMoveType[])
    .map((t) => [t, variants.filter((v) => v.type === t)] as const)
    .filter(([, vs]) => vs.length > 0);

  const setChain = (seriesMoves: SeriesMove[]) => setRecipe({ ...recipe, seriesMoves });
  const add = (m: SeriesMove, at = chain.length) => {
    if (full) return;
    setChain([...chain.slice(0, at), m, ...chain.slice(at)]);
  };
  const remove = (i: number) => setChain(chain.filter((_, k) => k !== i));
  const moveTo = (from: number, to: number) => {
    if (to < 0 || to >= chain.length || from === to) return;
    const next = [...chain];
    const [m] = next.splice(from, 1);
    next.splice(to, 0, m);
    setChain(next);
  };

  const onDrop = (e: DragEvent, at: number) => {
    e.preventDefault();
    setDropAt(null);
    const fromChain = e.dataTransfer.getData(CHAIN_MIME);
    if (fromChain !== '') {
      const from = Number(fromChain);
      moveTo(from, at > from ? at - 1 : at);
      return;
    }
    const m = e.dataTransfer.getData(MOVE_MIME);
    if (m) add(JSON.parse(m), at);
  };
  const allowDrop = (e: DragEvent, at: number) => {
    e.preventDefault();
    setDropAt(at);
  };

  const mv = programme.moves;
  const pOpts = optionsOf(mv.placement);
  const cOpts = optionsOf(mv.combine);
  const xOpts = optionsOf(mv.chance);

  return (
    <div className={styles.builder}>
      <div className={styles.panelHeader}>
        <h2>Recipe builder</h2>
        <span className={styles.panelSub}>Choose moves and their order. The outcome follows.</span>
      </div>
      <div className={styles.builderBody}>
        {max > 0 && byType.length > 0 && (
          <section className={styles.block}>
            <div className={styles.blockHeadRow}>
              <h3 className={styles.blockTitle}>Your recipe</h3>
              <span className={styles.count}>
                {chain.length} of {max} move{max === 1 ? '' : 's'}
              </span>
            </div>
            <ol
              className={`${styles.chain} ${dropAt === chain.length ? styles.dropEnd : ''}`}
              onDragOver={(e) => allowDrop(e, chain.length)}
              onDragLeave={() => setDropAt(null)}
              onDrop={(e) => onDrop(e, chain.length)}
              aria-label="Recipe moves, in order"
            >
              {chain.length === 0 && <li className={styles.chainEmpty}>No moves yet, so the series runs in its starting order. Add moves from below.</li>}
              {chain.map((m, i) => (
                <li
                  key={`${i}-${JSON.stringify(m)}`}
                  className={`${styles.chainChip} ${dropAt === i ? styles.dropBefore : ''}`}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData(CHAIN_MIME, String(i));
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragOver={(e) => {
                    e.stopPropagation();
                    allowDrop(e, i);
                  }}
                  onDrop={(e) => {
                    e.stopPropagation();
                    onDrop(e, i);
                  }}
                  tabIndex={0}
                  aria-label={`${i + 1}. ${moveChipLabel(m)}. Alt and arrow keys to reorder, Delete to remove.`}
                  onKeyDown={(e) => {
                    if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowLeft')) {
                      e.preventDefault();
                      moveTo(i, i - 1);
                    }
                    if (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowRight')) {
                      e.preventDefault();
                      moveTo(i, i + 1);
                    }
                    if (e.key === 'Delete' || e.key === 'Backspace') {
                      e.preventDefault();
                      remove(i);
                    }
                  }}
                >
                  <DragIcon size={14} className={styles.grip} />
                  <span className={styles.chainNum}>{i + 1}</span>
                  <span className={styles.chainLabel}>{moveChipLabel(m)}</span>
                  <button type="button" className={styles.chainX} onClick={() => remove(i)} aria-label={`Remove ${moveChipLabel(m)}`} tabIndex={-1}>
                    <CloseIcon size={12} />
                  </button>
                </li>
              ))}
            </ol>
            {chain.length > 0 && (
              <Button size="sm" variant="ghost" onClick={() => setChain([])}>
                Clear moves
              </Button>
            )}
          </section>
        )}

        {byType.length > 0 && max > 0 && (
          <section className={styles.block}>
            <h3 className={styles.blockTitle}>Series moves</h3>
            <p className={styles.blockHint}>Tap a move to add it to your recipe, or drag it up into place. Hover to see what it does.</p>
            <div className={styles.palette}>
              {byType.map(([t, vs]) => (
                <MoveCard key={t} type={t} variants={vs} palette={palette} onAdd={(m) => add(m)} full={full} />
              ))}
            </div>
          </section>
        )}

        <section className={styles.block}>
          <h3 className={styles.blockTitle}>Placing and combining</h3>
          <ChoiceRow<Placement> title="Placement" options={pOpts} value={recipe.placement} onChange={(placement) => setRecipe({ ...recipe, placement })} label={placementLabel} locked={!isChoice(mv.placement)} />
          <ChoiceRow<Combine> title="Combining quarters" options={cOpts} value={recipe.combine} onChange={(combine) => setRecipe({ ...recipe, combine })} label={combineLabel} locked={!isChoice(mv.combine)} />
          <ChoiceRow<number>
            title="Chance"
            options={xOpts}
            value={recipe.chance.amount}
            onChange={(amount) => setRecipe({ ...recipe, chance: { ...recipe.chance, amount } })}
            label={(v) => `${v}%`}
            locked={!isChoice(mv.chance)}
          />
          {recipe.chance.amount > 0 && (
            <Button size="sm" onClick={() => setRecipe({ ...recipe, chance: { ...recipe.chance, seed: randomSeed() } })}>
              <DiceIcon size={14} /> Roll chance again
            </Button>
          )}
        </section>
      </div>
    </div>
  );
}
