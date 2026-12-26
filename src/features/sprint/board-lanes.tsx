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

/** Wide screens: every column side by side, one row per User Story. */
export function BoardLanes({
  board,
  stories,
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
  project: string;
  typeLookup: WorkItemTypeLookup;
  stateLookup?: WorkItemStateLookup;
  showOwner: boolean;
  mine: boolean;
  actions: BoardCardActions;
  onOpenStory: (id: number) => void;
}) {
  const grid = {
    gridTemplateColumns: `minmax(0, 1fr) repeat(${board.columns.length}, minmax(0, 1.1fr))`,
  };
  return (
    <div className="space-y-3">
      <div className="grid gap-3 px-1 text-sm font-bold" style={grid}>
        <span className="text-muted-foreground">User Story</span>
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
          className="grid items-start gap-3"
          style={grid}
        >
          <div className="space-y-1">
            {group.story ? (
              <StoryHeading
                story={group.story}
                project={project}
                onOpen={onOpenStory}
                wrap
                className="px-1"
              />
            ) : (
              <p className="flex min-h-12 items-center px-1 text-sm font-bold">
                {boardStoryName(group)}
              </p>
            )}
            <StoryHours group={group} className="px-1" />
            {group.story ? (
              <AddTask story={group.story} project={project} label className="-ms-2" />
            ) : null}
          </div>
          {board.columns.map((category) =>
            group.cells[category].length > 0 ? (
              <ul
                key={category}
                aria-label={COLUMN_LABELS[category]}
                className="divide-y divide-border overflow-hidden rounded-xl bg-card"
              >
                {group.cells[category].map((item) => (
                  <li key={item.id}>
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
              <div
                key={category}
                aria-hidden
                className="h-full min-h-20 rounded-xl border border-dashed border-border"
              />
            ),
          )}
        </section>
      ))}
    </div>
  );
}
