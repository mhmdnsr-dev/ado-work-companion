import { describe, expect, it } from 'vitest';

import type { WorkItem } from '../types/work-items';
import { boardRows, buildSprintBoard, limitBoardStories } from './sprint-board';
import { HIERARCHY_CHILD_REL, HIERARCHY_PARENT_REL } from './work-item-hierarchy';

const url = (id: number) => `https://dev.azure.com/contoso/_apis/wit/workItems/${id}`;

function item(
  id: number,
  state: string,
  options: {
    parent?: number;
    children?: number[];
    type?: string;
    done?: number;
    left?: number;
  } = {},
): WorkItem {
  return {
    id,
    fields: {
      'System.WorkItemType': options.type ?? 'Task',
      'System.State': state,
      'Microsoft.VSTS.Scheduling.CompletedWork': options.done,
      'Microsoft.VSTS.Scheduling.RemainingWork': options.left,
    },
    relations: [
      ...(options.parent
        ? [{ rel: HIERARCHY_PARENT_REL, url: url(options.parent) }]
        : []),
      ...(options.children ?? []).map((id) => ({
        rel: HIERARCHY_CHILD_REL,
        url: url(id),
      })),
    ],
  } as WorkItem;
}

const story = (id: number, children: number[]) =>
  item(id, 'Active', { type: 'User Story', children });

function build(items: WorkItem[], scoped = items, parents: WorkItem[] = []) {
  return buildSprintBoard({ items, scoped, parents });
}

describe('buildSprintBoard', () => {
  it('puts work in columns under its story, in sprint order, orphans last', () => {
    const board = build([
      item(9, 'New'),
      item(2, 'Active', { parent: 20, done: 1, left: 3 }),
      story(10, [1]),
      story(20, [2, 3]),
      item(1, 'New', { parent: 10 }),
      item(3, 'Closed', { parent: 20, done: 4 }),
    ]);
    expect(board.stories.map(({ id }) => id)).toEqual([10, 20, null]);
    expect(board.stories[1]).toMatchObject({ completedHours: 5, remainingHours: 3 });
    expect(board.stories[1]!.cells.inProgress.map(({ id }) => id)).toEqual([2]);
    expect(board.stories[1]!.cells.completed.map(({ id }) => id)).toEqual([3]);
    // Stories with children aren't cards themselves.
    expect(board.counts).toEqual({
      proposed: 2,
      inProgress: 1,
      resolved: 0,
      completed: 1,
    });
  });

  it('skips removed items and shows a story without tasks as a card', () => {
    const board = build([item(1, 'Removed'), item(2, 'New', { type: 'User Story' })]);
    expect(board.counts.proposed).toBe(1);
    expect(board.stories).toHaveLength(1);
  });

  it('names stories that belong to someone else or to another sprint', () => {
    const items = [story(10, [1]), item(1, 'New', { parent: 10 })];
    expect(build(items, [items[1]!]).stories[0]!.story?.id).toBe(10);

    const task = item(2, 'New', { parent: 30 });
    expect(build([task], [task], [story(30, [2])]).stories[0]!.story?.id).toBe(30);
    expect(build([task]).stories[0]).toMatchObject({ id: 30, story: null });
  });

  it('shows Resolved only when the sprint uses it, whoever is picked', () => {
    const mine = item(1, 'New');
    expect(build([mine]).columns).toEqual(['proposed', 'inProgress', 'completed']);
    expect(build([mine, item(2, 'Resolved')], [mine]).columns).toContain('resolved');
  });
});

describe('limitBoardStories', () => {
  it('stops at the limit and leaves out stories with nothing to show', () => {
    const { stories } = build([
      story(10, [1]),
      story(20, [2, 3, 4]),
      item(1, 'Closed', { parent: 10 }),
      item(2, 'New', { parent: 20 }),
      item(3, 'New', { parent: 20 }),
      item(4, 'New', { parent: 20 }),
    ]);
    const shown = limitBoardStories(stories, ['proposed'], 2);
    expect(shown.map(({ id }) => id)).toEqual([20]);
    expect(shown[0]!.cells.proposed.map(({ id }) => id)).toEqual([2, 3]);
    expect(limitBoardStories(stories, ['proposed', 'completed'], 10)).toHaveLength(2);
  });
});

describe('boardRows', () => {
  it('lists what is in progress first and finished work last', () => {
    const board = build([item(1, 'Closed'), item(2, 'New'), item(3, 'Active')]);
    expect(
      boardRows(board.stories[0]!.cells).map(({ item: { id }, category }) => [
        id,
        category,
      ]),
    ).toEqual([
      [3, 'inProgress'],
      [2, 'proposed'],
      [1, 'completed'],
    ]);
  });
});
