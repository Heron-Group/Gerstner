import { useEffect, useRef } from 'react';
import { Badge, SectionHeader, Tabs } from '../primitives';
import { useUI } from '../uiStore';
import { MovesPanel } from './MovesPanel';
import { learnSpace, PANELS } from './panelMeta';
import { FieldPanel, HandoverPanel, LabelsPanel, PiecesPanel, QuartersPanel, SeriesPanel, VariablePanel, type PanelProps } from './panels';

/** Right panel (300px): Design and Learn tabs for the selected condition. */
export function Inspector(props: PanelProps) {
  const tab = useUI((s) => s.designerRight);
  const panel = useUI((s) => s.selected);
  const section = useUI((s) => s.moveSection);
  const set = useUI((s) => s.set);
  const scroller = useRef<HTMLDivElement>(null);

  // Selecting a Moves sub-row scrolls to its section; selecting a condition scrolls to the top.
  useEffect(() => {
    if (tab !== 'design') return;
    const el = section ? document.getElementById(`moves-${section}`) : null;
    if (el && scroller.current) scroller.current.scrollTo({ top: el.offsetTop - 4 });
    else scroller.current?.scrollTo({ top: 0 });
  }, [panel, section, tab]);

  return (
    <aside className="flex w-[300px] shrink-0 flex-col border-l border-border bg-panel">
      <Tabs
        tabs={[
          { id: 'design', label: 'Design' },
          { id: 'learn', label: 'Learn' },
        ]}
        value={tab}
        onChange={(designerRight) => set({ designerRight })}
      />
      <div ref={scroller} className="relative min-h-0 flex-1 overflow-y-auto">
        {tab === 'design' ? (
          <>
            {panel === 'pieces' && <PiecesPanel {...props} />}
            {panel === 'variable' && <VariablePanel />}
            {panel === 'series' && <SeriesPanel {...props} />}
            {panel === 'field' && <FieldPanel {...props} />}
            {panel === 'quarters' && <QuartersPanel {...props} />}
            {panel === 'labels' && <LabelsPanel {...props} />}
            {panel === 'moves' && <MovesPanel {...props} />}
            {panel === 'handover' && <HandoverPanel {...props} />}
          </>
        ) : (
          <LearnTab {...props} />
        )}
      </div>
    </aside>
  );
}

/** Learn: what the selected condition is, with an example, and how it shapes the search space. */
function LearnTab({ programme }: PanelProps) {
  const id = useUI((s) => s.selected);
  const meta = PANELS.find((p) => p.id === id)!;
  const lock = meta.lock(programme);
  return (
    <div className="pb-6">
      <div className="px-4 pt-4">
        <div className="flex items-center gap-2">
          <span className="text-ui-lg font-medium text-text">{meta.title}</span>
          {lock && <Badge>{lock === 'fixed' ? 'Locked' : 'Set'}</Badge>}
        </div>
        <p className="mt-2 text-ui text-muted">{meta.explain}</p>
        <p className="mt-2 text-ui text-muted">{meta.example}</p>
      </div>
      <SectionHeader>Search space</SectionHeader>
      <p className="px-4 text-ui text-muted">{learnSpace(id, programme)}</p>
      <SectionHeader>Programmes</SectionHeader>
      <p className="px-4 text-ui text-muted">
        After Karl Gerstner’s <i>Designing Programmes</i> (1964): instead of one solution, you design the conditions from which many solutions can be made. You decide
        what is fixed and which moves exist; innovators decide which moves to use, and in what order.
      </p>
    </div>
  );
}
