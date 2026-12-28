'use client';

import { UserRound } from 'lucide-react';

import { nameInitials } from '@core/domain';
import { ConnectionSummary } from '@/components/layout/connection-summary';
import { useConnection } from '@/components/providers';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useCurrentUser } from '@/hooks';

/** Who is signed in and what the app is connected to, on wide screens. */
export function AccountMenu() {
  const { health } = useConnection();
  const { currentUserName } = useCurrentUser();
  const failed = health.status === 'failed';

  return (
    <Popover>
      <PopoverTrigger
        aria-label={failed ? 'Account, connection problem' : 'Account'}
        className="relative ms-1 grid size-control shrink-0 place-items-center rounded-full bg-story text-label text-story-foreground focus-visible:rounded-full"
      >
        {nameInitials(currentUserName) || <UserRound className="size-5" aria-hidden />}
        {failed ? (
          <span
            aria-hidden
            className="absolute -top-0.5 -right-0.5 size-3.5 rounded-full border-2 border-background bg-destructive"
          />
        ) : null}
      </PopoverTrigger>
      <PopoverContent aria-label="Account" align="end" className="w-80 space-y-3 p-panel">
        <p className="text-heading break-words">{currentUserName || 'Connection'}</p>
        {failed ? (
          <p className="text-label text-destructive">
            Connection problem. Check it in Settings.
          </p>
        ) : null}
        <ConnectionSummary />
      </PopoverContent>
    </Popover>
  );
}
