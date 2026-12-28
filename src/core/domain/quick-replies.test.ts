import { describe, expect, it } from 'vitest';

import {
  FIRST_REPLIES,
  MAX_REPLIES,
  MAX_REPLY_LENGTH,
  moveReplyUp,
  parseQuickReplies,
  replyProblem,
  withReply,
  withoutMentions,
} from './quick-replies';

it('starts with a few, and keeps an emptied list empty', () => {
  expect(parseQuickReplies(null)).toEqual(FIRST_REPLIES);
  expect(parseQuickReplies('{broken')).toEqual(FIRST_REPLIES);
  expect(parseQuickReplies('[]')).toEqual([]);
  expect(parseQuickReplies('["Done", 4, " ", "Done"]')).toEqual(['Done']);
});

it('says why a reply can’t be saved', () => {
  const full = Array.from({ length: MAX_REPLIES }, (_, index) => `Reply ${index}`);
  expect(replyProblem([], ' ')).toBe('empty');
  expect(replyProblem([], 'a'.repeat(MAX_REPLY_LENGTH + 1))).toBe('long');
  expect(replyProblem(['On  staging'], 'on staging ')).toBe('same');
  expect(replyProblem(['On staging'], 'On Staging', 'On staging')).toBeNull();
  expect(replyProblem(full, 'One more')).toBe('full');
  expect(replyProblem(full, 'Changed', 'Reply 3')).toBeNull();
});

it('adds, changes and moves', () => {
  expect(withReply(['A', 'B'], ' C ')).toEqual(['A', 'B', 'C']);
  expect(withReply(['A', 'B'], 'C', 'A')).toEqual(['C', 'B']);
  // Removed in another tab meanwhile: what was typed is still saved.
  expect(withReply(['B'], 'C', 'A')).toEqual(['B', 'C']);
  expect(moveReplyUp(['A', 'B', 'C'], 'C')).toEqual(['A', 'C', 'B']);
  expect(moveReplyUp(['A', 'B'], 'A')).toEqual(['A', 'B']);
});

describe('withoutMentions', () => {
  const mentions = [
    { id: '1', name: 'Ann' },
    { id: '2', name: 'Ann Lee' },
  ];
  it.each([
    ['@Ann Lee ', ''],
    ['@Ann Lee, @Ann: ready to test', 'ready to test'],
    ['Thanks @Ann for\nthe details', 'Thanks for\nthe details'],
    ['Mail @someone', 'Mail @someone'],
  ])('%j becomes %j', (text, expected) => {
    expect(withoutMentions({ text, mentions })).toBe(expected);
  });
});
