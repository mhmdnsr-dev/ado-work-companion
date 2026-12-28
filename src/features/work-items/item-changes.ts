import type { Query, QueryClient } from '@tanstack/react-query';

import type { AzureDevOpsApi } from '@core/api';
import { adoQueryKeys } from '@core/constants';
import { placeItem } from '@core/domain';
import type { WorkItem, WorkItemComment } from '@core/types';
import { commentsQuery, workItemQuery } from '@/features/work-items/item-queries';

/**
 * What was done. "details" is any edit that isn't only a state or hours, and
 * "links" is for files and links, which no list shows.
 */
export type ItemChange =
  'state' | 'hours' | 'comment' | 'details' | 'links' | 'new' | 'deleted';

/**
 * The one place that says what a change reloads: the lists that can get other
 * items, or other hours, because of it. A list that only shows the changed item
 * isn't here, because the saved item is put into every loaded list anyway.
 * The names are the `view` of a `workItems.list` key, or a part of another key.
 */
const RELOADS: Record<ItemChange, readonly string[]> = {
  state: ['my-work', 'search', 'plan-stories', 'week', 'sprint-items', 'burndown', 'run'],
  hours: ['timesheet', 'week', 'burndown', 'run'],
  comment: ['inbox', 'week', 'run'],
  details: [
    'my-work',
    'search',
    'plan-stories',
    'story-task-titles',
    'timesheet',
    'week',
    'sprint-items',
    'burndown',
    'run',
  ],
  links: [],
  new: [
    'my-work',
    'search',
    'plan-stories',
    'story-task-titles',
    'sprint-items',
    'burndown',
    'run',
  ],
  deleted: [
    'my-work',
    'search',
    'saved',
    'linked',
    'inbox',
    'plan-stories',
    'story-task-titles',
    'timesheet',
    'week',
    'sprint-items',
    'burndown',
    'run',
  ],
};

/** Adding, moving or closing a task can change its User Story too. */
const CHANGES_OTHERS: ReadonlySet<ItemChange> = new Set([
  'state',
  'details',
  'new',
  'deleted',
]);

const OTHER_LISTS = new Set(['sprint-items', 'burndown', 'run', 'link-candidates']);

/** The name of a list in `RELOADS`, or null for everything that isn't one. */
function listName({ queryKey }: Query): string | null {
  const part = String(queryKey[2]);
  if (OTHER_LISTS.has(part)) return part;
  if (queryKey[1] !== 'work-items' || part !== 'list') return null;
  return (queryKey[5] as { view?: string } | undefined)?.view ?? null;
}

const isDetail = ({ queryKey }: Query) =>
  queryKey[1] === 'work-items' && queryKey[2] === 'detail';

/**
 * Reloads what is on screen and affected. Everything else catches up when it
 * is opened next, or on returning to the app.
 */
export async function reloadAfter(
  client: QueryClient,
  changes: readonly ItemChange[],
  ids: readonly number[],
): Promise<void> {
  const names = new Set(changes.flatMap((change) => RELOADS[change]));
  const others = changes.some((change) => CHANGES_OTHERS.has(change));
  void client.invalidateQueries({
    predicate: (query) => listName(query) !== null,
    refetchType: 'none',
  });
  await client.invalidateQueries({
    predicate: (query) => {
      if (isDetail(query)) return others && !ids.includes(Number(query.queryKey[4]));
      const name = listName(query);
      // What is on its way was asked for before the change.
      return name !== null && (names.has(name) || query.state.fetchStatus === 'fetching');
    },
  });
}

/**
 * Puts a newer copy of an item into everything loaded. `from` is the revision
 * my own change started from: when it is the one right before, nobody else
 * changed the item, so what was read about it is still right.
 */
function place(
  client: QueryClient,
  organization: string,
  item: WorkItem,
  from: number | undefined,
  sameComments: boolean,
) {
  const id = item.id!;
  const rev = item.rev ?? 0;
  if (from !== undefined && from === rev - 1) {
    const { changes, commentsAt } = adoQueryKeys;
    const before = client.getQueriesData({
      queryKey: changes(organization, id, from, from).slice(0, 4),
    });
    for (const [key, data] of before)
      if (key[5] === from && data !== undefined)
        client.setQueryData(changes(organization, id, Number(key[4]), rev), data);
    client.setQueryData(changes(organization, id, from, rev), []);
    const comments = client.getQueryData(commentsAt(organization, id, from));
    if (sameComments && comments)
      client.setQueryData(commentsAt(organization, id, rev), comments);
  } else if (sameComments && from !== rev) {
    const queryKey = adoQueryKeys.workItems.comments(organization, id);
    client.removeQueries({ queryKey, exact: true, type: 'inactive' });
    void client.invalidateQueries({ queryKey, exact: true });
  }

  const holders = client.getQueryCache().findAll({
    predicate: (query) =>
      query.queryKey[3] === organization && (isDetail(query) || listName(query) !== null),
  });
  for (const { queryKey, state } of holders) {
    const next = placeItem(state.data, item);
    // Keeps its age: only this item in it is new.
    if (next !== state.data)
      client.setQueryData(queryKey, next, { updatedAt: state.dataUpdatedAt });
  }
}

export interface SavedItem {
  /** The version the save started from. */
  before: WorkItem;
  /** What Azure DevOps answered. */
  after: WorkItem;
}

/** After a save: shows its answer everywhere, then reloads what it affects. */
export function applySaved(
  client: QueryClient,
  organization: string,
  change: ItemChange,
  saved: readonly SavedItem[],
): void {
  if (saved.length === 0) return;
  for (const { before, after } of saved)
    place(client, organization, after, before.rev, true);
  void reloadAfter(
    client,
    [change],
    saved.map(({ after }) => after.id!),
  );
}

interface Scope {
  api: AzureDevOpsApi | null;
  organization: string;
  project: string;
}

/**
 * After a change whose answer isn't the item, such as a comment or a file, and
 * when someone else saved first: reads the item again and shows it everywhere.
 */
export async function rereadItem(
  client: QueryClient,
  scope: Scope,
  id: number,
  change: ItemChange,
  /** Nobody else's change is known to be in it. */
  mine: boolean,
): Promise<void> {
  const item = workItemQuery(scope, id);
  const from = mine ? client.getQueryData(item.queryKey)?.data.rev : undefined;
  try {
    // One already on its way can be from before the change.
    await client.cancelQueries({ queryKey: item.queryKey, exact: true });
    const { data } = await client.fetchQuery({ ...item, staleTime: 0 });
    place(client, scope.organization, data, from, change !== 'comment');
    if (change === 'comment') {
      // After the item, so no comment in this revision is missing.
      const comments = commentsQuery(scope, id);
      await client.cancelQueries({ queryKey: comments.queryKey, exact: true });
      const thread = await client.fetchQuery({ ...comments, staleTime: 0 });
      client.setQueryData<WorkItemComment[]>(
        adoQueryKeys.commentsAt(scope.organization, id, data.rev ?? 0),
        [...thread].reverse().slice(0, 20),
      );
    }
  } catch {
    // The change itself went through. What is on screen says so when it reloads.
    void client.invalidateQueries({ queryKey: item.queryKey, exact: true });
  }
  if (change !== 'links') void reloadAfter(client, [change], [id]);
}
