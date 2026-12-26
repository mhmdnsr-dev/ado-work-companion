import { describe, expect, it } from 'vitest';

import {
  buildTimesheetWiql,
  hoursLoggedSince,
  parseDailyTarget,
  startOfDay,
  timesheetTotal,
} from './timesheet';

const COMPLETED = 'Microsoft.VSTS.Scheduling.CompletedWork';
const midnight = startOfDay(new Date(2026, 11, 26, 15));

function revision(rev: number, completed: number | undefined, at: Date, by = 'me') {
  return {
    rev,
    fields: {
      [COMPLETED]: completed,
      'System.ChangedDate': at.toISOString(),
      'System.ChangedBy': { id: by, displayName: by },
    },
  };
}
const yesterday = new Date(2026, 11, 25, 23, 59);
const today = (hour: number) => new Date(2026, 11, 26, hour);
const logged = (...revisions: ReturnType<typeof revision>[]) =>
  hoursLoggedSince(revisions, 'me', midnight);

describe('hoursLoggedSince', () => {
  it('adds up what I logged today, and only that', () => {
    expect(
      logged(
        revision(4, 1, yesterday),
        revision(5, 3, yesterday),
        revision(6, 4.5, today(0)),
        revision(7, 6.5, today(10), 'someone else'),
        revision(8, 6.75, today(11)),
      ),
    ).toBe(1.75);
  });

  it('counts an undone log as nothing', () => {
    expect(
      logged(
        revision(4, 2, yesterday),
        revision(5, 3, today(9)),
        revision(6, 2, today(9)),
      ),
    ).toBe(0);
  });

  it('never goes below zero when an older day is corrected', () => {
    expect(logged(revision(4, 5, yesterday), revision(5, 2, today(9)))).toBe(0);
  });

  it('counts hours on an item created today, but not a cut-off history', () => {
    expect(logged(revision(1, 2, today(9)))).toBe(2);
    expect(logged(revision(9, 2, today(9)))).toBe(0);
  });

  it('treats a cleared field as zero', () => {
    expect(logged(revision(3, undefined, yesterday), revision(4, 1.5, today(9)))).toBe(
      1.5,
    );
  });
});

describe('parseDailyTarget', () => {
  it.each([
    ['7.5', 7.5],
    ['7,5', 7.5],
    [null, 8],
    ['', 8],
    ['0', 8],
    ['25', 8],
    ['abc', 8],
  ])('%s → %s', (raw, hours) => {
    expect(parseDailyTarget(raw)).toBe(hours);
  });
});

it('escapes the project name in the query', () => {
  expect(buildTimesheetWiql("Bob's")).toContain("= 'Bob''s'");
});

it('adds hours without floating point noise', () => {
  expect(timesheetTotal([0.1, 0.2].map((hours) => ({ item: {}, hours })))).toBe(0.3);
});
