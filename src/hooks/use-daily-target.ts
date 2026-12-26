'use client';

import { useSyncExternalStore } from 'react';

import { STORAGE_KEYS } from '@core/constants';
import { DEFAULT_DAILY_TARGET, parseDailyTarget } from '@core/domain';

const CHANGED = 'ado:daily-target';

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function read(): number {
  try {
    return parseDailyTarget(window.localStorage.getItem(STORAGE_KEYS.DAILY_TARGET));
  } catch {
    return DEFAULT_DAILY_TARGET;
  }
}

/** Hours this person wants to log per day, saved on this device. */
export function useDailyTarget(): [number, (hours: number | null) => void] {
  const target = useSyncExternalStore(subscribe, read, () => DEFAULT_DAILY_TARGET);
  return [
    target,
    (hours) => {
      try {
        if (hours === null) window.localStorage.removeItem(STORAGE_KEYS.DAILY_TARGET);
        else window.localStorage.setItem(STORAGE_KEYS.DAILY_TARGET, String(hours));
      } catch {
        // Storage can be blocked; the default target still works.
      }
      window.dispatchEvent(new Event(CHANGED));
    },
  ];
}
