import type { ReactNode } from 'react';
import { Check, Loader2 } from 'lucide-react';

import { identityDisplayName } from '@core/domain';
import { SendIcon } from '@/components/icons';
import type { CommentWriting } from '@/features/work-items/use-mention-text';
import { cn } from '@/lib/utils';

/** The box, the people list and Send. What goes above the box is up to the screen. */
export function CommentBox({
  comment,
  tone,
  canSend = true,
  floatingPeople = false,
  editing = false,
  onSent,
  className,
  children,
}: {
  comment: CommentWriting;
  /** Matches the thread: blue for the item, ink for its User Story. */
  tone: 'task' | 'story';
  canSend?: boolean;
  /** Over what's above, where there is room for it. Else in the flow. */
  floatingPeople?: boolean;
  /** Changes a sent comment, so it saves instead of sends. */
  editing?: boolean;
  onSent?: () => void;
  className?: string;
  children?: ReactNode;
}) {
  const { boxRef, draft, label, matches, sending } = comment;
  const name = editing ? 'Your comment' : `Comment on ${label}`;
  const toStory = tone === 'story';
  const ready = canSend && Boolean(draft.text.trim()) && !sending;

  async function submit() {
    if (ready && (await comment.send())) onSent?.();
  }

  return (
    <form
      aria-label={editing ? 'Edit your comment' : 'Comment'}
      className={cn('relative space-y-2', className)}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      {matches.length > 0 ? (
        <ul
          aria-label="People to mention"
          className={cn(
            'overflow-y-auto rounded-lg bg-popover p-1 ring-1 ring-border',
            floatingPeople
              ? 'absolute inset-x-3 bottom-full mb-1 max-h-64 shadow-floating'
              : 'max-h-44',
          )}
        >
          {matches.map((person) => (
            <li key={person.id}>
              <button
                type="button"
                className="flex min-h-control-md w-full flex-col justify-center rounded-md px-3 text-left hover:bg-accent"
                onClick={() =>
                  comment.pick({ id: person.id!, name: identityDisplayName(person) })
                }
              >
                <span className="text-label">{identityDisplayName(person)}</span>
                <span className="truncate text-meta text-muted-foreground">
                  {person.uniqueName}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {children}

      <div className="flex items-end gap-2">
        <textarea
          ref={boxRef}
          rows={1}
          dir="auto"
          value={draft.text}
          aria-label={name}
          placeholder={name}
          onChange={(event) => {
            comment.setCaret(event.target.selectionStart);
            comment.setText(event.target.value);
          }}
          onSelect={(event) => comment.setCaret(event.currentTarget.selectionStart)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) void submit();
          }}
          className={cn(
            'field-sizing-content max-h-36 min-h-control-field min-w-0 flex-1 resize-none rounded-field border-2 bg-transparent px-4 py-2.5 text-body outline-none placeholder:text-muted-foreground focus-visible:rounded-field',
            toStory ? 'border-story' : 'border-primary',
          )}
        />
        <button
          type="submit"
          aria-label={editing ? 'Save comment' : 'Send comment'}
          disabled={!ready}
          className={cn(
            'grid size-control-field shrink-0 place-items-center rounded-full transition-opacity focus-visible:rounded-full disabled:opacity-40',
            toStory ? 'bg-tone-deep text-on-fill' : 'bg-primary text-primary-foreground',
          )}
        >
          {sending ? (
            <Loader2 className="size-5 animate-spin" aria-hidden />
          ) : editing ? (
            <Check className="size-5.5" strokeWidth={3} aria-hidden />
          ) : (
            <SendIcon className="size-5.5" />
          )}
        </button>
      </div>
    </form>
  );
}
