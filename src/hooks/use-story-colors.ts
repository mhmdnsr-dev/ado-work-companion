'use client';

import { useEffect, useMemo, useSyncExternalStore } from 'react';

import { STORAGE_KEYS } from '@core/constants';
import { assignStoryColors, parseStoryColors } from '@core/domain';

const CHANGED = 'ado:story-colors';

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
    return window.localStorage.getItem(STORAGE_KEYS.STORY_COLORS);
  } catch {
    return null;
  }
}

/**
 * The colour of each story on screen, for `data-tone`. Remembered on this device,
 * so a story looks the same on every screen and tomorrow.
 */
export function useStoryColors(ids: readonly number[]): ReadonlyMap<number, number> {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const key = ids.join();
  const { saved, colors } = useMemo(() => {
    const saved = parseStoryColors(raw);
    const shown = key ? key.split(',').map(Number) : [];
    return { saved, colors: assignStoryColors(saved, shown) };
  }, [raw, key]);

  useEffect(() => {
    // Another list on screen may have just saved; this then runs again.
    if (colors === saved || readRaw() !== raw) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.STORY_COLORS, JSON.stringify(colors));
    } catch {
      return; // Colours then last until the page closes.
    }
    window.dispatchEvent(new Event(CHANGED));
  }, [colors, saved, raw]);

  return useMemo(() => new Map(colors), [colors]);
}
