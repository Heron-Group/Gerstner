import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  combineLabel,
  encodeRecipe,
  isChoice,
  moveChipLabel,
  optionsOf,
  placementLabel,
  randomSeed,
  seriesMoveVariants,
  type Combine,
  type Condition,
  type Placement,
  type Programme,
  type Recipe,
  type SeriesMove,
  type SeriesMoveType,
} from '../../engine';
import { MoveAnim } from '../components/anims';
import { Thumb } from '../components/Frame';
import { Chip, MOVE_INFO } from '../designer/MovesPanel';
import { Select } from '../designer/panels';
import { FieldRow } from '../fields';
import type { Palette } from '../hooks';
import { DiceIcon, LockIcon, PlusIcon } from '../icons';
import { EmptyState, SectionHeader, Tabs, cx } from '../primitives';
import { shortRecipe } from '../recipeText';
import { useUI } from '../uiStore';
import type { HistoryItem } from './InnovatorCanvas';

const TYPES: SeriesMoveType[] = ['reverse', 'swap', 'shift', 'zigzag', 'interleave'];

/** Left panel in innovator mode: Recipe and History tabs. */
export function RecipeBuilder({ programme, palette, recipe, setRecipe, history }: { programme: Programme; palette: Palette; recipe: Recipe; setRecipe: (r: Recipe) => void; history: HistoryItem[] }) {
  const tab = useUI((s) => s.innovatorLeft);
  const set = useUI((s) => s.set);
  return (
    <aside className="flex w-[260px] shrink-0 flex-col border-r border-border bg-panel">
      <Tabs
        tabs={[
          { id: 'recipe', label: 'Recipe' },
          { id: 'history', label: 'History' },
        ]}
        value={tab}
        onChange={(innovatorLeft) => set({ innovatorLeft })}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === 'recipe' ? (
          <RecipeTab programme={programme} palette={palette} recipe={recipe} setRecipe={setRecipe} />
        ) : (
          <HistoryTab programme={programme} palette={palette} recipe={recipe} setRecipe={setRecipe} history={history} />
        )}
      </div>
    </aside>
  );
}

function RecipeTab({ programme, palette, recipe, setRecipe }: { programme: Programme; palette: Palette; recipe: Recipe; setRecipe: (r: Recipe) => void }) {
  const variants = seriesMoveVariants(programme);
  const max = programme.moves.maxChainLength;
  const chain = recipe.seriesMoves;
  const full = chain.length >= max;
  const [popover, setPopover] = useState<SeriesMoveType | null>(null);
  const groupStep = useUI((s) => s.groupStep);
  const setUI = useUI((s) => s.set);
  const byType = TYPES.map((t) => [t, variants.filter((v) => v.type === t)] as const).filter(([, vs]) => vs.length > 0);
  const mv = programme.moves;

  const setChain = (seriesMoves: SeriesMove[]) => setRecipe({ ...recipe, seriesMoves });
  const add = (m: SeriesMove) => !full && setChain([...chain, m]);
  const moveTo = (from: number, to: number) => {
    if (to < 0 || to >= chain.length) return;
    const next = [...chain];
    const [m] = next.splice(from, 1);
    next.splice(to, 0, m);
    setChain(next);
  };
  const fullHint = `Your recipe is full (${max} move${max === 1 ? '' : 's'})`;
  const groupOpts = optionsOf(mv.groupStep);
  const step = groupStep !== null && groupOpts.includes(groupStep) ? groupStep : groupOpts[0];

  return (
    <div className="pb-4">
      {max > 0 && byType.length > 0 && (
        <>
          <SectionHeader>Moves</SectionHeader>
          <ul className="px-2">
            {byType.map(([t, vs]) => {
              const single = vs.length === 1 && vs[0].param === undefined;
              const Glyph = MOVE_INFO[t].glyph;
              return (
                <li key={t} className="relative">
                  <button
                    onClick={() => (single ? add(vs[0]) : setPopover(popover === t ? null : t))}
                    disabled={full}
                    title={full ? fullHint : `${MOVE_INFO[t].desc}${single ? ' Click to add.' : ' Click to choose.'}`}
                    aria-expanded={single ? undefined : popover === t}
                    className={cx('group flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-ui text-text hover:bg-hover disabled:cursor-not-allowed disabled:text-faint disabled:hover:bg-transparent', popover === t && 'bg-hover')}
                  >
                    <span className="text-muted">
                      <Glyph />
                    </span>
                    <span className="flex-1">{MOVE_INFO[t].title}</span>
                    {!single && <span className="text-ui-sm text-faint group-hover:hidden">{vs.length}</span>}
                    <span className="hidden text-muted group-hover:block group-disabled:hidden">
                      <PlusIcon />
                    </span>
                  </button>
                  {popover === t && !single && (
                    <MovePopover
                      type={t}
                      variants={vs}
                      palette={palette}
                      onPick={(m) => {
                        add(m);
                        setPopover(null);
                      }}
                      onClose={() => setPopover(null)}
                    />
                  )}
                </li>
              );
            })}
          </ul>

          <SectionHeader>
            Recipe · {chain.length}/{max}
          </SectionHeader>
          {chain.length === 0 ? (
            <EmptyState title="No moves yet">The series runs in its starting order. Add a move above.</EmptyState>
          ) : (
            <ol className="px-2" aria-label="Recipe moves, in order">
              {chain.map((m, i) => (
                <li
                  key={`${i}-${JSON.stringify(m)}`}
                  tabIndex={0}
                  aria-label={`${i + 1}. ${moveChipLabel(m)}`}
                  onKeyDown={(e) => {
                    if (e.altKey && e.key === 'ArrowUp') moveTo(i, i - 1);
                    if (e.altKey && e.key === 'ArrowDown') moveTo(i, i + 1);
                    if (e.key === 'Delete') setChain(chain.filter((_, k) => k !== i));
                  }}
                  className="group flex h-8 items-center gap-2 rounded-md px-2 text-ui text-text hover:bg-hover"
                >
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-active text-[10px] text-muted tabular-nums">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{moveChipLabel(m)}</span>
                  <span className="hidden gap-0.5 group-hover:flex group-focus-within:flex">
                    <RowButton label="Move earlier" onClick={() => moveTo(i, i - 1)} disabled={i === 0}>
                      ↑
                    </RowButton>
                    <RowButton label="Move later" onClick={() => moveTo(i, i + 1)} disabled={i === chain.length - 1}>
                      ↓
                    </RowButton>
                    <RowButton label="Remove" onClick={() => setChain(chain.filter((_, k) => k !== i))}>
                      ✕
                    </RowButton>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}

      <SectionHeader>Placing</SectionHeader>
      <div className="px-4">
        <ChoiceField<Placement> label="Placement" cond={mv.placement} value={recipe.placement} format={placementLabel} onChange={(placement) => setRecipe({ ...recipe, placement })} />
        <ChoiceField<Combine> label="Combine" cond={mv.combine} value={recipe.combine} format={combineLabel} onChange={(combine) => setRecipe({ ...recipe, combine })} />
        <ChipField label="Chance" cond={mv.chance} value={recipe.chance.amount} format={(v) => `${v}%`} onChange={(amount) => setRecipe({ ...recipe, chance: { ...recipe.chance, amount } })} />
        {recipe.chance.amount > 0 && (
          <FieldRow label="">
            <button onClick={() => setRecipe({ ...recipe, chance: { ...recipe.chance, seed: randomSeed() } })} className="flex h-6 items-center gap-1 rounded px-1.5 text-ui-sm text-muted hover:bg-hover hover:text-text" title="Roll chance again (R)">
              <DiceIcon /> Roll again
            </button>
          </FieldRow>
        )}
        <ChipField label="Group step" cond={mv.groupStep} value={step} format={(v) => `+${v}`} onChange={(g) => setUI({ groupStep: g })} />
      </div>
    </div>
  );
}

function MovePopover({ type, variants, palette, onPick, onClose }: { type: SeriesMoveType; variants: SeriesMove[]; palette: Palette; onPick: (m: SeriesMove) => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<SeriesMove | null>(null);
  useEffect(() => {
    const onDown = (e: PointerEvent) => ref.current && !ref.current.parentElement?.contains(e.target as Node) && onClose();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);
  return (
    <div ref={ref} role="dialog" aria-label={`${MOVE_INFO[type].title} options`} className="absolute top-8 right-2 left-2 z-30 space-y-2 rounded-md border border-border bg-panel p-2 shadow-lg">
      <MoveAnim palette={palette} move={hover ?? variants[0]} play={!!hover} height={14} />
      <div className="flex flex-wrap gap-1" role="group" aria-label={`${MOVE_INFO[type].title} options`}>
        {variants.map((v) => (
          <Chip key={JSON.stringify(v.param)} on={false} onClick={() => onPick(v)} onHover={(h) => setHover(h ? v : null)} title={`Add ${moveChipLabel(v).toLowerCase()}`}>
            {moveChipLabel(v).replace(/^\w+ /, '')}
          </Chip>
        ))}
      </div>
    </div>
  );
}

function LockedField({ children }: { children: ReactNode }) {
  return (
    <span className="flex h-6 min-w-0 flex-1 items-center gap-1 rounded bg-hover px-1.5 text-ui text-faint" title="Locked by the designer">
      <LockIcon />
      <span className="truncate">{children}</span>
    </span>
  );
}

function ChoiceField<T extends string>({ label, cond, value, format, onChange }: { label: string; cond: Condition<T>; value: T; format: (v: T) => string; onChange: (v: T) => void }) {
  return (
    <FieldRow label={label}>
      {isChoice(cond) ? (
        <Select label={label} value={value} options={optionsOf(cond).map((o) => ({ value: o, label: format(o) }))} onChange={onChange} />
      ) : (
        <LockedField>{format(value)}</LockedField>
      )}
    </FieldRow>
  );
}

function ChipField({ label, cond, value, format, onChange }: { label: string; cond: Condition<number>; value: number; format: (v: number) => string; onChange: (v: number) => void }) {
  return (
    <FieldRow label={label}>
      {isChoice(cond) ? (
        <div className="flex flex-wrap gap-1 py-0.5" role="radiogroup" aria-label={label}>
          {optionsOf(cond).map((o) => (
            <Chip key={o} on={o === value} onClick={() => onChange(o)}>
              {format(o)}
            </Chip>
          ))}
        </div>
      ) : (
        <LockedField>{format(value)}</LockedField>
      )}
    </FieldRow>
  );
}

function RowButton({ label, onClick, children, disabled }: { label: string; onClick: () => void; children: string; disabled?: boolean }) {
  return (
    <button title={label} aria-label={label} onClick={onClick} disabled={disabled} className="h-5 w-5 rounded text-ui-sm text-muted hover:bg-active hover:text-text disabled:opacity-30 disabled:hover:bg-transparent">
      {children}
    </button>
  );
}

/** This session's outcomes as rows of 48px thumbnails; click one to restore its recipe. */
function HistoryTab({ programme, palette, recipe, setRecipe, history }: { programme: Programme; palette: Palette; recipe: Recipe; setRecipe: (r: Recipe) => void; history: HistoryItem[] }) {
  const current = encodeRecipe(recipe);
  if (!history.length) return <EmptyState title="No outcomes yet">Outcomes you make in this session appear here. Click one to bring its recipe back.</EmptyState>;
  return (
    <ul className="space-y-1 px-2 pt-2 pb-4">
      {history.map((h, i) => (
        <li key={h.key}>
          <button
            onClick={() => setRecipe(h.recipe)}
            title={shortRecipe(h.recipe)}
            className={cx('flex w-full items-center gap-2 rounded-md p-1 text-left hover:bg-hover', h.key === current && 'bg-accent-soft')}
          >
            <span className={cx('flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-panel', h.key === current ? 'border-accent' : 'border-border')}>
              <Thumb outcome={h.outcome} programme={programme} palette={palette} width={40} />
            </span>
            <span className="min-w-0 flex-1">
              <span className={cx('block truncate text-ui', h.key === current ? 'text-accent' : 'text-text')}>{shortRecipe(h.recipe)}</span>
              <span className="block text-ui-sm text-faint">{i === 0 ? 'Latest' : `${i} earlier`}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
