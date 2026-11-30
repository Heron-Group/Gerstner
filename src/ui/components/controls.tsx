import { useId, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react';
import { LockIcon, UnlockIcon } from './Icons';
import styles from './controls.module.css';

export function Section({ title, hint, children, aside }: { title: string; hint?: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <h3 className={styles.sectionTitle}>{title}</h3>
        {aside}
      </div>
      {hint && <p className={styles.hint}>{hint}</p>}
      {children}
    </section>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
  background,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
  background?: string;
  format?: (v: number) => string;
}) {
  const id = useId();
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className={styles.slider}>
      <div className={styles.sliderHead}>
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id}>{format ? format(value) : `${value}${unit}`}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={background ? styles.rangeCustom : styles.range}
        style={{ '--pct': `${pct}%`, ...(background ? { '--track': background } : {}) } as CSSProperties}
      />
    </div>
  );
}

export function Toggle({ label, checked, onChange, hint }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className={styles.toggleRow}>
      <span className={styles.toggleText}>
        <span>{label}</span>
        {hint && <span className={styles.toggleHint}>{hint}</span>}
      </span>
      <input type="checkbox" role="switch" className={styles.switch} checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

/** A compact switch without a row label (label is for screen readers). */
export function MiniSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <input
      type="checkbox"
      role="switch"
      aria-label={label}
      className={styles.switch}
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
    />
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  size = 'md',
}: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode; title?: string }[];
  onChange: (v: T) => void;
  size?: 'sm' | 'md';
}) {
  return (
    <div className={`${styles.segmented} ${size === 'sm' ? styles.segSm : ''}`} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          title={o.title}
          className={o.value === value ? styles.segOn : undefined}
          onClick={() => onChange(o.value)}
          onKeyDown={(e) => {
            const i = options.findIndex((x) => x.value === value);
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
              e.preventDefault();
              onChange(options[(i + 1) % options.length].value);
            }
            if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
              e.preventDefault();
              onChange(options[(i - 1 + options.length) % options.length].value);
            }
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Chip({
  on,
  onClick,
  children,
  title,
  disabled,
  kind = 'toggle',
}: {
  on?: boolean;
  onClick?: () => void;
  children: ReactNode;
  title?: string;
  disabled?: boolean;
  kind?: 'toggle' | 'radio' | 'action';
}) {
  const aria = kind === 'action' ? {} : kind === 'radio' ? { role: 'radio', 'aria-checked': !!on } : { 'aria-pressed': !!on };
  return (
    <button type="button" className={`${styles.chip} ${on ? styles.chipOn : ''}`} onClick={onClick} title={title} disabled={disabled} {...aria}>
      {children}
    </button>
  );
}

export function ChipRow({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <div className={styles.chipRow} role="group" aria-label={label}>
      {children}
    </div>
  );
}

/** Number stepper with a row of dots as its visual equivalent. */
export function DotStepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  const id = useId();
  return (
    <div className={styles.dotStepper}>
      <span id={id} className={styles.dotLabel}>
        {label}
      </span>
      <div className={styles.dotControls}>
        <button type="button" className={styles.stepBtn} onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label="Fewer">
          −
        </button>
        <div
          className={styles.dots}
          role="slider"
          tabIndex={0}
          aria-labelledby={id}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onChange(Math.min(max, value + 1));
            if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onChange(Math.max(min, value - 1));
          }}
        >
          {Array.from({ length: max }, (_, i) => (
            <span
              key={i}
              className={i < value ? styles.dotOn : styles.dot}
              onClick={() => onChange(i + 1 === value ? i : i + 1)}
              aria-hidden
            />
          ))}
        </div>
        <button type="button" className={styles.stepBtn} onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="More">
          +
        </button>
        <output className={styles.dotValue}>{value}</output>
      </div>
    </div>
  );
}

/** Fixed (designer's value) or Open (innovator chooses). */
export function FixedOpenSwitch({ label, mode, onChange }: { label: string; mode: 'fixed' | 'open'; onChange: (m: 'fixed' | 'open') => void }) {
  return (
    <Segmented
      label={`${label}: fixed or open`}
      size="sm"
      value={mode}
      onChange={onChange}
      options={[
        { value: 'fixed', label: <><LockIcon size={12} /> Fixed</>, title: 'You choose one value; innovators can’t change it.' },
        { value: 'open', label: <><UnlockIcon size={12} /> Open</>, title: 'Innovators choose from the options you tick.' },
      ]}
    />
  );
}

export function Button({
  children,
  onClick,
  variant = 'secondary',
  disabled,
  title,
  type = 'button',
  size = 'md',
  ...rest
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  title?: string;
  type?: 'button' | 'submit';
  size?: 'sm' | 'md';
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'>) {
  return (
    <button
      type={type}
      className={`${styles.button} ${styles[variant]} ${size === 'sm' ? styles.btnSm : ''}`}
      onClick={onClick}
      disabled={disabled}
      title={title}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Explain({ children, example }: { children: ReactNode; example?: ReactNode }) {
  return (
    <div className={styles.explain}>
      <p>{children}</p>
      {example && <p className={styles.example}>{example}</p>}
    </div>
  );
}
