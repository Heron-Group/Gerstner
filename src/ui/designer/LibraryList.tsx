import { useState } from 'react';
import type { Programme } from '../../engine';
import { ConfirmDialog } from '../ConfirmDialog';
import { useLibrary } from '../library';
import type { LibraryEntry } from '../persist';
import { EmptyState, SectionHeader } from '../primitives';

function when(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

/** Published versions and saved drafts, as 32px rows with hover actions. */
export function LibraryList({ current, onOpen }: { current: Programme; onOpen: (e: LibraryEntry) => void }) {
  const entries = useLibrary((s) => s.entries);
  const { saveDraft, duplicate, remove } = useLibrary.getState();
  const [deleting, setDeleting] = useState<LibraryEntry | null>(null);
  const published = entries.filter((e) => e.kind === 'published');
  const drafts = entries.filter((e) => e.kind === 'draft');

  const list = (items: LibraryEntry[]) => (
    <ul className="px-2">
      {items.map((e) => (
        <li key={e.id} className="group flex h-8 items-center gap-2 rounded-md px-2 text-ui text-text hover:bg-hover">
          <span className="min-w-0 flex-1 truncate" title={e.name}>
            {e.name}
          </span>
          {e.version && <span className="text-ui-sm text-muted">v{e.version}</span>}
          <span className="text-ui-sm text-faint group-hover:hidden">{when(e.savedAt)}</span>
          <span className="hidden gap-0.5 group-hover:flex">
            <RowButton label="Open in the designer" onClick={() => onOpen(e)}>
              ↗
            </RowButton>
            <RowButton label="Duplicate as a draft" onClick={() => duplicate(e.id)}>
              ⧉
            </RowButton>
            <RowButton label="Delete" onClick={() => setDeleting(e)}>
              ✕
            </RowButton>
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="pb-4">
      <div className="flex items-center px-4 pt-3 pb-1">
        <span className="flex-1 text-ui-sm text-muted">Saved in this browser</span>
        <button onClick={() => saveDraft(current)} className="h-6 rounded px-1.5 text-ui-sm text-muted hover:bg-hover hover:text-text" title="Save the current programme as a draft">
          + Save draft
        </button>
      </div>
      {entries.length === 0 ? (
        <EmptyState title="Nothing saved yet">Publish a version for innovators, or save a draft, and it appears here.</EmptyState>
      ) : (
        <>
          {published.length > 0 && (
            <>
              <SectionHeader>Published</SectionHeader>
              {list(published)}
            </>
          )}
          {drafts.length > 0 && (
            <>
              <SectionHeader>Drafts</SectionHeader>
              {list(drafts)}
            </>
          )}
        </>
      )}
      {deleting && (
        <ConfirmDialog
          title={`Delete “${deleting.name}${deleting.version ? ` v${deleting.version}` : ''}”?`}
          detail={deleting.kind === 'published' ? 'Innovators will no longer be able to open this version. This can’t be undone.' : 'This can’t be undone.'}
          confirm="Delete"
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            remove(deleting.id);
            setDeleting(null);
          }}
        />
      )}
    </div>
  );
}

function RowButton({ label, onClick, children }: { label: string; onClick: () => void; children: string }) {
  return (
    <button title={label} aria-label={label} onClick={onClick} className="h-5 w-5 rounded text-ui-sm text-muted hover:bg-active hover:text-text">
      {children}
    </button>
  );
}
