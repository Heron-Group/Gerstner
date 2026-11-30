import { useEffect, useRef, type CSSProperties } from 'react';
import { stepLabel, type LabelStyle, type OKLCH } from '../../engine';
import { swatchTip, type Palette } from '../hooks';
import styles from './SeriesStrip.module.css';

interface Props {
  palette: Palette;
  /** Neighbouring pairs to flag as too close. */
  warnings?: [number, number][];
  labels?: LabelStyle;
  /** Highlighted steps (e.g. while picking a swap pair). */
  selected?: number[];
  onSwatch?: (i: number) => void;
  height?: number;
  /** Animate stretching when the step count changes. */
  stretch?: boolean;
  /** Order to show steps in (defaults to 0..n-1). */
  order?: number[];
  label?: string;
}

/** A row of swatches, one per step of the series. */
export function SeriesStrip({ palette, warnings = [], labels = 'none', selected = [], onSwatch, height = 36, stretch, order, label = 'Colour series' }: Props) {
  const n = palette.hex.length;
  const prevN = useRef(n);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!stretch || prevN.current === n || !ref.current) {
      prevN.current = n;
      return;
    }
    const from = prevN.current / n;
    prevN.current = n;
    ref.current.animate([{ transform: `scaleX(${from})` }, { transform: 'scaleX(1)' }], {
      duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 450,
      easing: 'cubic-bezier(.2,.8,.2,1)',
    });
  }, [n, stretch]);

  const seq = order ?? palette.hex.map((_, i) => i);
  const warnAt = new Set(warnings.filter(([a, b]) => b === a + 1).map(([a]) => a));
  const wrapWarn = warnings.some(([a, b]) => b === 0 && a === n - 1);

  return (
    <div className={styles.wrap}>
      <div ref={ref} className={styles.strip} style={{ height }} role="list" aria-label={label}>
        {seq.map((i, pos) => {
          const Tag = onSwatch ? 'button' : 'div';
          return (
            <Tag
              key={pos}
              role="listitem"
              type={onSwatch ? 'button' : undefined}
              tabIndex={0}
              className={`${styles.swatch} ${selected.includes(i) ? styles.selected : ''}`}
              style={{ background: palette.hex[i], color: palette.light[i] ? 'rgba(0,0,0,.65)' : 'rgba(255,255,255,.9)' } as CSSProperties}
              data-tip={swatchTip(i, palette.colours[i], labels)}
              aria-label={swatchTip(i, palette.colours[i], labels).replace('\n', ', ')}
              onClick={onSwatch ? () => onSwatch(i) : undefined}
            >
              {labels !== 'none' && n <= 36 ? <span className={styles.label}>{stepLabel(i, labels)}</span> : null}
            </Tag>
          );
        })}
      </div>
      {!order && (warnAt.size > 0 || wrapWarn) && (
        <div className={styles.warnLayer} aria-hidden>
          {[...warnAt].map((a) => (
            <span key={a} className={styles.warnMark} style={{ left: `${((a + 1) / n) * 100}%` }} title={`Steps ${a + 1} and ${a + 2} are hard to tell apart`}>
              !
            </span>
          ))}
          {wrapWarn && (
            <span className={styles.warnMark} style={{ left: '100%' }} title={`Steps ${n} and 1 are hard to tell apart`}>
              !
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/** The series drawn as a ring, for closed loops. */
export function SeriesRing({ palette, warnings = [], size = 180, labels = 'none' }: { palette: Palette; warnings?: [number, number][]; size?: number; labels?: LabelStyle }) {
  const n = palette.hex.length;
  const r = size / 2;
  const outer = r - 4;
  const inner = r * 0.56;
  const seg = (i: number) => {
    const a0 = (i / n) * Math.PI * 2 - Math.PI / 2;
    const a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
    const p = (rad: number, a: number) => `${r + rad * Math.cos(a)} ${r + rad * Math.sin(a)}`;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M${p(outer, a0)} A${outer} ${outer} 0 ${large} 1 ${p(outer, a1)} L${p(inner, a1)} A${inner} ${inner} 0 ${large} 0 ${p(inner, a0)}Z`;
  };
  const boundary = (b: number) => {
    const a = (b / n) * Math.PI * 2 - Math.PI / 2;
    const rad = (outer + inner) / 2;
    return { x: r + rad * Math.cos(a), y: r + rad * Math.sin(a) };
  };
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className={styles.ring} role="list" aria-label="Colour series as a closed loop">
      {palette.hex.map((hex, i) => (
        <path key={i} d={seg(i)} fill={hex} stroke="#fff" strokeWidth={1} role="listitem" tabIndex={0} aria-label={swatchTip(i, palette.colours[i], labels).replace('\n', ', ')}>
          <title>{swatchTip(i, palette.colours[i], labels)}</title>
        </path>
      ))}
      {labels !== 'none' &&
        palette.hex.map((_, i) => {
          const a = ((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2;
          const rad = (outer + inner) / 2;
          return (
            <text key={i} x={r + rad * Math.cos(a)} y={r + rad * Math.sin(a)} className={styles.ringLabel} fill={palette.light[i] ? 'rgba(0,0,0,.65)' : 'rgba(255,255,255,.9)'}>
              {stepLabel(i, labels)}
            </text>
          );
        })}
      {warnings.map(([, b]) => {
        const { x, y } = boundary(b === 0 ? n : b);
        return (
          <g key={b}>
            <circle cx={x} cy={y} r={7} fill="var(--warning-bright)" stroke="#fff" strokeWidth={1.5} />
            <text x={x} y={y + 0.5} className={styles.ringWarn}>
              !
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function SwatchDot({ colour, hex, size = 16 }: { colour: OKLCH; hex: string; size?: number }) {
  return <span className={styles.dot} style={{ background: hex, width: size, height: size }} title={swatchTip(0, colour).split('\n')[1]} />;
}
