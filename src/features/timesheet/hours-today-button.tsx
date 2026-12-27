'use client';

import { timesheetTotal } from '@core/domain';
import { useHoursPerDay } from '@/features/timesheet/use-hours-per-day';
import type { useTimesheet } from '@/features/timesheet/use-timesheet';
import { formatHours } from '@/features/work-items/work-item-visuals';

const RADIUS = 12;
const LENGTH = 2 * Math.PI * RADIUS;

/** Today's hours against the target, always in view. Opens the timesheet. */
export function HoursTodayButton({
  timesheet,
  onOpen,
}: {
  timesheet: ReturnType<typeof useTimesheet>;
  onOpen: () => void;
}) {
  const { hours: target, loading } = useHoursPerDay();
  // Together, so the target doesn't change under the reader.
  const total = timesheet.data && !loading ? timesheetTotal(timesheet.data) : null;
  const share = Math.min(1, (total ?? 0) / target);

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={
        total == null
          ? 'Hours today. Open timesheet'
          : `${formatHours(total)} of ${formatHours(target)} hours logged today. Open timesheet`
      }
      className="app-bar-text flex h-11 items-center gap-2 rounded-full bg-card ps-1.5 pe-3.5 text-label whitespace-nowrap tabular-nums focus-visible:rounded-full"
    >
      <svg
        aria-hidden
        viewBox="0 0 32 32"
        fill="none"
        strokeWidth={5}
        className="size-[min(2rem,9vw)] shrink-0"
      >
        <circle cx={16} cy={16} r={RADIUS} className="stroke-track" />
        {share > 0 ? (
          <circle
            cx={16}
            cy={16}
            r={RADIUS}
            className="stroke-hours transition-[stroke-dasharray] duration-(--duration-moderate)"
            strokeDasharray={`${share * LENGTH} ${LENGTH}`}
            transform="rotate(-90 16 16)"
          />
        ) : null}
      </svg>
      {total == null ? '–' : formatHours(total)} of {loading ? '–' : formatHours(target)}{' '}
      h
    </button>
  );
}
