'use client';

import { useQuery } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import { sprintTimeLeft, type HoursSource, type SprintTimeLeft } from '@core/domain';
import { useConnection } from '@/components/providers';
import type { SprintData } from '@/features/sprint/use-sprint-data';
import type { SprintScope } from '@/features/sprint/use-sprint-scope';
import { useHoursPerDay, useTimesheet } from '@/features/timesheet';
import { useCurrentUser } from '@/hooks';

export interface SprintCapacity {
  /** Null while loading. */
  time: SprintTimeLeft | null;
  hoursPerDay: number;
  hoursSource: HoursSource;
  /** Days off or today's hours could not be read, so the time may be too high. */
  incomplete: boolean;
}

/** My working time left in the sprint. */
export function useSprintCapacity(data: SprintData, scope: SprintScope): SprintCapacity {
  const { api } = useConnection();
  const { currentUserId } = useCurrentUser();
  const {
    hours: hoursPerDay,
    source: hoursSource,
    loading: hoursLoading,
  } = useHoursPerDay();
  const { organization, project, team, isMe } = scope;
  const sprint = data.currentSprint;
  const timesheet = useTimesheet(isMe ? project : '');

  const daysOffQuery = useQuery({
    queryKey: adoQueryKeys.dashboard.daysOff(
      organization,
      project,
      team,
      sprint?.id ?? '',
      currentUserId ?? '',
    ),
    enabled: Boolean(api && isMe && sprint?.id && currentUserId),
    queryFn: async ({ signal }) => {
      if (!api || !sprint) throw new Error('Connection is not ready.');
      const target = { project, team, iterationId: sprint.id, signal };
      const [members, teamDays] = await Promise.all([
        api.listIterationCapacities(target),
        api.listTeamDaysOff(target),
      ]);
      const mine = members.data.find(
        ({ teamMember }) => teamMember?.id === currentUserId,
      );
      return [...(mine?.daysOff ?? []), ...teamDays.data];
    },
  });

  const loading = hoursLoading || daysOffQuery.isPending || timesheet.isPending;
  return {
    time:
      !isMe || loading
        ? null
        : sprintTimeLeft({
            now: new Date(),
            finishDate: sprint?.attributes?.finishDate,
            workingDays: data.sprintQuery.data?.teamSettings.workingDays,
            daysOff: daysOffQuery.data ?? [],
            hoursPerDay,
            loggedToday: (timesheet.data ?? []).reduce(
              (sum, { hours }) => sum + hours,
              0,
            ),
          }),
    hoursPerDay,
    hoursSource,
    incomplete: daysOffQuery.isError || timesheet.isError,
  };
}
