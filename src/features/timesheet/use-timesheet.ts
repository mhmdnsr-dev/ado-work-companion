'use client';

import { useQuery } from '@tanstack/react-query';

import type { AzureDevOpsApi } from '@core/api/azure-devops-api';
import { adoQueryKeys } from '@core/constants';
import {
  buildTimesheetWiql,
  changedSince,
  hoursLoggedSince,
  startOfDay,
  type TimesheetEntry,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { fetchWorkItemsByIds } from '@/features/work-items/fetch-work-items';
import { useCurrentUser } from '@/hooks';

const PAGE = 20;

/**
 * An item's revisions since `since`, plus the one before for comparison. ADO
 * lists them oldest first, so this reads backwards from the end.
 */
async function revisionsSince(
  api: AzureDevOpsApi,
  item: WorkItem,
  project: string,
  since: Date,
  signal: AbortSignal,
): Promise<WorkItem[]> {
  let end = item.rev ?? 0;
  let revisions: WorkItem[] = [];
  while (end > 0) {
    const skip = Math.max(0, end - PAGE);
    const page = await api.listWorkItemRevisions({
      id: item.id!,
      project,
      top: end - skip,
      skip,
      signal,
    });
    revisions = [...page.data, ...revisions];
    if (page.data.length === 0 || !changedSince(page.data[0]!, since)) break;
    end = skip;
  }
  return revisions;
}

/** What I logged today, worked out from item history, so nothing extra is stored. */
export function useTimesheet(project: string) {
  const { api, settings } = useConnection();
  const { currentUserId } = useCurrentUser();
  const since = startOfDay(new Date());

  return useQuery({
    queryKey: adoQueryKeys.workItems.list(settings.organization, project, {
      view: 'timesheet',
      user: currentUserId ?? '',
      // A new day starts a new sheet, even if the app stayed open.
      day: since.toDateString(),
    }),
    enabled: Boolean(api && project && currentUserId),
    refetchOnWindowFocus: true,
    queryFn: async ({ signal }): Promise<TimesheetEntry[]> => {
      if (!api || !currentUserId) throw new Error('Connection is not ready.');
      const found = await api.queryByWiql({
        query: buildTimesheetWiql(project),
        top: 200,
        project,
        signal,
      });
      const items = await fetchWorkItemsByIds(
        api,
        project,
        (found.data.workItems ?? []).map((reference) => reference.id),
        signal,
      );
      const entries = await Promise.all(
        items
          .filter((item) => changedSince(item, since))
          .map(async (item) => ({
            item,
            hours: hoursLoggedSince(
              await revisionsSince(api, item, project, since, signal),
              currentUserId,
              since,
            ),
          })),
      );
      return entries.filter((entry) => entry.hours > 0).sort((a, b) => b.hours - a.hours);
    },
  });
}
