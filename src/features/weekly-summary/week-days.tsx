import type { WeekSummary } from '@core/domain';
import { formatHours } from '@/features/work-items/work-item-visuals';
import { cn } from '@/lib/utils';

const SHORT = new Intl.DateTimeFormat('en', { weekday: 'short' });
const LONG = new Intl.DateTimeFormat('en', { weekday: 'long' });

/** One column per day. The numbers are written out, so the bars only compare. */
export function WeekDays({ days, today }: { days: WeekSummary['days']; today: Date }) {
  const most = Math.max(...days.map(({ hours }) => hours), 1);
  return (
    <ul aria-label="Hours by day" className="flex gap-1.5">
      {days.map(({ day, hours }) => {
        const future = day > today;
        return (
          <li key={day.getTime()} className="flex min-w-0 flex-1 flex-col items-center">
            <span className="sr-only">
              {LONG.format(day)}:{' '}
              {future ? 'still to come' : `${formatHours(hours)} hours`}
            </span>
            <span
              aria-hidden
              className={cn(
                'text-label tabular-nums',
                hours === 0 && 'text-muted-foreground',
              )}
            >
              {future ? '–' : formatHours(hours)}
            </span>
            <span
              aria-hidden
              className="mt-1 flex h-20 w-full items-end overflow-hidden rounded-sm bg-track"
            >
              <span
                className="w-full rounded-t-column bg-hours"
                style={{ height: `${(100 * hours) / most}%` }}
              />
            </span>
            <span aria-hidden className="mt-1 text-meta text-muted-foreground">
              {SHORT.format(day)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
