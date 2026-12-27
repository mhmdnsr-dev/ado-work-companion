import { burndownGap, type SprintBurndownModel } from '@core/domain';
import { SprintBurndownChart } from '@/features/sprint/sprint-burndown-chart';
import { SprintNativeBurndownImage } from '@/features/sprint/sprint-native-burndown-image';
import { hoursText } from '@/features/sprint/sprint-text';
import { Disclosure } from '@/features/work-items/disclosure';

/** ADO's own picture when the exact history isn't readable, else our chart. */
export function SprintBurndown({
  model,
  nativeChartPath,
  refreshing,
  defaultOpen,
}: {
  model: SprintBurndownModel;
  nativeChartPath?: string;
  refreshing: boolean;
  defaultOpen: boolean;
}) {
  // To the nearest half hour: the ideal line isn't more exact than that.
  const exact = burndownGap(model.series);
  const gap = exact === null ? null : Math.round(exact * 2) / 2;
  const perDay = model.metrics.averageBurndownPerDay;
  const chart = <SprintBurndownChart series={model.series} refreshing={refreshing} />;
  return (
    <Disclosure
      title="Burndown"
      defaultOpen={defaultOpen}
      description={
        gap === null
          ? 'Hours left, day by day'
          : gap === 0
            ? 'On the ideal line'
            : `${hoursText(Math.abs(gap))} ${gap > 0 ? 'behind' : 'ahead of'} the ideal line`
      }
    >
      <div className="space-y-3">
        {nativeChartPath ? (
          <SprintNativeBurndownImage
            key={nativeChartPath}
            chartPath={nativeChartPath}
            className="w-full"
            fallback={
              <>
                {chart}
                <p className="text-meta text-muted-foreground">
                  Estimated from the sprint’s current items. For the exact daily history,
                  give your token the Analytics (Read) permission.
                </p>
              </>
            }
          />
        ) : (
          chart
        )}
        {perDay > 0 ? (
          <p className="text-meta text-muted-foreground">
            On average, {hoursText(perDay)} less each day.
          </p>
        ) : null}
      </div>
    </Disclosure>
  );
}
