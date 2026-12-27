'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AtSign, Bell, RefreshCw } from 'lucide-react';

import { adoQueryKeys } from '@core/constants';
import { groupInboxByStory, identityDisplayName, type InboxEntry } from '@core/domain';
import { useConnection } from '@/components/providers';
import { EmptyState, ErrorState, RowsSkeleton } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { EntryRow } from '@/features/inbox/entry-row';
import { ReplySheet } from '@/features/inbox/reply-sheet';
import { useInbox, useInboxSeen, type InboxKind } from '@/features/inbox/use-inbox';
import { OpenItemSheet } from '@/features/work-items/open-item-sheet';
import { StoryFolder } from '@/features/work-items/story-folder';
import { startReply } from '@/features/work-items/use-comment-draft';
import { useStories } from '@/features/work-items/use-stories';
import { useCurrentUser, useOpenItem } from '@/hooks';
import { cn } from '@/lib/utils';

const TABS: { kind: InboxKind; label: string }[] = [
  { kind: 'mentioned', label: 'Mentions' },
  { kind: 'following', label: 'Following' },
];

/** Who needs me: the comment that names me on each item, by User Story, newest first. */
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

  /** Someone else's comment I haven't answered: who to answer, or null. */
  function waitingFor({ comment, replied }: InboxEntry) {
    const author = comment?.createdBy;
    if (replied || !author?.id || author.id === currentUserId) return null;
    return { id: author.id, name: identityDisplayName(author) };
  }

  function reply(entry: InboxEntry) {
    const person = waitingFor(entry);
    // Only an answer to a mention names the person: that notifies them.
    if (person && kind === 'mentioned') startReply(entry.item.id!, person);
    setReplyTo(entry);
  }

  function folderSummary(list: InboxEntry[]) {
    if (kind === 'following')
      return `${list.length} item${list.length === 1 ? '' : 's'} you follow`;
    const waiting = list.filter(waitingFor).length;
    return waiting > 0 ? `${waiting} waiting for you` : 'Nothing waiting for you';
  }

  const replyPerson = replyTo ? waitingFor(replyTo) : null;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 md:gap-5">
      <h1 className="hidden text-title md:block">Inbox</h1>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Show"
          className="flex flex-wrap rounded-[1.75rem] bg-secondary p-0.5"
        >
          {TABS.map((tab) => (
            <button
              key={tab.kind}
              type="button"
              aria-pressed={kind === tab.kind}
              onClick={() => setKind(tab.kind)}
              className={cn(
                'h-11 rounded-full px-4 text-label transition-colors focus-visible:rounded-full',
                kind === tab.kind && 'bg-story text-story-foreground',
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
      ) : !inbox.data || stories.loading ? (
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
        <div className="space-y-3">
          {groupInboxByStory(entries, stories.stories).map(
            ({ storyId, entries: list }) => (
              <StoryFolder
                key={storyId ?? 'none'}
                story={storyId == null ? null : stories.stories.get(storyId)!}
                color={storyId == null ? undefined : stories.colors.get(storyId)}
                project={project}
                add={false}
                summary={folderSummary(list)}
                onOpenStory={() => openItem.open(storyId!, 'comments')}
              >
                <ul className="divide-y divide-border">
                  {list.map((entry) => (
                    <li key={entry.item.id}>
                      <EntryRow
                        entry={entry}
                        kind={kind}
                        fresh={isNew(entry)}
                        onOpen={() => open(entry)}
                        onReply={waitingFor(entry) ? () => reply(entry) : undefined}
                      />
                    </li>
                  ))}
                </ul>
              </StoryFolder>
            ),
          )}
        </div>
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
