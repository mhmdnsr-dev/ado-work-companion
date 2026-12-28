'use client';

import {
  identityDisplayName,
  type BoardStory,
  type SprintBoard,
  type WorkItemStateLookup,
  type WorkItemTypeLookup,
} from '@core/domain';
import { COLUMN_LABELS } from '@/features/sprint/board-columns';
import { boardStoryName } from '@/features/sprint/board-story';
import { MapBlock } from '@/features/sprint/map-block';
import { StateDot } from '@/features/work-items/state-dot';
import { StoryHeading } from '@/features/work-items/story-heading';
import { cn } from '@/lib/utils';

/**
 * The whole sprint on a phone: a row per User Story, a column per state, and a
 * block per task. Titles are one tap away, in `MapPanel`.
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
  /** Only my own blocks are marked when they're stuck. */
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
        className="sticky top-[calc(--spacing(15)+env(safe-area-inset-top))] z-sticky -mx-page grid gap-1.5 bg-background px-5.5 py-2 text-center text-micro md:top-14 md:mx-0 md:px-2"
        style={grid}
      >
        {board.columns.map((category) => (
          <h2
            key={category}
            aria-label={`${COLUMN_LABELS[category]}, ${board.counts[category]}`}
          >
            <span className="flex items-center justify-center gap-1.5 text-heading tabular-nums">
              <StateDot category={category} className="size-2" />
              {board.counts[category]}
            </span>
            <span className="column-text">{COLUMN_LABELS[category]}</span>
          </h2>
        ))}
      </div>
      {stories.map((group) => {
        const color = group.id == null ? undefined : colors.get(group.id);
        return (
          <section
            key={group.id ?? 'none'}
            aria-label={boardStoryName(group)}
            data-tone={color}
            className={cn('rounded-xl bg-card p-2 pt-0.5', !color && 'tone-none')}
          >
            {group.story ? (
              <StoryHeading
                story={group.story}
                color={color}
                project={project}
                onOpen={onOpenStory}
                className="-mx-2"
              />
            ) : (
              <p className="flex min-h-control-md items-center px-1.5 text-item">
                {boardStoryName(group)}
              </p>
            )}
            <div className="grid gap-1.5" style={grid}>
              {board.columns.map((category) =>
                group.cells[category].length > 0 ? (
                  <ul
                    key={category}
                    aria-label={COLUMN_LABELS[category]}
                    className="space-y-1.5 rounded-md bg-background"
                  >
                    {group.cells[category].map((item) => (
                      <li key={item.id}>
                        <MapBlock
                          item={item}
                          category={category}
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
                ) : (
                  <span key={category} aria-hidden className="rounded-md bg-background" />
                ),
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
