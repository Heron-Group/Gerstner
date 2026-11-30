/**
 * Shared building blocks for the design-tool look: tabs, icon buttons,
 * a toggle switch, section headers and empty states.
 * Keeping them here means every panel shares the same spacing and states.
 */
import type { ReactNode } from 'react';

export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

interface TabsProps<T extends string> {
  tabs: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}

/** Text tabs along the top of a side panel. The active tab is in full-strength text. */
export function Tabs<T extends string>({ tabs, value, onChange }: TabsProps<T>) {
  return (
    <div role="tablist" className="flex h-10 shrink-0 items-center gap-1 border-b border-border px-2">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={t.id === value}
          onClick={() => onChange(t.id)}
          className={cx(
            'h-7 rounded-md px-2 text-ui font-medium transition-colors',
            t.id === value ? 'text-text' : 'text-muted hover:bg-hover hover:text-text',
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

interface IconButtonProps {
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  /** Extra explanation shown on hover, e.g. why the button is disabled. */
  hint?: string;
  active?: boolean;
  children: ReactNode;
}

export function IconButton({ label, onClick, disabled, hint, active, children }: IconButtonProps) {
  return (
    <button
      aria-label={label}
      title={hint ? `${label}: ${hint}` : label}
      onClick={onClick}
      disabled={disabled}
      className={cx(
        'flex h-8 w-8 items-center justify-center rounded-md transition-colors',
        'disabled:cursor-not-allowed disabled:text-faint disabled:hover:bg-transparent',
        active ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-hover hover:text-text',
      )}
    >
      {children}
    </button>
  );
}

interface ToggleProps {
  label: string;
  checked: boolean;
  onChange: () => void;
}

/** A small switch with its label on the left, as in Figma's property rows. */
export function Toggle({ label, checked, onChange }: ToggleProps) {
  return (
    <label className="flex h-8 cursor-pointer select-none items-center gap-2 rounded-md px-2 text-ui text-muted hover:bg-hover hover:text-text">
      <span>{label}</span>
      <button
        role="switch"
        aria-checked={checked}
        onClick={onChange}
        className={cx(
          'relative h-4 w-7 rounded-full transition-colors',
          checked ? 'bg-accent' : 'bg-active',
        )}
      >
        <span
          className={cx(
            'absolute top-0.5 left-0.5 h-3 w-3 rounded-full bg-white transition-transform',
            checked && 'translate-x-3',
          )}
        />
      </button>
    </label>
  );
}

export function SectionHeader({ children }: { children: ReactNode }) {
  return (
    <div className="px-4 pt-4 pb-2 text-ui-sm font-semibold tracking-wide text-faint uppercase">
      {children}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  children?: ReactNode;
}

/** A calm, centred placeholder used wherever there's nothing to show yet. */
export function EmptyState({ title, children }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <div className="text-ui-lg font-medium text-text">{title}</div>
      {children && <div className="mt-1 max-w-[220px] text-ui text-muted">{children}</div>}
    </div>
  );
}

export function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="rounded border border-border px-1.5 py-px text-[10px] leading-3 text-faint">
      {children}
    </span>
  );
}
