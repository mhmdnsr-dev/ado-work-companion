import { describe, expect, it } from 'vitest';

import type { WorkItem } from '../types/work-items';
import {
  dismissNudge,
  isNudgeDismissed,
  parseDismissedNudges,
  workItemNudge,
} from './work-item-nudge';

const NOW = new Date('2026-12-26T12:00:00Z');
const REMAINING = 'Microsoft.VSTS.Scheduling.RemainingWork';

const item = (fields: Record<string, unknown> = {}, rev = 3): WorkItem => ({
  id: 7,
  rev,
  fields: {
    'System.WorkItemType': 'Task',
    'System.State': 'Active',
    'System.ChangedDate': '2026-12-26T08:00:00Z',
    [REMAINING]: 2,
    ...fields,
  },
});
const nudge = (fields?: Record<string, unknown>) =>
  workItemNudge(item(fields), undefined, NOW);

describe('workItemNudge', () => {
  it('leaves healthy work alone', () => {
    expect(nudge()).toBeNull();
    expect(nudge({ [REMAINING]: undefined })).toBeNull();
  });

  it('points out started work with no hours left', () => {
    expect(nudge({ [REMAINING]: 0 })).toEqual({ kind: 'no-hours-left' });
  });

  it('points out started work that has been quiet for four full days', () => {
    expect(nudge({ 'System.ChangedDate': '2026-12-22T13:00:00Z' })).toBeNull();
    expect(nudge({ 'System.ChangedDate': '2026-12-22T11:00:00Z' })).toEqual({
      kind: 'quiet',
      days: 4,
    });
  });

  it('says nothing about work that waits, or is finished', () => {
    const old = { 'System.ChangedDate': '2026-11-01T00:00:00Z', [REMAINING]: 0 };
    for (const state of ['New', 'Resolved', 'Closed', 'Removed'])
      expect(nudge({ ...old, 'System.State': state })).toBeNull();
  });

  it('puts a blocked tag first, matching the whole tag', () => {
    expect(nudge({ 'System.Tags': 'UI; Blocked', [REMAINING]: 0 })).toEqual({
      kind: 'blocked',
    });
    expect(nudge({ 'System.Tags': 'unblocked' })).toBeNull();
    expect(nudge({ 'System.Tags': 'Blocked', 'System.State': 'Closed' })).toBeNull();
  });
});

describe('dismissing', () => {
  it('hides the nudge until the item changes', () => {
    const stored = parseDismissedNudges(dismissNudge(item(), {}, 'contoso'), 'contoso');
    expect(isNudgeDismissed(item(), stored)).toBe(true);
    expect(isNudgeDismissed(item({}, 4), stored)).toBe(false);
  });

  it('ignores another organization and unreadable storage', () => {
    expect(parseDismissedNudges(dismissNudge(item(), {}, 'contoso'), 'other')).toEqual(
      {},
    );
    for (const raw of [null, 'nope', '{}', '{"organization":"contoso","items":[1]}'])
      expect(parseDismissedNudges(raw, 'contoso')).toEqual({});
  });

  it('remembers the last 200', () => {
    const many = Object.fromEntries(
      Array.from({ length: 200 }, (_, index) => [String(index + 100), 1]),
    );
    const stored = parseDismissedNudges(dismissNudge(item(), many, 'contoso'), 'contoso');
    expect(Object.keys(stored)).toHaveLength(200);
    expect(isNudgeDismissed(item(), stored)).toBe(true);
  });
});
