'use client';

import { useQueryClient } from '@tanstack/react-query';

import { useConnection } from '@/components/providers';
import {
  applySaved,
  reloadAfter,
  rereadItem,
  type ItemChange,
  type SavedItem,
} from '@/features/work-items/item-changes';

/** What to call after changing an item, so every screen shows it. */
export function useItemChanges(project: string) {
  const { api, settings } = useConnection();
  const client = useQueryClient();
  const { organization } = settings;
  return {
    /** For a save that answers with the item. Nothing to wait for. */
    saved: (change: ItemChange, items: readonly SavedItem[]) =>
      applySaved(client, organization, change, items),
    /** For a change that doesn't, such as a comment. */
    reread: (id: number, change: ItemChange) =>
      rereadItem(client, { api, organization, project }, id, change, true),
    /** When someone else saved first. */
    conflict: (id: number) =>
      rereadItem(client, { api, organization, project }, id, 'details', false),
    /** For new and deleted items. */
    listed: (change: 'new' | 'deleted', ids: readonly number[] = []) =>
      void reloadAfter(client, [change], ids),
  };
}
