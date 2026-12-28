import type { SprintWorkSummary } from '@core/domain';
import { Pair } from '@/features/sprint/sprint-hero';
import { hoursText } from '@/features/sprint/sprint-text';

/** Finished work on the way to its likely total, with a mark at the estimate. */
export function SprintEstimate({ summary }: { summary: SprintWorkSummary }) {
  const { estimatedHours, completedHours, remainingHours } = summary;
  const total = completedHours + remainingHours;
  const scale = Math.max(total, estimatedHours);
  if (scale === 0) return null;
  const at = (hours: number) => `${(100 * hours) / scale}%`;
  const difference = total - estimatedHours;

  return (
    <section
      aria-labelledby="sprint-estimate-heading"
      className="space-y-3 rounded-xl bg-card px-card py-5"
    >
      <h2 id="sprint-estimate-heading" className="text-heading">
        Against the estimate
      </h2>
      <div aria-hidden className="relative py-1">
        <div className="flex h-3.5 gap-0.5">
          <span className="rounded-xs bg-hours" style={{ width: at(completedHours) }} />
          <span className="rounded-xs bg-track" style={{ width: at(remainingHours) }} />
        </div>
        {estimatedHours > 0 ? (
          <span
            className="absolute inset-y-0 w-0.75 -translate-x-full rounded-full bg-foreground"
            style={{ left: at(estimatedHours) }}
          />
        ) : null}
      </div>
      <Pair
        items={[
          [completedHours, 'completed'],
          ...(estimatedHours > 0
            ? [[estimatedHours, 'estimated'] as [number, string]]
            : []),
        ]}
      />
      <p className="text-meta text-muted-foreground">
        {estimatedHours === 0
          ? 'These items have no original estimate.'
          : Math.abs(difference) < 0.01
            ? 'With the work left, this matches the estimate.'
            : `With the work left, this will take about ${hoursText(Math.abs(difference))} ${
                difference > 0 ? 'more' : 'less'
              } than estimated.`}
      </p>
    </section>
  );
}
