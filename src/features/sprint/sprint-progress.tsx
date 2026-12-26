import type { SprintData } from '@/features/sprint/use-sprint-data';
import type { SprintScope } from '@/features/sprint/use-sprint-scope';
import { ErrorState } from '@/components/shared/states';
import { Skeleton } from '@/components/ui/skeleton';
import { SprintBurndownCard } from '@/features/sprint/sprint-burndown-card';
import { SprintMemberDetails } from '@/features/sprint/sprint-member-details';
import { SprintOpenWork } from '@/features/sprint/sprint-open-work';
import { SprintStateBar } from '@/features/sprint/sprint-state-bar';
import { SprintHours } from '@/features/sprint/sprint-hours';
import { SprintSummary } from '@/features/sprint/sprint-summary';
import { useSprintCapacity } from '@/features/sprint/use-sprint-capacity';

/** How the sprint is going: the numbers, the work left, and the charts. */
export function SprintProgress({
  data,
  scope,
  onOpen,
}: {
  data: SprintData;
  scope: SprintScope;
  onOpen: (id: number) => void;
}) {
  const { selectedMember, isMemberView, isMe } = scope;
  const { burndownQuery, model, memberStats, memberModel } = data;
  const { openWork, breakdown, workSummary } = data;
  const capacity = useSprintCapacity(data, scope);

  if (!isMemberView && burndownQuery.isError)
    return (
      <ErrorState
        title="Could not load the sprint"
        error={burndownQuery.error}
        onRetry={() => void burndownQuery.refetch()}
        retrying={burndownQuery.isFetching}
      />
    );
  if (!model)
    return burndownQuery.isLoading ? (
      <Skeleton className="h-56 w-full rounded-xl" />
    ) : null;

  return (
    <>
      {/* Phones read top to bottom: numbers, then the work to update, then charts.
          From lg the open work becomes the left column beside them. */}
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
        {/* The team's numbers come from Analytics, which can differ from the items. */}
        {isMemberView ? (
          <div className="lg:col-start-2">
            <SprintHours summary={workSummary} capacity={capacity} isMe={isMe} />
          </div>
        ) : null}
        <div className="lg:col-start-1 lg:row-span-5 lg:row-start-1">
          <SprintOpenWork
            openWork={openWork}
            typeLookup={data.typeLookup}
            stateLookup={data.stateLookup}
            isMe={isMe}
            isMemberView={isMemberView}
            onOpen={onOpen}
          />
        </div>
        <div className="lg:col-start-2">
          <SprintBurndownCard
            model={model}
            nativeChartPath={data.nativeChartPath}
            refreshing={burndownQuery.isFetching}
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
      {model.metrics.startingWork === 0 && openWork.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No task work in this sprint yet. Add Tasks with Remaining Work to see the
          burndown.
        </p>
      ) : null}
    </>
  );
}
