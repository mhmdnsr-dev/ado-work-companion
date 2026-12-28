'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { adoQueryKeys, STORAGE_KEYS } from '@core/constants';
import {
  buildWorkItemsListWiql,
  fieldNumber,
  followedEntry,
  isNewEntry,
  markSeen,
  mentionEntry,
  parseInboxSeen,
  type InboxEntry,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { fetchWorkItemsByIds } from '@/features/work-items/fetch-work-items';
import { useCurrentUser, useSettled } from '@/hooks';

export type InboxKind = 'mentioned' | 'following';

/** Reading comments takes one request per item, so older items show without. */
const MAX_WITH_COMMENTS = 25;
const MAX_ITEMS = 50;

export function useInbox(kind: InboxKind, enabled = true) {
  const { api, settings } = useConnection();
  const { currentUserId } = useCurrentUser();
  const client = useQueryClient();
  const project = settings.project?.trim() ?? '';

  return useQuery({
    queryKey: adoQueryKeys.workItems.list(settings.organization, project, {
      view: 'inbox',
      kind,
      user: currentUserId ?? '',
    }),
    enabled: Boolean(enabled && api && project && currentUserId),
    staleTime: 2 * 60_000,
    refetchOnWindowFocus: true,
    queryFn: async ({ signal }): Promise<InboxEntry[]> => {
      if (!api || !currentUserId) throw new Error('Connection is not ready.');
      const found = await api.queryByWiql({
        query: buildWorkItemsListWiql({ project, scope: kind, stateScope: 'all' }),
        top: MAX_ITEMS,
        project,
        signal,
      });
      const items = await fetchWorkItemsByIds(
        api,
        project,
        (found.data.workItems ?? []).map((reference) => reference.id),
        signal,
      );
      // A new comment makes a new revision, so an unchanged item isn't read again.
      const commentsOf = (item: WorkItem) =>
        client.fetchQuery({
          queryKey: adoQueryKeys.commentsAt(
            settings.organization,
            item.id!,
            item.rev ?? 0,
          ),
          staleTime: 10 * 60_000,
          queryFn: () =>
            api
              .listWorkItemComments({ id: item.id!, project, top: 20 })
              .then((result) => result.data),
        });
      const read = new Set(
        items
          .slice(0, MAX_WITH_COMMENTS)
          .filter((item) => fieldNumber(item, 'System.CommentCount') !== 0),
      );
      // All at once: this is what the Inbox waits for.
      const entries = await Promise.all(
        items.map(async (item) => {
          const comments = read.has(item) ? await commentsOf(item) : [];
          return kind === 'mentioned'
            ? mentionEntry(item, comments, currentUserId)
            : followedEntry(item, comments, currentUserId);
        }),
      );
      return entries.sort((a, b) => b.date.localeCompare(a.date));
    },
  });
}

const CHANGED = 'ado:inbox-seen';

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
    return window.localStorage.getItem(STORAGE_KEYS.INBOX_SEEN);
  } catch {
    return null;
  }
}

/** Which entries are new on this device, and a way to mark them read. */
export function useInboxSeen(): {
  isNew: (entry: InboxEntry) => boolean;
  markRead: (entries: InboxEntry[]) => void;
} {
  const { settings } = useConnection();
  const { organization } = settings;
  const project = settings.project?.trim() ?? '';
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const seen = useMemo(
    () => parseInboxSeen(raw, organization, project, new Date()),
    [raw, organization, project],
  );
  return {
    isNew: (entry) => isNewEntry(entry, seen),
    markRead: (entries) => {
      try {
        window.localStorage.setItem(
          STORAGE_KEYS.INBOX_SEEN,
          JSON.stringify(markSeen(seen, entries)),
        );
      } catch {
        // Storage can be blocked; the markers just come back next time.
      }
      window.dispatchEvent(new Event(CHANGED));
    },
  };
}

/** How many mentions are new, for the Inbox tab. The open screen loads first. */
export function useNewMentions(): number {
  const inbox = useInbox('mentioned', useSettled());
  const { isNew } = useInboxSeen();
  return inbox.data?.filter(isNew).length ?? 0;
}
