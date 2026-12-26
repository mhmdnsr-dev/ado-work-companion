'use client';

import { useQuery } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import { useConnection } from '@/components/providers';
import { useCurrentUser } from '@/hooks';

/** Days off in a sprint's Capacity tab: mine, and the whole team's. */
export function useDaysOff({
  project,
  team,
  sprintId,
  enabled = true,
}: {
  project: string;
  team: string;
  sprintId: string | undefined;
  enabled?: boolean;
}) {
  const { api, settings } = useConnection();
  const { currentUserId } = useCurrentUser();
  return useQuery({
    queryKey: adoQueryKeys.dashboard.daysOff(
      settings.organization,
      project,
      team,
      sprintId ?? '',
      currentUserId ?? '',
    ),
    enabled: Boolean(enabled && api && team && sprintId && currentUserId),
    queryFn: async ({ signal }) => {
      if (!api || !sprintId) throw new Error('Connection is not ready.');
      const target = { project, team, iterationId: sprintId, signal };
      const [members, teamDays] = await Promise.all([
        api.listIterationCapacities(target),
        api.listTeamDaysOff(target),
      ]);
      const mine = members.data.find(
        ({ teamMember }) => teamMember?.id === currentUserId,
      );
      return { mine: mine?.daysOff ?? [], team: teamDays.data };
    },
  });
}
