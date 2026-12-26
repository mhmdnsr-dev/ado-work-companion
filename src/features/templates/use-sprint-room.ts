'use client';

import {
  fieldNumber,
  fieldString,
  listDaysOff,
  sprintTimeLeft,
  workingDaysFor,
} from '@core/domain';
import type { TeamSettingsIteration } from '@core/types';
import { useConnection } from '@/components/providers';
import { useMyWork } from '@/features/my-work/use-my-work';
import { useTeamDays } from '@/features/settings/use-team-days';
import { useDaysOff } from '@/features/sprint/use-days-off';
import { useHoursPerDay, useTimesheet } from '@/features/timesheet';
import { useWorkDayChoices } from '@/hooks';

export interface SprintRoom {
  /** Its last day has passed. */
  ended: boolean;
  /** My working hours left in the sprint. */
  hours: number;
  /** Hours left on what I already have in it. */
  planned: number;
}

/** My time in a sprint and how much of it is planned. Null until all of it is known. */
export function useSprintRoom(
  project: string,
  sprint: TeamSettingsIteration | null,
): SprintRoom | null {
  const { settings } = useConnection();
  const [choices] = useWorkDayChoices();
  const { hours: hoursPerDay, loading } = useHoursPerDay();
  const { team, workingDays, weekLoading } = useTeamDays();
  const daysOff = useDaysOff({ project, team, sprintId: sprint?.id });
  const timesheet = useTimesheet(project);
  const work = useMyWork(settings.organization, project);

  if (!sprint || loading || weekLoading || !daysOff.data || !timesheet.data || !work.data)
    return null;

  const now = new Date();
  const [year, month, day] = (sprint.attributes?.startDate ?? '')
    .slice(0, 10)
    .split('-')
    .map(Number);
  // Counting starts with the sprint when it hasn't begun.
  const start = year && month && day ? new Date(year, month - 1, day) : now;
  const upcoming = start > now;
  const { hours, ended } = sprintTimeLeft({
    now: upcoming ? start : now,
    finishDate: sprint.attributes?.finishDate,
    workingDays: workingDaysFor(workingDays, choices),
    daysOff: listDaysOff({ ...daysOff.data, choices }).filter(({ working }) => !working),
    hoursPerDay,
    loggedToday: upcoming
      ? 0
      : timesheet.data.reduce((sum, entry) => sum + entry.hours, 0),
  });
  const planned = work.data.items
    .filter((item) => fieldString(item, 'System.IterationPath') === sprint.path)
    .reduce(
      (sum, item) =>
        sum + (fieldNumber(item, 'Microsoft.VSTS.Scheduling.RemainingWork') ?? 0),
      0,
    );
  return { ended, hours, planned };
}
