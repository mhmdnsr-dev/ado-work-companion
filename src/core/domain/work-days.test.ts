import { describe, expect, it } from 'vitest';

import {
  listDaysOff,
  NO_WORK_DAY_CHOICES,
  parseWorkDayChoices,
  workingDaysFor,
} from './work-days';

const range = (start: number, end = start) => ({
  start: `2026-12-${start}T00:00:00Z`,
  end: `2026-12-${end}T00:00:00Z`,
});

describe('workingDaysFor', () => {
  it('follows the team until I choose, and has a default', () => {
    const team = ['Sunday', 'monday'];
    expect(workingDaysFor(team, NO_WORK_DAY_CHOICES)).toEqual(['sunday', 'monday']);
    const choices = { ...NO_WORK_DAY_CHOICES, workingDays: ['friday'] };
    expect(workingDaysFor(team, choices)).toEqual(['friday']);
    expect(workingDaysFor([], NO_WORK_DAY_CHOICES)).toHaveLength(5);
  });
});

describe('listDaysOff', () => {
  const params = {
    mine: [range(21)],
    team: [range(18), range(21), range(10)],
    choices: {
      ...NO_WORK_DAY_CHOICES,
      added: [{ start: '2026-12-16', end: '2026-12-17' }],
      worked: ['2026-12-18/2026-12-18'],
    },
  };

  it('puts ADO’s and mine together by date, each date once', () => {
    const days = listDaysOff({ ...params, from: '2026-12-15' });
    expect(days.map(({ key, source, working }) => [key, source, working])).toEqual([
      ['2026-12-16/2026-12-17', 'device', false],
      ['2026-12-18/2026-12-18', 'team', true],
      ['2026-12-21/2026-12-21', 'mine', false],
    ]);
  });

  it('keeps a range that has started, and everything without a start date', () => {
    expect(listDaysOff({ ...params, from: '2026-12-17' })).toHaveLength(3);
    expect(listDaysOff(params)).toHaveLength(4);
  });

  it('skips a range without both dates', () => {
    const team = [{ start: '2026-12-18T00:00:00Z' }];
    expect(listDaysOff({ mine: [], team, choices: NO_WORK_DAY_CHOICES })).toEqual([]);
  });
});

describe('parseWorkDayChoices', () => {
  it('reads what was stored', () => {
    const choices = {
      workingDays: ['monday'],
      added: [{ start: '2026-12-16', end: '2026-12-17' }],
      worked: ['a/b'],
    };
    expect(parseWorkDayChoices(JSON.stringify(choices))).toEqual(choices);
  });

  it('drops what makes no sense', () => {
    expect(parseWorkDayChoices(null)).toEqual(NO_WORK_DAY_CHOICES);
    expect(parseWorkDayChoices('{')).toEqual(NO_WORK_DAY_CHOICES);
    const odd = {
      workingDays: ['someday'],
      added: [{ start: '2026-12-17', end: '2026-12-16' }, { start: 'x', end: 'y' }, null],
      worked: [3],
    };
    expect(parseWorkDayChoices(JSON.stringify(odd))).toEqual(NO_WORK_DAY_CHOICES);
  });
});
