'use client';

import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { FolderKanban, Users } from 'lucide-react';

import { adoQueryKeys } from '@core/constants';
import { useConnection } from '@/components/providers';
import { EmptyState, ErrorState } from '@/components/shared/states';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SprintBurndownCard } from '@/features/sprint/sprint-burndown-card';
import { SprintMemberDetails } from '@/features/sprint/sprint-member-details';
import { SprintOpenWork } from '@/features/sprint/sprint-open-work';
import { SprintScopeBar } from '@/features/sprint/sprint-scope-bar';
import { SprintStateBar } from '@/features/sprint/sprint-state-bar';
import { SprintSummary } from '@/features/sprint/sprint-summary';
import { useSprintData } from '@/features/sprint/use-sprint-data';
import { useSprintScope } from '@/features/sprint/use-sprint-scope';
import { OpenItemSheet } from '@/features/work-items/open-item-sheet';
import { useOpenItem } from '@/hooks';

function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
      new Date(iso),
    );
  } catch {
    return iso;
  }
}

export function SprintPanel() {
  const { hydrated } = useConnection();
  const queryClient = useQueryClient();
  const openItem = useOpenItem();
  const scope = useSprintScope();
  const { organization, project, team, teams, teamsQuery } = scope;
  const { selectedMember, isMemberView, isMe } = scope;
  const data = useSprintData(scope);
  const { sprintQuery, chartsQuery, currentSprint, model, snapshot } = data;
  const { memberStats, memberModel, openWork, breakdown, workSummary } = data;
  const ready = Boolean(model && snapshot && !chartsQuery.isError);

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
      {/* Scope first, in one row above everything it filters. */}
      <SprintScopeBar
        scope={scope}
        refreshing={chartsQuery.isFetching}
        onRefresh={() => {
          void sprintQuery.refetch();
          void chartsQuery.refetch();
          void scope.membersQuery.refetch();
        }}
      />

      {currentSprint && team ? (
        <p className="-mt-1 px-1.5 text-sm text-muted-foreground">
          <span className="font-bold text-foreground">{currentSprint.name}</span> ·{' '}
          {formatDate(currentSprint.attributes?.startDate)} –{' '}
          {formatDate(currentSprint.attributes?.finishDate)}
        </p>
      ) : null}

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

      {team && !sprintQuery.isLoading && !currentSprint ? (
        <Alert>
          <AlertTitle>No current sprint</AlertTitle>
          <AlertDescription>
            This team has no iteration marked as current. Set a current sprint in Azure
            DevOps, then refresh.
          </AlertDescription>
        </Alert>
      ) : null}

      {chartsQuery.isError ? (
        <ErrorState
          title="Could not load the sprint"
          error={chartsQuery.error}
          onRetry={() => void chartsQuery.refetch()}
          retrying={chartsQuery.isFetching}
        />
      ) : null}

      {team && (sprintQuery.isLoading || chartsQuery.isLoading) ? (
        <div className="space-y-3">
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      ) : null}

      {ready && model && snapshot ? (
        // Phones read top to bottom: numbers, then the work to update, then charts.
        // From lg the open work becomes the left column beside them.
        <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
          <div className="lg:col-start-2 lg:row-start-1">
            <SprintSummary
              scopeLabel={
                isMe
                  ? 'Your remaining work'
                  : isMemberView
                    ? `Remaining for ${selectedMember?.displayName ?? 'this member'}`
                    : 'Team remaining work'
              }
              remainingHours={model.metrics.remainingWork}
              completedHours={workSummary.completedHours}
              completedPercent={model.metrics.completedPercent}
              openCount={workSummary.openCount}
              closedCount={workSummary.closedCount}
              daysElapsed={model.metrics.daysElapsed}
              daysRemaining={model.metrics.daysRemaining}
            />
          </div>
          <div className="lg:col-start-1 lg:row-span-4 lg:row-start-1">
            <SprintOpenWork
              openWork={openWork}
              typeLookup={data.typeLookup}
              stateLookup={data.stateLookup}
              isMe={isMe}
              isMemberView={isMemberView}
              onOpen={openItem.open}
            />
          </div>
          <div className="lg:col-start-2">
            <SprintBurndownCard
              model={model}
              nativeChartPath={data.nativeChartPath}
              refreshing={chartsQuery.isFetching}
            />
          </div>
          <section
            aria-labelledby="state-heading"
            className="space-y-2 rounded-xl bg-card p-5 lg:col-start-2"
          >
            <h2 id="state-heading" className="text-lg font-bold">
              By state
            </h2>
            <SprintStateBar slices={breakdown} />
          </section>
          {isMemberView && memberStats && memberModel ? (
            <div className="lg:col-start-2">
              <SprintMemberDetails stats={memberStats} model={memberModel} />
            </div>
          ) : null}
        </div>
      ) : null}

      {chartsQuery.isSuccess &&
      model &&
      model.metrics.startingWork === 0 &&
      openWork.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No task work in this sprint yet. Add Tasks with Remaining Work to see the
          burndown.
        </p>
      ) : null}

      <OpenItemSheet
        project={project}
        onChanged={() =>
          void queryClient.invalidateQueries({
            queryKey: adoQueryKeys.dashboard.burndown(organization, project, team),
          })
        }
      />
    </div>
  );
}
