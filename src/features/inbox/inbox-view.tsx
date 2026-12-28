'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AtSign, Bell, RefreshCw } from 'lucide-react';

import { adoQueryKeys } from '@core/constants';
import {
  identityDisplayName,
  storyIdOf,
  waitsForReply,
  type InboxEntry,
} from '@core/domain';
import { FollowIcon, InboxIcon } from '@/components/icons';
import { AppBarActions } from '@/components/layout/app-bar-actions';
import { useConnection } from '@/components/providers';
import { EmptyState, ErrorState, RowsSkeleton } from '@/components/shared/states';
import { ViewTabs, type ViewTab } from '@/components/shared/view-tabs';
import { Button } from '@/components/ui/button';
import { EntryRow } from '@/features/inbox/entry-row';
import { ReplySheet } from '@/features/inbox/reply-sheet';
import { useInbox, useInboxSeen, type InboxKind } from '@/features/inbox/use-inbox';
import { OpenItemSheet } from '@/features/work-items/open-item-sheet';
import { startReply } from '@/features/work-items/use-comment-draft';
import { useStories } from '@/features/work-items/use-stories';
import { useCurrentUser, useOpenItem } from '@/hooks';
import { cn } from '@/lib/utils';

const WAITING = 'Waiting for your reply';
const HEADING = 'px-1.5 text-label text-muted-foreground';

const TABS: ViewTab<InboxKind>[] = [
  { id: 'mentioned', label: 'Mentions', Icon: InboxIcon, color: 'icon-inbox' },
  { id: 'following', label: 'Following', Icon: FollowIcon, color: 'icon-watch' },
];

/** Who needs me: messages first, those still waiting for my reply on top. */
export function InboxView() {
  const { settings } = useConnection();
  const project = settings.project?.trim() ?? '';
  const queryClient = useQueryClient();
  const openItem = useOpenItem();
  const [kind, setKind] = useState<InboxKind>('mentioned');
  const inbox = useInbox(kind);
  const { isNew, markRead } = useInboxSeen();
  const { currentUserId } = useCurrentUser();
  const [replyTo, setReplyTo] = useState<InboxEntry | null>(null);
  const entries = inbox.data ?? [];
  const fresh = entries.filter(isNew);
  const stories = useStories(
    entries.map(({ item }) => item),
    project,
  );

  function open(entry: InboxEntry) {
    markRead([entry]);
    // Straight to the conversation: answering is why people open these.
    if (entry.item.id) openItem.open(entry.item.id, 'comments');
  }

  /** Who to answer, or null when nothing waits for me. */
  function waitingFor(entry: InboxEntry) {
    const author = entry.comment?.createdBy;
    if (!author?.id || !waitsForReply(entry, currentUserId)) return null;
    return { id: author.id, name: identityDisplayName(author) };
  }

  function reply(entry: InboxEntry) {
    const person = waitingFor(entry);
    // Only an answer to a mention names the person: that notifies them.
    if (person && kind === 'mentioned') startReply(entry.item.id!, person);
    setReplyTo(entry);
  }

  function storyOf({ item }: InboxEntry) {
    const id = storyIdOf(item);
    if (id == null || id === item.id) return null;
    return stories.storyLine(item) ?? (stories.loading ? 'loading' : null);
  }

  const list = (shown: InboxEntry[], label: string) => (
    <ul
      aria-label={label}
      className="divide-y divide-border overflow-hidden rounded-xl bg-card"
    >
      {shown.map((entry) => (
        <li key={entry.item.id}>
          <EntryRow
            entry={entry}
            kind={kind}
            fresh={isNew(entry)}
            story={storyOf(entry)}
            onOpen={() => open(entry)}
            onOpenStory={() => openItem.open(storyIdOf(entry.item)!, 'comments')}
            onReply={waitingFor(entry) ? () => reply(entry) : undefined}
          />
        </li>
      ))}
    </ul>
  );

  const markAll =
    fresh.length > 0 ? (
      <Button
        type="button"
        variant="ghost"
        className="app-bar-text px-3 text-action"
        onClick={() => markRead(fresh)}
      >
        Mark all read
      </Button>
    ) : null;

  const waiting = entries.filter(waitingFor);
  const earlier = entries.filter((entry) => !waitingFor(entry));
  const replyPerson = replyTo ? waitingFor(replyTo) : null;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 md:gap-5">
      <h1 className="hidden text-title md:block">Inbox</h1>
      <AppBarActions>{markAll}</AppBarActions>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ViewTabs label="Show" tabs={TABS} value={kind} onChange={setKind} />
        <div className="max-md:hidden">{markAll}</div>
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
            description="Open a task or User Story and tap Follow. Its news then shows up here, and Azure DevOps emails you too."
          />
        )
      ) : (
        <>
          {kind === 'following' ? (
            <h2 className={HEADING}>
              {entries.length} item{entries.length === 1 ? '' : 's'} you follow
            </h2>
          ) : (
            <h2 className={HEADING}>
              {waiting.length > 0 ? WAITING : 'Nothing is waiting for your reply'}
            </h2>
          )}
          {kind === 'following'
            ? list(entries, 'Following')
            : waiting.length > 0
              ? list(waiting, WAITING)
              : null}
          {kind === 'mentioned' && earlier.length > 0 ? (
            <>
              <h2 className={HEADING}>Earlier</h2>
              {list(earlier, 'Earlier')}
            </>
          ) : null}
        </>
      )}

      {inbox.data ? (
        <Button
          type="button"
          variant="ghost"
          className="self-center text-muted-foreground"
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

      {replyTo?.comment && replyPerson ? (
        <ReplySheet
          entry={replyTo}
          comment={replyTo.comment}
          person={replyPerson}
          project={project}
          onSent={() => markRead([replyTo])}
          onChanged={() =>
            void queryClient.invalidateQueries({ queryKey: adoQueryKeys.workItems.all })
          }
          onClose={() => setReplyTo(null)}
        />
      ) : null}

      <OpenItemSheet
        project={project}
        onChanged={() =>
          void queryClient.invalidateQueries({ queryKey: adoQueryKeys.workItems.all })
        }
      />
    </div>
  );
}
