'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { identityDisplayName, isEditedComment, mentionEntry } from '@core/domain';
import type { IdentityRef, WorkItem } from '@core/types';
import { formatWhen } from '@/components/shared/format-when';
import { PersonAvatar } from '@/components/shared/person-avatar';
import { useConnection } from '@/components/providers';
import { ErrorState } from '@/components/shared/states';
import { Skeleton } from '@/components/ui/skeleton';
import { AddReaction, CommentReactions } from '@/features/work-items/comment-reactions';
import { commentsQuery } from '@/features/work-items/item-queries';
import { MyCommentMenu } from '@/features/work-items/my-comment-menu';
import { RichText } from '@/features/work-items/rich-text';
import { useCurrentUser } from '@/hooks';
import { cn } from '@/lib/utils';

const RECENT = 4;

/** An item's comments, oldest first, like a chat. Mine sit on the right. */
export function useComments(id: number | null, project: string) {
  const { api, settings } = useConnection();
  const { organization } = settings;
  return useQuery(commentsQuery({ api, organization, project }, id ?? 0));
}

/** Shown while the newest comment that names me has no answer from me. */
export function WaitingForMe({ item, project }: { item: WorkItem; project: string }) {
  const { currentUserId } = useCurrentUser();
  const { data } = useComments(item.id ?? null, project);
  if (!data || !currentUserId) return null;
  const { comment, replied } = mentionEntry(item, [...data].reverse(), currentUserId);
  if (!comment || replied) return null;
  return (
    <span className="shrink-0 rounded-full bg-alert-soft px-2.5 py-1 text-label text-alert-text">
      Waiting for your reply
    </span>
  );
}

export function CommentThread({
  id,
  project,
  people,
  subject,
  tone,
}: {
  id: number;
  project: string;
  /** To mention when changing a comment. */
  people: IdentityRef[];
  /** The item's title. */
  subject: string;
  /** Matches the comment box: pale blue for the task, the story's own colour for the story. */
  tone: 'task' | 'story';
}) {
  const { settings } = useConnection();
  const { currentUserId } = useCurrentUser();
  const [showAll, setShowAll] = useState(false);
  const query = useComments(id, project);

  if (query.isLoading)
    return (
      <div role="status" className="space-y-2">
        <span className="sr-only">Loading comments…</span>
        <Skeleton className="h-16 w-4/5 rounded-lg" />
      </div>
    );
  if (query.isError)
    return (
      <ErrorState
        title="Could not load comments"
        error={query.error}
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    );

  const comments = query.data ?? [];
  if (comments.length === 0)
    return (
      <p className="px-1 text-meta text-muted-foreground">
        No comments yet. Write the first one below.
      </p>
    );
  const hidden = showAll ? 0 : Math.max(0, comments.length - RECENT);

  return (
    <>
      {hidden > 0 ? (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="min-h-control px-1 text-label text-action"
        >
          Show {hidden} earlier comment{hidden === 1 ? '' : 's'}
        </button>
      ) : null}
      <ul className="space-y-2.5">
        {comments.slice(hidden).map((comment) => {
          const mine = Boolean(currentUserId && comment.createdBy?.id === currentUserId);
          const who = identityDisplayName(comment.createdBy) || 'Someone';
          return (
            <li key={comment.id} className={cn('flex gap-2', mine && 'justify-end')}>
              {mine ? null : <PersonAvatar name={who} className="mt-0.5" />}
              <div
                className={cn('flex max-w-[85%] min-w-0 flex-col', mine && 'items-end')}
              >
                <div
                  className={cn(
                    'max-w-full min-w-0 rounded-lg px-3.5 py-2.5 text-body',
                    !mine && 'bg-card',
                    mine && (tone === 'task' ? 'bg-accent' : 'bg-tone-soft'),
                  )}
                >
                  <div className="flex items-start gap-1">
                    <p className="min-w-0 flex-1 text-meta">
                      <strong>{mine ? 'You' : who}</strong>{' '}
                      <span className="text-muted-foreground">
                        {formatWhen(comment.createdDate)}
                        {isEditedComment(comment) ? ', edited' : null}
                      </span>
                    </p>
                    {comment.id ? (
                      <AddReaction
                        id={id}
                        comment={comment}
                        project={project}
                        who={mine ? 'You' : who}
                        className={cn(
                          '-my-3 text-muted-foreground',
                          mine ? '-me-1' : '-me-3',
                        )}
                      />
                    ) : null}
                    {mine && comment.id ? (
                      <MyCommentMenu
                        id={id}
                        comment={comment}
                        project={project}
                        people={people}
                        subject={subject}
                        className="-my-3 -me-3 grid size-control shrink-0 place-items-center rounded-full text-muted-foreground focus-visible:rounded-full"
                      />
                    ) : null}
                  </div>
                  <RichText
                    html={comment.renderedText || comment.text || ''}
                    organization={settings.organization}
                    clampClassName="max-h-60"
                  />
                </div>
                <CommentReactions id={id} comment={comment} project={project} />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
