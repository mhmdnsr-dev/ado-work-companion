'use client';

import {
  iterationLabel,
  workItemStateCategory,
  type MyWorkFolder,
  type WorkItemStateLookup,
  type WorkItemTypeLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { BusyTask } from '@/features/my-work/busy-task';
import { CurrentTask } from '@/features/my-work/current-task';
import { TaskRow, type TaskRowActions } from '@/features/my-work/task-row';
import { Nudge } from '@/features/work-items/nudge';
import { StoryFolder } from '@/features/work-items/story-folder';
import { tasksAndHoursLeft } from '@/features/work-items/work-item-visuals';

/** One User Story with my tasks. Only one task on the whole screen is large. */
export function TaskFolder({
  folder,
  large,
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
  /** The task I'm on, if it's in here (`MyWork.current`). */
  large?: WorkItem | null;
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
} & TaskRowActions) {
  const { story, items, current, hours } = folder;
  const categoryOf = (item: WorkItem) => workItemStateCategory(item, stateLookup);

  return (
    <StoryFolder
      story={story}
      color={color}
      project={project}
      summary={tasksAndHoursLeft(items.length, hours)}
      onOpenStory={() =>
        current ? onCommentStory(current.id!) : actions.onComment(story!.id!)
      }
    >
      {/* Started tasks first and resolved ones last, as `buildMyWork` gives them. */}
      <ul aria-label="Tasks" className="divide-y divide-border">
        {items.map((item) => {
          const category = categoryOf(item);
          const shared = { item, typeLookup, stateLookup, ...actions };
          // While selecting, every task is a row to tick.
          if (item === large && !actions.selection.active)
            return (
              <li key={item.id}>
                <CurrentTask {...shared} />
              </li>
            );
          return (
            <li key={item.id}>
              {category === 'inProgress' && !actions.selection.active ? (
                <BusyTask {...shared} />
              ) : (
                <TaskRow
                  {...shared}
                  sprint={
                    showSprint
                      ? iterationLabel(item)
                      : leftover?.has(item.id!)
                        ? `From ${iterationLabel(item)}`
                        : ''
                  }
                />
              )}
              {category !== 'proposed' && !actions.selection.active ? (
                <Nudge
                  item={item}
                  stateLookup={stateLookup}
                  onMove={() => actions.onChangeState(item.id!)}
                  onLogTime={() => actions.onLogTime(item.id!)}
                  onComment={() => actions.onComment(item.id!)}
                  className="mx-3 mb-3"
                />
              ) : null}
            </li>
          );
        })}
      </ul>
    </StoryFolder>
  );
}
