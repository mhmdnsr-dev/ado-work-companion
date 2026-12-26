import { describe, expect, it } from 'vitest';

import type { WorkItem } from '../types/work-items';
import {
  buildStandupText,
  isPlannedToday,
  lastActiveDay,
  setPlannedToday,
} from './standup';

const COMPLETED = 'Microsoft.VSTS.Scheduling.CompletedWork';
const REMAINING = 'Microsoft.VSTS.Scheduling.RemainingWork';
/** A Monday morning. */
const NOW = new Date(2026, 11, 28, 9, 30);
const ME = { id: 'me', displayName: 'Alex' };
const OTHER = { id: 'other', displayName: 'Blair' };

/** Dates are day numbers in December 2026. */
function history(
  id: number,
  steps: Array<{ day: number; by?: typeof ME; fields?: Record<string, unknown> }>,
) {
  let fields: Record<string, unknown> = {
    'System.Title': `Task ${id}`,
    'System.State': 'New',
  };
  const revisions = steps.map((step, index): WorkItem => {
    fields = {
      ...fields,
      ...step.fields,
      'System.ChangedBy': step.by ?? ME,
      'System.ChangedDate': new Date(2026, 11, step.day, 15, index).toISOString(),
    };
    return { id, rev: index + 1, fields };
  });
  return { item: revisions.at(-1)!, revisions };
}

describe('lastActiveDay', () => {
  it('goes back to the last day I did something, over a weekend', () => {
    const result = lastActiveDay(
      [
        history(1, [
          { day: 20, by: OTHER },
          { day: 23, fields: { [COMPLETED]: 1 } },
          { day: 24, fields: { [COMPLETED]: 3, 'System.State': 'Active' } },
          { day: 24, fields: { [COMPLETED]: 3.5, 'System.State': 'Resolved' } },
          { day: 27, by: OTHER, fields: { [COMPLETED]: 9 } },
        ]),
        history(2, [
          { day: 20, by: OTHER },
          { day: 28, fields: { [COMPLETED]: 2 } },
        ]),
      ],
      ME.id,
      NOW,
    );
    expect(result?.day).toEqual(new Date(2026, 11, 24));
    expect(result?.entries).toMatchObject([
      { hours: 2.5, movedTo: 'Resolved', commented: false, created: false },
    ]);
  });

  it('leaves out changes that say nothing, such as an undone move or a new link', () => {
    const result = lastActiveDay(
      [
        history(1, [
          { day: 20, by: OTHER },
          { day: 27, fields: { 'System.State': 'Active', [COMPLETED]: 2 } },
          { day: 27, fields: { 'System.State': 'New', [COMPLETED]: 0 } },
        ]),
        history(2, [{ day: 20, by: OTHER }, { day: 27 }]),
        history(3, [{ day: 26 }]),
      ],
      ME.id,
      NOW,
    );
    expect(result?.day).toEqual(new Date(2026, 11, 26));
    expect(result?.entries).toMatchObject([{ created: true, hours: 0 }]);
    expect(lastActiveDay([], ME.id, NOW)).toBeNull();
  });

  it('does not guess about a revision without the one before it', () => {
    const { item, revisions } = history(1, [
      { day: 20 },
      { day: 27, fields: { [COMPLETED]: 5 } },
    ]);
    const partial = [{ item, revisions: revisions.slice(1) }];
    expect(lastActiveDay(partial, ME.id, NOW)).toBeNull();
  });
});

describe('buildStandupText', () => {
  const task = (id: number, fields: Record<string, unknown> = {}): WorkItem => ({
    id,
    fields: { 'System.Title': `Task ${id}`, ...fields },
  });

  it('lists the last day, today, and what is blocked', () => {
    const blocked = task(5, { 'System.Tags': 'Blocked' });
    const last = lastActiveDay(
      [
        history(1, [
          { day: 20, by: OTHER },
          { day: 25, fields: { [COMPLETED]: 2.5, 'System.State': 'Closed' } },
        ]),
        history(2, [
          { day: 20, by: OTHER },
          { day: 25, fields: { 'System.CommentCount': 1 } },
        ]),
      ],
      ME.id,
      NOW,
    );
    const today = [task(3, { [REMAINING]: 4 }), task(4), blocked];
    expect(buildStandupText({ last, today, open: today, now: NOW })).toBe(
      [
        'Friday (2.5 h)',
        '- #1 Task 1: 2.5 h, moved to Closed',
        '- #2 Task 2: commented',
        '',
        'Today',
        '- #3 Task 3: 4 h left',
        '- #4 Task 4',
        '',
        'Blocked',
        '- #5 Task 5',
      ].join('\n'),
    );
  });

  it('says so when there is nothing to report', () => {
    expect(buildStandupText({ last: null, today: [], open: [], now: NOW })).toBe(
      'Yesterday\n- Nothing recorded\n\nToday\n- Nothing started yet\n\nBlocked\n- None',
    );
  });
});

describe('setPlannedToday', () => {
  const item = (id: number): WorkItem => ({
    id,
    fields: { 'System.Title': `Task ${id}`, [REMAINING]: 2 },
  });
  const START =
    'Yesterday\n- #1 Task 1\n\nToday\n- #1 Task 1: my words\n\nBlocked\n- None';

  it('adds and removes one line, and keeps what was typed', () => {
    const added = setPlannedToday(START, item(12), true);
    expect(added).toBe(
      'Yesterday\n- #1 Task 1\n\nToday\n- #1 Task 1: my words\n- #12 Task 12: 2 h left\n\nBlocked\n- None',
    );
    expect(setPlannedToday(added, item(12), true)).toBe(added);
    expect(setPlannedToday(added, item(12), false)).toBe(START);
    // #1 is not #12, and yesterday's line stays.
    expect(setPlannedToday(added, item(1), false)).toBe(
      'Yesterday\n- #1 Task 1\n\nToday\n- #12 Task 12: 2 h left\n\nBlocked\n- None',
    );
  });

  it('says when nothing is left, and drops that again', () => {
    const none = setPlannedToday(START, item(1), false);
    expect(none).toContain('Today\n- Nothing started yet\n\nBlocked');
    expect(isPlannedToday(none, item(1))).toBe(false);
    expect(setPlannedToday(none, item(2), true)).toContain(
      'Today\n- #2 Task 2: 2 h left\n\nBlocked',
    );
  });

  it('puts Today back when it was deleted', () => {
    expect(isPlannedToday('My words', item(2))).toBe(false);
    expect(setPlannedToday('My words', item(2), true)).toBe(
      'My words\n\nToday\n- #2 Task 2: 2 h left',
    );
    expect(setPlannedToday('', item(2), true)).toBe('Today\n- #2 Task 2: 2 h left');
  });
});
