import { TEMPLATES } from '../engine';
import { ExportMenu, type ExportTarget } from './ExportMenu';
import { ChevronDownIcon, GroupIcon, LogoMark, MoonIcon, NumbersIcon, RedoIcon, ResetIcon, SunIcon, UndoIcon } from './icons';
import { useLibrary } from './library';
import { Badge, IconButton, cx } from './primitives';
import { useUI, type Source, type View } from './uiStore';


interface Props {
  name: string;
  onName: (s: string) => void;
  /** Why the Innovator tab is disabled, if it is. */
  innovatorBlocked: string | null;
  /** Why the Evolve tab is disabled, if it is. */
  evolveBlocked: string | null;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onReset: () => void;
  onSource: (s: Source) => void;
  publishVersion: number;
  publishBlocked: string | null;
  onPublish: () => void;
  exportTarget: ExportTarget;
  onImport: () => void;
  numbersAvailable: boolean;
}

/** Top toolbar (48px), laid out like the IEC Lab's. */
export function Toolbar(props: Props) {
  const { theme, toggleTheme, role, setRole, source, overlays, toggleOverlay, designerView, innovatorView, set } = useUI();
  const entries = useLibrary((s) => s.entries);
  const designer = role === 'designer';
  const evolving = role === 'evolve';
  const groupOn = designer ? designerView === 'group' : !evolving && innovatorView === 'group';

  const tab = (r: View, label: string, disabledReason: string | null) => (
    <button
      key={r}
      onClick={() => setRole(r)}
      disabled={!!disabledReason}
      title={disabledReason ?? (r === 'designer' ? 'Set the conditions' : r === 'innovator' ? 'Make outcomes inside the conditions' : 'Evolve recipes by choosing, Blind Watchmaker style')}
      aria-pressed={role === r}
      className={cx(
        'h-7 rounded px-2.5 text-ui',
        role === r ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-hover hover:text-text',
        disabledReason && 'cursor-not-allowed opacity-40 hover:bg-transparent hover:text-muted',
      )}
    >
      {label}
    </button>
  );

  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border bg-panel px-2">
      {/* Left: identity and programme name */}
      <div className="flex shrink-0 items-center gap-1">
        <div className="flex h-8 w-8 items-center justify-center text-accent" title="Programme Designer">
          <LogoMark />
        </div>
        {designer ? (
          <input
            aria-label="Programme name"
            value={props.name}
            onChange={(e) => props.onName(e.target.value)}
            className="h-8 w-40 truncate rounded-md border border-transparent bg-transparent px-2 text-ui-lg font-medium text-text outline-none hover:border-border focus:border-accent"
          />
        ) : (
          <span className="w-40 truncate px-2 text-ui-lg font-medium text-text">{props.name}</span>
        )}
      </div>

      <div className="mx-1 h-5 w-px bg-border" />

      <nav className="flex gap-1" aria-label="View">
        {tab('designer', 'Designer', null)}
        {tab('innovator', 'Innovator', props.innovatorBlocked)}
        {tab('evolve', 'Evolve', props.evolveBlocked)}
      </nav>
      {!designer && <Badge>Preview</Badge>}

      {/* Template */}
      <div className="relative ml-2 flex h-8 w-52 shrink-0 items-center rounded-md hover:bg-hover" title="Start from a template or a saved programme">
        <span className="pointer-events-none absolute left-2 text-ui-sm text-faint">Template</span>
        <select
          aria-label="Template"
          value={source}
          disabled={!designer}
          onChange={(e) => props.onSource(e.target.value as Source)}
          className="h-8 w-full cursor-pointer appearance-none truncate bg-transparent pr-7 pl-16 text-ui text-text outline-none disabled:cursor-not-allowed disabled:text-faint"
        >
          {TEMPLATES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
          {entries.length > 0 && <option disabled>──────────</option>}
          {entries.map((e) => (
            <option key={e.id} value={`lib:${e.id}`}>
              {e.name}
              {e.version ? ` v${e.version}` : ' (draft)'}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-2 text-muted">
          <ChevronDownIcon />
        </span>
      </div>

      {/* Centre */}
      <div className="mx-auto flex items-center gap-0.5">
        <IconButton label={evolving ? 'Back a generation (Z)' : 'Undo (Z)'} onClick={props.onUndo} disabled={!props.canUndo}>
          <UndoIcon />
        </IconButton>
        <IconButton label={evolving ? 'Forward a generation (⇧Z)' : 'Redo (⇧Z)'} onClick={props.onRedo} disabled={!props.canRedo}>
          <RedoIcon />
        </IconButton>
        <IconButton label="Reset to template" onClick={props.onReset} disabled={!designer}>
          <ResetIcon />
        </IconButton>
        <div className="mx-1 h-5 w-px bg-border" />
        <IconButton
          label="Show numbers (N)"
          onClick={() => toggleOverlay('numbers')}
          active={overlays.numbers && props.numbersAvailable}
          disabled={!props.numbersAvailable}
          hint={props.numbersAvailable ? undefined : 'the designer hid labels from innovators'}
        >
          <NumbersIcon />
        </IconButton>
        <IconButton
          label="Group view (G)"
          onClick={() => (designer ? set({ designerView: groupOn ? 'frame' : 'group' }) : set({ innovatorView: groupOn ? 'outcome' : 'group' }))}
          active={groupOn}
          disabled={evolving}
          hint={evolving ? 'not used in Evolve' : undefined}
        >
          <GroupIcon />
        </IconButton>
      </div>

      {/* Right */}
      <div className="flex items-center gap-1">
        {designer && (
          <button
            onClick={props.onPublish}
            disabled={!!props.publishBlocked}
            title={props.publishBlocked ?? 'Save a locked version for innovators'}
            className="h-7 rounded border border-accent px-3 text-ui font-medium text-accent hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
          >
            Publish v{props.publishVersion}
          </button>
        )}
        <ExportMenu target={props.exportTarget} onImport={props.onImport} />
        <IconButton label="Keyboard shortcuts (?)" onClick={() => set({ shortcutsOpen: true })}>
          <span className="text-ui font-medium">?</span>
        </IconButton>
        <IconButton label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onClick={toggleTheme}>
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </IconButton>
      </div>
    </header>
  );
}
