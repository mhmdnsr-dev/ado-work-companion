import { describe, expect, it } from 'vitest';

import { findFollow, followFilter } from './follows';

describe('findFollow', () => {
  const artifact = (id: string, artifactType: string, artifactId: string) => ({
    id,
    filter: { type: 'Artifact', artifactType, artifactId },
  });
  const subscriptions = [
    { id: '1', filter: { type: 'Actor' } },
    { id: '2' },
    artifact('3', 'PullRequestId', '101'),
    artifact('4', 'WorkItem', '1010'),
    artifact('5', 'WorkItem', '101'),
  ];

  it('finds the work item, not a pull request or a longer ID', () => {
    expect(findFollow(subscriptions, 101)?.id).toBe('5');
  });

  it('finds a follow made from the filter the app sends', () => {
    expect(findFollow([{ id: '6', filter: followFilter(7) }], 7)?.id).toBe('6');
  });

  it('is empty when I don’t follow it', () => {
    expect(findFollow(subscriptions, 102)).toBeUndefined();
    expect(findFollow([], 101)).toBeUndefined();
  });
});
