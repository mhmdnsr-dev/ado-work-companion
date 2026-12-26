import { describe, expect, it } from 'vitest';

import { LEGACY_ROUTES, MENU_ITEMS, NAV_ITEMS, TAB_ITEMS } from './navigation';

describe('navigation', () => {
  it('puts the daily screens in tabs and the rest in the menu', () => {
    expect(TAB_ITEMS.map((item) => item.href)).toEqual([
      '/my-work',
      '/inbox',
      '/search',
      '/sprint',
    ]);
    expect(MENU_ITEMS.map((item) => item.href)).toEqual([
      '/queries',
      '/settings',
      '/help',
    ]);
  });

  it('sends old links to screens that exist', () => {
    const current = NAV_ITEMS.map((item) => item.href as string);
    for (const { source, destination } of LEGACY_ROUTES) {
      expect(current).not.toContain(source);
      expect(current).toContain(destination);
    }
  });
});
