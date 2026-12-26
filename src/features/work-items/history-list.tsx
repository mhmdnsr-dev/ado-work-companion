'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import { describeHistory } from '@core/domain';
import type { WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { ErrorState } from '@/components/shared/states';
import { Skeleton } from '@/components/ui/skeleton';
import { formatWhen } from '@/features/work-items/comment-thread';

const SHOWN = 10;

/** The latest changes, in words. */
export function HistoryList({ item, project }: { item: WorkItem; project: string }) {
  const { api, settings } = useConnection();
  const id = item.id ?? 0;
  const rev = item.rev ?? 0;
  const query = useQuery({
    queryKey: [...adoQueryKeys.workItems.revisions(settings.organization, id), rev],
    enabled: Boolean(api && id),
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      // ADO lists revisions oldest first, so skip to the newest. One extra
      // revision tells what the oldest one shown changed.
      const top = SHOWN + 1;
      return api.listWorkItemRevisions({
        id,
        project,
        top,
        skip: Math.max(0, rev - top),
        signal,
      });
    },
  });

  if (query.isLoading) return <Skeleton className="h-20 rounded-lg" />;
  if (query.isError)
    return (
      <ErrorState
        title="Could not load the history"
        error={query.error}
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    );
  return (
    <ol className="space-y-3">
      {describeHistory(query.data?.data ?? []).map((entry) => (
        <li key={entry.rev} className="text-[0.9375rem] leading-5.5">
          <p className="font-semibold break-words">{entry.changes.join(', ')}</p>
          <p className="text-[0.8125rem] text-muted-foreground">
            {[entry.who, formatWhen(entry.date)].filter(Boolean).join(', ')}
          </p>
        </li>
      ))}
    </ol>
  );
}
