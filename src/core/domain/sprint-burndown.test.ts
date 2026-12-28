import { describe, expect, it } from 'vitest';

import { burndownGap, filterWorkItemsByAssignee } from './sprint-burndown';

describe('filterWorkItemsByAssignee', () => {
  it('keeps the work of each person named, and leaves unassigned work out', () => {
    const of = (id: number, person?: string) => ({
      id,
      fields: { 'System.AssignedTo': person && { id: person } },
    });
    const items = [of(1, 'a'), of(2, 'b'), of(3, 'c'), of(4)];
    expect(filterWorkItemsByAssignee(items, ['a', 'c']).map(({ id }) => id)).toEqual([
      1, 3,
    ]);
  });
});

describe('burndownGap', () => {
  const point = (remainingWork: number, idealWork: number) => ({
    date: '2026-12-09',
    remainingWork,
    idealWork,
  });

  it('compares the last known day, not the days to come', () => {
    expect(burndownGap([point(40, 40), point(30, 34), point(NaN, 28)])).toBe(-4);
    expect(burndownGap([point(40, 40), point(39, 34)])).toBe(5);
  });

  it('is empty without a known day', () => {
    expect(burndownGap([])).toBeNull();
    expect(burndownGap([point(NaN, 10)])).toBeNull();
  });
});
