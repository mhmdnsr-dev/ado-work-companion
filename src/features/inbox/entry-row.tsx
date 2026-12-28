import {
  commentPreview,
  fieldString,
  identityDisplayName,
  type InboxEntry,
} from '@core/domain';
import { ReplyIcon } from '@/components/icons';
import { PersonAvatar } from '@/components/shared/person-avatar';
import type { InboxKind } from '@/features/inbox/use-inbox';
import { formatWhen } from '@/components/shared/format-when';

/** One item: who wrote, what they said, and what it's about. */
export function EntryRow({
  entry,
  kind,
  fresh,
  onOpen,
  onReply,
}: {
  entry: InboxEntry;
  kind: InboxKind;
  fresh: boolean;
  onOpen: () => void;
  /** Missing when there's no comment to answer. */
  onReply?: () => void;
}) {
  const { item, comment, date, replied } = entry;
  const title = fieldString(item, 'System.Title') || 'Untitled';
  const label = `${fieldString(item, 'System.WorkItemType')} ${item.id}`;
  // Without a comment, only a followed item's last editor is worth naming.
  const person =
    identityDisplayName(comment?.createdBy) ||
    (kind === 'following' ? identityDisplayName(item.fields?.['System.ChangedBy']) : '');
  const text = comment
    ? commentPreview(comment)
    : kind === 'mentioned'
      ? 'You’re mentioned in its text or an older comment.'
      : `Changed · ${label} · ${fieldString(item, 'System.State')}`;

  return (
    <>
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full flex-col gap-1.5 px-4 py-3.5 text-left transition-colors hover:bg-muted/60 focus-visible:rounded-lg focus-visible:ring-offset-0 focus-visible:ring-inset"
      >
        <span className="flex w-full flex-wrap items-center gap-x-2.5">
          <span aria-hidden className="relative shrink-0">
            <PersonAvatar name={person} />
            {fresh ? (
              <span className="absolute -top-0.5 -right-0.5 size-3.5 rounded-full border-2 border-card bg-alert" />
            ) : null}
          </span>
          <span className="min-w-20 flex-1 truncate text-label">
            {fresh ? <span className="sr-only">New. </span> : null}
            {person || label}
          </span>
          <span className="shrink-0 text-meta text-muted-foreground">
            {formatWhen(date)}
          </span>
        </span>
        <span dir="auto" className="line-clamp-3 w-full text-body break-words">
          {text}
        </span>
        <span
          dir="auto"
          className="line-clamp-2 w-full text-meta break-words text-muted-foreground"
        >
          {title}
        </span>
        {replied ? <span className="text-label">You replied</span> : null}
      </button>
      {onReply ? (
        // Beside the row's button, not in it, under the text it belongs to.
        <button
          type="button"
          onClick={onReply}
          aria-label={`Reply to ${person}`}
          className="ms-4 -mt-1 mb-3.5 flex h-control items-center gap-2 rounded-full bg-accent px-4 text-label text-action transition-colors hover:bg-accent/80 focus-visible:rounded-full"
        >
          <ReplyIcon className="size-4.5" />
          Reply
        </button>
      ) : null}
    </>
  );
}
