'use client';

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { adoQueryKeys } from '@core/constants';
import { buildCommentHtml, identityDisplayName, type CommentMention } from '@core/domain';
import type { IdentityRef } from '@core/types';
import { SendIcon, StoryIcon, WorkIcon } from '@/components/icons';
import { useConnection } from '@/components/providers';
import { useComments } from '@/features/work-items/comment-thread';
import { useCurrentUser } from '@/hooks';
import { cn } from '@/lib/utils';

export type CommentTarget = 'item' | 'story';

interface Draft {
  text: string;
  mentions: CommentMention[];
}

const EMPTY: Draft = { text: '', mentions: [] };
const QUICK_REPLIES = ['Ready to test', 'I need more details, please.'];

/** Unsent comments by work item, kept while the app is open. */
const drafts = new Map<number, Draft>();

function useDraft(id: number) {
  const [, setVersion] = useState(0);
  return {
    draft: drafts.get(id) ?? EMPTY,
    setDraft: (next: Draft) => {
      if (next.text) drafts.set(id, next);
      else drafts.delete(id);
      setVersion((version) => version + 1);
    },
  };
}

/**
 * The comment box, always in reach. With a User Story above the item it can
 * post to either; its colour follows the target, so nobody posts to the wrong
 * one by accident.
 */
export function CommentComposer({
  itemId,
  itemLabel,
  storyId,
  storyLabel,
  target,
  onTargetChange,
  project,
  people,
  autoFocus,
  onSent,
}: {
  itemId: number;
  /** "task", "bug", … */
  itemLabel: string;
  storyId: number | null;
  /** "User Story", "Feature", … */
  storyLabel: string;
  target: CommentTarget;
  onTargetChange: (target: CommentTarget) => void;
  project: string;
  people: IdentityRef[];
  autoFocus: boolean;
  onSent: () => void;
}) {
  const { api, settings } = useConnection();
  const queryClient = useQueryClient();
  const { currentUserId } = useCurrentUser();
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const [sending, setSending] = useState(false);
  const [caret, setCaret] = useState(0);

  const toStory = target === 'story' && storyId != null;
  const id = toStory ? storyId : itemId;
  const { draft, setDraft } = useDraft(id);
  const thread = useComments(id, project);
  const label = toStory ? `the ${storyLabel}` : `this ${itemLabel}`;

  useEffect(() => {
    if (autoFocus) boxRef.current?.focus({ preventScroll: true });
  }, [autoFocus]);

  // "@" plus up to three words right before the caret opens the people list.
  const typed = /(?:^|\s)@([^\s@]*(?: [^\s@]+){0,2})$/.exec(draft.text.slice(0, caret));
  const search = typed?.[1]?.toLowerCase();
  const picked = new Set(draft.mentions.map((mention) => mention.name.toLowerCase()));
  const matches =
    search === undefined || picked.has(search)
      ? []
      : people
          .filter(
            (person) =>
              person.id &&
              (identityDisplayName(person).toLowerCase().includes(search) ||
                person.uniqueName?.toLowerCase().includes(search)),
          )
          .slice(0, 6);

  // The people already talking here are the likely ones to answer.
  const talking = new Map<string, string>();
  for (const { createdBy } of [...(thread.data ?? [])].reverse()) {
    if (createdBy?.id && createdBy.id !== currentUserId && talking.size < 2)
      talking.set(createdBy.id, identityDisplayName(createdBy));
  }

  function write(next: Draft, position = next.text.length) {
    // Rendered right away, so the caret is in place before the next keystroke.
    flushSync(() => {
      setDraft(next);
      setCaret(position);
    });
    boxRef.current?.focus();
    boxRef.current?.setSelectionRange(position, position);
  }

  function mention(person: CommentMention, start: number, end: number) {
    const before = `${draft.text.slice(0, start)}@${person.name} `;
    write(
      {
        text: before + draft.text.slice(end),
        mentions: [...draft.mentions.filter((entry) => entry.id !== person.id), person],
      },
      before.length,
    );
  }

  async function refresh() {
    await Promise.all(
      [
        adoQueryKeys.workItems.comments(settings.organization, id),
        adoQueryKeys.workItems.detail(settings.organization, id),
      ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
  }

  async function send() {
    const text = draft.text.trim();
    if (!api || !text || sending) return;
    setSending(true);
    try {
      const saved = await api.addWorkItemComment({
        id,
        project,
        text: buildCommentHtml(text, draft.mentions),
      });
      setDraft(EMPTY);
      await refresh();
      onSent();
      const commentId = saved.data.id;
      toast.success(`Commented on ${label}`, {
        action:
          commentId == null
            ? undefined
            : {
                label: 'Undo',
                onClick: () =>
                  void api
                    .deleteWorkItemComment({ id, commentId, project })
                    .then(refresh)
                    .then(
                      () => toast.success('Comment removed'),
                      () => toast.error('Could not remove the comment'),
                    ),
              },
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not add the comment');
    } finally {
      setSending(false);
    }
  }

  const chip =
    'h-11 shrink-0 rounded-full border border-input px-4 text-sm font-semibold whitespace-nowrap focus-visible:rounded-full';

  return (
    <form
      aria-label="Comment"
      className="relative space-y-2 px-3 pt-2.5 pb-3"
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      {matches.length > 0 ? (
        <ul
          aria-label="People to mention"
          className="absolute inset-x-3 bottom-full mb-1 max-h-64 overflow-y-auto rounded-lg bg-popover p-1 shadow-lg ring-1 ring-border"
        >
          {matches.map((person) => (
            <li key={person.id}>
              <button
                type="button"
                className="flex min-h-12 w-full flex-col justify-center rounded-md px-3 text-left hover:bg-accent"
                onClick={() =>
                  mention(
                    { id: person.id!, name: identityDisplayName(person) },
                    caret - typed![1]!.length - 1,
                    caret,
                  )
                }
              >
                <span className="text-sm font-semibold">
                  {identityDisplayName(person)}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {person.uniqueName}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {storyId != null ? (
        <div
          role="group"
          aria-label="Comment on"
          className="grid grid-cols-2 gap-1 rounded-full bg-accent p-[3px]"
        >
          {(
            [
              [
                'item',
                `This ${itemLabel}`,
                WorkIcon,
                'bg-primary text-primary-foreground [--icon-cut:var(--primary)]',
              ],
              ['story', storyLabel, StoryIcon, 'bg-story text-story-foreground'],
            ] as const
          ).map(([value, text, Icon, active]) => (
            <button
              key={value}
              type="button"
              aria-pressed={target === value}
              onClick={() => onTargetChange(value)}
              className={cn(
                'flex h-11 min-w-0 items-center justify-center gap-2 rounded-full px-3 text-sm font-bold transition-colors [--icon-cut:var(--accent)] focus-visible:rounded-full',
                target === value && active,
              )}
            >
              <Icon className="size-[18px] shrink-0" />
              <span className="truncate">{text}</span>
            </button>
          ))}
        </div>
      ) : null}

      {draft.text ? null : (
        <div className="-mx-3 flex scrollbar-none gap-1.5 overflow-x-auto px-3">
          {[...talking].map(([personId, name]) => (
            <button
              key={personId}
              type="button"
              className={chip}
              onClick={() => mention({ id: personId, name }, 0, 0)}
            >
              @{name}
            </button>
          ))}
          {QUICK_REPLIES.map((text) => (
            <button
              key={text}
              type="button"
              className={chip}
              onClick={() => write({ ...draft, text })}
            >
              {text}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-end gap-2">
        <textarea
          ref={boxRef}
          rows={1}
          dir="auto"
          value={draft.text}
          aria-label={`Comment on ${label}`}
          placeholder={`Comment on ${label}`}
          onChange={(event) => {
            setCaret(event.target.selectionStart);
            setDraft({ ...draft, text: event.target.value });
          }}
          onSelect={(event) => setCaret(event.currentTarget.selectionStart)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) void send();
          }}
          className={cn(
            'field-sizing-content max-h-36 min-h-12.5 min-w-0 flex-1 resize-none rounded-[1.5625rem] border-2 bg-transparent px-4 py-2.5 text-base outline-none placeholder:text-muted-foreground focus-visible:rounded-[1.5625rem]',
            toStory ? 'border-story' : 'border-primary',
          )}
        />
        <button
          type="submit"
          aria-label="Send comment"
          disabled={!draft.text.trim() || sending}
          className={cn(
            'grid size-12.5 shrink-0 place-items-center rounded-full transition-opacity focus-visible:rounded-full disabled:opacity-40',
            toStory
              ? 'bg-story text-story-foreground'
              : 'bg-primary text-primary-foreground',
          )}
        >
          {sending ? (
            <Loader2 className="size-5 animate-spin" aria-hidden />
          ) : (
            <SendIcon className="size-5.5" />
          )}
        </button>
      </div>
    </form>
  );
}
