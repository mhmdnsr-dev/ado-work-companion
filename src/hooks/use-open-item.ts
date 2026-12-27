'use client';

import { useSyncExternalStore } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

/** Where the task screen starts: its own comments, or its User Story's. */
export type ItemFocus = 'comments' | 'story';

/** Kept in the browser's history entry, so back, forward and reload keep it right. */
interface ItemEntry {
  /** 1 for the item opened first, 2 for one opened from it, and so on. */
  itemDepth?: number;
  /** The page without an item is right before the first one. */
  itemFromPage?: boolean;
}

const entry = () => (window.history.state ?? {}) as ItemEntry;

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
    () => entry().itemDepth ?? 1,
    () => 1,
  );

  function open(id: number, focus?: ItemFocus) {
    const next = new URLSearchParams(searchParams.toString());
    next.set('item', String(id));
    if (focus) next.set('focus', focus);
    else next.delete('focus');
    const { itemDepth = 1, itemFromPage = false } = entry();
    const state: ItemEntry = itemParam
      ? { itemDepth: itemDepth + 1, itemFromPage }
      : { itemDepth: 1, itemFromPage: true };
    window.history.pushState(state, '', `${pathname}?${next.toString()}`);
  }

  /** Closes every item at once, however many were opened from each other. */
  function close() {
    const { itemDepth, itemFromPage } = entry();
    if (itemDepth && itemFromPage) {
      window.history.go(-itemDepth);
      return;
    }
    // Opened by a link: there may be no page of ours to go back to.
    const next = new URLSearchParams(searchParams.toString());
    next.delete('item');
    next.delete('focus');
    const query = next.toString();
    window.history.replaceState(null, '', query ? `${pathname}?${query}` : pathname);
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
    back: () => window.history.back(),
    close,
  };
}
