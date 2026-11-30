import { useEffect, useRef, useState, type ReactNode } from 'react';
import { formatOklch, hexToOklch, oklchToHex, type OKLCH } from '../../engine';
import { Slider } from './controls';
import styles from './OklchPicker.module.css';

function gradient(stops: OKLCH[]): string {
  return `linear-gradient(to right, ${stops.map(oklchToHex).join(', ')})`;
}

const r3 = (x: number) => Math.round(x * 1000) / 1000;

/** OKLCH picker: lightness, chroma and hue sliders, plus a hex field. */
export function OklchPicker({ value, onChange, title }: { value: OKLCH; onChange: (c: OKLCH) => void; title?: string }) {
  const hex = oklchToHex(value);
  const [hexText, setHexText] = useState(hex);
  const [hexBad, setHexBad] = useState(false);
  useEffect(() => {
    setHexText(hex);
    setHexBad(false);
  }, [hex]);

  const lStops = Array.from({ length: 9 }, (_, i) => ({ ...value, l: i / 8 }));
  const cStops = Array.from({ length: 9 }, (_, i) => ({ ...value, c: (i / 8) * 0.37 }));
  const hStops = Array.from({ length: 13 }, (_, i) => ({ ...value, c: Math.max(value.c, 0.08), h: (i / 12) * 360 }));

  const commitHex = () => {
    const c = hexToOklch(hexText);
    if (c) onChange({ l: r3(c.l), c: r3(c.c), h: c.c < 0.002 ? value.h : Math.round(c.h) });
    else setHexBad(true);
  };

  return (
    <div className={styles.picker}>
      <div className={styles.head}>
        <span className={styles.preview} style={{ background: hex }} />
        <div>
          {title && <div className={styles.title}>{title}</div>}
          <div className={styles.values}>{formatOklch(value)}</div>
        </div>
      </div>
      <Slider label="Lightness" value={value.l} min={0} max={1} step={0.01} format={(v) => v.toFixed(2)} background={gradient(lStops)} onChange={(l) => onChange({ ...value, l })} />
      <Slider label="Chroma" value={value.c} min={0} max={0.37} step={0.005} format={(v) => v.toFixed(3)} background={gradient(cStops)} onChange={(c) => onChange({ ...value, c })} />
      <Slider label="Hue" value={value.h} min={0} max={360} step={1} format={(v) => `${Math.round(v)}°`} background={gradient(hStops)} onChange={(h) => onChange({ ...value, h })} />
      <label className={styles.hexRow}>
        <span>Hex</span>
        <input
          value={hexText}
          spellCheck={false}
          aria-invalid={hexBad}
          className={hexBad ? styles.bad : undefined}
          onChange={(e) => {
            setHexText(e.target.value);
            setHexBad(false);
          }}
          onBlur={commitHex}
          onKeyDown={(e) => e.key === 'Enter' && commitHex()}
        />
      </label>
    </div>
  );
}

/** A swatch button that opens an OKLCH picker in a popover. */
export function ColourButton({ value, onChange, label, children, align = 'start' }: { value: OKLCH; onChange: (c: OKLCH) => void; label: string; children?: ReactNode; align?: 'start' | 'end' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className={`${styles.anchor} ${align === 'end' ? styles.right : ''}`} ref={ref}>
      <button
        ref={btn}
        type="button"
        className={styles.swatchBtn}
        aria-expanded={open}
        aria-label={`${label}: ${formatOklch(value)}. Change colour`}
        data-tip={`${label}\n${formatOklch(value)}`}
        data-tip-align={align}
        onClick={() => setOpen((o) => !o)}
      >
        {children ?? <span className={styles.swatch} style={{ background: oklchToHex(value) }} />}
      </button>
      {open && (
        <div className={styles.popover} role="dialog" aria-label={label}>
          <OklchPicker value={value} onChange={onChange} title={label} />
        </div>
      )}
    </div>
  );
}
