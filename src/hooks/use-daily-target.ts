'use client';

import { useSyncExternalStore } from 'react';

import { STORAGE_KEYS } from '@core/constants';
import { parseDailyTarget } from '@core/domain';

const CHANGED = 'ado:daily-target';

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function read(): number | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.DAILY_TARGET);
    return raw === null ? null : parseDailyTarget(raw);
  } catch {
    return null;
  }
}

/** Hours per day set by this person on this device, or null. See `useHoursPerDay`. */
export function useDailyTarget(): [number | null, (hours: number | null) => void] {
  const target = useSyncExternalStore(subscribe, read, () => null);
  return [
    target,
    (hours) => {
      try {
        if (hours === null) window.localStorage.removeItem(STORAGE_KEYS.DAILY_TARGET);
        else window.localStorage.setItem(STORAGE_KEYS.DAILY_TARGET, String(hours));
      } catch {
        // Storage can be blocked; the other sources still work.
      }
      window.dispatchEvent(new Event(CHANGED));
    },
  ];
}
