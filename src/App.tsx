import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  carro,
  defaultRecipe,
  encodeRecipe,
  hasErrors,
  normaliseRecipe,
  randomRecipes,
  render,
  TEMPLATES,
  validate,
  type Programme,
  type Recipe,
} from './engine';
import { ShortcutSheet } from './ui/ShortcutSheet';
import { DesignerStatusBar, EvolveStatusBar, InnovatorStatusBar } from './ui/StatusBar';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { buildGenes, canRedo as runCanRedo, canUndo as runCanUndo } from './engine/evolve';
import { EvolveCanvas, useEvolveKeys } from './ui/evolve/EvolveCanvas';
import { CONFIRM_AFTER, EvolveInspector, EvolveLeft } from './ui/evolve/EvolvePanels';
import { versionAt } from './ui/evolve/shared';
import { isStale, useEvolve } from './ui/evolveStore';
import { Toolbar } from './ui/Toolbar';
import { ConditionsList } from './ui/designer/ConditionsList';
import { DesignerCanvas, type Variant } from './ui/designer/DesignerCanvas';
import { Inspector } from './ui/designer/Inspector';
import { LibraryList } from './ui/designer/LibraryList';
import { usePalette } from './ui/hooks';
import { InnovatorCanvas, type HistoryItem } from './ui/innovator/InnovatorCanvas';
import { ProgrammeCard } from './ui/innovator/ProgrammeCard';
import { RecipeBuilder } from './ui/innovator/RecipeBuilder';
import { latestPublished, nextVersion, useLibrary } from './ui/library';
import { loadSaved, pickProgrammeFile, save, type LibraryEntry } from './ui/persist';
import { Tabs } from './ui/primitives';
import { useProgrammeHistory } from './ui/store';
import { useUI, type Source } from './ui/uiStore';

/**
 * App shell, laid out like the IEC Lab:
 *
 *   ┌──────────────── toolbar 48px ────────────────┐
 *   │ left 260px │  dotted canvas (artboard) │ 300px │
 *   │            ├───────────────────────────┤       │
 *   │            │  status bar 36px          │       │
 *   └────────────┴───────────────────────────┴───────┘
 */
export default function App() {
  const [saved] = useState(loadSaved);
  const store = useProgrammeHistory(() => saved?.programme ?? carro());
  const { programme, update } = store;
  const issues = useMemo(() => validate(programme), [programme]);
  const blocked = hasErrors(issues);
  const palette = usePalette(programme);

  const ui = useUI();
  const { theme, role, source, notify } = ui;
  const entries = useLibrary((s) => s.entries);

  // The theme lives on <html> so the CSS variables in index.css cascade everywhere.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Innovators see the latest published version, or the current draft if nothing is published.
  const published = latestPublished(entries, programme.id);
  const innovatorProgramme = published?.programme ?? programme;
  const innovatorPalette = usePalette(innovatorProgramme);
  const firstError = issues.find((i) => i.level === 'error')?.message ?? null;
  const innovatorBlocked = !published && blocked ? `Not ready for innovators: ${firstError}` : null;

  // Evolve uses the same version as Innovator, and needs at least one open condition (gene).
  const geneCount = useMemo(() => buildGenes(innovatorProgramme).length, [innovatorProgramme]);
  const evolveBlocked = geneCount === 0 ? 'Nothing is open to evolve. Set at least one condition as open in Designer.' : innovatorBlocked;

  // Restore the saved view once (only if it can actually be used).
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    if (useEvolve.getState().open && !evolveBlocked) useUI.getState().setRole('evolve');
    else if (saved?.role === 'innovator' && !innovatorBlocked) useUI.getState().setRole('innovator');
  }, [saved, innovatorBlocked, evolveBlocked]);
  const effectiveRole = (role === 'innovator' && innovatorBlocked) || (role === 'evolve' && evolveBlocked) ? 'designer' : role;
  const designer = effectiveRole === 'designer';
  const evolving = effectiveRole === 'evolve';

  // ---- Innovator recipe and session history ----
  const [rawRecipe, setRawRecipe] = useState<Recipe>(() => saved?.recipe ?? defaultRecipe(innovatorProgramme));
  const recipe = useMemo(() => normaliseRecipe(innovatorProgramme, rawRecipe), [innovatorProgramme, rawRecipe]);
  const innovatorOutcome = useMemo(() => render(innovatorProgramme, recipe), [innovatorProgramme, recipe]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const recipeCode = encodeRecipe(recipe);
  useEffect(() => {
    if (effectiveRole !== 'innovator') return;
    setHistory((h) => (h[0]?.key === recipeCode ? h : [{ recipe, outcome: innovatorOutcome, key: recipeCode }, ...h.filter((x) => x.key !== recipeCode)].slice(0, 20)));
    // Keyed on the recipe code: the recipe object changes identity on every render.
  }, [recipeCode, effectiveRole]);
  useEffect(() => {
    if (effectiveRole === 'designer') setHistory([]);
  }, [effectiveRole]);

  // ---- Evolve: keep the run in step with the programme version ----
  const run = useEvolve((s) => s.run);
  const [staleConfirm, setStaleConfirm] = useState(false);
  useEffect(() => {
    useEvolve.getState().setOpen(evolving);
    if (!evolving) return;
    const ev = useEvolve.getState();
    if (isStale(ev.run, innovatorProgramme) && ev.run && ev.run.generations.length > CONFIRM_AFTER) return setStaleConfirm(true);
    if (ev.sync(innovatorProgramme, recipe)) notify('The programme changed in Designer: Evolve started a new run from the default recipe');
    // Only when entering Evolve, or when the programme version changes while in it.
  }, [evolving, innovatorProgramme]);
  useEvolveKeys(innovatorProgramme, evolving && !staleConfirm);
  const evolveVersion = evolving && run ? versionAt(innovatorProgramme, run, ui.evolveSelected ?? 4) ?? versionAt(innovatorProgramme, run, 4) : null;

  // ---- Designer: variants and the Frame view's outcome ----
  const variants: Variant[] = useMemo(() => randomRecipes(programme, 12, ui.variantSeed).map((r) => ({ recipe: r, outcome: render(programme, r) })), [programme, ui.variantSeed]);
  const frameRecipe = ui.frameVariant !== null ? variants[ui.frameVariant].recipe : defaultRecipe(programme);
  const frameOutcome = ui.frameVariant !== null ? variants[ui.frameVariant].outcome : render(programme, frameRecipe);

  // ---- Autosave (debounced, and flushed when the page is hidden or closed) ----
  // Evolve isn't part of the programme save format: it's saved as Designer, and the Evolve store remembers it was open.
  const savedRole = effectiveRole === 'evolve' ? 'designer' : effectiveRole;
  const latest = useRef({ programme, recipe, role: savedRole });
  latest.current = { programme, recipe, role: savedRole };
  useEffect(() => {
    const t = setTimeout(() => {
      save(latest.current);
      useUI.getState().set({ savedAt: Date.now() });
    }, 250);
    return () => clearTimeout(t);
  }, [programme, recipe, savedRole]);
  useEffect(() => {
    const flush = () => save(latest.current);
    window.addEventListener('pagehide', flush);
    return () => window.removeEventListener('pagehide', flush);
  }, []);

  // ---- Loading programmes ----
  const loadProgramme = useCallback(
    (p: Programme, message?: string) => {
      update(() => p);
      setRawRecipe(defaultRecipe(p));
      useUI.getState().set({ frameVariant: null, drawing: null, groupStep: null });
      useUI.getState().setRole('designer');
      if (message) notify(message);
    },
    [update, notify],
  );

  const programmeFor = (s: Source): Programme | null => {
    if (s.startsWith('lib:')) {
      const e = entries.find((x) => x.id === s.slice(4));
      return e ? structuredClone(e.programme) : null;
    }
    return TEMPLATES.find((t) => t.id === s)?.make() ?? null;
  };
  const onSource = (s: Source) => {
    const p = programmeFor(s);
    if (!p) return;
    useUI.getState().setSource(s);
    loadProgramme(p, `Loaded “${p.name}”`);
  };
  const onReset = () => {
    const p = programmeFor(source) ?? carro();
    loadProgramme(p, `Reset to “${p.name}”`);
  };
  const openEntry = (e: LibraryEntry) => {
    useUI.getState().setSource(`lib:${e.id}`);
    loadProgramme(structuredClone(e.programme), `Opened “${e.name}${e.version ? ` v${e.version}` : ''}”`);
  };
  const onImport = async () => {
    try {
      const p = await pickProgrammeFile();
      loadProgramme(p, `Opened “${p.name}”`);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Couldn’t open that file');
    }
  };
  const onPublish = () => {
    const v = useLibrary.getState().publish(programme);
    notify(`Published “${programme.name}” v${v}`);
  };

  // ---- Keyboard shortcuts (ignored while typing) ----
  const keyState = useRef({ recipe, setRawRecipe, store, designer, evolving });
  keyState.current = { recipe, setRawRecipe, store, designer, evolving };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest?.('input, textarea, select, [contenteditable]')) return;
      const s = useUI.getState();
      const { recipe, setRawRecipe, store, designer, evolving } = keyState.current;
      const mod = e.metaKey || e.ctrlKey;
      const k = e.key.toLowerCase();
      if (e.key === '?') return s.set({ shortcutsOpen: !s.shortcutsOpen });
      if (s.shortcutsOpen) {
        if (e.key === 'Escape') s.set({ shortcutsOpen: false });
        return;
      }
      if (s.drawing) return; // the path drawing handles its own keys
      if (evolving) {
        // Evolve handles its own keys (useEvolveKeys); only the shared overlays here.
        if (!mod && !e.altKey && k === 'n') s.toggleOverlay('numbers');
        return;
      }
      if (k === 'z' || (mod && k === 'y')) {
        if (!designer) return;
        e.preventDefault();
        if (e.shiftKey || k === 'y') store.redo();
        else store.undo();
        return;
      }
      if (mod || e.altKey) return;
      if (k === 'escape') return s.set({ frameVariant: null });
      if (k === 'f') return designer ? s.set({ designerView: 'frame' }) : s.set({ innovatorView: 'outcome' });
      if (k === 'v' && designer) return s.set({ designerView: 'variants' });
      if (k === 'g') return designer ? s.set({ designerView: s.designerView === 'group' ? 'frame' : 'group' }) : s.set({ innovatorView: s.innovatorView === 'group' ? 'outcome' : 'group' });
      if (k === 'n') return s.toggleOverlay('numbers');
      if (k === 'q') return s.toggleOverlay('quarters');
      if (!designer && k === 'r' && recipe.chance.amount > 0) return setRawRecipe({ ...recipe, chance: { ...recipe.chance, seed: Math.floor(Math.random() * 2 ** 31) } });
      if (!designer && e.key === 'Backspace' && recipe.seriesMoves.length) {
        e.preventDefault();
        return setRawRecipe({ ...recipe, seriesMoves: recipe.seriesMoves.slice(0, -1) });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const exportTarget = designer
    ? { programme, outcome: frameOutcome, palette, recipe: frameRecipe }
    : evolveVersion
      ? { programme: innovatorProgramme, outcome: evolveVersion.outcome, palette: innovatorPalette, recipe: evolveVersion.recipe }
      : { programme: innovatorProgramme, outcome: innovatorOutcome, palette: innovatorPalette, recipe };
  const ev = useEvolve.getState();

  return (
    <div className="flex h-full flex-col">
      <Toolbar
        name={designer ? programme.name : `${innovatorProgramme.name}${published ? ` v${published.version}` : ''}`}
        onName={(name) => update((p) => ({ ...p, name }), 'name')}
        innovatorBlocked={innovatorBlocked}
        evolveBlocked={evolveBlocked}
        canUndo={evolving ? !!run && runCanUndo(run) : designer && store.canUndo}
        canRedo={evolving ? !!run && runCanRedo(run) : designer && store.canRedo}
        onUndo={evolving ? ev.undo : store.undo}
        onRedo={evolving ? ev.redo : store.redo}
        onReset={onReset}
        onSource={onSource}
        publishVersion={nextVersion(entries, programme.id)}
        publishBlocked={blocked ? `Not ready for innovators: ${firstError}` : null}
        onPublish={onPublish}
        exportTarget={exportTarget}
        onImport={onImport}
        numbersAvailable={designer || innovatorProgramme.notation.showLabelsToInnovator}
      />
      <div className="flex min-h-0 flex-1">
        {designer ? (
          <aside className="flex w-[260px] shrink-0 flex-col border-r border-border bg-panel">
            <Tabs
              tabs={[
                { id: 'conditions', label: 'Conditions' },
                { id: 'library', label: 'Library' },
              ]}
              value={ui.designerLeft}
              onChange={(designerLeft) => ui.set({ designerLeft })}
            />
            <div className="min-h-0 flex-1 overflow-y-auto">
              {ui.designerLeft === 'conditions' ? <ConditionsList programme={programme} issues={issues} /> : <LibraryList current={programme} onOpen={openEntry} />}
            </div>
          </aside>
        ) : evolving ? (
          <EvolveLeft programme={innovatorProgramme} palette={innovatorPalette} innovatorRecipe={recipe} />
        ) : (
          <RecipeBuilder programme={innovatorProgramme} palette={innovatorPalette} recipe={recipe} setRecipe={setRawRecipe} history={history} />
        )}
        <main className="flex min-w-0 flex-1 flex-col">
          {designer ? (
            <DesignerCanvas programme={programme} palette={palette} update={update} variants={variants} frameRecipe={frameRecipe} frameOutcome={frameOutcome} />
          ) : evolving ? (
            <EvolveCanvas programme={innovatorProgramme} palette={innovatorPalette} />
          ) : (
            <InnovatorCanvas programme={innovatorProgramme} palette={innovatorPalette} recipe={recipe} outcome={innovatorOutcome} />
          )}
          {designer ? (
            <DesignerStatusBar programme={programme} issues={issues} />
          ) : evolving ? (
            <EvolveStatusBar programme={innovatorProgramme} />
          ) : (
            <InnovatorStatusBar programme={innovatorProgramme} recipe={recipe} setRecipe={setRawRecipe} />
          )}
        </main>
        {designer ? (
          <Inspector programme={programme} update={update} palette={palette} issues={issues} />
        ) : evolving ? (
          <EvolveInspector programme={innovatorProgramme} palette={innovatorPalette} />
        ) : (
          <ProgrammeCard programme={innovatorProgramme} palette={innovatorPalette} />
        )}
      </div>
      <ShortcutSheet />
      {staleConfirm && run && (
        <ConfirmDialog
          title="Start a new run?"
          detail={`The programme changed in Designer. This run (${run.generations.length} generations) was made with the earlier version, so Evolve needs a new run from the default recipe.`}
          confirm="New run"
          onCancel={() => {
            setStaleConfirm(false);
            useUI.getState().setRole('designer');
          }}
          onConfirm={() => {
            setStaleConfirm(false);
            if (useEvolve.getState().sync(innovatorProgramme, recipe)) notify('Evolve started a new run from the default recipe');
          }}
        />
      )}
    </div>
  );
}
