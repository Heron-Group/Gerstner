import { useEffect, useRef } from 'react';

/** The one dialog in the tool: confirming a delete from the Library. */
export function ConfirmDialog({ title, detail, confirm, onConfirm, onCancel }: { title: string; detail: string; confirm: string; onConfirm: () => void; onCancel: () => void }) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6" onPointerDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div role="alertdialog" aria-label={title} className="w-80 rounded-md border border-border bg-panel p-4 shadow-lg">
        <div className="text-ui-lg font-medium text-text">{title}</div>
        <p className="mt-1 text-ui text-muted">{detail}</p>
        <div className="mt-4 flex justify-end gap-2">
          <button ref={cancelRef} onClick={onCancel} className="h-7 rounded bg-active px-2.5 text-ui text-text hover:bg-hover">
            Cancel
          </button>
          <button onClick={onConfirm} className="h-7 rounded border border-error px-2.5 text-ui font-medium text-error hover:bg-error/15">
            {confirm}
          </button>
        </div>
      </div>
    </div>
  );
}
