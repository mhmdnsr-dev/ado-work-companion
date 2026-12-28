'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { notifyManager, useQueryClient, type Query } from '@tanstack/react-query';
import { Clock, WifiOff } from 'lucide-react';

import { formatWhen } from '@/components/shared/format-when';
import { rememberLostConnection } from '@/features/offline/keep-offline-offer';
import { needsAnswer, useOfflineQueue } from '@/features/offline/use-offline-queue';
import { WaitingChanges } from '@/features/offline/waiting-changes';
import { ActionSheet } from '@/features/work-items/action-sheet';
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

/**
 * One quiet line while there is no connection: how old is what I'm reading? In
 * the app's frame it also counts the changes that aren't sent yet.
 */
export function OfflineLine({
  queue = false,
  className,
}: {
  queue?: boolean;
  className?: string;
}) {
  const online = useOnline();
  const since = useShownSince();
  const { changes } = useOfflineQueue();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!online) rememberLostConnection();
  }, [online]);

  const count = queue ? changes.length : 0;
  const asks = queue ? changes.filter(needsAnswer).length : 0;
  const plural = (many: number) => `${many} change${many === 1 ? '' : 's'}`;
  const hidden = online && count === 0;
  const status = online
    ? null
    : `Offline.${since > 0 ? ` Last updated ${formatWhen(new Date(since).toISOString())}` : ''}`;
  const waiting =
    asks > 0
      ? `${plural(asks)} need${asks === 1 ? 's' : ''} your answer`
      : `${plural(count)} waiting to be sent`;

  return (
    <div role="status" className={cn(hidden && 'hidden', className)}>
      {hidden ? null : (
        <div
          className={cn(
            'flex min-h-10 items-center gap-2 rounded-lg bg-secondary ps-3.5 text-label',
            asks > 0 && 'bg-alert-soft text-alert-text',
          )}
        >
          {online ? (
            <Clock className="size-4 shrink-0" aria-hidden />
          ) : (
            <WifiOff className="size-4 shrink-0" aria-hidden />
          )}
          <p className="min-w-0 flex-1 py-2">
            {status}
            {count > 0 ? <span className={cn(status && 'block')}>{waiting}</span> : null}
          </p>
          {count > 0 ? (
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label={`Show ${waiting}`}
              className="min-h-control shrink-0 px-3.5 text-label text-action focus-visible:rounded-lg"
            >
              Show
            </button>
          ) : null}
        </div>
      )}
      {open && count > 0 ? (
        <ActionSheet
          title={asks > 0 ? 'Needs your answer' : 'Waiting to be sent'}
          subject={
            asks > 0
              ? 'These are not sent until you choose.'
              : 'They go out in order, when there is a connection and the app is open.'
          }
          onClose={() => setOpen(false)}
        >
          <WaitingChanges plain />
        </ActionSheet>
      ) : null}
    </div>
  );
}
