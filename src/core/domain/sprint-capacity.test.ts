import { describe, expect, it } from 'vitest';

import { sprintTimeLeft } from './sprint-capacity';

/** Wednesday morning; the sprint ends on Tuesday the 22nd. */
const BASE = {
  now: new Date(2026, 11, 16, 9),
  finishDate: '2026-12-22T00:00:00Z',
  daysOff: [],
  hoursPerDay: 8,
  loggedToday: 0,
};
const range = (start: number, end = start) => ({
  start: `2026-12-${start}T00:00:00Z`,
  end: `2026-12-${end}T00:00:00Z`,
});

describe('sprintTimeLeft', () => {
  it('counts working days through the last one, without the weekend', () => {
    expect(sprintTimeLeft(BASE)).toEqual({
      ended: false,
      worksToday: true,
      daysAfterToday: 4,
      daysOff: 0,
      hoursToday: 8,
      hours: 40,
    });
  });

  it('takes out what is logged today, never more than the day', () => {
    expect(sprintTimeLeft({ ...BASE, loggedToday: 2.5 }).hours).toBe(37.5);
    expect(sprintTimeLeft({ ...BASE, loggedToday: 10 }).hours).toBe(32);
  });

  it('takes out days off once, and only on working days', () => {
    // Friday to Monday, and the same Monday again for the whole team.
    const left = sprintTimeLeft({ ...BASE, daysOff: [range(18, 21), range(21)] });
    expect([left.daysAfterToday, left.daysOff, left.hours]).toEqual([2, 2, 24]);
    const today = sprintTimeLeft({ ...BASE, daysOff: [range(16)] });
    expect([today.worksToday, today.hours]).toEqual([false, 32]);
  });

  it('follows the team’s own working days', () => {
    const workingDays = ['Sunday', 'monday', 'tuesday', 'wednesday', 'thursday'];
    expect(sprintTimeLeft({ ...BASE, workingDays }).daysAfterToday).toBe(4);
    const saturday = { ...BASE, workingDays, now: new Date(2026, 11, 19, 23, 30) };
    expect(sprintTimeLeft(saturday)).toMatchObject({ worksToday: false, hours: 24 });
  });

  it('counts the last day, and has no time after it', () => {
    const at = (day: number) => ({ ...BASE, now: new Date(2026, 11, day, 9) });
    expect(sprintTimeLeft(at(22))).toMatchObject({ ended: false, hours: 8 });
    expect(sprintTimeLeft(at(23))).toMatchObject({ ended: true, hours: 0 });
    expect(sprintTimeLeft({ ...BASE, finishDate: null })).toMatchObject({
      ended: false,
      hours: 0,
    });
  });
});
