import { useState } from 'react';
import { validateCustomPath } from '../../engine';
import type { Palette } from '../hooks';
import { Button } from './controls';
import { Modal } from './Modal';
import styles from './PathDrawer.module.css';

/** Draw a path through one m×m quarter by clicking cells in order. */
export function PathDrawer({
  m,
  palette,
  initialName,
  initialPath = [],
  takenNames,
  onSave,
  onClose,
}: {
  m: number;
  palette: Palette;
  initialName: string;
  initialPath?: number[];
  takenNames: string[];
  onSave: (name: string, path: number[]) => void;
  onClose: () => void;
}) {
  const [path, setPath] = useState<number[]>(initialPath);
  const [name, setName] = useState(initialName);
  const total = m * m;
  const error = validateCustomPath(path, m);
  const nameTaken = name.trim() !== initialName && takenNames.includes(name.trim());
  const nameOk = name.trim().length > 0 && !nameTaken;
  const cellPx = Math.min(56, Math.floor(320 / m));
  const centre = (c: number) => ({ x: (c % m) * cellPx + cellPx / 2, y: Math.floor(c / m) * cellPx + cellPx / 2 });

  const add = (cell: number) => {
    if (path.includes(cell)) return;
    setPath([...path, cell]);
  };

  let status: string;
  if (path.length === 0) status = `Click the cells in the order the series should fill them. Start anywhere.`;
  else if (!error) status = `Every cell is visited once. Ready to save.`;
  else status = `${path.length} of ${total} cells. ${total - path.length} to go.`;

  return (
    <Modal
      title="Draw a path"
      onClose={onClose}
      width={460}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!!error || !nameOk} onClick={() => onSave(name.trim(), path)}>
            Save path
          </Button>
        </>
      }
    >
      <p className={styles.lead}>
        Series position 1 goes in the first cell you click, position 2 in the next, and so on. The same path fills every quarter.
      </p>
      <div className={styles.board}>
        <div className={styles.grid} style={{ gridTemplateColumns: `repeat(${m}, ${cellPx}px)`, gridAutoRows: `${cellPx}px` }} role="grid" aria-label={`${m} by ${m} quarter`}>
          {Array.from({ length: total }, (_, cell) => {
            const k = path.indexOf(cell);
            const used = k >= 0;
            return (
              <button
                key={cell}
                type="button"
                className={`${styles.cell} ${used ? styles.used : ''}`}
                style={used ? { background: palette.hex[k % palette.hex.length] } : undefined}
                onClick={() => add(cell)}
                aria-label={used ? `Row ${Math.floor(cell / m) + 1}, column ${(cell % m) + 1}: position ${k + 1}` : `Row ${Math.floor(cell / m) + 1}, column ${(cell % m) + 1}: empty`}
                aria-disabled={used}
              >
                {used && <span className={styles.num}>{k + 1}</span>}
              </button>
            );
          })}
        </div>
        <svg className={styles.overlay} width={cellPx * m} height={cellPx * m} aria-hidden>
          <polyline
            points={path.map((c) => `${centre(c).x},${centre(c).y}`).join(' ')}
            fill="none"
            stroke="rgba(20,20,20,.55)"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <p className={`${styles.status} ${!error ? styles.ok : ''}`} role="status">
        {status}
      </p>
      <div className={styles.tools}>
        <Button size="sm" onClick={() => setPath(path.slice(0, -1))} disabled={!path.length}>
          Undo last cell
        </Button>
        <Button size="sm" onClick={() => setPath([])} disabled={!path.length}>
          Clear
        </Button>
        <label className={styles.name}>
          <span>Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!nameOk} />
        </label>
      </div>
      {nameTaken && <p className={styles.err}>There is already a path with this name.</p>}
    </Modal>
  );
}
