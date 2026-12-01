import { useUI } from './uiStore';

const GROUPS: { title: string; rows: [string, string][] }[] = [
  {
    title: 'Canvas',
    rows: [
      ['Scroll', 'Pan'],
      ['⌘ / Ctrl + scroll', 'Zoom around the pointer'],
      ['Space + drag', 'Pan'],
      ['0', 'Zoom to fit'],
    ],
  },
  {
    title: 'Views',
    rows: [
      ['F', 'Frame (designer) or Outcome (innovator)'],
      ['V', 'Variants: 12 outcomes from the current conditions'],
      ['G', 'Group: eight pictures, colours shifted step by step'],
      ['N', 'Show or hide step numbers'],
      ['Q', 'Show or hide quarter guides'],
    ],
  },
  {
    title: 'Editing',
    rows: [
      ['Z  or  ⌘ Z', 'Undo'],
      ['⇧ Z  or  ⌘ ⇧ Z', 'Redo'],
      ['Esc', 'Clear the selection, or cancel drawing a path'],
      ['Enter', 'Finish drawing a path'],
    ],
  },
  {
    title: 'Innovator',
    rows: [
      ['R', 'Roll chance again'],
      ['⌫', 'Remove the last move from the recipe'],
    ],
  },
  {
    title: 'Evolve',
    rows: [
      ['1 – 9', 'Select a version by grid position'],
      ['Enter', 'Breed from the selected version (re-breed if it’s the parent)'],
      ['Double-click', 'Breed straight away'],
      ['Z  or  ⇧ Z', 'Back or forward a generation'],
      ['[  or  ]', 'Step size down or up'],
      ['P', 'Grid or Parent view'],
      ['C', 'Show or hide the change labels'],
      ['Esc', 'Clear the selection'],
    ],
  },
  {
    title: 'Help',
    rows: [['?', 'Show or hide this sheet']],
  },
];

/** The keyboard shortcut sheet, opened with ?. */
export function ShortcutSheet() {
  const open = useUI((s) => s.shortcutsOpen);
  const close = () => useUI.getState().set({ shortcutsOpen: false });
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6" onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-label="Keyboard shortcuts" className="max-h-full w-[560px] max-w-full overflow-y-auto rounded-md border border-border bg-panel p-5 shadow-lg">
        <div className="mb-3 flex items-center">
          <span className="text-ui-lg font-medium text-text">Keyboard shortcuts</span>
          <button onClick={close} aria-label="Close" className="ml-auto flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-hover hover:text-text">
            ✕
          </button>
        </div>
        {GROUPS.map((g) => (
          <section key={g.title} className="mb-3">
            <div className="mb-1 text-ui-sm font-semibold tracking-wide text-faint uppercase">{g.title}</div>
            {g.rows.map(([keys, what]) => (
              <div key={keys} className="flex items-center gap-3 border-t border-border py-1.5 text-ui first:border-t-0">
                <kbd className="w-36 shrink-0 font-sans text-text">
                  {keys.split('  ').map((k) =>
                    k === 'or' ? (
                      <span key={k} className="mr-1 text-ui-sm text-faint">
                        or
                      </span>
                    ) : (
                      <span key={k} className="mr-1 inline-block rounded border border-border bg-hover px-1.5 py-px text-ui-sm">
                        {k}
                      </span>
                    ),
                  )}
                </kbd>
                <span className="text-muted">{what}</span>
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
