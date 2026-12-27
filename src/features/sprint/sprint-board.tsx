'use client';

import { useMemo, useState } from 'react';
import { CircleCheck, ListChecks } from 'lucide-react';

import {
  buildSprintBoard,
  limitBoardStories,
  type SprintProgressCategory,
} from '@core/domain';
import { EmptyState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { BoardCard, type BoardCardActions } from '@/features/sprint/board-card';
import { BoardColumnPicker, COLUMN_LABELS } from '@/features/sprint/board-columns';
import { BoardLanes } from '@/features/sprint/board-lanes';
import { boardStoryName, StoryHours } from '@/features/sprint/board-story';
import type { SprintData } from '@/features/sprint/use-sprint-data';
import type { SprintScope } from '@/features/sprint/use-sprint-scope';
import { TemplateSheet } from '@/features/templates';
import { LogTimeSheet } from '@/features/work-items/log-time-sheet';
import { StateSheet } from '@/features/work-items/state-sheet';
import { StoryHeading } from '@/features/work-items/story-heading';
import { useMediaQuery, useOpenItem } from '@/hooks';

/** Cards drawn at first, and per "Show more". Team sprints can hold hundreds. */
const PAGE = { column: 30, lanes: 60 };

export function SprintBoardView({
  data,
  scope,
  onUpdated,
}: {
  data: SprintData;
  scope: SprintScope;
  onUpdated: () => Promise<void>;
}) {
  const { items, scopedItems, parents, stateLookup, typeLookup, workSummary } = data;
  const { open } = useOpenItem();
  const lanes = useMediaQuery('(min-width: 1280px)');
  const [picked, setPicked] = useState<SprintProgressCategory | null>(null);
  const [pages, setPages] = useState(1);
  const [templates, setTemplates] = useState(false);
  const [action, setAction] = useState<{ kind: 'state' | 'log'; id: number } | null>(
    null,
  );

  const board = useMemo(
    () => buildSprintBoard({ items, scoped: scopedItems, parents, stateLookup }),
    [items, scopedItems, parents, stateLookup],
  );
  const total = board.columns.reduce((sum, column) => sum + board.counts[column], 0);

  // Open on what's being worked on, or else on the first column with something.
  const column =
    picked && board.columns.includes(picked)
      ? picked
      : board.counts.inProgress > 0
        ? 'inProgress'
        : (board.columns.find((category) => board.counts[category] > 0) ?? 'proposed');

  const visible = lanes ? board.columns : [column];
  const max = pages * (lanes ? PAGE.lanes : PAGE.column);
  const stories = limitBoardStories(board.stories, visible, max);
  const hidden = visible.reduce((sum, category) => sum + board.counts[category], 0) - max;

  const actionItem = items.find((item) => item.id === action?.id);
  const actions: BoardCardActions = {
    onOpen: (id) => open(id),
    onComment: (id) => open(id, 'comments'),
    onMove: (id) => setAction({ kind: 'state', id }),
    onLogTime: (id) => setAction({ kind: 'log', id }),
  };
  const onOpenStory = (id: number) => open(id, 'comments');
  const showOwner = !scope.isMemberView;

  return (
    <div className="flex flex-col gap-3">
      {total === 0 ? (
        <EmptyState
          icon={CircleCheck}
          title={
            scope.isMe ? 'Nothing of yours in this sprint' : 'Nothing in this sprint'
          }
          description={
            scope.isMemberView
              ? 'Tap Everyone to see the whole team.'
              : 'Tasks added to the sprint show up here.'
          }
        />
      ) : lanes ? (
        <BoardLanes
          board={board}
          stories={stories}
          project={scope.project}
          typeLookup={typeLookup}
          stateLookup={stateLookup}
          showOwner={showOwner}
          mine={scope.isMe}
          actions={actions}
          onOpenStory={onOpenStory}
        />
      ) : (
        <>
          <BoardColumnPicker
            board={board}
            column={column}
            onChange={(next) => {
              setPicked(next);
              setPages(1);
            }}
          />
          {stories.length === 0 ? (
            <p className="rounded-xl bg-card px-4 py-8 text-center text-muted-foreground">
              Nothing in {COLUMN_LABELS[column]}.
            </p>
          ) : null}
          {stories.map((group) => (
            <section
              key={group.id ?? 'none'}
              aria-label={boardStoryName(group)}
              className="overflow-hidden rounded-xl bg-card"
            >
              {group.story ? (
                <StoryHeading
                  story={group.story}
                  project={scope.project}
                  onOpen={onOpenStory}
                  prominent
                  className="bg-lane-head"
                />
              ) : (
                <p className="flex min-h-12 items-center bg-lane-head px-4 font-semibold">
                  {boardStoryName(group)}
                </p>
              )}
              <ul className="divide-y divide-border">
                {group.cells[column].map((item) => (
                  <li key={item.id}>
                    <BoardCard
                      item={item}
                      typeLookup={typeLookup}
                      stateLookup={stateLookup}
                      showOwner={showOwner}
                      mine={scope.isMe}
                      {...actions}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}

      {hidden > 0 ? (
        <Button
          type="button"
          variant="outline"
          className="touch-target h-11 self-center"
          onClick={() => setPages(pages + 1)}
        >
          Show more ({hidden} left)
        </Button>
      ) : null}

      {workSummary.completedHours + workSummary.remainingHours > 0 ? (
        <section
          aria-labelledby="so-far-heading"
          className="space-y-2.5 rounded-xl bg-card p-4"
        >
          <h2 id="so-far-heading" className="font-semibold">
            {scope.isMe ? 'Your sprint so far' : 'Sprint so far'}
          </h2>
          <StoryHours group={workSummary} />
        </section>
      ) : null}

      {scope.isMe ? (
        <Button
          type="button"
          variant="outline"
          className="h-12 w-full md:w-auto md:self-center md:px-6"
          onClick={() => setTemplates(true)}
        >
          <ListChecks className="size-4.5" aria-hidden />
          Add tasks from a template
        </Button>
      ) : null}

      {templates ? (
        <TemplateSheet project={scope.project} onClose={() => setTemplates(false)} />
      ) : null}
      {action && actionItem ? (
        action.kind === 'state' ? (
          <StateSheet
            item={actionItem}
            project={scope.project}
            onUpdated={onUpdated}
            onClose={() => setAction(null)}
          />
        ) : (
          <LogTimeSheet
            item={actionItem}
            project={scope.project}
            onUpdated={onUpdated}
            onClose={() => setAction(null)}
          />
        )
      ) : null}
    </div>
  );
}
