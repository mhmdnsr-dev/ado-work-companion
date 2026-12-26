import { describe, expect, it } from 'vitest';

import { burndownGap } from './sprint-burndown';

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
