import Link from 'next/link';

import {
  fieldString,
  identityDisplayName,
  limitBoardStories,
  type BoardStory,
  type SprintProgressCategory,
} from '@core/domain';
import type { SprintData } from '@/features/sprint/use-sprint-data';
import { STATE_DOT_CLASS } from '@/features/work-items/state-dot';
import { StoryFolder } from '@/features/work-items/story-folder';
import { WorkItemRow } from '@/features/work-items/work-item-row';
import { tasksAndHoursLeft } from '@/features/work-items/work-item-visuals';
import { useStoryColors, type ItemFocus } from '@/hooks';
import { cn } from '@/lib/utils';

/** The list stays short; the full one lives in Search. */
const OPEN_WORK_LIMIT = 20;

/** What's being worked on comes first. */
const OPEN_COLUMNS: SprintProgressCategory[] = ['inProgress', 'proposed', 'resolved'];

const LABELS = {
  completed: 'done',
  resolved: 'resolved',
  inProgress: 'in progress',
  proposed: 'not started',
};

/** How far the items are, then the ones still open, by User Story. */
export function SprintItems({
  data: { board, openWork, breakdown, typeLookup, stateLookup },
  project,
  isMemberView,
  onOpen,
}: {
  data: SprintData;
  project: string;
  isMemberView: boolean;
  onOpen: (id: number, focus?: ItemFocus) => void;
}) {
  const total = breakdown.reduce((sum, { count }) => sum + count, 0);
  // Done first, so the bar fills from the start.
  const slices = [...breakdown].reverse();
  const done = total - openWork.length;
  const all = new Map(board.stories.map((group) => [group.id, group]));
  const folders = limitBoardStories(board.stories, OPEN_COLUMNS, OPEN_WORK_LIMIT);
  const colors = useStoryColors(
    board.stories.flatMap(({ id, story }) => (id != null && story ? [id] : [])),
  );
  const openItems = ({ cells }: BoardStory) =>
    OPEN_COLUMNS.flatMap((column) => cells[column]);

  return (
    <section aria-labelledby="sprint-items-heading" className="space-y-2.5">
      <div className="space-y-3 rounded-xl bg-card px-card py-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 id="sprint-items-heading" className="text-heading">
            Tasks
          </h2>
          {total > 0 ? (
            <p className="text-meta text-muted-foreground tabular-nums">
              {done} of {total} done
            </p>
          ) : null}
        </div>
        {total > 0 ? (
          <div
            role="img"
            aria-label={slices
              .map(({ category, count }) => `${count} ${LABELS[category]}`)
              .join(', ')}
            className="flex h-2 gap-0.5"
          >
            {slices.map(({ category, count }) => (
              <span
                key={category}
                className={cn(
                  'min-w-1 basis-0 first:rounded-s-sm last:rounded-e-sm',
                  STATE_DOT_CLASS[category],
                )}
                style={{ flexGrow: count }}
              />
            ))}
          </div>
        ) : null}
        {openWork.length === 0 ? (
          <p className="text-meta text-muted-foreground">
            {total > 0
              ? 'Everything here is done. Nice.'
              : 'No tasks in this sprint yet. Tasks you add to it show up here.'}
          </p>
        ) : null}
      </div>
      {folders.map((group) => {
        const whole = all.get(group.id) ?? group;
        return (
          <StoryFolder
            key={group.id ?? 'none'}
            story={group.story}
            color={group.id == null ? undefined : colors.get(group.id)}
            project={project}
            summary={tasksAndHoursLeft(openItems(whole).length, whole.remainingHours)}
            onOpenStory={() => onOpen(group.id!, 'comments')}
          >
            <ul className="divide-y divide-border">
              {openItems(group).map((item) => (
                <li key={item.id} className="flex">
                  <WorkItemRow
                    plain
                    item={item}
                    typeLookup={typeLookup}
                    stateLookup={stateLookup}
                    meta={[
                      fieldString(item, 'System.State'),
                      // Whose it is only matters when several people are listed.
                      isMemberView
                        ? ''
                        : identityDisplayName(item.fields?.['System.AssignedTo']) ||
                          'Unassigned',
                    ]}
                    onOpen={onOpen}
                    className="pe-4"
                  />
                </li>
              ))}
            </ul>
          </StoryFolder>
        );
      })}
      {openWork.length > OPEN_WORK_LIMIT ? (
        <p className="px-4 py-1 text-meta text-muted-foreground">
          Showing {OPEN_WORK_LIMIT} of {openWork.length} open.{' '}
          <Link href="/search" className="font-semibold text-action underline">
            See all in Search
          </Link>
        </p>
      ) : null}
    </section>
  );
}
