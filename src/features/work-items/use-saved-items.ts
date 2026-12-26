'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';

import { STORAGE_KEYS } from '@core/constants';
import {
  markItemOpened,
  parseSavedItems,
  pinItem,
  savedItemsScope,
  unpinItems,
  writeSavedItems,
  type SavedItems,
} from '@core/domain';
import { useConnection } from '@/components/providers';

const CHANGED = 'ado:saved-items';

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.SAVED_ITEMS);
  } catch {
    return null;
  }
}

/** Pinned and lately opened items of this project, kept on this device. */
export function useSavedItems() {
  const { organization, project } = useConnection().settings;
  const scope = savedItemsScope(organization, project?.trim() ?? '');
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const saved = useMemo(() => parseSavedItems(raw, scope), [raw, scope]);

  /** Starts from what is stored now, which another tab may have changed. */
  const change = useCallback(
    (next: (saved: SavedItems) => SavedItems): boolean => {
      const stored = readRaw();
      const before = parseSavedItems(stored, scope);
      const after = next(before);
      if (after === before) return false;
      try {
        window.localStorage.setItem(
          STORAGE_KEYS.SAVED_ITEMS,
          writeSavedItems(stored, scope, after),
        );
      } catch {
        return false;
      }
      window.dispatchEvent(new Event(CHANGED));
      return true;
    },
    [scope],
  );

  return {
    ...saved,
    /** False when it could not be saved: too many pins, or storage is blocked. */
    pin: useCallback((id: number) => change((now) => pinItem(now, id)), [change]),
    unpin: useCallback(
      (...ids: number[]) => change((now) => unpinItems(now, ids)),
      [change],
    ),
    markOpened: useCallback(
      (id: number) => change((now) => markItemOpened(now, id)),
      [change],
    ),
  };
}
