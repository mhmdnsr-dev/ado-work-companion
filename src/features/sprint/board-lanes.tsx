import type {
  BoardStory,
  SprintBoard,
  WorkItemStateLookup,
  WorkItemTypeLookup,
} from '@core/domain';
import { BoardCard, type BoardCardActions } from '@/features/sprint/board-card';
import { COLUMN_LABELS } from '@/features/sprint/board-columns';
import { boardStoryName, StoryHours } from '@/features/sprint/board-story';
import { AddTask } from '@/features/work-items/add-task';
import { StateDot } from '@/features/work-items/state-dot';
import { StoryHeading } from '@/features/work-items/story-heading';

/** Wide screens: every column side by side, one panel per User Story. */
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
        className="sticky top-14 z-sticky grid gap-3 bg-background px-3 py-2 text-label"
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
        <section
          key={group.id ?? 'none'}
          aria-label={boardStoryName(group)}
          data-tone={group.id == null ? undefined : colors.get(group.id)}
          className="overflow-hidden rounded-xl bg-tone-soft [--icon-cut:var(--tone-soft)]"
        >
          <div className="flex min-h-14 items-center gap-4 pe-2">
            {group.story ? (
              <StoryHeading
                story={group.story}
                color={colors.get(group.story.id!)}
                project={project}
                onOpen={onOpenStory}
                add={false}
                className="min-w-0 flex-1"
              />
            ) : (
              <p className="min-w-0 flex-1 px-4 font-semibold">{boardStoryName(group)}</p>
            )}
            <StoryHours group={group} inline className="w-60 shrink-0" />
            {group.story ? <AddTask story={group.story} project={project} label /> : null}
          </div>
          <div className="grid items-start gap-3 p-3 pt-1" style={grid}>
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
                      className="overflow-hidden rounded-lg bg-card [--icon-cut:var(--card)]"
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
        </section>
      ))}
    </div>
  );
}
