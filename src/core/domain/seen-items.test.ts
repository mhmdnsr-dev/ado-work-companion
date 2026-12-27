import { describe, expect, it } from 'vitest';

import {
  changesByOthers,
  changeSummary,
  markItemsSeen,
  parseSeenItems,
  seenRev,
  startSeenItems,
  unseenItems,
  unseenPage,
  writeSeenItems,
} from './seen-items';

const ME = { id: 'me', displayName: 'Alex Doe' };
const LINA = { id: 'lina', displayName: 'Lina Haddad' };
const SAM = { id: 'sam', displayName: 'Sam Peters' };
const STARTED = '2026-12-10T08:00:00Z';

/** Revisions from what each one changes, oldest first. */
function revisions(...steps: [who: object, fields: Record<string, unknown>][]) {
  let fields: Record<string, unknown> = {};
  return steps.map(([who, change], index) => {
    fields = {
      ...fields,
      'System.ChangedDate': `2026-12-${11 + index}T09:00:00Z`,
      ...change,
      'System.ChangedBy': who,
    };
    return { rev: index + 1, fields };
  });
}
const news = (list: ReturnType<typeof revisions>, from: number) =>
  changesByOthers({
    revisions: list.slice(Math.max(0, from - 1)),
    from,
    userId: 'me',
    started: STARTED,
  });

describe('seen items', () => {
  const seen = startSeenItems([{ id: 1, rev: 3 }], new Date(STARTED));

  it('starts with everything seen, then finds newer and new items', () => {
    expect(unseenItems(seen, [{ id: 1, rev: 3 }])).toEqual([]);
    expect(
      unseenItems(seen, [
        { id: 1, rev: 5 },
        { id: 2, rev: 4 },
      ]),
    ).toEqual([
      { id: 1, from: 3, rev: 5 },
      { id: 2, from: 0, rev: 4 },
    ]);
  });

  it('never goes back, and says when nothing changed', () => {
    expect(markItemsSeen(seen, [{ id: 1, rev: 2 }])).toBe(seen);
    const next = markItemsSeen(seen, [{ id: 1, rev: 6 }]);
    expect([seenRev(next, 1), seenRev(next, 9)]).toEqual([6, 0]);
  });

  it('forgets the ones looked at longest ago', () => {
    const many = Array.from({ length: 501 }, (_, index) => ({ id: index + 2, rev: 1 }));
    const full = markItemsSeen(seen, many);
    expect(full.revs).toHaveLength(500);
    expect([seenRev(full, 1), seenRev(full, 502)]).toEqual([0, 1]);
  });

  it('is kept per project, and survives odd text', () => {
    const raw = writeSeenItems(writeSeenItems(null, 'a', seen), 'b', {
      ...seen,
      revs: [],
    });
    expect(parseSeenItems(raw, 'a')).toEqual(seen);
    expect(parseSeenItems(raw, 'c')).toBeNull();
    expect(parseSeenItems('{', 'a')).toBeNull();
    expect(parseSeenItems('{"a":{"started":"x","revs":[]}}', 'a')).toBeNull();
    const odd = JSON.stringify({ a: { started: STARTED, revs: [[1, 2], [3], 'x'] } });
    expect(parseSeenItems(odd, 'a')?.revs).toEqual([[1, 2]]);
  });

  it('reads the unseen revisions and the one before, 50 at most', () => {
    expect(unseenPage({ id: 1, from: 3, rev: 5 })).toEqual({ skip: 2, top: 3 });
    expect(unseenPage({ id: 1, from: 0, rev: 5 })).toEqual({ skip: 0, top: 5 });
    expect(unseenPage({ id: 1, from: 3, rev: 90 })).toEqual({ skip: 40, top: 50 });
  });
});

describe('changesByOthers', () => {
  it('leaves out mine, what I saw, and changes that say nothing', () => {
    const list = revisions(
      [ME, { 'System.State': 'New', 'System.AssignedTo': ME }],
      [LINA, { 'System.State': 'Active' }],
      [LINA, { 'System.CommentCount': 1 }],
      [ME, { 'System.CommentCount': 2 }],
      [SAM, { 'Microsoft.VSTS.Common.StackRank': 5 }],
      [SAM, { 'System.State': 'Resolved' }],
    );
    expect(news(list, 2).map(({ who, changes }) => [who, ...changes])).toEqual([
      ['Sam Peters', 'Moved to Resolved'],
      ['Lina Haddad', 'Commented'],
    ]);
    expect(news(list, 6)).toEqual([]);
  });

  it('starts an item that is new to me with who gave it to me', () => {
    const list = revisions(
      [LINA, { 'System.State': 'New', 'System.AssignedTo': SAM }],
      [SAM, { 'System.State': 'Active' }],
      [LINA, { 'System.AssignedTo': ME }],
      [SAM, { 'System.CommentCount': 1 }],
    );
    expect(news(list, 0).map(({ who, changes }) => [who, ...changes])).toEqual([
      ['Sam Peters', 'Commented'],
      ['Lina Haddad', 'Assigned to you'],
    ]);
    const made = revisions([LINA, { 'System.AssignedTo': ME }]);
    expect(news(made, 0)[0]?.changes).toEqual(['Assigned to you']);
  });

  it('says nothing about items I made, took, or had before it kept track', () => {
    expect(news(revisions([ME, { 'System.AssignedTo': ME }]), 0)).toEqual([]);
    const taken = revisions([LINA, {}], [ME, { 'System.AssignedTo': ME }]);
    expect(news(taken, 0)).toEqual([]);
    const old = revisions([
      LINA,
      { 'System.AssignedTo': ME, 'System.ChangedDate': '2026-11-01T09:00:00Z' },
    ]);
    expect(news(old, 0)).toEqual([]);
  });
});

describe('changeSummary', () => {
  const entry = (who: string, ...changes: string[]) => ({
    rev: 1,
    who,
    date: STARTED,
    changes,
  });

  it('keeps only the latest state and hours, and counts comments', () => {
    expect(
      changeSummary([
        entry('Lina Haddad', 'Moved to Resolved', 'Commented'),
        entry('Lina Haddad', 'Commented', 'Cleared remaining hours'),
        entry('Lina Haddad', 'Moved to Active', 'Set 4 h left'),
        entry('Lina Haddad', 'Moved to sprint 24'),
      ]),
    ).toBe(
      'Lina Haddad: Moved to Resolved, commented 2 times, cleared remaining hours, moved to sprint 24',
    );
  });

  it('puts a new state before comments', () => {
    const entries = [entry('Lina', 'Commented'), entry('Lina', 'Moved to Active')];
    expect(changeSummary(entries)).toBe('Lina: Moved to Active, commented');
  });

  it('names one person and counts the others', () => {
    expect(changeSummary([entry('Lina', 'Commented'), entry('Sam', 'Commented')])).toBe(
      'Lina and 1 other: Commented 2 times',
    );
    expect(changeSummary([])).toBe('');
  });
});
