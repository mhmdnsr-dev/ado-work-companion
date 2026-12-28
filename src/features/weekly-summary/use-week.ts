'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import {
  buildTimesheetWiql,
  changedSince,
  storyIdOf,
  weekSummary,
  type WeekSummary,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { fetchWorkItemsByIds } from '@/features/work-items/fetch-work-items';
import { revisionsSince } from '@/features/work-items/revisions-since';
import { useCurrentUser } from '@/hooks';
import { mapLimited } from '@/lib/map-limited';

/** Items read per week. Each one's history is a request of its own. */
const MAX_ITEMS = 200;
const AT_ONCE = 6;

export interface Week {
  summary: WeekSummary;
  stories: ReadonlyMap<number, WorkItem>;
  /** There were more changed items than were read. */
  partial: boolean;
}

/** What I did in the week that starts on `start`, from item history. */
export function useWeek(project: string, start: Date | null) {
  const { api, settings } = useConnection();
  const { currentUserId } = useCurrentUser();
  const client = useQueryClient();
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  const query = useQuery({
    queryKey: adoQueryKeys.workItems.list(settings.organization, project, {
      view: 'week',
      user: currentUserId ?? '',
      start: start?.toDateString() ?? '',
    }),
    enabled: Boolean(api && project && currentUserId && start),
    queryFn: async ({ signal }): Promise<Week> => {
      if (!api || !currentUserId || !start) throw new Error('Connection is not ready.');
      const scope = { api, organization: settings.organization, project };
      setProgress(null);
      const daysBack = Math.round((Date.now() - start.getTime()) / 86_400_000);
      const found = await api.queryByWiql({
        query: buildTimesheetWiql(project, daysBack),
        top: MAX_ITEMS,
        project,
        signal,
      });
      const ids = (found.data.workItems ?? []).map((reference) => reference.id);
      const items = (await fetchWorkItemsByIds(api, project, ids, signal)).filter(
        (item) => changedSince(item, start),
      );
      let done = 0;
      setProgress({ done, total: items.length });
      const histories = await mapLimited(items, AT_ONCE, async (item) => {
        const revisions = await revisionsSince(client, scope, item, start);
        done += 1;
        setProgress({ done, total: items.length });
        return { item, revisions };
      });
      const summary = weekSummary(histories, currentUserId, start);

      const known = new Map(items.map((item) => [item.id!, item]));
      const missing = summary.entries
        .map(({ item }) => storyIdOf(item))
        .filter((id): id is number => id !== null && !known.has(id));
      // Only names: without them the hours are still right.
      const parents = await fetchWorkItemsByIds(api, project, missing, signal).catch(
        () => [],
      );
      parents.forEach((story) => known.set(story.id!, story));
      return { summary, stories: known, partial: ids.length >= MAX_ITEMS };
    },
  });
  return { query, progress };
}
