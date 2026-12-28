'use client';

import {
  boardRows,
  identityDisplayName,
  type BoardStory,
  type SprintBoard,
  type WorkItemStateLookup,
  type WorkItemTypeLookup,
} from '@core/domain';
import { COLUMN_LABELS } from '@/features/sprint/board-columns';
import { boardStoryName } from '@/features/sprint/board-story';
import { MapRow } from '@/features/sprint/map-row';
import { StateDot } from '@/features/work-items/state-dot';
import { StoryFolder } from '@/features/work-items/story-folder';
import { tasksAndHoursLeft } from '@/features/work-items/work-item-visuals';

/**
 * The sprint on a phone: a folder per User Story, a row per task with its title,
 * and a track under it that shows how far it is. A tap opens `MapPanel`.
 */
export function BoardMap({
  board,
  stories,
  colors,
  project,
  typeLookup,
  stateLookup,
  showOwner,
  mine,
  selectedId,
  onSelect,
  onOpenStory,
}: {
  board: SprintBoard;
  stories: BoardStory[];
  /** From `useStoryColors`. */
  colors: ReadonlyMap<number, number>;
  project: string;
  typeLookup: WorkItemTypeLookup;
  stateLookup?: WorkItemStateLookup;
  showOwner: boolean;
  /** Only my own tasks are marked when they're stuck. */
  mine: boolean;
  selectedId: number | null;
  onSelect: (id: number) => void;
  onOpenStory: (id: number) => void;
}) {
  const grid = {
    gridTemplateColumns: `repeat(${board.columns.length}, minmax(0, 1fr))`,
  };
  return (
    <div className="space-y-2.5">
      <div
        className="sticky top-[calc(--spacing(15)+env(safe-area-inset-top))] z-sticky -mx-page grid gap-1 bg-background px-7.5 py-1.5 text-center text-micro md:top-14 md:mx-0 md:px-4"
        style={grid}
      >
        {board.columns.map((category) => (
          <h2
            key={category}
            aria-label={`${COLUMN_LABELS[category]}, ${board.counts[category]}`}
          >
            <span className="flex items-center justify-center gap-1.5 text-heading tabular-nums">
              <StateDot category={category} />
              {board.counts[category]}
            </span>
            <span className="column-text">{COLUMN_LABELS[category]}</span>
          </h2>
        ))}
      </div>
      {stories.map((group) => {
        const rows = boardRows(group.cells);
        return (
          <StoryFolder
            key={group.id ?? 'none'}
            story={group.story}
            name={boardStoryName(group)}
            color={group.id == null ? undefined : colors.get(group.id)}
            project={project}
            summary={tasksAndHoursLeft(rows.length, group.remainingHours)}
            onOpenStory={() => onOpenStory(group.id!)}
          >
            <ul aria-label="Tasks" className="divide-y divide-border">
              {rows.map(({ item, category }) => (
                <li key={item.id}>
                  <MapRow
                    item={item}
                    category={category}
                    columns={board.columns}
                    typeLookup={typeLookup}
                    stateLookup={stateLookup}
                    owner={
                      showOwner
                        ? identityDisplayName(item.fields?.['System.AssignedTo'])
                        : undefined
                    }
                    mine={mine}
                    selected={item.id === selectedId}
                    onSelect={onSelect}
                  />
                </li>
              ))}
            </ul>
          </StoryFolder>
        );
      })}
    </div>
  );
}
