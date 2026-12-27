'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { notifyManager, useQueryClient, type Query } from '@tanstack/react-query';
import { WifiOff } from 'lucide-react';

import { formatWhen } from '@/components/shared/format-when';
import { rememberLostConnection } from '@/features/offline/keep-offline-offer';
import { useOnline } from '@/hooks';
import { cn } from '@/lib/utils';

/** The lists and tasks people read, not the facts behind them, like team names. */
function isContent({ queryKey }: Query): boolean {
  return ['list', 'detail', 'comments', 'sprint-items'].includes(String(queryKey[2]));
}

/** When the oldest thing on screen was loaded, or 0. */
function useShownSince(): number {
  const cache = useQueryClient().getQueryCache();
  return useSyncExternalStore(
    useCallback(
      (onChange) => cache.subscribe(notifyManager.batchCalls(onChange)),
      [cache],
    ),
    () => {
      const times = cache
        .getAll()
        .filter((query) => query.isActive() && isContent(query))
        .map((query) => query.state.dataUpdatedAt)
        .filter((time) => time > 0);
      return times.length > 0 ? Math.min(...times) : 0;
    },
    () => 0,
  );
}

/** One quiet line while there is no connection: how old is what I'm reading? */
export function OfflineLine({ className }: { className?: string }) {
  const online = useOnline();
  const since = useShownSince();
  useEffect(() => {
    if (!online) rememberLostConnection();
  }, [online]);

  return (
    <div role="status" className={cn(online && 'hidden', className)}>
      {online ? null : (
        <p className="flex items-center gap-2 rounded-lg bg-secondary px-3.5 py-2.5 text-label">
          <WifiOff className="size-4 shrink-0" aria-hidden />
          <span>
            Offline.{' '}
            {since > 0 ? `Last updated ${formatWhen(new Date(since).toISOString())}` : ''}
          </span>
        </p>
      )}
    </div>
  );
}
