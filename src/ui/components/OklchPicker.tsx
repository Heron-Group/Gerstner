import { useEffect, useRef, useState } from 'react';
import { hexToOklch, oklchToHex, type OKLCH } from '../../engine';
import { FieldRow, NumberField } from '../fields';
import { cx } from '../primitives';

/** OKLCH picker as an IEC Lab popover: L, C and H as scrubbable number fields. */
export function OklchPicker({ value, onChange }: { value: OKLCH; onChange: (c: OKLCH) => void }) {
  return (
    <div className="w-60">
      <div className="mb-2 h-6 rounded" style={{ background: oklchToHex(value), transition: 'background-color 400ms ease' }} />
      <NumberField label="Lightness" value={Number(value.l.toFixed(3))} step={0.01} min={0} max={1} onChange={(l) => onChange({ ...value, l })} />
      <NumberField label="Chroma" value={Number(value.c.toFixed(3))} step={0.005} min={0} max={0.37} onChange={(c) => onChange({ ...value, c })} />
      <NumberField label="Hue" value={Math.round(value.h)} integer min={0} max={360} onChange={(h) => onChange({ ...value, h })} />
    </div>
  );
}

/** A property row: 16px swatch (opens the OKLCH popover) and a hex field. */
export function ColourField({ label, value, onChange, dim }: { label: string; value: OKLCH; onChange: (c: OKLCH) => void; dim?: boolean }) {
  const hex = oklchToHex(value);
  const [text, setText] = useState(hex);
  const [bad, setBad] = useState(false);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setText(hex);
    setBad(false);
  }, [hex]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const commit = () => {
    const c = hexToOklch(text);
    if (!c) return setBad(true);
    onChange({ l: Number(c.l.toFixed(3)), c: Number(c.c.toFixed(3)), h: c.c < 0.002 ? value.h : Math.round(c.h) });
  };

  return (
    <div ref={ref} className={cx('relative', dim && 'opacity-50')}>
      <FieldRow label={label}>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label={`${label}: change colour`}
          title={`L ${value.l.toFixed(2)} · C ${value.c.toFixed(3)} · H ${Math.round(value.h)}°`}
          className="h-4 w-4 shrink-0 rounded border border-border"
          style={{ background: hex, transition: 'background-color 400ms ease' }}
        />
        <input
          value={text}
          spellCheck={false}
          aria-label={`${label} hex`}
          onChange={(e) => {
            setText(e.target.value);
            setBad(false);
          }}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          className={cx(
            'h-6 min-w-0 flex-1 rounded border bg-hover px-1.5 font-mono text-ui text-text outline-none focus:border-accent',
            bad ? 'border-error' : 'border-transparent hover:border-border',
          )}
        />
      </FieldRow>
      {open && (
        <div role="dialog" aria-label={label} className="absolute top-8 right-0 z-30 rounded-md border border-border bg-panel p-3 shadow-lg">
          <OklchPicker value={value} onChange={onChange} />
        </div>
      )}
    </div>
  );
}
