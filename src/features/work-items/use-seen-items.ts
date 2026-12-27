'use client';

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';

import type { AzureDevOpsApi } from '@core/api';
import { adoQueryKeys, STORAGE_KEYS } from '@core/constants';
import {
  changesByOthers,
  isAssignedTo,
  markItemsSeen,
  parseSeenItems,
  savedItemsScope,
  seenRev,
  startSeenItems,
  unseenItems,
  unseenPage,
  writeSeenItems,
  type HistoryEntry,
  type SeenItems,
  type UnseenItem,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { useCurrentUser } from '@/hooks';
import { mapLimited } from '@/lib/map-limited';

const CHANGED = 'ado:seen-items';
const AT_ONCE = 4;
const NONE: ReadonlyMap<number, HistoryEntry[]> = new Map();

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.SEEN_ITEMS);
  } catch {
    return null;
  }
}

/** Which revision of each item I last looked at, in this project. */
function useSeenItems() {
  const { organization, project } = useConnection().settings;
  const scope = savedItemsScope(organization, project?.trim() ?? '');
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const seen = useMemo(() => parseSeenItems(raw, scope), [raw, scope]);

  /** Starts from what is stored now, which another tab may have changed. */
  const change = useCallback(
    (next: (seen: SeenItems | null) => SeenItems | null) => {
      const stored = readRaw();
      const before = parseSeenItems(stored, scope);
      const after = next(before);
      if (!after || after === before) return;
      try {
        window.localStorage.setItem(
          STORAGE_KEYS.SEEN_ITEMS,
          writeSeenItems(stored, scope, after),
        );
      } catch {
        return; // Without storage there are no marks, and nothing else breaks.
      }
      window.dispatchEvent(new Event(CHANGED));
    },
    [scope],
  );
  const markSeen = useCallback(
    (items: readonly Pick<WorkItem, 'id' | 'rev'>[]) =>
      change((now) => (now ? markItemsSeen(now, items) : null)),
    [change],
  );
  return { seen, change, markSeen };
}

/** What others did in revisions that never change again, so it's read once. */
function changesQuery(params: {
  api: AzureDevOpsApi | null;
  organization: string;
  project: string;
  userId: string | null;
  started: string;
  item: UnseenItem;
}) {
  const { api, organization, project, userId, started, item } = params;
  return queryOptions({
    queryKey: adoQueryKeys.changes(organization, item.id, item.from, item.rev),
    enabled: Boolean(api && userId && started),
    staleTime: Infinity,
    queryFn: async ({ signal }) => {
      if (!api || !userId) throw new Error('Connection is not ready.');
      const { data } = await api.listWorkItemRevisions({
        id: item.id,
        project,
        ...unseenPage(item),
        signal,
      });
      return changesByOthers({ revisions: data, from: item.from, userId, started });
    },
  });
}

/** My tasks that others changed since I last opened them, and what they did. */
export function useChangedItems(items: readonly WorkItem[] | undefined, project: string) {
  const { api, settings } = useConnection();
  const { organization } = settings;
  const { currentUserId } = useCurrentUser();
  const client = useQueryClient();
  const { seen, change, markSeen } = useSeenItems();
  const unseen = useMemo(
    () => (seen && items ? unseenItems(seen, items) : []),
    [seen, items],
  );

  useEffect(() => {
    if (items && !seen) change((now) => now ?? startSeenItems(items, new Date()));
  }, [items, seen, change]);

  const query = useQuery({
    queryKey: adoQueryKeys.changedItems(
      organization,
      unseen.map(({ id, from, rev }) => `${id}:${from}:${rev}`).join(),
    ),
    enabled: Boolean(api && currentUserId && unseen.length > 0),
    // Opening one task shouldn't blink the marks on the others.
    placeholderData: (before) => before,
    queryFn: () =>
      mapLimited(unseen, AT_ONCE, async (item) => ({
        ...item,
        changes: await client.fetchQuery(
          changesQuery({
            api,
            organization,
            project,
            userId: currentUserId,
            started: seen?.started ?? '',
            item,
          }),
        ),
      })),
  });
  const read = query.data;

  // Only my own changes: nothing to look at, and no need to ask again.
  useEffect(() => {
    const mine = read?.filter(({ changes }) => changes.length === 0) ?? [];
    if (mine.length > 0) markSeen(mine);
  }, [read, markSeen]);

  const changed = useMemo(() => {
    if (!read) return NONE;
    const current = new Map(unseen.map((item) => [item.id, item]));
    return new Map(
      read
        .filter(({ id, from, changes }) => {
          const now = current.get(id);
          return changes.length > 0 && now?.from === from;
        })
        .map(({ id, changes }) => [id, changes]),
    );
  }, [read, unseen]);

  return {
    changed,
    /** Returns how to undo it. */
    markAllSeen: useCallback(() => {
      markSeen(items ?? []);
      return () => change(() => seen);
    }, [items, seen, change, markSeen]),
  };
}

/** What others changed since I last opened this item. Opening it counts as looking. */
export function useSinceLastLook(item: WorkItem, project: string): HistoryEntry[] {
  const { api, settings } = useConnection();
  const { currentUserId } = useCurrentUser();
  const { seen, markSeen } = useSeenItems();
  // As it was when the item opened, so the answer stays while it's open.
  const [before] = useState(seen);
  const id = item.id ?? 0;
  const rev = item.rev ?? 0;
  useEffect(() => markSeen([{ id, rev }]), [id, rev, markSeen]);

  const from = before ? seenRev(before, id) : 0;
  // An item I never saw is only news when it was given to me.
  const known = from > 0 || (currentUserId !== null && isAssignedTo(item, currentUserId));
  const query = useQuery({
    ...changesQuery({
      api,
      organization: settings.organization,
      project,
      userId: currentUserId,
      started: before?.started ?? '',
      item: { id, from, rev },
    }),
    enabled: Boolean(api && currentUserId && before && known && rev > from),
    placeholderData: (previous) => previous,
  });
  return rev > from ? (query.data ?? []) : [];
}
