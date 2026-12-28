'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import {
  buildTimesheetWiql,
  changedSince,
  lastActiveDay,
  startOfDay,
  type StandupDay,
} from '@core/domain';
import { useConnection } from '@/components/providers';
import { fetchWorkItemsByIds } from '@/features/work-items/fetch-work-items';
import { revisionsSince } from '@/features/work-items/revisions-since';
import { useCurrentUser } from '@/hooks';

/** Yesterday first. Only a quiet yesterday, such as a weekend, looks further. */
const LOOK_BACK_DAYS = [1, 3, 7];

/** What I did on my last active day, worked out from item history. */
export function useLastActiveDay(project: string) {
  const { api, settings } = useConnection();
  const { currentUserId } = useCurrentUser();
  const client = useQueryClient();
  const today = startOfDay(new Date());

  return useQuery({
    queryKey: adoQueryKeys.workItems.list(settings.organization, project, {
      view: 'standup',
      user: currentUserId ?? '',
      day: today.toDateString(),
    }),
    enabled: Boolean(api && project && currentUserId),
    queryFn: async ({ signal }): Promise<StandupDay | null> => {
      if (!api || !currentUserId) throw new Error('Connection is not ready.');
      const scope = { api, organization: settings.organization, project };
      for (const days of LOOK_BACK_DAYS) {
        const since = new Date(today);
        since.setDate(since.getDate() - days);
        const found = await api.queryByWiql({
          query: buildTimesheetWiql(project, days),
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
        const histories = await Promise.all(
          items
            .filter((item) => changedSince(item, since))
            .map(async (item) => ({
              item,
              revisions: await revisionsSince(client, scope, item, since),
            })),
        );
        const last = lastActiveDay(histories, currentUserId, today);
        // Older changes can come along with an item, but that day is incomplete.
        if (last && last.day >= since) return last;
      }
      return null;
    },
  });
}
