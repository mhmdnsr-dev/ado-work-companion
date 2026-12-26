'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createElement, Fragment } from 'react';
import { Plus } from 'lucide-react';

import { TAB_ITEMS } from '@core/constants';
import { getNavIcon } from '@/components/layout/nav-icons';
import { useCreateItem } from '@/features/work-items/create-item-provider';
import { cn } from '@/lib/utils';

/** The four daily screens with New in the middle, floating within thumb reach. */
export function MobileBottomNav({ newMentions }: { newMentions: number }) {
  const pathname = usePathname();
  const { create, canCreate } = useCreateItem();

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 mx-auto flex h-16 max-w-md items-center gap-0.5 rounded-[1.75rem] bg-sidebar p-[5px] text-sidebar-foreground shadow-lg md:hidden [body:has([data-selection-bar])_&]:hidden"
    >
      {TAB_ITEMS.map((item, index) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Fragment key={item.id}>
            {canCreate && index === TAB_ITEMS.length / 2 ? (
              <button
                type="button"
                aria-label="New work item"
                onClick={create}
                className="mx-0.5 grid size-[52px] shrink-0 place-items-center rounded-full bg-primary-foreground text-primary transition-transform duration-(--duration-quick) focus-visible:rounded-full focus-visible:ring-white focus-visible:ring-offset-sidebar active:scale-95"
              >
                <Plus className="size-6" strokeWidth={2.75} aria-hidden />
              </button>
            ) : null}
            <Link
              href={item.href}
              aria-current={active ? 'page' : undefined}
              aria-label={
                item.id === 'inbox' && newMentions > 0
                  ? `${item.label}, ${newMentions} new`
                  : undefined
              }
              className={cn(
                'relative flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[1.45rem] text-xs leading-4 font-semibold transition-colors duration-(--duration-moderate) ease-(--ease-standard) focus-visible:rounded-[1.45rem] focus-visible:ring-white focus-visible:ring-offset-sidebar',
                active
                  ? 'bg-primary text-primary-foreground [--icon-cut:var(--primary)]'
                  : '[--icon-cut:var(--sidebar)] active:bg-sidebar-accent',
              )}
            >
              {createElement(getNavIcon(item.icon), { className: 'size-[21px]' })}
              <span className="max-w-full truncate">{item.label}</span>
              {item.id === 'inbox' && newMentions > 0 ? (
                <span
                  aria-hidden
                  className="absolute top-1 right-[calc(50%-1.375rem)] grid h-4.5 min-w-4.5 place-items-center rounded-full bg-alert px-1 text-[11px] leading-none font-bold text-alert-foreground tabular-nums"
                >
                  {newMentions > 9 ? '9+' : newMentions}
                </span>
              ) : null}
            </Link>
          </Fragment>
        );
      })}
    </nav>
  );
}
