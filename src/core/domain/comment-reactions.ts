import type { CommentReactionType, WorkItemComment } from '../types/metadata';

/** Every reaction ADO has, in the order its own site shows them. */
export const COMMENT_REACTIONS: ReadonlyArray<{
  type: CommentReactionType;
  emoji: string;
  label: string;
}> = [
  { type: 'like', emoji: '👍', label: 'Like' },
  { type: 'dislike', emoji: '👎', label: 'Dislike' },
  { type: 'heart', emoji: '❤️', label: 'Heart' },
  { type: 'hooray', emoji: '🎉', label: 'Hooray' },
  { type: 'smile', emoji: '😄', label: 'Smile' },
  { type: 'confused', emoji: '😕', label: 'Confused' },
];

/** The reactions people gave a comment, in a fixed order so they don't jump. */
export function givenReactions(comment: WorkItemComment) {
  return COMMENT_REACTIONS.flatMap((reaction) => {
    const given = comment.reactions?.find(({ type }) => type === reaction.type);
    const count = given?.count ?? 0;
    return count > 0
      ? [{ ...reaction, count, mine: given?.isCurrentUserEngaged === true }]
      : [];
  });
}

/** The comment with my reaction added or taken away. */
export function setMyReaction(
  comment: WorkItemComment,
  type: CommentReactionType,
  on: boolean,
): WorkItemComment {
  const reactions = comment.reactions ?? [];
  const given = reactions.find((reaction) => reaction.type === type);
  if ((given?.isCurrentUserEngaged ?? false) === on) return comment;
  const changed = {
    ...given,
    type,
    count: Math.max(0, (given?.count ?? 0) + (on ? 1 : -1)),
    isCurrentUserEngaged: on,
  };
  return {
    ...comment,
    reactions: [...reactions.filter((reaction) => reaction.type !== type), changed],
  };
}
