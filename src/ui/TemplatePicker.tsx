import { useMemo } from 'react';
import { buildSeries, defaultRecipe, isLight, oklchToHex, render, TEMPLATES, type Programme } from '../engine';
import { Frame } from './components/Frame';
import { Modal } from './components/Modal';
import styles from './App.module.css';

function Preview({ make }: { make: () => Programme }) {
  const p = useMemo(make, [make]);
  const palette = useMemo(() => {
    const colours = buildSeries(p);
    return { colours, hex: colours.map(oklchToHex), light: colours.map(isLight) };
  }, [p]);
  const recipe = useMemo(() => (p.name === 'Carro 64' ? { ...defaultRecipe(p), seriesMoves: [{ type: 'zigzag' as const, param: 0 }] } : defaultRecipe(p)), [p]);
  return <Frame outcome={render(p, recipe)} programme={p} palette={palette} piecePx={16} animate={false} />;
}

export function TemplatePicker({ onPick, onClose, first }: { onPick: (p: Programme) => void; onClose?: () => void; first: boolean }) {
  return (
    <Modal title={first ? 'Start a programme' : 'New programme'} onClose={onClose} width={600}>
      <p className={styles.pickerLead}>
        A programme is a set of conditions: you decide <b>what</b> (pieces, colours, field, allowed moves), and innovators decide <b>how</b> (which moves,
        in which order). Pick a starting point.
        {!first && ' Your current programme will be replaced; you can undo this.'}
      </p>
      <div className={styles.templates}>
        {TEMPLATES.map((t) => (
          <button key={t.id} type="button" className={styles.template} onClick={() => onPick(t.make())}>
            <Preview make={t.make} />
            <span className={styles.templateName}>{t.name}</span>
            <span className={styles.templateDesc}>{t.description}</span>
          </button>
        ))}
      </div>
    </Modal>
  );
}
