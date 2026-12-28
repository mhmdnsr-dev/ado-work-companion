'use client';

import {
  iterationLabel,
  type MyWorkFolder,
  type WorkItemStateLookup,
  type WorkItemTypeLookup,
} from '@core/domain';
import { TaskCard, type TaskActions } from '@/features/my-work/task-card';
import { StoryFolder } from '@/features/work-items/story-folder';
import { tasksAndHoursLeft } from '@/features/work-items/work-item-visuals';

/** One User Story with my tasks, a card each. */
export function TaskFolder({
  folder,
  color,
  project,
  typeLookup,
  stateLookup,
  showSprint = false,
  leftover,
  onCommentStory,
  ...actions
}: {
  folder: MyWorkFolder;
  color?: number;
  project: string;
  typeLookup: WorkItemTypeLookup;
  stateLookup?: WorkItemStateLookup;
  /** Names each item's sprint, for lists that mix several. */
  showSprint?: boolean;
  /** Items to mark as left over from the sprint that just ended. */
  leftover?: ReadonlySet<number>;
  /** Opens a task with the comment box on its User Story. */
  onCommentStory: (id: number) => void;
} & TaskActions) {
  const { story, items, current, hours } = folder;

  return (
    <StoryFolder
      story={story}
      color={color}
      project={project}
      separate
      summary={tasksAndHoursLeft(items.length, hours)}
      onOpenStory={() =>
        current ? onCommentStory(current.id!) : actions.onComment(story!.id!)
      }
    >
      {/* Started tasks first and resolved ones last, as `buildMyWork` gives them. */}
      <ul aria-label="Tasks" className="space-y-1.5">
        {items.map((item) => (
          <li key={item.id}>
            <TaskCard
              item={item}
              typeLookup={typeLookup}
              stateLookup={stateLookup}
              sprint={
                showSprint
                  ? iterationLabel(item)
                  : leftover?.has(item.id!)
                    ? `From ${iterationLabel(item)}`
                    : ''
              }
              {...actions}
            />
          </li>
        ))}
      </ul>
    </StoryFolder>
  );
}
