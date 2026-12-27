'use client';

import { useQuery } from '@tanstack/react-query';

import type { AzureDevOpsApi } from '@core/api/azure-devops-api';
import { adoQueryKeys } from '@core/constants';
import { buildWorkItemsListWiql, pickDefaultTeam } from '@core/domain';
import { useConnection } from '@/components/providers';
import { readLikelyTeam, writeLikelyTeam } from '@/features/sprint/sprint-scope-storage';
import { fetchWorkItemsByIds } from '@/features/work-items/fetch-work-items';

const MAX_TEAMS = 12;
const RECENT_ITEMS = 50;
const LOOK_AGAIN_MS = 24 * 60 * 60_000;

async function findLikelyTeam(api: AzureDevOpsApi, project: string): Promise<string> {
  const mine = (await api.listTeams({ project, mine: true })).data;
  if (mine.length <= 1) return mine[0]?.name ?? '';

  const [sprints, items] = await Promise.all([
    Promise.all(
      mine.slice(0, MAX_TEAMS).map(async ({ name }) => ({
        team: name,
        // A team without sprints answers 404.
        sprint: await api
          .listTeamIterations({ project, team: name, timeframe: 'current' })
          .then(({ data }) => data[0] ?? null)
          .catch(() => null),
      })),
    ),
    api
      .queryByWiql({
        query: buildWorkItemsListWiql({ project, assignedTo: '@Me', stateScope: 'all' }),
        top: RECENT_ITEMS,
        project,
      })
      .then(({ data }) =>
        fetchWorkItemsByIds(
          api,
          project,
          (data.workItems ?? []).map(({ id }) => id),
        ),
      )
      .catch(() => []),
  ]);
  return pickDefaultTeam(sprints, items);
}

/**
 * The team to open when the person hasn't chosen one. Empty when it can't tell.
 * Working it out takes three rounds of requests, so the answer is remembered.
 */
export function useDefaultTeam(organization: string, project: string, enabled: boolean) {
  const { api } = useConnection();
  return useQuery({
    queryKey: adoQueryKeys.dashboard.defaultTeam(organization, project),
    enabled: Boolean(enabled && api && project),
    // Changing teams under someone who is reading would be confusing.
    staleTime: Infinity,
    retry: false,
    queryFn: async () => {
      if (!api) throw new Error('Connection is not ready.');
      const find = async () => {
        const team = await findLikelyTeam(api, project);
        writeLikelyTeam({ organization, project, team, at: Date.now() });
        return team;
      };
      const remembered = readLikelyTeam(organization, project);
      if (!remembered) return find();
      // An old answer still opens at once; a new one is for the next visit.
      if (Date.now() - remembered.at > LOOK_AGAIN_MS) void find().catch(() => {});
      return remembered.team;
    },
  });
}
