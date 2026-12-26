'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import { identityDisplayName, mentionEntry, nameInitials } from '@core/domain';
import type { WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { ErrorState } from '@/components/shared/states';
import { Skeleton } from '@/components/ui/skeleton';
import { AddReaction, CommentReactions } from '@/features/work-items/comment-reactions';
import { RichText } from '@/features/work-items/rich-text';
import { useCurrentUser } from '@/hooks';
import { cn } from '@/lib/utils';

const RECENT = 4;

export function formatWhen(iso?: string): string {
  const date = new Date(iso ?? '');
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  return new Intl.DateTimeFormat(
    undefined,
    date.toDateString() === now.toDateString()
      ? { timeStyle: 'short' }
      : {
          day: 'numeric',
          month: 'short',
          year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        },
  ).format(date);
}

/** An item's comments, oldest first, like a chat. Mine sit on the right. */
export function useComments(id: number | null, project: string) {
  const { api, settings } = useConnection();
  return useQuery({
    queryKey: adoQueryKeys.workItems.comments(settings.organization, id ?? 0),
    enabled: Boolean(api && id),
    queryFn: async ({ signal }) => {
      if (!api || !id) throw new Error('Connection is not ready.');
      const result = await api.listWorkItemComments({ id, project, top: 50, signal });
      return [...result.data].reverse();
    },
  });
}

/** Shown while the newest comment that names me has no answer from me. */
export function WaitingForMe({ item, project }: { item: WorkItem; project: string }) {
  const { currentUserId } = useCurrentUser();
  const { data } = useComments(item.id ?? null, project);
  if (!data || !currentUserId) return null;
  const { comment, replied } = mentionEntry(item, [...data].reverse(), currentUserId);
  if (!comment || replied) return null;
  return (
    <span className="shrink-0 rounded-full bg-alert-soft px-3 py-1 text-[0.8125rem] leading-4.5 font-bold text-alert-text">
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
      <p className="px-1 text-sm text-muted-foreground">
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
          className="min-h-11 px-1 text-sm font-bold text-action"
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
              {mine ? null : (
                <span
                  aria-hidden
                  className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-action"
                >
                  {nameInitials(who)}
                </span>
              )}
              <div
                className={cn('flex max-w-[85%] min-w-0 flex-col', mine && 'items-end')}
              >
                <div
                  className={cn(
                    'max-w-full min-w-0 rounded-lg px-3.5 py-2.5 text-[0.9375rem] leading-5.5',
                    !mine && 'bg-card',
                    mine && tone === 'task' && 'bg-primary text-primary-foreground',
                    mine && tone === 'story' && 'bg-story text-story-foreground',
                    // Code and quotes on my bubbles: darker blue, or a tint of the ink.
                    mine &&
                      tone === 'task' &&
                      '[&_blockquote]:bg-black/25 [&_code]:bg-black/25 [&_pre]:bg-black/25',
                    mine &&
                      tone === 'story' &&
                      '[&_blockquote]:bg-current/15 [&_code]:bg-current/15 [&_pre]:bg-current/15',
                  )}
                >
                  <div className="flex items-start gap-1">
                    <p className="min-w-0 flex-1 text-[0.8125rem] leading-5">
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
