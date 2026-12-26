import type { SprintBurndownModel } from '@core/domain';
import { SprintBurndownChart } from '@/features/sprint/sprint-burndown-chart';
import { SprintNativeBurndownImage } from '@/features/sprint/sprint-native-burndown-image';

/** ADO's own picture when the exact history isn't readable, else our chart. */
export function SprintBurndownCard({
  model,
  nativeChartPath,
  refreshing,
}: {
  model: SprintBurndownModel;
  nativeChartPath?: string;
  refreshing: boolean;
}) {
  const chart = <SprintBurndownChart series={model.series} refreshing={refreshing} />;
  return (
    <section
      aria-labelledby="burndown-heading"
      className="space-y-3 rounded-xl bg-card p-5"
    >
      <h2 id="burndown-heading" className="text-lg font-bold">
        Burndown
      </h2>
      {nativeChartPath ? (
        <SprintNativeBurndownImage
          key={nativeChartPath}
          chartPath={nativeChartPath}
          className="w-full"
          fallback={
            <>
              {chart}
              <p className="text-sm text-muted-foreground">
                Estimated from the sprint’s current items. For the exact daily history,
                give your token the Analytics (Read) permission.
              </p>
            </>
          }
        />
      ) : (
        chart
      )}
    </section>
  );
}
