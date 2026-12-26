import { describe, expect, it } from 'vitest';

import type { WorkItemComment } from '../types/metadata';
import { givenReactions, setMyReaction } from './comment-reactions';

const comment: WorkItemComment = {
  id: 1,
  reactions: [
    { type: 'heart', count: 1, isCurrentUserEngaged: true },
    { type: 'like', count: 2, isCurrentUserEngaged: false },
    { type: 'smile', count: 0, isCurrentUserEngaged: false },
  ],
};
const shown = (value: WorkItemComment) =>
  givenReactions(value).map(({ type, count, mine }) => [type, count, mine]);

describe('comment reactions', () => {
  it('shows the given ones in a fixed order', () => {
    expect(shown(comment)).toEqual([
      ['like', 2, false],
      ['heart', 1, true],
    ]);
    expect(shown({ id: 2 })).toEqual([]);
  });

  it('adds mine to the count, and takes it away again', () => {
    const liked = setMyReaction(comment, 'like', true);
    expect(shown(liked)[0]).toEqual(['like', 3, true]);
    expect(shown(setMyReaction(liked, 'like', false))).toEqual(shown(comment));
    expect(shown(setMyReaction(comment, 'heart', false))).toEqual([['like', 2, false]]);
    expect(shown(setMyReaction({ id: 2 }, 'hooray', true))).toEqual([
      ['hooray', 1, true],
    ]);
  });

  it('changes nothing when it is already so', () => {
    expect(setMyReaction(comment, 'heart', true)).toBe(comment);
    expect(setMyReaction(comment, 'confused', false)).toBe(comment);
  });
});
