import type { PanelId } from '../../engine';
import { MovesPanel } from './MovesPanel';
import { PANELS } from './panelMeta';
import { FieldPanel, HandoverPanel, LabelsPanel, PiecesPanel, QuartersPanel, SeriesPanel, VariablePanel, type PanelProps } from './panels';
import styles from './designer.module.css';

export function Inspector({ panel, onPreview, canPreview, ...props }: PanelProps & { panel: PanelId; onPreview: () => void; canPreview: boolean }) {
  const meta = PANELS.find((p) => p.id === panel)!;
  const index = PANELS.indexOf(meta);
  return (
    <div className={styles.inspector}>
      <div className={styles.panelHeader}>
        <h2>
          <span className={styles.checkNum}>{index + 1}</span> {meta.title}
        </h2>
        <span className={styles.panelSub}>Inspector</span>
      </div>
      <div className={styles.inspectorBody} key={panel}>
        {panel === 'pieces' && <PiecesPanel {...props} />}
        {panel === 'variable' && <VariablePanel />}
        {panel === 'series' && <SeriesPanel {...props} />}
        {panel === 'field' && <FieldPanel {...props} />}
        {panel === 'quarters' && <QuartersPanel {...props} />}
        {panel === 'labels' && <LabelsPanel {...props} />}
        {panel === 'moves' && <MovesPanel {...props} />}
        {panel === 'handover' && <HandoverPanel {...props} onPreview={onPreview} canPreview={canPreview} />}
      </div>
    </div>
  );
}
