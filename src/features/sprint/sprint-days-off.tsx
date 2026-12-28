'use client';

import { useEffect, useRef } from 'react';
import { toast } from 'sonner';

import { toggleDayOff, type SprintDay, type SprintTimeLeft } from '@core/domain';
import { counted, hoursText } from '@/features/sprint/sprint-text';
import { Disclosure } from '@/features/work-items/disclosure';
import { useWorkDayChoices } from '@/hooks';
import { cn } from '@/lib/utils';

const format = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(undefined, { ...options, timeZone: 'UTC' });

/** The sprint as a small calendar. Tap a day to be off. Kept on this device. */
export function SprintDaysOff({
  days,
  time,
  startOpen,
  onShown,
}: {
  days: SprintDay[];
  time: SprintTimeLeft;
  /** Opened from a link: unfold it and bring it into view. */
  startOpen: boolean;
  onShown: () => void;
}) {
  const [choices, save] = useWorkDayChoices();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!startOpen) return;
    ref.current?.scrollIntoView({ block: 'center' });
    onShown();
  }, [startOpen, onShown]);

  const first = days[0];
  const last = days.at(-1);
  if (!first || !last) return null;

  function toggle(date: string) {
    // Leave from before this sprint has done its job.
    const current = choices.added.filter(({ end }) => end >= first!.date);
    if (!save({ ...choices, added: toggleDayOff(current, date) }))
      toast.error('Could not save your days off on this device.');
  }

  const range = format({ day: 'numeric', month: 'short' }).formatRange(
    Date.parse(first.date),
    Date.parse(last.date),
  );
  return (
    <div ref={ref}>
      <Disclosure
        title="Days off this sprint"
        hint={
          time.ended
            ? 'Sprint ended'
            : time.daysOff > 0
              ? counted(time.daysOff, 'day', 'days')
              : 'None'
        }
        defaultOpen={startOpen}
      >
        {time.ended ? (
          <p className="text-meta text-muted-foreground">
            This sprint was {range}. You can set your days off here once the next one
            starts.
          </p>
        ) : (
          <>
            <p className="text-meta text-muted-foreground">
              {range}. Tap the days you’re off.
            </p>
            <div
              role="group"
              aria-label="Days off this sprint"
              className="-mx-2 mt-2 grid max-w-md grid-cols-7 gap-y-1"
            >
              {/* January 4, 2026 was a Sunday. */}
              {Array.from({ length: 7 }, (_, index) => (
                <span
                  key={index}
                  aria-hidden
                  className="pb-1 text-center text-micro text-muted-foreground"
                >
                  {format({ weekday: 'short' }).format(Date.UTC(2026, 0, 4 + index))}
                </span>
              ))}
              {days.map((day, index) => (
                <Day
                  key={day.date}
                  day={day}
                  column={index === 0 ? day.weekday + 1 : undefined}
                  onToggle={() => toggle(day.date)}
                />
              ))}
            </div>
            {days.some(({ off }) => off === 'azure') ? (
              <p className="mt-2 flex items-center gap-2 text-meta text-muted-foreground">
                <span
                  aria-hidden
                  className="size-4 rounded-full border-2 border-primary"
                />
                Off in Azure DevOps. Change it there.
              </p>
            ) : null}
            <p aria-live="polite" className="mt-2 font-semibold">
              {hoursText(time.hours)} left for you in this sprint
            </p>
            <p className="mt-1 text-meta text-muted-foreground">
              Stays on this device. Your team doesn’t see it.
            </p>
          </>
        )}
      </Disclosure>
    </div>
  );
}

function Day({
  day,
  column,
  onToggle,
}: {
  day: SprintDay;
  column?: number;
  onToggle: () => void;
}) {
  const { date, off, past, today, working } = day;
  const free = working && !past && off !== 'azure';
  const name = format({ weekday: 'long', day: 'numeric', month: 'long' }).format(
    Date.parse(date),
  );
  return (
    <button
      type="button"
      aria-pressed={off !== null}
      aria-label={`${name}${off === 'azure' ? ', off in Azure DevOps' : ''}`}
      aria-current={today ? 'date' : undefined}
      disabled={!free}
      onClick={onToggle}
      style={{ gridColumnStart: column }}
      className="group grid h-control place-items-center rounded-full focus-visible:rounded-full"
    >
      <span
        className={cn(
          'relative grid aspect-square w-[calc(100%-4px)] max-w-10 place-items-center rounded-full text-label tabular-nums transition-colors',
          free ? 'bg-secondary text-foreground' : 'text-muted-foreground',
          off === 'me' && working && 'bg-primary text-primary-foreground',
          off === 'azure' && working && 'border-2 border-primary text-foreground',
          past && off && 'opacity-50',
        )}
      >
        {Number(date.slice(-2))}
        {today ? (
          <span
            aria-hidden
            className="absolute bottom-1 size-1 rounded-full bg-current"
          />
        ) : null}
      </span>
    </button>
  );
}
