'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import type { NavItem } from '@core/constants';
import { NAV_ICONS } from '@/components/layout/nav-icons';
import { cn } from '@/lib/utils';

interface NavLinkProps {
  item: NavItem;
  /** Only the icon, with the name for screen readers. */
  iconOnly?: boolean;
  /** New things waiting there. */
  count?: number;
}

/** A page in the bar at the top of wide screens. */
export function NavLink({ item, iconOnly = false, count = 0 }: NavLinkProps) {
  const pathname = usePathname();
  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
  const { Icon, color } = NAV_ICONS[item.icon];

  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      aria-label={iconOnly ? item.label : undefined}
      title={iconOnly ? item.label : undefined}
      className={cn(
        'touch-target flex shrink-0 items-center justify-center gap-2 rounded-full text-label whitespace-nowrap transition-colors focus-visible:rounded-full',
        !iconOnly && 'px-3 lg:px-3.5',
        active
          ? 'bg-card'
          : 'text-muted-foreground [--icon-cut:var(--background)] hover:bg-secondary hover:text-foreground',
      )}
    >
      <Icon
        className={cn(
          'size-5.5 shrink-0',
          !iconOnly && 'hidden lg:block',
          active && color,
        )}
      />
      {iconOnly ? null : item.label}
      {count > 0 ? (
        <span className="grid h-5.5 min-w-5.5 place-items-center rounded-full bg-alert px-1.5 text-label text-alert-foreground tabular-nums">
          {count}
          <span className="sr-only"> new</span>
        </span>
      ) : null}
    </Link>
  );
}
