import { describe, expect, it } from 'vitest';

import {
  addToQueue,
  commentArrived,
  sendAnyway,
  type CommentChange,
  type StateChange,
  saveArrived,
} from './offline-queue';

const base = {
  organization: 'org',
  project: 'proj',
  userId: 'me',
  itemId: 101,
  itemTitle: 'Implement search',
  createdAt: 0,
  status: 'waiting',
} as const;
const state = (id: string, from: string, to: string, more = {}): StateChange => ({
  ...base,
  id,
  kind: 'state',
  from,
  to,
  attempts: [],
  ...more,
});

describe('addToQueue', () => {
  it('keeps only the last state chosen, against the one first seen', () => {
    const first = state('a', 'New', 'Active');
    expect(addToQueue([first], state('b', 'New', 'Resolved'))).toEqual({
      put: [state('a', 'New', 'Resolved', { theirs: undefined })],
      remove: [],
    });
    expect(addToQueue([first], state('b', 'New', 'New'))).toEqual({
      put: [],
      remove: ['a'],
    });
  });

  it('follows a change that may have arrived already', () => {
    const tried = state('a', 'New', 'Active', { attempts: [{ rev: 1, expect: {} }] });
    expect(addToQueue([tried], state('b', 'New', 'Resolved')).put).toEqual([
      state('b', 'Active', 'Resolved'),
    ]);
  });

  it('leaves other items and other people alone', () => {
    const other = state('a', 'New', 'Active', { itemId: 102 });
    const theirs = state('c', 'New', 'Active', { userId: 'them' });
    const mine = state('b', 'New', 'Active');
    expect(addToQueue([other, theirs], mine)).toEqual({ put: [mine], remove: [] });
  });
});

describe('sendAnyway', () => {
  it('starts from what the item holds now', () => {
    const conflict = state('a', 'New', 'Active', {
      status: 'conflict',
      theirs: 'Resolved',
    });
    expect(sendAnyway(conflict)).toMatchObject({
      from: 'Resolved',
      to: 'Active',
      status: 'waiting',
    });
  });
});

describe('commentArrived', () => {
  const change: CommentChange = {
    ...base,
    id: 'a',
    kind: 'comment',
    html: 'Done &amp; <a href="#">@Lina</a><br>thanks',
    attempts: [{ at: 1000, after: 5 }],
  };
  const mine = { createdBy: { id: 'me' } };

  it('recognizes it however Azure DevOps wrote it down', () => {
    const text =
      '<div>Done &amp; <a href="#" data-x="1">@Lina</a></div><div>thanks</div>';
    expect(commentArrived(change, [{ ...mine, id: 6, text }])).toBe('yes');
  });

  it('is unsure about another new comment of mine, and ignores the rest', () => {
    expect(commentArrived(change, [{ ...mine, id: 6, text: 'Other' }])).toBe('unsure');
    expect(
      commentArrived(change, [
        { ...mine, id: 5, text: change.html },
        { createdBy: { id: 'them' }, id: 7, text: change.html },
      ]),
    ).toBe('no');
  });
});

it('finds saved hours when Azure DevOps emptied the 0 left', () => {
  const done = 'Microsoft.VSTS.Scheduling.CompletedWork';
  const left = 'Microsoft.VSTS.Scheduling.RemainingWork';
  const revisions = [
    { rev: 3, fields: { [done]: 4, [left]: 1, 'System.ChangedBy': { id: 'me' } } },
    { rev: 4, fields: { [done]: 5, 'System.ChangedBy': { id: 'me' } } },
  ];
  const attempt = { rev: 3, expect: { [done]: 5, [left]: 0 } };
  expect(saveArrived([attempt], revisions, 'me')).toBe(true);
  expect(saveArrived([attempt], revisions.slice(0, 1), 'me')).toBe(false);
});
