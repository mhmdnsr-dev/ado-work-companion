'use client';

import { usePathname } from 'next/navigation';

import { APP_INFO, NAV_ITEMS } from '@core/constants';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { MobileBottomNav } from '@/components/layout/mobile-bottom-nav';
import { Skeleton } from '@/components/ui/skeleton';
import { CreateItemContext } from '@/features/work-items/create-item-provider';

const NOT_YET = { create: () => {}, canCreate: true };

/**
 * `AppShell` before the scripts run: the page's name and the tabs are in the
 * HTML, so a slow phone shows them at once and its links already work.
 */
export function StartFrame({ title }: { title?: string }) {
  const pathname = usePathname();
  const name =
    title ??
    NAV_ITEMS.find((item) => item.href === pathname)?.label ??
    APP_INFO.shortName;

  return (
    <CreateItemContext value={NOT_YET}>
      <div className="flex min-h-dvh w-full overflow-x-clip bg-background">
        <AppSidebar className="fixed inset-y-0 left-0 z-40 hidden md:flex" />
        <div className="flex min-h-dvh min-w-0 flex-1 flex-col md:pt-14 md:pl-64">
          <header className="safe-top md:hidden">
            <div className="flex h-15 items-center gap-2 ps-4 pe-3.5">
              <h1 className="app-bar-title min-w-0 flex-1 truncate text-title">{name}</h1>
              <span className="size-[max(44px,min(2.75rem,12vw))] shrink-0 rounded-full bg-story" />
            </div>
          </header>
          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto w-full max-w-7xl flex-1 space-y-4 px-3.5 pt-1 pb-28 md:px-6 md:py-6"
          >
            <h1 className="hidden text-title md:block">{name}</h1>
            <div role="status" className="space-y-4">
              <Skeleton className="h-52 w-full rounded-[1.375rem]" />
              <Skeleton className="h-40 w-full rounded-[1.375rem]" />
              <span className="sr-only">Loading…</span>
            </div>
          </main>
        </div>
        <MobileBottomNav newMentions={0} />
      </div>
    </CreateItemContext>
  );
}
