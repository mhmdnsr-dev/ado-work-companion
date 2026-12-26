'use client';

import { useMemo, useSyncExternalStore } from 'react';

import { STORAGE_KEYS } from '@core/constants';
import { dismissNudge, isNudgeDismissed, parseDismissedNudges } from '@core/domain';
import type { WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';

const CHANGED = 'ado:nudges-dismissed';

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
    return window.localStorage.getItem(STORAGE_KEYS.NUDGES_DISMISSED);
  } catch {
    return null;
  }
}

/** Nudges put away on this device. */
export function useDismissedNudges() {
  const { organization } = useConnection().settings;
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const dismissed = useMemo(
    () => parseDismissedNudges(raw, organization),
    [raw, organization],
  );
  return {
    isDismissed: (item: WorkItem) => isNudgeDismissed(item, dismissed),
    dismiss: (item: WorkItem) => {
      try {
        window.localStorage.setItem(
          STORAGE_KEYS.NUDGES_DISMISSED,
          dismissNudge(item, dismissed, organization),
        );
      } catch {
        // Storage can be blocked; the nudge just stays.
      }
      window.dispatchEvent(new Event(CHANGED));
    },
  };
}
