import { useEffect, useRef, useState } from 'react';
import { encodeRecipe, type Outcome, type Programme, type Recipe } from '../engine';
import { exportOutcomePng, exportOutcomeSvg } from './exports';
import type { Palette } from './hooks';
import { ExportIcon } from './icons';
import { copyText, downloadProgramme } from './persist';
import { IconButton } from './primitives';
import { useUI } from './uiStore';

export interface ExportTarget {
  programme: Programme;
  outcome: Outcome;
  palette: Palette;
  recipe: Recipe;
}

/** Toolbar export menu, in the IEC Lab's style. Opening a file lives here too. */
export function ExportMenu({ target, onImport }: { target: ExportTarget; onImport: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const notify = useUI((s) => s.notify);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const run = (fn: () => void | Promise<void>) => {
    setOpen(false);
    void fn();
  };

  return (
    <div ref={ref} className="relative">
      <IconButton label="Export and open" active={open} onClick={() => setOpen(!open)}>
        <ExportIcon />
      </IconButton>
      {open && (
        <div className="absolute top-10 right-0 z-40 w-64 rounded-lg border border-border bg-panel p-1 shadow-xl" role="menu">
          <MenuItem title="Programme JSON" detail="The full set of conditions. Open it again here, or share it." onClick={() => run(() => downloadProgramme(target.programme))} />
          <MenuItem
            title="Outcome PNG"
            detail="The outcome on the canvas, at 2×."
            onClick={() => run(() => exportOutcomePng(target.programme, target.outcome, target.palette.hex).catch(() => notify('Couldn’t render the PNG')))}
          />
          <MenuItem title="Outcome SVG" detail="The outcome as vector squares." onClick={() => run(() => exportOutcomeSvg(target.programme, target.outcome, target.palette.hex))} />
          <MenuItem
            title="Recipe code"
            detail="Copies a short code that recreates this outcome."
            onClick={() =>
              run(async () => {
                const code = encodeRecipe(target.recipe);
                notify((await copyText(code)) ? 'Recipe code copied' : `Recipe code: ${code}`);
              })
            }
          />
          <div className="my-1 h-px bg-border" />
          <MenuItem title="Open programme file…" detail="Replaces the current programme. You can undo this." onClick={() => run(onImport)} />
        </div>
      )}
    </div>
  );
}

function MenuItem({ title, detail, onClick }: { title: string; detail: string; onClick: () => void }) {
  return (
    <button role="menuitem" onClick={onClick} className="block w-full rounded-md px-3 py-2 text-left hover:bg-hover">
      <div className="text-ui text-text">{title}</div>
      <div className="text-ui-sm text-faint">{detail}</div>
    </button>
  );
}
