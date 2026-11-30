import { useEffect, useState, type CSSProperties } from 'react';
import { applySeriesMove, type Combine, type SeriesMove } from '../../engine';
import { useReducedMotion, type Palette } from '../hooks';
import { cx } from '../primitives';

/** A strip of swatches that slides into the order the move produces while `play` is on. */
export function MoveAnim({ palette, move, play, height = 20 }: { palette: Palette; move: SeriesMove; play: boolean; height?: number }) {
  const n = palette.hex.length;
  const base = Array.from({ length: n }, (_, i) => i);
  const after = applySeriesMove(base, move);
  const pos = (i: number) => (play ? after.indexOf(i) : i);
  return (
    <div className="relative w-full overflow-hidden rounded bg-hover" style={{ height }} aria-hidden>
      {base.map((i) => (
        <span
          key={i}
          className="absolute inset-y-0 left-0"
          style={{ background: palette.hex[i], width: `${100 / n}%`, transform: `translateX(${pos(i) * 100}%)`, transition: 'transform 600ms cubic-bezier(0.4, 0, 0.2, 1), background-color 400ms' } as CSSProperties}
        />
      ))}
    </div>
  );
}

/** Before → after pair of strips, for places where hover isn't available (e.g. the recipe chain). */
export function BeforeAfter({ palette, move }: { palette: Palette; move: SeriesMove }) {
  return (
    <div className="flex w-full flex-col gap-0.5" aria-hidden>
      <MoveAnim palette={palette} move={move} play={false} height={8} />
      <MoveAnim palette={palette} move={move} play height={8} />
    </div>
  );
}

/** A quarter grid that draws its placement path cell by cell while `play` is on. */
export function PathAnim({ m, order, palette, play, size = 72 }: { m: number; order: number[]; palette: Palette; play: boolean; size?: number }) {
  const reduced = useReducedMotion();
  const total = m * m;
  const [count, setCount] = useState(total);

  useEffect(() => {
    if (!play || reduced) {
      setCount(total);
      return;
    }
    setCount(0);
    const stepMs = Math.max(25, 900 / total);
    const t = setInterval(() => {
      setCount((c) => {
        if (c >= total) {
          clearInterval(t);
          return c;
        }
        return c + 1;
      });
    }, stepMs);
    return () => clearInterval(t);
  }, [play, reduced, total, order]);

  const cellOf: number[] = new Array(total);
  order.forEach((cell, k) => (cellOf[cell] = k));
  const centre = (cell: number) => `${(cell % m) + 0.5},${Math.floor(cell / m) + 0.5}`;
  const valid = order.length === total;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${m} ${m}`} className="block shrink-0" aria-hidden>
      {Array.from({ length: total }, (_, cell) => {
        const k = cellOf[cell];
        const shown = k !== undefined && k < count;
        return (
          <rect
            key={cell}
            x={cell % m + 0.04}
            y={Math.floor(cell / m) + 0.04}
            width={0.92}
            height={0.92}
            fill={shown ? palette.hex[k % palette.hex.length] : 'var(--c-hover)'}
          />
        );
      })}
      {valid && (
        <polyline
          points={order.slice(0, count).map(centre).join(' ')}
          fill="none"
          stroke="var(--c-text)"
          strokeWidth={Math.max(0.06, 0.32 / Math.sqrt(m))}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}
      {valid && count > 0 && <circle cx={(order[0] % m) + 0.5} cy={Math.floor(order[0] / m) + 0.5} r={0.18} fill="var(--c-text)" />}
    </svg>
  );
}

const TRANSFORMS: Record<Combine, [string, string, string, string]> = {
  // TL, TR, BL, BR
  repeat: ['none', 'none', 'none', 'none'],
  mirror: ['none', 'scaleX(-1)', 'scaleY(-1)', 'scale(-1,-1)'],
  rotate: ['none', 'rotate(90deg)', 'rotate(270deg)', 'rotate(180deg)'],
  negative: ['none', 'none', 'none', 'none'],
};

function QuarterSvg({ quarter, m, palette, negative }: { quarter: number[]; m: number; palette: Palette; negative?: boolean }) {
  const steps = palette.hex.length;
  return (
    <svg viewBox={`0 0 ${m} ${m}`} className="block h-full w-full">
      {quarter.map((v, i) => (
        <rect key={i} x={i % m} y={Math.floor(i / m)} width={1.02} height={1.02} fill={palette.hex[negative ? steps - 1 - v : v]} />
      ))}
    </svg>
  );
}

/** Four copies of a quarter that turn, flip or invert into place while `play` is on. */
export function CombineAnim({ quarter, m, palette, combine, play, size = 72 }: { quarter: number[]; m: number; palette: Palette; combine: Combine; play: boolean; size?: number }) {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<'start' | 'final'>('final');
  useEffect(() => {
    if (!play || reduced) {
      setPhase('final');
      return;
    }
    setPhase('start');
    const t = setTimeout(() => setPhase('final'), 60);
    return () => clearTimeout(t);
  }, [play, reduced]);

  const t = TRANSFORMS[combine];
  const negIdx = combine === 'negative' ? [1, 2] : [];
  return (
    <div className="grid shrink-0 grid-cols-2 grid-rows-2 gap-px" style={{ width: size, height: size }} aria-hidden>
      {[0, 1, 2, 3].map((q) => (
        <div
          key={q}
          className="relative"
          style={{ transform: phase === 'start' ? 'none' : t[q], transition: phase === 'start' ? 'none' : 'transform 700ms cubic-bezier(0.4, 0, 0.2, 1)' }}
        >
          <QuarterSvg quarter={quarter} m={m} palette={palette} />
          {negIdx.includes(q) && (
            <div className={cx('absolute inset-0')} style={{ opacity: phase === 'start' ? 0 : 1, transition: phase === 'start' ? 'none' : 'opacity 700ms ease' }}>
              <QuarterSvg quarter={quarter} m={m} palette={palette} negative />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/** Hover/focus/tap state for a card that plays an animation. */
export function usePlay() {
  const [hover, setHover] = useState(false);
  const [tapped, setTapped] = useState(false);
  const play = hover || tapped;
  const handlers = {
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => {
      setHover(false);
      setTapped(false);
    },
    onFocus: () => setHover(true),
    onBlur: () => setHover(false),
    onTouchStart: () => setTapped((t) => !t),
  };
  return [play, handlers] as const;
}
