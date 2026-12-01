import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { decodeRecipe, encodeRecipe, normaliseRecipe, spaceSize, type Issue, type Programme, type Recipe } from '../engine';
import { CopyIcon } from './icons';
import { copyText } from './persist';
import { cx } from './primitives';
import { formatBig, tightness } from './space';
import { useUI, type MoveSection } from './uiStore';
import { useEvolve } from './evolveStore';
import { current as currentGeneration } from '../engine/evolve';
import { versionAt } from './evolve/shared';

const NOTICE_MS = 4000;

/** Right-hand slot: a recent confirmation, or when the work was last saved. */
function SavedSlot() {
  const notice = useUI((s) => s.notice);
  const savedAt = useUI((s) => s.savedAt);
  const [, tick] = useState(0);
  useEffect(() => {
    if (!notice) return;
    const left = NOTICE_MS - (Date.now() - notice.at);
    if (left <= 0) return;
    const t = setTimeout(() => tick((n) => n + 1), left);
    return () => clearTimeout(t);
  }, [notice]);
  const fresh = notice && Date.now() - notice.at < NOTICE_MS;
  const time = savedAt ? new Date(savedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : null;
  return (
    <span className={cx('ml-auto min-w-0 truncate', fresh ? 'text-text' : 'text-faint')} role="status" title={fresh ? notice.text : undefined}>
      {fresh ? notice.text : time ? `Saved locally · ${time}` : 'Not saved yet'}
    </span>
  );
}

function Bar({ children }: { children: ReactNode }) {
  return <div className="relative flex h-9 shrink-0 items-center gap-4 border-t border-border bg-panel px-3 text-ui-sm whitespace-nowrap text-muted">{children}</div>;
}

/** Which condition (and Moves section) an issue belongs to. */
export function issueTarget(issue: Issue): { panel: Issue['panel']; section: MoveSection | null } {
  const c = issue.code;
  if (c === 'magic-size' || c === 'custom-path' || c === 'empty-placement') return { panel: 'moves', section: 'placement' };
  if (c === 'empty-combine') return { panel: 'moves', section: 'combine' };
  if (c === 'empty-chance') return { panel: 'moves', section: 'chance' };
  if (c === 'empty-groupStep') return { panel: 'moves', section: 'group' };
  if (c.endsWith('-empty') || c === 'chain-zero') return { panel: 'moves', section: 'series' };
  return { panel: issue.panel, section: null };
}

/** Designer status bar: search space, tightness meter, warnings, save state. */
export function DesignerStatusBar({ programme, issues }: { programme: Programme; issues: Issue[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const size = useMemo(() => spaceSize(programme), [programme]);
  const tight = useMemo(() => tightness(programme), [programme]);
  const pct = Math.round(tight.openness * 100);
  const errors = issues.filter((i) => i.level === 'error').length;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [open]);
  useEffect(() => {
    if (!issues.length) setOpen(false);
  }, [issues.length]);

  return (
    <Bar>
      <span title="Distinct arrangements of these pieces in the frame, and distinct recipes the toolbox allows (ignoring chance seeds)">
        Arrangements <b className="font-medium text-text">10^{size.arrangementsLog10.toFixed(1)}</b> · Recipes <b className="font-medium text-text">{formatBig(size.recipesAvailable)}</b>
      </span>
      <span className="flex items-center gap-1.5" title={`Reaches 10^${tight.log10.toFixed(1)} of 10^${tight.fullLog10.toFixed(1)} recipes the system allows with every move and option open (log scale)`}>
        Tightness
        <span className="relative h-1.5 w-28 overflow-hidden rounded-full bg-active">
          <span className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: `${Math.max(1, pct)}%` }} />
        </span>
        <span className="whitespace-nowrap">
          {tight.label} ({pct}% open)
        </span>
      </span>
      <div ref={ref}>
        <button
          onClick={() => setOpen(!open)}
          disabled={!issues.length}
          aria-expanded={open}
          className={cx('h-6 rounded px-2', issues.length ? 'bg-error/15 text-error hover:bg-error/25' : 'text-faint')}
        >
          {issues.length ? `${issues.length} warning${issues.length > 1 ? 's' : ''}${errors ? ` · ${errors} blocking` : ''}` : 'No warnings'}
        </button>
        {open && issues.length > 0 && (
          <ul className="absolute bottom-10 left-3 z-30 max-h-80 w-[32rem] space-y-0.5 overflow-y-auto rounded-md border border-border bg-panel p-1 text-ui text-text shadow-lg">
            {issues.map((issue, i) => (
              <li key={i}>
                <button
                  onClick={() => {
                    const t = issueTarget(issue);
                    useUI.getState().select(t.panel, t.section);
                    useUI.getState().set({ designerLeft: 'conditions' });
                    setOpen(false);
                  }}
                  className="flex w-full items-start gap-2 rounded px-2 py-1.5 text-left hover:bg-hover"
                >
                  <span className={cx('mt-1 h-1.5 w-1.5 shrink-0 rounded-full', issue.level === 'error' ? 'bg-error' : 'border border-error')} />
                  <span>{issue.message}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <SavedSlot />
    </Bar>
  );
}

/** Innovator status bar: recipe code (copy / paste), chain length, recipes available. */
export function InnovatorStatusBar({ programme, recipe, setRecipe }: { programme: Programme; recipe: Recipe; setRecipe: (r: Recipe) => void }) {
  const notify = useUI((s) => s.notify);
  const [pasting, setPasting] = useState(false);
  const [text, setText] = useState('');
  const [bad, setBad] = useState(false);
  const code = encodeRecipe(recipe);
  const max = programme.moves.maxChainLength;

  const apply = () => {
    const r = decodeRecipe(text);
    if (!r) return setBad(true);
    const n = normaliseRecipe(programme, r);
    setRecipe(n);
    setPasting(false);
    setText('');
    notify(JSON.stringify(n) === JSON.stringify(r) ? 'Recipe loaded' : 'Recipe loaded; moves this programme doesn’t allow were left out');
  };

  return (
    <Bar>
      <span className="flex min-w-0 items-center gap-1.5">
        Recipe
        <code className="max-w-44 truncate font-mono text-text" title={code}>
          {code}
        </code>
        <button
          onClick={async () => notify((await copyText(code)) ? 'Recipe code copied' : `Couldn’t reach the clipboard: ${code}`)}
          className="flex h-6 items-center gap-1 rounded px-1.5 hover:bg-hover hover:text-text"
          title="Copy the recipe code"
        >
          <CopyIcon /> Copy
        </button>
        {pasting ? (
          <form
            className="flex items-center gap-1"
            onSubmit={(e) => {
              e.preventDefault();
              apply();
            }}
          >
            <input
              autoFocus
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setBad(false);
              }}
              onKeyDown={(e) => e.key === 'Escape' && setPasting(false)}
              onBlur={() => !text && setPasting(false)}
              placeholder="Paste a code, then Enter"
              aria-label="Recipe code"
              aria-invalid={bad}
              className={cx('h-6 w-48 rounded border bg-hover px-1.5 font-mono text-ui text-text outline-none focus:border-accent', bad ? 'border-error' : 'border-transparent')}
            />
            {bad && <span className="text-error">Not a recipe code</span>}
          </form>
        ) : (
          <button onClick={() => setPasting(true)} className="h-6 rounded px-1.5 hover:bg-hover hover:text-text">
            Paste code
          </button>
        )}
      </span>
      <span>
        <b className="font-medium text-text">{recipe.seriesMoves.length}</b> of {max} move{max === 1 ? '' : 's'}
      </span>
      {programme.roles.innovatorCanSeeSpaceSize && (
        <span>
          Recipes available <b className="font-medium text-text">{formatBig(spaceSize(programme).recipesAvailable)}</b>
        </span>
      )}
      <SavedSlot />
    </Bar>
  );
}

/** Evolve status bar: generation, decisions, step, distinct children, the selected version's code. */
export function EvolveStatusBar({ programme }: { programme: Programme }) {
  const run = useEvolve((s) => s.run);
  const selected = useUI((s) => s.evolveSelected);
  const notify = useUI((s) => s.notify);
  if (!run) return <Bar>{null}<SavedSlot /></Bar>;
  const gen = currentGeneration(run);
  const v = versionAt(programme, run, selected ?? 4) ?? versionAt(programme, run, 4)!;
  return (
    <Bar>
      <span>
        Generation <b className="font-medium text-text tabular-nums">{gen.n}</b> · Decisions <b className="font-medium text-text tabular-nums">{run.decisions.length}</b> · Step{' '}
        <b className="font-medium text-text">±{run.step}</b>
      </span>
      <span className={cx(gen.children.length < 8 && 'text-text')}>
        {gen.children.length} of 8 distinct
      </span>
      <span className="flex min-w-0 items-center gap-1.5">
        {v.childNo ? `Child ${v.childNo}` : 'Parent'}
        <code className="max-w-32 truncate font-mono text-text" title={v.code}>
          {v.code}
        </code>
        <button
          onClick={async () => notify((await copyText(v.code)) ? 'Recipe code copied' : `Couldn’t reach the clipboard: ${v.code}`)}
          className="flex h-6 items-center gap-1 rounded px-1.5 hover:bg-hover hover:text-text"
          title="Copy the recipe code"
        >
          <CopyIcon /> Copy
        </button>
      </span>
      <SavedSlot />
    </Bar>
  );
}
