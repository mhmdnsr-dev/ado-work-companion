'use client';

import { useMemo, useState } from 'react';

/** Ticking several rows of a list. */
export interface Selection {
  /** Whether rows show tick boxes. */
  active: boolean;
  ids: ReadonlySet<number>;
  start: () => void;
  stop: () => void;
  toggle: (id: number) => void;
  /** Ticks or unticks all of these, and leaves the others as they are. */
  setAll: (ids: readonly number[], selected: boolean) => void;
}

const NONE: ReadonlySet<number> = new Set();

export function useSelection(): Selection {
  /** Null while not selecting. */
  const [ids, setIds] = useState<ReadonlySet<number> | null>(null);

  return useMemo(() => {
    const setAll = (changed: readonly number[], selected: boolean) =>
      setIds((current) => {
        const next = new Set(current);
        for (const id of changed) {
          if (selected) next.add(id);
          else next.delete(id);
        }
        return next;
      });
    return {
      active: ids !== null,
      ids: ids ?? NONE,
      start: () => setIds(NONE),
      stop: () => setIds(null),
      toggle: (id) => setAll([id], !ids?.has(id)),
      setAll,
    };
  }, [ids]);
}
