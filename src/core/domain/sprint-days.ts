import type { DateRange } from '../types/metadata';
import { WEEKDAYS, type DayRange } from './work-days';

const DAY = 86_400_000;
const dayNumber = (date?: string | null) => Math.floor(Date.parse(date ?? '') / DAY);
const dayText = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);

export interface SprintDay {
  /** "2026-12-18". */
  date: string;
  /** 0 is Sunday, as in `WEEKDAYS`. */
  weekday: number;
  past: boolean;
  today: boolean;
  /** One of my working days. A day off on any other changes nothing. */
  working: boolean;
  /** Who says it's off: Azure DevOps, or me on this device. */
  off: 'azure' | 'me' | null;
}

/** Every day of a sprint, both ends counted. Empty when it has no dates. */
export function sprintDays(params: {
  now: Date;
  startDate?: string | null;
  finishDate?: string | null;
  workingDays: readonly string[];
  /** From the Capacity tab: mine and the team's. */
  azure: readonly DateRange[];
  /** Added on this device. */
  mine: readonly DayRange[];
}): SprintDay[] {
  const { now, workingDays, azure, mine } = params;
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY;
  const finish = dayNumber(params.finishDate);
  const within = (ranges: readonly DateRange[], day: number) =>
    ranges.some(({ start, end }) => day >= dayNumber(start) && day <= dayNumber(end));

  const days: SprintDay[] = [];
  // A missing date is NaN, which ends the loop at once.
  for (let day = dayNumber(params.startDate); day <= finish; day += 1) {
    const weekday = new Date(day * DAY).getUTCDay();
    days.push({
      date: dayText(day),
      weekday,
      past: day < today,
      today: day === today,
      working: workingDays.includes(WEEKDAYS[weekday]!),
      off: within(azure, day) ? 'azure' : within(mine, day) ? 'me' : null,
    });
  }
  return days;
}

/** Marks one day as off, or takes it out again, also from the middle of a longer leave. */
export function toggleDayOff(ranges: readonly DayRange[], date: string): DayRange[] {
  const covers = ({ start, end }: DayRange) => date >= start && date <= end;
  if (!ranges.some(covers)) return [...ranges, { start: date, end: date }];
  const day = dayNumber(date);
  return ranges.flatMap((range) =>
    covers(range)
      ? [
          { start: range.start, end: dayText(day - 1) },
          { start: dayText(day + 1), end: range.end },
        ].filter(({ start, end }) => start <= end)
      : [range],
  );
}
