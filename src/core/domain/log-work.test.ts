import { describe, expect, it } from 'vitest';

import {
  MAX_LOG_HOURS,
  buildLogWorkPatches,
  buildRemainingWorkPatch,
  buildUndoLogPatches,
  parseHoursInput,
  planLogWork,
} from './log-work';

describe('work logging patches', () => {
  const task = (remaining?: number, completed?: number) => ({
    id: 1,
    fields: {
      ...(remaining != null
        ? { 'Microsoft.VSTS.Scheduling.RemainingWork': remaining }
        : {}),
      ...(completed != null
        ? { 'Microsoft.VSTS.Scheduling.CompletedWork': completed }
        : {}),
    },
  });

  it('moves logged hours from remaining to completed', () => {
    const result = buildLogWorkPatches(task(4, 1.5), 2);
    expect(result).toMatchObject({ remaining: 2, completed: 3.5 });
    expect(result.operations).toEqual([
      { op: 'add', path: '/fields/Microsoft.VSTS.Scheduling.RemainingWork', value: 2 },
      { op: 'add', path: '/fields/Microsoft.VSTS.Scheduling.CompletedWork', value: 3.5 },
    ]);
  });

  it('never drops remaining below zero and handles missing fields', () => {
    expect(buildLogWorkPatches(task(0.25), 1)).toMatchObject({
      remaining: 0,
      completed: 1,
    });
    expect(buildLogWorkPatches(task(), 0.5)).toMatchObject({
      remaining: 0,
      completed: 0.5,
    });
    // Floating point: 0.1 + 0.2 must not become 0.30000000000000004.
    expect(buildLogWorkPatches(task(1, 0.1), 0.2).completed).toBe(0.3);
  });

  it('clamps a direct remaining value at zero', () => {
    expect(buildRemainingWorkPatch(-1)[0]?.value).toBe(0);
    expect(buildRemainingWorkPatch(3.333)[0]?.value).toBe(3.33);
  });
});

describe('log work validation and planning', () => {
  const task = (fields: {
    remaining?: number;
    completed?: number;
    original?: number;
  }) => ({
    id: 1,
    fields: {
      ...(fields.remaining != null
        ? { 'Microsoft.VSTS.Scheduling.RemainingWork': fields.remaining }
        : {}),
      ...(fields.completed != null
        ? { 'Microsoft.VSTS.Scheduling.CompletedWork': fields.completed }
        : {}),
      ...(fields.original != null
        ? { 'Microsoft.VSTS.Scheduling.OriginalEstimate': fields.original }
        : {}),
    },
  });

  it('blocks only input that cannot be right', () => {
    expect(parseHoursInput('')).toEqual({ kind: 'empty' });
    expect(parseHoursInput('abc').kind).toBe('invalid');
    expect(parseHoursInput('0').kind).toBe('invalid');
    expect(parseHoursInput('-1').kind).toBe('invalid');
    expect(parseHoursInput(String(MAX_LOG_HOURS + 1)).kind).toBe('invalid');
    expect(parseHoursInput(String(MAX_LOG_HOURS))).toEqual({ kind: 'valid', hours: 40 });
    expect(parseHoursInput('2,5')).toEqual({ kind: 'valid', hours: 2.5 });
    expect(parseHoursInput('0.333')).toEqual({ kind: 'valid', hours: 0.33 });
  });

  it('allows logging past remaining and reports the over-run', () => {
    const plan = planLogWork(task({ remaining: 2, completed: 5, original: 8 }), 3.5);
    expect(plan).toMatchObject({
      remaining: 0,
      completed: 8.5,
      clearsRemaining: true,
      overRemaining: 1.5,
      overEstimate: 0.5,
    });
  });

  it('keeps remaining in the same save when work is still left after an over-run', () => {
    const plan = planLogWork(task({ remaining: 2 }), 3, 2);
    expect(plan.remaining).toBe(2);
    expect(plan.operations).toEqual([
      { op: 'add', path: '/fields/Microsoft.VSTS.Scheduling.RemainingWork', value: 2 },
      { op: 'add', path: '/fields/Microsoft.VSTS.Scheduling.CompletedWork', value: 3 },
    ]);
  });

  it('ignores the remaining override when the log does not clear remaining', () => {
    const plan = planLogWork(task({ remaining: 4 }), 1, 9);
    expect(plan).toMatchObject({
      remaining: 3,
      clearsRemaining: false,
      overRemaining: 0,
    });
  });

  it('warns past what was left, also when closing emptied it', () => {
    const over = (fields: Parameters<typeof task>[0], hours: number) =>
      planLogWork(task(fields), hours).over;
    expect(over({ remaining: 0, completed: 2 }, 1)).toBe(1);
    expect(over({ remaining: 3 }, 1)).toBe(0);
    // Closing emptied it, so none are left.
    expect(over({ completed: 1, original: 4 }, 1)).toBe(1);
    // Nobody planned hours, so there is nothing to go over.
    expect(over({}, 1)).toBe(0);
  });

  it('reports no estimate over-run without an original estimate', () => {
    expect(planLogWork(task({ remaining: 1, completed: 50 }), 1).overEstimate).toBe(0);
  });
});

describe('buildUndoLogPatches', () => {
  it('restores the old hours and clears a field that was empty', () => {
    const before = {
      id: 1,
      fields: { 'Microsoft.VSTS.Scheduling.RemainingWork': 4 },
    };
    const after = {
      id: 1,
      fields: {
        'Microsoft.VSTS.Scheduling.RemainingWork': 3,
        'Microsoft.VSTS.Scheduling.CompletedWork': 1,
      },
    };
    expect(buildUndoLogPatches(before, after)).toEqual([
      { op: 'add', path: '/fields/Microsoft.VSTS.Scheduling.RemainingWork', value: 4 },
      { op: 'remove', path: '/fields/Microsoft.VSTS.Scheduling.CompletedWork' },
    ]);
  });
  it('leaves empty remaining hours empty, when logging and when undoing it', () => {
    const field = '/fields/Microsoft.VSTS.Scheduling.CompletedWork';
    const closed = { id: 1, fields: { 'Microsoft.VSTS.Scheduling.CompletedWork': 4 } };
    expect(planLogWork(closed, 1).operations).toEqual([
      { op: 'add', path: field, value: 5 },
    ]);
    const after = { id: 1, fields: { 'Microsoft.VSTS.Scheduling.CompletedWork': 5 } };
    expect(buildUndoLogPatches(closed, after)).toEqual([
      { op: 'add', path: field, value: 4 },
    ]);
  });
});
