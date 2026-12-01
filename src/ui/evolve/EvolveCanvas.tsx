import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import type { Programme } from '../../engine';
import { CHILD_CELLS, current, PARENT_CELL, type Step } from '../../engine/evolve';
import { Frame, pieceToFit } from '../components/Frame';
import { Artboard, OverlayBar, OverlayToggle, PanCanvas } from '../components/PanCanvas';
import { numbersStyle } from '../designer/DesignerCanvas';
import { useEvolve } from '../evolveStore';
import { useReducedMotion, type Palette } from '../hooks';
import { cx } from '../primitives';
import { useUI, type EvolveView } from '../uiStore';
import { changeParts, versionAt } from './shared';

const VIEWS: { id: EvolveView; label: string; key: string }[] = [
  { id: 'grid', label: 'Grid', key: 'F' },
  { id: 'parent', label: 'Parent', key: 'P' },
];

/** Width of each artboard in the grid, and the gap between them (world px). */
const CELL = 216;
const GAP = 40;
const LABEL = 20;

/** Select a cell, or clear the selection. Selecting a version opens the Genes tab. */
export function selectCell(cell: number | null) {
  useUI.getState().set(cell === null ? { evolveSelected: null } : { evolveSelected: cell, evolveRight: 'genes' });
}

/** The cell the last chosen child came from, for the slide-to-centre animation. */
const pending = { from: null as number | null };

/** Breed from a cell: a child becomes the parent; the parent re-breeds with a new seed. */
export function breedFrom(p: Programme, cell: number) {
  const ev = useEvolve.getState();
  const run = ev.run;
  if (!run) return;
  if (cell === PARENT_CELL) ev.rebreed(p);
  else {
    const k = CHILD_CELLS.indexOf(cell);
    if (!current(run).children[k]) return;
    pending.from = cell;
    ev.choose(p, k);
  }
  useUI.getState().set({ evolveSelected: null });
}

export function EvolveCanvas({ programme, palette }: { programme: Programme; palette: Palette }) {
  const run = useEvolve((s) => s.run);
  const view = useUI((s) => s.evolveView);
  const overlays = useUI((s) => s.overlays);
  const selected = useUI((s) => s.evolveSelected);
  const { set, toggleOverlay } = useUI.getState();
  const reduced = useReducedMotion();
  const labels = numbersStyle(programme, overlays.numbers);

  const gen = run ? current(run) : null;
  const versions = useMemo(() => (run ? Array.from({ length: 9 }, (_, cell) => versionAt(programme, run, cell)) : []), [programme, run]);

  // When a child is chosen, it slides to the centre (200ms) and the new children fade in.
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);
  useLayoutEffect(() => {
    const from = pending.from;
    pending.from = null;
    if (from === null || reduced || view !== 'grid') return;
    const dx = ((from % 3) - 1) * (CELL + GAP);
    const dy = (Math.floor(from / 3) - 1) * (CELL + GAP + LABEL);
    cellRefs.current[PARENT_CELL]?.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], { duration: 200, easing: 'ease-out' });
    for (const c of CHILD_CELLS) cellRefs.current[c]?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 120, easing: 'ease-out', fill: 'backwards' });
  }, [gen?.parentId, reduced, view]);

  const bar = (
    <OverlayBar views={VIEWS} value={view} onChange={(evolveView) => set({ evolveView })}>
      <span className="mr-1 text-ui-sm text-muted">Overlays</span>
      <OverlayToggle label="Numbers" shortcut="N" on={overlays.numbers} onClick={() => toggleOverlay('numbers')} />
      <OverlayToggle label="Changes" shortcut="C" on={overlays.changes} onClick={() => toggleOverlay('changes')} />
    </OverlayBar>
  );

  if (!run || !gen) {
    return (
      <>
        {bar}
        <div className="canvas-dots flex min-h-0 flex-1 items-center justify-center text-ui text-faint">Starting a run…</div>
      </>
    );
  }

  const parent = versions[PARENT_CELL]!;

  if (view === 'parent') {
    return (
      <>
        {bar}
        <PanCanvas fitKey={`eparent:${programme.field.size}`}>
          <Artboard name={`Parent · generation ${gen.n}`}>
            <Frame outcome={parent.outcome} programme={programme} palette={palette} labels={labels} />
          </Artboard>
        </PanCanvas>
      </>
    );
  }

  return (
    <>
      {bar}
      <PanCanvas fitKey={`egrid:${programme.field.size}`} maxFit={1.5}>
        <div onClick={(e) => e.target === e.currentTarget && selectCell(null)}>
          <div className="grid" style={{ gridTemplateColumns: `repeat(3, ${CELL}px)`, columnGap: GAP, rowGap: GAP }}>
            {versions.map((v, cell) => {
              const isParent = cell === PARENT_CELL;
              const on = selected === cell;
              return (
                <div key={cell} ref={(el) => void (cellRefs.current[cell] = el)} className="flex flex-col" style={{ width: CELL }}>
                  <div className="flex items-end truncate" style={{ height: LABEL }}>
                    {isParent ? (
                      <span className="pb-1 text-ui-sm text-faint">Parent · generation {gen.n}</span>
                    ) : v?.child && overlays.changes ? (
                      <ChangeLabel programme={programme} change={v.child} position={cell + 1} />
                    ) : v ? (
                      <span className="pb-1 text-[10px] text-faint">{cell + 1}</span>
                    ) : null}
                  </div>
                  {v ? (
                    <button
                      onClick={() => selectCell(on ? null : cell)}
                      onDoubleClick={() => breedFrom(programme, cell)}
                      title={isParent ? 'The parent. Select and press Enter to breed new children from it.' : 'Click to select; double-click (or Enter) to breed from this one.'}
                      aria-label={isParent ? `Parent, generation ${gen.n}` : `Child ${v.childNo}`}
                      aria-pressed={on}
                      className={cx(
                        'flex items-center justify-center bg-transparent p-0 leading-none',
                        isParent ? 'border-2 border-border' : 'border border-transparent hover:border-accent/50',
                        on && 'ring-1 ring-accent',
                      )}
                    >
                      <Frame outcome={v.outcome} programme={programme} palette={palette} piecePx={pieceToFit(programme, isParent ? CELL - 4 : CELL - 2)} labels={labels} animate={false} />
                    </button>
                  ) : (
                    <div className="flex items-center justify-center border border-dashed border-border text-center text-ui-sm text-faint" style={{ width: CELL, height: CELL }}>
                      No more distinct versions
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {gen.children.length < 4 && <p className="mt-6 text-center text-ui text-muted">This programme gives Evolve little to work with. Open more conditions in Designer.</p>}
        </div>
      </PanCanvas>
    </>
  );
}

function ChangeLabel({ programme, change, position }: { programme: Programme; change: { gene: string; to: string; delta: number }; position: number }) {
  const { label, rest } = changeParts(programme, change);
  return (
    <span className="truncate pb-1 text-[10px] text-muted" title={`${position}: ${label}${rest}`}>
      <span className="text-faint">{position} · </span>
      <span className="text-accent">{label}</span>
      {rest}
    </span>
  );
}

/** Keys for Evolve: 1–9 select, Enter breeds, Z / ⇧Z back and forward, [ ] step, Esc clears. */
export function useEvolveKeys(programme: Programme, active: boolean) {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest?.('input, textarea, select, [contenteditable]')) return;
      const ui = useUI.getState();
      if (ui.shortcutsOpen) return;
      const ev = useEvolve.getState();
      const run = ev.run;
      if (!run) return;
      const k = e.key.toLowerCase();
      if (k === 'z' || ((e.metaKey || e.ctrlKey) && k === 'y')) {
        e.preventDefault();
        if (e.shiftKey || k === 'y') ev.redo();
        else ev.undo();
        ui.set({ evolveSelected: null });
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[1-9]$/.test(e.key)) {
        const cell = Number(e.key) - 1;
        const children = current(run).children;
        if (cell === PARENT_CELL || children[CHILD_CELLS.indexOf(cell)]) selectCell(cell);
        return;
      }
      if (e.key === 'Enter' && ui.evolveSelected !== null) {
        e.preventDefault();
        breedFrom(programme, ui.evolveSelected);
        return;
      }
      if (e.key === 'Escape') return selectCell(null);
      if (e.key === '[' || e.key === ']') {
        const next = Math.min(3, Math.max(1, run.step + (e.key === ']' ? 1 : -1))) as Step;
        ev.setStep(next);
        return;
      }
      if (k === 'p') return ui.set({ evolveView: ui.evolveView === 'parent' ? 'grid' : 'parent' });
      if (k === 'f') return ui.set({ evolveView: 'grid' });
      if (k === 'c') return ui.toggleOverlay('changes');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [programme, active]);
}
