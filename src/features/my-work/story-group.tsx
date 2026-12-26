'use client';

import {
  fieldNumber,
  fieldString,
  type MyWorkGroup,
  type WorkItemTypeLookup,
} from '@core/domain';
import { CommentIcon, StoryIcon } from '@/components/icons';
import { TaskRow, type TaskRowActions } from '@/features/my-work/task-row';

/** One User Story with my not-started tasks under it. */
export function StoryGroup({
  group,
  typeLookup,
  showSprint = false,
  ...actions
}: {
  group: MyWorkGroup;
  typeLookup: WorkItemTypeLookup;
  /** Names each item's sprint, for lists that mix several. */
  showSprint?: boolean;
} & TaskRowActions) {
  const { story, items } = group;
  const title = story ? fieldString(story, 'System.Title') || 'Untitled' : '';
  const comments = story ? (fieldNumber(story, 'System.CommentCount') ?? 0) : 0;

  return (
    <section
      aria-label={story ? title : 'No User Story'}
      className="overflow-hidden rounded-xl bg-card"
    >
      {story?.id != null ? (
        <button
          type="button"
          onClick={() => actions.onComment(story.id!)}
          aria-label={`Comment on ${fieldString(story, 'System.WorkItemType')}: ${title}. ${comments} comment${comments === 1 ? '' : 's'}`}
          className="flex min-h-12 w-full items-center gap-2.5 px-4 text-left text-sm font-bold focus-visible:rounded-xl focus-visible:ring-offset-0 focus-visible:ring-inset"
        >
          <StoryIcon className="size-[18px] shrink-0" />
          <span dir="auto" className="min-w-0 flex-1 truncate">
            {title}
          </span>
          <span className="flex shrink-0 items-center gap-1.5 text-action tabular-nums">
            <CommentIcon className="size-5" />
            {comments}
          </span>
        </button>
      ) : null}
      <ul
        className={
          story
            ? 'divide-y divide-border border-t border-border'
            : 'divide-y divide-border'
        }
      >
        {items.map((item) => (
          <li key={item.id}>
            <TaskRow
              item={item}
              typeLookup={typeLookup}
              showSprint={showSprint}
              {...actions}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
