'use client';

import { useState } from 'react';
import { CircleCheck, ListChecks } from 'lucide-react';

import { limitBoardStories } from '@core/domain';
import { EmptyState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import type { BoardCardActions } from '@/features/sprint/board-card';
import { BoardLanes } from '@/features/sprint/board-lanes';
import { BoardMap } from '@/features/sprint/board-map';
import { StoryHours } from '@/features/sprint/board-story';
import { MapPanel } from '@/features/sprint/map-panel';
import type { SprintData } from '@/features/sprint/use-sprint-data';
import type { SprintScope } from '@/features/sprint/use-sprint-scope';
import { TemplateSheet } from '@/features/templates';
import { LogTimeSheet } from '@/features/work-items/log-time-sheet';
import { StateSheet } from '@/features/work-items/state-sheet';
import { useMediaQuery, useOpenItem, useStoryColors } from '@/hooks';
import { from } from '@/lib/screens';

/** Cards drawn at first, and per "Show more". Team sprints can hold hundreds. */
const PAGE = 60;

export function SprintBoardView({
  data,
  scope,
  onUpdated,
}: {
  data: SprintData;
  scope: SprintScope;
  onUpdated: () => Promise<void>;
}) {
  const { items, board, stateLookup, typeLookup, workSummary } = data;
  const { open } = useOpenItem();
  const lanes = useMediaQuery(from('xl'));
  const [pages, setPages] = useState(1);
  const [templates, setTemplates] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [action, setAction] = useState<{ kind: 'state' | 'log'; id: number } | null>(
    null,
  );

  const total = board.columns.reduce((sum, column) => sum + board.counts[column], 0);
  const stories = limitBoardStories(board.stories, board.columns, pages * PAGE);
  const hidden = total - pages * PAGE;
  const colors = useStoryColors(
    board.stories.flatMap(({ id, story }) => (id != null && story ? [id] : [])),
  );
  const selected = lanes
    ? undefined
    : stories
        .flatMap(({ cells }) => Object.values(cells).flat())
        .find((item) => item.id === selectedId);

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
          colors={colors}
          project={scope.project}
          typeLookup={typeLookup}
          stateLookup={stateLookup}
          showOwner={showOwner}
          mine={scope.isMe}
          actions={actions}
          onOpenStory={onOpenStory}
        />
      ) : (
        <BoardMap
          board={board}
          stories={stories}
          colors={colors}
          project={scope.project}
          typeLookup={typeLookup}
          stateLookup={stateLookup}
          showOwner={showOwner}
          mine={scope.isMe}
          selectedId={selected?.id ?? null}
          onSelect={(id) => setSelectedId(id === selected?.id ? null : id)}
          onOpenStory={onOpenStory}
        />
      )}

      {hidden > 0 ? (
        <Button
          type="button"
          variant="outline"
          className="self-center"
          onClick={() => setPages(pages + 1)}
        >
          Show more ({hidden} left)
        </Button>
      ) : null}

      {workSummary.completedHours + workSummary.remainingHours > 0 ? (
        <section
          aria-labelledby="so-far-heading"
          className="space-y-2.5 rounded-xl bg-card p-card"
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
          className="h-auto min-h-control-md w-full py-2 whitespace-normal md:w-auto md:self-center md:px-6"
          onClick={() => setTemplates(true)}
        >
          <ListChecks className="size-4.5" aria-hidden />
          Add tasks from a template
        </Button>
      ) : null}

      {selected ? (
        <>
          {/* Lets the last row scroll clear of the panel. */}
          <div aria-hidden className="h-44" />
          <MapPanel
            key={selected.id}
            item={selected}
            project={scope.project}
            stateLookup={stateLookup}
            showOwner={showOwner}
            mine={scope.isMe}
            onUpdated={onUpdated}
            onOpen={() => open(selected.id!)}
            onComment={() => open(selected.id!, 'comments')}
            onClose={() => {
              setSelectedId(null);
              document
                .querySelector<HTMLElement>(`[data-block="${selected.id}"]`)
                ?.focus({ preventScroll: true });
            }}
          />
        </>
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
