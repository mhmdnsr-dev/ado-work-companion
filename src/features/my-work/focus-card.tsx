'use client';

import { ChevronDown } from 'lucide-react';

import { fieldNumber, fieldString, type WorkItemStateLookup } from '@core/domain';
import type { WorkItem } from '@core/types';
import { ClockIcon, CommentIcon, StoryIcon } from '@/components/icons';
import { hasHourFields } from '@/features/work-items/use-work-item-update';
import { HoursMeter } from '@/features/work-items/hours-meter';
import { Nudge } from '@/features/work-items/nudge';
import { formatHours } from '@/features/work-items/work-item-visuals';

function commentLabel(item: WorkItem): string {
  const count = fieldNumber(item, 'System.CommentCount') ?? 0;
  return `${count} comment${count === 1 ? '' : 's'}`;
}

/** A task in progress, with its daily actions one tap away. */
export function FocusCard({
  item,
  story,
  stateLookup,
  onOpen,
  onComment,
  onCommentStory,
  onChangeState,
  onLogTime,
}: {
  item: WorkItem;
  story: WorkItem | null;
  stateLookup?: WorkItemStateLookup;
  onOpen: (id: number) => void;
  onComment: (id: number) => void;
  /** Opens this item with the comment box set to its story. */
  onCommentStory: (id: number) => void;
  onChangeState: (item: WorkItem) => void;
  onLogTime: (item: WorkItem) => void;
}) {
  const id = item.id!;
  const title = fieldString(item, 'System.Title') || 'Untitled';
  const state = fieldString(item, 'System.State');
  const remaining = fieldNumber(item, 'Microsoft.VSTS.Scheduling.RemainingWork');
  const storyTitle = story ? fieldString(story, 'System.Title') || 'Untitled' : '';
  const logsHours = hasHourFields(item);

  return (
    <article
      aria-label={title}
      className="flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-primary text-primary-foreground"
    >
      {story?.id != null ? (
        <button
          type="button"
          onClick={() => onCommentStory(id)}
          aria-label={`Comment on ${fieldString(story, 'System.WorkItemType')}: ${storyTitle}. ${commentLabel(story)}`}
          className="flex min-h-12.5 items-center gap-2.5 bg-story ps-4.5 pe-4 text-left text-sm font-bold text-story-foreground [--icon-cut:var(--story)] focus-visible:rounded-t-[1.75rem] focus-visible:rounded-b-none focus-visible:ring-offset-0 focus-visible:ring-inset"
        >
          <StoryIcon className="size-[18px] shrink-0" />
          <span className="min-w-0 flex-1 truncate">{storyTitle}</span>
          <CommentIcon className="size-5 shrink-0" />
          <span className="tabular-nums">
            {fieldNumber(story, 'System.CommentCount') ?? 0}
          </span>
        </button>
      ) : null}

      <div className="flex flex-1 flex-col gap-3 p-4 pt-3.5 [--icon-cut:var(--primary-soft)] [&_:focus-visible]:ring-primary-foreground [&_:focus-visible]:ring-offset-primary">
        <div className="flex min-h-11 items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onChangeState(item)}
            aria-label={`State: ${state}. Change`}
            className="flex h-11 min-w-0 items-center gap-1.5 rounded-full bg-primary-soft ps-4 pe-3 text-sm font-bold focus-visible:rounded-full"
          >
            <span className="truncate">{state}</span>
            <ChevronDown className="size-4 shrink-0" strokeWidth={2.5} aria-hidden />
          </button>
          {!logsHours ? null : remaining == null ? (
            <p className="shrink-0 text-sm font-semibold">No estimate</p>
          ) : (
            <p className="flex shrink-0 items-baseline gap-1.5 text-sm font-semibold">
              <span className="text-[2.625rem] leading-10 font-extrabold tracking-tight tabular-nums">
                {formatHours(remaining)}
              </span>
              h left
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpen(id)}
          aria-label={`Open ${fieldString(item, 'System.WorkItemType')} ${id}: ${title}`}
          className="flex min-h-11 flex-1 items-start text-left"
        >
          <span
            dir="auto"
            className="line-clamp-3 text-xl leading-6.5 font-bold break-words"
          >
            {title}
          </span>
        </button>

        {logsHours ? <HoursMeter item={item} onPrimary /> : null}

        <Nudge
          item={item}
          stateLookup={stateLookup}
          onMove={() => onChangeState(item)}
          onLogTime={() => onLogTime(item)}
          onComment={() => onComment(id)}
        />

        <div className="flex gap-2">
          {logsHours ? (
            <button
              type="button"
              onClick={() => onLogTime(item)}
              className="flex h-13 flex-1 items-center justify-center gap-2 rounded-full bg-primary-foreground text-base font-bold text-primary [--icon-cut:var(--primary-foreground)] focus-visible:rounded-full"
            >
              <ClockIcon className="size-5" />
              Log time
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => onComment(id)}
            aria-label={`Comment on this item. ${commentLabel(item)}`}
            className={
              logsHours
                ? 'grid size-13 shrink-0 place-items-center rounded-full bg-primary-soft focus-visible:rounded-full'
                : 'flex h-13 flex-1 items-center justify-center gap-2 rounded-full bg-primary-soft font-bold focus-visible:rounded-full'
            }
          >
            <CommentIcon className="size-6" />
            {logsHours ? null : 'Comment'}
          </button>
        </div>
      </div>
    </article>
  );
}
