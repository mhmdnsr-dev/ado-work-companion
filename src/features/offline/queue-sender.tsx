'use client';

import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { adoQueryKeys } from '@core/constants';
import { useConnection } from '@/components/providers';
import { needsAnswer, useOfflineQueue } from '@/features/offline/use-offline-queue';
import { reloadAfter } from '@/features/work-items/item-changes';
import { useCurrentUser, useOnline } from '@/hooks';
import { sendNow } from '@/lib/offline-queue';

/** Sends what waits while the app is open: on start, and when the connection returns. */
export function QueueSender() {
  const { api, settings } = useConnection();
  const { organization } = settings;
  const { currentUserId } = useCurrentUser();
  const online = useOnline();
  const client = useQueryClient();
  const { changes } = useOfflineQueue();
  const [round, setRound] = useState(0);
  // A new or answered change starts a run; one that is sent doesn't matter.
  const waiting = changes
    .filter((change) => !needsAnswer(change))
    .map(({ id }) => id)
    .join();

  useEffect(() => {
    if (!api || !online || !currentUserId || !waiting) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    void sendNow(api, organization, currentUserId).then(
      ({ sent, retryMs }) => {
        if (sent.length > 0) {
          toast.success(
            sent.length === 1
              ? 'Your change was sent'
              : `${sent.length} changes were sent`,
            { id: 'offline-sent' },
          );
          // Sent from a queue, so nothing on this device has the new versions.
          for (const { itemId } of sent)
            for (const queryKey of [
              adoQueryKeys.workItems.detail(organization, itemId),
              adoQueryKeys.workItems.comments(organization, itemId),
            ])
              void client.invalidateQueries({ queryKey, exact: true });
          void reloadAfter(
            client,
            ['state', ...sent.map(({ kind }) => kind)],
            sent.map(({ itemId }) => itemId),
          );
        }
        if (retryMs != null && !stopped)
          timer = setTimeout(() => setRound((value) => value + 1), retryMs);
      },
      () => undefined,
    );
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [api, online, organization, currentUserId, waiting, round, client]);

  return null;
}
