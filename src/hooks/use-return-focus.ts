'use client';

import { createContext, useContext, useInsertionEffect, useRef } from 'react';

type Openers = readonly HTMLElement[];

/** What opened each open panel, so a panel opened from another can go back further. */
const openersOf = new WeakMap<Element, Openers>();

const OpenersContext = createContext<{ current: Openers }>({ current: [] });
export const ReturnFocusProvider = OpenersContext.Provider;

const TEXT_FIELD = 'input:not([type=checkbox], [type=radio]), textarea';

/** Where the focus is now, then where it can go when that is gone by then. */
function findOpeners(): Openers {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || active === document.body) return [];
  // Radix names a menu after the button that opens it.
  const menu = active.closest('[role=menu]');
  const trigger = document.getElementById(menu?.getAttribute('aria-labelledby') ?? '');
  const panel = active.closest('[role=dialog]');
  return [
    active,
    ...(trigger ? [trigger] : []),
    ...((panel && openersOf.get(panel)) ?? []),
  ];
}

function canFocus(element: HTMLElement) {
  if (!element.isConnected || !element.checkVisibility()) return false;
  // On its way out, and gone in a moment.
  if (element.closest('[data-state=closed]:is([role=dialog], [role=menu])')) return false;
  // On a phone this would bring the keyboard up.
  return !(element.matches(TEXT_FIELD) && matchMedia('(pointer: coarse)').matches);
}

/** For the root of a panel: remembers what had the focus just before it opened. */
export function useOpeners(open: boolean) {
  const openers = useRef<Openers>([]);
  // Before a field with `autoFocus` inside the panel takes the focus.
  useInsertionEffect(() => {
    if (open) openers.current = findOpeners();
  }, [open]);
  return openers;
}

interface AutoFocusHandlers {
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
}

/**
 * For the content of a panel. Radix gives the focus back only to its own
 * `Trigger`; most of our panels open from any button, and without this a
 * keyboard or screen reader starts again at the top of the page.
 */
export function useReturnFocus({ onOpenAutoFocus, onCloseAutoFocus }: AutoFocusHandlers) {
  const openers = useContext(OpenersContext);
  return {
    onOpenAutoFocus(event: Event) {
      if (event.currentTarget instanceof Element)
        openersOf.set(event.currentTarget, openers.current);
      onOpenAutoFocus?.(event);
    },
    onCloseAutoFocus(event: Event) {
      onCloseAutoFocus?.(event);
      if (event.defaultPrevented) return;
      event.preventDefault();
      // Something else was given the focus meanwhile, such as the next panel.
      const active = document.activeElement;
      if (active && active !== document.body && !openers.current.length) return;
      const target =
        openers.current.find(canFocus) ?? document.getElementById('main-content');
      target?.focus({ preventScroll: true });
    },
  };
}
