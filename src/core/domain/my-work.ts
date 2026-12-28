import type { WorkItem } from '../types/work-items';
import {
  getWorkItemParentId,
  workItemStateCategory,
  type WorkItemStateLookup,
} from './work-item-hierarchy';
import { type IterationCandidate } from './iterations';
import { fieldNumber, remainingHours, fieldString } from './work-item-fields';

export interface MyWorkGroup {
  /** The direct parent, usually a User Story. Null when there is none to show. */
  story: WorkItem | null;
  items: WorkItem[];
}

/** A story's open tasks: started ones first, resolved ones last. */
export interface MyWorkFolder extends MyWorkGroup {
  /** The latest task in progress. Null when none has started. */
  current: WorkItem | null;
  /** Remaining hours across `items`, `current` included. */
  hours: number;
}

export interface MyWork {
  /**
   * The one task shown large: the one with a running timer, else the first in
   * `focus` that is in progress. It leads its folder, and its folder leads.
   */
  current: WorkItem | null;
  /** `focus` and `next` together, by story. Stories I'm working on come first. */
  folders: MyWorkFolder[];
  /** Started work from any sprint: one card each. */
  focus: WorkItem[];
  /** Not started, in a sprint that is running now or has only just ended. */
  next: MyWorkGroup[];
  /** IDs in `next` left over from the sprint that just ended. */
  leftover: ReadonlySet<number>;
  /** Not started, in any other sprint or none. */
  later: MyWorkFolder[];
  /** Remaining hours across `folders`. */
  hours: number;
}

/** A date-only ADO value ("2026-10-01T00:00:00Z") as a local calendar day. */
function dayNumber(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
}

/**
 * Every iteration running today. Projects often run one sprint per team at the
 * same time, so there can be several. The finish date counts as a full day.
 */
export function currentIterationPaths(
  iterations: ReadonlyArray<IterationCandidate>,
  now: Date = new Date(),
): Set<string> {
  const today = dayNumber(now);
  const paths = new Set<string>();
  for (const { name, path, attributes } of iterations) {
    if (!attributes) continue;
    let current = attributes.timeFrame === 'current';
    if (!attributes.timeFrame) {
      const start = Date.parse(attributes.startDate ?? '');
      const finish = Date.parse(attributes.finishDate ?? '');
      current =
        Number.isFinite(start) &&
        Number.isFinite(finish) &&
        Math.floor(start / 86_400_000) <= today &&
        today <= Math.floor(finish / 86_400_000);
    }
    if (current) paths.add(path || name);
  }
  return paths;
}

/** Long enough to cover a sprint, so older leftovers don't pile up. */
const RECENT_DAYS = 14;

/** Sprints that ended in the last two weeks, with the day each one ended. */
export function recentlyEndedIterations(
  iterations: ReadonlyArray<IterationCandidate>,
  now: Date = new Date(),
): Map<string, number> {
  const today = dayNumber(now);
  const ended = new Map<string, number>();
  for (const { name, path, attributes } of iterations) {
    const finish = Math.floor(Date.parse(attributes?.finishDate ?? '') / 86_400_000);
    // NaN fails both comparisons, so undated sprints stay out.
    if (finish < today && finish >= today - RECENT_DAYS) ended.set(path || name, finish);
  }
  return ended;
}

/** "Shop\\Team A\\Sprint 12" → "Sprint 12". */
export function iterationLabel(item: WorkItem): string {
  return fieldString(item, 'System.IterationPath').split('\\').pop() ?? '';
}

function byPriorityThenChange(a: WorkItem, b: WorkItem): number {
  const priority = (item: WorkItem) =>
    fieldNumber(item, 'Microsoft.VSTS.Common.Priority') ?? Number.MAX_SAFE_INTEGER;
  return priority(a) - priority(b) || byChange(a, b);
}

function byChange(a: WorkItem, b: WorkItem): number {
  return fieldString(b, 'System.ChangedDate').localeCompare(
    fieldString(a, 'System.ChangedDate'),
  );
}

function groupByStory(
  items: WorkItem[],
  parents: ReadonlyMap<number, WorkItem>,
): MyWorkGroup[] {
  const groups = new Map<number | null, MyWorkGroup>();
  for (const item of [...items].sort(byPriorityThenChange)) {
    const parentId = getWorkItemParentId(item);
    const story = (parentId != null && parents.get(parentId)) || null;
    const key = story?.id ?? null;
    const group = groups.get(key);
    if (group) group.items.push(item);
    else groups.set(key, { story, items: [item] });
  }
  // Items without a story go last: they have no heading to scan by.
  return [...groups.values()].sort(
    (a, b) => Number(a.story === null) - Number(b.story === null),
  );
}

const hoursOf = (items: readonly WorkItem[]) =>
  Math.round(items.reduce((sum, item) => sum + (remainingHours(item) ?? 0), 0) * 100) /
  100;

/** Tasks in progress lead, then what's next; resolved ones wait for someone else. */
function toFolders(
  started: WorkItem[],
  next: MyWorkGroup[],
  resolved: WorkItem[],
  parents: ReadonlyMap<number, WorkItem>,
): MyWorkFolder[] {
  const folders = new Map<number, MyWorkFolder>();
  const add = (story: WorkItem | null, item: WorkItem, current: boolean) => {
    const key = story?.id ?? 0;
    const folder = folders.get(key) ?? { story, items: [], current: null, hours: 0 };
    folder.items.push(item);
    if (current) folder.current ??= item;
    folders.set(key, folder);
  };
  const storyOf = (item: WorkItem) => parents.get(getWorkItemParentId(item) ?? 0) ?? null;
  for (const item of started) add(storyOf(item), item, true);
  for (const { story, items } of next) for (const item of items) add(story, item, false);
  for (const item of resolved) add(storyOf(item), item, false);
  return [...folders.values()].map((folder) => ({
    ...folder,
    hours: hoursOf(folder.items),
  }));
}

/** Moves a task to the top of its folder, and the folder to the top of the list. */
function leadWith(item: WorkItem, folders: MyWorkFolder[]): MyWorkFolder[] {
  const own = folders.find((folder) => folder.items.includes(item));
  if (!own) return folders;
  const items = [item, ...own.items.filter((other) => other !== item)];
  return [{ ...own, items }, ...folders.filter((folder) => folder !== own)];
}

/** Splits my open items into what I'm on, what's next, and everything else. */
export function buildMyWork(params: {
  items: WorkItem[];
  parents: ReadonlyMap<number, WorkItem>;
  currentIterations: ReadonlySet<string>;
  /** From `recentlyEndedIterations`. */
  endedIterations?: ReadonlyMap<string, number>;
  stateLookup?: WorkItemStateLookup;
  /** The task whose timer runs. */
  runningId?: number;
}): MyWork {
  const { items, parents, currentIterations, endedIterations, stateLookup } = params;
  // A story of mine that holds my tasks is their heading, not one more task.
  const headings = new Set(items.map(getWorkItemParentId));
  const inSprint = (item: WorkItem) =>
    currentIterations.has(fieldString(item, 'System.IterationPath'));

  const focus: WorkItem[] = [];
  const waiting: WorkItem[] = [];
  for (const item of items) {
    if (item.id != null && headings.has(item.id)) continue;
    const category = workItemStateCategory(item, stateLookup);
    if (category === 'inProgress' || category === 'resolved') focus.push(item);
    else if (category === 'proposed') waiting.push(item);
  }

  // Tasks nobody moved after a sprint ended are usually still what's next. Only
  // from the last sprint that has some of mine: teams end theirs on different days.
  const endedOn = (item: WorkItem) =>
    inSprint(item)
      ? undefined
      : endedIterations?.get(fieldString(item, 'System.IterationPath'));
  const lastEnd = Math.max(...waiting.map((item) => endedOn(item) ?? -Infinity));
  const isLeftover = (item: WorkItem) => endedOn(item) === lastEnd;
  // With no dated sprint to go by, everything is simply next.
  const isNext = (item: WorkItem) =>
    currentIterations.size === 0 || inSprint(item) || isLeftover(item);
  const next = waiting.filter(isNext);
  const later = waiting.filter((item) => !isNext(item));

  const resolved = (item: WorkItem) =>
    Number(workItemStateCategory(item, stateLookup) === 'resolved');
  focus.sort(
    (a, b) =>
      resolved(a) - resolved(b) ||
      Number(inSprint(b)) - Number(inSprint(a)) ||
      byChange(a, b),
  );

  const groups = groupByStory(next, parents);
  const current =
    [...focus, ...next].find((item) => item.id === params.runningId) ??
    focus.find((item) => !resolved(item)) ??
    null;
  const folders = toFolders(
    focus.filter((item) => !resolved(item)),
    groups,
    focus.filter(resolved),
    parents,
  );
  return {
    current,
    folders: current ? leadWith(current, folders) : folders,
    focus,
    next: groups,
    leftover: new Set(next.filter(isLeftover).map((item) => item.id!)),
    later: toFolders([], groupByStory(later, parents), [], parents),
    hours: hoursOf([...focus, ...next]),
  };
}
