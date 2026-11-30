import { useMemo, useState, type ReactNode } from 'react';
import {
  builtInPlacementsFor,
  COMBINES,
  combineLabel,
  customName,
  defaultOf,
  fix,
  isCustom,
  open,
  placementLabel,
  renderQuarter,
  defaultRecipe,
  safePlacementOrder,
  stepsFor,
  toggleOption,
  validateCustomPath,
  type Combine,
  type Condition,
  type Placement,
  type Programme,
  type SeriesMove,
  type SeriesMoveType,
} from '../../engine';
import { Chip, ChipRow, DotStepper, FixedOpenSwitch, MiniSwitch, Section } from '../components/controls';
import { CombineAnim, MoveAnim, PathAnim, usePlay } from '../components/anims';
import { CloseIcon, PlusIcon } from '../components/Icons';
import { PathDrawer } from '../components/PathDrawer';
import { SeriesStrip } from '../components/SeriesStrip';
import type { Palette } from '../hooks';
import { PanelIntro, type PanelProps } from './panels';
import styles from './moves.module.css';

type Moves = Programme['moves'];
type CondKey = 'placement' | 'combine' | 'chance' | 'groupStep';

export const MOVE_INFO: Record<SeriesMoveType, { title: string; desc: string }> = {
  reverse: { title: 'Reverse', desc: 'Run the series backwards.' },
  swap: { title: 'Swap', desc: 'Exchange two steps. You choose which pairs.' },
  shift: { title: 'Shift', desc: 'Move every step along, wrapping round the end.' },
  zigzag: { title: 'Zigzag', desc: 'Grow outwards from a centre step, alternately left and right.' },
  interleave: { title: 'Interleave', desc: 'First, last, second, second-last… folding the ends together.' },
};

export const PLACEMENT_DESC: Record<string, string> = {
  rows: 'Row by row, left to right.',
  fold: 'Rows that turn back on themselves, an unbroken hinge.',
  spiral: 'Clockwise, inwards from the top-left corner.',
  magic: 'Dürer’s magic square: every row, column and diagonal balances.',
};

export const COMBINE_DESC: Record<Combine, string> = {
  repeat: 'The same quarter four times.',
  mirror: 'Quarters reflected across the middle lines.',
  rotate: 'Each quarter turned a further 90°: a pinwheel.',
  negative: 'Two opposite quarters use the series inverted.',
};

// ---- Series move cards ---------------------------------------------------

function SeriesMoveCard({ type, programme, update, palette }: { type: SeriesMoveType; programme: Programme; update: PanelProps['update']; palette: Palette }) {
  const [play, handlers] = usePlay();
  const [preview, setPreview] = useState<SeriesMove | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  const steps = stepsFor(programme.field.size);
  const cfg = programme.moves.series[type];
  const allowed = cfg.allowed;
  const setSeriesMove = (patch: object) =>
    update((p) => ({ ...p, moves: { ...p.moves, series: { ...p.moves.series, [type]: { ...p.moves.series[type], ...patch } } } }));

  const s = programme.moves.series;
  const sample: SeriesMove =
    preview ??
    (type === 'swap'
      ? { type, param: s.swap.pairs[0] ?? [0, steps - 1] }
      : type === 'shift'
        ? { type, param: s.shift.amounts[0] ?? Math.max(1, steps / 4) }
        : type === 'zigzag'
          ? { type, param: s.zigzag.centres[0] ?? 0 }
          : { type });

  let params: ReactNode = null;
  if (type === 'shift') {
    params = (
      <>
        <div className={styles.paramLabel}>Shift amounts innovators may use</div>
        <ChipRow label="Shift amounts">
          {Array.from({ length: steps - 1 }, (_, i) => i + 1).map((n) => {
            const on = s.shift.amounts.includes(n);
            return (
              <span key={n} onMouseEnter={() => setPreview({ type, param: n })} onMouseLeave={() => setPreview(null)}>
                <Chip on={on} onClick={() => setSeriesMove({ amounts: on ? s.shift.amounts.filter((x) => x !== n) : [...s.shift.amounts, n].sort((a, b) => a - b) })}>
                  {n}
                </Chip>
              </span>
            );
          })}
        </ChipRow>
      </>
    );
  } else if (type === 'zigzag') {
    params = (
      <>
        <div className={styles.paramLabel}>Centres the zigzag may grow from</div>
        <ChipRow label="Zigzag centres">
          {Array.from({ length: steps }, (_, i) => i).map((c) => {
            const on = s.zigzag.centres.includes(c);
            return (
              <span key={c} onMouseEnter={() => setPreview({ type, param: c })} onMouseLeave={() => setPreview(null)}>
                <Chip on={on} onClick={() => setSeriesMove({ centres: on ? s.zigzag.centres.filter((x) => x !== c) : [...s.zigzag.centres, c].sort((a, b) => a - b) })}>
                  <span className={styles.chipDot} style={{ background: palette.hex[c] }} />
                  {c + 1}
                </Chip>
              </span>
            );
          })}
        </ChipRow>
      </>
    );
  } else if (type === 'swap') {
    const pairs = s.swap.pairs;
    const onSwatch = (i: number) => {
      if (pick === null) return setPick(i);
      if (pick === i) return setPick(null);
      const pair: [number, number] = [Math.min(pick, i), Math.max(pick, i)];
      if (!pairs.some(([a, b]) => a === pair[0] && b === pair[1])) setSeriesMove({ pairs: [...pairs, pair] });
      setPick(null);
    };
    params = (
      <>
        <div className={styles.paramLabel}>{pick === null ? 'Click two steps to add a pair' : `Now click the step to swap with ${pick + 1}`}</div>
        <SeriesStrip palette={palette} labels="number" height={26} selected={pick === null ? [] : [pick]} onSwatch={onSwatch} label="Pick steps to swap" />
        <ChipRow label="Swap pairs">
          {pairs.length === 0 && <span className={styles.none}>No pairs yet.</span>}
          {pairs.map(([a, b]) => (
            <span key={`${a}-${b}`} onMouseEnter={() => setPreview({ type, param: [a, b] })} onMouseLeave={() => setPreview(null)}>
              <Chip on kind="action" onClick={() => setSeriesMove({ pairs: pairs.filter(([x, y]) => !(x === a && y === b)) })} title="Remove this pair">
                {a + 1}↔{b + 1} <CloseIcon size={10} />
              </Chip>
            </span>
          ))}
        </ChipRow>
      </>
    );
  }

  return (
    <div className={`${styles.card} ${allowed ? '' : styles.cardOff}`} {...handlers}>
      <div className={styles.cardHead}>
        <div>
          <div className={styles.cardTitle}>{MOVE_INFO[type].title}</div>
          <div className={styles.cardDesc}>{MOVE_INFO[type].desc}</div>
        </div>
        <MiniSwitch label={`Allow ${MOVE_INFO[type].title}`} checked={allowed} onChange={(v) => setSeriesMove({ allowed: v })} />
      </div>
      <button type="button" className={styles.animBtn} aria-label={`Play ${MOVE_INFO[type].title}`}>
        <MoveAnim palette={palette} move={sample} play={play || !!preview} />
      </button>
      {allowed && params && <div className={styles.params}>{params}</div>}
    </div>
  );
}

// ---- Option cards (placement / combine) ---------------------------------

function OptionCard({
  title,
  desc,
  mode,
  selected,
  isDefault,
  onSelect,
  onMakeDefault,
  preview,
  extra,
  invalid,
}: {
  title: string;
  desc: string;
  mode: 'fixed' | 'open';
  selected: boolean;
  isDefault: boolean;
  onSelect: () => void;
  onMakeDefault: () => void;
  preview: (play: boolean) => ReactNode;
  extra?: ReactNode;
  invalid?: string | null;
}) {
  const [play, handlers] = usePlay();
  return (
    <div className={`${styles.optCard} ${selected ? styles.optOn : ''} ${invalid ? styles.optInvalid : ''}`} {...handlers}>
      <div className={styles.optPreview}>{preview(play)}</div>
      <div className={styles.optBody}>
        <div className={styles.optHead}>
          <span className={styles.cardTitle}>{title}</span>
          {mode === 'fixed' ? (
            <input type="radio" className={styles.radio} checked={selected} onChange={onSelect} aria-label={`Use ${title}`} />
          ) : (
            <MiniSwitch label={`Allow ${title}`} checked={selected} onChange={onSelect} />
          )}
        </div>
        <div className={styles.cardDesc}>{desc}</div>
        {invalid && <div className={styles.invalid}>{invalid}</div>}
        {mode === 'open' && selected && (
          <button type="button" className={`${styles.defaultBtn} ${isDefault ? styles.defaultOn : ''}`} onClick={onMakeDefault} aria-pressed={isDefault}>
            {isDefault ? '★ Innovators start here' : '☆ Start here'}
          </button>
        )}
        {extra}
      </div>
    </div>
  );
}

function useCondition<T>(update: PanelProps['update'], key: CondKey) {
  const set = (fn: (c: Condition<T>) => Condition<T>) =>
    update((p) => ({ ...p, moves: { ...p.moves, [key]: fn(p.moves[key] as unknown as Condition<T>) } as Moves }));
  return {
    setMode: (mode: 'fixed' | 'open') => set((c) => (mode === 'fixed' ? fix(c) : open(c))),
    select: (value: T) => set((c) => (c.mode === 'fixed' ? { mode: 'fixed', value } : toggleOption(c, value))),
    makeDefault: (value: T) => set((c) => (c.mode === 'open' ? { ...c, default: value } : c)),
  };
}

const isSelected = <T,>(c: Condition<T>, v: T) => (c.mode === 'fixed' ? c.value === v : c.options.includes(v));
const isDefaultOf = <T,>(c: Condition<T>, v: T) => c.mode === 'open' && defaultOf(c) === v;

// ---- The panel -----------------------------------------------------------

export function MovesPanel({ programme, update, palette, issues }: PanelProps) {
  const mv = programme.moves;
  const m = programme.field.size / 2;
  const steps = stepsFor(programme.field.size);
  const placement = useCondition<Placement>(update, 'placement');
  const combine = useCondition<Combine>(update, 'combine');
  const chance = useCondition<number>(update, 'chance');
  const groupStep = useCondition<number>(update, 'groupStep');
  const [drawing, setDrawing] = useState<{ name: string; path: number[]; original?: string } | null>(null);
  const quarter = useMemo(() => renderQuarter(programme, { ...defaultRecipe(programme), placement: 'spiral' }), [programme]);
  const moveIssues = issues.filter((i) => i.panel === 'moves');

  const customNames = Object.keys(mv.customPaths);
  const placements: Placement[] = [...builtInPlacementsFor(m), ...customNames.map((n) => `custom:${n}` as Placement)];
  // Keep a no-longer-available magic option visible so it can be unticked.
  if (m !== 4 && (mv.placement.mode === 'fixed' ? mv.placement.value === 'magic' : mv.placement.options.includes('magic'))) placements.splice(3, 0, 'magic');

  const savePath = (name: string, path: number[], original?: string) =>
    update((p) => {
      const customPaths = { ...p.moves.customPaths };
      if (original && original !== name) delete customPaths[original];
      customPaths[name] = path;
      const rename = (x: Placement): Placement => (original && x === `custom:${original}` ? `custom:${name}` : x);
      let pl = p.moves.placement;
      pl = pl.mode === 'fixed' ? { mode: 'fixed', value: rename(pl.value) } : { mode: 'open', options: pl.options.map(rename), default: rename(pl.default) };
      // A brand-new path is selected straight away.
      if (!original) {
        const v: Placement = `custom:${name}`;
        pl = pl.mode === 'fixed' ? { mode: 'fixed', value: v } : { ...pl, options: [...pl.options, v] };
      }
      return { ...p, moves: { ...p.moves, customPaths, placement: pl } };
    });

  const deletePath = (name: string) =>
    update((p) => {
      const customPaths = { ...p.moves.customPaths };
      delete customPaths[name];
      const v: Placement = `custom:${name}`;
      let pl = p.moves.placement;
      if (pl.mode === 'fixed' && pl.value === v) pl = { mode: 'fixed', value: 'rows' };
      if (pl.mode === 'open') {
        const options = pl.options.filter((o) => o !== v);
        pl = { mode: 'open', options, default: pl.default === v ? (options[0] ?? 'rows') : pl.default };
      }
      return { ...p, moves: { ...p.moves, customPaths, placement: pl } };
    });

  const nextPathName = () => {
    let i = customNames.length + 1;
    while (customNames.includes(`Path ${i}`)) i++;
    return `Path ${i}`;
  };

  const chanceValues = [0, 10, 25, 50, 100];
  const groupValues = [...new Set([1, 2, 3, 4, Math.floor(steps / 4), Math.floor(steps / 2)])].filter((v) => v >= 1 && v < steps).sort((a, b) => a - b);

  return (
    <>
      <PanelIntro id="moves" />
      {moveIssues.length > 0 && (
        <div className={styles.issues} role="status">
          {moveIssues.map((i) => (
            <p key={i.code + i.message} className={i.level === 'error' ? styles.issueErr : styles.issueWarn}>
              {i.message}
            </p>
          ))}
        </div>
      )}

      <Section title="Series moves" hint="Moves that reorder the series before it’s placed. Hover a card to see the move play.">
        <div className={styles.cards}>
          {(['reverse', 'swap', 'shift', 'zigzag', 'interleave'] as SeriesMoveType[]).map((t) => (
            <SeriesMoveCard key={t} type={t} programme={programme} update={update} palette={palette} />
          ))}
        </div>
        <DotStepper label="Max moves in a recipe" value={mv.maxChainLength} min={0} max={8} onChange={(n) => update((p) => ({ ...p, moves: { ...p.moves, maxChainLength: n } }))} />
      </Section>

      <Section title="Placement" hint="How the series fills each quarter." aside={<FixedOpenSwitch label="Placement" mode={mv.placement.mode} onChange={placement.setMode} />}>
        <div className={styles.optGrid}>
          {placements.map((pl) => {
            const custom = isCustom(pl);
            const name = custom ? customName(pl) : '';
            const path = custom ? mv.customPaths[name] : undefined;
            const invalid = pl === 'magic' && m !== 4 ? 'Needs a 4×4 quarter (8×8 field). Untick it.' : custom && path ? (validateCustomPath(path, m) ? `Drawn for a different size. Redraw it for ${m}×${m}.` : null) : null;
            return (
              <OptionCard
                key={pl}
                title={placementLabel(pl)}
                desc={custom ? 'Your own path.' : PLACEMENT_DESC[pl]}
                mode={mv.placement.mode}
                selected={isSelected(mv.placement, pl)}
                isDefault={isDefaultOf(mv.placement, pl)}
                onSelect={() => placement.select(pl)}
                onMakeDefault={() => placement.makeDefault(pl)}
                invalid={invalid}
                preview={(play) => <PathAnim m={m} order={safePlacementOrder(pl, m, mv.customPaths)} palette={palette} play={play} />}
                extra={
                  custom && (
                    <div className={styles.pathTools}>
                      <button type="button" onClick={() => setDrawing({ name, path: invalid ? [] : [...(path ?? [])], original: name })}>
                        Redraw
                      </button>
                      <button type="button" onClick={() => deletePath(name)}>
                        Delete
                      </button>
                    </div>
                  )
                }
              />
            );
          })}
          <button type="button" className={styles.addCard} onClick={() => setDrawing({ name: nextPathName(), path: [] })}>
            <PlusIcon size={18} />
            <span>Custom path</span>
            <small>Draw your own route through a quarter</small>
          </button>
        </div>
      </Section>

      <Section title="Combining quarters" hint="How the four quarters meet." aside={<FixedOpenSwitch label="Combining" mode={mv.combine.mode} onChange={combine.setMode} />}>
        <div className={styles.optGrid}>
          {COMBINES.map((c) => (
            <OptionCard
              key={c}
              title={combineLabel(c)}
              desc={COMBINE_DESC[c]}
              mode={mv.combine.mode}
              selected={isSelected(mv.combine, c)}
              isDefault={isDefaultOf(mv.combine, c)}
              onSelect={() => combine.select(c)}
              onMakeDefault={() => combine.makeDefault(c)}
              preview={(play) => <CombineAnim quarter={quarter} m={m} palette={palette} combine={c} play={play} />}
            />
          ))}
        </div>
      </Section>

      <Section title="Chance" hint="Shuffles a share of the pieces among themselves. Piece counts never change." aside={<FixedOpenSwitch label="Chance" mode={mv.chance.mode} onChange={chance.setMode} />}>
        <ChipRow label="Chance amounts">
          {chanceValues.map((v) => (
            <Chip key={v} kind={mv.chance.mode === 'fixed' ? 'radio' : 'toggle'} on={isSelected(mv.chance, v)} onClick={() => chance.select(v)}>
              {v}%
            </Chip>
          ))}
        </ChipRow>
        <p className={styles.note}>{mv.chance.mode === 'fixed' ? 'Innovators always get this amount.' : 'Innovators may pick any amount you tick.'}</p>
      </Section>

      <Section title="Group step" hint="In group view, each outcome’s colours move this many steps along the series." aside={<FixedOpenSwitch label="Group step" mode={mv.groupStep.mode} onChange={groupStep.setMode} />}>
        <ChipRow label="Group steps">
          {groupValues.map((v) => (
            <Chip key={v} kind={mv.groupStep.mode === 'fixed' ? 'radio' : 'toggle'} on={isSelected(mv.groupStep, v)} onClick={() => groupStep.select(v)}>
              {v}
            </Chip>
          ))}
        </ChipRow>
      </Section>

      {drawing && (
        <PathDrawer
          m={m}
          palette={palette}
          initialName={drawing.name}
          initialPath={drawing.path}
          takenNames={customNames}
          onClose={() => setDrawing(null)}
          onSave={(name, path) => {
            savePath(name, path, drawing.original);
            setDrawing(null);
          }}
        />
      )}
    </>
  );
}
