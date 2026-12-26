import { describe, expect, it } from 'vitest';

import { plannedHoursPerDay, sprintsToAskForHours } from './hours-per-day';

describe('sprintsToAskForHours', () => {
  const sprint = (name: string, startDate?: string) => ({
    id: name,
    name,
    path: name,
    attributes: { startDate },
  });

  it('starts with the running sprint and goes back, without future ones', () => {
    const sprints = [1, 2, 3, 4, 5].map((month) =>
      sprint(`S${month}`, `2026-0${month}-01T00:00:00Z`),
    );
    const names = sprintsToAskForHours(
      [...sprints, sprint('Next', '2026-07-01T00:00:00Z'), sprint('Undated')],
      new Date(2026, 5, 10),
    ).map(({ name }) => name);
    expect(names).toEqual(['S5', 'S4', 'S3', 'S2']);
  });
});

describe('plannedHoursPerDay', () => {
  const me = (...hours: number[]) => [
    { teamMember: { id: 'other' }, activities: [{ capacityPerDay: 3 }] },
    {
      teamMember: { id: 'me' },
      activities: hours.map((capacityPerDay) => ({ capacityPerDay })),
    },
  ];

  it('adds up my activities', () => {
    expect(plannedHoursPerDay(me(4, 2.5), 'me')).toBe(6.5);
  });

  it('is empty at zero, or when I am not listed', () => {
    expect(plannedHoursPerDay(me(0), 'me')).toBeNull();
    expect(plannedHoursPerDay(me(), 'me')).toBeNull();
    expect(plannedHoursPerDay(me(6), 'someone')).toBeNull();
    expect(plannedHoursPerDay([], 'me')).toBeNull();
  });
});
