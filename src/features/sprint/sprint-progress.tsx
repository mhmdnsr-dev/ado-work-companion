import type { SprintData } from '@/features/sprint/use-sprint-data';
import type { SprintScope } from '@/features/sprint/use-sprint-scope';
import { ErrorState } from '@/components/shared/states';
import { Skeleton } from '@/components/ui/skeleton';
import { SprintBurndown } from '@/features/sprint/sprint-burndown';
import { SprintDaysOff } from '@/features/sprint/sprint-days-off';
import { SprintEstimate } from '@/features/sprint/sprint-estimate';
import { MySprintHero, OthersSprintHero } from '@/features/sprint/sprint-hero';
import { SprintTasks } from '@/features/sprint/sprint-tasks';
import { hoursText } from '@/features/sprint/sprint-text';
import { SprintTimeDetails } from '@/features/sprint/sprint-time-details';
import { useSprintCapacity } from '@/features/sprint/use-sprint-capacity';

/** How the sprint is going. Each number shows once: the answer, then why. */
export function SprintProgress({
  data,
  scope,
  onSeeBoard,
  showDaysOff,
  onDaysOffShown,
}: {
  data: SprintData;
  scope: SprintScope;
  onSeeBoard: () => void;
  /** Asked for by a link. */
  showDaysOff: boolean;
  onDaysOffShown: () => void;
}) {
  const { isMemberView, isMe } = scope;
  const { burndownQuery, model, workSummary } = data;
  const capacity = useSprintCapacity(data, scope);
  const { time } = capacity;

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
    // Phones read top to bottom. From lg there are two columns.
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:items-start lg:gap-4">
      <div className="grid grid-cols-1 gap-3 lg:gap-4">
        {isMe ? (
          <MySprintHero summary={workSummary} capacity={capacity} />
        ) : isMemberView ? (
          <OthersSprintHero
            label={`Sprint for ${scope.peopleText}`}
            remainingHours={model.metrics.remainingWork}
            hint={`Work left for ${scope.peopleText}.`}
          />
        ) : (
          <OthersSprintHero
            label="Team sprint"
            remainingHours={model.metrics.remainingWork}
            hint={`Work left for the whole team, with ${hoursText(workSummary.completedHours)} completed.`}
          />
        )}
        <SprintTasks breakdown={data.breakdown} onSeeBoard={onSeeBoard} />
        {/* The team's hours left come from Analytics, which can differ from the items. */}
        {isMemberView ? <SprintEstimate summary={workSummary} /> : null}
      </div>
      <div className="grid grid-cols-1 gap-3 lg:gap-4">
        <SprintBurndown
          key={scope.memberKey}
          model={model}
          nativeChartPath={data.nativeChartPath}
          refreshing={burndownQuery.isFetching}
          defaultOpen={!isMemberView}
        />
        {time ? (
          <>
            <SprintDaysOff
              days={capacity.days}
              time={time}
              startOpen={showDaysOff}
              onShown={onDaysOffShown}
            />
            {time.ended ? null : <SprintTimeDetails time={time} capacity={capacity} />}
          </>
        ) : null}
      </div>
    </div>
  );
}
