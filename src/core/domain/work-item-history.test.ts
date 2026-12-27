import { describe, expect, it } from 'vitest';

import { describeHistory } from './work-item-history';

const REMAINING = 'Microsoft.VSTS.Scheduling.RemainingWork';
const COMPLETED = 'Microsoft.VSTS.Scheduling.CompletedWork';
const rev = (number: number, fields: Record<string, unknown>) => ({
  rev: number,
  fields,
});
const changes = (...revisions: ReturnType<typeof rev>[]) =>
  describeHistory(revisions).map((entry) => entry.changes);

describe('describeHistory', () => {
  it('says what happened, newest first', () => {
    expect(
      changes(
        rev(1, { 'System.State': 'New', [REMAINING]: 4 }),
        rev(2, { 'System.State': 'Active', [REMAINING]: 4 }),
        rev(3, { 'System.State': 'Active', [REMAINING]: 2.5, [COMPLETED]: 1.5 }),
        rev(4, { 'System.State': 'Active', [REMAINING]: 4 }),
        rev(5, { 'System.State': 'Active', [REMAINING]: 6 }),
      ),
    ).toEqual([
      ['Set 6 h left'],
      ['Took back 1.5 h'],
      ['Logged 1.5 h'],
      ['Moved to Active'],
      ['Created'],
    ]);
  });

  it('leaves out the oldest revision when there is nothing to compare', () => {
    expect(
      changes(
        rev(7, {}),
        rev(8, { 'System.CommentCount': 1 }),
        rev(9, { 'System.CommentCount': 1 }),
      ),
    ).toEqual([['Updated links or other fields'], ['Commented']]);
  });

  it('leaves out the hours that closing empties', () => {
    expect(
      changes(
        rev(1, { 'System.State': 'Active', [REMAINING]: 0, [COMPLETED]: 4 }),
        rev(2, { 'System.State': 'Closed', [COMPLETED]: 4 }),
      )[0],
    ).toEqual(['Moved to Closed']);
  });
});
