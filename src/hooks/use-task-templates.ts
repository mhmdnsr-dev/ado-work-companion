'use client';

import { useMemo, useSyncExternalStore } from 'react';

import { STORAGE_KEYS } from '@core/constants';
import { parseTaskTemplates, type TaskTemplate } from '@core/domain';

const CHANGED = 'ado:task-templates';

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
    return window.localStorage.getItem(STORAGE_KEYS.TASK_TEMPLATES);
  } catch {
    return null;
  }
}

/** Changes the latest list, not the one on screen. False when it could not be saved. */
function change(update: (templates: TaskTemplate[]) => TaskTemplate[]): boolean {
  try {
    window.localStorage.setItem(
      STORAGE_KEYS.TASK_TEMPLATES,
      JSON.stringify(update(parseTaskTemplates(readRaw()))),
    );
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(CHANGED));
  return true;
}

/** My task templates on this device, in the order I made them. */
export function useTaskTemplates(): [TaskTemplate[], typeof change] {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  return [useMemo(() => parseTaskTemplates(raw), [raw]), change];
}
