'use client';

import { useQuery } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import { useConnection } from '@/components/providers';
import { useDaysOff } from '@/features/sprint/use-days-off';
import { useMyTeam } from '@/features/sprint/use-my-team';

/** What Azure DevOps says about my team's week and the running sprint's days off. */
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
      const [sprints, teamSettings] = await Promise.all([
        api.listTeamIterations({ project, team, timeframe: 'current', signal }),
        api.getTeamSettings({ project, team, signal }),
      ]);
      return {
        sprint: sprints.data[0] ?? null,
        workingDays: teamSettings.data.workingDays,
      };
    },
  });
  const sprint = week.data?.sprint ?? null;
  const daysOff = useDaysOff({ project, team, sprintId: sprint?.id });

  const weekLoading = ready && !none && week.isPending;
  return {
    team,
    sprintName: sprint?.name ?? '',
    workingDays: week.data?.workingDays,
    mine: daysOff.data?.mine ?? [],
    teamDaysOff: daysOff.data?.team ?? [],
    weekLoading,
    daysOffLoading: weekLoading || (sprint !== null && daysOff.isPending),
    failed: week.isError || daysOff.isError,
  };
}
