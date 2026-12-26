import type { DateRange } from '../types/metadata';

/** ADO's names, in its order. */
export const WEEKDAYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
] as const;
export const DEFAULT_WORKING_DAYS: readonly string[] = WEEKDAYS.slice(1, 6);

/** Whole days, as "2026-12-18", both ends counted. */
export interface DayRange {
  start: string;
  end: string;
}

/** What this person changed on this device. ADO's own values are never touched. */
export interface WorkDayChoices {
  /** Null to follow the team. */
  workingDays: string[] | null;
  /** Days off ADO doesn't have. */
  added: DayRange[];
  /** Days off in ADO that this person works anyway, as `dayRangeKey`. */
  worked: string[];
}

export const NO_WORK_DAY_CHOICES: WorkDayChoices = {
  workingDays: null,
  added: [],
  worked: [],
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const isDay = (value: unknown): value is string =>
  typeof value === 'string' && DATE.test(value) && !Number.isNaN(Date.parse(value));

export const dayRangeKey = ({ start, end }: DayRange) => `${start}/${end}`;

/** In week order. Null when no known day is left, so there's always one to count. */
function knownDays(days: unknown): string[] | null {
  if (!Array.isArray(days)) return null;
  const lower = days.map((day) => String(day).toLowerCase());
  const known = WEEKDAYS.filter((day) => lower.includes(day));
  return known.length > 0 ? known : null;
}

export function parseWorkDayChoices(raw: string | null): WorkDayChoices {
  try {
    const stored = JSON.parse(raw ?? 'null') as Partial<WorkDayChoices> | null;
    if (!stored || typeof stored !== 'object') return NO_WORK_DAY_CHOICES;
    return {
      workingDays: knownDays(stored.workingDays),
      added: (Array.isArray(stored.added) ? stored.added : []).filter(
        (range) => isDay(range?.start) && isDay(range?.end) && range.start <= range.end,
      ),
      worked: (Array.isArray(stored.worked) ? stored.worked : []).filter(
        (key) => typeof key === 'string',
      ),
    };
  } catch {
    return NO_WORK_DAY_CHOICES;
  }
}

/** The days that count for me: mine, else the team's, else Monday to Friday. */
export function workingDaysFor(
  team: readonly string[] | undefined,
  choices: WorkDayChoices,
): readonly string[] {
  return choices.workingDays ?? knownDays(team) ?? DEFAULT_WORKING_DAYS;
}

export interface DayOff extends DayRange {
  key: string;
  /** In ADO for me or for the whole team, or added on this device. */
  source: 'mine' | 'team' | 'device';
  /** In ADO, but I work then. */
  working: boolean;
}

/** Days off from ADO and from this device, by date. The same dates show once. */
export function listDaysOff(params: {
  mine: readonly DateRange[];
  team: readonly DateRange[];
  choices: WorkDayChoices;
  /** "2026-12-18". Leaves out what ended before it. */
  from?: string;
}): DayOff[] {
  const { choices, from = '' } = params;
  const days = new Map<string, DayOff>();
  const add = (range: DateRange, source: DayOff['source']) => {
    const start = range.start?.slice(0, 10);
    const end = range.end?.slice(0, 10);
    if (!isDay(start) || !isDay(end) || end < from) return;
    const key = dayRangeKey({ start, end });
    if (days.has(key)) return;
    const working = source !== 'device' && choices.worked.includes(key);
    days.set(key, { key, start, end, source, working });
  };
  params.mine.forEach((range) => add(range, 'mine'));
  params.team.forEach((range) => add(range, 'team'));
  choices.added.forEach((range) => add(range, 'device'));
  return [...days.values()].sort((a, b) => a.key.localeCompare(b.key));
}
