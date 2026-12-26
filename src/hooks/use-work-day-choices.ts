'use client';

import { useMemo, useSyncExternalStore } from 'react';

import { STORAGE_KEYS } from '@core/constants';
import { parseWorkDayChoices, type WorkDayChoices } from '@core/domain';

const CHANGED = 'ado:work-days';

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
    return window.localStorage.getItem(STORAGE_KEYS.WORK_DAYS);
  } catch {
    return null;
  }
}

/** False when it could not be saved. Null forgets every change. */
function save(choices: WorkDayChoices | null): boolean {
  try {
    if (choices === null) window.localStorage.removeItem(STORAGE_KEYS.WORK_DAYS);
    else window.localStorage.setItem(STORAGE_KEYS.WORK_DAYS, JSON.stringify(choices));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(CHANGED));
  return true;
}

/** Working days and days off this person changed on this device. */
export function useWorkDayChoices(): [WorkDayChoices, typeof save] {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  return [useMemo(() => parseWorkDayChoices(raw), [raw]), save];
}
