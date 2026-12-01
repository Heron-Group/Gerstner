import { combineLabel, customName, isChoice, isCustom, optionsOf, placementLabel, seriesMoveVariants, seriesNoun, type Programme, type SeriesMove, type SeriesMoveType } from '../../engine';
import { StateBadge, type BadgeState } from '../badges';
import { BeforeAfter } from '../components/anims';
import { SeriesRing, SeriesStrip } from '../components/SeriesStrip';
import { MOVE_INFO, COMBINE_DESC, PLACEMENT_DESC } from '../designer/MovesPanel';
import type { Palette } from '../hooks';
import { EmptyState, SectionHeader, Tabs } from '../primitives';
import { useUI } from '../uiStore';

/** Right panel in innovator mode: the programme (read-only) and a Learn tab. */
export function ProgrammeCard({ programme, palette }: { programme: Programme; palette: Palette }) {
  const tab = useUI((s) => s.innovatorRight);
  const set = useUI((s) => s.set);
  return (
    <aside className="flex w-[300px] shrink-0 flex-col border-l border-border bg-panel">
      <Tabs
        tabs={[
          { id: 'programme', label: 'Programme' },
          { id: 'learn', label: 'Learn' },
        ]}
        value={tab}
        onChange={(innovatorRight) => set({ innovatorRight })}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">{tab === 'programme' ? <ProgrammeTab programme={programme} palette={palette} /> : <LearnTab programme={programme} palette={palette} />}</div>
    </aside>
  );
}

export function ProgrammeTab({ programme, palette }: { programme: Programme; palette: Palette }) {
  const n = programme.field.size;
  const mv = programme.moves;
  const state = (c: Parameters<typeof isChoice>[0]): BadgeState => (isChoice(c) ? 'set' : 'locked');
  const value = <T,>(c: { mode: 'fixed'; value: T } | { mode: 'open'; options: T[]; default: T }, f: (v: T) => string) =>
    c.mode === 'fixed' || c.options.length < 2 ? f(optionsOf(c)[0]) : `${c.options.length} options`;
  const placementName = (p: Parameters<typeof placementLabel>[0]) => (isCustom(p) ? customName(p) : placementLabel(p));
  const variants = seriesMoveVariants(programme).length;
  const rows: [string, string, BadgeState][] = [
    ['Pieces', 'Square, flat', 'locked'],
    ['Field', `${n}×${n} · ${n * n} pieces`, 'locked'],
    ['Series', `${seriesNoun(programme)}${programme.series.closed ? ', loop' : ''}`, 'locked'],
    ['Series moves', variants ? `${variants} · up to ${mv.maxChainLength}` : 'none', variants && mv.maxChainLength ? 'set' : 'locked'],
    ['Placement', value(mv.placement, placementName), state(mv.placement)],
    ['Combine', value(mv.combine, combineLabel), state(mv.combine)],
    ['Chance', value(mv.chance, (v) => `${v}%`), state(mv.chance)],
    ['Group step', value(mv.groupStep, (v) => `+${v}`), state(mv.groupStep)],
  ];
  return (
    <div className="pb-6">
      <div className="px-4 pt-4">
        <div className="text-ui-lg font-medium text-text">{programme.name || 'Untitled programme'}</div>
        {programme.roles.innovatorIntro.trim() ? <p className="mt-2 text-ui whitespace-pre-line text-muted">{programme.roles.innovatorIntro}</p> : <p className="mt-2 text-ui text-faint">No note from the designer.</p>}
      </div>
      <SectionHeader>Series</SectionHeader>
      <div className="px-4">
        <SeriesStrip palette={palette} />
        {programme.series.closed && (
          <div className="mt-3 flex justify-center">
            <SeriesRing palette={palette} size={120} />
          </div>
        )}
      </div>
      <SectionHeader>Conditions</SectionHeader>
      <div className="px-4">
        {rows.map(([label, v, s]) => (
          <div key={label} className="flex h-7 items-center gap-2 text-ui">
            <span className="w-20 shrink-0 truncate text-muted">{label}</span>
            <span className="min-w-0 flex-1 truncate text-text">{v}</span>
            <StateBadge state={s} />
          </div>
        ))}
      </div>
    </div>
  );
}

function LearnTab({ programme, palette }: { programme: Programme; palette: Palette }) {
  const variants = seriesMoveVariants(programme);
  const types = (['reverse', 'swap', 'shift', 'zigzag', 'interleave'] as SeriesMoveType[]).filter((t) => variants.some((v) => v.type === t));
  const sample = (t: SeriesMoveType): SeriesMove => variants.find((v) => v.type === t)!;
  return (
    <div className="pb-6">
      <div className="px-4 pt-4">
        <div className="text-ui-lg font-medium text-text">Recipes</div>
        <p className="mt-2 text-ui text-muted">
          A recipe is a chain of moves. The series is reordered by each move in turn, placed into every quarter, and the quarters are combined. The same recipe always
          gives the same outcome.
        </p>
      </div>
      <SectionHeader>Moves you can use</SectionHeader>
      {types.length === 0 && <EmptyState title="No series moves">The designer kept the series order fixed. You can still choose how it’s placed and combined.</EmptyState>}
      <div className="space-y-3 px-4">
        {types.map((t) => {
          const Glyph = MOVE_INFO[t].glyph;
          return (
            <div key={t}>
              <div className="flex items-center gap-2 text-ui text-text">
                <span className="text-muted">
                  <Glyph />
                </span>
                {MOVE_INFO[t].title}
              </div>
              <p className="mt-0.5 mb-1.5 text-ui text-muted">{MOVE_INFO[t].desc}</p>
              <BeforeAfter palette={palette} move={sample(t)} />
            </div>
          );
        })}
      </div>
      {isChoice(programme.moves.placement) && (
        <>
          <SectionHeader>Placements</SectionHeader>
          <ul className="space-y-1 px-4 text-ui text-muted">
            {optionsOf(programme.moves.placement).map((p) => (
              <li key={p}>
                <span className="text-text">{isCustom(p) ? customName(p) : placementLabel(p)}</span> · {isCustom(p) ? 'a path the designer drew.' : PLACEMENT_DESC[p]}
              </li>
            ))}
          </ul>
        </>
      )}
      {isChoice(programme.moves.combine) && (
        <>
          <SectionHeader>Combining</SectionHeader>
          <ul className="space-y-1 px-4 text-ui text-muted">
            {optionsOf(programme.moves.combine).map((c) => (
              <li key={c}>
                <span className="text-text">{combineLabel(c)}</span> · {COMBINE_DESC[c]}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
