import { fieldNumber, fieldString } from '@core/domain';
import type { WorkItem } from '@core/types';
import { CommentIcon, StoryIcon } from '@/components/icons';
import { AddTask } from '@/features/work-items/add-task';
import { cn } from '@/lib/utils';

/** A User Story above its tasks. Opens the story's comments; the + adds tasks. */
export function StoryHeading({
  story,
  project,
  onOpen,
  wrap = false,
  className,
}: {
  story: WorkItem;
  project: string;
  onOpen: (id: number) => void;
  /** For narrow columns: up to four lines, without the icon or the +. */
  wrap?: boolean;
  className?: string;
}) {
  const title = fieldString(story, 'System.Title') || 'Untitled';
  const comments = fieldNumber(story, 'System.CommentCount') ?? 0;
  return (
    <div className={cn('flex items-center', className)}>
      <button
        type="button"
        onClick={() => onOpen(story.id!)}
        aria-label={`Comment on ${fieldString(story, 'System.WorkItemType')}: ${title}. ${comments} comment${comments === 1 ? '' : 's'}`}
        className={cn(
          'flex min-h-12 min-w-0 flex-1 items-center gap-2.5 text-left text-sm font-bold focus-visible:rounded-xl focus-visible:ring-offset-0 focus-visible:ring-inset',
          wrap ? 'px-1' : 'ps-4 pe-2',
        )}
      >
        {wrap ? null : (
          <span className="grid size-8 shrink-0 place-items-center rounded-md bg-secondary">
            <StoryIcon className="size-4" />
          </span>
        )}
        <span
          dir="auto"
          className={cn('min-w-0 flex-1', wrap ? 'line-clamp-4 break-words' : 'truncate')}
        >
          {title}
        </span>
        <span className="flex shrink-0 items-center gap-1.5 text-action tabular-nums">
          <CommentIcon className="size-5" />
          {comments}
        </span>
      </button>
      {wrap ? null : <AddTask story={story} project={project} />}
    </div>
  );
}
