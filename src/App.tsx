import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  carro64,
  defaultRecipe,
  encodeRecipe,
  hasErrors,
  normaliseRecipe,
  render,
  validate,
  type PanelId,
  type Programme,
  type Recipe,
} from './engine';
import { ConditionsPanel } from './ui/designer/ConditionsPanel';
import { DesignerCanvas } from './ui/designer/DesignerCanvas';
import { Inspector } from './ui/designer/Inspector';
import { usePalette } from './ui/hooks';
import { InnovatorCanvas, type HistoryItem } from './ui/innovator/InnovatorCanvas';
import { ProgrammeCard } from './ui/innovator/ProgrammeCard';
import { RecipeBuilder } from './ui/innovator/RecipeBuilder';
import { downloadProgramme, loadSaved, pickProgrammeFile, save, type Role } from './ui/persist';
import { useProgrammeHistory } from './ui/store';
import { TemplatePicker } from './ui/TemplatePicker';
import { TopBar } from './ui/TopBar';
import { Button } from './ui/components/controls';
import styles from './ui/App.module.css';

type Tab = 'left' | 'centre' | 'right';

export default function App() {
  const [saved] = useState(loadSaved);
  const store = useProgrammeHistory(() => saved?.programme ?? carro64());
  const { programme, update } = store;
  const issues = useMemo(() => validate(programme), [programme]);
  const blocked = hasErrors(issues);
  const palette = usePalette(programme);

  const [role, setRoleState] = useState<Role>(saved?.role === 'innovator' && !hasErrors(validate(saved.programme)) ? 'innovator' : 'designer');
  const [panel, setPanel] = useState<PanelId>('series');
  const [picker, setPicker] = useState<'first' | 'new' | null>(saved ? null : 'first');
  const [toast, setToast] = useState<{ msg: string; kind: 'info' | 'error'; id: number } | null>(null);
  const [tab, setTab] = useState<Tab>('centre');

  const [rawRecipe, setRawRecipe] = useState<Recipe>(() => saved?.recipe ?? defaultRecipe(programme));
  const recipe = useMemo(() => normaliseRecipe(programme, rawRecipe), [programme, rawRecipe]);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const notify = useCallback((msg: string, kind: 'info' | 'error' = 'info') => setToast({ msg, kind, id: Date.now() }), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.kind === 'error' ? 6000 : 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // Autosave (debounced, and flushed when the page is hidden or closed).
  const latest = useRef({ programme, recipe, role });
  latest.current = { programme, recipe, role };
  useEffect(() => {
    const t = setTimeout(() => save(latest.current), 250);
    return () => clearTimeout(t);
  }, [programme, recipe, role]);
  useEffect(() => {
    const flush = () => save(latest.current);
    window.addEventListener('pagehide', flush);
    return () => window.removeEventListener('pagehide', flush);
  }, []);

  // Session history of outcomes (innovator).
  const recipeCode = encodeRecipe(recipe);
  useEffect(() => {
    if (role !== 'innovator') return;
    setHistory((h) => {
      if (h[0]?.key === recipeCode) return h;
      const item = { recipe, outcome: render(programme, recipe), key: recipeCode };
      return [item, ...h.filter((x) => x.key !== recipeCode)].slice(0, 20);
    });
    // Keyed on the recipe code: the recipe object itself changes identity on every render.
  }, [recipeCode, role]);

  const setRole = (r: Role) => {
    if (r === 'innovator' && blocked) {
      setPanel(issues.find((i) => i.level === 'error')!.panel);
      setTab('right');
      notify(`Not ready for innovators yet. ${issues.find((i) => i.level === 'error')!.message}`, 'error');
      return;
    }
    if (r !== role) setHistory([]);
    setRoleState(r);
  };

  // Undo / redo shortcuts (designer only, and not while typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (role !== 'designer') return;
      const t = e.target as HTMLElement;
      if (t.closest('input[type="text"], input:not([type]), textarea, [contenteditable]')) return;
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        store.undo();
      } else if ((e.key.toLowerCase() === 'z' && e.shiftKey) || e.key.toLowerCase() === 'y') {
        e.preventDefault();
        store.redo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [role, store]);

  const loadProgramme = (p: Programme, message?: string) => {
    update(() => p);
    setRawRecipe(defaultRecipe(p));
    setHistory([]);
    setRoleState('designer');
    if (message) notify(message);
  };

  const onImport = async () => {
    try {
      const p = await pickProgrammeFile();
      loadProgramme(p, `Opened “${p.name}”.`);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Couldn’t open that file.', 'error');
    }
  };

  const designer = role === 'designer';

  return (
    <div className={styles.app}>
      <TopBar
        name={programme.name}
        onName={(name) => update((p) => ({ ...p, name }), 'name')}
        role={role}
        onRole={setRole}
        canUndo={store.canUndo}
        canRedo={store.canRedo}
        onUndo={store.undo}
        onRedo={store.redo}
        onNew={() => setPicker('new')}
        onImport={onImport}
        onExport={() => downloadProgramme(programme)}
        onPreview={() => setRole('innovator')}
        blocked={blocked}
      />

      {!designer && (
        <div className={styles.previewBar} role="status">
          <span>Innovator view: you can apply and chain the moves the designer allowed.</span>
          <Button size="sm" variant="ghost" onClick={() => setRole('designer')}>
            Back to designing
          </Button>
        </div>
      )}

      <nav className={styles.tabs} aria-label="Panels">
        {(
          [
            ['left', designer ? 'Conditions' : 'Recipe'],
            ['centre', designer ? 'Canvas' : 'Outcome'],
            ['right', designer ? 'Inspector' : 'Programme'],
          ] as [Tab, string][]
        ).map(([t, label]) => (
          <button key={t} type="button" aria-pressed={tab === t} className={tab === t ? styles.tabOn : undefined} onClick={() => setTab(t)}>
            {label}
          </button>
        ))}
      </nav>

      <main className={styles.layout} data-tab={tab}>
        <aside className={`${styles.panel} ${styles.left}`} aria-label={designer ? 'Conditions' : 'Recipe builder'}>
          {designer ? (
            <ConditionsPanel
              programme={programme}
              issues={issues}
              selected={panel}
              onSelect={(id) => {
                setPanel(id);
                setTab('right');
              }}
            />
          ) : (
            <RecipeBuilder programme={programme} palette={palette} recipe={recipe} setRecipe={setRawRecipe} />
          )}
        </aside>
        <section className={styles.centre} aria-label="Canvas">
          {designer ? (
            <DesignerCanvas programme={programme} palette={palette} />
          ) : (
            <InnovatorCanvas programme={programme} palette={palette} recipe={recipe} setRecipe={setRawRecipe} history={history} notify={notify} />
          )}
        </section>
        <aside className={`${styles.panel} ${styles.right}`} aria-label={designer ? 'Inspector' : 'Programme card'}>
          {designer ? (
            <Inspector panel={panel} programme={programme} update={update} palette={palette} issues={issues} onPreview={() => setRole('innovator')} canPreview={!blocked} />
          ) : (
            <ProgrammeCard programme={programme} palette={palette} />
          )}
        </aside>
      </main>

      {picker && (
        <TemplatePicker
          first={picker === 'first'}
          onClose={picker === 'new' ? () => setPicker(null) : undefined}
          onPick={(p) => {
            if (picker === 'first') {
              // First load: start fresh without an undo step back to the placeholder.
              store.reset(p);
              setRawRecipe(defaultRecipe(p));
            } else loadProgramme(p, `Started “${p.name}”. Undo to go back.`);
            setPicker(null);
          }}
        />
      )}

      {toast && (
        <div key={toast.id} className={`${styles.toast} ${toast.kind === 'error' ? styles.toastErr : ''}`} role={toast.kind === 'error' ? 'alert' : 'status'}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}
