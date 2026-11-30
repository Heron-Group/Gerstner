import type { ReactNode } from 'react';
import { isChoice, seriesMoveVariants, type Issue, type PanelId, type Programme } from '../../engine';
import { StateBadge, StatusDot, type BadgeState } from '../badges';
import {
  ChanceIcon,
  CombineIcon,
  FieldIcon,
  GroupStepIcon,
  HandoverIcon,
  LabelsIcon,
  MovesIcon,
  PiecesIcon,
  PlacementIcon,
  QuartersIcon,
  SeriesIcon,
  VariableIcon,
} from '../icons';
import { SectionHeader, cx } from '../primitives';
import { issueTarget } from '../StatusBar';
import { useUI, type MoveSection } from '../uiStore';
import { PANELS } from './panelMeta';

export const PANEL_ICON: Record<PanelId, () => ReactNode> = {
  pieces: PiecesIcon,
  variable: VariableIcon,
  series: SeriesIcon,
  field: FieldIcon,
  quarters: QuartersIcon,
  labels: LabelsIcon,
  moves: MovesIcon,
  handover: HandoverIcon,
};

const GROUPS: { title: string; ids: PanelId[] }[] = [
  { title: 'Material', ids: ['pieces', 'variable', 'series'] },
  { title: 'Structure', ids: ['field', 'quarters', 'labels'] },
  { title: 'Toolbox', ids: ['moves'] },
  { title: 'Handover', ids: ['handover'] },
];

export const MOVE_SECTIONS: { id: MoveSection; title: string; icon: () => ReactNode }[] = [
  { id: 'series', title: 'Series moves', icon: SeriesIcon },
  { id: 'placement', title: 'Placement', icon: PlacementIcon },
  { id: 'combine', title: 'Combine quarters', icon: CombineIcon },
  { id: 'chance', title: 'Chance', icon: ChanceIcon },
  { id: 'group', title: 'Group step', icon: GroupStepIcon },
];

function sectionState(p: Programme, s: MoveSection): BadgeState {
  if (s === 'series') return seriesMoveVariants(p).length > 0 && p.moves.maxChainLength > 0 ? 'set' : 'locked';
  const key = { placement: 'placement', combine: 'combine', chance: 'chance', group: 'groupStep' } as const;
  return isChoice(p.moves[key[s]] as never) ? 'set' : 'locked';
}

function sectionSummary(p: Programme, s: MoveSection): string {
  const mv = p.moves;
  const count = (c: { mode: string; options?: unknown[] }) => (c.mode === 'open' ? `${c.options?.length ?? 0} options` : 'one value');
  switch (s) {
    case 'series':
      return `${seriesMoveVariants(p).length} variants · up to ${mv.maxChainLength}`;
    case 'placement':
      return count(mv.placement);
    case 'combine':
      return count(mv.combine);
    case 'chance':
      return mv.chance.mode === 'fixed' ? `${mv.chance.value}%` : count(mv.chance);
    case 'group':
      return mv.groupStep.mode === 'fixed' ? `+${mv.groupStep.value}` : count(mv.groupStep);
  }
}

function statusOf(issues: Issue[], match: (i: Issue) => boolean): 'ok' | 'warning' | 'error' {
  const mine = issues.filter(match);
  if (mine.some((i) => i.level === 'error')) return 'error';
  return mine.length ? 'warning' : 'ok';
}

/** The eight conditions as Layers-style rows, grouped; Moves expands into its sections. */
export function ConditionsList({ programme, issues }: { programme: Programme; issues: Issue[] }) {
  const selected = useUI((s) => s.selected);
  const moveSection = useUI((s) => s.moveSection);
  const select = useUI((s) => s.select);

  return (
    <div className="pb-4">
      {GROUPS.map((g) => (
        <section key={g.title}>
          <SectionHeader>{g.title}</SectionHeader>
          <ul className="px-2">
            {g.ids.map((id) => {
              const meta = PANELS.find((p) => p.id === id)!;
              const Icon = PANEL_ICON[id];
              const lock = meta.lock(programme);
              const on = selected === id && (id !== 'moves' || moveSection === null);
              return (
                <li key={id}>
                  <Row
                    on={on}
                    onClick={() => select(id)}
                    icon={<Icon />}
                    title={meta.title}
                    summary={meta.summary(programme)}
                    status={statusOf(issues, (i) => i.panel === id && (id !== 'moves' || issueTarget(i).section === null))}
                    badge={lock ? (lock === 'fixed' ? 'locked' : 'set') : null}
                  />
                  {id === 'moves' && (
                    <ul>
                      {MOVE_SECTIONS.map((s) => {
                        const SIcon = s.icon;
                        return (
                          <li key={s.id}>
                            <Row
                              indent
                              on={selected === 'moves' && moveSection === s.id}
                              onClick={() => select('moves', s.id)}
                              icon={<SIcon />}
                              title={s.title}
                              summary={sectionSummary(programme, s.id)}
                              status={statusOf(issues, (i) => issueTarget(i).section === s.id)}
                              badge={sectionState(programme, s.id)}
                            />
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Row({ on, onClick, icon, title, summary, status, badge, indent }: { on: boolean; onClick: () => void; icon: ReactNode; title: string; summary: string; status: 'ok' | 'warning' | 'error'; badge: BadgeState | null; indent?: boolean }) {
  return (
    <button
      onClick={onClick}
      aria-current={on ? 'true' : undefined}
      className={cx('flex h-8 w-full items-center gap-2 rounded-md pr-1 text-left text-ui', indent ? 'pl-6' : 'pl-2', on ? 'bg-accent-soft text-accent' : 'text-text hover:bg-hover')}
    >
      <span className={cx('shrink-0', on ? 'text-accent' : 'text-muted')}>{icon}</span>
      <span className="shrink-0 truncate">{title}</span>
      <span className={cx('ml-auto min-w-0 truncate pl-2 text-right text-ui-sm', on ? 'text-accent/70' : 'text-faint')}>{summary}</span>
      <StatusDot status={status} />
      {badge ? <StateBadge state={badge} /> : <span className="w-5 shrink-0" />}
    </button>
  );
}
