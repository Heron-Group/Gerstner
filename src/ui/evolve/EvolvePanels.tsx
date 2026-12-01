import { useMemo, useState } from 'react';
import { combineLabel, customName, describeRecipe, isChoice, isCustom, optionsOf, placementLabel, render, type Programme, type Recipe } from '../../engine';
import { buildGenes, current, genomeToRecipe, optionName, PARENT_CELL, type Step } from '../../engine/evolve';
import { StateBadge } from '../badges';
import { ConfirmDialog } from '../ConfirmDialog';
import { Thumb } from '../components/Frame';
import { FieldRow, Segmented } from '../fields';
import { useEvolve } from '../evolveStore';
import type { Palette } from '../hooks';
import { CopyIcon } from '../icons';
import { ProgrammeTab } from '../innovator/ProgrammeCard';
import { copyText } from '../persist';
import { EmptyState, SectionHeader, Tabs, cx } from '../primitives';
import { useUI } from '../uiStore';
import { changeText, versionAt } from './shared';

/** Runs with more generations than this ask before being discarded. */
export const CONFIRM_AFTER = 5;

// ---- Left panel: Run · History --------------------------------------------

export function EvolveLeft({ programme, palette, innovatorRecipe }: { programme: Programme; palette: Palette; innovatorRecipe: Recipe }) {
  const tab = useUI((s) => s.evolveLeft);
  const set = useUI((s) => s.set);
  return (
    <aside className="flex w-[260px] shrink-0 flex-col border-r border-border bg-panel">
      <Tabs
        tabs={[
          { id: 'run', label: 'Run' },
          { id: 'history', label: 'History' },
        ]}
        value={tab}
        onChange={(evolveLeft) => set({ evolveLeft })}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">{tab === 'run' ? <RunTab programme={programme} innovatorRecipe={innovatorRecipe} /> : <HistoryTab programme={programme} palette={palette} />}</div>
    </aside>
  );
}

function RunTab({ programme, innovatorRecipe }: { programme: Programme; innovatorRecipe: Recipe }) {
  const run = useEvolve((s) => s.run);
  const start = useEvolve((s) => s.start);
  const { setStep, setStart, startNew } = useEvolve.getState();
  const [confirming, setConfirming] = useState(false);
  const genes = useMemo(() => buildGenes(programme), [programme]);
  if (!run) return null;
  const gen = current(run);
  const fresh = () => {
    startNew(programme, innovatorRecipe);
    useUI.getState().set({ evolveSelected: null });
  };
  return (
    <div className="pb-4">
      <SectionHeader>Method</SectionHeader>
      <div className="px-4">
        <FieldRow label="Method">
          <span className="text-ui text-text">Blind Watchmaker</span>
        </FieldRow>
        <FieldRow label="Step">
          <Segmented<string>
            value={String(run.step)}
            options={[
              { value: '1', label: '±1' },
              { value: '2', label: '±2' },
              { value: '3', label: '±3' },
            ]}
            onChange={(v) => setStep(Number(v) as Step)}
          />
        </FieldRow>
        <FieldRow label="Start from">
          <Segmented
            value={start}
            options={[
              { value: 'innovator', label: 'Innovator’s' },
              { value: 'default', label: 'Default' },
            ]}
            onChange={setStart}
          />
        </FieldRow>
        <FieldRow label="">
          <button onClick={() => (run.generations.length > CONFIRM_AFTER ? setConfirming(true) : fresh())} className="h-7 rounded bg-active px-2.5 text-ui text-text hover:bg-hover" title="Restart at generation 0 with a new chance seed">
            New run
          </button>
        </FieldRow>
      </div>
      <SectionHeader>This run</SectionHeader>
      <div className="px-4">
        <FieldRow label="Generation">
          <span className="text-ui text-text tabular-nums">{gen.n}</span>
        </FieldRow>
        <FieldRow label="Decisions">
          <span className="text-ui text-text tabular-nums">{run.decisions.length}</span>
        </FieldRow>
        <FieldRow label="Genes">
          <span className="text-ui text-text tabular-nums">{genes.length}</span>
        </FieldRow>
        <FieldRow label="Distinct">
          <span className="text-ui text-text tabular-nums" title="Distinct versions this generation">
            {gen.children.length} of 8
          </span>
        </FieldRow>
      </div>
      <p className="px-4 pt-2 text-ui-sm text-faint">Start from the innovator’s recipe or the default recipe. Step changes apply from the next generation; Start from applies to the next new run.</p>
      {confirming && (
        <ConfirmDialog
          title="Start a new run?"
          detail={`This run has ${run.generations.length} generations. Starting again discards them.`}
          confirm="New run"
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            setConfirming(false);
            fresh();
          }}
        />
      )}
    </div>
  );
}

function HistoryTab({ programme, palette }: { programme: Programme; palette: Palette }) {
  const run = useEvolve((s) => s.run);
  const goTo = useEvolve((s) => s.goTo);
  const rows = useMemo(
    () =>
      run
        ? run.generations.map((g, i) => ({ g, i, outcome: render(programme, genomeToRecipe(programme, g.parent, run.chanceSeed)) })).reverse()
        : [],
    [run, programme],
  );
  if (!run || rows.length === 0) return <EmptyState title="No generations yet" />;
  return (
    <ul className="px-2 pt-2 pb-4">
      {rows.map(({ g, i, outcome }) => (
        <li key={`${i}-${g.parentId}`}>
          <button
            onClick={() => {
              goTo(i);
              useUI.getState().set({ evolveSelected: null });
            }}
            title={i === run.position ? 'The current parent' : 'Return to this generation (later generations are discarded)'}
            className={cx('flex h-8 w-full items-center gap-2 rounded-md px-1.5 text-left text-ui', i === run.position ? 'bg-accent-soft' : 'hover:bg-hover', i > run.position && 'opacity-50')}
          >
            <span className={cx('flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded border bg-panel', i === run.position ? 'border-accent' : 'border-border')}>
              <Thumb outcome={outcome} programme={programme} palette={palette} width={20} />
            </span>
            <span className={cx('shrink-0 tabular-nums', i === run.position ? 'text-accent' : 'text-text')}>Generation {g.n}</span>
            <span className="min-w-0 flex-1 truncate text-ui-sm text-faint">{g.change ? changeText(programme, g.change) : g.n === 0 ? 'start' : 're-bred'}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

// ---- Inspector: Programme · Learn · Genes ---------------------------------

export function EvolveInspector({ programme, palette }: { programme: Programme; palette: Palette }) {
  const tab = useUI((s) => s.evolveRight);
  const set = useUI((s) => s.set);
  return (
    <aside className="flex w-[300px] shrink-0 flex-col border-l border-border bg-panel">
      <Tabs
        tabs={[
          { id: 'programme', label: 'Programme' },
          { id: 'learn', label: 'Learn' },
          { id: 'genes', label: 'Genes' },
        ]}
        value={tab}
        onChange={(evolveRight) => set({ evolveRight })}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === 'programme' && <ProgrammeTab programme={programme} palette={palette} />}
        {tab === 'learn' && <LearnTab />}
        {tab === 'genes' && <GenesTab programme={programme} />}
      </div>
    </aside>
  );
}

const HOW_IT_WORKS = [
  'Start with a single parent: the innovator’s recipe, or the default recipe.',
  'Breed eight children from the parent. Each child copies the parent’s genes and changes exactly one of them by a step along its options.',
  'Show the parent in the middle, with its children around it.',
  'You pick the one you like best. That single choice is the only feedback the method gets.',
  'Your pick becomes the new parent. Everything else is discarded: there is no population memory and no crossover. Go back to step 2.',
];

function LearnTab() {
  return (
    <div className="pb-6">
      <div className="px-4 pt-4">
        <div className="text-ui-lg font-medium text-text">Blind Watchmaker</div>
        <p className="mt-2 text-ui text-muted">
          Richard Dawkins’ method from <i>The Blind Watchmaker</i> (1986): evolution by choice alone. Here it breeds recipes inside the designer’s conditions.
        </p>
      </div>
      <SectionHeader>How it works</SectionHeader>
      <ol className="space-y-1 px-2">
        {HOW_IT_WORKS.map((step, i) => (
          <li key={i} className="flex gap-2 rounded-md px-2 py-1.5 text-ui">
            <span className="mt-px flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-active text-[10px] text-muted tabular-nums">{i + 1}</span>
            <span className="text-muted">{step}</span>
          </li>
        ))}
      </ol>
      <SectionHeader>The genes</SectionHeader>
      <p className="px-4 text-ui text-muted">
        The genes are the designer’s open conditions: one slot per move in a recipe, and placement, combining and chance when they’re Set. Anything the designer locked
        stays fixed and never evolves. Each gene is an ordered list of options, and a step moves along that list.
      </p>
      <p className="mt-2 px-4 text-ui text-muted">
        A single step in placement or in a move can rearrange every square, so neighbours in the grid can look very different. That’s how Gerstner’s rearrangement
        systems behave, unlike Dawkins’ biomorphs, where one step changes one branch.
      </p>
    </div>
  );
}

function GenesTab({ programme }: { programme: Programme }) {
  const run = useEvolve((s) => s.run);
  const selected = useUI((s) => s.evolveSelected);
  const notify = useUI((s) => s.notify);
  const genes = useMemo(() => buildGenes(programme), [programme]);
  if (!run) return null;
  const cell = selected ?? PARENT_CELL;
  const v = versionAt(programme, run, cell) ?? versionAt(programme, run, PARENT_CELL)!;
  const parent = current(run).parent;
  const mv = programme.moves;
  const locked: [string, string][] = [];
  if (!genes.some((g) => g.id.startsWith('move'))) locked.push(['Series moves', 'none']);
  if (!isChoice(mv.placement)) {
    const pl = optionsOf(mv.placement)[0];
    locked.push(['Placement', isCustom(pl) ? customName(pl) : placementLabel(pl)]);
  }
  if (!isChoice(mv.combine)) locked.push(['Combine', combineLabel(optionsOf(mv.combine)[0])]);
  if (!isChoice(mv.chance)) locked.push(['Chance', `${optionsOf(mv.chance)[0]}%`]);

  return (
    <div className="pb-6">
      <div className="flex items-center px-4 pt-4">
        <span className="text-ui-lg font-medium text-text">{v.childNo ? `Child ${v.childNo}` : 'Parent'}</span>
        <button
          onClick={async () => notify((await copyText(v.code)) ? 'Recipe code copied' : `Recipe code: ${v.code}`)}
          className="ml-auto flex h-6 items-center gap-1 rounded px-1.5 text-ui-sm text-muted hover:bg-hover hover:text-text"
          title="Copy this version’s recipe code"
        >
          <CopyIcon /> Copy recipe code
        </button>
      </div>
      <SectionHeader>Genes</SectionHeader>
      <div className="px-2">
        {genes.map((g) => {
          const val = String(v.genome[g.id] ?? g.default);
          const was = String(parent[g.id] ?? g.default);
          const changed = v.childNo !== null && val !== was;
          return (
            <div key={g.id} className={cx('flex h-7 items-center gap-2 rounded px-2 text-ui', changed && 'bg-accent-soft')}>
              <span className={cx('w-20 shrink-0 truncate', changed ? 'text-accent' : 'text-muted')}>{g.label}</span>
              <span className="min-w-0 flex-1 truncate text-text">{optionName(g, val)}</span>
              {changed && <span className="shrink-0 text-ui-sm text-faint">was {optionName(g, was)}</span>}
            </div>
          );
        })}
      </div>
      {locked.length > 0 && (
        <>
          <SectionHeader>Locked by the designer</SectionHeader>
          <div className="px-4">
            {locked.map(([label, value]) => (
              <div key={label} className="flex h-7 items-center gap-2 text-ui">
                <span className="w-20 shrink-0 truncate text-muted">{label}</span>
                <span className="min-w-0 flex-1 truncate text-text">{value}</span>
                <StateBadge state="locked" />
              </div>
            ))}
          </div>
        </>
      )}
      <p className="mt-3 px-4 text-ui text-muted">{describeRecipe(programme, v.recipe)}</p>
    </div>
  );
}
