import { describe, expect, it } from 'vitest';

import { buildWorkItemsListWiql } from './wiql';

describe('buildWorkItemsListWiql', () => {
  it('adds the WIQL macro for each quick view', () => {
    const wiql = (scope: Parameters<typeof buildWorkItemsListWiql>[0]['scope']) =>
      buildWorkItemsListWiql({ project: 'Web', scope });

    expect(wiql('following')).toContain('[System.Id] IN (@Follows)');
    expect(wiql('mentioned')).toContain('[System.Id] IN (@RecentMentions)');
    expect(wiql('activity')).toContain('[System.Id] IN (@MyRecentActivity)');
    expect(wiql('all')).not.toContain('[System.Id] IN');
    expect(wiql(undefined)).not.toContain('[System.Id] IN');
  });
});

describe('title search', () => {
  const title = (search: string) =>
    buildWorkItemsListWiql({ project: 'P', stateScope: 'all', titleContains: search })
      .split(' AND ')
      .slice(1)
      .join(' AND ')
      .replace(/ ORDER BY.*/, '');

  it('matches every word in any order, and quoted text exactly', () => {
    expect(title("api  Bob's")).toBe(
      "[System.Title] CONTAINS 'api' AND [System.Title] CONTAINS 'Bob''s'",
    );
    expect(title('"split deliveries" test')).toBe(
      "[System.Title] CONTAINS 'split deliveries' AND [System.Title] CONTAINS 'test'",
    );
  });

  it('ignores a lone quote instead of breaking the query', () => {
    expect(title('"')).toBe('');
  });
});
