'use client';

import { useQuery } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import { useConnection } from '@/components/providers';
import { useMyTeam } from '@/features/sprint/use-my-team';

/** What Azure DevOps says about my team's week. */
export function useTeamDays() {
  const { api, settings } = useConnection();
  const organization = settings.organization;
  const project = settings.project?.trim() ?? '';
  const ready = Boolean(api && project);
  const { team, none } = useMyTeam(organization, project, ready);

  const week = useQuery({
    queryKey: adoQueryKeys.dashboard.teamWeek(organization, project, team),
    enabled: Boolean(ready && team),
    staleTime: 10 * 60_000,
    retry: false,
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      const { data } = await api.getTeamSettings({ project, team, signal });
      return { workingDays: data.workingDays };
    },
  });

  const weekLoading = ready && !none && week.isPending;
  return {
    team,
    workingDays: week.data?.workingDays,
    weekLoading,
  };
}
