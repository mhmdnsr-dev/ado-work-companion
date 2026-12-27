import { describe, expect, it } from 'vitest';

import {
  findTimer,
  formatElapsed,
  parseTimers,
  restoreTimer,
  startTimer,
  stopTimers,
  timerElapsed,
  timerHours,
  type TaskTimer,
} from './task-timer';

const MIN = 60_000;
const key = (itemId: number) => ({ organization: 'contoso', project: 'Shop', itemId });
const stopped = (itemId: number, minutes: number): TaskTimer => ({
  ...key(itemId),
  startedAt: null,
  banked: minutes * MIN,
});

describe('startTimer', () => {
  it('runs one at a time, and the other keeps its time', () => {
    const timers = startTimer(startTimer([], key(1), 0), key(2), 30 * MIN);
    expect(timers).toEqual([
      { ...key(2), startedAt: 30 * MIN, banked: 0 },
      stopped(1, 30),
    ]);
  });

  it('continues after a break, without counting the break', () => {
    const after = startTimer(
      stopTimers(startTimer([], key(1), 0), 20 * MIN),
      key(1),
      60 * MIN,
    );
    expect(timerElapsed(findTimer(after, key(1))!, 70 * MIN)).toBe(30 * MIN);
  });

  it('changes nothing when it runs already', () => {
    const timers = startTimer([], key(1), 0);
    expect(startTimer(timers, key(1), 5 * MIN)).toEqual(timers);
  });

  it('keeps the same number in another project apart', () => {
    const other = { ...key(1), project: 'Other' };
    expect(startTimer([stopped(1, 5)], other, 0)).toHaveLength(2);
  });
});

describe('stopTimers', () => {
  it('drops a stray tap, and survives a clock set back', () => {
    const timers = startTimer([], key(1), 10 * MIN);
    expect(stopTimers(timers, 10 * MIN + 59_000)).toEqual([]);
    expect(timerElapsed(timers[0]!, 0)).toBe(0);
  });
});

describe('restoreTimer', () => {
  it('puts it back, on top of time spent since', () => {
    expect(restoreTimer([], stopped(1, 30))).toEqual([stopped(1, 30)]);
    expect(restoreTimer([stopped(1, 5)], stopped(1, 30))).toEqual([stopped(1, 35)]);
  });
});

describe('timerHours', () => {
  it('rounds to the nearest quarter, and never to nothing', () => {
    expect([1, 7, 23, 47, 67, 600].map((minutes) => timerHours(minutes * MIN))).toEqual([
      0.25, 0.25, 0.5, 0.75, 1, 10,
    ]);
  });

  it('does not guess when it was probably forgotten', () => {
    expect(timerHours(601 * MIN)).toBeNull();
  });
});

it('writes the time for people', () => {
  expect([0, 47, 60, 65].map((minutes) => formatElapsed(minutes * MIN))).toEqual([
    '0 min',
    '47 min',
    '1 h',
    '1 h 5 min',
  ]);
});

it('ignores what it cannot read', () => {
  expect(parseTimers('nope')).toEqual([]);
  expect(parseTimers('{}')).toEqual([]);
  expect(parseTimers(JSON.stringify([null, { itemId: 1 }, stopped(1, 5)]))).toEqual([
    stopped(1, 5),
  ]);
});
