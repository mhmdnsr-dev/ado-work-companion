'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { FolderKanban, Users } from 'lucide-react';

import { adoQueryKeys } from '@core/constants';
import { sprintDay } from '@core/domain';
import type { TeamSettingsIteration } from '@core/types';
import { useConnection } from '@/components/providers';
import { EmptyState, ErrorState } from '@/components/shared/states';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SprintBoardView } from '@/features/sprint/sprint-board';
import { SprintProgress } from '@/features/sprint/sprint-progress';
import { SprintScopeBar } from '@/features/sprint/sprint-scope-bar';
import {
  SprintViewSwitch,
  type SprintViewName,
} from '@/features/sprint/sprint-view-switch';
import { useSprintData } from '@/features/sprint/use-sprint-data';
import { useSprintScope } from '@/features/sprint/use-sprint-scope';
import { OpenItemSheet } from '@/features/work-items/open-item-sheet';
import { useLaunchAction, useOpenItem } from '@/hooks';
import { afterClosing, currentEntry } from '@/lib/back-stack';

/** "day 8 of 14 · ends Dec 22". ADO keeps a sprint "current" after it has ended. */
function sprintDates({ attributes }: TeamSettingsIteration): string {
  const { startDate, finishDate } = attributes ?? {};
  if (!finishDate) return 'no dates set';
  const now = new Date();
  // Date-only values: read them as UTC, or they show a day early west of it.
  const format = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const finish = format.format(new Date(finishDate)).replaceAll(' ', '\u00a0');
  const today = sprintDay({ now, startDate, finishDate });
  if (today) return `day ${today.day} of ${today.total} · ends ${finish}`;
  return new Date(finishDate) < now
    ? `ended ${finish}`
    : `${startDate ? `${format.format(new Date(startDate))} – ` : 'ends '}${finish}`;
}

export function SprintPanel() {
  const { hydrated } = useConnection();
  const queryClient = useQueryClient();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const openItem = useOpenItem();
  const forDaysOff = useLaunchAction() === 'days-off';
  const [showDaysOff, setShowDaysOff] = useState(forDaysOff);
  const daysOffShown = useCallback(() => setShowDaysOff(false), []);
  const scope = useSprintScope(forDaysOff);
  const { organization, project, team, teams, teamsQuery, findingTeam } = scope;
  const view: SprintViewName =
    searchParams.get('view') === 'progress' ? 'progress' : 'board';
  const data = useSprintData(scope, view === 'progress');
  const { sprintQuery, itemsQuery, burndownQuery, currentSprint } = data;

  /** Waits for the board only. The charts and other screens catch up on their own. */
  async function refresh() {
    void queryClient.invalidateQueries({ queryKey: adoQueryKeys.workItems.all });
    void queryClient.invalidateQueries({
      queryKey: adoQueryKeys.dashboard.burndown(organization, project, team),
    });
    await queryClient.invalidateQueries({
      queryKey: adoQueryKeys.dashboard.sprintItems(organization, project, team),
    });
  }

  function changeView(next: SprintViewName) {
    const params = new URLSearchParams(searchParams.toString());
    if (next === 'board') params.delete('view');
    else params.set('view', next);
    const query = params.toString();
    afterClosing(() =>
      window.history.replaceState(
        currentEntry(),
        '',
        query ? `${pathname}?${query}` : pathname,
      ),
    );
  }

  if (!hydrated) {
    return <Skeleton className="h-72 w-full rounded-xl" />;
  }

  if (!project) {
    return (
      <Alert>
        <FolderKanban className="size-4" />
        <AlertTitle>Choose a project for your sprint</AlertTitle>
        <AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <span>The sprint view needs a project and a team with a current sprint.</span>
          <Button asChild className="touch-target h-11 shrink-0">
            <Link href="/settings">Open Settings</Link>
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {currentSprint && team ? (
        <p className="px-1 text-meta text-muted-foreground md:-mt-4 md:px-0">
          <span className="font-semibold text-foreground">{currentSprint.name}</span> ·{' '}
          {sprintDates(currentSprint)}
          {/* The button that picks these is only an icon on phones. */}
          <span className="md:hidden">
            {teams.length > 1 ? ` · ${team}` : ''}
            {scope.isMemberView && !scope.isMe ? ` · ${scope.memberLabel}` : ''}
          </span>
        </p>
      ) : null}

      {/* What it shows and whose, in one row above everything it filters. */}
      <SprintViewSwitch view={view} onChange={changeView} scope={scope}>
        <SprintScopeBar
          scope={scope}
          refreshing={itemsQuery.isFetching || burndownQuery.isFetching}
          onRefresh={() => {
            void sprintQuery.refetch();
            void refresh();
            void scope.membersQuery.refetch();
          }}
        />
      </SprintViewSwitch>

      {teamsQuery.isError ? (
        <ErrorState
          title="Could not load teams"
          error={teamsQuery.error}
          onRetry={() => void teamsQuery.refetch()}
          retrying={teamsQuery.isFetching}
        />
      ) : null}

      {!teamsQuery.isLoading && teams.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No teams in this project"
          description="Sprints belong to teams. Add a team in Azure DevOps project settings."
        />
      ) : null}

      {/* Without the list, the team may be one that is gone. */}
      {team && !teamsQuery.isPending && !sprintQuery.isLoading && !currentSprint ? (
        <Alert>
          <AlertTitle>No current sprint</AlertTitle>
          <AlertDescription>
            This team has no iteration marked as current. Set a current sprint in Azure
            DevOps, then refresh.
          </AlertDescription>
        </Alert>
      ) : null}

      {itemsQuery.isError ? (
        <ErrorState
          title="Could not load the sprint"
          error={itemsQuery.error}
          onRetry={() => void itemsQuery.refetch()}
          retrying={itemsQuery.isFetching}
        />
      ) : null}

      {findingTeam || (team && (sprintQuery.isLoading || itemsQuery.isLoading)) ? (
        <div className="space-y-3">
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      ) : null}

      {itemsQuery.isSuccess ? (
        view === 'board' ? (
          <SprintBoardView
            // A new scope starts again from its top.
            key={`${team}::${scope.memberKey}`}
            data={data}
            scope={scope}
            onUpdated={refresh}
          />
        ) : (
          <SprintProgress
            data={data}
            scope={scope}
            onOpen={openItem.open}
            showDaysOff={showDaysOff}
            onDaysOffShown={daysOffShown}
          />
        )
      ) : null}

      <OpenItemSheet project={project} onChanged={() => void refresh()} />
    </div>
  );
}
