'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { identityDisplayName, mentionEntry } from '@core/domain';
import type { WorkItem } from '@core/types';
import { formatWhen } from '@/components/shared/format-when';
import { PersonAvatar } from '@/components/shared/person-avatar';
import { useConnection } from '@/components/providers';
import { ErrorState } from '@/components/shared/states';
import { Skeleton } from '@/components/ui/skeleton';
import { AddReaction, CommentReactions } from '@/features/work-items/comment-reactions';
import { commentsQuery } from '@/features/work-items/item-queries';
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
    <span className="shrink-0 rounded-full bg-alert-soft px-3 py-1 text-label text-alert-text">
      Waiting for your reply
    </span>
  );
}

export function CommentThread({
  id,
  project,
  tone,
}: {
  id: number;
  project: string;
  /** Matches the comment box: blue for the task, ink for the User Story. */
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
                    mine && tone === 'task' && 'bg-primary text-primary-foreground',
                    mine && tone === 'story' && 'bg-tone-deep text-on-fill',
                    // Code and quotes on my bubbles: darker blue, or a tint of the white.
                    mine &&
                      tone === 'task' &&
                      '[&_blockquote]:bg-scrim/25 [&_code]:bg-scrim/25 [&_pre]:bg-scrim/25',
                    mine &&
                      tone === 'story' &&
                      '[&_blockquote]:bg-current/15 [&_code]:bg-current/15 [&_pre]:bg-current/15',
                  )}
                >
                  <div className="flex items-start gap-1">
                    <p className="min-w-0 flex-1 text-meta">
                      <strong>{mine ? 'You' : who}</strong>{' '}
                      <span className={mine ? undefined : 'text-muted-foreground'}>
                        {formatWhen(comment.createdDate)}
                      </span>
                    </p>
                    {comment.id ? (
                      <AddReaction
                        id={id}
                        comment={comment}
                        project={project}
                        who={mine ? 'You' : who}
                        className={cn('-my-3 -me-3', !mine && 'text-muted-foreground')}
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
