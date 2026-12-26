import { describe, expect, it } from 'vitest';

import type { WorkItem } from '../types/work-items';
import { buildMyWork, currentIterationPaths, iterationLabel } from './my-work';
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

function build(items: WorkItem[], currentIterations = new Set([NOW])) {
  return buildMyWork({
    items,
    parents: new Map([10, 20].map((id) => [id, story(id)])),
    currentIterations,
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
    const { next, nextHours } = build([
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
    expect(nextHours).toBe(7.5);
  });

  it('keeps work from other sprints apart', () => {
    const { next, later } = build([task(1, 'New', { sprint: 'Shop\\Sprint 6' })]);
    expect(next).toEqual([]);
    expect(later[0]!.items.map((item) => item.id)).toEqual([1]);
  });

  it('puts everything next when no sprint is running', () => {
    expect(build([task(1, 'New')], new Set()).next).toHaveLength(1);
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

describe('iterationLabel', () => {
  it('uses the last path segment', () => {
    expect(iterationLabel(task(1, 'New', { sprint: 'Shop\\Team\\Sprint 9' }))).toBe(
      'Sprint 9',
    );
  });
});
