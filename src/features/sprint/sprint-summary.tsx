'use client';

import { formatHours } from '@/features/work-items/work-item-visuals';

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col-reverse">
      <dt className="truncate text-[0.8125rem] leading-4.5">{label}</dt>
      <dd className="text-xl leading-7 font-bold tabular-nums">{value}</dd>
    </div>
  );
}

/**
 * The number the sprint turns on (hours left), how much time remains for it,
 * and four supporting figures, on the same blue as the current-task card.
 */
export function SprintSummary({
  scopeLabel,
  remainingHours,
  completedHours,
  completedPercent,
  openCount,
  closedCount,
  daysElapsed,
  daysRemaining,
}: {
  scopeLabel: string;
  remainingHours: number;
  completedHours: number;
  completedPercent: number;
  openCount: number;
  closedCount: number;
  daysElapsed: number;
  daysRemaining: number;
}) {
  // Both ends count: Oct 13 → Oct 26 is 14 days, so Oct 23 is "day 11 of 14".
  const totalDays = daysElapsed + daysRemaining + 1;
  const today = daysElapsed + 1;
  const elapsed = Math.min(1, today / totalDays);

  return (
    <section
      aria-labelledby="sprint-summary-heading"
      className="space-y-5 rounded-[1.75rem] bg-primary p-5 text-primary-foreground"
    >
      <div>
        <h2 id="sprint-summary-heading" className="text-sm font-semibold break-words">
          {scopeLabel}
        </h2>
        <p className="mt-1 text-[4rem] leading-15 font-extrabold tracking-tight tabular-nums">
          {formatHours(remainingHours)}
          <span className="ms-1.5 text-2xl font-bold tracking-normal">h</span>
        </p>
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between text-sm">
          <span>
            Day {today} of {totalDays}
          </span>
          <span className="font-bold">
            {daysRemaining} day{daysRemaining === 1 ? '' : 's'} left
          </span>
        </div>
        <div
          role="meter"
          aria-label="Sprint time elapsed"
          aria-valuemin={0}
          aria-valuemax={totalDays}
          aria-valuenow={today}
          aria-valuetext={`Day ${today} of ${totalDays}, ${daysRemaining} days left`}
          className="h-2.5 overflow-hidden rounded-full bg-primary-foreground/25"
        >
          <div
            className="h-full rounded-full bg-primary-foreground"
            style={{ width: `${elapsed * 100}%` }}
          />
        </div>
      </div>

      <dl className="grid grid-cols-4 gap-2">
        <Stat label="Done" value={`${Math.round(completedPercent)}%`} />
        <Stat label="Logged" value={`${formatHours(completedHours)} h`} />
        <Stat label="Open" value={String(openCount)} />
        <Stat label="Closed" value={String(closedCount)} />
      </dl>
    </section>
  );
}
