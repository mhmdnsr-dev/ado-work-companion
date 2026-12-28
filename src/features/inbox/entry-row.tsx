import {
  commentPreview,
  fieldString,
  identityDisplayName,
  type InboxEntry,
  type WorkItemTypeLookup,
} from '@core/domain';
import { ReplyIcon } from '@/components/icons';
import { formatWhen } from '@/components/shared/format-when';
import { PersonAvatar } from '@/components/shared/person-avatar';
import { StoryMark } from '@/components/shared/story-mark';
import type { InboxKind } from '@/features/inbox/use-inbox';
import { TypeGlyph } from '@/features/work-items/type-chip';

/** One message: who wrote, what they said, what it's about, and its User Story. */
export function EntryRow({
  entry,
  kind,
  fresh,
  story,
  typeLookup,
  onOpen,
  onOpenStory,
  onReply,
}: {
  entry: InboxEntry;
  kind: InboxKind;
  fresh: boolean;
  /** Null without one. `loading` keeps its place. */
  story: { title: string; color?: number } | 'loading' | null;
  typeLookup?: WorkItemTypeLookup;
  onOpen: () => void;
  onOpenStory: () => void;
  /** Missing when there's no comment to answer. */
  onReply?: () => void;
}) {
  const { item, comment, date, replied } = entry;
  const title = fieldString(item, 'System.Title') || 'Untitled';
  const type = fieldString(item, 'System.WorkItemType');
  const label = `${type} ${item.id}`;
  // Without a comment, only a followed item's last editor is worth naming.
  const person =
    identityDisplayName(comment?.createdBy) ||
    (kind === 'following' ? identityDisplayName(item.fields?.['System.ChangedBy']) : '');
  const text = comment
    ? commentPreview(comment)
    : kind === 'mentioned'
      ? 'You’re mentioned in its text or an older comment.'
      : `Changed · ${label} · ${fieldString(item, 'System.State')}`;
  const footer = story !== null || onReply || replied;

  return (
    <>
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full gap-2.5 px-3 py-3 text-left transition-colors hover:bg-muted/60 focus-visible:rounded-lg focus-visible:ring-offset-0 focus-visible:ring-inset"
      >
        <PersonAvatar name={person} />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-x-2">
            <span className="max-w-full truncate text-label">
              {fresh ? <span className="sr-only">New. </span> : null}
              {person || label}
            </span>
            <span className="text-meta text-muted-foreground">{formatWhen(date)}</span>
            {fresh ? (
              <span
                aria-hidden
                className="ms-auto size-2.5 shrink-0 rounded-full bg-alert"
              />
            ) : null}
          </span>
          <span dir="auto" className="line-clamp-3 text-body break-words">
            {text}
          </span>
          <span className="flex gap-1.5 text-meta text-muted-foreground">
            <TypeGlyph type={type} typeLookup={typeLookup} />
            <span className="sr-only">{type}: </span>
            <span dir="auto" className="line-clamp-2 min-w-0 break-words">
              {title}
            </span>
          </span>
        </span>
      </button>
      {footer ? (
        // Beside the row's button, not in it, in line with the text above.
        <div className="-mt-2 flex min-h-control flex-wrap items-center gap-x-2 ps-12.5 pe-2 pb-1.5">
          {story && story !== 'loading' ? (
            <button
              type="button"
              data-tone={story.color}
              onClick={onOpenStory}
              aria-label={`Open the User Story: ${story.title}`}
              className="flex h-control min-w-[min(100%,--spacing(28))] flex-1 items-center gap-1.5 px-2 text-meta text-tone-text focus-visible:rounded-lg focus-visible:ring-offset-0 focus-visible:ring-inset"
            >
              <StoryMark color={story.color} className="h-4.5 w-4" />
              <span dir="auto" className="min-w-0 truncate">
                {story.title}
              </span>
            </button>
          ) : null}
          {onReply ? (
            <button
              type="button"
              onClick={onReply}
              aria-label={`Reply to ${person}`}
              className="ms-auto flex h-control items-center gap-1.5 rounded-full px-3 text-label text-action transition-colors hover:bg-accent focus-visible:rounded-full"
            >
              <ReplyIcon className="size-5" />
              Reply
            </button>
          ) : replied ? (
            <span className="ms-auto px-2 text-meta text-muted-foreground">
              You replied
            </span>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
