import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

import type { AzureDevOpsApi } from '@core/api';
import { adoQueryKeys as keys } from '@core/constants';
import type { WorkItem } from '@core/types';
import {
  applySaved,
  reloadAfter,
  rereadItem,
  type ItemChange,
} from '@/features/work-items/item-changes';

const ORG = 'org';
const item = (id: number, rev: number, state = 'New'): WorkItem => ({
  id,
  rev,
  fields: { 'System.State': state },
});
const list = (view: string) => keys.workItems.list(ORG, 'proj', { view });

/** Every list on screen at once, counting who loads again. */
function onScreen() {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  });
  const reloaded: string[] = [];
  const show = (name: string, queryKey: readonly unknown[], data: unknown) => {
    client.setQueryData(queryKey, data);
    new QueryObserver(client, {
      queryKey,
      queryFn: () => {
        reloaded.push(name);
        return data;
      },
    }).subscribe(() => undefined);
  };
  for (const view of ['my-work', 'timesheet', 'inbox', 'standup', 'stories'])
    show(view, list(view), [item(1, 2), item(2, 1)]);
  show('sprint', keys.dashboard.sprintItems(ORG, 'proj', 'team'), [item(1, 2)]);
  show('settings', keys.dashboard.currentSprint(ORG, 'proj', 'team'), {});
  show('states', keys.projectFacts.states(ORG, 'proj', 'Task'), []);
  show('task', keys.workItems.detail(ORG, 1), { data: item(1, 2) });
  show('story', keys.workItems.detail(ORG, 9), { data: item(9, 4) });
  show('comments', keys.workItems.comments(ORG, 1), []);
  return { client, reloaded };
}

describe('reloadAfter', () => {
  it.each<[ItemChange, string[]]>([
    ['state', ['my-work', 'sprint', 'story']],
    ['hours', ['timesheet']],
    ['comment', ['inbox']],
    ['details', ['my-work', 'sprint', 'story', 'timesheet']],
    ['links', []],
    ['new', ['my-work', 'sprint', 'story']],
    ['deleted', ['inbox', 'my-work', 'sprint', 'story', 'timesheet']],
  ])('%s reloads only what it can affect', async (change, expected) => {
    const { client, reloaded } = onScreen();
    await reloadAfter(client, [change], [1]);
    expect(reloaded.sort()).toEqual(expected);
  });

  it('lets the other lists catch up when they are opened next', async () => {
    const { client } = onScreen();
    await reloadAfter(client, ['hours'], [1]);
    expect(client.getQueryState(list('my-work'))!.isInvalidated).toBe(true);
    expect(client.getQueryState(list('timesheet'))!.isInvalidated).toBe(false);
  });
});

it('asks again for a list that was loading while I saved', async () => {
  const { client, reloaded } = onScreen();
  const old = client.refetchQueries({ queryKey: list('stories') });
  await reloadAfter(client, ['hours'], [1]);
  await old;
  expect(reloaded.filter((name) => name === 'stories')).toHaveLength(2);
});

describe('applySaved', () => {
  const save = (client: QueryClient, after: WorkItem) =>
    applySaved(client, ORG, 'hours', [{ before: item(1, 2), after }]);

  it('shows the answer everywhere at once', () => {
    const { client } = onScreen();
    save(client, item(1, 3, 'Active'));
    for (const key of [list('my-work'), keys.dashboard.sprintItems(ORG, 'proj', 'team')])
      expect(client.getQueryData<WorkItem[]>(key)![0]).toEqual(item(1, 3, 'Active'));
    expect(client.getQueryData(keys.workItems.detail(ORG, 1))).toEqual({
      data: item(1, 3, 'Active'),
    });
  });

  it('knows my own save is no news, and brings no comments', async () => {
    const { client, reloaded } = onScreen();
    client.setQueryData(keys.changes(ORG, 1, 1, 2), ['by Lina']);
    client.setQueryData(keys.commentsAt(ORG, 1, 2), ['Hello']);
    save(client, item(1, 3));
    expect(client.getQueryData(keys.changes(ORG, 1, 1, 3))).toEqual(['by Lina']);
    expect(client.getQueryData(keys.changes(ORG, 1, 2, 3))).toEqual([]);
    expect(client.getQueryData(keys.commentsAt(ORG, 1, 3))).toEqual(['Hello']);
    await vi.waitFor(() => expect(reloaded).toEqual(['timesheet']));
  });

  it('looks again when someone else changed it in between', async () => {
    const { client, reloaded } = onScreen();
    client.setQueryData(keys.commentsAt(ORG, 1, 2), ['Hello']);
    save(client, item(1, 4));
    expect(client.getQueryData(keys.changes(ORG, 1, 2, 4))).toBeUndefined();
    expect(client.getQueryData(keys.commentsAt(ORG, 1, 4))).toBeUndefined();
    await vi.waitFor(() => expect(reloaded.sort()).toEqual(['comments', 'timesheet']));
  });
});

describe('rereadItem', () => {
  const api = (data: WorkItem, comments: { id: number }[]) =>
    ({
      getWorkItem: vi.fn(async () => ({ data })),
      listWorkItemComments: vi.fn(async () => ({ data: comments })),
    }) as unknown as AzureDevOpsApi;

  it('reads the item and its comments once after a comment', async () => {
    const { client } = onScreen();
    const calls = api(item(1, 3), [{ id: 2 }, { id: 1 }]);
    const scope = { api: calls, organization: ORG, project: 'proj' };
    await rereadItem(client, scope, 1, 'comment', true);
    expect(calls.getWorkItem).toHaveBeenCalledTimes(1);
    expect(calls.listWorkItemComments).toHaveBeenCalledTimes(1);
    expect(client.getQueryData<WorkItem[]>(list('my-work'))![0]!.rev).toBe(3);
    expect(client.getQueryData(keys.workItems.comments(ORG, 1))).toEqual([
      { id: 1 },
      { id: 2 },
    ]);
    // The Inbox wants the newest first.
    expect(client.getQueryData(keys.commentsAt(ORG, 1, 3))).toEqual([
      { id: 2 },
      { id: 1 },
    ]);
    expect(client.getQueryData(keys.changes(ORG, 1, 2, 3))).toEqual([]);
  });

  it("doesn't take someone else's save for mine", async () => {
    const { client } = onScreen();
    const scope = { api: api(item(1, 3), []), organization: ORG, project: 'proj' };
    await rereadItem(client, scope, 1, 'details', false);
    expect(client.getQueryData(keys.changes(ORG, 1, 2, 3))).toBeUndefined();
  });
});
