'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

const SLOT_ID = 'app-bar-actions';
const subscribe = () => () => undefined;

/** Where the phone app bar shows what the current page adds. */
export function AppBarSlot() {
  return <div id={SLOT_ID} className="flex shrink-0 items-center empty:hidden" />;
}

/** Puts a page's own control in the phone app bar, next to the profile button. */
export function AppBarActions({ children }: { children: ReactNode }) {
  const slot = useSyncExternalStore(
    subscribe,
    () => document.getElementById(SLOT_ID),
    () => null,
  );
  return slot ? createPortal(children, slot) : null;
}
