import { describe, expect, it } from 'vitest';

import {
  formatTaskLines,
  parseTaskLines,
  parseTaskTemplates,
  sameTitle,
  sprintsToPlan,
  taskHours,
  tasksFromItems,
} from './task-templates';

describe('parseTaskLines', () => {
  it.each([
    ['Write the tests 2h', 'Write the tests', 2],
    ['Write the tests (1,5 hours)', 'Write the tests', 1.5],
    ['Write the tests - 2 h', 'Write the tests', 2],
    ['- Review', 'Review', null],
    ['2. Demo 0.5h', 'Demo', 0.5],
    ['Support Android 14', 'Support Android 14', null],
    ['Prepare 0h', 'Prepare', null],
    ['2h', '2h', null],
  ])('reads "%s"', (line, title, hours) => {
    expect(parseTaskLines(line)).toEqual([{ title, hours }]);
  });

  it('skips empty lines and reads back what it wrote', () => {
    const tasks = parseTaskLines('Build 4h\n\n  \r\nReview\n');
    expect(tasks).toHaveLength(2);
    expect(parseTaskLines(formatTaskLines(tasks))).toEqual(tasks);
    expect(taskHours(tasks)).toBe(4);
  });
});

describe('parseTaskTemplates', () => {
  it('keeps what it can read', () => {
    const good = { id: 'a', name: 'Story', tasks: [{ title: 'Build', hours: 4 }] };
    const raw = JSON.stringify([
      good,
      null,
      { id: 1 },
      { ...good, tasks: [{ hours: 1 }] },
    ]);
    expect(parseTaskTemplates(raw)).toEqual([good, { ...good, tasks: [] }]);
    expect(parseTaskTemplates('{')).toEqual([]);
    expect(parseTaskTemplates(null)).toEqual([]);
  });
});

describe('tasksFromItems', () => {
  const item = (id: number, title: string, hours: Record<string, number> = {}) => ({
    id,
    fields: {
      'System.Title': title,
      ...Object.fromEntries(
        Object.entries(hours).map(([key, value]) => [
          `Microsoft.VSTS.Scheduling.${key}`,
          value,
        ]),
      ),
    },
  });

  it('takes each title once, with the estimate or else the hours it took', () => {
    expect(
      tasksFromItems([
        item(3, 'Review'),
        item(1, 'Build', { OriginalEstimate: 5, CompletedWork: 9 }),
        item(2, 'Test', { CompletedWork: 2, RemainingWork: 1 }),
        item(4, ' build '),
      ]),
    ).toEqual([
      { title: 'Build', hours: 5 },
      { title: 'Test', hours: 3 },
      { title: 'Review', hours: null },
    ]);
    expect(sameTitle('Write  tests', 'write tests ')).toBe(true);
  });
});

describe('sprintsToPlan', () => {
  const sprint = (name: string, startDate: string, finishDate: string) => ({
    name,
    attributes: { startDate, finishDate },
  });
  const sprints = [
    sprint('1', '2026-12-01T00:00:00Z', '2026-12-11T00:00:00Z'),
    sprint('3', '2027-01-04T00:00:00Z', '2027-01-15T00:00:00Z'),
    sprint('2', '2026-12-14T00:00:00Z', '2026-12-25T00:00:00Z'),
    { name: 'Backlog' },
  ];
  const names = (now: string) =>
    sprintsToPlan(sprints, new Date(now)).map(({ name }) => name);

  it('keeps the last sprint while the next one isn’t planned', () => {
    const ended = {
      name: '1',
      attributes: {
        startDate: '2026-12-01T00:00:00Z',
        finishDate: '2026-12-11T00:00:00Z',
        timeFrame: 'current',
      },
    };
    const found = sprintsToPlan([ended], new Date('2026-12-20T12:00:00Z'));
    expect(found).toEqual([ended]);
  });

  it('gives the running sprint and the next', () => {
    expect(names('2026-12-11T18:00:00Z')).toEqual(['1', '2']);
    expect(names('2026-12-13T12:00:00Z')).toEqual(['2']);
    expect(names('2027-01-10T12:00:00Z')).toEqual(['3']);
  });
});
