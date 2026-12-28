'use client';

import type { ReactNode } from 'react';

import { fieldNumber, fieldString } from '@core/domain';
import type { WorkItem } from '@core/types';
import { CommentIcon } from '@/components/icons';
import { StoryMark } from '@/components/shared/story-mark';
import { AddTask } from '@/features/work-items/add-task';
import { cn } from '@/lib/utils';

/** A User Story as a folder in its own colour, with what belongs to it inside. */
export function StoryFolder({
  story,
  color,
  project,
  summary,
  add = true,
  name = '',
  extra,
  separate = false,
  onOpenStory,
  opens = 'comments',
  children,
}: {
  story: WorkItem | null;
  /** From `useStoryColors`. */
  color?: number;
  project: string;
  /** What's inside, under the name: "2 tasks, 6.5 h left". */
  summary: string;
  /** The + for new tasks. With `extra` it has room for its words. */
  add?: boolean;
  /** Heading when the story is missing. Without one there is no heading. */
  name?: string;
  /** Beside the name, where there's room. */
  extra?: ReactNode;
  /** What's inside has cards of its own, so the folder adds none. */
  separate?: boolean;
  onOpenStory: () => void;
  /** What a tap on the name shows: the story's comments, or all of it. */
  opens?: 'comments' | 'story';
  children: ReactNode;
}) {
  if (story?.id == null)
    return (
      <section
        aria-label={name || 'No User Story'}
        className={cn('tone-none', !separate && 'overflow-hidden rounded-folder bg-card')}
      >
        {name ? (
          <div className="flex min-h-control-md flex-wrap items-center gap-x-4 px-4">
            <p className="min-w-0 flex-1 text-label break-words">{name}</p>
            {extra}
          </div>
        ) : null}
        {children}
      </section>
    );

  const title = fieldString(story, 'System.Title') || 'Untitled';
  const type = fieldString(story, 'System.WorkItemType');
  const comments = fieldNumber(story, 'System.CommentCount') ?? 0;
  return (
    <section
      aria-label={title}
      data-tone={color}
      className="rounded-folder bg-tone-soft p-1 pt-0 [--icon-cut:var(--tone-soft)]"
    >
      <div className="flex items-center">
        <button
          type="button"
          onClick={onOpenStory}
          aria-label={`${opens === 'story' ? 'Open' : 'Comment on'} ${type}: ${title}. ${comments} comment${comments === 1 ? '' : 's'}`}
          className="flex min-h-control-lg min-w-0 flex-1 items-center gap-2 py-2 ps-3 pe-1 text-left focus-visible:rounded-lg focus-visible:ring-offset-0 focus-visible:ring-inset"
        >
          <StoryMark color={color} />
          {/* With large text the count goes under the name, which needs the width. */}
          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2">
            <span className="min-w-[min(100%,--spacing(30))] flex-1">
              <span
                dir="auto"
                className="line-clamp-3 text-label break-words text-tone-text"
              >
                {title}
              </span>
              <span className="block text-micro text-muted-foreground tabular-nums">
                {summary}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5 text-label text-action tabular-nums">
              <CommentIcon className="size-5" />
              {comments > 0 ? comments : null}
            </span>
          </span>
        </button>
        {extra}
        {add ? <AddTask story={story} project={project} label={extra != null} /> : null}
      </div>
      <div
        className={cn(
          !separate && 'overflow-hidden rounded-lg bg-card [--icon-cut:var(--card)]',
        )}
      >
        {children}
      </div>
    </section>
  );
}
