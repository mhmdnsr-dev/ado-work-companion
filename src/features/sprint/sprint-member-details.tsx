import { Fragment } from 'react';

import type { MemberSprintStatsModel, SprintBurndownModel } from '@core/domain';
import { Disclosure } from '@/features/work-items/disclosure';

/** One member's totals, for people who want more than the summary. */
export function SprintMemberDetails({
  stats,
  model,
}: {
  stats: MemberSprintStatsModel;
  model: SprintBurndownModel;
}) {
  return (
    <Disclosure title="Sprint details">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <dt className="text-muted-foreground">Original estimate</dt>
        <dd className="text-right tabular-nums">{stats.originalEstimateHours}h</dd>
        <dt className="text-muted-foreground">Avg burndown</dt>
        <dd className="text-right tabular-nums">
          {model.metrics.averageBurndownPerDay}h/day
        </dd>
        <dt className="text-muted-foreground">Assigned items</dt>
        <dd className="text-right tabular-nums">{stats.totalTasks}</dd>
        {stats.tasksByType.map((row) => (
          <Fragment key={row.type}>
            <dt className="ps-3 text-muted-foreground">{row.type}</dt>
            <dd className="text-right tabular-nums">{row.count}</dd>
          </Fragment>
        ))}
      </dl>
    </Disclosure>
  );
}
