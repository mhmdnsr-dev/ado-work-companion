import type { IdentityRef } from '../../types/work-items';
import type { CommentReaction, CommentReactionType } from '../../types/metadata';
import type { AdoTransport } from '../transport';
import type { AdoRequestResult } from '../types';

interface ReactionTarget {
  /** The work item. */
  id: number;
  commentId: number;
  type: CommentReactionType;
  project: string;
  signal?: AbortSignal;
}

const reactionPath = ({ id, commentId, type }: ReactionTarget) =>
  `_apis/wit/workItems/${id}/comments/${commentId}/reactions/${type}`;

/**
 * Adds or removes my reaction to a comment.
 * @see https://learn.microsoft.com/en-us/rest/api/azure/devops/wit/comments-reactions?view=azure-devops-rest-7.1
 */
export async function setCommentReaction(
  transport: AdoTransport,
  options: ReactionTarget & { on: boolean },
): Promise<AdoRequestResult<CommentReaction>> {
  return transport.request<CommentReaction>({
    method: options.on ? 'PUT' : 'DELETE',
    path: reactionPath(options),
    project: options.project,
    signal: options.signal,
    retry: false,
  });
}

/**
 * Who gave a comment one kind of reaction.
 * @see https://learn.microsoft.com/en-us/rest/api/azure/devops/wit/comment-reactions-engaged-users/list?view=azure-devops-rest-7.1
 */
export async function listCommentReactionUsers(
  transport: AdoTransport,
  options: ReactionTarget,
): Promise<AdoRequestResult<IdentityRef[]>> {
  const result = await transport.request<{ value?: IdentityRef[] }>({
    method: 'GET',
    path: `${reactionPath(options)}/users`,
    project: options.project,
    signal: options.signal,
    retry: true,
  });
  return { data: result.data.value ?? [], inspection: result.inspection };
}
