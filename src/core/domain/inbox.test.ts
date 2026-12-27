import { describe, expect, it } from 'vitest';

import {
  commentPreview,
  followedEntry,
  groupInboxByStory,
  isNewEntry,
  markSeen,
  mentionEntry,
  parseInboxSeen,
} from './inbox';

const ME = 'ABC-1';
const item = { id: 7, fields: { 'System.ChangedDate': '2026-12-20T00:00:00Z' } };
const comment = (day: number, by: string, text = '', mentioned = false) => ({
  id: day,
  text,
  createdBy: { id: by },
  createdDate: `2026-12-${day}T10:00:00Z`,
  mentions: mentioned ? [{ artifactId: ME.toLowerCase() }] : [],
});

describe('mentionEntry', () => {
  it('shows the comment that names me, not a later one', () => {
    const entry = mentionEntry(
      item,
      [comment(15, 'lina'), comment(14, 'sam', '', true), comment(13, 'lina', '', true)],
      ME,
    );
    expect([entry.comment?.id, entry.replied]).toEqual([14, false]);
  });

  it('knows when I already answered', () => {
    expect(
      mentionEntry(item, [comment(15, ME), comment(14, 'sam', '', true)], ME).replied,
    ).toBe(true);
    expect(
      mentionEntry(item, [comment(15, 'sam', '', true), comment(14, ME)], ME).replied,
    ).toBe(false);
  });

  it('reads the mention from the text too, and ignores me naming myself', () => {
    const html = `<a data-vss-mention="version:2.0,abc-1">@Me</a>`;
    expect(mentionEntry(item, [comment(14, 'sam', html)], ME).comment?.id).toBe(14);
    expect(mentionEntry(item, [comment(14, ME, html)], ME)).toMatchObject({
      comment: null,
      date: '2026-12-20T00:00:00Z',
    });
  });
});

describe('groupInboxByStory', () => {
  const entry = (id: number, type: string, parent?: number) =>
    mentionEntry(
      {
        id,
        fields: { 'System.WorkItemType': type },
        relations: parent
          ? [
              {
                rel: 'System.LinkTypes.Hierarchy-Reverse',
                url: `https://x/_apis/wit/workItems/${parent}`,
              },
            ]
          : [],
      },
      [],
      ME,
    );

  it('puts a story with its tasks, and what has no known story together', () => {
    const entries = [
      entry(1, 'Task', 10),
      entry(2, 'Task', 99),
      entry(20, 'User Story'),
      entry(10, 'User Story'),
      entry(3, 'Bug'),
    ];
    const stories = new Map([10, 20].map((id) => [id, { id }]));
    expect(
      groupInboxByStory(entries, stories).map(({ storyId, entries: list }) => [
        storyId,
        list.map(({ item: { id } }) => id),
      ]),
    ).toEqual([
      [10, [1, 10]],
      [null, [2, 3]],
      [20, [20]],
    ]);
  });
});

describe('new markers', () => {
  const now = new Date('2026-12-26T12:00:00Z');
  const fresh = parseInboxSeen(null, 'org', 'shop', now);
  const entry = (day: number) => mentionEntry(item, [comment(day, 'sam', '', true)], ME);

  it('starts with only the last days as new', () => {
    expect([isNewEntry(entry(25), fresh), isNewEntry(entry(10), fresh)]).toEqual([
      true,
      false,
    ]);
  });

  it('clears when seen, and returns with a newer mention', () => {
    const seen = markSeen(fresh, [entry(24)]);
    expect([isNewEntry(entry(24), seen), isNewEntry(entry(25), seen)]).toEqual([
      false,
      true,
    ]);
  });

  it('is never new when the last change is mine or there is no comment', () => {
    const changed = (by: string) => ({
      id: 8,
      fields: {
        'System.ChangedDate': '2026-12-26T11:00:00Z',
        'System.ChangedBy': { id: by },
      },
    });
    expect(isNewEntry(followedEntry(changed(ME), [], ME), fresh)).toBe(false);
    expect(isNewEntry(followedEntry(changed('sam'), [], ME), fresh)).toBe(true);
    expect(isNewEntry(mentionEntry(changed('sam'), [], ME), fresh)).toBe(false);
  });

  it('is never new once I replied', () => {
    expect(isNewEntry({ ...entry(25), replied: true }, fresh)).toBe(false);
  });

  it('survives storage, but not another project or broken data', () => {
    const seen = markSeen(fresh, [entry(25)]);
    const raw = JSON.stringify(seen);
    expect(parseInboxSeen(raw, 'org', 'shop', now)).toEqual(seen);
    expect(parseInboxSeen(raw, 'org', 'other', now).items).toEqual({});
    expect(parseInboxSeen('{oops', 'org', 'shop', now).items).toEqual({});
  });
});

it('dates a followed item by its last change', () => {
  expect(followedEntry(item, [comment(3, 'sam')], ME)).toMatchObject({
    date: '2026-12-20T00:00:00Z',
    comment: { id: 3 },
  });
});

it('previews a comment as one line', () => {
  expect(
    commentPreview({ text: '<div>Hi<br>there</div><ul><li>a &amp; b</li></ul>' }),
  ).toBe('Hi there a & b');
});
