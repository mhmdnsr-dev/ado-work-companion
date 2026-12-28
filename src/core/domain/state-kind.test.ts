import { describe, expect, it } from 'vitest';

import { stateKind } from './state-kind';

describe('stateKind', () => {
  it.each([
    ['Under Analysis', 'analysis'],
    ['UI/UX', 'design'],
    ['On Hold', 'hold'],
    ['Ready for Development', 'ready'],
    ['Pending', 'waiting'],
    ['Ready for UAT', 'acceptance'],
    ['Ready for test', 'test'],
    ['Testing', 'test'],
    ['Code Review', 'review'],
    ['Deployed', 'deployed'],
    ['Carried Over', 'carried'],
    ['Blocked', 'blocked'],
    // Some processes count it as in progress.
    ['Resolved', 'resolved'],
  ])('knows %s', (state, kind) => {
    expect(stateKind(state, 'inProgress')).toBe(kind);
  });

  it('adds nothing to plain states, or to words that only look alike', () => {
    for (const state of ['New', 'Active', 'Committed', 'Building', 'Latest'])
      expect(stateKind(state, 'inProgress')).toBeNull();
  });

  it('leaves finished work looking finished', () => {
    expect(stateKind('Deployed', 'completed')).toBeNull();
  });
});
