import { useCallback, useState } from 'react';
import type { Programme } from '../engine';

interface History {
  past: Programme[];
  present: Programme;
  future: Programme[];
  lastKey?: string;
  lastTime: number;
}

const LIMIT = 200;
const COALESCE_MS = 800;

/**
 * Programme state with undo/redo as a command history of snapshots.
 * Changes sharing a `key` within a short window (e.g. a slider drag) become one step.
 */
export function useProgrammeHistory(initial: () => Programme) {
  const [h, setH] = useState<History>(() => ({ past: [], present: initial(), future: [], lastTime: 0 }));

  const update = useCallback((fn: (p: Programme) => Programme, key?: string) => {
    setH((h) => {
      const next = fn(h.present);
      if (next === h.present) return h;
      const now = Date.now();
      const coalesce = key !== undefined && key === h.lastKey && now - h.lastTime < COALESCE_MS;
      return {
        past: coalesce ? h.past : [...h.past, h.present].slice(-LIMIT),
        present: next,
        future: [],
        lastKey: key,
        lastTime: now,
      };
    });
  }, []);

  const undo = useCallback(() => {
    setH((h) =>
      h.past.length
        ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future], lastTime: 0 }
        : h,
    );
  }, []);

  const redo = useCallback(() => {
    setH((h) =>
      h.future.length
        ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1), lastTime: 0 }
        : h,
    );
  }, []);

  /** Replace the programme and clear the history. */
  const reset = useCallback((p: Programme) => setH({ past: [], present: p, future: [], lastTime: 0 }), []);

  return {
    programme: h.present,
    reset,
    update,
    undo,
    redo,
    canUndo: h.past.length > 0,
    canRedo: h.future.length > 0,
  };
}

export type Update = (fn: (p: Programme) => Programme, key?: string) => void;
