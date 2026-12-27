import { describe, expect, it } from 'vitest';

import { NO_WORK_DAY_CHOICES, parseWorkDayChoices, workingDaysFor } from './work-days';

describe('workingDaysFor', () => {
  it('follows the team until I choose, and has a default', () => {
    const team = ['Sunday', 'monday'];
    expect(workingDaysFor(team, NO_WORK_DAY_CHOICES)).toEqual(['sunday', 'monday']);
    const choices = { ...NO_WORK_DAY_CHOICES, workingDays: ['friday'] };
    expect(workingDaysFor(team, choices)).toEqual(['friday']);
    expect(workingDaysFor([], NO_WORK_DAY_CHOICES)).toHaveLength(5);
  });
});

describe('parseWorkDayChoices', () => {
  it('reads what was stored, without what only older versions used', () => {
    const old = {
      workingDays: ['monday'],
      added: [{ start: '2026-12-16', end: '2026-12-17' }],
      worked: ['2026-12-18/2026-12-18'],
    };
    expect(parseWorkDayChoices(JSON.stringify(old))).toEqual({
      workingDays: ['monday'],
      added: old.added,
    });
  });

  it('drops what makes no sense', () => {
    expect(parseWorkDayChoices(null)).toEqual(NO_WORK_DAY_CHOICES);
    expect(parseWorkDayChoices('{')).toEqual(NO_WORK_DAY_CHOICES);
    const odd = {
      workingDays: ['someday'],
      added: [{ start: '2026-12-17', end: '2026-12-16' }, { start: 'x', end: 'y' }, null],
    };
    expect(parseWorkDayChoices(JSON.stringify(odd))).toEqual(NO_WORK_DAY_CHOICES);
  });
});
