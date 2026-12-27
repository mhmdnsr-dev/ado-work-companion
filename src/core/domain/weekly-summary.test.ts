import { describe, expect, it } from 'vitest';

import type { WorkItem } from '../types/work-items';
import { buildWeekText, hoursByStory, startOfWeek, weekSummary } from './weekly-summary';

const COMPLETED = 'Microsoft.VSTS.Scheduling.CompletedWork';
const REMAINING = 'Microsoft.VSTS.Scheduling.RemainingWork';
const MON_TO_FRI = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
const SUN_TO_THU = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday'];
const ME = { id: 'me', displayName: 'Alex' };
const OTHER = { id: 'other', displayName: 'Blair' };
/** Monday 14 December 2026. */
const MONDAY = new Date(2026, 11, 14);

/** Dates are day numbers in December 2026, at 3 pm unless `at` says otherwise. */
function history(
  id: number,
  steps: Array<{
    day: number;
    at?: [number, number];
    by?: typeof ME;
    fields?: Record<string, unknown>;
  }>,
  parent?: number,
) {
  let fields: Record<string, unknown> = {
    'System.Title': `Task ${id}`,
    'System.WorkItemType': 'Task',
    'System.State': 'New',
  };
  const relations = parent
    ? [
        {
          rel: 'System.LinkTypes.Hierarchy-Reverse',
          url: `https://dev.azure.com/x/_apis/wit/workItems/${parent}`,
          attributes: {},
        },
      ]
    : undefined;
  const revisions = steps.map((step, index): WorkItem => {
    fields = {
      ...fields,
      ...step.fields,
      'System.ChangedBy': step.by ?? ME,
      'System.ChangedDate': new Date(
        2026,
        11,
        step.day,
        ...(step.at ?? [15, index]),
      ).toISOString(),
    };
    return { id, rev: index + 1, fields, relations };
  });
  return { item: revisions.at(-1)!, revisions };
}

describe('startOfWeek', () => {
  const wednesday = new Date(2026, 11, 16, 9);
  it('starts after the weekend, whichever days that is', () => {
    expect(startOfWeek(wednesday, MON_TO_FRI)).toEqual(MONDAY);
    expect(startOfWeek(wednesday, SUN_TO_THU)).toEqual(new Date(2026, 11, 13));
    // A free Wednesday is shorter than the weekend.
    expect(startOfWeek(wednesday, ['monday', 'tuesday', 'thursday', 'friday'])).toEqual(
      MONDAY,
    );
  });

  it('keeps the weekend in the week that ends, and goes back by weeks', () => {
    expect(startOfWeek(new Date(2026, 11, 20, 23), MON_TO_FRI)).toEqual(MONDAY);
    expect(startOfWeek(wednesday, MON_TO_FRI, 1)).toEqual(new Date(2026, 11, 7));
  });

  it('falls back to Monday when every day is a working day', () => {
    expect(startOfWeek(wednesday, [...SUN_TO_THU, 'friday', 'saturday'])).toEqual(MONDAY);
  });
});

describe('weekSummary', () => {
  it('counts my hours inside the week only, to the minute', () => {
    const week = weekSummary(
      [
        history(1, [
          { day: 1, by: OTHER },
          { day: 13, at: [23, 59], fields: { [COMPLETED]: 5 } },
          { day: 14, at: [0, 0], fields: { [COMPLETED]: 6 } },
          { day: 15, by: OTHER, fields: { [COMPLETED]: 9 } },
          { day: 20, at: [23, 59], fields: { [COMPLETED]: 11 } },
          { day: 21, at: [0, 0], fields: { [COMPLETED]: 20 } },
        ]),
      ],
      ME.id,
      MONDAY,
    );
    expect(week.hours).toBe(3);
    expect(week.days.map(({ hours }) => hours)).toEqual([1, 0, 0, 0, 0, 0, 2]);
  });

  it('leaves out an undone log, and items only others changed', () => {
    const week = weekSummary(
      [
        history(1, [
          { day: 1, by: OTHER },
          { day: 15, fields: { [COMPLETED]: 2 } },
          { day: 15, fields: { [COMPLETED]: 0 } },
        ]),
        history(2, [
          { day: 1, by: OTHER },
          { day: 16, by: OTHER, fields: { [COMPLETED]: 4 } },
        ]),
      ],
      ME.id,
      MONDAY,
    );
    expect(week.entries).toEqual([]);
    expect(week.hours).toBe(0);
  });
});

describe('buildWeekText', () => {
  const week = weekSummary(
    [
      history(
        1,
        [
          { day: 1, by: OTHER },
          { day: 14, fields: { [COMPLETED]: 6, 'System.State': 'Active' } },
          { day: 15, fields: { [COMPLETED]: 8, 'System.State': 'Closed' } },
          // Reopened the week after: it was still finished that week.
          { day: 22, by: OTHER, fields: { 'System.State': 'Active' } },
        ],
        50,
      ),
      history(
        2,
        [
          { day: 1, by: OTHER, fields: { [REMAINING]: 4 } },
          { day: 15, fields: { [COMPLETED]: 1.5, [REMAINING]: 2.5 } },
        ],
        50,
      ),
      history(3, [
        { day: 1, by: OTHER },
        { day: 16, fields: { [COMPLETED]: 1, 'System.State': 'Resolved' } },
      ]),
      history(4, [
        { day: 1, by: OTHER },
        { day: 16, fields: { 'System.CommentCount': 1 } },
      ]),
    ],
    ME.id,
    MONDAY,
  );
  const stories = hoursByStory(
    week,
    new Map([[50, { id: 50, fields: { 'System.Title': 'Checkout' } }]]),
  );

  it('groups hours by User Story', () => {
    expect(stories).toEqual([
      { id: 50, title: 'Checkout', hours: 9.5 },
      { id: null, title: 'No User Story', hours: 1 },
    ]);
    expect(hoursByStory(week, new Map())[0]!.title).toBe('#50');
  });

  it('says what is finished, worked on, next and blocked', () => {
    const task = (id: number, fields: Record<string, unknown>): WorkItem => ({
      id,
      fields: { 'System.Title': `Task ${id}`, ...fields },
    });
    expect(
      buildWeekText({
        week,
        stories,
        open: [
          week.entries[1]!.item,
          task(7, { [REMAINING]: 3 }),
          task(8, { 'System.Tags': 'Blocked' }),
        ],
      }),
    ).toBe(
      [
        'Week of Dec 14 (10.5 h)',
        'Mon 6 h, Tue 3.5 h, Wed 1 h',
        '',
        'Finished',
        '- #1 Task 1: 8 h',
        '- #3 Task 3: 1 h, Resolved',
        '',
        'Worked on',
        '- #2 Task 2: 1.5 h, 2.5 h left',
        '- #4 Task 4: commented',
        '',
        'Hours by User Story',
        '- Checkout: 9.5 h',
        '- No User Story: 1 h',
        '',
        'Next',
        '- #7 Task 7: 3 h left',
        '',
        'Blocked',
        '- #8 Task 8',
      ].join('\n'),
    );
  });

  it('leaves today’s numbers out of an old week', () => {
    const text = buildWeekText({ week, stories, open: null });
    expect(text).not.toContain('left');
    expect(text).not.toContain('Next');
  });
});
