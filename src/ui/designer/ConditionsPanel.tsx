import type { Issue, PanelId, Programme } from '../../engine';
import { CheckCircleIcon, ErrorIcon, LockIcon, UnlockIcon, WarnIcon } from '../components/Icons';
import { conditionCounts, panelStatus, PANELS } from './panelMeta';
import styles from './designer.module.css';

export function ConditionsPanel({ programme, issues, selected, onSelect }: { programme: Programme; issues: Issue[]; selected: PanelId; onSelect: (id: PanelId) => void }) {
  const counts = conditionCounts(programme);
  const errors = issues.filter((i) => i.level === 'error').length;
  const warnings = issues.length - errors;
  return (
    <div className={styles.conditions}>
      <div className={styles.panelHeader}>
        <h2>Conditions</h2>
        <span className={styles.panelSub}>You decide what. Innovators decide how.</span>
      </div>
      <ol className={styles.checklist}>
        {PANELS.map((panel, i) => {
          const status = panelStatus(panel.id, issues);
          const lock = panel.lock(programme);
          const active = selected === panel.id;
          return (
            <li key={panel.id}>
              <button type="button" className={`${styles.checkRow} ${active ? styles.checkRowOn : ''}`} onClick={() => onSelect(panel.id)} aria-current={active ? 'step' : undefined}>
                <span className={`${styles.status} ${styles[status]}`} aria-label={status === 'ok' ? 'Valid' : status === 'warning' ? 'Has warnings' : 'Needs fixing'}>
                  {status === 'ok' ? <CheckCircleIcon size={16} /> : status === 'warning' ? <WarnIcon size={16} /> : <ErrorIcon size={16} />}
                </span>
                <span className={styles.checkText}>
                  <span className={styles.checkTitle}>
                    <span className={styles.checkNum}>{i + 1}</span> {panel.title}
                  </span>
                  <span className={styles.checkSummary}>{panel.summary(programme)}</span>
                </span>
                {lock && (
                  <span className={styles.lock} title={lock === 'fixed' ? 'Fixed by you' : 'Innovators have choices here'} aria-label={lock === 'fixed' ? 'Fixed' : 'Open'}>
                    {lock === 'fixed' ? <LockIcon size={14} /> : <UnlockIcon size={14} />}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      <div className={styles.summaryCard}>
        <div className={styles.summaryLine}>
          <span>
            <LockIcon size={12} /> Fixed: <b>{counts.fixed}</b>
          </span>
          <span>·</span>
          <span>
            <UnlockIcon size={12} /> Open: <b>{counts.open}</b>
          </span>
          <span>·</span>
          <span>
            Moves allowed: <b>{counts.movesAllowed}</b>
          </span>
        </div>
        {errors > 0 ? (
          <p className={styles.summaryErr}>
            {errors} thing{errors === 1 ? '' : 's'} to fix before innovators can use this programme.
          </p>
        ) : (
          <p className={styles.summaryOk}>Ready for innovators{warnings ? ` · ${warnings} warning${warnings === 1 ? '' : 's'}` : ''}.</p>
        )}
      </div>
    </div>
  );
}
