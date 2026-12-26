'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import { collectWorkItemIdsFromQueryResult, fieldString } from '@core/domain';
import type { WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';

export const RUN_TOP = 100;

function sortByChangedDate(items: WorkItem[]): WorkItem[] {
  return [...items].sort((a, b) => {
    const aDate = fieldString(a, 'System.ChangedDate');
    const bDate = fieldString(b, 'System.ChangedDate');
    return bDate.localeCompare(aDate);
  });
}

/** One saved query: its definition and its results. */
export function useQueryRun(
  organization: string,
  project: string,
  selectedId: string | null,
) {
  const { api } = useConnection();
  const [runToken, setRunToken] = useState(0);

  const detailQuery = useQuery({
    queryKey: adoQueryKeys.queries.detail(organization, project, selectedId ?? ''),
    enabled: Boolean(api && project && selectedId),
    queryFn: async ({ signal }) => {
      if (!api || !selectedId) throw new Error('Connection is not ready.');
      return api.getQuery({
        idOrPath: selectedId,
        expand: 'Wiql',
        project,
        signal,
      });
    },
  });

  const selectedQuery = detailQuery.data?.data;
  const canRun = Boolean(selectedQuery && !selectedQuery.isFolder && selectedQuery.id);

  const runQuery = useQuery({
    queryKey: [
      ...adoQueryKeys.queries.run(organization, project, selectedId ?? ''),
      runToken,
    ],
    // Opening a query runs it: results are why people open one.
    enabled: Boolean(api && project && selectedId && canRun),
    queryFn: async ({ signal }) => {
      if (!api || !selectedId) throw new Error('Connection is not ready.');

      const queried = await api.queryById({
        id: selectedId,
        top: RUN_TOP,
        project,
        signal,
      });

      const ids = collectWorkItemIdsFromQueryResult(queried.data);
      if (ids.length === 0) {
        return {
          items: [] as WorkItem[],
          asOf: queried.data.asOf,
          queryType: queried.data.queryType,
          truncated: false,
        };
      }

      const batches: WorkItem[] = [];
      for (let i = 0; i < ids.length; i += 200) {
        const slice = ids.slice(i, i + 200);
        const batch = await api.getWorkItems({ ids: slice, project, signal });
        batches.push(...batch.data);
      }

      return {
        items: sortByChangedDate(batches),
        asOf: queried.data.asOf,
        queryType: queried.data.queryType,
        truncated: ids.length >= RUN_TOP,
      };
    },
  });

  return {
    detailQuery,
    runQuery,
    canRun,
    rerun: () => setRunToken((token) => token + 1),
  };
}
