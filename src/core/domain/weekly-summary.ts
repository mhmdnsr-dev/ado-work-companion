import type { WorkItem } from '../types/work-items';
import { storyIdOf } from './new-task';
import { changesByDay, itemLine, roundHours, type StandupEntry } from './standup';
import { startOfDay } from './timesheet';
import { WEEKDAYS } from './work-days';
import { fieldNumber, fieldString } from './work-item-fields';
import { workItemStateCategory, type WorkItemStateLookup } from './work-item-hierarchy';
import { isTaggedBlocked } from './work-item-nudge';

const REMAINING_WORK = 'Microsoft.VSTS.Scheduling.RemainingWork';
/** Tasks offered under Next, so the text stays short. */
const NEXT = 5;

export interface WeekSummary {
  start: Date;
  /** All seven days, in order. */
  days: Array<{ day: Date; hours: number }>;
  hours: number;
  /** What I worked on, most hours first. */
  entries: StandupEntry[];
}

const addDays = (day: Date, days: number) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate() + days);

/**
 * The first day of a week, `weeksBack` weeks ago. A week starts after its
 * longest break, so Sunday to Thursday starts on Sunday.
 */
export function startOfWeek(
  now: Date,
  workingDays: readonly string[],
  weeksBack = 0,
): Date {
  const works = WEEKDAYS.map((day) => workingDays.includes(day));
  let first = 1;
  let longest = 0;
  works.forEach((working, day) => {
    if (!working) return;
    let rest = 0;
    while (rest < 6 && !works[(day - rest - 1 + 7) % 7]) rest += 1;
    if (rest > longest) [first, longest] = [day, rest];
  });
  const since = (now.getDay() - first + 7) % 7;
  return addDays(startOfDay(now), -since - 7 * weeksBack);
}

/** My week, from item history. Changes outside the seven days don't count. */
export function weekSummary(
  histories: ReadonlyArray<{ item: WorkItem; revisions: readonly WorkItem[] }>,
  userId: string,
  start: Date,
): WeekSummary {
  const days = Array.from({ length: 7 }, (_, index) => ({
    day: addDays(start, index),
    hours: 0,
  }));
  const entries: StandupEntry[] = [];
  for (const { item, revisions } of histories) {
    const changes = changesByDay(item, revisions, userId);
    const total: StandupEntry = {
      item,
      hours: 0,
      movedTo: null,
      commented: false,
      created: false,
    };
    for (const day of days) {
      const change = changes.get(day.day.getTime());
      if (!change) continue;
      day.hours = roundHours(day.hours + change.hours);
      total.hours = roundHours(total.hours + change.hours);
      total.movedTo = change.movedTo ?? total.movedTo;
      total.commented ||= change.commented;
      total.created ||= change.created;
    }
    if (total.hours > 0 || total.movedTo || total.commented || total.created)
      entries.push(total);
  }
  return {
    start,
    days,
    hours: roundHours(days.reduce((sum, { hours }) => sum + hours, 0)),
    entries: entries.sort((a, b) => b.hours - a.hours),
  };
}

/** The days worth showing: my working days, and any other day with hours. */
export function shownDays(week: WeekSummary, workingDays: readonly string[]) {
  return week.days.filter(
    ({ day, hours }) => hours > 0 || workingDays.includes(WEEKDAYS[day.getDay()]!),
  );
}

export interface StoryHours {
  /** Null for work without a User Story. */
  id: number | null;
  title: string;
  hours: number;
}

/** The week's hours by User Story, most first. */
export function hoursByStory(
  week: WeekSummary,
  stories: ReadonlyMap<number, WorkItem>,
): StoryHours[] {
  const totals = new Map<number | null, StoryHours>();
  for (const { item, hours } of week.entries) {
    if (hours === 0) continue;
    const id = storyIdOf(item);
    const story = id === null ? undefined : id === item.id ? item : stories.get(id);
    const total = totals.get(id) ?? {
      id,
      title:
        id === null
          ? 'No User Story'
          : (story && fieldString(story, 'System.Title').trim()) || `#${id}`,
      hours: 0,
    };
    total.hours = roundHours(total.hours + hours);
    totals.set(id, total);
  }
  return [...totals.values()].sort((a, b) => b.hours - a.hours);
}

/** Whether I left it finished that week, whatever happened to it since. */
function finishedState(entry: StandupEntry, lookup?: WorkItemStateLookup) {
  if (!entry.movedTo) return null;
  const then = {
    ...entry.item,
    fields: { ...entry.item.fields, 'System.State': entry.movedTo },
  };
  const category = workItemStateCategory(then, lookup);
  return category === 'completed' || category === 'resolved' ? category : null;
}

/** Plain text for a weekly report. Leaves out parts that have nothing to say. */
export function buildWeekText(params: {
  week: WeekSummary;
  stories: readonly StoryHours[];
  /** My open tasks, most important first. Only for the running week. */
  open: readonly WorkItem[] | null;
  stateLookup?: WorkItemStateLookup;
}): string {
  const { week, stories, open, stateLookup } = params;
  const date = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });
  const weekday = new Intl.DateTimeFormat('en', { weekday: 'short' });
  const left = (item: WorkItem) => {
    const hours = open ? fieldNumber(item, REMAINING_WORK) : null;
    return hours ? `${roundHours(hours)} h left` : '';
  };
  const line = (item: WorkItem, facts: string[]) => itemLine(item, facts.filter(Boolean));

  const finished: string[] = [];
  const working: string[] = [];
  for (const entry of week.entries) {
    const hours = entry.hours > 0 ? `${entry.hours} h` : '';
    const state = finishedState(entry, stateLookup);
    if (state)
      finished.push(
        // Resolved still waits for someone, so say which state it is.
        line(entry.item, [hours, state === 'resolved' ? entry.movedTo! : '']),
      );
    else
      working.push(
        line(entry.item, [
          hours,
          entry.created ? 'created' : '',
          entry.movedTo ? `moved to ${entry.movedTo}` : '',
          entry.commented && !hours ? 'commented' : '',
          left(entry.item),
        ]),
      );
  }
  const touched = new Set(week.entries.map(({ item }) => item.id));
  const next = (open ?? []).filter(
    (item) => !touched.has(item.id) && !isTaggedBlocked(item),
  );
  const perDay = week.days
    .filter(({ hours }) => hours > 0)
    .map(({ day, hours }) => `${weekday.format(day)} ${hours} h`);

  const section = (title: string, lines: string[]) =>
    lines.length > 0 ? [[title, ...lines].join('\n')] : [];
  return [
    [`Week of ${date.format(week.start)} (${week.hours} h)`, perDay.join(', ')]
      .filter(Boolean)
      .join('\n'),
    ...section('Finished', finished),
    ...section('Worked on', working),
    ...section(
      'Hours by User Story',
      stories.map(({ title, hours }) => `- ${title}: ${hours} h`),
    ),
    ...section(
      'Next',
      next.slice(0, NEXT).map((item) => line(item, [left(item)])),
    ),
    ...section(
      'Blocked',
      (open ?? []).filter(isTaggedBlocked).map((item) => line(item, [])),
    ),
  ].join('\n\n');
}
