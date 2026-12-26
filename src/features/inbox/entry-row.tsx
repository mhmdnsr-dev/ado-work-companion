import {
  commentPreview,
  fieldString,
  identityDisplayName,
  nameInitials,
  type InboxEntry,
} from '@core/domain';
import type { InboxKind } from '@/features/inbox/use-inbox';
import { formatWhen } from '@/features/work-items/comment-thread';
import { cn } from '@/lib/utils';

/** One item: who wrote, what about, and what they said. */
export function EntryRow({
  entry,
  kind,
  fresh,
  onOpen,
}: {
  entry: InboxEntry;
  kind: InboxKind;
  fresh: boolean;
  onOpen: () => void;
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
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/60 focus-visible:rounded-xl focus-visible:ring-offset-0 focus-visible:ring-inset"
    >
      <span
        aria-hidden
        className="relative grid size-10 shrink-0 place-items-center rounded-full bg-accent text-sm font-bold text-action"
      >
        {nameInitials(person) || '@'}
        {fresh ? (
          <span className="absolute -top-0.5 -right-0.5 size-3.5 rounded-full border-2 border-card bg-primary" />
        ) : null}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2 text-[0.8125rem] leading-5">
          <span className={cn('min-w-0 truncate', fresh && 'font-bold')}>
            {fresh ? <span className="sr-only">New. </span> : null}
            {person || label}
          </span>
          <span className="shrink-0 text-muted-foreground">{formatWhen(date)}</span>
        </span>
        <span
          dir="auto"
          className="line-clamp-2 text-[0.9375rem] leading-5 font-semibold break-words"
        >
          {title}
        </span>
        <span
          dir="auto"
          className="mt-0.5 line-clamp-2 text-sm leading-5 break-words text-muted-foreground"
        >
          {text}
        </span>
        {replied ? (
          <span className="mt-1 block text-[0.8125rem] font-semibold">You replied</span>
        ) : null}
      </span>
    </button>
  );
}
