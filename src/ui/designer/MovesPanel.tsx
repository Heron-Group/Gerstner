import { useMemo, useState, type ReactNode } from 'react';
import {
  builtInPlacementsFor,
  COMBINES,
  combineLabel,
  customName,
  defaultOf,
  defaultRecipe,
  fix,
  isCustom,
  open,
  placementLabel,
  renderQuarter,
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
import { CombineAnim, MoveAnim, PathAnim, usePlay } from '../components/anims';
import { SeriesStrip } from '../components/SeriesStrip';
import { FieldRow, NumberField, Segmented } from '../fields';
import type { Palette } from '../hooks';
import { InterleaveGlyph, ReverseGlyph, ShiftGlyph, SwapGlyph, ZigzagGlyph } from '../icons';
import { SectionHeader, Toggle, cx } from '../primitives';
import { useUI } from '../uiStore';
import { Rows, type PanelProps } from './panels';
import { deletePath, nextPathName } from './paths';

type Moves = Programme['moves'];
type CondKey = 'placement' | 'combine' | 'chance' | 'groupStep';

export const MOVE_INFO: Record<SeriesMoveType, { title: string; desc: string; glyph: () => ReactNode }> = {
  reverse: { title: 'Reverse', desc: 'Run the series backwards.', glyph: ReverseGlyph },
  swap: { title: 'Swap', desc: 'Exchange two steps. You choose which pairs.', glyph: SwapGlyph },
  shift: { title: 'Shift', desc: 'Move every step along, wrapping round the end.', glyph: ShiftGlyph },
  zigzag: { title: 'Zigzag', desc: 'Grow outwards from a centre step, alternately left and right.', glyph: ZigzagGlyph },
  interleave: { title: 'Interleave', desc: 'First, last, second, second-last…, folding the ends together.', glyph: InterleaveGlyph },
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

/** A 24px chip: accent text on accent-soft when chosen. */
export function Chip({ on, onClick, children, title, onHover }: { on: boolean; onClick: () => void; children: ReactNode; title?: string; onHover?: (h: boolean) => void }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      title={title}
      onMouseEnter={() => onHover?.(true)}
      onMouseLeave={() => onHover?.(false)}
      className={cx('flex h-6 min-w-6 items-center justify-center gap-1 rounded px-1.5 text-ui-sm tabular-nums', on ? 'bg-accent-soft text-accent' : 'bg-hover text-muted hover:text-text')}
    >
      {children}
    </button>
  );
}

// ---- Series moves ----------------------------------------------------------

function sampleMove(p: Programme, type: SeriesMoveType): SeriesMove {
  const s = p.moves.series;
  const steps = stepsFor(p.field.size);
  if (type === 'swap') return { type, param: s.swap.pairs[0] ?? [0, steps - 1] };
  if (type === 'shift') return { type, param: s.shift.amounts[0] ?? Math.max(1, steps / 4) };
  if (type === 'zigzag') return { type, param: s.zigzag.centres[0] ?? 0 };
  return { type };
}

function paramSummary(p: Programme, type: SeriesMoveType): string {
  const s = p.moves.series;
  if (!s[type].allowed) return '';
  if (type === 'swap') return `${s.swap.pairs.length} pair${s.swap.pairs.length === 1 ? '' : 's'}`;
  if (type === 'shift') return `${s.shift.amounts.length} amount${s.shift.amounts.length === 1 ? '' : 's'}`;
  if (type === 'zigzag') return `${s.zigzag.centres.length} centre${s.zigzag.centres.length === 1 ? '' : 's'}`;
  return '';
}

function SeriesMoveRow({ type, programme, update, palette, expanded, onExpand }: { type: SeriesMoveType; programme: Programme; update: PanelProps['update']; palette: Palette; expanded: boolean; onExpand: () => void }) {
  const [play, handlers] = usePlay();
  const [preview, setPreview] = useState<SeriesMove | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  const steps = stepsFor(programme.field.size);
  const s = programme.moves.series;
  const allowed = s[type].allowed;
  const info = MOVE_INFO[type];
  const Glyph = info.glyph;
  const setMove = (patch: object) => update((p) => ({ ...p, moves: { ...p.moves, series: { ...p.moves.series, [type]: { ...p.moves.series[type], ...patch } } } }));
  const hover = (m: SeriesMove) => (h: boolean) => setPreview(h ? m : null);

  let params: ReactNode = null;
  if (type === 'shift') {
    params = (
      <div className="flex flex-wrap gap-1" role="group" aria-label="Shift amounts">
        {Array.from({ length: steps - 1 }, (_, i) => i + 1).map((n) => {
          const on = s.shift.amounts.includes(n);
          return (
            <Chip key={n} on={on} onHover={hover({ type, param: n })} onClick={() => setMove({ amounts: on ? s.shift.amounts.filter((x) => x !== n) : [...s.shift.amounts, n].sort((a, b) => a - b) })}>
              {n}
            </Chip>
          );
        })}
      </div>
    );
  } else if (type === 'zigzag') {
    params = (
      <div className="flex flex-wrap gap-1" role="group" aria-label="Zigzag centres">
        {Array.from({ length: steps }, (_, c) => {
          const on = s.zigzag.centres.includes(c);
          return (
            <Chip key={c} on={on} onHover={hover({ type, param: c })} onClick={() => setMove({ centres: on ? s.zigzag.centres.filter((x) => x !== c) : [...s.zigzag.centres, c].sort((a, b) => a - b) })}>
              <span className="h-2 w-2 rounded-sm" style={{ background: palette.hex[c] }} />
              {c + 1}
            </Chip>
          );
        })}
      </div>
    );
  } else if (type === 'swap') {
    const pairs = s.swap.pairs;
    const onSwatch = (i: number) => {
      if (pick === null) return setPick(i);
      if (pick === i) return setPick(null);
      const pair: [number, number] = [Math.min(pick, i), Math.max(pick, i)];
      if (!pairs.some(([a, b]) => a === pair[0] && b === pair[1])) setMove({ pairs: [...pairs, pair] });
      setPick(null);
    };
    params = (
      <>
        <div className="text-ui-sm text-faint">{pick === null ? 'Click two steps to add a pair' : `Now the step to swap with ${pick + 1}`}</div>
        <SeriesStrip palette={palette} height={20} selected={pick === null ? [] : [pick]} onSwatch={onSwatch} label="Pick steps to swap" />
        <div className="flex flex-wrap gap-1" role="group" aria-label="Swap pairs">
          {pairs.length === 0 && <span className="text-ui-sm text-faint">No pairs yet</span>}
          {pairs.map(([a, b]) => (
            <Chip key={`${a}-${b}`} on onHover={hover({ type, param: [a, b] })} onClick={() => setMove({ pairs: pairs.filter(([x, y]) => !(x === a && y === b)) })} title="Remove this pair">
              {a + 1}↔{b + 1} ✕
            </Chip>
          ))}
        </div>
      </>
    );
  }

  return (
    <div className={cx('rounded-md', expanded && 'bg-hover/40')} {...handlers}>
      <div onClick={onExpand} className={cx('flex h-8 cursor-pointer items-center gap-2 rounded-md pl-2 text-ui', expanded ? 'text-text' : 'text-text hover:bg-hover')} aria-expanded={expanded}>
        <span className={allowed ? 'text-text' : 'text-faint'}>
          <Glyph />
        </span>
        <span className={cx('flex-1 truncate', !allowed && 'text-muted')} title={info.desc}>
          {info.title}
        </span>
        <span className="text-ui-sm text-faint">{paramSummary(programme, type)}</span>
        <div onClick={(e) => e.stopPropagation()}>
          <Toggle label="Allowed" checked={allowed} onChange={() => setMove({ allowed: !allowed })} />
        </div>
      </div>
      {expanded && (
        <div className="space-y-2 px-2 pt-1 pb-3">
          <MoveAnim palette={palette} move={preview ?? sampleMove(programme, type)} play={play || !!preview} height={20} />
          <div className="text-ui-sm text-muted">{info.desc}</div>
          {allowed && params}
        </div>
      )}
    </div>
  );
}

// ---- Option rows (placement, combine, chance, group step) ------------------

function OptionRow({
  label,
  desc,
  mode,
  selected,
  isDefault,
  onSelect,
  onDefault,
  thumb,
  invalid,
  actions,
}: {
  label: string;
  desc?: string;
  mode: 'fixed' | 'open';
  selected: boolean;
  isDefault: boolean;
  onSelect: () => void;
  onDefault: () => void;
  thumb?: (play: boolean) => ReactNode;
  invalid?: string | null;
  actions?: ReactNode;
}) {
  const [play, handlers] = usePlay();
  const stop = (e: { stopPropagation: () => void; preventDefault: () => void }) => {
    e.stopPropagation();
    e.preventDefault();
  };
  return (
    <label {...handlers} className={cx('group flex cursor-pointer items-center gap-2 rounded-md px-2 text-ui hover:bg-hover', thumb ? 'h-10' : 'h-8')} title={desc}>
      {thumb?.(play)}
      <span className="min-w-0 flex-1">
        <span className={cx('block truncate', selected ? 'text-text' : 'text-muted')}>{label}</span>
        {invalid && <span className="block truncate text-ui-sm text-error">{invalid}</span>}
      </span>
      {mode === 'open' && selected && (
        <button
          onClick={(e) => {
            stop(e);
            onDefault();
          }}
          title="Innovators start with this option"
          className={cx('h-5 rounded px-1 text-ui-sm', isDefault ? 'text-accent' : 'hidden text-faint group-hover:block hover:text-text')}
        >
          {isDefault ? 'Default' : 'Make default'}
        </button>
      )}
      {actions && (
        <span className="hidden gap-0.5 group-hover:flex" onClick={stop}>
          {actions}
        </span>
      )}
      <input type={mode === 'open' ? 'checkbox' : 'radio'} checked={selected} onChange={onSelect} aria-label={`${mode === 'open' ? 'Allow' : 'Use'} ${label}`} className="h-3.5 w-3.5 shrink-0 cursor-pointer accent-accent" />
    </label>
  );
}

function RowAction({ label, onClick, children }: { label: string; onClick: () => void; children: string }) {
  return (
    <button title={label} aria-label={label} onClick={onClick} className="h-5 w-5 rounded text-ui-sm text-muted hover:bg-active hover:text-text">
      {children}
    </button>
  );
}

function useCondition<T>(update: PanelProps['update'], key: CondKey) {
  const set = (fn: (c: Condition<T>) => Condition<T>) => update((p) => ({ ...p, moves: { ...p.moves, [key]: fn(p.moves[key] as unknown as Condition<T>) } as Moves }));
  return {
    setMode: (mode: 'fixed' | 'open') => set((c) => (mode === 'fixed' ? fix(c) : open(c))),
    select: (value: T) => set((c) => (c.mode === 'fixed' ? { mode: 'fixed', value } : toggleOption(c, value))),
    makeDefault: (value: T) => set((c) => (c.mode === 'open' ? { ...c, default: value } : c)),
  };
}

const isSelected = <T,>(c: Condition<T>, v: T) => (c.mode === 'fixed' ? c.value === v : c.options.includes(v));
const isDefaultOf = <T,>(c: Condition<T>, v: T) => c.mode === 'open' && defaultOf(c) === v;

function StateRow({ mode, onChange }: { mode: 'fixed' | 'open'; onChange: (m: 'fixed' | 'open') => void }) {
  return (
    <FieldRow label="State">
      <Segmented
        value={mode === 'fixed' ? 'locked' : 'set'}
        options={[
          { value: 'locked', label: 'Locked' },
          { value: 'set', label: 'Set' },
        ]}
        onChange={(v) => onChange(v === 'locked' ? 'fixed' : 'open')}
      />
    </FieldRow>
  );
}

// ---- The panel -------------------------------------------------------------

export function MovesPanel({ programme, update, palette }: PanelProps) {
  const mv = programme.moves;
  const m = programme.field.size / 2;
  const steps = stepsFor(programme.field.size);
  const placement = useCondition<Placement>(update, 'placement');
  const combine = useCondition<Combine>(update, 'combine');
  const chance = useCondition<number>(update, 'chance');
  const groupStep = useCondition<number>(update, 'groupStep');
  const [expanded, setExpanded] = useState<SeriesMoveType | null>(null);
  const quarter = useMemo(() => renderQuarter(programme, { ...defaultRecipe(programme), placement: 'spiral' }), [programme]);
  const startDrawing = (name: string, path: number[], original?: string) => useUI.getState().set({ drawing: { name, path, original }, designerView: 'frame' });

  const customNames = Object.keys(mv.customPaths);
  const placements: Placement[] = [...builtInPlacementsFor(m), ...customNames.map((n) => `custom:${n}` as Placement)];
  // Keep an unavailable magic option visible so it can be unticked.
  if (m !== 4 && (mv.placement.mode === 'fixed' ? mv.placement.value === 'magic' : mv.placement.options.includes('magic'))) placements.splice(3, 0, 'magic');

  const chanceValues = [0, 10, 25, 50, 100];
  const groupValues = [...new Set([1, 2, 3, 4, Math.floor(steps / 4), Math.floor(steps / 2)])].filter((v) => v >= 1 && v < steps).sort((a, b) => a - b);

  return (
    <>
      <section id="moves-series">
        <SectionHeader>Series moves</SectionHeader>
        <Rows>
          {(['reverse', 'swap', 'shift', 'zigzag', 'interleave'] as SeriesMoveType[]).map((t) => (
            <div key={t} className="-mx-2">
              <SeriesMoveRow type={t} programme={programme} update={update} palette={palette} expanded={expanded === t} onExpand={() => setExpanded(expanded === t ? null : t)} />
            </div>
          ))}
          <NumberField label="Max moves" title="Max moves in a recipe" value={mv.maxChainLength} integer min={0} max={8} onChange={(n) => update((p) => ({ ...p, moves: { ...p.moves, maxChainLength: n } }), 'maxChain')} />
        </Rows>
      </section>

      <section id="moves-placement">
        <SectionHeader>Placement</SectionHeader>
        <Rows>
          <StateRow mode={mv.placement.mode} onChange={placement.setMode} />
          <div className="-mx-2">
            {placements.map((pl) => {
              const custom = isCustom(pl);
              const name = custom ? customName(pl) : '';
              const path = custom ? mv.customPaths[name] : undefined;
              const invalid = pl === 'magic' && m !== 4 ? 'Needs a 4×4 quarter: untick it' : custom && path && validateCustomPath(path, m) ? `Drawn for another size: redraw for ${m}×${m}` : null;
              return (
                <OptionRow
                  key={pl}
                  label={placementLabel(pl)}
                  desc={custom ? 'Your own path' : PLACEMENT_DESC[pl]}
                  mode={mv.placement.mode}
                  selected={isSelected(mv.placement, pl)}
                  isDefault={isDefaultOf(mv.placement, pl)}
                  onSelect={() => placement.select(pl)}
                  onDefault={() => placement.makeDefault(pl)}
                  invalid={invalid}
                  thumb={(play) => <PathAnim m={m} order={safePlacementOrder(pl, m, mv.customPaths)} palette={palette} play={play} size={32} />}
                  actions={
                    custom && (
                      <>
                        <RowAction label="Redraw on the canvas" onClick={() => startDrawing(name, invalid ? [] : [...(path ?? [])], name)}>
                          ✎
                        </RowAction>
                        <RowAction label="Delete path" onClick={() => update((p) => deletePath(p, name))}>
                          ✕
                        </RowAction>
                      </>
                    )
                  }
                />
              );
            })}
          </div>
          <button onClick={() => startDrawing(nextPathName(programme), [])} className="mt-1 h-6 rounded px-1.5 text-ui-sm text-muted hover:bg-hover hover:text-text" title="Draw your own route through a quarter, on the canvas">
            + Draw a path
          </button>
        </Rows>
      </section>

      <section id="moves-combine">
        <SectionHeader>Combine quarters</SectionHeader>
        <Rows>
          <StateRow mode={mv.combine.mode} onChange={combine.setMode} />
          <div className="-mx-2">
            {COMBINES.map((c) => (
              <OptionRow
                key={c}
                label={combineLabel(c)}
                desc={COMBINE_DESC[c]}
                mode={mv.combine.mode}
                selected={isSelected(mv.combine, c)}
                isDefault={isDefaultOf(mv.combine, c)}
                onSelect={() => combine.select(c)}
                onDefault={() => combine.makeDefault(c)}
                thumb={(play) => <CombineAnim quarter={quarter} m={m} palette={palette} combine={c} play={play} size={32} />}
              />
            ))}
          </div>
        </Rows>
      </section>

      <section id="moves-chance">
        <SectionHeader>Chance</SectionHeader>
        <Rows>
          <StateRow mode={mv.chance.mode} onChange={chance.setMode} />
          <div className="-mx-2">
            {chanceValues.map((v) => (
              <OptionRow
                key={v}
                label={v === 0 ? '0% · no chance' : `${v}% of pieces shuffled`}
                mode={mv.chance.mode}
                selected={isSelected(mv.chance, v)}
                isDefault={isDefaultOf(mv.chance, v)}
                onSelect={() => chance.select(v)}
                onDefault={() => chance.makeDefault(v)}
              />
            ))}
          </div>
        </Rows>
      </section>

      <section id="moves-group">
        <SectionHeader>Group step</SectionHeader>
        <Rows className="pb-6">
          <StateRow mode={mv.groupStep.mode} onChange={groupStep.setMode} />
          <div className="-mx-2">
            {groupValues.map((v) => (
              <OptionRow
                key={v}
                label={`+${v} step${v === 1 ? '' : 's'} per picture`}
                mode={mv.groupStep.mode}
                selected={isSelected(mv.groupStep, v)}
                isDefault={isDefaultOf(mv.groupStep, v)}
                onSelect={() => groupStep.select(v)}
                onDefault={() => groupStep.makeDefault(v)}
              />
            ))}
          </div>
        </Rows>
      </section>
    </>
  );
}
