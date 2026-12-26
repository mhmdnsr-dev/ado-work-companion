'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import {
  buildWorkItemsListWiql,
  fieldString,
  getWorkItemChildIds,
  sprintsToPlan,
  storyTypeNames,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { useTeamDays } from '@/features/settings/use-team-days';
import { fetchWorkItemsByIds } from '@/features/work-items/fetch-work-items';
import { useProjectOptions } from '@/features/work-items/use-project-options';

/** Enough for one team's two sprints; the list has a search box. */
const MAX_STORIES = 200;

/** My team's running and next sprint. */
export function usePlanSprints(project: string) {
  const { api, settings } = useConnection();
  const { team, weekLoading } = useTeamDays();
  const query = useQuery({
    // The same data as `useProjectOptions` keeps for a team.
    queryKey: adoQueryKeys.workItems.meta.iterations(
      settings.organization,
      project,
      team,
    ),
    enabled: Boolean(api && project && team),
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      return api.listTeamIterations({ project, team, signal });
    },
  });
  const sprints = useMemo(() => sprintsToPlan(query.data?.data ?? []), [query.data]);
  return { sprints, loading: weekLoading || Boolean(team && query.isPending) };
}

/** Open User Stories in these sprints, or the latest ones when there are no sprints. */
export function usePlanStories(
  project: string,
  sprintPaths: string[],
  sprintsLoading: boolean,
) {
  const { api, settings } = useConnection();
  const { workItemTypes } = useProjectOptions({
    organization: settings.organization,
    project,
    loadPeople: false,
  });
  const types = storyTypeNames(workItemTypes);
  return useQuery({
    queryKey: adoQueryKeys.workItems.list(settings.organization, project, {
      view: 'plan-stories',
      sprints: sprintPaths.join('|'),
    }),
    enabled: Boolean(api && types.length > 0 && !sprintsLoading),
    queryFn: async ({ signal }): Promise<WorkItem[]> => {
      if (!api) throw new Error('Connection is not ready.');
      const found = await Promise.all(
        (sprintPaths.length > 0 ? sprintPaths : [undefined]).map((iterationPath) =>
          api.queryByWiql({
            query: buildWorkItemsListWiql({
              project,
              workItemTypes: types,
              iterationPath,
            }),
            top: MAX_STORIES,
            project,
            signal,
          }),
        ),
      );
      const ids = found.flatMap(({ data }) =>
        (data.workItems ?? []).map((reference) => reference.id),
      );
      const items = await fetchWorkItemsByIds(api, project, ids, signal);
      return items.filter((item) =>
        types.includes(fieldString(item, 'System.WorkItemType')),
      );
    },
  });
}

/** Titles already under a story, read fresh so nothing is added twice. */
export function useStoryTaskTitles(project: string, storyId: number | null) {
  const { api, settings } = useConnection();
  return useQuery({
    queryKey: adoQueryKeys.workItems.list(settings.organization, project, {
      view: 'story-task-titles',
      story: String(storyId),
    }),
    enabled: Boolean(api && storyId),
    staleTime: 0,
    queryFn: async ({ signal }): Promise<string[]> => {
      if (!api || !storyId) throw new Error('Connection is not ready.');
      const [story] = await fetchWorkItemsByIds(api, project, [storyId], signal);
      if (!story) throw new Error('The User Story could not be read.');
      const children = await fetchWorkItemsByIds(
        api,
        project,
        getWorkItemChildIds(story),
        signal,
      );
      return children.map((child) => fieldString(child, 'System.Title'));
    },
  });
}
