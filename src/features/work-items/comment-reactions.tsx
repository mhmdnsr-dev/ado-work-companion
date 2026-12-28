'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SmilePlus } from 'lucide-react';
import { toast } from 'sonner';

import { adoQueryKeys } from '@core/constants';
import {
  COMMENT_REACTIONS,
  givenReactions,
  identityDisplayName,
  setMyReaction,
} from '@core/domain';
import type { CommentReactionType, WorkItemComment } from '@core/types';
import { useConnection } from '@/components/providers';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useCurrentUser } from '@/hooks';
import { cn } from '@/lib/utils';

interface ReactionProps {
  /** The work item the comment is on. */
  id: number;
  comment: WorkItemComment;
  project: string;
}

/** Adds or removes my reaction. It shows at once, and goes back if saving fails. */
function useToggleReaction({ id, comment, project }: ReactionProps) {
  const { api, settings } = useConnection();
  const queryClient = useQueryClient();
  const queryKey = adoQueryKeys.workItems.comments(settings.organization, id);

  const show = (type: CommentReactionType, on: boolean) =>
    queryClient.setQueryData<WorkItemComment[]>(queryKey, (comments) =>
      comments?.map((other) =>
        other.id === comment.id ? setMyReaction(other, type, on) : other,
      ),
    );

  const save = useMutation({
    mutationFn: async ({ type, on }: { type: CommentReactionType; on: boolean }) => {
      if (!api) throw new Error('Connection is not ready.');
      return api.setCommentReaction({ id, commentId: comment.id!, type, on, project });
    },
    onMutate: async ({ type, on }) => {
      // A refresh that started earlier would bring the old count back.
      await queryClient.cancelQueries({ queryKey });
      show(type, on);
    },
    onError: (_error, { type, on }) => {
      show(type, !on);
      toast.error(on ? 'Could not save your reaction' : 'Could not remove your reaction');
    },
  });

  return (type: CommentReactionType) => {
    if (save.isPending) return;
    const mine = givenReactions(comment).some(
      (reaction) => reaction.type === type && reaction.mine,
    );
    save.mutate({ type, on: !mine });
  };
}

/** The reactions under a comment. Tapping one adds mine, or takes it back. */
export function CommentReactions(props: ReactionProps & { className?: string }) {
  const toggle = useToggleReaction(props);
  const given = givenReactions(props.comment);
  if (given.length === 0) return null;
  return (
    <div
      role="group"
      aria-label="Reactions"
      className={cn('flex flex-wrap gap-x-1.5', props.className)}
    >
      {given.map(({ type, emoji, label, count, mine }) => (
        <button
          key={type}
          type="button"
          aria-pressed={mine}
          aria-label={`${label}, ${count}`}
          onClick={() => toggle(type)}
          className="group grid min-h-control min-w-control place-items-center focus-visible:rounded-full"
        >
          <span
            className={cn(
              'flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-label tabular-nums transition-colors',
              mine
                ? 'border-action bg-accent text-action'
                : 'border-border bg-card text-foreground group-hover:border-action',
            )}
          >
            <span aria-hidden>{emoji}</span>
            {count}
          </span>
        </button>
      ))}
    </div>
  );
}

/** Opens the six reactions, and says who reacted. */
export function AddReaction({
  who,
  className,
  ...props
}: ReactionProps & {
  /** Whose comment it is, for screen readers. */
  who: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const toggle = useToggleReaction(props);
  const given = givenReactions(props.comment);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`React to ${who === 'You' ? 'your comment' : `${who}’s comment`}`}
          className={cn(
            'grid size-control shrink-0 place-items-center rounded-full focus-visible:rounded-full',
            className,
          )}
        >
          <SmilePlus className="size-4.5" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        collisionPadding={12}
        aria-label="Reactions"
        className="w-auto max-w-[calc(100vw-(--spacing(6)))] rounded-xl p-1.5"
      >
        <div role="group" aria-label="Choose a reaction" className="flex">
          {COMMENT_REACTIONS.map(({ type, emoji, label }) => {
            const mine = given.some(
              (reaction) => reaction.type === type && reaction.mine,
            );
            return (
              <button
                key={type}
                type="button"
                aria-label={label}
                aria-pressed={mine}
                title={label}
                onClick={() => {
                  toggle(type);
                  setOpen(false);
                }}
                className={cn(
                  'grid size-control place-items-center rounded-full text-title transition-colors hover:bg-muted focus-visible:rounded-full focus-visible:ring-inset',
                  mine && 'bg-accent',
                )}
              >
                <span aria-hidden>{emoji}</span>
              </button>
            );
          })}
        </div>
        {given.length > 0 ? <WhoReacted {...props} /> : null}
      </PopoverContent>
    </Popover>
  );
}

function WhoReacted({ id, comment, project }: ReactionProps) {
  const { api, settings } = useConnection();
  const { currentUserId } = useCurrentUser();
  const given = givenReactions(comment);
  const query = useQuery({
    queryKey: [
      ...adoQueryKeys.workItems.comments(settings.organization, id),
      'reactions',
      comment.id,
      given.map(({ type, count, mine }) => `${type}${count}${mine}`).join(),
    ],
    enabled: Boolean(api),
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      return Promise.all(
        given.map(async ({ type }) => {
          const { data } = await api.listCommentReactionUsers({
            id,
            commentId: comment.id!,
            type,
            project,
            signal,
          });
          return { type, people: data };
        }),
      );
    },
  });
  return (
    <div className="mt-1.5 max-h-48 max-w-66 overflow-y-auto border-t border-border px-2 pt-2 pb-1 text-meta">
      {query.isError ? (
        <p className="text-muted-foreground">Could not load who reacted.</p>
      ) : !query.data ? (
        <p role="status" className="text-muted-foreground">
          Loading who reacted…
        </p>
      ) : (
        <ul aria-label="Who reacted" className="space-y-1.5">
          {given.map(({ type, emoji, label }) => (
            <li key={type} className="flex gap-2">
              <span role="img" aria-label={label}>
                {emoji}
              </span>
              <span dir="auto" className="min-w-0 break-words">
                {query.data
                  .find((entry) => entry.type === type)
                  ?.people.map((person) =>
                    currentUserId && person.id === currentUserId
                      ? 'You'
                      : identityDisplayName(person) || 'Someone',
                  )
                  .join(', ')}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
