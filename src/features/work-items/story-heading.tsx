import { fieldNumber, fieldString } from '@core/domain';
import type { WorkItem } from '@core/types';
import { CommentIcon, StoryIcon } from '@/components/icons';
import { AddTask } from '@/features/work-items/add-task';
import { cn } from '@/lib/utils';

/** A User Story above its tasks on the board, with an icon in its colour. Opens the story's comments; the + adds tasks. */
export function StoryHeading({
  story,
  project,
  onOpen,
  add = true,
  className,
}: {
  story: WorkItem;
  project: string;
  onOpen: (id: number) => void;
  /** The + at the end. */
  add?: boolean;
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
        className="flex min-h-control-md min-w-0 flex-1 items-center gap-2.5 py-1.5 ps-3 pe-2 text-left text-item focus-visible:rounded-xl focus-visible:ring-offset-0 focus-visible:ring-inset"
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-sm bg-tone-deep text-on-fill">
          <StoryIcon className="size-4" />
        </span>
        <span dir="auto" className="line-clamp-3 min-w-0 flex-1 break-words">
          {title}
        </span>
        <span className="flex shrink-0 items-center gap-1.5 text-label text-action tabular-nums">
          <CommentIcon className="size-5" />
          {comments}
        </span>
      </button>
      {add ? <AddTask story={story} project={project} /> : null}
    </div>
  );
}
