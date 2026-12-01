import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { cx } from '../primitives';
import { useUI } from '../uiStore';

/**
 * The infinite canvas, ported from the IEC Lab.
 *
 * World content sits in one element moved by a CSS transform (translate + scale).
 * Panning changes the translation, zooming changes the scale around the cursor:
 *   - trackpad scroll / mouse wheel: pan
 *   - ⌘/Ctrl + scroll (or pinch): zoom
 *   - Space + drag, or middle-mouse drag: pan
 *   - 0: zoom to fit
 */

interface View {
  x: number;
  y: number;
  k: number;
}

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 4;

export function PanCanvas({ children, fitKey, overlay, maxFit = 1.25 }: { children: ReactNode; fitKey: string; overlay?: ReactNode; maxFit?: number }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 });
  const [spaceDown, setSpaceDown] = useState(false);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  /** Centre the content and scale it to fit (never above `maxFit`). */
  const fit = useCallback(() => {
    const vp = viewportRef.current;
    const content = contentRef.current;
    if (!vp || !content) return;
    // offsetWidth ignores CSS transforms, so this is the unscaled content size.
    const cw = content.offsetWidth;
    const ch = content.offsetHeight;
    if (cw === 0 || ch === 0) return;
    const pad = 48;
    const k = Math.max(MIN_ZOOM, Math.min(maxFit, (vp.clientWidth - pad * 2) / cw, (vp.clientHeight - pad * 2) / ch));
    setView({ k, x: (vp.clientWidth - cw * k) / 2, y: (vp.clientHeight - ch * k) / 2 });
  }, [maxFit]);

  useLayoutEffect(() => {
    fit();
  }, [fitKey, fit]);

  // Wheel needs a non-passive listener so we can stop the page from scrolling.
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        const rect = vp.getBoundingClientRect();
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;
        setView((v) => {
          const k = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.k * Math.exp(-e.deltaY * 0.01)));
          // Keep the point under the cursor fixed while zooming.
          return { k, x: cx - ((cx - v.x) * k) / v.k, y: cy - ((cy - v.y) * k) / v.k };
        });
      } else {
        setView((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }));
      }
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, []);

  // Space to pan, 0 to fit. Ignored while typing in a field.
  useEffect(() => {
    const typing = (e: KeyboardEvent) => e.target instanceof HTMLElement && e.target.closest('input, select, textarea') !== null;
    const down = (e: KeyboardEvent) => {
      if (typing(e) || useUI.getState().shortcutsOpen) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setSpaceDown(true);
      } else if (e.key === '0' && !e.metaKey && !e.ctrlKey) {
        fit();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceDown(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [fit]);

  // Refit when the viewport changes size.
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const ro = new ResizeObserver(() => fit());
    ro.observe(vp);
    return () => ro.disconnect();
  }, [fit]);

  const onPointerDown = (e: PointerEvent) => {
    if (spaceDown || e.button === 1) {
      e.preventDefault();
      drag.current = { x: e.clientX, y: e.clientY };
      setDragging(true);
      (e.target as Element).setPointerCapture(e.pointerId);
    }
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    const dy = e.clientY - drag.current.y;
    drag.current = { x: e.clientX, y: e.clientY };
    setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
  };
  const onPointerUp = () => {
    drag.current = null;
    setDragging(false);
  };

  return (
    <div
      ref={viewportRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      className={cx('canvas-dots relative min-h-0 min-w-0 flex-1 touch-none overflow-hidden select-none', dragging ? 'cursor-grabbing' : spaceDown && 'cursor-grab')}
    >
      <div
        ref={contentRef}
        className="absolute top-0 left-0 origin-top-left"
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`, pointerEvents: spaceDown ? 'none' : undefined }}
      >
        {children}
      </div>
      {overlay}
      <button
        onClick={fit}
        title="Zoom to fit (0)"
        className="absolute right-3 bottom-3 h-7 rounded-md border border-border bg-panel px-2 text-ui-sm text-muted hover:bg-hover hover:text-text"
      >
        {Math.round(view.k * 100)}%
      </button>
    </div>
  );
}

/** An artboard: content with an 11px faint name above its top-left corner. */
export function Artboard({ name, children, caption }: { name: string; children: ReactNode; caption?: ReactNode }) {
  return (
    <div className="flex flex-col">
      <div className="mb-1.5 truncate text-ui-sm text-faint">{name}</div>
      {children}
      {caption}
    </div>
  );
}

/** The bar along the top of the canvas: a view switch, then toggles. */
export function OverlayBar<T extends string>({ views, value, onChange, children }: { views: { id: T; label: string; key: string }[]; value: T; onChange: (v: T) => void; children?: ReactNode }) {
  return (
    <div className="flex h-10 shrink-0 items-center gap-1 border-b border-border bg-panel px-2">
      <div className="mr-3 flex rounded bg-hover p-0.5" role="tablist" aria-label="Centre view">
        {views.map((v) => (
          <button
            key={v.id}
            role="tab"
            aria-selected={value === v.id}
            onClick={() => onChange(v.id)}
            title={`${v.label} (${v.key})`}
            className={cx('h-6 rounded-[3px] px-2.5 text-ui-sm', value === v.id ? 'bg-panel text-text shadow-sm' : 'text-muted hover:text-text')}
          >
            {v.label}
          </button>
        ))}
      </div>
      {children}
    </div>
  );
}

export function OverlayToggle({ label, on, onClick, shortcut, disabled, hint }: { label: string; on: boolean; onClick: () => void; shortcut: string; disabled?: boolean; hint?: string }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      disabled={disabled}
      title={hint ?? `${label} (${shortcut})`}
      className={cx('h-6 rounded px-2 text-ui-sm disabled:cursor-not-allowed disabled:opacity-40', on ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-hover hover:text-text')}
    >
      {label}
    </button>
  );
}
