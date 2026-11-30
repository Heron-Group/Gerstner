import { cx } from './primitives';

export type BadgeState = 'locked' | 'set';

/** Condition-state help text, as in the IEC Lab's Poster Lab. */
export const STATE_HELP: Record<BadgeState, string> = {
  locked: 'Locked: fixed at the design value',
  set: 'Set: innovators choose within the values you allow',
};

/** The lab's letter badge: L (Locked) or S (Set). */
export function StateBadge({ state }: { state: BadgeState }) {
  return (
    <span
      title={STATE_HELP[state]}
      aria-label={state === 'locked' ? 'Locked' : 'Set'}
      className={cx(
        'flex h-5 w-5 shrink-0 items-center justify-center rounded text-[10px] font-medium',
        state === 'set' ? 'bg-accent text-on-accent' : 'text-faint',
      )}
    >
      {state === 'locked' ? 'L' : 'S'}
    </span>
  );
}

/** Red dot for errors, hollow red dot for warnings, nothing when fine. */
export function StatusDot({ status }: { status: 'ok' | 'warning' | 'error' }) {
  if (status === 'ok') return null;
  return (
    <span
      title={status === 'error' ? 'Needs fixing before innovators can use it' : 'Has a warning'}
      aria-label={status === 'error' ? 'Error' : 'Warning'}
      className={cx('h-1.5 w-1.5 shrink-0 rounded-full', status === 'error' ? 'bg-error' : 'border border-error')}
    />
  );
}
