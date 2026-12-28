'use client';

import { timesheetTotal } from '@core/domain';
import { Ring } from '@/components/shared/ring';
import { useHoursPerDay } from '@/features/timesheet/use-hours-per-day';
import type { useTimesheet } from '@/features/timesheet/use-timesheet';
import { formatHours } from '@/features/work-items/work-item-visuals';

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
  const share = (total ?? 0) / target;

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={
        total == null
          ? 'Hours today. Open timesheet'
          : `${formatHours(total)} of ${formatHours(target)} hours logged today. Open timesheet`
      }
      className="app-bar-text flex h-control items-center gap-2 rounded-full bg-card ps-1.5 pe-3.5 text-label whitespace-nowrap tabular-nums focus-visible:rounded-full"
    >
      <Ring share={share} thickness={5} gap={1.5} className="size-[min(2rem,9vw)]" />
      {total == null ? '–' : formatHours(total)} of {loading ? '–' : formatHours(target)}{' '}
      h
    </button>
  );
}
