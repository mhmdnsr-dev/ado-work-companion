'use client';

import { useRouter } from 'next/navigation';

import { TAB_ITEMS } from '@core/constants';
import {
  afterClosing,
  currentEntry,
  expectPage,
  travelBack,
  type BackEntry,
} from '@/lib/back-stack';
import { from } from '@/lib/screens';

const HOME = '/my-work';
const isTab = (path: string) => TAB_ITEMS.some((item) => item.href === path);
/** Tailwind's `md`: from there up it behaves like a website, one step per page. */
const isPhone = () => !window.matchMedia(from('md')).matches;

/**
 * Goes to a page. On phones there is never more than one tab on top of My Work,
 * so Back goes there and then leaves the app. Pages from the menu go on top of
 * the page they were opened from.
 */
export function useGoTo() {
  const router = useRouter();

  function push(href: string, path: string) {
    const { fromHome } = currentEntry();
    expectPage(path, fromHome === undefined ? undefined : fromHome + 1);
    router.push(href);
  }
  function replace(href: string, path: string) {
    expectPage(path, currentEntry().fromHome);
    router.replace(href);
  }

  function go(href: string) {
    const url = new URL(href, window.location.origin);
    const here = window.location.pathname;
    const { fromHome } = currentEntry();

    if (!isPhone()) return push(href, url.pathname);
    // Help's "Home" link. My Work is already there, so go back to it.
    const path = url.pathname === '/' && fromHome !== undefined ? HOME : url.pathname;
    if (path === HOME) {
      const item = url.searchParams.get('item');
      if (!fromHome) return item ? push(href, path) : replace(href, path);
      return travelBack(fromHome, () => {
        // The step may be gone, for example in a restored tab.
        if (window.location.pathname !== HOME) return replace(item ? href : HOME, path);
        if (!item) return;
        const state: BackEntry = {
          itemDepth: 1,
          itemFromPage: true,
          itemSheets: 0,
          fromHome: 1,
        };
        window.history.pushState(state, '', href);
      });
    }
    if (isTab(path)) {
      if (fromHome === 0) return push(href, path);
      if (fromHome && fromHome > 1)
        return travelBack(fromHome - 1, () => replace(href, path));
      return replace(href, path);
    }
    return path === here ? replace(href, path) : push(href, path);
  }

  return (href: string) => afterClosing(() => go(href));
}
