'use client';

import dynamic from 'next/dynamic';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AtSign, Bell, RefreshCw } from 'lucide-react';

import { adoQueryKeys } from '@core/constants';
import {
  commentPreview,
  fieldString,
  identityDisplayName,
  nameInitials,
  type InboxEntry,
} from '@core/domain';
import { useConnection } from '@/components/providers';
import { EmptyState, ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { useInbox, useInboxSeen, type InboxKind } from '@/features/inbox/use-inbox';
import { formatWhen } from '@/features/work-items/comment-thread';
import { cn } from '@/lib/utils';

const WorkItemDetailSheet = dynamic(
  () =>
    import('@/features/work-items/work-item-detail-sheet').then((mod) => ({
      default: mod.WorkItemDetailSheet,
    })),
  { ssr: false },
);

const TABS: { kind: InboxKind; label: string }[] = [
  { kind: 'mentioned', label: 'Mentions' },
  { kind: 'following', label: 'Following' },
];

/** Who needs me: the comment that names me on each item, newest first. */
export function InboxView() {
  const { settings } = useConnection();
  const project = settings.project?.trim() ?? '';
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [kind, setKind] = useState<InboxKind>('mentioned');
  const inbox = useInbox(kind);
  const { isNew, markRead } = useInboxSeen();
  const entries = inbox.data ?? [];
  const fresh = entries.filter(isNew);

  const itemParam = searchParams.get('item');
  const selectedId = itemParam && /^\d+$/.test(itemParam) ? Number(itemParam) : null;

  function open(entry: InboxEntry) {
    markRead([entry]);
    // Straight to the conversation: answering is why people open these.
    router.push(`${pathname}?item=${entry.item.id}&focus=comments`, { scroll: false });
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 md:gap-5">
      <h1 className="hidden text-3xl font-extrabold md:block">Inbox</h1>
      <div className="flex items-center justify-between gap-2">
        <div role="group" aria-label="Show" className="flex gap-1.5">
          {TABS.map((tab) => (
            <button
              key={tab.kind}
              type="button"
              aria-pressed={kind === tab.kind}
              onClick={() => setKind(tab.kind)}
              className={cn(
                'h-11 rounded-full px-4 text-sm font-semibold transition-colors focus-visible:rounded-full',
                kind === tab.kind
                  ? 'bg-story text-story-foreground'
                  : 'hover:bg-secondary',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {fresh.length > 0 ? (
          <Button
            type="button"
            variant="ghost"
            className="h-11 px-3 text-action"
            onClick={() => markRead(fresh)}
          >
            Mark all read
          </Button>
        ) : null}
      </div>

      {inbox.isError ? (
        <ErrorState
          title="Could not load your inbox"
          error={inbox.error}
          onRetry={() => void inbox.refetch()}
          retrying={inbox.isFetching}
        />
      ) : !inbox.data ? (
        <RowsSkeleton />
      ) : entries.length === 0 ? (
        kind === 'mentioned' ? (
          <EmptyState
            icon={AtSign}
            title="No mentions lately"
            description="When someone writes @you in a work item, it shows up here. Azure DevOps keeps the last 30 days."
          />
        ) : (
          <EmptyState
            icon={Bell}
            title="You don’t follow anything yet"
            description="Open a work item in Azure DevOps and choose Follow. Its news then shows up here."
          />
        )
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl bg-card">
          {entries.map((entry) => (
            <li key={entry.item.id}>
              <EntryRow
                entry={entry}
                kind={kind}
                fresh={isNew(entry)}
                onOpen={() => open(entry)}
              />
            </li>
          ))}
        </ul>
      )}

      {inbox.data ? (
        <Button
          type="button"
          variant="ghost"
          className="h-11 self-center text-muted-foreground"
          disabled={inbox.isFetching}
          onClick={() => void inbox.refetch()}
        >
          <RefreshCw
            className={cn('size-4', inbox.isFetching && 'animate-spin')}
            aria-hidden
          />
          Refresh
        </Button>
      ) : null}

      <WorkItemDetailSheet
        open={selectedId !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) router.replace(pathname, { scroll: false });
        }}
        workItemId={selectedId}
        project={project}
        onChanged={() =>
          void queryClient.invalidateQueries({ queryKey: adoQueryKeys.workItems.all })
        }
      />
    </div>
  );
}

function EntryRow({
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
