'use client';

import { Pencil } from 'lucide-react';

import { withoutMentions } from '@core/domain';
import type { CommentWriting } from '@/features/work-items/use-mention-text';
import { useQuickReplies } from '@/hooks';
import { useGoTo } from '@/hooks/use-go-to';
import { cn } from '@/lib/utils';

const CHIP =
  'h-control shrink-0 rounded-full border border-input text-label whitespace-nowrap focus-visible:rounded-full';

/**
 * My phrases in one row, until something is written. After a name alone they
 * stay, so "@Lina" and a phrase take two taps.
 */
export function QuickReplies({
  comment,
  talking,
  canEdit = false,
  className,
}: {
  comment: CommentWriting;
  /** People to name first, by ID. */
  talking?: Map<string, string>;
  /** Adds a way to the list in Settings. */
  canEdit?: boolean;
  className?: string;
}) {
  const [replies] = useQuickReplies();
  const goTo = useGoTo();
  const { draft } = comment;
  if (withoutMentions(draft)) return null;
  const names = draft.text ? [] : [...(talking ?? [])];
  if (names.length + replies.length === 0 && !canEdit) return null;

  return (
    <div
      role="group"
      aria-label="Quick replies"
      className={cn('flex scrollbar-none gap-1.5 overflow-x-auto', className)}
    >
      {names.map(([id, name]) => (
        <button
          key={id}
          type="button"
          className={cn(CHIP, 'px-4')}
          onClick={() => comment.mention({ id, name }, 0, 0)}
        >
          @{name}
        </button>
      ))}
      {replies.map((text) => (
        <button
          key={text}
          type="button"
          dir="auto"
          className={cn(CHIP, 'max-w-64 truncate px-4')}
          onClick={() =>
            comment.write({
              ...draft,
              text: draft.text.trim() ? `${draft.text.trimEnd()} ${text}` : text,
            })
          }
        >
          {text}
        </button>
      ))}
      {canEdit ? (
        <button
          type="button"
          aria-label="Edit quick replies"
          className={cn(CHIP, 'grid w-control place-items-center')}
          onClick={() => goTo('/settings#settings-quick-replies')}
        >
          <Pencil className="size-4.5" aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
