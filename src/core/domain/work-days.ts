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

/** What this person changed on this device. ADO's own values are never touched. */
export interface WorkDayChoices {
  /** Null to follow the team. */
  workingDays: string[] | null;
}

export const NO_WORK_DAY_CHOICES: WorkDayChoices = {
  workingDays: null,
};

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
    return { workingDays: knownDays(stored.workingDays) };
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
