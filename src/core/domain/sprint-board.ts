import type { WorkItem } from '../types/work-items';

import {
  SPRINT_PROGRESS_ORDER,
  isCountedSprintWork,
  summarizeSprintWork,
  type SprintProgressCategory,
} from './sprint-dashboard';
import {
  getWorkItemParentId,
  workItemStateCategory,
  type WorkItemStateLookup,
} from './work-item-hierarchy';

export type BoardCells = Record<SprintProgressCategory, WorkItem[]>;

/** One User Story and the work under it, by column. */
export interface BoardStory {
  /** Null for work without a parent. */
  id: number | null;
  /** Null when there's no parent, or it couldn't be loaded. */
  story: WorkItem | null;
  cells: BoardCells;
  /** Hours over this story's cards on the board. */
  completedHours: number;
  remainingHours: number;
}

export interface SprintBoard {
  /** In sprint order; work without a parent comes last. */
  stories: BoardStory[];
  /** Columns to show. Resolved only when something in the sprint uses it. */
  columns: SprintProgressCategory[];
  counts: Record<SprintProgressCategory, number>;
}

function emptyCells(): BoardCells {
  return { proposed: [], inProgress: [], resolved: [], completed: [] };
}

/**
 * The sprint as a board. Cards are the same counted work as the sprint's
 * numbers: items without children that aren't removed.
 */
export function buildSprintBoard({
  items,
  scoped,
  parents,
  stateLookup,
}: {
  /** Everything in the sprint, in backlog order. */
  items: WorkItem[];
  /** The part to show, such as one person's items. */
  scoped: WorkItem[];
  /** Parents that aren't in the sprint themselves. */
  parents: WorkItem[];
  stateLookup?: WorkItemStateLookup;
}): SprintBoard {
  const known = new Map<number, WorkItem>();
  for (const item of [...items, ...parents])
    if (item.id != null) known.set(item.id, item);
  const order = new Map([...known.keys()].map((id, index) => [id, index]));

  const groups = new Map<number | null, BoardStory>();
  const counts = { proposed: 0, inProgress: 0, resolved: 0, completed: 0 };
  for (const item of scoped) {
    if (!isCountedSprintWork(item, stateLookup)) continue;
    const category = workItemStateCategory(item, stateLookup) as SprintProgressCategory;
    const id = getWorkItemParentId(item);
    let group = groups.get(id);
    if (!group) {
      const story = id == null ? null : (known.get(id) ?? null);
      group = { id, story, cells: emptyCells(), completedHours: 0, remainingHours: 0 };
      groups.set(id, group);
    }
    group.cells[category].push(item);
    counts[category] += 1;
  }

  const stories = [...groups.values()];
  for (const group of stories) {
    const hours = summarizeSprintWork(Object.values(group.cells).flat(), stateLookup);
    group.completedHours = hours.completedHours;
    group.remainingHours = hours.remainingHours;
  }
  const position = ({ id }: BoardStory) =>
    id == null ? Infinity : (order.get(id) ?? Number.MAX_SAFE_INTEGER);
  stories.sort((a, b) => (position(a) === position(b) ? 0 : position(a) - position(b)));

  const usesResolved = items.some(
    (item) =>
      isCountedSprintWork(item, stateLookup) &&
      workItemStateCategory(item, stateLookup) === 'resolved',
  );
  return {
    stories,
    columns: SPRINT_PROGRESS_ORDER.filter(
      (category) => category !== 'resolved' || usesResolved,
    ),
    counts,
  };
}

/** What I'm on first, finished work last: the order of a story's rows on phones. */
const ROW_ORDER = ['inProgress', 'proposed', 'resolved', 'completed'] as const;

/** A story's cards as one list, each with the column it is in. */
export function boardRows(
  cells: BoardCells,
): { item: WorkItem; category: SprintProgressCategory }[] {
  return ROW_ORDER.flatMap((category) =>
    cells[category].map((item) => ({ item, category })),
  );
}

/**
 * The first `max` cards of the given columns, story by story. Stories with
 * nothing in those columns are left out.
 */
export function limitBoardStories(
  stories: BoardStory[],
  columns: readonly SprintProgressCategory[],
  max: number,
): BoardStory[] {
  const shown: BoardStory[] = [];
  let left = max;
  for (const story of stories) {
    if (left <= 0) break;
    const cells = emptyCells();
    let taken = 0;
    for (const column of columns) {
      cells[column] = story.cells[column].slice(0, left);
      left -= cells[column].length;
      taken += cells[column].length;
    }
    if (taken > 0) shown.push({ ...story, cells });
  }
  return shown;
}
