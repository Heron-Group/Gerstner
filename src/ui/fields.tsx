/**
 * Figma-style property fields: a label you can drag sideways to scrub the value,
 * and an input that commits on Enter or blur (so half-typed numbers like "-"
 * never reach the model).
 */
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { cx } from './primitives';

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  /** Change per pixel of scrubbing, and the rounding unit. */
  step?: number;
  integer?: boolean;
  min?: number;
  max?: number;
  title?: string;
  invalid?: boolean;
}

export function NumberField({ label, value, onChange, step = 1, integer, min, max, title, invalid }: NumberFieldProps) {
  const [text, setText] = useState(format(value, integer));
  const scrub = useRef<{ x: number; start: number } | null>(null);

  // Keep the text in sync when the value changes from outside.
  useEffect(() => setText(format(value, integer)), [value, integer]);

  const clean = (n: number) => {
    let v = integer ? Math.round(n) : Math.round(n / step) * step;
    if (min !== undefined) v = Math.max(min, v);
    if (max !== undefined) v = Math.min(max, v);
    return Number(v.toFixed(6));
  };

  const commit = () => {
    const n = Number(text);
    if (text.trim() !== '' && Number.isFinite(n)) onChange(clean(n));
    else setText(format(value, integer));
  };

  const onPointerDown = (e: PointerEvent) => {
    scrub.current = { x: e.clientX, start: value };
    (e.target as Element).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!scrub.current) return;
    // Two pixels of drag per step feels close to Figma.
    const delta = Math.trunc((e.clientX - scrub.current.x) / 2) * step;
    const next = clean(scrub.current.start + delta);
    if (next !== value) onChange(next);
  };
  const onPointerUp = () => {
    scrub.current = null;
  };

  return (
    <label className="flex h-7 items-center gap-2" title={title}>
      <span
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        className="w-20 shrink-0 cursor-ew-resize truncate text-ui text-muted select-none hover:text-text"
      >
        {label}
      </span>
      <input
        value={text}
        inputMode="decimal"
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          if (e.key === 'Escape') setText(format(value, integer));
        }}
        className={cx(
          'h-6 min-w-0 flex-1 rounded border bg-hover px-1.5 text-ui text-text tabular-nums outline-none focus:border-accent',
          invalid ? 'border-[#f24822]' : 'border-transparent hover:border-border',
        )}
      />
    </label>
  );
}

function format(n: number, integer?: boolean): string {
  if (!Number.isFinite(n)) return '';
  return integer ? String(Math.round(n)) : String(Number(n.toFixed(4)));
}

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  mono?: boolean;
  invalid?: boolean;
  placeholder?: string;
}

export function TextField({ label, value, onChange, mono, invalid, placeholder }: TextFieldProps) {
  return (
    <label className="flex h-7 items-center gap-2">
      <span className="w-20 shrink-0 truncate text-ui text-muted">{label}</span>
      <input
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={cx(
          'h-6 min-w-0 flex-1 rounded border bg-hover px-1.5 text-ui text-text outline-none focus:border-accent',
          mono && 'font-mono',
          invalid ? 'border-[#f24822]' : 'border-transparent hover:border-border',
        )}
      />
    </label>
  );
}

export function FieldRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-7 items-center gap-2">
      <span className="w-20 shrink-0 truncate text-ui text-muted">{label}</span>
      <div className="flex min-w-0 flex-1 items-center gap-1">{children}</div>
    </div>
  );
}

/** A small segmented control, e.g. Whole number | Decimal. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex h-6 flex-1 rounded bg-hover p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'flex-1 rounded-[3px] text-ui-sm transition-colors',
            o.value === value ? 'bg-panel text-text shadow-sm' : 'text-muted hover:text-text',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
