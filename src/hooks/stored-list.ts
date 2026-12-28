import { useMemo, useSyncExternalStore } from 'react';

import type { StorageKey } from '@core/constants';

/**
 * A hook for a list kept on this device. Every screen and tab shows a change.
 * Changing works on the latest list, not the one on screen, and returns false
 * when it could not be saved.
 */
export function storedList<T>(key: StorageKey, parse: (raw: string | null) => T[]) {
  const changed = `changed:${key}`;

  function subscribe(onChange: () => void) {
    window.addEventListener(changed, onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener(changed, onChange);
      window.removeEventListener('storage', onChange);
    };
  }

  function readRaw(): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function change(update: (list: T[]) => T[]): boolean {
    try {
      window.localStorage.setItem(key, JSON.stringify(update(parse(readRaw()))));
    } catch {
      return false;
    }
    window.dispatchEvent(new Event(changed));
    return true;
  }

  return function useStoredList(): [T[], typeof change] {
    const raw = useSyncExternalStore(subscribe, readRaw, () => null);
    return [useMemo(() => parse(raw), [raw]), change];
  };
}
