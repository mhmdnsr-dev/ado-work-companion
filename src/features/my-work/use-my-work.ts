'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import { buildWorkItemsListWiql, getWorkItemParentId } from '@core/domain';
import type { WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { fetchWorkItemsByIds } from '@/features/work-items/fetch-work-items';

const MAX_ITEMS = 200;

interface MyWorkData {
  items: WorkItem[];
  parents: Map<number, WorkItem>;
}

/** My open items and their User Stories. */
export function useMyWork(organization: string, project: string) {
  const { api } = useConnection();
  const client = useQueryClient();
  const queryKey = adoQueryKeys.workItems.list(organization, project, {
    view: 'my-work',
  });
  return useQuery({
    queryKey,
    enabled: Boolean(api),
    // The app is often reopened from the background, so catch up then.
    refetchOnWindowFocus: true,
    queryFn: async ({ signal }): Promise<MyWorkData> => {
      if (!api) throw new Error('Connection is not ready.');
      const found = await api.queryByWiql({
        query: buildWorkItemsListWiql({ project, assignedTo: '@Me', stateScope: 'open' }),
        top: MAX_ITEMS,
        project,
        signal,
      });
      const ids = (found.data.workItems ?? []).map((reference) => reference.id);
      // Stories shown last time come along, so a reload rarely asks a second time.
      const known = (client.getQueryData<MyWorkData>(queryKey)?.items ?? [])
        .map(getWorkItemParentId)
        .filter((id): id is number => id != null);
      const loaded = await fetchWorkItemsByIds(api, project, [...ids, ...known], signal);
      const mine = new Set(ids);
      const items = loaded.filter((item) => mine.has(item.id ?? 0));
      const parents = new Map<number, WorkItem>();
      for (const item of loaded) if (item.id != null) parents.set(item.id, item);
      const missing = items
        .map(getWorkItemParentId)
        .filter((id): id is number => id != null && !parents.has(id));
      for (const parent of await fetchWorkItemsByIds(api, project, missing, signal)) {
        if (parent.id != null) parents.set(parent.id, parent);
      }
      return { items, parents };
    },
  });
}
