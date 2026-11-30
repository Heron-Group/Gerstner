import type { Condition } from './types';

/** The values an innovator can choose from (a fixed condition has exactly one). */
export function optionsOf<T>(c: Condition<T>): T[] {
  return c.mode === 'fixed' ? [c.value] : c.options;
}

/** The value used when the innovator hasn't chosen yet. */
export function defaultOf<T>(c: Condition<T>): T {
  if (c.mode === 'fixed') return c.value;
  return c.options.includes(c.default) ? c.default : (c.options[0] ?? c.default);
}

/** True when the innovator really has a choice (open with two or more options). */
export function isChoice<T>(c: Condition<T>): boolean {
  return c.mode === 'open' && new Set(c.options).size >= 2;
}

export function fix<T>(c: Condition<T>, value?: T): Condition<T> {
  return { mode: 'fixed', value: value ?? defaultOf(c) };
}

export function open<T>(c: Condition<T>, options?: T[]): Condition<T> {
  const current = defaultOf(c);
  const opts = options ?? (c.mode === 'open' ? c.options : [current]);
  return { mode: 'open', options: opts, default: opts.includes(current) ? current : (opts[0] ?? current) };
}

/** Toggle one option in an open condition, keeping the default valid. */
export function toggleOption<T>(c: Condition<T>, value: T): Condition<T> {
  if (c.mode === 'fixed') return { mode: 'fixed', value };
  const has = c.options.includes(value);
  const options = has ? c.options.filter((o) => o !== value) : [...c.options, value];
  const def = options.includes(c.default) ? c.default : (options[0] ?? c.default);
  return { mode: 'open', options, default: def };
}
