import { useEffect, useRef } from 'react';
import type { LabelStyle } from '../../engine';
import { stepLabel } from '../../engine';
import { swatchTip, type Palette } from '../hooks';
import { cx } from '../primitives';

interface StripProps {
  palette: Palette;
  /** Neighbouring pairs to flag as too close. */
  warnings?: [number, number][];
  /** Highlighted steps (e.g. while picking a swap pair). */
  selected?: number[];
  onSwatch?: (i: number) => void;
  height?: number;
  /** Step numbers under every fourth cell. */
  numbers?: boolean;
  /** Animate stretching when the step count changes. */
  stretch?: boolean;
  label?: string;
}

/** The series as a row of cells, 1px apart, with step numbers under every fourth. */
export function SeriesStrip({ palette, warnings = [], selected = [], onSwatch, height = 24, numbers = true, stretch, label = 'Colour series' }: StripProps) {
  const n = palette.hex.length;
  const ref = useRef<HTMLDivElement>(null);
  const prevN = useRef(n);
  useEffect(() => {
    if (!stretch || prevN.current === n || !ref.current) {
      prevN.current = n;
      return;
    }
    const from = prevN.current / n;
    prevN.current = n;
    ref.current.animate([{ transform: `scaleX(${from})` }, { transform: 'scaleX(1)' }], { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 400, easing: 'ease-out' });
  }, [n, stretch]);
  const warnAfter = new Set(warnings.map(([a, b]) => (b === 0 ? n - 1 : a)));

  return (
    <div className="w-full">
      <div ref={ref} className="flex w-full origin-left gap-px" style={{ height }} role="list" aria-label={label}>
        {palette.hex.map((hex, i) => {
          const tip = swatchTip(i, palette.colours[i]);
          const common = {
            role: 'listitem',
            title: tip,
            'aria-label': tip.replace('\n', ', '),
            className: cx(
              'relative min-w-0 flex-1 first:rounded-l last:rounded-r',
              onSwatch && 'cursor-pointer hover:-translate-y-px',
              selected.includes(i) && 'ring-1 ring-accent ring-offset-1 ring-offset-panel',
            ),
            style: { background: hex, transition: 'background-color 400ms ease' },
          };
          return onSwatch ? (
            <button key={i} type="button" {...common} onClick={() => onSwatch(i)}>
              {warnAfter.has(i) && <WarnTick />}
            </button>
          ) : (
            <div key={i} {...common}>
              {warnAfter.has(i) && <WarnTick />}
            </div>
          );
        })}
      </div>
      {numbers && (
        <div className="mt-0.5 flex w-full gap-px" aria-hidden>
          {palette.hex.map((_, i) => (
            <span key={i} className="min-w-0 flex-1 text-[10px] leading-3 text-faint tabular-nums">
              {i % 4 === 0 ? stepLabel(i, 'number') : ''}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** A red tick on the right edge of a cell: this step and the next are hard to tell apart. */
function WarnTick() {
  return <span className="absolute -top-1 -right-px z-10 h-[calc(100%+8px)] w-0.5 bg-error" title="Too close to its neighbour" />;
}

/** The series drawn as a ring, for closed loops. */
export function SeriesRing({ palette, size = 120, labels = 'none' }: { palette: Palette; size?: number; labels?: LabelStyle }) {
  const n = palette.hex.length;
  const r = size / 2;
  const outer = r - 2;
  const inner = r * 0.58;
  const seg = (i: number) => {
    const a0 = (i / n) * Math.PI * 2 - Math.PI / 2;
    const a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
    const p = (rad: number, a: number) => `${r + rad * Math.cos(a)} ${r + rad * Math.sin(a)}`;
    return `M${p(outer, a0)} A${outer} ${outer} 0 0 1 ${p(outer, a1)} L${p(inner, a1)} A${inner} ${inner} 0 0 0 ${p(inner, a0)}Z`;
  };
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="block" role="img" aria-label="Colour series as a closed loop">
      {palette.hex.map((hex, i) => (
        <path key={i} d={seg(i)} fill={hex} stroke="var(--c-panel)" strokeWidth={1} style={{ transition: 'fill 400ms ease' }}>
          <title>{swatchTip(i, palette.colours[i])}</title>
        </path>
      ))}
      {labels !== 'none' &&
        palette.hex.map((_, i) => {
          if (i % 4 !== 0) return null;
          const a = ((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2;
          const rad = outer + 0;
          return (
            <text key={i} x={r + (rad - (outer - inner) / 2) * Math.cos(a)} y={r + (rad - (outer - inner) / 2) * Math.sin(a)} fontSize={9} textAnchor="middle" dominantBaseline="central" fill={palette.light[i] ? 'rgb(0 0 0 / 0.6)' : 'rgb(255 255 255 / 0.85)'}>
              {stepLabel(i, labels)}
            </text>
          );
        })}
    </svg>
  );
}
