import { describe, expect, it } from 'vitest';

import { sprintDays, toggleDayOff } from './sprint-days';
import { DEFAULT_WORKING_DAYS } from './work-days';

const sprint = {
  now: new Date(2026, 11, 16, 10),
  startDate: '2026-12-15T00:00:00Z',
  finishDate: '2026-12-19T00:00:00Z',
  workingDays: DEFAULT_WORKING_DAYS,
  azure: [{ start: '2026-12-18T00:00:00Z', end: '2026-12-18T00:00:00Z' }],
  mine: [{ start: '2026-12-17', end: '2026-12-18' }],
};

describe('sprintDays', () => {
  it('lists every day with who says it is off', () => {
    const days = sprintDays(sprint);
    expect(days.map(({ date, off }) => [date.slice(-2), off])).toEqual([
      ['15', null],
      ['16', null],
      ['17', 'me'],
      ['18', 'azure'],
      ['19', null],
    ]);
    expect(days[0]).toMatchObject({ past: true, today: false, weekday: 2 });
    expect(days[1]).toMatchObject({ past: false, today: true, working: true });
    expect(days[4]).toMatchObject({ weekday: 6, working: false });
  });

  it('is empty for a sprint without dates', () => {
    expect(sprintDays({ ...sprint, startDate: null })).toEqual([]);
    expect(sprintDays({ ...sprint, finishDate: undefined })).toEqual([]);
  });
});

describe('toggleDayOff', () => {
  const day = (date: string) => ({ start: date, end: date });

  it('adds a day and takes it out again', () => {
    const added = toggleDayOff([], '2026-12-17');
    expect(added).toEqual([day('2026-12-17')]);
    expect(toggleDayOff(added, '2026-12-17')).toEqual([]);
  });

  it('splits a longer leave, across a month too', () => {
    const leave = [{ start: '2026-12-30', end: '2027-01-02' }, day('2026-12-01')];
    expect(toggleDayOff(leave, '2027-01-01')).toEqual([
      { start: '2026-12-30', end: '2026-12-31' },
      day('2027-01-02'),
      day('2026-12-01'),
    ]);
    expect(toggleDayOff(leave, '2026-12-30')[0]).toEqual({
      start: '2026-12-31',
      end: '2027-01-02',
    });
  });
});
