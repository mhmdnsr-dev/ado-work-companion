'use client';

import {
  iterationLabel,
  workItemStateCategory,
  type MyWorkFolder,
  type WorkItemStateLookup,
  type WorkItemTypeLookup,
} from '@core/domain';
import type { WorkItem } from '@core/types';
import { CurrentTask } from '@/features/my-work/current-task';
import { TaskRow, type TaskRowActions } from '@/features/my-work/task-row';
import { Nudge } from '@/features/work-items/nudge';
import { StoryFolder } from '@/features/work-items/story-folder';
import { formatHours } from '@/features/work-items/work-item-visuals';

export function tasksAndHoursLeft(count: number, hours: number): string {
  const tasks = `${count} task${count === 1 ? '' : 's'}`;
  return hours > 0 ? `${tasks}, ${formatHours(hours)} h left` : tasks;
}

/** One User Story with my tasks: the one I'm on in full, the rest as rows. */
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
} & TaskRowActions) {
  const { story, items, current, hours } = folder;
  // While selecting, every task is a row to tick.
  const expanded = actions.selection.active ? null : current;
  const started = (item: WorkItem) => {
    const category = workItemStateCategory(item, stateLookup);
    return category === 'inProgress' || category === 'resolved';
  };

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
      <ul className="divide-y divide-border">
        {items.map((item) => (
          <li key={item.id}>
            {item === expanded ? (
              <CurrentTask item={item} stateLookup={stateLookup} {...actions} />
            ) : (
              <>
                <TaskRow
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
                {started(item) && !actions.selection.active ? (
                  <Nudge
                    item={item}
                    stateLookup={stateLookup}
                    onMove={() => actions.onChangeState(item.id!)}
                    onLogTime={() => actions.onLogTime(item.id!)}
                    onComment={() => actions.onComment(item.id!)}
                    className="mx-3 mb-3"
                  />
                ) : null}
              </>
            )}
          </li>
        ))}
      </ul>
    </StoryFolder>
  );
}
