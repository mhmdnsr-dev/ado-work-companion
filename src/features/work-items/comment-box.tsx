import type { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

import { identityDisplayName } from '@core/domain';
import { SendIcon } from '@/components/icons';
import type { CommentDraft } from '@/features/work-items/use-comment-draft';
import { cn } from '@/lib/utils';

/** The box, the people list and Send. What goes above the box is up to the screen. */
export function CommentBox({
  comment,
  tone,
  canSend = true,
  floatingPeople = false,
  onSent,
  className,
  children,
}: {
  comment: CommentDraft;
  /** Matches the thread: blue for the item, ink for its User Story. */
  tone: 'task' | 'story';
  canSend?: boolean;
  /** Over what's above, where there is room for it. Else in the flow. */
  floatingPeople?: boolean;
  onSent?: () => void;
  className?: string;
  children?: ReactNode;
}) {
  const { boxRef, draft, label, matches, sending } = comment;
  const toStory = tone === 'story';
  const ready = canSend && Boolean(draft.text.trim()) && !sending;

  async function submit() {
    if (ready && (await comment.send())) onSent?.();
  }

  return (
    <form
      aria-label="Comment"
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
              ? 'absolute inset-x-3 bottom-full mb-1 max-h-64 shadow-lg'
              : 'max-h-44',
          )}
        >
          {matches.map((person) => (
            <li key={person.id}>
              <button
                type="button"
                className="flex min-h-12 w-full flex-col justify-center rounded-md px-3 text-left hover:bg-accent"
                onClick={() =>
                  comment.pick({ id: person.id!, name: identityDisplayName(person) })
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

      {children}

      <div className="flex items-end gap-2">
        <textarea
          ref={boxRef}
          rows={1}
          dir="auto"
          value={draft.text}
          aria-label={`Comment on ${label}`}
          placeholder={`Comment on ${label}`}
          onChange={(event) => {
            comment.setCaret(event.target.selectionStart);
            comment.setText(event.target.value);
          }}
          onSelect={(event) => comment.setCaret(event.currentTarget.selectionStart)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) void submit();
          }}
          className={cn(
            'field-sizing-content max-h-36 min-h-12.5 min-w-0 flex-1 resize-none rounded-[1.5625rem] border-2 bg-transparent px-4 py-2.5 text-base outline-none placeholder:text-muted-foreground focus-visible:rounded-[1.5625rem]',
            toStory ? 'border-story' : 'border-primary',
          )}
        />
        <button
          type="submit"
          aria-label="Send comment"
          disabled={!ready}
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
