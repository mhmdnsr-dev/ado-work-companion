import { describe, expect, it } from 'vitest';

import { adoQueryKeys } from '../constants/query-keys';
import { isKeptOffline, isUsableOffline, OFFLINE_DAYS } from './offline-data';

const { workItems, projectFacts, dashboard, queries, attachments, follows } =
  adoQueryKeys;

describe('isKeptOffline', () => {
  it.each([
    workItems.list('org', 'proj', { view: 'my-work' }),
    workItems.list('org', 'proj', { view: 'inbox', kind: 'mentioned' }),
    workItems.detail('org', 101),
    workItems.comments('org', 101),
    projectFacts.states('org', 'proj', 'Task'),
    dashboard.sprintItems('org', 'proj', 'Team'),
    dashboard.currentUser('org'),
    follows('org'),
  ])('keeps %j', (...key) => {
    expect(isKeptOffline(key.flat())).toBe(true);
  });

  it.each([
    workItems.list('org', 'proj', { view: 'search', text: 'x' }),
    workItems.list('org', 'proj', { view: 'week' }),
    workItems.revisions('org', 101),
    workItems.linkCandidates('org', 'proj', 'x'),
    queries.run('org', 'proj', 'q'),
    attachments.workItem('org', 'proj', 101),
    ['something', 'else'],
  ])('leaves out %j', (...key) => {
    expect(isKeptOffline(key.flat())).toBe(false);
  });
});

describe('isUsableOffline', () => {
  const now = Date.UTC(2026, 11, 27);
  const daysAgo = (days: number) => ({
    organization: 'org',
    updatedAt: now - days * 24 * 60 * 60_000,
  });

  it('expires, and never crosses to another organization', () => {
    expect(isUsableOffline(daysAgo(OFFLINE_DAYS - 1), 'org', now)).toBe(true);
    expect(isUsableOffline(daysAgo(OFFLINE_DAYS), 'org', now)).toBe(false);
    expect(isUsableOffline(daysAgo(1), 'other', now)).toBe(false);
  });
});
