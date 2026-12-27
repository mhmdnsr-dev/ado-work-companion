'use client';

import { useSyncExternalStore } from 'react';

import { STORAGE_KEYS } from '@core/constants';

const CHANGED = 'ado:keep-offline';

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** Off until the person turns it on: it keeps work text on the device. */
export function keepsOffline(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.KEEP_OFFLINE) === 'on';
  } catch {
    return false;
  }
}

export function setKeepOffline(on: boolean): void {
  try {
    if (on) window.localStorage.setItem(STORAGE_KEYS.KEEP_OFFLINE, 'on');
    else window.localStorage.removeItem(STORAGE_KEYS.KEEP_OFFLINE);
  } catch {
    // Storage can be blocked; then nothing is kept.
  }
  window.dispatchEvent(new Event(CHANGED));
}

export function useKeepOffline(): boolean {
  return useSyncExternalStore(subscribe, keepsOffline, () => false);
}
