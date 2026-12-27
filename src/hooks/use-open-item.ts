'use client';

import { usePathname, useSearchParams } from 'next/navigation';

/** Where the task screen starts: its own comments, or its User Story's. */
export type ItemFocus = 'comments' | 'story';

/**
 * The work item in the URL (`?item=123`), so links and the back button work.
 * Other parameters stay as they are. The page is the same one, so only the
 * address changes: asking the server for it would fail without a connection.
 */
export function useOpenItem() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const itemParam = searchParams.get('item');

  function open(id: number, focus?: ItemFocus) {
    const next = new URLSearchParams(searchParams.toString());
    next.set('item', String(id));
    if (focus) next.set('focus', focus);
    else next.delete('focus');
    window.history.pushState(null, '', `${pathname}?${next.toString()}`);
  }

  function close() {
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
    open,
    close,
  };
}
