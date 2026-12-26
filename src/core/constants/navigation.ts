/**
 * Canonical app navigation model.
 * Route paths are web-oriented; labels/icons are shared with a future mobile shell.
 * `tab` items are the daily screens (phone tab bar); `menu` items sit behind
 * the profile button.
 */
export const NAV_ITEMS = [
  { id: 'my-work', label: 'My Work', href: '/my-work', icon: 'Work', group: 'tab' },
  { id: 'inbox', label: 'Inbox', href: '/inbox', icon: 'Inbox', group: 'tab' },
  { id: 'search', label: 'Search', href: '/search', icon: 'Search', group: 'tab' },
  { id: 'sprint', label: 'Sprint', href: '/sprint', icon: 'Sprint', group: 'tab' },
  { id: 'queries', label: 'Queries', href: '/queries', icon: 'Queries', group: 'menu' },
  {
    id: 'settings',
    label: 'Settings',
    href: '/settings',
    icon: 'Settings',
    group: 'menu',
  },
  { id: 'help', label: 'Help & About', href: '/help', icon: 'Help', group: 'menu' },
] as const;

export type NavItem = (typeof NAV_ITEMS)[number];
export type NavItemId = NavItem['id'];

export const TAB_ITEMS = NAV_ITEMS.filter((item) => item.group === 'tab');
export const MENU_ITEMS = NAV_ITEMS.filter((item) => item.group === 'menu');

/** Where the screens of the previous navigation live now. */
export const LEGACY_ROUTES = [
  { source: '/dashboard', destination: '/sprint' },
  { source: '/work-items', destination: '/search' },
] as const;
