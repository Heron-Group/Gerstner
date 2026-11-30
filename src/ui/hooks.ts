import { useEffect, useMemo, useRef, useState } from 'react';
import { buildSeries, formatOklch, oklchToHex, stepLabel, isLight, type OKLCH, type Programme, type LabelStyle } from '../engine';

export interface Palette {
  colours: OKLCH[];
  hex: string[];
  light: boolean[];
}

/** Series colours; recomputed only when the series or field size changes. */
export function usePalette(programme: Programme): Palette {
  return useMemo(() => {
    const colours = buildSeries(programme);
    return { colours, hex: colours.map(oklchToHex), light: colours.map(isLight) };
  }, [programme.series, programme.field.size]);
}

export function swatchTip(i: number, c: OKLCH, labels: LabelStyle = 'number'): string {
  const name = labels === 'none' ? `Step ${i + 1}` : `Step ${stepLabel(i, labels === 'letter' ? 'letter' : 'number')}`;
  return `${name}\n${formatOklch(c)}`;
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

/** Size of an element, kept up to date. */
export function useElementSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/** Returns true for ~900ms after `value` changes (for a brief highlight). */
export function useFlashOnChange(value: unknown): boolean {
  const [flash, setFlash] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 900);
    return () => clearTimeout(t);
  }, [value]);
  return flash;
}
