import type {
  BoardStory,
  SprintBoard,
  WorkItemStateLookup,
  WorkItemTypeLookup,
} from '@core/domain';
import { BoardCard, type BoardCardActions } from '@/features/sprint/board-card';
import { COLUMN_LABELS } from '@/features/sprint/board-columns';
import { boardStoryName, StoryHours } from '@/features/sprint/board-story';
import { StateDot } from '@/features/work-items/state-dot';
import { StoryFolder } from '@/features/work-items/story-folder';
import { tasksAndHoursLeft } from '@/features/work-items/work-item-visuals';

/** Wide screens: every column side by side, one folder per User Story. */
export function BoardLanes({
  board,
  stories,
  colors,
  project,
  typeLookup,
  stateLookup,
  showOwner,
  mine,
  actions,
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
  mine: boolean;
  actions: BoardCardActions;
  onOpenStory: (id: number) => void;
}) {
  const grid = {
    gridTemplateColumns: `repeat(${board.columns.length}, minmax(0, 1fr))`,
  };
  return (
    <div className="space-y-4">
      {/* Stays under the top bar, so every story's columns keep their names. */}
      <div
        className="sticky top-14 z-sticky grid gap-3 bg-background px-3.5 py-2 text-label"
        style={grid}
      >
        {board.columns.map((category) => (
          <h2 key={category} className="flex items-center gap-2 px-1">
            <StateDot category={category} />
            {COLUMN_LABELS[category]}
            <span className="font-normal text-muted-foreground tabular-nums">
              {board.counts[category]}
            </span>
          </h2>
        ))}
      </div>
      {stories.map((group) => (
        <StoryFolder
          key={group.id ?? 'none'}
          story={group.story}
          name={boardStoryName(group)}
          color={group.id == null ? undefined : colors.get(group.id)}
          project={project}
          summary={tasksAndHoursLeft(
            Object.values(group.cells).flat().length,
            group.remainingHours,
          )}
          onOpenStory={() => onOpenStory(group.id!)}
          extra={<StoryHours group={group} inline className="mx-3 w-60 shrink-0" />}
        >
          <div className="grid items-start gap-3 p-2.5" style={grid}>
            {board.columns.map((category) =>
              group.cells[category].length > 0 ? (
                <ul
                  key={category}
                  aria-label={COLUMN_LABELS[category]}
                  className="space-y-2"
                >
                  {group.cells[category].map((item) => (
                    <li
                      key={item.id}
                      className="overflow-hidden rounded-lg bg-muted [--icon-cut:var(--muted)]"
                    >
                      <BoardCard
                        item={item}
                        typeLookup={typeLookup}
                        stateLookup={stateLookup}
                        showOwner={showOwner}
                        mine={mine}
                        {...actions}
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                <span key={category} aria-hidden />
              ),
            )}
          </div>
        </StoryFolder>
      ))}
    </div>
  );
}
