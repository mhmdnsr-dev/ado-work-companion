'use client';

import {
  fieldString,
  type MyWorkGroup,
  type WorkItemStateLookup,
  type WorkItemTypeLookup,
} from '@core/domain';
import { TaskRow, type TaskRowActions } from '@/features/my-work/task-row';
import { StoryHeading } from '@/features/work-items/story-heading';

/** One User Story with my not-started tasks under it. */
export function StoryGroup({
  group,
  project,
  typeLookup,
  stateLookup,
  showSprint = false,
  ...actions
}: {
  group: MyWorkGroup;
  project: string;
  typeLookup: WorkItemTypeLookup;
  stateLookup?: WorkItemStateLookup;
  /** Names each item's sprint, for lists that mix several. */
  showSprint?: boolean;
} & TaskRowActions) {
  const { story, items } = group;
  const title = story ? fieldString(story, 'System.Title') || 'Untitled' : '';

  return (
    <section
      aria-label={story ? title : 'No User Story'}
      className="overflow-hidden rounded-xl bg-card"
    >
      {story?.id != null ? (
        <StoryHeading story={story} project={project} onOpen={actions.onComment} />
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
              stateLookup={stateLookup}
              showSprint={showSprint}
              {...actions}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
