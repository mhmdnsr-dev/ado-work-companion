import { describe, expect, it } from 'vitest';

import type { WorkItem } from '../types/work-items';
import {
  buildBulkUndoPatches,
  commonStates,
  mapLimited,
  planBulkChange,
} from './bulk-change';

const item = (id: number, fields: Record<string, unknown>): WorkItem => ({ id, fields });
const alex = { displayName: 'Alex Doe', uniqueName: 'alex@example.com' };

describe('commonStates', () => {
  const state = (name: string, category = 'InProgress') => ({
    name,
    category,
    color: '',
  });

  it('keeps the states every type has, without Removed', () => {
    const task = [
      state('New'),
      state('Active'),
      state('Closed'),
      state('Gone', 'Removed'),
    ];
    const bug = [state('New'), state('Closed'), state('Resolved'), state('Gone')];
    expect(commonStates([task, bug]).map(({ name }) => name)).toEqual(['New', 'Closed']);
    expect(commonStates([])).toEqual([]);
  });
});

describe('planBulkChange', () => {
  it('leaves out items that already have the value', () => {
    const items = [
      item(1, { 'System.State': 'New' }),
      item(2, { 'System.State': 'Active' }),
    ];
    const plan = planBulkChange(items, { kind: 'state', value: 'Active' });
    expect(plan.unchanged).toEqual([items[1]]);
    expect(plan.steps).toEqual([
      {
        item: items[0],
        from: 'New',
        operations: [{ op: 'add', path: '/fields/System.State', value: 'Active' }],
      },
    ]);
  });

  it('names the sprint, not its path', () => {
    const [step] = planBulkChange(
      [item(1, { 'System.IterationPath': 'Shop\\Sprint 1' })],
      {
        kind: 'sprint',
        value: 'Shop\\Sprint 2',
      },
    ).steps;
    expect(step!.from).toBe('Sprint 1');
  });

  it('compares people by account and can unassign', () => {
    const items = [item(1, { 'System.AssignedTo': alex }), item(2, {})];
    const same = planBulkChange(items, { kind: 'assignee', value: 'ALEX@example.com' });
    expect(same.steps.map(({ item: { id }, from }) => [id, from])).toEqual([
      [2, 'Unassigned'],
    ]);
    const nobody = planBulkChange(items, { kind: 'assignee', value: '' });
    expect(nobody.unchanged).toEqual([items[1]]);
    expect(nobody.steps[0]!.operations).toEqual([
      { op: 'remove', path: '/fields/System.AssignedTo' },
    ]);
  });
});

describe('buildBulkUndoPatches', () => {
  it('puts the earlier value back, or takes the field away', () => {
    expect(
      buildBulkUndoPatches(item(1, { 'System.AssignedTo': alex }), 'assignee'),
    ).toEqual([
      { op: 'add', path: '/fields/System.AssignedTo', value: 'alex@example.com' },
    ]);
    expect(buildBulkUndoPatches(item(2, {}), 'assignee')).toEqual([
      { op: 'remove', path: '/fields/System.AssignedTo' },
    ]);
  });
});

describe('mapLimited', () => {
  it('keeps the order and never runs more than the limit', async () => {
    let running = 0;
    let most = 0;
    const results = await mapLimited([5, 1, 3, 1], 2, async (wait) => {
      most = Math.max(most, ++running);
      await new Promise((resolve) => setTimeout(resolve, wait));
      running -= 1;
      return wait * 2;
    });
    expect(results).toEqual([10, 2, 6, 2]);
    expect(most).toBe(2);
  });
});
