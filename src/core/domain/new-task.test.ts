import { describe, expect, it } from 'vitest';

import type { WorkItem } from '../types/work-items';
import {
  buildNewTaskPatches,
  findTaskType,
  storyTypeNames,
  takesTasks,
} from './new-task';
import { HIERARCHY_CHILD_REL } from './work-item-hierarchy';

const item = (type: string, children = 0): WorkItem =>
  ({
    id: 7,
    fields: {
      'System.WorkItemType': type,
      'System.IterationPath': 'Shop\\Sprint 4',
      'System.AreaPath': 'Shop\\Web',
    },
    relations: Array.from({ length: children }, (_, index) => ({
      rel: HIERARCHY_CHILD_REL,
      url: `https://dev.azure.com/contoso/_apis/wit/workItems/${100 + index}`,
    })),
  }) as WorkItem;

const build = (change: Partial<Parameters<typeof buildNewTaskPatches>[0]> = {}) =>
  buildNewTaskPatches({
    organization: 'contoso',
    story: item('User Story'),
    type: { name: 'Task' },
    title: '  Write tests ',
    hours: 2,
    assignee: 'alex@example.com',
    ...change,
  });
const paths = (patches: ReturnType<typeof build>) => patches.map(({ path }) => path);

describe('takesTasks', () => {
  it('knows stories, and types that already have children', () => {
    expect(takesTasks(item('Product Backlog Item'))).toBe(true);
    expect(takesTasks(item('Bug'))).toBe(false);
    expect(takesTasks(item('Bug', 1))).toBe(true);
    expect(takesTasks(item('Feature', 3))).toBe(false);
    expect(takesTasks(item('Task', 1))).toBe(false);
  });
});

describe('storyTypeNames', () => {
  it('finds what tasks go under, in any process', () => {
    const types = ['Epic', 'User Story', 'Task', 'Product Backlog Item'];
    expect(storyTypeNames(types.map((name) => ({ name })))).toEqual([
      'User Story',
      'Product Backlog Item',
    ]);
  });
});

describe('buildNewTaskPatches', () => {
  it('can go into another sprint than its story', () => {
    expect(build({ sprint: 'Shop\\Sprint 9' })).toContainEqual({
      op: 'add',
      path: '/fields/System.IterationPath',
      value: 'Shop\\Sprint 9',
    });
  });

  it('takes sprint and area from the story, and links to it', () => {
    const patches = build();
    expect(patches).toContainEqual({
      op: 'add',
      path: '/fields/System.Title',
      value: 'Write tests',
    });
    expect(patches).toContainEqual({
      op: 'add',
      path: '/fields/System.IterationPath',
      value: 'Shop\\Sprint 4',
    });
    expect(patches.at(-1)).toMatchObject({
      path: '/relations/-',
      value: { rel: 'System.LinkTypes.Hierarchy-Reverse' },
    });
  });

  it('leaves out hours that are not given, and an unknown assignee', () => {
    expect(paths(build({ hours: null, assignee: '' }))).toEqual([
      '/fields/System.Title',
      '/fields/System.IterationPath',
      '/fields/System.AreaPath',
      '/relations/-',
    ]);
  });

  it('sends only fields the type has', () => {
    const fields = [
      'System.Title',
      'System.AssignedTo',
      'System.IterationPath',
      'System.AreaPath',
      'Microsoft.VSTS.Scheduling.RemainingWork',
    ].map((referenceName) => ({ referenceName }));
    const sent = paths(build({ type: { name: 'Task', fields } }));
    expect(sent).toContain('/fields/Microsoft.VSTS.Scheduling.RemainingWork');
    expect(sent).not.toContain('/fields/Microsoft.VSTS.Scheduling.OriginalEstimate');
  });

  it('finds the Task type, if there is one', () => {
    expect(findTaskType([{ name: 'Bug' }, { name: 'Task' }])?.name).toBe('Task');
    expect(findTaskType([{ name: 'Activity' }])).toBeNull();
  });
});
