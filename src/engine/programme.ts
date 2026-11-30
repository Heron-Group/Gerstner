import { stepsFor, quarterSize } from './series';
import { blank } from './templates';
import { FIELD_SIZES, type FieldSize, type Placement, type Programme } from './types';

type Json = Record<string, unknown>;

const isObj = (x: unknown): x is Json => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Fill any keys missing from `value` with those in `defaults`, recursively. Present values are kept untouched. */
function fillMissing(defaults: unknown, value: unknown): unknown {
  if (!isObj(defaults) || !isObj(value)) return value === undefined ? defaults : value;
  // Conditions are unions ({mode:'fixed'} | {mode:'open'}): keep them whole.
  if ('mode' in value) return value;
  const out: Json = { ...value };
  for (const k of Object.keys(defaults)) out[k] = fillMissing(defaults[k], value[k]);
  return out;
}

/**
 * Parse an imported programme document. Throws an Error with a plain-language
 * message when the file isn't a programme this version can open.
 */
export function parseProgramme(text: string): Programme {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('This file isn’t valid JSON.');
  }
  if (!isObj(data)) throw new Error('This file doesn’t contain a programme.');
  if (data.schemaVersion !== 1) throw new Error('This programme was made with a different version of the tool.');
  if (!isObj(data.series) || !isObj(data.field) || !isObj(data.moves)) throw new Error('This file is missing parts of a programme.');
  const size = (data.field as Json).size;
  if (!FIELD_SIZES.includes(size as FieldSize)) throw new Error('The field size in this file isn’t supported.');
  const defaults = blank();
  // customPaths is a free-form map: don't merge default keys into it.
  const merged = fillMissing(defaults, data) as Programme;
  merged.moves.customPaths = isObj((data.moves as Json).customPaths) ? ((data.moves as Json).customPaths as Programme['moves']['customPaths']) : {};
  return merged;
}

export function serialiseProgramme(p: Programme): string {
  return JSON.stringify(p, null, 2);
}

/**
 * Change the field size and tidy moves that refer to steps or cells that no
 * longer exist, so the programme stays usable.
 */
export function withFieldSize(p: Programme, size: FieldSize): Programme {
  const steps = stepsFor(size);
  const m = quarterSize(size);
  const s = p.moves.series;
  const pairs = s.swap.pairs.filter(([a, b]) => a < steps && b < steps);
  const amounts = s.shift.amounts.filter((n) => n > 0 && n < steps);
  const centres = s.zigzag.centres.filter((c) => c < steps);
  let placement = p.moves.placement;
  if (m !== 4) {
    if (placement.mode === 'fixed' && placement.value === 'magic') placement = { mode: 'fixed', value: 'spiral' };
    if (placement.mode === 'open') {
      const options: Placement[] = placement.options.filter((o) => o !== 'magic');
      placement = { mode: 'open', options, default: options.includes(placement.default) ? placement.default : (options[0] ?? 'rows') };
    }
  }
  return {
    ...p,
    field: { size },
    moves: {
      ...p.moves,
      placement,
      series: {
        ...s,
        swap: { ...s.swap, pairs: pairs.length || !s.swap.allowed ? pairs : [[0, steps - 1]] },
        shift: { ...s.shift, amounts: amounts.length || !s.shift.allowed ? amounts : [1, steps / 2] },
        zigzag: { ...s.zigzag, centres: centres.length || !s.zigzag.allowed ? centres : [0] },
      },
    },
  };
}
