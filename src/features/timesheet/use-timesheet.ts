'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import {
  buildTimesheetWiql,
  changedSince,
  hoursLoggedSince,
  startOfDay,
  type TimesheetEntry,
} from '@core/domain';
import { useConnection } from '@/components/providers';
import { fetchWorkItemsByIds } from '@/features/work-items/fetch-work-items';
import { revisionsSince } from '@/features/work-items/revisions-since';
import { useCurrentUser } from '@/hooks';

/** What I logged today, worked out from item history, so nothing extra is stored. */
export function useTimesheet(project: string) {
  const { api, settings } = useConnection();
  const { currentUserId } = useCurrentUser();
  const client = useQueryClient();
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
      const scope = { api, organization: settings.organization, project };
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
              await revisionsSince(client, scope, item, since),
              currentUserId,
              since,
            ),
          })),
      );
      return entries.filter((entry) => entry.hours > 0).sort((a, b) => b.hours - a.hours);
    },
  });
}
