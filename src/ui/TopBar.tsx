import type { Role } from './persist';
import { Button, Segmented } from './components/controls';
import { ExportIcon, EyeIcon, GridIcon, ImportIcon, RedoIcon, UndoIcon } from './components/Icons';
import styles from './App.module.css';

export function TopBar({
  name,
  onName,
  role,
  onRole,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onNew,
  onImport,
  onExport,
  onPreview,
  blocked,
}: {
  name: string;
  onName: (s: string) => void;
  role: Role;
  onRole: (r: Role) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onNew: () => void;
  onImport: () => void;
  onExport: () => void;
  onPreview: () => void;
  blocked: boolean;
}) {
  const designer = role === 'designer';
  return (
    <header className={styles.topbar}>
      <div className={styles.topLeft}>
        <span className={styles.logo} aria-hidden>
          <span />
          <span />
          <span />
          <span />
        </span>
        {designer ? (
          <input className={styles.nameInput} value={name} onChange={(e) => onName(e.target.value)} aria-label="Programme name" placeholder="Untitled programme" spellCheck={false} />
        ) : (
          <span className={styles.nameText}>{name || 'Untitled programme'}</span>
        )}
      </div>

      <div className={styles.topCentre}>
        <Segmented
          label="Role"
          value={role}
          onChange={onRole}
          options={[
            { value: 'designer', label: 'Designer', title: 'Set the conditions' },
            { value: 'innovator', label: 'Innovator', title: blocked ? 'Fix the issues in your conditions first' : 'Make outcomes inside the conditions' },
          ]}
        />
      </div>

      <div className={styles.topRight}>
        {designer && (
          <>
            <Button variant="ghost" size="sm" onClick={onUndo} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl+Z)">
              <UndoIcon />
            </Button>
            <Button variant="ghost" size="sm" onClick={onRedo} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl+Shift+Z)">
              <RedoIcon />
            </Button>
            <span className={styles.divider} />
            <Button variant="ghost" size="sm" onClick={onNew} title="Start from a template">
              <GridIcon /> <span className={styles.btnText}>New</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={onImport} title="Open a programme file">
              <ImportIcon /> <span className={styles.btnText}>Import</span>
            </Button>
          </>
        )}
        <Button variant="ghost" size="sm" onClick={onExport} title="Save this programme as a file">
          <ExportIcon /> <span className={styles.btnText}>Export</span>
        </Button>
        {designer && (
          <Button variant="primary" size="sm" onClick={onPreview} title={blocked ? 'Fix the issues in your conditions first' : 'See what innovators see'}>
            <EyeIcon /> <span className={styles.btnText}>Preview as innovator</span>
          </Button>
        )}
      </div>
    </header>
  );
}
