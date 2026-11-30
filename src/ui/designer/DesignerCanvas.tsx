import { useEffect, useMemo } from 'react';
import { defaultOf, shiftColours, stepsFor, validateCustomPath, type LabelStyle, type Outcome, type Programme, type Recipe } from '../../engine';
import { Frame, Thumb } from '../components/Frame';
import { Artboard, OverlayBar, OverlayToggle, PanCanvas } from '../components/PanCanvas';
import { useElementSize, type Palette } from '../hooks';
import { cx } from '../primitives';
import { artboardName, shortRecipe } from '../recipeText';
import type { Update } from '../store';
import { useUI, type DesignerView } from '../uiStore';
import { savePath } from './paths';

export interface Variant {
  recipe: Recipe;
  outcome: Outcome;
}

const VIEWS: { id: DesignerView; label: string; key: string }[] = [
  { id: 'frame', label: 'Frame', key: 'F' },
  { id: 'variants', label: 'Variants', key: 'V' },
  { id: 'group', label: 'Group', key: 'G' },
];

export function numbersStyle(p: Programme, on: boolean): LabelStyle {
  if (!on) return 'none';
  return p.notation.labels === 'none' ? 'number' : p.notation.labels;
}

export function DesignerCanvas({ programme, palette, update, variants, frameRecipe, frameOutcome }: { programme: Programme; palette: Palette; update: Update; variants: Variant[]; frameRecipe: Recipe; frameOutcome: Outcome }) {
  const view = useUI((s) => s.designerView);
  const overlays = useUI((s) => s.overlays);
  const drawing = useUI((s) => s.drawing);
  const frameVariant = useUI((s) => s.frameVariant);
  const { set, toggleOverlay } = useUI.getState();
  const labels = numbersStyle(programme, overlays.numbers);
  const layoutKey = `${programme.field.size}:${programme.element.gap}:${programme.element.frameWidth}`;

  const bar = (
    <OverlayBar views={VIEWS} value={view} onChange={(designerView) => set({ designerView, drawing: null })}>
      <span className="mr-1 text-ui-sm text-muted">Overlays</span>
      <OverlayToggle label="Numbers" shortcut="N" on={overlays.numbers} onClick={() => toggleOverlay('numbers')} />
      <OverlayToggle label="Quarter guides" shortcut="Q" on={overlays.quarters} onClick={() => toggleOverlay('quarters')} />
    </OverlayBar>
  );

  if (drawing) {
    return (
      <>
        {bar}
        <PathDrawingCanvas programme={programme} palette={palette} update={update} />
      </>
    );
  }

  if (view === 'variants') {
    return (
      <>
        {bar}
        <div className="min-h-0 flex-1 overflow-y-auto bg-canvas p-4">
          <VariantsView programme={programme} palette={palette} variants={variants} />
        </div>
      </>
    );
  }

  if (view === 'group') {
    const step = defaultOf(programme.moves.groupStep);
    const steps = stepsFor(programme.field.size);
    return (
      <>
        {bar}
        <PanCanvas fitKey={`group:${layoutKey}`}>
          <div className="flex gap-12">
            {Array.from({ length: 8 }, (_, k) => (
              <Artboard key={k} name={`Picture ${k + 1} · ${k === 0 ? 'start' : `+${step * k}`}`}>
                <Frame outcome={shiftColours(frameOutcome, step * k, steps)} programme={programme} palette={palette} labels={labels} quarterGuides={overlays.quarters} />
              </Artboard>
            ))}
          </div>
        </PanCanvas>
      </>
    );
  }

  return (
    <>
      {bar}
      <PanCanvas fitKey={`frame:${layoutKey}`}>
        <Artboard
          name={`${artboardName(programme)}${frameVariant !== null ? ` · variant ${frameVariant + 1}` : ''}`}
          caption={<div className="mt-2 text-ui text-muted">{frameVariant !== null ? shortRecipe(frameRecipe) : 'Starting outcome: no moves, innovators’ starting choices'}</div>}
        >
          <Frame outcome={frameOutcome} programme={programme} palette={palette} labels={labels} quarterGuides={overlays.quarters} />
        </Artboard>
      </PanCanvas>
    </>
  );
}

/** 12 outcomes from random recipes the innovator could build (the old coverage sheet). */
function VariantsView({ programme, palette, variants }: { programme: Programme; palette: Palette; variants: Variant[] }) {
  const seed = useUI((s) => s.variantSeed);
  const frameVariant = useUI((s) => s.frameVariant);
  const { shuffle, set } = useUI.getState();
  const [ref, box] = useElementSize<HTMLDivElement>();
  const cell = box.width > 0 ? (box.width - 5 * 12) / 6 - 14 : 96;
  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex items-center gap-2">
        <span className="text-ui text-text">12 variants from the current conditions</span>
        <button onClick={shuffle} className="h-7 rounded bg-active px-2.5 text-ui text-text hover:bg-hover" title="New random recipes">
          Shuffle · {seed}
        </button>
      </div>
      <div ref={ref} className="grid grid-cols-6 gap-3">
        {variants.map((v, i) => (
          <figure key={i} className="m-0 min-w-0">
            <button
              onClick={() => set({ frameVariant: i, designerView: 'frame' })}
              title={`${shortRecipe(v.recipe)}. Click to load into the Frame view.`}
              className={cx('flex w-full items-center justify-center overflow-hidden rounded border bg-panel p-1.5', frameVariant === i ? 'border-accent ring-1 ring-accent' : 'border-border hover:border-accent')}
            >
              <Thumb outcome={v.outcome} programme={programme} palette={palette} width={Math.max(24, cell)} />
            </button>
            <figcaption className="mt-0.5 truncate text-[10px] text-muted">{shortRecipe(v.recipe)}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

const CELL = 64;

/** Drawing a custom path on the canvas: click the cells of one quarter in order. */
function PathDrawingCanvas({ programme, palette, update }: { programme: Programme; palette: Palette; update: Update }) {
  const drawing = useUI((s) => s.drawing)!;
  const { set, notify } = useUI.getState();
  const m = programme.field.size / 2;
  const total = m * m;
  const path = drawing.path;
  const error = validateCustomPath(path, m);
  const setPath = (next: number[]) => set({ drawing: { ...drawing, path: next } });
  const cancel = () => set({ drawing: null });
  const done = () => {
    if (error) return;
    update((p) => savePath(p, drawing.name, path, drawing.original));
    set({ drawing: null });
    notify(`Saved “${drawing.name}”`);
  };

  // Esc cancels, Enter finishes when the path is complete, Backspace undoes a cell.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select')) return;
      if (e.key === 'Escape') cancel();
      else if (e.key === 'Enter') {
        e.preventDefault();
        done();
      } else if (e.key === 'Backspace') setPath(path.slice(0, -1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const centre = (c: number) => ({ x: (c % m) * CELL + CELL / 2, y: Math.floor(c / m) * CELL + CELL / 2 });
  const index = useMemo(() => new Map(path.map((c, k) => [c, k])), [path]);
  const barBtn = 'h-7 rounded px-2.5 text-ui text-muted hover:bg-hover hover:text-text disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent';

  return (
    <PanCanvas
      fitKey={`draw:${m}`}
      maxFit={2}
      overlay={
        <div className="absolute top-3 left-1/2 z-10 flex h-9 -translate-x-1/2 items-center gap-1 rounded-md border border-border bg-panel px-2 shadow-lg">
          <span className="px-1.5 text-ui text-text tabular-nums">
            {drawing.name} {path.length}/{total}
          </span>
          <div className="mx-1 h-5 w-px bg-border" />
          <button className={barBtn} onClick={() => setPath(path.slice(0, -1))} disabled={!path.length}>
            Undo cell
          </button>
          <button className={barBtn} onClick={() => setPath([])} disabled={!path.length}>
            Clear
          </button>
          <button
            className="h-7 rounded bg-accent px-2.5 text-ui font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-40"
            onClick={done}
            disabled={!!error}
            title={error ?? 'Save the path (Enter)'}
          >
            Done
          </button>
          <button className={barBtn} onClick={cancel} title="Esc">
            Cancel
          </button>
        </div>
      }
    >
      <Artboard name={`${drawing.original ? 'Redrawing' : 'Drawing'} “${drawing.name}” · one ${m}×${m} quarter · click the cells in order`}>
        <div className="relative border border-accent" style={{ width: m * CELL + 2, height: m * CELL + 2 }}>
          <div className="grid" style={{ gridTemplateColumns: `repeat(${m}, ${CELL}px)`, gridAutoRows: `${CELL}px` }} role="grid" aria-label={`${m} by ${m} quarter`}>
            {Array.from({ length: total }, (_, cell) => {
              const k = index.get(cell);
              const used = k !== undefined;
              return (
                <button
                  key={cell}
                  onClick={() => !used && setPath([...path, cell])}
                  aria-label={`Row ${Math.floor(cell / m) + 1}, column ${(cell % m) + 1}: ${used ? `position ${k + 1}` : 'empty'}`}
                  className={cx('border border-accent/40', used ? 'cursor-default' : 'bg-panel hover:bg-accent-soft')}
                  style={used ? { background: palette.hex[k % palette.hex.length] } : undefined}
                />
              );
            })}
          </div>
          <svg className="pointer-events-none absolute top-px left-px" width={m * CELL} height={m * CELL} aria-hidden>
            <polyline points={path.map((c) => `${centre(c).x},${centre(c).y}`).join(' ')} fill="none" stroke="var(--c-accent)" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
            {path.map((c, k) => (
              <g key={c}>
                <circle cx={centre(c).x} cy={centre(c).y} r={11} fill="var(--c-accent)" />
                <text x={centre(c).x} y={centre(c).y} textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={600} fill="var(--c-on-accent)">
                  {k + 1}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </Artboard>
    </PanCanvas>
  );
}
