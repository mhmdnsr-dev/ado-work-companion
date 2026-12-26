'use client';

import {
  listDaysOff,
  sprintTimeLeft,
  workingDaysFor,
  type HoursSource,
  type SprintTimeLeft,
} from '@core/domain';
import { useDaysOff } from '@/features/sprint/use-days-off';
import type { SprintData } from '@/features/sprint/use-sprint-data';
import type { SprintScope } from '@/features/sprint/use-sprint-scope';
import { useHoursPerDay, useTimesheet } from '@/features/timesheet';
import { useWorkDayChoices } from '@/hooks';

export interface SprintCapacity {
  /** Null while loading. */
  time: SprintTimeLeft | null;
  hoursPerDay: number;
  hoursSource: HoursSource;
  /** Set by me in Settings, instead of the team's. */
  ownWorkingDays: boolean;
  /** Days off or today's hours could not be read, so the time may be too high. */
  incomplete: boolean;
}

/** My working time left in the sprint. */
export function useSprintCapacity(data: SprintData, scope: SprintScope): SprintCapacity {
  const [choices] = useWorkDayChoices();
  const {
    hours: hoursPerDay,
    source: hoursSource,
    loading: hoursLoading,
  } = useHoursPerDay();
  const { project, team, isMe } = scope;
  const sprint = data.currentSprint;
  const timesheet = useTimesheet(isMe ? project : '');

  const daysOffQuery = useDaysOff({ project, team, sprintId: sprint?.id, enabled: isMe });
  const daysOff = listDaysOff({
    mine: daysOffQuery.data?.mine ?? [],
    team: daysOffQuery.data?.team ?? [],
    choices,
  });

  const loading = hoursLoading || daysOffQuery.isPending || timesheet.isPending;
  return {
    time:
      !isMe || loading
        ? null
        : sprintTimeLeft({
            now: new Date(),
            finishDate: sprint?.attributes?.finishDate,
            workingDays: workingDaysFor(
              data.sprintQuery.data?.teamSettings.workingDays,
              choices,
            ),
            daysOff: daysOff.filter(({ working }) => !working),
            hoursPerDay,
            loggedToday: (timesheet.data ?? []).reduce(
              (sum, { hours }) => sum + hours,
              0,
            ),
          }),
    hoursPerDay,
    hoursSource,
    ownWorkingDays: choices.workingDays !== null,
    incomplete: daysOffQuery.isError || timesheet.isError,
  };
}
