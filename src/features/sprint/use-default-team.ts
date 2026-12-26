'use client';

import { useQuery } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import { buildWorkItemsListWiql, pickDefaultTeam } from '@core/domain';
import { useConnection } from '@/components/providers';
import { fetchWorkItemsByIds } from '@/features/work-items/fetch-work-items';

const MAX_TEAMS = 12;
const RECENT_ITEMS = 50;

/** The team to open when the person hasn't chosen one. Empty when it can't tell. */
export function useDefaultTeam(organization: string, project: string, enabled: boolean) {
  const { api } = useConnection();
  return useQuery({
    queryKey: adoQueryKeys.dashboard.defaultTeam(organization, project),
    enabled: Boolean(enabled && api && project),
    // Changing teams under someone who is reading would be confusing.
    staleTime: Infinity,
    retry: false,
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      const mine = (await api.listTeams({ project, mine: true, signal })).data;
      if (mine.length <= 1) return mine[0]?.name ?? '';

      const [sprints, items] = await Promise.all([
        Promise.all(
          mine.slice(0, MAX_TEAMS).map(async ({ name }) => ({
            team: name,
            // A team without sprints answers 404.
            sprint: await api
              .listTeamIterations({ project, team: name, timeframe: 'current', signal })
              .then(({ data }) => data[0] ?? null)
              .catch(() => null),
          })),
        ),
        api
          .queryByWiql({
            query: buildWorkItemsListWiql({
              project,
              assignedTo: '@Me',
              stateScope: 'all',
            }),
            top: RECENT_ITEMS,
            project,
            signal,
          })
          .then(({ data }) =>
            fetchWorkItemsByIds(
              api,
              project,
              (data.workItems ?? []).map(({ id }) => id),
              signal,
            ),
          )
          .catch(() => []),
      ]);
      return pickDefaultTeam(sprints, items);
    },
  });
}
