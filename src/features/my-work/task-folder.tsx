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
import { tasksAndHoursLeft } from '@/features/work-items/work-item-visuals';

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
  const categoryOf = (item: WorkItem) => workItemStateCategory(item, stateLookup);
  const started = (item: WorkItem) => categoryOf(item) !== 'proposed';
  // In the order `buildMyWork` gives them. Work in progress needs no heading.
  const parts = [
    { title: '', items: items.filter((item) => categoryOf(item) === 'inProgress') },
    { title: 'Up next', items: items.filter((item) => !started(item)) },
    { title: 'Resolved', items: items.filter((item) => categoryOf(item) === 'resolved') },
  ].filter((part) => part.items.length > 0);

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
      {parts.map((part) => (
        <div key={part.title} className="border-border not-first:border-t">
          {part.title && !showSprint ? (
            <h3 className="px-4 pt-3 text-label text-muted-foreground">{part.title}</h3>
          ) : null}
          <ul aria-label={part.title || 'In progress'} className="divide-y divide-border">
            {part.items.map((item) => (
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
        </div>
      ))}
    </StoryFolder>
  );
}
