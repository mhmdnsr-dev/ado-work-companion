import type { WorkItem } from '../types/work-items';
import type { IterationCandidate } from './iterations';
import { fieldNumber, fieldString } from './work-item-fields';

export interface TemplateTask {
  title: string;
  /** Null when not estimated. */
  hours: number | null;
}

/** Tasks I create again and again, kept on this device. */
export interface TaskTemplate {
  id: string;
  name: string;
  tasks: TemplateTask[];
}

/** Each task is its own save in Azure DevOps, so a template stays reasonable. */
export const MAX_TEMPLATE_TASKS = 50;
/** Azure DevOps refuses longer titles. */
const MAX_TITLE = 255;
const MAX_HOURS = 999;

const round = (hours: number) => Math.round(hours * 100) / 100;

/** Anything unreadable is left out, so one bad entry doesn't lose the others. */
export function parseTaskTemplates(raw: string | null): TaskTemplate[] {
  let saved: unknown;
  try {
    saved = JSON.parse(raw ?? '[]');
  } catch {
    return [];
  }
  if (!Array.isArray(saved)) return [];
  return saved.flatMap((entry: unknown): TaskTemplate[] => {
    if (typeof entry !== 'object' || entry === null) return [];
    const { id, name, tasks } = entry as Record<string, unknown>;
    if (typeof id !== 'string' || typeof name !== 'string' || !Array.isArray(tasks))
      return [];
    return [
      {
        id,
        name,
        tasks: tasks.flatMap((task: unknown): TemplateTask[] => {
          if (typeof task !== 'object' || task === null) return [];
          const { title, hours } = task as Record<string, unknown>;
          if (typeof title !== 'string' || !title.trim()) return [];
          return [
            { title, hours: typeof hours === 'number' && hours > 0 ? hours : null },
          ];
        }),
      },
    ];
  });
}

/** "- " or "1. " in front, from a list pasted from somewhere else. */
const BULLET = /^(?:[-*•]|\d+[.)])\s+/;
/** Hours at the end: "2h", "1.5 h", "(2 hours)". */
const HOURS = /^(.*\S)\s+\(?(\d+(?:[.,]\d+)?)\s*(?:h|hrs?|hours?)\)?$/i;

/** One task per line, with its hours at the end: "Write the tests 2h". */
export function parseTaskLines(text: string): TemplateTask[] {
  return text.split(/\r?\n/).flatMap((line): TemplateTask[] => {
    const plain = line.trim().replace(BULLET, '');
    if (!plain) return [];
    const match = HOURS.exec(plain);
    const hours = match ? round(Number(match[2]!.replace(',', '.'))) : 0;
    if (!match || hours > MAX_HOURS)
      return [{ title: plain.slice(0, MAX_TITLE), hours: null }];
    // "Write the tests - 2h" leaves the dash behind.
    const title = match[1]!.replace(/\s+[-–|:]$/, '');
    return [{ title: title.slice(0, MAX_TITLE), hours: hours > 0 ? hours : null }];
  });
}

/** The same text back, to edit it, or to send it to someone. */
export function formatTaskLines(tasks: readonly TemplateTask[]): string {
  return tasks
    .map(({ title, hours }) => (hours === null ? title : `${title} ${hours}h`))
    .join('\n');
}

export function taskHours(tasks: readonly TemplateTask[]): number {
  return round(tasks.reduce((sum, { hours }) => sum + (hours ?? 0), 0));
}

/** Whether two titles are the same to a reader. */
export function sameTitle(one: string, other: string): boolean {
  const plain = (title: string) => title.trim().replace(/\s+/g, ' ').toLowerCase();
  return plain(one) === plain(other);
}

/** Tasks I already did, oldest first, each title once, with what they took. */
export function tasksFromItems(items: readonly WorkItem[]): TemplateTask[] {
  const tasks: TemplateTask[] = [];
  for (const item of [...items].sort((a, b) => (a.id ?? 0) - (b.id ?? 0))) {
    const title = fieldString(item, 'System.Title').trim();
    if (!title || tasks.some((task) => sameTitle(task.title, title))) continue;
    const hours = (field: string) =>
      fieldNumber(item, `Microsoft.VSTS.Scheduling.${field}`) ?? 0;
    const planned =
      hours('OriginalEstimate') || hours('CompletedWork') + hours('RemainingWork');
    tasks.push({ title, hours: planned > 0 ? round(planned) : null });
  }
  return tasks;
}

/**
 * The running sprint and the one after it, whichever exist. Between sprints,
 * Azure DevOps still calls the last one current, and so does this.
 */
export function sprintsToPlan<T extends IterationCandidate>(
  iterations: readonly T[],
  now: Date = new Date(),
): T[] {
  const start = (sprint: T) => Date.parse(sprint.attributes?.startDate ?? '');
  // The finish date is the last day, as midnight at its start.
  const end = (sprint: T) =>
    Date.parse(sprint.attributes?.finishDate ?? '') + 24 * 3_600_000;
  const current = iterations.filter(
    (sprint) => start(sprint) <= now.getTime() && now.getTime() < end(sprint),
  );
  const last = iterations.filter((sprint) => sprint.attributes?.timeFrame === 'current');
  const later = iterations
    .filter((sprint) => start(sprint) > now.getTime())
    .sort((a, b) => start(a) - start(b));
  return [...(current.length > 0 ? current : last).slice(-1), ...later.slice(0, 1)];
}
