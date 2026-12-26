import type { DateRange } from '../types/metadata';

const DAY = 86_400_000;
const WEEKDAYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];
const DEFAULT_WORKING_DAYS = WEEKDAYS.slice(1, 6);

/** A date-only ADO value ("2026-10-01T00:00:00Z") as a day number. */
const adoDay = (iso?: string | null) => Math.floor(Date.parse(iso ?? '') / DAY);
/** Today where this person is, as a day number. */
const localDay = (now: Date) =>
  Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY;
const round = (hours: number) => Math.round(hours * 100) / 100;

/** Which day of the sprint it is, both ends counted. Null outside it, or undated. */
export function sprintDay(params: {
  now: Date;
  startDate?: string | null;
  finishDate?: string | null;
}): { day: number; total: number } | null {
  const start = adoDay(params.startDate);
  const total = adoDay(params.finishDate) - start + 1;
  const day = localDay(params.now) - start + 1;
  return day >= 1 && day <= total ? { day, total } : null;
}

export interface SprintTimeLeft {
  /** The last day of the sprint has passed. */
  ended: boolean;
  /** Whether today is a working day for me. */
  worksToday: boolean;
  /** Working days after today, through the last day of the sprint. */
  daysAfterToday: number;
  /** Working days lost to days off, today included. */
  daysOff: number;
  /** Hours still free today, after what is logged already. */
  hoursToday: number;
  /** All the hours I have left. */
  hours: number;
}

/** My time until the sprint ends: working days, less days off, at my daily hours. */
export function sprintTimeLeft(params: {
  now: Date;
  finishDate?: string | null;
  /** The team's setting, such as "monday". Monday to Friday when it's missing. */
  workingDays?: readonly string[];
  daysOff: readonly DateRange[];
  hoursPerDay: number;
  loggedToday: number;
}): SprintTimeLeft {
  const { now, daysOff, hoursPerDay, loggedToday } = params;
  const today = localDay(now);
  const finish = adoDay(params.finishDate);
  const workingDays = params.workingDays?.length
    ? params.workingDays.map((day) => day.toLowerCase())
    : DEFAULT_WORKING_DAYS;
  const isOff = (day: number) =>
    daysOff.some(({ start, end }) => day >= adoDay(start) && day <= adoDay(end));

  let worksToday = false;
  let daysAfterToday = 0;
  let lost = 0;
  // A missing finish date is NaN, which ends the loop at once.
  for (let day = today; day <= finish; day += 1) {
    if (!workingDays.includes(WEEKDAYS[new Date(day * DAY).getUTCDay()]!)) continue;
    if (isOff(day)) lost += 1;
    else if (day === today) worksToday = true;
    else daysAfterToday += 1;
  }
  const hoursToday = worksToday ? round(Math.max(0, hoursPerDay - loggedToday)) : 0;
  return {
    ended: finish < today,
    worksToday,
    daysAfterToday,
    daysOff: lost,
    hoursToday,
    hours: round(daysAfterToday * hoursPerDay + hoursToday),
  };
}
