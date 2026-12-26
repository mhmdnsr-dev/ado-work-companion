'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createElement } from 'react';

import type { NavItem } from '@core/constants';
import { getNavIcon } from '@/components/layout/nav-icons';
import { cn } from '@/lib/utils';

interface NavLinkProps {
  item: NavItem;
  onNavigate?: () => void;
  className?: string;
  /** New things waiting there. */
  count?: number;
}

export function NavLink({ item, onNavigate, className, count = 0 }: NavLinkProps) {
  const pathname = usePathname();
  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'touch-target flex w-full items-center gap-3 rounded-full px-4 text-sm font-semibold transition-colors focus-visible:rounded-full focus-visible:ring-white focus-visible:ring-offset-sidebar',
        active
          ? 'bg-primary text-primary-foreground [--icon-cut:var(--primary)]'
          : 'text-sidebar-foreground [--icon-cut:var(--sidebar)] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
        className,
      )}
    >
      {createElement(getNavIcon(item.icon), {
        className: 'size-5 shrink-0',
        'aria-hidden': true,
      })}
      <span className="truncate">{item.label}</span>
      {count > 0 ? (
        <span className="ms-auto grid h-5.5 min-w-5.5 place-items-center rounded-full bg-alert px-1.5 text-[0.8125rem] font-bold text-alert-foreground tabular-nums">
          {count}
          <span className="sr-only"> new</span>
        </span>
      ) : null}
    </Link>
  );
}
