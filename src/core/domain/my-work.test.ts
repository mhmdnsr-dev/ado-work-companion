import { describe, expect, it } from 'vitest';

import type { WorkItem } from '../types/work-items';
import {
  buildMyWork,
  currentIterationPaths,
  iterationLabel,
  recentlyEndedIterations,
} from './my-work';
import { buildWorkItemStateLookup } from './work-item-hierarchy';

const NOW = 'Shop\\Sprint 5';

function task(
  id: number,
  state: string,
  extra: { sprint?: string; parent?: number; hours?: number; changed?: string } = {},
): WorkItem {
  return {
    id,
    fields: {
      'System.WorkItemType': 'Task',
      'System.State': state,
      'System.IterationPath': extra.sprint ?? NOW,
      'System.ChangedDate': extra.changed ?? '2026-01-01T00:00:00Z',
      'Microsoft.VSTS.Scheduling.RemainingWork': extra.hours,
    },
    relations: extra.parent
      ? [
          {
            rel: 'System.LinkTypes.Hierarchy-Reverse',
            url: `https://dev.azure.com/o/_apis/wit/workItems/${extra.parent}`,
          },
        ]
      : [],
  };
}

const story = (id: number): WorkItem => ({
  id,
  fields: { 'System.WorkItemType': 'User Story', 'System.State': 'Active' },
});

function build(
  items: WorkItem[],
  currentIterations = new Set([NOW]),
  endedIterations = new Map<string, number>(),
  runningId?: number,
) {
  return buildMyWork({
    items,
    parents: new Map([10, 20].map((id) => [id, story(id)])),
    currentIterations,
    endedIterations,
    runningId,
    stateLookup: buildWorkItemStateLookup([
      {
        name: 'Task',
        states: [
          { name: 'Ready for UAT', category: 'Resolved' },
          { name: 'Signed off', category: 'Completed' },
        ],
      },
    ]),
  });
}

describe('buildMyWork', () => {
  it('leads with started work, from any sprint', () => {
    const { focus, next } = build([
      task(1, 'Ready for UAT'),
      task(2, 'Active', { sprint: 'Shop\\Sprint 4', changed: '2026-02-01' }),
      task(3, 'Active'),
      task(4, 'New'),
    ]);
    expect(focus.map((item) => item.id)).toEqual([3, 2, 1]);
    expect(next[0]!.items.map((item) => item.id)).toEqual([4]);
  });

  it('groups by story, with orphans last, and adds up the hours', () => {
    const { next, hours } = build([
      task(1, 'New', { hours: 1.5 }),
      task(2, 'New', { parent: 10, hours: 2 }),
      task(3, 'New', { parent: 20 }),
      task(4, 'New', { parent: 10, hours: 4 }),
    ]);
    expect(next.map((group) => [group.story?.id, group.items.length])).toEqual([
      [10, 2],
      [20, 1],
      [undefined, 1],
    ]);
    expect(hours).toBe(7.5);
  });

  it('keeps work from other sprints apart', () => {
    const { next, later } = build([task(1, 'New', { sprint: 'Shop\\Sprint 6' })]);
    expect(next).toEqual([]);
    expect(later[0]!.items.map((item) => item.id)).toEqual([1]);
  });

  it('puts everything next when no sprint is running', () => {
    expect(build([task(1, 'New')], new Set()).next).toHaveLength(1);
  });

  it('keeps unstarted tasks next when their sprint has just ended', () => {
    const ended = new Map([
      ['Shop\\Sprint 3', 90],
      ['Shop\\Sprint 4', 100],
      // Another team's sprint, without anything of mine.
      ['Shop\\Other 9', 103],
    ]);
    const items = [
      task(1, 'New'),
      task(2, 'New', { sprint: 'Shop\\Sprint 4', hours: 2 }),
      task(3, 'New', { sprint: 'Shop\\Sprint 3' }),
      task(4, 'New', { sprint: 'Shop\\Sprint 6' }),
      task(5, 'Active', { sprint: 'Shop\\Sprint 4' }),
    ];
    const { focus, next, later, leftover, hours } = build(items, new Set([NOW]), ended);
    const ids = (groups: typeof next) =>
      groups.flatMap((group) => group.items.map((item) => item.id)).sort();
    expect(ids(next)).toEqual([1, 2]);
    expect([...leftover]).toEqual([2]);
    expect(hours).toBe(2);
    expect(ids(later)).toEqual([3, 4]);
    expect(focus.map((item) => item.id)).toEqual([5]);
    expect(build(items).leftover.size).toBe(0);
  });

  it('hides custom finished states', () => {
    const { focus, next, later } = build([task(1, 'Signed off')]);
    expect([focus, next, later]).toEqual([[], [], []]);
  });

  it('shows my story as a heading only, unless it has no tasks of mine', () => {
    const { focus } = build([story(10), story(20), task(1, 'Active', { parent: 10 })]);
    expect(focus.map((item) => item.id).sort()).toEqual([1, 20]);
  });
});

describe('the one current task', () => {
  const items = [
    task(1, 'Active', { parent: 10, changed: '2026-02-01' }),
    task(2, 'Active', { parent: 20 }),
    task(3, 'New', { parent: 20 }),
    task(4, 'Ready for UAT', { parent: 20, changed: '2026-03-01' }),
  ];
  const withTimer = (id?: number) => build(items, new Set([NOW]), new Map(), id);
  const order = ({ folders }: ReturnType<typeof build>) =>
    folders.map((folder) => folder.items.map(({ id }) => id));

  it('is the latest in progress when no timer runs', () => {
    expect(withTimer().current?.id).toBe(1);
    expect(order(withTimer())).toEqual([[1], [2, 3, 4]]);
  });

  it('is the one with the running timer, whose story then leads', () => {
    expect(withTimer(2).current?.id).toBe(2);
    expect(order(withTimer(2))).toEqual([[2, 3, 4], [1]]);
  });

  it('can be a task that is not started, or resolved, while its timer runs', () => {
    expect(order(withTimer(3))).toEqual([[3, 2, 4], [1]]);
    expect(order(withTimer(4))).toEqual([[4, 2, 3], [1]]);
  });

  it('ignores a timer on a task that is not here', () => {
    expect(withTimer(99).current?.id).toBe(1);
  });

  it('is nothing when nothing is in progress', () => {
    expect(build([task(1, 'New'), task(2, 'Ready for UAT')]).current).toBeNull();
  });
});

describe('folders', () => {
  const build = (items: WorkItem[]) =>
    buildMyWork({
      items,
      parents: new Map([10, 20].map((id) => [id, story(id)])),
      currentIterations: new Set([NOW]),
      stateLookup: buildWorkItemStateLookup([]),
    });

  it('keeps a story together: what I am on, what is next, then resolved', () => {
    const { folders, hours } = build([
      task(1, 'Resolved', { parent: 10, hours: 1 }),
      task(2, 'New', { parent: 10, hours: 2 }),
      task(3, 'Active', { parent: 10, hours: 3 }),
    ]);
    expect(folders).toHaveLength(1);
    expect(folders[0]!.items.map(({ id }) => id)).toEqual([3, 2, 1]);
    expect(folders[0]!.current?.id).toBe(3);
    expect(folders[0]!.hours).toBe(6);
    expect(hours).toBe(6);
  });

  it('puts stories I am working on first, and keeps items without a story', () => {
    const { folders } = build([
      task(1, 'New', { parent: 10 }),
      task(2, 'New'),
      task(3, 'Active', { parent: 20 }),
    ]);
    expect(folders.map((folder) => folder.story?.id ?? null)).toEqual([20, 10, null]);
    expect(folders[1]!.current).toBeNull();
  });
});

describe('currentIterationPaths', () => {
  const sprint = (path: string, startDate: string, finishDate: string) => ({
    name: path,
    path,
    attributes: { startDate, finishDate },
  });
  const now = new Date(2026, 11, 26, 18);

  it('finds every running sprint, through the end of its last day', () => {
    const paths = currentIterationPaths(
      [
        sprint('A', '2026-12-13T00:00:00Z', '2026-12-26T00:00:00Z'),
        sprint('B', '2026-12-20T00:00:00Z', '2027-01-02T00:00:00Z'),
        sprint('Past', '2026-12-01T00:00:00Z', '2026-12-25T00:00:00Z'),
        sprint('Future', '2026-12-27T00:00:00Z', '2027-01-09T00:00:00Z'),
        { name: 'Undated', path: 'Undated' },
      ],
      now,
    );
    expect([...paths]).toEqual(['A', 'B']);
  });

  it('trusts the team time frame over dates', () => {
    const attributes = { startDate: '2020-01-01', finishDate: '2020-01-02' };
    const paths = currentIterationPaths([
      { name: 'A', path: 'A', attributes: { ...attributes, timeFrame: 'current' } },
    ]);
    expect([...paths]).toEqual(['A']);
  });
});

describe('recentlyEndedIterations', () => {
  it('finds sprints that ended in the last two weeks', () => {
    const ending = (path: string, finishDate?: string) => ({
      name: path,
      path,
      attributes: { finishDate },
    });
    const ended = recentlyEndedIterations(
      [
        ending('Today', '2026-12-26T00:00:00Z'),
        ending('Yesterday', '2026-12-25T00:00:00Z'),
        ending('Two weeks', '2026-12-12T00:00:00Z'),
        ending('Older', '2026-12-11T00:00:00Z'),
        ending('Undated'),
      ],
      new Date(2026, 11, 26, 18),
    );
    expect([...ended.keys()]).toEqual(['Yesterday', 'Two weeks']);
  });
});

describe('iterationLabel', () => {
  it('uses the last path segment', () => {
    expect(iterationLabel(task(1, 'New', { sprint: 'Shop\\Team\\Sprint 9' }))).toBe(
      'Sprint 9',
    );
  });
});
