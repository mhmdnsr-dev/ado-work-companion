'use client';

import { ArrowLeft, UserRound } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { APP_INFO, NAV_ITEMS } from '@core/constants';
import { nameInitials } from '@core/domain';
import { AppBarSlot } from '@/components/layout/app-bar-actions';
import { useConnection } from '@/components/providers';
import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/hooks';

export function MobileAppBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { health } = useConnection();
  const { currentUserName } = useCurrentUser();
  const initials = nameInitials(currentUserName);
  const connectionFailed = health.status === 'failed';
  const hasDetail = searchParams.has('item') || searchParams.has('query');
  const title = hasDetail
    ? searchParams.has('item')
      ? `Work item #${searchParams.get('item')}`
      : 'Query'
    : (NAV_ITEMS.find((item) => item.href === pathname)?.label ?? APP_INFO.shortName);

  return (
    <header className="safe-top sticky top-0 z-30 bg-background/90 backdrop-blur-md md:hidden">
      <div className="flex h-15 items-center gap-2 ps-4 pe-3.5">
        {hasDetail ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="touch-target -ms-2 size-11"
            onClick={() => router.back()}
            aria-label="Go back"
          >
            <ArrowLeft className="size-5" />
          </Button>
        ) : null}
        {/* Pages hide their own header below md, so this is the phone page heading. */}
        <h1 className="min-w-0 flex-1 truncate text-[min(1.625rem,7.5vw)] leading-8 font-extrabold">
          {title}
        </h1>
        {!hasDetail ? <AppBarSlot /> : null}
        {!hasDetail ? (
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label={connectionFailed ? 'Open menu, connection problem' : 'Open menu'}
            className="relative grid size-[max(44px,min(2.75rem,12vw))] shrink-0 place-items-center rounded-full bg-story text-sm font-bold text-story-foreground focus-visible:rounded-full"
          >
            {initials || <UserRound className="size-5" aria-hidden />}
            {connectionFailed ? (
              <span
                aria-hidden
                className="absolute -top-0.5 -right-0.5 size-3.5 rounded-full border-2 border-background bg-destructive"
              />
            ) : null}
          </button>
        ) : null}
      </div>
    </header>
  );
}
