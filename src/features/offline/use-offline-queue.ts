'use client';

import { useMemo, useSyncExternalStore } from 'react';

import { useQueryClient } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import type { NewOfflineChange, OfflineChange } from '@core/domain';
import { AdoClientError, type JsonPatchOperation, type WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { useCurrentUser, useKeepOffline, useOnline } from '@/hooks';
import { getQueue, queueChange, subscribeToQueue } from '@/lib/offline-queue';

const NONE = { changes: [], sendingId: null };

/** It waits for the person, not for a connection. */
export const needsAnswer = ({ status }: OfflineChange) => status !== 'waiting';

/** The request got no answer, so nobody knows whether it arrived. */
export function gotNoAnswer(error: unknown): boolean {
  return (
    error instanceof AdoClientError &&
    (error.kind === 'network' || error.kind === 'timeout')
  );
}

/** A direct save that got no answer, to look for before it is sent again. */
export function saveAttempt(base: WorkItem, operations: JsonPatchOperation[]) {
  return {
    rev: base.rev ?? 0,
    expect: Object.fromEntries(
      operations.map(({ path, value }) => [
        path.replace('/fields/', ''),
        value as string | number,
      ]),
    ),
  };
}

/** My changes waiting to be sent, and how to add one. */
export function useOfflineQueue() {
  const { settings } = useConnection();
  const { organization } = settings;
  const { currentUserId } = useCurrentUser();
  const keep = useKeepOffline();
  const online = useOnline();
  const { changes: all, sendingId } = useSyncExternalStore(
    subscribeToQueue,
    getQueue,
    () => NONE,
  );
  const changes = useMemo(
    () =>
      all.filter(
        (change) =>
          change.organization === organization && change.userId === currentUserId,
      ),
    [all, organization, currentUserId],
  );
  // Only with a yes to keeping work text on this device.
  const canQueue = keep && currentUserId != null;

  return {
    changes,
    sendingId,
    canQueue,
    /** Offline, or behind an earlier change of the same item. */
    mustQueue: (itemId: number) =>
      canQueue && (!online || changes.some((change) => change.itemId === itemId)),
    /** Returns its id, or null when this browser can't store it. */
    add: async (change: NewOfflineChange): Promise<string | null> => {
      try {
        return await queueChange({ ...change, organization, userId: currentUserId! });
      } catch {
        return null;
      }
    },
  };
}

/** What to say on a task in a list, or null. Light: long lists ask for every row. */
export function useItemWaiting(
  itemId: number,
): 'Needs your answer' | 'Waiting to be sent' | null {
  const { organization } = useConnection().settings;
  const client = useQueryClient();
  const { changes } = useSyncExternalStore(subscribeToQueue, getQueue, () => NONE);
  const mine = changes.filter(
    (change) => change.itemId === itemId && change.organization === organization,
  );
  if (mine.length === 0) return null;
  const user = client.getQueryData<{ data: { id?: string } }>(
    adoQueryKeys.dashboard.currentUser(organization),
  )?.data.id;
  if (!mine.some((change) => change.userId === user)) return null;
  return mine.some(needsAnswer) ? 'Needs your answer' : 'Waiting to be sent';
}
