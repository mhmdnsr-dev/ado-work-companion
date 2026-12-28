import type { SprintData } from '@/features/sprint/use-sprint-data';
import type { SprintScope } from '@/features/sprint/use-sprint-scope';
import { ErrorState } from '@/components/shared/states';
import { Skeleton } from '@/components/ui/skeleton';
import { SprintBurndown } from '@/features/sprint/sprint-burndown';
import { SprintDaysOff } from '@/features/sprint/sprint-days-off';
import { SprintEstimate } from '@/features/sprint/sprint-estimate';
import { MySprintHero, OthersSprintHero } from '@/features/sprint/sprint-hero';
import { SprintItems } from '@/features/sprint/sprint-items';
import { hoursText } from '@/features/sprint/sprint-text';
import { SprintTimeDetails } from '@/features/sprint/sprint-time-details';
import type { ItemFocus } from '@/hooks';
import { useSprintCapacity } from '@/features/sprint/use-sprint-capacity';

/** How the sprint is going. Each number shows once: the answer, then why. */
export function SprintProgress({
  data,
  scope,
  onOpen,
  showDaysOff,
  onDaysOffShown,
}: {
  data: SprintData;
  scope: SprintScope;
  onOpen: (id: number, focus?: ItemFocus) => void;
  /** Asked for by a link. */
  showDaysOff: boolean;
  onDaysOffShown: () => void;
}) {
  const { selectedMember, isMemberView, isMe } = scope;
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

  const name = selectedMember?.displayName ?? 'this member';
  return (
    // Phones read top to bottom. From lg the items become the left column.
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:items-start lg:gap-4">
      <div className="grid grid-cols-1 gap-3 lg:col-start-2 lg:gap-4">
        {isMe ? (
          <MySprintHero summary={workSummary} capacity={capacity} />
        ) : isMemberView ? (
          <OthersSprintHero
            label={`Sprint for ${name}`}
            remainingHours={model.metrics.remainingWork}
            hint={`Work left for ${name}.`}
          />
        ) : (
          <OthersSprintHero
            label="Team sprint"
            remainingHours={model.metrics.remainingWork}
            hint={`Work left for the whole team, with ${hoursText(workSummary.completedHours)} completed.`}
          />
        )}
        {/* The team's hours left come from Analytics, which can differ from the items. */}
        {isMemberView ? <SprintEstimate summary={workSummary} /> : null}
      </div>
      <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <SprintItems
          data={data}
          project={scope.project}
          isMemberView={isMemberView}
          onOpen={onOpen}
        />
      </div>
      <div className="grid grid-cols-1 gap-3 lg:col-start-2 lg:gap-4">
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
