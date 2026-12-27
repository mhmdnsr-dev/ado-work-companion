'use client';

import { useSyncExternalStore } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

import {
  afterClosing,
  currentEntry,
  oneFurther,
  travelBack,
  type BackEntry,
} from '@/lib/back-stack';

/** Where the task screen starts: its own comments, or its User Story's. */
export type ItemFocus = 'comments' | 'story';

/** Sheets and menus opened from this item. */
function stepsOnTop() {
  const { sheets = 0, itemSheets = 0 } = currentEntry();
  return sheets - itemSheets;
}

function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange);
  return () => window.removeEventListener('popstate', onChange);
}

/**
 * The work item in the URL (`?item=123`), so links and the back button work.
 * Going from item to item is plain browser history. Other parameters stay as
 * they are. The page is the same one, so only the address changes: asking the
 * server for it would fail without a connection.
 */
export function useOpenItem() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const itemParam = searchParams.get('item');
  const depth = useSyncExternalStore(
    subscribe,
    () => currentEntry().itemDepth ?? 1,
    () => 1,
  );

  function open(id: number, focus?: ItemFocus) {
    const next = new URLSearchParams(searchParams.toString());
    next.set('item', String(id));
    if (focus) next.set('focus', focus);
    else next.delete('focus');
    afterClosing(() => {
      const { itemDepth = 1, itemFromPage = false, sheets = 0 } = currentEntry();
      const state: BackEntry = itemParam
        ? { itemDepth: itemDepth + 1, itemFromPage }
        : { itemDepth: 1, itemFromPage: true };
      window.history.pushState(
        { ...state, sheets, itemSheets: sheets, fromHome: oneFurther() },
        '',
        `${pathname}?${next.toString()}`,
      );
    });
  }

  /** Closes every item at once, however many were opened from each other. */
  function close() {
    afterClosing(leaveItems);
  }

  function leaveItems() {
    const { itemDepth, itemFromPage, fromHome } = currentEntry();
    if (itemDepth && itemFromPage) {
      travelBack(itemDepth + stepsOnTop());
      return;
    }
    // Opened by a link: there may be no page of ours to go back to.
    const next = new URLSearchParams(searchParams.toString());
    next.delete('item');
    next.delete('focus');
    const query = next.toString();
    window.history.replaceState(
      { fromHome },
      '',
      query ? `${pathname}?${query}` : pathname,
    );
  }

  return {
    selectedId: itemParam && /^\d+$/.test(itemParam) ? Number(itemParam) : null,
    /** The link names an item, but not with a number. */
    invalid: Boolean(itemParam) && !/^\d+$/.test(itemParam ?? ''),
    focus: searchParams.get('focus') as ItemFocus | null,
    /** Another item is right before this one. */
    canGoBack: Boolean(itemParam) && depth > 1,
    open,
    /** To the item before. */
    back: () => afterClosing(() => travelBack(1 + stepsOnTop())),
    close,
  };
}
