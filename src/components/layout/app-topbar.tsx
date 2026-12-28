'use client';

import type { ReactNode } from 'react';

import { MENU_ITEMS, NAV_ITEMS } from '@core/constants';
import { BrandMark } from '@/components/brand';
import { NavLink } from '@/components/layout/nav-link';
import { cn } from '@/lib/utils';

const ICON_ONLY = MENU_ITEMS.filter((item) => item.id !== 'queries');
const NAMED = NAV_ITEMS.filter((item) => !ICON_ONLY.some(({ id }) => id === item.id));

/** Every page, in one bar at the top of wide screens. Phones have the tab bar. */
export function AppTopbar({
  newMentions = 0,
  className,
  children,
}: {
  newMentions?: number;
  className?: string;
  /** What comes after the pages: the theme and the account. */
  children?: ReactNode;
}) {
  return (
    <header
      className={cn(
        'sticky top-0 z-header hidden bg-background/90 backdrop-blur-md md:block',
        className,
      )}
    >
      <nav
        aria-label="Main"
        className="mx-auto flex h-14 w-full max-w-7xl items-center gap-1 px-page"
      >
        <BrandMark size={32} className="me-2 lg:me-3" />
        {NAMED.map((item) => (
          <NavLink
            key={item.id}
            item={item}
            count={item.id === 'inbox' ? newMentions : 0}
          />
        ))}
        <div className="ms-auto flex shrink-0 items-center gap-1">
          {ICON_ONLY.map((item) => (
            <NavLink key={item.id} item={item} iconOnly />
          ))}
          {children}
        </div>
      </nav>
    </header>
  );
}
